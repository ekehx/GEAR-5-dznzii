export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="glass rounded-2xl p-4 sm:p-5">
      <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">{label}</p>
      <p className="mt-2 font-display text-2xl tracking-tight text-white sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-sm text-white/45">{hint}</p> : null}
    </div>
  );
}
