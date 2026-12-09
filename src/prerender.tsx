// SSR entry used only at build time to prerender static HTML for SEO.
// It mirrors App.tsx but uses StaticRouter instead of BrowserRouter.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index";
import Kuon from "./pages/Kuon";
import CekKesiapan from "./pages/CekKesiapan";
import Research from "./pages/Research";
import RaporUji from "./pages/RaporUji";
import NotFound from "./pages/NotFound";
import { LangProvider } from "@/lib/i18n";

export function render(url: string): string {
  const queryClient = new QueryClient();
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LangProvider>
          <StaticRouter location={url}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/kuon" element={<Kuon />} />
              <Route path="/cek-kesiapan" element={<CekKesiapan />} />
              <Route path="/research" element={<Research />} />
              <Route path="/rapor-uji" element={<RaporUji />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </StaticRouter>
        </LangProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
