import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Lock,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { PII_CATEGORIES } from '../utils/piiDetector.js';
import AuditReport from './AuditReport.jsx';
import DetectionStats from './DetectionStats.jsx';
import DiffViewer from './DiffViewer.jsx';
import RedactionModes from './RedactionModes.jsx';
import TextInput from './TextInput.jsx';

export default function SanitizerWorkspace({ sanitizer }) {
  const [entityFilter, setEntityFilter] = useState('all'); // 'all' | 'verified' | 'rejected'
  const resultsRef = useRef(null);

  const {
    inputText,
    setInputText,
    canUndo,
    undo,
    clearAll,
    resetAll,
    fileName,
    fileType,
    redactionMode,
    setRedactionMode,
    enabledCategories,
    toggleCategory,
    customRules,
    addCustomRule,
    toggleCustomRule,
    removeCustomRule,
    isScanning,
    detection,
    redaction,
    totalDurationMs,
    auditReport,
    analyzeNow,
    loadSampleData,
    handleFileUpload,
    downloadSanitizedTxt,
    downloadSanitizedCsv,
    copySanitized,
    downloadAuditReport,
  } = sanitizer;

  const combinedRows = [
    ...redaction.redactedEntities.map((item) => ({
      ...item,
      kind: 'verified',
    })),
    ...detection.rejected.map((item) => ({
      ...item,
      replacement: 'Not Redacted (Rejected)',
      kind: 'rejected',
    })),
  ].sort((a, b) => a.start - b.start);

  const visibleRows = combinedRows.filter((row) => {
    if (entityFilter === 'verified') return row.kind === 'verified';
    if (entityFilter === 'rejected') return row.kind === 'rejected';
    return true;
  });

  const handleAnalyze = () => {
    const ok = analyzeNow();
    if (ok && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <section id="sanitizer" className="relative py-14 sm:py-20">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Local Privacy Indicator */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold tracking-widest text-cyan-300 uppercase">
              <Cpu className="h-3.5 w-3.5" />
              <span>Interactive Sanitization Workspace</span>
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Inspect, Validate &amp; Redact Locally
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
              <Lock className="h-3.5 w-3.5" />
              <span>100% LOCAL PROCESSING</span>
            </div>
            <div className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 font-mono text-xs text-slate-300">
              Latency: <span className="text-cyan-300">{totalDurationMs} ms</span>
            </div>
          </div>
        </motion.div>

        {/* Live Detection Statistics */}
        <DetectionStats
          counts={detection.counts}
          rejectedCount={detection.rejectedCount}
        />

        {/* Input + Detection Inspector Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <TextInput
              inputText={inputText}
              onChangeText={(val) => setInputText(val)}
              onAnalyze={handleAnalyze}
              onLoadSample={loadSampleData}
              onClear={clearAll}
              onUndo={undo}
              onReset={resetAll}
              canUndo={canUndo}
              isScanning={isScanning}
              fileName={fileName}
              fileType={fileType}
              onFileSelect={handleFileUpload}
              enabledCategories={enabledCategories}
              onToggleCategory={toggleCategory}
              customRules={customRules}
              onAddCustomRule={addCustomRule}
              onToggleCustomRule={toggleCustomRule}
              onRemoveCustomRule={removeCustomRule}
            />
          </div>

          {/* Detection Panel */}
          <div ref={resultsRef} className="glass-panel flex min-w-0 flex-col rounded-3xl p-5 sm:p-6 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <ScanSearch className="h-4 w-4 text-cyan-400" />
                  <h3 className="font-display text-lg font-bold text-white">
                    Detection &amp; Validation Panel
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Category, matched text, document position &amp; checksum status.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter detected entities"
                className="flex items-center rounded-lg border border-slate-800 bg-slate-950/70 p-0.5 text-[11px]"
              >
                {[
                  { id: 'all', label: `All (${combinedRows.length})` },
                  { id: 'verified', label: `Valid (${redaction.redactedEntities.length})` },
                  { id: 'rejected', label: `Rejected (${detection.rejected.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={entityFilter === tab.id}
                    onClick={() => setEntityFilter(tab.id)}
                    className={`rounded-md px-2 py-1 font-medium transition ${
                      entityFilter === tab.id
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {visibleRows.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-900/80 text-slate-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-300">
                  {inputText
                    ? 'No entities match the current filter.'
                    : 'No entities detected yet'}
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Load sample data or enter text containing emails, phones, PAN, Aadhaar, IPv4, or card numbers.
                </p>
              </div>
            ) : (
              <div className="cyber-scroll mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1 max-h-[430px]">
                {visibleRows.map((item) => {
                  const cat = PII_CATEGORIES[item.category] || PII_CATEGORIES.CUSTOM;
                  const isRejected = item.kind === 'rejected';

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-3.5 transition ${
                        isRejected
                          ? 'border-rose-500/30 bg-rose-950/20'
                          : 'border-white/5 bg-[#040814]/80 hover:border-cyan-400/25'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.color.badge}`}
                        >
                          {item.categoryLabel}
                        </span>

                        {isRejected ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                            <AlertTriangle className="h-3 w-3" />
                            Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            {item.validationStatus}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 font-mono text-xs break-all text-slate-100">
                        {item.value}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="font-mono">
                          Ln {item.line}, Col {item.column} (idx {item.start}–{item.end})
                        </span>
                        <span className={isRejected ? 'text-rose-300' : 'text-cyan-300'}>
                          {item.validationReason}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Three Redaction Modes */}
        <RedactionModes
          selectedMode={redactionMode}
          onSelectMode={setRedactionMode}
        />

        {/* Side-by-Side Diff Viewer */}
        <DiffViewer
          inputText={inputText}
          segments={redaction.segments}
          onCopySanitized={copySanitized}
        />

        {/* Audit Report & Export */}
        <AuditReport
          auditReport={auditReport}
          hasInput={Boolean(inputText.trim())}
          onDownloadTxt={downloadSanitizedTxt}
          onDownloadCsv={downloadSanitizedCsv}
          onCopySanitized={copySanitized}
          onDownloadAudit={downloadAuditReport}
        />
      </div>
    </section>
  );
}
