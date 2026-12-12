import { useCopy } from '@/lib/i18n';
import { EMAIL, waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kontak',
    body: 'Ceritakan satu pekerjaan berulang di kantormu — dokumen, rekap, atau pencocokan yang makan waktu. Kita sepakati pilot kecil, ukur jam yang dihemat, baru lanjut.',
    wa: 'Chat lewat WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin membahas satu pekerjaan berulang di perusahaan kami untuk diotomasi dengan AI privat.',
    email: 'Email',
  },
  en: {
    eyebrow: 'Contact',
    body: 'Tell us about one repetitive job at your office — documents, recaps, or matching that eats time. We agree on a small pilot, measure the hours saved, then continue.',
    wa: 'Chat on WhatsApp',
    waText: 'Hi Kuon Studio, I would like to discuss one repetitive job at our company to automate with private AI.',
    email: 'Email',
  },
};

const ContactSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="contact" className="scroll-mt-20 border-t border-[#e2e8f0] py-16 md:py-24">
      <div className="wrap text-center">
        <p className="eyebrow">{c.eyebrow}</p>
        <p className="mx-auto mt-4 max-w-2xl font-display text-xl font-medium leading-relaxed text-[#0f172a] md:text-2xl">
          {c.body}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href={waLink(c.waText)} target="_blank" rel="noopener noreferrer" className="btn-primary">
            {c.wa}
          </a>
          <a href={`mailto:${EMAIL}`} className="btn-secondary">
            {c.email}
          </a>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
