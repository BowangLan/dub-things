import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };

const campus = readFile(join(process.cwd(), "public/campus.png"), "base64");
const icon = readFile(join(process.cwd(), "app/icon.svg"), "base64");

export async function shareImage(title: string, subtitle: string) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#faf8ff",
        color: "#281946",
      }}
    >
      <div
        style={{
          height: 216,
          backgroundImage: `url(data:image/png;base64,${await campus})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "40px 64px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 36,
            fontWeight: 700,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/svg+xml;base64,${await icon}`}
            width={52}
            height={47}
            alt=""
          />
          dub-things
        </div>
        <div
          style={{
            marginTop: 28,
            maxWidth: 900,
            fontSize: title.length > 26 ? 68 : 84,
            lineHeight: 1.08,
            fontWeight: 700,
            letterSpacing: "-0.04em",
            display: "block",
            lineClamp: 2,
            wordBreak: "break-word",
          }}
        >
          {title}
        </div>
        <div style={{ marginTop: 24, fontSize: 34, color: "#6437bc" }}>
          {subtitle}
        </div>
      </div>
    </div>,
    size,
  );
}
