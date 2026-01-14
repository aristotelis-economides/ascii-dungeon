import { renderToString, renderForAgent, getLegend } from '../src/engine/render';
import { createGameState } from '../src/engine/game';
import { TileType } from '../src/engine/map';

describe('ASCII Rendering (F004)', () => {
  test('map renders with walls (#), floors (.), player (@)', () => {
    const state = createGameState(1);

    // Make all tiles visible for this test
    for (let y = 0; y < state.map.height; y++) {
      for (let x = 0; x < state.map.width; x++) {
        state.map.tiles[y][x].visible = true;
        state.map.tiles[y][x].explored = true;
      }
    }

    const rendered = renderToString(state, false);

    expect(rendered).toContain('#'); // Walls
    expect(rendered).toContain('.'); // Floors
    expect(rendered).toContain('@'); // Player
  });

  test('different entities have distinct characters', () => {
    const state = createGameState(1);

    // Make all tiles visible for this test
    for (let y = 0; y < state.map.height; y++) {
      for (let x = 0; x < state.map.width; x++) {
        state.map.tiles[y][x].visible = true;
        state.map.tiles[y][x].explored = true;
      }
    }

    // Find stairs position and clear any entities there so stairs are visible
    let stairsPos: { x: number; y: number } | null = null;
    for (let y = 0; y < state.map.height; y++) {
      for (let x = 0; x < state.map.width; x++) {
        if (state.map.tiles[y][x].type === '>') {
          stairsPos = { x, y };
          break;
        }
      }
      if (stairsPos) break;
    }
    if (stairsPos) {
      // Remove any monster or item at stairs position
      state.monsters = state.monsters.filter(m => m.position.x !== stairsPos!.x || m.position.y !== stairsPos!.y);
      state.items = state.items.filter(i => !i.position || i.position.x !== stairsPos!.x || i.position.y !== stairsPos!.y);
    }

    const rendered = renderToString(state, false);

    // Player
    expect(rendered).toContain('@');

    // Stairs (now visible since we made all tiles visible and cleared entities)
    expect(rendered).toContain('>');

    // Should have some monsters (lowercase letters)
    const hasMonsters = state.monsters.length > 0;
    if (hasMonsters) {
      const monsterChars = state.monsters.map(m => m.char);
      for (const char of monsterChars) {
        expect(rendered).toContain(char);
      }
    }

    // Should have items
    const hasItems = state.items.length > 0;
    if (hasItems) {
      const itemChars = ['!', '/'];
      const foundItem = itemChars.some(c => rendered.includes(c));
      expect(foundItem || state.items.length === 0).toBe(true);
    }
  });

  test('rendering works in terminal (produces valid string output)', () => {
    const state = createGameState(1);
    const rendered = renderToString(state, true);

    // Should be a non-empty string
    expect(typeof rendered).toBe('string');
    expect(rendered.length).toBeGreaterThan(0);

    // Should have multiple lines
    const lines = rendered.split('\n');
    expect(lines.length).toBeGreaterThan(30); // Map height + status

    // Status bar should be present
    expect(rendered).toContain('HP:');
    expect(rendered).toContain('ATK:');
  });

  test('renderForAgent produces color-free output', () => {
    const state = createGameState(1);
    const rendered = renderForAgent(state);

    // Should not contain ANSI escape codes
    expect(rendered).not.toMatch(/\x1b\[/);
  });

  test('getLegend returns character explanations', () => {
    const legend = getLegend();

    expect(legend).toContain('@');
    expect(legend).toContain('Player');
    expect(legend).toContain('#');
    expect(legend).toContain('Wall');
  });
});
