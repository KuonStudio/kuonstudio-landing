import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import Kuon from "./pages/Kuon";
import CekKesiapan from "./pages/CekKesiapan";
import Research from "./pages/Research";
import RaporUji from "./pages/RaporUji";
import NotFound from "./pages/NotFound";
import { LangProvider } from "@/lib/i18n";

const queryClient = new QueryClient();

/** Scroll to top on route change; scroll smoothly to the target when the URL has a hash (e.g. /#demo). */
function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // rAF lets the newly routed page finish rendering before scrolling.
        const raf = window.requestAnimationFrame(() =>
          el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
        );
        return () => window.cancelAnimationFrame(raf);
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  return null;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <LangProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/kuon" element={<Kuon />} />
            <Route path="/cek-kesiapan" element={<CekKesiapan />} />
            <Route path="/research" element={<Research />} />
            <Route path="/rapor-uji" element={<RaporUji />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </LangProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
