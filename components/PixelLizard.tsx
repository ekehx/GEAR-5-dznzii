"use client";

import { useEffect, useRef } from "react";
import { useEffects } from "./effects";

const W = 16;
const H = 7;

const PALETTE: Record<string, string> = {
  k: "#14030C",
  p: "#FF4DDE",
  h: "#FFB3F0",
  c: "#7AF0FF",
  w: "#FFF7FF",
  d: "#8E1768",
};

const WALK = [
  ["......c.........", "...pppppp.......", ".dpppppppppk....", "ppppwpppppppk...", "hppppppppppppk..", ".pppppppppppk...", "..p..pp..pp....."],
  [".....c..........", "...pppppp.......", ".dpppppppppk....", "ppppwpppppppk...", "hppppppppppppk..", ".pppppppppppk...", ".pp..pp..pp....."],
  ["....c...........", "...pppppp.......", ".dpppppppppk....", "ppppwpppppppk...", "hppppppppppppk..", ".pppppppppppk...", "pp..pp..pp......"],
];

const TONGUE = ["......c.........", "...ppppppccc....", ".dpppppppppk....", "ppppwpppppppk...", "hppppppppppppk..", ".pppppppppppk...", "..p..pp..pp....."];

type Critter = {
  el: HTMLCanvasElement;
  distance: number;
  speed: number;
  scale: number;
  tongueUntil: number;
  nextTongue: number;
  frame: number;
  frameTime: number;
  active: boolean;
  lap: number;
  joinAt: number;
  waiting: boolean;
};

function paint(canvas: HTMLCanvasElement, rows: string[]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const color = PALETTE[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function place(critter: Critter, width: number, height: number, mobile: boolean, now: number) {
  const scale = critter.scale;
  const spriteW = W * scale;
  const spriteH = H * scale;
  const inset = mobile ? 18 : 22;
  let x = inset;
  let y = height - inset;
  let rotation = 0;

  if (mobile) {
    const span = Math.max(40, width - spriteW - 16);
    const travel = (critter.distance % (span * 2) + span * 2) % (span * 2);
    const forward = travel < span;
    const along = forward ? travel : span * 2 - travel;
    x = 8 + along;
    y = height - spriteH - 8;
    rotation = forward ? 0 : 180;
  } else {
    const left = inset;
    const right = Math.max(left + 40, width - inset);
    const top = inset;
    const bottom = Math.max(top + 40, height - inset);
    const wide = right - left;
    const tall = bottom - top;
    const peri = 2 * (wide + tall);
    const s = ((critter.distance % peri) + peri) % peri;
    if (s < wide) {
      x = left + s;
      y = bottom;
      rotation = 0;
    } else if (s < wide + tall) {
      x = right;
      y = bottom - (s - wide);
      rotation = -90;
    } else if (s < wide + tall + wide) {
      x = right - (s - wide - tall);
      y = top;
      rotation = 180;
    } else {
      x = left;
      y = top + (s - wide - tall - wide);
      rotation = 90;
    }
    x -= spriteW / 2;
    y -= spriteH / 2;
  }

  const bob = Math.sin(now / 180) * 1.4;
  critter.el.style.transform = `translate3d(${x}px, ${y + bob}px, 0) rotate(${rotation}deg)`;
}

export function PixelLizard() {
  const { active } = useEffects();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const root = host.current;
    if (!root) return;

    const make = (scale: number, waiting: boolean): Critter => {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      canvas.className = "fx-lizard";
      canvas.style.width = `${W * scale}px`;
      canvas.style.height = `${H * scale}px`;
      canvas.setAttribute("aria-hidden", "true");
      paint(canvas, WALK[0]);
      root.appendChild(canvas);
      const now = performance.now();
      return {
        el: canvas,
        distance: waiting ? 0 : Math.random() * 200,
        speed: waiting ? 34 : 42,
        scale,
        tongueUntil: 0,
        nextTongue: now + 20000 + Math.random() * 20000,
        frame: 0,
        frameTime: 0,
        active: !waiting,
        lap: 0,
        joinAt: now + 20000 + Math.random() * 20000,
        waiting,
      };
    };

    const lead = make(2.15, false);
    const pal = make(1.35, true);
    const critters = [lead, pal];
    let raf = 0;
    let last = performance.now();
    let running = true;

    const loop = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const mobile = window.innerWidth < 768;
      const width = window.innerWidth;
      const height = window.innerHeight;

      for (const critter of critters) {
        if (critter.waiting) {
          critter.el.style.opacity = "0";
          if (!mobile && now >= critter.joinAt) {
            critter.waiting = false;
            critter.active = true;
            critter.distance = 0;
            critter.lap = 0;
            critter.el.style.opacity = "1";
          }
          continue;
        }
        if (mobile && critter !== lead) {
          critter.el.style.opacity = "0";
          continue;
        }
        critter.el.style.opacity = "1";
        const licking = now < critter.tongueUntil;
        if (!licking && now >= critter.nextTongue) {
          critter.tongueUntil = now + 720;
          critter.nextTongue = now + 20000 + Math.random() * 20000;
        }
        if (!licking && now >= critter.tongueUntil) {
          critter.distance += critter.speed * dt;
          if (critter !== lead) {
            const span = (window.innerWidth + window.innerHeight) * 2;
            if (critter.distance - critter.lap > span) {
              critter.waiting = true;
              critter.joinAt = now + 20000 + Math.random() * 20000;
              critter.el.style.opacity = "0";
              continue;
            }
          }
        }
        critter.frameTime += dt;
        if (critter.frameTime > 0.18) {
          critter.frameTime = 0;
          critter.frame = (critter.frame + 1) % WALK.length;
          paint(critter.el, licking ? TONGUE : WALK[critter.frame]);
        } else if (licking) {
          paint(critter.el, TONGUE);
        }
        place(critter, width, height, mobile && critter === lead, now);
      }
    };

    raf = requestAnimationFrame(loop);
    const onHide = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onHide);
      critters.forEach((critter) => critter.el.remove());
    };
  }, [active]);

  if (!active) return null;
  return <div ref={host} className="fx-lizard-layer" aria-hidden />;
}
