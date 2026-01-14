/**
 * Field of View (FOV)
 *
 * Calculates which tiles the player can see based on line-of-sight.
 * Uses a simple raycasting algorithm.
 */

import { DungeonMap, TileType } from './map';

const VISION_RADIUS = 15;

/**
 * Update visibility for all tiles based on player position
 */
export function updateFOV(map: DungeonMap, playerX: number, playerY: number): void {
  // First, mark all tiles as not visible
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      map.tiles[y][x].visible = false;
    }
  }

  // Cast rays in all directions
  for (let angle = 0; angle < 360; angle += 1) {
    castRay(map, playerX, playerY, angle);
  }

  // Player's tile is always visible
  if (playerY >= 0 && playerY < map.height && playerX >= 0 && playerX < map.width) {
    map.tiles[playerY][playerX].visible = true;
    map.tiles[playerY][playerX].explored = true;
  }
}

/**
 * Cast a single ray and mark visible tiles
 */
function castRay(map: DungeonMap, startX: number, startY: number, angleDegrees: number): void {
  const angleRad = (angleDegrees * Math.PI) / 180;
  const dx = Math.cos(angleRad);
  const dy = Math.sin(angleRad);

  let x = startX + 0.5; // Start from center of tile
  let y = startY + 0.5;

  for (let i = 0; i < VISION_RADIUS; i++) {
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);

    // Check bounds
    if (tileX < 0 || tileX >= map.width || tileY < 0 || tileY >= map.height) {
      break;
    }

    const tile = map.tiles[tileY][tileX];
    tile.visible = true;
    tile.explored = true;

    // Stop ray if we hit a wall
    if (tile.type === TileType.Wall) {
      break;
    }

    x += dx * 0.5;
    y += dy * 0.5;
  }
}

/**
 * Check if a position is visible to the player
 */
export function isVisible(map: DungeonMap, x: number, y: number): boolean {
  if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
    return false;
  }
  return map.tiles[y][x].visible;
}

/**
 * Check if a position has been explored
 */
export function isExplored(map: DungeonMap, x: number, y: number): boolean {
  if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
    return false;
  }
  return map.tiles[y][x].explored;
}

/**
 * Reset all visibility (for new level)
 */
export function resetVisibility(map: DungeonMap): void {
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      map.tiles[y][x].visible = false;
      map.tiles[y][x].explored = false;
    }
  }
}

/**
 * Get vision radius
 */
export function getVisionRadius(): number {
  return VISION_RADIUS;
}
