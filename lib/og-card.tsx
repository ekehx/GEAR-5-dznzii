import { COINGECKO_LOGO } from "./og-logo";

export type OgSize = "landscape" | "square";

export type OgCardCopy = {
  eyebrow: string;
  title: string;
  score: string | null;
  level: string | null;
  body: string;
  color: string;
  size: OgSize;
};

const GRID_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200"><defs><pattern id="g" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1.15" fill="white"/></pattern></defs><rect width="1200" height="1200" fill="url(#g)"/></svg>';

const GRID_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(GRID_SVG)}`;

export function readQuery(request: Request, name: string, max = 32): string {
  const raw = new URL(request.url).searchParams.get(name);
  if (!raw) return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
}

export function ogSize(request: Request): OgSize {
  const format = readQuery(request, "format", 16).toLowerCase().replace(/[^a-z]/g, "");
  return format === "square" ? "square" : "landscape";
}

export function ogDimensions(size: OgSize): { width: number; height: number } {
  return size === "square" ? { width: 1200, height: 1200 } : { width: 1200, height: 630 };
}

export function GearOgCard({ eyebrow, title, score, level, body, color, size }: OgCardCopy) {
  const { width, height } = ogDimensions(size);
  const square = size === "square";
  const logo = 40;
  const pad = square ? 72 : 56;
  const ring = square ? 720 : 520;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: "flex",
        padding: 3,
        background: `linear-gradient(140deg, ${color} 0%, rgba(255,77,222,0.55) 28%, rgba(255,255,255,0.08) 70%)`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          position: "relative",
          background: "#05060a",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: square ? -180 : -220,
            right: square ? -160 : -180,
            width: square ? 820 : 680,
            height: square ? 820 : 680,
            borderRadius: 999,
            background: `radial-gradient(circle, ${color}66 0%, ${color}00 68%)`,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: square ? 40 : -80,
            left: square ? -140 : -120,
            width: square ? 460 : 380,
            height: square ? 460 : 380,
            borderRadius: 999,
            background: "radial-gradient(circle, rgba(255,77,222,0.34) 0%, rgba(255,77,222,0) 70%)",
            display: "flex",
          }}
        />
        <img
          src={GRID_URI}
          width={width}
          height={height}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height,
            opacity: 0.22,
          }}
        />
        <svg
          width={ring}
          height={ring}
          viewBox="0 0 640 640"
          style={{
            position: "absolute",
            right: square ? -40 : -70,
            top: square ? 210 : -36,
          }}
        >
          <circle cx="320" cy="320" r="250" fill="none" stroke={color} strokeWidth="2" opacity="0.45" />
          <circle cx="320" cy="320" r="208" fill="none" stroke={color} strokeWidth="26" strokeLinecap="round" strokeDasharray="460 900" opacity="0.32" />
        </svg>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flexGrow: 1,
            paddingTop: pad,
            paddingLeft: pad,
            paddingRight: pad,
            paddingBottom: square ? 28 : 20,
            position: "relative",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: square ? 30 : 26, letterSpacing: 4, color: "#FF4DDE" }}>GEAR-5</div>
            <div style={{ display: "flex", fontSize: square ? 24 : 20, color: "rgba(255,255,255,0.62)" }}>
              Solana token & wallet security intelligence
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", marginTop: square ? 64 : 28 }}>
            <div style={{ display: "flex", fontSize: square ? 30 : 24, color: "rgba(255,255,255,0.58)", letterSpacing: 1 }}>{eyebrow}</div>
            <div
              style={{
                display: "flex",
                fontSize: square ? 76 : 58,
                fontWeight: 700,
                marginTop: 10,
                lineHeight: 1.05,
                color: "#f4f7fb",
                maxWidth: square ? 980 : 760,
              }}
            >
              {title}
            </div>
            {score || level ? (
              <div style={{ display: "flex", alignItems: "flex-end", marginTop: square ? 36 : 18 }}>
                {score ? (
                  <div
                    style={{
                      display: "flex",
                      fontSize: square ? 148 : 112,
                      fontWeight: 700,
                      color,
                      lineHeight: 0.9,
                      textShadow: `0 0 28px ${color}`,
                    }}
                  >
                    {score}
                  </div>
                ) : null}
                {level ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      marginLeft: score ? 26 : 0,
                      marginBottom: square ? 18 : 12,
                      paddingLeft: 22,
                      paddingRight: 22,
                      paddingTop: 8,
                      paddingBottom: 8,
                      borderRadius: 999,
                      background: `${color}24`,
                      border: `2px solid ${color}`,
                      color,
                      fontSize: square ? 34 : 28,
                      fontWeight: 700,
                      letterSpacing: 2,
                    }}
                  >
                    {level}
                  </div>
                ) : null}
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                marginTop: square ? 36 : 18,
                fontSize: square ? 32 : 26,
                lineHeight: 1.35,
                color: "rgba(244,247,251,0.88)",
                maxWidth: square ? 960 : 820,
              }}
            >
              {body}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            background: "#020308",
            paddingTop: square ? 26 : 18,
            paddingBottom: square ? 26 : 18,
            paddingLeft: pad,
            paddingRight: pad,
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {COINGECKO_LOGO ? (
            <img
              src={COINGECKO_LOGO}
              width={logo}
              height={logo}
              style={{ width: logo, height: logo, borderRadius: logo / 2, marginRight: 14 }}
            />
          ) : null}
          <div style={{ display: "flex", fontSize: square ? 26 : 22, color: "rgba(255,255,255,0.9)" }}>Data by Coingecko API</div>
        </div>
      </div>
    </div>
  );
}
