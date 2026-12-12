"use client";

import { motion, useReducedMotion } from "framer-motion";

export function Backdrop() {
  const reduce = useReducedMotion();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,77,222,0.18),transparent_52%)]" />
      <motion.div
        className="absolute -left-24 top-8 h-80 w-80 rounded-full bg-accent/20 blur-3xl"
        animate={reduce ? undefined : { x: [0, 48, 0], y: [0, 28, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute right-[-4rem] top-40 h-96 w-96 rounded-full bg-accent/10 blur-3xl"
        animate={reduce ? undefined : { x: [0, -36, 0], y: [0, 46, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:80px_80px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
    </div>
  );
}
