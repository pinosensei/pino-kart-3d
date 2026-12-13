/* =========================================================
   CHARACTERS (Phase 7)
   Ten original racers you can choose, plus new looks for the seven rival racers.
   - Every character uses the same skeleton and the same cached basic shapes (spheres,
     capsules, cones...). Parts are merged into a few skinned meshes coloured with
     vertex colours, so no textures or model files are loaded at all.
   - A character close to the camera is 4 draw calls; an AI racer uses a lighter version
     (1 draw call); far away AI karts keep the simple far shapes, recoloured.
   - All motion is procedural: idle and breathing, blinking, waving, celebrating,
     steering, drifting, turbo, getting hit, victory and disappointed poses.
   - A character's look never changes how a kart drives (kart stats are separate).
   ========================================================= */
const SKIN = { fair: '#ffe3cf', light: '#ffd7bb', peach: '#f6c6a0', warm: '#e8b087', tan: '#cf9466', brown: '#a8714f', deep: '#7a4a2e', rich: '#5e3620' };
// tier: starter (free from the start), shop / limited / mascot / seasonal (future shop), rival (AI only)
const CHARS = [
  { id: 'daichi', name: 'Daichi', kind: 'boy', tier: 'starter', price: 0, color: '#ff7a1a', tag: 'Fearless go-getter', bio: 'First to the start line and first to try a new shortcut.', line: 'Full speed ahead!',
    look: { skin: SKIN.peach, fw: 1.02, hair: { style: 'spiky', col: '#22232f', col2: '#ff4b2b' }, eyes: { col: '#9a4a17', size: 1, shape: 'bold' }, brows: { thick: 1.1, tilt: .18, col: '#22232f' }, nose: 'button', mouth: 'grin', cheeks: 0, plaster: true,
      outfit: { style: 'suit', main: '#ff7a1a', second: '#ffffff', trim: '#22232f', pants: '#ff7a1a', shoes: '#ffffff', sole: '#ff4b2b', gloves: '#22232f', emblem: 'bolt', emblemCol: '#ffd23f', bands: '#ffd23f' } } },
  { id: 'ren', name: 'Ren', kind: 'boy', tier: 'starter', price: 0, color: '#2d4aa0', tag: 'Calm strategist', bio: 'Plans the perfect racing line before the countdown ends.', line: 'Every corner is a puzzle.',
    look: { skin: SKIN.light, fw: .97, hair: { style: 'sidepart', col: '#262a44' }, eyes: { col: '#3d6fb0', size: .92, shape: 'round' }, brows: { thick: .8, tilt: 0, col: '#262a44' }, nose: 'small', mouth: 'small', cheeks: 0, glasses: '#3048a8',
      outfit: { style: 'jacket', main: '#24336b', second: '#c9d3e6', trim: '#7fd3ff', pants: '#1b2550', shoes: '#c9d3e6', sole: '#24336b', gloves: '#ffffff', emblem: 'gear', emblemCol: '#c9d3e6' } } },
  { id: 'ollie', name: 'Ollie', kind: 'boy', tier: 'starter', price: 0, color: '#2fae4e', tag: 'Cheerful joker', bio: 'Tells jokes on the grid and laughs loudest at the finish.', line: 'Ready, set, giggle!',
    look: { skin: SKIN.fair, fw: 1.04, hair: { style: 'curly', col: '#e2702a' }, eyes: { col: '#2f8f4e', size: 1.06, shape: 'round' }, brows: { thick: 1, tilt: -.18, col: '#c4561c' }, nose: 'round', mouth: 'wide', cheeks: .9, freckles: '#c9744a',
      outfit: { style: 'overalls', main: '#2fae4e', second: '#ffd23f', trim: '#1d6e33', pants: '#2fae4e', shoes: '#ff5a36', sole: '#ffffff', gloves: '#ffd23f', emblem: 'smile', emblemCol: '#ffd23f' } } },
  { id: 'kofi', name: 'Kofi', kind: 'boy', tier: 'starter', price: 0, color: '#7a46e0', tag: 'Music lover', bio: 'Races to the beat of his own playlist.', line: 'Turn it up!',
    look: { skin: SKIN.deep, fw: 1, hair: { style: 'hightop', col: '#241a17' }, eyes: { col: '#3a2214', size: 1, shape: 'round' }, brows: { thick: 1.1, tilt: .05, col: '#17161c' }, nose: 'wide', mouth: 'smile', cheeks: .35, headphones: ['#ffc531', '#2a2a35'],
      outfit: { style: 'hoodie', main: '#6d3fd0', second: '#ffc531', trim: '#ffffff', pants: '#2a2a35', shoes: '#ffc531', sole: '#ffffff', gloves: '#ffffff', emblem: 'note', emblemCol: '#ffc531' } } },
  { id: 'yuto', name: 'Yuto', kind: 'boy', tier: 'starter', price: 0, color: '#e63946', tag: 'Gadget tinkerer', bio: 'Builds tiny robots and tunes every bolt on his kart.', line: 'Let me tweak that!',
    look: { skin: SKIN.peach, fw: .99, hair: { style: 'mop', col: '#5a3a22' }, eyes: { col: '#4a3020', size: 1.02, shape: 'round' }, brows: { thick: 1, tilt: .12, col: '#4a2c18' }, nose: 'button', mouth: 'smirk', cheeks: .25, goggles: ['#ff8a1e', '#7fd3ff'],
      outfit: { style: 'vest', main: '#e63946', second: '#f4f4f4', trim: '#2a2f3d', pants: '#2a2f3d', shoes: '#e63946', sole: '#ffffff', gloves: '#2a2f3d', emblem: 'wrench', emblemCol: '#ffffff' } } },
  { id: 'mei', name: 'Mei', kind: 'girl', tier: 'starter', price: 0, color: '#ff6fae', tag: 'Sweet but competitive', bio: 'Waves to everyone on the grid, then races to win.', line: 'Catch me if you can!',
    look: { skin: SKIN.fair, fw: .98, hair: { style: 'pigtails', col: '#211c30', tie: '#ff4f9a' }, eyes: { col: '#4a2f5c', size: 1.1, shape: 'round', lashes: true }, brows: { thick: .8, tilt: -.1, col: '#211c30' }, nose: 'small', mouth: 'smile', cheeks: 1,
      outfit: { style: 'suit', main: '#ff7eb6', second: '#ffffff', trim: '#c2185b', pants: '#ff7eb6', shoes: '#ffffff', sole: '#ff4f9a', gloves: '#ffffff', emblem: 'heart', emblemCol: '#ff4f9a' } } },
  { id: 'hana', name: 'Hana', kind: 'girl', tier: 'starter', price: 0, color: '#a77cff', tag: 'Kind artist', bio: 'Paints her kart a new colour every week.', line: "Let's make it beautiful!",
    look: { skin: SKIN.light, fw: .97, hair: { style: 'long', col: '#3b2418', band: '#9d7bff' }, eyes: { col: '#7a4a2a', size: 1.04, shape: 'soft', lashes: true }, brows: { thick: .75, tilt: -.15, col: '#3b2418' }, nose: 'small', mouth: 'small', cheeks: .8,
      outfit: { style: 'jacket', main: '#b48cff', second: '#7de0c0', trim: '#ffffff', pants: '#6a52b8', shoes: '#7de0c0', sole: '#ffffff', gloves: '#ffffff', emblem: 'palette', emblemCol: '#ffffff' } } },
  { id: 'lucia', name: 'Lucia', kind: 'girl', tier: 'starter', price: 0, color: '#e8302c', tag: 'Fiery speed star', bio: 'Loves long straights and never brakes too early.', line: 'Full throttle, vamos!',
    look: { skin: SKIN.tan, fw: 1, hair: { style: 'ponytail', col: '#4a1d12', tie: '#ffd23f' }, eyes: { col: '#3a2010', size: 1, shape: 'sharp', lashes: true }, brows: { thick: .95, tilt: .12, col: '#3a1810' }, nose: 'button', mouth: 'grin', cheeks: .4,
      outfit: { style: 'suit', main: '#e8302c', second: '#ffd23f', trim: '#7a1010', pants: '#e8302c', shoes: '#ffffff', sole: '#e8302c', gloves: '#ffd23f', emblem: 'flame', emblemCol: '#ffd23f' } } },
  { id: 'amara', name: 'Amara', kind: 'girl', tier: 'starter', price: 0, color: '#ff8a1e', tag: 'Bright leader', bio: 'Cheers on the whole team and always has a plan.', line: "Together, let's go!",
    look: { skin: SKIN.rich, fw: 1.01, hair: { style: 'puffs', col: '#151015', tie: '#2fc4b2' }, eyes: { col: '#2a160c', size: 1.06, shape: 'round', lashes: true }, brows: { thick: 1.1, tilt: -.05, col: '#151015' }, nose: 'round', mouth: 'grin', cheeks: .3, earrings: '#ffd23f',
      outfit: { style: 'vest', main: '#ff8a1e', second: '#2fc4b2', trim: '#ffffff', pants: '#1f6f78', shoes: '#ffffff', sole: '#ff8a1e', gloves: '#2fc4b2', emblem: 'sun', emblemCol: '#ffd23f' } } },
  { id: 'freya', name: 'Freya', kind: 'girl', tier: 'starter', price: 0, color: '#58b4ff', tag: 'Cool and focused', bio: 'Stays calm on icy roads and in close finishes.', line: 'Stay cool, stay sharp.',
    look: { skin: SKIN.fair, fw: .96, hair: { style: 'braid', col: '#f0a96e', clip: '#ffffff' }, eyes: { col: '#3a7ab8', size: .96, shape: 'soft', lashes: true }, brows: { thick: .75, tilt: .1, col: '#d08a52' }, nose: 'small', mouth: 'small', cheeks: .6,
      outfit: { style: 'suit', main: '#7cc8ff', second: '#ffffff', trim: '#2a6fb0', pants: '#7cc8ff', shoes: '#2a6fb0', sole: '#ffffff', gloves: '#ffffff', emblem: 'snow', emblemCol: '#ffffff' } } }
];
// the seven rival racers keep their names, colours and racing styles; only their look is new
const RIVAL_LOOKS = {
  Leo: { kind: 'boy', tag: 'Daring drifter', look: { skin: '#f6c9a2', fw: 1.01, hair: { style: 'fauxhawk', col: '#6b4423', col2: '#ffd23f' }, eyes: { col: '#2a6a3a', size: 1, shape: 'bold' }, brows: { thick: 1.1, tilt: .25, col: '#4a2c14' }, nose: 'button', mouth: 'grin', cheeks: .2, outfit: { style: 'suit', main: '#1f6f45', second: '#ffd23f', trim: '#effff3', pants: '#1f6f45', shoes: '#ffd23f', sole: '#1f6f45', gloves: '#ffd23f', emblem: 'bolt', emblemCol: '#ffd23f' } } },
  Aiko: { kind: 'girl', tag: 'Smooth and steady', look: { skin: '#ffd8b8', fw: .97, hair: { style: 'bob', col: '#1b1622', bow: '#ffffff', bow2: '#ff4fa3' }, eyes: { col: '#3a2440', size: 1.08, shape: 'round', lashes: true }, brows: { thick: .8, tilt: -.1, col: '#1b1622' }, nose: 'small', mouth: 'smile', cheeks: 1, outfit: { style: 'jacket', main: '#7a3db8', second: '#ffffff', trim: '#ff4fa3', pants: '#5a2a90', shoes: '#ffffff', sole: '#ff4fa3', gloves: '#ffffff', emblem: 'heart', emblemCol: '#ffffff' } } },
  Max: { kind: 'boy', tag: 'Item hunter', look: { skin: '#e9b48a', fw: 1.03, hair: { style: 'cap', col: '#8a5a2b', cap: '#ff5a36', cap2: '#ffffff' }, eyes: { col: '#3a2a1a', size: 1, shape: 'round' }, brows: { thick: 1.1, tilt: .1, col: '#6a4020' }, nose: 'round', mouth: 'wide', cheeks: .3, outfit: { style: 'hoodie', main: '#1f3f8c', second: '#ff5a36', trim: '#ffffff', pants: '#16306a', shoes: '#ff5a36', sole: '#ffffff', gloves: '#ff5a36', emblem: 'star', emblemCol: '#ffd23f' } } },
  Nina: { kind: 'girl', tag: 'Speed fan', look: { skin: '#c98d62', fw: 1, hair: { style: 'curlylong', col: '#3a2010', flower: '#ff7a2e', flower2: '#ffd23f' }, eyes: { col: '#3a1f10', size: 1.04, shape: 'round', lashes: true }, brows: { thick: .9, tilt: 0, col: '#2a1608' }, nose: 'button', mouth: 'grin', cheeks: .5, outfit: { style: 'suit', main: '#e0661f', second: '#2fb8ff', trim: '#ffffff', pants: '#e0661f', shoes: '#2fb8ff', sole: '#ffffff', gloves: '#ffffff', emblem: 'flame', emblemCol: '#ffd23f' } } },
  Kenta: { kind: 'boy', tag: 'Tricky trapper', look: { skin: '#ffd3ae', fw: .98, hair: { style: 'messy', col: '#2a2030', ears: '#22c55e' }, eyes: { col: '#3a2a50', size: .98, shape: 'sharp' }, brows: { thick: 1, tilt: .3, col: '#2a2030' }, nose: 'small', mouth: 'smirk', cheeks: .2, outfit: { style: 'vest', main: '#3a2a7a', second: '#22c55e', trim: '#ffffff', pants: '#2a1f5a', shoes: '#22c55e', sole: '#ffffff', gloves: '#22c55e', emblem: 'gear', emblemCol: '#22c55e' } } },
  Zoe: { kind: 'girl', tag: 'Bold overtaker', look: { skin: '#a8714f', fw: 1, hair: { style: 'pixie', col: '#2a1a12', clip: '#ff4fa3' }, eyes: { col: '#2a1a10', size: 1.02, shape: 'sharp', lashes: true }, brows: { thick: 1, tilt: .2, col: '#1a0e08' }, nose: 'button', mouth: 'smirk', cheeks: .3, earrings: '#ff4fa3', outfit: { style: 'jacket', main: '#0f6f7a', second: '#ff4fa3', trim: '#e0fffb', pants: '#0b4f58', shoes: '#ff4fa3', sole: '#ffffff', gloves: '#e0fffb', emblem: 'star', emblemCol: '#ff4fa3' } } },
  Taro: { kind: 'boy', tag: 'Clever planner', look: { skin: '#f2c59b', fw: 1.02, hair: { style: 'beanie', col: '#2a2a2a', hat: '#ffc531', hat2: '#c0392b' }, eyes: { col: '#2a2a3a', size: .96, shape: 'round' }, brows: { thick: .9, tilt: 0, col: '#2a2a2a' }, nose: 'round', mouth: 'smile', cheeks: .4, outfit: { style: 'overalls', main: '#c0392b', second: '#ffc531', trim: '#ffffff', pants: '#c0392b', shoes: '#2b3a8c', sole: '#ffffff', gloves: '#ffc531', emblem: 'gear', emblemCol: '#ffc531' } } }
};
// placeholders that show where shop characters will go later (nothing can be bought yet)
const CHAR_SLOTS = [
  { tier: 'mascot', label: 'Animal mascots', icon: 'paw' },
  { tier: 'seasonal', label: 'Seasonal racers', icon: 'snow' },
  { tier: 'limited', label: 'Limited edition', icon: 'star' },
  { tier: 'shop', label: 'Shop racers', icon: 'coin' }
];
const CHAR_BY = Object.fromEntries(CHARS.map(c => [c.id, c]));
const DEFAULT_CHAR = 'daichi';
