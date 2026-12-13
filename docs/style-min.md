# css/style.min.css

Сайт отдаёт браузеру `css/style.min.css` — сжатую версию `css/style.css`
(минус комментарии и пробелы, то же самое оформление и поведение). Экономия
~15 КБ на каждой загрузке страницы.

**Редактировать стили нужно всегда в `css/style.css`** (это читаемый исходник
с комментариями) — `style.min.css` в него не трогаем руками, он только
генерируется из него.

## Как пересобрать после правки css/style.css

```
npm install --no-audit --no-fund clean-css-cli   # один раз, в любой папке
npx cleancss -O2 -o css/style.min.css css/style.css
python3 build-version.py
```

`index.html` ссылается на `css/style.min.css?v=...` — хэш версии
подхватывается тем же `build-version.py`, что и для остальных файлов.
