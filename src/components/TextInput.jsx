import { AnimatePresence, motion } from 'framer-motion';
import {
  Database,
  Eraser,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import {
  compileCustomRule,
  CORE_CATEGORY_KEYS,
  PII_CATEGORIES,
} from '../utils/piiDetector.js';
import FileUpload from './FileUpload.jsx';

export default function TextInput({
  inputText,
  onChangeText,
  onAnalyze,
  onLoadSample,
  onClear,
  onUndo,
  onReset,
  canUndo,
  isScanning,
  fileName,
  fileType,
  onFileSelect,
  enabledCategories,
  onToggleCategory,
  customRules,
  onAddCustomRule,
  onToggleCustomRule,
  onRemoveCustomRule,
}) {
  const [showRules, setShowRules] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [rulePattern, setRulePattern] = useState('');
  const [ruleError, setRuleError] = useState('');

  const lineCount = inputText ? inputText.split(/\r?\n/).length : 0;

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onAnalyze();
    }
  };

  const handleAddRule = (e) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      setRuleError('Provide a label for the custom rule.');
      return;
    }
    const { error } = compileCustomRule({ pattern: rulePattern });
    if (error) {
      setRuleError(error);
      return;
    }
    onAddCustomRule({ name: ruleName, pattern: rulePattern });
    setRuleName('');
    setRulePattern('');
    setRuleError('');
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-white">Input Your Data</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Paste raw logs, customer records, or drop a TXT / CSV file. Press{' '}
            <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
              Ctrl + Enter
            </kbd>{' '}
            to scan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold tracking-wide text-cyan-200 transition hover:bg-cyan-500/25 active:scale-[0.98]"
          >
            <Database className="h-3.5 w-3.5" />
            <span>LOAD SAMPLE DATA</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRules((s) => !s)}
            aria-expanded={showRules}
            aria-controls="filters-regex-panel"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              showRules
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-cyan-400/40'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters &amp; Regex</span>
          </button>
        </div>
      </div>

      {/* Collapsible Detection Toggles & Custom Regex Rules */}
      <AnimatePresence>
        {showRules && (
          <motion.div
            id="filters-regex-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-4 space-y-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Active PII Detection Categories
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {CORE_CATEGORY_KEYS.map((key) => {
                    const meta = PII_CATEGORIES[key];
                    const active = enabledCategories[key] !== false;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onToggleCategory(key)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? `${meta.color.badge}`
                            : 'border-slate-800 bg-slate-900/50 text-slate-400'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            active ? 'bg-current' : 'bg-slate-600'
                          }`}
                        />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-white/5 pt-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Custom Regex Detection Rules (In-Memory)
                </div>
                <form onSubmit={handleAddRule} className="mt-2.5 grid gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    value={ruleName}
                    onChange={(e) => {
                      setRuleName(e.target.value);
                      setRuleError('');
                    }}
                    aria-label="Custom rule label"
                    placeholder="Rule label (e.g. Employee ID)"
                    className="sm:col-span-4 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={rulePattern}
                    onChange={(e) => {
                      setRulePattern(e.target.value);
                      setRuleError('');
                    }}
                    aria-label="Custom regex pattern"
                    placeholder="Regex pattern (e.g. EMP-\d{5})"
                    className="sm:col-span-6 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 font-mono text-xs text-cyan-200 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </form>
                {ruleError && (
                  <p role="alert" className="mt-1.5 text-xs text-rose-400">
                    {ruleError}
                  </p>
                )}

                {customRules.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {customRules.map((rule) => (
                      <div
                        key={rule.id}
                        className="inline-flex items-center gap-2 rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-2.5 py-1 text-xs text-fuchsia-200"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleCustomRule(rule.id)}
                          className={`font-medium ${!rule.enabled ? 'line-through opacity-50' : ''}`}
                          title="Click to toggle rule"
                        >
                          {rule.name}: <span className="font-mono text-[11px]">{rule.pattern}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomRule(rule.id)}
                          className="text-slate-400 hover:text-rose-300"
                          aria-label={`Remove ${rule.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File Upload Dropzone */}
      <div className="mt-4">
        <FileUpload
          fileName={fileName}
          fileType={fileType}
          onFileSelect={onFileSelect}
          onClearFile={onClear}
        />
      </div>

      {/* Large Text Editor */}
      <div className="relative mt-4">
        <textarea
          value={inputText}
          onChange={(e) => onChangeText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={10}
          spellCheck={false}
          placeholder="Paste text containing emails, phone numbers, IPv4 addresses, PAN, Aadhaar, or credit card numbers... Everything stays inside your browser."
          aria-label="Sensitive text input editor"
          className="cyber-scroll w-full resize-y rounded-2xl border border-slate-700/80 bg-[#040814]/90 p-4 font-mono text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none focus:ring-1 focus:ring-cyan-400/30"
        />
      </div>

      {/* Editor Footer Controls & Prominent CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400">
          <span>{inputText.length.toLocaleString()} chars</span>
          <span className="text-slate-600">•</span>
          <span>{lineCount} lines</span>
          <span className="text-slate-600">•</span>
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <ShieldAlert className="h-3.5 w-3.5" />
            In-Memory Only
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
            title="Undo last text edit"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={!inputText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:border-rose-400/40 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-500"
            title="Reset input, toggles, and rules"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onAnalyze}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-600 px-5 py-2.5 text-sm font-bold tracking-wide text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.38)] transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <Sparkles className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'SCANNING...' : 'ANALYZE & PROTECT'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
