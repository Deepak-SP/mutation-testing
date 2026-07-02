import { describe, it, expect } from "vitest";
import { calculateOrderTotal } from "../src/pricing.js";

/**
 * ROUND 1 — the trap.
 *
 * These tests execute every line and every branch of calculateOrderTotal,
 * so `vitest --coverage` will report ~100%. But look at the assertions:
 * they never pin down the actual number. "It returns something positive"
 * is true for almost any broken version of the function.
 *
 * Coverage answers "did this line run?" It does NOT answer "if this line
 * were wrong, would a test notice?" Mutation testing answers the second.
 */
describe("calculateOrderTotal (weak assertions)", () => {
  it("handles a premium + loyal customer", () => {
    const total = calculateOrderTotal(
      [{ price: 40, quantity: 1 }],
      { isPremium: true, loyaltyYears: 5 },
    );
    // Weak: only checks it's a positive number.
    expect(total).toBeGreaterThan(0);
  });

  it("handles a non-premium new customer under the shipping threshold", () => {
    const total = calculateOrderTotal(
      [{ price: 10, quantity: 1 }],
      { isPremium: false, loyaltyYears: 0 },
    );
    // Weak: only checks the type.
    expect(typeof total).toBe("number");
  });

  it("handles a customer over the free-shipping threshold", () => {
    const total = calculateOrderTotal(
      [{ price: 100, quantity: 1 }],
      { isPremium: false, loyaltyYears: 0 },
    );
    // Weak: truthy check.
    expect(total).toBeTruthy();
  });

  it("handles an empty cart", () => {
    const total = calculateOrderTotal([], { isPremium: false, loyaltyYears: 0 });
    // Weak: just "defined".
    expect(total).toBeDefined();
  });
});
