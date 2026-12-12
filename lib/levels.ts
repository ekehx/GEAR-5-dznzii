import type { RiskLevel } from "./score";

export const LEVEL_META: Record<
  RiskLevel,
  { hex: string; chip: string; text: string }
> = {
  LOW: {
    hex: "#34D399",
    chip: "bg-[#34D399]/15 text-[#34D399] ring-[#34D399]/35",
    text: "text-[#34D399]",
  },
  MEDIUM: {
    hex: "#FBBF24",
    chip: "bg-[#FBBF24]/15 text-[#FBBF24] ring-[#FBBF24]/35",
    text: "text-[#FBBF24]",
  },
  HIGH: {
    hex: "#FB923C",
    chip: "bg-[#FB923C]/15 text-[#FB923C] ring-[#FB923C]/35",
    text: "text-[#FB923C]",
  },
  EXTREME: {
    hex: "#F43F5E",
    chip: "bg-[#F43F5E]/15 text-[#F43F5E] ring-[#F43F5E]/40",
    text: "text-[#F43F5E]",
  },
};

export const SEVERITY_CHIP: Record<string, string> = {
  info: "bg-white/10 text-white/70 ring-white/15",
  low: "bg-[#34D399]/15 text-[#34D399] ring-[#34D399]/30",
  medium: "bg-[#FBBF24]/15 text-[#FBBF24] ring-[#FBBF24]/30",
  high: "bg-[#FB923C]/15 text-[#FB923C] ring-[#FB923C]/30",
  critical: "bg-[#F43F5E]/15 text-[#F43F5E] ring-[#F43F5E]/35",
};
