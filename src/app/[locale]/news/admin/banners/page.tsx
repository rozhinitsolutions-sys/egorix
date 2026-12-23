import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/news/auth";
import { BANNER_SLOTS, SLOT_IDS, isRunning } from "@/lib/news/banners";
import { getStore } from "@/lib/news/store";
import type { Banner } from "@/lib/news/types";
import { addBanner, removeBanner, toggleBanner } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Баннеры", robots: { index: false, follow: false } };

const card = "rounded-sm border border-stone-200 bg-white p-5";
const btn = "rounded-full border border-stone-300 px-3 py-1 text-xs font-medium text-stone-800 transition hover:border-stone-500 hover:text-stone-950";
const input = "mt-1 w-full rounded-sm border border-stone-200 bg-white px-3 py-2 text-stone-950 [color-scheme:dark] focus:border-stone-500 focus:outline-none";

const NOTICES: Record<string, string> = {
  added: "Баннер добавлен.",
  invalid: "Проверьте поля: нужны рекламодатель, картинка и ссылка, которая начинается с https://",
  dates: "Дата окончания раньше даты начала.",
  image: "Не удалось прочитать картинку. Подойдут JPG, PNG и WebP.",
};

function state(b: Banner): string {
  if (!b.active) return "выключен";
  return isRunning(b) ? "показывается" : "вне срока показа";
}

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ notice?: string }> };

export default async function BannersPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await isAdmin())) redirect(`/${locale}/news/admin`);
  const notice = NOTICES[String((await searchParams).notice)];
  const banners = await getStore().listBanners();

  return (
    <div className="space-y-8 pb-10">
      <div>
        <Link href="/news/admin" className="text-sm text-red-800 hover:text-red-900">
          ← Редакция
        </Link>
        <h1 className="mt-2 text-3xl font-serif font-bold text-stone-950">Баннеры</h1>
      </div>
      {notice && <p className="rounded-sm border border-stone-500 bg-stone-100 px-4 py-3 text-sm text-red-800">{notice}</p>}

      <section className={card}>
        <h2 className="mb-4 text-lg font-bold text-stone-950">Новый баннер</h2>
        <form action={addBanner.bind(null, locale)} className="grid gap-4 text-sm text-stone-700 sm:grid-cols-2">
          <label>
            Место и размер картинки
            <select name="slot" className={input}>
              {SLOT_IDS.map((s) => (
                <option key={s} value={s}>
                  {BANNER_SLOTS[s].label} — {BANNER_SLOTS[s].width} × {BANNER_SLOTS[s].height}
                </option>
              ))}
            </select>
          </label>
          <label>
            Рекламодатель (виден читателям)
            <input name="advertiser" required minLength={2} maxLength={80} className={input} />
          </label>
          <label>
            Ссылка
            <input name="link" type="url" required pattern="https://.*" placeholder="https://" className={input} />
          </label>
          <label>
            Картинка (JPG, PNG, WebP до 4 МБ)
            <input name="image" type="file" required accept="image/jpeg,image/png,image/webp" className={input} />
          </label>
          <label>
            Первый день показа
            <input name="startsOn" type="date" className={input} />
          </label>
          <label>
            Последний день показа
            <input name="endsOn" type="date" className={input} />
          </label>
          <div className="sm:col-span-2">
            <button className="rounded-full bg-stone-900 px-5 py-2 font-semibold text-white transition hover:bg-stone-700">Добавить</button>
          </div>
        </form>
      </section>

      <section className={card}>
        <h2 className="mb-1 text-lg font-bold text-stone-950">Все баннеры</h2>
        <p className="mb-3 text-xs text-stone-500">Показ засчитан, если половина баннера была на экране не меньше секунды. Если в одном месте несколько баннеров, они чередуются случайно.</p>
        {banners.length === 0 && <p className="text-sm text-stone-500">Пусто.</p>}
        <ul className="divide-y divide-stone-200">
          {banners.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-4 py-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.imageUrl} alt="" className="w-40 rounded-sm" />
              <div className="min-w-0 flex-1 text-xs text-stone-500">
                <div className="text-sm font-medium text-stone-950">{b.advertiser}</div>
                <div className="truncate">{b.link}</div>
                <div>
                  {BANNER_SLOTS[b.slot].label} · {b.startsOn ?? "сразу"} — {b.endsOn ?? "без срока"} · {state(b)}
                </div>
                <div className="mt-1 text-stone-700">
                  Показы: {b.views} · клики: {b.clicks} · CTR: {b.views ? ((b.clicks / b.views) * 100).toFixed(2) : "0.00"}%
                </div>
              </div>
              <div className="flex gap-2">
                <form action={toggleBanner.bind(null, b.id, !b.active)}>
                  <button className={btn}>{b.active ? "Выключить" : "Включить"}</button>
                </form>
                <form action={removeBanner.bind(null, b.id)}>
                  <button className="rounded-full border border-red-300 px-3 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50">Удалить</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
