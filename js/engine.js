// ============================================
// GAME ENGINE
// Core game logic: enemies, platforms, physics, input, and game loop
// ============================================

// ============================================
// PLATFORM NUMBERING SYSTEM
// Tracks progress by numbering platforms
// Milestones appear every 10 platforms
// ============================================
let platformCounter = 9; // Start at 9 (platforms 0-9 are initial)

// ============================================
// ENEMY SYSTEM
// Enemies spawn on platforms and can kill the player
// Stored in gameState.enemies and gameState.bullets
// ============================================
const BASE_ENEMY_SPAWN_CHANCE = 0.05; // 5% base chance
const MAX_ENEMY_SPAWN_CHANCE = 0.20;  // Max 20% at high difficulty

// Enemy type definitions
const ENEMY_TYPES = {
    STATIC: { name: 'static', color: 'purple' },      // 50%
    PATROL: { name: 'patrol', color: 'orange' },     // 40%
    SHOOTER: { name: 'shooter', color: 'red' }       // 10%
};

// Calculate current difficulty-based values
function getDifficultyLevel() {
    return Math.floor(gameState.score / 1000);
}

function getPlatformWidth() {
    const level = getDifficultyLevel();
    return Math.max(50, 100 - (level * 10)); // Min 50px
}

function getFallDelay() {
    const level = Math.floor(gameState.score / 1500);
    return Math.max(1500, 4000 - (level * 500)); // Min 1500ms
}

function getEnemySpawnChance() {
    const level = getDifficultyLevel();
    return Math.min(MAX_ENEMY_SPAWN_CHANCE, BASE_ENEMY_SPAWN_CHANCE + (level * 0.03));
}

// Create an enemy on a platform
function createEnemy(platform) {
    console.log('Creating enemy on platform');
    // Don't spawn on starting floor
    if (platform.isStartingFloor) return;

    // Dynamic spawn chance based on difficulty
    const spawnChance = getEnemySpawnChance();
    if (Math.random() > spawnChance) return;

    // Assign random color and corresponding properties
    const colors = ['red', 'green', 'blue'];
    const color = colors[Math.floor(Math.random() * 3)];
    let behaviorType;
    const ENEMY_SIZE = 30; // Standardized enemy size for all types
    
    if (color === 'red') {
        behaviorType = ENEMY_TYPES.STATIC;
    } else if (color === 'green') {
        behaviorType = ENEMY_TYPES.STATIC; // Big Boss style, static
    } else { // blue
        behaviorType = ENEMY_TYPES.SHOOTER;
    }

    // Create enemy object
    const enemy = {
        x: platform.x + platform.width / 2 - ENEMY_SIZE / 2,
        y: platform.y - ENEMY_SIZE,
        width: ENEMY_SIZE,
        height: ENEMY_SIZE,
        color: color,
        behaviorType: behaviorType,
        platformRef: platform, // Reference to parent platform
        // Patrol properties (not used for static enemies)
        direction: 1,
        // Shooter properties
        lastShot: Date.now()
    };

    gameState.enemies.push(enemy);
    console.log('Enemy created:', enemy);
}

// Create a bullet from a shooter enemy
function createBullet(enemy, playerX, playerY) {
    // Calculate direction to player
    const dx = playerX - enemy.x;
    const dy = playerY - enemy.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    // Base speed 5, 1.5x faster if score > 5000
    let speed = 5;
    if (gameState.score > 5000) {
        speed = 7.5; // 1.5x faster
    }

    gameState.bullets.push({
        x: enemy.x + enemy.width / 2,
        y: enemy.y,
        radius: 5,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed
    });
}

// Update enemies and bullets
function updateEnemiesAndBullets() {
    const currentTime = Date.now();

    gameState.enemies.forEach(enemy => {
        // Green enemy patrol behavior
        if (enemy.color === 'green') {
            enemy.x += enemy.direction * 2; // Move horizontally
            
            // Boundary check: stay on platform
            const platform = enemy.platformRef;
            if (enemy.x <= platform.x || enemy.x + enemy.width >= platform.x + platform.width) {
                enemy.direction *= -1; // Reverse direction
            }
        }
        
        // Shooter behavior - fire every 2 seconds (only blue enemies)
        if (enemy.color === 'blue') {
            if (currentTime - enemy.lastShot > 2000) {
                createBullet(enemy, player.x, player.y);
                enemy.lastShot = currentTime;
            }
        }
    });

    // Update bullets
    gameState.bullets.forEach(bullet => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
    });

    // Remove bullets that are off screen
    gameState.bullets = gameState.bullets.filter(bullet => {
        return bullet.y > 0 && bullet.y < gameHeight &&
               bullet.x > 0 && bullet.x < GAME_WIDTH;
    });

    // ============================================
    // COLLISION DETECTION: Player vs Enemies & Bullets
    // ============================================
    gameState.enemies.forEach(enemy => {
        if (checkCollision(player, enemy)) {
            triggerGameOver();
        }
    });

    gameState.bullets.forEach(bullet => {
        // Check collision with player (circle vs rectangle)
        if (bullet.x > player.x && bullet.x < player.x + player.width &&
            bullet.y > player.y && bullet.y < player.y + player.height) {
            triggerGameOver();
        }
    });
}

// Simple rectangle collision check
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Move enemies with platforms during scroll
function moveEnemiesWithPlatforms(scrollAmount) {
    gameState.enemies.forEach(enemy => {
        enemy.y += scrollAmount;
    });
}

// Clean up enemies that fall off screen
function cleanupEnemies() {
    gameState.enemies = gameState.enemies.filter(enemy => enemy.y < gameHeight);
}

// ============================================
// INPUT HANDLING
// ============================================
let jumpPressedThisFrame = false; // Track if jump was just pressed

function setupInputHandlers() {
    window.addEventListener('keydown', function(e) {
        // Safari audio context activation (mandatory)
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        
        // Start background music on first key press (Safari workaround)
        if (!gameState.musicStarted && !gameState.isGameOver) {
            bgMusic.play().catch(() => {}); // Ignore autoplay errors
            gameState.musicStarted = true;
        }
        
        keys[e.keyCode] = true;
        
        // Jump with spacebar
        if (e.keyCode === 32 && !gameState.isGameOver) {
            // Set jump buffer counter (10 frames)
            gameState.jumpBufferCounter = 10;
            jumpPressedThisFrame = true;
        }
        
        // Restart with R key when game is over
        if (e.keyCode === 82 && gameState.isGameOver) {
             resetGame();
        }
    });

    window.addEventListener('keyup', function(e) {
        keys[e.keyCode] = false;
    });
}

// ============================================
// SIMPLE SNOWFLAKE SYSTEM
// ============================================

// Create a new snowflake with random properties
function createSnowflake() {
    return {
        x: Math.random() * GAME_WIDTH,
        y: -5, // Start above screen
        speed: 1 + Math.random() * 2 // Random fall speed 1-3
    };
}

// Initialize snowflakes in gameState
function initSnowflakes() {
    gameState.snowflakes = [];
    gameState.snowflakeSpawnCounter = 0;
}

// Update snowflakes - add 1-2 every few frames until 50
function updateSnowflakes() {
    // Spawn 1-2 snowflakes every 5 frames until we reach 50
    gameState.snowflakeSpawnCounter++;
    if (gameState.snowflakeSpawnCounter >= 5 && gameState.snowflakes.length < 50) {
        gameState.snowflakeSpawnCounter = 0;
        const count = Math.random() < 0.5 ? 1 : 2;
        for (let i = 0; i < count && gameState.snowflakes.length < 50; i++) {
            gameState.snowflakes.push(createSnowflake());
        }
    }
    
    // Update existing snowflakes - move down and reset if off screen
    gameState.snowflakes.forEach(flake => {
        flake.y += flake.speed; // Fall downward
        
        // Reset to top at random x if below screen
        if (flake.y > gameHeight) {
            flake.y = -5;
            flake.x = Math.random() * GAME_WIDTH;
        }
    });
}

// ============================================
// PLATFORM GENERATION
// Deterministic structure with fixed vertical spacing
// ============================================
function generatePlatforms() {
    platforms = [];
    platformCounter = 9;
    gameState.enemies = [];

    // Starting floor is full width but respects walls
    platforms.push({
        x: WALL_WIDTH,
        y: gameHeight - 20,
        width: GAME_WIDTH - WALL_WIDTH * 2,
        height: 10,
        touchTime: null,
        isStartingFloor: true,
        number: 0
    });

    const baseWidth = getPlatformWidth();
    let currentY = platforms[0].y;

    for (let i = 1; i < 10; i++) {
        currentY -= MIN_PLATFORM_GAP_Y;

        const newX = WALL_WIDTH + (i % 2 === 0
            ? 10
            : (GAME_WIDTH - WALL_WIDTH - baseWidth - 10));

        platforms.push({
            x: newX,
            y: currentY,
            width: baseWidth,
            height: 10,
            touchTime: null,
            isStartingFloor: false,
            number: i
        });

        createEnemy(platforms[platforms.length - 1]);
    }
}

// alias for compatibility
function initializePlatforms() {
    generatePlatforms();
}

// ============================================
// RESET GAME
// Resets all game state for a new game
// ============================================
function resetGame() {
    // Reset player position FIRST (before platforms are initialized)
    player.x = GAME_WIDTH / 2;
    player.y = gameHeight - 150;
    player.velX = 0;
    player.velY = 0;
    player.jumping = false;

    // Reset game state
    gameState.isGameOver = false;
    gameState.score = 0;
    gameState.hasSavedScore = false; // CRITICAL: Allow saving again

    // Reset Coyote Time & Jump Buffering counters
    gameState.coyoteCounter = 0;
    gameState.jumpBufferCounter = 0;

    // Reset Combo System
    gameState.lastPlatformNumber = 0;
    gameState.comboText = '';
    gameState.comboTimer = 0;
    gameState.comboCount = 0;
    gameState.isComboActive = false;

    // Reset Difficulty Scaling
    gameState.difficultyLevel = 0;
    gameState.difficultyUpText = '';
    gameState.difficultyUpTimer = 0;
    gameState.lastDifficultyLevel = 0;

    // Reset Audio
    gameState.musicStarted = false;

    // Initialize platforms (depends on player.y being set)
    initializePlatforms();

    // Snap player to top of starting floor
    player.y = platforms[0].y - player.height;

    // Clear enemies and bullets from gameState
    gameState.enemies = [];
    gameState.bullets = [];

    // Reset snowflakes
    initSnowflakes();

    // Clear input
    keys = [];

    console.log('Game Reset');
}

// ============================================
// LEADERBOARD SYSTEM (localStorage)
// Surgical save: Only runs once per game
// ============================================

// Save score to localStorage - ONLY runs if hasSavedScore is false
function saveScoreToLeaderboard(newScore) {
    // CRITICAL: Only save once per game
    if (gameState.hasSavedScore) {
        return;
    }
    
    // Only save positive scores
    if (newScore <= 0) {
        return;
    }
    
    // Step 1: Parse existing scores from localStorage
    let highScores = JSON.parse(localStorage.getItem(LEADERBOARD_KEY));
    if (highScores === null) {
        highScores = []; // Initialize empty array if none exist
    }
    
    // Step 2: Push the new score
    highScores.push(newScore);
    
    // Step 3: Sort descending (highest to lowest)
    highScores.sort(function(a, b) {
        return b - a;
    });
    
    // Step 4: Slice to keep only top 10
    highScores = highScores.slice(0, MAX_LEADERBOARD_ENTRIES);
    
    // Step 5: Stringify and save back to localStorage
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(highScores));
    
    // Mark as saved to prevent duplicate saves
    gameState.hasSavedScore = true;
    
    console.log("High scores saved:", highScores);
}

// Load scores from localStorage
function getLeaderboard() {
    return JSON.parse(localStorage.getItem(LEADERBOARD_KEY)) || [];
}

// ============================================
// UPDATE GAME
// Main game logic - runs at fixed timestep
// Uses gameHeight for all height calculations
// ============================================
function updateGame() {
    // ============================================
    // DEATH CONDITION (FIXED)
    // Player dies when falling below canvas + buffer
    // REMOVED: Any ground clamp code
    // Player MUST be allowed to fall completely off screen
    // ============================================
    if (player.y > gameHeight + 50) {
        // Reset combo system on game over
        gameState.lastPlatformNumber = 0;
        gameState.comboCount = 0;
        gameState.comboTimer = 0;
        gameState.isComboActive = false;
        
        triggerGameOver();
        return; // Stop updating
    }

    // Skip updates if game is over
    if (gameState.isGameOver) {
        // Still update snowflakes and decay squash/stretch even when game is over
        updateSnowflakes();
        if (gameState.squashStretchTimer > 0) {
            gameState.squashStretchTimer--;
            // Lerp scale back to 1
            gameState.squashStretchScale += (1 - gameState.squashStretchScale) * 0.2;
        }
        return;
    }
    // ============================================
    // UPDATE SNOWFLAKES
    // ============================================
    updateSnowflakes();

    // ============================================
    // UPDATE SQUASH & STRETCH
    // Decay back to normal size over time
    // ============================================
    if (gameState.squashStretchTimer > 0) {
        gameState.squashStretchTimer--;
        // Lerp scale back to 1
        gameState.squashStretchScale += (1 - gameState.squashStretchScale) * 0.2;
    } else {
        gameState.squashStretchScale = 1;
    }

    // ============================================
    // PHYSICS
    // ============================================
    
    // Horizontal movement
    if (keys[39]) { // Right arrow
        if (player.velX < player.speed) {
            player.velX += 1;
        }
    }

    if (keys[37]) { // Left arrow
        if (player.velX > -player.speed) {
            player.velX -= 1;
        }
    }

    // Apply friction and gravity
    player.velX *= FRICTION;
    player.velY += GRAVITY;

    // Update position
    player.x += player.velX;
    player.y += player.velY;
    if (isNaN(player.y)) {
        console.error('Player y became NaN, resetting');
        player.y = gameHeight - 150;
        player.velY = 0;
    }

    // ============================================
    // SCREEN SCROLL & SCORING
    // When player climbs, the world scrolls down
    // Higher jumps = more points
    // ============================================
    if (player.y < gameHeight / 4) {
        // Calculate scroll amount based on velocity
        const scrollAmount = Math.abs(player.velY);
        player.y += scrollAmount;

        // Award points: Higher velocity = higher jumps = more points
        gameState.score += Math.floor(scrollAmount * SPEED_MULTIPLIER);

        // Scroll all platforms down
        platforms.forEach(platform => {
            platform.y += scrollAmount;

                // Reset platforms that go off-screen
            if (platform.y > gameHeight) {
                const highest = Math.min(...platforms.map(p => p.y));
                const newY = highest - MIN_PLATFORM_GAP_Y;
                platform.y = newY;
                platform.x = WALL_WIDTH + Math.random() * (GAME_WIDTH - WALL_WIDTH * 2 - getPlatformWidth());
                platform.touchTime = null;

                platformCounter++;
                platform.number = platformCounter;

                createEnemy(platform);
            }
        });

        // Move enemies with platforms during scroll
        moveEnemiesWithPlatforms(scrollAmount);
    }

    // ============================================
    // UPDATE DIFFICULTY SCALING
    // Check if difficulty level increased and show visual cue
    // ============================================
    gameState.difficultyLevel = getDifficultyLevel();
    if (gameState.difficultyLevel > gameState.lastDifficultyLevel) {
        gameState.difficultyUpText = 'DIFFICULTY UP!';
        gameState.difficultyUpTimer = 120; // Display for 2 seconds (120 frames)
        gameState.difficultyUpStartY = 100; // Reset starting position
        gameState.lastDifficultyLevel = gameState.difficultyLevel;
    }
    
    // Update difficulty up timer
    if (gameState.difficultyUpTimer > 0) {
        gameState.difficultyUpTimer--;
    }

    // Clear difficulty up text if game over
    if (gameState.isGameOver) {
        gameState.difficultyUpText = '';
        gameState.difficultyUpTimer = 0;
    }

    // Update enemies, bullets, and collision detection
    updateEnemiesAndBullets();

    // Clean up enemies that fall off screen
    cleanupEnemies();

    // ============================================
    // CANVAS EDGES & WALL COLLISION
    // Player bounces off snow walls instead of passing through
    // ============================================
    if (player.x <= WALL_WIDTH) {
        player.x = WALL_WIDTH;
        player.velX = -player.velX * 0.5;
    } else if (player.x >= GAME_WIDTH - WALL_WIDTH - player.width) {
        player.x = GAME_WIDTH - WALL_WIDTH - player.width;
        player.velX = -player.velX * 0.5;
    }

    // ============================================
    // PLATFORM COLLISION & COMBO SYSTEM
    // Landing on a platform starts the 4-second timer
    // Also handles jump buffering - immediate jump on landing if buffer active
    // Also tracks platform numbers for combo system
    // ============================================
    let onPlatform = false;
    platforms.forEach(platform => {
        if (
            player.x < platform.x + platform.width &&
            player.x + player.width > platform.x &&
            player.y + player.height > platform.y &&
            player.y + player.height < platform.y + platform.height &&
            player.velY >= 0
        ) {
            player.jumping = false;
            player.velY = 0;
            player.y = platform.y - player.height;
            onPlatform = true;
            
            // ============================================
            // COMBO SYSTEM: Check if player jumped multiple floors
            // ============================================
            const jumpedFloors = platform.number - gameState.lastPlatformNumber;
            
            if (jumpedFloors > 1) {
                // Multi-floor jump: start new combo
                gameState.comboCount = jumpedFloors;
                gameState.comboTimer = gameState.maxComboTimer;
                gameState.isComboActive = true;
                
                // Calculate bonus: (jumpedFloors - 1) * 100 points
                const bonus = (jumpedFloors - 1) * 100;
                gameState.score += bonus;
                
                // Set combo text
                if (jumpedFloors === 2) {
                    gameState.comboText = 'COMBO x2!';
                } else {
                    gameState.comboText = 'SUPER JUMP!';
                }
                
                playComboSound(); // Play combo sound for new combo
            } else if (jumpedFloors === 1 && gameState.comboTimer > 0) {
                // Continuous climb: increment combo
                gameState.comboCount += 1;
                gameState.comboTimer = gameState.maxComboTimer;
                gameState.isComboActive = true;
                gameState.comboText = 'COMBO x' + gameState.comboCount;
                
                playComboSound(); // Play combo sound for continued combo
            }
            
            // Update last platform number
            gameState.lastPlatformNumber = platform.number;
            
            // Start 4-second countdown (EXCEPT for starting floor)
            if (platform.touchTime === null && !platform.isStartingFloor) {
                platform.touchTime = Date.now();
            }
            
            // Play landing sound only when player was in air (prevents constant beeping)
            if (gameState.wasInAir) {
                playLandSound();
                gameState.wasInAir = false;
                // Squash & Stretch: Squash on landing (shorter, wider)
                gameState.squashStretchTimer = 6; // 0.1s at 60fps
                gameState.squashStretchScale = 0.7; // Squash factor
            }
            
            // ============================================
            // JUMP BUFFERING: If jump was pressed before landing, jump immediately
            // ============================================
            if (gameState.jumpBufferCounter > 0) {
                player.jumping = true;
                player.velY = BASE_JUMP - Math.abs(player.velX);
                gameState.jumpBufferCounter = 0; // Reset buffer after jump
            }
        }
    });

    // ============================================
    // COYOTE TIME LOGIC
    // Allow jump for a few frames after leaving platform
    // ============================================
    if (onPlatform) {
        // Player is on a platform - reset coyote counter
        gameState.coyoteCounter = 10;
    } else {
        // Player is in the air - decrement coyote counter
        if (gameState.coyoteCounter > 0) {
            gameState.coyoteCounter--;
        }
        // Player is falling off platform - mark as in air for landing sound
        if (gameState.coyoteCounter === 9) { // Just left platform (coyote just started)
            gameState.wasInAir = true;
        }
    }

    // ============================================
    // COYOTE TIME JUMP
    // If jump was just pressed and coyote counter > 0, allow jump
    // ============================================
    if (jumpPressedThisFrame && (onPlatform || gameState.coyoteCounter > 0)) {
        player.jumping = true;
        player.velY = BASE_JUMP - Math.abs(player.velX);
        gameState.coyoteCounter = 0; // Reset coyote after jump
        gameState.wasInAir = true; // Mark as in air for landing sound
        playJumpSound(); // Play jump sound
        // Squash & Stretch: Stretch on jump (taller, narrower)
        gameState.squashStretchTimer = 6; // 0.1s at 60fps
        gameState.squashStretchScale = 1.3; // Stretch factor
    }
    jumpPressedThisFrame = false; // Reset for next frame

    // Decrement jump buffer counter each frame
    if (gameState.jumpBufferCounter > 0) {
        gameState.jumpBufferCounter--;
    }

    // ============================================
    // UPDATE COMBO TIMER
    // ============================================
    if (gameState.comboTimer > 0) {
        gameState.comboTimer--;
        if (gameState.comboTimer === 0) {
            gameState.comboCount = 0;
            gameState.isComboActive = false;
        }
    }

    // ============================================
    // 4-SECOND FALLING RULE (Dynamic based on difficulty)
    // Platforms fall after delay (starts at 4000ms, min 1500ms)
    // ============================================
    const currentFallDelay = getFallDelay();
    platforms.forEach(platform => {
        // CRITICAL: Starting floor NEVER falls
        if (platform.isStartingFloor) {
            return;
        }
        
        // Check if timer is active and delay has passed
        if (platform.touchTime !== null) {
            const elapsed = Date.now() - platform.touchTime;
            if (elapsed > currentFallDelay) {
                platform.y += 10; // Fall speed
            }
        }
    });
}

// ============================================
// GAME LOOP
// Fixed timestep for consistent physics
// ============================================
let lastTime = 0;
let accumulator = 0;

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;

    let deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    // Prevent huge catch-up after tab switching
    if (deltaTime > 250) deltaTime = 250;

    accumulator += deltaTime;

    // Fixed timestep updates
    let iterations = 0;
    while (accumulator >= FRAME_TIME && iterations < 10) {
        updateGame();
        accumulator -= FRAME_TIME;
        iterations++;
    }

    // Draw at screen refresh rate
    drawGame();
    requestAnimationFrame(gameLoop);
}

// Initialize input handlers when engine loads
setupInputHandlers();
