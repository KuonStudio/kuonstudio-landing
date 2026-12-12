import { useCopy } from '@/lib/i18n';
import { EMAIL, waLink } from '@/lib/contact';

const COPY = {
  id: {
    title: 'Ceritakan satu pekerjaan yang makan waktu',
    body: 'Kami bisa menyarankan langkah awal jika Anda memberi tahu kami:',
    points: [
      'Tugas yang ingin Anda permudah',
      'Seberapa sering tim Anda mengerjakannya',
      'Satu contoh tanpa data rahasia',
    ],
    wa: 'Chat lewat WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin membahas satu pekerjaan berulang di perusahaan kami untuk diotomasi dengan AI privat.',
    email: 'Email',
  },
  en: {
    title: 'Which task takes up too much of your time?',
    body: 'Share these three things, and we will reply with the first pilot steps:',
    points: [
      'What the job is — documents, recaps, or matching',
      'How often it happens — times per day or week',
      'One example — just an example, no confidential data',
    ],
    wa: 'Chat on WhatsApp',
    waText: 'Hi Kuon Studio, I would like to discuss one repetitive job at our company to automate with private AI.',
    email: 'Email',
  },
};

const ContactSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="contact" className="scroll-mt-24 border-t border-[#e2e8f0] py-16 md:py-24">
      <div className="wrap">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold leading-tight text-[#0f172a] md:text-[2rem]">{c.title}</h2>
          <p className="mt-3 text-[17px] leading-relaxed text-[#0f172a]/75">{c.body}</p>
          <ul className="mt-5 space-y-2.5">
            {c.points.map((point) => (
              <li key={point} className="flex gap-3 text-[15px] leading-relaxed text-[#0f172a]/80">
                <span className="shrink-0 font-semibold text-[#0f766e]" aria-hidden="true">
                  —
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href={waLink(c.waText)} target="_blank" rel="noopener noreferrer" className="btn-primary">
              {c.wa}
            </a>
            <a href={`mailto:${EMAIL}`} className="btn-secondary">
              {c.email}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
