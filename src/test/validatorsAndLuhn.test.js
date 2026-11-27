import { describe, expect, it } from 'vitest';
import {
  cleanCardNumber,
  detectCardBrand,
  luhnCheck,
  validateCreditCard,
} from '../utils/luhnAlgorithm.js';
import {
  validateAadhaar,
  validateEmail,
  validateIPv4,
  validatePAN,
  validatePhone,
} from '../utils/validators.js';

describe('Luhn Algorithm & Credit Card Validation', () => {
  it('validates real Luhn-compliant Visa, Mastercard, and Amex numbers', () => {
    expect(luhnCheck('4532015112830366')).toBe(true);
    expect(luhnCheck('4532-0151-1283-0366')).toBe(true);
    expect(luhnCheck('5500 0000 0000 0004')).toBe(true);
    expect(luhnCheck('378282246310005')).toBe(true);
  });

  it('rejects 16-digit numbers that fail Luhn checksum or are repetitive', () => {
    expect(luhnCheck('1234567890123456')).toBe(false);
    expect(luhnCheck('0000000000000000')).toBe(false);
    expect(luhnCheck('1111111111111111')).toBe(false);
  });

  it('rejects too-short, too-long, or non-numeric card inputs', () => {
    expect(luhnCheck('123456789012')).toBe(false);
    expect(luhnCheck('12345678901234567890')).toBe(false);
    expect(luhnCheck('4532abcd12830366')).toBe(false);
    expect(cleanCardNumber('4532 0151-1283 0366')).toBe('4532015112830366');
  });

  it('returns card brand and validation reason via validateCreditCard', () => {
    const valid = validateCreditCard('4532015112830366');
    expect(valid.isValid).toBe(true);
    expect(valid.brand).toBe('Visa');
    expect(valid.reason).toContain('Luhn Valid');

    const invalid = validateCreditCard('1234567890123456');
    expect(invalid.isValid).toBe(false);
    expect(invalid.reason).toContain('Failed Luhn');

    expect(detectCardBrand('5100000000000000')).toBe('Mastercard');
    expect(detectCardBrand('340000000000000')).toBe('Amex');
  });
});

describe('PII Field Validators', () => {
  it('validates email addresses and rejects malformed structures', () => {
    expect(validateEmail('rahul.sharma@gmail.com').isValid).toBe(true);
    expect(validateEmail('ops+tag@sub.company.co.in').isValid).toBe(true);
    expect(validateEmail('bad..dots@example.com').isValid).toBe(false);
    expect(validateEmail('missing-at.com').isValid).toBe(false);
    expect(validateEmail('user@-invalid.com').isValid).toBe(false);
    expect(validateEmail('').isValid).toBe(false);
  });

  it('validates Indian and international phone numbers', () => {
    expect(validatePhone('+91 9876543210').isValid).toBe(true);
    expect(validatePhone('9123456780').isValid).toBe(true);
    expect(validatePhone('09876543210').isValid).toBe(true);
    expect(validatePhone('+1 (555) 123-4567').isValid).toBe(true);
    expect(validatePhone('12345').isValid).toBe(false);
    expect(validatePhone('1234567890').isValid).toBe(false); // Indian mobile cannot start with 1
  });

  it('validates IPv4 octets strictly (0-255, no invalid leading zeros)', () => {
    expect(validateIPv4('192.168.1.100').isValid).toBe(true);
    expect(validateIPv4('0.0.0.0').isValid).toBe(true);
    expect(validateIPv4('255.255.255.255').isValid).toBe(true);
    expect(validateIPv4('256.168.1.1').isValid).toBe(false);
    expect(validateIPv4('192.168.01.1').isValid).toBe(false);
    expect(validateIPv4('192.168.1').isValid).toBe(false);
  });

  it('validates Indian PAN format and holder classification', () => {
    const valid = validatePAN('ABCDE1234F');
    expect(valid.isValid).toBe(true);
    expect(validatePAN('ABCPD1234F').reason).toContain('Individual');
    expect(validatePAN('abcde1234f').isValid).toBe(false);
    expect(validatePAN('1234567890').isValid).toBe(false);
    expect(validatePAN('ABCD12345F').isValid).toBe(false);
  });

  it('validates 12-digit Aadhaar format with spaces, hyphens, or raw digits', () => {
    expect(validateAadhaar('1234 5678 9012').isValid).toBe(true);
    expect(validateAadhaar('1234-5678-9012').isValid).toBe(true);
    expect(validateAadhaar('123456789012').isValid).toBe(true);
    expect(validateAadhaar('0000 0000 0000').isValid).toBe(false);
    expect(validateAadhaar('1234 5678 901').isValid).toBe(false);
  });
});
