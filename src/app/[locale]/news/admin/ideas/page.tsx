import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/routing";
import { isAdmin } from "@/lib/news/auth";
import { getIdeas, INSIDERS, PRIMARY_SOURCES } from "@/lib/news/ideas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Идеи", robots: { index: false, follow: false } };

const link = "font-medium text-stone-950 underline decoration-stone-300 underline-offset-2 hover:text-red-900";

export default async function IdeasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await isAdmin())) redirect(`/${locale}/news/admin`);
  const lists = await getIdeas();
  return (
    <div className="space-y-8 pb-10">
      <div>
        <Link href="/news/admin" className="text-sm text-red-800 hover:text-red-900">
          ← Редакция
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold text-stone-950">Идеи для статей</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600">Здесь видно, что набирает внимание. Это подсказки, а не проверенные факты. Токены ИИ не тратятся.</p>
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        {lists.map((l) => (
          <section key={l.id} className="min-w-0">
            <h2 className="border-t-2 border-stone-900 pt-3 font-bold text-stone-950">{l.title}</h2>
            <p className="mt-1 text-sm text-stone-600">{l.hint}</p>
            {l.ideas.length === 0 && <p className="mt-3 text-sm text-amber-800">{l.failed ? "Источник сейчас не отвечает. Обновите страницу позже." : "Пока пусто."}</p>}
            <ol className="mt-2 divide-y divide-stone-200">
              {l.ideas.map((i) => (
                <li key={i.url + i.title} className="py-3 text-sm">
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className={`${link} break-words`}>
                    {i.title}
                  </a>
                  <span className="block text-xs text-stone-500">{i.score}</span>
                  {i.note && <span className="mt-1 block break-words text-stone-600">{i.note}</span>}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <section>
        <h2 className="border-t-2 border-stone-900 pt-3 font-bold text-stone-950">Инсайдеры в Threads</h2>
        <p className="mt-1 max-w-2xl text-sm text-stone-600">Подпишитесь на них и просматривайте раз в день. Пост инсайдера ещё не факт: найдите второй источник или пишите «по данным…».</p>
        <ul className="mt-2 grid gap-x-10 gap-y-2 text-sm text-stone-600 lg:grid-cols-2">
          {INSIDERS.map((p) => (
            <li key={p.name}>
              <a href={`https://www.threads.com/@${p.name}`} target="_blank" rel="noopener noreferrer" className={link}>
                @{p.name}
              </a>
              : {p.what}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="border-t-2 border-stone-900 pt-3 font-bold text-stone-950">Первоисточники Казахстана</h2>
        <ul className="mt-2 space-y-2 text-sm text-stone-600">
          {PRIMARY_SOURCES.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className={link}>
                {s.name}
              </a>
              : {s.what}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
