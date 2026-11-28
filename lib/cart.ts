export interface CartLine {
  id: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  accent: string;
}

export const CART_STORAGE_KEY = "nexus-pc-cart";

export function readCart(): CartLine[] {
  const raw = window.localStorage.getItem(CART_STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("Saved cart data is not a list.");
    }

    return parsed.filter(
      (item): item is CartLine =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        typeof item.id === "string" &&
        "name" in item &&
        typeof item.name === "string" &&
        "category" in item &&
        typeof item.category === "string" &&
        "price" in item &&
        typeof item.price === "number" &&
        "quantity" in item &&
        typeof item.quantity === "number" &&
        "accent" in item &&
        typeof item.accent === "string",
    );
  } catch (error) {
    console.error("Could not read the saved shopping cart.", error);
    return [];
  }
}

export function writeCart(items: CartLine[]) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("nexus-cart-updated"));
}
