# Карго Калькулятор — cargo-calc.ru

Веб-программа для тех, кто везёт товары из Китая через карго: селлеров, выкупщиков и частных покупателей. Считает себестоимость до копейки — с доставкой, комиссией и браком — и хранит данные между устройствами.

- **Сайт:** https://cargo-calc.ru (GitHub Pages, ветка `main`)
- **Бэкенд:** Yandex Cloud (Cloud Functions + API Gateway + Object Storage, только РФ)
- **Эквайринг:** Т-Банк, рекуррентные списания по согласию
- **Аналитика:** Яндекс.Метрика `115212869` (серверы в РФ)
- **Почта:** SMTP через Яндекс, с очередью и логом

## Для кого

- **Селлер.** Партия товара на продажу: себестоимость единицы с доставкой и комиссией, маржа при плановой цене, сравнение поставщиков, экспорт в бухгалтерию.
- **Выкупщик.** Заявка поставщикам по лучшим предложениям, этикетки на места, приёмка с недокомплектом и браком, история цен.
- **Частный покупатель.** Личная посылка с китайского маркетплейса: заказ на склад карго, отправка одной коробкой, понятная цена доставки каждой вещи и всей посылки.

## Правила проекта (нарушать нельзя)

1. **Только РФ.** Никаких зарубежных сервисов хранения/обработки данных и CDN. Метрика — `mc.yandex.ru`.
2. **Никаких эмодзи в интерфейсе.** Только векторные иконки (stroke SVG).
3. **Никакого «Trial» в текстах.** Только «пробный период».
4. **Не плодить сервисы.** Новые сущности — только через существующую инфраструктуру.
5. **Единый стиль.** `styles.css` для страниц, `calc/calc.css` для калькулятора (одна палитра и геометрия).
6. **Единый источник истины.**
   - Адрес API — `sale-config.js` поле `api`.
   - Тарифы/контакты — серверный `/public/config` (правится через админку).
   - `localStorage` — только офлайн-кэш.
7. **Версии и кэш.** Каждый подключаемый файл несёт `?v=N`; версию кэша `sw.js` (`cargo-vNN`) штампует CI по хэшу содержимого, вручную поднимать не нужно.

## Быстрый старт

Локально: любой статический сервер из корня репозитория, например `python3 -m http.server 8080` → `http://localhost:8080/`. Проверки: `npm install && npm run syntax && npm run lint && npm run stamp`.

Деплой: push в `main` → GitHub Pages публикует автоматически; CI штампует `sw.js` и коммитит.

## Карта страниц

| Файл | Назначение | Доступ |
|---|---|---|
| `index.html` | Лендинг, тарифы, вход/регистрация | публичная |
| `cargo.html` | Калькулятор (тонкая оболочка + `calc/*`) | сессия / демо |
| `account.html` | Кабинет: подписка, данные, промо, безопасность | сессия, noindex |
| `pay.html` | Оформление подписки, согласие, Т-Банк | сессия, noindex |
| `admin.html` | Панель: тарифы, промокоды, пользователи, контакты | пароль админа, noindex |
| `analytics.html` | Расширенная аналитика с what-if и представлениями | noindex |
| `mail-test.html` | Диагностика и проверка почты | пароль админа, noindex |
| `recovery.html` | Автономное восстановление данных из бэкапа | noindex |
| `offer.html` / `privacy.html` / `refund.html` | Оферта, политика ПДн, возвраты | публичные |
| `offline.html` / `404.html` | Офлайн-заглушка и брендированная 404 | публичные |
| `metrika-goals-guide.html` | Инструкция по целям Метрики | noindex |

## Архитектура

### Клиент (JavaScript в браузере)

**Обвязка (корень):**
- `sale-config.js` — адрес API, контакты, реквизиты, демо-лимиты
- `config.js` — единая точка `window.CC_API` + загрузка `/public/config`
- `guard.js` — привязка бэкапов к аккаунту, защита облака от пустого/чужого payload
- `optin.js` — правила пароля и «Забыли пароль?» в калькуляторе и на главной
- `nav.js` — фиксированная шапка
- `mobile.js` — мобильный слой, PWA, восстановление пароля, подтверждение email
- `metrika.js` — Метрика, SPA-хиты, скрытие полей от вебвизора
- `mailto-fix.js` — форма поддержки
- `subnote.js` — памятка об отмене автоплатежа
- `sw.js` — service worker, офлайн, кэш

**Модули калькулятора (`calc/`):**
- `core.js` — константы, состояние `CC.S`, утилиты, доступ, тосты, undo, брендирование
- `engine.js` — математика: распределение доставки, комиссия, минималки, брак, маржа. **Единственный источник цифр.**
- `actions.js` — действия, формы, экспорт CSV/Excel, этикетки
- `views.js` — отрисовка вкладок
- `app.js` — бутстрап, экран доступа
- `cart-v2.js` + `cart-ui.js` — корзина предложений: списки, группы, история цен, виды, drag
- `buyer.js` — заявка выкупщику
- `box-receive.js` — приёмка и брак
- `quick.js` — быстрый расчёт
- `backup.js` — напоминание о бэкапе
- `sync.js` — облачная синхронизация с индикатором, защитами и повторами
- `photos.js` — облачные фото: миграция base64 → `phkey:`, дедуп, ленивая загрузка
- `analytics.js` — вкладка аналитики с what-if и представлениями

### Сервер (Yandex Cloud Function)

Один файл `index.js`, все маршруты, почта, S3, Т-Банк, сессии, rate limit, админка, cron, кампании рассылок. Функция `mail.js` больше не нужна — всё в `index.js`.

- **Хранилище:** Object Storage (`cargo-sub`)
- **Шлюз:** API Gateway, спецификация с catch-all `/{proxy+}`
- **Почта:** SMTP Яндекса (порт 465 TLS / 587 STARTTLS), пароль приложения, очередь с повторами, журнал последних 120 писем
- **Эквайринг:** Т-Банк `Init` / `Charge` / webhook, рекуррентные списания для всех тарифов кроме `life`
- **Сессии:** до 6 одновременно, отзыв при смене пароля
- **Rate limit:** 5 попыток входа на email+IP за 15 минут
- **Политика пароля:** минимум 8 символов, буква и цифра
- **Подтверждение email:** обязательное перед оплатой, при успешной оплате помечается автоматически
- **Восстановление пароля:** ссылка на 1 час, автоматический вход после смены
- **Привязка данных:** `_ownerEmail` проставляется сервером, чужое облако не отдаётся и не перезаписывается

## Данные (localStorage)

**Расчётные:** `cargo_boxes`, `cargo_cart_v1`, `cargo_cart_v2`, `cargo_view`, `cargo_views`, `cargo_cart_views`, `cargo_rates`, `cargo_history`, `cargo_settings`, `cargo_companies`, `cargo_current_box`, `cargo_favorites`.

**Сессия/подписка:** `cargo_token`, `cargo_email`, `cargo_access`, `cargo_demo_start`, `cargo_sync_at`, `cargo_sub_until`, `cargo_pay_log`, `cargo_promo`, `cargo_promo_log`, `cargo_rebill_want`, `cargo_login_at`, `cargo_device`, `cargo_ref`, `cargo_email_verified`.

**Вид/админ:** `cargo_acc_theme`, `cargo_acc_motion`, `cargo_acc_compact`, `cargo_acc_poll`, `cargo_admin_token`, `cargo_admin_theme`, `cargo_acc_views`, `cargo_an_views`, `cargo_an_excl`, `cargo_an_state`.

**Конфиг-кэш:** `cargo_public_config`.

**Служебные:** `cargo_rescue_*` (автокопии recovery), `cargo_backup_at/next/off`.

Фото без подписки — base64 локально; при подписке — ключи `phkey:` в данных, сами изображения в Object Storage РФ. Изображения в серверный payload `/data` не попадают.

## API

- `GET /`, `GET /public/config`, `GET /pay/debug` (админ)
- `POST /support/send`, `POST /support/test` (админ)
- `POST /promo/check`
- `POST /admin/login`, `GET/PUT /admin/config`, `GET/PUT /admin/promos`, `GET/PUT /admin/support`, `GET /admin/users`
- `GET/POST /admin/mail/diag|test|flush`, `GET/PUT /admin/mail/templates`, `GET /admin/mail/audience`, `GET /admin/mail/campaigns`, `POST /admin/mail/campaign/create|test|run|delete`
- `GET /auth/confirm`, `POST /auth/resend`, `POST /auth/forgot`, `POST /auth/reset`
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/change-password`, `POST /auth/optin`, `GET /auth/me`
- `GET/PUT /data`, `POST /photo/upload`, `GET /photo/read`
- `POST /pay/init`, `POST /pay/webhook` (Т-Банк), `POST /pay/renew` (cron), `POST /pay/cancel`, `GET /pay/status`
- `POST /mail/flush` (cron)

Адрес берётся из `window.CC_API` (`sale-config.api` || фолбэк).

## Защита и приватность

**Клиентский слой (`guard.js`):**
- Метка `_ownerEmail` в JSON-экспортах
- Блокировка импорта и синхронизации чужих помеченных данных
- Защита облака от пустого payload (кроме явного `_forceEmpty`) и payload больше 2,2 МБ

**Серверный слой (`index.js`):**
- Политика пароля 8+ символов с буквой и цифрой
- Подтверждение email перед оплатой
- Привязка `/data` к владельцу аккаунта
- Rate limit на вход
- Сессии с отзывом при смене пароля
- Восстановление пароля с одноразовым токеном

**Приватность:**
- Вебвизор: чувствительные поля скрыты классом `ym-disable-keys` + переключатель в настройках счётчика
- Приватные страницы закрыты `noindex` и `robots.txt`
- Оферта и политика ПДн приведены в соответствие с продуктом

## Метрика

Счётчик `115212869`. Цели: `demo_click`, `tariff_click`, `pay_start`, `pay_success`, `cancel_rebill`, `support_click`, `backup_download`, `export_csv`, `sync_send`, `sync_pull`, `restore_apply`, `item_save`, `offer_add`, `box_create`, `compare_open`, `referral_copy`, `login_success`, `js_error`. SPA-хиты на смену вкладок калькулятора и вход/выход кабинета.

## PWA

- `manifest.json`: `display: standalone`, `start_url: /cargo.html`, ярлыки на корзину/аналитику/кабинет
- Иконки 192/512/180 + maskable 512
- `sw.js`: network-first, кэш по пути без query, офлайн-заглушка
- Установка: пилюля «Установить приложение» (Android) или «Поделиться → На экран Домой» (iOS)

## CI и штамповка кэша

`.github/workflows/check.yml` на push/PR в `main`:
1. `node --check` по всем `.js` и `.mjs` (`scripts/syntax.mjs`)
2. ESLint с запретом хардкода URL API вне `config.js` (`eslint.config.mjs`)
3. `scripts/stamp-sw.mjs` считает SHA-256 содержимого файлов из `FILES` и ставит `CACHE = cargo-<10 цифр>` в `sw.js`
4. Автокоммит штампа при push

Ручной подъём версии кэша больше не требуется.

## Обслуживание

- **Цены:** админка → «Тарифы и цены» → «Сохранить». Подробно: `docs/как-менять-цены.md`.
- **Контакты/реквизиты:** админка → «Контакты и реквизиты» → «Сохранить». Те же значения должны быть в `sale-config.js`.
- **Адрес API:** `sale-config.js` поле `api`; фолбэк в `config.js`.
- **Правка файла:** поднять `?v` во всех подключениях; версию кэша штампует CI.
- **Новая страница:** `styles.css`, `nav.js`, `metrika.js`, `mobile.js`, `guard.js`; приватной — `noindex`; добавить в `sw.js` FILES и при публичности в `sitemap.xml`.
- **Новая цель Метрики:** селектор в `GOALS` (`metrika.js`) + цель «JavaScript-событие» с тем же идентификатором в интерфейсе Метрики.
- **Почта:** `mail-test.html` (пароль админки) → диагностика, тестовое письмо с логом SMTP, очередь. Подробно: `docs/почта.md`.

## Известные ограничения

- **CSP** живёт мета-тегом; директива `frame-ancestors` (защита от iframe-встраивания) работает только в HTTP-заголовке, который GitHub Pages не отдаёт. При переезде на свой сервер добавляется одной строкой.
- **`analytics.js`** в корне — живой легаси-модуль старой аналитики, сохраняется осознанно как база для будущих расширений.

## Структура файлов

Полная карта с ролями и матрицей подключений — `docs/структура.md`.
