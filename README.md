# Chess for Syncd

Chess to play together in a [Syncd](https://syncd.chat) room. Click **Games** in a room and pick it, or paste
`https://github.com/kyleboas/syncd-chess` into the room's link box.

Opened on its own at https://kyleboas.github.io/syncd-chess/ it plays solo.

- `index.html`: the game
- `syncd-game.js`: talks to the Syncd room (the Syncd games API)
- `syncd-ui.css`: the Syncd UI kit (from ui.kyleboas.com/syncdchat)
- `table.js`: seats and turns for two-player games
- `rules.js`: the rules of chess
- `pieces/`: the cburnett pieces by Colin M.L. Burnett (the Lichess default set), used under the BSD licence; see `pieces/README.md`. The MIT licence in `LICENSE` covers everything else.

No build step: GitHub Pages serves these files as they are.
