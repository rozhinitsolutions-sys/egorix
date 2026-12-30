import type { TopicId } from "./topics";

/**
 * When new technology reaches Kazakhstan. Written and checked by hand: change
 * an entry only together with its sources and the date below.
 */
export const RADAR_CHECKED = "2026-12-26";

export const STAGES = ["works", "tests", "ahead"] as const;
export type Stage = (typeof STAGES)[number];

export type RadarItem = {
  name: string;
  stage: Stage;
  /** The expected or actual date, in a few words. */
  when: string;
  /** What is known now. */
  now: string;
  /** What it changes for a reader. */
  use: string;
  topic: TopicId;
  sources: { name: string; url: string }[];
};

export const RADAR: RadarItem[] = [
  {
    name: "Спутниковый интернет Starlink",
    stage: "works",
    when: "С августа 2025 года",
    now: "Компания официально работает в Казахстане с 13 августа 2025 года. Нужен комплект с антенной и ежемесячная подписка.",
    use: "Интернет на даче, зимовке или в селе без кабеля. В городе с оптикой смысла в нём обычно нет.",
    topic: "space",
    sources: [{ name: "Digital Business", url: "https://digitalbusiness.kz/2025-08-13/starlink-ofitsialno-zarabotal-v-kazahstane-nazvani-tseni-i-usloviya/" }],
  },
  {
    name: "Связь со спутником на обычном смартфоне",
    stage: "works",
    when: "С сентября 2026 года",
    now: "Beeline и Starlink запустили её 28 сентября. Сообщения и базовые интернет-сервисы работают там, где нет вышек. Телефон должен поддерживать эту функцию.",
    use: "Можно отправить сообщение из степи или с гор. Перед поездкой проверьте у оператора свой телефон и условия.",
    topic: "space",
    sources: [
      { name: "Zakon.kz", url: "https://www.zakon.kz/tekhno/6533023-pryamoe-soedinenie-so-starlink-mobile-zapustil-beeline.html" },
      { name: "Spot", url: "https://www.spot.uz/ru/2026/09/28/starlink-mobile/" },
    ],
  },
  {
    name: "Цифровой тенге",
    stage: "works",
    when: "С июля 2026 года",
    now: "С 18 июля он признан законным платёжным средством. Пока его применяют в основном для расходов бюджета, а доступ для людей идёт через банки.",
    use: "Наличные и обычные карты остаются. Отдельное приложение не понадобится: операции появятся в приложениях банков.",
    topic: "money",
    sources: [
      { name: "Zakon.kz", url: "https://www.zakon.kz/pravo/6524790-s-18-iyulya-tsifrovoy-tenge-vvoditsya-v-polnomasshtabnoe-obrashchenie.html" },
      { name: "«Капитал»", url: "https://kapital.kz/finance/152788/nacbank-nameren-dovesti-oborot-cifrovogo-tenge-do-2-trln.html" },
    ],
  },
  {
    name: "5G вместо 3G",
    stage: "tests",
    when: "К концу 2027 года",
    now: "Правительство обещает 5G в 70 городах и 300 сёлах, а сети 3G планируют отключить полностью.",
    use: "Если у вас старый телефон без 4G, интернет на нём перестанет работать. При покупке нового смотрите на поддержку 4G и 5G.",
    topic: "gadgets",
    sources: [
      { name: "«Капитал»", url: "https://kapital.kz/tehnology/155968/set-5g-v-kazahstane-rasshiryat-na-70-gorodov-i-300-sel-k-koncu-2027-goda.html" },
      { name: "Forbes Kazakhstan", url: "https://forbes.kz/articles/kazahstan-otklyuchit-3g-k-kontsu-2027-goda-5058f4" },
    ],
  },
  {
    name: "Беспилотное такси",
    stage: "tests",
    when: "Испытания в первой половине 2027 года",
    now: "inDrive, Pony.ai и NVIDIA выбрали первым городом Астану. Сначала в машине будет сидеть оператор, который следит за безопасностью. Раньше пилот обещали в 2026 году.",
    use: "Дату, когда такую машину сможет вызвать любой, пока не назвали.",
    topic: "robots",
    sources: [
      { name: "TechCrunch", url: "https://techcrunch.com/2026/10/22/uber-rival-indrive-eyes-2027-robotaxi-tests-in-central-asia-with-pony-ai-and-nvidia/" },
      { name: "Forbes Kazakhstan", url: "https://forbes.kz/articles/arsen-tomskiy-vmeste-sponyai-invidia-gotovit-zapusk-bespilotnogo-taksi" },
    ],
  },
  {
    name: "Аэротакси",
    stage: "tests",
    when: "Конец 2028 – 2029 год",
    now: "В 2026 году аппараты впервые показали в полёте над Алатау и Астаной, без пассажиров. Начать хотят с Алатау и Алматы.",
    use: "Цену билета не называют. Срок зависит от того, как быстро машины пройдут сертификацию.",
    topic: "robots",
    sources: [
      { name: "Digital Business", url: "https://digitalbusiness.kz/2026-07-24/v-astane-vpervie-podnyali-v-nebo-aerotaksi-skolko-budut-stoit-poleti-v-kazahstane/" },
      { name: "Bes.media", url: "https://bes.media/news/aerotaksi-v-almaty-planiruyut-zapustit-v-2029-godu-gde-poyavyatsya-pervye-ploschadki/" },
    ],
  },
  {
    name: "Электромобили на натриевых батареях",
    stage: "ahead",
    when: "Для Казахстана даты нет",
    now: "CATL и Changan показали первую серийную модель в феврале 2026 года: до 400 км по китайскому циклу. MIT Technology Review включил такие батареи в десятку главных технологий года.",
    use: "По данным производителя, на морозе они почти не теряют запас хода. Для нашей зимы это важнее рекордов скорости.",
    topic: "energy",
    sources: [
      { name: "Electrek", url: "https://electrek.co/2026/02/05/first-sodium-ion-battery-ev-debuts-game-changer/" },
      { name: "MIT Technology Review", url: "https://www.technologyreview.com/2026/01/12/1130697/10-breakthrough-technologies-2026/" },
    ],
  },
  {
    name: "Первая атомная станция",
    stage: "ahead",
    when: "2035–2036 годы",
    now: "Контракт с «Росатомом» подписан 3 сентября 2026 года. Два энергоблока построят у посёлка Улкен на Балхаше, начать работы хотят в 2027 году.",
    use: "На тарифах и дефиците электричества станция скажется не раньше середины 2030-х.",
    topic: "energy",
    sources: [
      { name: "Lada.kz", url: "https://www.lada.kz/kazakhstan-news/157077-pervaia-aes-kazakhstana-stala-na-shag-blizhe-chto-proiskhodit-na-beregu-balkhasha.html" },
      { name: "«Капитал»", url: "https://kapital.kz/economic/155576/stroitelstvo-aes-v-kazahstane-mozhet-byt-nachato-v-2027-godu.html" },
    ],
  },
];
