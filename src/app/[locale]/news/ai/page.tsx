import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import AiTabs from "@/components/news/AiTabs";
import NewsLink from "@/components/news/NewsLink";
import PromptForm from "@/components/news/PromptForm";
import ShareButtons from "@/components/news/ShareButtons";
import Until from "@/components/news/Until";
import { AI_LEADER_SOURCES, AI_LEADERS, AI_TASKS, AI_TOOLS, AI_TOOLS_UPDATED, findTool, inTenge, offerIsOpen } from "@/lib/news/ai-tools";
import { newsConfig } from "@/lib/news/config";
import { GUIDES } from "@/lib/news/guides";
import { formatNumber } from "@/lib/news/intl";
import { absoluteUrl } from "@/lib/news/urls";
import { shareTags } from "@/lib/news/share-card";
import { getRates } from "@/lib/news/widgets/currency";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const URL_RU = "/ru/news/ai";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.ai" });
  // The section exists in Russian only, whatever the language of the menu.
  return { title: t("title"), description: t("intro"), alternates: { canonical: absoluteUrl(URL_RU) }, ...shareTags("ru", "ai", { url: absoluteUrl(URL_RU) }) };
}

export default async function AiPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News" });
  // Rates of the last day will do. When there are none, asking for fresher ones brings the page back in an hour.
  const rates = (await getRates(86400)) ?? (await getRates());
  const usd = rates?.base === "KZT" ? rates.rates.find((r) => r.code === "USD") : undefined;
  const rate = usd && usd.value / usd.nominal;
  const tenge = (n: number) => `${formatNumber(n, locale).replace(/[.,]00$/, "")} ₸`;
  const price = (p: { kzt?: number; usd?: number }) =>
    p.kzt ? tenge(p.kzt) : `$${p.usd}${rate && p.usd ? ` ≈ ${tenge(inTenge(p.usd, rate))}` : ""}`;
  const updated = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(AI_TOOLS_UPDATED));
  const guides = GUIDES.filter((g) => g.slug.startsWith("ii-"));
  return (
    <main className="max-w-4xl">
      <AiTabs locale={locale} current="pick" />
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("ai.title")}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-stone-700">{t("ai.intro")}</p>
      <p className="mt-2 text-sm text-stone-500">{t("ai.updated", { date: updated })}</p>
      {locale !== "ru" && <p className="mt-4 rounded-sm border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">{t("ai.language")}</p>}

      <section className="mt-10">
        <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("ai.leaders")}</h2>
        <div lang="ru">
          <table className="mt-2 w-full text-left">
            <tbody className="divide-y divide-stone-200">
              {AI_LEADERS.map((l) => (
                <tr key={l.job} className="align-baseline">
                  <th scope="row" className="py-3 pr-4 font-normal text-stone-700">{l.job}</th>
                  <td className="py-3 pr-4">
                    <a href={`#tool-${l.tool}`} className="font-serif text-lg font-bold text-stone-950 hover:text-red-800">{findTool(l.tool)?.name}</a>
                    <span className="block text-sm text-stone-600">{l.model}</span>
                  </td>
                  <td className="py-3 text-right text-sm text-stone-500">{l.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600">
            Это первые места в слепом голосовании: люди сравнивают два ответа и не знают, чьи они. Голосуют в основном не о казахском языке, а первое место меняется почти каждый месяц. Самая сильная модель может быть только в платном тарифе.
          </p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-500">
            {AI_LEADER_SOURCES.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noopener" className="underline hover:text-stone-950">{s.name}</a>
            ))}
          </p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("ai.tasks")}</h2>
        <div lang="ru" className="divide-y divide-stone-200">
          {AI_TASKS.map((task) => (
            <details key={task.id} id={task.id} className="group scroll-mt-40 py-4">
              <summary className="cursor-pointer list-none marker:hidden [&::-webkit-details-marker]:hidden">
                <h3 className="font-serif text-xl font-bold leading-snug text-stone-950 group-hover:text-red-800">{task.title}</h3>
                <span className="mt-1 block text-sm text-stone-600">{task.tools.map((id) => findTool(id)?.name).join(", ")}</span>
              </summary>
              <p className="mt-3 leading-relaxed text-stone-700">{task.why}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
                {task.tools.map((id) => (
                  <a key={id} href={`#tool-${id}`} className="text-red-800 hover:text-red-900">
                    {findTool(id)?.name}
                  </a>
                ))}
              </p>
              <PromptForm prompt={task.prompt} labels={{ fill: t("ai.fill"), result: t("ai.prompt"), copy: t("ai.copy"), copied: t("ai.copied") }} />
            </details>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("ai.tools")}</h2>
        <ul lang="ru" className="divide-y divide-stone-200">
          {AI_TOOLS.map((tool) => (
            <li key={tool.id} id={`tool-${tool.id}`} className="grid scroll-mt-40 gap-x-8 gap-y-3 py-7 md:grid-cols-[13rem_1fr]">
              <div>
                <h3 className="font-serif text-2xl font-bold leading-snug text-stone-950">{tool.name}</h3>
                <ul className="mt-2 space-y-1 text-sm tabular-nums text-stone-700">
                  {tool.plans.map((p) => (
                    <li key={p.name}>
                      {p.name}: <b className="text-stone-950">{price(p)}</b>
                    </li>
                  ))}
                </ul>
                <a href={tool.url} target="_blank" rel="noopener" className="mt-3 inline-block text-sm font-semibold text-red-800 hover:text-red-900">
                  {t("ai.open")} ↗
                </a>
              </div>
              <div className="leading-relaxed text-stone-700">
                <p className="text-stone-900">{tool.what}</p>
                {tool.offer && offerIsOpen(tool.offer) && (
                  <Until day={tool.offer.until} timeZone={newsConfig.timeZone}>
                    <p className="mt-3 border-l-2 border-red-800 pl-4 text-stone-900">{tool.offer.text}</p>
                  </Until>
                )}
                <dl className="mt-3 space-y-2">
                  <div><dt className="inline font-bold text-stone-950">Бесплатно. </dt><dd className="inline">{tool.free}</dd></div>
                  <div><dt className="inline font-bold text-stone-950">За. </dt><dd className="inline">{tool.good.join(". ")}.</dd></div>
                  <div><dt className="inline font-bold text-stone-950">Против. </dt><dd className="inline">{tool.bad.join(". ")}.</dd></div>
                  <div><dt className="inline font-bold text-stone-950">Казахский. </dt><dd className="inline">{tool.kazakh}</dd></div>
                </dl>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-500">
                  {tool.sources.map((s) => (
                    <a key={s.url} href={s.url} target="_blank" rel="noopener" className="underline hover:text-stone-950">
                      {s.name}
                    </a>
                  ))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("ai.guides")}</h2>
        <ul lang="ru" className="divide-y divide-stone-200">
          {guides.map((g) => (
            <li key={g.slug} className="py-4">
              <NewsLink href={`/news/guides/${g.slug}`} className="font-serif text-xl font-bold leading-snug text-stone-950 hover:text-red-800">
                {g.title}
              </NewsLink>
            </li>
          ))}
        </ul>
        <NewsLink href="/news/topic/ai" className="mt-2 inline-block text-sm font-semibold text-red-800 hover:text-red-900">
          {t("ai.news")} →
        </NewsLink>
      </section>
      <p className="mt-8 text-xs leading-relaxed text-stone-500">{t("ai.note")}</p>
      <div className="mt-6">
        <ShareButtons url={absoluteUrl(URL_RU)} title={t("ai.title")} />
      </div>
    </main>
  );
}
