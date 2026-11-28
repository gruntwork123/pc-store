export type CheckoutOrder = {
  order_number: string;
  total_usd: number;
  total_khr: number;
  exchange_rate_khr: number;
};

export type CheckoutActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; order: CheckoutOrder };

export const initialCheckoutActionState: CheckoutActionState = {
  status: "idle",
};
