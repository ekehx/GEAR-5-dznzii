import { ImageResponse } from "next/og";
import { GearOgCard, ogDimensions, ogSize } from "@/lib/og-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const size = ogSize(request);
  const { width, height } = ogDimensions(size);
  return new ImageResponse(
    (
      <GearOgCard
        eyebrow="Agent"
        title="Ask GEAR-5"
        score={null}
        level={null}
        body="Ask GEAR-5 about a token or wallet. A read of the data, not financial advice."
        color="#FF4DDE"
        size={size}
      />
    ),
    { width, height },
  );
}
