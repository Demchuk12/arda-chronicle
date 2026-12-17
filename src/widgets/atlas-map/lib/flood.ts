// Start in the open ocean. An isolated lake cannot start a second flood.
export function floodArrival(
  width: number,
  elevation: Int16Array,
  submerged: Uint8Array,
  reach: number,
) {
  const size = elevation.length;
  const ocean = new Int32Array(size);
  const time = new Uint16Array(size).fill(65535);
  const limit = reach * 10;
  const buckets: number[][] = Array.from({ length: limit + 1 }, () => []);
  const arrival = new Uint8Array(size);
  const offsets = [-width, width, 1, -1, -width - 1, -width + 1, width - 1, width + 1];
  let tail = 1;
  time[0] = 0;

  function spread(i: number, clock: number) {
    const x = i % width;
    for (let step = 0; step < (clock ? 8 : 4); step++) {
      const next = i + offsets[step];
      if (next < 0 || next >= size || time[next] <= clock || Math.abs((next % width) - x) > 1)
        continue;
      if (!clock && elevation[next] < 0) {
        time[next] = 0;
        ocean[tail++] = next;
      } else if (submerged[next]) {
        const height = Math.max(0, elevation[next]);
        const travel = Math.round((step < 4 ? 10 : 14) * (0.59 + height * 0.044));
        const sill = Math.round((height * limit) / 108);
        const candidate = Math.min(limit, Math.max(clock + travel, sill));
        if (time[next] <= candidate) continue;
        time[next] = candidate;
        buckets[candidate].push(next);
      }
    }
  }

  for (let head = 0; head < tail; head++) spread(ocean[head], 0);
  for (let t = 1; t <= limit; t++) {
    for (const i of buckets[t]) {
      if (time[i] !== t) continue;
      arrival[i] = Math.max(1, Math.round((t * 255) / limit));
      spread(i, t);
    }
  }
  return arrival;
}
