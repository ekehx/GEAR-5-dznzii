import type { Metadata } from "next";
import { AgentChat } from "@/components/AgentChat";
import { siteOrigin } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const origin = await siteOrigin();
  const image = `${origin}/api/og/agent`;
  return {
    title: "Ask GEAR-5",
    description:
      "Ask GEAR-5 about a Solana token or wallet. It answers in plain text, and gives a verdict only after it looks one up. Not financial advice.",
    openGraph: {
      title: "Ask GEAR-5",
      description:
        "Ask GEAR-5 about a Solana token or wallet. It answers in plain text, and gives a verdict only after it looks one up. Not financial advice.",
      siteName: "GEAR-5",
      images: [{ url: image, width: 1200, height: 630, alt: "Ask GEAR-5" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Ask GEAR-5",
      description:
        "Ask GEAR-5 about a Solana token or wallet. It answers in plain text, and gives a verdict only after it looks one up. Not financial advice.",
      images: [image],
    },
  };
};

export default function AgentPage() {
  return (
    <main className="rise mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <p className="text-[11px] uppercase tracking-[0.28em] text-accent">Agent</p>
      <h1 className="mt-3 font-display text-5xl tracking-tight text-white sm:text-6xl">Ask GEAR-5</h1>
      <p className="mt-4 max-w-2xl text-base text-white/60 sm:text-lg">
        Ask about a token or a wallet. GEAR-5 answers in plain text, and gives a verdict only after it looks one up. Not financial advice.
      </p>
      <div className="mt-8">
        <AgentChat />
      </div>
    </main>
  );
}
