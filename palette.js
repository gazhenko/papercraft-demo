// Streetlights: palette and light.
//
// PAPER SPEC (papercraft SKILL.md section 3)
// BRIEF    the last evening of summer vacation, 1994, in a small suburban street; golden hour -> dusk -> night; mood:
//          warm, wistful, a little hurried ("be home before the streetlights come on"); must-haves: a kid, a red wagon,
//          the streetlights catching one by one; must-nots: a HUD, neon, copied characters or brands
// SUBJECT  a pop-up neighbourhood that the player walks; what you look at first: the kid and the red wagon on the
//          sidewalk, the long low light
// STOCK    cardstock for houses and props, kraft for wood, construction paper for lawns; one quiet fibre
// PALETTE  derived from late-summer suburbia: sun-dried lawn (ground), pastel clapboard (lead family: butter, robin's
//          egg, salmon, sage, lilac), shingle roofs (brick, slate, cocoa, moss), asphalt violet-grey, sidewalk cream;
//          accents wagon red and dandelion yellow; ink a warm umber; shadows amber at golden hour, violet at dusk,
//          navy at night
// LIGHT    a low warm key from the left (golden hour, 30-35 deg up), lilac fill ~0.28; sinks and cools over the game
// LENS     fov 26, pitch 47, dist 56; sharp band ~40 %; blur 18 px@1080; big blurred trees along the bottom edge
// GROUND   mown lawns in stripes, a curving asphalt street with sidewalks and cracks, driveways, chalk drawings, a
//          sandlot diamond, a park pond
// LAYOUT   Maple Lane curves from bottom right to top left (the leading line), Elm Street branches up and right;
//          home lower right, the sandlot left, the corner market top left, the park and pond top right
// MOTION   the world folds up nearest first on Begin; keepsakes pop; streetlights catch with overshoot + flicker;
//          swings and laundry sway; the sprinkler ticks
// LIFE     swallows crossing by day, dandelion fluff, cloud shadows (day), butterflies at flowers, fireflies over
//          lawns and the pond at dusk, a dog that naps, a cat on a fence, robins that peck, BBQ smoke
// TYPES    houses: box folds (gables) facing the camera, prism folds (four printed walls, hip roof) facing away; the
//          market and truck: prism folds; trees and posts: slotted crosses; hedges and bushes: layered cards; props:
//          drawn pieces; porch: a platform on posts
// SOUND    paper flaps + steps, a felt-piano score, reward notes, an ice-cream bell tune near the truck
// BANNED   look.md 12; no countryside example pieces; no HUD counter or timer bar (the light IS the clock)
// QA       overview at golden hour, mid-rise, a walk frame at dusk, a night frame with lamps; 16:9 and 9:16

export const C = {
  ground: '#b9c186', lawnA: '#a9b874', lawnB: '#c4ca90', lawnDry: '#d2c992', lawnDeep: '#94a667',
  road: '#8c8489', roadDark: '#6f676d', roadLine: '#e2bf5c', walk: '#e0d6bf', walkLine: '#b4a78e', drive: '#d6ccb6',
  dirt: '#cfa46c', dirtDark: '#b4864f', base: '#f6efe2',
  chalk: ['#f2a3b6', '#94cfe3', '#f3dc7c', '#f6f0e2', '#b4de97'],
  water: '#6aa3a4', waterDeep: '#3f7e8a', rim: '#ebe1c8',
  // the pieces
  oak: '#5d873f', oakB: '#7a9a44', oakLight: '#9bb352', gold: '#d9b23c',
  maple: '#d2692f', mapleB: '#bf472d', mapleGold: '#e7a83c',
  birch: '#8eae56', birchBark: '#efe7d6',
  hedge: '#4d7744', hedgeB: '#678c49', bark: '#6e482c',
  walls: ['#f0cd6e', '#8ec1c4', '#e8987b', '#a8ba8a', '#c3b2d5', '#f1e3c3'],
  roofs: ['#b4483a', '#3e6772', '#6c4a3b', '#5e6c47', '#8a3e49'],
  trim: '#f7eedb', doors: ['#c2412f', '#2f6f73', '#2f4a6e', '#d99a32', '#6a3f6e'],
  glass: '#5c7186',
  fence: '#efe4c9', wood: '#a7723f', woodDark: '#7d5130', metal: '#9ea7aa', metalDark: '#6c7579',
  red: '#cf3e2c', pink: '#ee8ea4', blue: '#3e73af', sky: '#8cc6e0', yellow: '#efc03d', orange: '#e7842f', green: '#4f8a4a',
  purple: '#7e5aa6', ink: '#3b2618', cream: '#f6edd8', skin: '#f0d1ae', hair: '#6a3a1e',
};

// The world's light over the evening. The prints never change: only light, shadow colour, haze and grade.
// golden (7:30 pm) -> sunset -> dusk (streetlights begin) -> night (the last streetlight; home)
export const MOODS = {
  golden: { key: '#ffd9ac', ki: 3.25, dir: [-0.86, 0.6, 0.42], fill: '#c4c8e0', fi: 0.9, sky: '#fff0da', skyG: '#8c8068', si: 0.44, leak: '#8c5a3a', glow: 0.3,
    post: { exposure: 0.86, tint: [1.02, 1.0, 0.975], saturation: 1.04, greenDesat: 0.12, haze: '#efd6aa', vignette: 0.05, vignetteColor: '#5a2e18' } },
  sunset: { key: '#ff9f68', ki: 3.0, dir: [-0.9, 0.42, 0.3], fill: '#a493c6', fi: 1.05, sky: '#f0b6a6', skyG: '#6c5068', si: 0.62, leak: '#7c476a', glow: 0.75,
    post: { exposure: 0.95, tint: [1.045, 0.965, 0.975], saturation: 0.98, haze: '#d99a8c', hazeStart: 28, hazeEnd: 88, hazeAmount: 0.34, vignette: 0.09, vignetteColor: '#3a1830', shadowTint: '#3a1e48' } },
  dusk: { key: '#ff9e86', ki: 2.5, dir: [-0.9, 0.36, 0.25], fill: '#6c62a8', fi: 1.3, sky: '#a596d0', skyG: '#58487a', si: 1.0, leak: '#5e4690', glow: 1.15, lamp: 6,
    post: { exposure: 1.0, tint: [1.02, 0.97, 1.01], saturation: 0.95, haze: '#b98aa6', hazeStart: 24, hazeEnd: 80, hazeAmount: 0.42, vignette: 0.12, vignetteColor: '#1a1430', shadowTint: '#1e2050' } },
  night: { key: '#c6d4ff', ki: 1.55, dir: [-0.5, 0.8, 0.35], fill: '#7690d0', fi: 0.72, sky: '#3a56b0', skyG: '#22243a', si: 0.85, leak: '#28388c', wrap: 0.4, glow: 1.45, lamp: 4.5,
    post: { exposure: 0.96, tint: [0.98, 0.98, 1.03], saturation: 1.1, haze: '#101c46', hazeStart: 16, hazeEnd: 58, hazeAmount: 0.85, vignette: 0.13, vignetteColor: '#0a0c24', shadowTint: '#141c48', shadowLift: 0.04 } },
};

// the evening, as fractions of the game: [from, to, moodA, moodB]
export const EVENING = [[0, 0.42, 'golden', 'sunset'], [0.42, 0.74, 'sunset', 'dusk'], [0.74, 1, 'dusk', 'night']];
