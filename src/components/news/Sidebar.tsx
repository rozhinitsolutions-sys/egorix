import { Suspense } from "react";
import BannerPlace from "./BannerPlace";
import { CryptoWidget, CurrencyWidget, MostDiscussed, WeatherWidget, WidgetSkeleton } from "./Widgets";

/** Right column: each widget streams in on its own, so a slow API never blocks the page. */
export default function Sidebar({ locale, contentLocale, children }: { locale: string; contentLocale: string; children?: React.ReactNode }) {
  return (
    <aside className="space-y-6">
      {children}
      <Suspense fallback={null}>
        <BannerPlace slot="sidebar" locale={locale} />
      </Suspense>
      <Suspense fallback={<WidgetSkeleton rows={3} />}>
        <WeatherWidget locale={locale} />
      </Suspense>
      <Suspense fallback={<WidgetSkeleton rows={4} />}>
        <CurrencyWidget locale={locale} />
      </Suspense>
      <Suspense fallback={null}>
        <MostDiscussed locale={locale} contentLocale={contentLocale} />
      </Suspense>
      <Suspense fallback={<WidgetSkeleton rows={2} />}>
        <CryptoWidget locale={locale} />
      </Suspense>
    </aside>
  );
}
