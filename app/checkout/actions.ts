"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { CheckoutActionState, CheckoutOrder } from "@/lib/checkout";

type CheckoutItem = {
  id: string;
  quantity: number;
};

function stringField(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isCheckoutItem(value: unknown): value is CheckoutItem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    item.id.length > 0 &&
    item.id.length <= 100 &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= 99
  );
}

function parseItems(value: string): CheckoutItem[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }

  if (
    !Array.isArray(parsed) ||
    parsed.length < 1 ||
    parsed.length > 30 ||
    !parsed.every(isCheckoutItem)
  ) {
    return null;
  }

  return parsed;
}

function isCheckoutOrder(value: unknown): value is CheckoutOrder {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const order = value as Record<string, unknown>;
  return (
    typeof order.order_number === "string" &&
    typeof order.total_usd === "number" &&
    Number.isFinite(order.total_usd) &&
    typeof order.total_khr === "number" &&
    Number.isFinite(order.total_khr) &&
    typeof order.exchange_rate_khr === "number" &&
    Number.isFinite(order.exchange_rate_khr)
  );
}

export async function createGuestOrderAction(
  previousState: CheckoutActionState,
  formData: FormData,
): Promise<CheckoutActionState> {
  void previousState;

  const customerName = stringField(formData, "customer_name");
  const customerEmail = stringField(formData, "customer_email").toLowerCase();
  const customerPhone = stringField(formData, "customer_phone");
  const shippingAddress = stringField(formData, "shipping_address");
  const items = parseItems(stringField(formData, "items"));

  if (
    customerName.length < 2 ||
    customerName.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
    customerEmail.length > 254 ||
    customerPhone.length < 5 ||
    customerPhone.length > 40 ||
    shippingAddress.length < 5 ||
    shippingAddress.length > 500 ||
    !items
  ) {
    return {
      status: "error",
      message: "Check your contact, delivery, and cart details, then try again.",
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      status: "error",
      message: "Online order requests are not configured yet. Please contact the store.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_guest_order", {
    p_customer_name: customerName,
    p_customer_email: customerEmail,
    p_customer_phone: customerPhone,
    p_shipping_address: shippingAddress,
    p_items: items,
  });

  if (error) {
    console.error("Could not create the guest checkout order.", error);
    const message = error.message.toLowerCase();

    if (message.includes("stock") || message.includes("no longer available")) {
      return {
        status: "error",
        message: "A cart item is unavailable or has insufficient stock. Return to the store and update your cart.",
      };
    }

    if (message.includes("too many checkout requests")) {
      return {
        status: "error",
        message: "Too many recent checkout attempts for this email. Please wait a few minutes and try again.",
      };
    }

    return {
      status: "error",
      message: "We could not submit your order request. Please try again or contact the store.",
    };
  }

  if (!isCheckoutOrder(data)) {
    console.error("The checkout order response did not contain valid order details.");
    return {
      status: "error",
      message: "We could not confirm your order request. Please contact the store before trying again.",
    };
  }

  return { status: "success", order: data };
}
