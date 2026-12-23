import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { adminConfigured, isAdmin } from "@/lib/news/auth";
import { newsConfig } from "@/lib/news/config";
import { formatDateTime } from "@/lib/news/format";
import { holdLabel } from "@/lib/news/ingest/verify";
import { getStore } from "@/lib/news/store";
import type { Article } from "@/lib/news/types";
import { collectNow, deleteArticle, deleteComment, drawCover, login, logout, setArticleStatus, setArticleVideo, setCommentStatus } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const metadata: Metadata = { title: "Админка", robots: { index: false, follow: false } };

const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const btn = "rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-neutral-200 transition hover:border-cyan-400/60 hover:text-white";
const btnPrimary = "rounded-full bg-cyan-400 px-4 py-1.5 text-sm font-semibold text-black transition hover:bg-cyan-300";
const btnDanger = "rounded-full border border-rose-500/40 px-3 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/10";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={card}>
      <div className="text-xs uppercase tracking-wider text-neutral-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-white">{value}</div>
    </div>
  );
}

function ArticleRow({ a, locale }: { a: Article; locale: string }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <Link href={`/news/${a.slug}`} className="font-medium text-white hover:text-cyan-300">
          {a.title}
        </Link>
        <div className="text-xs text-neutral-500">
          {formatDateTime(a.publishedAt, locale)} · {a.category} · {a.locale} · важность {a.importance} · {a.aiGenerated ? "ИИ" : "анонс"} ·{" "}
          {a.sources.map((s) => s.name).join(", ")}
          {a.verification && <> · независимых источников: {a.verification.independentSources}</>}
        </div>
        {a.status === "draft" && a.verification && (
          <div className="mt-1 text-xs text-amber-300">
            {a.verification.holds.length > 0 && <>Задержано: {a.verification.holds.map(holdLabel).join("; ")}</>}
            {(a.verification.notes.length > 0 || a.verification.conflicts.length > 0) && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-neutral-400">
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
      <details className="text-xs text-neutral-400">
        <summary className={`${btn} cursor-pointer list-none`}>{a.video ? "Видео ✓" : "Видео"}</summary>
        <form action={setArticleVideo.bind(null, a.id, locale)} className="mt-2 flex gap-2">
          <input
            name="link"
            defaultValue={a.video ? `https://youtu.be/${a.video.id}` : ""}
            placeholder="Ссылка YouTube, пусто = убрать"
            className="w-56 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-white"
          />
          <button className={btn}>ОК</button>
        </form>
      </details>
      <div className="flex gap-2">
        {newsConfig.covers.enabled && (
          <form action={drawCover.bind(null, a.id, locale)}>
            <button className={btn}>{a.imageUrl ? "Другая обложка" : "Обложка"}</button>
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
  "cover-unsuitable": "Для этой темы ИИ не стал рисовать: осталась стандартная обложка.",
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
        <h1 className="text-xl font-bold text-white">Админка отключена</h1>
        <p className="mt-2 text-sm text-neutral-400">Задайте переменную окружения ADMIN_PASSWORD и перезапустите сайт.</p>
      </div>
    );
  }

  if (!(await isAdmin())) {
    return (
      <form action={login} className={`${card} mx-auto max-w-sm space-y-4`}>
        <h1 className="text-xl font-bold text-white">Вход для редактора</h1>
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          placeholder="Пароль"
          className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white focus:border-cyan-400/60 focus:outline-none"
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
        <h1 className="text-3xl font-black text-white">Редакция</h1>
        <div className="flex items-center gap-3">
          <Link href="/news/admin/banners" className={btn}>
            Баннеры
          </Link>
          <form action={collectNow}>
            <button className={btnPrimary}>Собрать сейчас</button>
          </form>
          <form action={logout}>
            <button className={btn}>Выйти</button>
          </form>
        </div>
      </div>

      {notice && <p className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100">{notice}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Опубликовано" value={publishedCount} />
        <Stat label="Ждут проверки" value={drafts.length} />
        <Stat label="Комментарии на модерации" value={pendingComments.length} />
        <Stat
          label="Режим"
          value={newsConfig.ai.enabled ? `ИИ · ${newsConfig.ai.model}` : "анонсы (без ИИ)"}
        />
      </div>
      <p className="text-xs text-neutral-500">
        Хранилище: {store.kind === "supabase" ? "Supabase" : `файл ${newsConfig.storage.dataDir}/news.json`} · языки:{" "}
        {newsConfig.contentLocales.join(", ")} · автопубликация: {newsConfig.ingest.autoPublish ? "да" : "нет"} · Telegram:{" "}
        {newsConfig.telegram.botToken ? "подключён" : "нет"}
      </p>

      <section className={card}>
        <h2 className="mb-3 text-lg font-bold text-white">Комментарии на модерации</h2>
        {pendingComments.length === 0 && <p className="text-sm text-neutral-500">Пусто.</p>}
        <ul className="divide-y divide-white/5">
          {pendingComments.map((c) => {
            const article = commentArticles.find((a) => a.id === c.articleId);
            return (
              <li key={c.id} className="flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm">
                    <b className="text-white">{c.authorName}</b>{" "}
                    <span className="text-xs text-neutral-500">
                      {formatDateTime(c.createdAt, locale)} · {c.moderationNote ?? "—"}
                      {article && <> · к «{article.title}»</>}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-neutral-300">{c.body}</p>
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
        <h2 className="mb-1 text-lg font-bold text-white">Ждут проверки редактором</h2>
        <p className="mb-3 text-xs text-neutral-500">Сюда попадает всё, что не прошло проверку: признаки мошенничества, неподтверждённые факты, серьёзные сообщения из одного источника, чувствительные темы.</p>
        {drafts.length === 0 && <p className="text-sm text-neutral-500">Пусто.</p>}
        <ul className="divide-y divide-white/5">
          {drafts.map((a) => (
            <ArticleRow key={a.id} a={a} locale={locale} />
          ))}
        </ul>
      </section>

      {(newsConfig.queue.enabled || queued.length > 0) && (
        <section className={card}>
          <h2 className="mb-1 text-lg font-bold text-white">План выпуска</h2>
          <p className="mb-3 text-xs text-neutral-500">Проверенные статьи выйдут сами в указанное время. Любую можно опубликовать раньше или удалить.</p>
          {queued.length === 0 && <p className="text-sm text-neutral-500">Пусто.</p>}
          <ul className="divide-y divide-white/5">
            {[...queued].reverse().map((a) => (
              <ArticleRow key={a.id} a={a} locale={locale} />
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <h2 className="mb-3 text-lg font-bold text-white">Сборы</h2>
        {!lastRun && <p className="text-sm text-neutral-500">Сбор ещё не запускался.</p>}
        {lastRun && (
          <>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-neutral-500">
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
              <tbody className="text-neutral-300">
                {runs.map((r) => (
                  <tr key={r.id} className="border-t border-white/5">
                    <td className="py-1.5">{formatDateTime(r.startedAt, locale)}</td>
                    <td>{r.newItems}</td>
                    <td>{r.clusters}</td>
                    <td>{r.created}</td>
                    <td>{r.merged}</td>
                    <td>{r.skipped}</td>
                    <td>{r.waiting ?? 0}</td>
                    <td className={r.errors.length ? "text-rose-400" : ""}>{r.errors.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h3 className="mt-6 mb-2 text-sm font-semibold text-white">Источники в последнем сборе</h3>
            <ul className="grid gap-1 text-sm sm:grid-cols-2">
              {lastRun.sources.map((s) => (
                <li key={s.sourceId} className={s.ok ? "text-neutral-300" : "text-rose-400"}>
                  {s.ok ? "●" : "○"} {s.name}: {s.ok ? `${s.items} шт.` : s.error}
                </li>
              ))}
            </ul>
            {(lastRun.rejected?.length ?? 0) > 0 && (
              <details className="mt-4 text-sm text-neutral-300">
                <summary className="cursor-pointer">Что отсеял главный редактор ({lastRun.rejected.length})</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {lastRun.rejected.map((r, i) => (
                    <li key={i}>
                      {r.title} <span className="text-neutral-500">— {r.reason}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {lastRun.errors.length > 0 && (
              <details className="mt-4 text-sm text-rose-300">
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
        <h2 className="mb-3 text-lg font-bold text-white">Последние публикации</h2>
        <ul className="divide-y divide-white/5">
          {published.map((a) => (
            <ArticleRow key={a.id} a={a} locale={locale} />
          ))}
        </ul>
      </section>
    </div>
  );
}
