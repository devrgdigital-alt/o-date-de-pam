import React from 'react';
import { Heart, Lock, Play, X } from 'lucide-react';
import { STAGES } from '../stages';
import type { GameProgress } from '../types';
interface StageSelectModalProps {
  progress: GameProgress;
  currentStageId: number;
  onSelectStage: (stageId: number) => void;
  onClose: () => void;
}
export const StageSelectModal: React.FC<StageSelectModalProps> = ({
  progress,
  currentStageId,
  onSelectStage,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090612]/85 p-3 sm:p-5 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#1a1229] border-4 border-[#ffd166] shadow-[8px_8px_0_#090512]">
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[#3b295e] bg-[#24183a]">
          <span
            className="text-xs sm:text-sm text-[#ffd166]"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            MAPA DE TRINDADE (10 FASES)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-200 hover:text-white bg-[#322152] border border-[#5a418a] cursor-pointer"
            aria-label="Fechar mapa"
          >
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {STAGES.map((stage) => {
            const unlocked = stage.id <= progress.unlockedStage;
            const isCurrent = stage.id === currentStageId;
            const best = progress.stageHearts[String(stage.id)] || 0;
            const maxH = stage.hearts.length;
            return (
              <button
                key={stage.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectStage(stage.id)}
                className={`text-left p-3 border-2 transition flex items-center justify-between gap-2 ${
                  unlocked
                    ? isCurrent
                      ? 'bg-[#361f4f] border-[#ff66a3] text-white cursor-pointer shadow-[3px_3px_0_#0b0614]'
                      : 'bg-[#231738] border-[#4b3575] hover:border-[#ffd166] text-slate-100 cursor-pointer'
                    : 'bg-[#130d1f] border-[#291e3d] text-slate-500 cursor-not-allowed opacity-75'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className="text-[10px] text-[#ffd166] mb-1"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    {stage.shortTitle.toUpperCase()}
                  </div>
                  <div
                    className="text-base sm:text-lg leading-tight font-bold text-white"
                    style={{ fontFamily: "'VT323', monospace" }}
                  >
                    {stage.title.replace(/^Fase \d+ – /, '')}
                  </div>
                  <div
                    className="text-xs text-purple-200/75 mt-0.5"
                    style={{ fontFamily: "'VT323', monospace" }}
                  >
                    {stage.subtitle}
                  </div>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-1">
                  {unlocked ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-xs text-[#ff66a3] font-bold">
                        <Heart size={12} className="fill-[#ff2e63] text-[#ff2e63]" />
                        {best}/{maxH}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#ff2e63] text-white text-[10px]">
                        <Play size={10} className="fill-white" />
                        Jogar
                      </span>
                    </>
                  ) : (
                    <Lock size={16} className="text-slate-500" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};