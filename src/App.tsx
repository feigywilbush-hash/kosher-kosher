import { BrowserRouter, Route, Routes } from "react-router-dom";
import Index from "./pages/Index";
import RestaurantsPage from "./pages/Restaurants";
import ProductsPage from "./pages/Products";
import QAPage from "./pages/QA";
import BeitDinPage from "./pages/BeitDin";
import RabbisPage from "./pages/Rabbis";
import RestaurantPage from "./pages/Restaurant";
import RestaurantReportPage from "./pages/RestaurantReport";
import WorldPage from "./pages/World";
import CountryRoute from "./pages/Country";
import JoinPage from "./pages/Join";
import { ScrollManager } from "./components/kasher/ScrollManager";
import { useSmoothScroll } from "./hooks/use-smooth-scroll";

const App = () => {
  useSmoothScroll();
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <ScrollManager />
      <Routes>
        <Route path="/restaurants" element={<RestaurantsPage />} />
        <Route path="/restaurants/:slug" element={<RestaurantPage />} />
        <Route path="/restaurants/:slug/report" element={<RestaurantReportPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/qa" element={<QAPage />} />
        <Route path="/beit-din" element={<BeitDinPage />} />
        <Route path="/rabbis" element={<RabbisPage />} />
        <Route path="/world" element={<WorldPage />} />
        <Route path="/world/:code" element={<CountryRoute />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="*" element={<Index />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
