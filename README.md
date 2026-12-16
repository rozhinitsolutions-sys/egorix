# Egorix: студия и новостной раздел

Next.js 16 (App Router) + next-intl (ru, kk, en) + Tailwind CSS 4.

- `/{locale}` — лендинг Egorix Studio.
- `/{locale}/news` — новостной агрегатор с ИИ-редакцией: сам собирает RSS, склеивает одну новость из разных СМИ, пишет по ней свой текст через Claude, публикует, постит в Telegram. Есть комментарии с модерацией, виджеты погоды, качества воздуха, курсов валют и криптовалют, админка.

**План запуска, юридические моменты, расходы, SEO и монетизация: [docs/NEWS_PLAN.md](docs/NEWS_PLAN.md).**

## Быстрый старт

```bash
npm install
cp .env.example .env.local   # всё необязательно: без ключей работает локальный JSON и режим анонсов
npm run dev                  # http://localhost:3000/ru/news
npm run ingest               # один сбор новостей (или «Собрать сейчас» в админке /ru/news/admin)
```

Чтобы ИИ-редактор переписывал новости, укажите `ANTHROPIC_API_KEY` в `.env.local` (ключ в Claude Console: platform.claude.com).

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` / `build` / `start` | разработка, сборка, продакшен |
| `npm run ingest` | один сбор новостей из консоли (`-- --max 3` ограничивает число статей) |
| `npm test` | тесты: утилиты, модерация, конвейер на локальных лентах и поддельном API Claude |
| `npm run typecheck` / `lint` | проверка типов и линтер |

## Где что лежит

```
src/lib/news/            логика новостей
  config.ts              все настройки из переменных окружения
  sources.ts             список RSS-источников по умолчанию
  ingest/                сбор: rss → cluster → extract → rewrite (Claude) → pipeline, telegram
  store/                 хранилище: Supabase или локальный JSON
  widgets/               погода (Open-Meteo), валюты (Нацбанк РК / ЦБ РФ / er-api), крипто (CoinGecko)
  moderation.ts          фильтры комментариев (+ ИИ-модерация по желанию)
src/app/[locale]/news/   страницы: лента, рубрики, статья, админка
src/app/api/             /api/cron/ingest (запуск сбора), /api/comments
src/app/                 sitemap.xml, news-sitemap.xml, rss.xml, robots.txt
supabase/schema.sql      таблицы для продакшена
.github/workflows/       сбор по расписанию через GitHub Actions
```
