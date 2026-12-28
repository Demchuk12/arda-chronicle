import { afterEach, describe, expect, it, vi } from 'vitest';
import { compactLocalStage } from './local-stage-budget';

describe('local scene detail follows the current cinema width', () => {
  afterEach(() => vi.restoreAllMocks());

  it('selects from the current viewport during preparation, not the width when WebGL was created', () => {
    const canvas = document.createElement('canvas');
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.append(canvas);
    let canvasWidth = 660;
    let viewportWidth = 1100;
    vi.spyOn(canvas, 'clientWidth', 'get').mockImplementation(() => canvasWidth);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(
      () => viewportWidth,
    );

    // The resting sheet can be narrow even though the cinematic fills desktop.
    expect(compactLocalStage(canvas, false)).toBe(false);
    viewportWidth = 390;
    canvasWidth = 360;
    expect(compactLocalStage(canvas, false)).toBe(true);
    viewportWidth = 1100;
    canvasWidth = 1000;
    expect(compactLocalStage(canvas, false)).toBe(false);

    // Once expanded, actual drawing surface wins, no speculative metrics.
    sheet.classList.add('cinema');
    canvasWidth = 650;
    expect(compactLocalStage(canvas, false)).toBe(true);
    canvasWidth = 900;
    expect(compactLocalStage(canvas, false)).toBe(false);
    expect(compactLocalStage(canvas, true)).toBe(true);
  });

  it('uses the available width when a detached document has not measured a viewport', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'clientWidth', 'get').mockReturnValue(800);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(0);
    expect(compactLocalStage(canvas, false)).toBe(false);
  });
});
