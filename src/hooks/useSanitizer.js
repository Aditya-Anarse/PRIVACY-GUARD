import { useCallback, useMemo, useState } from 'react';
import { SAMPLE_DATA } from '../data/sampleData.js';
import { sanitizeCSVContent } from '../utils/csvHandler.js';
import {
  buildSanitizedFilename,
  copyToClipboard,
  downloadTextFile,
  formatAuditReportText,
  readLocalTextFile,
} from '../utils/fileHandler.js';
import { detectPII } from '../utils/piiDetector.js';
import {
  applyRedaction,
  REDACTION_MODE_INFO,
  REDACTION_MODES,
} from '../utils/redactionEngine.js';

const DEFAULT_ENABLED_CATEGORIES = {
  EMAIL: true,
  PHONE: true,
  IPV4: true,
  PAN: true,
  AADHAAR: true,
  CREDIT_CARD: true,
};

export function useSanitizer({ onNotify } = {}) {
  // Sensitive text is kept strictly in ephemeral React state (never localStorage/cookies).
  const [inputText, setInputTextRaw] = useState('');
  const [history, setHistory] = useState([]);
  const [fileName, setFileName] = useState(null);
  const [fileType, setFileType] = useState(null);
  const [redactionMode, setRedactionMode] = useState(REDACTION_MODES.PARTIAL);
  const [enabledCategories, setEnabledCategories] = useState(DEFAULT_ENABLED_CATEGORIES);
  const [customRules, setCustomRules] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanTimestamp, setLastScanTimestamp] = useState(() => new Date().toISOString());
  const [hasExplicitlyAnalyzed, setHasExplicitlyAnalyzed] = useState(false);

  const notify = useCallback(
    (message, type = 'info') => {
      if (onNotify) onNotify(message, type);
    },
    [onNotify]
  );

  const setInputText = useCallback((nextValue, options = {}) => {
    setInputTextRaw((prev) => {
      if (prev === nextValue) return prev;
      if (!options.skipHistory) {
        setHistory((h) => [...h.slice(-19), prev]);
      }
      return nextValue;
    });
    if (options.clearFileMeta) {
      setFileName(null);
      setFileType(null);
    }
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) {
        notify('Nothing to undo.', 'info');
        return h;
      }
      const previous = h[h.length - 1];
      setInputTextRaw(previous);
      notify('Reverted to previous text state.', 'info');
      return h.slice(0, -1);
    });
  }, [notify]);

  const clearAll = useCallback(() => {
    if (!inputText && !fileName) return;
    setHistory((h) => [...h.slice(-19), inputText]);
    setInputTextRaw('');
    setFileName(null);
    setFileType(null);
    setHasExplicitlyAnalyzed(false);
    setLastScanTimestamp(null);
    notify('Workspace cleared. No data retained.', 'info');
  }, [inputText, fileName, notify]);

  const resetAll = useCallback(() => {
    setHistory([]);
    setInputTextRaw('');
    setFileName(null);
    setFileType(null);
    setRedactionMode(REDACTION_MODES.PARTIAL);
    setEnabledCategories(DEFAULT_ENABLED_CATEGORIES);
    setCustomRules([]);
    setHasExplicitlyAnalyzed(false);
    setLastScanTimestamp(null);
    notify('All settings and input reset to defaults.', 'info');
  }, [notify]);

  const toggleCategory = useCallback((categoryKey) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [categoryKey]: !prev[categoryKey],
    }));
  }, []);

  const addCustomRule = useCallback(
    ({ name, pattern }) => {
      const id = `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setCustomRules((prev) => [
        ...prev,
        { id, name: name.trim(), pattern: pattern.trim(), enabled: true },
      ]);
      notify(`Custom rule "${name.trim()}" added.`, 'success');
    },
    [notify]
  );

  const toggleCustomRule = useCallback((id) => {
    setCustomRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  }, []);

  const removeCustomRule = useCallback((id) => {
    setCustomRules((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // Live deterministic client-side detection + redaction
  const detection = useMemo(() => {
    return detectPII(inputText, { enabledCategories, customRules });
  }, [inputText, enabledCategories, customRules]);

  const redaction = useMemo(() => {
    return applyRedaction(inputText, detection.entities, redactionMode);
  }, [inputText, detection.entities, redactionMode]);

  const totalDurationMs = useMemo(() => {
    return Number((detection.detectionDurationMs + redaction.redactionDurationMs).toFixed(2));
  }, [detection.detectionDurationMs, redaction.redactionDurationMs]);

  const analyzeNow = useCallback(() => {
    if (!inputText.trim()) {
      notify('Enter text or upload a .txt / .csv file before analyzing.', 'warning');
      return false;
    }
    setIsScanning(true);
    setHasExplicitlyAnalyzed(true);
    setLastScanTimestamp(new Date().toISOString());

    setTimeout(() => {
      setIsScanning(false);
      notify(
        `Local scan complete: ${detection.counts.total} valid PII entities protected (${detection.rejectedCount} rejected).`,
        'success'
      );
    }, 260);
    return true;
  }, [inputText, detection.counts.total, detection.rejectedCount, notify]);

  const loadSampleData = useCallback(() => {
    setHistory((h) => [...h.slice(-19), inputText]);
    setInputTextRaw(SAMPLE_DATA);
    setFileName('employee_sample_record.txt');
    setFileType('txt');
    setIsScanning(true);
    setHasExplicitlyAnalyzed(true);
    setLastScanTimestamp(new Date().toISOString());

    setTimeout(() => {
      setIsScanning(false);
      notify('Sample dataset loaded and analyzed locally.', 'success');
    }, 240);
  }, [inputText, notify]);

  const handleFileUpload = useCallback(
    async (file) => {
      try {
        const parsed = await readLocalTextFile(file);
        setHistory((h) => [...h.slice(-19), inputText]);
        setInputTextRaw(parsed.content);
        setFileName(parsed.name);
        setFileType(parsed.extension);
        setHasExplicitlyAnalyzed(true);
        setLastScanTimestamp(new Date().toISOString());
        notify(`Loaded "${parsed.name}" locally (${parsed.content.length.toLocaleString()} chars).`, 'success');
      } catch (err) {
        notify(err?.message || 'Failed to read file locally.', 'error');
      }
    },
    [inputText, notify]
  );

  const auditReport = useMemo(() => {
    const modeInfo = REDACTION_MODE_INFO.find((m) => m.id === redactionMode);
    return {
      timestamp: lastScanTimestamp,
      fileName: fileName || null,
      fileType: fileType || 'txt',
      redactionMode,
      redactionModeLabel: modeInfo ? `${modeInfo.title} (${modeInfo.subtitle})` : redactionMode,
      durationMs: totalDurationMs,
      characterCount: inputText.length,
      totalDetected: detection.counts.total,
      totalRedacted: redaction.redactedCount,
      rejectedCount: detection.rejectedCount,
      categoryBreakdown: detection.counts,
    };
  }, [
    lastScanTimestamp,
    fileName,
    fileType,
    redactionMode,
    totalDurationMs,
    inputText.length,
    detection.counts,
    detection.rejectedCount,
    redaction.redactedCount,
  ]);

  const downloadSanitizedTxt = useCallback(() => {
    if (!inputText.trim()) {
      notify('Nothing to download. Add and sanitize text first.', 'warning');
      return;
    }
    const name = buildSanitizedFilename(fileName, 'txt');
    downloadTextFile(redaction.sanitizedText, name, 'text/plain;charset=utf-8');
    notify(`Downloaded sanitized TXT: ${name}`, 'success');
  }, [inputText, fileName, redaction.sanitizedText, notify]);

  const downloadSanitizedCsv = useCallback(() => {
    if (!inputText.trim()) {
      notify('Nothing to download. Add or upload CSV data first.', 'warning');
      return;
    }
    const { csvContent, rowCount, columnCount } = sanitizeCSVContent(
      inputText,
      redactionMode,
      { enabledCategories, customRules }
    );
    const name = buildSanitizedFilename(fileName, 'csv');
    downloadTextFile(csvContent, name, 'text/csv;charset=utf-8');
    notify(
      `Downloaded sanitized CSV (${rowCount} rows × ${columnCount} cols): ${name}`,
      'success'
    );
  }, [inputText, fileName, redactionMode, enabledCategories, customRules, notify]);

  const copySanitized = useCallback(async () => {
    if (!inputText.trim()) {
      notify('Nothing to copy yet.', 'warning');
      return;
    }
    try {
      await copyToClipboard(redaction.sanitizedText);
      notify('Sanitized text copied to clipboard.', 'success');
    } catch {
      notify('Clipboard access blocked by browser permissions.', 'error');
    }
  }, [inputText, redaction.sanitizedText, notify]);

  const downloadAuditReport = useCallback(() => {
    if (!inputText.trim()) {
      notify('Run an analysis before downloading an audit report.', 'warning');
      return;
    }
    const reportText = formatAuditReportText(auditReport);
    const name = buildSanitizedFilename(fileName, 'audit');
    downloadTextFile(reportText, name, 'text/plain;charset=utf-8');
    notify(`Downloaded privacy-safe audit report: ${name}`, 'success');
  }, [inputText, auditReport, fileName, notify]);

  return {
    inputText,
    setInputText,
    canUndo: history.length > 0,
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
    hasExplicitlyAnalyzed,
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
  };
}
