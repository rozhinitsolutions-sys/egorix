"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { checkMessage, type MessageLink, type ScamCheck as Result, type ScamLevel } from "@/lib/news/scam";
import { cn } from "@/lib/utils";
import NewsLink from "./NewsLink";

const MAX_LENGTH = 6000;

const LOOK: Record<ScamLevel, string> = {
  danger: "border-red-800 bg-red-50",
  caution: "border-amber-600 bg-amber-50",
  ownCode: "border-amber-600 bg-amber-50",
  clear: "border-stone-500 bg-stone-100",
};

function LinkLine({ link }: { link: MessageLink }) {
  const t = useTranslations("News.scam.kinds");
  const about = link.kind !== "fake" ? t(link.kind) : link.brand ? t("fake", { brand: link.brand }) : t("disguised");
  return (
    <li>
      <b className={cn("break-all", link.kind === "fake" ? "text-red-800" : "text-stone-950")}>{link.host}</b> — {about}
    </li>
  );
}

function Verdict({ result }: { result: Result }) {
  const t = useTranslations("News.scam");
  const { level, signs, links } = result;
  return (
    <section className={cn("mt-8 border-l-4 p-5 sm:p-6", LOOK[level])}>
      <h2 className="font-serif text-2xl font-bold text-stone-950">{t(`levels.${level}.title`)}</h2>
      <p className="mt-2 text-lg leading-relaxed text-stone-800">{t(`levels.${level}.text`)}</p>
      {signs.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-bold text-stone-950">{t("why")}</h3>
          <ul className="mt-3 space-y-4">
            {signs.map(({ id, quote }) => (
              <li key={id}>
                <p className="font-semibold text-stone-950">{t(`signs.${id}.title`)}</p>
                <p className="mt-0.5 leading-relaxed text-stone-700">{t(`signs.${id}.text`)}</p>
                <p className="mt-1 break-words text-sm text-stone-500">«{quote}»</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {links.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-bold text-stone-950">{t("links")}</h3>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-stone-700">
            {links.map((l) => (
              <LinkLine key={l.host} link={l} />
            ))}
          </ul>
        </>
      )}
      {level === "danger" && (
        <p className="mt-6 text-sm">
          <NewsLink href="/news/guides/pereveli-dengi-moshennikam" className="font-semibold text-red-800 underline hover:text-red-900">
            {t("paid")}
          </NewsLink>
        </p>
      )}
    </section>
  );
}

/** Checks a message on the reader's device: nothing typed here leaves the page. */
export default function ScamCheck() {
  const t = useTranslations("News.scam");
  const id = useId();
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setResult(checkMessage(text));
        }}
      >
        <label htmlFor={id} className="mb-1.5 block text-sm text-stone-700">
          {t("label")}
        </label>
        <textarea
          id={id}
          rows={6}
          maxLength={MAX_LENGTH}
          autoComplete="off"
          spellCheck={false}
          value={text}
          placeholder={t("placeholder")}
          onChange={(e) => {
            setText(e.target.value);
            setResult(null);
          }}
          className="block w-full rounded-sm border border-stone-400 bg-white px-3 py-2.5 text-base leading-relaxed text-stone-950 outline-none placeholder:text-stone-500 focus:border-stone-950"
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button
            type="submit"
            disabled={!text.trim()}
            className="rounded-sm bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-stone-400"
          >
            {t("check")}
          </button>
          <button
            type="button"
            onClick={() => {
              setText(t("exampleText"));
              setResult(checkMessage(t("exampleText")));
            }}
            className="text-sm text-red-800 underline hover:text-red-900"
          >
            {t("example")}
          </button>
        </div>
      </form>
      <div aria-live="polite">{result && <Verdict result={result} />}</div>
    </div>
  );
}
