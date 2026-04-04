// Canvas Dimensions
const GAME_WIDTH = 500;
let gameHeight = 600;
let ratio = 1;

// Physics Constants
const TARGET_FPS = 60;
const FRAME_TIME = 1000 / TARGET_FPS;
const GRAVITY = 0.5;
const FRICTION = 0.96; // Slippery ice inertia (very low friction)
const BASE_JUMP = -10;
const SPEED_MULTIPLIER = 0.5;
const FALL_DELAY = 4000; // 4 seconds in milliseconds
const WALL_WIDTH = 20; // Snow walls thickness
const MIN_PLATFORM_GAP_Y = 50; // Minimum vertical gap between platforms
const MOVING_PLATFORM_CHANCE = 0.06; // 6% moving platform chance
const SPRING_CHANCE = 0.04; // 4% spring chance
const STAR_CHANCE = 0.03; // 3% star power-up chance
const STAR_DURATION = 360; // 6 seconds at 60fps
const MAX_VEL_X = 8; // Maximum horizontal velocity to prevent NaN errors

// Leaderboard Constants
const LEADERBOARD_KEY_NORMAL = 'icyTowerLeaderboard';
const LEADERBOARD_KEY_CAMERA = 'icyTowerLeaderboard_camera';
const MAX_LEADERBOARD_ENTRIES = 10;

// Enemy images
let enemyImages = {};
enemyImages['red'] = new Image();
enemyImages['red'].src = 'assets/images/fireball-red.png';
enemyImages['green'] = new Image();
enemyImages['green'].src = 'assets/images/fireball-green.png';
enemyImages['blue'] = new Image();
enemyImages['blue'].src = 'assets/images/fireball-blue.png';

// Game State
let gameState = {
    isGameOver: false,
    score: 0,
    hasSavedScore: false, // CRITICAL: Prevents multiple saves
    enemies: [],  // Array of enemy objects
    bullets: [],   // Array of bullet objects
    // Coyote Time & Jump Buffering
    coyoteCounter: 0,    // Frames player can still jump after leaving platform
    jumpBufferCounter: 0, // Frames to remember jump input before landing
    // Combo System
    lastPlatformNumber: 0, // Track last platform player stood on
    comboText: '',          // Text to display for combo
    comboTimer: 0,           // Timer for combo text display
    comboCount: 0,           // Current combo count
    maxComboTimer: 120,      // Constant for 2 seconds at 60fps
    isComboActive: false,    // Boolean flag for active combo
    // Difficulty Scaling
    difficultyLevel: 0,       // Current difficulty level
    difficultyUpText: '',    // Text to show when difficulty increases
    difficultyUpTimer: 0,   // Timer for difficulty up display
    difficultyUpStartY: 100, // Starting Y position for animation
    lastDifficultyLevel: 0,   // Track last difficulty for comparison
    // Audio
    musicStarted: false,      // Track if background music has started
    // Landing Sound Control
    wasInAir: true,           // Track if player was in air (to prevent constant beeping)
    // Screen Shake Effect
    screenShakeTimer: 0,       // Timer for screen shake (0 = no shake)
    // Squash & Stretch Animation
    squashStretchTimer: 0,    // Timer for squash/stretch effect
    squashStretchScale: 1,     // Scale factor (1 = normal, >1 = stretch, <1 = squash)
    // Snowflakes for simple falling snow particles
    snowflakes: [],
    snowflakeSpawnCounter: 0,  // Counter to track when to spawn new snowflakes
    // Star Power-Up
    starTimer: 0,  // Invincibility timer when star is active (in frames)
    // Theme System
    currentTheme: 'ice',  // Cycles: ice -> fire -> earth (every 100 platforms)
    // Player Info
    playerName: 'Guest',  // Player's entered name
    isStarted: false,  // Whether game has started (true after clicking START)
    // Mobile Scaling
    scaleMultiplier: 1,  // Track scaling for touch coordinates
    // Device Orientation (Tilt)
    tiltSensitivity: 0.165,  // How responsive tilt controls are (10% more responsive)
    deviceGamma: 0,  // Current left-right tilt value (-90 to 90)
    controlMode: 'normal',  // Current control method: 'normal' or 'camera'
    handX: 0.5,  // Hand tracking X coordinate (0-1, starts centered)
};

// Player and platform state
let player = {
    x: GAME_WIDTH / 2,
    y: gameHeight - 150,
    width: 20,
    height: 20,
    speed: 5,
    velX: 0,
    velY: 0,
    jumping: false
};

let platforms = [];

let keys = [];
