import {
  BarChart3,
  Clock,
  Copy,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { memo } from 'react';
import { CORE_CATEGORY_KEYS, PII_CATEGORIES } from '../utils/piiDetector.js';

function AuditReport({
  auditReport,
  hasInput,
  onDownloadTxt,
  onDownloadCsv,
  onCopySanitized,
  onDownloadAudit,
}) {
  const categoryKeys = [...CORE_CATEGORY_KEYS];
  if ((auditReport.categoryBreakdown?.CUSTOM || 0) > 0) {
    categoryKeys.push('CUSTOM');
  }

  const maxCategoryCount = Math.max(
    1,
    ...categoryKeys.map((k) => auditReport.categoryBreakdown?.[k] || 0)
  );

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/5 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-cyan-400" />
            <h3 className="font-display text-xl font-bold text-white">
              Sanitization Audit Report &amp; Export
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Zero-exposure compliance summary. Original PII values are never included in audit logs.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>100% LOCAL PROCESSING</span>
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Audit Metadata Summary */}
        <div className="space-y-3 lg:col-span-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/5 bg-[#040814]/80 p-3.5">
              <div className="text-[11px] text-slate-400">Total Detected</div>
              <div className="mt-1 font-display text-2xl font-bold text-cyan-300">
                {auditReport.totalDetected}
              </div>
            </div>
            <div className="rounded-2xl border border-white/5 bg-[#040814]/80 p-3.5">
              <div className="text-[11px] text-slate-400">Total Redacted</div>
              <div className="mt-1 font-display text-2xl font-bold text-emerald-300">
                {auditReport.totalRedacted}
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-white/5 bg-[#040814]/80 p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Redaction Mode</span>
              <span className="font-medium text-cyan-200">{auditReport.redactionModeLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                Processing Duration
              </span>
              <span className="font-mono text-slate-200">{auditReport.durationMs} ms</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Source File</span>
              <span className="max-w-[190px] truncate font-mono text-slate-200">
                {auditReport.fileName || 'Direct Text Input'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Timestamp</span>
              <span className="font-mono text-[11px] text-slate-300">
                {auditReport.timestamp
                  ? new Date(auditReport.timestamp).toLocaleString()
                  : 'Not yet scanned'}
              </span>
            </div>
          </div>
        </div>

        {/* Visual PII Distribution Chart */}
        <div className="rounded-2xl border border-white/5 bg-[#040814]/80 p-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              PII Category Distribution
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {auditReport.totalDetected} verified items
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {categoryKeys.map((key) => {
              const cat = PII_CATEGORIES[key];
              const count = auditReport.categoryBreakdown?.[key] || 0;
              const pct = auditReport.totalDetected
                ? Math.round((count / auditReport.totalDetected) * 100)
                : 0;
              const barWidth = count > 0 ? Math.max(6, (count / maxCategoryCount) * 100) : 0;

              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">{cat.label}</span>
                    <span className="font-mono text-slate-400">
                      {count} <span className="text-slate-500">({pct}%)</span>
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${cat.label} share`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: cat.color.bar,
                        boxShadow: count > 0 ? `0 0 12px ${cat.color.bar}66` : 'none',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-5">
        <p className="text-xs text-slate-400">
          All exports contain sanitized content only. CSV exports preserve columns, rows, and delimiters.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onDownloadTxt}
            disabled={!hasInput}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-4 py-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileText className="h-4 w-4" />
            <span>Download Sanitized TXT</span>
          </button>

          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={!hasInput}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Download Sanitized CSV</span>
          </button>

          <button
            type="button"
            onClick={onCopySanitized}
            disabled={!hasInput}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Copy className="h-4 w-4" />
            <span>Copy Sanitized Text</span>
          </button>

          <button
            type="button"
            onClick={onDownloadAudit}
            disabled={!hasInput}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.25)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileCheck2 className="h-4 w-4" />
            <span>Download Audit Report</span>
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(AuditReport);
