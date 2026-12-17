import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { HOME_META, useLang, useCopy } from '@/lib/i18n';
import { BUSINESS_CASES, getCaseBySlug, getCaseIndex } from '@/data/businessCases';
import CaseDemoSandbox from '@/components/CaseDemoSandbox';

const COPY = {
  id: {
    back: '← Semua riset kasus',
    badge: 'AI Lokal · ACC Staf',
    s1: 'Akar masalah',
    s2: 'Mengapa harus AI lokal',
    s3: 'Cara Kuon 1 menyelesaikannya',
    s4: 'Di mana AI berhenti',
    s5: 'Target uji coba 2 minggu',
    prepTitle: 'Yang perlu disiapkan untuk kasus ini',
    prepLink: 'Lihat panduan persiapan lengkap (/mulai) →',
    frictionLabel: 'Gesekan harian yang teramati',
    cardTitle: 'Ringkasan dossier',
    engine: 'Engine',
    engineValue: 'Kuon 1 (Lokal / Privat)',
    control: 'Kontrol',
    controlValue: 'ACC Staf',
    integration: 'Integrasi',
    compliance: 'Kepatuhan',
    tryLabel: 'Contoh prompt untuk dicoba',
    liveSandboxBtn: 'Buka di Live Sandbox →',
    tryBtn: 'Uji skenario di Kuon 1 →',
    discussBtn: 'Diskusikan kasus ini',
    prev: 'Kasus sebelumnya',
    next: 'Kasus berikutnya',
    pageTitleSuffix: 'Riset Kasus',
  },
  en: {
    back: '← All case dossiers',
    badge: 'Local AI · Staff Approval',
    s1: 'The root problem',
    s2: 'Why it must be local AI',
    s3: 'How Kuon 1 solves it',
    s4: 'Where the AI stops',
    s5: 'Two-week pilot targets',
    prepTitle: 'What to prepare for this case',
    prepLink: 'See the full preparation guide (/mulai) →',
    frictionLabel: 'Observed daily friction',
    cardTitle: 'Dossier summary',
    engine: 'Engine',
    engineValue: 'Kuon 1 (Local / Private)',
    control: 'Control',
    controlValue: 'Staff Approval',
    integration: 'Integration',
    compliance: 'Compliance',
    tryLabel: 'Sample prompt to try',
    liveSandboxBtn: 'Open in Live Sandbox →',
    tryBtn: 'Test this scenario in Kuon 1 →',
    discussBtn: 'Discuss this case',
    prev: 'Previous case',
    next: 'Next case',
    pageTitleSuffix: 'Case Dossiers',
  },
};

const LIVE_SANDBOX_BY_SLUG: Record<string, string> = {
  'rekonsiliasi-invoice-ap': 'pengadaan-restoran',
  'tutup-buku-anomali-jurnal': 'tutup-buku-gl',
  'kontrol-food-cost-stok-fnb': 'food-cost-fnb',
  'perbandingan-penawaran-vendor-rfq': 'evaluasi-rfq',
  'analisis-ulasan-retensi-ritel': 'ulasan-kedai-kopi',
  'asisten-sop-audit-internal': 'tanya-sdm',
  'onboarding-pengetahuan-turnover-hr': 'tanya-sdm',
  'triase-komplain-whatsapp-order': 'keluhan-toko-online',
};

function SectionHeading({ number, children }: { number: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="font-display text-sm font-semibold text-[var(--burnt)]">{number}</span>
      <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">{children}</h2>
    </div>
  );
}

const CaseDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const c = useCopy(COPY);
  const { lang } = useLang();
  const caseData = slug ? getCaseBySlug(slug) : undefined;
  const copy = caseData?.[lang];
  const index = slug ? getCaseIndex(slug) : -1;
  const prev = index > 0 ? BUSINESS_CASES[index - 1] : undefined;
  const next = index >= 0 && index < BUSINESS_CASES.length - 1 ? BUSINESS_CASES[index + 1] : undefined;

  const pageTitle = caseData && copy ? `${copy.title} — ${c.pageTitleSuffix} ${caseData.code} | Kuon Studio` : '';
  const pageDescription = copy?.subtitle ?? '';

  useEffect(() => {
    if (!pageTitle) return;
    document.title = pageTitle;
    document.querySelector('meta[name="description"]')?.setAttribute('content', pageDescription);
    return () => {
      document.title = HOME_META[lang].title;
      document.querySelector('meta[name="description"]')?.setAttribute('content', HOME_META[lang].description);
    };
  }, [pageTitle, pageDescription, lang]);

  if (!caseData || !copy) {
    return <Navigate to="/kasus" replace />;
  }

  const integrationStat =
    copy.summaryStats.find((s) => s.label.toLowerCase().includes(lang === 'id' ? 'integrasi' : 'integration')) ??
    copy.summaryStats[2];
  const complianceStat =
    copy.summaryStats.find((s) =>
      s.label.toLowerCase().includes(lang === 'id' ? 'kepatuhan' : 'compliance')
    ) ?? copy.summaryStats[3];

  const tryLink = `/?prompt=${encodeURIComponent(copy.tryPrompt.prompt)}&mode=${copy.tryPrompt.mode}#produk`;
  const sandboxCaseId = slug ? LIVE_SANDBOX_BY_SLUG[slug] : undefined;

  const cardRows = [
    { label: c.engine, value: c.engineValue },
    { label: c.control, value: c.controlValue },
    { label: c.integration, value: integrationStat?.value ?? '—' },
    { label: c.compliance, value: complianceStat?.value ?? '—' },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <Navbar />
      <main className="pt-40 pb-20 sm:pt-28 md:pt-36">
        <div className="wrap">
          <p>
            <Link
              to="/kasus"
              className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
            >
              {c.back}
            </Link>
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <p className="eyebrow">
              {caseData.code} · {copy.sectorLabel}
            </p>
            <span className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 font-display text-[11px] font-semibold text-[var(--burnt)]">
              {c.badge}
            </span>
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.12]">
            {copy.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{copy.subtitle}</p>

          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[1.32rem] border border-[var(--line)] bg-[var(--soft)] lg:grid-cols-4">
            {copy.summaryStats.map((stat) => (
              <div key={stat.label} className="bg-[var(--card)] px-5 py-4">
                <dt className="font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                  {stat.label}
                </dt>
                <dd className="mt-1.5 text-[15px] font-medium leading-snug text-[var(--ink)]">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 xl:gap-14">
            <div className="min-w-0 space-y-16">
              <section aria-labelledby="kasus-01">
                <SectionHeading number="01">
                  <span id="kasus-01">{c.s1}</span>
                </SectionHeading>
                <div className="mt-5 space-y-4">
                  {copy.painPoint.paragraphs.map((para, i) => (
                    <p key={i} className="max-w-none text-[17px] leading-relaxed text-[var(--muted)]">
                      {para}
                    </p>
                  ))}
                </div>
                <p className="mt-8 font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  {c.frictionLabel}
                </p>
                <ul className="mt-3">
                  {copy.painPoint.friction.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 border-t border-[var(--line)] py-3.5 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                    >
                      <span className="shrink-0 font-semibold text-[var(--burnt)]" aria-hidden="true">
                        —
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="kasus-02">
                <SectionHeading number="02">
                  <span id="kasus-02">{c.s2}</span>
                </SectionHeading>
                <div className="mt-5 space-y-4">
                  {copy.whyLocalAi.map((para, i) => (
                    <p key={i} className="max-w-none text-[17px] leading-relaxed text-[var(--muted)]">
                      {para}
                    </p>
                  ))}
                </div>
              </section>

              <section aria-labelledby="kasus-03">
                <SectionHeading number="03">
                  <span id="kasus-03">{c.s3}</span>
                </SectionHeading>
                <ol className="mt-6">
                  {copy.kuonSolution.steps.map((step) => (
                    <li
                      key={step.step}
                      className="grid grid-cols-[2.75rem_1fr] items-baseline gap-x-4 border-t border-[var(--line)] py-5 last:border-b sm:gap-x-6"
                    >
                      <span className="font-display text-sm font-semibold text-[var(--burnt)]">{step.step}</span>
                      <span>
                        <span className="font-display text-lg font-semibold text-[var(--ink)]">{step.title}</span>
                        <span className="mt-1 block max-w-none text-[15px] leading-relaxed text-[var(--muted)]">
                          {step.detail}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>

                <div className="mt-8">
                  <CaseDemoSandbox slug={caseData.slug} />
                </div>
              </section>

              <section aria-labelledby="kasus-04">
                <SectionHeading number="04">
                  <span id="kasus-04">{c.s4}</span>
                </SectionHeading>
                <ul className="mt-6">
                  {copy.whereAiStops.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 border-t border-[var(--line)] py-3.5 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                    >
                      <span className="shrink-0 font-semibold text-[var(--burnt)]" aria-hidden="true">
                        —
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="kasus-05">
                <SectionHeading number="05">
                  <span id="kasus-05">{c.s5}</span>
                </SectionHeading>
                <ul className="mt-6">
                  {copy.pilotCriteria.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 border-t border-[var(--line)] py-3.5 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                    >
                      <span className="shrink-0 font-semibold text-[var(--success)]" aria-hidden="true">
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-10 font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  {c.prepTitle}
                </p>
                <ul className="mt-3">
                  {copy.prepItems.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 border-t border-[var(--line)] py-3.5 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                    >
                      <span className="shrink-0 font-semibold text-[var(--success)]" aria-hidden="true">
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4">
                  <Link
                    to="/mulai"
                    className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
                  >
                    {c.prepLink}
                  </Link>
                </p>
              </section>
            </div>

            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-6 shadow-[0_8px_32px_rgba(20,20,19,0.05)]">
                <h2 className="font-display text-base font-semibold text-[var(--ink)]">{c.cardTitle}</h2>
                <dl className="mt-4">
                  {cardRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] py-3 last:border-b-0 last:pb-0"
                    >
                      <dt className="shrink-0 text-sm text-[var(--muted)]">{row.label}</dt>
                      <dd className="text-right text-sm font-medium leading-snug text-[var(--ink)]">{row.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
                  <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                    {c.tryLabel}
                  </p>
                  <p className="mt-1.5 text-[13px] italic leading-relaxed text-[var(--muted)]">
                    “{copy.tryPrompt.prompt}”
                  </p>
                </div>

                {sandboxCaseId && (
                  <Link to={`/agentic-flow?case=${sandboxCaseId}`} className="btn-primary mt-5 w-full">
                    {c.liveSandboxBtn}
                  </Link>
                )}
                <Link to={tryLink} className={`${sandboxCaseId ? 'btn-secondary mt-3' : 'btn-primary mt-5'} w-full`}>
                  {c.tryBtn}
                </Link>
                <Link to="/#contact" className="btn-secondary mt-3 w-full">
                  {c.discussBtn}
                </Link>
              </div>
            </aside>
          </div>

          <nav
            aria-label={c.prev + ' / ' + c.next}
            className="mt-16 grid grid-cols-2 gap-6 border-t border-[var(--line)] pt-8"
          >
            {prev ? (
              <Link to={`/kasus/${prev.slug}`} className="group min-w-0">
                <span className="block font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  ← {c.prev} · {prev.code}
                </span>
                <span className="mt-1.5 block truncate font-display text-base font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--burnt)]">
                  {prev[lang].title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link to={`/kasus/${next.slug}`} className="group min-w-0 text-right">
                <span className="block font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  {next.code} · {c.next} →
                </span>
                <span className="mt-1.5 block truncate font-display text-base font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--burnt)]">
                  {next[lang].title}
                </span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CaseDetail;
