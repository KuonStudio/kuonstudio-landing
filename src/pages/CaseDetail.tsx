import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { HOME_META, useLang, useCopy } from '@/lib/i18n';
import { BUSINESS_CASES, getCaseBySlug } from '@/data/businessCases';
import { agenticFlowCasePath, sandboxCaseForSlug } from '@/lib/caseLinks';
import { CASE_LEADS } from '@/data/caseLeads';
import CaseDemoSandbox from '@/components/CaseDemoSandbox';

const COPY = {
  id: {
    back: '← Semua use case',
    badge: 'AI Lokal · ACC Staf',
    ctaSim: 'Coba simulasi langsung →',
    discussBtn: 'Diskusikan kasus ini',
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
    tryBtn: 'Uji skenario di Kuon 1 →',
    blueprintLabel: 'Kerangka teknis alur',
    demoLabel: 'Demo interaktif alur kerja',
    howTitle: 'Cara kerjanya',
    howNote: 'Agen hanya menyiapkan draf dan bukti. Setiap tindakan penting tetap menunggu ACC staf.',
    detailsSummary: 'Lihat detail teknis, privasi AI lokal, & persiapan pilot 2 minggu',
    otherTitle: 'Use case lainnya',
    otherAll: 'Semua use case →',
    otherContact: 'Diskusikan kebutuhan tim',
    openCase: 'Buka use case →',
    pageTitleSuffix: 'Riset Kasus',
  },
  en: {
    back: '← All use cases',
    badge: 'Local AI · Staff Approval',
    ctaSim: 'Try the live simulation →',
    discussBtn: 'Discuss this case',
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
    tryBtn: 'Test this scenario in Kuon 1 →',
    blueprintLabel: 'Workflow blueprint',
    demoLabel: 'Interactive workflow demo',
    howTitle: 'How it works',
    howNote: 'The agent only prepares drafts and evidence. Every important action still waits for staff approval.',
    detailsSummary: 'See technical details, local AI privacy & 2-week pilot prep',
    otherTitle: 'Other use cases',
    otherAll: 'All use cases →',
    otherContact: 'Discuss your team’s needs',
    openCase: 'Open use case →',
    pageTitleSuffix: 'Case Dossiers',
  },
};

function SubHeading({ number, children }: { number: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="font-display text-sm font-semibold text-[var(--burnt)]">{number}</span>
      <h3 className="font-display text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">{children}</h3>
    </div>
  );
}

const CaseDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const c = useCopy(COPY);
  const { lang } = useLang();
  const caseData = slug ? getCaseBySlug(slug) : undefined;
  const copy = caseData?.[lang];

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

  const steps = copy.kuonSolution.steps;
  const mainSteps = steps.slice(0, 3);
  const lead = CASE_LEADS[caseData.slug]?.[lang] ?? copy.subtitle;

  const integrationStat =
    copy.summaryStats.find((s) => s.label.toLowerCase().includes(lang === 'id' ? 'integrasi' : 'integration')) ??
    copy.summaryStats[2];
  const complianceStat =
    copy.summaryStats.find((s) =>
      s.label.toLowerCase().includes(lang === 'id' ? 'kepatuhan' : 'compliance')
    ) ?? copy.summaryStats[3];

  const tryLink = `/?prompt=${encodeURIComponent(copy.tryPrompt.prompt)}&mode=${copy.tryPrompt.mode}#produk`;
  const sandboxCaseId = slug ? sandboxCaseForSlug(slug) : undefined;
  const simTo = sandboxCaseId ? agenticFlowCasePath(sandboxCaseId) : '/#produk';
  const heroStats = copy.summaryStats.slice(0, 3);

  const cardRows = [
    { label: c.engine, value: c.engineValue },
    { label: c.control, value: c.controlValue },
    { label: c.integration, value: integrationStat?.value ?? '—' },
    { label: c.compliance, value: complianceStat?.value ?? '—' },
  ];

  const sameSector = BUSINESS_CASES.filter((item) => item.slug !== caseData.slug && item.sector === caseData.sector);
  const otherSector = BUSINESS_CASES.filter((item) => item.slug !== caseData.slug && item.sector !== caseData.sector);
  const related = [...sameSector, ...otherSector].slice(0, 3);

  return (
    <div className="relative min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <Navbar />
      <main className="pb-20 pt-[7.5rem] sm:pt-28 md:pt-32">
        <div className="wrap">
          <section aria-labelledby="case-title">
            <p>
              <Link
                to="/kasus"
                className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
              >
                {c.back}
              </Link>
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <p className="eyebrow">Use case · {copy.sectorLabel}</p>
              <span className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 font-display text-[11px] font-semibold text-[var(--burnt)]">
                {c.badge}
              </span>
            </div>
            <h1
              id="case-title"
              className="mt-3 max-w-3xl font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.12]"
            >
              {copy.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{lead}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to={simTo} data-testid="case-sim-cta" className="btn-primary !px-5 !py-3 !text-[15px]">
                {c.ctaSim}
              </Link>
              <Link to="/#contact" className="btn-secondary !px-5 !py-3 !text-[15px]">
                {c.discussBtn}
              </Link>
            </div>

            <dl className="mt-8 grid gap-x-8 gap-y-3 border-t border-[var(--line)] pt-5 sm:grid-cols-3 sm:gap-y-0">
              {heroStats.map((stat) => (
                <div key={stat.label} className="min-w-0">
                  <dt className="font-mono text-[10.5px] font-medium uppercase tracking-wide text-[var(--muted)]">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold leading-snug text-[var(--ink)]">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-label={c.demoLabel} className="mt-10">
            <CaseDemoSandbox slug={caseData.slug} />
          </section>

          <section aria-labelledby="case-how" className="mt-14">
            <h2
              id="case-how"
              className="font-display text-2xl font-semibold tracking-[-0.04em] text-[var(--ink)]"
            >
              {c.howTitle}
            </h2>
            <ol className="mt-6 grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
              {mainSteps.map((step, index) => (
                <li key={step.step} className="border-t border-dashed border-[var(--burnt)] pt-5">
                  <span className="mono-badge font-mono text-sm">
                    {step.step || String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-[635] tracking-[-0.04em] text-[var(--ink)]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">{step.detail}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 flex items-start gap-2.5 text-sm leading-relaxed text-[var(--muted)]">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
              <span>{c.howNote}</span>
            </p>
          </section>

          <details
            className="group mt-12 rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] px-5 py-4 md:px-7 md:py-5"
            data-testid="case-details"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[15px] font-semibold text-[var(--ink)] transition-colors hover:text-[var(--burnt)] md:text-base [&::-webkit-details-marker]:hidden">
              <span>{c.detailsSummary}</span>
              <ChevronDown
                size={18}
                className="shrink-0 text-[var(--muted)] transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>

            <div className="mt-6 border-t border-[var(--line)] pt-6">
              <div className="grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
                <div className="min-w-0 space-y-10">
                  <section>
                    <SubHeading number="01">{c.s1}</SubHeading>
                    <div className="mt-4 space-y-3.5">
                      {copy.painPoint.paragraphs.map((para, i) => (
                        <p key={i} className="text-[15px] leading-relaxed text-[var(--muted)]">
                          {para}
                        </p>
                      ))}
                    </div>
                    <p className="mt-6 font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {c.frictionLabel}
                    </p>
                    <ul className="mt-2.5">
                      {copy.painPoint.friction.map((item) => (
                        <li
                          key={item}
                          className="flex gap-3 border-t border-[var(--line)] py-3 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                        >
                          <span className="shrink-0 font-semibold text-[var(--burnt)]" aria-hidden="true">
                            —
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section>
                    <SubHeading number="02">{c.s2}</SubHeading>
                    <div className="mt-4 space-y-3.5">
                      {copy.whyLocalAi.map((para, i) => (
                        <p key={i} className="text-[15px] leading-relaxed text-[var(--muted)]">
                          {para}
                        </p>
                      ))}
                    </div>
                  </section>

                  <section>
                    <SubHeading number="03">{c.s3}</SubHeading>
                    <ol className="mt-4">
                      {steps.map((step) => (
                        <li
                          key={step.step}
                          className="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 border-t border-[var(--line)] py-4 last:border-b"
                        >
                          <span className="font-display text-sm font-semibold text-[var(--burnt)]">{step.step}</span>
                          <span>
                            <span className="font-display text-[15px] font-semibold text-[var(--ink)]">
                              {step.title}
                            </span>
                            <span className="mt-1 block text-sm leading-relaxed text-[var(--muted)]">
                              {step.detail}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>

                  <section>
                    <SubHeading number="04">{c.s4}</SubHeading>
                    <ul className="mt-4">
                      {copy.whereAiStops.map((item) => (
                        <li
                          key={item}
                          className="flex gap-3 border-t border-[var(--line)] py-3 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                        >
                          <span className="shrink-0 font-semibold text-[var(--burnt)]" aria-hidden="true">
                            —
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section>
                    <SubHeading number="05">{c.s5}</SubHeading>
                    <ul className="mt-4">
                      {copy.pilotCriteria.map((item) => (
                        <li
                          key={item}
                          className="flex gap-3 border-t border-[var(--line)] py-3 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                        >
                          <span className="shrink-0 font-semibold text-[var(--success)]" aria-hidden="true">
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <p className="mt-8 font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {c.prepTitle}
                    </p>
                    <ul className="mt-2.5">
                      {copy.prepItems.map((item) => (
                        <li
                          key={item}
                          className="flex gap-3 border-t border-[var(--line)] py-3 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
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

                <aside className="min-w-0 space-y-4">
                  <div className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--paper)] p-5">
                    <h3 className="font-display text-base font-semibold text-[var(--ink)]">{c.cardTitle}</h3>
                    <dl className="mt-3">
                      {cardRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] py-2.5 last:border-b-0 last:pb-0"
                        >
                          <dt className="shrink-0 text-sm text-[var(--muted)]">{row.label}</dt>
                          <dd className="text-right text-sm font-medium leading-snug text-[var(--ink)]">{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <span className="mt-4 inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 font-display text-[11px] font-semibold text-[var(--burnt)]">
                      {copy.localAiTag}
                    </span>
                  </div>

                  <div className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--paper)] p-5">
                    <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {c.tryLabel}
                    </p>
                    <p className="mt-1.5 text-[13px] italic leading-relaxed text-[var(--muted)]">
                      “{copy.tryPrompt.prompt}”
                    </p>
                    <Link to={tryLink} className="btn-secondary mt-4 w-full !px-4 !py-2.5 !text-sm">
                      {c.tryBtn}
                    </Link>
                  </div>

                  <div className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--paper)] p-5">
                    <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {c.blueprintLabel}
                    </p>
                    <pre className="mt-2 max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--line)] bg-[var(--card)] p-3 font-mono text-[11px] leading-relaxed text-[var(--muted)]">
                      {copy.kuonSolution.blueprintSnippet}
                    </pre>
                  </div>
                </aside>
              </div>
            </div>
          </details>

          <section aria-labelledby="case-other" className="mt-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2
                id="case-other"
                className="font-display text-2xl font-semibold tracking-[-0.04em] text-[var(--ink)]"
              >
                {c.otherTitle}
              </h2>
              <Link
                to="/kasus"
                className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
              >
                {c.otherAll}
              </Link>
            </div>
            <ul className="mt-5 grid gap-3 sm:grid-cols-3">
              {related.map((item) => {
                const itemCopy = item[lang];
                return (
                  <li key={item.slug} className="flex">
                    <Link
                      to={`/kasus/${item.slug}`}
                      className="group flex h-full w-full flex-col rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-5 shadow-signature transition-shadow hover:shadow-[0_1px_3px_rgba(33,22,9,0.07),0_18px_38px_-14px_rgba(33,22,9,0.2)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--burnt)]">{item.code}</span>
                        <span className="truncate font-mono text-[10.5px] uppercase tracking-wide text-[var(--muted)]">
                          {itemCopy.sectorLabel}
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-display text-base font-semibold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--burnt)]">
                        {itemCopy.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--muted)]">
                        {itemCopy.subtitle}
                      </p>
                      <span className="mt-auto inline-flex items-center pt-4 font-display text-sm font-semibold text-[var(--burnt)]">
                        {c.openCase}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-6">
              <Link
                to="/kasus"
                className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
              >
                {c.back}
              </Link>
              <Link to="/#contact" className="btn-secondary !px-5 !py-2.5 !text-sm">
                {c.otherContact}
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CaseDetail;
