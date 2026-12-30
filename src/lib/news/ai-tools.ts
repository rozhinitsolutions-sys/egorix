/**
 * Which AI service to take for which job. Written by hand: change an entry
 * only together with its sources and the date below.
 */
export const AI_TOOLS_UPDATED = "2026-12-27";

export const AI_KINDS = [
  { id: "chat", title: "Помощники на все случаи" },
  { id: "study", title: "Учёба и поиск ответов" },
  { id: "text", title: "Перевод, речь в текст и планы" },
  { id: "picture", title: "Картинки и презентации" },
  { id: "video", title: "Видео" },
  { id: "sound", title: "Голос и музыка" },
  { id: "code", title: "Программирование" },
] as const;

export type AiTool = {
  id: string;
  kind: (typeof AI_KINDS)[number]["id"];
  name: string;
  url: string;
  /** What it is, in one sentence. */
  what: string;
  free: string;
  /** Monthly prices: tenge where the company names them, dollars elsewhere. */
  plans: { name: string; kzt?: number; usd?: number }[];
  good: string[];
  bad: string[];
  /** What is known about Kazakh. */
  kazakh: string;
  /** A temporary offer; the page hides it after `until` (YYYY-MM-DD, inclusive). */
  offer?: { text: string; until: string };
  sources: { name: string; url: string }[];
};

export const AI_TOOLS: AiTool[] = [
  {
    id: "chatgpt",
    kind: "chat",
    name: "ChatGPT",
    url: "https://chatgpt.com",
    what: "Универсальный помощник: тексты, объяснения, картинки, разговор голосом.",
    free: "Есть, с ограничениями на файлы, картинки и голос.",
    plans: [{ name: "Go", kzt: 3390 }, { name: "Plus", kzt: 9990 }],
    good: ["Одно приложение почти для всех задач", "Цены для Казахстана указаны в тенге"],
    bad: ["На бесплатном тарифе и Go в некоторых странах показывают рекламу", "Уверенно пишет и тогда, когда ошибается"],
    kazakh: "Отвечает на казахском. Качество мы не сравнивали.",
    sources: [
      { name: "A-LUX: цены в тенге", url: "https://a-lux.kz/blog/skolko-stoit-chatgpt-v-kazahstane/" },
      { name: "CoSupport: тарифы и лимиты", url: "https://cosupport.ai/articles/chatgpt-pricing" },
      { name: "Zakon.kz: казахский язык в ChatGPT", url: "https://www.zakon.kz/nauka/6521174-kazakhskiy-yazyk-stal-odnim-iz-samykh-bystrorastushchikh-v-ChatGPT.html" },
    ],
  },
  {
    id: "gemini",
    kind: "chat",
    name: "Google Gemini",
    url: "https://gemini.google.com",
    what: "Помощник Google: ответы, тексты, картинки. Входите с обычным аккаунтом Google.",
    free: "Есть.",
    plans: [{ name: "AI Plus", kzt: 2690 }, { name: "AI Pro", kzt: 9990 }],
    good: ["Официально поддерживает казахский, на нём есть и меню", "Самая низкая цена подписки из трёх больших помощников"],
    bad: ["В проверке европейских вещателей в 2025 году чаще других ошибался в ответах о новостях", "Часть переписок могут читать сотрудники, проверяющие качество"],
    kazakh: "Поддерживается официально с декабря 2025 года.",
    offer: { text: "Студентам в Казахстане дают год AI Plus бесплатно. Оформить можно до 31 декабря 2026 года. Потом начнут списывать 2 690 ₸ в месяц, если не отключить подписку.", until: "2026-12-31" },
    sources: [
      { name: "Google: тарифы в Казахстане", url: "https://gemini.google/kz/subscriptions/?hl=ru" },
      { name: "Google: предложение студентам", url: "https://gemini.google/kz/students/?hl=ru" },
      { name: "Gov.kz: Gemini на казахском", url: "https://www.gov.kz/memleket/entities/maidd/press/news/details/1128580?lang=ru" },
      { name: "EBU: ошибки ИИ в новостях", url: "https://www.ebu.ch/research/open/report/news-integrity-in-ai-assistants" },
    ],
  },
  {
    id: "claude",
    kind: "chat",
    name: "Claude",
    url: "https://claude.ai",
    what: "Помощник компании Anthropic для текстов, документов и программирования.",
    free: "Есть, с лимитом сообщений.",
    plans: [{ name: "Pro", usd: 20 }],
    good: ["Подходит для длинных документов и кода", "Казахстан есть в официальном списке стран"],
    bad: ["Дешёвого тарифа, как у ChatGPT и Gemini, мы не нашли", "Цена в долларах, сумма в тенге зависит от курса"],
    kazakh: "Качество мы не сравнивали.",
    sources: [
      { name: "Anthropic: где доступен Claude", url: "https://www.anthropic.com/supported-countries" },
      { name: "CostGoat: тарифы", url: "https://costgoat.com/pricing/claude" },
    ],
  },
  {
    id: "deepseek",
    kind: "chat",
    name: "DeepSeek",
    url: "https://chat.deepseek.com",
    what: "Китайский помощник для текстов, учёбы и расчётов.",
    free: "Чат бесплатный.",
    plans: [],
    good: ["Не нужно платить за подписку"],
    bad: ["О том, как запретить обучение на ваших чатах, источники пишут разное", "Личные и рабочие данные туда лучше не отправлять"],
    kazakh: "Качество мы не сравнивали.",
    sources: [
      { name: "Википедия: DeepSeek", url: "https://en.wikipedia.org/wiki/DeepSeek_(chatbot)" },
      { name: "Tom's Guide: данные и обучение ИИ", url: "https://www.tomsguide.com/ai/how-to-opt-out-ai-model-data-collection" },
    ],
  },
  {
    id: "perplexity",
    kind: "study",
    name: "Perplexity",
    url: "https://www.perplexity.ai",
    what: "Поиск с готовым ответом: рядом стоят ссылки, откуда он взят.",
    free: "Есть, глубоких запросов мало.",
    plans: [{ name: "Pro", usd: 20 }],
    good: ["Ответ легко проверить по ссылкам"],
    bad: ["Ссылка ещё не значит, что ответ верный: откройте её", "Pro стоит столько же, сколько большие помощники"],
    kazakh: "Качество мы не сравнивали.",
    sources: [{ name: "Elephas: сравнение с NotebookLM", url: "https://elephas.app/blog/notebooklm-vs-perplexity" }],
  },
  {
    id: "notebooklm",
    kind: "study",
    name: "NotebookLM",
    url: "https://notebooklm.google.com",
    what: "Загружаете свои конспекты и документы, он отвечает по ним. В некоторых обзорах его уже называют Gemini Notebook.",
    free: "До 100 блокнотов, по 50 источников в каждом.",
    plans: [],
    good: ["Опирается на ваши файлы, поэтому удобен для подготовки к экзамену", "Может пересказать материал в виде аудиобеседы"],
    bad: ["Чего нет в файлах, то он и не подскажет"],
    kazakh: "В списках языков для аудио казахского мы не нашли.",
    sources: [
      { name: "AI Tools Digest: лимиты", url: "https://www.aitoolsdigest.com/blog/notebooklm-vs-perplexity-2026" },
      { name: "Google: языки аудиопересказов", url: "https://blog.google/technology/google-labs/notebooklm-audio-overviews-50-languages" },
    ],
  },
  {
    id: "oylan",
    kind: "chat",
    name: "Oylan",
    url: "https://issai.nu.edu.kz",
    what: "Казахстанский помощник института ISSAI при Назарбаев Университете.",
    free: "Есть бесплатный объём после регистрации на сайте ISSAI.",
    plans: [],
    good: ["Создан с упором на казахский, понимает также русский и английский", "Принимает текст, голос и картинки"],
    bad: ["Условия и лимиты на сайте могли измениться", "Известен меньше, поэтому и отзывов о нём мало"],
    kazakh: "Основной язык, понимает и латиницу.",
    sources: [
      { name: "ISSAI", url: "https://issai.nu.edu.kz/" },
      { name: "Казинформ: ИИ по-казахски", url: "https://www.inform.kz/ru/ii-po-kazahski-natsionalnie-tehnologii-kotorie-rabotayut-bez-podklyucheniya-k-seti-24e1a9" },
    ],
  },
  {
    id: "canva",
    kind: "picture",
    name: "Canva",
    url: "https://www.canva.com",
    what: "Картинки, посты и афиши из готовых шаблонов, с функциями ИИ.",
    free: "Есть, часть шаблонов и функций платная.",
    plans: [{ name: "Pro", usd: 18 }],
    good: ["Не нужно уметь рисовать", "Текст на картинке правится вручную, без ошибок ИИ"],
    bad: ["Источники называют разные цены: проверьте свою перед оплатой"],
    kazakh: "Тексты вы пишете сами. Проверьте, есть ли в шрифте буквы ә, ғ, қ.",
    sources: [{ name: "AI Stack Guides: цены", url: "https://aistackguides.com/blog/canva-pricing-2026" }],
  },
  {
    id: "capcut",
    kind: "video",
    name: "CapCut",
    url: "https://www.capcut.com",
    what: "Монтаж коротких видео на телефоне и компьютере.",
    free: "Есть, часть эффектов и функций платная.",
    plans: [{ name: "Pro", usd: 19.99 }],
    good: ["Для простого монтажа хватает бесплатной версии"],
    bad: ["Подписка дорогая, а цена зависит от страны и телефона"],
    kazakh: "Проверьте субтитры вручную: качество мы не сравнивали.",
    sources: [{ name: "Fluxnote: цены", url: "https://fluxnote.io/guides/capcut-pro-pricing-2026" }],
  },
  {
    id: "suno",
    kind: "sound",
    name: "Suno",
    url: "https://suno.com",
    what: "Песня по описанию: слова, голос и музыка.",
    free: "50 кредитов в день, только для себя.",
    plans: [{ name: "Pro", usd: 10 }],
    good: ["Песня к празднику без музыкальных навыков"],
    bad: ["На бесплатном тарифе песню нельзя использовать в рекламе и продавать", "С сентября 2026 года на бесплатном тарифе убрали скачивание"],
    kazakh: "Качество мы не сравнивали.",
    sources: [
      { name: "Suno: тарифы", url: "https://suno.com/pricing" },
      { name: "Magic Hour: права и скачивание", url: "https://magichour.ai/blog/suno-pricing" },
    ],
  },
  {
    id: "gamma",
    kind: "picture",
    name: "Gamma",
    url: "https://gamma.app",
    what: "Презентация по теме или вашему тексту.",
    free: "400 кредитов один раз, они не восстанавливаются.",
    plans: [{ name: "Plus", usd: 9 }],
    good: ["Черновик слайдов получается сразу с оформлением"],
    bad: ["Бесплатного объёма хватает ненадолго", "Цифры и факты на слайдах нужно проверять"],
    kazakh: "Качество мы не сравнивали.",
    sources: [
      { name: "Gamma: тарифы", url: "https://gamma.app/pricing" },
      { name: "eesel: обзор тарифов", url: "https://www.eesel.ai/en/blog/gamma-pricing" },
    ],
  },
  {
    id: "deepl",
    kind: "text",
    name: "DeepL",
    url: "https://www.deepl.com/translator",
    what: "Переводчик текстов и документов.",
    free: "До 1 500 знаков за один раз.",
    plans: [],
    good: ["Не нужно придумывать запрос: вставили текст и получили перевод"],
    bad: ["Длинный текст придётся переводить частями", "Набор функций зависит от языка"],
    kazakh: "Есть в списке языков приложения, но работает не во всех функциях.",
    sources: [
      { name: "Википедия: DeepL", url: "https://en.wikipedia.org/wiki/DeepL_Translator" },
      { name: "App Store: языки", url: "https://apps.apple.com/kz/app/id1552407475" },
    ],
  },
  {
    id: "turboscribe",
    kind: "text",
    name: "TurboScribe",
    url: "https://turboscribe.ai",
    what: "Превращает запись лекции, встречи или интервью в текст.",
    free: "3 файла в день, каждый до 30 минут.",
    plans: [{ name: "Unlimited, при оплате за год", usd: 10 }],
    good: ["Бесплатного объёма хватает на одну-две лекции в день"],
    bad: ["Файлы загружаются по одному", "Имена и цифры в тексте нужно сверить с записью"],
    kazakh: "У сервиса есть отдельная страница для казахской речи. Качество мы не сравнивали.",
    sources: [{ name: "TurboScribe: казахский язык и лимиты", url: "https://turboscribe.ai/free-transcription/Kazakh" }],
  },
  {
    id: "goblin",
    kind: "text",
    name: "Goblin Tools",
    url: "https://goblin.tools",
    what: "Разбивает большое дело на маленькие шаги.",
    free: "Весь сайт, без рекламы.",
    plans: [],
    good: ["Помогает начать, когда не знаешь, с чего", "Подробность плана выбираете сами"],
    bad: ["Приложения для телефона платные, бесплатен только сайт"],
    kazakh: "Качество мы не сравнивали.",
    sources: [{ name: "PCWorld: обзор", url: "https://www.pcworld.com/article/3294770/this-free-ai-tool-makes-tackling-your-to-do-list-a-breeze.html" }],
  },
  {
    id: "leonardo",
    kind: "picture",
    name: "Leonardo.Ai",
    url: "https://leonardo.ai",
    what: "Рисует картинки по описанию.",
    free: "150 токенов в день. По разным обзорам, это от 10 до 75 картинок.",
    plans: [{ name: "Essential", usd: 12 }],
    good: ["Бесплатный объём обновляется каждый день"],
    bad: ["Бесплатные картинки видны всем", "Права на них ограничены: для рекламы проверьте условия"],
    kazakh: "Описание надёжнее писать по-английски.",
    sources: [
      { name: "Leonardo.Ai: тарифы", url: "https://leonardo.ai/pricing/" },
      { name: "Magic Hour: обзор тарифов", url: "https://magichour.ai/blog/leonardo-ai-pricing" },
    ],
  },
  {
    id: "photoroom",
    kind: "picture",
    name: "Photoroom",
    url: "https://www.photoroom.com",
    what: "Убирает фон с фотографии товара или человека.",
    free: "Есть. По данным справки сервиса, до 25 фото в неделю.",
    plans: [],
    good: ["Удобно для объявлений и карточек товара"],
    bad: ["Бесплатно фото сохраняется в уменьшенном размере", "О лимитах источники пишут разное"],
    kazakh: "Язык здесь не нужен.",
    sources: [{ name: "Photoroom: лимиты", url: "https://help.photoroom.com/en/articles/15934542-daily-usage-limits" }],
  },
  {
    id: "kling",
    kind: "video",
    name: "Kling",
    url: "https://klingai.com",
    what: "Создаёт короткие ролики по описанию или по картинке.",
    free: "Источники расходятся: одни пишут о 66 кредитах в день, другие только о пробном объёме.",
    plans: [{ name: "Standard", usd: 10 }],
    good: ["Можно оживить фотографию или рисунок"],
    bad: ["На бесплатных роликах стоит водяной знак", "Бесплатные ролики короткие, и использовать их в рекламе нельзя"],
    kazakh: "Качество мы не сравнивали.",
    sources: [
      { name: "eesel: обзор тарифов", url: "https://www.eesel.ai/en/blog/kling-ai-pricing" },
      { name: "Which One Is Real: проверка бесплатного тарифа", url: "https://whichoneisreal.com/posts/kling-ai-free-tier-2026/" },
    ],
  },
  {
    id: "elevenlabs",
    kind: "sound",
    name: "ElevenLabs",
    url: "https://elevenlabs.io",
    what: "Озвучивает текст голосом.",
    free: "10 000 кредитов в месяц, это около 10 минут речи.",
    plans: [{ name: "Starter", usd: 6 }],
    good: ["Подходит, чтобы озвучить короткий ролик"],
    bad: ["Бесплатную озвучку нельзя использовать, чтобы заработать", "Чужой голос без согласия человека копировать нельзя"],
    kazakh: "Подтверждения, что казахский поддерживается, мы не нашли.",
    sources: [
      { name: "ElevenLabs: тарифы", url: "https://www.elevenlabs.io/pricing" },
      { name: "Dupple: что входит бесплатно", url: "https://dupple.com/learn/is-elevenlabs-free" },
    ],
  },
  {
    id: "copilot",
    kind: "code",
    name: "GitHub Copilot",
    url: "https://github.com/features/copilot",
    what: "Подсказывает код прямо в редакторе.",
    free: "2 000 подсказок в месяц. Студентам после проверки дают отдельный бесплатный тариф.",
    plans: [],
    good: ["Работает там же, где вы пишете код"],
    bad: ["Новичку полезнее чат, который объясняет решение", "Условия в 2026 году меняли, проверьте их на сайте"],
    kazakh: "Для кода язык почти не важен.",
    sources: [{ name: "Masai: бесплатные помощники для кода", url: "https://www.masaischool.com/blog/free-ai-coding-tools-2027-what-the-free-tiers-actually-include/" }],
  },
];

export type AiTask = {
  id: string;
  title: string;
  /** Service ids, the first choice first. */
  tools: string[];
  why: string;
  /** Ready to copy; the reader fills in what stands in square brackets. */
  prompt: string;
};

export const AI_TASKS: AiTask[] = [
  {
    id: "study",
    title: "Разобраться в теме или подготовиться к экзамену",
    tools: ["notebooklm", "chatgpt"],
    why: "Если есть конспекты, загрузите их в NotebookLM. Если нет, попросите ChatGPT объяснить тему.",
    prompt: "Объясни тему: [тема]. Мой уровень: [класс или курс]. Говори простыми словами и на примере из жизни. Потом задай мне 5 вопросов по одному. После каждого моего ответа скажи, что верно, а что нет. Ответ сразу не подсказывай.",
  },
  {
    id: "kazakh",
    title: "Написать или перевести на казахский",
    tools: ["gemini", "oylan"],
    why: "У этих двух казахский заявлен официально. Важный текст всё равно покажите тому, кто хорошо знает язык.",
    prompt: "Переведи текст на казахский язык так, как написал бы носитель, без дословного перевода. Стиль: [деловой или дружеский]. Отдельно перечисли слова, в переводе которых ты не уверен. Текст: [вставьте текст]",
  },
  {
    id: "letters",
    title: "Написать письмо, заявление или жалобу",
    tools: ["chatgpt", "claude", "deepseek"],
    why: "Справится любой из них, начните с бесплатного. Имена, ИИН и адреса впишите сами уже после.",
    prompt: "Напиши [заявление, жалобу или письмо]. Кому: [название организации]. Что случилось: [что случилось, без имён и номеров документов]. Чего я хочу: [чего вы хотите добиться]. Пиши вежливо и по делу, не длиннее одной страницы. Где нужны мои данные, поставь прочерк. Законы не выдумывай: если нужна ссылка на закон, напиши, что её надо проверить.",
  },
  {
    id: "job",
    title: "Составить резюме и подготовиться к собеседованию",
    tools: ["chatgpt", "claude"],
    why: "ИИ хорошо приводит в порядок ваш опыт, но не давайте ему приписывать лишнее.",
    prompt: "Помоги с резюме на вакансию: [вставьте текст вакансии]. Мой опыт: [где работали и что умеете]. Ничего не придумывай. Сначала задай вопросы, если чего-то не хватает. Потом напиши резюме на одну страницу и 5 вопросов, которые мне могут задать на собеседовании.",
  },
  {
    id: "contract",
    title: "Понять договор перед подписью",
    tools: ["claude", "notebooklm", "chatgpt"],
    why: "Перед загрузкой закройте имена, ИИН и номера счетов. ИИ подскажет, о чём спросить, но юриста не заменит.",
    prompt: "Прочитай договор и объясни простыми словами: 1) сколько и когда я плачу; 2) какие штрафы и комиссии; 3) как расторгнуть договор и что я теряю; 4) какие пункты невыгодны мне. К каждому ответу приведи номер пункта и точную цитату. Если в договоре чего-то нет, так и напиши.",
  },
  {
    id: "search",
    title: "Быстро найти ответ и проверить его",
    tools: ["perplexity", "gemini"],
    why: "Нужны ссылки, а не только ответ. Для законов и пособий последним шагом всегда открывайте egov.kz или adilet.zan.kz.",
    prompt: "Ответь на вопрос: [вопрос]. Мне нужны данные по Казахстану. Период: [месяц и год]. К каждому факту дай ссылку на первоисточник и его дату. Если источники расходятся, покажи обе версии.",
  },
  {
    id: "picture",
    title: "Сделать картинку или пост",
    tools: ["canva", "chatgpt", "gemini", "leonardo"],
    why: "Для афиши с текстом удобнее Canva, для рисунка с нуля подойдёт любой из остальных.",
    prompt: "Нарисуй картинку: [что изображено]. Где она будет: [где будет стоять]. Стиль: [фото, рисунок или плакат]. Цвета: [цвета]. Формат: [квадрат или вертикальный]. Без текста на картинке и без лиц реальных людей.",
  },
  {
    id: "slides",
    title: "Собрать презентацию",
    tools: ["gamma", "chatgpt"],
    why: "Сначала получите план в чате, потом вставьте его в Gamma. Так бесплатных кредитов уйдёт меньше.",
    prompt: "Составь план презентации. Тема: [тема]. Кто слушает: [кто слушает]. Длительность: [сколько минут]. Не больше 10 слайдов. Для каждого: заголовок-вывод и до трёх коротких пунктов. Отметь, где нужна цифра, которую я должен найти сам.",
  },
  {
    id: "video",
    title: "Смонтировать ролик",
    tools: ["capcut"],
    why: "Сценарий напишет любой чат, а смонтировать можно в CapCut.",
    prompt: "Напиши сценарий ролика на 30 секунд. Тема: [тема]. Кто смотрит: [кто смотрит]. Первые 3 секунды должны зацепить. Дай таблицу: секунды, что в кадре, что говорю, какой текст на экране.",
  },
  {
    id: "music",
    title: "Подарить песню",
    tools: ["suno"],
    why: "Подойдёт для семейного праздника. Для рекламы нужен платный тариф.",
    prompt: "Весёлая песня ко дню рождения. Язык: [язык]. Имя: [имя]. Стиль: [поп, рэп или под домбру]. Упомяни: [три факта о человеке]. Два куплета и простой припев.",
  },
  {
    id: "document",
    title: "Перевести текст с иностранного языка",
    tools: ["deepl", "chatgpt", "gemini"],
    why: "Короткий текст быстрее перевести в DeepL. Если важны стиль и смысл, попросите чат и дайте ему контекст.",
    prompt: "Переведи текст. Язык перевода: [язык перевода]. Что это: [письмо, статья или инструкция]. Кто будет читать: [кто будет читать]. Сохрани цифры, имена и названия. Если фразу можно понять по-разному, покажи оба варианта. Текст: [вставьте текст]",
  },
  {
    id: "transcript",
    title: "Превратить запись лекции или встречи в текст",
    tools: ["turboscribe", "notebooklm"],
    why: "TurboScribe даст текст, а этот запрос сделает из него конспект. Предупредите людей, что ведёте запись.",
    prompt: "Сделай конспект расшифровки. Что это: [лекция или встреча]. Сначала 5 главных мыслей, потом список: кто, что и к какому сроку должен сделать. Ничего не добавляй от себя. Неясные места отметь. Текст: [вставьте текст]",
  },
  {
    id: "plan",
    title: "Разобраться с большим делом по шагам",
    tools: ["goblin", "chatgpt"],
    why: "В Goblin Tools достаточно написать само дело. Чат нужен, если важны сроки и бюджет.",
    prompt: "Помоги с делом: [что нужно сделать]. Срок: [дата]. Бюджет: [сумма]. Разбей на шаги по 15–30 минут, расставь по порядку и отметь, что сделать сегодня. Сначала задай до трёх вопросов, если чего-то не хватает.",
  },
  {
    id: "background",
    title: "Убрать фон с фото и продать вещь",
    tools: ["photoroom", "chatgpt"],
    why: "Photoroom уберёт фон, а чат напишет текст объявления.",
    prompt: "Напиши объявление о продаже: [товар]. Состояние: [новое или что с ним не так]. Цена: [сумма] ₸. Город: [город]. Заголовок до 50 знаков, потом 4–5 честных предложений без восклицаний. Недостатки не скрывай.",
  },
  {
    id: "clip",
    title: "Оживить картинку или создать короткий ролик",
    tools: ["kling", "gemini"],
    why: "Бесплатные ролики короткие и с водяным знаком. Подпишите, что ролик создан ИИ, если его можно принять за настоящий.",
    prompt: "Видео на 5 секунд. В кадре: [кто или что]. Место: [где]. Движение: [что происходит]. Камера: [стоит на месте или медленно приближается]. Свет: [утро, вечер или студия]. Без текста и логотипов.",
  },
  {
    id: "voice",
    title: "Озвучить текст",
    tools: ["elevenlabs"],
    why: "Сначала сократите текст в чате: бесплатно можно озвучить около 10 минут в месяц.",
    prompt: "Перепиши текст для озвучки. Длительность: [сколько секунд]. Короткие предложения, цифры словами, без скобок и сокращений. Поставь ударения в трудных словах. Текст: [вставьте текст]",
  },
  {
    id: "code",
    title: "Написать код или простой сайт",
    tools: ["chatgpt", "claude", "copilot"],
    why: "Новичку удобнее чат: он объяснит каждый шаг. Copilot нужен тем, кто уже пишет код в редакторе.",
    prompt: "Сделай: [сайт, скрипт или таблица, о чём]. Для кого: [кто будет пользоваться]. Обязательно должно быть: [что обязательно нужно]. Мой уровень: [новичок или умею программировать]. Дай готовый код одним файлом и объясни, как его запустить. Моё устройство: [Windows, Mac или телефон]. Не проси вставлять пароли и ключи в код.",
  },
];

/**
 * First places in blind votes: people compare two answers without knowing whose
 * they are. Taken from the sources below, not from our own tests.
 */
export const AI_LEADERS = [
  { job: "Ответы и тексты", model: "GPT-6.3 Astra", tool: "chatgpt", date: "21 декабря" },
  { job: "Сделать сайт", model: "GPT-6.3 Astra", tool: "chatgpt", date: "22 декабря" },
  { job: "Понять, что на фото", model: "GPT-6.3 Astra", tool: "chatgpt", date: "23 декабря" },
  { job: "Нарисовать картинку", model: "GPT-Image 2.5", tool: "chatgpt", date: "25 декабря" },
  { job: "Создать видео", model: "Gemini Omni 1.2 Flash", tool: "gemini", date: "9 декабря" },
];

export const AI_LEADER_SOURCES = [
  { name: "Arena: понимание фото", url: "https://arena.ai/leaderboard/chat/vision" },
  { name: "BenchLeader: тексты", url: "https://www.benchleader.com/benchmarks/lmarena_text" },
  { name: "AI for Mortals: тексты и сайты", url: "https://www.aiformortals.co/blog/llm-leaderboard" },
  { name: "BudgetPixel: картинки", url: "https://budgetpixel.com/arena/leaderboard" },
  { name: "17nas: видео", url: "https://17nas.com/video-leaderboard.php?lang=en-US" },
];

export const findTool = (id: string): AiTool | undefined => AI_TOOLS.find((t) => t.id === id);

/** Dates are compared in Kazakhstan's time (UTC+5). */
export const offerIsOpen = (offer: AiTool["offer"], now = new Date()): boolean =>
  !!offer && new Date(now.getTime() + 5 * 3600_000).toISOString().slice(0, 10) <= offer.until;

/** Dollars in tenge, rounded to tens, because the bank's own rate differs anyway. */
export const inTenge = (usd: number, rate: number): number => Math.round((usd * rate) / 10) * 10;
