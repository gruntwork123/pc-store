"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { createGuestOrderAction } from "@/app/checkout/actions";
import {
  initialCheckoutActionState,
  type CheckoutActionState,
} from "@/lib/checkout";
import { type CartLine, readCart, writeCart } from "@/lib/cart";
import { formatKhr, formatUsd } from "@/lib/products";

type CheckoutFormProps = {
  exchangeRate: number;
  freeShippingThreshold: number;
  deliveryFee: number;
  checkoutEnabled: boolean;
};

export default function CheckoutForm({
  exchangeRate,
  freeShippingThreshold,
  deliveryFee,
  checkoutEnabled,
}: CheckoutFormProps) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [state, formAction, isPending] = useActionState<
    CheckoutActionState,
    FormData
  >(createGuestOrderAction, initialCheckoutActionState);

  useEffect(() => {
    const syncCart = () => {
      setCart(readCart());
      setCartLoaded(true);
    };

    syncCart();
    window.addEventListener("nexus-cart-updated", syncCart);
    return () => window.removeEventListener("nexus-cart-updated", syncCart);
  }, []);

  useEffect(() => {
    if (state.status === "success") {
      writeCart([]);
    }
  }, [state]);

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const shippingFee =
    freeShippingThreshold === 0 || subtotal >= freeShippingThreshold
      ? 0
      : deliveryFee;
  const estimatedTotal = subtotal + shippingFee;

  if (state.status === "success") {
    return (
      <section className="checkout-success" aria-live="polite">
        <div className="checkout-success-heading">
          <span className="checkout-success-icon" aria-hidden="true">✓</span>
          <div>
            <p className="eyebrow">REQUEST RECEIVED</p>
            <h2>Order {state.order.order_number}</h2>
            <p>
              Your order is pending. We’ll confirm item availability and verify
              your KHQR payment manually.
            </p>
          </div>
        </div>
        <div className="checkout-payment">
          <div className="checkout-payment-copy">
            <p className="eyebrow">KHQR PAYMENT</p>
            <h3>{formatKhr(state.order.total_usd, state.order.exchange_rate_khr)}</h3>
            <p>
              Scan with your banking app and enter the exact amount shown.
              This is a static KHQR and does not verify payment automatically.
            </p>
            <p className="checkout-order-total">
              Order total: {formatUsd(state.order.total_usd)}
            </p>
          </div>
          <div className="checkout-qr">
            <Image
              src="/khqr.png"
              alt="KHQR payment code"
              width={450}
              height={450}
              priority
            />
          </div>
        </div>
        <p className="checkout-confirmation-note">
          Save your order number. The store will confirm your order after
          checking stock and payment.
        </p>
        <Link href="/" className="button button-primary checkout-return">
          Back to store <span>↗</span>
        </Link>
      </section>
    );
  }

  return (
    <div className="checkout-layout">
      <form action={formAction} className="checkout-panel checkout-form">
        <div>
          <h2>Contact and delivery</h2>
          <p>We’ll use these details to confirm your order.</p>
        </div>
        <div className="checkout-fields">
          <label>
            Full name
            <input
              name="customer_name"
              autoComplete="name"
              minLength={2}
              maxLength={120}
              required
            />
          </label>
          <label>
            Email
            <input
              name="customer_email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
          <label>
            Phone number
            <input
              name="customer_phone"
              type="tel"
              autoComplete="tel"
              minLength={5}
              maxLength={40}
              required
            />
          </label>
          <label className="checkout-address">
            Delivery address
            <textarea
              name="shipping_address"
              autoComplete="street-address"
              minLength={5}
              maxLength={500}
              rows={3}
              required
            />
          </label>
        </div>
        <input
          type="hidden"
          name="items"
          value={JSON.stringify(
            cart.map(({ id, quantity }) => ({ id, quantity })),
          )}
        />
        {state.status === "error" && (
          <p className="checkout-error" role="alert">{state.message}</p>
        )}
        {!checkoutEnabled && (
          <p className="checkout-error" role="alert">
            Online checkout is not configured. Please contact the store.
          </p>
        )}
        <button
          className="button button-primary checkout-submit"
          type="submit"
          disabled={
            !checkoutEnabled || !cartLoaded || cart.length === 0 || isPending
          }
        >
          {isPending ? "Submitting order…" : "Submit order request"}
          {!isPending && <span>↗</span>}
        </button>
        <p className="checkout-disclaimer">
          This submits an order request, not an automatic payment. Stock is
          confirmed by the store, and KHQR payments are checked manually.
        </p>
      </form>

      <aside className="checkout-panel checkout-summary">
        <div>
          <h2>Your order</h2>
          <p>{cartLoaded ? `${cart.length} item types` : "Loading cart…"}</p>
        </div>
        {!cartLoaded ? (
          <p className="checkout-empty">Loading your saved cart…</p>
        ) : cart.length ? (
          <>
            <div className="checkout-lines">
              {cart.map((item) => (
                <div className="checkout-line" key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <small>Qty {item.quantity}</small>
                  </div>
                  <b>{formatUsd(item.price * item.quantity)}</b>
                </div>
              ))}
            </div>
            <div className="checkout-totals">
              <div><span>Subtotal</span><b>{formatUsd(subtotal)}</b></div>
              <div><span>Delivery</span><b>{formatUsd(shippingFee)}</b></div>
              <div className="checkout-grand-total">
                <span>Total</span>
                <b>{formatUsd(estimatedTotal)}</b>
              </div>
              <small>{formatKhr(estimatedTotal, exchangeRate)} estimated</small>
            </div>
          </>
        ) : (
          <div className="checkout-empty">
            <p>Your cart is empty.</p>
            <Link href="/" className="checkout-text-link">Return to the store</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
