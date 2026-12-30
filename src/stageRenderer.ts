import type { Platform, StageConfig } from './types';
import { CANVAS_W, CANVAS_H } from './stages';
// Lush, multi-layered 16-bit SNES parallax scenery for all 10 Trindade stages
export function drawStageBackground(
  ctx: CanvasRenderingContext2D,
  stage: StageConfig,
  camX: number,
  time: number,
) {
  ctx.imageSmoothingEnabled = false;
  switch (stage.theme) {
    case 'trindade-sunset':
      drawTrindadeSunset(ctx, camX, time);
      break;
    case 'barzinho-evening':
      drawBarzinhoEvening(ctx, camX, time);
      break;
    case 'barzinho-night':
      drawBarzinhoNight(ctx, camX, time);
      break;
    case 'moonlit-street':
      drawMoonlitStreet(ctx, camX, time);
      break;
    case 'cozy-home':
      drawCozyHome(ctx, camX, time);
      break;
    case 'pizza-night':
      drawPizzaNight(ctx, camX, time);
      break;
    case 'movie-marathon':
      drawMovieMarathon(ctx, camX, time);
      break;
    case 'romantic-room':
      drawRomanticRoom(ctx, camX, time);
      break;
    case 'shadow-hall':
      drawShadowHall(ctx, camX, time);
      break;
    case 'boss-arena':
      drawBossArenaBg(ctx, time);
      break;
  }
  // Atmospheric figure-ground separation haze: pushes distant scenery back (~30% cooler & softer)
  // while keeping playable platforms, Pam, enemies, and hearts sharp in the foreground
  const haze = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  haze.addColorStop(0, 'rgba(16, 13, 34, 0.24)');
  haze.addColorStop(0.55, 'rgba(20, 16, 40, 0.30)');
  haze.addColorStop(1, 'rgba(14, 11, 28, 0.34)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}
const OUT = '#1d1524';
const patternCache = new Map<string, CanvasPattern | null>();
function getBrickPattern(
  ctx: CanvasRenderingContext2D,
  base: string,
  mortar: string,
  hi: string,
  shade: string,
): CanvasPattern | null {
  const key = `brick_${base}_${mortar}_${hi}_${shade}`;
  if (patternCache.has(key)) return patternCache.get(key) || null;
  const tc = document.createElement('canvas');
  tc.width = 24;
  tc.height = 16;
  const t = tc.getContext('2d');
  if (t) {
    t.fillStyle = mortar;
    t.fillRect(0, 0, 24, 16);
    const drawBrick = (x: number, y: number, w: number, h: number, col: string) => {
      t.fillStyle = col;
      t.fillRect(x, y, w, h);
      t.fillStyle = hi;
      t.fillRect(x, y, w, 1);
      t.fillStyle = shade;
      t.fillRect(x, y + h - 1, w, 1);
    };
    drawBrick(1, 1, 10, 6, base);
    drawBrick(13, 1, 10, 6, shade);
    drawBrick(0, 9, 4, 6, base);
    drawBrick(6, 9, 10, 6, base);
    drawBrick(18, 9, 6, 6, hi);
  }
  const pat = ctx.createPattern(tc, 'repeat');
  patternCache.set(key, pat);
  return pat;
}
function getConcretePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const key = 'concrete_sidewalk_v1';
  if (patternCache.has(key)) return patternCache.get(key) || null;
  const tc = document.createElement('canvas');
  tc.width = 32;
  tc.height = 24;
  const t = tc.getContext('2d');
  if (t) {
    t.fillStyle = '#5a586b';
    t.fillRect(0, 0, 32, 24);
    // Fine mottled concrete pixel grain & warm/cool flecks
    const flecks: Array<[number, number, string]> = [
      [2, 3, '#6e6c82'], [7, 5, '#464457'], [14, 2, '#7d7a91'], [22, 6, '#464457'],
      [28, 4, '#6e6c82'], [5, 11, '#464457'], [11, 13, '#7d7a91'], [18, 10, '#6e6c82'],
      [25, 14, '#464457'], [3, 19, '#7d7a91'], [9, 21, '#464457'], [16, 18, '#6e6c82'],
      [21, 20, '#464457'], [29, 17, '#7d7a91'], [12, 8, '#3a384a'], [27, 22, '#3a384a'],
    ];
    for (const [fx, fy, col] of flecks) {
      t.fillStyle = col;
      t.fillRect(fx, fy, 1, 1);
    }
    // Subtle hairline sidewalk crack
    t.fillStyle = '#332f42';
    t.fillRect(10, 6, 3, 1);
    t.fillRect(12, 7, 2, 1);
    t.fillRect(13, 8, 2, 2);
  }
  const pat = ctx.createPattern(tc, 'repeat');
  patternCache.set(key, pat);
  return pat;
}
function drawSkyGradient(
  ctx: CanvasRenderingContext2D,
  stops: Array<[number, string]>,
) {
  const bands = 36;
  const bandH = Math.ceil(CANVAS_H / bands);
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    ctx.fillStyle = sampleStops(stops, t);
    ctx.fillRect(0, i * bandH, CANVAS_W, bandH);
  }
}
function sampleStops(stops: Array<[number, string]>, t: number): string {
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const f = (t - t0) / Math.max(0.0001, t1 - t0);
      return lerpHex(c0, c1, f);
    }
  }
  return stops[stops.length - 1][1];
}
function lerpHex(a: string, b: string, t: number): string {
  const ar = parseInt(a.slice(1, 3), 16);
  const ag = parseInt(a.slice(3, 5), 16);
  const ab = parseInt(a.slice(5, 7), 16);
  const br = parseInt(b.slice(1, 3), 16);
  const bg = parseInt(b.slice(3, 5), 16);
  const bb = parseInt(b.slice(5, 7), 16);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}
function drawStars(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number,
  count: number,
  maxY = 175,
) {
  for (let i = 0; i < count; i++) {
    const sx = ((i * 97 + 31) % (CANVAS_W + 80)) - ((camX * 0.05) % (CANVAS_W + 80));
    const x = ((sx % CANVAS_W) + CANVAS_W) % CANVAS_W;
    const y = (i * 53 + 17) % maxY;
    const twinkle = Math.sin(time * 3 + i * 1.7) > 0.35;
    ctx.fillStyle = twinkle ? '#fff9db' : '#94a3b8';
    ctx.fillRect(Math.floor(x), Math.floor(y), twinkle ? 2 : 1, twinkle ? 2 : 1);
  }
}
function drawPixelMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  // Wide warm atmospheric radial halo spreading across the twilight sky
  const outerHalo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 4.6);
  outerHalo.addColorStop(0, 'rgba(255, 245, 205, 0.36)');
  outerHalo.addColorStop(0.28, 'rgba(255, 224, 166, 0.2)');
  outerHalo.addColorStop(0.62, 'rgba(217, 152, 168, 0.08)');
  outerHalo.addColorStop(1, 'rgba(93, 66, 90, 0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 4.6, 0, Math.PI * 2);
  ctx.fill();
  // Crisp glowing lunar disc with warm crater shading
  for (let dy = -r; dy <= r; dy += 2) {
    for (let dx = -r; dx <= r; dx += 2) {
      if (dx * dx + dy * dy <= r * r) {
        const isCrater =
          (dx + 8) * (dx + 8) + (dy - 4) * (dy - 4) < 40 ||
          (dx - 11) * (dx - 11) + (dy + 9) * (dy + 9) < 28 ||
          (dx + 2) * (dx + 2) + (dy + 13) * (dy + 13) < 18;
        ctx.fillStyle = isCrater ? '#ebd7a2' : '#fff9de';
        ctx.fillRect(cx + dx, cy + dy, 2, 2);
      }
    }
  }
}
function drawTrindadeHills(ctx: CanvasRenderingContext2D, camX: number, color: string, baseY: number) {
  ctx.fillStyle = color;
  const offset = (camX * 0.1) % 240;
  for (let x = -240; x < CANVAS_W + 240; x += 4) {
    const wx = x - offset;
    const h = Math.round(Math.sin(x * 0.014) * 26 + Math.cos(x * 0.03) * 14);
    ctx.fillRect(Math.floor(wx), baseY - h, 4, CANVAS_H - (baseY - h));
  }
}
function drawNeighborhoodBuildings(
  ctx: CanvasRenderingContext2D,
  camX: number,
  parallax: number,
  colors: string[],
  litWindows: boolean,
  windowColor = '#ffd166',
) {
  const step = 90;
  const start = Math.floor((camX * parallax) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 3;
  for (let i = start; i <= end; i++) {
    const bx = Math.floor(i * step - camX * parallax);
    const seed = Math.abs(i * 73 + 19);
    const bw = 72 + (seed % 16);
    const bh = 96 + (seed % 72);
    const by = 304 - bh;
    const col = colors[seed % colors.length];
    // Building facade body
    ctx.fillStyle = col;
    ctx.fillRect(bx, by, bw, bh);
    // Rich 16-bit staggered brick masonry courses
    for (let ty = by + 10; ty < 304; ty += 10) {
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(bx, ty, bw, 1);
      const stagger = (Math.floor(ty / 10) % 2) * 8;
      for (let tx = stagger; tx < bw - 8; tx += 16) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(bx + tx + 1, ty + 1, 6, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(bx + tx, ty + 1, 1, 9);
      }
    }
    // Ornate roof cornice, molding & side depth shadow
    ctx.fillStyle = '#181022';
    ctx.fillRect(bx - 3, by, bw + 6, 5);
    ctx.fillStyle = 'rgba(255, 224, 178, 0.14)';
    ctx.fillRect(bx - 1, by + 5, bw + 2, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(bx + bw - 9, by + 5, 9, bh - 5);
    // Detailed windows with wooden shutters, sills & warm interior glow
    for (let wy = by + 16; wy < 268; wy += 26) {
      for (let wx = bx + 11; wx < bx + bw - 22; wx += 22) {
        const isLit = litWindows && (seed + wx + wy) % 3 !== 0;
        // Wooden shutters flanking window
        ctx.fillStyle = '#2d1c2e';
        ctx.fillRect(wx - 3, wy, 3, 14);
        ctx.fillRect(wx + 12, wy, 3, 14);
        // Frame & sill
        ctx.fillStyle = '#171021';
        ctx.fillRect(wx - 1, wy - 1, 14, 16);
        ctx.fillStyle = isLit ? windowColor : '#1b1d2e';
        ctx.fillRect(wx, wy, 12, 13);
        if (isLit) {
          ctx.fillStyle = 'rgba(255, 250, 220, 0.55)';
          ctx.fillRect(wx + 1, wy + 1, 4, 5);
          ctx.fillStyle = 'rgba(255, 196, 92, 0.12)';
          ctx.fillRect(wx - 2, wy - 2, 16, 17);
        }
        // Window muntins & stone sill
        ctx.fillStyle = 'rgba(20,12,26,0.45)';
        ctx.fillRect(wx, wy + 6, 12, 1);
        ctx.fillRect(wx + 5, wy, 2, 13);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(wx - 2, wy + 13, 16, 2);
      }
    }
    // Ground-floor wooden door frame with transom light
    const dx = bx + Math.floor(bw * 0.36);
    ctx.fillStyle = '#291714';
    ctx.fillRect(dx - 2, 274, 18, 30);
    ctx.fillStyle = '#5c3322';
    ctx.fillRect(dx, 276, 14, 28);
    ctx.fillStyle = '#3d1f14';
    ctx.fillRect(dx + 2, 280, 4, 10);
    ctx.fillRect(dx + 8, 280, 4, 10);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(dx + 11, 291, 2, 2); // brass doorknob
  }
}
function drawUtilityPoles(ctx: CanvasRenderingContext2D, camX: number, parallax: number, glowLamps = true) {
  const step = 210;
  const start = Math.floor((camX * parallax) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 3;
  for (let i = start; i <= end; i++) {
    const px = Math.floor(i * step - camX * parallax);
    // Concrete utility pole
    ctx.fillStyle = '#2d2536';
    ctx.fillRect(px, 128, 6, 176);
    ctx.fillStyle = '#473b54';
    ctx.fillRect(px + 1, 128, 2, 176);
    // Crossbars + ceramic insulators
    ctx.fillStyle = '#201929';
    ctx.fillRect(px - 14, 140, 34, 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px - 11, 137, 3, 3);
    ctx.fillRect(px + 14, 137, 3, 3);
    // Vintage curved streetlamp arm
    ctx.fillStyle = '#1c1524';
    ctx.fillRect(px + 5, 154, 18, 3);
    ctx.fillStyle = '#ffe599';
    ctx.fillRect(px + 18, 157, 7, 4);
    if (glowLamps) {
      ctx.fillStyle = 'rgba(255, 224, 138, 0.14)';
      ctx.beginPath();
      ctx.arc(px + 21, 160, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    // Overhead sagging power wires
    ctx.fillStyle = '#1b1524';
    for (let dx = 0; dx < step; dx += 4) {
      const sag = Math.sin((dx / step) * Math.PI) * 16;
      ctx.fillRect(px + dx, Math.floor(142 + sag), 4, 1);
      ctx.fillRect(px + dx, Math.floor(150 + sag * 0.78), 4, 1);
    }
  }
}
function drawPottedPlant(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Grounded contact shadow
  ctx.fillStyle = 'rgba(12, 7, 22, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x + 8, y, 10, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Terracotta pot with #1d1524 outline & cel-shading
  ctx.fillStyle = OUT;
  ctx.fillRect(x, y - 13, 16, 13);
  ctx.fillRect(x - 2, y - 16, 20, 5);
  ctx.fillStyle = '#9e4326';
  ctx.fillRect(x + 1, y - 12, 14, 11);
  ctx.fillStyle = '#cc5f39';
  ctx.fillRect(x + 2, y - 12, 5, 10);
  ctx.fillStyle = '#e07a52';
  ctx.fillRect(x - 1, y - 15, 18, 3);
  ctx.fillStyle = '#732e1a';
  ctx.fillRect(x + 11, y - 12, 4, 11);
  // Layered green foliage clusters with crisp outline
  const blobs: Array<[number, number, number, string]> = [
    [x + 8, y - 22, 9, OUT],
    [x + 2, y - 21, 6, OUT],
    [x + 14, y - 21, 6, OUT],
    [x + 8, y - 28, 7, OUT],
    [x + 8, y - 22, 8, '#1b4d2e'],
    [x + 2, y - 21, 5, '#256b3f'],
    [x + 14, y - 21, 5, '#19472a'],
    [x + 8, y - 28, 6, '#2e854d'],
    [x + 5, y - 27, 4, '#56b868'],
    [x + 10, y - 23, 3, '#7bd982'],
  ];
  for (const [bx, by, r, col] of blobs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawIronStreetlamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  time: number,
) {
  const pulse = 0.88 + Math.sin(time * 2.8 + x * 0.05) * 0.12;
  const lampY = groundY - 122;
  // Soft radial golden light halo illuminating the street & bar facade
  const grad = ctx.createRadialGradient(x, lampY + 4, 4, x, lampY + 12, 76);
  grad.addColorStop(0, `rgba(255, 224, 130, ${0.42 * pulse})`);
  grad.addColorStop(0.45, `rgba(255, 179, 71, ${0.18 * pulse})`);
  grad.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, lampY + 12, 76, 0, Math.PI * 2);
  ctx.fill();
  // Warm amber light cone spilling downward onto the sidewalk & brick walls
  const coneGrad = ctx.createLinearGradient(x, lampY + 10, x, groundY + 4);
  coneGrad.addColorStop(0, `rgba(255, 214, 112, ${0.22 * pulse})`);
  coneGrad.addColorStop(0.75, `rgba(255, 179, 71, ${0.1 * pulse})`);
  coneGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(x - 10, lampY + 10);
  ctx.lineTo(x + 10, lampY + 10);
  ctx.lineTo(x + 56, groundY + 4);
  ctx.lineTo(x - 56, groundY + 4);
  ctx.closePath();
  ctx.fill();
  // Soft warm amber pool resting on sidewalk surface
  const poolGrad = ctx.createRadialGradient(x, groundY + 2, 4, x, groundY + 2, 48);
  poolGrad.addColorStop(0, `rgba(255, 210, 110, ${0.24 * pulse})`);
  poolGrad.addColorStop(1, 'rgba(255, 175, 70, 0)');
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2, 48, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grounded shadow beneath lamp base
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, groundY, 9, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wrought-iron post & ornate pedestal with #1d1524 outline
  ctx.fillStyle = OUT;
  ctx.fillRect(x - 5, groundY - 18, 10, 18);
  ctx.fillRect(x - 3, lampY + 10, 6, groundY - lampY - 26);
  ctx.fillStyle = '#38304d';
  ctx.fillRect(x - 4, groundY - 17, 8, 16);
  ctx.fillRect(x - 2, lampY + 10, 4, groundY - lampY - 26);
  ctx.fillStyle = '#5c507a';
  ctx.fillRect(x - 1, lampY + 12, 1, groundY - lampY - 30);
  // Decorative scroll bracket & lantern housing
  ctx.fillStyle = OUT;
  ctx.fillRect(x - 8, lampY - 4, 16, 14);
  ctx.fillRect(x - 5, lampY - 9, 10, 6);
  ctx.fillStyle = '#ffdf85';
  ctx.fillRect(x - 6, lampY - 2, 12, 10);
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(x - 3, lampY, 6, 6);
  // Iron lantern bars & finial
  ctx.fillStyle = OUT;
  ctx.fillRect(x - 1, lampY - 2, 2, 10);
  ctx.fillRect(x - 1, lampY - 12, 2, 4);
}
// =========================================================================
// STAGE 1 – Ruas de Trindade (Sunset neighborhood street)
// =========================================================================
function drawTrindadeSunset(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  drawSkyGradient(ctx, [
    [0, '#362766'],
    [0.35, '#8c3b6a'],
    [0.7, '#eb7b52'],
    [1, '#ffd080'],
  ]);
  // Warm setting sun
  ctx.fillStyle = 'rgba(255, 232, 150, 0.22)';
  ctx.beginPath();
  ctx.arc(500, 92, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0a6';
  ctx.beginPath();
  ctx.arc(500, 92, 22, 0, Math.PI * 2);
  ctx.fill();
  // Warm sunset pixel clouds
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 155 - camX * 0.08 + time * 6) % (CANVAS_W + 140) + CANVAS_W + 140) % (CANVAS_W + 140) - 70;
    const cy = 40 + (i % 3) * 26;
    ctx.fillStyle = 'rgba(255, 222, 173, 0.78)';
    ctx.fillRect(Math.floor(cx), cy, 58, 12);
    ctx.fillRect(Math.floor(cx) + 12, cy - 8, 34, 8);
    ctx.fillStyle = 'rgba(235, 130, 108, 0.55)';
    ctx.fillRect(Math.floor(cx) + 4, cy + 9, 50, 3);
  }
  drawTrindadeHills(ctx, camX, '#59305c', 238);
  drawNeighborhoodBuildings(ctx, camX, 0.32, ['#a14747', '#bf6445', '#7d3d4e', '#ad7850'], true, '#ffe399');
  drawUtilityPoles(ctx, camX, 0.58, true);
  // Foreground neighborhood shops, trees & potted plants
  const step = 190;
  const start = Math.floor((camX * 0.55) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const tx = Math.floor(i * step + 50 - camX * 0.55);
    // Lush street tree
    ctx.fillStyle = '#4a2b26';
    ctx.fillRect(tx + 14, 242, 8, 62);
    ctx.fillStyle = '#1e5234';
    ctx.fillRect(tx, 216, 38, 30);
    ctx.fillStyle = '#2e7d47';
    ctx.fillRect(tx + 4, 206, 30, 20);
    ctx.fillStyle = '#52b768';
    ctx.fillRect(tx + 8, 208, 12, 8);
    drawPottedPlant(ctx, tx + 96, 304);
  }
}
// =========================================================================
// STAGE 2 – O Primeiro Barzinho (High-craft 4-layer 16-bit SNES Trindade bar street!)
// =========================================================================
function drawBarzinhoEvening(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  // LAYER 1: Deep Navy (#1a1b36) to Warm Dusty Rose/Violet (#5d425a) Twilight Sky + Twinkling Stars + Warm Full Moon
  drawSkyGradient(ctx, [
    [0, '#1a1b36'],
    [0.36, '#282348'],
    [0.72, '#473357'],
    [1, '#5d425a'],
  ]);
  drawStars(ctx, camX, time, 46, 138);
  drawPixelMoon(ctx, 540, 56, 20);
  // Subtle twilight horizon mist clouds
  for (let i = 0; i < 5; i++) {
    const cx =
      (((i * 180 - camX * 0.06 + time * 4) % (CANVAS_W + 140)) + CANVAS_W + 140) %
        (CANVAS_W + 140) -
      70;
    const cy = 62 + (i % 3) * 20;
    ctx.fillStyle = 'rgba(138, 92, 126, 0.22)';
    ctx.fillRect(Math.floor(cx), cy, 78, 10);
    ctx.fillRect(Math.floor(cx) + 14, cy - 6, 46, 6);
  }
  // LAYER 2: Distant Silhouetted Brazilian Neighborhood Rooftops, Lighted Apartments, Trees & Utility Poles
  drawTrindadeHills(ctx, camX, '#211936', 238);
  drawNeighborhoodBuildings(
    ctx,
    camX,
    0.22,
    ['#261c3d', '#31234a', '#211936', '#382752'],
    true,
    '#ffcb74',
  );
  drawUtilityPoles(ctx, camX, 0.36, false);
  // LAYER 3: Midground High-Craft Architecture — Corner Brick Bar, Open Interior, Street Food Stall & Props
  const brickPat = getBrickPattern(ctx, '#6e3633', '#2e1519', '#8a4842', '#4f2424');
  const step = 360;
  const start = Math.floor((camX * 0.56) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const bx = Math.floor(i * step - camX * 0.56);
    const isMainBar = Math.abs(i) % 2 === 0;
    // ── A. TWO-STORY CORNER BRICK BAR FACADE ──
    const barW = 216;
    const barTop = 104;
    const barH = 200;
    // Crisp #1d1524 outline around building
    ctx.fillStyle = OUT;
    ctx.fillRect(bx + 6, barTop - 2, barW + 4, barH + 2);
    // Weathered brick masonry fill (cached offscreen pattern)
    if (brickPat) {
      ctx.save();
      ctx.translate(bx + 8, barTop);
      ctx.fillStyle = brickPat;
      ctx.fillRect(0, 0, barW, barH);
      ctx.restore();
    } else {
      ctx.fillStyle = '#6e3633';
      ctx.fillRect(bx + 8, barTop, barW, barH);
    }
    // Subtle vertical atmospheric shading gradient across brick facade for architectural depth
    const wallShade = ctx.createLinearGradient(bx + 8, barTop, bx + 8, barTop + barH);
    wallShade.addColorStop(0, 'rgba(20, 14, 38, 0.34)');
    wallShade.addColorStop(0.45, 'rgba(20, 14, 38, 0.06)');
    wallShade.addColorStop(1, 'rgba(15, 10, 28, 0.28)');
    ctx.fillStyle = wallShade;
    ctx.fillRect(bx + 8, barTop, barW, barH);
    // Cool evening side shadow & stucco corner quoins
    ctx.fillStyle = 'rgba(26, 20, 48, 0.32)';
    ctx.fillRect(bx + 8, barTop, 16, barH);
    for (let qy = barTop + 6; qy < 300; qy += 14) {
      const qW = (qy / 14) % 2 === 0 ? 10 : 7;
      ctx.fillStyle = OUT;
      ctx.fillRect(bx + 7, qy, qW + 1, 10);
      ctx.fillStyle = '#a88c7d';
      ctx.fillRect(bx + 8, qy + 1, qW - 1, 8);
      ctx.fillStyle = '#cdb4a4';
      ctx.fillRect(bx + 8, qy + 1, qW - 1, 2);
      // Right corner quoins
      ctx.fillStyle = OUT;
      ctx.fillRect(bx + 8 + barW - qW - 1, qy, qW + 2, 10);
      ctx.fillStyle = '#91766a';
      ctx.fillRect(bx + 8 + barW - qW, qy + 1, qW, 8);
    }
    // Ornate roof cornice & terracotta roof eaves
    ctx.fillStyle = OUT;
    ctx.fillRect(bx + 2, barTop - 8, barW + 12, 11);
    ctx.fillStyle = '#8f4739';
    ctx.fillRect(bx + 4, barTop - 6, barW + 8, 7);
    ctx.fillStyle = '#c46c54';
    ctx.fillRect(bx + 4, barTop - 6, barW + 8, 2);
    // ── B. UPSTAIRS SHUTTERED WINDOWS GLOWING AMBER (with soft amber spill onto brick) ──
    for (let wIdx = 0; wIdx < 3; wIdx++) {
      const wx = bx + 28 + wIdx * 62;
      const wy = barTop + 14;
      // Soft amber window glow spilling onto surrounding brick wall
      const wGlow = ctx.createRadialGradient(wx + 15, wy + 20, 6, wx + 15, wy + 26, 36);
      wGlow.addColorStop(0, 'rgba(255, 200, 95, 0.24)');
      wGlow.addColorStop(1, 'rgba(255, 165, 60, 0)');
      ctx.fillStyle = wGlow;
      ctx.beginPath();
      ctx.arc(wx + 15, wy + 26, 36, 0, Math.PI * 2);
      ctx.fill();
      // Wooden slatted shutters flanking each window
      ctx.fillStyle = OUT;
      ctx.fillRect(wx - 10, wy, 10, 34);
      ctx.fillRect(wx + 30, wy, 10, 34);
      ctx.fillStyle = '#3c4f44';
      ctx.fillRect(wx - 9, wy + 1, 8, 32);
      ctx.fillRect(wx + 31, wy + 1, 8, 32);
      ctx.fillStyle = '#25332b';
      for (let sy = wy + 4; sy < wy + 31; sy += 4) {
        ctx.fillRect(wx - 8, sy, 6, 1);
        ctx.fillRect(wx + 32, sy, 6, 1);
      }
      // Window frame & glowing amber glass
      ctx.fillStyle = OUT;
      ctx.fillRect(wx - 1, wy - 1, 32, 36);
      ctx.fillStyle = '#5c3422';
      ctx.fillRect(wx, wy, 30, 34);
      ctx.fillStyle = '#ffb84d';
      ctx.fillRect(wx + 3, wy + 3, 24, 28);
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(wx + 5, wy + 5, 10, 12);
      // Window mullions & stone sill
      ctx.fillStyle = '#4a2618';
      ctx.fillRect(wx + 14, wy + 3, 2, 28);
      ctx.fillRect(wx + 3, wy + 16, 24, 2);
      ctx.fillStyle = OUT;
      ctx.fillRect(wx - 4, wy + 34, 38, 5);
      ctx.fillStyle = '#b59d8e';
      ctx.fillRect(wx - 3, wy + 35, 36, 3);
    }
    // ── C. GLOWING PURPLE-PINK NEON SIGN ("BAR DO TRINDADE" / "PIZZA & CHOPP") ──
    const pulse = 0.85 + Math.sin(time * 3.8 + i) * 0.15;
    const signX = bx + 26;
    const signY = 160;
    const signW = 180;
    const signH = 24;
    // Soft radial neon aura cast onto brick wall
    const neonGrad = ctx.createRadialGradient(
      signX + signW / 2,
      signY + signH / 2,
      8,
      signX + signW / 2,
      signY + signH / 2,
      74,
    );
    if (isMainBar) {
      neonGrad.addColorStop(0, `rgba(255, 77, 166, ${0.34 * pulse})`);
      neonGrad.addColorStop(0.6, `rgba(168, 85, 247, ${0.14 * pulse})`);
      neonGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    } else {
      neonGrad.addColorStop(0, `rgba(255, 209, 102, ${0.34 * pulse})`);
      neonGrad.addColorStop(0.6, `rgba(245, 158, 11, ${0.14 * pulse})`);
      neonGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    }
    ctx.fillStyle = neonGrad;
    ctx.fillRect(signX - 30, signY - 22, signW + 60, signH + 44);
    // Sign backing board + neon border + glowing text
    ctx.fillStyle = OUT;
    ctx.fillRect(signX - 2, signY - 2, signW + 4, signH + 4);
    ctx.fillStyle = '#190d26';
    ctx.fillRect(signX, signY, signW, signH);
    ctx.strokeStyle = isMainBar ? '#ff4da6' : '#ffd166';
    ctx.lineWidth = 2;
    ctx.strokeRect(signX + 2, signY + 2, signW - 4, signH - 4);
    ctx.fillStyle = isMainBar ? '#ff99cc' : '#fff0b3';
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isMainBar ? 'BAR DO TRINDADE' : 'PIZZA & CHOPP', signX + signW / 2, signY + 16);
    // ── D. OPEN BAR INTERIOR (ARCHED COUNTER WINDOW, BOTTLES, LIT FRIDGE/COOLER, STOOLS) ──
    const intX = bx + 22;
    const intY = 204;
    const intW = 104;
    const intH = 100;
    // Brick archway border
    ctx.fillStyle = OUT;
    ctx.fillRect(intX - 2, intY - 2, intW + 4, intH + 2);
    ctx.fillStyle = '#3d1c1e';
    ctx.fillRect(intX, intY, intW, intH);
    // Warmly lit bar interior wall
    ctx.fillStyle = '#d98a3b';
    ctx.fillRect(intX + 4, intY + 6, intW - 8, 60);
    ctx.fillStyle = '#ffcf75';
    ctx.fillRect(intX + 8, intY + 10, intW - 16, 36);
    // Lit Glass-Door Beverage Fridge / Cooler on right inside bar
    const fx = intX + 68;
    const fy = intY + 14;
    ctx.fillStyle = OUT;
    ctx.fillRect(fx, fy, 26, 48);
    ctx.fillStyle = '#c8f1ff';
    ctx.fillRect(fx + 2, fy + 2, 22, 42);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx + 4, fy + 4, 5, 36);
    // Drink shelves inside lit cooler
    for (let sy = fy + 11; sy <= fy + 35; sy += 11) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(fx + 2, sy, 22, 2);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(fx + 5, sy - 6, 3, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(fx + 10, sy - 6, 3, 6);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(fx + 15, sy - 6, 3, 6);
    }
    // Back bar wooden liquor shelf & colorful bottle silhouettes
    ctx.fillStyle = '#4f2818';
    ctx.fillRect(intX + 6, intY + 34, 56, 4);
    ctx.fillRect(intX + 6, intY + 49, 56, 4);
    const bottleCols = ['#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#38bdf8', '#eab308'];
    for (let b = 0; b < 6; b++) {
      const bxx = intX + 10 + b * 8;
      ctx.fillStyle = OUT;
      ctx.fillRect(bxx - 1, intY + 23, 6, 11);
      ctx.fillStyle = bottleCols[b % bottleCols.length];
      ctx.fillRect(bxx, intY + 25, 4, 9);
      ctx.fillRect(bxx + 1, intY + 22, 2, 3);
    }
    // Hanging warm bar pendant lamps inside archway
    for (const lx of [intX + 24, intX + 52]) {
      ctx.fillStyle = OUT;
      ctx.fillRect(lx, intY + 4, 2, 9);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(lx - 3, intY + 13, 8, 5);
    }
    // Wooden bar counter front & wooden bar stools
    ctx.fillStyle = OUT;
    ctx.fillRect(intX + 2, intY + 56, intW - 4, 44);
    ctx.fillStyle = '#854a27';
    ctx.fillRect(intX + 3, intY + 57, intW - 6, 6);
    ctx.fillStyle = '#b06a3b';
    ctx.fillRect(intX + 3, intY + 57, intW - 6, 2);
    ctx.fillStyle = '#4f2916';
    ctx.fillRect(intX + 4, intY + 63, intW - 8, 37);
    // Vertical wood panel planks
    ctx.fillStyle = '#33190c';
    for (let px = intX + 14; px < intX + intW - 6; px += 12) {
      ctx.fillRect(px, intY + 64, 1, 35);
    }
    // 3 Bar Stools in front of counter
    for (let s = 0; s < 3; s++) {
      const sx = intX + 14 + s * 32;
      ctx.fillStyle = OUT;
      ctx.fillRect(sx, intY + 78, 16, 6);
      ctx.fillRect(sx + 2, intY + 84, 3, 16);
      ctx.fillRect(sx + 11, intY + 84, 3, 16);
      ctx.fillStyle = '#a85a32';
      ctx.fillRect(sx + 1, intY + 79, 14, 4);
      ctx.fillStyle = '#6e381c';
      ctx.fillRect(sx + 3, intY + 84, 1, 15);
      ctx.fillRect(sx + 12, intY + 84, 1, 15);
    }
    // ── E. HANGING MENU CHALKBOARD & FRAMED VINTAGE POSTER ON BRICK WALL ──
    const cbX = bx + 138;
    const cbY = 216;
    ctx.fillStyle = OUT;
    ctx.fillRect(cbX - 1, cbY - 1, 36, 44);
    ctx.fillStyle = '#854d27';
    ctx.fillRect(cbX, cbY, 34, 42);
    ctx.fillStyle = '#1b2421';
    ctx.fillRect(cbX + 3, cbY + 3, 28, 36);
    // Tiny chalk menu lines
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(cbX + 7, cbY + 7, 20, 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cbX + 6, cbY + 13, 16, 1);
    ctx.fillRect(cbX + 6, cbY + 18, 22, 1);
    ctx.fillRect(cbX + 6, cbY + 23, 18, 1);
    ctx.fillRect(cbX + 6, cbY + 28, 20, 1);
    ctx.fillStyle = '#ff66a3';
    ctx.fillRect(cbX + 8, cbY + 33, 14, 2);
    // Framed poster beside chalkboard
    const poX = bx + 182;
    const poY = 222;
    ctx.fillStyle = OUT;
    ctx.fillRect(poX - 1, poY - 1, 28, 34);
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(poX, poY, 26, 32);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(poX + 2, poY + 2, 22, 28);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(poX + 6, poY + 6, 14, 12);
    ctx.fillStyle = '#1d1524';
    ctx.fillRect(poX + 5, poY + 22, 16, 3);
    // ── F. STRIPED FABRIC AWNING WITH SHADED FOLDS & SCALLOPED EDGES ──
    const awX = bx + 16;
    const awY = 188;
    const awW = 200;
    // Soft cast shadow under awning
    ctx.fillStyle = 'rgba(12, 8, 24, 0.38)';
    ctx.fillRect(awX, awY + 17, awW, 6);
    ctx.fillStyle = OUT;
    ctx.fillRect(awX - 1, awY - 1, awW + 2, 19);
    for (let sx = 0; sx < awW; sx += 12) {
      const sw = Math.min(12, awW - sx);
      const isRed = (sx / 12) % 2 === 0;
      ctx.fillStyle = isRed ? '#c92a2a' : '#fff3e0';
      ctx.fillRect(awX + sx, awY, sw, 15);
      // Shaded vertical fabric fold
      if (sw >= 6) {
        ctx.fillStyle = isRed ? '#eb5757' : '#ffffff';
        ctx.fillRect(awX + sx + 1, awY + 1, 3, 13);
        ctx.fillStyle = isRed ? '#8c1919' : '#d6c2ae';
        ctx.fillRect(awX + sx + sw - 3, awY, 3, 15);
      }
      // Scalloped bottom valance curve
      ctx.fillStyle = OUT;
      ctx.fillRect(awX + sx, awY + 15, sw, 4);
      ctx.fillStyle = isRed ? '#a82020' : '#e6d3be';
      ctx.fillRect(awX + sx + 1, awY + 15, Math.max(2, sw - 2), 3);
      if (sw >= 8) {
        ctx.fillRect(awX + sx + 3, awY + 18, sw - 6, 2);
      }
    }
    // Warm hanging string lights tucked under the awning eaves
    for (let lx = awX + 8; lx < awX + awW - 6; lx += 18) {
      ctx.fillStyle = 'rgba(255, 224, 130, 0.28)';
      ctx.beginPath();
      ctx.arc(lx, awY + 21, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(lx - 1, awY + 19, 3, 3);
    }
    // ── G. SMALL WOODEN STREET FOOD STALL WITH STRIPED AWNING & GLOWING BULBS ──
    const stX = bx + 244;
    const stY = 230;
    // Stall ground shadow
    ctx.fillStyle = 'rgba(10, 6, 20, 0.42)';
    ctx.fillRect(stX - 2, 302, 86, 4);
    // Wooden posts
    ctx.fillStyle = OUT;
    ctx.fillRect(stX + 4, stY + 14, 6, 58);
    ctx.fillRect(stX + 72, stY + 14, 6, 58);
    ctx.fillStyle = '#8c532b';
    ctx.fillRect(stX + 5, stY + 15, 4, 56);
    ctx.fillRect(stX + 73, stY + 15, 4, 56);
    // Stall wooden counter with warm interior glow
    ctx.fillStyle = OUT;
    ctx.fillRect(stX, stY + 42, 82, 32);
    ctx.fillStyle = '#733f20';
    ctx.fillRect(stX + 2, stY + 44, 78, 28);
    ctx.fillStyle = '#a86234';
    ctx.fillRect(stX + 1, stY + 42, 80, 5);
    // Tiny street food skewers / snacks on counter
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(stX + 14, stY + 36, 12, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(stX + 34, stY + 35, 6, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(stX + 46, stY + 37, 14, 5);
    // Striped stall canopy with glowing bulbs
    ctx.fillStyle = OUT;
    ctx.fillRect(stX - 4, stY, 90, 16);
    for (let sx = 0; sx < 88; sx += 11) {
      const alt = (sx / 11) % 2 === 0;
      ctx.fillStyle = alt ? '#e07a22' : '#fff5e4';
      ctx.fillRect(stX - 3 + sx, stY + 1, 11, 13);
    }
    for (let lx = stX + 6; lx <= stX + 78; lx += 18) {
      ctx.fillStyle = 'rgba(255, 224, 120, 0.34)';
      ctx.beginPath();
      ctx.arc(lx, stY + 18, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(lx - 1, stY + 16, 3, 3);
    }
    // ── H. SIDEWALK ROUND WOODEN TABLE WITH GLASSES/BOTTLES + POTTED PLANTS + IRON STREETLAMP ──
    const tbX = bx + 150;
    ctx.fillStyle = 'rgba(10, 6, 20, 0.42)';
    ctx.beginPath();
    ctx.ellipse(tbX + 20, 303, 22, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Round wooden table with #1d1524 outline
    ctx.fillStyle = OUT;
    ctx.fillRect(tbX, 276, 40, 7);
    ctx.fillRect(tbX + 17, 283, 6, 20);
    ctx.fillRect(tbX + 8, 299, 24, 5);
    ctx.fillStyle = '#9e592d';
    ctx.fillRect(tbX + 1, 277, 38, 5);
    ctx.fillStyle = '#c47943';
    ctx.fillRect(tbX + 2, 277, 36, 2);
    ctx.fillStyle = '#6b381a';
    ctx.fillRect(tbX + 18, 283, 4, 18);
    // Tiny bottles & beer glass on table
    ctx.fillStyle = OUT;
    ctx.fillRect(tbX + 9, 265, 6, 11);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(tbX + 10, 267, 4, 9);
    ctx.fillStyle = OUT;
    ctx.fillRect(tbX + 23, 269, 7, 7);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(tbX + 24, 270, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tbX + 24, 270, 5, 2);
    // Terracotta potted plants flanking bar & stall
    drawPottedPlant(ctx, bx - 4, 304);
    drawPottedPlant(ctx, bx + 220, 304);
    // Vintage wrought-iron streetlamp casting golden light halo
    drawIronStreetlamp(ctx, bx + 340, 304, time);
  }
  // Overhead warm string lights (varal de luzinhas) draped across the street
  const wireStep = 160;
  const wStart = Math.floor((camX * 0.72) / wireStep) - 1;
  const wEnd = wStart + Math.ceil(CANVAS_W / wireStep) + 2;
  for (let i = wStart; i <= wEnd; i++) {
    const wx = Math.floor(i * wireStep - camX * 0.72);
    for (let dx = 0; dx < wireStep; dx += 16) {
      const sag = Math.sin((dx / wireStep) * Math.PI) * 20;
      const ly = Math.floor(94 + sag);
      ctx.fillStyle = OUT;
      ctx.fillRect(wx + dx, ly - 2, 16, 2);
      const glow = Math.sin(time * 3 + dx + i) * 0.14 + 0.86;
      ctx.fillStyle = `rgba(255, 214, 102, ${glow * 0.25})`;
      ctx.beginPath();
      ctx.arc(wx + dx + 2, ly + 3, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0a6';
      ctx.fillRect(wx + dx, ly + 1, 4, 5);
    }
  }
}
// =========================================================================
// STAGE 3 – Noite de Barzinho
// =========================================================================
function drawBarzinhoNight(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  drawSkyGradient(ctx, [
    [0, '#07081a'],
    [0.5, '#131638'],
    [1, '#291c4d'],
  ]);
  drawStars(ctx, camX, time, 48, 168);
  drawPixelMoon(ctx, 540, 62, 18);
  drawNeighborhoodBuildings(ctx, camX, 0.25, ['#161830', '#1f1c3d', '#14172b'], true, '#ffd166');
  drawUtilityPoles(ctx, camX, 0.52, true);
  // Night bar neon signs & awnings
  const step = 240;
  const start = Math.floor((camX * 0.48) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const bx = Math.floor(i * step - camX * 0.48);
    ctx.fillStyle = '#1f1636';
    ctx.fillRect(bx + 20, 194, 130, 110);
    ctx.fillStyle = i % 2 === 0 ? '#ff4d8d' : '#38bdf8';
    ctx.fillRect(bx + 42, 178, 86, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + 54, 183, 62, 4);
    drawPottedPlant(ctx, bx + 158, 304);
  }
  // Floating pixel music notes rising from bars
  for (let i = 0; i < 14; i++) {
    const nx = ((i * 105 - camX * 0.45) % (CANVAS_W + 60) + CANVAS_W + 60) % (CANVAS_W + 60) - 20;
    const ny = 245 - ((time * 24 + i * 37) % 170);
    ctx.fillStyle = i % 2 === 0 ? '#ff6ec7' : '#64dfdf';
    ctx.fillRect(Math.floor(nx), Math.floor(ny), 4, 4);
    ctx.fillRect(Math.floor(nx) + 3, Math.floor(ny) - 8, 2, 10);
    ctx.fillRect(Math.floor(nx) + 3, Math.floor(ny) - 8, 6, 2);
  }
  for (let x = 0; x < CANVAS_W; x += 26) {
    const ly = 96 + Math.round(Math.sin((x + camX * 0.6) * 0.03) * 14);
    ctx.fillStyle = (x / 26) % 2 === 0 ? '#ff7eb6' : '#ffd166';
    ctx.fillRect(x, ly, 4, 4);
  }
}
// =========================================================================
// STAGE 4 – Voltando pra Casa (Moonlit residential streets of Trindade)
// =========================================================================
function drawMoonlitStreet(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  drawSkyGradient(ctx, [
    [0, '#080d1e'],
    [0.52, '#132140'],
    [1, '#1e3357'],
  ]);
  drawStars(ctx, camX, time, 54, 175);
  drawPixelMoon(ctx, 112, 62, 24);
  drawTrindadeHills(ctx, camX, '#0e1930', 246);
  drawNeighborhoodBuildings(ctx, camX, 0.34, ['#162138', '#1f2d4a', '#131d33'], true, '#fde68a');
  drawUtilityPoles(ctx, camX, 0.6, true);
  // Wooden residential fences, silhouetted trees & shimmering puddles
  const step = 160;
  const start = Math.floor((camX * 0.56) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const fx = Math.floor(i * step - camX * 0.56);
    // Low residential gate/fence
    ctx.fillStyle = '#182438';
    ctx.fillRect(fx, 272, 110, 32);
    ctx.fillStyle = '#283b59';
    for (let px = 4; px < 108; px += 12) {
      ctx.fillRect(fx + px, 266, 6, 38);
    }
    // Moonlit shimmer puddle
    const shimmer = Math.sin(time * 4 + i) > 0;
    ctx.fillStyle = shimmer ? 'rgba(147, 197, 253, 0.35)' : 'rgba(96, 165, 250, 0.22)';
    ctx.fillRect(fx + 118, 300, 34, 4);
  }
}
// =========================================================================
// STAGE 5 – Chegada em Casa (Cozy porch & entryway)
// =========================================================================
function drawCozyHome(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  drawSkyGradient(ctx, [
    [0, '#36211c'],
    [0.5, '#543329'],
    [1, '#704434'],
  ]);
  const offset = Math.floor(camX * 0.3) % 32;
  ctx.fillStyle = 'rgba(255, 220, 175, 0.06)';
  for (let x = -offset; x < CANVAS_W; x += 32) {
    ctx.fillRect(x, 0, 10, CANVAS_H);
  }
  // Wooden wainscoting trim along lower wall
  ctx.fillStyle = '#47281c';
  ctx.fillRect(0, 246, CANVAS_W, 58);
  ctx.fillStyle = '#6e402c';
  ctx.fillRect(0, 244, CANVAS_W, 4);
  const step = 220;
  const start = Math.floor((camX * 0.45) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const bx = Math.floor(i * step - camX * 0.45);
    // Bookshelf
    ctx.fillStyle = '#422518';
    ctx.fillRect(bx + 18, 148, 76, 156);
    ctx.fillStyle = '#5e3622';
    ctx.fillRect(bx + 24, 156, 64, 142);
    for (let sy = 178; sy < 290; sy += 34) {
      ctx.fillStyle = '#381e12';
      ctx.fillRect(bx + 22, sy, 68, 5);
      const bCols = ['#c94c4c', '#4a7c59', '#d4a373', '#5c6bc0', '#e07a5f'];
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = bCols[(b + i) % bCols.length];
        ctx.fillRect(bx + 28 + b * 11, sy - 20, 8, 20);
      }
    }
    // Framed picture on wall
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(bx + 114, 108, 42, 32);
    ctx.fillStyle = '#2d3a4b';
    ctx.fillRect(bx + 118, 112, 34, 24);
    ctx.fillStyle = '#ff66a3';
    ctx.fillRect(bx + 131, 120, 8, 7);
    // Warm glowing floor lamp
    const lx = bx + 168;
    const pulse = 0.16 + Math.sin(time * 2.5 + i) * 0.03;
    ctx.fillStyle = `rgba(255, 206, 120, ${pulse})`;
    ctx.beginPath();
    ctx.arc(lx + 10, 190, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e1d16';
    ctx.fillRect(lx + 8, 200, 4, 104);
    ctx.fillStyle = '#ffcf7d';
    ctx.fillRect(lx - 4, 174, 28, 26);
    ctx.fillStyle = '#e89d4c';
    ctx.fillRect(lx - 4, 196, 28, 4);
  }
}
// =========================================================================
// STAGE 6 – Noite de Pizza (Warm kitchen / dining room)
// =========================================================================
function drawPizzaNight(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  drawSkyGradient(ctx, [
    [0, '#3d1f1a'],
    [0.5, '#5e2c22'],
    [1, '#7d3e2b'],
  ]);
  // Checkered kitchen tile backsplash
  const tileOff = Math.floor(camX * 0.35) % 24;
  for (let y = 156; y < 304; y += 24) {
    for (let x = -tileOff; x < CANVAS_W + 24; x += 24) {
      const alt = (Math.floor((x + tileOff) / 24) + Math.floor(y / 24)) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255, 236, 209, 0.1)' : 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(x, y, 22, 22);
    }
  }
  // Hanging warm kitchen pendant lights & brick oven hearths
  const step = 220;
  const start = Math.floor((camX * 0.45) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const lx = Math.floor(i * step + 70 - camX * 0.45);
    ctx.fillStyle = '#241410';
    ctx.fillRect(lx, 0, 2, 74);
    ctx.fillStyle = '#e09f3e';
    ctx.fillRect(lx - 12, 74, 26, 12);
    ctx.fillStyle = 'rgba(255, 214, 102, 0.15)';
    ctx.beginPath();
    ctx.arc(lx + 1, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    // Glowing brick oven hearth in background
    ctx.fillStyle = '#5c261d';
    ctx.fillRect(lx + 72, 210, 74, 94);
    ctx.fillStyle = '#ff6b35';
    ctx.fillRect(lx + 86, 236, 46, 36);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(lx + 94, 246, 30, 20);
  }
  // Decorative floating pixel pizza slices
  for (let i = 0; i < 7; i++) {
    const px = ((i * 165 - camX * 0.38) % (CANVAS_W + 100) + CANVAS_W + 100) % (CANVAS_W + 100) - 40;
    const py = 96 + (i % 3) * 38 + Math.round(Math.sin(time * 2.2 + i) * 7);
    ctx.fillStyle = '#d98c3e';
    ctx.fillRect(Math.floor(px), py, 22, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(Math.floor(px) + 2, py + 5, 18, 5);
    ctx.fillRect(Math.floor(px) + 5, py + 10, 12, 5);
    ctx.fillRect(Math.floor(px) + 8, py + 15, 6, 4);
    ctx.fillStyle = '#d62828';
    ctx.fillRect(Math.floor(px) + 6, py + 7, 3, 3);
    ctx.fillRect(Math.floor(px) + 13, py + 8, 3, 3);
    ctx.fillRect(Math.floor(px) + 9, py + 13, 3, 3);
  }
}
// =========================================================================
// STAGE 7 – Maratona de Filmes
// =========================================================================
function drawMovieMarathon(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  const flicker = Math.sin(time * 7) * 0.5 + 0.5;
  drawSkyGradient(ctx, [
    [0, '#0a0b1c'],
    [0.5, '#15193b'],
    [1, '#241c4d'],
  ]);
  ctx.fillStyle = `rgba(96, 165, 250, ${0.06 + flicker * 0.05})`;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const step = 260;
  const start = Math.floor((camX * 0.42) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const tx = Math.floor(i * step + 30 - camX * 0.42);
    // Framed movie poster on wall
    ctx.fillStyle = '#312e81';
    ctx.fillRect(tx + 122, 86, 44, 62);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(tx + 126, 90, 36, 54);
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(tx + 130, 114, 28, 26);
    // Retro pixel TV cabinet
    ctx.fillStyle = '#1d1c2e';
    ctx.fillRect(tx, 164, 102, 74);
    ctx.fillStyle = i % 2 === 0 ? '#5b8def' : '#8b5cf6';
    ctx.fillRect(tx + 8, 172, 86, 52);
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(tx + 18, 204, 66, 20);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(tx + 64, 182, 10, 10);
    // TV stand + popcorn snack bucket
    ctx.fillStyle = '#2d2336';
    ctx.fillRect(tx - 10, 238, 122, 66);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(tx + 126, 274, 18, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx + 130, 274, 4, 20);
    ctx.fillRect(tx + 138, 274, 4, 20);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(tx + 125, 268, 20, 7);
  }
}
// =========================================================================
// STAGE 8 – Nosso Cantinho (Romantic pink/purple neon bedroom)
// =========================================================================
function drawRomanticRoom(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  drawSkyGradient(ctx, [
    [0, '#1e0b2b'],
    [0.45, '#42134d'],
    [0.85, '#7a1f62'],
    [1, '#a63372'],
  ]);
  // Glowing pink-purple LED ceiling strip
  ctx.fillStyle = 'rgba(255, 102, 178, 0.35)';
  ctx.fillRect(0, 0, CANVAS_W, 8);
  ctx.fillStyle = '#ffb3d9';
  ctx.fillRect(0, 2, CANVAS_W, 2);
  // Flowing silk curtains & cozy headboard silhouette
  const step = 180;
  const start = Math.floor((camX * 0.35) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const cx = Math.floor(i * step - camX * 0.35);
    ctx.fillStyle = 'rgba(255, 112, 166, 0.16)';
    ctx.fillRect(cx, 0, 34, 304);
    ctx.fillStyle = 'rgba(255, 180, 215, 0.12)';
    ctx.fillRect(cx + 8, 0, 10, 304);
  }
  for (let i = 0; i < 18; i++) {
    const hx = ((i * 85 - camX * 0.3) % (CANVAS_W + 40) + CANVAS_W + 40) % (CANVAS_W + 40) - 20;
    const hy = 290 - ((time * 16 + i * 41) % 270);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 105, 180, 0.5)' : 'rgba(255, 192, 203, 0.45)';
    ctx.fillRect(Math.floor(hx), Math.floor(hy), 6, 4);
    ctx.fillRect(Math.floor(hx) + 1, Math.floor(hy) + 4, 4, 2);
  }
  for (let x = 0; x < CANVAS_W; x += 24) {
    const y = 32 + Math.round(Math.sin((x + camX * 0.4) * 0.04) * 8);
    ctx.fillStyle = '#ffb3d9';
    ctx.fillRect(x, y, 4, 4);
  }
}
// =========================================================================
// STAGE 9 – Sombras da Noite
// =========================================================================
function drawShadowHall(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  drawSkyGradient(ctx, [
    [0, '#090612'],
    [0.5, '#1a0f2e'],
    [1, '#2b133d'],
  ]);
  const flash = Math.sin(time * 1.9) > 0.96 ? 0.14 : 0;
  if (flash > 0) {
    ctx.fillStyle = `rgba(216, 180, 254, ${flash})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  // Gothic stone arches & flickering purple torches
  const step = 160;
  const start = Math.floor((camX * 0.4) / step) - 1;
  const end = start + Math.ceil(CANVAS_W / step) + 2;
  for (let i = start; i <= end; i++) {
    const ax = Math.floor(i * step - camX * 0.4);
    ctx.fillStyle = '#140c24';
    ctx.fillRect(ax, 38, 26, 266);
    ctx.fillRect(ax, 38, step, 22);
    ctx.fillStyle = '#261742';
    ctx.fillRect(ax + 4, 60, 4, 244);
    // Glowing torch aura
    ctx.fillStyle = 'rgba(168, 85, 247, 0.16)';
    ctx.beginPath();
    ctx.arc(ax + 13, 146, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(ax + 10, 146, 6, 8);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(ax + 11, 142 - (Math.floor(time * 8 + i) % 3), 4, 4);
  }
  // Drifting pixel mist along floor
  for (let i = 0; i < 6; i++) {
    const mx = ((i * 140 + time * 14 - camX * 0.5) % (CANVAS_W + 120) + CANVAS_W + 120) % (CANVAS_W + 120) - 60;
    ctx.fillStyle = 'rgba(167, 139, 250, 0.1)';
    ctx.fillRect(Math.floor(mx), 286, 84, 14);
  }
}
// =========================================================================
// STAGE 10 – A Arena do Chefão Final
// =========================================================================
function drawBossArenaBg(ctx: CanvasRenderingContext2D, time: number) {
  drawSkyGradient(ctx, [
    [0, '#070614'],
    [0.45, '#151033'],
    [0.85, '#2b174a'],
    [1, '#3d1d54'],
  ]);
  drawStars(ctx, 0, time, 68, 190);
  drawPixelMoon(ctx, 320, 82, 42);
  drawTrindadeHills(ctx, 0, '#120d26', 268);
  // Glowing night skyline of Trindade below rooftop
  for (let i = 0; i < 42; i++) {
    const bx = i * 16;
    const bh = 24 + ((i * 37) % 38);
    ctx.fillStyle = '#16112b';
    ctx.fillRect(bx, 304 - bh, 14, bh);
    if ((i + Math.floor(time * 2)) % 3 !== 0) {
      ctx.fillStyle = i % 4 === 0 ? '#ff7eb6' : '#ffd166';
      ctx.fillRect(bx + 4, 304 - bh + 6, 3, 3);
      ctx.fillRect(bx + 8, 304 - bh + 14, 3, 3);
    }
  }
}
// =========================================================================
// TEXTURED 16-BIT PLATFORM & SIDEWALK CURB RENDERER
// =========================================================================
export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  camX: number,
  time: number,
) {
  const x = Math.round(p.x - camX);
  const y = Math.round(p.y);
  if (x + p.w < -16 || x > CANVAS_W + 16) return;
  ctx.imageSmoothingEnabled = false;
  const style = p.style || 'brick';
  const EDGE = '#140d1a';
  // Strong drop shadow underneath floating / elevated platforms so they pop off the background
  if (p.h < 36) {
    ctx.fillStyle = 'rgba(8, 4, 18, 0.52)';
    ctx.fillRect(x + 2, y + p.h + 1, p.w - 2, 5);
    ctx.fillStyle = 'rgba(8, 4, 18, 0.24)';
    ctx.fillRect(x + 4, y + p.h + 6, p.w - 6, 3);
  }
  if (p.kind === 'bouncy') {
    const pulse = Math.sin(time * 6) * 1.5;
    if (style === 'awning') {
      ctx.fillStyle = EDGE;
      ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
      for (let sx = 0; sx < p.w; sx += 12) {
        const w = Math.min(12, p.w - sx);
        const isRed = (sx / 12) % 2 === 0;
        ctx.fillStyle = isRed ? '#f03e4d' : '#fff7f0';
        ctx.fillRect(x + sx, y, w, p.h - 4);
        // Subtle vertical fold highlight & shadow
        if (w >= 6) {
          ctx.fillStyle = isRed ? '#ff8590' : '#ffffff';
          ctx.fillRect(x + sx + 1, y + 1, 2, p.h - 6);
          ctx.fillStyle = isRed ? '#b81d2a' : '#e6d3c3';
          ctx.fillRect(x + sx + w - 3, y, 2, p.h - 4);
        }
        // Scalloped bottom valance
        ctx.fillStyle = isRed ? '#8c1420' : '#bfa797';
        ctx.fillRect(x + sx, y + p.h - 4, w, 4);
        if (w >= 8) {
          ctx.fillStyle = isRed ? '#5e0a13' : '#9c8576';
          ctx.fillRect(x + sx + 2, y + p.h, w - 4, 2);
        }
      }
      // Crisp bright top rim highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(x, y, p.w, 1);
    } else if (style === 'sofa') {
      ctx.fillStyle = EDGE;
      ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
      ctx.fillStyle = '#7c5cff';
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = '#d8ccff';
      ctx.fillRect(x + 2, y, p.w - 4, 2);
      ctx.fillStyle = '#b69eff';
      ctx.fillRect(x + 4, y + 2, p.w - 8, 3);
      ctx.fillStyle = '#381e8f';
      ctx.fillRect(x, y + p.h - 5, p.w, 5);
    } else if (style === 'pillow') {
      ctx.fillStyle = EDGE;
      ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
      ctx.fillStyle = '#ff6ea8';
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = '#ffe0ed';
      ctx.fillRect(x + 2, y, p.w - 4, 2);
      ctx.fillStyle = '#ffb8d6';
      ctx.fillRect(x + 4, y + 2, p.w - 8, 3);
      ctx.fillStyle = '#a8235a';
      ctx.fillRect(x, y + p.h - 5, p.w, 5);
    } else if (style === 'oven') {
      ctx.fillStyle = EDGE;
      ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
      ctx.fillStyle = '#e35c36';
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = '#ffe8a3';
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = '#ffd166';
      for (let gx = 8; gx < p.w - 8; gx += 12) {
        ctx.fillRect(x + gx, y + 4, 6, p.h - 8);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let gx = 12; gx < p.w - 12; gx += 22) {
        const sy = y - 6 - (Math.floor(time * 24 + gx) % 14);
        ctx.fillRect(x + gx, sy, 6, 4);
      }
    } else {
      ctx.fillStyle = EDGE;
      ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(x + 2, y, p.w - 4, 2);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(x + 4, y + 2, p.w - 8, 3);
    }
    ctx.fillStyle = '#ffffff';
    const cy = Math.round(y + 5 + pulse * 0.4);
    ctx.fillRect(x + Math.floor(p.w / 2) - 4, cy, 8, 2);
    ctx.fillRect(x + Math.floor(p.w / 2) - 2, cy - 2, 4, 2);
    return;
  }
  // LAYER 4: High-Contrast Textured Concrete Sidewalk (brick style) with Bright Top Curb Rim & Deep Underside
  if (style === 'brick') {
    const concretePat = getConcretePattern(ctx);
    ctx.fillStyle = EDGE;
    ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
    // Textured concrete body fill
    if (concretePat) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = concretePat;
      ctx.fillRect(0, 0, p.w, p.h);
      ctx.restore();
    } else {
      ctx.fillStyle = '#5a586b';
      ctx.fillRect(x, y, p.w, p.h);
    }
    // Subtle deep underside shading to anchor playable surfaces
    ctx.fillStyle = 'rgba(18, 12, 30, 0.34)';
    ctx.fillRect(x, y + 10, p.w, p.h - 10);
    // Cobblestone street masonry below the sidewalk curb (for deep ground platforms)
    if (p.h >= 24) {
      const cobbleY = y + 11;
      for (let ty = 11; ty < p.h; ty += 10) {
        ctx.fillStyle = '#241e33';
        ctx.fillRect(x, y + ty, p.w, 1);
        const stagger = (Math.floor((ty - 11) / 10) % 2) * 10;
        for (let tx = stagger; tx < p.w; tx += 20) {
          const bw = Math.min(18, p.w - tx - 2);
          ctx.fillStyle = '#241e33';
          ctx.fillRect(x + tx, y + ty + 1, 1, Math.min(9, p.h - ty - 1));
          if (bw > 5 && ty + 4 < p.h) {
            ctx.fillStyle = (tx + ty) % 40 === 0 ? '#6e6a87' : '#5b5873';
            ctx.fillRect(x + tx + 2, y + ty + 2, Math.min(11, bw - 3), 2);
          }
        }
      }
      // Periodic iron storm drain grates built into the curb wall
      if (p.w >= 140) {
        for (let gx = 64; gx < p.w - 44; gx += 180) {
          ctx.fillStyle = EDGE;
          ctx.fillRect(x + gx, cobbleY, 26, 9);
          ctx.fillStyle = '#14101c';
          ctx.fillRect(x + gx + 1, cobbleY + 1, 24, 7);
          ctx.fillStyle = '#52526b';
          for (let bar = 3; bar < 23; bar += 4) {
            ctx.fillRect(x + gx + bar, cobbleY + 1, 2, 7);
          }
        }
      }
    } else {
      // Deep dark underside bevel on floating concrete ledges
      ctx.fillStyle = '#262136';
      ctx.fillRect(x, y + p.h - 3, p.w, 3);
    }
    // Crisp, well-lit top concrete sidewalk curb slabs (high-contrast playable edge!)
    ctx.fillStyle = '#a8a3bf';
    ctx.fillRect(x, y, p.w, 9);
    ctx.fillStyle = '#f0ebf7'; // bright warm light-gray stone rim highlight
    ctx.fillRect(x, y, p.w, 2);
    ctx.fillStyle = '#d3cde3';
    ctx.fillRect(x, y + 2, p.w, 1);
    ctx.fillStyle = '#68647d';
    ctx.fillRect(x, y + 7, p.w, 2);
    ctx.fillStyle = EDGE;
    ctx.fillRect(x, y + 9, p.w, 1);
    // Individual bevelled curb slab joints + tiny cracks + scattered pebbles/leaves
    for (let cx = 24; cx < p.w - 4; cx += 28) {
      ctx.fillStyle = '#332e42';
      ctx.fillRect(x + cx, y + 1, 1, 8);
      ctx.fillStyle = '#e4dff0';
      ctx.fillRect(x + cx + 1, y + 1, 1, 6);
      if ((cx + Math.round(p.x)) % 56 === 0) {
        ctx.fillStyle = '#4e9e54';
        ctx.fillRect(x + cx - 10, y + 2, 3, 2);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(x + cx - 9, y + 2, 1, 1);
      } else if ((cx + Math.round(p.x)) % 84 === 0) {
        ctx.fillStyle = '#3d384f';
        ctx.fillRect(x + cx - 14, y + 4, 2, 2);
        ctx.fillStyle = '#d0cadf';
        ctx.fillRect(x + cx - 11, y + 3, 2, 1);
      }
    }
    return;
  }
  const palettes: Record<
    string,
    { top: string; hi: string; body: string; shade: string; mortar: string; accent: string }
  > = {
    brick: { top: '#a8b5c9', hi: '#f4f7fb', body: '#6e4336', shade: '#42231a', mortar: EDGE, accent: '#8f5b4a' },
    wood: { top: '#db9858', hi: '#ffdfad', body: '#6b3e20', shade: '#3d210f', mortar: EDGE, accent: '#8f5832' },
    rug: { top: '#eb577d', hi: '#ffc2d4', body: '#6b3123', shade: '#3d1910', mortar: EDGE, accent: '#944533' },
    oven: { top: '#f0b24d', hi: '#fff0b3', body: '#8a2223', shade: '#4f0f10', mortar: EDGE, accent: '#b33435' },
    pillow: { top: '#ff85c0', hi: '#ffe3f1', body: '#611566', shade: '#360438', mortar: EDGE, accent: '#8a228f' },
    castle: { top: '#9d4edd', hi: '#e9d5ff', body: '#2a1b42', shade: '#150c24', mortar: EDGE, accent: '#422c66' },
    rooftop: { top: '#818cf8', hi: '#e0e7ff', body: '#23243d', shade: '#121221', mortar: EDGE, accent: '#36385e' },
    sofa: { top: '#945cff', hi: '#e4d4ff', body: '#411882', shade: '#240b4f', mortar: EDGE, accent: '#5d26b3' },
    awning: { top: '#f24b58', hi: '#ffc4c9', body: '#6b1a21', shade: '#3d0c10', mortar: EDGE, accent: '#8f2630' },
    metal: { top: '#aebbc9', hi: '#f1f5f9', body: '#3e4b5e', shade: '#232c38', mortar: EDGE, accent: '#5c6d85' },
  };
  const pal = palettes[style] || palettes.brick;
  ctx.fillStyle = EDGE;
  ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
  ctx.fillStyle = pal.body;
  ctx.fillRect(x, y, p.w, p.h);
  for (let ty = 8; ty < p.h; ty += 11) {
    ctx.fillStyle = pal.mortar;
    ctx.fillRect(x, y + ty, p.w, 1);
    const stagger = (Math.floor(ty / 11) % 2) * 11;
    for (let tx = stagger; tx < p.w; tx += 22) {
      const bw = Math.min(20, p.w - tx - 2);
      ctx.fillStyle = pal.mortar;
      ctx.fillRect(x + tx, y + ty + 1, 1, Math.min(10, p.h - ty - 1));
      ctx.fillStyle = pal.shade;
      ctx.fillRect(x + tx + 1, y + ty + 1, 2, Math.min(10, p.h - ty - 1));
      if (bw > 6 && ty + 4 < p.h) {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(x + tx + 4, y + ty + 2, Math.min(10, bw - 4), 2);
      }
    }
  }
  // Richer, darker underside bevel so floating platforms pop sharply
  if (p.h < 36) {
    ctx.fillStyle = pal.shade;
    ctx.fillRect(x, y + p.h - 3, p.w, 3);
  }
  // Bright, crisp top walkable edge with well-lit rim highlight
  ctx.fillStyle = pal.top;
  ctx.fillRect(x, y, p.w, 8);
  ctx.fillStyle = pal.hi;
  ctx.fillRect(x, y, p.w, 2);
  ctx.fillStyle = EDGE;
  ctx.fillRect(x, y + 7, p.w, 1);
  for (let cx = 20; cx < p.w - 4; cx += 24) {
    ctx.fillStyle = pal.shade;
    ctx.fillRect(x + cx, y + 1, 1, 6);
    ctx.fillStyle = pal.hi;
    ctx.fillRect(x + cx + 1, y + 1, 1, 5);
  }
}
// =========================================================================
// GOAL CHECKPOINT FLAG (Heart Banner!)
// =========================================================================
export function drawGoalFlag(
  ctx: CanvasRenderingContext2D,
  goalX: number,
  goalY: number,
  camX: number,
  time: number,
) {
  const x = Math.round(goalX - camX);
  const y = Math.round(goalY);
  if (x < -40 || x > CANVAS_W + 40) return;
  ctx.fillStyle = '#1f162e';
  ctx.fillRect(x - 10, y + 52, 26, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 8, y + 54, 22, 4);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(x, y - 8, 5, 62);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 3, y - 8, 2, 62);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 2, y - 14, 9, 8);
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(x, y - 12, 3, 3);
  const wave = Math.round(Math.sin(time * 5) * 2);
  ctx.fillStyle = '#ff2467';
  ctx.fillRect(x + 5, y - 4, 26, 18);
  ctx.fillRect(x + 31, y - 4 + wave, 8, 16);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x + 5, y - 4, 26, 2);
  ctx.fillRect(x + 5, y + 12, 26, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 13, y + 1, 3, 3);
  ctx.fillRect(x + 19, y + 1, 3, 3);
  ctx.fillRect(x + 12, y + 3, 11, 3);
  ctx.fillRect(x + 14, y + 6, 7, 2);
  ctx.fillRect(x + 16, y + 8, 3, 2);
}