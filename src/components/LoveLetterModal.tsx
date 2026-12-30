import React, { useEffect, useRef, useState } from 'react';
import { Flow } from 'flow-sdk';
import { ImagePlus, Sparkles, X } from 'lucide-react';
import { useFlowState } from '../hooks/useFlowState';
import { sound } from '../sound';
interface LoveLetterModalProps {
  herPortrait?: string;
  himPortrait?: string;
  onContinue: () => void;
}
type LetterMediaRef = {
  mediaId: string;
  mimeType: string;
  name: string;
} | null;
function isValidLetterMedia(raw: unknown): raw is LetterMediaRef {
  if (raw === null) return true;
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.mediaId === 'string' &&
    typeof obj.mimeType === 'string' &&
    typeof obj.name === 'string'
  );
}
export const LoveLetterModal: React.FC<LoveLetterModalProps> = ({
  onContinue,
}) => {
  const dropRef = useRef<HTMLDivElement | null>(null);
  const [letterMedia, setLetterMedia] = useFlowState<LetterMediaRef>(
    'letter_bg_media.v1',
    null,
    isValidLetterMedia,
  );
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [isLoadingMedia, setIsLoadingMedia] = useState<boolean>(false);
  const [isDropHovered, setIsDropHovered] = useState<boolean>(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  // Hydrate persisted Love Letter background image by mediaId
  useEffect(() => {
    let cancelled = false;
    if (!letterMedia?.mediaId) {
      setResolvedUrl(null);
      setIsLoadingMedia(false);
      return;
    }
    setIsLoadingMedia(true);
    setMediaError(null);
    Flow.media
      .getUrl({ mediaId: letterMedia.mediaId })
      .then(({ url }) => {
        if (!cancelled) setResolvedUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedUrl(null);
          setLetterMedia(null);
          setMediaError('Não foi possível carregar a imagem da galeria.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMedia(false);
      });
    return () => {
      cancelled = true;
    };
  }, [letterMedia?.mediaId, setLetterMedia]);
  // Register Flow Media Gallery drag-and-drop target
  useEffect(() => {
    const unregister = Flow.media.registerDropTarget({
      element: dropRef,
      id: 'letter-bg-illustration',
      filter: 'image',
      onHoverChange: (hovered) => setIsDropHovered(hovered),
      onDrop: (media) => {
        setMediaError(null);
        setResolvedUrl(`data:${media.mimeType};base64,${media.base64}`);
        setLetterMedia({
          mediaId: media.mediaId,
          mimeType: media.mimeType,
          name: media.name,
        });
        sound.playHeart();
      },
    });
    return unregister;
  }, [setLetterMedia]);
  const handleSelectBackground = async () => {
    try {
      setMediaError(null);
      const picked = await Flow.media.select({ filter: 'image' });
      if (!picked) return;
      setResolvedUrl(`data:${picked.mimeType};base64,${picked.base64}`);
      setLetterMedia({
        mediaId: picked.mediaId,
        mimeType: picked.mimeType,
        name: picked.name,
      });
      sound.playHeart();
    } catch {
      setMediaError('Erro ao abrir a Galeria de Mídia.');
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'KeyJ') {
        e.preventDefault();
        onContinue();
      }
    };
    const timer = setTimeout(() => {
      window.addEventListener('keydown', onKey);
    }, 350);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onContinue]);
  return (
    <div
      ref={dropRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090512]/85 p-3 sm:p-6 backdrop-blur-xs overflow-hidden"
    >
      {/* Custom full-bleed background image behind the love letter */}
      {resolvedUrl && (
        <>
          <img
            src={resolvedUrl}
            alt="Fundo da Carta de Amor"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090512]/55 via-[#090512]/45 to-[#090512]/70" />
        </>
      )}
      {/* Drag-and-drop hover ring */}
      {isDropHovered && (
        <div className="pointer-events-none absolute inset-3 z-30 rounded-xl border-2 border-dashed border-[#ffd166] bg-[#140a24]/55 flex items-center justify-center">
          <span
            className="text-[10px] sm:text-xs text-[#ffd166] bg-[#140a24]/90 px-4 py-2 border border-[#ffd166]"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            SOLTE A IMAGEM DE FUNDO AQUI
          </span>
        </div>
      )}
      {/* Top-right discreet gallery image selector */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleSelectBackground}
          disabled={isLoadingMedia}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#140b24]/82 hover:bg-[#271842]/90 backdrop-blur-xs border border-[#ffd166]/55 text-[#ffd166] text-[9px] shadow-md transition cursor-pointer disabled:opacity-60"
          style={{ fontFamily: "'Press Start 2P', monospace" }}
          title="Escolher imagem de fundo da galeria"
        >
          <ImagePlus size={14} />
          <span className="hidden sm:inline">
            {isLoadingMedia ? 'CARREGANDO...' : 'TROCAR FUNDO'}
          </span>
        </button>
        {resolvedUrl && (
          <button
            type="button"
            onClick={() => {
              setResolvedUrl(null);
              setLetterMedia(null);
              setMediaError(null);
            }}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#140b24]/82 hover:bg-[#3a1632]/90 backdrop-blur-xs border border-white/30 text-white/85 hover:text-white shadow-md transition cursor-pointer"
            title="Remover imagem de fundo"
            aria-label="Remover imagem de fundo"
          >
            <X size={14} />
          </button>
        )}
      </div>
      {mediaError && (
        <div className="absolute top-14 right-3 sm:right-4 z-20 px-3 py-1.5 rounded bg-[#3b1224]/95 border border-[#ff66a3] text-xs text-[#ffd6e7]">
          {mediaError}
        </div>
      )}
      <div className="relative z-10 w-full max-w-2xl px-4 sm:px-8 text-center flex flex-col items-center gap-6">
        <p
          className="text-xl sm:text-3xl leading-snug font-bold text-white"
          style={{
            fontFamily: "'VT323', monospace",
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 2px 2px 0 rgba(9, 5, 18, 0.9)',
          }}
        >
          “Eu te amo Deusa suprema Amor da minha Vida.
          <br />
          Sem você meu mundo não tem sentido, desde a primeira vez que te vi, eu já sabia que era você com quem eu poderia passar o resto dos meus dias. Agora vamos unir forças pra terminar esse jogo”
        </p>
        <button
          type="button"
          onClick={onContinue}
          aria-label="Unir forças e continuar"
          title="Continuar"
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full inline-flex items-center justify-center bg-gradient-to-br from-[#ff2e63] via-[#ff5c8a] to-[#ff9f1c] text-white border-2 border-[#fff3b0] shadow-[0_0_24px_rgba(255,77,141,0.75),4px_4px_0_#0d0612] hover:brightness-110 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition cursor-pointer"
        >
          <Sparkles size={26} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
};