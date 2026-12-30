import React, { useEffect, useRef, useState } from 'react';
import { Flow } from 'flow-sdk';
import { Heart, ImagePlus, Sparkles } from 'lucide-react';
import { useFlowState } from '../hooks/useFlowState';
import { sound } from '../sound';
interface IntroCutsceneProps {
  onStartDate: () => void;
}
type IntroMediaRef = {
  mediaId: string;
  mimeType: string;
  name: string;
} | null;
function isValidIntroMedia(raw: unknown): raw is IntroMediaRef {
  if (raw === null) return true;
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.mediaId === 'string' &&
    typeof obj.mimeType === 'string' &&
    typeof obj.name === 'string'
  );
}
interface DialogueStep {
  speaker: 'gabriel' | 'pam';
  speakerLabel: string;
  text: string;
}
const DIALOGUE_STEPS: DialogueStep[] = [
  {
    speaker: 'gabriel',
    speakerLabel: 'GABRIEL',
    text: 'Oi Pam! Vi suas fotos e não resisti... tudo bem? Curte um barzinho em Trindade qualquer dia desses?',
  },
  {
    speaker: 'pam',
    speakerLabel: 'PAM',
    text: 'Oi Gabriel! Tudo bem por aqui... Olha, se tiver batata frita e cerveja gelada, eu topo muito! Haha',
  },
  {
    speaker: 'gabriel',
    speakerLabel: 'GABRIEL',
    text: 'Com certeza tem! Então tá combinado, nosso date vai ser inesquecível.',
  },
  {
    speaker: 'pam',
    speakerLabel: 'PAM',
    text: 'Fechado! Mal posso esperar pelo nosso date! <3',
  },
];
export const IntroCutscene: React.FC<IntroCutsceneProps> = ({ onStartDate }) => {
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [transitioning, setTransitioning] = useState<boolean>(false);
  // Persisted Flow Media Gallery illustration reference (by mediaId only)
  const [introMedia, setIntroMedia] = useFlowState<IntroMediaRef>(
    'intro_bg_media.v1',
    null,
    isValidIntroMedia,
  );
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [isLoadingMedia, setIsLoadingMedia] = useState<boolean>(false);
  const [isDropHovered, setIsDropHovered] = useState<boolean>(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const dropRef = useRef<HTMLDivElement | null>(null);
  // Hydrate persisted mediaId into a renderable URL via Flow.media.getUrl
  useEffect(() => {
    let cancelled = false;
    if (!introMedia?.mediaId) {
      setResolvedUrl(null);
      setIsLoadingMedia(false);
      return;
    }
    setIsLoadingMedia(true);
    setMediaError(null);
    Flow.media
      .getUrl({ mediaId: introMedia.mediaId })
      .then(({ url }) => {
        if (!cancelled) setResolvedUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedUrl(null);
          setIntroMedia(null);
          setMediaError('Não foi possível carregar a imagem da galeria. Selecione novamente.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMedia(false);
      });
    return () => {
      cancelled = true;
    };
  }, [introMedia?.mediaId, setIntroMedia]);
  // Register Flow project gallery drag-and-drop target on the cutscene container
  useEffect(() => {
    const unregister = Flow.media.registerDropTarget({
      element: dropRef,
      id: 'intro-bg-illustration',
      filter: 'image',
      onHoverChange: (hovered) => setIsDropHovered(hovered),
      onDrop: (media) => {
        setMediaError(null);
        setResolvedUrl(`data:${media.mimeType};base64,${media.base64}`);
        setIntroMedia({
          mediaId: media.mediaId,
          mimeType: media.mimeType,
          name: media.name,
        });
        sound.playHeart();
      },
    });
    return unregister;
  }, [setIntroMedia]);
  const handleSelectImage = async () => {
    try {
      setMediaError(null);
      const picked = await Flow.media.select({ filter: 'image' });
      if (!picked) return;
      setResolvedUrl(`data:${picked.mimeType};base64,${picked.base64}`);
      setIntroMedia({
        mediaId: picked.mediaId,
        mimeType: picked.mimeType,
        name: picked.name,
      });
      sound.playHeart();
    } catch {
      setMediaError('Erro ao abrir a Galeria de Mídia. Tente novamente.');
    }
  };
  const currentStep = DIALOGUE_STEPS[stepIdx];
  const isFinalStep = stepIdx === DIALOGUE_STEPS.length - 1;
  const handleNext = () => {
    if (transitioning) return;
    if (!isFinalStep) {
      sound.playHeart();
      setStepIdx((prev) => Math.min(DIALOGUE_STEPS.length - 1, prev + 1));
    } else {
      sound.playStageClear();
      setTransitioning(true);
      setTimeout(() => {
        onStartDate();
      }, 720);
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  // Spotlight dimming logic:
  // Step 1 (idx 0): Illuminate left (Gabriel), softly dim right (Pam)
  // Step 2 (idx 1): Illuminate right (Pam), softly dim left (Gabriel)
  // Step 3 (idx 2): Illuminate left (Gabriel), softly dim right (Pam)
  // Step 4 (idx 3): Illuminate both warmly!
  const dimLeft = stepIdx === 1;
  const dimRight = stepIdx === 0 || stepIdx === 2;
  return (
    <div
      ref={dropRef}
      className="relative h-full w-full overflow-hidden bg-[#0c0617] text-white select-none flex flex-col justify-between p-3 sm:p-5"
    >
      {/* Full-Screen Illustration Background (NO stretching: blurred edge fill + crisp centered contain) */}
      {resolvedUrl ? (
        <div className="absolute inset-0 z-0 overflow-hidden bg-[#0c0617]">
          {/* Soft ambient blurred fill so wide/tall screens have zero harsh black bars */}
          <img
            src={resolvedUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45"
          />
          {/* Main crisp full-screen centered illustration with zero stretching */}
          <img
            src={resolvedUrl}
            alt="Gabriel e Pam trocando mensagens"
            className="relative z-10 w-full h-full object-contain object-center"
          />
        </div>
      ) : (
        /* Warm dark romantic fallback backdrop until illustration is picked from Media Gallery */
        <div
          className="absolute inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #3d194d 0%, #1d0c2e 55%, #0c0617 100%)',
          }}
        />
      )}
      {/* Dynamic Left / Right Spotlight Dimming Overlays */}
      <div className="pointer-events-none absolute inset-0 z-10 flex">
        <div
          className={`w-1/2 h-full transition-opacity duration-500 ${
            dimLeft ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'linear-gradient(to right, rgba(7, 3, 16, 0.78) 0%, rgba(7, 3, 16, 0.62) 72%, rgba(7, 3, 16, 0) 100%)',
          }}
        />
        <div
          className={`w-1/2 h-full transition-opacity duration-500 ${
            dimRight ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'linear-gradient(to left, rgba(7, 3, 16, 0.78) 0%, rgba(7, 3, 16, 0.62) 72%, rgba(7, 3, 16, 0) 100%)',
          }}
        />
      </div>
      {/* Subtle atmospheric top/bottom gradient for dialogue & header readability */}
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(to bottom, rgba(10, 4, 20, 0.62) 0%, transparent 26%, transparent 66%, rgba(10, 4, 20, 0.78) 100%)',
        }}
      />
      {/* Drag-and-Drop Hover Highlight Overlay (pointer-events-none so drop hit-testing works) */}
      {isDropHovered && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#1c0a2e]/75 border-4 border-dashed border-[#ffd166]">
          <div className="px-6 py-4 bg-[#2b103d] border-2 border-[#ff85b3] text-center shadow-2xl">
            <ImagePlus size={28} className="mx-auto mb-2 text-[#ffd166]" />
            <p
              className="text-xs text-[#ffd166]"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              SOLTE A ILUSTRAÇÃO AQUI
            </p>
          </div>
        </div>
      )}
      {/* Top Row: Ornate Cinematic Header + Compact Media Picker Button */}
      <div className="relative z-20 w-full flex items-start justify-between gap-2 pt-0.5">
        <div className="w-24 hidden sm:block shrink-0" />
        <div className="flex-1 text-center">
          <div className="inline-block bg-gradient-to-b from-[#2b1236]/92 to-[#190a24]/92 border-2 border-[#ffd166] shadow-[0_6px_24px_rgba(0,0,0,0.65),0_0_0_2px_#591d47] px-3.5 sm:px-6 py-2">
            <h2
              className="text-[9px] sm:text-xs text-[#ffd166] tracking-wide drop-shadow-[0_2px_0_#0d0514]"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              16 de Dezembro de 2025 • O Começo de Tudo
            </h2>
            <p
              className="mt-1 text-base sm:text-xl text-[#f7d6e6] leading-tight"
              style={{ fontFamily: "'VT323', monospace" }}
            >
              Tudo começou com uma troca de mensagens nas redes sociais...
            </p>
          </div>
        </div>
        {/* Compact Gallery Button to pick or swap the intro illustration */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleSelectImage}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 bg-[#231133]/85 hover:bg-[#381b52] border border-[#ffd166]/60 text-[#fff3d1] text-[9px] shadow-md transition cursor-pointer"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
            title="Escolher ilustração da Galeria de Mídia"
          >
            <ImagePlus size={14} className="text-[#ffd166]" />
            <span className="hidden sm:inline">
              {resolvedUrl ? 'Trocar Arte' : 'Ilustração'}
            </span>
          </button>
        </div>
      </div>
      {/* Center Area: Prompt to Pick Image if none selected yet + Floating Hearts on Pam steps */}
      <div className="relative z-20 flex-1 min-h-0 w-full max-w-4xl mx-auto flex flex-col justify-end pb-2">
        {!resolvedUrl && !isLoadingMedia && (
          <div className="my-auto flex flex-col items-center justify-center text-center px-4">
            <div className="bg-[#1b0d29]/90 border-2 border-[#ff85b3]/70 shadow-[0_10px_30px_rgba(0,0,0,0.6)] px-5 py-4 max-w-md">
              <ImagePlus size={26} className="mx-auto mb-2 text-[#ffd166]" />
              <p
                className="text-lg sm:text-xl text-[#fff0f6] leading-snug mb-3"
                style={{ fontFamily: "'VT323', monospace" }}
              >
                Arraste ou selecione sua ilustração de Gabriel e Pam na Galeria de Mídia do Flow para exibi-la em tela cheia.
              </p>
              <button
                type="button"
                onClick={handleSelectImage}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#ff2e63] hover:bg-[#ff4778] text-white border-2 border-[#ffd166] shadow-[3px_3px_0_#090410] cursor-pointer"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '9px' }}
              >
                <ImagePlus size={13} />
                <span>ESCOLHER DA GALERIA</span>
              </button>
              {mediaError && (
                <p
                  className="mt-2 text-sm text-[#fda4af]"
                  style={{ fontFamily: "'VT323', monospace" }}
                >
                  {mediaError}
                </p>
              )}
            </div>
          </div>
        )}
        {isLoadingMedia && (
          <div className="my-auto text-center">
            <span
              className="inline-block px-4 py-2 bg-[#1a0d29]/90 border border-[#ffd166] text-[10px] text-[#ffd166]"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              CARREGANDO ILUSTRAÇÃO...
            </span>
          </div>
        )}
        {/* Subtle Floating Pixel Hearts when Pam replies (Steps 2 & 4) */}
        {(stepIdx === 1 || stepIdx === 3) && (
          <div className="pointer-events-none absolute right-6 sm:right-14 bottom-28 flex items-center gap-2">
            <Heart
              size={18}
              className="text-[#ff4d8d] fill-[#ff4d8d] animate-bounce drop-shadow-[0_0_10px_rgba(255,77,141,0.8)]"
            />
            <Sparkles size={14} className="text-[#ffd166] animate-pulse" />
          </div>
        )}
        {/* Sequential 16-Bit Speech Bubble aligned to active speaker (Gabriel left / Pam right) */}
        <div
          className={`w-full flex mt-auto transition-all duration-300 ${
            currentStep.speaker === 'gabriel'
              ? 'justify-start pl-1 sm:pl-4'
              : 'justify-end pr-1 sm:pr-4'
          }`}
        >
          <div
            key={stepIdx}
            className={`relative max-w-md sm:max-w-lg px-4 sm:px-5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.75),4px_4px_0_#0d0514] border-2 ${
              currentStep.speaker === 'gabriel'
                ? 'bg-gradient-to-b from-[#1e2645]/95 to-[#141930]/95 border-[#ffd166] text-[#f8fafc]'
                : 'bg-gradient-to-b from-[#3d163b]/95 to-[#260d29]/95 border-[#ff85b3] text-[#fff1f6]'
            }`}
          >
            <div className="flex items-center gap-1.5 mb-1">
              <Heart
                size={12}
                className={
                  currentStep.speaker === 'gabriel'
                    ? 'text-[#ffd166] fill-[#ffd166]'
                    : 'text-[#ff4d8d] fill-[#ff4d8d]'
                }
              />
              <span
                className={`text-[9px] sm:text-[10px] tracking-wider ${
                  currentStep.speaker === 'gabriel'
                    ? 'text-[#ffd166]'
                    : 'text-[#ff9ec7]'
                }`}
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                {currentStep.speakerLabel}
              </span>
            </div>
            <p
              className="text-lg sm:text-2xl leading-snug drop-shadow-[0_1px_0_rgba(0,0,0,0.6)]"
              style={{ fontFamily: "'VT323', monospace" }}
            >
              “{currentStep.text}”
            </p>
          </div>
        </div>
      </div>
      {/* Bottom Center Interactive Action Button ("SEGUIR" -> "[ IR AO DATE ]") */}
      <div className="relative z-20 flex flex-col items-center justify-center pt-1 pb-1.5 min-h-[68px]">
        {!isFinalStep ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2.5 px-7 py-3 bg-gradient-to-b from-[#d91c52] to-[#99103a] hover:from-[#f02660] hover:to-[#b51445] text-[#fff8e7] border-2 border-[#ffd166] shadow-[0_0_22px_rgba(255,77,141,0.45),4px_4px_0_#0d0514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition cursor-pointer"
            style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '11px' }}
          >
            <Heart size={14} className="text-[#ffd166] fill-[#ffd166]" />
            <span>SEGUIR</span>
          </button>
        ) : (
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-gradient-to-r from-[#d91c4a] via-[#ff4d8d] to-[#f59e0b] hover:brightness-110 text-[#fffbeb] border-2 border-[#ffe58f] shadow-[0_0_30px_rgba(255,209,102,0.55),4px_4px_0_#0d0514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition cursor-pointer animate-pulse"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
            >
              <Sparkles size={15} className="text-[#fffbeb]" />
              <span>[ IR AO DATE ]</span>
              <Sparkles size={15} className="text-[#fffbeb]" />
            </button>
            <span
              className="mt-1.5 text-base sm:text-lg text-[#ffe58f] drop-shadow-[0_2px_0_#0d0514]"
              style={{ fontFamily: "'VT323', monospace" }}
            >
              Clique para começar a Fase 1
            </span>
          </div>
        )}
      </div>
      {/* Romantic Pixel Heart & Sparkle Wipe Transition into Stage 1 */}
      {transitioning && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#180721]/95 animate-pulse">
          <div className="flex items-center gap-4 mb-3">
            <Sparkles size={28} className="text-[#ffd166]" />
            <Heart size={44} className="text-[#ff2e63] fill-[#ff2e63] animate-bounce" />
            <Sparkles size={28} className="text-[#ffd166]" />
          </div>
          <p
            className="text-xs sm:text-sm text-[#ffd166] tracking-widest"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            FASE 1 – RUAS DE TRINDADE
          </p>
        </div>
      )}
    </div>
  );
};