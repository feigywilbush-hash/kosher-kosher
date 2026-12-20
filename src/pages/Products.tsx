import { SiteShell } from "@/components/kasher/SiteShell";
import { ProductsDirectory } from "@/components/kasher/products/ProductsDirectory";
import { SubmitProduct } from "@/components/kasher/products/SubmitProduct";
import { Supermarkets } from "@/components/kasher/products/Supermarkets";
import { requestProductSearch } from "@/components/kasher/products/ProductsDirectory";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import { usePageTitle } from "@/hooks/use-page-title";

const ProductsPage = () => {
  useKasherMotion();
  usePageTitle("מוצרים כשרים בחו״ל");
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <ProductsDirectory />
        <Supermarkets onShowProducts={requestProductSearch} />
        <SubmitProduct />
      </div>
    </SiteShell>
  );
};

export default ProductsPage;
