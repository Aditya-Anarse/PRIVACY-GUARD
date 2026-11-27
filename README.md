# PRIVACY-GUARD

**Your Data. Your Privacy. Zero Server Exposure.**

Client-side PII detection, validation, and data sanitization platform built with React, Vite, Tailwind CSS, Three.js / React Three Fiber, Framer Motion, and Lucide React.

## Key Features

- **100% Browser-Based Processing**: All detection, checksum validation, redaction, and file exports run locally in volatile browser memory — zero backend calls, zero external AI APIs, and zero `localStorage` or cookie persistence.
- **6 Built-In PII Categories + Custom Regex Rules**:
  - Email addresses
  - Phone numbers (Indian & international formats)
  - IPv4 addresses (octet `0–255` validation)
  - Indian PAN (`AAAAA9999A`)
  - 12-digit Aadhaar numbers (spaces or hyphens)
  - Credit cards validated with the **Luhn (Mod-10) algorithm** (rejects invalid 16-digit sequences)
- **3 Redaction Modes**:
  - **Full Mask** (`[REDACTED]`)
  - **Partial Mask** (`rah***@gmail.com`, `XXXXXX3210`, `AB******4F`, `XXXX-XXXX-XXXX-0366`, `192.168.*.*`)
  - **Consistent Pseudonymization** (`USER_01`, `PHONE_01`, `PAN_01`, `CARD_01`, `AADHAAR_01`, `IP_01`)
- **Live Side-by-Side Diff Viewer**: Synchronized split-screen comparison with category color-coding.
- **File Support & Privacy-Safe Audit Reports**: Drag-and-drop `.txt` and `.csv` ingestion, structure-preserving CSV sanitization, and downloadable audit reports free of original PII.

## Run Locally

```bash
npm install
npm run dev
```
