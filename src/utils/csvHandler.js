/**
 * Browser-native RFC-4180 compliant CSV parser, delimiter detector, and sanitizer.
 * Preserves columns, rows, delimiters, and quoting while sanitizing cell values locally
 * and neutralizing spreadsheet formula injection (CWE-1236).
 */

import { detectPII } from './piiDetector.js';
import { applyRedaction, createPseudonymizer } from './redactionEngine.js';

const FORMULA_INJECTION_REGEX = /^[\t\r ]*[=+\-@]|^[\t\r]/;

/**
 * Neutralize potential CSV/Spreadsheet formula injection payloads (=, +, -, @, leading tab/CR).
 * @param {string} value
 * @returns {string}
 */
export function neutralizeCSVFormula(value) {
  const str = String(value ?? '');
  if (!str) return str;
  if (FORMULA_INJECTION_REGEX.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Detect the dominant delimiter in a CSV string (, ; \t |).
 * @param {string} text
 * @returns {string}
 */
export function detectDelimiter(text) {
  const sampleLines = String(text || '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .slice(0, 10);

  if (sampleLines.length === 0) return ',';

  const candidates = [',', ';', '\t', '|'];
  let bestDelim = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleLines.map((line) => {
      let count = 0;
      let inQuotes = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === delim && !inQuotes) {
          count += 1;
        }
      }
      return count;
    });

    const nonZero = counts.filter((c) => c > 0);
    if (nonZero.length === 0) continue;

    // Reward consistent column counts across lines
    const first = counts[0];
    const consistency = counts.filter((c) => c === first && c > 0).length;
    const score = consistency * 10 + first;
    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }

  return bestDelim;
}

/**
 * Parse CSV text into rows of cell strings, preserving line endings and delimiter metadata.
 * @param {string} text
 * @param {string} [delimiter]
 * @returns {{ rows: string[][], delimiter: string, lineEnding: string }}
 */
export function parseCSV(text, delimiter) {
  const source = String(text || '');
  const detectedDelimiter = delimiter || detectDelimiter(source);
  const lineEnding = source.includes('\r\n') ? '\r\n' : '\n';

  if (!source) {
    return { rows: [], delimiter: detectedDelimiter, lineEnding };
  }

  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === detectedDelimiter) {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return {
    rows,
    delimiter: detectedDelimiter,
    lineEnding,
  };
}

/**
 * Serialize a cell safely using the active CSV delimiter and formula-injection protection.
 * @param {string} value
 * @param {string} delimiter
 * @param {{ preventFormulaInjection?: boolean }} [options]
 * @returns {string}
 */
export function escapeCSVCell(value, delimiter, options = {}) {
  const { preventFormulaInjection = true } = options;
  const raw = String(value ?? '');
  const str = preventFormulaInjection ? neutralizeCSVFormula(raw) : raw;

  const mustQuote =
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r') ||
    (preventFormulaInjection && str !== raw);

  if (!mustQuote) return str;
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Serialize rows back to CSV string preserving delimiter and line endings.
 * @param {string[][]} rows
 * @param {string} delimiter
 * @param {string} [lineEnding]
 * @param {{ preventFormulaInjection?: boolean }} [options]
 * @returns {string}
 */
export function serializeCSV(rows, delimiter = ',', lineEnding = '\n', options = {}) {
  return rows
    .map((row) => row.map((cell) => escapeCSVCell(cell, delimiter, options)).join(delimiter))
    .join(lineEnding);
}

/**
 * Sanitize a CSV document cell-by-cell while preserving structure, pseudonym consistency,
 * and spreadsheet formula-injection neutralization.
 * @param {string} text
 * @param {string} mode
 * @param {object} detectorOptions
 * @returns {{ csvContent: string, rowCount: number, columnCount: number, delimiter: string }}
 */
export function sanitizeCSVContent(text, mode, detectorOptions = {}) {
  const { rows, delimiter, lineEnding } = parseCSV(text);
  const sharedPseudonymizer = createPseudonymizer();

  const sanitizedRows = rows.map((row) =>
    row.map((cell) => {
      if (!cell) return cell;
      const { entities } = detectPII(cell, detectorOptions);
      if (entities.length === 0) return cell;
      const { sanitizedText } = applyRedaction(cell, entities, mode, sharedPseudonymizer);
      return sanitizedText;
    })
  );

  const maxCols = rows.reduce((max, r) => Math.max(max, r.length), 0);

  return {
    csvContent: serializeCSV(sanitizedRows, delimiter, lineEnding),
    rowCount: rows.length,
    columnCount: maxCols,
    delimiter,
  };
}
