// 3D-показ на главной: грузится лениво, шаги услуг переключаются, без 3D остаётся картинка.
import { test, expect } from '@playwright/test';

const open = async (page, path = '/') => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await page.goto(path);
  await page.waitForSelector('#cards .card', { state: 'attached' });
};
// в тестовом браузере рисует процессор; сцена при этом показывает неподвижные кадры, этого достаточно
const noWebgl = (page) => page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });

test('3D не качается на страницах, где его нет', async ({ page }) => {
  const urls = []; page.on('request', (r) => urls.push(r.url()));
  await open(page, '/#news');
  await page.waitForTimeout(1200);
  expect(urls.filter((u) => /three\.module|scene3d/.test(u))).toEqual([]);
});

test('без WebGL: картинка на месте, шаги и заказ услуги работают, three.js не качается', async ({ page }) => {
  const urls = []; page.on('request', (r) => urls.push(r.url()));
  await noWebgl(page); await open(page, '/#services');
  await expect(page.locator('#cards .card.on')).toHaveCount(1);
  await page.locator('.svh', { hasText: 'Гидрогеологические' }).click();
  const card = page.locator('#cards .card.on');
  await expect(card).toHaveAttribute('data-kind', 'water');
  await card.locator('.svst button').nth(2).click();
  await expect(card.locator('[aria-current=step]')).toContainText('Ставим трубы и фильтр');
  await expect(page.locator('#svc3d img')).toHaveAttribute('src', /svc-water\.webp$/);
  await expect.poll(() => page.locator('#svc3d img').evaluate((i) => i.complete && i.naturalWidth > 200)).toBe(true);
  await expect(page.locator('#svc3d')).not.toHaveClass(/live/);
  await expect(card.locator('.svp')).toBeHidden();
  expect(urls.some((u) => /three\.module/.test(u))).toBe(false);
  await card.locator('.more').click();
  await expect(page.locator('#f-svc, #form select').first()).toHaveValue(/Гидрогеологические/);
});

test('3D в «Услугах» запускается и не ломает страницу', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'WebGL в тестовых Firefox и WebKit зависит от машины');
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await open(page, '/#services');
  if (!await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))) test.skip(true, 'нет WebGL');
  await expect(page.locator('#svc3d')).toHaveClass(/live/, { timeout: 20000 });
  await page.locator('.svh', { hasText: 'Геологоразведочные' }).click();
  await expect(page.locator('#svc3d .v3t span').first()).toHaveText('Точки бурения');
  expect(errors).toEqual([]);
});
