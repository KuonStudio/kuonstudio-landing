import { useState } from 'react';
import { useCopy } from '@/lib/i18n';
import { EMAIL, WHATSAPP_DISPLAY, waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kontak',
    title: 'Ceritakan pekerjaan yang ingin dibantu',
    body: 'Kirim pesan singkat lewat WhatsApp atau formulir ini. Kami balas dengan saran langkah pertama dan estimasi biayanya.',
    wa: 'Chat lewat WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin diskusi soal membangun AI untuk operasional perusahaan kami.',
    meta: [`WhatsApp: ${WHATSAPP_DISPLAY}`, `Email: ${EMAIL}`, 'Jakarta, Indonesia · Melayani klien lokal & global.'],
    name: 'Nama',
    namePh: 'Nama kamu',
    email: 'Email kerja',
    details: 'Pekerjaan yang ingin dibantu',
    detailsPh: 'Contoh: tiap hari admin membalas 80 chat order WA lalu cek stok manual ke POS.',
    send: 'Kirim lewat email',
    subject: (n: string) => `Diskusi proyek AI dari ${n}`,
  },
  en: {
    eyebrow: 'Contact',
    title: 'Tell us what you want AI to handle',
    body: 'Send a short message on WhatsApp or use this form. We reply with a clear first step and fixed estimate.',
    wa: 'Chat on WhatsApp',
    waText: 'Hi Kuon Studio, I would like to discuss building AI for our company operations.',
    meta: [`WhatsApp: ${WHATSAPP_DISPLAY}`, `Email: ${EMAIL}`, 'Jakarta, Indonesia · Serving local & global clients.'],
    name: 'Your name',
    namePh: 'Name',
    email: 'Work email',
    details: 'What you want to automate',
    detailsPh: 'Example: our admins answer 80 WhatsApp order chats a day and check POS stock manually.',
    send: 'Send via email',
    subject: (n: string) => `AI project inquiry from ${n}`,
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
    <section id="contact" className="py-16 md:py-24">
      <div className="wrap grid grid-cols-1 lg:grid-cols-[4fr_5fr] gap-10 lg:gap-16">
        <div>
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.6rem)] text-[#141413]">{c.title}</h2>
          <p className="mt-3 text-lg text-[#141413]/70">{c.body}</p>
          <a href={waLink(c.waText)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
            {c.wa}
          </a>
          <ul className="mt-6 space-y-1.5 text-[15px] text-[#141413]/65">
            {c.meta.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-[#e8e6dc] rounded-2xl p-6 md:p-7 space-y-4">
          <div>
            <label htmlFor="name" className="block font-display font-semibold text-sm text-[#141413] mb-1.5">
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
            <label htmlFor="email" className="block font-display font-semibold text-sm text-[#141413] mb-1.5">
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
              placeholder="nama@perusahaan.com"
            />
          </div>

          <div>
            <label htmlFor="details" className="block font-display font-semibold text-sm text-[#141413] mb-1.5">
              {c.details}
            </label>
            <textarea
              id="details"
              value={formData.details}
              onChange={(e) => setFormData({ ...formData, details: e.target.value })}
              required
              rows={4}
              className="field resize-y"
              placeholder={c.detailsPh}
            />
          </div>

          <button type="submit" className="btn-secondary w-full">
            {c.send}
          </button>
        </form>
      </div>
    </section>
  );
};

export default AccessSection;
