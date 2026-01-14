/**
 * Entity System
 *
 * Defines all game entities: Player, Monsters, Items
 */

export interface Position {
  x: number;
  y: number;
}

export interface Stats {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
}

// ============ PLAYER ============

export interface Player {
  id: 'player';
  position: Position;
  stats: Stats;
  inventory: Item[];
  equippedWeapon: Weapon | null;
  level: number;
  xp: number;
}

export function createPlayer(position: Position): Player {
  return {
    id: 'player',
    position,
    stats: {
      hp: 50,      // Increased from 30 for better survivability
      maxHp: 50,
      attack: 6,   // Increased from 5
      defense: 2,
    },
    inventory: [],
    equippedWeapon: null,
    level: 1,
    xp: 0,
  };
}

// ============ MONSTERS ============

export type MonsterType = 'rat' | 'goblin' | 'orc' | 'troll';

export interface Monster {
  id: string;
  type: MonsterType;
  name: string;
  position: Position;
  stats: Stats;
  xpValue: number;
  char: string;
}

const MONSTER_TEMPLATES: Record<MonsterType, Omit<Monster, 'id' | 'position'>> = {
  rat: {
    type: 'rat',
    name: 'Rat',
    stats: { hp: 5, maxHp: 5, attack: 2, defense: 0 },
    xpValue: 5,
    char: 'r',
  },
  goblin: {
    type: 'goblin',
    name: 'Goblin',
    stats: { hp: 10, maxHp: 10, attack: 4, defense: 1 },
    xpValue: 15,
    char: 'g',
  },
  orc: {
    type: 'orc',
    name: 'Orc',
    stats: { hp: 20, maxHp: 20, attack: 6, defense: 2 },
    xpValue: 30,
    char: 'o',
  },
  troll: {
    type: 'troll',
    name: 'Troll',
    stats: { hp: 40, maxHp: 40, attack: 10, defense: 4 },
    xpValue: 75,
    char: 'T',
  },
};

let monsterIdCounter = 0;

export function createMonster(type: MonsterType, position: Position, levelScaling: number = 1): Monster {
  const template = MONSTER_TEMPLATES[type];
  const scaling = 1 + (levelScaling - 1) * 0.2; // 20% stronger per level

  return {
    id: `monster_${++monsterIdCounter}`,
    type: template.type,
    name: template.name,
    position: { ...position },
    stats: {
      hp: Math.floor(template.stats.hp * scaling),
      maxHp: Math.floor(template.stats.maxHp * scaling),
      attack: Math.floor(template.stats.attack * scaling),
      defense: Math.floor(template.stats.defense * scaling),
    },
    xpValue: Math.floor(template.xpValue * scaling),
    char: template.char,
  };
}

export function getMonsterTypesForLevel(dungeonLevel: number): MonsterType[] {
  if (dungeonLevel <= 1) return ['rat'];
  if (dungeonLevel <= 2) return ['rat', 'goblin'];
  if (dungeonLevel <= 3) return ['goblin', 'orc'];
  return ['orc', 'troll'];
}

// ============ ITEMS ============

export type ItemType = 'potion' | 'weapon';

export interface BaseItem {
  id: string;
  type: ItemType;
  name: string;
  char: string;
  position: Position | null; // null if in inventory
}

export interface Potion extends BaseItem {
  type: 'potion';
  healAmount: number;
}

export interface Weapon extends BaseItem {
  type: 'weapon';
  attackBonus: number;
}

export type Item = Potion | Weapon;

let itemIdCounter = 0;

export function createHealthPotion(position: Position): Potion {
  return {
    id: `item_${++itemIdCounter}`,
    type: 'potion',
    name: 'Health Potion',
    char: '!',
    position: { ...position },
    healAmount: 25,  // Increased from 15 for better survivability
  };
}

export function createWeapon(position: Position, tier: number = 1): Weapon {
  const weapons = [
    { name: 'Rusty Dagger', attackBonus: 2 },
    { name: 'Short Sword', attackBonus: 4 },
    { name: 'Long Sword', attackBonus: 6 },
    { name: 'Battle Axe', attackBonus: 8 },
  ];

  const weapon = weapons[Math.min(tier - 1, weapons.length - 1)];

  return {
    id: `item_${++itemIdCounter}`,
    type: 'weapon',
    name: weapon.name,
    char: '/',
    position: { ...position },
    attackBonus: weapon.attackBonus,
  };
}

// ============ UTILITY ============

export function resetIdCounters(): void {
  monsterIdCounter = 0;
  itemIdCounter = 0;
}
