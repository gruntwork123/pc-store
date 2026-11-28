import { Suspense } from "react";
import PcBuilder from "@/components/pc-builder";
import { getPublicCatalog } from "@/lib/catalog";

export const metadata = {
  title: "PC Builder | Cambo PC Build",
  description: "Choose compatible PC parts and build your next setup.",
};

export default function PcBuilderPage() {
  return (
    <Suspense fallback={<PcBuilder />}>
      <LoadedPcBuilder />
    </Suspense>
  );
}

async function LoadedPcBuilder() {
  const catalog = await getPublicCatalog();
  return (
    <PcBuilder
      catalog={catalog.products}
      exchangeRate={catalog.settings.exchange_rate_khr}
    />
  );
}
