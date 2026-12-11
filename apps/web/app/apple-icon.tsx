import { ImageResponse } from "next/og";

// Ícono al guardar la tienda en la pantalla de inicio del iPhone.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#1d4a32",
      }}
    >
      <svg width="132" height="132" viewBox="0 0 32 32">
        <path d="M2 27 12.5 11l5 7.2L21 13l9 14Z" fill="#faf6ef" />
        <ellipse
          cx="21"
          cy="7"
          rx="3.4"
          ry="4.6"
          transform="rotate(32 21 7)"
          fill="#e0574a"
        />
      </svg>
    </div>,
    size,
  );
}
