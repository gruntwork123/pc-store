"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  defaultProductCategories,
  products,
  type Product,
} from "@/lib/products";
import { getCurrentProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "customers"
  | "orders"
  | "payments"
  | "settings";

function textField(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function numberField(formData: FormData, key: string) {
  const value = textField(formData, key);
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function optionalUrl(formData: FormData, key: string) {
  const value = textField(formData, key);
  if (!value) return { value: null, valid: true };

  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return { value: url.toString(), valid: true };
    }
  } catch {
    return { value: null, valid: false };
  }

  return { value: null, valid: false };
}

function parseSpecs(value: string): Product["specs"] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }

  const values = parsed as Record<string, unknown>;
  const stringKeys = new Set(["socket", "memoryType", "formFactor"]);
  const numberKeys = new Set([
    "moduleCount",
    "memorySlots",
    "maxGpuLengthMm",
    "lengthMm",
    "tdpWatts",
    "wattage",
  ]);
  const supportedKeys = new Set([
    ...stringKeys,
    ...numberKeys,
    "supportedFormFactors",
  ]);

  for (const [key, spec] of Object.entries(values)) {
    if (!supportedKeys.has(key)) return null;
    if (
      stringKeys.has(key) &&
      (typeof spec !== "string" || spec.length > 80)
    ) {
      return null;
    }
    if (
      numberKeys.has(key) &&
      (typeof spec !== "number" || !Number.isFinite(spec) || spec < 0)
    ) {
      return null;
    }
    if (
      ["moduleCount", "memorySlots"].includes(key) &&
      typeof spec === "number" &&
      !Number.isInteger(spec)
    ) {
      return null;
    }
    if (
      key === "supportedFormFactors" &&
      (!Array.isArray(spec) ||
        spec.length > 10 ||
        spec.some((factor) => typeof factor !== "string" || factor.length > 40))
    ) {
      return null;
    }
  }

  return parsed as Product["specs"];
}

function fail(tab: AdminTab, code: string): never {
  redirect(`/admin?tab=${tab}&error=${code}`);
}

function succeed(tab: AdminTab, code: string): never {
  revalidatePath("/");
  revalidatePath("/pc-builder");
  revalidatePath("/admin");
  redirect(`/admin?tab=${tab}&notice=${code}`);
}

async function getAdminClient(tab: AdminTab) {
  if (!isSupabaseConfigured()) {
    fail(tab, "setup");
  }

  const result = await getCurrentProfile();
  if (result.state === "signed-out") {
    redirect("/login");
  }
  if (result.state === "error") {
    fail(tab, "profile");
  }
  if (result.profile.role !== "admin") {
    redirect("/account");
  }

  return { supabase: await createSupabaseServerClient(), profile: result.profile };
}

export async function importSampleCatalogAction() {
  const { supabase } = await getAdminClient("products");
  const { data: existingCategories, error: categoryReadError } = await supabase
    .from("categories")
    .select("id")
    .returns<{ id: string }[]>();

  if (categoryReadError) {
    console.error("Could not check existing categories before catalog import.", categoryReadError);
    fail("products", "database");
  }

  const existingCategoryIds = new Set(
    (existingCategories ?? []).map((category) => category.id),
  );
  const missingCategories = defaultProductCategories
    .filter((category) => !existingCategoryIds.has(category.id))
    .map((category) => ({
      ...category,
      is_active: true,
    }));

  if (missingCategories.length) {
    const { error } = await supabase.from("categories").insert(missingCategories);
    if (error) {
      console.error("Could not import default product categories.", error);
      fail("products", "database");
    }
  }

  const { data: existingProducts, error: productReadError } = await supabase
    .from("products")
    .select("id")
    .returns<{ id: string }[]>();

  if (productReadError) {
    console.error("Could not check existing products before catalog import.", productReadError);
    fail("products", "database");
  }

  const existingProductIds = new Set(
    (existingProducts ?? []).map((product) => product.id),
  );
  const missingProducts = products
    .filter((product) => !existingProductIds.has(product.id))
    .map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      brand: product.brand,
      description: product.description,
      price: product.price,
      previous_price: product.previousPrice ?? null,
      badge: product.badge ?? null,
      image_url: product.imageUrl ?? null,
      pin_url: product.pinUrl ?? null,
      accent: product.accent,
      stock: product.stock,
      specs: product.specs,
      is_active: true,
    }));

  if (missingProducts.length) {
    const { error } = await supabase.from("products").insert(missingProducts);
    if (error) {
      console.error("Could not import the sample products.", error);
      fail("products", "database");
    }
  }

  const { error: settingsError } = await supabase
    .from("store_settings")
    .upsert({ id: "default", catalog_initialized: true }, { onConflict: "id" });

  if (settingsError) {
    console.error("Could not mark the sample catalog as initialized.", settingsError);
    fail("products", "database");
  }

  succeed("products", "catalog-imported");
}

export async function saveProductAction(formData: FormData) {
  const { supabase } = await getAdminClient("products");
  const id = textField(formData, "id");
  const name = textField(formData, "name");
  const category = textField(formData, "category");
  const brand = textField(formData, "brand");
  const description = textField(formData, "description");
  const price = numberField(formData, "price");
  const previousPriceRaw = textField(formData, "previous_price");
  const previousPrice = previousPriceRaw
    ? numberField(formData, "previous_price")
    : null;
  const stockRaw = textField(formData, "stock");
  const stock = stockRaw ? Number(stockRaw) : null;
  const image = optionalUrl(formData, "image_url");
  const pin = optionalUrl(formData, "pin_url");
  const accent = textField(formData, "accent") || "slate";
  const specs = parseSpecs(textField(formData, "specs"));

  if (
    name.length < 2 ||
    name.length > 180 ||
    !category ||
    !brand ||
    brand.length > 80 ||
    description.length > 1000 ||
    price === null ||
    price < 0 ||
    (previousPriceRaw && (previousPrice === null || previousPrice < 0)) ||
    stock === null ||
    !Number.isInteger(stock) ||
    stock < 0 ||
    !image.valid ||
    !pin.valid ||
    textField(formData, "badge").length > 40 ||
    !specs ||
    !/^[a-z0-9-]+$/i.test(accent)
  ) {
    fail("products", "invalid-product");
  }

  const { data: categoryRow, error: categoryError } = await supabase
    .from("categories")
    .select("id")
    .eq("id", category)
    .maybeSingle()
    .returns<{ id: string }>();

  if (categoryError) {
    console.error("Could not validate product category.", categoryError);
    fail("products", "database");
  }
  if (!categoryRow) {
    fail("products", "invalid-product");
  }

  const product = {
    name,
    category,
    brand,
    description,
    price,
    previous_price: previousPrice,
    badge: textField(formData, "badge") || null,
    image_url: image.value,
    pin_url: pin.value,
    accent,
    stock,
    specs,
    is_active: formData.get("is_active") === "on",
  };

  if (id) {
    const { data, error } = await supabase
      .from("products")
      .update(product)
      .eq("id", id)
      .select("id")
      .maybeSingle()
      .returns<{ id: string }>();
    if (error) {
      console.error("Could not update product.", error);
      fail("products", "database");
    }
    if (!data) {
      fail("products", "not-found");
    }
    succeed("products", "product-saved");
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const { error } = await supabase.from("products").insert({
    id: `${slug || "product"}-${randomUUID().slice(0, 8)}`,
    ...product,
  });
  if (error) {
    console.error("Could not create product.", error);
    fail("products", "database");
  }

  succeed("products", "product-created");
}

export async function deleteProductAction(formData: FormData) {
  const { supabase } = await getAdminClient("products");
  const id = textField(formData, "id");
  if (!id) fail("products", "invalid-product");

  const { data, error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle()
    .returns<{ id: string }>();

  if (error) {
    console.error("Could not delete product.", error);
    fail("products", "database");
  }
  if (!data) fail("products", "not-found");

  succeed("products", "product-deleted");
}

export async function saveCategoryAction(formData: FormData) {
  const { supabase } = await getAdminClient("categories");
  const id = textField(formData, "id");
  const name = textField(formData, "name");
  const icon = textField(formData, "icon") || "▣";
  const sortOrderRaw = textField(formData, "sort_order");
  const sortOrder = sortOrderRaw ? Number(sortOrderRaw) : 0;

  if (
    name.length < 2 ||
    name.length > 60 ||
    icon.length > 8 ||
    !Number.isInteger(sortOrder)
  ) {
    fail("categories", "invalid-category");
  }

  const isActive = formData.get("is_active") === "on";
  if (id) {
    const { data, error } = await supabase
      .from("categories")
      .update({ name, icon, sort_order: sortOrder, is_active: isActive })
      .eq("id", id)
      .select("id")
      .maybeSingle()
      .returns<{ id: string }>();

    if (error) {
      console.error("Could not update category.", error);
      fail("categories", "database");
    }
    if (!data) fail("categories", "not-found");
    succeed("categories", "category-saved");
  }

  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const { error } = await supabase.from("categories").insert({
    id: slug || `category-${randomUUID().slice(0, 8)}`,
    name,
    icon,
    sort_order: sortOrder,
    is_active: isActive,
  });
  if (error) {
    console.error("Could not create category.", error);
    fail("categories", "database");
  }

  succeed("categories", "category-created");
}

export async function updateCustomerAction(formData: FormData) {
  const { supabase, profile } = await getAdminClient("customers");
  const id = textField(formData, "id");
  const fullName = textField(formData, "full_name");
  const role = textField(formData, "role");

  if (
    !id ||
    fullName.length < 2 ||
    fullName.length > 120 ||
    !["customer", "admin"].includes(role)
  ) {
    fail("customers", "invalid-customer");
  }
  if (profile.id === id && role !== "admin") {
    fail("customers", "self-role");
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, role })
    .eq("id", id)
    .select("id")
    .maybeSingle()
    .returns<{ id: string }>();

  if (error) {
    console.error("Could not update customer profile.", error);
    fail("customers", "database");
  }
  if (!data) fail("customers", "not-found");

  succeed("customers", "customer-saved");
}

export async function createOrderAction(formData: FormData) {
  const { supabase } = await getAdminClient("orders");
  const customerName = textField(formData, "customer_name");
  const customerEmail = textField(formData, "customer_email").toLowerCase();
  const itemsSummary = textField(formData, "items_summary");
  const subtotal = numberField(formData, "subtotal");
  const shippingFee = numberField(formData, "shipping_fee");
  const currency = textField(formData, "currency");

  if (
    customerName.length < 2 ||
    customerName.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
    customerEmail.length > 254 ||
    !itemsSummary ||
    itemsSummary.length > 5000 ||
    subtotal === null ||
    subtotal < 0 ||
    shippingFee === null ||
    shippingFee < 0 ||
    !["USD", "KHR"].includes(currency)
  ) {
    fail("orders", "invalid-order");
  }

  const { error } = await supabase.from("orders").insert({
    order_number: `CPB-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 5).toUpperCase()}`,
    customer_name: customerName,
    customer_email: customerEmail,
    customer_phone: textField(formData, "customer_phone"),
    shipping_address: textField(formData, "shipping_address"),
    items_summary: itemsSummary,
    status: "pending",
    currency,
    subtotal,
    shipping_fee: shippingFee,
    total: subtotal + shippingFee,
    notes: textField(formData, "notes"),
  });

  if (error) {
    console.error("Could not create manual order.", error);
    fail("orders", "database");
  }

  succeed("orders", "order-created");
}

export async function updateOrderStatusAction(formData: FormData) {
  const { supabase } = await getAdminClient("orders");
  const id = textField(formData, "id");
  const status = textField(formData, "status");
  const validStatuses = [
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ];

  if (!id || !validStatuses.includes(status)) fail("orders", "invalid-order");

  const { data, error } = await supabase
    .from("orders")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle()
    .returns<{ id: string }>();

  if (error) {
    console.error("Could not update order status.", error);
    fail("orders", "database");
  }
  if (!data) fail("orders", "not-found");

  succeed("orders", "order-saved");
}

export async function createPaymentAction(formData: FormData) {
  const { supabase } = await getAdminClient("payments");
  const orderId = textField(formData, "order_id");
  const provider = textField(formData, "provider");
  const amount = numberField(formData, "amount");
  const currency = textField(formData, "currency");
  const status = textField(formData, "status");

  if (
    !orderId ||
    provider.length < 2 ||
    provider.length > 60 ||
    textField(formData, "reference").length > 150 ||
    textField(formData, "notes").length > 1000 ||
    amount === null ||
    amount < 0 ||
    !["USD", "KHR"].includes(currency) ||
    !["pending", "paid", "failed", "refunded"].includes(status)
  ) {
    fail("payments", "invalid-payment");
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .maybeSingle()
    .returns<{ id: string }>();

  if (orderError) {
    console.error("Could not validate the payment order.", orderError);
    fail("payments", "database");
  }
  if (!order) fail("payments", "invalid-payment");

  const { error } = await supabase.from("payments").insert({
    order_id: orderId,
    provider,
    amount,
    currency,
    status,
    reference: textField(formData, "reference"),
    notes: textField(formData, "notes"),
  });

  if (error) {
    console.error("Could not create payment record.", error);
    fail("payments", "database");
  }

  succeed("payments", "payment-created");
}

export async function updatePaymentStatusAction(formData: FormData) {
  const { supabase } = await getAdminClient("payments");
  const id = textField(formData, "id");
  const status = textField(formData, "status");

  if (!id || !["pending", "paid", "failed", "refunded"].includes(status)) {
    fail("payments", "invalid-payment");
  }

  const { data, error } = await supabase
    .from("payments")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle()
    .returns<{ id: string }>();

  if (error) {
    console.error("Could not update payment status.", error);
    fail("payments", "database");
  }
  if (!data) fail("payments", "not-found");

  succeed("payments", "payment-saved");
}

export async function saveStoreSettingsAction(formData: FormData) {
  const { supabase } = await getAdminClient("settings");
  const storeName = textField(formData, "store_name");
  const supportEmail = textField(formData, "support_email");
  const supportPhone = textField(formData, "support_phone");
  const exchangeRate = numberField(formData, "exchange_rate_khr");
  const freeShippingThreshold = numberField(
    formData,
    "free_shipping_threshold_usd",
  );
  const deliveryFee = numberField(formData, "delivery_fee_usd");

  if (
    storeName.length < 2 ||
    storeName.length > 80 ||
    (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) ||
    supportEmail.length > 254 ||
    supportPhone.length > 40 ||
    exchangeRate === null ||
    exchangeRate <= 0 ||
    freeShippingThreshold === null ||
    freeShippingThreshold < 0 ||
    deliveryFee === null ||
    deliveryFee < 0
  ) {
    fail("settings", "invalid-settings");
  }

  const { error } = await supabase.from("store_settings").upsert(
    {
      id: "default",
      store_name: storeName,
      support_email: supportEmail,
      support_phone: supportPhone,
      exchange_rate_khr: exchangeRate,
      free_shipping_threshold_usd: freeShippingThreshold,
      delivery_fee_usd: deliveryFee,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    console.error("Could not save store settings.", error);
    fail("settings", "database");
  }

  succeed("settings", "settings-saved");
}
