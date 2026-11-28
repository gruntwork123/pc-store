import "server-only";

import { createClient } from "@supabase/supabase-js";
import {
  defaultProductCategories,
  defaultStoreSettings,
  products as sampleProducts,
  type Product,
  type ProductCategoryEntry,
  type StoreSettings,
} from "@/lib/products";
import { getSupabaseConfig } from "@/lib/supabase/env";

type ProductRow = {
  id: string;
  name: string;
  category: string;
  brand: string;
  description: string;
  price: number;
  previous_price: number | null;
  badge: string | null;
  image_url: string | null;
  pin_url: string | null;
  accent: string;
  stock: number;
  specs: Product["specs"] | null;
  is_active: boolean;
};
type CategoryRow = ProductCategoryEntry & { is_active: boolean };
type SettingsRow = StoreSettings & { id: string };

export async function getPublicCatalog() {
  const config = getSupabaseConfig();
  if (!config) {
    return {
      products: sampleProducts,
      categories: defaultProductCategories,
      settings: defaultStoreSettings,
    };
  }

  const supabase = createClient(config.url, config.publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const [categoryResult, settingsResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, icon, sort_order, is_active")
      .eq("is_active", true)
      .order("sort_order")
      .returns<CategoryRow[]>(),
    supabase
      .from("store_settings")
      .select(
        "id, store_name, support_email, support_phone, exchange_rate_khr, free_shipping_threshold_usd, delivery_fee_usd, catalog_initialized",
      )
      .eq("id", "default")
      .maybeSingle()
      .returns<SettingsRow>(),
  ]);

  if (categoryResult.error) {
    console.error("Could not load active store categories.", categoryResult.error);
    throw new Error("Could not load the store catalog categories.");
  }

  if (settingsResult.error) {
    console.error("Could not load store settings.", settingsResult.error);
    throw new Error("Could not load store settings.");
  }

  const categories = categoryResult.data ?? [];
  const settings = settingsResult.data
    ? {
        store_name: settingsResult.data.store_name,
        support_email: settingsResult.data.support_email,
        support_phone: settingsResult.data.support_phone,
        exchange_rate_khr: Number(settingsResult.data.exchange_rate_khr),
        free_shipping_threshold_usd: Number(
          settingsResult.data.free_shipping_threshold_usd,
        ),
        delivery_fee_usd: Number(settingsResult.data.delivery_fee_usd),
        catalog_initialized: settingsResult.data.catalog_initialized,
      }
    : defaultStoreSettings;

  if (!settings.catalog_initialized) {
    return {
      products: sampleProducts,
      categories: categories.length ? categories : defaultProductCategories,
      settings,
    };
  }

  if (categories.length === 0) {
    return { products: [], categories, settings };
  }

  const { data: productRows, error: productError } = await supabase
    .from("products")
    .select(
      "id, name, category, brand, description, price, previous_price, badge, image_url, pin_url, accent, stock, specs, is_active",
    )
    .eq("is_active", true)
    .in(
      "category",
      categories.map((category) => category.id),
    )
    .order("name")
    .returns<ProductRow[]>();

  if (productError) {
    console.error("Could not load active store products.", productError);
    throw new Error("Could not load the store products.");
  }

  return {
    products: (productRows ?? []).map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      brand: product.brand,
      description: product.description,
      price: Number(product.price),
      ...(product.previous_price !== null
        ? { previousPrice: Number(product.previous_price) }
        : {}),
      badge: product.badge ?? undefined,
      imageUrl: product.image_url ?? undefined,
      pinUrl: product.pin_url ?? undefined,
      accent: product.accent,
      stock: product.stock,
      specs: product.specs ?? {},
    })),
    categories,
    settings,
  };
}
