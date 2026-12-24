/* sale-config.js — единственное место, где правятся реквизиты, контакты и адрес API.
   Тарифы здесь НЕ хранятся: источник истины — сервер /public/config (config.js). */
window.SALE = {
  api: 'https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net',
  passHash: "0",
  allowDemo: true,
  demoBoxLimit: 2,
  admins: ["verhozik@gmail.com"],
  contacts: {
    mail: "cargo-calc@yandex.ru",
    ownerName: "Карго Калькулятор"
  },
  requisites: {
    type: "Индивидуальный предприниматель",
    name: "ИП Верхозина И.С.",
    inn: "381009739206",
    ogrnip: "322508100061052",
  },
  legal: "Оплата принимается через интернет-эквайринг Т-Банка. Чеки формируются и направляются покупателю банком."
};
