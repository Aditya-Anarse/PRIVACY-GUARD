/**
 * Client-side PII Detection Engine.
 * Detects, validates, and resolves overlaps in O(N log N) across 6 core PII categories plus custom regex rules.
 */

import { validateCreditCard } from './luhnAlgorithm.js';
import {
  validateAadhaar,
  validateEmail,
  validateIPv4,
  validatePAN,
  validatePhone,
} from './validators.js';

export const PII_CATEGORIES = {
  EMAIL: {
    id: 'EMAIL',
    label: 'Email Address',
    shortLabel: 'Email',
    prefix: 'USER',
    priority: 4,
    color: {
      text: 'text-cyan-300',
      bg: 'bg-cyan-500/15',
      border: 'border-cyan-400/40',
      badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
      bar: '#22d3ee',
      glow: 'shadow-[0_0_12px_rgba(34,211,238,0.2)]',
    },
  },
  PHONE: {
    id: 'PHONE',
    label: 'Phone Number',
    shortLabel: 'Phone',
    prefix: 'PHONE',
    priority: 2,
    color: {
      text: 'text-sky-300',
      bg: 'bg-sky-500/15',
      border: 'border-sky-400/40',
      badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
      bar: '#38bdf8',
      glow: 'shadow-[0_0_12px_rgba(56,189,248,0.2)]',
    },
  },
  IPV4: {
    id: 'IPV4',
    label: 'IPv4 Address',
    shortLabel: 'IPv4',
    prefix: 'IP',
    priority: 3,
    color: {
      text: 'text-indigo-300',
      bg: 'bg-indigo-500/15',
      border: 'border-indigo-400/40',
      badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
      bar: '#818cf8',
      glow: 'shadow-[0_0_12px_rgba(129,140,248,0.2)]',
    },
  },
  PAN: {
    id: 'PAN',
    label: 'Indian PAN',
    shortLabel: 'PAN',
    prefix: 'PAN',
    priority: 5,
    color: {
      text: 'text-violet-300',
      bg: 'bg-violet-500/15',
      border: 'border-violet-400/40',
      badge: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
      bar: '#a78bfa',
      glow: 'shadow-[0_0_12px_rgba(167,139,250,0.2)]',
    },
  },
  AADHAAR: {
    id: 'AADHAAR',
    label: 'Aadhaar Number',
    shortLabel: 'Aadhaar',
    prefix: 'AADHAAR',
    priority: 6,
    color: {
      text: 'text-emerald-300',
      bg: 'bg-emerald-500/15',
      border: 'border-emerald-400/40',
      badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
      bar: '#34d399',
      glow: 'shadow-[0_0_12px_rgba(52,211,153,0.2)]',
    },
  },
  CREDIT_CARD: {
    id: 'CREDIT_CARD',
    label: 'Credit Card',
    shortLabel: 'Card',
    prefix: 'CARD',
    priority: 7,
    color: {
      text: 'text-amber-300',
      bg: 'bg-amber-500/15',
      border: 'border-amber-400/40',
      badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
      bar: '#fbbf24',
      glow: 'shadow-[0_0_12px_rgba(251,191,36,0.2)]',
    },
  },
  CUSTOM: {
    id: 'CUSTOM',
    label: 'Custom Rule',
    shortLabel: 'Custom',
    prefix: 'CUSTOM',
    priority: 1,
    color: {
      text: 'text-fuchsia-300',
      bg: 'bg-fuchsia-500/15',
      border: 'border-fuchsia-400/40',
      badge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40',
      bar: '#e879f9',
      glow: 'shadow-[0_0_12px_rgba(232,121,249,0.2)]',
    },
  },
};

export const CORE_CATEGORY_KEYS = [
  'EMAIL',
  'PHONE',
  'IPV4',
  'PAN',
  'AADHAAR',
  'CREDIT_CARD',
];

const BUILTIN_PATTERNS = [
  {
    category: 'CREDIT_CARD',
    regex: /(?<![\d.A-Za-z])(?:\d[ -]?){12,18}\d(?!\.\d|[\dA-Za-z])/g,
    validate: validateCreditCard,
  },
  {
    category: 'AADHAAR',
    regex: /(?<![\d.]|\d{4}[ -])(?:\d{4}[ -]\d{4}[ -]\d{4}|\d{12})(?!\.\d|\d|[ -]\d{4})/g,
    validate: validateAadhaar,
  },
  {
    category: 'PAN',
    regex: /(?<![A-Za-z0-9])[A-Z]{5}[0-9]{4}[A-Z](?![A-Za-z0-9])/g,
    validate: validatePAN,
  },
  {
    category: 'EMAIL',
    regex: /(?<![A-Za-z0-9._%+-])[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?![A-Za-z0-9])/g,
    validate: validateEmail,
  },
  {
    category: 'IPV4',
    regex: /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?!\.\d|\d)/g,
    validate: validateIPv4,
  },
  {
    category: 'PHONE',
    regex:
      /(?<![\dA-Za-z])(?:\+\d{1,3}[ .-]?(?:\(\d{1,4}\)[ .-]?)?(?:\d[ .-]?){9,13}\d|\(\d{3}\)[ .-]?\d{3}[ .-]?\d{4}|(?:0[ .-]?)?[6-9]\d{4}[ .-]?\d{5}|(?:0[ .-]?)?[6-9]\d{9}|\d{3}[ .-]\d{3}[ .-]\d{4})(?![\dA-Za-z])/g,
    validate: validatePhone,
  },
];

const MAX_CUSTOM_PATTERN_LENGTH = 200;
const MAX_CUSTOM_RULES = 25;
const MAX_MATCHES_PER_PATTERN = 10000;
const NESTED_QUANTIFIER_REGEX = /\([^)]*[+*?][^)]*\)[+*?{]/;

/**
 * Compute 1-based line and column number for a character offset via binary search.
 * @param {number[]} lineStarts
 * @param {number} index
 * @returns {{ line: number, column: number }}
 */
function getLineAndColumn(lineStarts, index) {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lineStarts[mid] <= index) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  const lineIdx = Math.max(0, high);
  return {
    line: lineIdx + 1,
    column: index - lineStarts[lineIdx] + 1,
  };
}

function buildLineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '\n') {
      starts.push(i + 1);
    }
  }
  return starts;
}

/**
 * Insert candidate into a start-sorted disjoint interval array in O(log N) lookup.
 * Returns true if inserted (no overlap), false if it overlaps an existing interval.
 * @param {Array} sortedAccepted
 * @param {object} cand
 * @returns {boolean}
 */
function insertIfDisjoint(sortedAccepted, cand) {
  let low = 0;
  let high = sortedAccepted.length;

  while (low < high) {
    const mid = (low + high) >> 1;
    if (sortedAccepted[mid].start < cand.start) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  // Check immediate predecessor interval
  if (low > 0 && sortedAccepted[low - 1].end > cand.start) {
    return false;
  }
  // Check immediate successor interval
  if (low < sortedAccepted.length && sortedAccepted[low].start < cand.end) {
    return false;
  }

  sortedAccepted.splice(low, 0, cand);
  return true;
}

/**
 * Safely compile a user-defined custom regex rule with ReDoS guardrails.
 * @param {{ id?: string, name?: string, pattern: string, flags?: string }} rule
 * @returns {{ regex: RegExp | null, error: string | null }}
 */
export function compileCustomRule(rule) {
  try {
    const pattern = String(rule?.pattern || '').trim();
    if (!pattern) {
      return { regex: null, error: 'Pattern cannot be empty.' };
    }
    if (pattern.length > MAX_CUSTOM_PATTERN_LENGTH) {
      return {
        regex: null,
        error: `Pattern exceeds maximum length of ${MAX_CUSTOM_PATTERN_LENGTH} characters.`,
      };
    }
    if (NESTED_QUANTIFIER_REGEX.test(pattern)) {
      return {
        regex: null,
        error: 'Nested quantifiers are disallowed to prevent regex backtracking.',
      };
    }

    const rawFlags = String(rule?.flags || 'g').replace(/[^gimsuy]/g, '');
    const flags = rawFlags.includes('g') ? rawFlags : `${rawFlags}g`;
    const regex = new RegExp(pattern, flags);

    // Reject patterns that match empty string unconditionally
    if (regex.test('')) {
      return {
        regex: null,
        error: 'Pattern must not match empty strings.',
      };
    }
    regex.lastIndex = 0;

    return { regex, error: null };
  } catch (err) {
    return { regex: null, error: err?.message || 'Invalid regular expression.' };
  }
}

/**
 * Scan input text locally and return validated entities, rejected candidates, and counts.
 * @param {string} text
 * @param {{ enabledCategories?: Record<string, boolean>, customRules?: Array<{ id: string, name: string, pattern: string, enabled?: boolean }> }} [options]
 */
export function detectPII(text, options = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const source = typeof text === 'string' ? text : String(text ?? '');

  const enabledCategories = options.enabledCategories || {
    EMAIL: true,
    PHONE: true,
    IPV4: true,
    PAN: true,
    AADHAAR: true,
    CREDIT_CARD: true,
  };
  const customRules = Array.isArray(options.customRules)
    ? options.customRules.slice(0, MAX_CUSTOM_RULES)
    : [];

  if (!source) {
    return {
      entities: [],
      rejected: [],
      counts: {
        total: 0,
        EMAIL: 0,
        PHONE: 0,
        IPV4: 0,
        PAN: 0,
        AADHAAR: 0,
        CREDIT_CARD: 0,
        CUSTOM: 0,
      },
      rejectedCount: 0,
      detectionDurationMs: 0,
    };
  }

  const lineStarts = buildLineStarts(source);
  const candidates = [];
  const rejected = [];
  const rejectedCardSpans = [];

  for (const spec of BUILTIN_PATTERNS) {
    if (enabledCategories[spec.category] === false) {
      continue;
    }

    const regex = spec.regex;
    regex.lastIndex = 0;
    try {
      let match;
      let guard = 0;
      while ((match = regex.exec(source)) !== null && guard < MAX_MATCHES_PER_PATTERN) {
        guard += 1;
        const value = match[0];
        if (!value) {
          regex.lastIndex += 1;
          continue;
        }

        const start = match.index;
        const end = start + value.length;

        // Prevent lower-priority numeric detectors from slicing a rejected credit card number
        if (
          (spec.category === 'AADHAAR' || spec.category === 'PHONE') &&
          rejectedCardSpans.some((span) => start < span.end && end > span.start)
        ) {
          continue;
        }

        const pos = getLineAndColumn(lineStarts, start);
        const validation = spec.validate(value);

        if (validation.isValid) {
          candidates.push({
            category: spec.category,
            categoryLabel: PII_CATEGORIES[spec.category].label,
            value,
            start,
            end,
            line: pos.line,
            column: pos.column,
            priority: PII_CATEGORIES[spec.category].priority,
            isValid: true,
            validationStatus: 'Verified',
            validationReason: validation.reason,
            meta: validation.brand ? { brand: validation.brand } : undefined,
          });
        } else {
          if (spec.category === 'CREDIT_CARD') {
            rejectedCardSpans.push({ start, end });
          }
          rejected.push({
            id: `rej-${spec.category}-${start}-${end}`,
            category: spec.category,
            categoryLabel: PII_CATEGORIES[spec.category].label,
            value,
            start,
            end,
            line: pos.line,
            column: pos.column,
            isValid: false,
            validationStatus: 'Rejected',
            validationReason: validation.reason,
          });
        }
      }
    } finally {
      regex.lastIndex = 0;
    }
  }

  // Evaluate enabled custom regex rules
  for (const rule of customRules) {
    if (rule?.enabled === false) continue;
    const { regex, error } = compileCustomRule(rule);
    if (!regex || error) continue;

    let match;
    let guard = 0;
    while ((match = regex.exec(source)) !== null && guard < 5000) {
      guard += 1;
      const value = match[0];
      if (!value) {
        regex.lastIndex += 1;
        continue;
      }
      const start = match.index;
      const end = start + value.length;
      const pos = getLineAndColumn(lineStarts, start);

      candidates.push({
        category: 'CUSTOM',
        categoryLabel: rule.name || 'Custom Rule',
        customRuleName: rule.name || 'Custom Rule',
        value,
        start,
        end,
        line: pos.line,
        column: pos.column,
        priority: PII_CATEGORIES.CUSTOM.priority,
        isValid: true,
        validationStatus: 'Custom Match',
        validationReason: `Matched rule "${rule.name || 'Custom'}"`,
      });
    }
  }

  // Resolve overlaps: higher priority wins, then longer span, then earlier offset
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  // Maintain chronological order directly during O(N log N) disjoint insertion
  const accepted = [];
  for (const cand of candidates) {
    insertIfDisjoint(accepted, cand);
  }

  const entities = accepted.map((item, idx) => ({
    ...item,
    id: `pii-${idx + 1}-${item.category}-${item.start}`,
  }));

  const counts = {
    total: entities.length,
    EMAIL: 0,
    PHONE: 0,
    IPV4: 0,
    PAN: 0,
    AADHAAR: 0,
    CREDIT_CARD: 0,
    CUSTOM: 0,
  };

  for (const entity of entities) {
    if (counts[entity.category] !== undefined) {
      counts[entity.category] += 1;
    }
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    entities,
    rejected,
    counts,
    rejectedCount: rejected.length,
    detectionDurationMs: Math.max(0.01, Number((t1 - t0).toFixed(2))),
  };
}
