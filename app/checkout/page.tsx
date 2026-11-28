import { Suspense } from "react";
import Link from "next/link";
import CheckoutForm from "@/components/checkout-form";
import { getPublicCatalog } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent />
    </Suspense>
  );
}

async function CheckoutContent() {
  const { settings } = await getPublicCatalog();

  return (
    <main className="checkout-page">
      <header className="checkout-header">
        <Link href="/" className="brand-lockup" aria-label="Cambo PC Build home">
          <span className="brand-icon">C</span>
          <span className="brand-word">
            {settings.store_name}<span>PC BUILD</span>
          </span>
        </Link>
        <Link href="/" className="checkout-back-link">Continue shopping</Link>
      </header>
      <div className="checkout-main">
        <div className="checkout-title">
          <div className="eyebrow">ORDER REQUEST</div>
          <h1>Checkout</h1>
          <p>Send your order details. We’ll confirm stock and payment with you.</p>
        </div>
        <CheckoutForm
          exchangeRate={settings.exchange_rate_khr}
          freeShippingThreshold={settings.free_shipping_threshold_usd}
          deliveryFee={settings.delivery_fee_usd}
          checkoutEnabled={isSupabaseConfigured()}
        />
      </div>
    </main>
  );
}

function CheckoutLoading() {
  return (
    <main className="checkout-page">
      <div className="checkout-main checkout-loading" role="status">
        Loading checkout…
      </div>
    </main>
  );
}
