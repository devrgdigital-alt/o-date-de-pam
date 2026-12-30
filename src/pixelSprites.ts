// High-detail 16-bit SNES pixel-art sprite library
// Features refined 32x42 smooth-proportioned Pam heroine sprite, 26x34 Boyfriend sprite,
// richly shaded 26x24 animated enemies (alley cats, winged gremlins, storm clouds, phantoms, shadow imps),
// and 2-frame animated Final Boss.
type Palette = Record<string, string>;
const spriteCache = new Map<string, HTMLCanvasElement>();
function renderGrid(
  key: string,
  grid: string[],
  palette: Palette,
): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const h = grid.length;
  const w = Math.max(...grid.map((row) => row.length));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const color = palette[ch];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  spriteCache.set(key, canvas);
  return canvas;
}
function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function ellipsePx(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
) {
  ctx.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    for (let dx = -rx; dx <= rx; dx++) {
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}
// ============================================================
// UPGRADED PAM HEROINE SPRITE (32x42 refined 16-bit SNES pixel art)
// Boots firmly planted on exact bottom pixel row (y = 41) in all grounded frames!
// ============================================================
export type HeroineAnim =
  | 'idle0'
  | 'idle1'
  | 'walk0'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'jump'
  | 'power'
  | 'phone'
  | 'kiss';
function renderPamSprite(anim: HeroineAnim): HTMLCanvasElement {
  const key = `pam_snes48_${anim}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const W = 48;
  const H = 64;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = false;
  // High-craft 16-bit SNES palette
  const OUT = '#1d1524';
  const HAIR_D = '#7d2518';
  const HAIR_M = '#c84b2c';
  const HAIR_H = '#e87a48';
  const HAIR_Y = '#ffba82';
  const SKIN = '#fde2d4';
  const SKIN_S = '#e5bfb0';
  const BLUSH = '#f294ad';
  const LIPS = '#d91e4b';
  const DRESS_D = '#120e18';
  const DRESS_M = '#1e1a24';
  const DRESS_H = '#3a3245';
  const DRESS_RIM = '#564b66';
  const LACE = '#efeaf8';
  const LACE_S = '#b9aec9';
  const GLOVE = '#191421';
  const BOOT_D = '#16121b';
  const BOOT_H = '#352e40';
  const BOOT_LACE = '#d4cce0';
  const RUBY = '#e11d48';
  const isRun = anim === 'walk0' || anim === 'walk1' || anim === 'walk2' || anim === 'walk3';
  const bob =
    anim === 'idle1'
      ? 1
      : anim === 'walk1' || anim === 'walk3'
        ? -2
        : 0;
  const leanX = isRun ? 2 : anim === 'power' ? 2 : 0;
  const hairBounce =
    anim === 'jump' ? -3 : anim === 'walk1' || anim === 'walk3' ? -2 : anim === 'walk2' ? 1 : 0;
  const hairFlow = isRun ? -4 : anim === 'jump' ? -3 : 0;
  // 1. FLOWING BACK GINGER-RED HAIR (layered strands + bounce)
  ellipsePx(ctx, 19 + leanX + Math.round(hairFlow * 0.4), 17 + bob, 11, 10, OUT);
  ellipsePx(ctx, 19 + leanX + Math.round(hairFlow * 0.4), 17 + bob, 10, 9, HAIR_D);
  ellipsePx(ctx, 19 + leanX + Math.round(hairFlow * 0.35), 16 + bob, 8, 7, HAIR_M);
  // Flowing mid & lower hair waves trailing behind
  const hxTrail = 11 + leanX + hairFlow;
  const hyTrail = 23 + bob + hairBounce;
  ellipsePx(ctx, hxTrail + 5, hyTrail + 5, 8, 10, OUT);
  ellipsePx(ctx, hxTrail + 2, hyTrail + 12, 7, 7, OUT);
  px(ctx, hxTrail - 3, hyTrail + 13, 8, 6, OUT);
  ellipsePx(ctx, hxTrail + 5, hyTrail + 5, 7, 9, HAIR_D);
  ellipsePx(ctx, hxTrail + 2, hyTrail + 12, 6, 6, HAIR_D);
  ellipsePx(ctx, hxTrail + 6, hyTrail + 4, 5, 8, HAIR_M);
  ellipsePx(ctx, hxTrail + 3, hyTrail + 11, 5, 5, HAIR_M);
  // Animated layered highlight ribbons
  px(ctx, hxTrail + 4, hyTrail, 3, 9, HAIR_H);
  px(ctx, hxTrail + 1, hyTrail + 9, 4, 5, HAIR_H);
  px(ctx, hxTrail - 1, hyTrail + 14, 4, 2, HAIR_M);
  px(ctx, hxTrail + 5, hyTrail + 2, 2, 5, HAIR_Y);
  // 2. BACK ARM (pumping behind torso during run)
  if (!['power', 'phone'].includes(anim)) {
    const backSwing = anim === 'walk0' ? 4 : anim === 'walk2' ? -4 : anim === 'jump' ? 3 : 0;
    const bx = 27 + leanX + backSwing;
    const by = 29 + bob + (anim === 'jump' ? -3 : 0);
    ellipsePx(ctx, 27 + leanX, 29 + bob, 4, 4, OUT);
    ellipsePx(ctx, 27 + leanX, 29 + bob, 3, 3, DRESS_D);
    px(ctx, bx - 1, by + 2, 5, 10, OUT);
    px(ctx, bx, by + 3, 3, 4, SKIN_S);
    px(ctx, bx, by + 7, 3, 4, GLOVE);
    px(ctx, bx, by + 11, 3, 2, SKIN_S);
  }
  // 3. CHUNKY LACE-UP COMBAT BOOTS & LEGS (grounded on exact bottom row y = 63!)
  const drawLegAndBoot = (
    hipX: number,
    footX: number,
    footBottomY: number,
    isBack: boolean,
    lifted = false,
  ) => {
    const legCol = isBack ? SKIN_S : SKIN;
    const bootCol = isBack ? '#110d16' : BOOT_D;
    const bootHi = isBack ? '#241e2e' : BOOT_H;
    const kneeY = 47 + bob;
    const bootTopY = footBottomY - 11;
    const midX = Math.round((hipX + footX) / 2);
    px(ctx, midX - 2, kneeY, 6, Math.max(3, bootTopY - kneeY + 2), OUT);
    px(ctx, midX - 1, kneeY, 4, Math.max(3, bootTopY - kneeY + 2), legCol);
    // Dark knee-high sock cuff
    px(ctx, footX - 2, bootTopY - 2, 7, 3, OUT);
    px(ctx, footX - 1, bootTopY - 1, 5, 2, DRESS_H);
    // Chunky combat boot shaft
    px(ctx, footX - 3, bootTopY, 8, 9, OUT);
    px(ctx, footX - 2, bootTopY + 1, 6, 7, bootCol);
    px(ctx, footX - 1, bootTopY + 1, 2, 6, bootHi);
    // Silver lace-up eyelets along front of boot
    if (!isBack) {
      px(ctx, footX + 2, bootTopY + 2, 2, 1, BOOT_LACE);
      px(ctx, footX + 2, bootTopY + 4, 2, 1, BOOT_LACE);
      px(ctx, footX + 2, bootTopY + 6, 2, 1, BOOT_LACE);
    }
    // Chunky boot toe & thick sole tread
    px(ctx, footX - 3, bootTopY + 6, 11, 5, OUT);
    px(ctx, footX - 2, bootTopY + 7, 9, 3, bootCol);
    px(ctx, footX + 2, bootTopY + 7, 4, 2, bootHi);
    px(ctx, footX - 3, footBottomY - 1, 11, 2, OUT);
    if (!lifted) {
      px(ctx, footX - 2, footBottomY - 1, 9, 1, '#261f33');
    }
  };
  if (anim === 'jump') {
    drawLegAndBoot(21 + leanX, 16 + leanX, 58, true, true);
    drawLegAndBoot(25 + leanX, 29 + leanX, 55, false, true);
  } else if (anim === 'walk0') {
    drawLegAndBoot(21 + leanX, 14 + leanX, 62, true, true);
    drawLegAndBoot(25 + leanX, 30 + leanX, 63, false, false);
  } else if (anim === 'walk1') {
    drawLegAndBoot(22 + leanX, 21 + leanX, 63, true, false);
    drawLegAndBoot(24 + leanX, 26 + leanX, 61, false, true);
  } else if (anim === 'walk2') {
    drawLegAndBoot(25 + leanX, 30 + leanX, 62, true, true);
    drawLegAndBoot(21 + leanX, 14 + leanX, 63, false, false);
  } else if (anim === 'walk3') {
    drawLegAndBoot(24 + leanX, 26 + leanX, 61, true, true);
    drawLegAndBoot(22 + leanX, 21 + leanX, 63, false, false);
  } else {
    drawLegAndBoot(20, 19, 63, true, false);
    drawLegAndBoot(26, 27, 63, false, false);
  }
  // 4. FITTED BLACK GOTHIC DRESS (puffed shoulders, corset waist, pleated skirt & scalloped lace hem)
  const ty = 26 + bob;
  const cx = 23 + leanX;
  const skirtSway = anim === 'walk0' ? -2 : anim === 'walk2' ? 2 : anim === 'jump' ? -1 : 0;
  for (let row = 0; row < 14; row++) {
    const halfW = 6 + Math.floor(row * 0.55);
    const sx = cx - halfW + Math.round((skirtSway * row) / 14);
    px(ctx, sx - 1, ty + 10 + row, halfW * 2 + 2, 1, OUT);
    px(ctx, sx, ty + 10 + row, halfW * 2, 1, DRESS_M);
  }
  for (let row = 1; row < 13; row++) {
    const sw = Math.round((skirtSway * row) / 14);
    px(ctx, cx - 5 - Math.floor(row * 0.3) + sw, ty + 10 + row, 2, 1, DRESS_D);
    px(ctx, cx - 2 - Math.floor(row * 0.1) + sw, ty + 10 + row, 2, 1, DRESS_H);
    px(ctx, cx + 1 + Math.floor(row * 0.12) + sw, ty + 10 + row, 2, 1, DRESS_D);
    px(ctx, cx + 4 + Math.floor(row * 0.28) + sw, ty + 10 + row, 2, 1, DRESS_H);
    if (row > 4) {
      px(ctx, cx + 5 + Math.floor(row * 0.32) + sw, ty + 10 + row, 1, 1, DRESS_RIM);
    }
  }
  const hemY = ty + 23;
  for (let lx = cx - 12 + skirtSway; lx <= cx + 10 + skirtSway; lx += 3) {
    px(ctx, lx - 1, hemY, 4, 3, OUT);
    px(ctx, lx, hemY, 2, 2, LACE);
    px(ctx, lx + 1, hemY + 1, 1, 1, LACE_S);
  }
  px(ctx, cx - 6, ty, 13, 12, OUT);
  px(ctx, cx - 5, ty + 1, 11, 10, DRESS_M);
  px(ctx, cx - 3, ty + 2, 4, 8, DRESS_H);
  px(ctx, cx + 1, ty + 3, 2, 1, LACE_S);
  px(ctx, cx + 1, ty + 5, 2, 1, LACE_S);
  px(ctx, cx + 1, ty + 7, 2, 1, LACE_S);
  px(ctx, cx - 5, ty + 9, 11, 2, DRESS_D);
  px(ctx, cx, ty + 9, 3, 2, RUBY);
  // Neck & Gothic Ruby Choker
  px(ctx, cx - 3, ty - 4, 7, 6, OUT);
  px(ctx, cx - 2, ty - 3, 5, 4, SKIN);
  px(ctx, cx - 2, ty - 3, 2, 3, SKIN_S);
  px(ctx, cx - 3, ty - 1, 7, 2, OUT);
  px(ctx, cx - 2, ty - 1, 5, 1, DRESS_H);
  px(ctx, cx + 1, ty - 1, 2, 2, RUBY);
  // 5. EXPRESSIVE FACE (fair pale skin, dark eyes, cheek blush)
  const hx = 24 + leanX;
  const hy = 15 + bob;
  ellipsePx(ctx, hx, hy, 8, 8, OUT);
  ellipsePx(ctx, hx, hy, 7, 7, SKIN);
  px(ctx, hx - 6, hy - 2, 3, 7, SKIN_S);
  px(ctx, hx - 4, hy + 4, 7, 2, SKIN_S);
  px(ctx, hx + 6, hy + 1, 2, 2, SKIN);
  px(ctx, hx + 7, hy + 1, 1, 1, OUT);
  if (anim === 'kiss') {
    px(ctx, hx + 1, hy - 1, 4, 1, OUT);
    px(ctx, hx + 2, hy, 2, 1, OUT);
    px(ctx, hx + 5, hy + 3, 3, 2, LIPS);
  } else {
    px(ctx, hx - 1, hy - 3, 6, 1, OUT);
    px(ctx, hx + 4, hy - 2, 2, 1, OUT);
    px(ctx, hx, hy - 2, 4, 4, '#ffffff');
    px(ctx, hx + 1, hy - 2, 3, 4, OUT);
    px(ctx, hx + 2, hy - 1, 1, 2, '#3d2a5c');
    px(ctx, hx + 1, hy - 2, 1, 1, '#ffffff');
    px(ctx, hx, hy - 5, 4, 1, HAIR_D);
    px(ctx, hx - 1, hy + 2, 3, 2, BLUSH);
    px(ctx, hx + 4, hy + 2, 2, 1, BLUSH);
    px(ctx, hx + 3, hy + 4, 3, 1, LIPS);
    px(ctx, hx + 4, hy + 5, 2, 1, '#9e1336');
  }
  // 6. LAYERED GINGER-RED CROWN, BANGS & SIDE LOCKS
  ellipsePx(ctx, hx - 1, hy - 6, 9, 5, OUT);
  ellipsePx(ctx, hx - 1, hy - 6, 8, 4, HAIR_M);
  ellipsePx(ctx, hx - 2, hy - 7, 6, 3, HAIR_H);
  px(ctx, hx - 3, hy - 8, 6, 1, HAIR_Y);
  px(ctx, hx - 6, hy - 5, 13, 3, HAIR_M);
  px(ctx, hx - 3, hy - 5, 8, 2, HAIR_H);
  px(ctx, hx + 2, hy - 4, 5, 2, HAIR_D);
  px(ctx, hx + 4, hy - 3, 3, 2, HAIR_M);
  px(ctx, hx + 5, hy - 2, 2, 2, OUT);
  px(ctx, hx - 8, hy - 4, 5, 14, OUT);
  px(ctx, hx - 7, hy - 3, 3, 12, HAIR_M);
  px(ctx, hx - 6, hy - 2, 2, 9, HAIR_H);
  px(ctx, hx - 7, hy + 4, 2, 6, HAIR_D);
  px(ctx, hx - 5, hy + 8, 2, 5, HAIR_M);
  // 7. PUFFED GOTHIC SHOULDER SLEEVE & FRONT ARM WITH FINGERLESS GLOVE
  const shoulderX = cx - 3;
  const shoulderY = ty + 2;
  ellipsePx(ctx, shoulderX, shoulderY, 5, 4, OUT);
  ellipsePx(ctx, shoulderX, shoulderY, 4, 3, DRESS_M);
  px(ctx, shoulderX - 2, shoulderY - 2, 4, 2, DRESS_H);
  px(ctx, shoulderX - 1, shoulderY - 2, 2, 1, DRESS_RIM);
  if (anim === 'power') {
    px(ctx, cx, ty + 2, 13, 5, OUT);
    px(ctx, cx + 1, ty + 3, 5, 3, SKIN);
    px(ctx, cx + 6, ty + 3, 5, 3, GLOVE);
    px(ctx, cx + 11, ty + 3, 2, 3, SKIN);
    ellipsePx(ctx, cx + 15, ty + 4, 4, 4, '#ff4d8d');
    ellipsePx(ctx, cx + 15, ty + 4, 2, 2, '#ffd166');
  } else if (anim === 'phone') {
    px(ctx, cx, ty + 3, 9, 5, OUT);
    px(ctx, cx + 1, ty + 4, 4, 3, SKIN);
    px(ctx, cx + 5, ty + 4, 3, 3, GLOVE);
    px(ctx, cx + 8, ty - 2, 5, 9, OUT);
    px(ctx, cx + 9, ty - 1, 3, 7, '#7dd3fc');
  } else if (anim === 'jump') {
    px(ctx, shoulderX - 1, shoulderY - 6, 5, 8, OUT);
    px(ctx, shoulderX, shoulderY - 5, 3, 4, SKIN);
    px(ctx, shoulderX, shoulderY - 5, 3, 2, GLOVE);
  } else {
    const frontSwing = anim === 'walk0' ? -4 : anim === 'walk2' ? 4 : 0;
    const ax = shoulderX - 1 + frontSwing;
    const ay = shoulderY + 3;
    px(ctx, ax - 1, ay, 5, 11, OUT);
    px(ctx, ax, ay + 1, 3, 4, SKIN);
    px(ctx, ax, ay + 5, 3, 4, GLOVE);
    px(ctx, ax, ay + 5, 3, 1, LACE);
    px(ctx, ax, ay + 9, 3, 2, SKIN);
  }
  spriteCache.set(key, c);
  return c;
}
// ============================================================
// BOYFRIEND (HIM - 1.88m, tanner skin, long flowing dark hair, visible arm tattoos, dark streetwear)
// ============================================================
const BOYFRIEND_PALETTE: Palette = {
  o: '#100c14',
  h: '#1d161c',
  H: '#3b3038',
  d: '#110d12',
  s: '#dda072',
  S: '#bf8052',
  p: '#965c36',
  t: '#243445',
  T: '#131d29',
  e: '#161114',
  w: '#ffffff',
  c: '#22222c',
  C: '#3a3a4d',
  k: '#15151c',
  j: '#1c202e',
  J: '#31384f',
  b: '#131318',
  W: '#e2e8f0',
  q: '#7dd3fc',
  Q: '#e0f2fe',
  u: '#1e293b',
};
const BF_IDLE_0 = [
  '........oHHHHHHo..........',
  '......oHHhhhhhhHHo........',
  '.....oHhhhHhhhHhhhHo......',
  '....oHhhhhhhhhhhhhhHo.....',
  '....oHhhssSssssssshhHo....',
  '....oHhhssewsssewshhHo....',
  '....oHhhsssssssssshhHo....',
  '....oHhhssSssssSsshhHo....',
  '....odhhssSssssSsshhdo....',
  '....odhh.osSSSSso.hhdo....',
  '....odhoocCCCCCCcoohdo....',
  '...oHhocCCCccccCCCcoHo....',
  '...odhocCcCCCCCCcCcoho....',
  '...od.osTsCCCCCCsTso.o....',
  '......ostscCCCCcstso......',
  '......osTscCCCCcsTso......',
  '......osTtckkkkctTso......',
  '......ostscCCCCcstso......',
  '......osTscCCCCcsTso......',
  '.......ossoCCCCosso.......',
  '.......ooooccccoooo.......',
  '........ojJJjjJJjo........',
  '........ojJJjjJJjo........',
  '........ojJjjjjJjo........',
  '........ojJjo..ojJjo......',
  '........ojJjo..ojJjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '.......obbboo..obbboo.....',
  '.......obbbbo..obbbbo.....',
  '.......oWWWWo..oWWWWo.....',
  '.......oooooo..oooooo.....',
];
const BF_IDLE_1 = [
  '..........................',
  '........oHHHHHHo..........',
  '......oHHhhhhhhHHo........',
  '.....oHhhhHhhhHhhhHo......',
  '....oHhhhhhhhhhhhhhHo.....',
  '....oHhhssSssssssshhHo....',
  '....oHhhssewsssewshhHo....',
  '....oHhhsssssssssshhHo....',
  '....oHhhssSssssSsshhHo....',
  '....odhhssSssssSsshhdo....',
  '....odhh.osSSSSso.hhdo....',
  '....odhoocCCCCCCcoohdo....',
  '...oHhocCCCccccCCCcoHo....',
  '...odhocCcCCCCCCcCcoho....',
  '...od.osTsCCCCCCsTso.o....',
  '......ostscCCCCcstso......',
  '......osTscCCCCcsTso......',
  '......osTtckkkkctTso......',
  '......ostscCCCCcstso......',
  '.......ossoCCCCosso.......',
  '.......ooooccccoooo.......',
  '........ojJJjjJJjo........',
  '........ojJJjjJJjo........',
  '........ojJjjjjJjo........',
  '........ojJjo..ojJjo......',
  '........ojJjo..ojJjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '.......obbboo..obbboo.....',
  '.......obbbbo..obbbbo.....',
  '.......oWWWWo..oWWWWo.....',
  '.......oooooo..oooooo.....',
];
const BF_WALK_0 = [
  '..........................',
  '........oHHHHHHo..........',
  '......oHHhhhhhhHHo........',
  '.....oHhhhHhhhHhhhHo......',
  '....oHhhhhhhhhhhhhhHo.....',
  '....oHhhssSssssssshhHo....',
  '....oHhhssewsssewshhHo....',
  '....oHhhsssssssssshhHo....',
  '....oHhhssSssssSsshhHo....',
  '....odhhsssssssssshhdo....',
  '....odhh.osSSSSso.hhdo....',
  '....odhoocCCCCCCcoohdo....',
  '...oHhocCCCccccCCCcoHo....',
  '...od.osTsCCCCCCsTso......',
  '......ostscCCCCcstso......',
  '......osTscCCCCcsTso......',
  '......osTtckkkkctTso......',
  '.......ossoCCCCosso.......',
  '........oooccccooo........',
  '........ojJJjjJJjo........',
  '.......ojJJjjjJJjo........',
  '.......ojJjo...ojJjo......',
  '......ojJjo.....ojJjo.....',
  '......ojjjo.....ojjjo.....',
  '.....ojjjo.......ojjjo....',
  '.....ojjjo.......ojjjo....',
  '.....ojjjo.......ojjjo....',
  '.....ojjjo.......ojjjo....',
  '.....ojjjo.......ojjjo....',
  '.....ojjjo.......ojjjo....',
  '.....obbboo.....obbboo....',
  '.....obbbbo.....obbbbo....',
  '.....oWWWWo.....oWWWWo....',
  '.....oooooo.....oooooo....',
];
const BF_TRAPPED = [
  '........oHHHHHHo..........',
  '......oHHhhhhhhHHo........',
  '.....oHhhhHhhhHhhhHo......',
  '....oHhhhhhhhhhhhhhHo.....',
  '....oHhhssSssssssshhHo....',
  '....oHhhssewsssewshhHo....',
  '....oHhhsssssssssshhHo....',
  '....oHhhssSsppSssshhHo....',
  '....odhhsssssssssshhdo....',
  '....odhh.osSSSSso.hhdo....',
  '...ossdoocCCCCCCcoosso....',
  '..osTs.cCCCccccCCCcsTso...',
  '..ostsocCcCCCCCCcCcostso..',
  '...ooo.ocCcCCCCcCco.ooo...',
  '........ocCCCCCCco........',
  '........occkkkkcco........',
  '........ocCCCCCCco........',
  '........ocCCCCCCco........',
  '........oooccccooo........',
  '........ojJJjjJJjo........',
  '........ojJJjjJJjo........',
  '........ojJjjjjJjo........',
  '........ojJjo..ojJjo......',
  '........ojJjo..ojJjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '.......obbboo..obbboo.....',
  '.......obbbbo..obbbbo.....',
  '.......oWWWWo..oWWWWo.....',
  '.......oooooo..oooooo.....',
];
const BF_POWER = [
  '........oHHHHHHo..........',
  '......oHHhhhhhhHHo........',
  '.....oHhhhHhhhHhhhHo......',
  '....oHhhhhhhhhhhhhhHo.....',
  '....oHhhssSssssssshhHo....',
  '....oHhhssewsssewshhHo....',
  '....oHhhsssssssssshhHo....',
  '....oHhhssSssssSsshhHo....',
  '....odhhsssssssssshhdo....',
  '....odhh.osSSSSso.hhdo....',
  '....odhoocCCCCCCcoohdo....',
  '...oHhocCCCccccCCCcoHo....',
  '...od.osTsCCCCCCsTstTsso..',
  '......ostscCCCCcsTstTsso..',
  '......osTscCCCCcoooooooo..',
  '......osTtckkkkco.........',
  '......osTscCCCCco.........',
  '.......ossoCCCCco.........',
  '.......ooooccccoo.........',
  '........ojJJjjJJjo........',
  '........ojJJjjJJjo........',
  '........ojJjjjjJjo........',
  '........ojJjo..ojJjo......',
  '........ojJjo..ojJjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '.......obbboo..obbboo.....',
  '.......obbbbo..obbbbo.....',
  '.......oWWWWo..oWWWWo.....',
  '.......oooooo..oooooo.....',
];
const BF_PHONE = [
  '........oHHHHHHo..........',
  '......oHHhhhhhhHHo........',
  '.....oHhhhHhhhHhhhHo......',
  '....oHhhhhhhhhhhhhhHo.....',
  '....oHhhssSssssssshhHo....',
  '....oHhhssewsssewshhHo....',
  '....oHhhsssssssssshhHo....',
  '....oHhhssSssssSsshhHo....',
  '....odhhsssssssssshhdo....',
  '....odhh.osSSSSso.hhdo....',
  '....odhoocCCCCCCcoohdo....',
  '...oHhocCCCccccCCCcoHo....',
  '..uuu.osTsCCCCCCsTsoho....',
  '.uqQquostscCCCCcsTso......',
  '.uqQquosTscCCCCcstso......',
  '..uuu..osTtckkkkctso......',
  '........oocCCCCCcsso......',
  '........ocCCCCCCco........',
  '........oooccccooo........',
  '........ojJJjjJJjo........',
  '........ojJJjjJJjo........',
  '........ojJjjjjJjo........',
  '........ojJjo..ojJjo......',
  '........ojJjo..ojJjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '.......obbboo..obbboo.....',
  '.......obbbbo..obbbbo.....',
  '.......oWWWWo..oWWWWo.....',
  '.......oooooo..oooooo.....',
];
const BF_KISS = [
  '..........................',
  '..........................',
  '.......oHHHHHHo...........',
  '.....oHHhhhhhhHHo.........',
  '....oHhhhHhhhHhhhHo.......',
  '...oHhhhhhhhhhhhhhHo......',
  '...oHhhssssssSssshhHo.....',
  '...oHhhssssesessshhHo.....',
  '...oHhhSssssssssshhHo.....',
  '...oHhhSSsssssssshhHo.....',
  '...odhhsssssssssshhdo.....',
  '....odhhosSSSSso.hhdo.....',
  '....odhoocCCCCCCcoohdo....',
  '...oHhocCCCccccCCCcoHo....',
  '..osTsocCcCCCCCCcCcoho....',
  '..ostsocCcCCCCCCcCcsTso...',
  '...ooosstckkkkkkctstso....',
  '.......oocCCCCCCcsTso.....',
  '........ocCCCCCCcsso......',
  '........oooccccoooo.......',
  '........ojJJjjJJjo........',
  '........ojJJjjJJjo........',
  '........ojJjjjjJjo........',
  '........ojJjo..ojJjo......',
  '........ojJjo..ojJjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '........ojjjo..ojjjo......',
  '.......obbboo..obbboo.....',
  '.......obbbbo..obbbbo.....',
  '.......oWWWWo..oWWWWo.....',
  '.......oooooo..oooooo.....',
];
// ============================================================
// STYLIZED 16-BIT ANIMATED INSECT ENEMIES (32x26 ground & flying bugs!)
// ============================================================
function renderRichEnemy(
  kind: 'cone' | 'alarm' | 'cloud' | 'ghost' | 'shadow',
  frame: number,
): HTMLCanvasElement {
  const f = frame % 2;
  const key = `enemy_insect32_v2_${kind}_${f}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const W = 32;
  const H = 26;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = false;
  const OUT = '#140d1a';
  if (kind === 'cone') {
    // Ground Insect: Glossy Reddish-Brown Cockroach (barata)
    const legShift = f === 0 ? 0 : 2;
    const antWave = f === 0 ? 0 : 2;
    // 6 quick twitching scuttle legs firmly touching y = 25
    px(ctx, 5 + legShift, 19, 2, 7, OUT);
    px(ctx, 11 - legShift, 19, 2, 7, OUT);
    px(ctx, 17 + legShift, 19, 2, 7, OUT);
    px(ctx, 8 - legShift, 20, 2, 6, '#471c0b');
    px(ctx, 14 + legShift, 20, 2, 6, '#471c0b');
    px(ctx, 20 - legShift, 20, 2, 6, '#471c0b');
    // Long sweeping animated antennae
    px(ctx, 24, 10 - antWave, 2, 4, OUT);
    px(ctx, 26, 7 - antWave, 3, 2, OUT);
    px(ctx, 29, 5 - antWave, 3, 2, '#9c4e28');
    px(ctx, 25, 13 + Math.floor(antWave / 2), 4, 2, OUT);
    px(ctx, 29, 12 + Math.floor(antWave / 2), 3, 1, '#9c4e28');
    // Glossy reddish-brown oval cockroach shell/carapace
    ellipsePx(ctx, 13, 16, 10, 6, OUT);
    ellipsePx(ctx, 13, 16, 9, 5, '#6e3219');
    // Lower deep shade & segmented carapace lines
    px(ctx, 6, 19, 14, 2, '#471c0b');
    px(ctx, 8, 12, 1, 7, '#471c0b');
    px(ctx, 13, 12, 1, 7, '#471c0b');
    // Warm glossy highlight & specular gleam
    px(ctx, 6, 12, 12, 2, '#9c4e28');
    px(ctx, 8, 11, 7, 1, '#c46d3d');
    // Pronotum shield & small dark head (facing right)
    ellipsePx(ctx, 22, 15, 5, 5, OUT);
    ellipsePx(ctx, 22, 15, 4, 4, '#542310');
    px(ctx, 20, 12, 4, 2, '#9c4e28');
    // Expressive eyes
    px(ctx, 23, 14, 3, 3, '#fff7ed');
    px(ctx, 25, 15, 1, 2, OUT);
  } else if (kind === 'shadow') {
    // Ground Insect: Stylized Dark-Black / Deep-Burgundy Segmented Ant (formiga)
    const legShift = f === 0 ? 0 : 2;
    const antBob = f === 0 ? 0 : 1;
    // 6 crisp moving ant legs touching y = 25
    px(ctx, 6 + legShift, 19, 2, 7, OUT);
    px(ctx, 13 - legShift, 19, 2, 7, OUT);
    px(ctx, 19 + legShift, 19, 2, 7, OUT);
    px(ctx, 9 - legShift, 20, 2, 6, '#381829');
    px(ctx, 16 + legShift, 20, 2, 6, '#381829');
    px(ctx, 22 - legShift, 20, 2, 6, '#381829');
    // Rear plump segmented abdomen (gaster)
    ellipsePx(ctx, 8, 15, 6, 6, OUT);
    ellipsePx(ctx, 8, 15, 5, 5, '#1f1821');
    ellipsePx(ctx, 8, 15, 4, 4, '#381829');
    px(ctx, 5, 11, 5, 2, '#7c5268'); // crisp highlight rim
    px(ctx, 6, 10, 3, 1, '#a87c93');
    // Distinct narrow middle thorax
    ellipsePx(ctx, 16, 16, 4, 4, OUT);
    ellipsePx(ctx, 16, 16, 3, 3, '#1f1821');
    px(ctx, 15, 13, 3, 1, '#7c5268');
    // Bent elbowed antennae
    px(ctx, 24, 7 + antBob, 2, 5, OUT);
    px(ctx, 26, 6 + antBob, 3, 2, OUT);
    px(ctx, 29, 8 + antBob, 2, 2, '#7c5268');
    px(ctx, 22, 8 - antBob, 2, 4, OUT);
    px(ctx, 24, 6 - antBob, 2, 2, '#7c5268');
    // Rounded ant head & tiny mandibles
    ellipsePx(ctx, 23, 14, 5, 5, OUT);
    ellipsePx(ctx, 23, 14, 4, 4, '#1f1821');
    px(ctx, 21, 11, 4, 1, '#7c5268');
    px(ctx, 27, 16, 3, 2, OUT);
    px(ctx, 28, 16, 2, 1, '#a87c93');
    // Bright readable ant eyes
    px(ctx, 23, 13, 3, 3, '#fef08a');
    px(ctx, 25, 14, 1, 2, OUT);
    px(ctx, 23, 13, 1, 1, '#ffffff');
  } else if (kind === 'alarm') {
    // Flying Insect: Plump Yellow-and-Black Striped Bee (abelhinha)
    const wingUp = f === 0;
    // Clearly visible fluttering translucent wings with crisp outline
    if (wingUp) {
      ellipsePx(ctx, 12, 6, 6, 4, OUT);
      ellipsePx(ctx, 12, 6, 5, 3, '#e0f2fe');
      px(ctx, 9, 4, 5, 2, '#ffffff');
      ellipsePx(ctx, 19, 7, 5, 3, OUT);
      ellipsePx(ctx, 19, 7, 4, 2, '#bae6fd');
      px(ctx, 17, 5, 3, 1, '#ffffff');
    } else {
      ellipsePx(ctx, 10, 11, 6, 3, OUT);
      ellipsePx(ctx, 10, 11, 5, 2, '#bae6fd');
      px(ctx, 8, 10, 4, 1, '#ffffff');
      ellipsePx(ctx, 17, 11, 5, 3, OUT);
      ellipsePx(ctx, 17, 11, 4, 2, '#e0f2fe');
    }
    // Tiny rear stinger
    px(ctx, 2, 15, 4, 2, OUT);
    px(ctx, 1, 16, 2, 1, OUT);
    // Plump high-contrast striped bee body
    ellipsePx(ctx, 15, 16, 9, 6, OUT);
    ellipsePx(ctx, 15, 16, 8, 5, '#facc15');
    px(ctx, 9, 12, 11, 2, '#fef9c3'); // bright top rim
    px(ctx, 9, 19, 11, 2, '#eab308');
    // Crisp black stripes
    px(ctx, 9, 11, 3, 10, OUT);
    px(ctx, 15, 11, 3, 10, OUT);
    // Cute antennae
    px(ctx, 23, 8, 2, 4, OUT);
    px(ctx, 25, 7, 2, 2, OUT);
    px(ctx, 26, 9, 2, 3, OUT);
    // Rounded bee head & expressive eyes
    ellipsePx(ctx, 23, 15, 5, 5, OUT);
    ellipsePx(ctx, 23, 15, 4, 4, '#fde047');
    px(ctx, 21, 12, 3, 1, '#fef9c3');
    px(ctx, 23, 13, 3, 3, OUT);
    px(ctx, 24, 13, 1, 1, '#ffffff');
    px(ctx, 25, 17, 2, 1, '#fb7185');
  } else if (kind === 'cloud') {
    // Flying Insect: Buzzing Mosquito / Street Fly (mosquitinho / mosca)
    const wingUp = f === 0;
    // High-contrast fluttering translucent wings
    if (wingUp) {
      ellipsePx(ctx, 12, 6, 6, 4, OUT);
      ellipsePx(ctx, 12, 6, 5, 3, '#f8fafc');
      px(ctx, 9, 4, 5, 1, '#ffffff');
      ellipsePx(ctx, 18, 7, 5, 3, OUT);
      ellipsePx(ctx, 18, 7, 4, 2, '#e2e8f0');
    } else {
      ellipsePx(ctx, 11, 10, 6, 3, OUT);
      ellipsePx(ctx, 11, 10, 5, 2, '#e2e8f0');
      ellipsePx(ctx, 17, 11, 5, 3, OUT);
      ellipsePx(ctx, 17, 11, 4, 2, '#f8fafc');
    }
    // Dangling slender insect legs
    const legBob = f === 0 ? 0 : 1;
    px(ctx, 10, 18, 2, 5 - legBob, OUT);
    px(ctx, 15, 19, 2, 5 + legBob, OUT);
    px(ctx, 20, 18, 2, 4 - legBob, OUT);
    // Slender iridescent dark-slate mosquito/fly body with bright teal highlight
    ellipsePx(ctx, 13, 15, 8, 4, OUT);
    ellipsePx(ctx, 13, 15, 7, 3, '#334155');
    px(ctx, 7, 12, 10, 2, '#5eead4');
    px(ctx, 9, 12, 5, 1, '#ccfbf1');
    px(ctx, 10, 14, 2, 3, '#1e293b');
    px(ctx, 14, 14, 2, 3, '#1e293b');
    // Head + tiny proboscis
    ellipsePx(ctx, 22, 14, 4, 4, OUT);
    ellipsePx(ctx, 22, 14, 3, 3, '#475569');
    px(ctx, 26, 15, 4, 1, OUT);
    px(ctx, 28, 16, 2, 1, OUT);
    // Big bright bug eyes
    px(ctx, 21, 12, 4, 3, '#fef08a');
    px(ctx, 23, 13, 2, 2, OUT);
    px(ctx, 22, 12, 1, 1, '#ffffff');
  } else {
    // Flying Insect ('ghost'): Night Moth (mariposa noturna)
    const wingUp = f === 0;
    // Patterned fluttering lavender-violet moth wings with bright rim highlight
    if (wingUp) {
      ellipsePx(ctx, 11, 9, 7, 6, OUT);
      ellipsePx(ctx, 11, 9, 6, 5, '#a855f7');
      px(ctx, 7, 6, 6, 2, '#f3e8ff');
      px(ctx, 9, 8, 2, 2, '#fef08a');
      ellipsePx(ctx, 21, 9, 7, 6, OUT);
      ellipsePx(ctx, 21, 9, 6, 5, '#9333ea');
      px(ctx, 19, 6, 6, 2, '#e9d5ff');
      px(ctx, 21, 8, 2, 2, '#fef08a');
    } else {
      ellipsePx(ctx, 10, 15, 7, 5, OUT);
      ellipsePx(ctx, 10, 15, 6, 4, '#9333ea');
      px(ctx, 6, 13, 6, 2, '#e9d5ff');
      px(ctx, 8, 14, 2, 2, '#fef08a');
      ellipsePx(ctx, 22, 15, 7, 5, OUT);
      ellipsePx(ctx, 22, 15, 6, 4, '#a855f7');
      px(ctx, 20, 13, 6, 2, '#f3e8ff');
      px(ctx, 22, 14, 2, 2, '#fef08a');
    }
    // Feathery moth antennae
    px(ctx, 13, 4, 2, 4, OUT);
    px(ctx, 12, 3, 2, 2, '#f3e8ff');
    px(ctx, 17, 4, 2, 4, OUT);
    px(ctx, 18, 3, 2, 2, '#f3e8ff');
    // Fuzzy moth body & glowing pale-gold eyes
    ellipsePx(ctx, 16, 15, 4, 6, OUT);
    ellipsePx(ctx, 16, 15, 3, 5, '#3b0764');
    px(ctx, 15, 11, 2, 3, '#7e22ce');
    px(ctx, 14, 11, 2, 2, '#fde047');
    px(ctx, 17, 11, 2, 2, '#fde047');
  }
  spriteCache.set(key, c);
  return c;
}
// ============================================================
// COLLECTIBLE RED PIXEL HEART (12x11)
// ============================================================
const HEART_PALETTE: Palette = {
  o: '#2b0613',
  r: '#ff2449',
  R: '#c70d32',
  h: '#ff8da1',
  w: '#ffffff',
};
const HEART_GRID_0 = [
  '..ooo..ooo..',
  '.orRroorRro.',
  'orhwrrrrrRro',
  'orwrrrrrrrRo',
  'orrrrrrrrrRo',
  'orrrrrrrrrRo',
  '.orrrrrrrRo.',
  '..orrrrrRo..',
  '...orrrRo...',
  '....orRo....',
  '.....oo.....',
];
const HEART_GRID_1 = [
  '..ooo..ooo..',
  '.orhroorhro.',
  'orwwhrrrrRro',
  'orhrrrrrrrRo',
  'orrrrrrrrrRo',
  'orrrrrrrrrRo',
  '.orrrrrrrRo.',
  '..orrrrrRo..',
  '...orrrRo...',
  '....orRo....',
  '.....oo.....',
];
// ============================================================
// FINAL BOSS: "LORDE DAS SOMBRAS" (2-frame animated 16-bit dark titan)
// ============================================================
const BOSS_PALETTE: Palette = {
  o: '#09060e',
  k: '#171124',
  K: '#2a1f42',
  p: '#4c2c7a',
  P: '#8b4fe0',
  r: '#ff1e56',
  R: '#ff7096',
  g: '#ffd166',
  w: '#ffffff',
  c: '#201636',
  s: '#3a2d5c',
};
const BOSS_GRID_0 = [
  '....oo......................oo......',
  '...oPPo....................oPPo.....',
  '...oPpo......oooooooo......opPo.....',
  '..oPppo....ookKKKKKKkoo....oppPo....',
  '..oPPpo...okKKpPPPPpKKko...opPPo....',
  '...oPPo..okKpPPggggPPpKko..oPPo.....',
  '....oPo.okKpPPgKkkKgPPpKko.oPo......',
  '.....oo.okKkkkkkkkkkkkkKko.oo.......',
  '.......okKkkrrRkkkkRrrkkKko.........',
  '.......okKkkrrwkkkkwrrkkKko.........',
  '.......okKkkkkkkkkkkkkkkKko.........',
  '........okKkkpPkkkkPpkkKko..........',
  '....ooooookKkkkkkkkkkkKkoooooo......',
  '..ookKKppKKkKkkrrrrkkKkKKppKKkoo....',
  '.okKKppPPpKKkkkkkkkkkkKKpPPppKKko...',
  'okKppPPpKKkkKKppppppKKkkKKpPPppKko..',
  'okKppKKkkKkkKpPggggPpKkkKkkKKppKko..',
  'okKKkkkKKkkkKpPgRRgPpKkkkKKkkkKKko..',
  'okKkkKKcckkkKpPgrrgPpKkkkccKKkkKko..',
  '.okKKccckkkkKpPggggPpKkkkkcccKKko...',
  '..oKKcckkkkkKKppppppKKkkkkkccKKo....',
  '..okKcckkkkkkKKKKKKKKkkkkkkccKko....',
  '.okKccckkkpKKkkkkkkkkKKpkkkcccKko...',
  '.okKcckkkpPKkkkkkkkkkkKPpkkkccKko...',
  'okKcckkkpPKkKkkkkkkkkKkKPpkkkccKko..',
  'okKcckkkPKkkKkkpPPpkkKkkKPkkkccKko..',
  'okKcckkPKkkkKkpPggPpKkkkKPkkccKko...',
  '.okKcckPKkkkKkkpPPpkkKkkkKPkccKko...',
  '..okKccKkkkkKkkkkkkkkKkkkkKccKko....',
  '...okKKkkkkkKkkkkkkkkKkkkkkKKko.....',
  '....oKKkkkkkKkkkkkkkkKkkkkkKKo......',
  '.....okkkkkkKkkkkkkkkKkkkkkko.......',
  '.....okkkookKkkkkkkkkKkookkko.......',
  '......ooo..okKkk..kkKko..ooo........',
  '...........okko....okko.............',
  '............oo......oo..............',
];
const BOSS_GRID_1 = [
  '...oo........................oo.....',
  '..oPPo......................oPPo....',
  '...oPpo......oooooooo......opPo.....',
  '..oPppo....ookKKKKKKkoo....oppPo....',
  '..oPPpo...okKKpPPPPpKKko...opPPo....',
  '...oPPo..okKpPPggggPPpKko..oPPo.....',
  '....oPo.okKpPPgKrrKgPPpKko.oPo......',
  '.....oo.okKkkkkkkkkkkkkKko.oo.......',
  '.......okKkkrrwkkkkwrrkkKko.........',
  '.......okKkkrrRkkkkRrrkkKko.........',
  '.......okKkkkkkkkkkkkkkkKko.........',
  '........okKkkpPkkkkPpkkKko..........',
  '....ooooookKkkkkkkkkkkKkoooooo......',
  '..ookKKppKKkKkkrrrrkkKkKKppKKkoo....',
  '.okKKppPPpKKkkkkkkkkkkKKpPPppKKko...',
  'okKppPPpKKkkKKppppppKKkkKKpPPppKko..',
  'okKppKKkkKkkKpPggggPpKkkKkkKKppKko..',
  'okKKkkkKKkkkKpPgwwgPpKkkkKKkkkKKko..',
  'okKkkKKcckkkKpPgRRgPpKkkkccKKkkKko..',
  '.okKKccckkkkKpPggggPpKkkkkcccKKko...',
  '..oKKcckkkkkKKppppppKKkkkkkccKKo....',
  '..okKcckkkkkkKKKKKKKKkkkkkkccKko....',
  '.okKccckkkpKKkkkkkkkkKKpkkkcccKko...',
  'okKcckkkpPKkkkkkkkkkkkkKPpkkkccKko..',
  'okKcckkpPKkkKkkkkkkkkKkkKPpkkccKko..',
  'okKcckkPKkkkKkkpPPpkkKkkkKPkkccKko..',
  '.okKcckPKkkkKkpPggPpKkkkKPkccKko....',
  '..okKccPKkkkKkkpPPpkkKkkkKPccKko....',
  '...okKcckkkkKkkkkkkkkKkkkkccKko.....',
  '....okKKkkkkKkkkkkkkkKkkkkKKko......',
  '.....oKKkkkkKkkkkkkkkKkkkkKKo.......',
  '......okkkkkKkkkkkkkkKkkkkko........',
  '......okkookKkkkkkkkkKkookko........',
  '.......oo..okKkk..kkKko..oo.........',
  '...........okko....okko.............',
  '............oo......oo..............',
];
// ============================================================
// CLOSE-UP PORTRAITS (16x16 rendered at 4x = 64x64)
// ============================================================
const PAM_PORTRAIT_PALETTE: Palette = {
  o: '#110b17',
  Y: '#ffd099',
  H: '#ff934f',
  r: '#e6451e',
  R: '#a81e12',
  D: '#6e100b',
  s: '#fff4ee',
  p: '#f59eb8',
  e: '#181221',
  w: '#ffffff',
  L: '#d91c4a',
  g: '#181421',
  G: '#3d2f59',
  v: '#56437a',
  l: '#ece8f8',
};
const HEROINE_PORTRAIT_GRID = [
  '....oRRRRRRo....',
  '..oRRrYrrHYRRo..',
  '.oRrYHrrrrrrRRo.',
  '.oRrrssssssrrRo.',
  'oRrHssssssssrRRo',
  'oRrsseesssserRRo',
  'oRrssewsssewrRRo',
  'oRrsssssssssrRRo',
  'oRrsspsssspsrRRo',
  'oDRrsssLLsssrRDo',
  'oDRrrssssssrrRDo',
  '.oDRroLLLLorRDo.',
  '.oRRoogGGgooRRo.',
  '..oDogvGGvgoDo..',
  '....oglGGlgo....',
  '....oooooooo....',
];
const BOYFRIEND_PORTRAIT_GRID = [
  '....oHHHHHHo....',
  '..oHHhhhhhhHHo..',
  '.oHhhHhhhhHhhHo.',
  '.oHhhsssssshhHo.',
  'oHhhsssssssshhHo',
  'oHhhssewsssewhHo',
  'oHhhsssssssshhHo',
  'oHhhssSssSsshhHo',
  'oHhhsssssssshhHo',
  'odhhssSssSsshhdo',
  'odhh.osSSso.hhdo',
  '.odhoocCCcoohdo.',
  '.oHhocCCCCcoHo..',
  '.od.osTcCcsTo...',
  '....ostcCcsto...',
  '....ooooooooo...',
];
export type BoyfriendAnim =
  | 'idle0'
  | 'idle1'
  | 'walk0'
  | 'trapped'
  | 'power'
  | 'phone'
  | 'kiss';
export function getHeroineSprite(anim: HeroineAnim): HTMLCanvasElement {
  return renderPamSprite(anim);
}
export function getBoyfriendSprite(anim: BoyfriendAnim): HTMLCanvasElement {
  switch (anim) {
    case 'idle1':
      return renderGrid('bf2_idle1', BF_IDLE_1, BOYFRIEND_PALETTE);
    case 'walk0':
      return renderGrid('bf2_walk0', BF_WALK_0, BOYFRIEND_PALETTE);
    case 'trapped':
      return renderGrid('bf2_trapped', BF_TRAPPED, BOYFRIEND_PALETTE);
    case 'power':
      return renderGrid('bf2_power', BF_POWER, BOYFRIEND_PALETTE);
    case 'phone':
      return renderGrid('bf2_phone', BF_PHONE, BOYFRIEND_PALETTE);
    case 'kiss':
      return renderGrid('bf2_kiss', BF_KISS, BOYFRIEND_PALETTE);
    default:
      return renderGrid('bf2_idle0', BF_IDLE_0, BOYFRIEND_PALETTE);
  }
}
export function getEnemySprite(
  kind: 'cone' | 'alarm' | 'cloud' | 'ghost' | 'shadow',
  frame: number,
): HTMLCanvasElement {
  return renderRichEnemy(kind, frame);
}
export function getHeartSprite(frame: number): HTMLCanvasElement {
  return renderGrid(
    frame % 2 === 0 ? 'heart_0' : 'heart_1',
    frame % 2 === 0 ? HEART_GRID_0 : HEART_GRID_1,
    HEART_PALETTE,
  );
}
export function getBossSprite(frame = 0): HTMLCanvasElement {
  const f = frame % 2;
  const key = `boss_snes56_${f}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const W = 56;
  const H = 56;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = false;
  const OUT = '#1d1524';
  const CLOAK_D = '#171026';
  const CLOAK_M = '#291b42';
  const CLOAK_H = '#472c73';
  const ARMOR = '#382559';
  const ARMOR_H = '#6d44b0';
  const GOLD = '#ffd166';
  const CRIMSON = '#ff1e56';
  const sway = f === 0 ? 0 : 2;
  // 1. Billowing tattered shadow cloak & dark bat wings
  ellipsePx(ctx, 11, 24 + sway, 9, 12, OUT);
  ellipsePx(ctx, 11, 24 + sway, 7, 10, CLOAK_M);
  px(ctx, 6, 18 + sway, 6, 10, CLOAK_H);
  ellipsePx(ctx, 45, 24 + sway, 9, 12, OUT);
  ellipsePx(ctx, 45, 24 + sway, 7, 10, CLOAK_M);
  px(ctx, 44, 18 + sway, 6, 10, CLOAK_H);
  // Lower tattered cloak skirt
  px(ctx, 13, 24, 30, 22, OUT);
  px(ctx, 15, 25, 26, 20, CLOAK_D);
  px(ctx, 18, 26, 6, 18, CLOAK_M);
  px(ctx, 32, 26, 6, 18, CLOAK_M);
  // Tattered bottom points
  px(ctx, 14 + sway, 44, 6, 8, OUT);
  px(ctx, 15 + sway, 44, 4, 6, CLOAK_M);
  px(ctx, 25, 45 - sway, 6, 9, OUT);
  px(ctx, 26, 45 - sway, 4, 7, CLOAK_H);
  px(ctx, 36 - sway, 44, 6, 8, OUT);
  px(ctx, 37 - sway, 44, 4, 6, CLOAK_M);
  // 2. Curved glowing violet-obsidian horns
  px(ctx, 8, 3 + sway, 6, 11, OUT);
  px(ctx, 9, 4 + sway, 4, 9, '#a855f7');
  px(ctx, 10, 5 + sway, 2, 5, '#e9d5ff');
  px(ctx, 13, 10, 6, 6, OUT);
  px(ctx, 14, 11, 4, 4, ARMOR_H);
  px(ctx, 42, 3 + sway, 6, 11, OUT);
  px(ctx, 43, 4 + sway, 4, 9, '#a855f7');
  px(ctx, 44, 5 + sway, 2, 5, '#e9d5ff');
  px(ctx, 37, 10, 6, 6, OUT);
  px(ctx, 38, 11, 4, 4, ARMOR_H);
  // 3. Armored pauldrons with gold trim
  ellipsePx(ctx, 14, 24, 8, 6, OUT);
  ellipsePx(ctx, 14, 24, 7, 5, ARMOR);
  px(ctx, 10, 20, 8, 3, ARMOR_H);
  px(ctx, 9, 25, 9, 2, GOLD);
  ellipsePx(ctx, 42, 24, 8, 6, OUT);
  ellipsePx(ctx, 42, 24, 7, 5, ARMOR);
  px(ctx, 38, 20, 8, 3, ARMOR_H);
  px(ctx, 38, 25, 9, 2, GOLD);
  // 4. Hooded Dark Helm & Crown
  ellipsePx(ctx, 28, 16, 12, 11, OUT);
  ellipsePx(ctx, 28, 16, 11, 10, CLOAK_M);
  px(ctx, 20, 7, 16, 4, ARMOR_H);
  // Golden crown emblem on brow
  px(ctx, 24, 8, 8, 4, GOLD);
  px(ctx, 27, 6, 2, 3, '#fff9db');
  // Shadowed face cavity
  ellipsePx(ctx, 28, 18, 8, 6, '#0d0814');
  // Piercing glowing crimson eyes
  px(ctx, 21, 16, 5, 3, CRIMSON);
  px(ctx, 30, 16, 5, 3, CRIMSON);
  px(ctx, 22, 16, 2, 2, f === 0 ? '#ffffff' : '#ff85b3');
  px(ctx, 32, 16, 2, 2, f === 0 ? '#ffffff' : '#ff85b3');
  // 5. Chest armor & pulsing ruby-gold core
  px(ctx, 20, 26, 16, 14, OUT);
  px(ctx, 21, 27, 14, 12, ARMOR);
  px(ctx, 23, 28, 10, 10, CLOAK_H);
  ellipsePx(ctx, 28, 33, 5, 5, GOLD);
  ellipsePx(ctx, 28, 33, 3, 3, CRIMSON);
  px(ctx, 27, 32, 2, 2, f === 0 ? '#ffffff' : '#ffd166');
  spriteCache.set(key, c);
  return c;
}
export function getPortraitDataUrl(who: 'her' | 'him'): string {
  const src =
    who === 'her'
      ? renderGrid('portrait_pam3', HEROINE_PORTRAIT_GRID, PAM_PORTRAIT_PALETTE)
      : renderGrid('portrait_him2', BOYFRIEND_PORTRAIT_GRID, BOYFRIEND_PALETTE);
  const out = document.createElement('canvas');
  out.width = src.width * 4;
  out.height = src.height * 4;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, out.width, out.height);
  }
  return out.toDataURL('image/png');
}
export function getSpriteDataUrl(sprite: HTMLCanvasElement, scale = 4): string {
  const out = document.createElement('canvas');
  out.width = sprite.width * scale;
  out.height = sprite.height * scale;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, 0, 0, out.width, out.height);
  }
  return out.toDataURL('image/png');
}
export function drawSpriteFlipped(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  flipX: boolean,
) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.translate(Math.round(x + w), Math.round(y));
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, 0, 0, w, h);
  } else {
    ctx.drawImage(sprite, Math.round(x), Math.round(y), w, h);
  }
  ctx.restore();
}