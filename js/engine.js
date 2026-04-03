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

// Create an enemy on a platform
function createEnemy(platform) {
    // Don't spawn on starting floor
    if (platform.isStartingFloor) return;

    // Assign weighted color and corresponding properties
    const r = Math.random();
    let color;
    let behaviorType;
    const ENEMY_SIZE = 30; // Standardized enemy size for all types

    if (r < 0.5) {
        color = 'red';
        behaviorType = ENEMY_TYPES.STATIC;
    } else if (r < 0.9) {
        color = 'green';
        behaviorType = ENEMY_TYPES.PATROL;
    } else {
        color = 'blue';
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
    gameState.enemies.forEach((enemy, index) => {
        if (checkCollision(player, enemy)) {
            if (gameState.starTimer > 0) {
                // Invincible: remove enemy
                gameState.enemies.splice(index, 1);
            } else {
                triggerGameOver();
            }
        }
    });

    gameState.bullets.forEach((bullet, index) => {
        // Check collision with player (circle vs rectangle)
        if (bullet.x > player.x && bullet.x < player.x + player.width &&
            bullet.y > player.y && bullet.y < player.y + player.height) {
            if (gameState.starTimer > 0) {
                // Invincible: remove bullet
                gameState.bullets.splice(index, 1);
            } else {
                triggerGameOver();
            }
        }
    });
}

// Simple rectangle collision check with balanced hitbox (5px padding)
function checkCollision(rect1, rect2) {
    const padding = 5;
    return (rect1.x + padding) < (rect2.x + rect2.width - padding) &&
           (rect1.x + rect1.width - padding) > (rect2.x + padding) &&
           (rect1.y + padding) < (rect2.y + rect2.height - padding) &&
           (rect1.y + rect1.height - padding) > (rect2.y + padding);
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

    // ============================================
    // TOUCH CONTROLS FOR MOBILE
    // Tap-to-jump only (no touch-zone movement - use tilt or keyboard)
    // ============================================
    const canvas = document.getElementById('gameCanvas');
    let touchStartTime = 0;

    canvas.addEventListener('touchstart', function(e) {
        e.preventDefault(); // Prevent scrolling
        
        if (gameState.isGameOver) {
            resetGame();
            return;
        }
        
        touchStartTime = Date.now();
        
        // Start music on first touch
        if (!gameState.musicStarted) {
            bgMusic.play().catch(() => {});
            gameState.musicStarted = true;
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
        }
    }, { passive: false });

    canvas.addEventListener('touchend', function(e) {
        e.preventDefault();
        
        const touchDuration = Date.now() - touchStartTime;
        
        // Short tap = jump (no movement from touch)
        if (touchDuration < 200 && !gameState.isGameOver) {
            gameState.jumpBufferCounter = 10;
            jumpPressedThisFrame = true;
        }
    }, { passive: false });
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

    for (let i = 1; i < 20; i++) {
        currentY -= MIN_PLATFORM_GAP_Y;

        // Absolute platform clamping - ensure never overlapping walls (with 5px safety buffer)
        const availableWidth = GAME_WIDTH - (WALL_WIDTH * 2) - baseWidth;
        const newX = Math.max(WALL_WIDTH + 5, Math.min(WALL_WIDTH + 5 + Math.random() * (availableWidth - 10), GAME_WIDTH - WALL_WIDTH - baseWidth - 5));

        const r = Math.random();
        const isMoving = r < MOVING_PLATFORM_CHANCE;
        const hasSpring = !isMoving && r < (MOVING_PLATFORM_CHANCE + SPRING_CHANCE);
        const hasStar = !isMoving && !hasSpring && r < (MOVING_PLATFORM_CHANCE + SPRING_CHANCE + STAR_CHANCE);
        const hasEnemy = !isMoving && !hasSpring && !hasStar && r < (MOVING_PLATFORM_CHANCE + SPRING_CHANCE + STAR_CHANCE + 0.05);

        platforms.push({
            x: newX,
            y: currentY,
            width: baseWidth,
            height: 10,
            touchTime: null,
            isStartingFloor: false,
            number: i,
            isMoving: isMoving,
            startX: isMoving ? newX : null,
            startY: isMoving ? currentY : null,
            moveOffset: isMoving ? 0 : null,
            hasSpring: hasSpring,
            hasStar: hasStar
        });

        if (hasEnemy && i >= 3) {
            createEnemy(platforms[platforms.length - 1]);
        }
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
    gameState.currentTheme = 'ice'; // Reset to default theme
    gameState.screenShakeTimer = 0; // Reset screen shake
    gameState.starTimer = 0; // Reset star power-up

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
    
    // Get player name (default to 'Player' if not set)
    const playerName = gameState.playerName || 'Player';
    
    // Step 1: Parse existing scores from localStorage
    let highScores = JSON.parse(localStorage.getItem(LEADERBOARD_KEY));
    if (highScores === null) {
        highScores = []; // Initialize empty array if none exist
    }
    
    // Step 2: Push the new score as object
    highScores.push({ name: playerName, score: newScore });
    
    // Step 3: Sort descending by score (highest to lowest)
    highScores.sort(function(a, b) {
        return b.score - a.score;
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
    const rawData = localStorage.getItem(LEADERBOARD_KEY);
    if (!rawData) return [];
    
    const data = JSON.parse(rawData);
    
    // Handle old format (array of numbers) - convert to new format
    if (Array.isArray(data)) {
        // Check if it's old format (all numbers) or new format (objects)
        const isOldFormat = data.length > 0 && typeof data[0] === 'number';
        
        if (isOldFormat) {
            // Convert old numbers to new object format
            const newData = data.map(score => ({
                name: 'Legacy',
                score: score
            }));
            // Save converted data
            localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(newData));
            return newData;
        }
    }
    
    return data || [];
}

// ============================================
// CAMERA / WEBCAM FUNCTIONALITY
// ============================================
let webcamStream = null;

// Camera stream is transient (live only) and never stored locally or remotely.
// Setup webcam capture
async function setupCamera() {
    try {
        const videoElement = document.getElementById('webcamPreview');
        if (!videoElement) return;
        
        webcamStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 320 },
                height: { ideal: 240 },
                facingMode: 'user'
            } 
        });
        videoElement.srcObject = webcamStream;
        console.log('Webcam initialized');
    } catch (err) {
        console.log('Webcam not available:', err);
    }
}

// Initialize MediaPipe hand tracking
function initializeMediaPipe() {
    // Create Hands object from MediaPipe
    const hands = new window.Hands({
        locateFile: function(file) {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
    });
    
    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7
    });
    
    // Process hand landmarks
    hands.onResults(function(results) {
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            // Mirrored X coordinate: 1 - x (webcam is flipped)
            gameState.handX = 1.0 - results.multiHandLandmarks[0][9].x;
        }
    });
    
    // Setup camera stream
    const videoElement = document.getElementById('webcamPreview');
    const camera = new window.Camera(videoElement, {
        onFrame: async function() {
            await hands.send({ image: videoElement });
        },
        width: 320,
        height: 240
    });
    
    camera.start();
}

// Start the game when player clicks START
function startGame() {
    // Get player name from input
    const nameInput = document.getElementById('playerName');
    if (nameInput && nameInput.value.trim()) {
        gameState.playerName = nameInput.value.trim();
    } else {
        gameState.playerName = 'Guest';
    }
    
    // Mark game as started
    gameState.isStarted = true;
    
    // Hide start screen
    const startScreen = document.getElementById('startScreen');
    if (startScreen) {
        startScreen.style.display = 'none';
    }
    
    // Resume audio context (required for Safari)
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    // Start background music
    if (!gameState.musicStarted) {
        bgMusic.play().catch(() => {});
        gameState.musicStarted = true;
    }
    
    // Initialize platforms and set player position
    initializePlatforms();
    player.x = GAME_WIDTH / 2;
    player.y = platforms[0].y - player.height;
    
    // ============================================
    // DEVICE ORIENTATION (TILT) CONTROLS
    // Request permission for iOS and setup tilt listener
    // ============================================
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        // iOS 13+ requires permission
        DeviceOrientationEvent.requestPermission()
            .then(permission => {
                if (permission === 'granted') {
                    window.addEventListener('deviceorientation', handleTilt);
                }
            })
            .catch(console.error);
    } else {
        // Android and older iOS
        window.addEventListener('deviceorientation', handleTilt);
    }
    
    console.log('Game started with name:', gameState.playerName);
}

// Handle device tilt input
function handleTilt(event) {
    if (event.gamma !== null) {
        gameState.deviceGamma = event.gamma;
    }
}

// Initialize start button when DOM is ready
function initStartButton() {
    const startNormalBtn = document.getElementById('startNormalBtn');
    const startCameraBtn = document.getElementById('startCameraBtn');
    
    if (startNormalBtn) {
        startNormalBtn.addEventListener('click', startGame);
    }
    
    if (startCameraBtn) {
        startCameraBtn.addEventListener('click', function() {
            gameState.controlMode = 'camera';
            initializeMediaPipe();
            startGame();
        });
    }
    
    // Also setup camera
    setupCamera();
}

// Call initialization when script loads
initStartButton();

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
        // Decrement screen shake timer even when game is over
        if (gameState.screenShakeTimer > 0) {
            gameState.screenShakeTimer--;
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
    // UPDATE SCREEN SHAKE TIMER
    // Decay back to normal
    // ============================================
    if (gameState.screenShakeTimer > 0) {
        gameState.screenShakeTimer--;
    }

    // ============================================
    // PHYSICS
    // ============================================
    
    // Horizontal movement - Keyboard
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

    // Horizontal movement - Device Tilt (with deadzone and wall safety)
    if (gameState.deviceGamma !== null && gameState.deviceGamma !== 0) {
        const deadzone = 5; // Ignore tilt within ±5 degrees
        const tilt = gameState.deviceGamma;
        
        if (Math.abs(tilt) > deadzone) {
            // Calculate tilt force: higher sensitivity = more acceleration
            const tiltForce = (tilt - Math.sign(tilt) * deadzone) * gameState.tiltSensitivity;
            
            // Apply tilt force to velocity (capped at max speed)
            if (tiltForce > 0) {
                if (player.velX < player.speed) {
                    player.velX = Math.min(player.velX + tiltForce, player.speed);
                }
            } else {
                if (player.velX > -player.speed) {
                    player.velX = Math.max(player.velX + tiltForce, -player.speed);
                }
            }
        }
    }
    
    // Cap velocity to prevent wall clipping (with safety buffer)
    const maxVelX = MAX_VEL_X || player.speed;
    
    // Camera/Hand tracking physics
    if (gameState.controlMode === 'camera') {
        const targetX = gameState.handX * GAME_WIDTH;
        const playerCenter = player.x + player.width / 2;
        const diff = targetX - playerCenter;
        player.velX = diff * 0.15; // Smooth velocity with 0.15 factor
        player.velX = Math.max(-maxVelX, Math.min(player.velX, maxVelX));
    }
    
    player.velX = Math.max(-maxVelX, Math.min(player.velX, maxVelX));

    // Apply friction and gravity
    player.velX *= FRICTION;
    player.velY += GRAVITY;

    // Update position
    player.x += player.velX;
    player.y += player.velY;
    
    // Safety check: if player position becomes NaN, reset to center
    if (isNaN(player.x) || isNaN(player.y)) {
        console.error('Player position became NaN, resetting to center');
        player.x = GAME_WIDTH / 2;
        player.y = gameHeight - 150;
        player.velX = 0;
        player.velY = 0;
    }

    // ============================================
    // MOVING PLATFORM LOGIC (horizontal sine movement)
    // ============================================
    platforms.forEach(platform => {
        if (platform.isMoving) {
            const newX = platform.startX + Math.sin(Date.now() / 1000) * 50;
            const deltaX = newX - platform.x;
            platform.x = newX;

            // Keep enemies on moving platform attached
            gameState.enemies.forEach(enemy => {
                if (enemy.platformRef === platform) {
                    enemy.x += deltaX;
                }
            });
        }
    });

    // ============================================
    // SCREEN SCROLL & SCORING
    // When player climbs, the world scrolls down
    // Higher jumps = more points
    // ============================================
    if (player.y < gameHeight / 2) {
        // Calculate scroll amount based on velocity
        const scrollAmount = Math.abs(player.velY);
        player.y += scrollAmount;

        // Award points: Higher velocity = higher jumps = more points
        gameState.score += Math.floor(scrollAmount * SPEED_MULTIPLIER);

        // Scroll all platforms down
        platforms.forEach(platform => {
            platform.y += scrollAmount;
            if (platform.isMoving) {
                platform.startY += scrollAmount;
            }

            // Reset platforms that go off-screen
            if (platform.y > gameHeight) {
                const highest = Math.min(...platforms.map(p => p.y));
                const newY = highest - MIN_PLATFORM_GAP_Y;
                platform.y = newY;
                
                // Absolute platform clamping - ensure never overlapping walls (with 5px safety buffer)
                const platformWidth = getPlatformWidth();
                const availableWidth = GAME_WIDTH - (WALL_WIDTH * 2) - platformWidth;
                const newX = WALL_WIDTH + 5 + Math.random() * (availableWidth - 10);
                // Extra padding to ensure milestone text doesn't clip walls
                platform.x = Math.max(WALL_WIDTH + 5, Math.min(newX, GAME_WIDTH - WALL_WIDTH - platformWidth - 5));
                platform.touchTime = null;

                const r = Math.random();
                platform.isMoving = r < MOVING_PLATFORM_CHANCE;
                platform.hasSpring = !platform.isMoving && r < (MOVING_PLATFORM_CHANCE + SPRING_CHANCE);
                platform.hasStar = !platform.isMoving && !platform.hasSpring && r < (MOVING_PLATFORM_CHANCE + SPRING_CHANCE + STAR_CHANCE);
                platform.startY = platform.isMoving ? newY : null;
                platform.startX = platform.isMoving ? platform.x : null;
                platform.moveOffset = platform.isMoving ? 0 : null;

                platformCounter++;
                platform.number = platformCounter;

                // Theme cycling: every 100 platforms (0-100 ice, 100-200 fire, 200-300 earth)
                const themeIndex = Math.floor((platformCounter % 300) / 100);
                const newTheme = themeIndex === 0 ? 'ice' : themeIndex === 1 ? 'fire' : 'earth';
                if (newTheme !== gameState.currentTheme) {
                    gameState.currentTheme = newTheme;
                    gameState.screenShakeTimer = 15;
                    if (typeof playHitSound === 'function') {
                        playHitSound();
                    }
                }

                const hasEnemy = !platform.isMoving && !platform.hasSpring && !platform.hasStar && r < (MOVING_PLATFORM_CHANCE + SPRING_CHANCE + STAR_CHANCE + 0.05);
                if (hasEnemy && platformCounter >= 3) {
                    createEnemy(platform);
                }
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
    // PLATFORM COLLISION & COMBO SYSTEM
    // Landing on a platform starts the 4-second timer
    // Also handles jump buffering - immediate jump on landing if buffer active
    // Also tracks platform numbers for combo system
    // ============================================
    let onPlatform = false;
    platforms.forEach(platform => {
        // Fix high-speed collision tunneling by checking previous frame position
        const prevBottom = player.y + player.height - player.velY;
        const currBottom = player.y + player.height;
        
        if (
            player.velY > 0 && // Player is falling
            player.x + player.width > platform.x && // Horizontal overlap
            player.x < platform.x + platform.width &&
            currBottom >= platform.y && // Current below platform top
            prevBottom <= platform.y + 10 // Previous was at or above platform (with tolerance)
        ) {
            player.jumping = false;
            player.velY = 0;
            player.y = platform.y - player.height;
            onPlatform = true;

            if (platform.isMoving) {
                player.y = platform.y - player.height;
                // Fluid movement: apply delta instead of overriding x
                // Store previous x and apply delta for walking ability
                if (platform.prevX !== undefined) {
                    const deltaX = platform.x - platform.prevX;
                    player.x += deltaX;
                }
                platform.prevX = platform.x;
                // Clamp player x to stay within walls when attached to moving platform
                player.x = Math.max(WALL_WIDTH, Math.min(player.x, GAME_WIDTH - WALL_WIDTH - player.width));
            }

            if (platform.hasSpring) {
                player.velY = BASE_JUMP * 2; // strong spring bounce
                gameState.squashStretchScale = 1.6;
                if (typeof playTone === 'function') {
                    playTone(800, 'square', 0.1);
                } else {
                    playJumpSound();
                }
            }
            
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
            
            // ============================================
            // STAR POWER-UP COLLECTION
            // ============================================
            if (platform.hasStar) {
                gameState.starTimer = STAR_DURATION;
                platform.hasStar = false;
            }
            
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
    // UPDATE STAR TIMER
    // ============================================
    if (gameState.starTimer > 0) {
        gameState.starTimer--;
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

    // ============================================
    // CANVAS EDGES & WALL COLLISION
    // Player bounces off snow walls instead of passing through
    // Must be at the END of updateGame to catch any platform attachment pushing
    // ============================================
    if (player.x <= WALL_WIDTH) {
        player.x = WALL_WIDTH;
        player.velX = -player.velX * 0.5;
    } else if (player.x >= GAME_WIDTH - WALL_WIDTH - player.width) {
        player.x = GAME_WIDTH - WALL_WIDTH - player.width;
        player.velX = -player.velX * 0.5;
    }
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

    // Fixed timestep updates - only when game has started
    let iterations = 0;
    if (gameState.isStarted) {
        while (accumulator >= FRAME_TIME && iterations < 10) {
            updateGame();
            accumulator -= FRAME_TIME;
            iterations++;
        }
    } else {
        // Reset accumulator when not started to prevent burst on start
        accumulator = 0;
    }

    // Draw at screen refresh rate
    drawGame();
    requestAnimationFrame(gameLoop);
}

// Initialize input handlers when engine loads
setupInputHandlers();
