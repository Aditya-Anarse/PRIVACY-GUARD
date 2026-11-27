import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Cpu, Shield } from 'lucide-react';
import Shield3D from './Shield3D.jsx';

const HERO_BULLETS = [
  '100% Browser-Based',
  'No Data Upload',
  'Privacy First',
];

export default function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24"
    >
      {/* Ambient Radial Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-cyan-500/12 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 right-1/6 h-96 w-96 rounded-full bg-blue-600/15 blur-[130px]"
      />

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* Left Copy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="min-w-0 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-widest text-cyan-300 uppercase">
            <Cpu className="h-3.5 w-3.5" />
            <span>CLIENT-SIDE PRIVACY ENGINE</span>
          </div>

          <h1 className="mt-6 font-display text-4xl leading-[1.08] font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Your{' '}
            <span className="bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500 bg-clip-text text-transparent">
              Sensitive Data
            </span>
            .
            <br />
            Our Priority.
            <br />
            <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
              Zero Exposure.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Detect, classify, and sanitize sensitive information instantly. Protect your data
            without ever sending it to a server.
          </p>

          {/* Primary Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#sanitizer"
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.35)] transition-all hover:brightness-110 active:scale-[0.98]"
            >
              <span>Start Sanitizing</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 px-6 py-3.5 text-sm font-semibold text-slate-200 backdrop-blur-md transition-all hover:border-cyan-400/50 hover:text-cyan-200"
            >
              <span>Explore Features</span>
            </a>
          </div>

          {/* Guarantees */}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-slate-300">
            {HERO_BULLETS.map((item) => (
              <div key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Interactive 3D Shield */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1 }}
          className="relative min-w-0 w-full lg:col-span-6"
        >
          <div className="glass-panel relative w-full overflow-hidden rounded-3xl border border-cyan-400/20 p-2">
            {/* Telemetry Top Bar */}
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-2.5 text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-2 text-cyan-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                100% LOCAL PROCESSING
              </span>
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-cyan-400" />
                INTERACTIVE BARRIER
              </span>
            </div>
            <Shield3D />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
