import type {
  Product,
  ProductCategoryEntry,
  StoreSettings,
} from "@/lib/products";

export type AdminProduct = Product & {
  previous_price: number | null;
  badge: string | null;
  image_url: string | null;
  pin_url: string | null;
  is_active: boolean;
  created_at: string;
};

export type AdminCategory = ProductCategoryEntry & {
  is_active: boolean;
  created_at: string;
};

export type AdminCustomer = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: "customer" | "admin";
  created_at: string;
};

export type AdminOrder = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  items_summary: string;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  currency: "USD" | "KHR";
  subtotal: number;
  shipping_fee: number;
  total: number;
  notes: string;
  created_at: string;
};

export type AdminPayment = {
  id: string;
  order_id: string;
  provider: string;
  reference: string;
  status: "pending" | "paid" | "failed" | "refunded";
  currency: "USD" | "KHR";
  amount: number;
  notes: string;
  created_at: string;
};

export type AdminSettings = StoreSettings & {
  id: string;
};

export type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "customers"
  | "orders"
  | "payments"
  | "settings";
