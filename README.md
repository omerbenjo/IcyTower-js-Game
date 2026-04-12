❄️ Icy Tower: Elemental Golem Edition
An enhanced JavaScript clone of the classic 'Icy Tower' game, featuring dynamic physics, multiple enemy types, and gesture-based camera controls.

🚀 "Wow" Factors & Personal Additions
Beyond the core requirements, I implemented several unique features to enhance gameplay :

Elemental Theme Cycling: The game world transitions between Ice, Fire, and Earth themes every 100 platforms, changing the background, player skins, and platform graphics.
+1

Advanced Combo System: Rewards skilled players with multipliers and "Super Jump" bonuses for jumping over multiple floors at once.
+1

Screen Shake & Juice: Dynamic screen shaking and "Squash & Stretch" animations are applied during high-velocity landings and theme transitions for a modern "game feel".

🛠️ Requirements Implemented
Dynamic Scoring: Points are awarded based on climbing speed and combo streaks.

Falling Platforms: Platforms begin to fall if the player stands on them for more than 4 seconds.

Milestones: Platform numbers are displayed every 10 levels (e.g., 10, 20, 30).

The Enemy Trio:

Type 1 (Static): Fixed fireballs that block your path .

Type 2 (Patrol): Moving enemies that sweep across platforms .

Type 3 (Shooter): Aggressive enemies that fire bullets toward the player .

Power-Ups: Collectable Stars for 6 seconds of invincibility and Springs for massive vertical boosts .

Smart UI: A custom Game Over screen with a persistent Top 10 Leaderboard (stored in LocalStorage) .

Rich Audio: Original background music and 8-bit style sound effects for jumping, landing, and dying.

🎮 Controls
Desktop: Left/Right Arrows to move, Space to Jump.

Mobile: Device tilt (Accelerometer) to move, Tap to Jump .

Camera Mode: Control the player's horizontal position using hand gestures via MediaPipe integration .

📦 Technical Details
Engine: Custom-built 60FPS physics engine with gravity, friction, and "Coyote Time" for responsive platforming.

Graphics: High-quality sprites generated using AI (Leonardo.ai/DALL-E).

Deployment: Hosted on Netlify Drop.