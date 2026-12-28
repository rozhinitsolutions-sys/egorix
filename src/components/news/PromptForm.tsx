"use client";

import { useEffect, useId, useRef, useState } from "react";
import CopyPrompt from "@/components/news/CopyPrompt";
import { fillPrompt, promptBlanks } from "@/lib/news/prompt";

type Labels = { fill: string; result: string; copy: string; copied: string };

/** A request to an AI service with fields for its blanks. Nothing leaves the browser. */
export default function PromptForm({ prompt, labels }: { prompt: string; labels: Labels }) {
  const id = useId();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const root = useRef<HTMLDivElement>(null);
  // A link from the search leads to one task: open it.
  useEffect(() => {
    const task = root.current?.closest("details");
    if (task && location.hash === `#${task.id}`) task.open = true;
  }, []);
  const blanks = promptBlanks(prompt);
  const text = fillPrompt(prompt, answers);
  const field = "mt-1 w-full rounded-sm border border-stone-400 bg-white px-3 py-2 text-base text-stone-950 outline-none focus:border-stone-950";
  return (
    <div ref={root} className="mt-4">
      {blanks.length > 0 && <p className="text-sm font-semibold text-stone-950">{labels.fill}</p>}
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {blanks.map((name, i) => {
          const long = name.startsWith("вставьте");
          const props = {
            id: `${id}-${i}`,
            value: answers[name] ?? "",
            onChange: (e: { target: { value: string } }) => setAnswers((a) => ({ ...a, [name]: e.target.value })),
            className: field,
          };
          return (
            <label key={name} htmlFor={props.id} className={long ? "text-sm text-stone-600 sm:col-span-2" : "text-sm text-stone-600"}>
              <span className="block first-letter:uppercase">{name}</span>
              {long ? <textarea rows={4} {...props} /> : <input autoComplete="off" {...props} />}
            </label>
          );
        })}
      </div>
      <p className="mt-4 text-sm font-semibold text-stone-950">{labels.result}</p>
      <p className="mt-1 whitespace-pre-wrap break-words border-l-2 border-stone-300 pl-4 leading-relaxed text-stone-800">{text}</p>
      <CopyPrompt text={text} label={labels.copy} done={labels.copied} />
    </div>
  );
}
