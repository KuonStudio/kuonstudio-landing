import { useCopy } from '@/lib/i18n';
import { EMAIL, waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kontak',
    body: 'Kuon Studio membangun agen AI privat — deployment lokal/self-hosted dan workflow khusus untuk operasional perusahaan.',
    wa: 'Chat lewat WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin diskusi soal pasang AI di operasional perusahaan kami.',
    email: 'Email',
  },
  en: {
    eyebrow: 'Contact',
    body: 'Kuon Studio builds private AI agents — local/self-hosted deployment and custom workflows for company operations.',
    wa: 'Chat on WhatsApp',
    waText: 'Hi Kuon Studio, I would like to discuss building AI for our company operations.',
    email: 'Email',
  },
};

const ContactSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="contact" className="scroll-mt-20 border-t border-[#e8e6dc] py-16 md:py-24">
      <div className="wrap text-center">
        <p className="eyebrow">{c.eyebrow}</p>
        <p className="mx-auto mt-4 max-w-2xl font-display text-xl font-medium leading-relaxed text-[#141413] md:text-2xl">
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
