export const EMAIL = 'social@kuonstudio.com';

export interface ContactPrefill {
  message: string;
  source: string;
  page?: string;
}

const PREFILL_KEY = 'kuon_contact_prefill_v1';
export const CONTACT_PREFILL_EVENT = 'kuon:contact-prefill';

/** Server-side redirect to WhatsApp; number stays in Worker secret, never in client bundle. */
export function waLink(text: string): string {
  const clean = text.trim().slice(0, 1200);
  return clean ? `/api/wa?text=${encodeURIComponent(clean)}` : '/api/wa';
}

/** Queue context for #contact form and notify it if already mounted on the page. */
export function queueContactPrefill(prefill: ContactPrefill): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PREFILL_KEY, JSON.stringify(prefill));
  } catch {
    // Ignore storage restrictions (private mode, etc.).
  }
  window.dispatchEvent(new CustomEvent<ContactPrefill>(CONTACT_PREFILL_EVENT, { detail: prefill }));
}

export function consumeContactPrefill(): ContactPrefill | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PREFILL_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PREFILL_KEY);
    const parsed = JSON.parse(raw) as Partial<ContactPrefill>;
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return {
        message: parsed.message,
        source: typeof parsed.source === 'string' ? parsed.source : 'kuonstudio.com',
        page: typeof parsed.page === 'string' ? parsed.page : '/',
      };
    }
  } catch {
    // Ignore parse/storage errors.
  }
  return null;
}

export function scrollToContact(): void {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('contact');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
