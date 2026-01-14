/**
 * ASCII Art Assets
 *
 * Epic visual assets for cinematic game presentation.
 */

import { colors, fg256, fgRgb, gradientText, fireText } from './effects';

// Epic title screen
export const TITLE_ART = `

    ▄▄▄       ██████  ▄████▄   ██▓ ██▓
   ▒████▄   ▒██    ▒ ▒██▀ ▀█  ▓██▒▓██▒
   ▒██  ▀█▄ ░ ▓██▄   ▒▓█    ▄ ▒██▒▒██▒
   ░██▄▄▄▄██  ▒   ██▒▒▓▓▄ ▄██▒░██░░██░
    ▓█   ▓██▒██████▒▒▒ ▓███▀ ░░██░░██░
    ▒▒   ▓▒█▒ ▒▓▒ ▒ ░░ ░▒ ▒  ░░▓  ░▓
     ▒   ▒▒ ░ ░▒  ░ ░  ░  ▒    ▒ ░ ▒ ░
     ░   ▒  ░  ░  ░  ░         ▒ ░ ▒ ░
         ░  ░     ░  ░ ░       ░   ░
                     ░
 ▓█████▄  █    ██  ███▄    █   ▄████ ▓█████  ▒█████   ███▄    █
 ▒██▀ ██▌ ██  ▓██▒ ██ ▀█   █  ██▒ ▀█▒▓█   ▀ ▒██▒  ██▒ ██ ▀█   █
 ░██   █▌▓██  ▒██░▓██  ▀█ ██▒▒██░▄▄▄░▒███   ▒██░  ██▒▓██  ▀█ ██▒
 ░▓█▄   ▌▓▓█  ░██░▓██▒  ▐▌██▒░▓█  ██▓▒▓█  ▄ ▒██   ██░▓██▒  ▐▌██▒
 ░▒████▓ ▒▒█████▓ ▒██░   ▓██░░▒▓███▀▒░▒████▒░ ████▓▒░▒██░   ▓██░
  ▒▒▓  ▒ ░▒▓▒ ▒ ▒ ░ ▒░   ▒ ▒  ░▒   ▒ ░░ ▒░ ░░ ▒░▒░▒░ ░ ▒░   ▒ ▒
  ░ ▒  ▒ ░░▒░ ░ ░ ░ ░░   ░ ▒░  ░   ░  ░ ░  ░  ░ ▒ ▒░ ░ ░░   ░ ▒░
  ░ ░  ░  ░░░ ░ ░    ░   ░ ░ ░ ░   ░    ░   ░ ░ ░ ▒     ░   ░ ░
    ░       ░              ░       ░    ░  ░    ░ ░           ░
`.trim();

// Smaller title for in-game
export const TITLE_SMALL = `
 █████╗ ███████╗ ██████╗██╗██╗    ██████╗ ██╗   ██╗███╗   ██╗ ██████╗ ███████╗ ██████╗ ███╗   ██╗
██╔══██╗██╔════╝██╔════╝██║██║    ██╔══██╗██║   ██║████╗  ██║██╔════╝ ██╔════╝██╔═══██╗████╗  ██║
███████║███████╗██║     ██║██║    ██║  ██║██║   ██║██╔██╗ ██║██║  ███╗█████╗  ██║   ██║██╔██╗ ██║
██╔══██║╚════██║██║     ██║██║    ██║  ██║██║   ██║██║╚██╗██║██║   ██║██╔══╝  ██║   ██║██║╚██╗██║
██║  ██║███████║╚██████╗██║██║    ██████╔╝╚██████╔╝██║ ╚████║╚██████╔╝███████╗╚██████╔╝██║ ╚████║
╚═╝  ╚═╝╚══════╝ ╚═════╝╚═╝╚═╝    ╚═════╝  ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝ ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝
`.trim();

// Victory screen
export const VICTORY_ART = `
                                       ⭐
                                    ⭐ ═══ ⭐
                                 ⭐ ═══════════ ⭐
                              ⭐ ═══════════════════ ⭐

    ██╗   ██╗██╗ ██████╗████████╗ ██████╗ ██████╗ ██╗   ██╗██╗██╗██╗
    ██║   ██║██║██╔════╝╚══██╔══╝██╔═══██╗██╔══██╗╚██╗ ██╔╝██║██║██║
    ██║   ██║██║██║        ██║   ██║   ██║██████╔╝ ╚████╔╝ ██║██║██║
    ╚██╗ ██╔╝██║██║        ██║   ██║   ██║██╔══██╗  ╚██╔╝  ╚═╝╚═╝╚═╝
     ╚████╔╝ ██║╚██████╗   ██║   ╚██████╔╝██║  ██║   ██║   ██╗██╗██╗
      ╚═══╝  ╚═╝ ╚═════╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝╚═╝╚═╝

                           🏆 THE DUNGEON IS CONQUERED! 🏆

                    ════════════════════════════════════════
                    ║                                      ║
                    ║   The legendary hero has descended   ║
                    ║   through all five levels of the     ║
                    ║   dreaded dungeon and emerged...     ║
                    ║                                      ║
                    ║          V I C T O R I O U S         ║
                    ║                                      ║
                    ════════════════════════════════════════
`.trim();

// Death screen
export const DEATH_ART = `

                              ░░░░░░░░░░░░░░░░░░░░
                           ░░░▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒░░░
                         ░░▒▒▒▒▒▒▓▓▓▓▓▓▓▓▓▓▒▒▒▒▒▒░░
                        ░░▒▒▒▓▓██████████████▓▓▒▒▒░░
                       ░░▒▒▓███              ███▓▒▒░░
                       ░▒▒▓██   ▄▄      ▄▄    ██▓▒▒░
                       ░▒▓██   ████    ████   ██▓▒░
                       ░▒▓██   ████    ████   ██▓▒░
                       ░▒▓██    ▀▀      ▀▀    ██▓▒░
                       ░▒▒▓██                ██▓▒▒░
                        ░▒▒▓██   ▀▀▀▀▀▀▀▀   ██▓▒▒░
                         ░░▒▓██            ██▓▒░░
                          ░░▒▓████████████▓▒░░
                            ░░▒▒▓▓▓▓▓▓▒▒░░
                               ░░░░░░░░░

            ██████╗ ███████╗ █████╗ ████████╗██╗  ██╗
            ██╔══██╗██╔════╝██╔══██╗╚══██╔══╝██║  ██║
            ██║  ██║█████╗  ███████║   ██║   ███████║
            ██║  ██║██╔══╝  ██╔══██║   ██║   ██╔══██║
            ██████╔╝███████╗██║  ██║   ██║   ██║  ██║
            ╚═════╝ ╚══════╝╚═╝  ╚═╝   ╚═╝   ╚═╝  ╚═╝

                        💀 THE DUNGEON CLAIMS ANOTHER 💀
`.trim();

// Level transition
export const LEVEL_TRANSITION = `
                         ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
                       ▄█░░░░░░░░░░░░░░░░░░░░░░░░░█▄
                      ██░░░░░░░░░░░░░░░░░░░░░░░░░░░██
                     ██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░██
                    ██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░██
                    ██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░██
                     ██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░██
                      ██░░░░░░░░░░░░░░░░░░░░░░░░░░░██
                       ▀█░░░░░░░░░░░░░░░░░░░░░░░░░█▀
                        ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀
                              ║         ║
                              ║    ▼    ║
                              ║         ║
                         ═════╩═════════╩═════
`.trim();

// Combat slash effect frames
export const SLASH_FRAMES = [
  `

   ╲
    ╲
  `,
  `
    *
  ╲*
   *╲
     ╲
  `,
  `
   ✦*
 *╲ ✦
  ✦*╲
    *╲
  `,
  `
  ✦ *✦
 ✦╲* ✦
  *✦╲
   ✦ ╲
  `,
];

// Explosion frames
export const EXPLOSION_FRAMES = [
  `

  ·

  `,
  `
   ·
  ·*·
   ·
  `,
  `
  ·*·
 ·*█*·
  ·*·
  `,
  `
 ·*✦*·
·*✦█✦*·
 ·*✦*·
  `,
  `
·* ✦ *·
✦ ░▒░ ✦
·* ✦ *·
  `,
  `
 · ✦ ·
✦ ░ ░ ✦
 · ✦ ·
  `,
  `
   ·
 · · ·
   ·
  `,
];

// Player death animation
export const PLAYER_DEATH_FRAMES = [
  '@',
  '*',
  '✦',
  '·',
  '.',
  ' ',
];

// Monster death animation
export const MONSTER_DEATH_FRAMES = [
  '█',
  '▓',
  '▒',
  '░',
  '·',
  ' ',
];

// Damage numbers floating up
export const DAMAGE_FLOAT_POSITIONS = [
  { y: 0, opacity: 1.0 },
  { y: -1, opacity: 1.0 },
  { y: -1, opacity: 0.8 },
  { y: -2, opacity: 0.6 },
  { y: -2, opacity: 0.4 },
  { y: -3, opacity: 0.2 },
];

// Health bar styles
export const HP_BAR_CHARS = {
  full: '█',
  high: '▓',
  medium: '▒',
  low: '░',
  empty: '·',
  left: '▐',
  right: '▌',
};

// Monster art (small)
export const MONSTER_ART = {
  rat: `
 /\\_/\\
( o.o )
 > ^ <
`.trim(),

  goblin: `
  ,---.
 / o o \\
(   >   )
 \\  ~  /
`.trim(),

  orc: `
  /===\\
 | O O |
 |  >  |
  \\====/
`.trim(),

  troll: `
 ╔═══╗
 ║@ @║
 ║ ▼ ║
 ╚═══╝
`.trim(),
};

// Sword/weapon art
export const WEAPON_ART = `
    │
    │
════╪════
    │
    ▼
`.trim();

// Potion art
export const POTION_ART = `
  ╭─╮
  │♥│
 ╭┴─┴╮
 │   │
 ╰───╯
`.trim();

// Stairs art
export const STAIRS_ART = `
════╗
 ═══╬═╗
   ═╬═╬═╗
    ╬═╬═╣
    ╚═╩═╝
`.trim();

// Color the title art
export function coloredTitle(): string {
  return TITLE_SMALL.split('\n').map((line, i) => {
    // Gradient from purple to cyan
    const colorNum = 129 + Math.floor(i * 5);
    return `${fg256(Math.min(colorNum, 159))}${line}${colors.reset}`;
  }).join('\n');
}

// Color the victory art
export function coloredVictory(): string {
  return VICTORY_ART.split('\n').map((line, i) => {
    // Gold gradient
    const colorNum = 220 + Math.floor(Math.sin(i * 0.5) * 6);
    return `${fg256(colorNum)}${line}${colors.reset}`;
  }).join('\n');
}

// Color the death art
export function coloredDeath(): string {
  return DEATH_ART.split('\n').map((line, i) => {
    // Red gradient
    const intensity = Math.floor(160 + Math.sin(i * 0.3) * 20);
    return `${fg256(Math.min(196, intensity))}${line}${colors.reset}`;
  }).join('\n');
}

// Animated border
export function animatedBorder(width: number, frame: number): string {
  const chars = ['═', '─', '═', '─'];
  const char = chars[frame % chars.length];
  return char.repeat(width);
}

// Torch flicker effect for walls
export function torchFlicker(): string {
  const flickerColors = [fg256(208), fg256(214), fg256(220), fg256(226)];
  return flickerColors[Math.floor(Math.random() * flickerColors.length)];
}
