export const CITIES = [
  { name: "Kathmandu", deliveryFee: 100 },
  { name: "Lalitpur", deliveryFee: 100 },
  { name: "Bhaktapur", deliveryFee: 120 },
] as const;

export const CITY_NAMES = CITIES.map((c) => c.name);

export function deliveryFeeForCity(city: string): number | null {
  const found = CITIES.find((c) => c.name === city);
  return found ? found.deliveryFee : null;
}

export const FREE_DELIVERY_THRESHOLD = 2500;

/** Base price for fully custom tees (upload or design tool). */
export const CUSTOM_TEE_PRICE = 999;

/** Price for custom tees on premium shirt colors. */
export const CUSTOM_TEE_PREMIUM_PRICE = 1199;

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;

export const SHIRT_COLORS = [
  { name: "Black", hex: "#1a1a1a" },
  { name: "White", hex: "#f5f5f5" },
  { name: "Deep Red", hex: "#8b1a1a" },
  { name: "Maroon", hex: "#6d1f2c" },
  { name: "Navy", hex: "#1f2a44" },
  { name: "Forest Green", hex: "#1d4d33" },
] as const;

export const CATEGORIES = ["DASHAIN", "TIHAR", "BOTH"] as const;

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "RECEIVED",
  "PRINTING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting Payment",
  RECEIVED: "Order Received",
  PRINTING: "Printing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const ORDER_STATUS_STEPS = [
  "RECEIVED",
  "PRINTING",
  "SHIPPED",
  "DELIVERED",
] as const;

export const PAYMENT_METHODS = ["COD", "ESEWA", "KHALTI"] as const;

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  COD: "Cash on Delivery",
  ESEWA: "eSewa",
  KHALTI: "Khalti",
};

export const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "REFUNDED"] as const;

export const GUEST_COOKIE = "guest_id";
export const SESSION_COOKIE = "session";

/** Festival window used for urgency banners (Dashain/Tihar season). */
export const FESTIVAL = {
  start: new Date("2026-10-01T00:00:00+05:45"),
  end: new Date("2026-11-10T23:59:59+05:45"),
};
