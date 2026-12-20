import Link from "next/link";

export function AskHover({
  kicker,
  prompts,
}: {
  kicker: string;
  prompts: { label: string; question: string }[];
}) {
  return (
    <div className="ask-hover ask-hover-block mt-4">
      <p className="ask-hover-kicker text-sm text-white/55">{kicker}</p>
      <div className="ask-hover-panel mt-2 flex flex-wrap gap-2">
        {prompts.map((prompt) => (
          <Link
            key={prompt.label}
            href={askHref(prompt.question)}
            className="ask-chip rounded-full px-3 py-2 text-sm text-white/85"
          >
            {prompt.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function askHref(question: string) {
  return `/agent?q=${encodeURIComponent(question)}`;
}

export function coinAskPrompts(symbol: string, mint: string, score?: number) {
  const name = symbol.replace(/^\$/, "");
  const prompts = [
    {
      label: "What's the lore?",
      question: `What's the lore behind ${name} (${mint})?`,
    },
    {
      label: "Is it safe?",
      question: `Is ${name} safe? Look up ${mint}.`,
    },
  ];
  if (score != null) {
    prompts.push({
      label: "Why this score?",
      question: `Why does ${name} score ${score}? Look up ${mint}.`,
    });
  }
  return prompts;
}
