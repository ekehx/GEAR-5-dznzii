import type { RiskLevel } from "./score";

export const LEVEL_META: Record<
  RiskLevel,
  { hex: string; chip: string; text: string }
> = {
  LOW: {
    hex: "#3DDC97",
    chip: "bg-[#3DDC97]/15 text-[#3DDC97] ring-[#3DDC97]/35",
    text: "text-[#3DDC97]",
  },
  MEDIUM: {
    hex: "#F5C451",
    chip: "bg-[#F5C451]/15 text-[#F5C451] ring-[#F5C451]/35",
    text: "text-[#F5C451]",
  },
  HIGH: {
    hex: "#FF8A3D",
    chip: "bg-[#FF8A3D]/15 text-[#FF8A3D] ring-[#FF8A3D]/35",
    text: "text-[#FF8A3D]",
  },
  EXTREME: {
    hex: "#FF4D6A",
    chip: "bg-[#FF4D6A]/15 text-[#FF4D6A] ring-[#FF4D6A]/40",
    text: "text-[#FF4D6A]",
  },
};

export const SEVERITY_CHIP: Record<string, string> = {
  info: "bg-white/10 text-white/70 ring-white/15",
  low: "bg-[#3DDC97]/15 text-[#3DDC97] ring-[#3DDC97]/30",
  medium: "bg-[#F5C451]/15 text-[#F5C451] ring-[#F5C451]/30",
  high: "bg-[#FF8A3D]/15 text-[#FF8A3D] ring-[#FF8A3D]/30",
  critical: "bg-[#FF4D6A]/15 text-[#FF4D6A] ring-[#FF4D6A]/35",
};
