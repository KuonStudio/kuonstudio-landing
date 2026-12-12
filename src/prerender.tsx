// SSR entry used only at build time to prerender static HTML for SEO.
// It mirrors App.tsx but uses StaticRouter instead of BrowserRouter.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index";
import Cases from "./pages/Cases";
import CaseDetail from "./pages/CaseDetail";
import StartGuide from "./pages/StartGuide";
import DemoAgentic from "./pages/DemoAgentic";
import NotFound from "./pages/NotFound";
import { DEMO_META, HOME_META, START_META, LangProvider } from "@/lib/i18n";
import { BUSINESS_CASES } from "@/data/businessCases";

export interface PrerenderRoute {
  path: string;
  title: string;
  description: string;
}

/** Routes prerendered by scripts/prerender.mjs, with per-route meta (Indonesian default). */
export const PRERENDER_ROUTES: PrerenderRoute[] = [
  { path: "/", title: HOME_META.id.title, description: HOME_META.id.description },
  {
    path: "/kasus",
    title: "Riset Kasus — Kuon Studio",
    description:
      "Pelajari 12 contoh penggunaan agen AI untuk layanan pelanggan, ritel, SDM, klinik, logistik, keuangan, dan pemeriksaan kontrak.",
  },
  { path: "/mulai", title: START_META.id.title, description: START_META.id.description },
  { path: "/case-by-case", title: DEMO_META.id.title, description: DEMO_META.id.description },
  ...BUSINESS_CASES.map((item) => ({
    path: `/kasus/${item.slug}`,
    title: `${item.id.title} — Riset Kasus ${item.code} | Kuon Studio`,
    description: item.id.subtitle,
  })),
];

export function render(url: string): string {
  const queryClient = new QueryClient();
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LangProvider>
          <StaticRouter location={url}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/kasus" element={<Cases />} />
              <Route path="/mulai" element={<StartGuide />} />
              <Route path="/case-by-case" element={<DemoAgentic />} />
              <Route path="/kasus/:slug" element={<CaseDetail />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </StaticRouter>
        </LangProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
