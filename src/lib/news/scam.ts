/**
 * Finds known tricks of scammers in a message somebody received. Runs in the
 * reader's browser: the text is not sent anywhere and costs nothing.
 *
 * Weights: 3 = nobody honest asks for this, 2 = typical of scams but possible
 * in an honest message, 1 = matters only together with something else.
 */
export const SIGN_IDS = [
  "code", "safeAccount", "remote", "secrecy", "payFirst", "receiveByLink", "drop", "cashOut", "fakeLink", "hiddenLink", "openLink",
  "scare", "blocked", "parcel", "fine", "authority", "relative", "moneyAsk", "cardNumber", "idPhoto", "prize", "payout", "invest", "bigName", "job", "vote", "lure", "app", "urgent",
] as const;
export type SignId = (typeof SIGN_IDS)[number];

export type Sign = { id: SignId; /** The words of the message that gave it away. */ quote: string };
export type LinkKind = "official" | "known" | "chat" | "form" | "unknown" | "hidden" | "fake";
export type MessageLink = { host: string; kind: LinkKind; /** The company whose name the address borrows. */ brand?: string };
export type ScamLevel = "danger" | "caution" | "ownCode" | "clear";
export type ScamCheck = { level: ScamLevel; signs: Sign[]; links: MessageLink[] };

const DANGER = 3;

/** Kazakh letters and Latin look-alikes are brought to one alphabet, one character for one, so that quotes can be cut from the original. */
const BASE: Record<string, string> = { ё: "е", қ: "к", ң: "н", ғ: "г", ө: "о", ұ: "у", ү: "у", ә: "а", і: "и", һ: "х" };
const LOOKALIKE: Record<string, string> = { a: "а", b: "в", c: "с", e: "е", h: "н", i: "и", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у" };

function normalize(text: string): string {
  const lower = text.toLowerCase();
  const out = lower.replace(/[a-zа-яёқңғөұүәіһ]+/g, (word) => {
    const mixed = /[a-z]/.test(word) && /[^a-z]/.test(word);
    return [...word].map((ch) => BASE[ch] ?? (mixed ? LOOKALIKE[ch] : undefined) ?? ch).join("");
  });
  return out.length === text.length ? out : text;
}

/** `_n_` in a pattern means "up to n characters of the same sentence". A pattern starts at the beginning of a word. */
function rule(...patterns: string[]): RegExp {
  const body = patterns.map((p) => p.replace(/_(\d+)_/g, "[^.!?\\n]{0,$1}").replace(/ /g, "\\s+")).join("|");
  return new RegExp(`(?:^|[^а-яa-z0-9])(${body})`, "g");
}

const PAY = "(?:оплати|оплатить|внесите|внести|переведите|перевести|заплати|заплатить|перечислите|перечислить|пополните|пополнить)";
const PRIZE = "приз(?:а|ы|ом|ер[а-я]*)?(?![а-я])";
const WINNINGS = `(?:${PRIZE}|выигрыш|кредит|займ|компенсац|выплат|деньг|денег|средств|прибыл|наследств)`;
const SUM = "(?:\\d[\\d ,]*(?:тенге|тг|₸|тыс|мын|к(?![а-я])|000)|\\d{4,}|деньг|денег|предоплат|аванс|задаток)";
const CODE = "(?:код(?:а|у|ы|ом|ов)?(?![а-я])|парол[а-я]*|пин(?![а-я])|cvv|cvc|три цифры|срок действия)";
const BANK_CARD = "(?:банковск[а-я]* карт|карт[а-я]* (?:kaspi|каспи|halyk|халык|любого банка|банка|банков)|(?:kaspi|каспи|halyk|халык) карт)";

/** Pay by the day is ordinary; pay by the day for nothing in particular is bait. */
const DAILY = "\\d[\\d ,.]*(?:тенге|тг|₸|тыс)_15_(?:в день|за день|ежедневно|в час|за час|в сутки)";
const AT_HOME = "(?:без опыта|на дому|из дома|с телефона|онлайн|удаленн)";

type Rule = {
  id: SignId;
  weight: number;
  find: RegExp;
  /** Means something only next to a link to a site nobody knows. */
  needsLink?: true;
  /** Returns true when the found words are harmless after all. */
  harmless?: (before: string, found: string, after: string) => boolean;
};

const NEGATED = /(?:^|[^а-яa-z])(?:не|never|not|don't|dont)\s+$/;
/** "If somebody asks you to tell the code…": a warning, not a request. */
const WARNING = /(?:прос[а-я]*|нельзя|не (?:нужно|надо|стоит|следует))\s+(?:(?:вас|вам|тебя)\s+)?$/;
/** Codes and passwords people do tell each other. */
const EVERYDAY_CODE = "домофон|подъезд|двер|ворот|калитк|товар|город|стран|сейф|заказ|вай|wi-?fi|скидк";

const RULES: Rule[] = [
  {
    id: "code",
    weight: 3,
    find: rule(
      "(?:назовите|назови|сообщите|сообщи|продиктуйте|продиктуй|диктуйте|диктуй|пришлите|пришли|присылайте|отправьте|отправь|скажите|скажи|скиньте|скинь|перешлите|перешли|введите|введи|укажите|укажи|напишите|напиши|ответьте|ответь|подскажите|подскажи|передайте|сбросьте|вышлите|назвать|сообщить|продиктовать|прислать|отправить|сказать|ввести|указать|переслать|скинуть|говорите|говори|сообщайте|называйте|вводите|присылай|кидай|кидайте|скидывай|скидывайте|дай|дайте|нужен|нужно|жду)(?![а-я])_40_" + CODE,
      "(?:код|парол|пин|cvv|cvc)[а-я]*(?![а-я])_30_(?:назовите|сообщите|продиктуйте|диктуйте|пришлите|отправьте|скажите|скажи|скиньте|скинь|перешлите)(?![а-я])",
      "(?:код|парол|пин|cvv|cvc)[а-я]*(?![а-я])_30_(?:айтыныз|айтып|айтшы|жибери[нп][а-я]*|жибер(?![а-я])|жазыныз|енгизини[а-я]*|хабарланыз|бериниз)",
      "(?:send|tell|share|give|enter|provide|forward)_30_(?:code|password|pin(?![a-z])|cvv|cvc)",
    ),
    harmless: (before, found, after) =>
      NEGATED.test(before) ||
      WARNING.test(before) ||
      new RegExp(`(?:промо-?|штрих-?|qr-?)код|${EVERYDAY_CODE}`).test(found) ||
      // The message itself brings a code: it is given, not asked for.
      /^[\s:=\-–—«"№]*\d{3,8}/.test(after) ||
      new RegExp(`^\\s*(?:(?:от|для|к)\\s+)?(?:${EVERYDAY_CODE})`).test(after) ||
      /^(?:\s+[а-я]+){0,3}\s+(?:пункт[а-я]* выдачи|касс[а-я]*|постамат[а-я]*)/.test(after),
  },
  {
    id: "safeAccount",
    weight: 3,
    find: rule(
      "(?:безопасн|резервн|защищенн|защитн)[а-я]* (?:банковск[а-я]* )?(?:счет|ячейк)[а-я]*",
      "декларир[а-я]* (?:ваши |ваших |своих |свои )?(?:средств|денег|деньг|сбережен|счет)[а-я]*",
      "обезопас[а-я]* (?:ваши |свои )?(?:средств|деньг|сбережен|накоплен)[а-я]*",
      "(?:кауипсиз|резервтик|сактык) (?:банк )?(?:шот|есепшот)[а-я]*",
      "(?:safe|secure) account",
    ),
  },
  {
    id: "remote",
    weight: 3,
    find: rule(
      "any\\s?desk|team\\s?viewer|rust\\s?desk|air\\s?droid|ammyy|quick\\s?support|энидеск|анидеск|тимвьювер|растдеск",
      "(?:демонстрац|трансляц)[а-я]* (?:своего |вашего )?экрана",
      "(?:включите|включи|покажите|покажи|поделитесь|поделись)_20_экран[а-я]*",
      "(?:установ|скача|включ|предостав|откро|разреш|дайте|дать)[а-я]*_40_удаленн[а-я]* (?:доступ|управлен)[а-я]*",
      "экран[а-я]* (?:корсет|болис|косы)[а-я]*",
      "share your screen|screen sharing",
      "[^\\s]*\\.apk(?![a-z])",
    ),
  },
  {
    id: "payFirst",
    weight: 3,
    find: rule(
      `${PAY}_60_(?:чтобы|для)_20_(?:получ|вывест|вывод|зачисл|выдач|разблокир)[а-я]*_30_${WINNINGS}[а-я]*`,
      `(?:чтобы|для)_10_(?:получ|вывест|вывод|зачисл|выдач|разблокир)[а-я]*_30_${WINNINGS}[а-я]*_60_${PAY}`,
      "(?:утыс|жулде|несие|отемакы|акша|сыйлык)[а-я]*_40_(?:алу|шыгару) ушин_60_(?:толе|аудар)[а-я]*",
      "(?:pay|send)_40_(?:fee|tax|deposit)_40_to (?:receive|claim|unlock|withdraw)",
    ),
  },
  {
    id: "receiveByLink",
    weight: 3,
    find: rule(
      "(?:получ|принят|прими|зачисл|забер|забрать)[а-я]* (?:вашу |свою |ваши |свои )?(?:оплат|деньг|средств|перевод|платеж)[а-я]*_60_(?:ссылк[а-я]*|https?|(?:данные|номер) (?:вашей |своей )?карты)",
      "(?:акша|толем|аударым)[а-я]*_30_(?:алу|кабылдау)[а-я]*_40_силтеме[а-я]*",
    ),
  },
  {
    id: "drop",
    weight: 3,
    find: rule(
      // "Куплю по карте Kaspi" is about paying, so no prepositions in between.
      `(?:аренд|сдай|сдам|сдать|сдавать|выкуп|скуп|куплю|купим|продай|продам|продать)[а-я]*(?: (?!(?:по|на|с|со|через|за) |оплат)[а-я]+){0,3} ${BANK_CARD}[а-я]*`,
      "аренд[а-я]* карт[ыу]?(?![а-я])|карт[ыу]?(?![а-я]) в аренду",
      "(?:оформ|откро)[а-я]*_25_(?:карт|счет)[а-я]* на (?:себя|свое имя|ваше имя)_60_(?:плат|вознагражд|тенге|тг|₸|\\d{4,})",
      "(?:передай|передать|отдай|отдать)[а-я]*_10_(?:банковск[а-я]* )?карт[уы](?![а-я])_40_(?:заплат|платим|плачу|вознагражд|за \\d)[а-я]*",
      "карта[а-я]*_25_(?:жалга|сатып ал|сатам)[а-я]*_60_(?:тенге|тг|₸|толе)[а-я]*",
    ),
  },
  {
    id: "cashOut",
    weight: 3,
    find: rule(
      "(?:снимите|снять|обналичьте|обналичить)_20_(?:наличн|деньг|средств)[а-я]*_60_(?:курьер|через банкомат|на (?:указанн|нов|безопасн|друг|эт)[а-я]* счет)[а-я]*",
      "(?:передайте|передать|отдайте|отдать)_25_(?:наличн|деньг|денег)[а-я]*_25_(?:курьер|инкассатор|доверенн)[а-я]*",
      "курьер[а-я]*_40_(?:заберет|забрать)_20_(?:деньг|наличн)[а-я]*",
      "(?:оформите|оформить|взять|возьмите)_20_(?:встречн|зеркальн|перекрыва|аннулир)[а-я]* (?:кредит|займ)[а-я]*",
      "акшаны_30_курьер[а-я]*_20_(?:бер|тапсыр)[а-я]*",
    ),
    // Cash on delivery.
    harmless: (before, found, after) => /заказ|товар|покупк|при получении|тапсырыс/.test(before.slice(-60) + found + after.slice(0, 60)),
  },
  {
    id: "secrecy",
    weight: 2,
    find: rule(
      "никому (?:ничего |об этом |про это )?не (?:говор|рассказ|сообщ|разглаш)[а-я]*(?: об этом| о разговоре| о звонке)?",
      "не (?:клади|вешай|бросай|сбрасывай)[а-я]* (?:трубк|звонок)[а-я]*",
      "не (?:говор|сообщ|рассказыв|звон|обращ)[а-я]*_25_(?:родн|близк|родствен|муж|жен|детям|маме|папе|полици|в банк|банку)[а-я]*",
      "подписк[а-я]* о неразглашении",
      "(?:ешкимге|туыстарыныз[а-я]*) (?:айтпа|билдирме|хабарлама)[а-я]*",
      "тутканы койма[а-я]*",
      "(?:do not|don't|dont) (?:tell (?:any|your)|hang up)[a-z]*",
    ),
    // "Tell nobody the code" is what honest banks write; "tell nobody about this" is not.
    harmless: (before, found, after) =>
      /код|code|парол|пин|cvv|cvc|смс|sms|данные|карт/.test(/(?:об этом|о разговоре|о звонке)$/.test(found) ? after.slice(0, 12) : before.slice(-60) + after.slice(0, 40)),
  },
  {
    id: "scare",
    weight: 2,
    find: rule(
      "уголовн[а-я]* (?:дел|ответствен|преслед)[а-я]*",
      "(?:на ваше имя|на вас)_40_(?:кредит|займ|оформ|доверенност|заявк)[а-я]*",
      "(?:кредит|займ|доверенност|заявк)[а-я]*_25_(?:на ваше имя|на вас(?![а-я]))",
      "(?:подозрительн|мошенническ|несанкционир)[а-я]* (?:операц|транзакц|перевод|активност|вход|списан|действ)[а-я]*",
      "попытк[а-я]* (?:входа|взлома|списания|перевода|оформ[а-я]*)",
      "следственн[а-я]* эксперимент[а-я]*",
      "взлом[а-я]*_15_(?:ваш|аккаунт|кабинет)[а-я]*|(?:ваш|аккаунт|кабинет)[а-я]*_15_взлом[а-я]*",
      "атыныз[а-я]*_40_(?:несие|кредит|карыз)[а-я]*",
      "кылмыстык ис[а-я]*|кудикти (?:операц|аударым|арекет)[а-я]*",
      "criminal case|suspicious (?:activity|transaction|login)",
    ),
  },
  {
    id: "blocked",
    weight: 2,
    find: rule(
      "(?:карт|счет|аккаунт|профил|кабинет|whatsapp|телеграм|telegram|sim|сим|номер)[а-я-]*_40_(?:заблокирован|заблокируют|(?:будет|будут) (?:заблокир|отключ|удал)|приостановлен|ограничен)[а-я]*",
      "(?:карта|шот|аккаунт|номир)[а-я]*_30_бугаттал[а-я]*",
      "(?:account|card)_30_(?:blocked|suspended|limited)",
    ),
  },
  {
    id: "relative",
    weight: 2,
    find: rule(
      "это (?:мой|моя) нов[а-я]* (?:номер|симк?)[а-я]*",
      "(?:сменил|поменял)[а-я]* номер",
      "(?:попал|попала|попали)_15_(?:аварию|дтп|беду|полици|больниц)[а-я]*|сбил[а]? человек[а-я]*",
      "жана номир[а-я]*|аварияга тус[а-я]*|жол апат[а-я]*",
      "(?:this is )?my new number",
    ),
  },
  {
    id: "prize",
    weight: 2,
    find: rule(
      "вы (?:выиграли|стали победител|победили|стали обладател)[а-я]*",
      `поздравля[а-я]*_60_(?:выигр[а-я]*|победител[а-я]*|${PRIZE})`,
      `(?:получите|получить|заберите|забрать|забери|получи) (?:ваш |свой )?(?:${PRIZE}|выигрыш|подарок)`,
      "(?:вам|тебе) (?:подарок|подарили|дарим|дарят)",
      "(?:бесплатн|подар)[а-я]*_20_(?:telegram|телеграм) (?:premium|премиум)|(?:telegram|телеграм) (?:premium|премиум)_20_(?:бесплатн|подар)[а-я]*",
      "утып алдыныз|сиз (?:женимпаз|жендиниз|уттыныз)|жулде[а-я]*_20_(?:алыныз|иеси)[а-я]*|сыйлык[а-я]*_20_(?:алыныз|иеси)[а-я]*",
      "you(?:'ve| have)? won|claim your (?:prize|gift|reward)",
    ),
  },
  {
    id: "invest",
    weight: 2,
    find: rule(
      "гаранти[а-я]*_15_(?:доход|прибыл|заработ|выплат)[а-я]*",
      "(?:доход|прибыл)[а-я]*_30_без риск[а-я]*|без риск[а-я]*_40_(?:доход|прибыл|заработ)[а-я]*",
      "(?:удво|утро)[а-я]*_15_(?:деньг|вложен|сумм|депозит|капитал)[а-я]*|пассивн[а-я]* доход[а-я]*",
      "кепилди[а-я]* (?:табыс|пайда)[а-я]*",
      "guaranteed (?:income|profit|return)|double your money",
    ),
  },
  {
    id: "bigName",
    weight: 2,
    find: rule(
      "(?:инвест|вложи|вклад)[а-я]*_60_(?:казмунайгаз|самрук|тенгизшевройл|газпром|tesla|тесла|илон|маск|токаев)[а-я]*",
      "(?:казмунайгаз|самрук|тенгизшевройл|газпром)[а-я]*_60_(?:инвест|вложи|доход|прибыл|платформ)[а-я]*",
      "(?:куратор|наставник)[а-я]*_40_(?:трейд|крипт|бирж|инвест|заработ)[а-я]*",
    ),
  },
  {
    id: "job",
    weight: 2,
    find: rule(
      "став[а-я]*_10_лайк[а-я]*|(?:лайк|отзыв|задани)[а-я]*_40_(?:деньг|оплат|платим|плачу|заработ|тенге|тг|₸)[а-я]*",
      "(?:просты|легки|несложны)[а-я]* задани[а-я]*",
      `${DAILY}_60_${AT_HOME}[а-я]*|${AT_HOME}[а-я]*_60_${DAILY}`,
      "кунине_10_\\d[\\d ,.]*(?:тенге|тг|₸|мын)_60_(?:уйден|телефон|онлайн|тажирибе)[а-я]*",
    ),
  },
  { id: "vote", weight: 2, find: rule("проголосу[а-я]*", "голосован[а-я]*_40_(?:ссылк|https?|конкурс)[а-я]*", "дауыс бер[а-я]*", "vote for (?:my|our)") },
  { id: "lure", weight: 2, find: rule("это (?:не )?(?:ты|вы|твое|твоя|ваше)_15_(?:фото|видео|ролик)[а-я]*", "(?:ты|вы|тебя|вас) (?:здесь |тут )?(?:есть )?на (?:этом |этих )?(?:фото|видео)[а-я]*", "бул (?:сен|сиз)[а-я]*_15_(?:фото|видео|сурет)[а-я]*", "is this you") },
  {
    id: "payout",
    weight: 1,
    find: rule(
      "(?:положен|начислен|назначен|одобрен|полагается|доступн|оформите|получите|получить)[а-я]*_30_(?:выплат|компенсац|пособи|соцвыплат|(?:социальн|материальн)[а-я]* помощ)[а-я]*",
      "единовременн[а-я]* выплат[а-я]*",
      "(?:отемакы|жардемакы|толем)[а-я]*_30_(?:тагайындал|алыныз|алу)[а-я]*",
    ),
  },
  {
    id: "authority",
    weight: 1,
    find: rule(
      "следовател[а-я]*|(?:финансов[а-я]* мониторинг|прокуратур|антикор)[а-я]*",
      "сотрудник[а-я]* (?:полици|кнб|нацбанк|национального банка|банка|службы безопасности)[а-я]*",
      "служб[а-я]* (?:безопасности|поддержки)(?: (?:банка|kaspi|каспи|halyk|халык|whatsapp|telegram))?",
      "(?:капитан|майор|лейтенант|департамент)[а-я]* (?:полиции|юстиции)",
      "тергеуши[а-я]*|(?:банк|полиция|укк|кауипсиздик)[а-я]* кызмет[а-я]*",
      "police officer|security department|bank employee",
    ),
  },
  {
    id: "moneyAsk",
    weight: 1,
    find: rule(
      `(?:займи|одолжи|займешь|одолжишь|выручи|выручай|скинь|скиньте|закинь|кинь|перекинь|переведи|переведите|переведешь|отправь|отправьте|перечисли|перечислите|пополните|внесите|оплатите|заплатите)[а-я]*_40_${SUM}`,
      "карызга_20_(?:бер|аудар)[а-я]*",
      "(?:акша|\\d[\\d ]*(?:тг|тенге|мын))[а-я]*_20_(?:аударыныз|аударып|аудара|салып жибер|жиберини|салыныз)[а-я]*",
      "send_20_(?:money|\\$|\\d{3,})",
    ),
  },
  { id: "cardNumber", weight: 1, find: rule("(?:скин|скаж|назов|сообщ|пришл|отправ|напиш|введ|укаж|подскаж)[а-я]*_25_(?:номер|данные|реквизиты) (?:вашей |своей |твоей |банковской )?карт[а-я]*", "карта[а-я]* (?:номир|дерек)[а-я]*_20_(?:жиберини|айтыныз|жазыныз)[а-я]*", "(?:send|tell|enter)_20_card number"), harmless: (before) => NEGATED.test(before) },
  { id: "idPhoto", weight: 2, find: rule("(?:пришл|скин|отправ|вышл|сфотограф|скаж|назов|сообщ|продикт)[а-я]*_30_(?:удостоверен|паспорт|иин|эцп)[а-я]*", "(?:куалик|жсн|эцк)[а-я]*_30_(?:жибери|салыныз|айтыныз)[а-я]*", "(?:send|share)_20_(?:passport|id card)"), harmless: (before) => NEGATED.test(before) },
  {
    id: "parcel",
    weight: 2,
    needsLink: true,
    find: rule(
      "(?:посылк|отправлени)[а-я]*_60_(?:задерж|не доставлен|не удалось|неверн|таможн|пошлин|доплат|возвращ|уточн)[а-я]*",
      "салемдеме[а-я]*_60_(?:кидир|жеткизилме|кате|толе|накты|кайтар)[а-я]*",
      "(?:parcel|package)_60_(?:held|failed|customs|fee|incomplete|wrong address)",
    ),
  },
  {
    id: "fine",
    weight: 2,
    needsLink: true,
    find: rule(
      "(?:у вас|неоплаченн|просроченн|непогашенн|имеется|обнаружен|выписан)[а-я]*_30_(?:штраф|задолженност|долг(?:а|и|ов)?(?![а-я]))[а-я]*",
      "(?:штраф|задолженност)[а-я]*_40_(?:со скидкой|оплатите|погасите)",
      "(?:айыппул|берешек)[а-я]*",
      "unpaid (?:fine|debt|toll)|you have a_20_fine",
    ),
  },
  {
    id: "openLink",
    weight: 0,
    needsLink: true,
    find: rule(
      "(?:перейдите|перейди|пройдите|пройди|нажмите|нажми|кликните|откройте|открой|зайдите|зайди|заходите|подтвердите|подтверди|уточните|заполните|обновите|войдите|авторизуйтесь|зарегистрируйтесь)(?![а-я])",
      "(?:отиниз|басыныз|ашыныз|толтырыныз|растаныз|кириниз|тиркелиниз)(?![а-я])",
      "(?:click|tap|follow|open|confirm|verify|update|log in|sign in|visit)(?![a-z])",
    ),
  },
  // A shop may well offer its app; the danger is an app from an unknown address.
  { id: "app", weight: 1, needsLink: true, find: rule("(?:установ|скача)[а-я]*_40_(?:приложен|программ|файл)[а-я]*", "(?:косымша|программа|файл)[а-я]*_30_(?:жукте|орнат)[а-я]*", "(?:install|download)_30_(?:app|file)") },
  { id: "urgent", weight: 1, find: rule("срочно|немедленно|успейте", "в течени[еи] \\d+\\s?(?:мин|час)[а-я]*", "только сегодня|последн(?:ий|яя) (?:день|шанс|возможност)[а-я]*", "иначе_30_(?:заблокир|штраф|спиш|суд|арест|отключ)[а-я]*", "шугыл[а-я]*|тез арада|дереу|бугин гана", "urgent|immediately|within \\d+ (?:minutes|hours)") },
];

const FOLLOW_LINK = rule("(?:перейд|пройд|нажм|кликн|откро)[а-я]*_25_ссылк[а-я]*", "силтеме[а-я]*_20_(?:отини|басыныз|ашыныз)[а-я]*", "(?:click|follow|open)_15_link");

const BRANDS: { name: string; match: RegExp; sites: string[] }[] = [
  { name: "Kaspi", match: /kaspi/, sites: ["kaspi.kz"] },
  { name: "Halyk", match: /halyk|homebank/, sites: ["halykbank.kz", "homebank.kz", "halykmarket.kz", "halykfinance.kz", "halyklife.kz", "halykinsurance.kz", "halykbank.com"] },
  { name: "eGov", match: /egov/, sites: ["egov.kz"] },
  { name: "gov.kz", match: /(?:^|[.-])gov-?\.?kz/, sites: ["gov.kz"] },
  { name: "ЕНПФ", match: /enpf/, sites: ["enpf.kz"] },
  { name: "Казпочта", match: /(?:kaz|qaz|kz)-?po(?:st|cht)|post-?kz/, sites: ["kazpost.kz", "qazpost.kz", "post.kz"] },
  { name: "OLX", match: /(?:^|[.-])olx/, sites: ["olx.kz", "olx.uz", "olx.ua", "olx.pl", "olx.ro", "olx.bg", "olx.pt"] },
  { name: "WhatsApp", match: /whats-?app/, sites: ["whatsapp.com", "whatsapp.net"] },
  { name: "Telegram", match: /telegram/, sites: ["telegram.org"] },
  { name: "Wildberries", match: /wildberr/, sites: ["wildberries.ru", "wildberries.kz", "wildberries.by"] },
  { name: "Instagram", match: /instagram/, sites: ["instagram.com"] },
  { name: "Beeline", match: /beeline/, sites: ["beeline.kz", "beeline.ru", "beeline.uz", "beeline.kg"] },
  { name: "Kcell", match: /kcell/, sites: ["kcell.kz"] },
  { name: "Tele2", match: /tele2/, sites: ["tele2.kz", "tele2.ru", "tele2.com"] },
  { name: "Technodom", match: /technodom/, sites: ["technodom.kz"] },
  { name: "Sulpak", match: /sulpak/, sites: ["sulpak.kz"] },
  { name: "Air Astana", match: /air-?astana/, sites: ["airastana.com"] },
  { name: "FlyArystan", match: /fly-?arystan/, sites: ["flyarystan.com"] },
];
const KNOWN = ["youtube.com", "youtu.be", "google.com", "google.kz", "maps.app.goo.gl", "apple.com", "2gis.kz", "2gis.com", "tiktok.com", "facebook.com", "wikipedia.org", "kolesa.kz", "krisha.kz", "zoom.us", "tengrinews.kz", "nur.kz", "zakon.kz", "huawei.com", "nationalbank.kz", "post.kz", "activ.kz", "magnum.kz", "railways.kz", "egorix.vercel.app"];
/** Pages and chats anybody can make: a big name in the address says nothing about who is behind it. */
const OPEN_FORMS = ["docs.google.com", "forms.google.com", "sites.google.com", "forms.gle"];
const CHATS = ["t.me", "telegram.me", "wa.me", "api.whatsapp.com", "chat.whatsapp.com"];
const SHORTENERS = ["bit.ly", "clck.ru", "tinyurl.com", "is.gd", "goo.su", "cutt.ly", "t.ly", "rb.gy", "shorturl.at", "vk.cc", "u.to", "ow.ly", "qps.ru", "rebrand.ly", "tiny.cc", "s.id", "l.ead.me"];
/** Zones where addresses are almost free and live for a few days. */
const CHEAP_ZONE = /\.(?:top|xyz|icu|cfd|sbs|click|buzz|vip|cyou|rest|monster|quest|bond|lol|pw|cc|tk|ml|ga|gq|cf)$/;
const FILE_NAME = /\.(?:apk|pdf|jpe?g|png|heic|docx?|xlsx?|mp4|txt|zip|rar|exe)$/i;

const within = (host: string, sites: string[]) => sites.some((s) => host === s || host.endsWith(`.${s}`));

/** Every address of the message, told by the site it really leads to. */
export function findLinks(text: string): MessageLink[] {
  const links = new Map<string, MessageLink>();
  for (const raw of text.split(/[\s<>"'«»“”()]+/)) {
    const start = raw.search(/https?:\/\//i);
    const token = (start >= 0 ? raw.slice(start) : raw).replace(/[.,;:!?…]+$/, "");
    const bare = start < 0;
    // Without "https://" only things that look like an address count: "kaspi.kz/pay", not "г.Алматы" or "фото.jpg".
    if (bare && (!/^(?:[\p{L}\p{N}-]+\.)+(?:[a-z]{2,}|рф|қаз)(?:[/?#:].*)?$/iu.test(token) || !/[a-z]/i.test(token.split(/[/?#:]/)[0]) || FILE_NAME.test(token.split(/[/?#:]/)[0]))) continue;
    let url: URL;
    try {
      url = new URL(bare ? `https://${token}` : token);
    } catch {
      continue;
    }
    const host = url.hostname.replace(/^www\./, "");
    const shown = token.replace(/^https?:\/\//i, "").split(/[/?#]/)[0];
    // Digits instead of letters are a usual disguise: kasp1, 0lx.
    const plain = `${shown} ${host}`.toLowerCase().replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s");
    const brand = BRANDS.find((b) => plain.split(" ").some((h) => b.match.test(h)));
    const mixedAlphabets = shown.split(".").some((label) => /[a-z]/i.test(label) && /[а-яёқңғөұүәіһ]/i.test(label));
    let kind: LinkKind = "unknown";
    if (url.username) kind = "fake";
    else if (within(host, CHATS)) kind = "chat";
    else if (within(host, OPEN_FORMS)) kind = "form";
    else if (brand && within(host, brand.sites)) kind = "official";
    else if (brand || mixedAlphabets) kind = "fake";
    else if (within(host, SHORTENERS) || CHEAP_ZONE.test(host) || /^[\d.]+$/.test(host) || host.startsWith("[")) kind = "hidden";
    else if (within(host, KNOWN)) kind = "known";
    links.set(host, { host: host.includes("xn--") ? shown : host, kind, ...(kind === "fake" && brand ? { brand: brand.name } : {}) });
  }
  return [...links.values()];
}

function shorten(quote: string): string {
  const text = quote.replace(/\s+/g, " ").trim();
  return text.length > 90 ? `${text.slice(0, 88).trimEnd()}…` : text;
}

/** A confirmation message: it brings a code, and not one for a parcel, a discount or a door. */
function isOwnCode(text: string): boolean {
  const hasCode = /(?:код|code|парол|kod)[а-яa-z]*[^\n]{0,40}?(?:^|[^\d])\d{3,8}(?!\d)/.test(text) || /(?:^|[^\d])\d{3,8}\s*[-–—:]?\s*(?:ваш|это|your|код|is your)/.test(text);
  if (/никому|не (?:сообщ|говор|передав|называй)|ешкимге|айтпа|бермени|(?:do not|don't|never) (?:share|tell|give)/.test(text)) return hasCode;
  return hasCode && !new RegExp(`${EVERYDAY_CODE}|посылк|получени|промо|выдач|касс|регион|индекс|qr|штрих`).test(text);
}

export function checkMessage(message: string): ScamCheck {
  const text = message.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, "").slice(0, 6000);
  const plain = normalize(text);
  const links = findLinks(text);
  const signs: Sign[] = [];
  let score = 0;

  const leadsAway = links.some((l) => l.kind !== "official" && l.kind !== "known") || (links.length === 0 && FOLLOW_LINK.test(plain));
  FOLLOW_LINK.lastIndex = 0;

  for (const { id, weight, find, needsLink, harmless } of RULES) {
    if (needsLink && !leadsAway) continue;
    for (const m of plain.matchAll(find)) {
      const at = m.index + m[0].length - m[1].length;
      if (harmless?.(plain.slice(0, at), m[1], plain.slice(at + m[1].length))) continue;
      signs.push({ id, quote: shorten(text.slice(at, at + m[1].length)) });
      score += weight;
      break;
    }
  }
  const fake = links.find((l) => l.kind === "fake");
  const hidden = links.find((l) => l.kind === "hidden");
  if (fake) {
    signs.unshift({ id: "fakeLink", quote: fake.host });
    score += 3;
  } else if (hidden) {
    signs.push({ id: "hiddenLink", quote: hidden.host });
    score += 1;
  }
  // Pressure, a promise or a request that ends with a link to an unknown site is how phishing works.
  if (leadsAway && !fake && signs.some((s) => s.id !== "hiddenLink")) score += 1;

  if (score >= DANGER) return { level: "danger", signs, links };
  if (isOwnCode(plain)) return { level: "ownCode", signs: [], links };
  // Haste alone is no sign: relatives are in a hurry too.
  if (signs.some((s) => s.id !== "urgent")) return { level: "caution", signs, links };
  return { level: "clear", signs: [], links };
}
