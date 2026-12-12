import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import Index from "./pages/Index";
import Cases from "./pages/Cases";
import CaseDetail from "./pages/CaseDetail";
import StartGuide from "./pages/StartGuide";
import DemoAgentic from "./pages/DemoAgentic";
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

/** Legacy English URLs: /cases/:slug → /kasus/:slug. */
function LegacyCaseRedirect() {
  const { slug } = useParams<{ slug: string }>();
  return <Navigate to={slug ? `/kasus/${slug}` : "/kasus"} replace />;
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
            <Route path="/kuon" element={<Navigate to="/" replace />} />
            <Route path="/mulai" element={<StartGuide />} />
            <Route path="/start" element={<Navigate to="/mulai" replace />} />
            <Route path="/panduan" element={<Navigate to="/mulai" replace />} />
            <Route path="/kasus" element={<Cases />} />
            <Route path="/kasus/:slug" element={<CaseDetail />} />
            <Route path="/agentic-flow" element={<DemoAgentic />} />
            <Route path="/case-by-case" element={<Navigate to="/agentic-flow" replace />} />
            <Route path="/demo-agentic" element={<Navigate to="/agentic-flow" replace />} />
            <Route path="/demo" element={<Navigate to="/agentic-flow" replace />} />
            <Route path="/cases" element={<Navigate to="/kasus" replace />} />
            <Route path="/cases/:slug" element={<LegacyCaseRedirect />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </LangProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
