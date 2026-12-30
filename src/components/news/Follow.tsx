"use client";

import { Check, Plus } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The choice stays in the reader's browser: no account, nothing is sent to the server. */
const KEY = "news-topics";
const listeners = new Set<() => void>();
let memory = "";

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return memory;
  }
}

function toggle(id: string) {
  const now = read().split(",").filter(Boolean);
  memory = (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]).join(",");
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    // Storage is closed: the choice lives until the page is left.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** null while the page has not reached the browser yet. */
function useFollowed(): string[] | null {
  const value = useSyncExternalStore<string | null>(subscribe, read, () => null);
  return value === null ? null : value.split(",").filter(Boolean);
}

export function FollowButton({ id, label, followedLabel }: { id: string; label: string; followedLabel: string }) {
  const on = useFollowed()?.includes(id) ?? false;
  const Icon = on ? Check : Plus;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => toggle(id)}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-sm border px-4 text-sm font-semibold",
        on ? "border-stone-900 bg-stone-900 text-white" : "border-stone-400 text-stone-900 hover:border-stone-900",
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {on ? followedLabel : label}
    </button>
  );
}

type Item = { id: string; topics: string[]; card: ReactNode };

export function MyFeed({ topics, items, choose, nothing }: { topics: { id: string; name: string }[]; items: Item[]; choose: string; nothing: string }) {
  const followed = useFollowed();
  const shown = followed ? items.filter((i) => i.topics.some((t) => followed.includes(t))) : [];
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {topics.map((t) => (
          <FollowButton key={t.id} id={t.id} label={t.name} followedLabel={t.name} />
        ))}
      </div>
      {followed && shown.length === 0 && <p className="mt-10 text-stone-600">{followed.length > 0 ? nothing : choose}</p>}
      <div className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
        {shown.map((i) => (
          <div key={i.id}>{i.card}</div>
        ))}
      </div>
    </>
  );
}
