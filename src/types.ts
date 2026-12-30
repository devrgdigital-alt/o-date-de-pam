export type PlatformKind =
  | 'solid'
  | 'bouncy'
  | 'moving'
  | 'oneway';
export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  style?: 'brick' | 'wood' | 'awning' | 'rug' | 'oven' | 'sofa' | 'pillow' | 'castle' | 'rooftop' | 'metal';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  baseX?: number;
  baseY?: number;
  bouncePower?: number;
}
export type EnemyKind = 'cone' | 'alarm' | 'cloud' | 'ghost' | 'shadow';
export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolMin: number;
  patrolMax: number;
  speed: number;
}
export interface EnemyState extends EnemyDef {
  vx: number;
  vy: number;
  dir: 1 | -1;
  alive: boolean;
  stompTimer: number;
  animTimer: number;
  baseY: number;
}
export interface HeartItem {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  bobOffset: number;
}
export interface StageConfig {
  id: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  theme:
    | 'trindade-sunset'
    | 'barzinho-evening'
    | 'barzinho-night'
    | 'moonlit-street'
    | 'cozy-home'
    | 'pizza-night'
    | 'movie-marathon'
    | 'romantic-room'
    | 'shadow-hall'
    | 'boss-arena';
  width: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  platforms: Platform[];
  enemies: EnemyDef[];
  hearts: Array<{ x: number; y: number }>;
  isBossStage?: boolean;
  introBanner?: string;
}
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'pixel' | 'heart' | 'sparkle' | 'dust' | 'music' | 'ring';
}
export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}
export interface BossProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
}
export interface PlayerProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}
export type BossPhase =
  | 'fight'
  | 'cage-broken'
  | 'letter'
  | 'power-charge'
  | 'beam-ready'
  | 'beam-firing'
  | 'boss-exploding'
  | 'ending-walk'
  | 'ending-kiss'
  | 'ending-done';
export type ScreenMode = 'title' | 'intro' | 'playing' | 'stage-clear' | 'game-over' | 'ending';
export type GameProgress = {
  unlockedStage: number;
  bestTotalHearts: number;
  stageHearts: Record<string, number>;
  muted: boolean;
  hasCompleted: boolean;
};
export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpPressed: boolean;
  attack: boolean;
  attackPressed: boolean;
}