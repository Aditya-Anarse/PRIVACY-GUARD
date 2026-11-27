import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
  CheckCircle2,
  Code2,
  Cpu,
  FileSpreadsheet,
  KeyRound,
  Lock,
  ScanEye,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import Footer from './components/Footer.jsx';
import Hero from './components/Hero.jsx';
import Navbar from './components/Navbar.jsx';
import SanitizerWorkspace from './components/SanitizerWorkspace.jsx';
import TrustIndicators from './components/TrustIndicators.jsx';
import { useSanitizer } from './hooks/useSanitizer.js';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Luhn-Verified Card Filtering',
    description:
      'Rejects false 16-digit sequences automatically using Mod-10 Luhn checksums before redacting.',
  },
  {
    icon: KeyRound,
    title: 'Consistent Pseudonymization',
    description:
      'Repeated entities map deterministically to scoped placeholders like USER_01 and CARD_01.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Structure-Preserving CSV Engine',
    description:
      'Parses and exports RFC-4180 CSV cells locally while keeping delimiters, columns, and rows intact.',
  },
  {
    icon: ScanEye,
    title: 'Synchronized Live Diff Viewer',
    description:
      'Inspect original and sanitized text side by side with category-coded entity badges.',
  },
  {
    icon: Code2,
    title: 'Custom Regex Rule Builder',
    description:
      'Add organization-specific patterns such as employee IDs or internal tokens in browser memory.',
  },
  {
    icon: WifiOff,
    title: 'Zero Network Exposure',
    description:
      'Runs 100% offline in your browser tab. No external APIs, no databases, no localStorage persistence.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Ingest Locally',
    text: 'Paste raw text or drop a .TXT / .CSV file. Browser File APIs read bytes directly into volatile memory.',
  },
  {
    step: '02',
    title: 'Classify & Validate',
    text: 'Pattern engines scan 6 PII classes and validate octets, PAN/Aadhaar formats, and Luhn card checksums.',
  },
  {
    step: '03',
    title: 'Redact & Export Safely',
    text: 'Apply Full Mask, Partial Mask, or Pseudonymization and export sanitized TXT, CSV, or audit reports.',
  },
];

export default function App() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const sanitizer = useSanitizer({ onNotify: addToast });

  return (
    <MotionConfig reducedMotion="user">
      <div className="cyber-grid-bg relative min-h-screen overflow-x-hidden bg-[#040711] text-slate-100">
        <a
          href="#sanitizer"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-xl focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-slate-950"
        >
          Skip to sanitization workspace
        </a>
        <Navbar />

      <main>
        <Hero />
        <TrustIndicators />
        <SanitizerWorkspace sanitizer={sanitizer} />

        {/* Features Section */}
        <section id="features" className="relative py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="max-w-2xl"
            >
              <span className="text-xs font-semibold tracking-widest text-cyan-400 uppercase">
                Platform Capabilities
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
                Built for Real-World Data Hygiene
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Deterministic client-side engineering designed to inspect, validate, and sanitize
                sensitive datasets without touching external infrastructure.
              </p>
            </motion.div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description }, idx) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="glass-panel glass-panel-hover rounded-2xl p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="relative py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="glass-panel rounded-3xl p-6 sm:p-10">
              <div className="max-w-2xl">
                <span className="text-xs font-semibold tracking-widest text-cyan-400 uppercase">
                  Client-Side Pipeline
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
                  How Privacy Guard Works
                </h2>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {WORKFLOW_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-white/5 bg-[#040814]/80 p-6"
                  >
                    <div className="font-mono text-xs font-bold tracking-widest text-cyan-400">
                      STEP {item.step}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* About & Privacy Architecture */}
        <section id="about" className="relative pb-20 pt-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="glass-panel rounded-3xl border border-emerald-400/25 p-6 sm:p-10">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <Lock className="h-3.5 w-3.5" />
                    <span>ZERO-EXPOSURE ARCHITECTURE</span>
                  </div>
                  <h2 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
                    Privacy Guarantee by Construction
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                    Your data never leaves your device. All detection, validation, and redaction
                    operations are performed locally inside your browser.
                  </p>
                  <div className="mt-5 grid gap-3 text-xs text-slate-300 sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span>Zero backend requests or external AI APIs</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span>No original PII stored in localStorage or cookies</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span>Audit reports omit all original sensitive values</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span>Works offline once loaded in the browser</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4">
                  <div className="rounded-2xl border border-cyan-400/20 bg-[#040814]/90 p-5 font-mono text-xs text-slate-300 space-y-2.5">
                    <div className="flex items-center justify-between text-cyan-300">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <Cpu className="h-4 w-4" />
                        RUNTIME TELEMETRY
                      </span>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                        ISOLATED
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-white/5 pt-2">
                      <span className="text-slate-500">Outbound PII Bytes</span>
                      <span className="text-emerald-300">0 B</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Storage Persistence</span>
                      <span className="text-emerald-300">Volatile RAM Only</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">External AI Calls</span>
                      <span className="text-emerald-300">Disabled</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2 max-w-sm"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur-xl ${
                toast.type === 'error'
                  ? 'border-rose-400/40 bg-rose-950/90 text-rose-100'
                  : toast.type === 'warning'
                    ? 'border-amber-400/40 bg-amber-950/90 text-amber-100'
                    : 'border-cyan-400/40 bg-[#071126]/95 text-cyan-100'
              }`}
            >
              {toast.type === 'error' || toast.type === 'warning' ? (
                <ShieldAlert className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              )}
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
    </MotionConfig>
  );
}
