import { describe, expect, it } from 'vitest';
import { SAMPLE_DATA } from '../data/sampleData.js';
import { compileCustomRule, detectPII } from '../utils/piiDetector.js';
import {
  applyRedaction,
  createPseudonymizer,
  partialMaskValue,
  REDACTION_MODES,
} from '../utils/redactionEngine.js';

describe('PII Detection Engine', () => {
  it('handles empty and whitespace-only inputs gracefully', () => {
    const emptyRes = detectPII('');
    expect(emptyRes.entities).toEqual([]);
    expect(emptyRes.rejected).toEqual([]);
    expect(emptyRes.counts.total).toBe(0);

    const blankRes = detectPII('   \n\t  ');
    expect(blankRes.counts.total).toBe(0);
    expect(blankRes.rejectedCount).toBe(0);
  });

  it('detects all 6 PII categories, repeated email, and rejects invalid Luhn card in SAMPLE_DATA', () => {
    const res = detectPII(SAMPLE_DATA);

    expect(res.counts).toMatchObject({
      total: 8,
      EMAIL: 2,
      PHONE: 2,
      IPV4: 1,
      PAN: 1,
      AADHAAR: 1,
      CREDIT_CARD: 1,
      CUSTOM: 0,
    });
    expect(res.rejectedCount).toBe(1);
    expect(res.rejected[0].value).toBe('1234567890123456');
    expect(res.rejected[0].validationReason).toContain('Luhn');

    // Verify accurate 1-based line/column positions
    const emailEntity = res.entities.find((e) => e.category === 'EMAIL');
    expect(emailEntity.line).toBe(3);
    expect(emailEntity.column).toBe(8);
  });

  it('prevents lower-priority Aadhaar/Phone sub-matches inside 16-digit cards', () => {
    const res = detectPII('Valid: 4532 0151 1283 0366 | Invalid: 1234 5678 9012 3456');
    expect(res.counts.CREDIT_CARD).toBe(1);
    expect(res.counts.AADHAAR).toBe(0);
    expect(res.counts.PHONE).toBe(0);
    expect(res.rejectedCount).toBe(1);
  });

  it('does not merge numeric tokens across newline boundaries in multiline text or CSV rows', () => {
    const multiline = '1,alice@corp.io,4532015112830366\n2,bob@corp.io,1234 5678 9012\n3,9876543210';
    const res = detectPII(multiline);
    expect(res.counts.EMAIL).toBe(2);
    expect(res.counts.CREDIT_CARD).toBe(1);
    expect(res.counts.AADHAAR).toBe(1);
    expect(res.counts.PHONE).toBe(1);
    expect(res.rejectedCount).toBe(0);
  });

  it('respects category enable/disable toggles', () => {
    const res = detectPII(SAMPLE_DATA, {
      enabledCategories: {
        EMAIL: false,
        PHONE: true,
        IPV4: false,
        PAN: true,
        AADHAAR: true,
        CREDIT_CARD: true,
      },
    });
    expect(res.counts.EMAIL).toBe(0);
    expect(res.counts.IPV4).toBe(0);
    expect(res.counts.total).toBe(5);
  });

  it('supports custom regex rules while blocking ReDoS and empty-match patterns', () => {
    expect(compileCustomRule({ pattern: '' }).error).toBeTruthy();
    expect(compileCustomRule({ pattern: '(a+)+$' }).error).toContain('Nested quantifiers');
    expect(compileCustomRule({ pattern: '.*' }).error).toContain('empty strings');
    expect(compileCustomRule({ pattern: 'a'.repeat(205) }).error).toContain('maximum length');

    const { regex, error } = compileCustomRule({ pattern: 'EMP-\\d{4}' });
    expect(error).toBeNull();
    expect(regex).toBeInstanceOf(RegExp);

    const res = detectPII('Staff EMP-4092 logged in from 10.0.0.1', {
      customRules: [{ id: '1', name: 'Employee ID', pattern: 'EMP-\\d{4}', enabled: true }],
    });
    expect(res.counts.CUSTOM).toBe(1);
    expect(res.counts.IPV4).toBe(1);
    expect(res.entities[0].value).toBe('EMP-4092');
  });

  it('processes large multi-thousand-line documents quickly with O(N log N) overlap resolution', () => {
    const line = 'User rahul@example.com phone 9876543210 IP 10.20.30.40 PAN ABCDE1234F\n';
    const largeDoc = line.repeat(400); // ~28KB, 1600 PII entities
    const res = detectPII(largeDoc);
    expect(res.counts.total).toBe(1600);
    expect(res.detectionDurationMs).toBeLessThan(1000);
  });
});

describe('Redaction Engine (Full, Partial, Pseudonymization)', () => {
  it('applies Full Mask cleanly while leaving invalid Luhn card untouched', () => {
    const { entities } = detectPII(SAMPLE_DATA);
    const { sanitizedText, redactedCount } = applyRedaction(
      SAMPLE_DATA,
      entities,
      REDACTION_MODES.FULL
    );
    expect(redactedCount).toBe(8);
    expect(sanitizedText).not.toContain('rahul.sharma@gmail.com');
    expect(sanitizedText).not.toContain('4532015112830366');
    expect(sanitizedText).toContain('[REDACTED]');
    expect(sanitizedText).toContain('1234567890123456');
  });

  it('applies Partial Mask according to category context rules', () => {
    expect(partialMaskValue('EMAIL', 'rahul@gmail.com')).toBe('rah***@gmail.com');
    expect(partialMaskValue('EMAIL', 'ab@x.io')).toBe('a***@x.io');
    expect(partialMaskValue('PHONE', '9876543210')).toBe('XXXXXX3210');
    expect(partialMaskValue('PHONE', '+91 9876543210')).toBe('+91 XXXXXX3210');
    expect(partialMaskValue('PAN', 'ABCDE1234F')).toBe('AB******4F');
    expect(partialMaskValue('CREDIT_CARD', '4532015112830366')).toBe('XXXX-XXXX-XXXX-0366');
    expect(partialMaskValue('AADHAAR', '1234 5678 9012')).toBe('XXXX XXXX 9012');
    expect(partialMaskValue('IPV4', '192.168.1.100')).toBe('192.168.*.*');
  });

  it('maintains consistent per-category pseudonymization across repeated occurrences', () => {
    const { entities } = detectPII(SAMPLE_DATA);
    const { sanitizedText } = applyRedaction(
      SAMPLE_DATA,
      entities,
      REDACTION_MODES.PSEUDONYM
    );

    const userTokens = sanitizedText.match(/USER_01/g) || [];
    expect(userTokens).toHaveLength(2);
    expect(sanitizedText).toContain('PHONE_01');
    expect(sanitizedText).toContain('PHONE_02');
    expect(sanitizedText).toContain('PAN_01');
    expect(sanitizedText).toContain('AADHAAR_01');
    expect(sanitizedText).toContain('CARD_01');
    expect(sanitizedText).toContain('IP_01');

    // Verify normalization consistency (case-insensitive email, spaced vs hyphenated Aadhaar)
    const pseudo = createPseudonymizer();
    expect(pseudo.getPlaceholder('EMAIL', 'Rahul@Gmail.com')).toBe('USER_01');
    expect(pseudo.getPlaceholder('EMAIL', 'rahul@gmail.com')).toBe('USER_01');
    expect(pseudo.getPlaceholder('AADHAAR', '1234-5678-9012')).toBe('AADHAAR_01');
    expect(pseudo.getPlaceholder('AADHAAR', '1234 5678 9012')).toBe('AADHAAR_01');
  });
});
