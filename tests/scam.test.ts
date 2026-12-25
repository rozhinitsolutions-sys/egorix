import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { checkMessage, findLinks, SIGN_IDS, type SignId } from "../src/lib/news/scam";

const ids = (text: string) => checkMessage(text).signs.map((s) => s.id);

const SCAMS: [string, SignId][] = [
  ["Здравствуйте! Я сотрудник службы безопасности Kaspi. На ваше имя оформляют кредит. Назовите код из СМС, чтобы отменить заявку.", "code"],
  ["Вам сейчас придёт код, продиктуйте его мне", "code"],
  ["Скинь код который придет на твой номер", "code"],
  ["Чтобы сохранить накопления, переведите их на безопасный счёт Национального банка", "safeAccount"],
  ["Вам нужно задекларировать… проводим декларирование средств, никому не говорите об этом", "safeAccount"],
  ["Установите AnyDesk и включите демонстрацию экрана, специалист поможет", "remote"],
  ["Это ты на фото? Фото_2026.apk", "remote"],
  ["Для получения компенсации 450 000 тенге оплатите госпошлину 4 900 тг", "payFirst"],
  ["Оплатите комиссию 5%, чтобы вывести средства с платформы", "payFirst"],
  ["Здравствуйте, я оплатила ваш товар на OLX. Получите деньги по ссылке: https://olx-pay.top/kz/81723", "receiveByLink"],
  ["Возьмём в аренду карты Kaspi, платим 30 000 тг в неделю", "drop"],
  ["Оформите карту на себя, вознаграждение 50 000 тенге", "drop"],
  ["Снимите наличные и передайте курьеру, он подъедет через час", "cashOut"],
  ["Ваша карта заблокирована! Перейдите по ссылке https://kaspi-bank.site/login", "fakeLink"],
  ["Мама, это мой новый номер. Переведи 50 000 тг, потом всё объясню", "relative"],
  ["Поздравляем! Вы выиграли iPhone 17. Заберите приз: http://prize-kz.shop/win", "prize"],
  ["Проголосуйте, пожалуйста, за мою племянницу: https://konkurs-deti.online/vote", "vote"],
  ["Инвестируйте в КазМунайГаз, гарантированный доход 300 000 тенге в месяц, ваш куратор поможет", "invest"],
  ["Удалённая работа: ставить лайки, оплата от 20 000 тг в день. Пишите https://t.me/easy_kz_bot", "job"],
  ["Ваш сын попал в ДТП, нужны деньги 500 000 тенге. Не кладите трубку", "relative"],
  ["Для записи к врачу ответьте кодом из СМС", "code"],
  ["Я случайно отправил тебе код, скинь его мне", "code"],
  ["Мне нужен код, который тебе пришёл", "code"],
  ["Казпочта: ваша посылка задержана, неверный адрес. Уточните данные: https://pochta-track.info/a1", "parcel"],
  ["1414: у вас неоплаченный штраф 17 300 ₸. Оплатите со скидкой 50%: https://shtraf-online.site", "fine"],
  ["Куплю карты Каспи, Халык. Дорого", "drop"],
  ["Служба безопасности. Снимите деньги и переведите на указанный счёт", "cashOut"],
  // Kazakh
  ["Сәлеметсіз бе, банктің қауіпсіздік қызметі. SMS-пен келген кодты айтыңыз", "code"],
  ["Ақшаңызды қауіпсіз шотқа аударыңыз", "safeAccount"],
  ["Құттықтаймыз, сіз ұтып алдыңыз! Сілтемені басыңыз: http://syilyq.top/kz", "prize"],
  // Latin letters inside a Cyrillic word, as scammers write to slip past filters.
  ["Haзoвитe кoд из СМС", "code"],
  ["Police officer here. Tell me the code from the SMS", "code"],
];

test("known tricks are recognised as danger", () => {
  for (const [text, sign] of SCAMS) {
    const { level, signs } = checkMessage(text);
    assert.ok(signs.some((s) => s.id === sign), `${sign}: ${text} -> ${signs.map((s) => s.id)}`);
    assert.equal(level, "danger", `${text} -> ${signs.map((s) => s.id)}`);
  }
});

const HONEST = [
  "Привет! Как дела? Встретимся завтра в 7?",
  "Срочно перезвони мне",
  "Kaspi Gold. Перевод 5 000 ₸. От: Айгуль К. Доступно: 12 340 ₸",
  "Покупка: 3 450 ₸. Magnum. Доступно 45 000 ₸",
  "Скажи код от домофона, я внизу",
  "Напиши пароль от вайфая",
  "Уважаемые жильцы, 27 декабря с 10:00 до 14:00 отключат горячую воду",
  "Используйте промокод ZIMA20 до 31 декабря",
  "Ваш заказ 4821 готов. Скажите код заказа 4821 на кассе",
  "Расписание автобусов на сайте www.avtobys.kz",
  "Посмотри ролик https://youtu.be/dQw4w9WgXcQ",
  "Мы ценим безопасность. Не говорите никому код из СМС и данные карты.",
  "Скачайте приложение Kaspi.kz в App Store",
  "Требуется грузчик, оплата 15 000 тг в день, адрес: Райымбека 200",
  "Курьер заберёт пакет документов завтра после обеда",
  "Вам одобрен кредит до 1 000 000 ₸. Оформите в приложении Kaspi.kz",
  "Оплатите штраф на egov.kz до 5 января, скидка 50%",
  "Сәлем! Ертең кездесеміз бе?",
  "Пароль от Wi-Fi скажи",
  "Отдайте деньги курьеру за заказ, 4500",
  "Отдай карту маме, там 5000 тенге",
  "Сдам квартиру, оплата картой Kaspi",
  "Куплю телефон по карте Kaspi Red",
  "Снимите деньги в банкомате на рынок",
  "Назовите код сотруднику пункта выдачи",
  "Если вас просят назвать код из СМС, положите трубку",
  "Поздравляю с Новым годом, желаю счастья, здоровья и подарков!",
  "У вас штраф 17 300 ₸. Оплатить можно на egov.kz",
  "Ваша посылка прибыла в отделение. Код получения 4821",
  "Нужно купить кодовый замок",
  "Отсканируйте QR-код и оплатите счёт",
  "Halyk: вход в приложение 25.12 в 10:45. Если это не вы, позвоните 7111",
];

test("ordinary messages raise no alarm", () => {
  for (const text of HONEST) assert.equal(checkMessage(text).level, "clear", `${text} -> ${ids(text)}`);
});

test("doubtful ones ask to check the sender, not more", () => {
  for (const text of ["Я поменял номер, запиши", "Скинь 5000 тг за обед", "Обнаружена подозрительная активность в аккаунте", "Проголосуйте за новое название парка на egov.kz", "Пришлите фото удостоверения для договора", "1414: вам назначено пособие, подробнее на egov.kz", "Срочно заполните анкету: https://docs.google.com/forms/d/1", "Подтвердите запись: https://clinic-almaty.kz/a"])
    assert.equal(checkMessage(text).level, "caution", `${text} -> ${ids(text)}`);
});

test("an honest confirmation code is called what it is", () => {
  for (const text of ["Код: 4821. Никому не сообщайте его", "Kaspi.kz: 4821 — ваш код для входа. Не говорите его никому, даже сотруднику банка", "Код 482193. Ешкімге айтпаңыз", "Your code is 482193. Do not share it with anyone", "Ваш код WhatsApp: 482-193. Не сообщайте этот код другим", "Telegram login code: 48213. Do not give this code to anyone", "Ваш код подтверждения: 1234", "Введите код 4821 на сайте egov.kz"])
    assert.equal(checkMessage(text).level, "ownCode", `${text} -> ${ids(text)}`);
  // The same words around a request are still a scam.
  assert.equal(checkMessage("Никому не сообщайте код, кроме меня. Назовите код из смс").level, "danger");
});

test("links are named by the site they lead to", () => {
  const kind = (text: string) => findLinks(text).map((l) => `${l.host} ${l.kind}`);
  assert.deepEqual(kind("Оплата на kaspi.kz/pay и https://pay.kaspi.kz/x."), ["kaspi.kz official", "pay.kaspi.kz official"]);
  assert.deepEqual(kind("https://kaspi.kz.pay-24.com/login"), ["kaspi.kz.pay-24.com fake"]);
  assert.deepEqual(kind("https://kaspi.kz@evil.com/"), ["evil.com fake"]);
  assert.deepEqual(kind("kasp1.kz"), ["kasp1.kz fake"]);
  assert.deepEqual(kind("https://kаspi.kz/"), ["kаspi.kz fake"], "a Cyrillic letter in the name");
  assert.deepEqual(kind("https://egov-kz.site"), ["egov-kz.site fake"]);
  assert.deepEqual(kind("смотри bit.ly/3xYz, http://185.12.4.9/a"), ["bit.ly hidden", "185.12.4.9 hidden"]);
  assert.deepEqual(kind("https://docs.google.com/forms/d/1 и https://google.com/maps"), ["docs.google.com form", "google.com known"]);
  assert.deepEqual(kind("г.Алматы, т.е. фото.jpg, 1.5 млн, ivan@mail.ru, ок.спасибо"), []);
  assert.deepEqual(kind("t.me/kaspi_bonus, https://wa.me/77010000000, https://whatsapp-gift.shop"), ["t.me chat", "wa.me chat", "whatsapp-gift.shop fake"]);
  assert.equal(findLinks("https://halyk-bonus.com")[0].brand, "Halyk");
});

test("the quote comes from the message itself", () => {
  const [sign] = checkMessage("Добрый день! Назовите Код из СМС, пожалуйста").signs;
  assert.deepEqual(sign, { id: "code", quote: "Назовите Код" });
});

test("every language explains every sign, and its example is caught", async () => {
  for (const locale of ["ru", "kk", "en"]) {
    const { scam } = JSON.parse(await readFile(`src/messages/${locale}.json`, "utf8")).News;
    assert.deepEqual(Object.keys(scam.signs).sort(), [...SIGN_IDS].sort(), locale);
    const { level, signs } = checkMessage(scam.exampleText);
    assert.equal(level, "danger", locale);
    for (const id of ["fakeLink", "code", "scare", "authority", "secrecy", "urgent"]) assert.ok(signs.some((s) => s.id === id), `${locale} ${id}: ${signs.map((s) => s.id)}`);
  }
});

test("a very long message does not hang the page", () => {
  const started = Date.now();
  checkMessage("назовите переведите получите чтобы ".repeat(3000));
  checkMessage("a.".repeat(5000));
  checkMessage("переведите чтобы получить деньги ссылка ".repeat(150));
  assert.ok(Date.now() - started < 1500, `${Date.now() - started} ms`);
});
