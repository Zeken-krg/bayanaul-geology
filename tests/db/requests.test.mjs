import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migratedDb, as, addUser } from './harness.mjs';

const A = '11111111-1111-1111-1111-111111111111', E = '22222222-2222-2222-2222-222222222222';

test('заявки: посетитель оставляет, видит и меняет только руководство, изменения в истории', async () => {
  const db = await migratedDb();
  await addUser(db, A, 'a@t.kz', 'admin', 'Админ');
  await addUser(db, E, 'e@t.kz', 'employee');
  await as(db, null, `insert into public.requests (name, phone, service, message) values ('Клиент','+77001234567','Бурение','тест')`);
  await assert.rejects(as(db, null, `insert into public.requests (name, phone, admin_note) values ('X','+77001234567','подделка')`), /row-level security/);
  await assert.rejects(as(db, { sub: E }, 'select * from public.admin_requests()'), /только руководство/);
  await assert.rejects(as(db, { sub: E }, `select public.update_request(1,'done','')`), /только руководство/);
  await assert.rejects(as(db, { sub: E }, 'select admin_note from public.requests'), /permission denied/);
  await assert.rejects(as(db, null, 'select * from public.admin_requests()'), /permission denied/);
  assert.equal((await as(db, { sub: A }, 'select public.new_requests_count() n')).rows[0].n, 1);

  await as(db, { sub: A }, `select public.update_request(1,'work','перезвонил')`);
  await as(db, { sub: A }, `select public.update_request(1,'work','перезвонил')`); // без изменений — без записи
  const r = (await as(db, { sub: A }, 'select * from public.admin_requests()')).rows[0];
  assert.equal(r.status, 'work');
  assert.equal(r.admin_note, 'перезвонил');
  assert.equal(r.history.length, 1);
  assert.deepEqual([r.history[0].who, r.history[0].details.from, r.history[0].details.to], ['Админ', 'new', 'work']);
  await assert.rejects(as(db, { sub: A }, `select public.update_request(1,'bad','')`), /Неизвестный статус/);
  await db.close();
});
