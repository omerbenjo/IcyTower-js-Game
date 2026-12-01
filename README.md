# Icy Tower: Elemental Edition

**[▶ Play it in the browser](https://omerbenjo.github.io/IcyTower-js-Game/)**

A 2D vertical platformer in plain JavaScript and HTML5 Canvas, inspired by the classic Icy Tower. No game engine: the physics, collision, rendering and game loop are written from scratch. It plays with the keyboard, by tilting a phone, or with **hand gestures through the webcam**.

## Three ways to play

| Mode | How it works |
|---|---|
| **Keyboard** | Left/Right arrows to move, Space to jump. |
| **Mobile tilt** | Reads `deviceorientation` (with the iOS permission prompt) and maps the phone's tilt to horizontal movement. Tap to jump. |
| **Camera (hand gestures)** | MediaPipe Hands tracks one hand in the webcam stream. The palm's center landmark is mirrored and mapped to the player's horizontal position, so you steer by moving your hand. |

Each control mode keeps its own Top 10 leaderboard in `localStorage`, so camera scores don't compete with keyboard scores.

## Engineering highlights

- **Custom 60 FPS physics:** gravity, friction and velocity integration tuned for a "snappy" feel.
- **Coyote time:** the player can still jump for 10 frames after walking off a platform, which makes the controls feel fair.
- **Tunneling fix:** at high fall speeds the player could pass through a platform between two frames. Collision now checks the previous frame's position as well as the current one.
- **Responsive canvas:** platforms, enemies and power-ups scale to the screen size, from phone to desktop.

## Gameplay

- **Elemental themes:** every 100 platforms the world switches between Ice, Fire and Earth, with new backgrounds, platforms and player colors.
- **Combo system:** jumping over several floors at once builds a multiplier and triggers "Super Jump" bonuses.
- **Falling platforms:** a platform starts to fall if you stand on it too long: 4 seconds at first, down to 1.5 seconds on higher levels.
- **Three enemy types:** static fireballs, patrolling enemies, and shooters that fire at the player.
- **Power-ups:** stars for 6 seconds of invincibility, springs for a big vertical boost.
- **Game feel:** screen shake and squash-and-stretch on hard landings, background music and 8-bit sound effects.

## Running it

No build step. Clone the repo and open `index.html` in a browser, or serve the folder locally:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Camera mode needs webcam permission, and browsers only allow it on `localhost` or HTTPS.

## Project structure

```
index.html        canvas, start screen and MediaPipe scripts
js/constants.js   physics constants and initial game state
js/engine.js      game loop, physics, collision, input (keyboard, tilt, hand tracking), leaderboard
js/renderer.js    drawing: themes, player, platforms, enemies, effects, UI
js/audio.js       music and sound effects
assets/images/    sprites and backgrounds (generated with AI image tools)
```
