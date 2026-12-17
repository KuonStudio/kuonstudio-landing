import { useId } from 'react';

/**
 * Ilustrasi makanan orisinal (SVG) per kategori katalog.
 * Nama bebas dari pengunjung tidak pernah dipasangkan foto yang salah:
 * menu baru memakai piring generik dengan inisial nama menunya sendiri.
 */

type Variant = 'nasi' | 'snack' | 'prasmanan' | 'tumpeng' | 'salad' | 'bubur' | 'meeting' | 'bento';

const PALETTES: Record<Variant, { bg: [string, string]; plate: string; main: string; accent: string; green: string }> = {
  nasi: { bg: ['#fdf3e3', '#fbe3c2'], plate: '#ffffff', main: '#b45309', accent: '#dc2626', green: '#65a30d' },
  snack: { bg: ['#fdf2f8', '#fbcfe8'], plate: '#ffffff', main: '#be185d', accent: '#f59e0b', green: '#059669' },
  prasmanan: { bg: ['#ecfdf5', '#a7f3d0'], plate: '#064e3b', main: '#e25b17', accent: '#f59e0b', green: '#16a34a' },
  tumpeng: { bg: ['#fef9c3', '#fde68a'], plate: '#78350f', main: '#f59e0b', accent: '#dc2626', green: '#65a30d' },
  salad: { bg: ['#f0fdf4', '#bbf7d0'], plate: '#ffffff', main: '#ef4444', accent: '#f97316', green: '#16a34a' },
  bubur: { bg: ['#eff6ff', '#bfdbfe'], plate: '#ffffff', main: '#f59e0b', accent: '#64748b', green: '#059669' },
  meeting: { bg: ['#fff7ed', '#fed7aa'], plate: '#7c2d12', main: '#92400e', accent: '#b45309', green: '#65a30d' },
  bento: { bg: ['#fdf4ff', '#f5d0fe'], plate: '#701a75', main: '#c026d3', accent: '#f59e0b', green: '#059669' },
};

function variantFor(nama: string, kategori: string): Variant {
  const s = `${kategori} ${nama}`.toLowerCase();
  if (/tumpeng/.test(s)) return 'tumpeng';
  if (/prasmanan|buffet/.test(s)) return 'prasmanan';
  if (/snack|kue/.test(s)) return 'snack';
  if (/salad|buah/.test(s)) return 'salad';
  if (/bubur/.test(s)) return 'bubur';
  if (/kopi|roti|meeting/.test(s)) return 'meeting';
  if (/bento/.test(s)) return 'bento';
  return 'nasi';
}

function hashHue(nama: string): number {
  let h = 0;
  for (const ch of nama) h = (h * 31 + ch.codePointAt(0)!) % 997;
  return h;
}

// Overhead lunch boxes: rice, sambal, cucumber and the main dish.
function RiceBox({ name, initials }: { name: string; initials: string }) {
  const fish = /ikan/i.test(name);
  const rendang = /rendang/i.test(name);
  const shredded = /suwir|geprek/i.test(name);
  const table = fish ? '#92bfbd' : rendang ? '#cf8365' : shredded ? '#b5c889' : '#edba69';
  return (
    <g>
      <rect width="400" height="240" fill={initials ? '#68b4a4' : table} />
      <g transform="rotate(24 70 70)" fill="#fff4da">
        <rect x="-60" y="-80" width="145" height="400" opacity=".48" />
        {[52, 59, 72].map(x => <rect key={x} x={x} y="-80" width="3" height="400" />)}
      </g>
      <g transform={`rotate(${fish || shredded ? 6 : -6} 200 120)`}>
        <rect x="81" y="39" width="248" height="182" rx="22" fill="#44241a" opacity=".18" />
        <rect x="76" y="29" width="248" height="182" rx="22" fill="#fff5dc" />
        <rect x="84" y="37" width="232" height="166" rx="16" fill="#305c40" stroke="#eec48c" strokeWidth="3" />
        <path d="M95 65L300 50M94 86L296 71M98 109L298 92M95 134L301 115M96 158L297 136M100 182L294 160" stroke="#61905a" strokeWidth="3" />
        <circle cx="155" cy="108" r="54" fill="#eee0b8" />
        <circle cx="152" cy="103" r="51" fill="#fffcef" />
        <path d="M134 75l6 -3m-18 24 5 4m16 27 6 1m26-40 3 5m-10 32 6-3m-27-17 4 2m-20 6-5 2m26-29 4-3" stroke="#e9dabc" strokeWidth="4" strokeLinecap="round" />
        <path d="M150 106Q129 102 135 85Q151 85 150 106M151 105Q153 82 171 90Q165 105 151 105" fill="#629141" />
        {fish ? (
          <g transform="rotate(22 253 115)">
            <path d="M253 145L222 178Q254 168 283 178Z" fill="#db7736" />
            <path d="M252 50Q192 96 251 159Q315 99 252 50Z" fill="#f4aa4d" stroke="#974221" strokeWidth="5" />
            <path d="M237 95l29-10m-28 29 33-11m-28 28 20-7" stroke="#8d3c22" strokeWidth="6" strokeLinecap="round" />
            <circle cx="248" cy="72" r="4" fill="#351d16" />
          </g>
        ) : rendang ? (
          [[238, 87], [268, 107], [228, 132], [258, 153]].map(([x,y], i) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${i * 30})`}>
              <rect x="-28" y="-22" width="56" height="47" rx="14" fill="#5b291a" />
              <rect x="-24" y="-21" width="49" height="36" rx="12" fill="#87402a" />
              <path d="M-16-12l9 1m7 13 9-3m-17-2 4 6" stroke="#cb7845" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))
        ) : shredded ? (
          <g strokeLinecap="round">
            <circle cx="250" cy="115" r="49" fill="#a84421" />
            {Array.from({length: 20}, (_, i) => <path key={i} d={`M${223+i*23%44} ${86+i*11%58}l${i%2 ? 16 : -12} ${i%3 ? 12 : -14}`} stroke={['#ffc76c','#e58339','#f15524'][i%3]} strokeWidth="8" />)}
          </g>
        ) : (
          <g transform="rotate(-32 250 110)">
            <path d="M244 132v36a9 9 0 1 0 6 12a9 9 0 1 0 6-12v-36Z" fill="#fff7d0" />
            <path d="M210 88C208 40 288 38 290 87Q291 108 268 148Q250 165 232 148Q211 119 210 88" fill="#b85220" />
            <path d="M211 88C216 36 282 47 283 91Q280 124 248 145Q223 138 211 88" fill="#eb8e2a" />
            <path d="M225 87q2-17 19-21m9 54 6-7m4-28 3 7m-29 21 2 4" stroke="#ffd579" strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>
        )}
        {[119, 143, 167].map(x => <g key={x}>
          <circle cx={x} cy="168" r="21" fill="#d9ee8c" stroke="#619d39" strokeWidth="5" />
          <path d={`M${x} 160v5m-9 7 6-2m6 0 5 3`} stroke="#94bc4d" strokeWidth="4" strokeLinecap="round" />
        </g>)}
        <circle cx="207" cy="169" r="24" fill="#de3924" stroke="#fff2be" strokeWidth="5" />
        <path d="M196 166l4-4m8 9 5-2m-6-13h4m-12 22h4" stroke="#ffb443" strokeWidth="4" strokeLinecap="round" />
      </g>
      {initials && <g><circle cx="200" cy="120" r="36" fill="#171615" stroke="#fff" strokeWidth="4" />
        <text x="200" y="129" textAnchor="middle" fontWeight="800" fontSize="25" fill="#fff">{initials}</text></g>}
    </g>
  );
}

export default function FoodArt({ nama, kategori, isNew }: { nama: string; kategori: string; isNew?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const variant = variantFor(nama, kategori);
  const p = PALETTES[variant];
  const hueShift = hashHue(nama) % 24;
  const initials = nama
    .replace(/^paket [a-z]\s*[—-]\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  const gid = (n: string) => `${n}-${uid}`;

  return (
    <svg
      viewBox="0 0 400 240"
      role="img"
      aria-label={nama}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      style={{ filter: `hue-rotate(${isNew ? 0 : hueShift / 4}deg)` }}
    >
      <defs>
        <linearGradient id={gid('bg')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.bg[0]} />
          <stop offset="100%" stopColor={p.bg[1]} />
        </linearGradient>
        <radialGradient id={gid('plate')} cx="0.5" cy="0.42" r="0.65">
          <stop offset="70%" stopColor={p.plate} />
          <stop offset="100%" stopColor={p.plate} stopOpacity="0.82" />
        </radialGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#${gid('bg')})`} />
      <circle cx="52" cy="42" r="26" fill="#ffffff" opacity="0.35" />
      <circle cx="352" cy="196" r="34" fill="#ffffff" opacity="0.3" />
      <circle cx="322" cy="46" r="10" fill={p.accent} opacity="0.45" />
      <circle cx="76" cy="190" r="8" fill={p.green} opacity="0.45" />

      {variant === 'prasmanan' && (
        <g>
          {[92, 200, 308].map((cx, i) => (
            <g key={cx}>
              <path d={`M ${cx - 52} 158 a52 52 0 0 1 104 0 Z`} fill="#ecfdf5" stroke={p.main} strokeWidth="3" />
              <circle cx={cx} cy={102} r="7" fill={p.accent} />
              <rect x={cx - 58} y="158" width="116" height="12" rx="6" fill={p.main} opacity={0.55 + i * 0.12} />
            </g>
          ))}
        </g>
      )}

      {variant === 'tumpeng' && (
        <g>
          <ellipse cx="200" cy="184" rx="122" ry="20" fill={p.plate} />
          <path d="M200 52 L258 176 Q200 192 142 176 Z" fill={p.main} />
          <path d="M200 52 L258 176 Q228 184 200 186 Z" fill="#fbbf24" opacity="0.75" />
          <circle cx="200" cy="50" r="10" fill={p.accent} />
          <circle cx="160" cy="150" r="7" fill={p.green} />
          <circle cx="240" cy="142" r="7" fill={p.green} />
          <circle cx="200" cy="120" r="6" fill="#ffffff" opacity="0.85" />
        </g>
      )}

      {variant === 'snack' && (
        <g>
          <rect x="96" y="86" width="208" height="102" rx="14" fill="#ffffff" stroke={p.main} strokeWidth="3" />
          {[
            [122, 106, '#fda4af'], [196, 106, '#fcd34d'], [122, 146, '#f9a8d4'], [196, 146, '#fdba74'],
          ].map(([x, y, fill]) => (
            <rect key={`${x}-${y}`} x={x as number} y={y as number} width="84" height="34" rx="10" fill={fill as string} />
          ))}
          <circle cx="282" cy="122" r="13" fill={p.accent} />
          <circle cx="282" cy="162" r="13" fill={p.green} />
        </g>
      )}

      {variant === 'meeting' && (
        <g>
          <rect x="226" y="92" width="14" height="62" rx="7" fill={p.main} transform="rotate(18 233 123)" />
          <path d="M236 138 h84 l-10 58 a12 12 0 0 1-12 10 h-52 a12 12 0 0 1-12-10 Z" fill="#ffffff" stroke={p.main} strokeWidth="3" />
          <ellipse cx="278" cy="138" rx="42" ry="8" fill={p.accent} opacity="0.8" />
          <ellipse cx="140" cy="170" rx="66" ry="16" fill={p.plate} stroke={p.main} strokeWidth="2" opacity="0.95" />
          <path d="M96 164 q22-26 44-4 q20 20 42 2 q14-12 26 2 q-24 18-56 16 q-34 0-56-16Z" fill="#d97706" />
        </g>
      )}

      {variant === 'bento' && (
        <g>
          <rect x="92" y="70" width="216" height="116" rx="14" fill="#ffffff" stroke={p.plate} strokeWidth="3" />
          <line x1="200" y1="70" x2="200" y2="186" stroke={p.plate} strokeWidth="3" />
          <line x1="92" y1="128" x2="308" y2="128" stroke={p.plate} strokeWidth="3" />
          <circle cx="146" cy="99" r="17" fill={p.main} />
          <circle cx="254" cy="99" r="17" fill={p.accent} />
          <path d="M118 158 q28-20 56 0 q-28 14-56 0Z" fill={p.green} />
          <path d="M226 158 q28-20 56 0 q-28 14-56 0Z" fill={p.main} opacity="0.7" />
        </g>
      )}

      {(variant === 'salad' || variant === 'bubur') && (
        <g>
          <path d="M104 108 h192 a96 72 0 0 1-192 0Z" fill={p.plate} stroke="#94a3b8" strokeWidth="2" />
          <ellipse cx="200" cy="108" rx="96" ry="16" fill={variant === 'bubur' ? '#fef3c7' : '#dcfce7'} />
          {variant === 'salad' ? (
            <>
              <circle cx="158" cy="102" r="14" fill={p.main} />
              <circle cx="200" cy="94" r="16" fill={p.accent} />
              <circle cx="242" cy="102" r="14" fill={p.main} />
              <path d="M132 116 q68-22 136 0 q-68 12-136 0Z" fill={p.green} opacity="0.85" />
            </>
          ) : (
            <>
              <circle cx="176" cy="102" r="9" fill={p.main} />
              <circle cx="214" cy="98" r="9" fill="#84cc16" />
              <circle cx="198" cy="112" r="7" fill={p.accent} />
              <path d="M150 118 h100" stroke={p.accent} strokeWidth="5" strokeLinecap="round" opacity="0.7" />
            </>
          )}
        </g>
      )}

      {variant === 'nasi' && <RiceBox name={nama} initials={isNew ? initials : ''} />}
    </svg>
  );
}
