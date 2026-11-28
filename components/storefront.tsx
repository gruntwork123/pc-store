"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { type CartLine, readCart, writeCart } from "@/lib/cart";
import {
  defaultProductCategories,
  defaultStoreSettings,
  formatKhr,
  formatUsd,
  products,
  type Product,
  type ProductCategoryEntry,
  type ProductCategory,
} from "@/lib/products";

type StorefrontProps = {
  catalog?: Product[];
  categoryOptions?: ProductCategoryEntry[];
  exchangeRate?: number;
  freeShippingThreshold?: number;
  deliveryFee?: number;
  storeName?: string;
  supportEmail?: string;
  supportPhone?: string;
};

function ProductArtwork({ product, large = false }: { product: Product; large?: boolean }) {
  return (
    <div className={`product-art art-${product.accent}${large ? " art-large" : ""}`}>
      {product.imageUrl && product.pinUrl ? (
        <a
          className="product-image-link"
          href={product.pinUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`View ${product.name} image source on Pinterest`}
        >
          <Image
            src={product.imageUrl}
            alt={`${product.name} product`}
            fill
            sizes="(max-width: 700px) 50vw, (max-width: 980px) 33vw, 25vw"
            className="product-photo"
            unoptimized
          />
          <span className="image-source">PINTEREST ↗</span>
        </a>
      ) : (
        <>
          <span className="art-glow" />
          {product.category === "GPU" ? (
            <div className="gpu-shape">
              <span className="gpu-fan fan-one" />
              <span className="gpu-fan fan-two" />
              <span className="gpu-mark">
                {product.name.toLowerCase().includes("radeon") ? "RADEON" : "GEFORCE RTX"}
              </span>
              <span className="gpu-edge" />
            </div>
          ) : product.category === "CPU" ? (
            <div className="chip-shape">
              <span className="chip-core">RYZEN<br />7</span>
              <span className="chip-corner" />
            </div>
          ) : product.category === "Laptop" ? (
            <div className="laptop-shape">
              <span className="laptop-screen">CAMBO<br /><b>PC BUILD</b></span>
              <span className="laptop-base" />
            </div>
          ) : product.category === "Monitor" ? (
            <div className="monitor-shape">
              <span className="monitor-screen" />
              <span className="monitor-stand" />
              <span className="monitor-foot" />
            </div>
          ) : product.category === "Motherboard" ? (
            <div className="board-shape">
              <span className="board-chip" />
              <span className="board-slot" />
              <span className="board-slot second" />
            </div>
          ) : product.category === "Memory" ? (
            <div className="memory-shape">
              <span /><span />
            </div>
          ) : product.category === "Case" ? (
            <div className="case-shape">
              <span className="case-glass" />
              <span className="case-fan" />
              <span className="case-base" />
            </div>
          ) : (
            <div className="psu-shape"><span>850W<br />GOLD</span></div>
          )}
        </>
      )}
    </div>
  );
}

export default function Storefront({
  catalog = products,
  categoryOptions = defaultProductCategories,
  exchangeRate = defaultStoreSettings.exchange_rate_khr,
  freeShippingThreshold = defaultStoreSettings.free_shipping_threshold_usd,
  deliveryFee = defaultStoreSettings.delivery_fee_usd,
  storeName = defaultStoreSettings.store_name,
  supportEmail = defaultStoreSettings.support_email,
  supportPhone = defaultStoreSettings.support_phone,
}: StorefrontProps = {}) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory | "All">("All");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(24);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [cartNotice, setCartNotice] = useState(false);
  const noticeTimer = useRef<number | null>(null);

  const categories = [
    { label: "All gear", key: "All" as const, icon: "✳" },
    ...categoryOptions.map((category) => ({
      label: category.name,
      key: category.id,
      icon: category.icon,
    })),
  ];

  useEffect(() => {
    const syncCart = () => setCart(readCart());
    syncCart();
    window.addEventListener("nexus-cart-updated", syncCart);
    return () => window.removeEventListener("nexus-cart-updated", syncCart);
  }, []);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("store-search")?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  useEffect(
    () => () => {
      if (noticeTimer.current !== null) {
        window.clearTimeout(noticeTimer.current);
      }
    },
    [],
  );

  function showNotice(message: string, showCartAction = false) {
    setNotice(message);
    setCartNotice(showCartAction);
    if (noticeTimer.current !== null) {
      window.clearTimeout(noticeTimer.current);
    }
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
      setCartNotice(false);
      noticeTimer.current = null;
    }, 2600);
  }

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return catalog.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const matchesSearch =
        !term ||
        `${product.name} ${product.brand} ${product.description}`
          .toLowerCase()
          .includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, catalog, search]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  function addToCart(product: Product) {
    if (product.stock <= 0) {
      showNotice("This product is currently out of stock.");
      return;
    }

    const existing = cart.find((line) => line.id === product.id);
    const nextCart = existing
      ? cart.map((line) =>
          line.id === product.id
            ? { ...line, quantity: line.quantity + 1 }
            : line,
        )
      : [
          ...cart,
          {
            id: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            quantity: 1,
            accent: product.accent,
          },
        ];
    setCart(nextCart);
    writeCart(nextCart);
    showNotice(`${product.name} added to your cart`, true);
  }

  function updateQuantity(id: string, delta: number) {
    const nextCart = cart
      .map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + delta } : item,
      )
      .filter((item) => item.quantity > 0);
    setCart(nextCart);
    writeCart(nextCart);
  }

  function clearCart() {
    setCart([]);
    writeCart([]);
  }

  return (
    <main>
      <div className="announcement">
        <span className="announcement-dot" />
        Phnom Penh delivery available today
        <span className="announcement-separator">·</span>
        {freeShippingThreshold === 0
          ? "Free delivery on all orders"
          : `Free delivery on orders over ${formatUsd(freeShippingThreshold)}`}
        <span className="announcement-right">USD · KHR ៛</span>
      </div>

      <header className="site-header">
        <Link href="/" className="brand-lockup" aria-label="Cambo PC Build home">
          <span className="brand-icon">C</span>
          <span className="brand-word">{storeName}<span>PC BUILD</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#shop">Shop all</a>
          <a href="#shop">Components</a>
          <a href="#shop">Laptops</a>
          <Link href="/pc-builder">PC builder <span className="nav-new">NEW</span></Link>
        </nav>
        <label className="search-box">
          <span aria-hidden="true">⌕</span>
          <input
            id="store-search"
            aria-label="Search products"
            placeholder="Search products..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(24);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
              }
            }}
          />
          <kbd>⌘ K</kbd>
        </label>
        <div className="header-actions">
          <Link
            href="/account"
            className="icon-button account-link"
            aria-label="Sign in or manage your account"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
            <span>Account</span>
          </Link>
          <button className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${cartCount} items`}>
            <span className="cart-glyph">▱</span>
            <span>Cart</span>
            <b key={cartCount} className="cart-count-pop">{cartCount}</b>
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span /> BUILT FOR WHAT&apos;S NEXT</div>
          <h1>Power your<br /><span>next level.</span></h1>
          <p>High-performance PCs, carefully selected components, and expert support — all in one place.</p>
          <div className="hero-buttons">
            <Link href="/pc-builder" className="button button-primary">Build your PC <span>↗</span></Link>
            <a href="#shop" className="button button-ghost">Explore the store <span>↓</span></a>
          </div>
          <div className="hero-proof">
            <div className="avatar-stack"><span>M</span><span>S</span><span>K</span></div>
            <div><b>Built for Cambodia</b><small>Local support · Trusted parts</small></div>
            <span className="proof-star">★★★★★</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-badge"><span>01</span> THE CAMBO<br />PERFORMANCE SERIES</div>
          <div className="hero-tower">
            <div className="tower-glass">
              <span className="tower-fan tower-fan-top" />
              <span className="tower-fan tower-fan-bottom" />
              <span className="tower-gpu" />
              <span className="tower-light" />
            </div>
            <div className="tower-side" />
            <div className="tower-foot" />
          </div>
          <div className="visual-caption"><span className="live-dot" /> DESIGNED TO PERFORM <span>✦</span></div>
          <div className="hero-chip"><span>FROM</span><b>$899</b><small>3,685,900 ៛</small></div>
        </div>
        <div className="hero-index"><span>01</span> / 03 <i /></div>
      </section>

      <section className="trust-strip" aria-label="Store benefits">
        <div><span className="trust-icon">◈</span><span><b>Genuine components</b><small>Official local warranty</small></span></div>
        <div><span className="trust-icon">⌁</span><span><b>Fast local delivery</b><small>Phnom Penh & provinces</small></span></div>
        <div><span className="trust-icon">✳</span><span><b>Expert help, always</b><small>Real people, real advice</small></span></div>
        <div><span className="trust-icon">↗</span><span><b>Pay your way</b><small>ABA · KHQR · Wing · COD</small></span></div>
      </section>

      <section className="shop-section" id="shop">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THE GOOD STUFF</div>
            <h2>Find your next upgrade.</h2>
          </div>
          <a href="#shop" className="text-link">View all products <span>↗</span></a>
        </div>
        <div className="shop-toolbar">
          <div className="category-tabs" role="tablist" aria-label="Product categories">
            {categories.map((category) => (
              <button
                key={category.key}
                className={activeCategory === category.key ? "category-tab active" : "category-tab"}
                onClick={() => {
                  setActiveCategory(category.key);
                  setVisibleCount(24);
                }}
                role="tab"
                aria-selected={activeCategory === category.key}
              >
                <span>{category.icon}</span>{category.label}
              </button>
            ))}
          </div>
          <span className="result-count">{filteredProducts.length} products</span>
        </div>
        {filteredProducts.length ? (
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-media">
                  {product.badge && <span className="product-badge">{product.badge}</span>}
                  <ProductArtwork product={product} />
                  <button className="wishlist-button" aria-label={`Save ${product.name}`} onClick={() => showNotice("Saved items are available when accounts launch.")}>♡</button>
                </div>
                <div className="product-meta"><span>{product.brand}</span><span className={`stock-status${product.stock > 0 ? "" : " out-of-stock"}`}><i /> {product.stock > 0 ? "IN STOCK" : "OUT OF STOCK"}</span></div>
                <h3>{product.name}</h3>
                <p className="product-description">{product.description}</p>
                <div className="product-price-row">
                  <div><b>{formatUsd(product.price)}</b>{product.previousPrice && <del>{formatUsd(product.previousPrice)}</del>}<small>{formatKhr(product.price, exchangeRate)}</small></div>
                  <button className="add-button" onClick={() => addToCart(product)} disabled={product.stock <= 0} aria-label={`Add ${product.name} to cart`}>+</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-search"><span>⌕</span><b>No gear found</b><p>Try a different search or category.</p></div>
        )}
        {visibleProducts.length < filteredProducts.length && (
          <div className="load-more-row">
            <button
              className="button button-ghost"
              onClick={() =>
                setVisibleCount((count) =>
                  Math.min(count + 24, filteredProducts.length),
                )
              }
            >
              Load more products <span>↓</span>
            </button>
          </div>
        )}
      </section>

      <section className="builder-banner">
        <div className="builder-banner-copy">
          <div className="eyebrow"><span /> YOUR BUILD, YOUR RULES</div>
          <h2>Dream it.<br /><span>We&apos;ll make it work.</span></h2>
          <p>Pick your parts with confidence. Our compatibility checker catches mismatches before you hit buy.</p>
          <Link href="/pc-builder" className="button button-primary">Open PC builder <span>↗</span></Link>
        </div>
        <div className="builder-banner-art">
          <div className="builder-ring ring-a" /><div className="builder-ring ring-b" />
          <div className="build-chip">AM5</div>
          <div className="build-line line-a" /><div className="build-line line-b" /><div className="build-line line-c" />
          <span className="builder-stamp">COMPATIBLE<br />BY DESIGN</span>
          <span className="builder-plus">+</span>
        </div>
      </section>

      <section className="service-grid">
        <div className="service-card service-assembly">
          <div className="eyebrow">CAMBO CUSTOM</div><h3>Built clean.<br />Tested hard.</h3>
          <p>Professional assembly, cable management, and stress testing from $20.</p>
          <Link href="/pc-builder" className="service-link">Build your setup <span>↗</span></Link>
          <div className="assembly-art"><span /><i /><b /></div>
        </div>
        <div className="service-card service-delivery">
          <div className="eyebrow">FROM CITY TO PROVINCE</div><h3>Your gear,<br />on its way.</h3>
          <p>Same-day options in Phnom Penh, trusted courier delivery nationwide.</p>
          <span className="province-tags">PHNOM PENH <i>·</i> SIEM REAP <i>·</i> BATTAMBANG</span>
          <div className="delivery-art"><span>៛</span><i>↗</i></div>
        </div>
      </section>

      <footer className="site-footer">
        <Link href="/" className="brand-lockup" aria-label={`${storeName} PC Build home`}><span className="brand-icon">C</span><span className="brand-word">{storeName}<span>PC BUILD</span></span></Link>
        <span>Built for Cambodia. Ready for your next level.</span>
        <span>
          Phnom Penh, Cambodia · USD / KHR
          {supportEmail && <> · <a href={`mailto:${supportEmail}`}>{supportEmail}</a></>}
          {supportPhone && <> · <a href={`tel:${supportPhone}`}>{supportPhone}</a></>}
        </span>
        <small>© 2026 Cambo PC Build. Built for your next level.</small>
      </footer>

      {notice && (
        <div className="toast" role="status">
          <span className="toast-message">{notice}</span>
          {cartNotice && (
            <button
              className="toast-view-cart"
              onClick={() => {
                setCartOpen(true);
                setNotice("");
                setCartNotice(false);
              }}
            >
              View cart
            </button>
          )}
          <button
            className="toast-close"
            onClick={() => {
              setNotice("");
              setCartNotice(false);
            }}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      {cartOpen && (
        <div className="drawer-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCartOpen(false);
        }}>
          <aside className="cart-drawer" aria-label="Shopping cart">
            <div className="drawer-heading"><div><div className="eyebrow">YOUR SETUP</div><h2>Your cart <span>({cartCount})</span></h2></div><button className="close-button" onClick={() => setCartOpen(false)} aria-label="Close cart">×</button></div>
            {cart.length ? (
              <>
                <div className="cart-lines">
                  {cart.map((item) => (
                    <div className="cart-line" key={item.id}>
                      <div className={`cart-thumb art-${item.accent}`}><span>{item.category.slice(0, 3).toUpperCase()}</span></div>
                      <div className="cart-line-info"><b>{item.name}</b><small>{item.category}</small><div className="quantity-control"><button onClick={() => updateQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{item.quantity}</span><button onClick={() => updateQuantity(item.id, 1)} aria-label={`Add one ${item.name}`}>+</button></div></div>
                      <strong>{formatUsd(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>
                <div className="cart-summary"><div><span>Subtotal</span><b>{formatUsd(subtotal)}</b></div><small>{formatKhr(subtotal, exchangeRate)} · Estimated delivery: {formatUsd(freeShippingThreshold === 0 || subtotal >= freeShippingThreshold ? 0 : deliveryFee)}</small><Link className="button button-primary checkout-button" href="/checkout" onClick={() => setCartOpen(false)}>Continue to checkout <span>↗</span></Link><button className="clear-cart" onClick={clearCart}>Clear cart</button></div>
              </>
            ) : (
              <div className="cart-empty"><span>▱</span><h3>Your cart is looking light.</h3><p>Find something that makes your setup sing.</p><button className="button button-primary" onClick={() => setCartOpen(false)}>Explore gear <span>↗</span></button></div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
