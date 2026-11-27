/**
 * Browser-native File reading, downloading, clipboard copy, and privacy-safe audit report formatting.
 * Zero server uploads; zero original PII stored in logs or reports.
 */

import { PII_CATEGORIES } from './piiDetector.js';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit for smooth browser processing

/**
 * Read a local File object into UTF-8 text using browser FileReader / File.text().
 * @param {File} file
 * @returns {Promise<{ name: string, size: number, extension: string, content: string }>}
 */
export async function readLocalTextFile(file) {
  if (!file) {
    throw new Error('No file provided.');
  }

  const lowerName = file.name.toLowerCase();
  const isSupported = lowerName.endsWith('.txt') || lowerName.endsWith('.csv');
  if (!isSupported) {
    throw new Error('Unsupported file format. Please upload a .txt or .csv file.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 5 MB browser processing limit.');
  }

  const content = await file.text();
  return {
    name: file.name,
    size: file.size,
    extension: lowerName.endsWith('.csv') ? 'csv' : 'txt',
    content,
  };
}

/**
 * Trigger a client-side file download via Blob and object URL.
 * @param {string} content
 * @param {string} filename
 * @param {string} [mimeType]
 */
export function downloadTextFile(content, filename, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Copy sanitized text to clipboard cleanly.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(text) {
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

/**
 * Build a privacy-safe audit report (strictly excludes original unredacted PII).
 * @param {object} audit
 * @returns {string}
 */
export function formatAuditReportText(audit) {
  const lines = [
    '============================================================',
    'PRIVACY GUARD — CLIENT-SIDE SANITIZATION AUDIT REPORT',
    '============================================================',
    `Timestamp:            ${audit.timestamp}`,
    `Processing Mode:      100% Local Browser Engine (Zero Server Exposure)`,
    `Source File:          ${audit.fileName || 'Direct Text Input'}`,
    `Redaction Mode:       ${audit.redactionModeLabel}`,
    `Processing Duration:  ${audit.durationMs} ms`,
    `Input Length:         ${audit.characterCount} characters`,
    '------------------------------------------------------------',
    `Total Entities Detected:  ${audit.totalDetected}`,
    `Total Entities Redacted:  ${audit.totalRedacted}`,
    `Rejected Candidates:      ${audit.rejectedCount} (e.g., failed Luhn/format check)`,
    '------------------------------------------------------------',
    'CATEGORY BREAKDOWN:',
  ];

  for (const [catKey, count] of Object.entries(audit.categoryBreakdown || {})) {
    if (catKey === 'total') continue;
    const label = PII_CATEGORIES[catKey]?.label || catKey;
    lines.push(`  - ${label.padEnd(20, ' ')} ${count}`);
  }

  lines.push('------------------------------------------------------------');
  lines.push('PRIVACY COMPLIANCE NOTE:');
  lines.push('  Original sensitive values are intentionally omitted from');
  lines.push('  this audit log. All scanning and redaction executed locally.');
  lines.push('============================================================');

  return lines.join('\n');
}

/**
 * Build a safe output filename preserving the uploaded base name when available.
 * @param {string | null} sourceFileName
 * @param {'txt' | 'csv' | 'audit'} targetType
 */
export function buildSanitizedFilename(sourceFileName, targetType) {
  const base = sourceFileName
    ? sourceFileName.replace(/\.(txt|csv)$/i, '').replace(/[^a-zA-Z0-9_-]/g, '_')
    : 'privacy_guard';

  if (targetType === 'audit') {
    return `${base}_audit_report.txt`;
  }
  return `${base}_sanitized.${targetType}`;
}
