"use client";

import { useState } from "react";

export default function CopyPrompt({ text, label, done }: { text: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The text stays on the page and can be selected by hand.
    }
  }
  return (
    <button type="button" onClick={copy} aria-live="polite" className="mt-3 rounded-sm bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800">
      {copied ? done : label}
    </button>
  );
}
