import { ArrowLeftRight, Copy, Link2, ShieldCheck } from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { CORE_CATEGORY_KEYS, PII_CATEGORIES } from '../utils/piiDetector.js';

function DiffViewer({ inputText, segments, onCopySanitized }) {
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const syncingRef = useRef(false);
  const [syncScroll, setSyncScroll] = useState(true);

  const handleScroll = (source) => {
    if (!syncScroll || syncingRef.current) return;
    const srcEl = source === 'left' ? leftRef.current : rightRef.current;
    const dstEl = source === 'left' ? rightRef.current : leftRef.current;
    if (!srcEl || !dstEl) return;

    syncingRef.current = true;
    const maxSrc = srcEl.scrollHeight - srcEl.clientHeight;
    const maxDst = dstEl.scrollHeight - dstEl.clientHeight;
    if (maxSrc > 0 && maxDst > 0) {
      dstEl.scrollTop = (srcEl.scrollTop / maxSrc) * maxDst;
    } else {
      dstEl.scrollTop = srcEl.scrollTop;
    }
    requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-lg font-bold text-white">
              Live Side-by-Side Comparison
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Color-coded entity diff between original input and sanitized output.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSyncScroll((s) => !s)}
            aria-pressed={syncScroll}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              syncScroll
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Sync Scroll {syncScroll ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onCopySanitized}
            disabled={!inputText}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Sanitized</span>
          </button>
        </div>
      </div>

      {/* Category Color Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {CORE_CATEGORY_KEYS.map((key) => {
          const cat = PII_CATEGORIES[key];
          return (
            <span
              key={key}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cat.color.badge}`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: cat.color.bar }}
              />
              {cat.shortLabel}
            </span>
          );
        })}
      </div>

      {/* Split View */}
      {!inputText ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-[#040814]/70 px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="mt-3 font-display text-base font-semibold text-slate-200">
            Awaiting Local Data Input
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Paste text above, drop a TXT/CSV file, or click{' '}
            <span className="text-cyan-300 font-semibold">LOAD SAMPLE DATA</span> to inspect live
            entity highlighting and side-by-side redaction.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {/* LEFT: ORIGINAL */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#040814]/90">
            <div className="flex items-center justify-between border-b border-white/5 bg-slate-950/70 px-4 py-2.5">
              <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Original Text
              </span>
              <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-mono text-rose-300">
                UNREDACTED VIEW
              </span>
            </div>
            <div
              ref={leftRef}
              onScroll={() => handleScroll('left')}
              role="region"
              aria-label="Original unredacted text"
              tabIndex={0}
              className="cyber-scroll h-72 overflow-y-auto p-4 font-mono text-[13px] leading-7 whitespace-pre-wrap break-words text-slate-200"
            >
              {segments.map((seg, i) => {
                if (seg.type === 'text') {
                  return <span key={`orig-t-${i}`}>{seg.original}</span>;
                }
                const cat = PII_CATEGORIES[seg.category] || PII_CATEGORIES.CUSTOM;
                return (
                  <mark
                    key={`orig-p-${seg.id || i}`}
                    title={`${seg.categoryLabel}: ${seg.validationReason || 'Verified'}`}
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 align-baseline ${cat.color.bg} ${cat.color.border} ${cat.color.text}`}
                  >
                    <span>{seg.original}</span>
                    <span className="rounded bg-black/35 px-1 text-[9px] font-semibold uppercase tracking-wider opacity-90">
                      {cat.shortLabel}
                    </span>
                  </mark>
                );
              })}
            </div>
          </div>

          {/* RIGHT: SANITIZED */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-cyan-500/25 bg-[#040814]/90">
            <div className="flex items-center justify-between border-b border-white/5 bg-slate-950/70 px-4 py-2.5">
              <span className="text-xs font-semibold tracking-wider text-cyan-200 uppercase">
                Sanitized Text
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
                SAFE OUTPUT
              </span>
            </div>
            <div
              ref={rightRef}
              onScroll={() => handleScroll('right')}
              role="region"
              aria-label="Sanitized output text"
              tabIndex={0}
              className="cyber-scroll h-72 overflow-y-auto p-4 font-mono text-[13px] leading-7 whitespace-pre-wrap break-words text-slate-200"
            >
              {segments.map((seg, i) => {
                if (seg.type === 'text') {
                  return <span key={`san-t-${i}`}>{seg.sanitized}</span>;
                }
                const cat = PII_CATEGORIES[seg.category] || PII_CATEGORIES.CUSTOM;
                return (
                  <mark
                    key={`san-p-${seg.id || i}`}
                    title={`Redacted ${seg.categoryLabel}`}
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-semibold align-baseline ${cat.color.bg} ${cat.color.border} ${cat.color.text}`}
                  >
                    <span>{seg.sanitized}</span>
                    <span className="rounded bg-black/35 px-1 text-[9px] font-semibold uppercase tracking-wider opacity-90">
                      {cat.shortLabel}
                    </span>
                  </mark>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(DiffViewer);
