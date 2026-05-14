// src/lib/mock/utils.ts

// Simulates network latency — keeps UI feedback realistic
export function delay(ms = 400): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Simulates occasional server errors so you can test error states
export function maybeThrow(chance = 0): void {
  if (Math.random() < chance) {
    throw new Error('Simulated server error');
  }
}