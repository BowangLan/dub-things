import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };

const campus = readFile(join(process.cwd(), "public/campus.png"), "base64");
const icon = readFile(join(process.cwd(), "app/icon.svg"), "base64");

export async function shareImage(
  title: string,
  subtitle: string,
  label?: string,
) {
  return new ImageResponse(
    <div
      style={{
        ...size,
        display: "flex",
        flexDirection: "column",
        padding: "54px 68px",
        background: "#fff",
        color: "#281946",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`data:image/png;base64,${await campus}`}
        width={size.width}
        height={398}
        style={{ position: "absolute", bottom: 0, left: 0 }}
        alt=""
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          ...size,
          backgroundImage:
            "linear-gradient(180deg, #eee9ff 0%, #fdfaff 41%, rgba(255,255,255,0) 55%)",
        }}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontSize: 36,
          letterSpacing: "-0.03em",
          WebkitTextStroke: "0.6px #281946",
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
        {label && (
          <div
            style={{
              marginLeft: 12,
              padding: "6px 16px",
              borderRadius: 6,
              background: "#5525ad",
              color: "#fff",
              fontSize: 32,
              letterSpacing: "-0.02em",
              WebkitTextStroke: "0.5px #fff",
            }}
          >
            {label}
          </div>
        )}
      </div>
      <div
        style={{
          marginTop: 26,
          maxWidth: 876,
          fontSize: title.length > 42 ? 64 : title.length > 26 ? 76 : 86,
          lineHeight: 1.04,
          letterSpacing: "-0.045em",
          WebkitTextStroke: "2px #281946",
          display: "block",
          lineClamp: 2,
          wordBreak: "break-word",
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: 20,
          fontSize: subtitle.length > 38 ? 27 : 32,
          color: "#6437bc",
        }}
      >
        {subtitle}
      </div>
    </div>,
    size,
  );
}
