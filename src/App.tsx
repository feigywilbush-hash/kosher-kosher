import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { lang, DEFAULT_LANG, routerBase } from "./i18n";
import { ScrollManager } from "./components/kasher/ScrollManager";
import { useSmoothScroll } from "./hooks/use-smooth-scroll";
import { usePageTitle } from "./hooks/use-page-title";

/** Each page loads its own code, so the first visit downloads only the page it opens. */
const Index = lazy(() => import("./pages/Index"));
const RestaurantsPage = lazy(() => import("./pages/Restaurants"));
const ProductsPage = lazy(() => import("./pages/Products"));
const QAPage = lazy(() => import("./pages/QA"));
const RabbisPage = lazy(() => import("./pages/Rabbis"));
const RestaurantPage = lazy(() => import("./pages/Restaurant"));
const RestaurantReportPage = lazy(() => import("./pages/RestaurantReport"));
const WorldPage = lazy(() => import("./pages/World"));
const CountryRoute = lazy(() => import("./pages/Country"));
const RabbiPage = lazy(() => import("./pages/Rabbi"));
const KashrutUpdatesPage = lazy(() => import("./pages/KashrutUpdates"));
const JoinPage = lazy(() => import("./pages/Join"));
const SuggestPage = lazy(() => import("./pages/Suggest"));
const LegalPage = lazy(() => import("./pages/Legal"));
const NotFoundPage = lazy(() => import("./pages/NotFound"));

/** The admin loads only for /admin, so it adds nothing to the public pages. */
const AdminApp = lazy(() => import("./admin/AdminApp"));
const MashgiachApp = lazy(() => import("./mashgiach/MashgiachApp"));

/** Admin and mashgiach screens stay out of search results. */
const Private = ({ title, children }: { title: string; children: ReactNode }) => {
  usePageTitle(title, { noindex: true });
  return <>{children}</>;
};

/** Leaves the language prefix for the Hebrew-only areas. */
const ToHebrew = () => {
  window.location.replace(import.meta.env.BASE_URL.replace(/\/$/, "") + window.location.pathname.slice(routerBase.length));
  return null;
};

const App = () => {
  useSmoothScroll();
  return (
    <BrowserRouter basename={routerBase}>
      <ScrollManager />
      <Suspense fallback={null}>
      <Routes>
        <Route path="/restaurants" element={<RestaurantsPage />} />
        <Route path="/restaurants/:slug" element={<RestaurantPage />} />
        <Route path="/restaurants/:slug/report" element={<RestaurantReportPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/qa" element={<QAPage />} />
        <Route path="/rabbis" element={<RabbisPage />} />
        <Route path="/rabbis/:id" element={<RabbiPage />} />
        <Route path="/world" element={<WorldPage />} />
        <Route path="/world/:code" element={<CountryRoute />} />
        <Route path="/world/:code/:city" element={<CountryRoute />} />
        <Route path="/updates" element={<KashrutUpdatesPage />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="/suggest" element={<SuggestPage />} />
        <Route path="/terms" element={<LegalPage page="terms" />} />
        <Route path="/privacy" element={<LegalPage page="privacy" />} />
        <Route path="/accessibility" element={<LegalPage page="accessibility" />} />
        {lang === DEFAULT_LANG ? (
          <>
            <Route path="/mashgiach/*" element={<Private title="אזור המשגיחים"><MashgiachApp /></Private>} />
            <Route path="/admin/*" element={<Private title="ניהול האתר"><AdminApp /></Private>} />
          </>
        ) : (
          <>
            {/* The admin and the mashgiach area are in Hebrew only. */}
            <Route path="/mashgiach/*" element={<ToHebrew />} />
            <Route path="/admin/*" element={<ToHebrew />} />
          </>
        )}
        <Route path="/" element={<Index />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
