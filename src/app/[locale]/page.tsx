import Hero from "@/components/Hero";
import Services from "@/components/Services";
import Portfolio from "@/components/Portfolio";
import Manifesto from "@/components/Manifesto";
import TechStack from "@/components/TechStack";
import Footer from "@/components/Footer";
import { routing } from "@/i18n/routing";

// The studio's page is the same for everyone and needs no data: it is built in advance.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default function Home() {
  return (
    <main className="bg-black min-h-screen text-white overflow-x-hidden selection:bg-cyan-500 selection:text-black">
      <Hero />
      <Services />
      <Manifesto />
      <Portfolio />
      <TechStack />
      <Footer />
    </main>
  );
}
