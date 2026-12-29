import { mistyHeights, mistyWeight, regionalHeights } from './regional-heights';
import { floodArrival } from './flood';
import { bakeLight } from './sunlight';
import {
  packChannel,
  packRiver,
  type TerrainWindow,
  type TerrainWorkerRequest,
  type TerrainWorkerResponse,
} from './terrain-field';
import { existsAt, WORLD, type Atlas, type Existence } from '@entities/atlas';
import { STATE_DATES, terrainGeography, type TerrainState } from './state-dates';

// Regional ridges extend from the central highlands along the island's arms.
const numenorRidges = [
  { x: -606, y: 693, length: 63, width: 18, rise: 23, angle: -0.21 },
  { x: -472, y: 663, length: 49, width: 15, rise: 26, angle: 1.31 },
  { x: -354, y: 710, length: 55, width: 16, rise: 15, angle: -0.36 },
  { x: -343, y: 815, length: 58, width: 17, rise: 12, angle: 0.29 },
  { x: -550, y: 881, length: 53, width: 19, rise: 22, angle: -0.65 },
].map((ridge) => ({ ...ridge, east: Math.cos(ridge.angle), north: Math.sin(ridge.angle) }));

// Foothill terraces stepping from Eldamar to the Pelóri, Túna in Calacirya and the hills of Tol Eressëa.
const eldamarRidges = [
  { x: -975, y: 692, length: 58, width: 22, rise: 15, angle: -1.12 },
  { x: -978, y: 818, length: 54, width: 20, rise: 16, angle: 0.85 },
  { x: -1035, y: 775, length: 18, width: 14, rise: 12, angle: 0.12 },
  { x: -857, y: 726, length: 38, width: 24, rise: 8, angle: -0.42 },
  { x: -846, y: 706, length: 24, width: 17, rise: 5, angle: 0.55 },
].map((ridge) => ({ ...ridge, east: Math.cos(ridge.angle), north: Math.sin(ridge.angle) }));

// Gentle hills bordering the western shore of the Sea of Rhûn (Dorwinion).
const rhunHills = [
  { x: 1756, y: 598, length: 44, width: 22, rise: 11, angle: 0.62 },
  { x: 1774, y: 632, length: 34, width: 18, rise: 9, angle: 0.25 },
].map((ridge) => ({ ...ridge, east: Math.cos(ridge.angle), north: Math.sin(ridge.angle) }));

// Low hills that the books name in Eriador. Their outlines are an artistic reconstruction.
const eriadorHills = [
  // Hills of Evendim west of the lake.
  { x: 544, y: 350, length: 38, width: 14, rise: 12, angle: 1.35 },
  // North Downs run north-east from Fornost.
  { x: 676, y: 378, length: 42, width: 15, rise: 12, angle: -0.5 },
  { x: 706, y: 350, length: 40, width: 14, rise: 11, angle: -0.85 },
  // Weather Hills run north from Amon Sûl.
  { x: 752, y: 402, length: 30, width: 12, rise: 14, angle: 1.7 },
  { x: 764, y: 352, length: 32, width: 12, rise: 12, angle: 1.3 },
  // South Downs.
  { x: 706, y: 556, length: 42, width: 15, rise: 11, angle: 0.24 },
  { x: 752, y: 582, length: 34, width: 13, rise: 9, angle: 0.6 },
  // White Downs, Far Downs and the Tower Hills west of the Shire.
  { x: 494, y: 510, length: 32, width: 11, rise: 10, angle: 1.42 },
  { x: 474, y: 556, length: 30, width: 11, rise: 9, angle: 1.9 },
  { x: 458, y: 496, length: 19, width: 10, rise: 12, angle: 1.1 },
  // Broken country of Rhudaur and the Ettenmoors.
  { x: 838, y: 406, length: 40, width: 17, rise: 13, angle: 0.9 },
  { x: 872, y: 352, length: 44, width: 19, rise: 15, angle: -0.7 },
  { x: 822, y: 340, length: 36, width: 16, rise: 12, angle: 0.35 },
  { x: 552, y: 325, length: 34, width: 17, rise: 15, angle: 1.15 },
  { x: 756, y: 452, length: 32, width: 14, rise: 16, angle: 1.42 },
  { x: 656, y: 518, length: 24, width: 13, rise: 10, angle: 0.48 },
].map((ridge) => ({ ...ridge, east: Math.cos(ridge.angle), north: Math.sin(ridge.angle) }));

// The mountains of Mirkwood stand inside the forest, north of its middle.
const greenwoodRidges = [
  { x: 1352, y: 292, length: 42, width: 17, rise: 19, angle: 0.22 },
  { x: 1398, y: 314, length: 38, width: 16, rise: 22, angle: 0.55 },
  { x: 1434, y: 346, length: 34, width: 14, rise: 15, angle: 0.8 },
  // The bare height of Amon Lanc under Dol Guldur.
  { x: 1268, y: 528, length: 11, width: 9, rise: 16, angle: 0.4 },
].map((ridge) => ({ ...ridge, east: Math.cos(ridge.angle), north: Math.sin(ridge.angle) }));

// The Morgai, a lower inner wall under the Ephel Dúath, and slag hills of Gorgoroth.
const mordorRidges = [
  { x: 1432, y: 862, length: 62, width: 10, rise: 17, angle: 1.5 },
  { x: 1438, y: 962, length: 64, width: 10, rise: 18, angle: 1.62 },
  { x: 1430, y: 1050, length: 50, width: 10, rise: 15, angle: 1.45 },
  { x: 1510, y: 852, length: 40, width: 12, rise: 8, angle: 0.5 },
  { x: 1642, y: 910, length: 46, width: 13, rise: 9, angle: -0.4 },
  { x: 1500, y: 1010, length: 42, width: 12, rise: 7, angle: 0.2 },
  { x: 1668, y: 1000, length: 38, width: 13, rise: 8, angle: 0.75 },
].map((ridge) => ({ ...ridge, east: Math.cos(ridge.angle), north: Math.sin(ridge.angle) }));

function lattice(x: number, y: number) {
  const mixed = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  const spread = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((spread ^ (spread >>> 16)) >>> 0) / 4294967296;
}

/** Smooth noise from -1 to 1 with one knot per map unit. */
function rolling(x: number, y: number) {
  const col = Math.floor(x),
    row = Math.floor(y);
  const u = (x - col) ** 2 * (3 - 2 * (x - col)),
    v = (y - row) ** 2 * (3 - 2 * (y - row));
  const north = lattice(col, row) * (1 - u) + lattice(col + 1, row) * u;
  const south = lattice(col, row + 1) * (1 - u) + lattice(col + 1, row + 1) * u;
  return 2 * (north * (1 - v) + south * v) - 1;
}

// Twin rocky heights of Tolfalas and the fortified headland of Umbar.
const belfalasRidges = [
  { x: 1158, y: 1354, length: 22, width: 13, rise: 22, angle: -0.35 },
  { x: 1336, y: 1496, length: 28, width: 12, rise: 14, angle: 0.14 },
].map((ridge) => ({ ...ridge, east: Math.cos(ridge.angle), north: Math.sin(ridge.angle) }));

function ridgeRelief(
  ridges: typeof numenorRidges,
  x: number,
  y: number,
  shore: number,
  foothills: number,
  channel: number,
) {
  let ridgeHeight = 0;
  for (const ridge of ridges) {
    const dx = x - ridge.x;
    const dy = y - ridge.y;
    const along = (dx * ridge.east + dy * ridge.north) / ridge.length;
    const across = (-dx * ridge.north + dy * ridge.east) / ridge.width;
    const envelope = Math.max(0, 1 - along ** 2 - (across + 1.4 * foothills) ** 2);
    ridgeHeight = Math.max(ridgeHeight, ridge.rise * envelope ** 2);
  }
  return ridgeHeight * Math.min(1, shore / 9) * (1 - 0.72 * channel);
}

// Two chamfer sweeps give a continuous distance to both sides of every shoreline.
function distances(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  inside: boolean,
  propagate = false,
) {
  const field = new Float32Array(width * height);
  for (let i = 0; i < field.length; i++) field[i] = mask[i * 4 + 3] > 127 === inside ? 0 : 65535;
  for (const direction of [1, -1]) {
    const stride = direction * width;
    for (let row = 1; row < height; row++) {
      const y = direction === 1 ? row : height - 1 - row;
      for (let col = 1; col < width - 1; col++) {
        const i = y * width + (direction === 1 ? col : width - 1 - col);
        const old = field[i];
        field[i] = Math.min(
          field[i],
          field[i - direction] + 1,
          field[i - stride] + 1,
          field[i - stride - 1] + 1.414,
          field[i - stride + 1] + 1.414,
        );
        if (propagate && old > field[i]) {
          const nearest =
            field[i - direction] + 1 <= field[i] + 0.001
              ? i - direction
              : field[i - stride] + 1 <= field[i] + 0.001
                ? i - stride
                : field[i - stride - 1] < field[i - stride + 1]
                  ? i - stride - 1
                  : i - stride + 1;
          mask[i * 4] = mask[nearest * 4];
        }
      }
    }
  }
  return field;
}

// Blend the heights of adjoining ranges across the nearest-ridge boundary.
// Rolling sums keep the filter cost independent of the current tile scale.
function blendProfiles(mask: Uint8ClampedArray, width: number, height: number, radius: number) {
  const row = new Float32Array(Math.max(width, height));
  function pass(lines: number, length: number, step: number, stride: number) {
    for (let line = 0; line < lines; line++) {
      const start = line * stride;
      let sum = 0;
      for (let k = 0; k < length; k++) row[k] = mask[start + k * step];
      for (let k = -radius; k < length; k++) {
        if (k + radius < length) sum += row[k + radius];
        if (k > radius) sum -= row[k - radius - 1];
        if (k >= 0) {
          const count = Math.min(length, k + radius + 1) - Math.max(0, k - radius);
          mask[start + k * step] = sum / count;
        }
      }
    }
  }
  pass(height, width, 4, width * 4);
  pass(width, height, width * 4, 4);
}

async function bake(
  atlas: Atlas,
  terrain: TerrainState,
  width: number,
  terrainBase: string,
  region?: TerrainWindow,
) {
  const state = terrainGeography(terrain);
  const area = region ?? WORLD;
  const height = Math.round((width * area.height) / area.width);
  const scale = width / area.width;
  const regional = regionalHeights(state, area, width, height, terrainBase);
  const mistyRange = mistyHeights(state, area, width, height, terrainBase);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(scale, scale);
  ctx.translate(-area.x, -area.y);
  ctx.fillStyle = 'white';
  ctx.strokeStyle = 'white';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const read = () => {
    const pixels = ctx.getImageData(0, 0, width, height).data;
    ctx.clearRect(area.x, area.y, area.width, area.height);
    return pixels;
  };
  const date = STATE_DATES[terrain];
  // Anything without dates belongs to the world after the Lamps.
  const stands = ({ exists }: { exists?: Existence }) =>
    existsAt(exists, date) && (state !== 'lamps' || !!exists);
  const drownedCoast = state !== 'lamps' && state !== 'trees' && state !== 'beleriand';
  for (const coast of atlas.coasts)
    if (existsAt(coast.exists, date)) ctx.fill(new Path2D(coast.d), 'evenodd');
  const land = read();
  const seaDistance = distances(land, width, height, false);
  const landDistance = distances(land, width, height, true);
  for (const range of atlas.ranges) {
    if (!stands(range)) continue;
    ctx.strokeStyle = 'rgb(' + Math.min(255, range.size * 12) + ' 0 0)';
    ctx.beginPath();
    for (const [x, y] of range.points) ctx.lineTo(x, y);
    const [x, y] = range.points[0];
    if (range.points.length === 1) ctx.lineTo(x + 0.1, y);
    ctx.lineWidth = range.size * 0.45;
    ctx.stroke();
  }
  const ridgeMask = read();
  const ridge = distances(ridgeMask, width, height, true, true);
  blendProfiles(ridgeMask, width, height, Math.round(scale * 8));
  for (const forest of atlas.forests) {
    if (!stands(forest)) continue;
    for (const [x, y] of forest.points) {
      ctx.beginPath();
      ctx.arc(x, y, forest.reach ?? 17, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'white';
  const trees = distances(read(), width, height, true);
  for (const river of atlas.rivers) {
    if (!stands(river)) continue;
    ctx.lineWidth = river.width;
    const channel = new Path2D(river.d);
    if ('filled' in river && river.filled) ctx.fill(channel);
    ctx.stroke(channel);
  }
  const streams = read();
  const valley = distances(streams, width, height, true);
  const depths = scale > 1 ? distances(streams, width, height, false) : undefined;
  const floodState = !region && (state === 'beleriand' || state === 'numenor');
  const elevation = floodState ? new Int16Array(width * height) : undefined;
  const heights = await regional;
  const misty = await mistyRange;
  const surface = new Float32Array(width * height);
  const pixels = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const coverage = land[i * 4 + 3] / 255;
    const distance = seaDistance[i] - landDistance[i];
    const shore = (distance - Math.sign(distance) + coverage - 0.5) / scale;
    const x = (i % width) / scale + area.x;
    const y = Math.floor(i / width) / scale + area.y;
    const foothills = Math.sin(x * 0.055 + y * 0.093) * 0.14 + Math.sin(x * 0.12 - y * 0.037) * 0.1;
    const profile = ridgeMask[4 * i] / 255;
    // A narrow crest sits above broad foothills. Falloff reaches zero before
    // the next range so minor spurs can join a taller ridge naturally.
    const peak = Math.max(0, 1 - ridge[i] / (scale * (29 + 63 * profile)));
    const channel = Math.max(0, 1 - valley[i] / (scale * 13));
    const lowland = Math.min(16, shore * 0.26) * (1 - 0.32 * channel);
    let summit = peak * peak * (17 + 64 * profile) * (1 + 1.08 * foothills) * (1 - 0.52 * channel);
    // Fade the tiles into the procedural range. Keep shore and flood logic shared.
    if (heights) summit += (heights.elevation[i] - summit) * heights.weight[i];
    let altitude =
      shore < 0 ? Math.max(-100, shore * 0.55) : lowland + Math.min(1, shore / 36) * summit;
    // Valley walls keep any range clear of the rivers that cross it.
    altitude = Math.min(altitude, 17 + (valley[i] / scale) * (3.2 + 4 * foothills));
    if ((state === 'beleriand' || state === 'trees') && x > -230 && x < 160 && y > 85 && y < 880) {
      if (shore > 0) {
        // Tumladen sits as a sheltered green vale inside the Echoriath, with Amon Gwareth at its centre.
        const vale = Math.max(0, 1 - ((x - 84) / 21) ** 2 - ((y - 335) / 19) ** 2);
        const gwareth = Math.max(0, 1 - ((x - 83) / 6.5) ** 2 - ((y - 337) / 6.5) ** 2);
        altitude = altitude * (1 - 0.58 * vale) + 8 * gwareth;
      } else {
        // Shallow banks line the Falas havens and the mouths of Sirion.
        const falasBank = Math.max(0, 1 - ((x + 190) / 42) ** 2 - ((y - 662) / 44) ** 2);
        const balarBank = Math.max(0, 1 - ((x - 52) / 56) ** 2 - ((y - 842) / 42) ** 2);
        altitude *= 1 - Math.max(0.62 * falasBank, 0.66 * balarBank);
      }
    }
    if (drownedCoast && shore < 0 && x >= -120 && x < 470 && y > 158 && y < 660) {
      // The shelf follows the drowned foothills. Keep the centre of the
      // Gulf of Lune deeper so it still reads as a navigable channel.
      const shelf = Math.max(0, 1 - ((x - 204) / 285) ** 2 - ((y - 345) / 240) ** 2);
      const gulfCentre = 521 - 14 * Math.cos((x - 320) / 59);
      const channelDepth = Math.exp(-((y - gulfCentre) ** 2) / 155);
      altitude *= 1 - 0.77 * shelf * (1 - 0.84 * channelDepth);
    }
    const amanPresent = state !== 'lamps' && state !== 'exile' && state !== 'renewed';
    if (amanPresent && x > -1085 && x < -780 && y > 580 && y < 905) {
      if (shore > 0) {
        altitude += ridgeRelief(eldamarRidges, x, y, shore, foothills, channel);
      } else {
        // Shallow banks hug Eldamar's coves and Tol Eressëa, parted by a navigable strait.
        const alqualonde = Math.max(0, 1 - ((x + 924) / 34) ** 2 - ((y - 708) / 30) ** 2);
        const calaciryaBay = Math.max(0, 1 - ((x + 972) / 48) ** 2 - ((y - 774) / 28) ** 2);
        const eresseaShelf = Math.max(0, 1 - ((x + 852) / 68) ** 2 - ((y - 726) / 56) ** 2);
        const straitCentre = -905 - 9 * Math.sin((y - 725) / 34);
        const straitDepth = Math.exp(-((x - straitCentre) ** 2) / 95);
        const bank = Math.max(0.68 * alqualonde, 0.72 * calaciryaBay, 0.56 * eresseaShelf);
        altitude *= 1 - bank * (1 - 0.78 * straitDepth);
      }
    }
    if (shore > 12 && altitude < 34) {
      // Open country rolls a little. River valleys and the Pelennor stay level.
      const open =
        Math.min(1, (shore - 12) / 40) * (1 - channel) * Math.min(1, (34 - altitude) / 14);
      const swell = 0.68 * rolling(x / 31, y / 31) + 0.32 * rolling(y / 13 + 57, x / 13);
      altitude += 3.4 * open * swell;
    }
    if (state !== 'lamps' && shore > 0) {
      // Uneven crests keep the hills from looking like smooth mounds.
      const crest = 1 + 0.34 * rolling(x / 9, y / 9) + 0.2 * rolling(y / 4.2, x / 4.2 + 31);
      if (x > 430 && x < 920 && y > 280 && y < 620)
        altitude += crest * ridgeRelief(eriadorHills, x, y, shore, foothills, channel);
      if (x > 1250 && x < 1475 && y > 268 && y < 545)
        altitude += crest * ridgeRelief(greenwoodRidges, x, y, shore, foothills, channel);
      if (x > 1410 && x < 1715 && y > 790 && y < 1110)
        altitude += crest * ridgeRelief(mordorRidges, x, y, shore, foothills, channel);
    }
    if (drownedCoast && shore < 0 && x > 325 && x < 610 && y > -35 && y < 210) {
      // Glacial shallows line the enclosed Icebay of Forochel.
      const icebay = Math.max(0, 1 - ((x - 456) / 145) ** 2 - ((y - 76) / 118) ** 2);
      altitude *= 1 - 0.54 * icebay;
    }
    if (drownedCoast && x > 995 && x < 1435 && y > 1150 && y < 1590) {
      if (shore > 0) {
        altitude += ridgeRelief(belfalasRidges, x, y, shore, foothills, channel);
      } else {
        // Shallow banks shelter Cobas Haven, Ethir Anduin, the Harnen mouth and Umbar's firth.
        const cobas = Math.max(0, 1 - ((x - 1018) / 34) ** 2 - ((y - 1192) / 34) ** 2);
        const ethir = Math.max(0, 1 - ((x - 1178) / 58) ** 2 - ((y - 1296) / 32) ** 2);
        const harnen = Math.max(0, 1 - ((x - 1388) / 28) ** 2 - ((y - 1384) / 24) ** 2);
        const umbar = Math.max(0, 1 - ((x - 1368) / 48) ** 2 - ((y - 1528) / 28) ** 2);
        altitude *= 1 - Math.max(0.62 * cobas, 0.58 * ethir, 0.66 * harnen, 0.68 * umbar);
      }
    }
    if (state !== 'lamps' && x > 1705 && x < 1915 && y > 495 && y < 665) {
      if (shore > 0) {
        altitude += ridgeRelief(rhunHills, x, y, shore, foothills, channel);
      } else {
        // Shallow delta shoals fan out where the Celduin enters the Sea of Rhûn.
        const celduinBank = Math.max(0, 1 - ((x - 1756) / 36) ** 2 - ((y - 546) / 26) ** 2);
        altitude *= 1 - 0.72 * celduinBank;
      }
    }
    if (state === 'numenor' && x > -685 && x < -225 && y > 560 && y < 965) {
      if (shore > 0) {
        altitude += ridgeRelief(numenorRidges, x, y, shore, foothills, channel);
      } else {
        // Sheltered bays retain shallow banks along the two river mouths.
        const eldanna = Math.max(0, 1 - ((x + 563) / 54) ** 2 - ((y - 790) / 33) ** 2);
        const siril = Math.max(0, 1 - ((x + 465) / 38) ** 2 - ((y - 871) / 28) ** 2);
        altitude *= 1 - Math.max(0.63 * eldanna, 0.71 * siril);
      }
    }
    surface[i] = Math.max(0, altitude);
    if (misty && misty[4 * i + 3]) {
      // The shader draws the Misty Mountains from their own tile, so they must cast its shadows.
      const relief = misty[4 * i] / 2 + misty[4 * i + 1] / 512;
      surface[i] += (relief - surface[i]) * mistyWeight(x, y) * Math.min(1, surface[i] / 12);
    }
    // The Pelennor is levelled in landscape.ts. Mindolluin must not shade it as a slope.
    const terrace = ((x - 1250) / 34) ** 2 + ((y - 944) / 31) ** 2;
    if (terrace < 1.32) surface[i] = Math.min(surface[i], 17 + 60 * Math.max(0, terrace - 0.6));
    if (elevation) elevation[i] = Math.floor(altitude * (1 - 0.7 * channel));
    const packed = Math.min(65535, Math.round(32768 + altitude * 256));
    pixels[4 * i] = packed >> 8;
    pixels[4 * i + 1] = packed & 255;
    pixels[4 * i + 2] = Math.max(0, 255 - (trees[i] / scale) * 8);
    const wet = streams[4 * i + 3];
    if (depths) {
      const bank = depths[i] - valley[i];
      const covered = wet / 255;
      const shore = (bank - Math.sign(bank) + covered - 0.5) / scale;
      pixels[4 * i + 3] = packChannel(shore, covered / scale);
    } else pixels[4 * i + 3] = packRiver(valley[i] / scale, wet);
  }
  let arrival: Uint8Array | undefined;
  if (elevation) {
    const date = STATE_DATES[state === 'beleriand' ? 'remnants' : 'exile'];
    for (const coast of atlas.coasts)
      if (existsAt(coast.exists, date)) ctx.fill(new Path2D(coast.d), 'evenodd');
    const future = read();
    const submerged = new Uint8Array(elevation.length);
    for (let i = 0; i < submerged.length; i++) {
      if (future[i * 4 + 3] < 128 && elevation[i] >= 0) submerged[i] = 1;
    }
    arrival = floodArrival(
      width,
      elevation,
      submerged,
      Math.round(scale * (state === 'beleriand' ? 680 : 105)),
    );
  }
  return {
    width,
    height,
    pixels,
    region,
    arrival,
    light: bakeLight(surface, width, height, scale),
  };
}

let atlas: Atlas | undefined;
let terrainBase = '';

self.onmessage = async ({ data }: { data: TerrainWorkerRequest }) => {
  if (data.kind === 'init') {
    atlas = data.atlas;
    terrainBase = data.terrainBase;
    return;
  }
  const { id, request } = data;
  try {
    if (!atlas) throw new Error('Terrain worker is not initialized.');
    const field = await bake(atlas, request.state, request.width, terrainBase, request.region);
    const transfer = [field.pixels.buffer, field.light.buffer as ArrayBuffer];
    if (field.arrival) transfer.push(field.arrival.buffer as ArrayBuffer);
    const response: TerrainWorkerResponse = {
      id,
      field: { state: request.state, stage: request.stage, ...field },
    };
    self.postMessage(response, { transfer });
  } catch (error) {
    const response: TerrainWorkerResponse = {
      id,
      error: error instanceof Error ? error.message : String(error),
    };
    self.postMessage(response);
  }
};
