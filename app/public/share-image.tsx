import campus from "../../public/campus.png?inline";
import icon from "../../public/icon.svg?inline";
import { ImageResponse } from "@vercel/og";

export const size = { width: 1200, height: 630 };

export async function shareImage(
  title: string,
  subtitle: string,
  headline = "Dub Things",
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
      <img
        src={campus}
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
          position: "relative",
          display: "flex",
          flexDirection: "column",
        }}
      >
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
          <img src={icon} width={52} height={47} alt="" />
          {headline}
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
      </div>
    </div>,
    size,
  );
}
