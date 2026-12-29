import { Atom, Banknote, BatteryCharging, Bot, Clapperboard, Cpu, Globe2, Landmark, MapPin, MessagesSquare, Newspaper, Rocket, ShieldCheck, Siren, Smartphone, TrendingUp, Trophy, Users, type LucideIcon } from "lucide-react";
import { figureOf } from "@/lib/news/figure";
import { topicsOf, type TopicId } from "@/lib/news/topics";
import type { Article, CategoryId } from "@/lib/news/types";
import { cn } from "@/lib/utils";
import Cover from "./Cover";

const TOPIC: Record<TopicId, [LucideIcon, string]> = {
  ai: [MessagesSquare, "bg-blue-950"],
  robots: [Bot, "bg-orange-800"],
  space: [Rocket, "bg-indigo-900"],
  chips: [Cpu, "bg-stone-800"],
  gadgets: [Smartphone, "bg-sky-700"],
  security: [ShieldCheck, "bg-rose-800"],
  energy: [BatteryCharging, "bg-emerald-900"],
  science: [Atom, "bg-teal-800"],
  money: [Banknote, "bg-green-900"],
};

const CATEGORY: Record<CategoryId, [LucideIcon, string]> = {
  tech: [Cpu, "bg-blue-800"],
  economy: [TrendingUp, "bg-green-900"],
  kazakhstan: [MapPin, "bg-cyan-800"],
  world: [Globe2, "bg-slate-700"],
  politics: [Landmark, "bg-stone-700"],
  society: [Users, "bg-amber-800"],
  incidents: [Siren, "bg-red-900"],
  sport: [Trophy, "bg-orange-700"],
  culture: [Clapperboard, "bg-fuchsia-900"],
};

/** The picture of a story in a list. Without a photo: a plate in the colour of the subject, with the number from the headline or a sign. */
export default function CardCover({ article, className, first }: { article: Article; className?: string; first?: boolean }) {
  if (article.imageUrl) return <Cover article={article} className={className} first={first} />;
  const topic = topicsOf(article)[0];
  const [Icon, color] = (topic ? TOPIC[topic] : CATEGORY[article.category]) ?? [Newspaper, "bg-stone-700"];
  const figure = figureOf(article.title);
  return (
    <div aria-hidden className={cn("@container relative flex aspect-[16/9] w-full flex-col justify-end overflow-hidden p-5 text-white", color, className)}>
      <Icon strokeWidth={1} className={cn("absolute", "-bottom-[12%] -right-[4%] h-[115%] w-auto", figure ? "opacity-15" : "opacity-60")} />
      {figure && (
        <>
          <span className="relative font-serif text-[22cqw] font-bold leading-none tracking-tight tabular-nums">{figure.value}</span>
          <span className="relative mt-1 text-[6.5cqw] font-medium leading-tight">{figure.unit}</span>
        </>
      )}
    </div>
  );
}
