import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountLoading, AccountShell } from "@/components/account-shell";
import AdminDashboard from "@/components/admin-dashboard";
import { getCurrentProfile } from "@/lib/auth";
import {
  defaultStoreSettings,
} from "@/lib/products";
import type {
  AdminCategory,
  AdminCustomer,
  AdminOrder,
  AdminPayment,
  AdminProduct,
  AdminSettings,
  AdminTab,
} from "@/lib/admin-data";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const adminTabs: AdminTab[] = [
  "overview",
  "products",
  "categories",
  "customers",
  "orders",
  "payments",
  "settings",
];

function isAdminTab(value: string | string[] | undefined): value is AdminTab {
  return typeof value === "string" && adminTabs.some((tab) => tab === value);
}

export default function AdminPage({
  searchParams,
}: PageProps<"/admin">) {
  return (
    <AccountShell>
      <Suspense fallback={<AccountLoading title="Admin dashboard" />}>
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}

async function AdminContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin">["searchParams"];
}) {
  const params = await searchParams;
  const tab = isAdminTab(params.tab) ? params.tab : "overview";

  if (!isSupabaseConfigured()) {
    return (
      <section className="account-card">
        <p className="account-eyebrow">ADMINISTRATION</p>
        <h1>Set up your admin panel</h1>
        <p className="account-description">
          Configure Supabase, run the updated schema, and sign in with an
          administrator account to manage the store.
        </p>
        <Link href="/login" className="account-submit account-submit-link">
          Go to sign in
        </Link>
      </section>
    );
  }

  const profileResult = await getCurrentProfile();
  if (profileResult.state === "signed-out") {
    redirect("/login");
  }
  if (profileResult.state === "error") {
    return (
      <section className="account-card">
        <p className="account-eyebrow">ADMINISTRATION</p>
        <h1>Dashboard unavailable</h1>
        <p className="account-message account-message-error" role="alert">
          We could not verify your account. Check the Supabase schema and try
          signing in again.
        </p>
      </section>
    );
  }
  if (profileResult.profile.role !== "admin") {
    redirect("/account");
  }

  const supabase = await createSupabaseServerClient();
  const [
    productsResult,
    categoriesResult,
    customersResult,
    ordersResult,
    paymentsResult,
    settingsResult,
  ] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, category, brand, description, price, previous_price, badge, image_url, pin_url, accent, stock, specs, is_active, created_at",
      )
      .order("name")
      .limit(250)
      .returns<AdminProduct[]>(),
    supabase
      .from("categories")
      .select("id, name, icon, sort_order, is_active, created_at")
      .order("sort_order")
      .returns<AdminCategory[]>(),
    supabase
      .from("profiles")
      .select("id, email, full_name, role, created_at")
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<AdminCustomer[]>(),
    supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, customer_phone, shipping_address, items_summary, status, currency, subtotal, shipping_fee, total, notes, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<AdminOrder[]>(),
    supabase
      .from("payments")
      .select(
        "id, order_id, provider, reference, status, currency, amount, notes, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<AdminPayment[]>(),
    supabase
      .from("store_settings")
      .select(
        "id, store_name, support_email, support_phone, exchange_rate_khr, free_shipping_threshold_usd, delivery_fee_usd, catalog_initialized",
      )
      .eq("id", "default")
      .maybeSingle()
      .returns<AdminSettings>(),
  ]);

  const queryErrors = [
    productsResult.error,
    categoriesResult.error,
    customersResult.error,
    ordersResult.error,
    paymentsResult.error,
    settingsResult.error,
  ];

  if (queryErrors.some(Boolean)) {
    queryErrors.forEach((error) => {
      if (error) console.error("Could not load admin panel data.", error);
    });
    return (
      <section className="account-card">
        <p className="account-eyebrow">ADMINISTRATION</p>
        <h1>Could not load store data</h1>
        <p className="account-message account-message-error" role="alert">
          Run the latest <code>supabase/schema.sql</code> in your Supabase SQL
          Editor, then refresh this page.
        </p>
      </section>
    );
  }

  const settings: AdminSettings = settingsResult.data
    ? {
        ...settingsResult.data,
        exchange_rate_khr: Number(settingsResult.data.exchange_rate_khr),
        free_shipping_threshold_usd: Number(
          settingsResult.data.free_shipping_threshold_usd,
        ),
        delivery_fee_usd: Number(settingsResult.data.delivery_fee_usd),
      }
    : {
        id: "default",
        ...defaultStoreSettings,
      };

  return (
    <AdminDashboard
      activeTab={tab}
      profile={profileResult.profile}
      products={productsResult.data ?? []}
      categories={categoriesResult.data ?? []}
      customers={customersResult.data ?? []}
      orders={ordersResult.data ?? []}
      payments={paymentsResult.data ?? []}
      settings={settings}
      notice={typeof params.notice === "string" ? params.notice : undefined}
      error={typeof params.error === "string" ? params.error : undefined}
    />
  );
}
