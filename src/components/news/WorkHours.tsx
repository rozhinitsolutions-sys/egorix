"use client";

import { useId, useState } from "react";
import { ownHours, workTime, type WorkRow } from "@/lib/news/work-hours";

type Labels = { pay: string; payHint: string; kz: string; us: string; you: string; perMonth: string; noUs: string; hours: string; minutes: string };

export default function WorkHours({ rows, labels, locale }: { rows: WorkRow[]; labels: Labels; locale: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const pay = Number(text.replace(/[\s\u00a0]/g, "").replace(",", "."));
  const own = Number.isFinite(pay) && pay >= 10_000 && pay <= 1_000_000_000 ? pay : null;
  const number = (n: number) => new Intl.NumberFormat(locale === "kk" ? "ru" : locale, { maximumFractionDigits: 1 }).format(n);
  const time = (hours: number) => {
    const { unit, value } = workTime(hours);
    return `${number(value)} ${labels[unit]}`;
  };

  return (
    <>
      <div className="max-w-sm">
        <label htmlFor={id} className="mb-1 block text-sm font-semibold text-stone-950">
          {labels.pay}
        </label>
        <div className="flex items-center rounded-sm border border-stone-400 bg-white focus-within:border-stone-950">
          <input id={id} inputMode="numeric" autoComplete="off" placeholder="300 000" value={text} onChange={(e) => setText(e.target.value)} className="w-full min-w-0 bg-transparent px-3 py-2 text-base tabular-nums text-stone-950 outline-none" />
          <span className="px-3 text-sm text-stone-500">₸</span>
        </div>
        <p className="mt-1 text-xs text-stone-500">{labels.payHint}</p>
      </div>
      <ul className="mt-6 divide-y divide-stone-200 border-t-2 border-stone-900">
        {rows.map((r) => {
          const mine = own ? ownHours(r.price, own) : null;
          const longest = Math.max(r.kzHours, r.usHours ?? 0, mine ?? 0);
          const lines = [
            { label: labels.kz, hours: r.kzHours, color: "bg-red-800" },
            ...(r.usHours ? [{ label: labels.us, hours: r.usHours, color: "bg-stone-500" }] : []),
            ...(mine ? [{ label: labels.you, hours: mine, color: "bg-stone-950" }] : []),
          ];
          return (
            <li key={r.id} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-[15rem_1fr]">
              <div>
                <h3 className="font-serif text-xl font-bold leading-snug text-stone-950">{r.name}</h3>
                <p className="mt-1 text-sm tabular-nums text-stone-600">
                  {number(r.price)} ₸{r.monthly && ` ${labels.perMonth}`},{" "}
                  <a href={r.source.url} target="_blank" rel="noopener" className="underline hover:text-stone-950">
                    {r.source.name}
                  </a>
                </p>
              </div>
              <dl className="space-y-2">
                {lines.map((l) => (
                  <div key={l.label} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-sm">
                    <dt className="text-stone-600">{l.label}</dt>
                    <dd className="flex items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span aria-hidden className={`block h-3 ${l.color}`} style={{ width: `${Math.max(1, (l.hours / longest) * 100)}%` }} />
                      </span>
                      <b className="w-24 shrink-0 text-right tabular-nums text-stone-950">{time(l.hours)}</b>
                    </dd>
                  </div>
                ))}
                {!r.usHours && <p className="text-xs text-stone-500">{labels.noUs}</p>}
              </dl>
            </li>
          );
        })}
      </ul>
    </>
  );
}
