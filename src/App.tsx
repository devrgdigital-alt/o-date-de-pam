import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  Map as MapIcon,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useFlowState } from './hooks/useFlowState';
import { STAGES, CANVAS_W, CANVAS_H } from './stages';
import { drawStageBackground, drawPlatform, drawGoalFlag } from './stageRenderer';
import {
  getEnemySprite,
  getHeartSprite,
  getBossSprite,
  getPortraitDataUrl,
  drawSpriteFlipped,
} from './pixelSprites';
import {
  drawPamVector,
  drawGabrielVector,
  type PamVectorState,
  type GabrielVectorState,
} from './characterRenderer';
import { sound } from './sound';
import { GothicTitleScreen } from './components/GothicTitleScreen';
import { IntroCutscene } from './components/IntroCutscene';
import { LoveLetterModal } from './components/LoveLetterModal';
import { StageSelectModal } from './components/StageSelectModal';
import { EndingOverlay } from './components/EndingOverlay';
import type {
  BossPhase,
  BossProjectile,
  EnemyState,
  FloatingText,
  GameProgress,
  HeartItem,
  InputState,
  Particle,
  Platform,
  PlayerProjectile,
  ScreenMode,
} from './types';
const DEFAULT_PROGRESS: GameProgress = {
  unlockedStage: 1,
  bestTotalHearts: 0,
  stageHearts: {},
  muted: false,
  hasCompleted: false,
};
function isValidProgress(raw: unknown): raw is GameProgress {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.unlockedStage === 'number' &&
    typeof obj.bestTotalHearts === 'number' &&
    typeof obj.muted === 'boolean' &&
    typeof obj.hasCompleted === 'boolean' &&
    typeof obj.stageHearts === 'object' &&
    obj.stageHearts !== null
  );
}
// Player physics constants (weighty, grounded Super Mario World feel)
const PLAYER_W = 26;
const PLAYER_H = 48;
const SPRITE_HER_W = 44; // Pam (1.60m)
const SPRITE_HER_H = 56;
const SPRITE_HIM_W = 52; // Boyfriend (1.88m - clearly taller & broader)
const SPRITE_HIM_H = 68;
const GRAVITY = 1180;
const MAX_FALL = 580;
const GROUND_ACCEL = 1480;
const AIR_ACCEL = 1080;
const TURN_SKID_MULT = 1.65;
const GROUND_FRICTION = 1520;
const AIR_FRICTION = 420;
const MAX_SPEED = 208;
const JUMP_VEL = -448;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER = 0.12;
const MAX_HP = 4;
const BOSS_MAX_HP = 8;
export function App() {
  const [progress, setProgress] = useFlowState<GameProgress>(
    'amor_trindade_progress.v1',
    DEFAULT_PROGRESS,
    isValidProgress,
  );
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [showMap, setShowMap] = useState<boolean>(false);
  const [showLetter, setShowLetter] = useState<boolean>(false);
  const [hudHp, setHudHp] = useState<number>(MAX_HP);
  const [hudHearts, setHudHearts] = useState<number>(0);
  const [runTotalHearts, setRunTotalHearts] = useState<number>(0);
  const [bossHudPhase, setBossHudPhase] = useState<BossPhase>('fight');
  const [bossHudHp, setBossHudHp] = useState<number>(BOSS_MAX_HP);
  // Virtual joystick visual knob state (bottom-left retro-glass joystick)
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState<boolean>(false);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    jump: false,
    jumpPressed: false,
    attack: false,
    attackPressed: false,
  });
  // Portraits cached once on mount
  const portraits = useMemo(() => {
    if (typeof document === 'undefined') return { her: '', him: '' };
    return {
      her: getPortraitDataUrl('her'),
      him: getPortraitDataUrl('him'),
    };
  }, []);
  useEffect(() => {
    sound.muted = progress.muted;
  }, [progress.muted]);
  const gameRef = useRef({
    time: 0,
    camX: 0,
    shakeTimer: 0,
    bannerTimer: 0,
    bannerText: '',
    // Player
    px: 48,
    py: 245,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    hp: MAX_HP,
    invulnTimer: 0,
    walkAnim: 0,
    runDustTimer: 0,
    attackCooldown: 0,
    safeX: 48,
    safeY: 245,
    // Entities
    platforms: [] as Platform[],
    enemies: [] as EnemyState[],
    hearts: [] as HeartItem[],
    particles: [] as Particle[],
    floatingTexts: [] as FloatingText[],
    playerProjectiles: [] as PlayerProjectile[],
    bossProjectiles: [] as BossProjectile[],
    stageHeartsCollected: 0,
    // Stage 10 Boss & Ending state
    bossPhase: 'fight' as BossPhase,
    bossX: 410,
    bossY: 82,
    bossVx: 96,
    bossHp: BOSS_MAX_HP,
    bossMaxHp: BOSS_MAX_HP,
    bossHurtTimer: 0,
    bossActionTimer: 1.35,
    bossState: 'hover' as 'hover' | 'telegraph-orb' | 'telegraph-swoop' | 'swoop' | 'recover',
    bossTargetX: 280,
    bfX: 552,
    bfY: 304 - SPRITE_HIM_H,
    phaseTimer: 0,
    beamProgress: 0,
  });
  const stage = STAGES[stageIndex] || STAGES[0];
  const spawnParticles = useCallback(
    (
      x: number,
      y: number,
      count: number,
      color: string,
      kind: Particle['kind'] = 'pixel',
      spread = 110,
    ) => {
      const g = gameRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 22 + Math.random() * spread;
        g.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (kind === 'heart' ? 40 : kind === 'dust' ? 28 : 20),
          size: kind === 'heart' ? 6 : kind === 'dust' ? 3 : 2 + Math.floor(Math.random() * 3),
          color,
          life: kind === 'dust' ? 0.25 + Math.random() * 0.2 : 0.45 + Math.random() * 0.45,
          maxLife: kind === 'dust' ? 0.45 : 0.9,
          kind,
        });
      }
    },
    [],
  );
  const loadStage = useCallback((idx: number, resetTotalHearts = false) => {
    const st = STAGES[idx] || STAGES[0];
    const g = gameRef.current;
    g.time = 0;
    g.camX = 0;
    g.shakeTimer = 0;
    g.bannerText = st.introBanner || st.title;
    g.bannerTimer = 3.0;
    g.px = st.spawnX;
    g.py = st.spawnY;
    g.vx = 0;
    g.vy = 0;
    g.facing = 1;
    g.grounded = false;
    g.coyoteTimer = 0;
    g.jumpBufferTimer = 0;
    g.hp = MAX_HP;
    g.invulnTimer = 0;
    g.walkAnim = 0;
    g.runDustTimer = 0;
    g.attackCooldown = 0;
    g.safeX = st.spawnX;
    g.safeY = st.spawnY;
    g.platforms = st.platforms.map((p) => ({
      ...p,
      baseX: p.baseX ?? p.x,
      baseY: p.baseY ?? p.y,
    }));
    g.enemies = st.enemies.map((e) => ({
      ...e,
      vx: e.speed,
      vy: 0,
      dir: 1,
      alive: true,
      stompTimer: 0,
      animTimer: Math.random() * 4,
      baseY: e.y,
    }));
    g.hearts = st.hearts.map((h, i) => ({
      id: `h_${st.id}_${i}`,
      x: h.x,
      y: h.y,
      collected: false,
      bobOffset: i * 0.65,
    }));
    g.particles = [];
    g.floatingTexts = [];
    g.playerProjectiles = [];
    g.bossProjectiles = [];
    g.stageHeartsCollected = 0;
    g.bossPhase = 'fight';
    g.bossX = 410;
    g.bossY = 82;
    g.bossVx = 96;
    g.bossHp = BOSS_MAX_HP;
    g.bossMaxHp = BOSS_MAX_HP;
    g.bossHurtTimer = 0;
    g.bossActionTimer = 1.35;
    g.bossState = 'hover';
    g.bossTargetX = 280;
    g.bfX = 552;
    g.bfY = 304 - SPRITE_HIM_H;
    g.phaseTimer = 0;
    g.beamProgress = 0;
    setStageIndex(idx);
    setHudHp(MAX_HP);
    setHudHearts(0);
    setBossHudPhase('fight');
    setBossHudHp(BOSS_MAX_HP);
    setShowLetter(false);
    setShowMap(false);
    if (resetTotalHearts) {
      setRunTotalHearts(0);
    }
    setScreen('playing');
  }, []);
  const handleReturnToTitle = useCallback(() => {
    setShowMap(false);
    setShowLetter(false);
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current = {
      left: false,
      right: false,
      jump: false,
      jumpPressed: false,
      attack: false,
      attackPressed: false,
    };
    setScreen('title');
  }, []);
  const handleContinueAfterLetter = useCallback(() => {
    const g = gameRef.current;
    setShowLetter(false);
    g.bossPhase = 'power-charge';
    g.phaseTimer = 0;
    g.bfX = 110;
    g.bfY = 304 - SPRITE_HIM_H;
    g.px = 162;
    g.py = 304 - PLAYER_H;
    g.vx = 0;
    g.vy = 0;
    g.facing = 1;
    g.bossX = 475;
    g.bossY = 148;
    g.bossProjectiles = [];
    g.playerProjectiles = [];
    setBossHudPhase('power-charge');
    sound.playPowerCharge();
  }, []);
  // Keyboard Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      const inp = inputRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inp.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inp.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (!inp.jump) inp.jumpPressed = true;
        inp.jump = true;
      }
      if (e.code === 'KeyZ' || e.code === 'KeyJ' || e.code === 'KeyX') {
        if (!inp.attack) inp.attackPressed = true;
        inp.attack = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inp.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inp.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') inp.jump = false;
      if (e.code === 'KeyZ' || e.code === 'KeyJ' || e.code === 'KeyX') inp.attack = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
  // Main 60FPS Game Loop
  useEffect(() => {
    if (screen === 'title' || screen === 'intro') return;
    let rafId = 0;
    let lastTs = performance.now();
    const finishStage = () => {
      const g = gameRef.current;
      sound.playStageClear();
      const st = STAGES[stageIndex];
      const collected = g.stageHeartsCollected;
      setRunTotalHearts((prev) => prev + collected);
      setProgress((prev) => {
        const nextUnlocked = Math.min(STAGES.length, Math.max(prev.unlockedStage, st.id + 1));
        const prevBest = prev.stageHearts[String(st.id)] || 0;
        const updatedStageHearts = {
          ...prev.stageHearts,
          [String(st.id)]: Math.max(prevBest, collected),
        };
        const totalBest = Object.values(updatedStageHearts).reduce((a, b) => a + b, 0);
        return {
          ...prev,
          unlockedStage: nextUnlocked,
          stageHearts: updatedStageHearts,
          bestTotalHearts: Math.max(prev.bestTotalHearts, totalBest),
        };
      });
      setScreen('stage-clear');
    };
    const damagePlayer = () => {
      const g = gameRef.current;
      if (g.invulnTimer > 0) return;
      g.hp -= 1;
      g.invulnTimer = 1.15;
      g.shakeTimer = 0.25;
      g.vy = -245;
      sound.playHurt();
      setHudHp(Math.max(0, g.hp));
      spawnParticles(g.px + PLAYER_W / 2, g.py + PLAYER_H / 2, 10, '#ff4d6d', 'pixel', 130);
      if (g.hp <= 0) {
        setScreen('game-over');
      }
    };
    const step = (ts: number) => {
      const dt = Math.min(0.035, (ts - lastTs) / 1000);
      lastTs = ts;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const g = gameRef.current;
      const inp = inputRef.current;
      const st = STAGES[stageIndex] || STAGES[0];
      g.time += dt;
      if (screen === 'playing' && !showMap && !showLetter) {
        if (g.shakeTimer > 0) g.shakeTimer = Math.max(0, g.shakeTimer - dt);
        if (g.bannerTimer > 0) g.bannerTimer = Math.max(0, g.bannerTimer - dt);
        if (g.invulnTimer > 0) g.invulnTimer = Math.max(0, g.invulnTimer - dt);
        if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - dt);
        // Moving platforms
        for (const p of g.platforms) {
          if (p.kind === 'moving' && p.baseX !== undefined && p.baseY !== undefined) {
            const prevX = p.x;
            const prevY = p.y;
            const wave = Math.sin(g.time * (p.moveSpeed || 1.6) + (p.movePhase || 0));
            if (p.moveAxis === 'x') {
              p.x = p.baseX + wave * (p.moveRange || 75);
            } else {
              p.y = p.baseY + wave * (p.moveRange || 55);
            }
            if (
              g.grounded &&
              g.px + PLAYER_W > prevX &&
              g.px < prevX + p.w &&
              Math.abs(g.py + PLAYER_H - prevY) < 6
            ) {
              g.px += p.x - prevX;
              g.py += p.y - prevY;
            }
          }
        }
        const isCutscene =
          st.isBossStage &&
          g.bossPhase !== 'fight' &&
          g.bossPhase !== 'cage-broken';
        // ================= WEIGHTY, GROUNDED PLAYER PHYSICS =================
        if (!isCutscene) {
          const baseAccel = g.grounded ? GROUND_ACCEL : AIR_ACCEL;
          if (inp.left) {
            const mult = g.vx > 20 ? TURN_SKID_MULT : 1;
            g.vx -= baseAccel * mult * dt;
            g.facing = -1;
          } else if (inp.right) {
            const mult = g.vx < -20 ? TURN_SKID_MULT : 1;
            g.vx += baseAccel * mult * dt;
            g.facing = 1;
          } else {
            const fric = (g.grounded ? GROUND_FRICTION : AIR_FRICTION) * dt;
            if (Math.abs(g.vx) <= fric) g.vx = 0;
            else g.vx -= Math.sign(g.vx) * fric;
          }
          g.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, g.vx));
          if (g.grounded) g.coyoteTimer = COYOTE_TIME;
          else g.coyoteTimer = Math.max(0, g.coyoteTimer - dt);
          if (inp.jumpPressed) {
            g.jumpBufferTimer = JUMP_BUFFER;
            inp.jumpPressed = false;
          } else {
            g.jumpBufferTimer = Math.max(0, g.jumpBufferTimer - dt);
          }
          if (g.jumpBufferTimer > 0 && g.coyoteTimer > 0) {
            g.vy = JUMP_VEL;
            g.grounded = false;
            g.coyoteTimer = 0;
            g.jumpBufferTimer = 0;
            sound.playJump();
            spawnParticles(g.px + PLAYER_W / 2, g.py + PLAYER_H, 5, '#e2e8f0', 'dust', 52);
            spawnParticles(g.px + PLAYER_W / 2, g.py + PLAYER_H - 2, 4, '#ff85b3', 'sparkle', 65);
            spawnParticles(g.px + PLAYER_W / 2, g.py + PLAYER_H - 2, 3, '#ffd166', 'sparkle', 58);
          }
          if (!inp.jump && g.vy < -165) {
            g.vy *= 0.84;
          }
          g.vy = Math.min(MAX_FALL, g.vy + GRAVITY * dt);
          g.px += g.vx * dt;
          if (g.px < 6) g.px = 6;
          if (g.px > st.width - PLAYER_W - 6) g.px = st.width - PLAYER_W - 6;
          const prevBottom = g.py + PLAYER_H;
          g.py += g.vy * dt;
          const wasGrounded = g.grounded;
          g.grounded = false;
          for (const p of g.platforms) {
            const overlapX = g.px + PLAYER_W - 4 > p.x && g.px + 4 < p.x + p.w;
            if (!overlapX) continue;
            if (g.vy >= 0 && prevBottom <= p.y + 10 && g.py + PLAYER_H >= p.y) {
              g.py = p.y - PLAYER_H;
              if (p.kind === 'bouncy') {
                g.vy = -(p.bouncePower || 595);
                g.grounded = false;
                sound.playBounce();
                spawnParticles(g.px + PLAYER_W / 2, p.y, 10, '#ffd166', 'sparkle', 120);
              } else {
                g.vy = 0;
                g.grounded = true;
                if (!wasGrounded) {
                  spawnParticles(g.px + PLAYER_W / 2, p.y, 6, '#cbd5e1', 'dust', 52);
                }
                if (p.kind === 'solid') {
                  g.safeX = Math.max(p.x + 8, Math.min(p.x + p.w - PLAYER_W - 8, g.px));
                  g.safeY = p.y - PLAYER_H - 4;
                }
              }
            }
          }
          // Smooth speed-coupled walk cycle + running boot dust & pink/gold sparkle trails
          if (g.grounded && Math.abs(g.vx) > 14) {
            const speedRatio = Math.abs(g.vx) / MAX_SPEED;
            g.walkAnim += dt * (7.5 + speedRatio * 5.5);
            g.runDustTimer -= dt;
            if (g.runDustTimer <= 0 && Math.abs(g.vx) > 85) {
              g.runDustTimer = 0.13;
              const heelX = g.facing > 0 ? g.px + 4 : g.px + PLAYER_W - 4;
              g.particles.push({
                x: heelX,
                y: g.py + PLAYER_H - 2,
                vx: -g.facing * (18 + Math.random() * 24),
                vy: -12 - Math.random() * 16,
                size: 3,
                color: '#cbd5e1',
                life: 0.24,
                maxLife: 0.28,
                kind: 'dust',
              });
              if (Math.abs(g.vx) > 125) {
                g.particles.push({
                  x: heelX - g.facing * 2,
                  y: g.py + PLAYER_H - 4 - Math.random() * 6,
                  vx: -g.facing * (22 + Math.random() * 26),
                  vy: -16 - Math.random() * 20,
                  size: 2,
                  color: Math.random() < 0.55 ? '#ff85b3' : '#ffd166',
                  life: 0.34,
                  maxLife: 0.38,
                  kind: 'sparkle',
                });
              }
            }
          } else {
            g.walkAnim = 0;
            g.runDustTimer = 0.05;
          }
          if (g.py > CANVAS_H + 40) {
            g.px = g.safeX;
            g.py = g.safeY;
            g.vx = 0;
            g.vy = 0;
            damagePlayer();
          }
          // Special Love Power attack (Stage 10 Boss Fight)
          if (inp.attackPressed) {
            inp.attackPressed = false;
            if (st.isBossStage && g.bossPhase === 'fight' && g.attackCooldown <= 0) {
              g.attackCooldown = 0.34;
              const dx = g.bossX + 46 - (g.px + PLAYER_W / 2);
              const dy = g.bossY + 46 - (g.py + 16);
              const len = Math.max(1, Math.hypot(dx, dy));
              g.playerProjectiles.push({
                x: g.px + PLAYER_W / 2,
                y: g.py + 18,
                vx: (dx / len) * 355,
                vy: (dy / len) * 355,
                life: 1.8,
              });
              g.facing = dx >= 0 ? 1 : -1;
              sound.playShoot();
              spawnParticles(g.px + PLAYER_W / 2, g.py + 18, 6, '#ff66b2', 'heart', 80);
            }
          }
          // Collect Hearts
          for (const h of g.hearts) {
            if (h.collected) continue;
            const dx = g.px + PLAYER_W / 2 - (h.x + 9);
            const dy = g.py + PLAYER_H / 2 - (h.y + 9);
            if (dx * dx + dy * dy < 24 * 24) {
              h.collected = true;
              g.stageHeartsCollected += 1;
              setHudHearts(g.stageHeartsCollected);
              sound.playHeart();
              spawnParticles(h.x + 9, h.y + 9, 8, '#ff4d8d', 'heart', 90);
              g.floatingTexts.push({
                x: h.x,
                y: h.y - 6,
                text: '+1 ♥',
                color: '#ff85b3',
                life: 0.7,
                maxLife: 0.7,
              });
            }
          }
          // Enemies
          for (const e of g.enemies) {
            if (!e.alive) {
              if (e.stompTimer > 0) e.stompTimer -= dt;
              continue;
            }
            e.animTimer += dt * 6;
            e.x += e.dir * e.speed * dt;
            if (e.x <= e.patrolMin) {
              e.x = e.patrolMin;
              e.dir = 1;
            } else if (e.x >= e.patrolMax) {
              e.x = e.patrolMax;
              e.dir = -1;
            }
            if (e.kind === 'alarm' || e.kind === 'cloud' || e.kind === 'ghost') {
              e.y = e.baseY + Math.sin(g.time * 3.4 + e.patrolMin) * 10;
            }
            const isGroundInsect = e.kind === 'cone' || e.kind === 'shadow';
            const ex1 = e.x - 1;
            const ey1 = isGroundInsect ? e.y + 3 : e.y + 1;
            const ew = 33;
            const eh = isGroundInsect ? 27 : 28;
            if (
              g.px + PLAYER_W - 4 > ex1 &&
              g.px + 4 < ex1 + ew &&
              g.py + PLAYER_H > ey1 &&
              g.py + 4 < ey1 + eh
            ) {
              if (g.vy > 0 && g.py + PLAYER_H - g.vy * dt <= ey1 + 14) {
                e.alive = false;
                e.stompTimer = 0.28;
                g.vy = -345;
                sound.playStomp();
                spawnParticles(ex1 + ew / 2, ey1 + eh / 2, 10, '#ffd166', 'sparkle', 110);
              } else {
                damagePlayer();
              }
            }
          }
          // Stage Goal
          if (!st.isBossStage) {
            if (
              Math.abs(g.px + PLAYER_W / 2 - st.goalX) < 30 &&
              Math.abs(g.py + PLAYER_H - (st.goalY + 60)) < 62
            ) {
              finishStage();
            }
          }
        }
        // ================= STAGE 10 BOSS LOGIC & CUTSCENES =================
        if (st.isBossStage) {
          if (g.bossHurtTimer > 0) g.bossHurtTimer = Math.max(0, g.bossHurtTimer - dt);
          const isEnraged = g.bossHp <= 4;
          for (let i = g.playerProjectiles.length - 1; i >= 0; i--) {
            const proj = g.playerProjectiles[i];
            proj.x += proj.vx * dt;
            proj.y += proj.vy * dt;
            proj.life -= dt;
            if (
              g.bossPhase === 'fight' &&
              proj.x > g.bossX + 8 &&
              proj.x < g.bossX + 84 &&
              proj.y > g.bossY + 8 &&
              proj.y < g.bossY + 84
            ) {
              g.playerProjectiles.splice(i, 1);
              g.bossHp = Math.max(0, g.bossHp - 1);
              g.bossHurtTimer = 0.3;
              g.shakeTimer = 0.2;
              setBossHudHp(g.bossHp);
              sound.playBossHit();
              spawnParticles(proj.x, proj.y, 14, '#ff66b2', 'heart', 150);
              g.floatingTexts.push({
                x: g.bossX + 32,
                y: g.bossY,
                text: 'AMOR!',
                color: '#ffd166',
                life: 0.75,
                maxLife: 0.75,
              });
              if (g.bossHp <= 0) {
                g.bossPhase = 'cage-broken';
                setBossHudPhase('cage-broken');
                g.bossProjectiles = [];
                g.bossX = 445;
                g.bossY = 82;
                g.shakeTimer = 0.45;
                g.bannerText = 'A JAULA QUEBROU! VÁ ATÉ ELE!';
                g.bannerTimer = 5;
                sound.playCageBreak();
                spawnParticles(g.bfX + 26, g.bfY + 34, 28, '#67e8f9', 'sparkle', 175);
                spawnParticles(g.bfX + 26, g.bfY + 34, 16, '#ff66b2', 'heart', 145);
              }
              continue;
            }
            if (proj.life <= 0 || proj.x < 0 || proj.x > CANVAS_W || proj.y < 0 || proj.y > CANVAS_H) {
              g.playerProjectiles.splice(i, 1);
            }
          }
          if (g.bossPhase === 'fight') {
            g.bossActionTimer -= dt;
            const speedMult = isEnraged ? 1.32 : 1.0;
            if (g.bossState === 'hover') {
              g.bossX += g.bossVx * speedMult * dt;
              g.bossY = 74 + Math.sin(g.time * (isEnraged ? 3.5 : 2.6)) * 16;
              if (g.bossX < 150) g.bossVx = Math.abs(g.bossVx);
              if (g.bossX > 440) g.bossVx = -Math.abs(g.bossVx);
              if (g.bossActionTimer <= 0) {
                if (Math.random() < 0.58) {
                  g.bossState = 'telegraph-orb';
                  g.bossActionTimer = isEnraged ? 0.48 : 0.58;
                } else {
                  g.bossState = 'telegraph-swoop';
                  g.bossTargetX = Math.max(70, Math.min(435, g.px - 22));
                  g.bossActionTimer = isEnraged ? 0.58 : 0.68;
                }
              }
            } else if (g.bossState === 'telegraph-orb') {
              if (Math.random() < 0.5) {
                spawnParticles(g.bossX + 46, g.bossY + 52, 1, '#ff2e63', 'sparkle', 55);
              }
              if (g.bossActionTimer <= 0) {
                const cx = g.bossX + 46;
                const cy = g.bossY + 52;
                const baseAngle = Math.atan2(g.py + 20 - cy, g.px + 13 - cx);
                const fan = isEnraged ? [-0.36, -0.12, 0.12, 0.36] : [-0.28, 0, 0.28];
                const projSpeed = isEnraged ? 205 : 180;
                fan.forEach((offset) => {
                  g.bossProjectiles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(baseAngle + offset) * projSpeed,
                    vy: Math.sin(baseAngle + offset) * projSpeed,
                    radius: 8,
                    color: '#c084fc',
                    life: 3.5,
                  });
                });
                g.bossState = 'hover';
                g.bossActionTimer = isEnraged ? 1.45 : 1.75;
              }
            } else if (g.bossState === 'telegraph-swoop') {
              g.bossX += (g.bossTargetX - g.bossX) * dt * 5;
              if (g.bossActionTimer <= 0) {
                g.bossState = 'swoop';
                g.bossActionTimer = 0.5;
              }
            } else if (g.bossState === 'swoop') {
              g.bossY += (210 - g.bossY) * dt * 8.5;
              if (g.bossActionTimer <= 0) {
                g.bossState = 'recover';
                g.bossActionTimer = isEnraged ? 0.65 : 0.8;
              }
            } else if (g.bossState === 'recover') {
              g.bossY += (74 - g.bossY) * dt * 3.5;
              if (g.bossActionTimer <= 0) {
                g.bossState = 'hover';
                g.bossActionTimer = isEnraged ? 1.25 : 1.5;
              }
            }
            if (
              g.px + PLAYER_W > g.bossX + 14 &&
              g.px < g.bossX + 78 &&
              g.py + PLAYER_H > g.bossY + 14 &&
              g.py < g.bossY + 80
            ) {
              if (g.vy > 0 && g.py + PLAYER_H - g.vy * dt <= g.bossY + 34) {
                g.vy = -385;
                if (g.bossHurtTimer <= 0) {
                  g.bossHp = Math.max(0, g.bossHp - 1);
                  g.bossHurtTimer = 0.45;
                  g.shakeTimer = 0.25;
                  setBossHudHp(g.bossHp);
                  sound.playBossHit();
                  spawnParticles(g.bossX + 46, g.bossY + 24, 14, '#ffd166', 'sparkle', 140);
                  if (g.bossHp <= 0) {
                    g.bossPhase = 'cage-broken';
                    setBossHudPhase('cage-broken');
                    g.bossProjectiles = [];
                    g.bannerText = 'A JAULA QUEBROU! VÁ ATÉ ELE!';
                    g.bannerTimer = 5;
                    sound.playCageBreak();
                    spawnParticles(g.bfX + 26, g.bfY + 34, 28, '#67e8f9', 'sparkle', 175);
                  }
                }
              } else {
                damagePlayer();
              }
            }
            for (let i = g.bossProjectiles.length - 1; i >= 0; i--) {
              const bp = g.bossProjectiles[i];
              bp.x += bp.vx * dt;
              bp.y += bp.vy * dt;
              bp.life -= dt;
              const dx = g.px + PLAYER_W / 2 - bp.x;
              const dy = g.py + PLAYER_H / 2 - bp.y;
              if (dx * dx + dy * dy < (bp.radius + 11) * (bp.radius + 11)) {
                g.bossProjectiles.splice(i, 1);
                damagePlayer();
                continue;
              }
              if (bp.life <= 0 || bp.x < -20 || bp.x > CANVAS_W + 20 || bp.y > CANVAS_H + 20) {
                g.bossProjectiles.splice(i, 1);
              }
            }
          } else if (g.bossPhase === 'cage-broken') {
            g.bossY = 74 + Math.sin(g.time * 4) * 6;
            const dist = Math.hypot(g.px + PLAYER_W / 2 - (g.bfX + 26), g.py + PLAYER_H / 2 - (g.bfY + 34));
            if (dist < 64) {
              g.bossPhase = 'letter';
              setBossHudPhase('letter');
              setShowLetter(true);
              sound.playStageClear();
            }
          } else if (g.bossPhase === 'power-charge') {
            g.phaseTimer += dt;
            g.shakeTimer = 0.08;
            if (Math.random() < 0.65) {
              spawnParticles(
                160 + (Math.random() - 0.5) * 40,
                272 + (Math.random() - 0.5) * 30,
                1,
                Math.random() < 0.5 ? '#ff66b2' : '#ffd166',
                'sparkle',
                65,
              );
            }
            if (g.phaseTimer >= 1.5) {
              g.bossPhase = 'beam-ready';
              g.phaseTimer = 0;
              setBossHudPhase('beam-ready');
            }
          } else if (g.bossPhase === 'beam-ready') {
            g.phaseTimer += dt;
            if (Math.random() < 0.7) {
              spawnParticles(172, 270, 1, '#ffd166', 'heart', 90);
            }
            if (inp.attackPressed || inp.jumpPressed || g.phaseTimer >= 1.6) {
              inp.attackPressed = false;
              inp.jumpPressed = false;
              g.bossPhase = 'beam-firing';
              g.phaseTimer = 0;
              g.beamProgress = 0;
              setBossHudPhase('beam-firing');
              sound.playBeamFire();
            }
          } else if (g.bossPhase === 'beam-firing') {
            g.phaseTimer += dt;
            g.beamProgress = Math.min(1, g.phaseTimer / 0.45);
            g.shakeTimer = 0.12;
            if (g.beamProgress > 0.7 && Math.random() < 0.85) {
              spawnParticles(
                g.bossX + 46 + (Math.random() - 0.5) * 50,
                g.bossY + 46 + (Math.random() - 0.5) * 50,
                2,
                Math.random() < 0.5 ? '#ff4d8d' : '#ffd166',
                'sparkle',
                160,
              );
            }
            if (g.phaseTimer >= 1.85) {
              g.bossPhase = 'boss-exploding';
              g.phaseTimer = 0;
              setBossHudPhase('boss-exploding');
              g.shakeTimer = 0.6;
              sound.playBossDefeat();
              spawnParticles(g.bossX + 46, g.bossY + 46, 48, '#ffd166', 'sparkle', 230);
              spawnParticles(g.bossX + 46, g.bossY + 46, 36, '#ff4d8d', 'heart', 200);
            }
          } else if (g.bossPhase === 'boss-exploding') {
            g.phaseTimer += dt;
            if (g.phaseTimer < 1.2 && Math.random() < 0.55) {
              spawnParticles(
                g.bossX + 46 + (Math.random() - 0.5) * 70,
                g.bossY + 46 + (Math.random() - 0.5) * 70,
                4,
                Math.random() < 0.5 ? '#ff66b2' : '#fff3b0',
                'heart',
                160,
              );
            }
            if (g.phaseTimer >= 1.8) {
              g.bossPhase = 'ending-walk';
              g.phaseTimer = 0;
              g.px = 200;
              g.py = 304 - PLAYER_H;
              g.facing = 1;
              g.bfX = 395;
              g.bfY = 304 - SPRITE_HIM_H;
              setBossHudPhase('ending-walk');
            }
          } else if (g.bossPhase === 'ending-walk') {
            g.phaseTimer += dt;
            g.walkAnim += dt * 7;
            if (g.px < 274) g.px += 52 * dt;
            if (g.bfX > 312) g.bfX -= 52 * dt;
            if (g.px >= 274 && g.bfX <= 312) {
              g.bossPhase = 'ending-kiss';
              g.phaseTimer = 0;
              setBossHudPhase('ending-kiss');
              sound.playKiss();
              spawnParticles(312, 248, 28, '#ff2e63', 'heart', 140);
              spawnParticles(312, 248, 18, '#ffd166', 'sparkle', 130);
            }
          } else if (g.bossPhase === 'ending-kiss') {
            g.phaseTimer += dt;
            if (Math.random() < 0.25) {
              spawnParticles(
                310 + (Math.random() - 0.5) * 34,
                244,
                1,
                Math.random() < 0.5 ? '#ff2e63' : '#ff85b3',
                'heart',
                75,
              );
            }
            if (g.phaseTimer >= 2.8) {
              g.bossPhase = 'ending-done';
              setBossHudPhase('ending-done');
              const finalHearts = g.stageHeartsCollected;
              setRunTotalHearts((prev) => prev + finalHearts);
              setProgress((prev) => {
                const updatedStageHearts = {
                  ...prev.stageHearts,
                  '10': Math.max(prev.stageHearts['10'] || 0, finalHearts),
                };
                const totalBest = Object.values(updatedStageHearts).reduce((a, b) => a + b, 0);
                return {
                  ...prev,
                  unlockedStage: 10,
                  hasCompleted: true,
                  stageHearts: updatedStageHearts,
                  bestTotalHearts: Math.max(prev.bestTotalHearts, totalBest),
                };
              });
              setScreen('ending');
            }
          }
        }
        // Smooth camera follow
        const targetCamX = Math.max(
          0,
          Math.min(st.width - CANVAS_W, g.px - CANVAS_W * 0.36),
        );
        g.camX += (targetCamX - g.camX) * Math.min(1, dt * 8);
        // Update particles
        for (let i = g.particles.length - 1; i >= 0; i--) {
          const pt = g.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          if (pt.kind === 'pixel') pt.vy += 260 * dt;
          else if (pt.kind === 'heart') pt.vy -= 18 * dt;
          pt.life -= dt;
          if (pt.life <= 0) g.particles.splice(i, 1);
        }
        // Update floating texts
        for (let i = g.floatingTexts.length - 1; i >= 0; i--) {
          const ft = g.floatingTexts[i];
          ft.y -= 28 * dt;
          ft.life -= dt;
          if (ft.life <= 0) g.floatingTexts.splice(i, 1);
        }
      }
      // ================= CLEAN 16-BIT RENDERING (ZERO HITBOXES, 2x HI-RES PIXEL ART) =================
      if (ctx) {
        ctx.save();
        ctx.scale(2, 2);
        ctx.imageSmoothingEnabled = false;
        if (g.shakeTimer > 0) {
          const mag = 4;
          ctx.translate(
            Math.round((Math.random() - 0.5) * mag * 2),
            Math.round((Math.random() - 0.5) * mag * 2),
          );
        }
        // 1. Background
        drawStageBackground(ctx, st, g.camX, g.time);
        // 2. Platforms
        for (const p of g.platforms) {
          drawPlatform(ctx, p, g.camX, g.time);
        }
        // 3. Goal Flag (Stages 1-9)
        if (!st.isBossStage) {
          drawGoalFlag(ctx, st.goalX, st.goalY, g.camX, g.time);
        }
        // 4. Collectible Hearts (with soft glowing radial aura & gentle bobbing)
        const heartFrame = Math.floor(g.time * 4) % 2;
        const heartSprite = getHeartSprite(heartFrame);
        for (const h of g.hearts) {
          if (h.collected) continue;
          const hx = Math.round(h.x - g.camX);
          if (hx < -28 || hx > CANVAS_W + 28) continue;
          const hy = Math.round(h.y + Math.sin(g.time * 3.8 + h.bobOffset) * 4.5);
          const auraPulse = 0.8 + Math.sin(g.time * 5 + h.bobOffset) * 0.2;
          const hGrad = ctx.createRadialGradient(hx + 9, hy + 8, 2, hx + 9, hy + 8, 16);
          hGrad.addColorStop(0, `rgba(255, 77, 141, ${0.42 * auraPulse})`);
          hGrad.addColorStop(0.55, `rgba(255, 209, 102, ${0.18 * auraPulse})`);
          hGrad.addColorStop(1, 'rgba(255, 77, 141, 0)');
          ctx.fillStyle = hGrad;
          ctx.beginPath();
          ctx.arc(hx + 9, hy + 8, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(heartSprite, hx, hy, 18, 16);
        }
        // 5. Enemies (larger stylized 16-bit cockroaches, ants, bees & mosquitoes!)
        let groundInsectIdx = 0;
        for (const e of g.enemies) {
          const isGroundInsect = e.kind === 'cone' || e.kind === 'shadow';
          const renderKind = isGroundInsect
            ? (groundInsectIdx++ % 2 === 0 ? 'cone' : 'shadow')
            : e.kind;
          if (!e.alive && e.stompTimer <= 0) continue;
          const ex = Math.round(e.x - g.camX);
          if (ex < -56 || ex > CANVAS_W + 56) continue;
          const sprite = getEnemySprite(renderKind, Math.floor(e.animTimer));
          const walkBounce = e.alive && isGroundInsect ? Math.abs(Math.sin(e.animTimer * Math.PI)) * 1.4 : 0;
          if (e.alive && isGroundInsect) {
            ctx.fillStyle = 'rgba(10, 6, 20, 0.56)';
            ctx.beginPath();
            ctx.ellipse(ex + 15, Math.round(e.y + 30), 16, 3.6, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (e.alive && !isGroundInsect) {
            // Subtle drop shadow directly beneath flying insects for crisp contrast against twilight sky
            ctx.fillStyle = 'rgba(10, 6, 20, 0.34)';
            ctx.beginPath();
            ctx.ellipse(ex + 15, Math.round(e.y + 32), 13, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (!e.alive) {
            if (isGroundInsect) {
              drawSpriteFlipped(ctx, sprite, ex - 4, e.y + 18, 39, 12, e.dir < 0);
            } else {
              drawSpriteFlipped(ctx, sprite, ex - 4, e.y + 13, 39, 13, e.dir < 0);
            }
          } else if (isGroundInsect) {
            drawSpriteFlipped(ctx, sprite, ex - 4, e.y - walkBounce, 39, 30, e.dir < 0);
          } else {
            drawSpriteFlipped(ctx, sprite, ex - 4, e.y - 2, 39, 33, e.dir < 0);
          }
        }
        // 6. Stage 10 Boyfriend, Cage, Boss & Beam
        if (st.isBossStage) {
          // Grounded contact shadow beneath Boyfriend
          ctx.fillStyle = 'rgba(8, 4, 16, 0.48)';
          ctx.beginPath();
          ctx.ellipse(Math.round(g.bfX + SPRITE_HIM_W / 2), 305, 16, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          let bfState: GabrielVectorState = 'idle';
          let bfFacing: 1 | -1 = -1;
          if (g.bossPhase === 'fight') {
            bfState = 'trapped';
            bfFacing = -1;
          } else if (g.bossPhase === 'cage-broken' || g.bossPhase === 'letter') {
            bfState = 'idle';
            bfFacing = -1;
          } else if (
            g.bossPhase === 'power-charge' ||
            g.bossPhase === 'beam-ready' ||
            g.bossPhase === 'beam-firing' ||
            g.bossPhase === 'boss-exploding'
          ) {
            bfState = 'power';
            bfFacing = 1;
          } else if (g.bossPhase === 'ending-walk') {
            bfState = 'walk';
            bfFacing = -1;
          } else if (g.bossPhase === 'ending-kiss' || g.bossPhase === 'ending-done') {
            bfState = 'kiss';
            bfFacing = -1;
          }
          drawGabrielVector(ctx, {
            centerX: g.bfX + SPRITE_HIM_W / 2,
            groundY: g.bfY + SPRITE_HIM_H + 1,
            facing: bfFacing,
            state: bfState,
            time: g.time,
            walkPhase: g.walkAnim * 1.4,
          });
          if (g.bossPhase === 'fight') {
            const cx = g.bfX - 8;
            const cy = g.bfY - 8;
            const cw = SPRITE_HIM_W + 16;
            const ch = SPRITE_HIM_H + 10;
            const pulse = 0.55 + Math.sin(g.time * 6) * 0.25;
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(cx + 4, cy, cw - 8, 4);
            ctx.fillRect(cx + 4, cy + ch - 4, cw - 8, 4);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(cx + 10, cy + 1, cw - 20, 2);
            ctx.fillStyle = `rgba(125, 211, 252, ${pulse})`;
            for (let bx = cx + 8; bx <= cx + cw - 10; bx += 13) {
              ctx.fillRect(bx, cy + 4, 3, ch - 8);
            }
          }
          if (g.bossPhase === 'cage-broken') {
            const bounce = Math.round(Math.sin(g.time * 6) * 5);
            ctx.drawImage(heartSprite, g.bfX + 17, g.bfY - 26 + bounce, 18, 16);
          }
          if (
            g.bossPhase === 'fight' ||
            g.bossPhase === 'cage-broken' ||
            g.bossPhase === 'letter' ||
            g.bossPhase === 'power-charge' ||
            g.bossPhase === 'beam-ready' ||
            g.bossPhase === 'beam-firing'
          ) {
            if (g.bossState === 'telegraph-swoop' && g.bossPhase === 'fight') {
              ctx.fillStyle = '#ff2e63';
              for (let sx = 12; sx < 78; sx += 14) {
                const lift = Math.floor(g.time * 16 + sx) % 4;
                ctx.fillRect(Math.round(g.bossTargetX + sx), 298 - lift, 6, 3);
              }
            }
            const bossSprite = getBossSprite(Math.floor(g.time * 4));
            const flash = g.bossHurtTimer > 0 && Math.floor(g.time * 24) % 2 === 0;
            if (!flash) {
              ctx.drawImage(bossSprite, Math.round(g.bossX), Math.round(g.bossY), 92, 92);
            }
          }
          if (g.bossPhase === 'power-charge' || g.bossPhase === 'beam-ready') {
            const r = 16 + Math.sin(g.time * 14) * 4 + (g.bossPhase === 'beam-ready' ? 7 : 0);
            ctx.fillStyle = 'rgba(255, 102, 178, 0.38)';
            ctx.beginPath();
            ctx.arc(166, 266, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffd166';
            ctx.beginPath();
            ctx.arc(166, 266, r * 0.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(166, 266, r * 0.28, 0, Math.PI * 2);
            ctx.fill();
          }
          if (g.bossPhase === 'beam-firing') {
            const startX = 186;
            const startY = 264;
            const endX = startX + (g.bossX + 46 - startX) * g.beamProgress;
            const endY = startY + (g.bossY + 46 - startY) * g.beamProgress;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = 'rgba(255, 46, 136, 0.45)';
            ctx.lineWidth = 42 + Math.sin(g.time * 35) * 6;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
            ctx.strokeStyle = '#ff66b2';
            ctx.lineWidth = 26;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
            ctx.strokeStyle = '#ffd166';
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
            ctx.restore();
          }
          for (const bp of g.bossProjectiles) {
            ctx.fillStyle = '#a855f7';
            ctx.beginPath();
            ctx.arc(Math.round(bp.x), Math.round(bp.y), 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ff2e63';
            ctx.beginPath();
            ctx.arc(Math.round(bp.x), Math.round(bp.y), 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(bp.x - 1), Math.round(bp.y - 1), 2, 2);
          }
          for (const proj of g.playerProjectiles) {
            ctx.drawImage(heartSprite, Math.round(proj.x - 9), Math.round(proj.y - 8), 18, 16);
          }
        }
        // 7. Grounded Contact Shadow Directly Beneath Pam's Boots (softens when jumping!)
        const feetCenterX = g.px + PLAYER_W / 2;
        const feetY = g.py + PLAYER_H;
        let shadowGroundY: number | null = null;
        for (const p of g.platforms) {
          if (feetCenterX >= p.x + 2 && feetCenterX <= p.x + p.w - 2 && p.y >= feetY - 4) {
            if (shadowGroundY === null || p.y < shadowGroundY) {
              shadowGroundY = p.y;
            }
          }
        }
        if (shadowGroundY !== null) {
          const dist = Math.max(0, shadowGroundY - feetY);
          const factor = Math.max(0, 1 - dist / 140);
          if (factor > 0.08) {
            ctx.fillStyle = `rgba(8, 4, 16, ${0.5 * factor})`;
            ctx.beginPath();
            ctx.ellipse(
              Math.round(feetCenterX - g.camX),
              Math.round(shadowGroundY + 1),
              Math.round(13 * (0.55 + 0.45 * factor)),
              Math.round(3.5 * (0.6 + 0.4 * factor)),
              0,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
        }
        // 8. Pam Stylized Vector Character (firmly grounded boots on exact floor/platform surface!)
        const blink = g.invulnTimer > 0 && Math.floor(g.time * 18) % 2 === 0;
        if (!blink) {
          let pamState: PamVectorState = 'idle';
          if (
            st.isBossStage &&
            (g.bossPhase === 'power-charge' ||
              g.bossPhase === 'beam-ready' ||
              g.bossPhase === 'beam-firing' ||
              g.bossPhase === 'boss-exploding')
          ) {
            pamState = 'power';
          } else if (st.isBossStage && (g.bossPhase === 'ending-kiss' || g.bossPhase === 'ending-done')) {
            pamState = 'kiss';
          } else if (st.isBossStage && g.bossPhase === 'ending-walk') {
            pamState = 'run';
          } else if (!g.grounded) {
            pamState = g.vy < 0 ? 'jump' : 'fall';
          } else if (Math.abs(g.vx) > 14) {
            pamState = 'run';
          } else {
            pamState = 'idle';
          }
          drawPamVector(ctx, {
            centerX: g.px - g.camX + PLAYER_W / 2,
            groundY: g.py + PLAYER_H + 1,
            facing: g.facing < 0 ? -1 : 1,
            state: pamState,
            time: g.time,
            runPhase: g.walkAnim * 1.55,
            vx: g.vx,
            vy: g.vy,
          });
        }
        // 9. Particles
        for (const pt of g.particles) {
          const px = Math.round(pt.x - g.camX);
          const py = Math.round(pt.y);
          ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
          if (pt.kind === 'heart') {
            ctx.fillStyle = pt.color;
            ctx.fillRect(px, py, 6, 4);
            ctx.fillRect(px + 1, py + 4, 4, 2);
            ctx.fillRect(px + 1, py - 1, 2, 1);
            ctx.fillRect(px + 3, py - 1, 2, 1);
          } else {
            ctx.fillStyle = pt.color;
            ctx.fillRect(px, py, pt.size, pt.size);
          }
        }
        ctx.globalAlpha = 1;
        // 10. Floating Texts
        ctx.font = 'bold 11px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        for (const ft of g.floatingTexts) {
          ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
          ctx.fillStyle = '#09040f';
          ctx.fillText(ft.text, Math.round(ft.x - g.camX) + 1, Math.round(ft.y) + 1);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, Math.round(ft.x - g.camX), Math.round(ft.y));
        }
        ctx.globalAlpha = 1;
        // 11. Stage Intro Banner on Canvas
        if (g.bannerTimer > 0 && screen === 'playing') {
          ctx.fillStyle = 'rgba(15, 9, 28, 0.84)';
          ctx.fillRect(36, CANVAS_H - 42, CANVAS_W - 72, 28);
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 2;
          ctx.strokeRect(36, CANVAS_H - 42, CANVAS_W - 72, 28);
          ctx.fillStyle = '#fff5e4';
          ctx.font = '15px "VT323", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(g.bannerText, CANVAS_W / 2, CANVAS_H - 23);
        }
        // Combined Beam Prompt
        if (st.isBossStage && g.bossPhase === 'beam-ready' && screen === 'playing') {
          ctx.fillStyle = 'rgba(36, 12, 48, 0.9)';
          ctx.fillRect(110, 32, CANVAS_W - 220, 34);
          ctx.strokeStyle = '#ff66b2';
          ctx.lineWidth = 2;
          ctx.strokeRect(110, 32, CANVAS_W - 220, 34);
          ctx.fillStyle = '#ffd166';
          ctx.font = '10px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('PODER COMBINADO! Z / J', CANVAS_W / 2, 54);
        }
        ctx.restore();
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [screen, stageIndex, showMap, showLetter, setProgress, spawnParticles]);
  // Smooth Circular Virtual Joystick Pointer Handlers (Bottom-Left)
  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const maxRadius = rect.width * 0.34;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: kx, y: ky });
    const deadzone = 10;
    inputRef.current.left = dx < -deadzone;
    inputRef.current.right = dx > deadzone;
  };
  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    joyPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setJoyActive(true);
    updateJoystickFromClient(e.clientX, e.clientY);
  };
  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromClient(e.clientX, e.clientY);
  };
  const handleJoyPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    joyPointerIdRef.current = null;
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.left = false;
    inputRef.current.right = false;
  };
  const bindActionControl = (key: 'jump' | 'attack') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      const inp = inputRef.current;
      if (key === 'jump' && !inp.jump) inp.jumpPressed = true;
      if (key === 'attack' && !inp.attack) inp.attackPressed = true;
      inp[key] = true;
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      inputRef.current[key] = false;
    },
    onPointerLeave: () => {
      inputRef.current[key] = false;
    },
    onPointerCancel: () => {
      inputRef.current[key] = false;
    },
  });
  const totalCollectedAcrossStory =
    Object.values(progress.stageHearts).reduce((a, b) => a + b, 0) || runTotalHearts;
  const formattedStageLabel = `FASE ${stage.id}: ${stage.title.replace(/^Fase \d+ – /, '')}`;
  const isPowerAvailable = stage.isBossStage && (bossHudPhase === 'fight' || bossHudPhase === 'beam-ready');
  return (
    <div className="h-full w-full bg-[#070510] text-white flex flex-col overflow-hidden select-none">
      {/* Pixel art fonts */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap"
      />
      {/* 1. CLEAN GOTHIC TITLE SCREEN */}
      {screen === 'title' && (
        <GothicTitleScreen
          muted={progress.muted}
          onToggleMute={() =>
            setProgress((prev) => ({ ...prev, muted: !prev.muted }))
          }
          onStartNewGame={() => {
            sound.playHeart();
            setScreen('intro');
          }}
        />
      )}
      {/* 2. INTRO STORY CUTSCENE */}
      {screen === 'intro' && (
        <IntroCutscene
          onStartDate={() => {
            sound.playStageClear();
            loadStage(0, true);
          }}
        />
      )}
      {/* 3. FULL-VIEWPORT GAMEPLAY WITH COMPACT TOP-LEFT 16-BIT HUD & RETRO-GLASS CONTROLS */}
      {screen !== 'title' && screen !== 'intro' && (
        <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#090512] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={CANVAS_W * 2}
            height={CANVAS_H * 2}
            className="w-full h-full object-contain max-w-full max-h-full"
            style={{ imageRendering: 'pixelated' }}
          />
          {/* COMPACT TOP-LEFT 16-BIT HUD */}
          <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-4 z-20 flex flex-col items-start gap-1.5 pointer-events-auto">
            {/* Row 1: Glossy Heart Collectible Badge (× 14) + Glossy Red/White-Outlined Health Hearts */}
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5 rounded-lg bg-[#140b24]/82 backdrop-blur-xs border border-white/25 px-2.5 py-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.55)]">
                <Heart
                  size={15}
                  strokeWidth={2.2}
                  className="text-white fill-[#ff2449] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                />
                <span
                  className="text-[10px] sm:text-[11px] text-white drop-shadow-[0_1px_0_#000]"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  × {hudHearts}
                </span>
              </div>
              <div className="flex items-center gap-1" aria-label="Vida">
                {Array.from({ length: MAX_HP }).map((_, i) => (
                  <Heart
                    key={i}
                    size={16}
                    strokeWidth={2.1}
                    className={
                      i < hudHp
                        ? 'text-white fill-[#ff2449] drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]'
                        : 'text-white/35 fill-[#1a1129]/70 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]'
                    }
                  />
                ))}
              </div>
            </div>
            {/* Row 2: Clean Bold White Pixel Stage Title with Soft Dark Drop Shadow */}
            <div
              className="px-0.5 text-[10px] sm:text-[11px] font-bold text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.92)]"
              style={{
                fontFamily: "'Press Start 2P', monospace",
                textShadow: '2px 2px 0 #140b24, 0 2px 6px rgba(0,0,0,0.85)',
              }}
            >
              {formattedStageLabel}
            </div>
            {/* Row 3: Compact Rounded Dark-Glass Square Home Button (Crisp White House Icon ONLY) */}
            <button
              type="button"
              onClick={handleReturnToTitle}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#140b24]/78 hover:bg-[#271842]/90 backdrop-blur-xs border border-white/30 text-white shadow-[0_2px_8px_rgba(0,0,0,0.55)] transition cursor-pointer"
              title="Voltar ao Início"
              aria-label="Voltar ao Início"
            >
              <Home size={15} strokeWidth={2.2} />
            </button>
          </div>
          {/* TOP-CENTER: Stage 10 Boss Cage Bar */}
          {stage.isBossStage && screen === 'playing' && bossHudPhase === 'fight' && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#170c2b]/85 border border-[#ff66a3] px-3 py-1.5 shadow-lg">
              <span
                className="text-[8px] sm:text-[9px] text-[#ff85b3]"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                JAULA
              </span>
              <div className="w-24 sm:w-36 h-2.5 bg-[#291742] border border-[#ff66a3] p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-[#ff2e63] to-[#ffd166] transition-all"
                  style={{ width: `${(bossHudHp / BOSS_MAX_HP) * 100}%` }}
                />
              </div>
            </div>
          )}
          {/* TOP-RIGHT: Compact Map & Audio Icon Buttons */}
          <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-4 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowMap(true)}
              className="p-2 bg-[#140b24]/80 hover:bg-[#281845] border border-[#ffd166]/45 text-[#ffd166] shadow-md cursor-pointer"
              title="Mapa de Fases"
              aria-label="Mapa de Fases"
            >
              <MapIcon size={15} />
            </button>
            <button
              type="button"
              onClick={() =>
                setProgress((prev) => ({ ...prev, muted: !prev.muted }))
              }
              className="p-2 bg-[#140b24]/80 hover:bg-[#281845] border border-[#ffd166]/45 text-purple-200 shadow-md cursor-pointer"
              title={progress.muted ? 'Ativar Som' : 'Silenciar'}
              aria-label={progress.muted ? 'Ativar Som' : 'Silenciar'}
            >
              {progress.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
          {/* STAGE CLEAR OVERLAY */}
          {screen === 'stage-clear' && !showMap && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d071c]/75 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-md bg-[#1d1130] border-4 border-[#ffd166] shadow-[6px_6px_0_#08040f] p-5 text-center">
                <div
                  className="text-xs sm:text-sm text-[#ffd166] mb-2"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  FASE CONCLUÍDA!
                </div>
                <p
                  className="text-xl text-purple-100 mb-3"
                  style={{ fontFamily: "'VT323', monospace" }}
                >
                  {stage.title}
                </p>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#2d1642] border border-[#ff66a3] mb-5">
                  <Heart size={16} className="text-[#ff2e63] fill-[#ff2e63]" />
                  <span
                    className="text-xs text-[#fff5e4]"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    +{hudHearts} CORAÇÕES
                  </span>
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => loadStage(Math.min(STAGES.length - 1, stageIndex + 1))}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#ff2e63] hover:bg-[#ff4778] text-white border-2 border-[#ffd166] shadow-[4px_4px_0_#090410] cursor-pointer"
                    style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                  >
                    <Play size={14} className="fill-white" />
                    <span>PRÓXIMA FASE</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* GAME OVER / RETRY OVERLAY */}
          {screen === 'game-over' && !showMap && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d071c]/80 p-4">
              <div className="w-full max-w-md bg-[#1d1130] border-4 border-[#ff4d8d] shadow-[6px_6px_0_#08040f] p-5 text-center">
                <div
                  className="text-xs sm:text-sm text-[#ff85b3] mb-2"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  OPS! TENTE DE NOVO!
                </div>
                <p
                  className="text-xl text-purple-100 mb-5"
                  style={{ fontFamily: "'VT323', monospace" }}
                >
                  Não desista, Pam! Ele está esperando por você em Trindade.
                </p>
                <button
                  type="button"
                  onClick={() => loadStage(stageIndex)}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#ff2e63] hover:bg-[#ff4778] text-white border-2 border-[#ffd166] shadow-[4px_4px_0_#090410] cursor-pointer"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                >
                  <RotateCcw size={14} />
                  <span>RECOMEÇAR FASE</span>
                </button>
              </div>
            </div>
          )}
          {/* MODERN, CLEAN SYMBOL-ONLY RETRO-GLASS MOBILE CONTROLS */}
          {screen === 'playing' && !showLetter && !showMap && (
            <div className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-5 px-4 sm:px-7 flex items-end justify-between z-20">
              {/* Bottom-Left: Smooth Circular Virtual Joystick */}
              <div
                ref={joyBaseRef}
                onPointerDown={handleJoyPointerDown}
                onPointerMove={handleJoyPointerMove}
                onPointerUp={handleJoyPointerEnd}
                onPointerCancel={handleJoyPointerEnd}
                className="pointer-events-auto relative w-26 h-26 sm:w-28 sm:h-28 rounded-full bg-[#160e26]/45 backdrop-blur-xs border-2 border-white/30 shadow-[0_0_20px_rgba(0,0,0,0.45)] flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
                aria-label="Controle direcional"
              >
                {/* Subtle Directional Micro-Arrows inside outer ring */}
                <ChevronLeft
                  size={15}
                  className="pointer-events-none absolute left-2 text-white/45"
                />
                <ChevronRight
                  size={15}
                  className="pointer-events-none absolute right-2 text-white/45"
                />
                {/* Draggable Inner Glowing Circular Knob */}
                <div
                  className={`pointer-events-none w-11 h-11 rounded-full border transition-transform duration-75 ${
                    joyActive
                      ? 'bg-[#ff4d8d]/60 border-[#ffd166] shadow-[0_0_16px_rgba(255,77,141,0.75)]'
                      : 'bg-white/25 border-white/60 shadow-[0_0_10px_rgba(255,255,255,0.25)]'
                  }`}
                  style={{
                    transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                  }}
                />
              </div>
              {/* Bottom-Right: Clean Round Symbol-Only Action Buttons (NO text labels!) */}
              <div className="pointer-events-auto flex items-center gap-3.5 touch-none">
                {/* Power Button (Heart icon only) */}
                <button
                  type="button"
                  {...bindActionControl('attack')}
                  className={`w-14 h-14 sm:w-15 sm:h-15 rounded-full backdrop-blur-xs border-2 flex items-center justify-center shadow-lg touch-none transition cursor-pointer ${
                    isPowerAvailable
                      ? bossHudPhase === 'beam-ready'
                        ? 'bg-[#ff2e63]/85 border-[#ffd166] text-white shadow-[0_0_22px_rgba(255,77,141,0.85)] animate-pulse'
                        : 'bg-[#ff2e63]/65 hover:bg-[#ff2e63]/80 border-[#ffd166]/85 text-white shadow-[0_0_16px_rgba(255,77,141,0.65)]'
                      : 'bg-[#160e26]/40 border-white/25 text-white/50'
                  }`}
                  aria-label="Poder do Amor"
                >
                  <Heart
                    size={24}
                    className={isPowerAvailable ? 'fill-white text-white' : 'text-white/60'}
                  />
                </button>
                {/* Jump Button (Upward arrow icon only) */}
                <button
                  type="button"
                  {...bindActionControl('jump')}
                  className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-[#160e26]/50 hover:bg-[#2c1c47]/70 active:bg-[#ff2e63]/75 backdrop-blur-xs border-2 border-white/45 flex items-center justify-center text-white shadow-[0_0_18px_rgba(0,0,0,0.45)] touch-none cursor-pointer"
                  aria-label="Pular"
                >
                  <ArrowUp size={28} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {/* Custom Vintage Pixel-Art Love Letter Popup */}
      {showLetter && (
        <LoveLetterModal
          herPortrait={portraits.her}
          himPortrait={portraits.him}
          onContinue={handleContinueAfterLetter}
        />
      )}
      {/* Celebratory Ending Overlay (hidden immediately whenever Stage Select Map is open) */}
      {screen === 'ending' && !showMap && (
        <EndingOverlay
          herPortrait={portraits.her}
          himPortrait={portraits.him}
          totalHearts={Math.max(runTotalHearts, totalCollectedAcrossStory)}
          onReplayStory={() => {
            setShowMap(false);
            loadStage(0, true);
          }}
          onOpenStageSelect={() => {
            setShowMap(true);
          }}
        />
      )}
      {/* Stage Select Modal (always top-most and never overlapped by EndingOverlay) */}
      {showMap && (
        <StageSelectModal
          progress={progress}
          currentStageId={stage.id}
          onSelectStage={(stageId) => {
            setShowMap(false);
            loadStage(stageId - 1, false);
          }}
          onClose={() => setShowMap(false)}
        />
      )}
    </div>
  );
}
export default App;