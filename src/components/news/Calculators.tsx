"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { deposit, loan, salary, YEARS, yearOf, type Year } from "@/lib/news/calculators";
import { useToday } from "./useToday";

const MAX_AMOUNT = 1_000_000_000;
const MAX_MONTHS = 600;

/** Reads what people type: "500 000", "14,5". Returns null when it is not a number in range. */
function read(text: string, max: number, min = 0): number | null {
  const cleaned = text.replace(/[\s\u00a0]/g, "").replace(",", ".");
  const value = Number(cleaned);
  return cleaned !== "" && Number.isFinite(value) && value >= min && value <= max ? value : null;
}

function Field({ label, unit, value, onChange }: { label: string; unit: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-stone-700">
        {label}
      </label>
      <div className="flex items-center rounded-sm border border-stone-400 bg-white focus-within:border-stone-950">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent px-3 py-2 text-base tabular-nums text-stone-950 outline-none"
        />
        <span className="px-3 text-sm text-stone-500">{unit}</span>
      </div>
    </div>
  );
}

function Panel({ id, title, fields, rows, note }: { id: string; title: string; fields: React.ReactNode; rows: { label: string; value: string; main?: boolean }[] | null; note: React.ReactNode }) {
  const t = useTranslations("News.calc");
  return (
    <section id={id} className="scroll-mt-40 border-t-2 border-stone-900 pt-4">
      <h2 className="font-serif text-2xl font-bold text-stone-950">{title}</h2>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <div className="space-y-4">{fields}</div>
        <div aria-live="polite" className="self-start bg-stone-100 p-5">
          {rows ? (
            <dl className="space-y-3">
              {rows.map((r) => (
                <div key={r.label} className={r.main ? "border-b border-stone-300 pb-3" : "flex items-baseline justify-between gap-4 text-sm"}>
                  <dt className="text-stone-600">{r.label}</dt>
                  <dd className={r.main ? "font-serif text-3xl font-bold tabular-nums text-stone-950" : "font-medium tabular-nums text-stone-950"}>{r.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-stone-600">{t("invalid")}</p>
          )}
        </div>
      </div>
      <div className="mt-4 text-sm leading-relaxed text-stone-600">{note}</div>
    </section>
  );
}

/** `builtOn` is the day the page was made (YYYY-MM-DD), maybe before the New Year. */
export default function Calculators({ builtOn, timeZone }: { builtOn: string; timeZone: string }) {
  const t = useTranslations("News.calc");
  const locale = useLocale();
  const money = (n: number) => `${new Intl.NumberFormat(locale === "kk" ? "ru" : locale, { maximumFractionDigits: 0 }).format(n)} ₸`;

  const [gross, setGross] = useState("500 000");
  const [chosen, setYear] = useState<Year>();
  const today = useToday(timeZone) ?? builtOn;
  const year = chosen ?? yearOf(today);
  const [deduction, setDeduction] = useState(true);
  const g = read(gross, MAX_AMOUNT);
  const s = g === null ? null : salary(g, year, deduction);

  const [credit, setCredit] = useState({ amount: "1 000 000", rate: "25", months: "24" });
  const [ca, cr, cm] = [read(credit.amount, MAX_AMOUNT), read(credit.rate, 200), read(credit.months, MAX_MONTHS, 1)];
  const l = ca === null || cr === null || cm === null ? null : loan(ca, cr, Math.round(cm));

  const [saving, setSaving] = useState({ amount: "1 000 000", monthly: "50 000", rate: "15", months: "12" });
  const [sa, sp, sr, sm] = [read(saving.amount, MAX_AMOUNT), read(saving.monthly || "0", MAX_AMOUNT), read(saving.rate, 200), read(saving.months, MAX_MONTHS, 1)];
  const d = sa === null || sp === null || sr === null || sm === null ? null : deposit(sa, sr, Math.round(sm), sp);

  return (
    <div className="space-y-12">
      <Panel
        id="salary"
        title={t("salary.title")}
        fields={
          <>
            <Field label={t("salary.gross")} unit="₸" value={gross} onChange={setGross} />
            <fieldset className="flex gap-4 text-sm text-stone-800">
              <legend className="mb-1 text-stone-700">{t("salary.year")}</legend>
              {(Object.keys(YEARS).map(Number) as Year[]).map((y) => (
                <label key={y} className="flex items-center gap-2">
                  <input type="radio" name="year" checked={year === y} onChange={() => setYear(y)} className="accent-red-800" />
                  {y}
                </label>
              ))}
            </fieldset>
            <label className="flex items-start gap-2 text-sm text-stone-800">
              <input type="checkbox" checked={deduction} onChange={(e) => setDeduction(e.target.checked)} className="mt-1 accent-red-800" />
              {t("salary.deduction")}
            </label>
          </>
        }
        rows={
          s && [
            { label: t("salary.net"), value: money(s.net), main: true },
            { label: t("salary.pension"), value: money(s.pension) },
            { label: t("salary.health"), value: money(s.health) },
            { label: t("salary.tax"), value: money(s.tax) },
          ]
        }
        note={
          <>
            <p>{t("salary.note", { year, mrp: money(YEARS[year].mrp), minWage: money(YEARS[year].minWage) })}</p>
            {s?.higherRateLater && <p className="mt-2 font-medium text-stone-900">{t("salary.higher")}</p>}
          </>
        }
      />
      <Panel
        id="loan"
        title={t("loan.title")}
        fields={
          <>
            <Field label={t("loan.amount")} unit="₸" value={credit.amount} onChange={(amount) => setCredit({ ...credit, amount })} />
            <Field label={t("rate")} unit="%" value={credit.rate} onChange={(rate) => setCredit({ ...credit, rate })} />
            <Field label={t("term")} unit={t("months")} value={credit.months} onChange={(months) => setCredit({ ...credit, months })} />
          </>
        }
        rows={
          l && [
            { label: t("loan.payment"), value: money(l.payment), main: true },
            { label: t("loan.total"), value: money(l.total) },
            { label: t("loan.overpaid"), value: money(l.overpaid) },
          ]
        }
        note={<p>{t("loan.note")}</p>}
      />
      <Panel
        id="deposit"
        title={t("deposit.title")}
        fields={
          <>
            <Field label={t("deposit.amount")} unit="₸" value={saving.amount} onChange={(amount) => setSaving({ ...saving, amount })} />
            <Field label={t("deposit.monthly")} unit="₸" value={saving.monthly} onChange={(monthly) => setSaving({ ...saving, monthly })} />
            <Field label={t("rate")} unit="%" value={saving.rate} onChange={(rate) => setSaving({ ...saving, rate })} />
            <Field label={t("term")} unit={t("months")} value={saving.months} onChange={(months) => setSaving({ ...saving, months })} />
          </>
        }
        rows={
          d && [
            { label: t("deposit.total"), value: money(d.total), main: true },
            { label: t("deposit.interest"), value: money(d.interest) },
            { label: t("deposit.paidIn"), value: money(d.paidIn) },
          ]
        }
        note={<p>{t("deposit.note")}</p>}
      />
    </div>
  );
}
