/**
 * Order pricing rules.
 *
 * Decision pipeline:
 *
 *   items ──► subtotal = Σ(price × qty)
 *                 │
 *                 ▼
 *          discountRate = 0
 *                 │  + 0.10  if customer.isPremium
 *                 │  + 0.10  if loyaltyYears >= 3
 *                 │  capped at MAX_DISCOUNT (0.15) when both apply (0.20 → 0.15)
 *                 ▼
 *          discounted = subtotal − subtotal × discountRate
 *                 │
 *                 ▼
 *          shipping = 0   if discounted >= FREE_SHIPPING_THRESHOLD
 *                     5   otherwise
 *                 ▼
 *          total = round2(discounted + shipping)
 *
 * Every boundary (>=, >), every operator (+, −, ×), and every constant
 * below is a place a bug could hide — which is exactly what a mutant is.
 */

export interface OrderItem {
  price: number;
  quantity: number;
}

export interface Customer {
  isPremium: boolean;
  loyaltyYears: number;
}

export const FREE_SHIPPING_THRESHOLD = 50;
export const SHIPPING_FEE = 5;
export const PREMIUM_DISCOUNT = 0.1;
export const LOYALTY_DISCOUNT = 0.1;
export const MAX_DISCOUNT = 0.15;

export function calculateOrderTotal(items: OrderItem[], customer: Customer): number {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let discountRate = 0;
  if (customer.isPremium) {
    discountRate += PREMIUM_DISCOUNT;
  }
  if (customer.loyaltyYears >= 3) {
    discountRate += LOYALTY_DISCOUNT;
  }
  // Stryker disable next-line EqualityOperator: discountRate is only ever
  // 0, 0.1, or 0.2, never exactly 0.15, so `>` and `>=` are equivalent here.
  if (discountRate > MAX_DISCOUNT) {
    discountRate = MAX_DISCOUNT;
  }

  const discounted = subtotal - subtotal * discountRate;
  const shipping = discounted >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  return Math.round((discounted + shipping) * 100) / 100;
}
