"use client";

import { useEffect, useState } from "react";

type Format = "landscape" | "square";

const NETWORKS = [
  { name: "X", build: (message: string, url: string) => `https://twitter.com/intent/tweet?text=${q(message)}&url=${q(url)}` },
  { name: "Telegram", build: (message: string, url: string) => `https://t.me/share/url?url=${q(url)}&text=${q(message)}` },
  { name: "WhatsApp", build: (message: string, url: string) => `https://wa.me/?text=${q(`${message} ${url}`)}` },
  { name: "Reddit", build: (message: string, url: string) => `https://www.reddit.com/submit?url=${q(url)}&title=${q(message)}` },
  { name: "Farcaster", build: (message: string, url: string) => `https://warpcast.com/~/compose?text=${q(`${message} ${url}`)}` },
  { name: "Bluesky", build: (message: string, url: string) => `https://bsky.app/intent/compose?text=${q(`${message} ${url}`.slice(0, 300))}` },
  { name: "LinkedIn", build: (_message: string, url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${q(url)}` },
  { name: "Facebook", build: (_message: string, url: string) => `https://www.facebook.com/sharer/sharer.php?u=${q(url)}` },
] as const;

function q(value: string): string {
  return encodeURIComponent(value);
}

function clip(value: string, max = 240): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function SharePanel({
  pageUrl,
  imagePath,
  message,
  filename,
}: {
  pageUrl: string;
  imagePath: string;
  message: string;
  filename: string;
}) {
  const [format, setFormat] = useState<Format>("landscape");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [link, setLink] = useState(pageUrl);

  useEffect(() => {
    if (pageUrl) {
      setLink(pageUrl);
      return;
    }
    setLink(window.location.href);
  }, [pageUrl]);

  useEffect(() => {
    if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") return;
    const file = new File([new Uint8Array([137, 80, 78, 71])], "card.png", { type: "image/png" });
    setCanNative(navigator.canShare({ files: [file] }));
  }, []);

  useEffect(() => {
    setPreviewFailed(false);
  }, [format, imagePath]);

  const cardPath = `${imagePath}${imagePath.includes("?") ? "&" : "?"}format=${format}`;
  const text = clip(message);

  async function loadPng(): Promise<Blob> {
    const response = await fetch(cardPath);
    if (!response.ok) throw new Error("card");
    const blob = await response.blob();
    if (!blob.size) throw new Error("card");
    return blob.type === "image/png" ? blob : new Blob([await blob.arrayBuffer()], { type: "image/png" });
  }

  async function download() {
    setBusy(true);
    setStatus(null);
    try {
      const blob = await loadPng();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename.replace(/[^\w.-]+/g, "-").slice(0, 80);
      anchor.click();
      URL.revokeObjectURL(objectUrl);
      setStatus("PNG downloaded.");
    } catch {
      setStatus("Couldn't download the card.");
    } finally {
      setBusy(false);
    }
  }

  async function copyImage() {
    setBusy(true);
    setStatus(null);
    try {
      const blob = await loadPng();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setStatus("Image copied.");
    } catch {
      setStatus("Couldn't copy the image. Download the PNG instead.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    setStatus(null);
    try {
      await navigator.clipboard.writeText(link);
      setStatus("Link copied.");
    } catch {
      setStatus("Couldn't copy the link.");
    }
  }

  async function nativeShare() {
    setBusy(true);
    setStatus(null);
    try {
      const blob = await loadPng();
      const file = new File([blob], filename.replace(/[^\w.-]+/g, "-").slice(0, 80), { type: "image/png" });
      await navigator.share({ files: [file], title: "GEAR-5", text, url: link });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatus("Couldn't open the share sheet.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="glass rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">Share card</p>
        <div className="flex rounded-full border border-white/10 p-1" role="group" aria-label="Card format">
          {(["landscape", "square"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFormat(option)}
              className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                format === option ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
              }`}
              aria-pressed={format === option}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className={`mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black/40 ${format === "square" ? "mx-auto max-w-md" : ""}`}>
        {previewFailed ? (
          <p className="px-4 py-16 text-center text-sm text-white/50">Card preview unavailable.</p>
        ) : (
          <img
            src={cardPath}
            alt="GEAR-5 share card"
            className={`w-full object-cover ${format === "square" ? "aspect-square" : "aspect-[1200/630]"}`}
            onError={() => setPreviewFailed(true)}
          />
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => void download()} disabled={busy} className="h-10 rounded-full bg-accent px-4 text-sm font-semibold text-[#14030C] transition hover:brightness-110 disabled:opacity-50">
          Download PNG
        </button>
        <button type="button" onClick={() => void copyImage()} disabled={busy} className="h-10 rounded-full border border-white/15 px-4 text-sm text-white transition hover:border-accent/60 hover:text-accent disabled:opacity-50">
          Copy image
        </button>
        <button type="button" onClick={() => void copyLink()} className="h-10 rounded-full border border-white/15 px-4 text-sm text-white transition hover:border-accent/60 hover:text-accent">
          Copy link
        </button>
        {canNative ? (
          <button type="button" onClick={() => void nativeShare()} disabled={busy} className="h-10 rounded-full border border-white/15 px-4 text-sm text-white transition hover:border-accent/60 hover:text-accent disabled:opacity-50">
            Share…
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {NETWORKS.map((network) => (
          <a
            key={network.name}
            href={network.build(text, link)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/75 transition hover:border-accent/40 hover:text-white"
          >
            {network.name}
          </a>
        ))}
      </div>
      <p className="mt-3 text-xs text-white/40">Discord: use Copy link or Download PNG.</p>
      {status ? (
        <p className="mt-2 text-sm text-white/70" role="status">
          {status}
        </p>
      ) : null}
    </section>
  );
}
