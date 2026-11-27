/**
 * Luhn Algorithm (Mod-10) validator and card network detector.
 * Runs 100% locally in the browser.
 */

/**
 * Strip spaces and hyphens from a candidate card string.
 * @param {string} raw
 * @returns {string}
 */
export function cleanCardNumber(raw) {
  return String(raw || '').replace(/[\s-]/g, '');
}

/**
 * Compute Luhn checksum validation on a numeric string.
 * @param {string} raw
 * @returns {boolean}
 */
export function luhnCheck(raw) {
  const digits = cleanCardNumber(raw);
  if (!/^\d{13,19}$/.test(digits)) {
    return false;
  }

  // Reject all-same-digit sequences such as 0000000000000000
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = digits.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Identify probable card issuer network from IIN prefix.
 * @param {string} digits
 * @returns {string}
 */
export function detectCardBrand(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(6011|65|64[4-9]|622)/.test(digits)) return 'Discover / RuPay';
  if (/^35(2[89]|[3-8]\d)/.test(digits)) return 'JCB';
  return 'Payment Card';
}

/**
 * Full credit card validation combining format, length, and Luhn check.
 * @param {string} raw
 * @returns {{ isValid: boolean, digits: string, brand: string, reason: string }}
 */
export function validateCreditCard(raw) {
  const digits = cleanCardNumber(raw);
  if (!/^\d{13,19}$/.test(digits)) {
    return {
      isValid: false,
      digits,
      brand: 'Unknown',
      reason: 'Invalid card length (must be 13-19 digits)',
    };
  }

  const passedLuhn = luhnCheck(digits);
  const brand = detectCardBrand(digits);

  if (!passedLuhn) {
    return {
      isValid: false,
      digits,
      brand,
      reason: 'Failed Luhn checksum validation',
    };
  }

  return {
    isValid: true,
    digits,
    brand,
    reason: `Verified (${brand}, Luhn Valid)`,
  };
}
