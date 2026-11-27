import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [editorState, setEditorState] = useState({ text: '', history: [] });
  const [fileName, setFileName] = useState(null);
  const [fileType, setFileType] = useState(null);
  const [redactionMode, setRedactionMode] = useState(REDACTION_MODES.PARTIAL);
  const [enabledCategories, setEnabledCategories] = useState(DEFAULT_ENABLED_CATEGORIES);
  const [customRules, setCustomRules] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanTimestamp, setLastScanTimestamp] = useState(null);
  const [hasExplicitlyAnalyzed, setHasExplicitlyAnalyzed] = useState(false);

  const scanTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) {
        clearTimeout(scanTimerRef.current);
      }
    };
  }, []);

  const inputText = editorState.text;

  const notify = useCallback(
    (message, type = 'info') => {
      if (onNotify) onNotify(message, type);
    },
    [onNotify]
  );

  const setInputText = useCallback((nextValue, options = {}) => {
    const normalized = typeof nextValue === 'string' ? nextValue : String(nextValue ?? '');
    setEditorState((prev) => {
      if (prev.text === normalized) return prev;
      const nextHistory = options.skipHistory
        ? prev.history
        : [...prev.history.slice(-19), prev.text];
      return { text: normalized, history: nextHistory };
    });
    if (options.clearFileMeta) {
      setFileName(null);
      setFileType(null);
    }
  }, []);

  const undo = useCallback(() => {
    setEditorState((prev) => {
      if (prev.history.length === 0) {
        return prev;
      }
      const previous = prev.history[prev.history.length - 1];
      return {
        text: previous,
        history: prev.history.slice(0, -1),
      };
    });
    if (editorState.history.length === 0) {
      notify('Nothing to undo.', 'info');
    } else {
      notify('Reverted to previous text state.', 'info');
    }
  }, [editorState.history.length, notify]);

  const clearAll = useCallback(() => {
    setEditorState((prev) => {
      if (!prev.text && !fileName) return prev;
      return {
        text: '',
        history: [...prev.history.slice(-19), prev.text],
      };
    });
    setFileName(null);
    setFileType(null);
    setHasExplicitlyAnalyzed(false);
    setLastScanTimestamp(null);
    notify('Workspace cleared. No data retained.', 'info');
  }, [fileName, notify]);

  const resetAll = useCallback(() => {
    setEditorState({ text: '', history: [] });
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

  const triggerScanAnimation = useCallback(
    (message) => {
      if (scanTimerRef.current) {
        clearTimeout(scanTimerRef.current);
      }
      setIsScanning(true);
      scanTimerRef.current = setTimeout(() => {
        setIsScanning(false);
        scanTimerRef.current = null;
        if (message) {
          notify(message, 'success');
        }
      }, 240);
    },
    [notify]
  );

  const analyzeNow = useCallback(() => {
    if (!inputText.trim()) {
      notify('Enter text or upload a .txt / .csv file before analyzing.', 'warning');
      return false;
    }
    setHasExplicitlyAnalyzed(true);
    setLastScanTimestamp(new Date().toISOString());
    triggerScanAnimation(
      `Local scan complete: ${detection.counts.total} valid PII entities protected (${detection.rejectedCount} rejected).`
    );
    return true;
  }, [inputText, detection.counts.total, detection.rejectedCount, notify, triggerScanAnimation]);

  const loadSampleData = useCallback(() => {
    setEditorState((prev) => ({
      text: SAMPLE_DATA,
      history: [...prev.history.slice(-19), prev.text],
    }));
    setFileName('employee_sample_record.txt');
    setFileType('txt');
    setHasExplicitlyAnalyzed(true);
    setLastScanTimestamp(new Date().toISOString());
    triggerScanAnimation('Sample dataset loaded and analyzed locally.');
  }, [triggerScanAnimation]);

  const handleFileUpload = useCallback(
    async (file) => {
      try {
        const parsed = await readLocalTextFile(file);
        setEditorState((prev) => ({
          text: parsed.content,
          history: [...prev.history.slice(-19), prev.text],
        }));
        setFileName(parsed.name);
        setFileType(parsed.extension);
        setHasExplicitlyAnalyzed(true);
        setLastScanTimestamp(new Date().toISOString());
        notify(
          `Loaded "${parsed.name}" locally (${parsed.content.length.toLocaleString()} chars).`,
          'success'
        );
      } catch (err) {
        notify(err?.message || 'Failed to read file locally.', 'error');
      }
    },
    [notify]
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
    canUndo: editorState.history.length > 0,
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
