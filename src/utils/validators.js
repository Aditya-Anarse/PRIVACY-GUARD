/**
 * Client-side format and checksum validators for all supported PII categories.
 */

import { validateCreditCard } from './luhnAlgorithm.js';

/**
 * Validate an email address.
 * @param {string} value
 * @returns {{ isValid: boolean, reason: string }}
 */
export function validateEmail(value) {
  const trimmed = String(value || '').trim();
  if (trimmed.length > 254 || trimmed.includes('..')) {
    return { isValid: false, reason: 'Malformed email structure' };
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return { isValid: false, reason: 'Invalid email format' };
  }
  const [, domain] = trimmed.split('@');
  if (!domain || domain.startsWith('-') || domain.endsWith('-')) {
    return { isValid: false, reason: 'Invalid email domain' };
  }
  return { isValid: true, reason: 'Valid RFC-compliant email format' };
}

/**
 * Validate Indian and common international phone numbers.
 * @param {string} value
 * @returns {{ isValid: boolean, reason: string }}
 */
export function validatePhone(value) {
  const trimmed = String(value || '').trim();
  const digits = trimmed.replace(/\D/g, '');

  // Indian 10-digit mobile number (starts with 6-9)
  if (/^[6-9]\d{9}$/.test(digits)) {
    return { isValid: true, reason: 'Valid Indian 10-digit mobile number' };
  }

  // Indian with +91 or 91 or 0 prefix
  if (/^(?:91|0)[6-9]\d{9}$/.test(digits)) {
    return { isValid: true, reason: 'Valid Indian phone (+91/0 prefix)' };
  }

  // International E.164 style when prefixed with + or explicit country/area formatting
  if (trimmed.startsWith('+') && digits.length >= 10 && digits.length <= 15) {
    return { isValid: true, reason: 'Valid international E.164 phone' };
  }

  // US/NANP or formatted 10-digit number with separators like (555) 123-4567
  if (/^\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}$/.test(trimmed) && digits.length === 10) {
    return { isValid: true, reason: 'Valid 10-digit formatted phone number' };
  }

  return { isValid: false, reason: 'Invalid phone number format' };
}

/**
 * Validate IPv4 address (4 octets, each 0-255, no invalid leading zeros).
 * @param {string} value
 * @returns {{ isValid: boolean, reason: string }}
 */
export function validateIPv4(value) {
  const trimmed = String(value || '').trim();
  const octets = trimmed.split('.');
  if (octets.length !== 4) {
    return { isValid: false, reason: 'IPv4 must contain 4 octets' };
  }

  for (const octet of octets) {
    if (!/^(0|[1-9]\d{0,2})$/.test(octet)) {
      return { isValid: false, reason: `Invalid octet "${octet}"` };
    }
    const num = Number(octet);
    if (num < 0 || num > 255) {
      return { isValid: false, reason: `Octet ${num} out of range (0-255)` };
    }
  }

  return { isValid: true, reason: 'Valid IPv4 (4 octets 0-255)' };
}

const PAN_HOLDER_TYPES = {
  P: 'Individual',
  C: 'Company',
  H: 'HUF',
  F: 'Firm',
  A: 'AOP',
  T: 'Trust',
  B: 'BOI',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government',
};

/**
 * Validate Indian Permanent Account Number (PAN): AAAAA9999A.
 * @param {string} value
 * @returns {{ isValid: boolean, reason: string }}
 */
export function validatePAN(value) {
  const trimmed = String(value || '').trim();
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(trimmed)) {
    return { isValid: false, reason: 'Does not match Indian PAN format (AAAAA9999A)' };
  }
  const holderCode = trimmed[3];
  const holderType = PAN_HOLDER_TYPES[holderCode];
  return {
    isValid: true,
    reason: holderType ? `Valid Indian PAN (${holderType})` : 'Valid Indian PAN format',
  };
}

/**
 * Validate 12-digit Indian Aadhaar format (supports spaces or hyphens).
 * @param {string} value
 * @returns {{ isValid: boolean, reason: string }}
 */
export function validateAadhaar(value) {
  const trimmed = String(value || '').trim();
  if (!/^(?:\d{12}|\d{4}\s\d{4}\s\d{4}|\d{4}-\d{4}-\d{4})$/.test(trimmed)) {
    return { isValid: false, reason: 'Must be 12 digits (optionally grouped 4-4-4)' };
  }
  const digits = trimmed.replace(/[\s-]/g, '');
  if (/^(\d)\1{11}$/.test(digits)) {
    return { isValid: false, reason: 'Rejected repetitive sequence' };
  }
  return { isValid: true, reason: 'Valid 12-digit Aadhaar format' };
}

export { validateCreditCard };
