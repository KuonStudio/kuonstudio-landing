import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function NotesDisclosure({ label, notes }: { label: string; notes: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-1.5 font-display font-medium text-[var(--muted)] hover:text-[var(--ink)]"
      >
        <span>{label}</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <pre className="border-t border-[var(--line)] px-3 py-2 font-mono text-[11.5px] leading-relaxed text-[var(--muted)] whitespace-pre-wrap break-words">
          {notes}
        </pre>
      )}
    </div>
  );
}
