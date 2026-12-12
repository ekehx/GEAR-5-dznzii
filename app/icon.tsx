import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#05060a",
          color: "#FF4DDE",
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 0.5,
        }}
      >
        G5
      </div>
    ),
    size,
  );
}
