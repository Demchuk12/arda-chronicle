import { broadleaf, conifer, plantTrees } from './woodland';

const forests = [
  { points: [[100, 100]] },
  {
    points: [
      [500, 1000],
      [540, 1010],
    ],
  },
] as const;
const everywhere = { x: 0, y: 0, width: 2000, height: 2000 };

it('plants every tree within reach of its forest, the same way each time', () => {
  const { broad, needle } = plantTrees(forests, 40, everywhere);
  expect((broad.length + needle.length) / 3).toBe(120);
  for (const list of [broad, needle])
    for (let i = 0; i < list.length; i += 3) {
      const near = forests
        .flatMap((forest) => [...forest.points])
        .some(([x, y]) => Math.hypot(x - list[i], y - list[i + 1]) <= 21.401);
      expect(near).toBe(true);
      expect(list[i + 2]).toBeGreaterThan(1);
    }
  expect(plantTrees(forests, 40, everywhere)).toEqual({ broad, needle });
});

it('leaves out forests beyond the window', () => {
  const { broad, needle } = plantTrees(forests, 40, { x: 0, y: 0, width: 300, height: 300 });
  expect((broad.length + needle.length) / 3).toBe(40);
});

it('lets conifers rule the north and broad crowns the south', () => {
  const north = plantTrees([forests[0]], 200, everywhere);
  const south = plantTrees([forests[1]], 200, everywhere);
  expect(north.needle.length).toBeGreaterThan(north.broad.length);
  expect(south.broad.length).toBeGreaterThan(south.needle.length);
});

it('keeps the tree models light, because every vertex looks up the terrain', () => {
  for (const tree of [broadleaf(), conifer()])
    expect(tree.attributes['position'].count).toBeLessThan(50);
});
