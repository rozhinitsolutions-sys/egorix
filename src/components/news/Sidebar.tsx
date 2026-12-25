import BannerPlace from "./BannerPlace";
import { CryptoWidget, CurrencyWidget, WeatherWidget } from "./LiveWidgets";
import MostDiscussed from "./MostDiscussed";

export default function Sidebar({ locale, contentLocale, children }: { locale: string; contentLocale: string; children?: React.ReactNode }) {
  return (
    <aside className="space-y-6">
      {children}
      <BannerPlace slot="sidebar" locale={locale} />
      <WeatherWidget />
      <CurrencyWidget />
      <MostDiscussed locale={locale} contentLocale={contentLocale} />
      <CryptoWidget />
    </aside>
  );
}
