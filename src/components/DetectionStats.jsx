import { animate, motion } from 'framer-motion';
import {
  CreditCard,
  Fingerprint,
  Globe,
  IdCard,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { memo, useEffect, useRef } from 'react';

function AnimatedCounter({ value }) {
  const ref = useRef(null);
  const prevRef = useRef(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = prevRef.current;
    const controls = animate(from, value, {
      duration: 0.35,
      ease: 'easeOut',
      onUpdate(latest) {
        node.textContent = Math.round(latest).toString();
      },
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value]);

  return <span ref={ref}>{value}</span>;
}

function DetectionStats({ counts, rejectedCount }) {
  const cards = [
    {
      key: 'total',
      label: 'Total PII Detected',
      value: counts.total,
      Icon: ShieldCheck,
      accent: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/12',
    },
    {
      key: 'EMAIL',
      label: 'Emails Found',
      value: counts.EMAIL,
      Icon: Mail,
      accent: 'text-cyan-300 border-cyan-400/25 bg-cyan-500/10',
    },
    {
      key: 'PHONE',
      label: 'Phone Numbers Found',
      value: counts.PHONE,
      Icon: Phone,
      accent: 'text-sky-300 border-sky-400/25 bg-sky-500/10',
    },
    {
      key: 'IPV4',
      label: 'IP Addresses Found',
      value: counts.IPV4,
      Icon: Globe,
      accent: 'text-indigo-300 border-indigo-400/25 bg-indigo-500/10',
    },
    {
      key: 'PAN',
      label: 'PAN Numbers Found',
      value: counts.PAN,
      Icon: IdCard,
      accent: 'text-violet-300 border-violet-400/25 bg-violet-500/10',
    },
    {
      key: 'AADHAAR',
      label: 'Aadhaar Numbers Found',
      value: counts.AADHAAR,
      Icon: Fingerprint,
      accent: 'text-emerald-300 border-emerald-400/25 bg-emerald-500/10',
    },
    {
      key: 'CREDIT_CARD',
      label: 'Valid Credit Cards Found',
      value: counts.CREDIT_CARD,
      Icon: CreditCard,
      accent: 'text-amber-300 border-amber-400/25 bg-amber-500/10',
      subnote:
        rejectedCount > 0
          ? `${rejectedCount} invalid rejected (Luhn)`
          : 'Luhn verified only',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
      {cards.map(({ key, label, value, Icon, accent, subnote }) => (
        <motion.div
          key={key}
          layout
          className="glass-panel glass-panel-hover flex flex-col justify-between rounded-2xl p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-xl border ${accent}`}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="font-display text-2xl font-bold text-white">
              <AnimatedCounter value={value} />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-xs font-medium text-slate-300">{label}</div>
            {subnote && <div className="mt-0.5 text-[10px] text-amber-300/90">{subnote}</div>}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export default memo(DetectionStats);
