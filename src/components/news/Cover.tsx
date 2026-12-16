import { CATEGORY_META } from "@/lib/news/config";
import type { Article } from "@/lib/news/types";
import { cn } from "@/lib/utils";

/**
 * The article picture. Source photos are off by default (they belong to the
 * source), so most articles get a generated cover in the category's colours.
 */
export default function Cover({
  article,
  categoryLabel,
  size = "md",
  className,
}: {
  article: Pick<Article, "imageUrl" | "category" | "title">;
  categoryLabel: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const meta = CATEGORY_META[article.category];
  if (article.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={article.imageUrl}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className={cn("aspect-[16/9] w-full rounded-xl object-cover bg-white/5", className)}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-gradient-to-br border border-white/5",
        meta.color,
        className,
      )}
    >
      <div
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
          backgroundSize: size === "lg" ? "48px 48px" : "28px 28px",
        }}
      />
      <span
        className={cn(
          "absolute right-4 bottom-2 select-none opacity-80",
          size === "lg" ? "text-8xl" : size === "md" ? "text-6xl" : "text-4xl",
        )}
      >
        {meta.emoji}
      </span>
      <span className="absolute left-4 top-4 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white/90 backdrop-blur">
        {categoryLabel}
      </span>
    </div>
  );
}
