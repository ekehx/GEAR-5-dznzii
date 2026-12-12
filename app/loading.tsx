export default function HomeLoading() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <div className="h-4 w-40 animate-pulse rounded-full bg-white/10" />
      <div className="mt-6 h-20 w-64 animate-pulse rounded-2xl bg-white/10" />
      <div className="mt-8 h-16 max-w-3xl animate-pulse rounded-2xl bg-white/10" />
      <div className="mt-12 grid gap-4 xl:grid-cols-2">
        <div className="h-96 animate-pulse rounded-3xl bg-white/5" />
        <div className="h-96 animate-pulse rounded-3xl bg-white/5" />
      </div>
    </main>
  );
}
