import type { River } from '@entities/atlas';
import { riverChannel, type Channel } from './river-channel';

interface StubPoint {
  x: number;
  y: number;
}

interface Segment {
  start: StubPoint;
  end: StubPoint;
  length: number;
}

interface SvgPathStub {
  setAttribute(name: string, value: string): void;
  getTotalLength(): number;
  getPointAtLength(distance: number): StubPoint;
}

function parsePolyline(d: string): StubPoint[] {
  const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const points: StubPoint[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    points.push({ x: nums[i], y: nums[i + 1] });
  }
  return points;
}

// jsdom does not implement SVGPathElement geometry; emulate polyline sampling for M/L paths.
function createSvgPathStub(): SvgPathStub {
  let points: StubPoint[] = [];
  let segments: Segment[] = [];
  let totalLength = 0;

  return {
    setAttribute(name: string, value: string): void {
      if (name !== 'd') return;
      points = parsePolyline(value);
      segments = [];
      totalLength = 0;
      for (let i = 0; i + 1 < points.length; i++) {
        const start = points[i];
        const end = points[i + 1];
        const length = Math.hypot(end.x - start.x, end.y - start.y);
        if (length > 0) {
          segments.push({ start, end, length });
          totalLength += length;
        }
      }
    },
    getTotalLength(): number {
      return totalLength;
    },
    getPointAtLength(distance: number): StubPoint {
      const clamped = Math.max(0, Math.min(distance, totalLength));
      let remaining = clamped;
      for (const seg of segments) {
        if (remaining <= seg.length) {
          const t = remaining / seg.length;
          return {
            x: seg.start.x + (seg.end.x - seg.start.x) * t,
            y: seg.start.y + (seg.end.y - seg.start.y) * t,
          };
        }
        remaining -= seg.length;
      }
      const last = points[points.length - 1] ?? { x: 0, y: 0 };
      return { x: last.x, y: last.y };
    },
  };
}

function mockSvgPathGeometry() {
  return vi
    .spyOn(document, 'createElementNS')
    .mockImplementation(() => createSvgPathStub() as unknown as SVGPathElement);
}

function parsePolygons(d: string): StubPoint[][] {
  const subpaths = d.match(/M[^Z]+Z/g) ?? [];
  return subpaths.map((subpath) =>
    subpath
      .slice(1, -1)
      .split('L')
      .map((pair) => {
        const [x, y] = pair.split(' ').map(Number);
        return { x, y };
      }),
  );
}

function sourceSpanY(polygon: StubPoint[]): number {
  return polygon[0].y - polygon[polygon.length - 1].y;
}

describe('riverChannel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a filled Channel preserving River fields and scaling width by 0.2', () => {
    mockSvgPathGeometry();
    const river: River = {
      id: 'test-river',
      width: 4,
      d: 'M0 10 L10 10',
      exists: [{ from: { era: 'TA', year: 1 }, to: { era: 'TA', year: 3019 } }],
    };

    const channel: Channel = riverChannel(river);

    expect(channel.id).toBe('test-river');
    expect(channel.exists).toEqual(river.exists);
    expect(channel.filled).toBe(true);
    expect(channel.width).toBeCloseTo(4 * 0.2, 10);
    expect(channel.d).toMatch(/^M-?\d+\.\d{2} -?\d+\.\d{2}(?:L-?\d+\.\d{2} -?\d+\.\d{2})+Z$/);
    expect(river.d).toBe('M0 10 L10 10');
    expect(river.width).toBe(4);
  });

  it('samples 2 * (ceil(length / 1.6) + 1) vertices ordered around left and right banks', () => {
    mockSvgPathGeometry();
    const river: River = { id: 'straight-reach', width: 4, d: 'M0 10 L10 10' };

    const channel = riverChannel(river);
    const polygons = parsePolygons(channel.d);
    expect(polygons).toHaveLength(1);

    const polygon = polygons[0];
    const stations = Math.ceil(10 / 1.6) + 1; // 8 stations -> 16 polygon vertices
    expect(polygon).toHaveLength(stations * 2);

    const left = polygon.slice(0, stations);
    const rightReversed = polygon.slice(stations);

    for (let i = 0; i < stations; i++) {
      expect(left[i].y).toBeGreaterThan(10);
      expect(rightReversed[i].y).toBeLessThan(10);
      expect(left[i].x).toBe(rightReversed[stations - 1 - i].x);
      if (i > 0) {
        expect(left[i].x).toBeGreaterThan(left[i - 1].x);
        expect(rightReversed[i].x).toBeLessThan(rightReversed[i - 1].x);
      }
    }

    expect(left[0].x).toBe(0);
    expect(left[stations - 1].x).toBe(10);
    expect(rightReversed[0].x).toBe(10);
    expect(rightReversed[stations - 1].x).toBe(0);

    // At s = 0, bars and bend are zero, so the banks are symmetric and widen toward the mouth.
    expect(left[0].y - 10).toBeCloseTo(10 - rightReversed[stations - 1].y, 5);
    const mouthSpan = left[stations - 1].y - rightReversed[0].y;
    expect(mouthSpan).toBeGreaterThan(sourceSpanY(polygon));
  });

  it('offsets banks perpendicular to a diagonal centreline', () => {
    mockSvgPathGeometry();
    const river: River = { id: 'diagonal-reach', width: 4, d: 'M0 0 L6 8' };

    const [polygon] = parsePolygons(riverChannel(river).d);
    const stations = polygon.length / 2;

    for (let i = 0; i < stations; i++) {
      const left = polygon[i];
      const right = polygon[polygon.length - 1 - i];
      const vx = left.x - right.x;
      const vy = left.y - right.y;
      // Tangent unit vector for (6, 8) is (0.6, 0.8); cross-bank vector must be orthogonal to it.
      expect(Math.abs(vx * 0.6 + vy * 0.8)).toBeLessThanOrEqual(0.02);
      expect(Math.hypot(vx, vy)).toBeGreaterThan(0);
    }
  });

  it('splits M-separated reaches into closed polygons and applies id-specific tapers', () => {
    mockSvgPathGeometry();
    const twoReaches = 'M0 10 L10 10 M20 10 L30 10';

    const generic: River = { id: 'split-river', width: 4, d: twoReaches };
    const sirion: River = { id: 'sirion', width: 4, d: twoReaches };
    const gelion: River = { id: 'gelion', width: 4, d: twoReaches };
    const anduinMouth: River = { id: 'anduin-mouth', width: 4, d: 'M0 10 L10 10' };

    const genericPolygons = parsePolygons(riverChannel(generic).d);
    expect(genericPolygons).toHaveLength(2);
    expect(genericPolygons.flat().some((p) => p.x > 10 && p.x < 20)).toBe(false);

    const defaultSourceSpan = sourceSpanY(genericPolygons[0]);
    expect(sourceSpanY(genericPolygons[1])).toBeCloseTo(defaultSourceSpan, 5);

    const sirionPolygons = parsePolygons(riverChannel(sirion).d);
    expect(sirionPolygons).toHaveLength(2);
    expect(sourceSpanY(sirionPolygons[0])).toBeCloseTo(defaultSourceSpan, 5);
    expect(sourceSpanY(sirionPolygons[1])).toBeCloseTo(2 * 4 * 0.46 * 0.75, 1);
    expect(sourceSpanY(sirionPolygons[1])).toBeGreaterThan(sourceSpanY(sirionPolygons[0]));

    const gelionPolygons = parsePolygons(riverChannel(gelion).d);
    expect(gelionPolygons).toHaveLength(2);
    expect(sourceSpanY(gelionPolygons[0])).toBeCloseTo(defaultSourceSpan, 5);
    expect(sourceSpanY(gelionPolygons[1])).toBeCloseTo(2 * 4 * 0.46 * 0.25, 1);
    expect(sourceSpanY(gelionPolygons[1])).toBeLessThan(sourceSpanY(gelionPolygons[0]));

    const [mouthPolygon] = parsePolygons(riverChannel(anduinMouth).d);
    expect(sourceSpanY(mouthPolygon)).toBeCloseTo(2 * 4 * 0.46 * 0.7, 1);
    expect(sourceSpanY(mouthPolygon)).toBeGreaterThan(defaultSourceSpan);
  });

  it('handles the shortest valid river (width 2, length <= 1.6) with a 4-vertex polygon', () => {
    mockSvgPathGeometry();
    const shortest: River = { id: 'brook', width: 2, d: 'M0 0 L1 0' };

    const channel = riverChannel(shortest);
    expect(channel.filled).toBe(true);
    expect(channel.width).toBeCloseTo(2 * 0.2, 10);

    const polygons = parsePolygons(channel.d);
    expect(polygons).toHaveLength(1);
    const [polygon] = polygons;
    expect(polygon).toHaveLength(4);
    for (const point of polygon) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
    }
    expect(polygon[0].x).toBe(0);
    expect(polygon[1].x).toBe(1);
    expect(polygon[2].x).toBe(1);
    expect(polygon[3].x).toBe(0);
    expect(polygon[0].y).toBeGreaterThan(0);
    expect(polygon[1].y).toBeGreaterThan(0);
    expect(polygon[2].y).toBeLessThan(0);
    expect(polygon[3].y).toBeLessThan(0);
  });

  it('leaves narrow distributaries as plain strokes', () => {
    const spy = mockSvgPathGeometry();
    const branch: River = { id: 'anduin-delta', width: 1.9, d: 'M0 0 L10 0' };

    expect(riverChannel(branch)).toEqual({ ...branch, filled: false });
    expect(spy).not.toHaveBeenCalled();
  });

  it('starts brooks at a thin spring', () => {
    mockSvgPathGeometry();
    const brook: River = { id: 'limlight', width: 1.8, d: 'M0 10 L10 10' };
    const wide: River = { id: 'wide', width: 1.8 * 2, d: 'M0 10 L10 10' };

    const [polygon] = parsePolygons(riverChannel(brook).d);
    const [reference] = parsePolygons(riverChannel(wide).d);
    expect(sourceSpanY(polygon)).toBeGreaterThan(0);
    expect(sourceSpanY(polygon)).toBeLessThan(sourceSpanY(reference) / 3);
  });

  it('meanders between fixed ends, except where a crossing is drawn', () => {
    mockSvgPathGeometry();
    const d = 'M0 0 L120 0';
    const centres = (id: string) => {
      const [polygon] = parsePolygons(riverChannel({ id, width: 3, d }).d);
      const stations = polygon.length / 2;
      return Array.from(
        { length: stations },
        (_, i) => (polygon[i].y + polygon[polygon.length - 1 - i].y) / 2,
      );
    };
    const free = centres('limlight');
    expect(Math.max(...free.map(Math.abs))).toBeGreaterThan(0.8);
    expect(Math.abs(free[0])).toBeLessThan(0.05);
    expect(Math.abs(free[free.length - 1])).toBeLessThan(0.3);
    expect(Math.max(...centres('snowbourn').map(Math.abs))).toBeLessThan(0.3);
  });

  it('retains a broad lower Anduin reach after Nen Hithoel', () => {
    mockSvgPathGeometry();
    const channel = riverChannel({ id: 'anduin', width: 4.8, d: 'M0 0 L100 0 M130 0 L200 0' });
    const [upper, lower] = parsePolygons(channel.d);
    const endSpan = (polygon: StubPoint[]) => {
      const mid = polygon.length / 2;
      return polygon[mid - 1].y - polygon[mid].y;
    };
    expect(sourceSpanY(lower)).toBeGreaterThan(sourceSpanY(upper) * 2);
    expect(sourceSpanY(lower)).toBeGreaterThan(endSpan(upper) * 0.7);
    expect(sourceSpanY(lower)).toBeLessThan(endSpan(upper) * 1.4);
  });

  it('falls back to an unfilled Channel when any reach has zero length', () => {
    mockSvgPathGeometry();
    const zeroLength: River = { id: 'point-river', width: 3, d: 'M5 5 L5 5' };
    const brokenReach: River = { id: 'broken-reach', width: 3, d: 'M0 0 L10 0 M20 0 L20 0' };

    expect(riverChannel(zeroLength)).toEqual({ ...zeroLength, filled: false });
    expect(riverChannel(brokenReach)).toEqual({ ...brokenReach, filled: false });
  });

  it('falls back to an unfilled Channel when SVGPathElement.getTotalLength is unavailable', () => {
    vi.spyOn(document, 'createElementNS').mockReturnValue({} as unknown as SVGPathElement);
    const river: River = { id: 'no-svg-geom', width: 3, d: 'M0 0 L10 0' };

    expect(riverChannel(river)).toEqual({ ...river, filled: false });
  });

  it('caches the computed Channel by River object reference', () => {
    const spy = mockSvgPathGeometry();
    const river: River = { id: 'cached-river', width: 3, d: 'M0 0 L10 0' };
    const copy: River = { ...river };

    const first = riverChannel(river);
    const second = riverChannel(river);
    const fromCopy = riverChannel(copy);

    expect(second).toBe(first);
    expect(fromCopy).toEqual(first);
    expect(fromCopy).not.toBe(first);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
