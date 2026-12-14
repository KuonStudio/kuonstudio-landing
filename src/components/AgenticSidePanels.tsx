import type { RefObject } from 'react';
import { ChefHat, Search } from 'lucide-react';
import FoodArt from '@/components/FoodArt';
import {
  formatRupiah,
  type ChatContext,
  type ChatStateView,
  type SessionCatalogItemView,
} from '@/lib/agenticChat';
import type { Lang } from '@/lib/i18n';

const DAY_EN_FE: Record<string, string> = {
  Senin: 'Monday', Selasa: 'Tuesday', Rabu: 'Wednesday', Kamis: 'Thursday',
  Jumat: 'Friday', Sabtu: 'Saturday', Minggu: 'Sunday',
};

/** Betulkan nama hari ID → EN hanya untuk tampilan; nilai data tetap ID. */
export function locDayText(lang: string, text: string): string {
  if (lang === 'id') return text;
  return text.replace(/\b(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)\b/g, (m) => DAY_EN_FE[m] ?? m);
}

export function enUnit(u: string): string {
  const map: Record<string, string> = { kotak: 'boxes', box: 'boxes', porsi: 'portions', paket: 'packages', pax: 'pax', cup: 'cups', orang: 'people' };
  return map[u] ?? u;
}

export interface AgenticDetailPanelProps {
  state: ChatStateView | null;
  context: ChatContext;
  lang: Lang;
  busy: boolean;
  assistantName: string;
  onSendText: (text: string) => void;
}

export function AgenticDetailPanel({ state, context, lang, busy, assistantName, onSendText }: AgenticDetailPanelProps) {
  const p = state?.panels;
  const head = (
    <div className="border-b border-[#e7e2d9] px-3.5 py-3 sm:px-5 sm:py-3.5">
      <h2 className="break-words text-base font-bold text-[#0f172a] sm:text-lg">{state?.contextMeta?.title[lang] ?? assistantName}</h2>
      <p className="mt-0.5 break-words text-[15px] text-[#0f172a]/80">{state?.contextMeta?.greeting[lang]}</p>
    </div>
  );
  const scrollCls = 'min-h-0 min-w-0 flex-1 overflow-y-auto px-3.5 py-3 sm:px-5 sm:py-4';
  if (context === 'keluhan-toko-online' && p?.toko) {
    const t = p.toko;
    return (<>
      {head}
      <div className={scrollCls} data-testid="panel-toko">
        <div className="flex flex-wrap gap-1.5" data-testid="toko-metrics">
          <span className="rounded-full bg-[#f4f1ea] px-2.5 py-1 text-sm font-bold text-[#0f172a]/80">{t.total} order</span>
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-sm font-bold text-red-800">{t.lateCount} {lang === 'id' ? 'terlambat' : 'late'}</span>
          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-sm font-bold text-[#0f766e]">{t.deliveredCount} {lang === 'id' ? 'terkirim' : 'delivered'}</span>
          <span className="rounded-full bg-[#f4f1ea] px-2.5 py-1 text-sm font-bold text-[#0f172a]/80">{lang === 'id' ? 'per' : 'as of'} {t.asOf}</span>
        </div>
        <h3 className="mt-4 text-sm font-bold text-[#0f172a]">{lang === 'id' ? 'Pilih pesanan yang terlambat' : 'Select a late order'}</h3>
        <ul className="mt-2 space-y-2">
          {t.lateOrders.map((o) => (
            <li key={o.orderId} data-testid="toko-late-row">
              <button type="button" disabled={busy} onClick={() => onSendText(`${lang === 'id' ? 'Cek pesanan' : 'Check order'} #${o.orderId}`)} className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#e7e2d9] bg-white px-3 py-2.5 text-left hover:border-teal-700 hover:bg-teal-50">
              <p className="text-sm font-bold text-[#0f172a]">#{o.orderId} · {o.pelanggan} {o.checked && <span className="ml-1 rounded-full bg-teal-100 px-1.5 py-0.5 text-sm font-bold text-[#0f766e]">{lang === 'id' ? 'SUDAH DICEK' : 'CHECKED'}</span>}</p>
              <p className="mt-0.5 text-[15px] text-[#0f172a]/80">{o.barang} · {o.kurir} · {o.kota} · {o.lateDays} {lang === 'id' ? 'hari lewat janji' : 'day(s) past promise'}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>);
  }
  if (context === 'reservasi-salon' && p?.salon) {
    const s2 = p.salon;
    return (<>
      {head}
      <div className={scrollCls} data-testid="panel-salon">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#f4f1ea] px-2.5 py-1 text-sm font-bold text-[#0f172a]/80">{s2.requests} {lang === 'id' ? 'permintaan' : 'requests'}</span>
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-sm font-bold text-red-800">{s2.conflicts} {lang === 'id' ? 'jam sudah terisi' : 'taken slots'}</span>
        </div>
        {s2.bookings.length > 0 && (<>
          <h3 className="mt-4 text-sm font-bold text-[#0f172a]">{lang === 'id' ? 'Janji yang sudah dicatat' : 'Appointments already noted'}</h3>
          <ul className="mt-2 space-y-2">
            {s2.bookings.map((b) => (
              <li key={b.bookingId} className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5" data-testid="salon-booking-row">
                <p className="text-sm font-bold text-teal-950">{locDayText(lang, b.slotLabel)} · {b.staff}</p>
                <p className="mt-0.5 text-[15px] text-teal-950/75">{b.bookingId} · {b.customer} · {b.service}</p>
              </li>
            ))}
          </ul>
        </>)}
        <h3 className="mt-4 text-sm font-bold text-[#0f172a]">{lang === 'id' ? 'Permintaan yang jamnya sudah terisi' : 'Requests whose time is already taken'}</h3>
        <ul className="mt-2 space-y-2">
          {s2.conflictRequests.map((r2, i) => (
            <li key={i}>
              <button type="button" disabled={busy} onClick={() => onSendText(`${lang === 'id' ? 'Cek jadwal' : 'Check schedule'} ${r2.staf} ${r2.hari} ${r2.jam}`)} className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#e7e2d9] bg-white px-3 py-2.5 text-left hover:border-teal-700 hover:bg-teal-50">
              <p className="text-sm font-bold text-[#0f172a]">{r2.nama} · {r2.layanan}</p>
              <p className="mt-0.5 text-[15px] text-[#0f172a]/80">{r2.staf} · {locDayText(lang, r2.hari)} {r2.jam}</p>
              </button>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm font-bold text-[#0f172a]">{s2.focusStaff} · {locDayText(lang, s2.focusDay)}</h3>
        <p className="mt-1 text-[15px] text-[#0f172a]/80">{lang === 'id' ? 'Jam kosong:' : 'Free times:'}</p>
        {s2.freeSlots.length === 0 ? (
          <p className="mt-1 text-[15px] text-[#0f172a]/80">—</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {s2.freeSlots.map((f) => (
              <button key={f.id} type="button" data-testid="salon-free-slot" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? `Cek jadwal ${s2.focusStaff} ${f.label}` : `Check schedule ${s2.focusStaff} ${locDayText('en', f.label)}`)}
                className="min-h-[44px] rounded-full border border-teal-700/30 bg-white px-3 py-1.5 text-sm font-bold text-teal-800 transition-colors hover:border-[#0f766e] hover:bg-teal-50 disabled:opacity-50">
                {locDayText(lang, f.label)}
              </button>
            ))}
          </div>
        )}
      </div>
    </>);
  }
  if (context === 'pengadaan-restoran' && p?.pengadaan) {
    const g = p.pengadaan;
    return (<>
      {head}
      <div className={scrollCls} data-testid="panel-pengadaan">
        <dl className="space-y-2 text-sm">
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 text-[#0f172a]/80">{lang === 'id' ? 'Pesanan ke pemasok' : 'Order to supplier'}</dt><dd className="min-w-0 break-words font-bold [overflow-wrap:anywhere]">{g.poId}</dd></div>
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 text-[#0f172a]/80">{lang === 'id' ? 'Bukti terima barang' : 'Delivery proof'}</dt><dd className="min-w-0 break-words font-bold [overflow-wrap:anywhere]">{g.sjId}</dd></div>
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 text-[#0f172a]/80">{lang === 'id' ? 'Tagihan pemasok' : 'Supplier bill'}</dt><dd className="min-w-0 break-words font-bold [overflow-wrap:anywhere]">{g.invoiceId}</dd></div>
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 text-[#0f172a]/80">{lang === 'id' ? 'Diterima dari pesanan' : 'Received of ordered'}</dt><dd className="shrink-0 font-bold">{g.receivedQty} / {g.orderedQty}</dd></div>
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 text-[#0f172a]/80">{lang === 'id' ? 'Seharusnya dibayar' : 'Amount that should be paid'}</dt><dd className="shrink-0 font-bold">{g.correctLabel}</dd></div>
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 text-[#0f172a]/80">{lang === 'id' ? 'Yang ditagih' : 'Billed amount'}</dt><dd className="shrink-0 font-bold">{g.billedLabel}</dd></div>
        </dl>
        {g.hasGap ? (
          <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-950" data-testid="pengadaan-gap">
            {lang === 'id' ? `Tagihan ini lebih ${g.gapLabel} dari seharusnya (harga naik ${g.priceVariancePct}% dari pesanan, batas wajar 2%). Cek dulu sebelum Anda bayar. Yang perlu Anda putuskan: minta pemasok perbaiki tagihannya, atau terima selisihnya?` : `This bill is ${g.gapLabel} over the correct amount (price up ${g.priceVariancePct}% from the order, normal limit 2%). Check it before you pay. What you need to decide: ask the supplier to fix the bill, or accept the difference?`}
          </p>
        ) : (
          <p className="mt-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-sm font-semibold text-teal-950">{lang === 'id' ? 'Pesanan, bukti terima barang, dan tagihan cocok. Beres.' : 'Order, delivery proof, and bill all match. All good.'}</p>
        )}
        <p className="mt-2 text-[15px] text-[#0f172a]/80">{g.item} · {g.supplier}</p>
        <button type="button" data-testid="pengadaan-quick-action" disabled={busy}
          onClick={() => onSendText(g.hasGap
            ? (lang === 'id' ? 'Cek tagihan pemasok: bandingkan pesanan, bukti terima barang, dan tagihan' : 'Check the supplier bill: compare the order, delivery proof, and bill')
            : (lang === 'id' ? 'Cek ringkasan tagihan pemasok ini' : 'Check the summary of this supplier bill'))}
          className="mt-3 min-h-[44px] w-full rounded-xl bg-[#0f766e] px-3.5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50">
          {g.hasGap
            ? (lang === 'id' ? 'Cek tagihan & siapkan pesan ke pemasok' : 'Check the bill & prepare a message to the supplier')
            : (lang === 'id' ? 'Cek ringkasan tagihan' : 'Check the bill summary')}
        </button>
      </div>
    </>);
  }
  if (context === 'ulasan-kedai-kopi' && p?.ulasan) {
    const u = p.ulasan;
    const maxCount = Math.max(1, ...u.branches.map((b) => b.count));
    return (<>
      {head}
      <div className={scrollCls} data-testid="panel-ulasan">
        <p className="text-sm font-bold text-[#0f172a]">
          {u.branch ? `${u.branch} · ` : ''}{u.total} {lang === 'id' ? 'ulasan' : 'reviews'} · {lang === 'id' ? 'rata-rata' : 'average'} {u.avg.toFixed(1)} · {u.lowCount} {lang === 'id' ? 'bintang 1–2' : 'rated 1–2'}
        </p>
        {u.topThemeLabel && <p className="mt-1 text-[15px] text-[#0f172a]/80">{lang === 'id' ? 'Keluhan yang paling sering disebut' : 'Most-mentioned complaint'}: {u.topThemeLabel}</p>}
        <ul className="mt-3 space-y-2.5">
          {u.branches.map((b) => (
            <li key={b.name} data-testid="ulasan-branch-row">
              <button type="button" disabled={busy} onClick={() => onSendText(lang === 'id' ? `Ringkas ulasan cabang ${b.name}` : `Summarize reviews for ${b.name} branch`)} className="w-full text-left hover:text-teal-700">
              <div className="flex min-w-0 justify-between gap-2 text-[15px]"><span className="min-w-0 truncate font-bold text-[#0f172a]">{b.name}</span><span className="shrink-0 text-[#0f172a]/80">{b.count} · {b.low} {lang === 'id' ? 'bintang rendah' : 'low-rated'} · ★{b.avg.toFixed(1)}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#f0ece3]"><div className="h-full rounded-full bg-[#b45309]" style={{ width: `${Math.round((b.count / maxCount) * 100)}%` }} /></div>
              </button>
            </li>
          ))}
        </ul>
        {u.samples.length > 0 && (<>
          <h3 className="mt-4 text-sm font-bold text-[#0f172a]">{lang === 'id' ? 'Contoh keluhan bintang 1–2' : 'Sample 1–2 star complaints'}</h3>
          <ul className="mt-2 space-y-2">
            {u.samples.map((sm, i) => (
              <li key={i} className="rounded-xl border border-[#e7e2d9] bg-white px-3 py-2.5 text-[15px] leading-relaxed text-[#0f172a]/80">★{sm.rating} · “{sm.teks}” <span className="text-[#0f172a]/80">({sm.cabang})</span></li>
            ))}
          </ul>
        </>)}
      </div>
    </>);
  }
  if (context === 'tanya-sdm' && p?.sdm) {
    const d = p.sdm;
    return (<>
      {head}
      <div className={scrollCls} data-testid="panel-sdm">
        <h3 className="text-sm font-bold text-[#0f172a]">{lang === 'id' ? 'Bagian panduan' : 'Guide sections'}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {d.sections.map((sec) => (
            <button key={sec.id} type="button" data-testid="sdm-section-chip" disabled={busy}
              onClick={() => onSendText(lang === 'id' ? `Jelaskan aturan di ${sec.title}` : `Explain the rules in ${sec.title}`)}
              className="min-h-[44px] rounded-full border border-[#e7e2d9] bg-[#f4f1ea] px-3 py-1.5 text-sm font-bold text-[#0f172a]/85 transition-colors hover:border-[#0f766e] hover:bg-teal-50 hover:text-[#0f766e] disabled:opacity-50">
              {sec.title}
            </button>
          ))}
        </div>
        <h3 className="mt-4 text-sm font-bold text-[#0f172a]">{lang === 'id' ? 'Pertanyaan staf' : 'Staff questions'}</h3>
        <ul className="mt-2 space-y-2">
          {d.questions.map((qq) => (
            <li key={qq.index}>
              <button type="button" disabled={busy} onClick={() => onSendText(qq.text)} className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#e7e2d9] bg-white px-3 py-2.5 text-left hover:border-teal-700 hover:bg-teal-50">
              <p className="text-[15px] leading-relaxed text-[#0f172a]/85">{qq.text}</p>
              <p className="mt-1 text-sm font-semibold">{qq.answered
                ? <span className="text-[#0f766e]">{qq.sectionTitle}</span>
                : <span className="text-amber-800">{lang === 'id' ? 'Belum diatur di panduan' : 'Not covered in the guide'}</span>}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>);
  }
  return (<>{head}<div className={scrollCls}><p className="text-sm text-[#0f172a]/80">{lang === 'id' ? 'Data contoh belum terbaca.' : 'Sample data is not loaded yet.'}</p></div></>);
}

export interface AgenticKateringPanelProps {
  state: ChatStateView | null;
  catalog: SessionCatalogItemView[];
  visibleCatalog: SessionCatalogItemView[];
  newCount: number;
  lang: Lang;
  busy: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  catalogPanelRef: RefObject<HTMLDivElement>;
  onShowOtherCases: () => void;
  copy: {
    demoLabel: string;
    itemsCount: (n: number) => string;
    newInSession: (n: number) => string;
    searchLabel: string;
    catalogSearch: string;
    newBadge: string;
    minLabel: (n: number, u: string) => string;
  };
  onSendText: (text: string) => void;
}

export function AgenticKateringPanel({
  state,
  catalog,
  visibleCatalog,
  newCount,
  lang,
  busy,
  query,
  onQueryChange,
  catalogPanelRef,
  onShowOtherCases,
  copy,
  onSendText,
}: AgenticKateringPanelProps) {
  const production = state?.production ?? [];
  return (
    <>
      <div className="border-b border-[#e7e2d9] px-3.5 py-3 sm:px-5 sm:py-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#fdf3e3] font-display text-lg font-bold text-[#b45309] sm:h-11 sm:w-11" aria-hidden="true">
              <ChefHat size={24} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[#0f172a] sm:text-lg">
                {state?.shop.name ?? 'Dapur Nusantara'}
                <span className="ml-2 hidden rounded-full bg-amber-100 px-2 py-0.5 align-middle text-sm font-bold text-amber-900 sm:inline">{copy.demoLabel}</span>
              </h2>
              <p className="truncate text-[15px] text-[#0f172a]/80">{state ? state.shop.tagline[lang] : ''}</p>
              <p className="text-sm font-semibold text-[#0f766e]" data-testid="catalog-count">
                {copy.itemsCount(catalog.length)}{newCount > 0 ? ` · ${copy.newInSession(newCount)}` : ''}
              </p>
            </div>
          </div>
          <div className="relative w-full min-w-0 sm:max-w-[240px]">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#0f172a]/80" aria-hidden="true" />
            <label htmlFor="catalog-search" className="sr-only">{copy.searchLabel}</label>
            <input id="catalog-search" data-testid="catalog-search" type="search" value={query} placeholder={copy.catalogSearch}
              onChange={(e) => onQueryChange(e.target.value)}
              className="min-h-[44px] w-full min-w-0 rounded-full border border-[#d8dee9] bg-[#fbfaf7] py-2 pl-9 pr-3 text-base text-[#0f172a] placeholder:text-[#64748b] sm:text-sm" />
          </div>
        </div>
      </div>

      <div ref={catalogPanelRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3.5 py-3 sm:px-5 sm:py-4" data-testid="catalog-panel">
        {production.length > 0 && (
          <div className="mb-3" data-testid="katering-production-strip">
            <p className="text-sm font-bold text-[#0f172a]">
              {lang === 'id' ? 'Kapasitas dapur minggu ini' : 'Kitchen capacity this week'}
              <span className="ml-1.5 font-semibold text-[#0f172a]/80">· {lang === 'id' ? 'ketuk hari untuk cek' : 'tap a day to check'}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {production.map((p) => (
                <button key={p.day} type="button" data-testid="katering-production-day" disabled={busy}
                  onClick={() => onSendText(lang === 'id' ? `Cek kapasitas dapur hari ${p.day}` : `Check kitchen capacity for ${locDayText('en', p.day)}`)}
                  className={`min-h-[44px] rounded-full border px-3 py-1.5 text-sm font-bold transition-colors disabled:opacity-50 ${p.remaining <= 0 ? 'border-red-200 bg-red-50 text-red-800' : p.remaining <= Math.round(p.capacity * 0.25) ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-[#e7e2d9] bg-[#fbfaf7] text-[#0f172a]/80 hover:border-[#0f766e] hover:bg-teal-50 hover:text-[#0f766e]'}`}>
                  {`${locDayText(lang, p.day)} · ${p.remaining <= 0 ? (lang === 'id' ? 'penuh' : 'full') : (lang === 'id' ? `sisa ${p.remaining}` : `${p.remaining} left`)}`}
                </button>
              ))}
            </div>
          </div>
        )}
        {visibleCatalog.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#0f172a]/80">
            {lang === 'id' ? 'Tidak ada menu yang cocok dengan pencarianmu.' : 'No item matches your search.'}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCatalog.map((item) => (
              <li
                key={item.id}
                id={`catalog-item-${item.id}`}
                data-testid="catalog-item"
                data-item-id={item.id}
                className={`flex min-w-0 overflow-hidden rounded-2xl border bg-white transition-shadow sm:flex-col ${item.isNew ? 'border-[#0f766e] shadow-[0_0_0_2px_#0f766e33,0_10px_28px_rgba(15,118,110,0.14)]' : 'border-[#e7e2d9] hover:shadow-[0_8px_24px_rgba(15,23,42,0.07)]'}`}
              >
                <div className="h-auto w-24 shrink-0 sm:h-36 sm:w-full">
                  <FoodArt nama={item.nama} kategori={item.kategori} isNew={item.isNew} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col px-3.5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 break-words text-[15px] font-bold leading-snug text-[#0f172a]">{item.nama}</h3>
                    {item.isNew && (
                      <span className="shrink-0 rounded-full bg-[#0f766e] px-2 py-0.5 text-sm font-bold text-white">{copy.newBadge}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-[#0f172a]/80">
                    {item.kategori || '—'} · {copy.minLabel(item.minOrder, lang === 'id' ? item.satuan : enUnit(item.satuan))}
                  </p>
                  {item.deskripsi && <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-[#0f172a]/80">{item.deskripsi}</p>}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-1 pt-2">
                    <p className="text-[15px] font-bold text-[#0f766e]" data-testid="catalog-price">{formatRupiah(item.harga)}</p>
                    <button type="button" disabled={busy} className="inline-flex min-h-[44px] items-center rounded-full bg-teal-50 px-2.5 py-1.5 text-sm font-bold text-teal-800 hover:bg-teal-100"
                      onClick={() => onSendText(`${lang === 'id' ? 'Buat penawaran' : 'Quote'} “${item.nama}”`)}>
                      {lang === 'id' ? 'Hitung rincian harga' : 'Price breakdown'}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-center text-sm text-[#0f172a]/80">
          {lang === 'id'
            ? 'Menu baru hanya tampil di demo ini sampai Anda mulai dari awal.'
            : 'New items appear only in this demo until you start over.'}
        </p>
        <button type="button" onClick={onShowOtherCases}
          className="mx-auto mt-2 flex min-h-[44px] items-center text-sm font-semibold text-[#0f766e] underline underline-offset-2">
          {lang === 'id' ? 'Pakai file sendiri & kasus lain ↓' : 'Use your own file & other cases ↓'}
        </button>
      </div>
    </>
  );
}
