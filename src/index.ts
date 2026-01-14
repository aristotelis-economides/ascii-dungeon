/**
 * ASCII Dungeon - Agent-Played Roguelike
 *
 * Entry point for the game. Can be run in different modes:
 * - Human mode: Manual keyboard controls for testing
 * - Agent mode: AI agent plays autonomously
 * - Check mode: Verify game can initialize (for init.sh)
 */

const args = process.argv.slice(2);

if (args.includes('--check')) {
  console.log('ASCII Dungeon: Check mode - game can initialize');
  process.exit(0);
}

console.log('ASCII Dungeon');
console.log('=============');
console.log('');
console.log('Game not yet implemented. Features to build:');
console.log('  - F001: Map Generation');
console.log('  - F002: Game State Management');
console.log('  - F003: Player Entity');
console.log('  - F004: ASCII Rendering');
console.log('  ... and more');
console.log('');
console.log('Run: npm run agent   (once implemented)');
