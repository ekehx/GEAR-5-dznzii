"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatUsd } from "@/lib/format";

export type ChartPoint = {
  time: number;
  close: number;
};

export function PriceChart({ points }: { points: ChartPoint[] }) {
  if (points.length === 0) {
    return (
      <div className="grid h-72 place-items-center text-sm text-white/45">
        No hourly candles for this token yet.
      </div>
    );
  }

  const data = points.map((point) => ({
    ...point,
    label: new Date(point.time * 1000).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
    }),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF4DDE" stopOpacity={0.38} />
              <stop offset="100%" stopColor="#FF4DDE" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" hide />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Tooltip
            cursor={{ stroke: "rgba(255,77,222,0.4)" }}
            contentStyle={{
              background: "#0c1016",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 12,
              color: "#fff",
            }}
            labelStyle={{ color: "rgba(255,255,255,0.55)" }}
            formatter={(value) => {
              const numeric = typeof value === "number" ? value : Number(value);
              return [formatUsd(Number.isFinite(numeric) ? numeric : null), "Close"];
            }}
          />
          <Area type="monotone" dataKey="close" stroke="#FF4DDE" strokeWidth={2} fill="url(#priceFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
