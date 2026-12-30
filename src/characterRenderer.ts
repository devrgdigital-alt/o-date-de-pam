// Smooth, high-detail stylized 2D Canvas vector renderers for Pam & Gabriel
// Crisp dark outlines (#1d1524), cel-shaded highlights, layered gradients, and articulated limbs.
export type PamVectorState = 'idle' | 'run' | 'jump' | 'fall' | 'power' | 'kiss';
export type GabrielVectorState = 'idle' | 'walk' | 'trapped' | 'power' | 'kiss';
export interface PamDrawOptions {
  centerX: number;
  groundY: number;
  facing: 1 | -1;
  state: PamVectorState;
  time: number;
  runPhase: number;
  vx: number;
  vy: number;
}
export interface GabrielDrawOptions {
  centerX: number;
  groundY: number;
  facing: 1 | -1;
  state: GabrielVectorState;
  time: number;
  walkPhase: number;
}
const OUTLINE = '#1d1524';
function strokeAndFill(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  lineWidth = 1.25,
) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}
function drawRoundedCapsule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  fill: string | CanvasGradient,
  lineWidth = 1.2,
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const perp = angle + Math.PI / 2;
  const dx = Math.cos(perp) * radius;
  const dy = Math.sin(perp) * radius;
  ctx.beginPath();
  ctx.moveTo(x1 + dx, y1 + dy);
  ctx.lineTo(x2 + dx, y2 + dy);
  ctx.arc(x2, y2, radius, perp, perp + Math.PI);
  ctx.lineTo(x1 - dx, y1 - dy);
  ctx.arc(x1, y1, radius, perp + Math.PI, perp + Math.PI * 2);
  ctx.closePath();
  strokeAndFill(ctx, fill, lineWidth);
}
// =========================================================================
// PAM — PLAYABLE HEROINE (Compact platformer height, agile, lush ginger hair, goth dress)
// Coordinate origin: (0, 0) is exact ground contact directly between her boots!
// =========================================================================
export function drawPamVector(
  ctx: CanvasRenderingContext2D,
  opts: PamDrawOptions,
) {
  const { centerX, groundY, facing, state, time, runPhase, vx, vy } = opts;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(centerX, groundY);
  if (facing < 0) ctx.scale(-1, 1);
  const isRun = state === 'run';
  const isAir = state === 'jump' || state === 'fall';
  const isJump = state === 'jump';
  const isFall = state === 'fall';
  const isPower = state === 'power';
  const isKiss = state === 'kiss';
  // Smooth articulated motion parameters (lively & dynamic!)
  const speedRatio = Math.min(1.2, Math.abs(vx) / 185);
  const breath = state === 'idle' ? Math.sin(time * 3.1) * 0.9 : 0;
  const runStride = isRun ? Math.sin(runPhase) : 0;
  const runLift = isRun ? Math.abs(Math.sin(runPhase)) : 0;
  const torsoBob = isRun ? -runLift * 2.8 : isAir ? -2.2 : breath;
  const torsoLean = isRun
    ? 0.14 + speedRatio * 0.08
    : isJump
      ? 0.12
      : isFall
        ? -0.08
        : isKiss
          ? 0.13
          : isPower
            ? 0.08
            : 0;
  // Dynamic velocity-reactive hair & skirt trailing physics
  const windSway = Math.sin(time * 3.4) * 1.8;
  const hairTrailX = isRun
    ? -6.5 - speedRatio * 4.2 - runLift * 2.4
    : isAir
      ? -5.5 - speedRatio * 3.2
      : windSway * 0.6;
  const hairTrailY = isJump
    ? 4.5 + Math.min(3.5, Math.abs(vy) * 0.01)
    : isFall
      ? -8.5 - Math.min(4.5, Math.abs(vy) * 0.012)
      : isRun
        ? -runLift * 2.2
        : Math.cos(time * 2.8) * 0.8;
  const skirtSway = isRun
    ? -3.5 - speedRatio * 2.2 + Math.cos(runPhase) * 1.8
    : isJump
      ? -2.8
      : isFall
        ? -3.4
        : windSway * 0.4;
  // Key joint anchors (relative to ground y = 0, negative = up)
  const hipY = -20 + torsoBob;
  const shoulderY = -34.5 + torsoBob;
  const headCenterX = 0.9 + torsoLean * 13;
  const headCenterY = -44.2 + torsoBob;
  // ── 1. FLOWING BACK GINGER-RED HAIR (3-layer smooth Bézier waves) ──
  const hairGradBack = ctx.createLinearGradient(-16, -54, 4, -18);
  hairGradBack.addColorStop(0, '#c84b2c');
  hairGradBack.addColorStop(0.55, '#9e311a');
  hairGradBack.addColorStop(1, '#7d2518');
  // Outer sweeping trailing strand
  ctx.beginPath();
  ctx.moveTo(headCenterX - 3, headCenterY - 8);
  ctx.bezierCurveTo(
    headCenterX - 16 + hairTrailX * 0.55,
    headCenterY - 4 + hairTrailY * 0.25,
    headCenterX - 19 + hairTrailX,
    headCenterY + 12 + hairTrailY * 0.75,
    headCenterX - 13 + hairTrailX * 1.22,
    headCenterY + 23 + hairTrailY,
  );
  ctx.bezierCurveTo(
    headCenterX - 7 + hairTrailX * 0.85,
    headCenterY + 26 + hairTrailY * 0.9,
    headCenterX - 1 + hairTrailX * 0.4,
    headCenterY + 20 + hairTrailY * 0.5,
    headCenterX + 3,
    headCenterY + 11,
  );
  ctx.closePath();
  strokeAndFill(ctx, hairGradBack, 1.3);
  // Secondary bouncing mid-curl
  ctx.beginPath();
  ctx.moveTo(headCenterX - 6, headCenterY + 2);
  ctx.bezierCurveTo(
    headCenterX - 15 + hairTrailX * 0.95,
    headCenterY + 11 + hairTrailY * 0.65,
    headCenterX - 15 + hairTrailX * 1.3,
    headCenterY + 21 + hairTrailY * 1.15,
    headCenterX - 6 + hairTrailX * 0.95,
    headCenterY + 25 + hairTrailY,
  );
  ctx.bezierCurveTo(
    headCenterX - 2 + hairTrailX * 0.5,
    headCenterY + 21 + hairTrailY * 0.7,
    headCenterX - 2,
    headCenterY + 13,
    headCenterX - 1,
    headCenterY + 7,
  );
  ctx.closePath();
  strokeAndFill(ctx, '#b03a20', 1.15);
  // Warm ginger highlight ribbons on back hair
  ctx.beginPath();
  ctx.moveTo(headCenterX - 8 + hairTrailX * 0.3, headCenterY + 1);
  ctx.quadraticCurveTo(
    headCenterX - 13 + hairTrailX * 0.75,
    headCenterY + 10 + hairTrailY * 0.55,
    headCenterX - 8 + hairTrailX * 0.95,
    headCenterY + 18 + hairTrailY * 0.8,
  );
  ctx.strokeStyle = '#e87a48';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.stroke();
  // ── 2. ARTICULATED BACK ARM (puffed sleeve + pale arm + black fingerless glove) ──
  const backArmAngle = isRun
    ? -runStride * 0.92
    : isJump
      ? -1.1
      : isFall
        ? -1.35
        : isPower
          ? -1.25
          : 0.12 + Math.sin(time * 2.2) * 0.04;
  const drawPamArm = (isBack: boolean, shoulderX: number, angle: number) => {
    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(angle);
    // Puffed gothic shoulder sleeve
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 3.6, 3.3, 0, 0, Math.PI * 2);
    strokeAndFill(ctx, isBack ? '#16121c' : '#231e2c', 1.35);
    if (!isBack) {
      ctx.beginPath();
      ctx.arc(-0.8, 0.3, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = '#3a3245';
      ctx.fill();
    }
    // Upper pale arm
    drawRoundedCapsule(ctx, 0, 3.5, 0.6, 8.8, 1.75, isBack ? '#e8c4b5' : '#fde2d4', 1.25);
    // Forearm with black fingerless glove
    const elbowBend = isRun ? (isBack ? -0.45 : -0.65) : isPower ? -0.25 : -0.2;
    ctx.translate(0.6, 8.8);
    ctx.rotate(elbowBend);
    drawRoundedCapsule(ctx, 0, 0, 0.5, 6.2, 1.65, '#191521', 1.25);
    // Subtle lace cuff on glove
    ctx.fillStyle = '#ece6f7';
    ctx.fillRect(-1.5, 0, 3.2, 1.1);
    // Pale fingertips peeking out of fingerless glove
    ctx.beginPath();
    ctx.arc(0.5, 7.2, 1.45, 0, Math.PI * 2);
    strokeAndFill(ctx, isBack ? '#e8c4b5' : '#fde2d4', 1.1);
    // Glowing love magic orb when casting power
    if (!isBack && isPower) {
      const glow = ctx.createRadialGradient(3.5, 8.5, 1, 3.5, 8.5, 8);
      glow.addColorStop(0, '#fff5b8');
      glow.addColorStop(0.45, 'rgba(255, 77, 141, 0.85)');
      glow.addColorStop(1, 'rgba(255, 77, 141, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(3.5, 8.5, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  drawPamArm(true, 3.2 + torsoLean * 4, backArmAngle);
  // ── 3. ARTICULATED LEGS & CHUNKY DARK LACE-UP COMBAT BOOTS ──
  const drawPamLeg = (
    isBack: boolean,
    hipX: number,
    footX: number,
    footY: number,
    kneeBendDir: number,
  ) => {
    const midX = (hipX + footX) * 0.5 + kneeBendDir;
    const midY = (hipY + footY - 8) * 0.5;
    const skinCol = isBack ? '#e6c1b2' : '#fde2d4';
    const bootCol = isBack ? '#120e17' : '#16121b';
    const bootHi = isBack ? '#241e2e' : '#352e42';
    // Thigh -> Knee -> Shin
    drawRoundedCapsule(ctx, hipX, hipY + 3, midX, midY, 2.35, skinCol, 1.25);
    drawRoundedCapsule(ctx, midX, midY, footX, footY - 7.5, 2.05, skinCol, 1.25);
    // Chunky lace-up combat boot (exact sole bottom sits flush at footY!)
    ctx.save();
    ctx.translate(footX, footY);
    const bootTilt = isRun ? (footY < -1.5 ? 0.16 : 0) : isAir ? 0.22 : 0;
    ctx.rotate(bootTilt);
    // Boot shaft
    ctx.beginPath();
    ctx.moveTo(-2.6, -9.2);
    ctx.lineTo(2.6, -9.2);
    ctx.lineTo(3.1, -3.2);
    ctx.quadraticCurveTo(5.6, -3.0, 5.8, -1.2);
    ctx.lineTo(5.8, 0);
    ctx.lineTo(-3.2, 0);
    ctx.lineTo(-3.0, -3.5);
    ctx.closePath();
    strokeAndFill(ctx, bootCol, 1.35);
    // Boot cel-shaded highlight & chunky lug sole
    ctx.fillStyle = bootHi;
    ctx.beginPath();
    ctx.roundRect(-1.8, -8.3, 2.2, 5.2, 0.8);
    ctx.fill();
    ctx.fillStyle = '#0c0910';
    ctx.fillRect(-3.0, -1.4, 8.6, 1.4);
    // Crisp silver lace criss-cross dots on front boot
    if (!isBack) {
      ctx.fillStyle = '#dfd8eb';
      ctx.fillRect(1.2, -7.6, 1.6, 0.8);
      ctx.fillRect(1.4, -5.8, 1.6, 0.8);
      ctx.fillRect(1.6, -4.0, 1.6, 0.8);
    }
    ctx.restore();
  };
  if (isRun) {
    // Dynamic grounded running stride: planting foot rests firmly at y = 0!
    const f1X = Math.sin(runPhase) * 9.4;
    const f1Y = Math.min(0, -Math.cos(runPhase) * 5.6);
    const f2X = Math.sin(runPhase + Math.PI) * 9.4;
    const f2Y = Math.min(0, -Math.cos(runPhase + Math.PI) * 5.6);
    drawPamLeg(true, -1.6, f2X, f2Y, 2.8);
    drawPamLeg(false, 1.6, f1X, f1Y, 3.1);
  } else if (isJump) {
    // Lively tucked-front / extended-back nimble jump pose
    drawPamLeg(true, -2.0, -6.4, -3.5, 2.6);
    drawPamLeg(false, 2.0, 6.2, -8.2, 4.4);
  } else if (isFall) {
    // Expressive landing-ready extended leg pose
    drawPamLeg(true, -1.8, -5.2, -2.8, 2.0);
    drawPamLeg(false, 1.8, 5.2, -4.2, 2.6);
  } else {
    // Firmly grounded idle / power / kiss stance (both soles flush at y = 0!)
    drawPamLeg(true, -2.4, -3.2, 0, 0.6);
    drawPamLeg(false, 2.4, 3.2, 0, 0.8);
  }
  // ── 4. FITTED BLACK GOTHIC DRESS (torso, corset waist, flared swaying skirt & lace hem) ──
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);
  // Flared pleated gothic skirt
  const skirtGrad = ctx.createLinearGradient(-10, -2, 10, 12);
  skirtGrad.addColorStop(0, '#1e1a24');
  skirtGrad.addColorStop(0.55, '#2b2436');
  skirtGrad.addColorStop(1, '#14101a');
  ctx.beginPath();
  ctx.moveTo(-4.8, -2);
  ctx.lineTo(4.8, -2);
  ctx.quadraticCurveTo(9.8 + skirtSway * 0.4, 5.5, 11.4 + skirtSway, 11.2);
  ctx.quadraticCurveTo(skirtSway * 0.5, 13.0, -11.4 + skirtSway, 11.2);
  ctx.quadraticCurveTo(-9.8 + skirtSway * 0.4, 5.5, -4.8, -2);
  ctx.closePath();
  strokeAndFill(ctx, skirtGrad, 1.45);
  // Subtle cel-shaded vertical dress folds
  ctx.strokeStyle = '#3a3245';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-2.2, 0);
  ctx.quadraticCurveTo(-4.5 + skirtSway * 0.5, 6, -5.8 + skirtSway * 0.85, 10.6);
  ctx.moveTo(2.4, 0);
  ctx.quadraticCurveTo(4.8 + skirtSway * 0.5, 6, 6.2 + skirtSway * 0.85, 10.6);
  ctx.stroke();
  // Delicate scalloped white gothic lace trim along bottom hem
  ctx.fillStyle = '#f0ebf8';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.85;
  for (let lx = -9.5; lx <= 9.5; lx += 3.2) {
    ctx.beginPath();
    ctx.arc(lx + skirtSway, 11.6, 1.55, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  // Fitted gothic bodice / corset waist
  ctx.beginPath();
  ctx.moveTo(-4.6, -15.2);
  ctx.lineTo(4.8, -15.2);
  ctx.quadraticCurveTo(5.6, -8.5, 4.6, -1.8);
  ctx.lineTo(-4.6, -1.8);
  ctx.quadraticCurveTo(-5.5, -8.5, -4.6, -15.2);
  ctx.closePath();
  strokeAndFill(ctx, '#1e1a24', 1.45);
  // Bodice highlight & delicate white lace neckline
  ctx.fillStyle = '#3a3245';
  ctx.beginPath();
  ctx.roundRect(-2.4, -13.6, 3.2, 9.2, 1.2);
  ctx.fill();
  ctx.strokeStyle = '#d8d0e8';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-3.2, -14.2);
  ctx.quadraticCurveTo(0.2, -11.8, 3.4, -14.2);
  ctx.stroke();
  // Velvet waist ribbon
  ctx.fillStyle = '#120e18';
  ctx.fillRect(-4.8, -3.4, 9.6, 2.0);
  // Neck + Dark Velvet Choker with Tiny Silver Heart Pendant
  drawRoundedCapsule(ctx, 0, -15.2, 0.2, -18.5, 2.0, '#fde2d4', 1.25);
  ctx.fillStyle = '#140f1c';
  ctx.fillRect(-2.5, -17.3, 5.2, 1.8);
  // Tiny gleaming silver heart/pendant on choker
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(1.2, -15.9, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0.8, -16.4, 0.7, 0.7);
  ctx.restore();
  // ── 5. HEAD & EXPRESSIVE ANIME/GAME FACE ──
  ctx.save();
  ctx.translate(headCenterX, headCenterY);
  ctx.rotate(torsoLean * 0.45);
  // Rounded pale face silhouette with soft cel-shaded jaw
  const faceGrad = ctx.createRadialGradient(1.5, -1.5, 1.5, 0, 0, 9.5);
  faceGrad.addColorStop(0, '#fff2eb');
  faceGrad.addColorStop(0.75, '#fde2d4');
  faceGrad.addColorStop(1, '#e8c1b0');
  ctx.beginPath();
  ctx.ellipse(0.4, 0.4, 7.6, 7.8, 0, 0, Math.PI * 2);
  strokeAndFill(ctx, faceGrad, 1.45);
  // Subtle rosy cheek blush
  ctx.fillStyle = 'rgba(244, 143, 177, 0.52)';
  ctx.beginPath();
  ctx.ellipse(-1.4, 2.6, 2.0, 1.1, 0, 0, Math.PI * 2);
  ctx.ellipse(4.8, 2.6, 1.5, 1.0, 0, 0, Math.PI * 2);
  ctx.fill();
  // Expressive Eyes & Cute Smile (or happy closed eyes during kiss)
  if (isKiss) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(2.4, 0.2, 2.1, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    // Cute puckered kiss lips
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(5.8, 3.8, 1.6, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Back eye (subtle 3/4 view)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(5.0, -0.2, 1.6, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.ellipse(5.3, -0.1, 1.15, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5.0, -0.8, 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Front expressive eye with winged eyeliner & twin white shine dots
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(1.2, -0.2, 2.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.ellipse(1.6, -0.1, 1.6, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle warm-plum iris glint
    ctx.fillStyle = '#4c356e';
    ctx.beginPath();
    ctx.arc(1.7, 0.5, 0.85, 0, Math.PI * 2);
    ctx.fill();
    // Crisp white shine dots
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.0, -1.0, 0.72, 0, Math.PI * 2);
    ctx.arc(2.2, 0.7, 0.35, 0, Math.PI * 2);
    ctx.fill();
    // Winged goth eyeliner lash
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-1.4, -1.6);
    ctx.quadraticCurveTo(1.2, -3.1, 3.6, -1.5);
    ctx.stroke();
    // Small cute smile
    ctx.strokeStyle = '#c92a4c';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(3.4, 3.4, 1.7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // ── 6. LUSH LAYERED GINGER-RED CROWN, CURVED BANGS & FRAMING LOCKS ──
  const crownGrad = ctx.createLinearGradient(-7, -11, 7, 2);
  crownGrad.addColorStop(0, '#e87a48');
  crownGrad.addColorStop(0.55, '#c84b2c');
  crownGrad.addColorStop(1, '#7d2518');
  ctx.beginPath();
  ctx.moveTo(-7.8, 1.2);
  ctx.bezierCurveTo(-9.5, -5.5, -4.5, -10.8, 1.6, -10.2);
  ctx.bezierCurveTo(6.8, -9.8, 9.2, -5.2, 8.2, -1.0);
  // Swept curved bangs across forehead
  ctx.quadraticCurveTo(5.6, -3.6, 3.5, -1.5);
  ctx.quadraticCurveTo(1.4, -4.2, -1.2, -1.6);
  ctx.quadraticCurveTo(-3.4, -3.2, -4.4, 1.4);
  ctx.closePath();
  strokeAndFill(ctx, crownGrad, 1.45);
  // Glossy ginger-orange highlight arc on crown
  ctx.strokeStyle = '#ffaa6e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0.5, -4.2, 4.8, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();
  // Soft side framing lock bouncing past cheek
  ctx.beginPath();
  ctx.moveTo(-6.2, -2.5);
  ctx.bezierCurveTo(-8.4, 2.5, -8.0 + hairTrailX * 0.25, 8.5, -4.6 + hairTrailX * 0.2, 12.2);
  ctx.bezierCurveTo(-2.8, 9.2, -3.0, 3.5, -3.8, -1.5);
  ctx.closePath();
  strokeAndFill(ctx, '#c84b2c', 1.25);
  ctx.restore();
  // ── 7. ARTICULATED FRONT ARM (puffed sleeve + fingerless glove) ──
  const frontArmAngle = isRun
    ? runStride * 0.78
    : isJump
      ? -0.6
      : isFall
        ? -1.05
        : isPower
          ? -1.45
          : isKiss
            ? -0.45
            : -0.1 + Math.sin(time * 2.2 + 0.5) * 0.04;
  drawPamArm(false, -3.4 + torsoLean * 4, frontArmAngle);
  ctx.restore();
}
// =========================================================================
// GABRIEL — BOYFRIEND (Noticeably taller ~68px & broader, 1.88m vs 1.60m!)
// Coordinate origin: (0, 0) is exact ground contact directly between his boots!
// =========================================================================
export function drawGabrielVector(
  ctx: CanvasRenderingContext2D,
  opts: GabrielDrawOptions,
) {
  const { centerX, groundY, facing, state, time, walkPhase } = opts;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(centerX, groundY);
  if (facing < 0) ctx.scale(-1, 1);
  const isWalk = state === 'walk';
  const isTrapped = state === 'trapped';
  const isPower = state === 'power';
  const isKiss = state === 'kiss';
  const breath = Math.sin(time * 2.6) * 0.8;
  const walkStride = isWalk ? Math.sin(walkPhase) : 0;
  const walkLift = isWalk ? Math.abs(Math.sin(walkPhase)) : 0;
  const torsoBob = isWalk ? -walkLift * 1.8 : breath;
  // Warms lean down toward shorter Pam during kiss!
  const torsoLean = isKiss ? 0.24 : isPower ? 0.08 : isWalk ? 0.06 : 0;
  const hairBreeze = Math.sin(time * 2.8) * 1.6 + (isWalk ? -2.2 : 0);
  const hipY = -26 + torsoBob;
  const shoulderY = -44.5 + torsoBob;
  const headCenterX = 0.8 + torsoLean * 16;
  const headCenterY = -55.8 + torsoBob + (isKiss ? 4.2 : 0);
  // ── 1. FLOWING SHOULDER-LENGTH DARK HAIR (back volume swaying naturally) ──
  const hairBackGrad = ctx.createLinearGradient(-12, -64, 4, -36);
  hairBackGrad.addColorStop(0, '#2a2433');
  hairBackGrad.addColorStop(0.5, '#1c1821');
  hairBackGrad.addColorStop(1, '#100d14');
  ctx.beginPath();
  ctx.moveTo(headCenterX - 4, headCenterY - 8);
  ctx.bezierCurveTo(
    headCenterX - 13 + hairBreeze * 0.4,
    headCenterY - 2,
    headCenterX - 14 + hairBreeze,
    headCenterY + 11,
    headCenterX - 9 + hairBreeze * 1.15,
    headCenterY + 19,
  );
  ctx.bezierCurveTo(
    headCenterX - 3 + hairBreeze * 0.6,
    headCenterY + 21,
    headCenterX + 4,
    headCenterY + 17,
    headCenterX + 6,
    headCenterY + 11,
  );
  ctx.closePath();
  strokeAndFill(ctx, hairBackGrad, 1.45);
  // Subtle cool highlight strand on back hair
  ctx.strokeStyle = '#363040';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(headCenterX - 7, headCenterY + 1);
  ctx.quadraticCurveTo(headCenterX - 10 + hairBreeze * 0.7, headCenterY + 9, headCenterX - 7 + hairBreeze, headCenterY + 16);
  ctx.stroke();
  // ── 2. ARTICULATED BACK ARM (tanner skin + stylized dark forearm tattoos!) ──
  const drawGabrielArm = (isBack: boolean, shoulderX: number, angle: number) => {
    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(angle);
    // Black t-shirt short sleeve
    ctx.beginPath();
    ctx.roundRect(-3.4, -1.5, 6.8, 7.2, 2.5);
    strokeAndFill(ctx, isBack ? '#121118' : '#191821', 1.35);
    // Muscular forearm (moreno/tanner skin #c6906d)
    const skinCol = isBack ? '#ab7655' : '#c6906d';
    drawRoundedCapsule(ctx, 0, 5.2, 0.5, 16.5, 2.25, skinCol, 1.35);
    // VISIBLE STYLIZED DARK TATTOO MARKINGS ON FOREARMS!
    ctx.strokeStyle = '#1b2638';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    // Stylized dark tattoo bands & angular geometric filigree
    ctx.moveTo(-1.8, 8.2);
    ctx.lineTo(2.1, 9.0);
    ctx.moveTo(-1.9, 10.6);
    ctx.lineTo(0.4, 12.2);
    ctx.lineTo(2.1, 10.5);
    ctx.moveTo(-1.6, 13.4);
    ctx.lineTo(1.9, 13.8);
    ctx.stroke();
    // Hand
    ctx.beginPath();
    ctx.arc(0.6, 17.6, 2.15, 0, Math.PI * 2);
    strokeAndFill(ctx, skinCol, 1.25);
    // Combined love-beam aura on front hand during finale!
    if (!isBack && isPower) {
      const aura = ctx.createRadialGradient(2, 18.5, 1, 2, 18.5, 9);
      aura.addColorStop(0, '#fff7c2');
      aura.addColorStop(0.5, 'rgba(255, 102, 178, 0.85)');
      aura.addColorStop(1, 'rgba(255, 102, 178, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(2, 18.5, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  const backArmAngle = isWalk
    ? -walkStride * 0.55
    : isTrapped
      ? -1.05
      : isPower
        ? -1.35
        : isKiss
          ? -0.35
          : 0.1;
  drawGabrielArm(true, 5.2 + torsoLean * 5, backArmAngle);
  // ── 3. ARTICULATED LEGS (DARK JEANS + STURDY DARK BOOTS FLUSH ON y = 0) ──
  const drawGabrielLeg = (isBack: boolean, hipX: number, footX: number, footY: number) => {
    const midX = (hipX + footX) * 0.5 + 1.2;
    const midY = (hipY + footY - 8) * 0.5;
    const jeanCol = isBack ? '#161a29' : '#1f2538';
    drawRoundedCapsule(ctx, hipX, hipY + 2, midX, midY, 3.15, jeanCol, 1.4);
    drawRoundedCapsule(ctx, midX, midY, footX, footY - 7.5, 2.75, jeanCol, 1.4);
    // Subtle denim knee highlight
    if (!isBack) {
      ctx.fillStyle = '#313a54';
      ctx.beginPath();
      ctx.ellipse(midX + 0.5, midY, 1.3, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sturdy dark boot grounded at footY
    ctx.save();
    ctx.translate(footX, footY);
    ctx.beginPath();
    ctx.moveTo(-3.2, -7.8);
    ctx.lineTo(3.0, -7.8);
    ctx.lineTo(3.5, -3.2);
    ctx.quadraticCurveTo(6.6, -3.0, 6.8, -1.0);
    ctx.lineTo(6.8, 0);
    ctx.lineTo(-3.6, 0);
    ctx.closePath();
    strokeAndFill(ctx, isBack ? '#100e14' : '#17151f', 1.4);
    ctx.fillStyle = '#2d283b';
    ctx.fillRect(-2.2, -6.8, 2.6, 4.2);
    ctx.restore();
  };
  if (isWalk) {
    const f1X = Math.sin(walkPhase) * 7.2;
    const f1Y = Math.min(0, -Math.cos(walkPhase) * 3.2);
    const f2X = Math.sin(walkPhase + Math.PI) * 7.2;
    const f2Y = Math.min(0, -Math.cos(walkPhase + Math.PI) * 3.2);
    drawGabrielLeg(true, -2.5, f2X, f2Y);
    drawGabrielLeg(false, 2.5, f1X, f1Y);
  } else {
    drawGabrielLeg(true, -3.2, -3.8, 0);
    drawGabrielLeg(false, 3.2, 3.8, 0);
  }
  // ── 4. BROADER TORSO: BLACK T-SHIRT UNDER OPEN DARK DENIM/LEATHER VEST ──
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);
  // Fitted black t-shirt base
  ctx.beginPath();
  ctx.moveTo(-7.2, -19.5);
  ctx.lineTo(7.4, -19.5);
  ctx.lineTo(6.2, 1.5);
  ctx.lineTo(-6.2, 1.5);
  ctx.closePath();
  strokeAndFill(ctx, '#16151c', 1.45);
  // Open dark denim/leather vest panels (#23232c with #3a3a4a lapels)
  // Left vest panel
  ctx.beginPath();
  ctx.moveTo(-7.4, -19.6);
  ctx.lineTo(-2.0, -19.6);
  ctx.lineTo(-1.4, 1.2);
  ctx.lineTo(-6.6, 1.2);
  ctx.closePath();
  strokeAndFill(ctx, '#23232c', 1.35);
  // Right vest panel
  ctx.beginPath();
  ctx.moveTo(2.4, -19.6);
  ctx.lineTo(7.6, -19.6);
  ctx.lineTo(6.6, 1.2);
  ctx.lineTo(2.2, 1.2);
  ctx.closePath();
  strokeAndFill(ctx, '#23232c', 1.35);
  // Vest collar lapels & subtle metallic buttons
  ctx.fillStyle = '#3b3b4d';
  ctx.fillRect(-6.2, -18.4, 3.0, 5.2);
  ctx.fillRect(3.4, -18.4, 3.0, 5.2);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(3.2, -11.5, 1.2, 1.2);
  ctx.fillRect(3.2, -6.5, 1.2, 1.2);
  // Neck (moreno skin)
  drawRoundedCapsule(ctx, 0, -19.5, 0.4, -23.5, 2.5, '#c6906d', 1.3);
  ctx.restore();
  // ── 5. HEAD, WARM CONFIDENT FACE & SHOULDER-LENGTH DARK HAIR ──
  ctx.save();
  ctx.translate(headCenterX, headCenterY);
  ctx.rotate(isKiss ? 0.28 : torsoLean * 0.4);
  // Slightly angular masculine jawline with warm moreno skin (#c6906d)
  const faceGrad = ctx.createRadialGradient(1.5, -1.5, 1.5, 0, 0, 10);
  faceGrad.addColorStop(0, '#dba480');
  faceGrad.addColorStop(0.7, '#c6906d');
  faceGrad.addColorStop(1, '#a36d4b');
  ctx.beginPath();
  ctx.ellipse(0.5, 0.6, 7.6, 8.2, 0, 0, Math.PI * 2);
  strokeAndFill(ctx, faceGrad, 1.45);
  // Defined dark eyebrows, expressive eyes & warm confident smile
  if (isKiss) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(2.8, 0.4, 2.1, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.strokeStyle = '#6e3d28';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(5.4, 4.2, 1.4, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else {
    // Defined dark eyebrows
    ctx.strokeStyle = '#1c1821';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(-0.4, -2.5);
    ctx.lineTo(3.4, -2.3);
    ctx.moveTo(4.6, -2.3);
    ctx.lineTo(6.8, -2.0);
    ctx.stroke();
    // Expressive dark eyes with white shine dots
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(1.6, -0.2, 1.8, 1.9, 0, 0, Math.PI * 2);
    ctx.ellipse(5.4, -0.2, 1.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.ellipse(1.9, -0.1, 1.25, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(5.6, -0.1, 1.0, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.4, -0.7, 0.55, 0, Math.PI * 2);
    ctx.arc(5.3, -0.7, 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Warm confident smile (or worried look when trapped in cage)
    ctx.strokeStyle = '#5c311e';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    if (isTrapped) {
      ctx.arc(3.8, 5.2, 1.7, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(3.6, 3.3, 2.2, 0.1 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();
  }
  // Layered shoulder-length dark hair framing face
  const topHairGrad = ctx.createLinearGradient(-7, -11, 7, 2);
  topHairGrad.addColorStop(0, '#363040');
  topHairGrad.addColorStop(0.5, '#1c1821');
  topHairGrad.addColorStop(1, '#100d14');
  ctx.beginPath();
  ctx.moveTo(-7.8, 1.5);
  ctx.bezierCurveTo(-9.2, -5.8, -4.4, -11.2, 1.8, -10.5);
  ctx.bezierCurveTo(7.0, -9.8, 9.2, -5.2, 8.2, -1.6);
  ctx.quadraticCurveTo(5.0, -4.5, 2.2, -2.6);
  ctx.quadraticCurveTo(-1.0, -5.0, -4.4, -0.6);
  ctx.closePath();
  strokeAndFill(ctx, topHairGrad, 1.45);
  // Flowing dark side lock past jaw down toward shoulder
  ctx.beginPath();
  ctx.moveTo(-6.2, -2.5);
  ctx.bezierCurveTo(-8.5, 3.0, -7.8 + hairBreeze * 0.3, 10.0, -4.8 + hairBreeze * 0.35, 14.5);
  ctx.bezierCurveTo(-3.0, 10.5, -3.2, 3.5, -4.0, -1.5);
  ctx.closePath();
  strokeAndFill(ctx, '#1c1821', 1.3);
  // Glossy dark-violet hair highlight
  ctx.strokeStyle = '#474054';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0.4, -4.5, 4.8, Math.PI * 1.15, Math.PI * 1.72);
  ctx.stroke();
  ctx.restore();
  // ── 6. ARTICULATED FRONT ARM (with visible dark forearm tattoos!) ──
  const frontArmAngle = isWalk
    ? walkStride * 0.58
    : isTrapped
      ? -0.85
      : isPower
        ? -1.42
        : isKiss
          ? -0.52
          : -0.08 + Math.sin(time * 2.2 + 0.4) * 0.03;
  drawGabrielArm(false, -5.2 + torsoLean * 5, frontArmAngle);
  ctx.restore();
}