import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flow } from 'flow-sdk';
import { ImagePlus, Volume2, VolumeX } from 'lucide-react';
import { useFlowState } from '../hooks/useFlowState';
import { getHeroineSprite, getSpriteDataUrl } from '../pixelSprites';
import { sound } from '../sound';
interface GothicTitleScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onStartNewGame: () => void;
}
type TitleMediaRef = {
  mediaId: string;
  mimeType: string;
  name: string;
} | null;
function isValidTitleMedia(raw: unknown): raw is TitleMediaRef {
  if (raw === null) return true;
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.mediaId === 'string' &&
    typeof obj.mimeType === 'string' &&
    typeof obj.name === 'string'
  );
}
interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}
export const GothicTitleScreen: React.FC<GothicTitleScreenProps> = ({
  muted,
  onToggleMute,
  onStartNewGame,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dropRef = useRef<HTMLDivElement | null>(null);
  const [titleMedia, setTitleMedia] = useFlowState<TitleMediaRef>(
    'title_bg_media.v1',
    null,
    isValidTitleMedia,
  );
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [isLoadingMedia, setIsLoadingMedia] = useState<boolean>(false);
  const [isDropHovered, setIsDropHovered] = useState<boolean>(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const pamSpriteUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return getSpriteDataUrl(getHeroineSprite('idle0'), 6);
  }, []);
  // Hydrate persisted Title Screen image by mediaId
  useEffect(() => {
    let cancelled = false;
    if (!titleMedia?.mediaId) {
      setResolvedUrl(null);
      setIsLoadingMedia(false);
      return;
    }
    setIsLoadingMedia(true);
    setMediaError(null);
    Flow.media
      .getUrl({ mediaId: titleMedia.mediaId })
      .then(({ url }) => {
        if (!cancelled) setResolvedUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedUrl(null);
          setTitleMedia(null);
          setMediaError('Não foi possível carregar a imagem da galeria.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMedia(false);
      });
    return () => {
      cancelled = true;
    };
  }, [titleMedia?.mediaId, setTitleMedia]);
  // Register Flow Media Gallery drag-and-drop target
  useEffect(() => {
    const unregister = Flow.media.registerDropTarget({
      element: dropRef,
      id: 'title-bg-illustration',
      filter: 'image',
      onHoverChange: (hovered) => setIsDropHovered(hovered),
      onDrop: (media) => {
        setMediaError(null);
        setResolvedUrl(`data:${media.mimeType};base64,${media.base64}`);
        setTitleMedia({
          mediaId: media.mediaId,
          mimeType: media.mimeType,
          name: media.name,
        });
        sound.playHeart();
      },
    });
    return unregister;
  }, [setTitleMedia]);
  const handleSelectTitleImage = async () => {
    try {
      setMediaError(null);
      const picked = await Flow.media.select({ filter: 'image' });
      if (!picked) return;
      setResolvedUrl(`data:${picked.mimeType};base64,${picked.base64}`);
      setTitleMedia({
        mediaId: picked.mediaId,
        mimeType: picked.mimeType,
        name: picked.name,
      });
      sound.playHeart();
    } catch {
      setMediaError('Erro ao abrir a Galeria de Mídia.');
    }
  };
  // Fallback gothic pixel-art animation when no custom gallery image is set
  useEffect(() => {
    if (resolvedUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 480;
    const H = 270;
    const petals: Petal[] = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 37) % W,
      y: (i * 23) % H,
      vx: -8 - (i % 5) * 3,
      vy: 10 + (i % 4) * 5,
      size: i % 3 === 0 ? 3 : 2,
      phase: i * 0.9,
    }));
    let rafId = 0;
    let lastTs = performance.now();
    let time = 0;
    const render = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      time += dt;
      ctx.imageSmoothingEnabled = false;
      const skyBands = [
        '#070510',
        '#0d081c',
        '#140c29',
        '#1c1138',
        '#251545',
        '#2d184d',
        '#381d54',
        '#26143a',
      ];
      const bandH = Math.ceil(H / skyBands.length);
      skyBands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bandH, W, bandH);
      });
      for (let i = 0; i < 48; i++) {
        const sx = (i * 79 + 13) % W;
        const sy = (i * 41 + 9) % 145;
        const bright = Math.sin(time * 2.5 + i * 1.4) > 0.3;
        ctx.fillStyle = bright ? '#fff5d6' : '#8b7ea8';
        ctx.fillRect(sx, sy, bright ? 2 : 1, bright ? 2 : 1);
      }
      const mx = 348;
      const my = 62;
      const mr = 30;
      ctx.fillStyle = 'rgba(255, 240, 200, 0.08)';
      ctx.beginPath();
      ctx.arc(mx, my, mr + 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 240, 200, 0.14)';
      ctx.beginPath();
      ctx.arc(mx, my, mr + 10, 0, Math.PI * 2);
      ctx.fill();
      for (let dy = -mr; dy <= mr; dy += 2) {
        for (let dx = -mr; dx <= mr; dx += 2) {
          if (dx * dx + dy * dy <= mr * mr) {
            const crater =
              (dx + 9) * (dx + 9) + (dy - 6) * (dy - 6) < 42 ||
              (dx - 11) * (dx - 11) + (dy + 7) * (dy + 7) < 28;
            ctx.fillStyle = crater ? '#e6d3a3' : '#fff8df';
            ctx.fillRect(mx + dx, my + dy, 2, 2);
          }
        }
      }
      ctx.fillStyle = '#120b24';
      for (let i = 0; i < 16; i++) {
        const bx = i * 34 - 8;
        const bh = 38 + ((i * 29) % 34);
        ctx.fillRect(bx, H - 56 - bh, 32, bh + 56);
      }
      for (let i = 0; i < 6; i++) {
        const mistX = ((i * 110 + time * (7 + i * 2)) % (W + 140)) - 70;
        const mistY = 188 + (i % 3) * 14;
        ctx.fillStyle = 'rgba(186, 152, 232, 0.08)';
        ctx.fillRect(Math.floor(mistX), mistY, 96, 14);
        ctx.fillRect(Math.floor(mistX) + 14, mistY - 6, 68, 8);
      }
      const groundY = 224;
      ctx.fillStyle = '#0c0814';
      ctx.fillRect(0, groundY - 46, W, 3);
      ctx.fillRect(0, groundY - 10, W, 3);
      for (let x = 8; x < W; x += 14) {
        ctx.fillRect(x, groundY - 56, 2, 56);
        ctx.fillRect(x - 1, groundY - 58, 4, 2);
        ctx.fillRect(x, groundY - 61, 2, 3);
      }
      const pillars = [16, W - 40];
      for (const px of pillars) {
        ctx.fillStyle = '#1c152b';
        ctx.fillRect(px, groundY - 96, 24, 96);
        ctx.fillStyle = '#2d2242';
        ctx.fillRect(px + 2, groundY - 94, 6, 92);
        ctx.fillStyle = '#110c1c';
        ctx.fillRect(px - 3, groundY - 100, 30, 6);
        ctx.fillStyle = '#1f5c3a';
        for (let vy = groundY - 88; vy < groundY - 8; vy += 10) {
          const vx = px + 4 + ((vy / 10) % 2) * 10;
          ctx.fillRect(vx, vy, 6, 3);
          ctx.fillRect(vx + 2, vy + 3, 3, 5);
        }
        const roses = [
          [px + 5, groundY - 84],
          [px + 14, groundY - 62],
          [px + 4, groundY - 38],
          [px + 15, groundY - 22],
        ];
        for (const [rx, ry] of roses) {
          ctx.fillStyle = '#b91c48';
          ctx.fillRect(rx, ry, 5, 5);
          ctx.fillStyle = '#ff4d7d';
          ctx.fillRect(rx + 1, ry + 1, 3, 2);
        }
      }
      const lamps = [62, W - 66];
      for (const lx of lamps) {
        const flicker = 0.14 + Math.sin(time * 3.2 + lx) * 0.025;
        ctx.fillStyle = `rgba(255, 206, 120, ${flicker})`;
        ctx.beginPath();
        ctx.arc(lx + 2, groundY - 98, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0e0a17';
        ctx.fillRect(lx, groundY - 90, 4, 90);
        ctx.fillRect(lx - 4, groundY - 104, 12, 3);
        ctx.fillRect(lx - 3, groundY - 90, 10, 3);
        ctx.fillStyle = '#ffe599';
        ctx.fillRect(lx - 2, groundY - 101, 8, 11);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx, groundY - 99, 4, 6);
      }
      ctx.fillStyle = '#140e21';
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.fillStyle = '#251a3b';
      ctx.fillRect(0, groundY, W, 3);
      for (let gy = groundY + 6; gy < H; gy += 10) {
        const off = ((gy / 10) % 2) * 12;
        for (let gx = off; gx < W; gx += 24) {
          ctx.fillStyle = '#1d1430';
          ctx.fillRect(gx, gy, 18, 6);
        }
      }
      for (const p of petals) {
        p.x += (p.vx + Math.sin(time * 1.8 + p.phase) * 6) * dt;
        p.y += p.vy * dt;
        if (p.y > H + 6) {
          p.y = -6;
          p.x = Math.random() * W;
        }
        if (p.x < -6) p.x = W + 6;
        ctx.fillStyle = p.size === 3 ? '#ff4d7d' : '#c9184a';
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size - 1);
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [resolvedUrl]);
  return (
    <div
      ref={dropRef}
      className="relative h-full w-full overflow-hidden bg-[#070510] select-none flex items-center justify-center"
    >
      {/* Background: Custom Gallery Image (NO stretching) OR Gothic Pixel Canvas */}
      {resolvedUrl ? (
        <div className="absolute inset-0 z-0 overflow-hidden bg-[#070510]">
          <img
            src={resolvedUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45"
          />
          <img
            src={resolvedUrl}
            alt="Capa de O Date de Pam"
            className="relative z-10 w-full h-full object-contain object-center"
          />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          width={480}
          height={270}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />
      )}
      {/* Subtle vignette for title & button contrast */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: resolvedUrl
            ? 'linear-gradient(to top, rgba(7, 4, 15, 0.82) 0%, rgba(7, 4, 15, 0.25) 45%, rgba(7, 4, 15, 0.52) 100%)'
            : 'radial-gradient(circle at 50% 45%, transparent 38%, rgba(5, 3, 12, 0.72) 100%)',
        }}
      />
      {/* Drag-and-Drop Hover Overlay */}
      {isDropHovered && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#180828]/75 border-4 border-dashed border-[#ffd166]">
          <div className="px-6 py-4 bg-[#260e38] border-2 border-[#ff85b3] text-center shadow-2xl">
            <ImagePlus size={28} className="mx-auto mb-2 text-[#ffd166]" />
            <p
              className="text-xs text-[#ffd166]"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              SOLTE A IMAGEM INICIAL AQUI
            </p>
          </div>
        </div>
      )}
      {/* Main Title Screen Layout */}
      {resolvedUrl ? (
        /* When custom artwork is active: let the full illustration shine with clean title + NOVO JOGO */
        <div className="relative z-20 h-full w-full flex flex-col items-center justify-between py-7 sm:py-10 px-6 text-center">
          <div>
            <h1
              className="text-2xl sm:text-4xl text-[#fff3d1] leading-snug tracking-wide"
              style={{
                fontFamily: "'Press Start 2P', monospace",
                textShadow: '0 4px 0 #1b0924, 0 0 24px rgba(255, 77, 141, 0.55)',
              }}
            >
              O Date de Pam
            </h1>
            <p
              className="mt-2 text-xl sm:text-2xl text-[#f5c2d9] tracking-wider drop-shadow-[0_2px_0_#120618]"
              style={{ fontFamily: "'VT323', monospace" }}
            >
              Uma Aventura em Trindade
            </p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onStartNewGame}
              className="px-8 py-4 bg-gradient-to-b from-[#d91c52] to-[#99103a] hover:from-[#f02660] hover:to-[#b51445] text-[#fff8e7] border-2 border-[#ffd166] shadow-[0_0_24px_rgba(255,46,99,0.55),4px_4px_0_#0d0514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition cursor-pointer"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '13px' }}
            >
              NOVO JOGO
            </button>
          </div>
        </div>
      ) : (
        /* Default Gothic Composition: Pam on Left + Ornate Title & NOVO JOGO */
        <div className="relative z-20 w-full max-w-3xl px-6 sm:px-10 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12">
          <div className="relative flex flex-col items-center shrink-0">
            {pamSpriteUrl && (
              <img
                src={pamSpriteUrl}
                alt="Pam"
                className="w-32 h-40 sm:w-44 sm:h-56 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.85)]"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
          </div>
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <h1
              className="text-2xl sm:text-4xl text-[#fff3d1] leading-snug tracking-wide drop-shadow-[0_4px_0_#1a091f]"
              style={{
                fontFamily: "'Press Start 2P', monospace",
                textShadow: '0 4px 0 #1b0924, 0 0 22px rgba(255, 77, 141, 0.45)',
              }}
            >
              O Date de Pam
            </h1>
            <p
              className="mt-2.5 text-xl sm:text-2xl text-[#f5c2d9] tracking-wider drop-shadow-[0_2px_0_#120618]"
              style={{ fontFamily: "'VT323', monospace" }}
            >
              Uma Aventura em Trindade
            </p>
            <button
              type="button"
              onClick={onStartNewGame}
              className="mt-7 px-8 py-4 bg-gradient-to-b from-[#d91c52] to-[#99103a] hover:from-[#f02660] hover:to-[#b51445] text-[#fff8e7] border-2 border-[#ffd166] shadow-[0_0_24px_rgba(255,46,99,0.45),4px_4px_0_#0d0514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition cursor-pointer"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '13px' }}
            >
              NOVO JOGO
            </button>
            {isLoadingMedia && (
              <p
                className="mt-3 text-base text-[#ffd166]"
                style={{ fontFamily: "'VT323', monospace" }}
              >
                Carregando imagem...
              </p>
            )}
            {mediaError && (
              <p
                className="mt-3 text-base text-[#fda4af]"
                style={{ fontFamily: "'VT323', monospace" }}
              >
                {mediaError}
              </p>
            )}
          </div>
        </div>
      )}
      {/* Subtle Bottom-Right Controls: Change Title Image + Mute */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={handleSelectTitleImage}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-[#140b24]/85 hover:bg-[#23133d]/95 border border-[#ffd166]/55 text-[#ffd166] shadow-lg transition cursor-pointer"
          style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '9px' }}
          aria-label="Trocar imagem inicial da Galeria"
          title="Trocar imagem inicial da Galeria"
        >
          <ImagePlus size={15} />
          <span>Trocar Imagem</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className="p-2.5 rounded-full bg-[#140b24]/85 hover:bg-[#23133d]/95 border border-[#ffd166]/45 text-[#f5d7e8] shadow-lg transition cursor-pointer"
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          title={muted ? 'Ativar som' : 'Silenciar som'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>
    </div>
  );
};