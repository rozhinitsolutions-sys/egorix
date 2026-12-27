/** Foreign sites about AI worth a reader's time. Written by hand. */
export type AiSite = { name: string; url: string; what: string; tip: string };

export const AI_SITE_GROUPS: { id: string; title: string; sites: AiSite[] }[] = [
  {
    id: "news",
    title: "Новости",
    sites: [
      { name: "The Decoder", url: "https://the-decoder.com", what: "Только об ИИ: новые модели, исследования, споры о законах.", tip: "Удобно, если нужна одна тема без лишнего" },
      { name: "Ars Technica", url: "https://arstechnica.com/ai/", what: "Подробные разборы: что технология умеет на деле.", tip: "Для тех, кто хочет понять, как это устроено" },
      { name: "MIT Technology Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/", what: "Длинные статьи о том, как ИИ меняет работу, медицину и политику.", tip: "Часть статей может быть по подписке" },
      { name: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/", what: "Стартапы, инвестиции и запуски.", tip: "Полезно предпринимателям" },
      { name: "The Verge", url: "https://www.theverge.com/ai-artificial-intelligence", what: "Что нового появилось для обычных пользователей.", tip: "Читается легче остальных" },
      { name: "TestingCatalog", url: "https://www.testingcatalog.com", what: "Функции ChatGPT, Gemini и других до официального выхода.", tip: "Это утечки: функция может и не выйти" },
    ],
  },
  {
    id: "letters",
    title: "Рассылки",
    sites: [
      { name: "The Rundown AI", url: "https://www.therundown.ai", what: "Короткая ежедневная сводка.", tip: "Хватает нескольких минут" },
      { name: "Import AI", url: "https://importai.substack.com", what: "Еженедельный разбор исследований и политики.", tip: "Автор Джек Кларк сам один из основателей Anthropic" },
      { name: "The Batch", url: "https://www.deeplearning.ai/the-batch/", what: "Неделя в ИИ от образовательного проекта Эндрю Ына.", tip: "Хорошо для студентов" },
      { name: "Блог Саймона Уиллисона", url: "https://simonwillison.net", what: "Программист пробует новые модели и пишет, что получилось.", tip: "Мнение человека, который проверяет сам" },
    ],
  },
  {
    id: "tools",
    title: "Где сравнить и попробовать",
    sites: [
      { name: "Arena", url: "https://arena.ai", what: "Два ИИ отвечают на ваш вопрос, вы выбираете лучший ответ. Из голосов складывается рейтинг.", tip: "Не пишите туда личное" },
      { name: "Hugging Face Spaces", url: "https://huggingface.co/spaces", what: "Тысячи пробных программ с ИИ, которые открываются в браузере.", tip: "Смотрите, кто автор, и не загружайте документы" },
      { name: "There’s An AI For That", url: "https://theresanaiforthat.com", what: "Большой каталог ИИ-сервисов с поиском по задаче.", tip: "В каталогах бывают рекламные места: первое в списке не значит лучшее" },
    ],
  },
];
