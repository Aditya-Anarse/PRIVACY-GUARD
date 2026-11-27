import { motion } from 'framer-motion';
import { Check, EyeOff, KeyRound, Shield } from 'lucide-react';
import { memo } from 'react';
import { REDACTION_MODE_INFO, REDACTION_MODES } from '../utils/redactionEngine.js';

const MODE_ICONS = {
  [REDACTION_MODES.FULL]: Shield,
  [REDACTION_MODES.PARTIAL]: EyeOff,
  [REDACTION_MODES.PSEUDONYM]: KeyRound,
};

function RedactionModes({ selectedMode, onSelectMode }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Select Redaction Mode</h3>
          <p className="text-xs text-slate-400">
            Switching modes updates the live diff viewer and export payloads instantaneously.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {REDACTION_MODE_INFO.map((mode, idx) => {
          const isSelected = selectedMode === mode.id;
          const Icon = MODE_ICONS[mode.id] || Shield;

          return (
            <motion.button
              key={mode.id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onSelectMode(mode.id)}
              aria-pressed={isSelected}
              className={`relative flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                isSelected
                  ? 'border-cyan-400/70 bg-cyan-500/12 shadow-[0_0_28px_rgba(34,211,238,0.2)]'
                  : 'glass-panel border-slate-800/80 hover:border-cyan-400/35'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                        isSelected
                          ? 'border-cyan-400/50 bg-cyan-400/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[10px] font-mono tracking-wider text-cyan-400 uppercase">
                        MODE 0{idx + 1} • {mode.subtitle}
                      </div>
                      <div className="font-display text-base font-bold text-white">
                        {mode.title}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-400 text-slate-950">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">{mode.description}</p>
              </div>

              <div className="mt-4 rounded-xl border border-white/5 bg-[#040814]/80 p-3 font-mono text-[11px]">
                <div className="text-slate-400">
                  Original: <span className="text-slate-200">{mode.exampleOriginal}</span>
                </div>
                <div className="mt-1 text-cyan-300">
                  Output: <span className="font-semibold text-cyan-200">{mode.exampleOutput}</span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export default memo(RedactionModes);
