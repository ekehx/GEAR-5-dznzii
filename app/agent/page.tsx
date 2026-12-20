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
}

export default function AgentPage() {
  return (
    <main className="agent-shell">
      <AgentChat />
    </main>
  );
}
