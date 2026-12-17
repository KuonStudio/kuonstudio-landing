import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Check, FileSpreadsheet, Search, ShieldCheck, Sparkles,
} from 'lucide-react';
import { useCopy, useLang, type Lang } from '@/lib/i18n';
import {
  SHOWCASE_BIDANG,
  SHOWCASE_ITEMS,
  showcaseCategoryLabel,
  showcaseHref,
  type BlueprintShowcaseItem,
  type ShowcaseFilter,
  type ShowcaseItem,
  type ShowcasePreviewKind,
  type ShowcaseTypeFilter,
} from '@/data/agenticShowcase';

const COPY = {
  id: {
    eyebrow: 'Dibuat dengan Kuon AI',
    title: 'Agentic Flow',
    accent: 'Showcase',
    lead: 'Pilih satu alur, lihat Kuon bekerja dengan data contoh atau file Anda, lalu Anda yang memutuskan sebelum ada tindakan.',
    searchLabel: 'Cari alur atau tool',
    searchPlaceholder: 'Cari alur atau tool…',
    badgeLive: 'Simulasi live',
    badgeFile: 'File sendiri',
    badgeBlueprint: 'Blueprint alur',
    typeLabel: 'Tipe alur',
    bidangLabel: 'Bidang',
    cta: 'Coba alur ini',
    ctaBlueprint: 'Lihat alur',
    emptyTitle: 'Tidak ada alur yang cocok',
    emptyBody: 'Coba kata kunci lain, atau tampilkan semua kategori.',
    clear: 'Tampilkan semua',
    footerTitle: 'Butuh alur yang belum ada di sini?',
    footerBody: 'Ceritakan satu pekerjaan rutin tim Anda. Kami siapkan pilot 2 minggu dengan ACC staf.',
    footerCta: 'Diskusikan alur Anda',
    footerCases: 'Lihat use case →',
    liveNote: 'Kartu bertanda simulasi live membuka ruang kerja dengan data contoh; kartu file sendiri membuka unggah file Anda; kartu blueprint membuka halaman detail alurnya. Tidak ada API yang dipanggil sampai kartu dibuka.',
    showing: (shown: number, total: number) => `Menampilkan ${shown} dari ${total} alur`,
  },
  en: {
    eyebrow: 'Built with Kuon AI',
    title: 'Agentic Flow',
    accent: 'Showcase',
    lead: 'Pick a workflow, watch Kuon work with sample data or your own file, then you decide before anything happens.',
    searchLabel: 'Search workflows or tools',
    searchPlaceholder: 'Search workflows or tools…',
    badgeLive: 'Live simulation',
    badgeFile: 'Own file',
    badgeBlueprint: 'Workflow blueprint',
    typeLabel: 'Workflow type',
    bidangLabel: 'Sector',
    cta: 'Try this workflow',
    ctaBlueprint: 'View workflow',
    emptyTitle: 'No matching workflows',
    emptyBody: 'Try another keyword, or show every category.',
    clear: 'Show all',
    footerTitle: 'Need a workflow that is not listed yet?',
    footerBody: 'Tell us one routine task your team repeats. We can prepare a 2-week pilot with staff approval.',
    footerCta: 'Discuss your workflow',
    footerCases: 'See use cases →',
    liveNote: 'Cards marked live simulation open a workspace with sample data; own-file cards open your file upload; blueprint cards open the workflow detail page. No API is called until a card is opened.',
    showing: (shown: number, total: number) => `Showing ${shown} of ${total} workflows`,
  },
};

const TYPE_FILTERS: Array<{ id: ShowcaseTypeFilter; label: Record<Lang, string> }> = [
  { id: 'all', label: { id: 'Semua', en: 'All' } },
  { id: 'live', label: { id: 'Simulasi live', en: 'Live simulations' } },
  { id: 'file', label: { id: 'File sendiri', en: 'Own file' } },
  { id: 'blueprint', label: { id: 'Blueprint', en: 'Blueprints' } },
];

function MiniWindow({
  title,
  chip,
  file,
  children,
}: {
  title: string;
  chip?: string;
  file?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex h-full w-full max-w-[300px] flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--card)] shadow-[0_6px_18px_rgba(33,22,9,0.07)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-3 py-1.5">
        <span className="flex min-w-0 items-center gap-1.5 truncate font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
          {file && <FileSpreadsheet size={11} aria-hidden="true" className="shrink-0 text-[var(--burnt)]" />}
          <span className="truncate">{title}</span>
        </span>
        {chip && (
          <span className="shrink-0 rounded-full bg-[var(--tint)] px-2 py-0.5 font-mono text-[9.5px] font-semibold leading-none text-[var(--burnt)]">
            {chip}
          </span>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-1.5 px-3 py-2.5">{children}</div>
    </div>
  );
}

function PreviewScene({
  kind,
  itemId,
  lang,
  isFile,
}: {
  kind: ShowcasePreviewKind;
  itemId: string;
  lang: Lang;
  isFile: boolean;
}) {
  const t = (id: string, en: string) => (lang === 'id' ? id : en);

  switch (kind) {
    case 'chat': {
      const ask =
        itemId === 'chat-katering'
          ? t('Berapa harga 40 kotak untuk Jumat?', 'Price for 40 boxes on Friday?')
          : t('Pesanan #842 belum sampai.', 'Order #842 has not arrived.');
      return (
        <MiniWindow title={t('Pesan masuk', 'Incoming message')} chip={t('Draf · ACC', 'Draft · approval')} file={isFile}>
          <p className="ml-auto max-w-[86%] rounded-xl rounded-br-sm bg-[var(--ink)] px-2.5 py-1.5 text-[11px] leading-snug text-[var(--card)]">
            {ask}
          </p>
          <div className="max-w-[88%] rounded-xl rounded-bl-sm border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1.5">
            <p className="flex items-center gap-1 text-[10px] font-semibold text-[var(--burnt)]">
              <Sparkles size={10} aria-hidden="true" />
              {t('Kuon cek data', 'Kuon checks data')}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink)]">
              {t('Usulan balasan siap diperiksa.', 'Proposed reply ready to review.')}
            </p>
          </div>
        </MiniWindow>
      );
    }
    case 'schedule':
      return (
        <MiniWindow title={t('Jadwal · Sabtu', 'Schedule · Saturday')} chip={t('Usul 11.30', 'Offer 11.30')} file={isFile}>
          <div className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--danger-soft)] px-2.5 py-1.5 text-[11px] text-[var(--danger)]">
            <span className="font-mono font-semibold">10.00</span>
            <span>{t('Rani · terisi', 'Rani · taken')}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--success-soft)] px-2.5 py-1.5 text-[11px] text-[var(--success)]">
            <span className="font-mono font-semibold">11.30</span>
            <span>{t('Rani · kosong', 'Rani · open')}</span>
          </div>
          <p className="font-mono text-[10px] text-[var(--muted)]">{t('2 slot dicek · menunggu ACC', '2 slots checked · waiting for approval')}</p>
        </MiniWindow>
      );
    case 'invoice':
      return (
        <MiniWindow title="PO · SJ · Invoice" chip={t('Cek dulu', 'Check first')} file={isFile}>
          <div className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1 font-mono text-[10.5px]">
            <span className="text-[var(--muted)]">PO-118</span>
            <span className="text-[var(--ink)]">100 sak</span>
            <span className="text-[var(--muted)]">{t('Surat jalan', 'Delivery note')}</span>
            <span className="text-[var(--ink)]">95 sak</span>
            <span className="text-[var(--muted)]">Invoice</span>
            <span className="text-[var(--ink)]">100 sak</span>
          </div>
          <p className="mt-0.5 inline-flex items-center gap-1.5 self-start rounded-full bg-[var(--warn-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--warn)]">
            <AlertTriangle size={10} aria-hidden="true" /> {t('Selisih 5 sak', '5 sacks short')}
          </p>
          <p className="text-[10.5px] leading-snug text-[var(--muted)]">
            {t('Tagihan +13% di atas harga PO — ditahan.', 'Bill 13% above PO price — on hold.')}
          </p>
        </MiniWindow>
      );
    case 'gl':
      return (
        <MiniWindow title={t('Jurnal · Mei', 'Journals · May')} chip={t('2 anomali', '2 anomalies')} file={isFile}>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--warn-soft)] px-2.5 py-1.5 text-[11px] text-[var(--warn)]">
            <span>{t('Bahan Outlet A', 'Outlet A ingredients')}</span>
            <span className="font-mono font-semibold">+21%</span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1.5 text-[11px] text-[var(--muted)]">
            <span>{t('Penjualan Outlet A', 'Outlet A sales')}</span>
            <span className="font-mono font-semibold">+4%</span>
          </div>
          <p className="font-mono text-[10px] text-[var(--muted)]">{t('2 bukti belum lengkap', '2 missing evidence rows')}</p>
        </MiniWindow>
      );
    case 'foodcost':
      return (
        <MiniWindow title={t('Food cost · 3 outlet', 'Food cost · 3 outlets')} chip="Rp762rb" file={isFile}>
          <div className="flex h-11 items-end gap-2 px-1" aria-hidden="true">
            {[
              { label: 'Ayam', h: 'h-10', cls: 'bg-[var(--hot)]' },
              { label: 'Beras', h: 'h-7', cls: 'bg-[var(--deep)]' },
              { label: 'Cabai', h: 'h-5', cls: 'bg-[var(--burnt)]' },
              { label: t('Gula', 'Sugar'), h: 'h-3', cls: 'bg-[var(--line)]' },
            ].map((bar) => (
              <span key={bar.label} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className={`w-full rounded-t-md ${bar.h} ${bar.cls}`} />
                <span className="font-mono text-[9px] text-[var(--muted)]">{bar.label}</span>
              </span>
            ))}
          </div>
          <p className="text-[10.5px] leading-snug text-[var(--muted)]">
            {t('Terpakai 6,2 kg lebih dari resep.', '6.2 kg used above recipe.')}
          </p>
        </MiniWindow>
      );
    case 'rfq':
      return (
        <MiniWindow title={t('4 penawaran', '4 offers')} chip={t('Termurah aman', 'Cheapest safe')} file={isFile}>
          {[
            { name: 'Mitra Box', price: '1.290.000', w: 'w-full', best: true },
            { name: 'Sinar Kemas', price: '1.340.000', w: 'w-[88%]', best: false },
            { name: 'Pack Nusantara', price: '1.410.000', w: 'w-[74%]', best: false },
          ].map((row) => (
            <div key={row.name} className="grid grid-cols-[92px_1fr_auto] items-center gap-2 text-[10.5px]">
              <span className={`truncate ${row.best ? 'font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'}`}>{row.name}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-[var(--soft)]">
                <span className={`block h-full rounded-full ${row.w} ${row.best ? 'bg-[var(--burnt)]' : 'bg-[var(--line)]'}`} />
              </span>
              <span className={`font-mono ${row.best ? 'font-semibold text-[var(--burnt)]' : 'text-[var(--muted)]'}`}>{row.price}</span>
            </div>
          ))}
          <p className="font-mono text-[10px] text-[var(--muted)]">{t('Sudah termasuk ongkir & pajak', 'Shipping & tax included')}</p>
        </MiniWindow>
      );
    case 'reviews':
      return (
        <MiniWindow title={t('Ulasan · 1–2 ★', 'Reviews · 1–2 ★')} chip={t('Draf · ACC', 'Draft · approval')} file={isFile}>
          {[
            { branch: 'Sudirman', note: t('Antre 25 menit', '25-minute wait') },
            { branch: 'Kemang', note: t('Kopi enak, kasir ramah', 'Good coffee, friendly staff') },
            { branch: 'Senopati', note: t('Pesanan tertukar', 'Wrong order') },
          ].map((row, i) => (
            <div key={row.branch} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2 py-1 text-[10.5px]">
              <span className="min-w-0">
                <span className="block truncate font-semibold text-[var(--ink)]">{row.branch}</span>
                <span className="block truncate text-[var(--muted)]">{row.note}</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-[var(--burnt)]">{i === 1 ? '4★' : '2★'}</span>
            </div>
          ))}
        </MiniWindow>
      );
    case 'guide':
      return (
        <MiniWindow title={t('Panduan kerja', 'Work guide')} chip={t('Rujukan', 'Citation')} file={isFile}>
          <p className="self-start rounded-full border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1 text-[10.5px] text-[var(--ink)]">
            {t('Cuti bulan depan?', 'Leave next month?')}
          </p>
          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1.5">
            <p className="text-[10.5px] leading-snug text-[var(--ink)]">
              {t('Isi formulir cuti lewat atasan.', 'Submit the leave form via your manager.')}
            </p>
            <p className="mt-1 font-mono text-[9.5px] font-semibold text-[var(--burnt)]">SOP §3.2</p>
          </div>
          <p className="text-[10px] text-[var(--muted)]">{t('Dijawab hanya dari dokumen.', 'Answered only from documents.')}</p>
        </MiniWindow>
      );
    case 'pr':
      return (
        <MiniWindow title={t('Stok gudang', 'Warehouse stock')} chip={t('Draf PR · ACC', 'Draft PR · approval')} file={isFile}>
          {[
            { name: t('Beras', 'Rice'), qty: '8 kg', min: '12 kg' },
            { name: t('Minyak', 'Oil'), qty: '4 L', min: '6 L' },
            { name: t('Gula', 'Sugar'), qty: '9 kg', min: '10 kg' },
          ].map((row) => (
            <div key={row.name} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1 text-[10.5px]">
              <span className="text-[var(--ink)]">{row.name}</span>
              <span className="font-mono text-[var(--warn)]">
                {row.qty} <span className="text-[var(--muted)]">/ min {row.min}</span>
              </span>
            </div>
          ))}
          <p className="font-mono text-[10px] text-[var(--muted)]">{t('3 bahan di bawah batas aman', '3 items below safe limit')}</p>
        </MiniWindow>
      );
    case 'goods':
      return (
        <MiniWindow title={t('PO-118 · gudang', 'PO-118 · warehouse')} chip={t('Stok · ACC', 'Stock · approval')} file={isFile}>
          <div className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--success-soft)] px-2.5 py-1.5 text-[10.5px] text-[var(--success)]">
            <span>{t('Barang datang', 'Goods arrived')}</span>
            <span className="font-mono font-semibold">+100 sak</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1.5 text-[10.5px] text-[var(--muted)]">
            <span>{t('Kirim Outlet A', 'Dispatch Outlet A')}</span>
            <span className="font-mono font-semibold">−40 sak</span>
          </div>
          <p className="font-mono text-[10px] text-[var(--muted)]">{t('2 PO menunggu kedatangan', '2 POs waiting to arrive')}</p>
        </MiniWindow>
      );
    case 'wo':
      return (
        <MiniWindow title={t('WO-204 · dapur', 'WO-204 · kitchen')} chip={t('Bahan cukup', 'Ingredients OK')} file={isFile}>
          <div className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1.5 text-[10.5px]">
            <span className="text-[var(--ink)]">{t('40 kotak · Jumat', '40 boxes · Friday')}</span>
            <span className="font-mono font-semibold text-[var(--burnt)]">WO-204</span>
          </div>
          {[
            { name: t('Beras', 'Rice'), ok: true },
            { name: t('Ayam', 'Chicken'), ok: true },
            { name: t('Cabai', 'Chili'), ok: false },
          ].map((row) => (
            <div key={row.name} className="flex items-center justify-between px-1 text-[10.5px]">
              <span className="text-[var(--muted)]">{row.name}</span>
              <span className={`inline-flex items-center gap-1 font-mono ${row.ok ? 'text-[var(--success)]' : 'text-[var(--warn)]'}`}>
                {row.ok ? <Check size={10} aria-hidden="true" /> : <AlertTriangle size={10} aria-hidden="true" />}
                {row.ok ? t('cukup', 'enough') : t('kurang 1 kg', '1 kg short')}
              </span>
            </div>
          ))}
        </MiniWindow>
      );
    case 'pos':
      return (
        <MiniWindow title={t('Shift · Sudirman', 'Shift · Sudirman')} chip={t('Cek dulu', 'Check first')} file={isFile}>
          <p className="font-mono text-lg font-bold leading-none text-[var(--warn)]">−Rp480.000</p>
          <p className="text-[10.5px] text-[var(--muted)]">{t('Selisih setoran kas · 9 void', 'Cash deposit variance · 9 voids')}</p>
          <div className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1.5 text-[10.5px] text-[var(--muted)]">
            <span>{t('Shift pagi', 'Morning shift')}</span>
            <span className="font-semibold text-[var(--ink)]">{t('Menunggu ACC', 'Awaiting approval')}</span>
          </div>
        </MiniWindow>
      );
    case 'budget':
      return (
        <MiniWindow title={t('Realisasi anggaran', 'Budget actuals')} chip={t('Geser · ACC', 'Move · approval')} file={isFile}>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-[var(--ink)]">{t('Servis dapur', 'Kitchen service')}</span>
              <span className="font-mono font-semibold text-[var(--danger)]">112,5%</span>
            </div>
            <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--soft)]">
              <span className="block h-full w-full rounded-full bg-[var(--danger)]" />
            </span>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-[var(--muted)]">{t('Bahan baku', 'Ingredients')}</span>
              <span className="font-mono text-[var(--muted)]">64%</span>
            </div>
            <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--soft)]">
              <span className="block h-full w-2/3 rounded-full bg-[var(--burnt)]" />
            </span>
          </div>
          <p className="text-[10px] text-[var(--muted)]">{t('Ada pos lain yang masih punya sisa.', 'Another line still has room left.')}</p>
        </MiniWindow>
      );
    case 'assets':
      return (
        <MiniWindow title={t('Aset · Mei 2026', 'Assets · May 2026')} chip={t('Jurnal · ACC', 'Journal · approval')} file={isFile}>
          <p className="font-mono text-lg font-bold leading-none text-[var(--ink)]">Rp4.000.000</p>
          <p className="text-[10.5px] text-[var(--muted)]">{t('Penyusutan 4 aset bulan ini', 'Depreciation for 4 assets this month')}</p>
          <div className="flex items-center gap-1.5 self-start rounded-full bg-[var(--warn-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--warn)]">
            <AlertTriangle size={10} aria-hidden="true" /> {t('2 aset perlu servis', '2 assets need service')}
          </div>
        </MiniWindow>
      );
    default:
      return null;
  }
}

const TONE_TEXT: Record<string, string> = {
  danger: 'text-[var(--danger)]',
  warn: 'text-[var(--warn)]',
  success: 'text-[var(--success)]',
  neutral: 'text-[var(--muted)]',
};

const TONE_BAR: Record<string, string> = {
  danger: 'bg-[var(--danger)]',
  warn: 'bg-[var(--burnt)]',
  success: 'bg-[var(--success)]',
  neutral: 'bg-[var(--deep)]',
};

const TONE_DOT: Record<string, string> = {
  danger: 'bg-[var(--danger)]',
  warn: 'bg-[var(--hot)]',
  success: 'bg-[var(--success)]',
  neutral: 'bg-[var(--line)]',
};

/** Mini-preview blueprint: dirender dari data previewData tiap blueprint. */
function BlueprintPreviewScene({ item, lang }: { item: BlueprintShowcaseItem; lang: Lang }) {
  const data = item.previewData;
  return (
    <MiniWindow title={data.title[lang]} chip={data.chip[lang]}>
      <p className="font-mono text-[17px] font-bold leading-none text-[var(--ink)]">{data.headline}</p>
      <p className="text-[10px] leading-snug text-[var(--muted)]">{data.headlineLabel[lang]}</p>
      <div className="space-y-1">
        {data.rows.map((row) => {
          const tone = row.tone ?? 'neutral';
          return (
            <div key={row.label[lang]} className="rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2 py-1">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="flex min-w-0 items-center gap-1.5">
                  {item.previewKind === 'checklist' ? (
                    tone === 'success' ? (
                      <Check size={10} aria-hidden="true" className="shrink-0 text-[var(--success)]" />
                    ) : (
                      <AlertTriangle size={10} aria-hidden="true" className={`shrink-0 ${TONE_TEXT[tone]}`} />
                    )
                  ) : item.previewKind === 'timeline' ? (
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[tone]}`} aria-hidden="true" />
                  ) : null}
                  <span className="truncate text-[var(--ink)]">{row.label[lang]}</span>
                </span>
                <span className={`shrink-0 font-mono font-semibold ${TONE_TEXT[tone]}`}>{row.value}</span>
              </div>
              {typeof row.barPct === 'number' && (
                <span className="mt-1 block h-1 overflow-hidden rounded-full bg-[var(--line)]">
                  <span
                    className={`block h-full rounded-full ${TONE_BAR[tone]}`}
                    style={{ width: `${Math.max(4, Math.min(100, row.barPct))}%` }}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="font-mono text-[9.5px] leading-snug text-[var(--muted)]">{data.footnote[lang]}</p>
    </MiniWindow>
  );
}

export function ShowcasePreview({
  item,
  lang,
}: {
  item: ShowcaseItem;
  lang: Lang;
}) {
  return (
    <div
      aria-hidden="true"
      className="dot-grid flex h-[172px] items-center border-b border-[var(--line)] bg-[var(--soft)] px-3.5 py-3 sm:px-4"
    >
      {item.kind === 'blueprint' ? (
        <BlueprintPreviewScene item={item} lang={lang} />
      ) : (
        <PreviewScene kind={item.preview} itemId={item.id} lang={lang} isFile={item.kind === 'file'} />
      )}
    </div>
  );
}

export function AgenticShowcaseGallery() {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const [typeFilter, setTypeFilter] = useState<ShowcaseTypeFilter>('all');
  const [category, setCategory] = useState<ShowcaseFilter>('all');
  const [query, setQuery] = useState('');

  const typeCounts = useMemo(() => {
    const map = new Map<ShowcaseTypeFilter, number>();
    for (const entry of TYPE_FILTERS) {
      map.set(
        entry.id,
        entry.id === 'all' ? SHOWCASE_ITEMS.length : SHOWCASE_ITEMS.filter((item) => item.kind === entry.id).length,
      );
    }
    return map;
  }, []);

  const bidangCounts = useMemo(() => {
    const map = new Map<ShowcaseFilter, number>();
    for (const entry of SHOWCASE_BIDANG) {
      map.set(
        entry.id,
        entry.id === 'all' ? SHOWCASE_ITEMS.length : SHOWCASE_ITEMS.filter((item) => item.category === entry.id).length,
      );
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SHOWCASE_ITEMS.filter((item) => {
      if (typeFilter !== 'all' && item.kind !== typeFilter) return false;
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      const extra =
        item.kind === 'blueprint'
          ? [
              item.previewData.title.id,
              item.previewData.title.en,
              item.previewData.headline,
              item.previewData.footnote.id,
              item.previewData.footnote.en,
              ...item.previewData.rows.flatMap((row) => [row.label.id, row.label.en, row.value]),
            ]
          : [];
      const haystack = [
        item.id,
        item.kind,
        item.title.id,
        item.title.en,
        item.summary.id,
        item.summary.en,
        item.tags.id,
        item.tags.en,
        showcaseCategoryLabel(item.category, 'id'),
        showcaseCategoryLabel(item.category, 'en'),
        ...extra,
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((word) => haystack.includes(word));
    });
  }, [typeFilter, category, query]);

  const reset = () => {
    setTypeFilter('all');
    setCategory('all');
    setQuery('');
  };

  const filterButton = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-display text-[13px] font-semibold transition-colors ${
      active
        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--card)]'
        : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className="wrap">
      <div className="max-w-3xl">
        <p className="eyebrow">{c.eyebrow}</p>
        <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.12]">
          {c.title} <span>{c.accent}</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{c.lead}</p>
      </div>

      <div className="mt-7">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={c.typeLabel} data-testid="showcase-type-filter">
          {TYPE_FILTERS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              data-testid={`showcase-type-${entry.id}`}
              aria-pressed={typeFilter === entry.id}
              onClick={() => setTypeFilter(entry.id)}
              className={filterButton(typeFilter === entry.id)}
            >
              {entry.label[lang]} <span className="opacity-60">· {typeCounts.get(entry.id) ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={c.bidangLabel} data-testid="showcase-bidang-filter">
          {SHOWCASE_BIDANG.map((entry) => (
            <button
              key={entry.id}
              type="button"
              data-testid={`showcase-bidang-${entry.id}`}
              aria-pressed={category === entry.id}
              onClick={() => setCategory(entry.id)}
              className={filterButton(category === entry.id)}
            >
              {entry.label[lang]} <span className="opacity-60">· {bidangCounts.get(entry.id) ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full shrink-0 lg:max-w-[248px]">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
          <label htmlFor="showcase-search" className="sr-only">
            {c.searchLabel}
          </label>
          <input
            id="showcase-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={c.searchPlaceholder}
            className="min-h-[42px] w-full rounded-full border border-[var(--line)] bg-[var(--card)] py-2 pl-9 pr-8 text-[15px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)] focus:border-[var(--burnt)]"
          />
          {query && (
            <button
              type="button"
              aria-label={c.clear}
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 font-display text-lg leading-none text-[var(--muted)] transition-colors hover:text-[var(--burnt)]"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]" data-testid="showcase-count">
        {c.showing(filtered.length, SHOWCASE_ITEMS.length)}
      </p>

      {filtered.length > 0 ? (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const to = showcaseHref(item);
            const badgeClass =
              item.kind === 'live'
                ? 'bg-[var(--success-soft)] text-[var(--success)]'
                : item.kind === 'file'
                  ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                  : 'border border-[var(--line)] bg-[var(--tint)] text-[var(--burnt)]';
            const badgeText = item.kind === 'live' ? c.badgeLive : item.kind === 'file' ? c.badgeFile : c.badgeBlueprint;
            const badgeDot =
              item.kind === 'live' ? 'bg-[var(--success)]' : item.kind === 'file' ? 'bg-[var(--warn)]' : 'bg-[var(--burnt)]';
            return (
              <li key={`${item.kind}-${item.id}`} className="flex">
                <Link
                  to={to}
                  className="group flex h-full w-full flex-col overflow-hidden rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] shadow-signature transition-shadow hover:shadow-[0_1px_3px_rgba(33,22,9,0.07),0_18px_38px_-14px_rgba(33,22,9,0.2)]"
                >
                  <ShowcasePreview item={item} lang={lang} />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] uppercase tracking-wide text-[var(--muted)]">
                        {showcaseCategoryLabel(item.category, lang)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold leading-none ${badgeClass}`}
                        data-testid={`showcase-badge-${item.kind}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${badgeDot}`} aria-hidden="true" />
                        {badgeText}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-[1.12rem] font-semibold leading-snug tracking-[-0.035em] text-[var(--ink)] transition-colors group-hover:text-[var(--burnt)]">
                      {item.title[lang]}
                    </h2>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--muted)]">{item.summary[lang]}</p>
                    <p className="mt-3.5 font-mono text-[11px] leading-relaxed text-[var(--muted)]">{item.tags[lang]}</p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 font-display text-sm font-semibold text-[var(--burnt)]">
                      {item.kind === 'blueprint' ? c.ctaBlueprint : c.cta}{' '}
                      <ArrowRight
                        size={15}
                        aria-hidden="true"
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-8 rounded-[1.32rem] border border-dashed border-[var(--line)] bg-[var(--card)] px-6 py-14 text-center">
          <p className="font-display text-lg font-semibold text-[var(--ink)]">{c.emptyTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-[var(--muted)]">{c.emptyBody}</p>
          <button type="button" onClick={reset} className="btn-secondary mt-6 !px-5 !py-2.5 !text-sm">
            {c.clear}
          </button>
        </div>
      )}

      <p className="mt-6 flex items-start gap-2 text-sm leading-relaxed text-[var(--muted)]">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
        <span>{c.liveNote}</span>
      </p>

      <div className="mt-12 flex flex-col gap-5 rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-7 shadow-signature md:flex-row md:items-center md:justify-between md:p-8">
        <div className="max-w-xl">
          <h2 className="font-display text-xl font-semibold tracking-[-0.035em] text-[var(--ink)] md:text-2xl">
            {c.footerTitle}
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">{c.footerBody}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
          <Link to="/#contact" className="btn-primary whitespace-nowrap !px-5 !py-2.5 !text-sm">
            {c.footerCta}
          </Link>
          <Link to="/kasus" className="btn-secondary whitespace-nowrap !px-5 !py-2.5 !text-sm">
            {c.footerCases}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AgenticShowcaseGallery;
