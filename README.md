<img src="assets/og.jpg" width="600" alt="A pop-up paper suburb at dusk: a yellow house with a red roof, a kid with a red wagon, streetlights coming on">

# Streetlights

**Play:** https://gazhenko.dev/papercraft-demo/

*Wednesday, August 31st, 1994. The last evening of summer vacation.*

A small browser game in the style of a pop-up paper diorama. Pull your red wagon around the neighborhood and
bring seven keepsakes home before the streetlights come on: the kite stuck in the big oak, the home-run ball past
the sandlot, a mixtape on your best friend's back steps, a rocket pop from the ice-cream truck, *Star Kid #1* on
the bench by the corner market, a jar of fireflies, and the instant photo from the lemonade stand.

The light is the clock. Golden hour turns to sunset, then dusk, and the streetlights catch one by one, from the
far end of the street toward home. Get to the porch with all seven before the last one is lit for the perfect day,
or come home late; the scrapbook at the end keeps whatever you found.

## Controls

| | |
|---|---|
| Walk | `W A S D` or the arrow keys; on touch (or with the mouse), drag the way you want to go |
| Your list | `L` (or `Tab`); the **List** button on touch |
| Music | `M` |
| Play again | the button on the scrapbook page, or `R` there |

## How it is made

Everything is cut and printed in the browser: houses fold up from box and prism folds, trees are slotted cross
cards, hedges are layered cards, and the ground is one printed sheet (lawns, torn-paper asphalt, chalk
hopscotch, a sandlot diamond, the pond). A tilt-shift lens, a low side key light that sinks and cools through four
moods, and felt-piano music in F, all synthesized, with no audio files.

- `index.html`: the page, the paper sheets (title, list, scrapbook) and the import map
- `game.js`: the street layout, the printed ground, every landmark and yard, the keepsakes, the evening clock and
  streetlights, the wagon, the game
- `pieces.js`: the printed pieces (houses, trees, the market, the truck, the keepsakes, the critters)
- `hero.js`: the kid and the red wagon; `palette.js`: the colours and the four moods of the evening
- `ui.js`, `audio.js`: the paper UI and the sound
- `harness.js`, `lib/`: the 3D pop-up harness and paper kit from the
  [papercraft](https://github.com/xikhar/papercraft) agent skill (MIT, © 2026 Shikhar), used unmodified
- `vendor/three/`: [three.js](https://threejs.org) r187 (MIT)

No build step. Serve the folder over HTTP and open it:

```sh
python3 -m http.server 8000   # then http://localhost:8000/
```

Debug flags from the harness work here too: `?capture` (skip the title, no hint), `?mood=dusk|night`, `?still`.
`?len=60` shortens the evening to 60 seconds.

The town, the kid, the tune and the comic are all made up.

---

Created in [T3 Code](https://t3.codes).
