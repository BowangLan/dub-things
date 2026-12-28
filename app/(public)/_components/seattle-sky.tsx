"use client";

import { type CSSProperties, useSyncExternalStore } from "react";
import { getTimes } from "suncalc";
import "./seattle-sky.css";

const minute = 60_000;
export const skyModes = ["auto", "sunrise", "day", "sunset", "night"] as const;
export type SkyMode = (typeof skyModes)[number];
type Sky = { phase: Exclude<SkyMode, "auto"> | null; elevation: number };

function seattleSky(now: Date): Sky {
  // Use Seattle's solar day, even when sunset falls on the next UTC date.
  const { dawn, sunrise, goldenHourEnd, goldenHour, sunset, dusk } = getTimes(
    now,
    47.6062,
    -122.3321,
  );
  if (
    !dawn ||
    !sunrise ||
    !goldenHourEnd ||
    !goldenHour ||
    !sunset ||
    !dusk ||
    now < dawn ||
    now >= dusk
  ) {
    return { phase: "night", elevation: 0 };
  }

  // The center of the illustrated sun reaches the horizon at sunrise or sunset.
  const progress = (start: Date, end: Date) =>
    (now.getTime() - start.getTime()) / (end.getTime() - start.getTime());
  if (now < goldenHourEnd) {
    const elevation =
      now < sunrise
        ? progress(dawn, sunrise) / 2
        : 0.5 + progress(sunrise, goldenHourEnd) / 2;
    return { phase: "sunrise", elevation };
  }
  if (now >= goldenHour) {
    const elevation =
      now < sunset
        ? 1 - progress(goldenHour, sunset) / 2
        : (1 - progress(sunset, dusk)) / 2;
    return { phase: "sunset", elevation };
  }
  return { phase: "day", elevation: 1 };
}

function subscribe(refresh: () => void) {
  const timer = window.setInterval(refresh, minute);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", refresh);
  };
}

// Keep the same skyline and ripples as the light changes.
function landscape() {
  let seed = 87;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  let towers = "",
    windows = "",
    stars = "",
    waves = "",
    glitter = "";
  for (let x = -480; x < -65;) {
    const w = 6 + Math.floor(random() * 12);
    const h = Math.floor(
      5 + random() * 58 * Math.exp(-(((x + 320) / 85) ** 2)),
    );
    towers += `M${x} 134v-${h}h${w}v${h}z`;
    for (let y = 137 - h; y < 131; y += 4) {
      for (let i = 2; i < w - 1; i += 3) {
        if (random() > 0.68) windows += `M${x + i} ${y}h1v2h-1z`;
      }
    }
    x += w + Math.floor(random() * 3);
  }
  for (let i = 0; i < 210; i++) {
    const x = Math.round(random() * 1500 - 750);
    const y = Math.round(random() * 113);
    const size = random() > 0.85 ? 2 : 1;
    stars += `M${x} ${y}h${size}v${size}h-${size}z`;
  }
  for (let i = 0; i < 280; i++) {
    const x = Math.round(random() * 1360 - 680);
    const y = 135 + Math.floor(random() * 92);
    waves += `M${x} ${y}h${Math.round(random() * 48 + 5)}`;
  }
  for (let i = 0; i < 95; i++) {
    const x = Math.round((random() - random()) * 86);
    const y = 135 + Math.floor(random() * 82);
    glitter += `M${x - 12} ${y}h${Math.round(random() * 34 + 3)}`;
  }
  return { towers, windows, stars, waves, glitter };
}

const scene = landscape();

export function useSeattleSky(mode: SkyMode): Sky {
  const currentMinute = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / minute),
    () => null,
  );
  if (currentMinute === null) return { phase: null, elevation: 0 };
  if (mode === "auto") return seattleSky(new Date(currentMinute * minute));
  // Preview twilight with the sun just above the horizon.
  return { phase: mode, elevation: mode === "day" ? 1 : 0.58 };
}

export function SeattleSky({ phase, elevation }: Sky) {
  const twilight = phase === "sunrise" || phase === "sunset";
  const night = phase === "night";
  const radius = 52 + (twilight ? 16 * Math.sin(Math.PI * elevation) : 0);
  const center = night ? 67 : 134 + radius * (1 - 2 * elevation);

  return (
    <div
      aria-hidden="true"
      className="seattle-sky absolute inset-x-0 top-0 -z-20 h-[480px] overflow-hidden"
      data-sky={phase}
    >
      {phase && (
        <svg
          width="100%"
          height="240"
          shapeRendering="crispEdges"
          style={
            {
              "--disc-y": center + "px",
              "--radius": radius,
            } as CSSProperties
          }
        >
          <defs>
            <linearGradient id="sky-disc" x2="0" y2="1">
              <stop stopColor="var(--disc-top)" />
              <stop offset="1" stopColor="var(--disc-base)" />
            </linearGradient>
            <radialGradient id="sky-halo">
              <stop stopColor="var(--disc-top)" stopOpacity=".95" />
              <stop
                offset=".28"
                stopColor="var(--disc-base)"
                stopOpacity=".55"
              />
              <stop offset="1" stopColor="var(--disc-base)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sky-streak">
              <stop stopColor="currentColor" stopOpacity="0" />
              <stop offset="1" stopColor="var(--disc-top)" />
            </linearGradient>
            <linearGradient id="sky-shading" x2="0" y2="1">
              <stop offset=".65" stopColor="var(--background)" />
              <stop offset="1" stopColor="var(--background)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="sky-edges">
              <stop stopColor="white" stopOpacity="0" />
              <stop offset=".22" stopColor="white" />
              <stop offset=".78" stopColor="white" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <mask id="sky-land-fade">
              <rect x="-840" width="1680" height="134" fill="url(#sky-edges)" />
            </mask>
            <clipPath id="sky-water">
              <rect width="100%" height="106" style={{ y: "var(--horizon)" }} />
            </clipPath>
            <clipPath id="sky-horizon">
              <rect width="100%" style={{ height: "var(--horizon)" }} />
            </clipPath>
            <path
              id="sky-cloud"
              d="M0 0h21v-2h11v-3h17v-4h10v-3h14v-4h21v2h6v4h8v2h23v3h9v2h25v3H0zm14 3h43v1H14zm82 1h46v2H96z"
            />
            <path id="sky-star" d="M0 -5L1 -1L5 0L1 1L0 5L-1 1L-5 0L-1 -1Z" />
          </defs>
          <rect
            className="sky-shade"
            width="100%"
            height="100%"
            fill="url(#sky-shading)"
            opacity="0"
          />
          <g clipPath="url(#sky-horizon)">
            <g className="sky-layer sky-orbit">
              <ellipse
                cy={center}
                rx={twilight ? 330 : 220}
                ry="150"
                fill="url(#sky-halo)"
              />
              {!night && (
                <path
                  fill="var(--disc-top)"
                  opacity=".11"
                  d={`M0 ${center}L-285 0h85ZM0 ${center}L-84 0h17ZM0 ${center}L95 0h42ZM0 ${center}L240 0h100Z`}
                />
              )}
            </g>
            {night && (
              <g className="sky-layer" fill="var(--disc-top)">
                <path d={scene.stars} opacity=".75" />
                <path
                  fill="url(#sky-streak)"
                  d="M-248 3l116 36-3 1zM65 6l55 19-2 1z"
                />
                <use href="#sky-star" x="-115" y="34" />
                <use href="#sky-star" x="125" y="61" />
                <use href="#sky-star" x="180" y="22" />
                <use href="#sky-star" x="-305" y="65" />
              </g>
            )}
            <g
              className="sky-layer sky-clouds-far"
              fill="currentColor"
              opacity=".38"
            >
              <use
                href="#sky-cloud"
                transform="translate(-484 86) scale(1.7 1.3)"
              />
              <use
                href="#sky-cloud"
                transform="translate(-275 53) scale(1.1 .68)"
              />
              <use
                href="#sky-cloud"
                transform="translate(322 58) scale(-1.48 1.15)"
              />
              <use
                href="#sky-cloud"
                transform="translate(320 84) scale(1.4 .65)"
              />
            </g>
            <g className="sky-layer sky-orbit">
              {night ? (
                <>
                  <circle
                    cy={center}
                    r={radius}
                    fill="url(#sky-disc)"
                    shapeRendering="geometricPrecision"
                  />
                  <path
                    fill="#8479cc"
                    opacity=".22"
                    d="M-41 58h5v-8h12v4h6v10h-5v5h-13v-4h-5zM-18 91h6v-6H1v5h7v11h-7v4h-14v-5h-5zM12 30h9v4h4v8H13v-4H9v-5h3zM31 69h8v9h-8z"
                  />
                  <path
                    d="M-22 20a52 52 0 1 0 71 64A50 50 0 0 1-22 20"
                    fill="#fffbdf"
                    opacity=".56"
                    shapeRendering="geometricPrecision"
                  />
                </>
              ) : (
                <g transform={`translate(0 ${center})`}>
                  <circle
                    r={radius}
                    fill="url(#sky-disc)"
                    shapeRendering="geometricPrecision"
                  />
                </g>
              )}
            </g>
            <g
              className="sky-layer sky-clouds-near"
              fill="currentColor"
              opacity=".68"
            >
              <use
                href="#sky-cloud"
                transform="translate(-221 88) scale(1.15 .8)"
              />
              <use
                href="#sky-cloud"
                transform="translate(160 104) scale(-1 .58)"
              />
              <path d="M-152 97h116v2h-116zM20 107h131v2H20zM-93 111h82v2h-82z" />
            </g>
            <g className="sky-layer sky-land" mask="url(#sky-land-fade)">
              <path
                fill="var(--ridge)"
                opacity=".65"
                d="M-840 45L-500 67L-362 95L-318 88L-246 108L-172 102L-138 116L-100 109L-34 131H12L70 119L90 111L135 112L207 97L350 78L840 64V134H-840Z"
              />
              <path
                fill="var(--ridge)"
                d="M43 134l51-17 18-1 19-7 25-6 15-8 13-3 16-11 12-3 21-14 9-2 8-5 16-1 12 8 14 4 24 17 20 6 21 9 50 11 25-9 86-5 64-17 258 21v33z"
              />
              <path
                fill="var(--disc-top)"
                opacity=".65"
                d="M156 103l15-8 13-3 16-11 12-3 21-14 9-2 8-5 16-1 12 8 14 4 24 17-25-10 6 8-25-14-7-1 8 13-18-16-11 12-12 3 9-10-29 19 7-8-29 14 5-6z"
              />
              <path
                fill="var(--shore)"
                d="M-840 81L-500 83L-404 108L-338 115L-304 126L-165 122L-113 127L-53 130V134H-840ZM102 134l40-10 39 1 72-17 30 2 41-9 68 5 77-28 40 10 175-39 156 26v59z"
              />
            </g>
            <g className="sky-layer sky-city">
              <ellipse
                className="sky-city-glow"
                cx="-272"
                cy="110"
                rx="150"
                ry="112"
                fill="url(#sky-halo)"
                opacity="0"
              />
              <path id="sky-buildings" fill="var(--shore)" d={scene.towers} />
              <path
                fill="var(--disc-top)"
                opacity={night ? 0.85 : 0.35}
                d={scene.windows}
              />
              <g id="space-needle" transform="translate(-124 0)">
                <path
                  fill="var(--shore)"
                  d="M-158 134l6-36-3-19-11-6 9-3 2-4 5-1 1-21h2l1 21 5 1 2 4 9 3-11 6-3 19 6 36h-5l-5-36-5 36z"
                />
                <path
                  fill="var(--disc-base)"
                  d="M-160 72h24v2h-24zM-149 44h2v2h-2z"
                />
              </g>
            </g>
          </g>
          <g clipPath="url(#sky-water)">
            <g className="sky-layer sky-city">
              <use
                href="#sky-buildings"
                transform="translate(0 201) scale(1 -.5)"
                opacity=".36"
              />
            </g>
            <ellipse
              className="sky-layer sky-reflection"
              cy="134"
              rx="210"
              ry="85"
              fill="url(#sky-halo)"
              opacity=".75"
            />
          </g>
          <path
            className="sky-layer sky-waves"
            d={scene.waves}
            stroke="currentColor"
            opacity=".3"
          />
          <path
            className="sky-layer sky-reflection"
            d={scene.glitter}
            stroke="var(--disc-top)"
            opacity=".7"
          />
        </svg>
      )}
    </div>
  );
}
