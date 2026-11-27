/**
 * Client-side Redaction & Consistent Pseudonymization Engine.
 * Supports:
 * - full: [REDACTED]
 * - partial: Context-preserving masking (e.g., rah***@gmail.com, XXXXXX3210, AB******4F)
 * - pseudonym: Consistent per-category namespace placeholders (USER_01, PHONE_01, PAN_01, CARD_01...)
 */

import { PII_CATEGORIES } from './piiDetector.js';

export const REDACTION_MODES = {
  FULL: 'full',
  PARTIAL: 'partial',
  PSEUDONYM: 'pseudonym',
};

export const REDACTION_MODE_INFO = [
  {
    id: REDACTION_MODES.FULL,
    title: 'Full Mask',
    subtitle: 'Maximum Privacy',
    description: 'Replaces every detected sensitive value completely with a uniform [REDACTED] token.',
    exampleOriginal: 'rahul@gmail.com',
    exampleOutput: '[REDACTED]',
  },
  {
    id: REDACTION_MODES.PARTIAL,
    title: 'Partial Mask',
    subtitle: 'Context Preserving',
    description: 'Masks sensitive characters while retaining safe suffixes or domains for debugging.',
    exampleOriginal: 'rahul@gmail.com',
    exampleOutput: 'rah***@gmail.com',
  },
  {
    id: REDACTION_MODES.PSEUDONYM,
    title: 'Pseudonymization',
    subtitle: 'Referential Integrity',
    description: 'Maps repeated occurrences consistently to scoped placeholders like USER_01 or CARD_01.',
    exampleOriginal: 'rahul@gmail.com',
    exampleOutput: 'USER_01',
  },
];

/**
 * Produce a normalized lookup key per category so identical values map to the same pseudonym.
 * @param {string} category
 * @param {string} value
 * @returns {string}
 */
function normalizeEntityKey(category, value) {
  const trimmed = String(value || '').trim();
  switch (category) {
    case 'EMAIL':
      return trimmed.toLowerCase();
    case 'PAN':
      return trimmed.toUpperCase();
    case 'CREDIT_CARD':
    case 'AADHAAR':
      return trimmed.replace(/[\s-]/g, '');
    case 'PHONE': {
      const digits = trimmed.replace(/\D/g, '');
      return digits;
    }
    default:
      return trimmed;
  }
}

/**
 * Compute partial mask for a single PII value.
 * @param {string} category
 * @param {string} value
 * @returns {string}
 */
export function partialMaskValue(category, value) {
  const str = String(value || '');

  switch (category) {
    case 'EMAIL': {
      const atIdx = str.indexOf('@');
      if (atIdx === -1) return '[REDACTED]';
      const local = str.slice(0, atIdx);
      const domain = str.slice(atIdx);
      const keep = local.length > 3 ? 3 : 1;
      return `${local.slice(0, keep)}***${domain}`;
    }

    case 'PHONE': {
      const digits = str.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      // Match prompt example: 9876543210 -> XXXXXX3210
      const hasCountryPrefix = str.trim().startsWith('+');
      if (!hasCountryPrefix) {
        return `${'X'.repeat(Math.max(4, digits.length - 4))}${last4}`;
      }
      // Preserve country prefix spacing/plus while masking subscriber digits
      const match = str.match(/^(\+\d{1,3}[\s.-]?)(.*)$/);
      if (match) {
        const restDigits = match[2].replace(/\D/g, '');
        const maskedRest = `${'X'.repeat(Math.max(4, restDigits.length - 4))}${restDigits.slice(-4)}`;
        return `${match[1]}${maskedRest}`;
      }
      return `${'X'.repeat(Math.max(4, digits.length - 4))}${last4}`;
    }

    case 'PAN': {
      // Prompt example: ABCDE1234F -> AB******4F
      if (str.length !== 10) return '[REDACTED]';
      return `${str.slice(0, 2)}******${str.slice(8)}`;
    }

    case 'AADHAAR': {
      const digits = str.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      const sep = str.includes('-') ? '-' : ' ';
      return `XXXX${sep}XXXX${sep}${last4}`;
    }

    case 'CREDIT_CARD': {
      const digits = str.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      // Prompt example: 4532015112830366 -> XXXX-XXXX-XXXX-0366
      if (digits.length === 16) {
        return `XXXX-XXXX-XXXX-${last4}`;
      }
      const maskedLen = Math.max(4, digits.length - 4);
      return `${'X'.repeat(maskedLen)}-${last4}`;
    }

    case 'IPV4': {
      const parts = str.split('.');
      if (parts.length !== 4) return '[REDACTED]';
      return `${parts[0]}.${parts[1]}.*.*`;
    }

    case 'CUSTOM':
    default: {
      if (str.length <= 4) return '***';
      return `${str.slice(0, 2)}${'*'.repeat(Math.min(6, str.length - 4))}${str.slice(-2)}`;
    }
  }
}

/**
 * Create a stateful pseudonymizer so mappings can persist across multiple CSV cells or blocks.
 */
export function createPseudonymizer() {
  const categoryCounters = {};
  const categoryMaps = {};

  return {
    getPlaceholder(category, value) {
      const prefix = PII_CATEGORIES[category]?.prefix || 'PII';
      if (!categoryMaps[category]) {
        categoryMaps[category] = new Map();
        categoryCounters[category] = 0;
      }
      const key = normalizeEntityKey(category, value);
      const map = categoryMaps[category];
      if (map.has(key)) {
        return map.get(key);
      }
      categoryCounters[category] += 1;
      const num = String(categoryCounters[category]).padStart(2, '0');
      const token = `${prefix}_${num}`;
      map.set(key, token);
      return token;
    },
    getSummary() {
      const summary = [];
      for (const [category, map] of Object.entries(categoryMaps)) {
        summary.push({
          category,
          uniqueCount: map.size,
          placeholders: Array.from(map.values()),
        });
      }
      return summary;
    },
  };
}

/**
 * Redact text using pre-detected entities and selected mode.
 * @param {string} text
 * @param {Array} entities
 * @param {'full' | 'partial' | 'pseudonym'} mode
 * @param {ReturnType<typeof createPseudonymizer>} [sharedPseudonymizer]
 */
export function applyRedaction(text, entities, mode = REDACTION_MODES.PARTIAL, sharedPseudonymizer = null) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const source = String(text || '');
  const sorted = [...(entities || [])].sort((a, b) => a.start - b.start);
  const pseudonymizer = sharedPseudonymizer || createPseudonymizer();

  const segments = [];
  const redactedEntities = [];
  let sanitizedParts = [];
  let cursor = 0;
  let sanitizedCursor = 0;

  for (const entity of sorted) {
    if (entity.start < cursor) {
      continue;
    }

    if (entity.start > cursor) {
      const plain = source.slice(cursor, entity.start);
      segments.push({
        type: 'text',
        original: plain,
        sanitized: plain,
        start: cursor,
        end: entity.start,
        sanitizedStart: sanitizedCursor,
        sanitizedEnd: sanitizedCursor + plain.length,
      });
      sanitizedParts.push(plain);
      sanitizedCursor += plain.length;
    }

    let replacement = '[REDACTED]';
    if (mode === REDACTION_MODES.PARTIAL) {
      replacement = partialMaskValue(entity.category, entity.value);
    } else if (mode === REDACTION_MODES.PSEUDONYM) {
      replacement = pseudonymizer.getPlaceholder(entity.category, entity.value);
    }

    segments.push({
      type: 'pii',
      id: entity.id,
      category: entity.category,
      categoryLabel: entity.categoryLabel,
      original: entity.value,
      sanitized: replacement,
      start: entity.start,
      end: entity.end,
      sanitizedStart: sanitizedCursor,
      sanitizedEnd: sanitizedCursor + replacement.length,
      line: entity.line,
      column: entity.column,
      validationStatus: entity.validationStatus,
      validationReason: entity.validationReason,
    });

    redactedEntities.push({
      ...entity,
      replacement,
    });

    sanitizedParts.push(replacement);
    sanitizedCursor += replacement.length;
    cursor = entity.end;
  }

  if (cursor < source.length) {
    const tail = source.slice(cursor);
    segments.push({
      type: 'text',
      original: tail,
      sanitized: tail,
      start: cursor,
      end: source.length,
      sanitizedStart: sanitizedCursor,
      sanitizedEnd: sanitizedCursor + tail.length,
    });
    sanitizedParts.push(tail);
  }

  const sanitizedText = sanitizedParts.join('');
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    sanitizedText,
    segments,
    redactedEntities,
    redactedCount: redactedEntities.length,
    redactionDurationMs: Math.max(0.01, Number((t1 - t0).toFixed(2))),
  };
}
