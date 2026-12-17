import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Mail, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { useCopy, useLang } from '@/lib/i18n';
import {
  CONTACT_PREFILL_EVENT,
  EMAIL,
  consumeContactPrefill,
  waLink,
  type ContactPrefill,
} from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Mulai diskusi',
    title: 'Ceritakan satu pekerjaan yang makan waktu',
    body: 'Cukup tinggalkan email kerja dan gambaran singkatnya. Kami balas dengan saran langkah pilot pertama dalam 1 hari kerja:',
    points: [
      'Tugas rutin yang ingin Anda permudah',
      'Seberapa sering tim Anda mengerjakannya',
      'Satu contoh tanpa data rahasia',
    ],
    privacy: 'Privasi terjaga — nomor WhatsApp opsional, dan data Anda tidak dibagikan ke pihak mana pun.',
    directEmail: 'Atau tulis langsung ke',
    prefillBadge: (src: string) => `Terisi dari ${src}`,
    clearPrefill: 'Reset',
    messageLabel: 'Pekerjaan yang ingin dibantu',
    messagePlaceholder: 'Contoh: tim admin kami mencocokkan 80 faktur pemasok per minggu secara manual dari PDF ke spreadsheet...',
    nameLabel: 'Nama atau nama usaha',
    namePlaceholder: 'Contoh: Rina — PT Sumber Maju',
    emailLabel: 'Email kerja',
    emailPlaceholder: 'nama@perusahaan.com',
    waLabel: 'WhatsApp (opsional)',
    waPlaceholder: 'Isi hanya jika ingin dibalas lewat WA',
    submit: 'Kirim & minta saran awal',
    submitting: 'Mengirim...',
    successTitle: 'Pesan Anda sudah kami terima',
    successBody: (email: string) =>
      `Kami akan membalas ke ${email} dengan saran langkah pilot pertama dalam 1 hari kerja.`,
    fastTrackLabel: 'Butuh respon lebih cepat?',
    waAfterSubmit: 'Lanjut di WhatsApp',
    sendAnother: 'Kirim pesan lain',
    fallbackEmail: 'Kirim lewat email saja',
    genericError: 'Pengiriman sedang terkendala. Coba lagi sebentar atau kirim langsung lewat email.',
    waGreeting: (name: string, email: string, msg: string) =>
      `Halo Kuon Studio, saya ${name} (${email}). Saya baru kirim pesan lewat situs:\n\n${msg}`,
  },
  en: {
    eyebrow: 'Start a conversation',
    title: 'Which task takes up too much of your time?',
    body: 'Leave your work email and a short note. We will reply with concrete first pilot steps within one business day:',
    points: [
      'Which routine task you want to simplify',
      'How often your team handles it',
      'One example — no confidential data needed',
    ],
    privacy: 'Privacy first — WhatsApp is optional, and your details are never shared with third parties.',
    directEmail: 'Or email us directly at',
    prefillBadge: (src: string) => `Prefilled from ${src}`,
    clearPrefill: 'Reset',
    messageLabel: 'Workflow you want help with',
    messagePlaceholder: 'Example: our ops team reconciles 80 supplier invoices every week from PDFs into spreadsheets...',
    nameLabel: 'Your name or company',
    namePlaceholder: 'Example: Rina — Sumber Maju',
    emailLabel: 'Work email',
    emailPlaceholder: 'name@company.com',
    waLabel: 'WhatsApp (optional)',
    waPlaceholder: 'Only if you prefer a WhatsApp reply',
    submit: 'Send & get pilot advice',
    submitting: 'Sending...',
    successTitle: 'We received your note',
    successBody: (email: string) =>
      `We will reply to ${email} with first pilot steps within one business day.`,
    fastTrackLabel: 'Need a faster response?',
    waAfterSubmit: 'Continue on WhatsApp',
    sendAnother: 'Send another message',
    fallbackEmail: 'Send via email instead',
    genericError: 'Delivery hit a temporary snag. Please try again shortly or email us directly.',
    waGreeting: (name: string, email: string, msg: string) =>
      `Hi Kuon Studio, I’m ${name} (${email}). I just submitted a note on your website:\n\n${msg}`,
  },
};

const ContactSection = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [source, setSource] = useState('kuonstudio.com');
  const [page, setPage] = useState('/');
  const [prefillSource, setPrefillSource] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    name: string;
    email: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    const applyPrefill = (prefill: ContactPrefill, shouldFocus: boolean) => {
      setSubmitted(null);
      setError(null);
      setMessage(prefill.message);
      setSource(prefill.source || 'kuonstudio.com');
      setPage(prefill.page || '/');
      setPrefillSource(prefill.source || null);
      if (shouldFocus) {
        window.setTimeout(() => nameInputRef.current?.focus(), 350);
      }
    };

    const queued = consumeContactPrefill();
    if (queued) {
      applyPrefill(queued, false);
      if (window.location.hash === '#contact') {
        window.setTimeout(() => {
          document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }
    }

    const onPrefill = (event: Event) => {
      const detail = (event as CustomEvent<ContactPrefill>).detail;
      if (detail?.message) {
        consumeContactPrefill();
        applyPrefill(detail, true);
      }
    };
    window.addEventListener(CONTACT_PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(CONTACT_PREFILL_EVENT, onPrefill);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          whatsapp: whatsapp.trim(),
          message: message.trim(),
          source,
          page,
          lang,
          website,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const msg =
          data && typeof data === 'object' && 'error' in data && typeof data.error?.message === 'string'
            ? data.error.message
            : c.genericError;
        setError(msg);
        return;
      }
      setSubmitted({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
    } catch {
      setError(c.genericError);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setError(null);
    setMessage('');
    setPrefillSource(null);
    setSource('kuonstudio.com');
    setPage('/');
  };

  const fallbackMailto = `mailto:${EMAIL}?subject=${encodeURIComponent(
    `[Kuon Studio] ${name.trim() || 'Diskusi Agen AI'}`
  )}&body=${encodeURIComponent(message.trim())}`;

  return (
    <section id="contact" className="scroll-mt-24 border-t border-[var(--line)] py-16 md:py-24">
      <div className="wrap grid items-start gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12">
        <div className="max-w-xl">
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 className="mt-3 font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
            {c.title}
          </h2>
          <p className="mt-3 text-[17px] leading-relaxed text-[var(--muted)]">{c.body}</p>
          <ul className="mt-5 space-y-2.5">
            {c.points.map((point) => (
              <li key={point} className="flex gap-3 text-[15px] leading-relaxed text-[var(--muted)]">
                <span className="shrink-0 font-semibold text-[var(--burnt)]" aria-hidden="true">
                  —
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--soft)]/60 px-4 py-3 text-sm leading-relaxed text-[var(--muted)]">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
            <span>{c.privacy}</span>
          </div>

          <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]">
            <Mail size={15} className="text-[var(--burnt)]" aria-hidden="true" />
            <span>{c.directEmail}</span>
            <a
              href={`mailto:${EMAIL}`}
              className="font-mono text-[13px] font-medium text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 transition-colors hover:text-[var(--burnt)]"
            >
              {EMAIL}
            </a>
          </p>
        </div>

        <div className="shadow-signature rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-6 md:p-8">
          {submitted ? (
            <div role="status" aria-live="polite" className="space-y-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-[var(--tint)] text-[var(--success)]">
                  <CheckCircle2 size={22} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-[-0.03em] text-[var(--ink)]">
                    {c.successTitle}
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--muted)]">
                    {c.successBody(submitted.email)}
                  </p>
                </div>
              </div>

              <div className="border-t border-[var(--line)] pt-5">
                <p className="text-sm font-medium text-[var(--muted)]">{c.fastTrackLabel}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <a
                    href={waLink(c.waGreeting(submitted.name, submitted.email, submitted.message))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary gap-2"
                  >
                    <MessageCircle size={16} aria-hidden="true" />
                    {c.waAfterSubmit}
                  </a>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-2 py-2 font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
                  >
                    {c.sendAnother}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {prefillSource && (
                <div className="flex items-center justify-between gap-2 rounded-full border border-[var(--deep)]/30 bg-[var(--tint)] px-3.5 py-1.5 text-xs font-medium text-[var(--burnt)]">
                  <span>{c.prefillBadge(prefillSource)}</span>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1 font-semibold hover:text-[var(--ink)]"
                  >
                    <X size={13} aria-hidden="true" />
                    {c.clearPrefill}
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="contact-message" className="block font-display text-sm font-semibold text-[var(--ink)]">
                  {c.messageLabel}
                </label>
                <textarea
                  id="contact-message"
                  required
                  minLength={5}
                  maxLength={3000}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={c.messagePlaceholder}
                  className="field mt-1.5 min-h-[112px] resize-y"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block font-display text-sm font-semibold text-[var(--ink)]">
                    {c.nameLabel}
                  </label>
                  <input
                    ref={nameInputRef}
                    id="contact-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={c.namePlaceholder}
                    className="field mt-1.5"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block font-display text-sm font-semibold text-[var(--ink)]">
                    {c.emailLabel}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={180}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={c.emailPlaceholder}
                    className="field mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-wa" className="block font-display text-sm font-semibold text-[var(--ink)]">
                  {c.waLabel}
                </label>
                <input
                  id="contact-wa"
                  type="tel"
                  maxLength={40}
                  autoComplete="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder={c.waPlaceholder}
                  className="field mt-1.5"
                />
              </div>

              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/5 px-4 py-3 text-sm text-[var(--danger)]">
                  <p>{error}</p>
                  <a
                    href={fallbackMailto}
                    className="mt-1.5 inline-block font-semibold underline underline-offset-4 hover:text-[var(--ink)]"
                  >
                    {c.fallbackEmail} →
                  </a>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full gap-2 disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? c.submitting : c.submit}
                  {!submitting && <ArrowRight size={16} aria-hidden="true" />}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
