import { COINGECKO_LOGO } from "./og-logo";

export type OgSize = "landscape" | "square";

export type OgTokenInfo = {
  imageUrl: string | null;
  price: string;
  change: string | null;
  changeUp: boolean;
  fdv: string;
  volume: string;
  about: string;
};

export type OgCardCopy = {
  eyebrow: string;
  title: string;
  score: string | null;
  level: string | null;
  body: string;
  color: string;
  size: OgSize;
  token?: OgTokenInfo;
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

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: "flex",
        padding: 3,
        background: "linear-gradient(140deg, rgba(34,211,238,0.7) 0%, rgba(139,92,246,0.45) 42%, rgba(255,255,255,0.08) 78%)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          position: "relative",
          background: "#05070D",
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
            background: "radial-gradient(circle, rgba(34,211,238,0.34) 0%, rgba(34,211,238,0) 70%)",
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
            background: "radial-gradient(circle, rgba(139,92,246,0.34) 0%, rgba(139,92,246,0) 70%)",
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
            opacity: 0.06,
          }}
        />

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
            <div style={{ display: "flex", fontSize: square ? 28 : 22, fontWeight: 600, color: "#E6EAF5" }}>GEAR-5</div>
            <div style={{ display: "flex", fontSize: square ? 22 : 18, color: "rgba(230,234,245,0.55)" }}>
              Solana token & wallet security intelligence
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", marginTop: square ? 56 : 24 }}>
            <div style={{ display: "flex", fontSize: square ? 26 : 20, color: "rgba(230,234,245,0.55)" }}>{eyebrow}</div>
            <div
              style={{
                display: "flex",
                fontSize: square ? 72 : 52,
                fontWeight: 600,
                marginTop: 8,
                lineHeight: 1.08,
                color: "#F8FAFC",
                maxWidth: square ? 980 : 760,
              }}
            >
              {title}
            </div>
            {score || level ? (
              <div style={{ display: "flex", alignItems: "center", marginTop: square ? 32 : 16 }}>
                {score ? (
                  <div
                    style={{
                      display: "flex",
                      fontSize: square ? 120 : 84,
                      fontWeight: 600,
                      color,
                      lineHeight: 0.95,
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
                      marginLeft: score ? 22 : 0,
                      paddingLeft: 18,
                      paddingRight: 18,
                      paddingTop: 6,
                      paddingBottom: 6,
                      borderRadius: 999,
                      background: `${color}22`,
                      border: `1px solid ${color}`,
                      color,
                      fontSize: square ? 28 : 22,
                      fontWeight: 600,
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
          <div style={{ display: "flex", width: 1, height: square ? 28 : 22, background: "rgba(255,255,255,0.16)", marginRight: 16 }} />
          <div style={{ display: "flex", alignItems: "center", fontSize: square ? 26 : 22, color: "rgba(255,255,255,0.88)" }}>
            <div style={{ display: "flex" }}>Data by</div>
            <div style={{ display: "flex", marginLeft: 8, marginRight: 8, color: "#4ade80", fontWeight: 600 }}>Coingecko</div>
            <div style={{ display: "flex" }}>API</div>
          </div>
        </div>
      </div>
    </div>
  );
}
