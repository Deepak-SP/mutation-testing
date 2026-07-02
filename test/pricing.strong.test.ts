import { describe, it, expect } from "vitest";
import { calculateOrderTotal } from "../src/pricing.js";

/**
 * ROUND 2 — tests that kill mutants.
 *
 * Two habits do almost all the work:
 *   1. Assert the EXACT expected number (toBe(85), not toBeGreaterThan(0)).
 *      This kills arithmetic/operator mutants: any + flipped to −, any
 *      × flipped to /, changes the number, and an exact assertion notices.
 *   2. Test BOTH SIDES of every boundary (loyalty at 2 vs 3, shipping at
 *      49.99 vs 50). This kills relational mutants: >= vs > vs < only differ
 *      right at the edge, so you must assert right at the edge.
 */
describe("calculateOrderTotal (exact assertions)", () => {
  it("sums multiple line items by price × quantity", () => {
    // 10×2 + 5×3 = 35. If × became +, or sum+ became sum−, this changes.
    const total = calculateOrderTotal(
      [
        { price: 10, quantity: 2 },
        { price: 5, quantity: 3 },
      ],
      { isPremium: false, loyaltyYears: 0 },
    );
    expect(total).toBe(40); // 35 subtotal + 5 shipping
  });

  it("applies a 10% premium discount", () => {
    // subtotal 40, −10% = 36, under threshold so +5 shipping = 41.
    const total = calculateOrderTotal(
      [{ price: 40, quantity: 1 }],
      { isPremium: true, loyaltyYears: 0 },
    );
    expect(total).toBe(41);
  });

  it("gives loyalty discount at exactly 3 years (boundary)", () => {
    // subtotal 30, loyaltyYears===3 → −10% = 27, +5 shipping = 32.
    const total = calculateOrderTotal(
      [{ price: 30, quantity: 1 }],
      { isPremium: false, loyaltyYears: 3 },
    );
    expect(total).toBe(32);
  });

  it("gives NO loyalty discount at 2 years (other side of boundary)", () => {
    // subtotal 30, no discount, +5 shipping = 35. Kills >= → > mutant.
    const total = calculateOrderTotal(
      [{ price: 30, quantity: 1 }],
      { isPremium: false, loyaltyYears: 2 },
    );
    expect(total).toBe(35);
  });

  it("caps the combined discount at 15%", () => {
    // subtotal 100, premium(10%)+loyal(10%)=20% capped to 15% → 85.
    // Kills the cap removal AND the > MAX_DISCOUNT mutant.
    const total = calculateOrderTotal(
      [{ price: 100, quantity: 1 }],
      { isPremium: true, loyaltyYears: 5 },
    );
    expect(total).toBe(85); // 85 >= 50 → free shipping
  });

  it("gives free shipping at exactly the threshold (boundary)", () => {
    // discounted 50, 50>=50 → shipping 0 → total 50. Kills >= → > mutant.
    const total = calculateOrderTotal(
      [{ price: 50, quantity: 1 }],
      { isPremium: false, loyaltyYears: 0 },
    );
    expect(total).toBe(50);
  });

  it("charges shipping just under the threshold (other side)", () => {
    // discounted 49, under 50 → +5 shipping = 54. Kills >= → < mutant.
    const total = calculateOrderTotal(
      [{ price: 49, quantity: 1 }],
      { isPremium: false, loyaltyYears: 0 },
    );
    expect(total).toBe(54);
  });

  it("charges only shipping for an empty cart", () => {
    // subtotal 0, discounted 0, 0<50 → +5 = 5.
    const total = calculateOrderTotal([], { isPremium: false, loyaltyYears: 0 });
    expect(total).toBe(5);
  });

  it("rounds to 2 decimal places", () => {
    // subtotal 33.33, premium −10% = 29.997 → +5 = 34.997 → round2 = 35.
    // Kills the /100 → *100 mutant (which would blow up the magnitude).
    const total = calculateOrderTotal(
      [{ price: 33.33, quantity: 1 }],
      { isPremium: true, loyaltyYears: 0 },
    );
    expect(total).toBe(35);
  });
});
