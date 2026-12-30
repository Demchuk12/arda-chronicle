import { expect, test, type Page } from '@playwright/test';
import {
  WRATH_IMPACT_CHECKPOINT,
  wrathCollapseScenePhase,
} from '../src/widgets/atlas-map/lib/local-wrath/timing';
import { canvas, controlStageModule, openAtlas, scene } from './support/local-stage';
import { installDownfallAudit, readDownfallAudit } from './support/downfall-visibility';
import { NUMENOR_DOWNFALL_CHECKPOINTS } from '../src/widgets/atlas-map/lib/local-numenor/timing';
import { numenorSubsidence } from '../src/widgets/atlas-map/lib/local-numenor/island';

test.describe.configure({ timeout: 180_000 });

const cases = [
  {
    stage: 'lamps-local',
    date: 'YL-900',
    button: 'Дерева',
    event: 1,
    start: 0.35,
    caption: 'Нові обриси материків',
  },
  {
    stage: 'wrath-local',
    date: 'FA-587',
    boundary: 7584,
    event: 3,
    start: 0.2,
    caption: 'Море поглинає Белеріанд',
  },
  {
    stage: 'wrath-local',
    date: 'FA-587',
    boundary: 7584,
    event: 3,
    start: 0.2,
    caption: 'Море поглинає Белеріанд',
    viewport: { width: 390, height: 844 },
  },
  {
    stage: 'numenor-rise-local',
    date: 'FA-590',
    boundary: 7600,
    event: 4,
    start: 0.2,
    caption: 'Острів здіймається з моря',
  },
  {
    stage: 'numenor-local',
    date: 'SA-3300',
    button: 'Третя епоха',
    event: 5,
    start: 0.3,
    caption: 'Зникнення острова · новий світ',
  },
  {
    stage: 'numenor-local',
    date: 'SA-3300',
    button: 'Третя епоха',
    event: 5,
    start: 0.3,
    caption: 'Зникнення острова · новий світ',
    viewport: { width: 390, height: 844 },
  },
] as const;

interface LampLightDraw {
  phase: number;
  afterLocal: boolean;
  beacons: [number, number];
  lamps: number;
}

async function installGeographyAudit(page: Page, start: number, event: number) {
  await page.addInitScript(
    ({ start, event }) => {
      const trace: { phase: number; event: number; marker: number }[] = [];
      const frames: Record<string, { phase: number; png: string }> = {};
      const localDraws: number[] = [];
      const wrathFrames: number[] = [];
      const lampLights: LampLightDraw[] = [];
      Object.assign(window, {
        __geographyTrace: trace,
        __geographyFrames: frames,
        __wrathFrames: wrathFrames,
        __lampLights: lampLights,
      });
      // Capture the actual submitted image immediately after the app's own RAF
      // draw, without pausing or mutating its clock. A second Playwright action
      // after a screenshot can consume the entire remaining beat on a slow GPU.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...args: unknown[]
      ) {
        if (type === 'webgl2' || type === 'webgl')
          args[0] = { ...(args[0] as object | undefined), preserveDrawingBuffer: true };
        return Reflect.apply(getContext, this, [type, ...args]);
      } as typeof HTMLCanvasElement.prototype.getContext;
      const checkpoints = [
        ['early-geography', start],
        ['mid-geography', start + (1 - start) * 0.5],
        ['late-geography', start + (1 - start) * 0.8],
      ] as const;
      const gl = WebGL2RenderingContext.prototype;
      const uniforms = new WeakMap<WebGLUniformLocation, { program: WebGLProgram; name: string }>();
      const programs = new WeakMap<
        WebGLProgram,
        {
          names: Set<string>;
          phase?: number;
          event?: number;
          wrathPhase?: number;
          lamps?: number;
          beacons?: [number, number];
        }
      >();
      const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
      const locate = gl.getUniformLocation;
      gl.getUniformLocation = function (program, name) {
        const location = locate.call(this, program, name);
        if (location) {
          uniforms.set(location, { program, name });
          let state = programs.get(program);
          if (!state) programs.set(program, (state = { names: new Set() }));
          state.names.add(name);
        }
        return location;
      };
      const use = gl.useProgram;
      gl.useProgram = function (program) {
        use.call(this, program);
        active.set(this, program);
      };
      const float = gl.uniform1f;
      gl.uniform1f = function (location, value) {
        float.call(this, location, value);
        const info = location && uniforms.get(location);
        if (info?.name === 'phase') programs.get(info.program)!.phase = value;
        if (info?.name === 'wrathPhase') programs.get(info.program)!.wrathPhase = value;
        if (info?.name === 'lamps') programs.get(info.program)!.lamps = value;
      };
      // Three uploads Vector2 via uniform2f, but accept the vector-array path
      // too. Read the last value bound to the actual terrain program at draw.
      const pair = gl.uniform2f;
      gl.uniform2f = function (location, x, y) {
        pair.call(this, location, x, y);
        const info = location && uniforms.get(location);
        if (info?.name === 'beacons') programs.get(info.program)!.beacons = [x, y];
      };
      const pairArray = gl.uniform2fv;
      gl.uniform2fv = function (location, values, ...rest) {
        Reflect.apply(pairArray, this, [location, values, ...rest]);
        const info = location && uniforms.get(location);
        if (info?.name === 'beacons') {
          const offset = rest[0] ?? 0;
          programs.get(info.program)!.beacons = [values[offset], values[offset + 1]];
        }
      };
      const integer = gl.uniform1i;
      gl.uniform1i = function (location, value) {
        integer.call(this, location, value);
        const info = location && uniforms.get(location);
        if (info?.name === 'eventId') programs.get(info.program)!.event = value;
      };
      const submitted = (context: WebGL2RenderingContext) => {
        const program = active.get(context);
        const state = program && programs.get(program);
        if (state?.wrathPhase !== undefined) localDraws.push(state.wrathPhase);
        const canvas = context.canvas;
        if (!(canvas instanceof HTMLCanvasElement) || canvas.dataset.cinematicStage) return;
        const marker = Number(canvas.dataset.geographyPhase);
        if (
          state?.names.has('previousMap') &&
          state.names.has('nextMap') &&
          state.event === 1 &&
          state.phase !== undefined &&
          state.beacons &&
          state.lamps !== undefined
        )
          lampLights.push({
            phase: state.phase,
            afterLocal: Number.isFinite(marker),
            beacons: state.beacons,
            lamps: state.lamps,
          });
        if (
          state?.names.has('previousMap') &&
          state.names.has('nextMap') &&
          Number.isFinite(marker) &&
          state.phase !== undefined &&
          state.event !== undefined
        )
          trace.push({ phase: state.phase, event: state.event, marker });
      };
      const indexed = gl.drawElements;
      gl.drawElements = function (...args) {
        indexed.call(this, ...args);
        submitted(this);
      };
      const arrays = gl.drawArrays;
      gl.drawArrays = function (...args) {
        arrays.call(this, ...args);
        submitted(this);
      };
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) =>
        raf((now) => {
          const first = trace.length;
          const beginLocal = localDraws.length;
          const firstLight = lampLights.length;
          callback(now);
          const canvas = document.querySelector<HTMLCanvasElement>('.sheet canvas');
          if (canvas?.dataset.cinematicStage === 'wrath-local') {
            const phases = localDraws.slice(beginLocal);
            if (phases.length) wrathFrames.push(...new Set(phases));
          }
          const marker = Number(canvas?.dataset.geographyPhase);
          if (!canvas || canvas.dataset.cinematicStage) return;
          if (event === 1 && !Number.isFinite(marker)) {
            for (const [label, phase] of [
              ['fallback-lit', 0.24],
              ['fallback-dark', 0.755],
            ] as const) {
              const draw = lampLights
                .slice(firstLight)
                .find((draw) => !draw.afterLocal && Math.abs(draw.phase - phase) < 0.001);
              if (draw && !frames[label])
                frames[label] = { phase: draw.phase, png: canvas.toDataURL('image/png') };
            }
          }
          if (!Number.isFinite(marker)) return;
          if (
            !trace
              .slice(first)
              .some((draw) => draw.event === event && Math.abs(draw.phase - marker) < 0.001)
          )
            return;
          for (const [label, phase] of checkpoints) {
            if (Math.abs(marker - phase) > 0.001) continue;
            // The early phase is held across the optical exit. Keep its last
            // painted frame, when the cloud cut has cleared.
            if (label !== 'early-geography' && frames[label]) continue;
            frames[label] = { phase: marker, png: canvas.toDataURL('image/png') };
          }
        });
    },
    { start, event },
  );
}

/** Inspect regions of the actual rendered colour frames. Beleriand's lowland
 * should drown before its northern basin, while Lindon and an open-ocean
 * reference retain their identities. A changed cloud/time uniform alone
 * cannot satisfy these independently sampled, widely separated regions. */
type Region = readonly [number, number, number, number];
const wrathDesktopRegions = {
  lowland: [0.38, 0.42, 0.5, 0.58],
  northernBasin: [0.57, 0.06, 0.66, 0.15],
  lindon: [0.61, 0.25, 0.66, 0.35],
  ocean: [0.14, 0.48, 0.21, 0.61],
} as const satisfies Record<string, Region>;
// The portrait panorama retains the same territory but distributes the
// vertical extent differently; these are the corresponding visible regions.
const wrathPortraitRegions = {
  lowland: [0.37, 0.423, 0.51, 0.476],
  northernBasin: [0.6, 0.3, 0.69, 0.33],
  lindon: [0.6, 0.357, 0.66, 0.4],
  ocean: [0.12, 0.425, 0.21, 0.5],
} as const satisfies Record<string, Region>;

// Fixed regions in the flat Downfall panorama; sample actual water colour
// before the globe projection moves these positions. The eastern land and
// open sea act as independent controls for lighting or cloud changes.
const downfallDesktopRegions = {
  island: [0.315, 0.365, 0.415, 0.49],
  middleEarth: [0.65, 0.28, 0.72, 0.38],
  ocean: [0.43, 0.48, 0.5, 0.58],
} as const satisfies Record<string, Region>;
const downfallPortraitRegions = {
  island: [0.3, 0.393, 0.415, 0.449],
  middleEarth: [0.65, 0.39, 0.72, 0.44],
  ocean: [0.45, 0.48, 0.5, 0.53],
} as const satisfies Record<string, Region>;

async function waterRatios(page: Page, pngs: string[], regions: Record<string, Region>) {
  return page.evaluate(
    async ({ pngs, regions }) => {
      const output: Record<string, number>[] = [];
      for (const png of pngs) {
        const image = new Image();
        image.src = png;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(image, 0, 0);
        const ratios: Record<string, number> = {};
        for (const [name, [x, y, right, bottom]] of Object.entries(regions)) {
          const { data } = context.getImageData(
            Math.floor(x * canvas.width),
            Math.floor(y * canvas.height),
            Math.floor((right - x) * canvas.width),
            Math.floor((bottom - y) * canvas.height),
          );
          let water = 0;
          // The actual open-water grade has blue appreciably above red and
          // green. Broad regions and margins tolerate different GPU rounding.
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 2] > data[i + 1] + 8 && data[i + 2] > data[i] + 12) water++;
          }
          ratios[name] = water / (data.length / 4);
        }
        output.push(ratios);
      }
      return output;
    },
    { pngs, regions },
  );
}

for (const item of cases) {
  test(
    'paints the actual wide atlas terrain at multiple geographic phases: ' +
      item.stage +
      ('viewport' in item ? ' on portrait' : ''),
    async ({ page }) => {
      await installGeographyAudit(page, item.start, item.event);
      if (item.stage === 'numenor-local') await installDownfallAudit(page);
      await openAtlas(
        page,
        item.stage,
        item.date,
        'viewport' in item ? item.viewport : { width: 1100, height: 690 },
      );
      if ('button' in item)
        await page.getByRole('button', { name: item.button, exact: true }).click();
      else
        await page
          .getByRole('slider', { name: 'Лік років' })
          .evaluate((el: HTMLInputElement, value) => {
            el.value = String(value);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }, item.boundary);
      const prepared = await page.waitForFunction(
        () => {
          const button = [...document.querySelectorAll('ac-scene-caption button')].find(
            (button) => button.textContent?.trim() === 'Призупинити',
          ) as HTMLButtonElement | undefined;
          if (!button || button.disabled) return false;
          const stageState =
            document.querySelector<HTMLCanvasElement>('.sheet canvas')?.dataset.cinematicStageState;
          if (stageState === 'loading') {
            button.click();
            return 'paused';
          }
          return 'ready';
        },
        undefined,
        { polling: 'raf', timeout: 60_000 },
      );
      if ((await prepared.jsonValue()) === 'paused') {
        await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'ready', {
          timeout: 45_000,
        });
        await scene(page).getByRole('button', { name: 'Продовжити' }).click();
      }
      await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', item.stage, {
        timeout: 45_000,
      });
      await expect(scene(page).getByText(item.caption, { exact: true })).toBeVisible({
        timeout: 90_000,
      });
      await expect(scene(page)).toBeHidden({ timeout: 90_000 });
      const frames = await page.evaluate(
        () =>
          (
            window as unknown as {
              __geographyFrames: Record<string, { phase: number; png: string }>;
            }
          ).__geographyFrames,
      );
      const names = ['early-geography', 'mid-geography', 'late-geography'];
      for (const name of names) {
        const frame = frames[name];
        expect(frame, 'missing rendered frame: ' + name).toBeDefined();
        const path = test.info().outputPath(name + '.png');
        const body = Buffer.from(frame.png.split(',')[1], 'base64');
        await test.info().attach(name, { body, contentType: 'image/png' });
        await import('node:fs/promises').then(({ writeFile }) => writeFile(path, body));
      }
      expect(frames[names[1]].phase - frames[names[0]].phase).toBeGreaterThan(0.1);
      expect(frames[names[2]].phase - frames[names[1]].phase).toBeGreaterThan(0.1);
      expect(frames[names[1]].png).not.toBe(frames[names[0]].png);
      expect(frames[names[2]].png).not.toBe(frames[names[1]].png);
      if (item.stage === 'numenor-local') {
        const downfall = await readDownfallAudit(page);
        const { writeFile } = await import('node:fs/promises');
        const report = {
          local: downfall.local,
          world: downfall.world,
          frames: Object.fromEntries(
            Object.entries(downfall.frames).map(([key, { phase, subsidence, terrainY }]) => [
              key,
              { phase, subsidence, terrainY },
            ]),
          ),
        };
        await writeFile(
          test.info().outputPath('downfall-trace.json'),
          JSON.stringify(report, null, 2),
        );
        for (const phase of NUMENOR_DOWNFALL_CHECKPOINTS) {
          const frame = downfall.frames[String(phase)];
          if (frame)
            await writeFile(
              test.info().outputPath('downfall-' + phase + '.png'),
              Buffer.from(frame.png.split(',')[1], 'base64'),
            );
          expect(frame, 'missing rendered Downfall frame: ' + phase).toBeDefined();
          expect(frame.phase).toBeCloseTo(phase, 6);
          expect(frame.terrainY).toBeCloseTo(numenorSubsidence(phase), 4);
          expect(frame.subsidence).toBeCloseTo(frame.terrainY, 4);
        }
        // Original terrain transform and travelling ocean share the same
        // authored phase, not an inferred progress-bar value.
        expect(
          downfall.local.every(
            ({ phase, subsidence, terrainY }) =>
              Math.abs(subsidence - numenorSubsidence(phase)) < 0.0001 &&
              Math.abs(terrainY - subsidence) < 0.0001,
          ),
        ).toBe(true);
        const ratios = await waterRatios(
          page,
          [frames['early-geography'].png, frames['mid-geography'].png],
          'viewport' in item ? downfallPortraitRegions : downfallDesktopRegions,
        );
        const [beforeWater, afterWater] = ratios;
        expect(beforeWater['island']).toBeLessThan(0.8);
        expect(afterWater['island']).toBeGreaterThan(0.9);
        expect(afterWater['island'] - beforeWater['island']).toBeGreaterThan(0.25);
        for (const sample of ratios) {
          expect(sample['middleEarth']).toBeLessThan(0.2);
          expect(sample['ocean']).toBeGreaterThan(0.8);
        }
        await test.info().attach('visible-numenor-shoreline', {
          body: JSON.stringify(ratios),
          contentType: 'application/json',
        });
        // Returning to the real geographical atlas still moves through the
        // original flat shape, the rounded world, and its final resting field.
        for (const phase of [0.3, 0.65, 0.86, 1]) {
          expect(
            downfall.world.some(
              (picture) =>
                Math.abs(picture.phase - phase) < 0.001 &&
                (phase === 0.86 ? picture.curvature > 0.0001 : picture.curvature === 0),
            ),
          ).toBe(true);
        }
      }
      if (item.stage === 'wrath-local') {
        const localPhases = await page.evaluate(
          () => (window as unknown as { __wrathFrames: number[] }).__wrathFrames,
        );
        // Mandatory visible local shots must actually be submitted, not just a
        // covered entry followed by the map when a slow GPU leaps in time.
        for (const phase of [0.24, 0.36, WRATH_IMPACT_CHECKPOINT, 0.45, 0.55, 0.6]) {
          // The fortress shader now receives its own destruction clock, not
          // the actual camera/dragon clock. Assert its submitted corresponding
          // value, including the mandatory nose-contact frame.
          const mapped = wrathCollapseScenePhase(phase);
          expect(localPhases.some((actual) => Math.abs(actual - mapped) < 0.001)).toBe(true);
        }
        const ratios = await waterRatios(
          page,
          names.map((name) => frames[name].png),
          'viewport' in item ? wrathPortraitRegions : wrathDesktopRegions,
        );
        const [early, mid, late] = ratios;
        expect(early['lowland']).toBeLessThan(0.3);
        expect(mid['lowland']).toBeGreaterThan(0.7);
        expect(late['lowland']).toBeGreaterThan(0.7);
        expect(early['northernBasin']).toBeLessThan(0.3);
        expect(mid['northernBasin']).toBeLessThan(0.3);
        expect(late['northernBasin']).toBeGreaterThan(0.65);
        for (const row of ratios) {
          expect(row['lindon']).toBeLessThan(0.3);
          expect(row['ocean']).toBeGreaterThan(0.8);
        }
        await test.info().attach('visible-shoreline-regions', {
          body: JSON.stringify(ratios),
          contentType: 'application/json',
        });
      }
      const trace = await page.evaluate(
        () =>
          (
            window as unknown as {
              __geographyTrace: { phase: number; event: number; marker: number }[];
            }
          ).__geographyTrace,
      );
      const draws = trace.filter((draw) => draw.event === item.event);
      expect(draws.length).toBeGreaterThan(4);
      if (item.stage === 'lamps-local') {
        const lights = await lampLightDraws(page);
        const geographyLights = lights.filter(({ afterLocal }) => afterLocal);
        expect(geographyLights.some(({ phase }) => Math.abs(phase - item.start) < 0.001)).toBe(
          true,
        );
        expect(
          geographyLights.every(
            ({ lamps, beacons }) => lamps === 0 && beacons.every((value) => value === 0),
          ),
        ).toBe(true);
        // The pre-cut ground remains illuminated; only the successful local
        // stage's subsequent panorama must not reactivate either live lamp.
        expect(
          lights.some(
            ({ afterLocal, beacons }) => !afterLocal && beacons.every((value) => value > 0.5),
          ),
        ).toBe(true);
        await test.info().attach('lamp-light-draws', {
          body: JSON.stringify(lights),
          contentType: 'application/json',
        });
      }
      for (const fraction of [0, 0.5, 0.8, 1]) {
        const expected = item.start + (1 - item.start) * fraction;
        expect(
          draws.some(
            ({ phase, marker }) =>
              Math.abs(phase - expected) < 0.001 && Math.abs(marker - phase) < 0.001,
          ),
        ).toBe(true);
      }
    },
  );
}

async function lampLightDraws(page: Page): Promise<LampLightDraw[]> {
  return page.evaluate(() => (window as unknown as { __lampLights: LampLightDraw[] }).__lampLights);
}

test('global-only Lamps fallback retains the original lit-to-dark progression', async ({
  page,
}) => {
  await installGeographyAudit(page, 0.35, 1);
  await openAtlas(page, 'lamps-local', 'YL-900', { width: 1100, height: 690 });
  const gate = await controlStageModule(page, 'arda-local-fall-of-lamps-stage', 'reject');
  await page.getByRole('button', { name: 'Дерева', exact: true }).click();
  await expect.poll(gate.delivered, { timeout: 30_000 }).toBeGreaterThan(0);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'fallback', {
    timeout: 45_000,
  });
  await expect(scene(page)).toBeHidden({ timeout: 120_000 });
  const lights = await lampLightDraws(page);
  expect(lights.length).toBeGreaterThan(5);
  expect(lights.every(({ afterLocal }) => !afterLocal)).toBe(true);
  expect(
    lights.some(
      ({ phase, beacons, lamps }) =>
        Math.abs(phase - 0.24) < 0.001 && lamps > 0.9 && beacons.every((v) => v > 0.5),
    ),
  ).toBe(true);
  expect(
    lights.some(
      ({ phase, beacons, lamps }) =>
        Math.abs(phase - 0.755) < 0.001 && lamps === 0 && beacons.every((v) => v === 0),
    ),
  ).toBe(true);
  const frames = await page.evaluate(
    () =>
      (window as unknown as { __geographyFrames: Record<string, { phase: number; png: string }> })
        .__geographyFrames,
  );
  for (const label of ['fallback-lit', 'fallback-dark']) {
    expect(frames[label], label).toBeDefined();
    const body = Buffer.from(frames[label].png.split(',')[1], 'base64');
    await test.info().attach(label, { body, contentType: 'image/png' });
    await import('node:fs/promises').then(({ writeFile }) =>
      writeFile(test.info().outputPath(label + '.png'), body),
    );
  }
  expect(frames['fallback-lit'].png).not.toBe(frames['fallback-dark'].png);
});
