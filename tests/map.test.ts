import { generateDungeon, isWalkable, getRandomFloorPosition, TileType, renderMapToString } from '../src/engine/map';

describe('Map Generation (F001)', () => {
  test('generates a 50x30 map with at least 5 rooms', () => {
    const map = generateDungeon(50, 30, 1, 8);

    expect(map.width).toBe(50);
    expect(map.height).toBe(30);
    expect(map.rooms.length).toBeGreaterThanOrEqual(5);
  });

  test('all rooms are connected by corridors', () => {
    const map = generateDungeon(50, 30, 1, 6);

    // Use flood fill from first room to verify connectivity
    const visited = new Set<string>();
    const queue: { x: number; y: number }[] = [];

    // Start from center of first room
    if (map.rooms.length > 0) {
      const startRoom = map.rooms[0];
      const startX = Math.floor(startRoom.x + startRoom.width / 2);
      const startY = Math.floor(startRoom.y + startRoom.height / 2);
      queue.push({ x: startX, y: startY });
    }

    // Flood fill
    while (queue.length > 0) {
      const { x, y } = queue.shift()!;
      const key = `${x},${y}`;

      if (visited.has(key)) continue;
      if (!isWalkable(map, x, y)) continue;

      visited.add(key);

      queue.push({ x: x + 1, y });
      queue.push({ x: x - 1, y });
      queue.push({ x, y: y + 1 });
      queue.push({ x, y: y - 1 });
    }

    // Check that we can reach a point in every room
    for (const room of map.rooms) {
      const centerX = Math.floor(room.x + room.width / 2);
      const centerY = Math.floor(room.y + room.height / 2);
      const key = `${centerX},${centerY}`;
      expect(visited.has(key)).toBe(true);
    }
  });

  test('map has clear wall boundaries', () => {
    const map = generateDungeon(50, 30, 1, 6);

    // Check that edges are walls
    for (let x = 0; x < map.width; x++) {
      expect(map.tiles[0][x].type).toBe(TileType.Wall);
      expect(map.tiles[map.height - 1][x].type).toBe(TileType.Wall);
    }
    for (let y = 0; y < map.height; y++) {
      expect(map.tiles[y][0].type).toBe(TileType.Wall);
      expect(map.tiles[y][map.width - 1].type).toBe(TileType.Wall);
    }
  });

  test('getRandomFloorPosition returns valid floor tile', () => {
    const map = generateDungeon(50, 30, 1, 6);
    const pos = getRandomFloorPosition(map);

    expect(pos).not.toBeNull();
    if (pos) {
      const tile = map.tiles[pos.y][pos.x];
      expect(tile.type).toBe(TileType.Floor);
    }
  });

  test('stairs are placed in the dungeon', () => {
    const map = generateDungeon(50, 30, 1, 6);

    let hasStairs = false;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (map.tiles[y][x].type === TileType.StairsDown) {
          hasStairs = true;
          break;
        }
      }
    }
    expect(hasStairs).toBe(true);
  });

  test('renderMapToString produces valid output', () => {
    const map = generateDungeon(50, 30, 1, 6);
    const rendered = renderMapToString(map);

    const lines = rendered.trim().split('\n');
    expect(lines.length).toBe(30);
    expect(lines[0].length).toBe(50);

    // Should contain walls and floors
    expect(rendered).toContain('#');
    expect(rendered).toContain('.');
  });
});
