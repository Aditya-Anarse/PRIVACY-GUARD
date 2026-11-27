import { motion } from 'framer-motion';

const INDICATORS = [
  {
    value: '06',
    label: 'PII Detection Categories',
    detail: 'Email, Phone, IPv4, PAN, Aadhaar & Credit Card',
  },
  {
    value: '03',
    label: 'Redaction Modes',
    detail: 'Full Mask, Partial Mask & Pseudonymization',
  },
  {
    value: '100%',
    label: 'Local Processing',
    detail: 'Executed inside browser memory only',
  },
  {
    value: '00',
    label: 'External API Calls',
    detail: 'Zero server upload, zero cloud logging',
  },
];

export default function TrustIndicators() {
  return (
    <section className="relative py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INDICATORS.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="glass-panel glass-panel-hover rounded-2xl p-5"
            >
              <div className="font-display text-3xl font-bold tracking-tight text-cyan-300 sm:text-4xl">
                {item.value}
              </div>
              <div className="mt-1.5 font-display text-sm font-semibold text-white">
                {item.label}
              </div>
              <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
