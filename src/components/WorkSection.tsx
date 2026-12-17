import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useCopy } from '@/lib/i18n';
import KuonHeroChat from '@/components/KuonHeroChat';

const COPY = {
  id: {
    title: 'Coba Kuon 1 langsung',
    lead: 'Minta Kuon 1 menyusun balasan, merangkum ulasan, atau menghitung penawaran. Gunakan data contoh untuk demo publik ini.',
    selisikName: 'Selisik',
    selisikBadge: 'Produk live · Kuon Studio',
    selisikDesc:
      'Alat riset prospek B2B dari satu URL bisnis — memetakan segmen target, pengambil keputusan, kontak bisnis terverifikasi, hingga antrean follow-up harian.',
    selisikPoints: [
      '1 URL bisnis → 5 segmen prospek terarah',
      'Kontak bisnis tersamar secara default',
      'Antrean follow-up H+3 & H+7 otomatis',
    ],
    selisikCta: 'Buka Selisik →',
    selisikDiscuss: 'Diskusikan proyek serupa',
    videoLabel: 'Video intro Selisik',
    playLabel: 'Putar video',
    pauseLabel: 'Jeda video',
    muteLabel: 'Bisukan suara',
    unmuteLabel: 'Nyalakan suara',
  },
  en: {
    title: 'Try Kuon 1 live',
    lead: 'Ask Kuon 1 to draft a reply, summarize reviews or calculate a quote. Use sample data for this public demo.',
    selisikName: 'Selisik',
    selisikBadge: 'Live product · Kuon Studio',
    selisikDesc:
      'A B2B prospect research tool built from a single business URL — mapping target segments, decision makers, verified business contacts and daily follow-up queues.',
    selisikPoints: [
      '1 business URL → 5 targeted prospect segments',
      'Business phone numbers masked by default',
      'Built-in H+3 & H+7 follow-up queue',
    ],
    selisikCta: 'Open Selisik →',
    selisikDiscuss: 'Discuss a similar project',
    videoLabel: 'Selisik intro video',
    playLabel: 'Play video',
    pauseLabel: 'Pause video',
    muteLabel: 'Mute sound',
    unmuteLabel: 'Unmute sound',
  },
};

/** Produk: live Kuon 1 chat (anchor #demo dipertahankan) dan kartu Selisik dengan video intro (anchor #work). */
const ProdukSection = () => {
  const c = useCopy(COPY);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const userPausedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const sync = () => {
      setIsPlaying(!video.paused && !video.ended);
      setIsMuted(video.muted || video.volume === 0);
    };
    sync();
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    video.addEventListener('volumechange', sync);
    return () => {
      video.removeEventListener('play', sync);
      video.removeEventListener('pause', sync);
      video.removeEventListener('volumechange', sync);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    const media = mediaRef.current;
    if (!video || !media) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!userPausedRef.current) {
              video.play().catch(() => {});
            }
          } else {
            video.pause();
          }
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(media);
    return () => observer.disconnect();
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      video.play().catch(() => {});
    } else {
      userPausedRef.current = true;
      video.pause();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
  }, []);

  return (
    <section id="produk" className="scroll-mt-24 border-t border-[var(--line)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[var(--muted)]">{c.lead}</p>

        <div id="demo" className="mt-8 scroll-mt-24">
          <KuonHeroChat />
        </div>

        <div id="work" className="mt-10 scroll-mt-24">
          <article className="grid overflow-hidden rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] shadow-signature lg:grid-cols-[0.95fr_1.05fr]">
            <div className="flex flex-col p-6 md:p-8 lg:p-9">
              <span className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--line)] bg-[var(--paper)] px-3 py-1 font-mono text-[0.72rem] font-medium leading-none text-[var(--muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" aria-hidden="true" />
                {c.selisikBadge}
              </span>
              <h3 className="mt-4 font-display text-[clamp(1.75rem,2.5vw,2.25rem)] font-[650] leading-[1.05] tracking-[-0.05em] text-[var(--ink)]">
                {c.selisikName}
              </h3>
              <p className="mt-3 max-w-[48ch] text-[15.5px] leading-relaxed text-[var(--muted)]">{c.selisikDesc}</p>
              <ul className="mt-5 space-y-2.5">
                {c.selisikPoints.map((point) => (
                  <li key={point} className="flex gap-2.5 text-[15px] leading-snug text-[var(--ink)]">
                    <span className="mt-[0.66em] h-px w-3.5 shrink-0 bg-[var(--burnt)]" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap items-center gap-3 lg:mt-auto lg:pt-8">
                <a
                  href="https://selisik.kuonstudio.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  {c.selisikCta}
                </a>
                <a href="#contact" className="btn-secondary">
                  {c.selisikDiscuss}
                </a>
              </div>
            </div>

            <div
              ref={mediaRef}
              className="relative flex items-center justify-center border-t border-[var(--line)] bg-[var(--soft)] p-4 md:p-6 lg:border-l lg:border-t-0"
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-[1rem] border border-[var(--line)] bg-[var(--ink)]">
                <video
                  ref={videoRef}
                  src="/media/selisik-intro.mp4"
                  poster="/media/selisik-intro-poster.jpg"
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={c.videoLabel}
                  className="block h-full w-full cursor-pointer object-cover"
                  onClick={togglePlay}
                />
                <div
                  className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full p-1 text-[var(--card)] backdrop-blur-sm"
                  style={{ backgroundColor: 'color-mix(in srgb, var(--ink) 76%, transparent)' }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? c.pauseLabel : c.playLabel}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15"
                  >
                    {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? c.unmuteLabel : c.muteLabel}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15"
                  >
                    {isMuted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

export default ProdukSection;
