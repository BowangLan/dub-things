"use client";

import { useEffect, useRef } from "react";

const colors = ["#f17bb0", "#ffa7c9", "#e063a5", "#ffc4dc", "#e692c3"];
const groundHeight = 32;
const cellWidth = 8;
const sweepRadius = 54;

function petal(width: number, y: number) {
  const depth = Math.random();
  const edge = Math.random() * Math.min(90, width * 0.08);
  const side = Math.random();
  return {
    x: side < 0.18 ? edge : side < 0.45 ? width - edge : Math.random() * width,
    y,
    vx: 0,
    vy: 0,
    size: 5 + depth * 7,
    speed: 23 + depth * 31,
    phase: Math.random() * Math.PI * 2,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
}

type Petal = ReturnType<typeof petal>;

function animatePetals(
  air: CanvasRenderingContext2D,
  ground: CanvasRenderingContext2D,
) {
  const blade = new Path2D(
    "M-.5 0 Q-.12 -.52 .39 -.29 Q.57 -.21 .36 0 Q.58 .14 .41 .26 Q-.02 .48 -.5 0",
  );
  const fold = new Path2D(
    "M-.5 0 Q-.12 -.52 .39 -.29 Q.57 -.21 .36 0 Q0 -.1 -.5 0",
  );
  const falling: Petal[] = [];
  const settled: Petal[] = [];
  let width = 0,
    height = 0;
  let count = 0;
  let groundChanged = false;
  let levels: number[] = [];
  let frame = 0,
    last = 0,
    time = 0;

  function draw(
    ctx: CanvasRenderingContext2D,
    p: Petal,
    y: number,
    angle: number,
    tilt: number,
  ) {
    ctx.save();
    ctx.translate(p.x, y);
    ctx.rotate(angle);
    ctx.scale(p.size, p.size * tilt);
    ctx.globalAlpha = p.size / 15;
    ctx.fillStyle = p.color;
    ctx.fill(blade);
    ctx.fillStyle = "#fff6";
    ctx.fill(fold);
    ctx.restore();
  }

  // Build uneven, shallow drifts. Each landing raises the local surface.
  function paintGround() {
    groundChanged = false;
    // Retire the oldest petals so the pile and its memory stay bounded.
    settled.splice(0, Math.max(0, settled.length - Math.ceil(width / 2)));
    ground.clearRect(0, 0, width, groundHeight);
    levels.fill(0);
    for (const p of settled) {
      const cell = Math.floor(p.x / cellWidth);
      const level = levels[cell];
      const limit = 14 + 6 * Math.sin(cell * 0.19) + 3 * Math.cos(cell * 0.47);
      p.y = height - level - 1;
      p.vx = p.vy = 0;
      draw(ground, p, groundHeight - level - 1, Math.sin(p.phase) * 0.55, 0.7);
      levels[cell] = Math.min(limit, level + p.size * 0.26);
    }
  }

  function resize(w: number, h: number) {
    const scale = Math.min(window.devicePixelRatio, 2);
    for (const ctx of [air, ground]) {
      ctx.canvas.width = Math.round(w * scale);
      ctx.canvas.height = Math.round(ctx.canvas.clientHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }
    for (const p of [...falling, ...settled]) {
      p.x *= w / width;
      p.y *= h / height;
    }
    width = w;
    height = h;
    levels = new Array(Math.ceil(width / cellWidth));
    count = Math.min(100, Math.max(25, Math.ceil(width / 22)));
    falling.length = Math.min(falling.length, count);
    while (falling.length < count)
      falling.push(petal(width, Math.random() * height));
    if (!settled.length) {
      for (let i = 0; i < width / 20; i++) settled.push(petal(width, 0));
    }
    paintGround();
  }

  // Measure distance to the whole stroke so fast swipes don't skip petals.
  function stir(event: PointerEvent) {
    if (motion.matches || document.hidden) return;
    const tap = event.type === "pointerdown";
    const dx = tap ? 0 : event.movementX;
    const dy = tap ? 0 : event.movementY;
    const length = Math.hypot(dx, dy);
    const strength = tap ? 1 : Math.min(1, length / 18);
    if (!strength) return;

    function push(p: Petal, resting: boolean) {
      const x = p.x - event.clientX;
      const y = p.y - event.clientY;
      const t = length
        ? Math.max(0, Math.min(1, -(x * dx + y * dy) / (length * length)))
        : 0;
      const rx = x + dx * t;
      const ry = y + dy * t;
      const distance = Math.hypot(rx, ry);
      const radius = resting ? sweepRadius : 104;
      if (distance >= radius) return false;
      const force = strength * (1 - distance / radius) ** 2;
      const forward = 240 / Math.max(1, length);
      const outward = 180 / Math.max(12, distance);
      p.vx += (dx * forward + rx * outward - p.vx) * force;
      // A pass along the ground shouldn't push lifted petals straight back down.
      const vertical = dy * forward + ry * outward - 80;
      if (p.y < height - sweepRadius || vertical < p.vy) {
        p.vy += (vertical - p.vy) * force;
      }
      return true;
    }

    for (const p of falling) push(p, false);
    if (event.clientY - Math.max(0, dy) < height - groundHeight - sweepRadius)
      return;
    for (
      let i = settled.length - 1;
      i >= 0 && falling.length < count + 36;
      i--
    ) {
      const p = settled[i];
      if (!push(p, true)) continue;
      p.vy = -220 - Math.random() * 170;
      p.vx += Math.sin(p.phase) * 70;
      p.y = height - levels[Math.floor(p.x / cellWidth)] - 2;
      settled.splice(i, 1);
      falling.push(p);
      groundChanged = true;
    }
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    if (dt < 1 / 45) return;
    last = now;
    time += dt;
    const wind = Math.sin(time * 0.61) * 12 + Math.sin(time * 0.23) * 8 - 4;
    air.clearRect(0, 0, width, height);
    const drag = Math.exp(-3 * dt);
    for (let i = falling.length - 1; i >= 0; i--) {
      const p = falling[i];
      p.vx *= drag;
      p.vy *= drag;
      const sway = time * (1 + p.size * 0.08) + p.phase;
      const roll = Math.sin(sway * 1.4);
      p.x += (p.vx + wind + Math.cos(sway) * p.speed * 0.7) * dt;
      p.x = (p.x + width) % width;
      p.y += (p.vy + p.speed * (1 - 0.28 * Math.cos(2 * sway))) * dt;
      const remaining = height - levels[Math.floor(p.x / cellWidth)] - 1 - p.y;
      if (remaining <= 0 && p.vy >= -p.speed) {
        settled.push(p);
        if (falling.length > count) falling.splice(i, 1);
        else falling[i] = petal(width, -12);
        groundChanged = true;
        continue;
      }
      const flutter = Math.min(1, Math.max(0, remaining / 18));
      const angle =
        Math.sin(p.phase) * 0.55 +
        flutter * (Math.sin(sway) * 1.2 + p.vx * 0.005);
      draw(air, p, p.y, angle, 0.7 + flutter * (0.3 - 0.8 * roll * roll));
    }
    if (groundChanged) paintGround();
  }

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function sync() {
    cancelAnimationFrame(frame);
    if (motion.matches || document.hidden) return;
    const { clientWidth, clientHeight } = air.canvas;
    if (!clientWidth || !clientHeight) return;
    resize(clientWidth, clientHeight);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const observer = new ResizeObserver(sync);
  observer.observe(air.canvas);
  window.addEventListener("pointermove", stir, { passive: true });
  window.addEventListener("pointerdown", stir, { passive: true });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("pointermove", stir);
    window.removeEventListener("pointerdown", stir);
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
  };
}

export function CherryPetals() {
  const air = useRef<HTMLCanvasElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const sky = air.current?.getContext("2d");
    const floor = ground.current?.getContext("2d");
    if (sky && floor) return animatePetals(sky, floor);
  }, []);
  return (
    <div className="absolute inset-0 -z-10 opacity-70 motion-reduce:hidden">
      <canvas ref={air} className="size-full" />
      <canvas
        ref={ground}
        style={{ height: groundHeight }}
        className="absolute inset-x-0 bottom-0 w-full"
      />
    </div>
  );
}
