import { useState } from 'react';
import { useCopy } from '@/lib/i18n';
import { EMAIL, WHATSAPP_DISPLAY, waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kontak',
    title: 'Pekerjaan apa yang paling menyita waktu timmu?',
    body: 'Ceritakan singkat. Sebutkan aplikasi yang dipakai dan langkah yang paling melelahkan. Kami balas dengan saran langkah pertama.',
    wa: 'Mulai obrolan di WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin membahas cara meringankan operasional bisnis saya dengan AI.',
    list: [`WhatsApp: ${WHATSAPP_DISPLAY}`, `Email: ${EMAIL}`, 'Berbasis di Jakarta, melayani klien di seluruh dunia.', 'Harga tetap, disepakati sebelum mulai.'],
    name: 'Nama',
    namePh: 'Nama kamu',
    email: 'Email kerja',
    emailHint: 'Hanya dipakai untuk membalas.',
    details: 'Pekerjaan yang ingin kamu ringankan',
    detailsPh: 'Contoh: tiap hari kami membalas 50 chat pesanan lalu menyalinnya ke spreadsheet.',
    send: 'Kirim lewat email',
    sendHint: `Membuka aplikasi email ke ${EMAIL}.`,
    subject: (n: string) => `Pertanyaan proyek dari ${n}`,
  },
  en: {
    eyebrow: 'Contact',
    title: 'Which job eats most of your team’s time?',
    body: 'Tell us briefly. Name the apps you use and the step that wears people out. We reply with a suggested first step.',
    wa: 'Start a conversation on WhatsApp',
    waText: 'Hi Kuon Studio, I would like to talk about easing my business operations with AI.',
    list: [`WhatsApp: ${WHATSAPP_DISPLAY}`, `Email: ${EMAIL}`, 'Based in Jakarta, serving clients worldwide.', 'Fixed price, agreed before we start.'],
    name: 'Your name',
    namePh: 'Name',
    email: 'Work email',
    emailHint: 'Only used to reply to you.',
    details: 'The work you want to lighten',
    detailsPh: 'Example: every day we answer 50 order chats and then copy them into a spreadsheet.',
    send: 'Send by email',
    sendHint: `Opens your email app addressed to ${EMAIL}.`,
    subject: (n: string) => `Project inquiry from ${n}`,
  },
};

const AccessSection = () => {
  const c = useCopy(COPY);
  const [formData, setFormData] = useState({ name: '', email: '', details: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(c.subject(formData.name));
    const body = encodeURIComponent(`${c.name}: ${formData.name}\nEmail: ${formData.email}\n\n${c.details}:\n${formData.details}`);
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
  };

  return (
    <section id="contact" className="py-16 md:py-24 bg-white border-t border-[#e8e6dc]">
      <div className="wrap grid grid-cols-1 lg:grid-cols-[4fr_5fr] gap-10 lg:gap-20">
        <div>
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413]">{c.title}</h2>
          <p className="mt-4 text-lg text-[#141413]/70">{c.body}</p>
          <a href={waLink(c.waText)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
            {c.wa}
          </a>
          <ul className="mt-6 space-y-2 text-[#141413]/70">
            {c.list.map((item) => (
              <li key={item}>— {item}</li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#faf9f5] border border-[#e8e6dc] rounded-2xl p-6 md:p-8 space-y-5">
          <div>
            <label htmlFor="name" className="block font-display font-semibold text-[15px] text-[#141413] mb-2">
              {c.name}
            </label>
            <input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              autoComplete="name"
              className="field"
              placeholder={c.namePh}
            />
          </div>

          <div>
            <label htmlFor="email" className="block font-display font-semibold text-[15px] text-[#141413] mb-2">
              {c.email}
            </label>
            <input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              autoComplete="email"
              className="field"
              placeholder="you@company.com"
            />
            <p className="mt-1.5 text-sm text-[#141413]/60">{c.emailHint}</p>
          </div>

          <div>
            <label htmlFor="details" className="block font-display font-semibold text-[15px] text-[#141413] mb-2">
              {c.details}
            </label>
            <textarea
              id="details"
              value={formData.details}
              onChange={(e) => setFormData({ ...formData, details: e.target.value })}
              required
              rows={5}
              className="field resize-y"
              placeholder={c.detailsPh}
            />
          </div>

          <button type="submit" className="btn-secondary w-full">
            {c.send}
          </button>
          <p className="text-sm text-[#141413]/60">{c.sendHint}</p>
        </form>
      </div>
    </section>
  );
};

export default AccessSection;
