/**
 * Map Generation
 *
 * Generates procedural dungeon maps with rooms and corridors.
 * Uses a simple room placement algorithm with corridor connections.
 */

export enum TileType {
  Wall = '#',
  Floor = '.',
  Door = '+',
  StairsDown = '>',
  StairsUp = '<',
}

export interface Tile {
  type: TileType;
  visible: boolean;
  explored: boolean;
}

export interface Room {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DungeonMap {
  width: number;
  height: number;
  tiles: Tile[][];
  rooms: Room[];
  level: number;
}

/**
 * Create an empty map filled with walls
 * By default, all tiles are visible (no FOV yet - that's F006)
 */
function createEmptyMap(width: number, height: number): Tile[][] {
  const tiles: Tile[][] = [];
  for (let y = 0; y < height; y++) {
    tiles[y] = [];
    for (let x = 0; x < width; x++) {
      tiles[y][x] = {
        type: TileType.Wall,
        visible: true,  // All visible by default until FOV is implemented
        explored: true, // All explored by default until FOV is implemented
      };
    }
  }
  return tiles;
}

/**
 * Check if a room can be placed without overlapping existing rooms
 */
function canPlaceRoom(tiles: Tile[][], room: Room, padding: number = 1): boolean {
  const startX = room.x - padding;
  const startY = room.y - padding;
  const endX = room.x + room.width + padding;
  const endY = room.y + room.height + padding;

  // Check bounds
  if (startX < 0 || startY < 0 || endX >= tiles[0].length || endY >= tiles.length) {
    return false;
  }

  // Check for overlap with existing floors
  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      if (tiles[y][x].type === TileType.Floor) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Carve out a room in the map
 */
function carveRoom(tiles: Tile[][], room: Room): void {
  for (let y = room.y; y < room.y + room.height; y++) {
    for (let x = room.x; x < room.x + room.width; x++) {
      tiles[y][x].type = TileType.Floor;
    }
  }
}

/**
 * Get the center point of a room
 */
function getRoomCenter(room: Room): { x: number; y: number } {
  return {
    x: Math.floor(room.x + room.width / 2),
    y: Math.floor(room.y + room.height / 2),
  };
}

/**
 * Carve a horizontal corridor
 */
function carveHorizontalCorridor(tiles: Tile[][], x1: number, x2: number, y: number): void {
  const startX = Math.min(x1, x2);
  const endX = Math.max(x1, x2);
  for (let x = startX; x <= endX; x++) {
    if (y >= 0 && y < tiles.length && x >= 0 && x < tiles[0].length) {
      tiles[y][x].type = TileType.Floor;
    }
  }
}

/**
 * Carve a vertical corridor
 */
function carveVerticalCorridor(tiles: Tile[][], y1: number, y2: number, x: number): void {
  const startY = Math.min(y1, y2);
  const endY = Math.max(y1, y2);
  for (let y = startY; y <= endY; y++) {
    if (y >= 0 && y < tiles.length && x >= 0 && x < tiles[0].length) {
      tiles[y][x].type = TileType.Floor;
    }
  }
}

/**
 * Connect two rooms with an L-shaped corridor
 */
function connectRooms(tiles: Tile[][], room1: Room, room2: Room): void {
  const center1 = getRoomCenter(room1);
  const center2 = getRoomCenter(room2);

  // Randomly choose whether to go horizontal-first or vertical-first
  if (Math.random() < 0.5) {
    carveHorizontalCorridor(tiles, center1.x, center2.x, center1.y);
    carveVerticalCorridor(tiles, center1.y, center2.y, center2.x);
  } else {
    carveVerticalCorridor(tiles, center1.y, center2.y, center1.x);
    carveHorizontalCorridor(tiles, center1.x, center2.x, center2.y);
  }
}

/**
 * Generate a random room with size constraints
 */
function generateRandomRoom(
  mapWidth: number,
  mapHeight: number,
  minSize: number = 4,
  maxSize: number = 10
): Room {
  const width = minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
  const height = minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
  const x = 1 + Math.floor(Math.random() * (mapWidth - width - 2));
  const y = 1 + Math.floor(Math.random() * (mapHeight - height - 2));

  return { x, y, width, height };
}

/**
 * Generate a complete dungeon map
 */
export function generateDungeon(
  width: number = 50,
  height: number = 30,
  level: number = 1,
  targetRooms: number = 8
): DungeonMap {
  const tiles = createEmptyMap(width, height);
  const rooms: Room[] = [];

  // Try to place rooms
  const maxAttempts = 100;
  for (let attempt = 0; attempt < maxAttempts && rooms.length < targetRooms; attempt++) {
    const room = generateRandomRoom(width, height);

    if (canPlaceRoom(tiles, room)) {
      carveRoom(tiles, room);
      rooms.push(room);

      // Connect to previous room
      if (rooms.length > 1) {
        connectRooms(tiles, rooms[rooms.length - 2], room);
      }
    }
  }

  // Place stairs down in the last room
  if (rooms.length > 0) {
    const lastRoom = rooms[rooms.length - 1];
    const center = getRoomCenter(lastRoom);
    tiles[center.y][center.x].type = TileType.StairsDown;
  }

  return {
    width,
    height,
    tiles,
    rooms,
    level,
  };
}

/**
 * Get a random floor tile position (for spawning entities)
 */
export function getRandomFloorPosition(map: DungeonMap): { x: number; y: number } | null {
  const floorTiles: { x: number; y: number }[] = [];

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (map.tiles[y][x].type === TileType.Floor) {
        floorTiles.push({ x, y });
      }
    }
  }

  if (floorTiles.length === 0) return null;
  return floorTiles[Math.floor(Math.random() * floorTiles.length)];
}

/**
 * Get spawn position in a specific room
 */
export function getSpawnInRoom(room: Room): { x: number; y: number } {
  return getRoomCenter(room);
}

/**
 * Check if a position is walkable
 */
export function isWalkable(map: DungeonMap, x: number, y: number): boolean {
  if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
    return false;
  }
  const tile = map.tiles[y][x];
  return tile.type === TileType.Floor ||
         tile.type === TileType.Door ||
         tile.type === TileType.StairsDown ||
         tile.type === TileType.StairsUp;
}

/**
 * Simple ASCII render of the map (for testing)
 */
export function renderMapToString(map: DungeonMap): string {
  let result = '';
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      result += map.tiles[y][x].type;
    }
    result += '\n';
  }
  return result;
}
