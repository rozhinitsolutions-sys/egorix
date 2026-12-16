"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import type { PublicComment } from "@/lib/news/comments";

type FormState = { kind: "idle" } | { kind: "sending" } | { kind: "done"; message: string } | { kind: "error"; message: string };

function formatTime(iso: string, locale: string, timeZone: string) {
  return new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

function CommentForm({
  articleId,
  parent,
  onPosted,
  onCancel,
}: {
  articleId: string;
  parent?: PublicComment;
  onPosted: (c: PublicComment | null) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("News.comments");
  const [startedAt] = useState(() => Date.now());
  const [state, setState] = useState<FormState>({ kind: "idle" });

  async function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          articleId,
          parentId: parent?.id ?? null,
          name: String(data.get("name") ?? ""),
          body: String(data.get("body") ?? ""),
          website: String(data.get("website") ?? ""),
          startedAt,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { status?: string; error?: string; comment?: PublicComment };
      if (!res.ok) {
        const key = json.error === "tooFast" || json.error === "rateLimited" || json.error === "invalid" ? json.error : "error";
        setState({ kind: "error", message: t(key) });
        return;
      }
      if (json.status === "approved" && json.comment) {
        onPosted(json.comment);
        setState({ kind: "done", message: t("published") });
      } else {
        onPosted(null);
        setState({ kind: "done", message: t("pending") });
      }
      const name = form.elements.namedItem("name") as HTMLInputElement | null;
      form.reset();
      if (name && data.get("name")) name.value = String(data.get("name"));
    } catch {
      setState({ kind: "error", message: t("error") });
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit(e.currentTarget);
      }}
      className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
    >
      {parent && (
        <div className="flex items-center justify-between text-xs text-neutral-400">
          <span>{t("replyingTo", { name: parent.authorName })}</span>
          <button type="button" onClick={onCancel} className="hover:text-white">
            {t("cancel")}
          </button>
        </div>
      )}
      <input
        name="name"
        required
        minLength={2}
        maxLength={40}
        aria-label={t("name")}
        placeholder={t("namePlaceholder")}
        className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-cyan-400/60 focus:outline-none"
      />
      <textarea
        name="body"
        required
        minLength={2}
        maxLength={2000}
        rows={parent ? 2 : 3}
        aria-label={t("body")}
        placeholder={t("bodyPlaceholder")}
        className="w-full resize-y rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-cyan-400/60 focus:outline-none"
      />
      {/* Honeypot, hidden from people */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-500">{t("rules")}</p>
        <button
          type="submit"
          disabled={state.kind === "sending"}
          className="rounded-full bg-cyan-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-cyan-300 disabled:opacity-60"
        >
          {state.kind === "sending" ? t("sending") : t("submit")}
        </button>
      </div>
      {(state.kind === "done" || state.kind === "error") && (
        <p role="status" className={state.kind === "error" ? "text-sm text-rose-400" : "text-sm text-emerald-400"}>
          {state.message}
        </p>
      )}
    </form>
  );
}

export default function CommentSection({
  articleId,
  initial,
  timeZone,
}: {
  articleId: string;
  initial: PublicComment[];
  /** The site's time zone, so server and browser render the same time. */
  timeZone: string;
}) {
  const t = useTranslations("News.comments");
  const locale = useLocale();
  const [comments, setComments] = useState(initial);
  const [replyTo, setReplyTo] = useState<PublicComment | null>(null);

  const threads = useMemo(() => {
    const roots = comments.filter((c) => !c.parentId);
    return roots.map((root) => ({ root, replies: comments.filter((c) => c.parentId === root.id) }));
  }, [comments]);

  const add = (c: PublicComment | null) => {
    if (c) setComments((list) => [...list, c]);
  };

  const renderComment = (c: PublicComment, canReply: boolean) => (
    <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
      <div className="mb-1 flex items-baseline gap-3">
        <span className="font-semibold text-white">{c.authorName}</span>
        <time dateTime={c.createdAt} className="text-xs text-neutral-500">
          {formatTime(c.createdAt, locale, timeZone)}
        </time>
      </div>
      <p className="whitespace-pre-line text-[15px] leading-relaxed text-neutral-200">{c.body}</p>
      {canReply && (
        <button type="button" onClick={() => setReplyTo(c)} className="mt-2 text-xs font-medium text-cyan-400 hover:text-cyan-300">
          {t("reply")}
        </button>
      )}
    </div>
  );

  return (
    <section id="comments" className="mt-12 scroll-mt-40 space-y-6">
      <h2 className="text-2xl font-bold text-white">
        {t("title")} <span className="text-neutral-500">{comments.length > 0 ? comments.length : ""}</span>
      </h2>
      <CommentForm articleId={articleId} onPosted={add} />
      {threads.length === 0 && <p className="text-neutral-500">{t("empty")}</p>}
      <ul className="space-y-4">
        {threads.map(({ root, replies }) => (
          <li key={root.id} className="space-y-3">
            {renderComment(root, true)}
            {(replies.length > 0 || replyTo?.id === root.id) && (
              <ul className="ml-6 space-y-3 border-l border-white/10 pl-4">
                {replies.map((r) => (
                  <li key={r.id}>{renderComment(r, false)}</li>
                ))}
                {replyTo?.id === root.id && (
                  <li>
                    <CommentForm
                      articleId={articleId}
                      parent={root}
                      onPosted={(c) => {
                        add(c);
                        if (c) setReplyTo(null);
                      }}
                      onCancel={() => setReplyTo(null)}
                    />
                  </li>
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
