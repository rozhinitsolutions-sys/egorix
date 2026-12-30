import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { adminConfigured, isAdmin } from "@/lib/news/auth";
import { newsConfig } from "@/lib/news/config";
import { formatDateTime } from "@/lib/news/format";
import { holdLabel } from "@/lib/news/ingest/verify";
import { getStore } from "@/lib/news/store";
import type { Article } from "@/lib/news/types";
import { collectNow, deleteArticle, deleteComment, drawCover, login, logout, postDigest, refreshPages, setArticleStatus, setArticleVideo, setCommentStatus } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const metadata: Metadata = { title: "Админка", robots: { index: false, follow: false } };

const card = "rounded-sm border border-stone-200 bg-white p-5";
const btn = "rounded-full border border-stone-300 px-3 py-1 text-xs font-medium text-stone-800 transition hover:border-stone-500 hover:text-stone-950";
const btnPrimary = "rounded-full bg-stone-900 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-stone-700";
const btnDanger = "rounded-full border border-red-300 px-3 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={card}>
      <div className="text-xs uppercase tracking-wider text-stone-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-stone-950">{value}</div>
    </div>
  );
}

function ArticleRow({ a, locale }: { a: Article; locale: string }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <Link href={a.status === "published" ? `/news/${a.slug}` : `/news/admin/preview/${a.slug}`} className="font-medium text-stone-950 hover:text-red-900">
          {a.title}
        </Link>
        <div className="text-xs text-stone-500">
          {formatDateTime(a.publishedAt, locale)} · {a.category} · {a.locale} · важность {a.importance} · {a.aiGenerated ? "ИИ" : "анонс"} ·{" "}
          {a.sources.map((s) => s.name).join(", ")}
          {a.verification && <> · независимых источников: {a.verification.independentSources}</>}
        </div>
        {a.status === "draft" && a.verification && (
          <div className="mt-1 text-xs text-amber-800">
            {a.verification.holds.length > 0 && <>Задержано: {a.verification.holds.map(holdLabel).join("; ")}</>}
            {(a.verification.notes.length > 0 || a.verification.conflicts.length > 0) && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-stone-600">
                {a.verification.notes.map((n, i) => (
                  <li key={`n${i}`}>{n}</li>
                ))}
                {a.verification.conflicts.map((c, i) => (
                  <li key={`c${i}`}>Расхождение: {c}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <details className="text-xs text-stone-600">
        <summary className={`${btn} cursor-pointer list-none`}>{a.video ? "Видео ✓" : "Видео"}</summary>
        <form action={setArticleVideo.bind(null, a.id, locale)} className="mt-2 flex gap-2">
          <input
            name="link"
            defaultValue={a.video ? `https://youtu.be/${a.video.id}` : ""}
            placeholder="Ссылка YouTube, пусто = убрать"
            className="w-56 rounded-sm border border-stone-200 bg-white px-2 py-1 text-stone-950"
          />
          <button className={btn}>ОК</button>
        </form>
      </details>
      <div className="flex gap-2">
        {newsConfig.covers.enabled && (
          <form action={drawCover.bind(null, a.id, locale)}>
            <button className={btn}>{a.imageUrl ? "Другое фото" : "Подобрать фото"}</button>
          </form>
        )}
        {a.status !== "published" && (
          <form action={setArticleStatus.bind(null, a.id, "published")}>
            <button className={btn}>Опубликовать</button>
          </form>
        )}
        {a.status === "published" && (
          <form action={setArticleStatus.bind(null, a.id, "hidden")}>
            <button className={btn}>Скрыть</button>
          </form>
        )}
        <form action={deleteArticle.bind(null, a.id)}>
          <button className={btnDanger}>Удалить</button>
        </form>
      </div>
    </li>
  );
}

const NOTICES: Record<string, string> = {
  "video-invalid": "Это не похоже на ссылку YouTube.",
  "video-saved": "Видео сохранено.",
  "cover-made": "Обложка готова.",
  "cover-unsuitable": "Подходящего фото не нашлось: картинка осталась прежней.",
  "telegram-sent": "Подборка отправлена в Telegram-канал.",
  "telegram-few": "Для подборки пока мало новостей: нужно хотя бы три за неделю.",
  "telegram-token": "Telegram не узнал бота. Проверьте TELEGRAM_BOT_TOKEN в Vercel и пересоберите сайт.",
  "telegram-chat": "Канал не найден. В TELEGRAM_CHAT_ID нужно имя канала с @, например @moi_kanal.",
  "telegram-rights": "Бот не может писать в канал. Добавьте его администратором канала с правом публиковать сообщения.",
  "telegram-failed": "Telegram не принял подборку. Причина записана в журнале Vercel.",
  "cover-failed": "Обложку нарисовать не удалось. Проверьте баланс и ключ OpenRouter, причина записана в журнале Vercel.",
};

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ notice?: string }> };

export default async function AdminPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const notice = NOTICES[String((await searchParams).notice)];
  setRequestLocale(locale);

  if (!adminConfigured()) {
    return (
      <div className={`${card} mx-auto max-w-lg`}>
        <h1 className="text-xl font-bold text-stone-950">Админка отключена</h1>
        <p className="mt-2 text-sm text-stone-600">Задайте переменную окружения ADMIN_PASSWORD и перезапустите сайт.</p>
      </div>
    );
  }

  if (!(await isAdmin())) {
    return (
      <form action={login} className={`${card} mx-auto max-w-sm space-y-4`}>
        <h1 className="text-xl font-bold text-stone-950">Вход для редактора</h1>
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          placeholder="Пароль"
          className="w-full rounded-sm border border-stone-200 bg-white px-3 py-2 text-stone-950 focus:border-stone-500 focus:outline-none"
        />
        <button className={btnPrimary}>Войти</button>
      </form>
    );
  }

  const store = getStore();
  const [pendingComments, drafts, queued, published, runs, publishedCount] = await Promise.all([
    store.listCommentsByStatus("pending", 50),
    store.listArticles({ status: "draft", limit: 30 }),
    store.listArticles({ status: "queued", limit: 50 }),
    store.listArticles({ status: "published", limit: 25 }),
    store.lastRuns(10),
    store.countArticles({ status: "published" }),
  ]);
  const commentArticles = await store.getArticlesByIds([...new Set(pendingComments.map((c) => c.articleId))]);
  const lastRun = runs[0];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-serif font-bold text-stone-950">Редакция</h1>
        <div className="flex items-center gap-3">
          <Link href="/news/admin/ideas" className={btn}>
            Идеи
          </Link>
          <Link href="/news/admin/banners" className={btn}>
            Баннеры
          </Link>
          {newsConfig.telegram.ready && (
            <form action={postDigest.bind(null, locale)}>
              <button className={btn}>Подборка в Telegram</button>
            </form>
          )}
          <form action={refreshPages}>
            <button className={btn} title="Сайт сам показывает всё, что вы меняете здесь. Кнопка нужна, если что-то изменили прямо в базе данных.">
              Обновить страницы
            </button>
          </form>
          <form action={collectNow}>
            <button className={btnPrimary}>Собрать сейчас</button>
          </form>
          <form action={logout}>
            <button className={btn}>Выйти</button>
          </form>
        </div>
      </div>

      {notice && <p className="rounded-sm border border-stone-500 bg-stone-100 px-4 py-3 text-sm text-red-800">{notice}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Опубликовано" value={publishedCount} />
        <Stat label="Черновики" value={drafts.length} />
        <Stat label="Комментарии на модерации" value={pendingComments.length} />
        <Stat
          label="Режим"
          value={newsConfig.ai.enabled ? `ИИ · ${newsConfig.ai.model}` : "анонсы (без ИИ)"}
        />
      </div>
      <p className="text-xs text-stone-500">
        Хранилище: {store.kind === "supabase" ? "Supabase" : `файл ${newsConfig.storage.dataDir}/news.json`} · языки:{" "}
        {newsConfig.contentLocales.join(", ")} · автопубликация: {newsConfig.ingest.autoPublish ? "да" : "нет"} · Telegram:{" "}
        {newsConfig.telegram.ready ? `подключён, ${newsConfig.telegram.chatId}` : "не подключён"}
      </p>

      <section className={card}>
        <h2 className="mb-3 text-lg font-bold text-stone-950">Комментарии на модерации</h2>
        {pendingComments.length === 0 && <p className="text-sm text-stone-500">Пусто.</p>}
        <ul className="divide-y divide-stone-200">
          {pendingComments.map((c) => {
            const article = commentArticles.find((a) => a.id === c.articleId);
            return (
              <li key={c.id} className="flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm">
                    <b className="text-stone-950">{c.authorName}</b>{" "}
                    <span className="text-xs text-stone-500">
                      {formatDateTime(c.createdAt, locale)} · {c.moderationNote ?? "—"}
                      {article && <> · к «{article.title}»</>}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-stone-700">{c.body}</p>
                </div>
                <div className="flex gap-2">
                  <form action={setCommentStatus.bind(null, c.id, "approved")}>
                    <button className={btn}>Одобрить</button>
                  </form>
                  <form action={setCommentStatus.bind(null, c.id, "rejected")}>
                    <button className={btn}>Отклонить</button>
                  </form>
                  <form action={deleteComment.bind(null, c.id)}>
                    <button className={btnDanger}>Удалить</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={card}>
        <h2 className="mb-1 text-lg font-bold text-stone-950">Ждут проверки редактором</h2>
        <p className="mb-3 text-xs text-stone-500">Сюда попадает всё, что не прошло проверку: признаки мошенничества, неподтверждённые факты, серьёзные сообщения из одного источника, чувствительные темы.</p>
        {drafts.length === 0 && <p className="text-sm text-stone-500">Пусто.</p>}
        <ul className="divide-y divide-stone-200">
          {drafts.map((a) => (
            <ArticleRow key={a.id} a={a} locale={locale} />
          ))}
        </ul>
      </section>

      {(newsConfig.queue.enabled || queued.length > 0) && (
        <section className={card}>
          <h2 className="mb-1 text-lg font-bold text-stone-950">План выпуска</h2>
          <p className="mb-3 text-xs text-stone-500">Проверенные статьи выйдут сами в указанное время. Любую можно опубликовать раньше или удалить.</p>
          {queued.length === 0 && <p className="text-sm text-stone-500">Пусто.</p>}
          <ul className="divide-y divide-stone-200">
            {[...queued].reverse().map((a) => (
              <ArticleRow key={a.id} a={a} locale={locale} />
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <h2 className="mb-3 text-lg font-bold text-stone-950">Сборы</h2>
        {!lastRun && <p className="text-sm text-stone-500">Сбор ещё не запускался.</p>}
        {lastRun && (
          <>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-stone-500">
                <tr>
                  <th className="py-1 font-medium">Время</th>
                  <th className="font-medium">Новых</th>
                  <th className="font-medium">Сюжетов</th>
                  <th className="font-medium">Создано</th>
                  <th className="font-medium">Объединено</th>
                  <th className="font-medium">Пропущено</th>
                  <th className="font-medium">Ждут 2-й источник</th>
                  <th className="font-medium">Ошибок</th>
                </tr>
              </thead>
              <tbody className="text-stone-700">
                {runs.map((r) => (
                  <tr key={r.id} className="border-t border-stone-200">
                    <td className="py-1.5">{formatDateTime(r.startedAt, locale)}</td>
                    <td>{r.newItems}</td>
                    <td>{r.clusters}</td>
                    <td>{r.created}</td>
                    <td>{r.merged}</td>
                    <td>{r.skipped}</td>
                    <td>{r.waiting ?? 0}</td>
                    <td className={r.errors.length ? "text-red-700" : ""}>{r.errors.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h3 className="mt-6 mb-2 text-sm font-semibold text-stone-950">Источники в последнем сборе</h3>
            <ul className="grid gap-1 text-sm sm:grid-cols-2">
              {lastRun.sources.map((s) => (
                <li key={s.sourceId} className={s.ok ? "text-stone-700" : "text-red-700"}>
                  {s.ok ? "●" : "○"} {s.name}: {s.ok ? `${s.items} шт.` : s.error}
                </li>
              ))}
            </ul>
            {(lastRun.rejected?.length ?? 0) > 0 && (
              <details className="mt-4 text-sm text-stone-700">
                <summary className="cursor-pointer">Что отсеял главный редактор ({lastRun.rejected.length})</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {lastRun.rejected.map((r, i) => (
                    <li key={i}>
                      {r.title} <span className="text-stone-500">— {r.reason}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {lastRun.errors.length > 0 && (
              <details className="mt-4 text-sm text-red-700">
                <summary className="cursor-pointer">Ошибки последнего сбора</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {lastRun.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-bold text-stone-950">Последние публикации</h2>
        <ul className="divide-y divide-stone-200">
          {published.map((a) => (
            <ArticleRow key={a.id} a={a} locale={locale} />
          ))}
        </ul>
      </section>
    </div>
  );
}
