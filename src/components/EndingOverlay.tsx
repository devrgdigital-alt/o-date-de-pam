import React from 'react';
import { Heart, Map, RotateCcw, Sparkles } from 'lucide-react';
interface EndingOverlayProps {
  herPortrait: string;
  himPortrait: string;
  totalHearts: number;
  onReplayStory: () => void;
  onOpenStageSelect: () => void;
}
export const EndingOverlay: React.FC<EndingOverlayProps> = ({
  herPortrait,
  himPortrait,
  totalHearts,
  onReplayStory,
  onOpenStageSelect,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090514]/75 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg bg-[#1d102b]/95 border-4 border-[#ffd166] shadow-[0_0_50px_rgba(255,77,141,0.45),8px_8px_0_#08040e] p-1">
        <div className="border-2 border-[#ff66a3] px-5 py-6 text-center">
          <div className="flex items-center justify-center gap-2 text-[#ffd166] mb-2">
            <Sparkles size={16} />
            <span
              className="text-xs sm:text-sm tracking-wider"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              FIM
            </span>
            <Sparkles size={16} />
          </div>
          <h2
            className="text-sm sm:text-lg text-[#ff85b3] drop-shadow-[0_3px_0_#0d0514] leading-relaxed"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            FELIZES PARA SEMPRE
          </h2>
          <p
            className="mt-2 text-lg sm:text-xl text-purple-100"
            style={{ fontFamily: "'VT323', monospace" }}
          >
            Sob o céu estrelado de Trindade, juntos vocês conquistam o mundo!
          </p>
          {/* Couple pixel portraits */}
          <div className="flex items-center justify-center gap-5 my-5">
            <div className="w-16 h-16 border-2 border-[#ff66a3] bg-[#12081c] p-1 shadow-[3px_3px_0_#08030e]">
              <img
                src={herPortrait}
                alt="Heroína"
                className="w-full h-full object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
            <Heart
              size={30}
              className="text-[#ff2e63] fill-[#ff2e63] animate-bounce drop-shadow-[0_0_12px_#ff2e63]"
            />
            <div className="w-16 h-16 border-2 border-[#ffd166] bg-[#12081c] p-1 shadow-[3px_3px_0_#08030e]">
              <img
                src={himPortrait}
                alt="Namorado"
                className="w-full h-full object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>
          {/* Total Hearts Counter */}
          <div className="inline-flex items-center gap-2.5 px-5 py-2.5 bg-[#2d1640] border-2 border-[#ff66a3] mb-5">
            <Heart size={20} className="text-[#ff2e63] fill-[#ff2e63]" />
            <span
              className="text-xs sm:text-sm text-[#ffd166]"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              CORAÇÕES: {totalHearts}
            </span>
          </div>
          {/* Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onReplayStory}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#ff2e63] hover:bg-[#ff4778] text-white border-2 border-[#ffd166] shadow-[3px_3px_0_#0a0410] cursor-pointer"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
            >
              <RotateCcw size={14} />
              <span>JOGAR NOVAMENTE</span>
            </button>
            <button
              type="button"
              onClick={onOpenStageSelect}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#311d4a] hover:bg-[#422863] text-purple-100 border-2 border-[#a78bfa] shadow-[3px_3px_0_#0a0410] cursor-pointer"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
            >
              <Map size={14} />
              <span>ESCOLHER FASE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}