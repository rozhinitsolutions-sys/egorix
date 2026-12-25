export function WidgetBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t-2 border-stone-900 pt-3">
      <h2 className="mb-3 text-sm font-bold text-stone-950">{title}</h2>
      {children}
    </section>
  );
}

export function WidgetSkeleton({ rows }: { rows: number }) {
  return (
    <div className="border-t-2 border-stone-900 pt-3">
      <div className="mb-4 h-3 w-24 animate-pulse rounded bg-stone-100" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="mb-3 h-5 animate-pulse rounded bg-stone-100" />
      ))}
    </div>
  );
}
