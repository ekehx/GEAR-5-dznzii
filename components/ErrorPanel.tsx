export function ErrorPanel({ title, message }: { title: string; message: string }) {
  return (
    <div className="glass rounded-3xl border-[#FB923C]/30 p-6 sm:p-8" role="alert">
      <p className="text-[11px] uppercase tracking-[0.2em] text-[#FB923C]">Attention</p>
      <h2 className="mt-2 font-display text-2xl text-white sm:text-3xl">{title}</h2>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/70">{message}</p>
    </div>
  );
}
