"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CART_STORAGE_KEY,
  type CartLine,
  writeCart,
} from "@/lib/cart";
import {
  validateBuild,
  type BuildSelection,
  type BuildSlot,
} from "@/lib/compatibility";
import {
  defaultStoreSettings,
  formatKhr,
  formatUsd,
  products,
  type Product,
} from "@/lib/products";

const slots: BuildSlot[] = [
  "CPU",
  "Motherboard",
  "Memory",
  "GPU",
  "Case",
  "PSU",
];

const slotNotes: Record<BuildSlot, string> = {
  CPU: "The brain of your build",
  Motherboard: "Choose your platform",
  Memory: "Fast, responsive multitasking",
  GPU: "Power your games and creative work",
  Case: "Make room for your components",
  PSU: "Reliable power for every part",
};

function ProductArt({ product }: { product: Product }) {
  return (
    <div className={`builder-product-art art-${product.accent}`}>
      <span>{product.category === "GPU" ? "RTX" : product.category === "CPU" ? "CPU" : product.category.slice(0, 3).toUpperCase()}</span>
      <i />
    </div>
  );
}

export default function PcBuilder({
  catalog = products,
  exchangeRate = defaultStoreSettings.exchange_rate_khr,
}: {
  catalog?: Product[];
  exchangeRate?: number;
} = {}) {
  const [build, setBuild] = useState<BuildSelection>({});
  const [activeSlot, setActiveSlot] = useState<BuildSlot | null>(null);
  const [showIncompatible, setShowIncompatible] = useState(false);
  const [includeAssembly, setIncludeAssembly] = useState(false);
  const [notice, setNotice] = useState("");

  const result = useMemo(() => validateBuild(build), [build]);
  const hasSelection = Object.keys(build).length > 0;
  const total = Object.values(build).reduce(
    (sum, product) => sum + (product?.price ?? 0),
    0,
  );
  const options = activeSlot
    ? catalog.filter((product) => product.category === activeSlot)
    : [];
  const selectedIds = new Set(Object.values(build).map((product) => product?.id));

  function selectProduct(product: Product) {
    if (!activeSlot) return;
    const nextBuild = { ...build, [activeSlot]: product };
    setBuild(nextBuild);
    setActiveSlot(null);
  }

  function addBuildToCart() {
    const items: CartLine[] = Object.values(build)
      .filter((product): product is Product => Boolean(product))
      .map((product) => ({
        id: `build-${product.id}`,
        name: product.name,
        category: `PC build · ${product.category}`,
        price: product.price,
        quantity: 1,
        accent: product.accent,
      }));
    if (includeAssembly) {
      items.push({
        id: "assembly-service",
        name: "Professional assembly & stress test",
        category: "Service",
        price: 20,
        quantity: 1,
        accent: "cyan",
      });
    }
    const existingRaw = window.localStorage.getItem(CART_STORAGE_KEY);
    let existing: CartLine[] = [];

    if (existingRaw) {
      try {
        const parsed: unknown = JSON.parse(existingRaw);
        if (Array.isArray(parsed)) {
          existing = parsed.filter(
            (line): line is CartLine =>
              typeof line === "object" &&
              line !== null &&
              "id" in line &&
              typeof line.id === "string" &&
              "name" in line &&
              typeof line.name === "string" &&
              "category" in line &&
              typeof line.category === "string" &&
              "price" in line &&
              typeof line.price === "number" &&
              "quantity" in line &&
              typeof line.quantity === "number" &&
              "accent" in line &&
              typeof line.accent === "string",
          );
        }
      } catch (error) {
        console.error("Could not read the saved shopping cart.", error);
        setNotice("Your saved cart could not be read. Please refresh and try again.");
        return;
      }
    }

    const merged = [...existing];
    for (const item of items) {
      const current = merged.find((line) => line.id === item.id);
      if (current) current.quantity += 1;
      else merged.push(item);
    }
    writeCart(merged);
    setNotice("Your selected parts were added to the cart.");
  }

  function shareBuild() {
    const params = new URLSearchParams();
    for (const [slot, product] of Object.entries(build)) {
      if (product) params.set(slot.toLowerCase(), product.id);
    }
    const url = `${window.location.origin}/pc-builder?${params.toString()}`;
    void navigator.clipboard.writeText(url).then(
      () => setNotice("Build link copied to clipboard."),
      () => setNotice("Could not copy the link. Copy it from your browser address bar."),
    );
  }

  return (
    <main className="builder-page">
      <div className="builder-topbar">
        <Link href="/" className="brand-lockup" aria-label="Cambo PC Build home"><span className="brand-icon">C</span><span className="brand-word">CAMBO<span>PC BUILD</span></span></Link>
        <div className="builder-breadcrumb"><Link href="/">Store</Link><span>/</span><b>PC Builder</b></div>
        <Link href="/" className="builder-back">← Back to store</Link>
      </div>

      <section className="builder-intro">
        <div>
          <div className="eyebrow"><span /> CAMBO PC BUILD CONFIGURATOR</div>
          <h1>Build it <span>your way.</span></h1>
          <p>Choose your parts. We&apos;ll check the fit, so you can focus on the fun.</p>
        </div>
        <div className="builder-step"><span>01</span><div><b>Choose your components</b><small>Pick parts for your ideal build</small></div><span className="step-arrow">↘</span></div>
      </section>

      <div className="builder-layout">
        <section className="component-list" aria-label="PC components">
          {slots.map((slot, index) => {
            const selected = build[slot];
            return (
              <article className={`component-row${selected ? " has-selection" : ""}`} key={slot}>
                <div className="component-number">{String(index + 1).padStart(2, "0")}</div>
                {selected ? <ProductArt product={selected} /> : <div className="component-placeholder">{slot === "CPU" ? "◉" : slot === "Motherboard" ? "▦" : slot === "Memory" ? "▥" : slot === "GPU" ? "▰" : slot === "Case" ? "▯" : "◧"}</div>}
                <div className="component-info"><h3>{slot}</h3><p>{selected ? `${selected.brand} · ${selected.description}` : slotNotes[slot]}</p>{selected && <span className="selected-price">{formatUsd(selected.price)} <small>· {formatKhr(selected.price, exchangeRate)}</small></span>}</div>
                <button className={selected ? "component-select selected" : "component-select"} onClick={() => setActiveSlot(slot)}>{selected ? "Change part" : "Choose part"} <span>{selected ? "↻" : "+"}</span></button>
              </article>
            );
          })}
          <label className="assembly-option"><div className="assembly-check">✳</div><div><b>Professional assembly & stress test</b><small>Expert assembly, cable management, and 24-hour testing</small></div><span>+$20</span><input type="checkbox" checked={includeAssembly} onChange={(event) => setIncludeAssembly(event.target.checked)} aria-label="Add professional assembly" /></label>
        </section>

        <aside className="build-summary">
          <div className="summary-head"><div className="eyebrow">YOUR CONFIGURATION</div><span className="save-label"><i /> SAVED LOCALLY</span></div>
          <h2>Build summary</h2>
          <div className={`compatibility-status${!result.isCompatible ? " status-warning" : !hasSelection ? " status-empty" : ""}`}>
            <span>{!hasSelection ? "·" : result.isCompatible ? "✓" : "!"}</span>
            <div><b>{!hasSelection ? "Start your build" : result.isCompatible ? "Looking good" : "Check your parts"}</b><small>{!hasSelection ? "Choose parts to check compatibility" : result.isCompatible ? "No compatibility issues found" : `${result.errors.length} issue${result.errors.length === 1 ? "" : "s"} to resolve`}</small></div>
          </div>
          {result.errors.length > 0 && <ul className="compatibility-messages errors">{result.errors.map((error) => <li key={error}>{error}</li>)}</ul>}
          {result.warnings.length > 0 && <ul className="compatibility-messages warnings">{result.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
          <div className="wattage-card"><div className="wattage-top"><span>ESTIMATED POWER</span><b>{result.estimatedWattage ? `${result.estimatedWattage}W` : "—"}</b></div><div className="wattage-meter"><i style={{ width: `${Math.min(result.estimatedWattage / 12, 100)}%` }} /></div><small>{result.recommendedPsuWattage ? `Recommended PSU: ${result.recommendedPsuWattage}W or higher` : "Select CPU and GPU to calculate power"}</small></div>
          <div className="summary-lines"><div><span>Components <i>({Object.keys(build).length}/6)</i></span><b>{formatUsd(total)}</b></div>{includeAssembly && <div><span>Assembly & testing</span><b>$20</b></div>}</div>
          <div className="summary-total"><span>Estimated total <small>KHR equivalent</small></span><div><b>{formatUsd(total + (includeAssembly ? 20 : 0))}</b><small>{formatKhr(total + (includeAssembly ? 20 : 0), exchangeRate)}</small></div></div>
          <button className="button button-primary summary-cta" disabled={Object.keys(build).length === 0 || !result.isCompatible} onClick={addBuildToCart}>Add build to cart <span>↗</span></button>
          <div className="summary-actions"><button onClick={shareBuild}>↗ Share build</button><button onClick={() => { setBuild({}); setIncludeAssembly(false); setNotice("Build cleared."); }}>↻ Start over</button></div>
          <div className="builder-assurance"><span>◇</span><p><b>Not sure about a part?</b><br />Our team can help you choose the right setup.</p><a href="mailto:hello@cambopcbuild.example">Talk to an expert ↗</a></div>
        </aside>
      </div>

      <footer className="builder-footer"><span>USD pricing · KHR at $1 = 4,100 ៛</span><span>Compatibility checks are estimates; please confirm exact model specifications.</span></footer>

      {activeSlot && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveSlot(null); }}>
          <section className="parts-modal" role="dialog" aria-modal="true" aria-labelledby="parts-title">
            <div className="modal-head"><div><div className="eyebrow">COMPONENT {String(slots.indexOf(activeSlot) + 1).padStart(2, "0")}</div><h2 id="parts-title">Choose your {activeSlot.toLowerCase()}.</h2></div><button className="close-button" onClick={() => setActiveSlot(null)} aria-label="Close part picker">×</button></div>
            <p className="modal-subtitle">Pick a part for your build. Prices are shown in USD with the KHR equivalent.</p>
            <label className="incompatible-toggle"><input type="checkbox" checked={showIncompatible} onChange={(event) => setShowIncompatible(event.target.checked)} /> Show incompatible parts</label>
            <div className="parts-options">
              {options.map((product) => {
                const nextResult = validateBuild({ ...build, [activeSlot]: product });
                const disabled = !nextResult.isCompatible && !showIncompatible;
                const isSelected = selectedIds.has(product.id);
                return (
                  <article className={`part-option${disabled ? " option-disabled" : ""}${isSelected ? " option-selected" : ""}`} key={product.id}>
                    <ProductArt product={product} />
                    <div className="part-option-info"><b>{product.name}</b><small>{product.brand} · {product.description}</small>{!nextResult.isCompatible && <span className="option-warning">⚠ {nextResult.errors[0]}</span>}</div>
                    <div className="part-option-price"><b>{formatUsd(product.price)}</b><small>{formatKhr(product.price, exchangeRate)}</small></div>
                    <button className="part-add" disabled={disabled} onClick={() => selectProduct(product)}>{isSelected ? "Selected" : disabled ? "Not compatible" : "Select"}</button>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
      {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}
    </main>
  );
}
