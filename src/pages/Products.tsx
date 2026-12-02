import { SiteShell } from "@/components/kasher/SiteShell";
import { ProductsDirectory } from "@/components/kasher/products/ProductsDirectory";
import { SubmitProduct } from "@/components/kasher/products/SubmitProduct";
import { useKasherMotion } from "@/hooks/use-kasher-motion";

const ProductsPage = () => {
  useKasherMotion();
  return (
    <SiteShell>
      <div className="flow-root bg-white pb-8 cmp:bg-transparent cmp:pb-0">
        <ProductsDirectory />
        <SubmitProduct />
      </div>
    </SiteShell>
  );
};

export default ProductsPage;
