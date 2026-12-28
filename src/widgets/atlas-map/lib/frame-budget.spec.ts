import { describe, expect, it } from 'vitest';
import { FrameBudget } from './frame-budget';

describe('cinematic frame budget', () => {
  it('degrades sustained slow rendering, without dropping beneath its device floor', () => {
    const budget = new FrameBudget(0.6);
    for (let i = 0; i <= 100; i++) budget.observe(i * 100);
    expect(budget.sharpness).toBe(0.6);
  });

  it('restores detail gradually after sustained fast rendering', () => {
    const budget = new FrameBudget(0.6);
    for (let i = 0; i <= 32; i++) budget.observe(i * 100);
    const low = budget.sharpness;
    budget.idle();
    for (let i = 0; i <= 400; i++) budget.observe(10000 + i * 16);
    expect(budget.sharpness).toBeGreaterThan(low);
    expect(budget.sharpness).toBeLessThanOrEqual(1);
  });

  it('does not mistake a background-tab pause for a GPU stall', () => {
    const budget = new FrameBudget(0.6);
    budget.observe(0);
    budget.observe(2000);
    budget.observe(2016);
    expect(budget.sharpness).toBe(1);
  });
  it('does not repeatedly reallocate the canvas in the same expensive second', () => {
    const budget = new FrameBudget(0.6);
    for (let i = 0; i <= 4; i++) budget.observe(i * 100);
    expect(budget.sharpness).toBeCloseTo(0.9);
    for (let i = 5; i <= 12; i++) budget.observe(i * 100);
    expect(budget.sharpness).toBeCloseTo(0.9);
    budget.observe(1300);
    expect(budget.sharpness).toBeCloseTo(0.81);
  });
});
