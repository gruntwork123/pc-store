import type { ReactNode } from "react";
import Link from "next/link";
import {
  createOrderAction,
  createPaymentAction,
  deleteProductAction,
  importSampleCatalogAction,
  saveCategoryAction,
  saveProductAction,
  saveStoreSettingsAction,
  updateCustomerAction,
  updateOrderStatusAction,
  updatePaymentStatusAction,
} from "@/app/admin/actions";
import { signOutAction } from "@/app/auth/actions";
import type { AccountProfile } from "@/lib/auth";
import type {
  AdminCategory,
  AdminCustomer,
  AdminOrder,
  AdminPayment,
  AdminProduct,
  AdminSettings,
  AdminTab,
} from "@/lib/admin-data";

type Props = {
  activeTab: AdminTab;
  profile: AccountProfile;
  products: AdminProduct[];
  categories: AdminCategory[];
  customers: AdminCustomer[];
  orders: AdminOrder[];
  payments: AdminPayment[];
  settings: AdminSettings;
  notice?: string;
  error?: string;
};

const navigation: { id: AdminTab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "products", label: "Products", icon: "▣" },
  { id: "categories", label: "Categories", icon: "▦" },
  { id: "customers", label: "Customers", icon: "♙" },
  { id: "orders", label: "Orders", icon: "▤" },
  { id: "payments", label: "Payments", icon: "◇" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

const titles: Record<AdminTab, { title: string; description: string }> = {
  overview: {
    title: "Store overview",
    description: "A quick look at your catalog, customers, orders, and payment records.",
  },
  products: {
    title: "Products",
    description: "Add, edit, publish, and update stock for items in your catalog.",
  },
  categories: {
    title: "Categories",
    description: "Organize product filters and control which categories appear in the storefront.",
  },
  customers: {
    title: "Customers",
    description: "Review customer profiles and manage their account roles.",
  },
  orders: {
    title: "Orders",
    description: "Record manually received orders and update their fulfilment status.",
  },
  payments: {
    title: "Payment records",
    description: "Record payments manually; live payment processing is not connected.",
  },
  settings: {
    title: "Store settings",
    description: "Update storefront branding, support contacts, exchange rate, and delivery estimates.",
  },
};

const noticeMessages: Record<string, string> = {
  "catalog-imported": "Missing starter products and categories were imported without overwriting existing edits.",
  "product-created": "Product created.",
  "product-saved": "Product changes saved.",
  "product-deleted": "Product deleted.",
  "category-created": "Category created.",
  "category-saved": "Category changes saved.",
  "customer-saved": "Customer profile updated.",
  "order-created": "Manual order recorded.",
  "order-saved": "Order status updated.",
  "payment-created": "Payment record created.",
  "payment-saved": "Payment status updated.",
  "settings-saved": "Store settings saved.",
};

const errorMessages: Record<string, string> = {
  setup: "Supabase is not configured. Complete the setup steps in the README.",
  profile: "We could not verify your admin profile. Check the Supabase schema.",
  database: "The change could not be saved. Check the server logs and database schema.",
  "invalid-product": "Check the product fields, price, stock, URLs, and JSON specs.",
  "invalid-category": "Enter a valid category name, icon, and whole-number sort order.",
  "invalid-customer": "Enter a customer name and select a valid role.",
  "self-role": "You cannot remove your own administrator role.",
  "invalid-order": "Check the customer details, items, subtotal, shipping fee, and currency.",
  "invalid-payment": "Choose a valid order, provider, amount, status, and currency.",
  "invalid-settings": "Check the store name, support email, exchange rate, and delivery amounts.",
  "not-found": "That record no longer exists. Refresh the page and try again.",
};

function formatMoney(amount: number, currency: string) {
  if (currency === "KHR") {
    return `${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(amount)} ៛`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Notice({ children, error = false }: { children: string; error?: boolean }) {
  return (
    <p
      className={`admin-notice${error ? " admin-notice-error" : ""}`}
      role={error ? "alert" : "status"}
    >
      {children}
    </p>
  );
}

function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="admin-section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function ProductForm({
  product,
  categories,
}: {
  product?: AdminProduct;
  categories: AdminCategory[];
}) {
  return (
    <>
      <form action={saveProductAction} className="admin-form-grid">
        {product && <input type="hidden" name="id" value={product.id} />}
        <label>
          Product name
          <input name="name" defaultValue={product?.name} minLength={2} required />
        </label>
        <label>
          Category
          <select name="category" defaultValue={product?.category ?? categories[0]?.id} required>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}{category.is_active ? "" : " (hidden)"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Brand
          <input name="brand" defaultValue={product?.brand} required />
        </label>
        <label>
          Price (USD)
          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            defaultValue={product?.price}
            required
          />
        </label>
        <label>
          Previous price (optional)
          <input
            name="previous_price"
            type="number"
            min="0"
            step="0.01"
            defaultValue={product?.previous_price ?? ""}
          />
        </label>
        <label>
          Stock quantity
          <input
            name="stock"
            type="number"
            min="0"
            step="1"
            defaultValue={product?.stock ?? 0}
            required
          />
        </label>
        <label className="admin-form-wide">
          Description
          <input name="description" defaultValue={product?.description} />
        </label>
        <label>
          Badge (optional)
          <input name="badge" defaultValue={product?.badge ?? ""} />
        </label>
        <label>
          Artwork accent
          <input name="accent" defaultValue={product?.accent ?? "slate"} required />
        </label>
        <label className="admin-form-wide">
          Image URL (optional)
          <input name="image_url" type="url" defaultValue={product?.image_url ?? product?.imageUrl ?? ""} />
        </label>
        <label className="admin-form-wide">
          Image source URL (optional)
          <input name="pin_url" type="url" defaultValue={product?.pin_url ?? product?.pinUrl ?? ""} />
        </label>
        <label className="admin-form-wide">
          Builder compatibility specs (JSON)
          <textarea
            name="specs"
            rows={4}
            defaultValue={JSON.stringify(product?.specs ?? {}, null, 2)}
            spellCheck={false}
            required
          />
        </label>
        <label className="admin-checkbox admin-form-wide">
          <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} />
          Visible in the storefront
        </label>
        <div className="admin-form-actions admin-form-wide">
          <button className="admin-button admin-button-primary" type="submit">
            {product ? "Save product" : "Create product"}
          </button>
        </div>
      </form>
      {product && (
        <form action={deleteProductAction} className="admin-delete-form">
          <input type="hidden" name="id" value={product.id} />
          <button className="admin-button admin-button-danger" type="submit">
            Delete product
          </button>
        </form>
      )}
    </>
  );
}

function Overview({
  products,
  categories,
  customers,
  orders,
  payments,
}: Pick<Props, "products" | "categories" | "customers" | "orders" | "payments">) {
  const pendingOrders = orders.filter(
    (order) => order.status === "pending" || order.status === "processing",
  ).length;
  const pendingPayments = payments.filter(
    (payment) => payment.status === "pending",
  ).length;

  return (
    <>
      <div className="admin-metrics">
        <Metric label="Products" value={products.length} detail="Loaded from catalog" />
        <Metric label="Categories" value={categories.filter((item) => item.is_active).length} detail="Visible in the store" />
        <Metric label="Customers" value={customers.length} detail="Latest 100 profiles" />
        <Metric label="Open orders" value={pendingOrders} detail={`${pendingPayments} pending payment records`} />
      </div>
      <section className="admin-panel">
        <SectionHeading
          title="Recent orders"
          description="Manually recorded orders and their current status."
          action={<Link className="admin-text-link" href="/admin?tab=orders">View orders →</Link>}
        />
        {orders.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th>Total</th></tr></thead>
              <tbody>
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id}>
                    <td>{order.order_number}</td>
                    <td>{order.customer_name}</td>
                    <td>{formatDate(order.created_at)}</td>
                    <td><span className={`admin-status status-${order.status}`}>{order.status}</span></td>
                    <td>{formatMoney(order.total, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState text="No orders yet. You can record a phone or in-store order from the Orders section." />
        )}
      </section>
    </>
  );
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="admin-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="admin-empty">{text}</p>;
}

function ProductsPanel({
  products,
  categories,
  catalogInitialized,
}: {
  products: AdminProduct[];
  categories: AdminCategory[];
  catalogInitialized: boolean;
}) {
  return (
    <>
      {!catalogInitialized && (
        <Notice>
          The storefront is using its sample catalog. Import it once to begin
          managing all existing products in Supabase.
        </Notice>
      )}
      <section className="admin-panel">
        <SectionHeading
          title="Catalog"
          description={`${products.length} products loaded. Import adds only missing starter items and will not overwrite edits.`}
          action={
            <form action={importSampleCatalogAction}>
              <button className="admin-button" type="submit">Import sample catalog</button>
            </form>
          }
        />
        <details className="admin-disclosure">
          <summary>Add a product</summary>
          <ProductForm categories={categories} />
        </details>
        {products.length ? (
          <div className="admin-record-list">
            {products.map((product) => (
              <details className="admin-record" key={product.id}>
                <summary>
                  <span className="admin-record-main">
                    <strong>{product.name}</strong>
                    <small>{product.brand} · {product.category} · {formatMoney(Number(product.price), "USD")}</small>
                  </span>
                  <span className={`admin-status ${product.is_active ? "status-active" : "status-hidden"}`}>
                    {product.is_active ? "Visible" : "Hidden"}
                  </span>
                </summary>
                <ProductForm product={product} categories={categories} />
              </details>
            ))}
          </div>
        ) : (
          <EmptyState text="No database products yet. Import the sample catalog or create a product above." />
        )}
      </section>
    </>
  );
}

function CategoriesPanel({ categories }: { categories: AdminCategory[] }) {
  return (
    <section className="admin-panel">
      <SectionHeading
        title="Product categories"
        description="Hidden categories are removed from storefront filters; their products are hidden too. Categories with products cannot be deleted."
      />
      <details className="admin-disclosure">
        <summary>Add a category</summary>
        <form action={saveCategoryAction} className="admin-form-grid">
          <label>
            Category name
            <input name="name" minLength={2} required />
          </label>
          <label>
            Icon
            <input name="icon" defaultValue="▣" maxLength={8} />
          </label>
          <label>
            Sort order
            <input name="sort_order" type="number" step="1" defaultValue={categories.length + 1} />
          </label>
          <label className="admin-checkbox">
            <input type="checkbox" name="is_active" defaultChecked />
            Visible in the storefront
          </label>
          <div className="admin-form-actions admin-form-wide">
            <button className="admin-button admin-button-primary" type="submit">Create category</button>
          </div>
        </form>
      </details>
      <div className="admin-record-list">
        {categories.map((category) => (
          <details className="admin-record" key={category.id}>
            <summary>
              <span className="admin-record-main">
                <strong>{category.icon} {category.name}</strong>
                <small>{category.id}</small>
              </span>
              <span className={`admin-status ${category.is_active ? "status-active" : "status-hidden"}`}>
                {category.is_active ? "Visible" : "Hidden"}
              </span>
            </summary>
            <form action={saveCategoryAction} className="admin-form-grid">
              <input type="hidden" name="id" value={category.id} />
              <label>
                Category name
                <input name="name" defaultValue={category.name} minLength={2} required />
              </label>
              <label>
                Icon
                <input name="icon" defaultValue={category.icon} maxLength={8} />
              </label>
              <label>
                Sort order
                <input name="sort_order" type="number" step="1" defaultValue={category.sort_order} />
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" name="is_active" defaultChecked={category.is_active} />
                Visible in the storefront
              </label>
              <div className="admin-form-actions admin-form-wide">
                <button className="admin-button admin-button-primary" type="submit">Save category</button>
              </div>
            </form>
          </details>
        ))}
      </div>
    </section>
  );
}

function CustomersPanel({ customers }: { customers: AdminCustomer[] }) {
  return (
    <section className="admin-panel">
      <SectionHeading
        title="Customer directory"
        description={`Showing the latest ${customers.length} profiles. Role changes are restricted to administrators.`}
      />
      {customers.length ? (
        <div className="admin-record-list">
          {customers.map((customer) => (
            <details className="admin-record" key={customer.id}>
              <summary>
                <span className="admin-record-main">
                  <strong>{customer.full_name || "Unnamed customer"}</strong>
                  <small>{customer.email || customer.id} · Joined {formatDate(customer.created_at)}</small>
                </span>
                <span className={`admin-status ${customer.role === "admin" ? "status-processing" : "status-active"}`}>
                  {customer.role}
                </span>
              </summary>
              <form action={updateCustomerAction} className="admin-form-grid">
                <input type="hidden" name="id" value={customer.id} />
                <label>
                  Full name
                  <input name="full_name" defaultValue={customer.full_name ?? ""} minLength={2} required />
                </label>
                <label>
                  Account role
                  <select name="role" defaultValue={customer.role}>
                    <option value="customer">Customer</option>
                    <option value="admin">Administrator</option>
                  </select>
                </label>
                <div className="admin-form-actions admin-form-wide">
                  <button className="admin-button admin-button-primary" type="submit">Save customer</button>
                </div>
              </form>
            </details>
          ))}
        </div>
      ) : (
        <EmptyState text="No registered customers yet." />
      )}
    </section>
  );
}

function OrdersPanel({ orders }: { orders: AdminOrder[] }) {
  return (
    <>
      <section className="admin-panel">
        <SectionHeading
          title="Record an order"
          description="Use this for phone or in-store orders. Online checkout is not connected yet."
        />
        <details className="admin-disclosure">
          <summary>Create manual order</summary>
          <form action={createOrderAction} className="admin-form-grid">
            <label>
              Customer name
              <input name="customer_name" minLength={2} required />
            </label>
            <label>
              Customer email
              <input name="customer_email" type="email" required />
            </label>
            <label>
              Phone
              <input name="customer_phone" type="tel" />
            </label>
            <label>
              Currency
              <select name="currency" defaultValue="USD">
                <option value="USD">USD</option>
                <option value="KHR">KHR</option>
              </select>
            </label>
            <label className="admin-form-wide">
              Items or services
              <textarea name="items_summary" rows={2} required />
            </label>
            <label>
              Subtotal
              <input name="subtotal" type="number" min="0" step="0.01" required />
            </label>
            <label>
              Shipping fee
              <input name="shipping_fee" type="number" min="0" step="0.01" defaultValue="0" required />
            </label>
            <label className="admin-form-wide">
              Shipping address
              <textarea name="shipping_address" rows={2} />
            </label>
            <label className="admin-form-wide">
              Internal notes
              <textarea name="notes" rows={2} />
            </label>
            <div className="admin-form-actions admin-form-wide">
              <button className="admin-button admin-button-primary" type="submit">Create order</button>
            </div>
          </form>
        </details>
      </section>
      <section className="admin-panel">
        <SectionHeading title="Order history" description="Latest 100 orders." />
        {orders.length ? (
          <div className="admin-record-list">
            {orders.map((order) => (
              <details className="admin-record" key={order.id}>
                <summary>
                  <span className="admin-record-main">
                    <strong>{order.order_number} · {order.customer_name}</strong>
                    <small>{formatDate(order.created_at)} · {formatMoney(order.total, order.currency)}</small>
                  </span>
                  <span className={`admin-status status-${order.status}`}>{order.status}</span>
                </summary>
                <div className="admin-record-details">
                  <p><b>Email:</b> {order.customer_email}</p>
                  <p><b>Phone:</b> {order.customer_phone || "—"}</p>
                  <p><b>Items:</b> {order.items_summary}</p>
                  <p><b>Address:</b> {order.shipping_address || "—"}</p>
                  {order.notes && <p><b>Notes:</b> {order.notes}</p>}
                </div>
                <form action={updateOrderStatusAction} className="admin-inline-form">
                  <input type="hidden" name="id" value={order.id} />
                  <label>
                    Fulfilment status
                    <select name="status" defaultValue={order.status}>
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </label>
                  <button className="admin-button" type="submit">Update status</button>
                </form>
              </details>
            ))}
          </div>
        ) : (
          <EmptyState text="No orders yet. Create a manual order above to begin tracking fulfilment." />
        )}
      </section>
    </>
  );
}

function PaymentsPanel({
  orders,
  payments,
}: Pick<Props, "orders" | "payments">) {
  return (
    <>
      <section className="admin-panel">
        <SectionHeading
          title="Add payment record"
          description="Record cash, bank transfer, KHQR, or other payments. Never enter card numbers or payment secrets here."
        />
        {orders.length ? (
          <details className="admin-disclosure">
            <summary>Record a payment</summary>
            <form action={createPaymentAction} className="admin-form-grid">
              <label className="admin-form-wide">
                Order
                <select name="order_id" required defaultValue="">
                  <option value="" disabled>Select an order</option>
                  {orders.map((order) => (
                    <option key={order.id} value={order.id}>
                      {order.order_number} · {order.customer_name} · {formatMoney(order.total, order.currency)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Method / provider
                <input name="provider" placeholder="Cash, bank transfer, KHQR..." minLength={2} required />
              </label>
              <label>
                Amount
                <input name="amount" type="number" min="0" step="0.01" required />
              </label>
              <label>
                Currency
                <select name="currency" defaultValue="USD">
                  <option value="USD">USD</option>
                  <option value="KHR">KHR</option>
                </select>
              </label>
              <label>
                Status
                <select name="status" defaultValue="pending">
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </label>
              <label className="admin-form-wide">
                Reference (optional)
                <input name="reference" />
              </label>
              <label className="admin-form-wide">
                Notes
                <textarea name="notes" rows={2} />
              </label>
              <div className="admin-form-actions admin-form-wide">
                <button className="admin-button admin-button-primary" type="submit">Save payment record</button>
              </div>
            </form>
          </details>
        ) : (
          <EmptyState text="Create an order before adding a payment record." />
        )}
      </section>
      <section className="admin-panel">
        <SectionHeading title="Payment history" description="Latest 100 manually managed payment records." />
        {payments.length ? (
          <div className="admin-record-list">
            {payments.map((payment) => {
              const order = orders.find((item) => item.id === payment.order_id);
              return (
                <details className="admin-record" key={payment.id}>
                  <summary>
                    <span className="admin-record-main">
                      <strong>{payment.provider} · {order?.order_number ?? "Order unavailable"}</strong>
                      <small>{formatDate(payment.created_at)} · {formatMoney(payment.amount, payment.currency)}</small>
                    </span>
                    <span className={`admin-status status-${payment.status}`}>{payment.status}</span>
                  </summary>
                  <div className="admin-record-details">
                    <p><b>Reference:</b> {payment.reference || "—"}</p>
                    {payment.notes && <p><b>Notes:</b> {payment.notes}</p>}
                  </div>
                  <form action={updatePaymentStatusAction} className="admin-inline-form">
                    <input type="hidden" name="id" value={payment.id} />
                    <label>
                      Payment status
                      <select name="status" defaultValue={payment.status}>
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="failed">Failed</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </label>
                    <button className="admin-button" type="submit">Update status</button>
                  </form>
                </details>
              );
            })}
          </div>
        ) : (
          <EmptyState text="No payment records yet." />
        )}
      </section>
    </>
  );
}

function SettingsPanel({ settings }: { settings: AdminSettings }) {
  return (
    <section className="admin-panel">
      <SectionHeading
        title="Store settings"
        description="These public store details contain no payment credentials or other secrets."
      />
      <form action={saveStoreSettingsAction} className="admin-form-grid">
        <label>
          Brand name shown in header
          <input name="store_name" defaultValue={settings.store_name} minLength={2} required />
        </label>
        <label>
          Support email
          <input name="support_email" type="email" defaultValue={settings.support_email} />
        </label>
        <label>
          Support phone
          <input name="support_phone" type="tel" defaultValue={settings.support_phone} />
        </label>
        <label>
          KHR per USD
          <input
            name="exchange_rate_khr"
            type="number"
            min="1"
            step="0.01"
            defaultValue={settings.exchange_rate_khr}
            required
          />
        </label>
        <label>
          Free delivery threshold (USD; 0 means all orders)
          <input
            name="free_shipping_threshold_usd"
            type="number"
            min="0"
            step="0.01"
            defaultValue={settings.free_shipping_threshold_usd}
            required
          />
        </label>
        <label>
          Delivery fee below threshold (USD)
          <input
            name="delivery_fee_usd"
            type="number"
            min="0"
            step="0.01"
            defaultValue={settings.delivery_fee_usd}
            required
          />
        </label>
        <div className="admin-form-actions admin-form-wide">
          <button className="admin-button admin-button-primary" type="submit">Save settings</button>
        </div>
      </form>
      <p className="admin-footnote">
        Changes to exchange rate, delivery estimates, and brand name are reflected
        in the storefront and PC builder. Settings never contain secret keys.
      </p>
    </section>
  );
}

export default function AdminDashboard({
  activeTab,
  profile,
  products,
  categories,
  customers,
  orders,
  payments,
  settings,
  notice,
  error,
}: Props) {
  const page = titles[activeTab];
  const description = notice ? noticeMessages[notice] : undefined;
  const failure = error ? errorMessages[error] : undefined;

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <p className="admin-sidebar-label">STORE MANAGEMENT</p>
        <nav aria-label="Admin sections">
          {navigation.map((item) => (
            <Link
              key={item.id}
              href={`/admin?tab=${item.id}`}
              className={`admin-nav-link${activeTab === item.id ? " active" : ""}`}
              aria-current={activeTab === item.id ? "page" : undefined}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
              {item.id === "orders" && orders.length > 0 && (
                <small>{orders.filter((order) => order.status === "pending").length}</small>
              )}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-note">
          <span>Signed in as</span>
          <strong>{profile.email ?? "Administrator"}</strong>
          <form action={signOutAction}>
            <button type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-page-heading">
          <div>
            <p className="account-eyebrow">CAMBO PC BUILD · ADMIN</p>
            <h1>{page.title}</h1>
            <p>{page.description}</p>
          </div>
          <Link className="admin-button" href="/">View storefront</Link>
        </header>
        {description && <Notice>{description}</Notice>}
        {failure && <Notice error>{failure}</Notice>}
        {error && !failure && <Notice error>Something went wrong. Please try again.</Notice>}
        <div className="admin-content">
          {activeTab === "overview" && (
            <Overview
              products={products}
              categories={categories}
              customers={customers}
              orders={orders}
              payments={payments}
            />
          )}
          {activeTab === "products" && (
            <ProductsPanel
              products={products}
              categories={categories}
              catalogInitialized={settings.catalog_initialized}
            />
          )}
          {activeTab === "categories" && <CategoriesPanel categories={categories} />}
          {activeTab === "customers" && <CustomersPanel customers={customers} />}
          {activeTab === "orders" && <OrdersPanel orders={orders} />}
          {activeTab === "payments" && (
            <PaymentsPanel orders={orders} payments={payments} />
          )}
          {activeTab === "settings" && <SettingsPanel settings={settings} />}
        </div>
      </div>
    </div>
  );
}
