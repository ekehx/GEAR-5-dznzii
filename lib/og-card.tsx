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

export function GearOgCard({ eyebrow, title, score, level, body, color, size, token }: OgCardCopy) {
  if (token) {
    return <TokenShareCard eyebrow={eyebrow} title={title} score={score} level={level} color={color} size={size} token={token} />;
  }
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

function clipAbout(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > 40 ? cut.slice(0, space) : cut).trim()}...`;
}

function TokenShareCard({
  eyebrow,
  title,
  score,
  level,
  color,
  size,
  token,
}: {
  eyebrow: string;
  title: string;
  score: string | null;
  level: string | null;
  color: string;
  size: OgSize;
  token: OgTokenInfo;
}) {
  const { width, height } = ogDimensions(size);
  const square = size === "square";
  const avatar = square ? 132 : 96;
  const about = clipAbout(token.about, square ? 360 : 190);

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: "flex",
        padding: 3,
        background: "linear-gradient(145deg, #f4f4f5 0%, #6b6b6b 20%, #111111 48%, #cfcfcf 100%)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          position: "relative",
          background: "#08090c",
          overflow: "hidden",
          paddingTop: square ? 56 : 32,
          paddingLeft: square ? 56 : 40,
          paddingRight: square ? 56 : 40,
          paddingBottom: square ? 32 : 24,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -90,
            right: -50,
            width: square ? 460 : 320,
            height: square ? 460 : 320,
            borderRadius: 999,
            background: "radial-gradient(circle, rgba(52,211,153,0.22) 0%, rgba(52,211,153,0) 72%)",
            display: "flex",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", position: "relative" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: avatar + 12,
              height: avatar + 12,
              borderRadius: 999,
              border: "3px solid #34D399",
              marginRight: square ? 24 : 18,
            }}
          >
            {token.imageUrl ? (
              <img
                src={token.imageUrl}
                width={avatar}
                height={avatar}
                style={{ width: avatar, height: avatar, borderRadius: 999, objectFit: "cover" }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: avatar,
                  height: avatar,
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.08)",
                  color: "#F8FAFC",
                  fontSize: square ? 36 : 28,
                  fontWeight: 600,
                }}
              >
                {eyebrow.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: square ? 72 : 56, fontWeight: 600, color: "#F8FAFC", lineHeight: 1 }}>
              ${eyebrow.toUpperCase()}
            </div>
            <div style={{ display: "flex", marginTop: 8, fontSize: square ? 26 : 22, color: "rgba(230,234,245,0.58)" }}>
              {title} · Solana
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", marginTop: square ? 22 : 16, position: "relative" }}>
          <div
            style={{
              display: "flex",
              paddingLeft: 14,
              paddingRight: 14,
              paddingTop: 5,
              paddingBottom: 5,
              borderRadius: 999,
              background: "rgba(255,255,255,0.06)",
              color: "rgba(230,234,245,0.82)",
              fontSize: square ? 22 : 18,
            }}
          >
            Solana
          </div>
          {level ? (
            <div
              style={{
                display: "flex",
                marginLeft: 10,
                paddingLeft: 14,
                paddingRight: 14,
                paddingTop: 5,
                paddingBottom: 5,
                borderRadius: 999,
                border: `1px solid ${color}`,
                color,
                fontSize: square ? 22 : 18,
                fontWeight: 600,
              }}
            >
              {level}
              {score ? ` ${score}` : ""}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: square ? 22 : 16,
            borderRadius: 18,
            border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(0,0,0,0.32)",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: square ? 24 : 16 }}>
            <div style={{ display: "flex", fontSize: square ? 18 : 14, letterSpacing: 1.6, color: "#8B93A7" }}>PRICE</div>
            <div style={{ display: "flex", marginTop: 6, fontSize: square ? 46 : 36, fontWeight: 600, color: "#F8FAFC" }}>{token.price}</div>
            {token.change ? (
              <div style={{ display: "flex", marginTop: 4, fontSize: square ? 22 : 18, color: token.changeUp ? "#34D399" : "#F43F5E" }}>
                {token.change}
              </div>
            ) : null}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flexGrow: 1,
              padding: square ? 24 : 16,
              borderLeft: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ display: "flex", fontSize: square ? 18 : 14, letterSpacing: 1.6, color: "#8B93A7" }}>FDV</div>
            <div style={{ display: "flex", marginTop: 6, fontSize: square ? 46 : 36, fontWeight: 600, color: "#F8FAFC" }}>{token.fdv}</div>
            <div style={{ display: "flex", marginTop: 4, fontSize: square ? 22 : 18, color: "rgba(230,234,245,0.58)" }}>
              24h Vol: {token.volume}
            </div>
          </div>
        </div>

        {about ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: square ? 22 : 14, position: "relative" }}>
            <div style={{ display: "flex", fontSize: square ? 16 : 13, letterSpacing: 1.6, color: "#8B93A7" }}>ABOUT</div>
            <div
              style={{
                display: "flex",
                marginTop: 6,
                fontSize: square ? 24 : 18,
                lineHeight: 1.35,
                color: "rgba(230,234,245,0.7)",
              }}
            >
              {about}
            </div>
          </div>
        ) : null}

        <div style={{ display: "flex", flexGrow: 1 }} />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginTop: square ? 18 : 12,
            paddingTop: 12,
            paddingBottom: 12,
            paddingLeft: 14,
            paddingRight: 14,
            borderRadius: 16,
            border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(0,0,0,0.28)",
            position: "relative",
          }}
        >
          {COINGECKO_LOGO ? (
            <img
              src={COINGECKO_LOGO}
              width={32}
              height={32}
              style={{ width: 32, height: 32, borderRadius: 16, marginRight: 12 }}
            />
          ) : null}
          <div style={{ display: "flex", width: 1, height: 18, background: "rgba(255,255,255,0.16)", marginRight: 12 }} />
          <div style={{ display: "flex", alignItems: "center", fontSize: square ? 22 : 18, color: "rgba(255,255,255,0.88)" }}>
            <div style={{ display: "flex" }}>Data by</div>
            <div style={{ display: "flex", marginLeft: 8, marginRight: 8, color: "#4ade80", fontWeight: 600 }}>Coingecko</div>
            <div style={{ display: "flex" }}>API</div>
          </div>
        </div>
      </div>
    </div>
  );
}
