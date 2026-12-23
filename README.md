# Hero on Demand · Desert Rescue

Your turn to be a hero.

An original JollyChubby Studio arcade game. A kitchen spoon opens an interplanetary gate. K answers. Cross five regions of Kalahan before the eclipse and rescue the High Priest of Shamboo.

![Title art](assets/cover.png)

## Play

For a single-file download, save **Hero-on-Demand-01.html**, then open it in Safari, Chrome or Firefox. A preview pane may block gameplay.

For the source version, download and extract the repository ZIP. Open `index.html` in a modern browser. Keep the `src` and `assets` folders beside it. No server, package install or account is required. Sound starts on input. Use the language button for 繁體中文. The latest successful [Game checks](https://github.com/jaychtw/hero-on-demand-01/actions/workflows/game.yml) run on main offers two artifacts. **Hero-on-Demand-01** contains the playable HTML. **game-frames** contains screenshots only.

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Run | Left / Right or A / D | D-pad or stick |
| Jump, hold for height | Space, Z or K | A |
| Throw, hold to repeat | X or J | X or B |
| Climb or aim overhead | Up or W | Up |
| Crouch or aim low | Down or S | Down |
| Confirm, advance | Enter or Space | A |
| Skip intro, pause, back | Esc | Select or Start to pause |
| Sound, fullscreen, language | M, F, L | Menu |

Touch devices show a directional pad and separate jump and disc buttons. Landscape gives the largest view. Keyboard and touch work offline. Browser support for gamepads, fullscreen and saved high scores can vary for local files.

The disc grows during flight, spins, then cuts back to K’s wrist. Hold W or ↑ and throw to aim overhead while standing. With Zenith Sun, the disc travels straight up. Aim down in the air to reach lower enemies. Break shrines to collect upgrades. Stomp heads to stun enemies, jump off fireballs or destroy them with a throw. At a rope, hold W or ↑ to climb to the ledge. Use Space, Z or K to jump off. The Eclipse Wraith arrives when the clock runs out.

On the title screen, Left and Right switch modes when Start Game or the mode selector is highlighted. On How to Play and the utility buttons, they move the selection.

Casual starts with six lives and unlimited continues. Arcade Mode gives three lives, faster enemies, stronger bosses and no continues in the Citadel. Continuing under those rules resets the score. Each mode keeps its own high score on this device.

## Development

The PNG masters remain in `assets`. The WebP files in `assets/compact` keep the game small without changing sprite positions. The portable build embeds all seven images, the Chinese font and the scripts.

This is an unbundled static game with a fixed 120 Hz simulation, two Canvas 2D layers, native buttons, original Web Audio music and sound effects. English and Traditional Chinese are built in. The licensed Noto Sans TC subset is embedded in CSS for offline use. See `assets/NotoSansTC-OFL.txt`. Run `bash tools/font.sh` with FontTools and Brotli installed to update the glyph set after changing Chinese dialogue. The scripts load in the order listed in `index.html`.

- Run `node --test tests/simulation.cjs` to play through both campaigns with simulated controls and verify specific game mechanics.
- Run `node tests/browser.cjs` with Node 22+ and Chrome installed. Set `CAPTURE_DIR=captures` to keep review frames. Chrome tests cover keyboard, Web Audio, pause, language switching and two simultaneous touches.
- Run `node tools/build.cjs` for the self-contained offline edition at `dist/Hero-on-Demand-01.html`. Then use `PORTABLE=yes node tests/browser.cjs` to exercise that build.

The design brief is archived in `docs`. New comic artwork was generated for this production using the supplied mockups as visual direction. The sun-disc, shrine symbols, effects, motion, musical score and HUD are rendered or synthesized at runtime. No code, sprites or audio from a commercial arcade game are included.
