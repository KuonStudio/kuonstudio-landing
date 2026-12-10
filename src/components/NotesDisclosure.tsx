import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function NotesDisclosure({ label, notes }: { label: string; notes: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-2.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] text-xs">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-1.5 font-display font-medium text-[#0f172a]/75 hover:text-[#0f172a]"
      >
        <span>{label}</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <pre className="border-t border-[#e2e8f0] px-3 py-2 font-mono text-[11.5px] leading-relaxed text-[#0f172a]/80 whitespace-pre-wrap break-words">
          {notes}
        </pre>
      )}
    </div>
  );
}
