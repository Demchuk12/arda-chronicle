// A coastal arrival field, not just distance to water. Flooding begins in the
// connected open ocean, follows low ground, and reaches a basin only after
// overtopping its lowest accessible sill. Land retained by the final map is a
// barrier, including the highlands/islets surviving the War of Wrath.
export function floodArrival(
  width: number,
  elevation: Int16Array,
  submerged: Uint8Array,
  reach: number,
) {
  const size = elevation.length;
  const arrival = new Uint8Array(size);
  if (!size || elevation[0] >= 0) return arrival;

  const ocean = new Int32Array(size);
  const unset = 0xffffffff;
  const time = new Uint32Array(size).fill(unset);
  const reference = Math.max(1, reach * 10);
  // Integer-cost Dijkstra: sparse buckets grow to the real travel time. Capping
  // every long path at a fixed horizon made remote valleys drown together.
  const buckets: (number[] | undefined)[] = [];
  const offsets = [-width, width, 1, -1, -width - 1, -width + 1, width - 1, width + 1];
  let tail = 1;
  let lastClock = 0;
  let lastLand = 0;
  time[0] = 0;

  const traversable = (i: number) => elevation[i] < 0 || !!submerged[i];

  function spread(i: number, clock: number) {
    const x = i % width;
    for (let step = 0; step < (clock ? 8 : 4); step++) {
      const next = i + offsets[step];
      const dx = (next % width) - x;
      if (next < 0 || next >= size || time[next] <= clock || Math.abs(dx) > 1) continue;
      if (!clock && elevation[next] < 0) {
        time[next] = 0;
        ocean[tail++] = next;
        continue;
      }
      if (!traversable(next)) continue;
      // A diagonal cannot squeeze through the touching corners of two
      // surviving ridges. The new coast stays a continuous physical barrier.
      if (step >= 4 && !traversable(i + dx) && !traversable(next - dx)) continue;
      const height = Math.max(0, elevation[next]);
      const travel = Math.max(1, Math.round((step < 4 ? 10 : 14) * (0.57 + height * 0.052)));
      // Sills matter more than sheer distance: nearby high ridges wait while
      // the flood follows a river valley deeper into the country.
      const sill = Math.round((height * reference) / 104);
      const candidate = Math.max(clock + travel, sill);
      if (time[next] <= candidate) continue;
      time[next] = candidate;
      (buckets[candidate] ??= []).push(next);
      lastClock = Math.max(lastClock, candidate);
    }
  }

  for (let head = 0; head < tail; head++) spread(ocean[head], 0);
  for (let t = 1; t <= lastClock; t++) {
    const bucket = buckets[t];
    if (!bucket) continue;
    for (const i of bucket) {
      if (time[i] !== t) continue;
      // An isolated lake never seeds the front; once the sea physically
      // reaches it, its water can carry the flood to the opposite bank.
      if (elevation[i] >= 0 && submerged[i]) lastLand = t;
      spread(i, t);
    }
    buckets[t] = undefined;
  }

  // Monotone compression retains differences beyond the reference distance
  // rather than pinning them all to 255. Avoid stretching a tiny flooded
  // pocket across the entire animation.
  const horizon = Math.max(reference * 0.5, lastLand);
  const scale = Math.log1p(horizon / reference);
  for (let i = 0; i < size; i++) {
    if (!submerged[i] || elevation[i] < 0 || time[i] === unset) continue;
    arrival[i] = Math.max(1, Math.round((255 * Math.log1p(time[i] / reference)) / scale));
  }
  return arrival;
}
