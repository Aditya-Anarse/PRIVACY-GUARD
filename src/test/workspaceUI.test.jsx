import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

// Mock the WebGL 3D canvas to keep jsdom tests fast and deterministic without changing app logic
vi.mock('../components/Shield3D.jsx', () => ({
  default: function MockShield3D() {
    return <div data-testid="shield-3d-mock">Interactive 3D Shield</div>;
  },
}));

import App from '../App.jsx';

describe('PRIVACY GUARD Interactive Workspace & Security Integration', () => {
  it('loads sample data, displays live detection counts and Luhn rejection, and switches redaction modes', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Initial empty state
    expect(screen.getByText('Awaiting Local Data Input')).toBeInTheDocument();

    // Load Sample Data
    await user.click(screen.getByRole('button', { name: /load sample data/i }));

    // Verify all stats update from actual detection
    expect(screen.getByText('All (9)')).toBeInTheDocument();
    expect(screen.getByText('Valid (8)')).toBeInTheDocument();
    expect(screen.getByText('Rejected (1)')).toBeInTheDocument();
    expect(screen.getByText('1 invalid rejected (Luhn)')).toBeInTheDocument();

    const sanitizedRegion = screen.getByRole('region', { name: /sanitized output text/i });

    // Default Partial Mask checks
    expect(within(sanitizedRegion).getAllByText('rah***@gmail.com')).toHaveLength(2);
    expect(within(sanitizedRegion).getByText('XXXX-XXXX-XXXX-0366')).toBeInTheDocument();
    expect(within(sanitizedRegion).getByText('AB******4F')).toBeInTheDocument();
    expect(within(sanitizedRegion).getByText('192.168.*.*')).toBeInTheDocument();
    // Invalid card must remain unredacted
    expect(sanitizedRegion.textContent).toContain('1234567890123456');

    // Switch to Full Mask
    await user.click(screen.getByRole('button', { name: /full mask/i }));
    expect(within(sanitizedRegion).getAllByText('[REDACTED]')).toHaveLength(8);

    // Switch to Pseudonymization
    await user.click(screen.getByRole('button', { name: /pseudonymization/i }));
    expect(within(sanitizedRegion).getAllByText('USER_01')).toHaveLength(2);
    expect(within(sanitizedRegion).getByText('CARD_01')).toBeInTheDocument();
    expect(within(sanitizedRegion).getByText('PAN_01')).toBeInTheDocument();
  });

  it('handles TXT and CSV file uploads locally and triggers sanitized downloads', async () => {
    const user = userEvent.setup();
    const createUrlSpy = vi.fn(() => 'blob:mock');
    const revokeUrlSpy = vi.fn();
    URL.createObjectURL = createUrlSpy;
    URL.revokeObjectURL = revokeUrlSpy;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<App />);

    // Upload a CSV file via file input
    const csvContent = 'id,email,card\n1,alice@corp.io,4532015112830366\n2,alice@corp.io,1234567890123456';
    const csvFile = new File([csvContent], 'customers.csv', { type: 'text/csv' });
    const fileInput = screen.getByLabelText(/upload txt or csv file/i);
    await user.upload(fileInput, csvFile);

    expect(screen.getAllByText('customers.csv').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Valid (3)')).toBeInTheDocument();
    expect(screen.getByText('Rejected (1)')).toBeInTheDocument();

    // Trigger sanitized CSV & Audit Report downloads
    await user.click(screen.getByRole('button', { name: /download sanitized csv/i }));
    await user.click(screen.getByRole('button', { name: /download audit report/i }));
    expect(createUrlSpy).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);

    clickSpy.mockRestore();
  });

  it('supports empty input warnings, undo, clear, reset, and custom regex rule validation', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Clicking Analyze on empty input shows warning without crashing
    await user.click(screen.getByRole('button', { name: /analyze & protect/i }));
    expect(screen.getByText(/enter text or upload a .txt/i)).toBeInTheDocument();

    // Type sensitive input directly
    const editor = screen.getByLabelText(/sensitive text input editor/i);
    fireEvent.change(editor, { target: { value: 'EMP-9988 email test@domain.org' } });
    expect(screen.getByText('Valid (1)')).toBeInTheDocument();

    // Open Filters & Regex and add custom rule + test invalid nested quantifier rejection
    await user.click(screen.getByRole('button', { name: /filters & regex/i }));
    await user.type(screen.getByLabelText(/custom rule label/i), 'Emp ID');
    const patternInput = screen.getByLabelText(/custom regex pattern/i);
    fireEvent.change(patternInput, { target: { value: '(a+)+$' } });
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/nested quantifiers/i);

    fireEvent.change(patternInput, { target: { value: 'EMP-\\d{4}' } });
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getByText('Valid (2)')).toBeInTheDocument();

    // Clear & Undo
    await user.click(screen.getByRole('button', { name: /^clear$/i }));
    expect(editor).toHaveValue('');
    await user.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(editor).toHaveValue('EMP-9988 email test@domain.org');

    // Reset restores clean default state without 1970 timestamp bug
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(editor).toHaveValue('');
    expect(screen.getByText('Not yet scanned')).toBeInTheDocument();
  });

  it('makes zero external network calls, writes zero PII to localStorage/cookies, and escapes XSS payloads', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');

    render(<App />);

    const xssPayload = '<script>window.__xss=true</script> <img src=x onerror="alert(1)"> rahul@gmail.com';
    const editor = screen.getByLabelText(/sensitive text input editor/i);
    fireEvent.change(editor, { target: { value: xssPayload } });
    await user.click(screen.getByRole('button', { name: /analyze & protect/i }));

    // XSS payload is rendered safely as text, never executed or injected as raw HTML
    expect(window.__xss).toBeUndefined();
    const origRegion = screen.getByRole('region', { name: /original unredacted text/i });
    expect(origRegion.textContent).toContain('<script>window.__xss=true</script>');
    expect(origRegion.querySelector('script')).toBeNull();
    expect(origRegion.querySelector('img')).toBeNull();

    // Zero network requests and zero localStorage persistence
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy).not.toHaveBeenCalled();

    fetchSpy.mockRestore();
    storageSpy.mockRestore();
  });
});
