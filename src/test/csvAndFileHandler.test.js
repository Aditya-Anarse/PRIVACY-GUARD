import { describe, expect, it, vi } from 'vitest';
import {
  detectDelimiter,
  escapeCSVCell,
  neutralizeCSVFormula,
  parseCSV,
  sanitizeCSVContent,
} from '../utils/csvHandler.js';
import {
  buildSanitizedFilename,
  downloadTextFile,
  formatAuditReportText,
  MAX_FILE_SIZE_BYTES,
  readLocalTextFile,
} from '../utils/fileHandler.js';

describe('CSV Parser, Sanitizer & Formula Injection Defense', () => {
  it('detects delimiters (, ; \\t |) and parses quoted RFC-4180 cells', () => {
    const csv = 'name;email;notes\r\n"Sharma, Rahul";rahul@gmail.com;"Says ""hi"""';
    expect(detectDelimiter(csv)).toBe(';');

    const parsed = parseCSV(csv);
    expect(parsed.delimiter).toBe(';');
    expect(parsed.lineEnding).toBe('\r\n');
    expect(parsed.rows).toEqual([
      ['name', 'email', 'notes'],
      ['Sharma, Rahul', 'rahul@gmail.com', 'Says "hi"'],
    ]);
  });

  it('neutralizes CSV formula injection payloads (=, +, -, @, tab, CR)', () => {
    expect(neutralizeCSVFormula("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(neutralizeCSVFormula('+1+1')).toBe("'+1+1");
    expect(neutralizeCSVFormula('-2+3')).toBe("'-2+3");
    expect(neutralizeCSVFormula('@SUM(1+1)')).toBe("'@SUM(1+1)");
    expect(neutralizeCSVFormula('\tcmd')).toBe("'\tcmd");
    expect(neutralizeCSVFormula('safe text')).toBe('safe text');

    expect(escapeCSVCell('=HYPERLINK("http://evil")', ',')).toBe('"\'=HYPERLINK(""http://evil"")"');
  });

  it('sanitizes CSV cell-by-cell with cross-row pseudonym consistency and formula safety', () => {
    const csv = [
      'user,email,phone,payload',
      '1,rahul@gmail.com,+91 9876543210,=1+1',
      '2,rahul@gmail.com,9123456780,ok',
    ].join('\n');

    const res = sanitizeCSVContent(csv, 'pseudonym');
    expect(res.rowCount).toBe(3);
    expect(res.columnCount).toBe(4);
    expect(res.csvContent).not.toContain('rahul@gmail.com');
    expect(res.csvContent).not.toContain('9876543210');
    expect(res.csvContent.match(/USER_01/g)).toHaveLength(2);
    expect(res.csvContent).toContain('PHONE_01');
    expect(res.csvContent).toContain('PHONE_02');
    expect(res.csvContent).toContain('"\'=1+1"');
  });
});

describe('Local File Handler & Privacy-Safe Audit Reports', () => {
  it('reads valid .txt and .csv files locally', async () => {
    const txtFile = new File(['Email: a@b.com'], 'notes.txt', { type: 'text/plain' });
    const txtRes = await readLocalTextFile(txtFile);
    expect(txtRes).toEqual({
      name: 'notes.txt',
      size: txtFile.size,
      extension: 'txt',
      content: 'Email: a@b.com',
    });

    const csvFile = new File(['id,email\n1,a@b.com'], 'users.csv', { type: 'text/csv' });
    const csvRes = await readLocalTextFile(csvFile);
    expect(csvRes.extension).toBe('csv');
    expect(csvRes.content).toContain('a@b.com');
  });

  it('rejects missing, empty, oversized, binary, and unsupported file uploads', async () => {
    await expect(readLocalTextFile(null)).rejects.toThrow('No file provided');

    const pdfFile = new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' });
    await expect(readLocalTextFile(pdfFile)).rejects.toThrow('Unsupported file format');

    const emptyFile = new File([''], 'empty.txt', { type: 'text/plain' });
    await expect(readLocalTextFile(emptyFile)).rejects.toThrow('empty');

    const binaryFile = new File(['abc\0def'], 'bin.txt', { type: 'text/plain' });
    await expect(readLocalTextFile(binaryFile)).rejects.toThrow('Binary files are not supported');

    const oversizedMock = {
      name: 'huge.txt',
      size: MAX_FILE_SIZE_BYTES + 1,
      text: async () => 'x',
    };
    await expect(readLocalTextFile(oversizedMock)).rejects.toThrow('5 MB');
  });

  it('excludes original PII values from audit reports and handles null timestamps', () => {
    const report = formatAuditReportText({
      timestamp: null,
      fileName: 'secret_dump.txt',
      redactionModeLabel: 'Full Mask (Maximum Privacy)',
      durationMs: 1.25,
      characterCount: 120,
      totalDetected: 2,
      totalRedacted: 2,
      rejectedCount: 1,
      categoryBreakdown: { total: 2, EMAIL: 1, PAN: 1 },
    });

    expect(report).toContain('Not yet scanned');
    expect(report).toContain('secret_dump.txt');
    expect(report).toContain('Email Address');
    expect(report).not.toContain('rahul.sharma@gmail.com');
    expect(report).not.toContain('ABCDE1234F');
  });

  it('generates safe filenames and triggers client-side Blob download', () => {
    expect(buildSanitizedFilename('my data (2026).csv', 'csv')).toBe(
      'my_data__2026__sanitized.csv'
    );
    expect(buildSanitizedFilename(null, 'audit')).toBe('privacy_guard_audit_report.txt');

    const createUrlSpy = vi.fn(() => 'blob:local-test');
    const revokeUrlSpy = vi.fn();
    URL.createObjectURL = createUrlSpy;
    URL.revokeObjectURL = revokeUrlSpy;

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    downloadTextFile('USER_01', 'out.txt');
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });
});
