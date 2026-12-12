export default function ReportLoading() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="h-4 w-28 animate-pulse rounded-full bg-white/10" />
      <div className="mt-4 h-12 w-72 animate-pulse rounded-2xl bg-white/10" />
      <div className="mt-8 grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-3xl bg-white/5" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 h-80 animate-pulse rounded-3xl bg-white/5" />
      <div className="mt-4 space-y-3">
        <div className="h-20 animate-pulse rounded-2xl bg-white/5" />
        <div className="h-20 animate-pulse rounded-2xl bg-white/5" />
      </div>
    </main>
  );
}
