import { Suspense } from "react";
import Storefront from "@/components/storefront";
import { getPublicCatalog } from "@/lib/catalog";

export default function Home() {
  return (
    <Suspense fallback={<Storefront />}>
      <LoadedStorefront />
    </Suspense>
  );
}

async function LoadedStorefront() {
  const catalog = await getPublicCatalog();
  return (
    <Storefront
      catalog={catalog.products}
      categoryOptions={catalog.categories}
      exchangeRate={catalog.settings.exchange_rate_khr}
      freeShippingThreshold={catalog.settings.free_shipping_threshold_usd}
      deliveryFee={catalog.settings.delivery_fee_usd}
      storeName={catalog.settings.store_name}
      supportEmail={catalog.settings.support_email}
      supportPhone={catalog.settings.support_phone}
    />
  );
}
