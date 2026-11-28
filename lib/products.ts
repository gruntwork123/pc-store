import { additionalProducts } from "./additional-products";

export type ProductCategory = string;

export type ProductCategoryEntry = {
  id: ProductCategory;
  name: string;
  icon: string;
  sort_order: number;
};

export const defaultProductCategories: ProductCategoryEntry[] = [
  { id: "GPU", name: "Graphics cards", icon: "▣", sort_order: 1 },
  { id: "CPU", name: "Processors", icon: "▦", sort_order: 2 },
  { id: "Motherboard", name: "Motherboards", icon: "▧", sort_order: 3 },
  { id: "Memory", name: "Memory", icon: "▥", sort_order: 4 },
  { id: "Case", name: "Cases", icon: "▯", sort_order: 5 },
  { id: "PSU", name: "Power supplies", icon: "◧", sort_order: 6 },
  { id: "Laptop", name: "Laptops", icon: "▱", sort_order: 7 },
  { id: "Monitor", name: "Displays", icon: "▭", sort_order: 8 },
];

export type StoreSettings = {
  store_name: string;
  support_email: string;
  support_phone: string;
  exchange_rate_khr: number;
  free_shipping_threshold_usd: number;
  delivery_fee_usd: number;
  catalog_initialized: boolean;
};

export const defaultStoreSettings: StoreSettings = {
  store_name: "Cambo",
  support_email: "",
  support_phone: "",
  exchange_rate_khr: 4100,
  free_shipping_threshold_usd: 100,
  delivery_fee_usd: 0,
  catalog_initialized: false,
};

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  brand: string;
  description: string;
  price: number;
  previousPrice?: number;
  badge?: string;
  imageUrl?: string;
  pinUrl?: string;
  accent: string;
  stock: number;
  specs: {
    socket?: string;
    memoryType?: string;
    moduleCount?: number;
    memorySlots?: number;
    formFactor?: string;
    supportedFormFactors?: string[];
    maxGpuLengthMm?: number;
    lengthMm?: number;
    tdpWatts?: number;
    wattage?: number;
  };
}

const featuredProducts: Product[] = [
  {
    id: "gpu-5070ti",
    name: "GeForce RTX 5070 Ti",
    category: "GPU",
    brand: "MSI",
    description: "Gaming Trio OC · 16GB GDDR7",
    price: 999,
    previousPrice: 1099,
    badge: "BEST SELLER",
    imageUrl:
      "https://i.pinimg.com/736x/04/d1/58/04d1582813be074fafcc94393fba9810.jpg",
    pinUrl: "https://www.pinterest.com/pin/4607182501247096448/",
    accent: "violet",
    stock: 8,
    specs: { lengthMm: 338, tdpWatts: 300 },
  },
  {
    id: "cpu-9800x3d",
    name: "Ryzen 7 9800X3D",
    category: "CPU",
    brand: "AMD",
    description: "8-Core · 4.7GHz · AM5",
    price: 499,
    badge: "GAMING PICK",
    imageUrl:
      "https://i.pinimg.com/736x/24/1c/8c/241c8c2c5c567e32d25f7ac9e605ed4d.jpg",
    pinUrl: "https://www.pinterest.com/pin/945263409314331502/",
    accent: "red",
    stock: 12,
    specs: { socket: "AM5", tdpWatts: 120 },
  },
  {
    id: "gpu-9070xt",
    name: "Radeon RX 9070 XT",
    category: "GPU",
    brand: "Sapphire",
    description: "Pulse Gaming · 16GB GDDR6",
    price: 749,
    imageUrl:
      "https://i.pinimg.com/736x/11/fe/e2/11fee272eb9d0c232afbbe22c9e7155b.jpg",
    pinUrl: "https://www.pinterest.com/pin/4598878977561784896/",
    accent: "blue",
    stock: 6,
    specs: { lengthMm: 320, tdpWatts: 304 },
  },
  {
    id: "board-x870",
    name: "ROG Strix X870-F",
    category: "Motherboard",
    brand: "ASUS",
    description: "AM5 · DDR5 · Wi-Fi 7",
    price: 429,
    imageUrl:
      "https://i.pinimg.com/736x/fa/ab/0f/faab0f651c53cc1341ca0e69de49d214.jpg",
    pinUrl: "https://www.pinterest.com/pin/4611123159539501888/",
    accent: "slate",
    stock: 5,
    specs: {
      socket: "AM5",
      memoryType: "DDR5",
      memorySlots: 4,
      formFactor: "ATX",
    },
  },
  {
    id: "ram-32",
    name: "Vengeance RGB 32GB",
    category: "Memory",
    brand: "Corsair",
    description: "DDR5 · 6000MHz · 2 × 16GB",
    price: 139,
    imageUrl:
      "https://i.pinimg.com/736x/1e/d7/07/1ed7070b610f4f18917d2e5269df8aa6.jpg",
    pinUrl: "https://www.pinterest.com/pin/4608167710165855552/",
    accent: "cyan",
    stock: 20,
    specs: { memoryType: "DDR5", moduleCount: 2 },
  },
  {
    id: "case-air",
    name: "North XL Airflow",
    category: "Case",
    brand: "Fractal Design",
    description: "Mesh side · 3 included fans",
    price: 189,
    imageUrl:
      "https://i.pinimg.com/736x/13/25/2b/13252bb420ed092d41c1d51d347ac2a0.jpg",
    pinUrl: "https://www.pinterest.com/pin/1141310730601005956/",
    accent: "sand",
    stock: 4,
    specs: {
      supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"],
      maxGpuLengthMm: 413,
    },
  },
  {
    id: "psu-850",
    name: "RM850e Gold",
    category: "PSU",
    brand: "Corsair",
    description: "850W · 80+ Gold · Fully modular",
    price: 149,
    imageUrl:
      "https://i.pinimg.com/736x/ca/65/c8/ca65c831051e2c3eceaa163dd63967b8.jpg",
    pinUrl: "https://www.pinterest.com/pin/766597167869798062/",
    accent: "slate",
    stock: 9,
    specs: { wattage: 850 },
  },
  {
    id: "cpu-7800x3d",
    name: "Ryzen 7 7800X3D",
    category: "CPU",
    brand: "AMD",
    description: "8-Core · 4.2GHz · AM5",
    price: 389,
    previousPrice: 429,
    imageUrl:
      "https://i.pinimg.com/736x/63/3c/25/633c2538f465440df67795d1d207e3bc.jpg",
    pinUrl: "https://www.pinterest.com/pin/4610208363134601536/",
    accent: "red",
    stock: 7,
    specs: { socket: "AM5", tdpWatts: 120 },
  },
  {
    id: "laptop-stealth",
    name: "Stealth 16 AI+",
    category: "Laptop",
    brand: "MSI",
    description: "RTX 5070 Ti · 32GB · OLED 240Hz",
    price: 2299,
    badge: "NEW ARRIVAL",
    imageUrl:
      "https://i.pinimg.com/736x/27/44/e2/2744e26c5f7f44707950a5ba0a020cc5.jpg",
    pinUrl: "https://www.pinterest.com/pin/1131177631465268487/",
    accent: "blue",
    stock: 3,
    specs: {},
  },
  {
    id: "monitor-27",
    name: "Odyssey G6 27″",
    category: "Monitor",
    brand: "Samsung",
    description: "QHD · 240Hz · 1ms",
    price: 549,
    imageUrl:
      "https://i.pinimg.com/736x/f8/96/d2/f896d2001ff4e0c038db96bd5d29066f.jpg",
    pinUrl: "https://www.pinterest.com/pin/1089519334889674671/",
    accent: "violet",
    stock: 10,
    specs: {},
  },
];

export const products: Product[] = [...featuredProducts, ...additionalProducts];

export function getProduct(id: string) {
  return products.find((product) => product.id === id);
}

export function formatUsd(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatKhr(amountUsd: number, exchangeRate = 4100) {
  return `${new Intl.NumberFormat("en-US").format(
    Math.round(amountUsd * exchangeRate),
  )} ៛`;
}
