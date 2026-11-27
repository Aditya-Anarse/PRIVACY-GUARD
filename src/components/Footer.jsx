import { Lock, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#03060e]/90 py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-display text-base font-bold tracking-wider text-white">
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
            <span>PRIVACY GUARD</span>
          </div>
          <p className="text-xs text-slate-400">
            Your Data. Your Privacy. Zero Server Exposure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <a href="#home" className="hover:text-cyan-300">
            Home
          </a>
          <a href="#sanitizer" className="hover:text-cyan-300">
            Sanitizer
          </a>
          <a href="#features" className="hover:text-cyan-300">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-cyan-300">
            How It Works
          </a>
          <a href="#about" className="hover:text-cyan-300">
            About
          </a>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
            <Lock className="h-3 w-3" />
            Zero Server Upload
          </span>
        </div>
      </div>
    </footer>
  );
}
