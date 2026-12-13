// Campaign: three maps, three terrains, three objectives. 9×8 grid each.
export const MAPS = [
  {
    id: 'lantern-dock', title: 'Map 1 · Lantern Dock', par: 6,
    objective: 'Defeat every rust-creature on the dock.',
    story: 'The tide-bells have gone silent and rust is eating the lanterns. Mira’s crew holds the dock at first light.',
    rows: [
      '....K..~.',
      '.K....^~.',
      '....##..~',
      '..K..K...',
      '.+...##K.',
      '....K....',
      '.^....K~.',
      '......~~.',
    ],
    heroes: [['tideblade', 1, 6], ['harpooner', 2, 7], ['longlance', 0, 5], ['flaskwright', 3, 7]],
    enemies: [['rustmoth', 6, 2], ['salthusk', 7, 4], ['chimewraith', 5, 1], ['rustmoth', 8, 5], ['salthusk', 6, 6]],
  },
  {
    id: 'kelp-chapel', title: 'Map 2 · Kelp Chapel', par: 7,
    objective: 'Defeat every rust-creature — and keep the Lantern Bell standing.',
    story: 'Kelp cover hides both sides. The wraiths ring at the bell; step out of their marked tiles, or shove them off line.',
    rows: [
      '.K..~..K.',
      '..K.~.K..',
      'K...=...K',
      '..K...K..',
      '.K..+..K.',
      '...K.K...',
      '.^..~..^.',
      '....~....',
    ],
    heroes: [['tideblade', 3, 7], ['harpooner', 1, 6], ['longlance', 5, 7], ['flaskwright', 7, 6]],
    enemies: [['chimewraith', 2, 1], ['rustmoth', 6, 1], ['salthusk', 4, 2], ['lanternbell', 4, 4], ['rustmoth', 1, 3], ['chimewraith', 7, 3], ['salthusk', 6, 5]],
  },
  {
    id: 'bellwrack', title: 'Map 3 · The Bellwrack', par: 8,
    objective: 'Silence the Bellwrack Mother. Her cross-shaped toll is telegraphed — never end a turn inside it.',
    story: 'Under the shoal hangs the first bell, drowned a century ago. Something has been ringing it from inside.',
    rows: [
      '..^...^..',
      '.K.###.K.',
      '....K....',
      '~..K.K..~',
      '~...^...~',
      '.K.....K.',
      '..##.##..',
      '.+.....+.',
    ],
    heroes: [['tideblade', 3, 7], ['harpooner', 1, 5], ['longlance', 5, 7], ['flaskwright', 7, 5]],
    enemies: [['bellmother', 4, 2], ['rustmoth', 1, 1], ['chimewraith', 7, 1], ['salthusk', 2, 4], ['salthusk', 6, 4]],
  },
];
export const GRID_W = 9;
export const GRID_H = 8;
