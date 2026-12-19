Адрес бэкенда продублирован в 5 файлах
Один и тот же https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net вписан отдельно в app.js, index.html, cargo.html, account.html (и, скорее всего, pay.html). Если сменишь адрес — придётся править 5 мест. Минимум сейчас: запиши этот список в README (ниже), чтобы не искать. Правильно (позже, по одному файлу с проверкой): добавить в sale-config.js строку api: "https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net", и в каждом файле читать window.SALE.api вместо вписанного адреса.

# Карго Калькулятор
Статическое веб-приложение (расчёт себестоимости товаров из Китая). Работает офлайн в браузере.
Данные пользователя: в браузере (localStorage) + синхронизация с сервером в России (Yandex Cloud API Gateway).
Оплата — через Т-Банк. Деплой — GitHub Pages.

## Где что менять (без программиста)
- **Цены и тарифы:** файл `sale-config.js` (блок `tariffs`). ВАЖНО: на сервере есть ещё `/public/config` и функция оплаты с ценами — меняй цены во всех местах одинаково, иначе будет расхождение.
- **Контакты (email, телефон, Telegram):** `sale-config.js`, блок `contacts`.
- **Реквизиты ИП:** `sale-config.js`, блок `requisites`.
- **Адрес бэкенда (API_URL):** продублирован в `app.js`, `index.html`, `cargo.html`, `account.html`, `pay.html` — менять во всех.
- **Длительность пробного периода:** `app.js` (TRIAL_DAYS) и тексты в `index.html`, `account.html`.

## После любой правки сайта
Открой `sw.js` и подними версию кэша: `cargo-v7` → `cargo-v8` (первая строка). Иначе пользователи увидят старую версию.

## Правила проекта
- Никакого «Trial» в текстах — только «пробный период».
- Никаких внешних сервисов хранения данных (Firebase и т.п.) — только Yandex Cloud / серверы РФ.
- Не добавлять новые сервисы без необходимости.

## Если что-то сломалось
Вверху репозитория: **Commits → рядом с последним коммитом «…» → Revert**. Сайт вернётся к прошлой рабочей версии.

cargo-calc.ru/
├── cargo.html          ← заменяется (тонкая оболочка, грузит calc/*)
├── index.html
├── account.html
├── admin.html
├── pay.html
├── nav.js              ← остаётся, его грузят все страницы
├── styles.css          ← остаётся для старых страниц
├── sale-config.js
├── manifest.json
├── app.js, box.js, calc.js, engine.js, money.js,
│   icons.js, modal.js, export.js, labels.js,
│   cart.js, cart-extra.js, check.js, perf.js, analytics.js   ← остаются, но больше не используются
└── calc/               ← НОВАЯ папка, 6 новых файлов
    ├── calc.css
    ├── core.js
    ├── engine.js
    ├── views.js
    ├── actions.js
    └── app.js
