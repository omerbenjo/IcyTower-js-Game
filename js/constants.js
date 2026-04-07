// Canvas Dimensions
let GAME_WIDTH = window.innerWidth;
let gameHeight = window.innerHeight;
let ratio = 1;

// Platform Dimensions
const PLATFORM_HEIGHT = 45;
let PLATFORM_VERTICAL_SPACING = 160;
let PLATFORM_WIDTH_MIN = GAME_WIDTH * 0.18;
let PLATFORM_WIDTH_MAX = GAME_WIDTH * 0.35;

// Player Dimensions
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 45;

// Physics Constants
const TARGET_FPS = 60;
const FRAME_TIME = 1000 / TARGET_FPS;
const GRAVITY = 0.8; // Heavy, realistic pull
const ACCEL = 0.8; // Base acceleration for ground movement
const AIR_ACCEL = 1.4; // Higher acceleration while in air for better air control
const FRICTION = 0.88; // Slightly more slide for momentum building
const BASE_JUMP = -26; // Snappy jump impulse
const SPEED_MULTIPLIER = 0.5;
const FALL_DELAY = 4000; // 4 seconds in milliseconds
let WALL_WIDTH = GAME_WIDTH * 0.04; // Snow walls thickness (4% of screen width)
const MIN_PLATFORM_GAP_Y = 70; // Minimum vertical gap between platforms
const MOVING_PLATFORM_CHANCE = 0.06; // 6% moving platform chance
const SPRING_CHANCE = 0.04; // 4% spring chance
const STAR_CHANCE = 0.03; // 3% star power-up chance
const STAR_DURATION = 360; // 6 seconds at 60fps
const BASE_AUTO_SCROLL_SPEED = 0.3;
const AUTO_SCROLL_ACCELERATION = 0.0001;
const MAX_AUTO_SCROLL_SPEED = 3.5;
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

// Background images
const bgIce = new Image(); bgIce.src = 'assets/images/background-ice.jpg';
const bgFire = new Image(); bgFire.src = 'assets/images/background-fire.jpg';
const bgEarth = new Image(); bgEarth.src = 'assets/images/background-earth.jpg';

// Player images
const playerIce = new Image(); playerIce.src = 'assets/images/player-ice.png';
const playerFire = new Image(); playerFire.src = 'assets/images/player-fire.png';
const playerEarth = new Image(); playerEarth.src = 'assets/images/player-earth.png';

// Platform images
const platformIce = new Image(); platformIce.src = 'assets/images/platform-ice.png';
const platformFire = new Image(); platformFire.src = 'assets/images/platform-fire.png';
const platformEarth = new Image(); platformEarth.src = 'assets/images/platform-earth.png';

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
    // Auto-Scroll System
    currentAutoScrollSpeed: 0,  // Current auto-scroll speed (starts at 0)
    hasJumpedFirstTime: false,  // Track if player has jumped for the first time
};

// Player and platform state
let player = {
    x: GAME_WIDTH / 2,
    y: gameHeight - 150,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    speed: 14,
    velX: 0,
    velY: 0,
    jumping: false
};

let platforms = [];

let keys = [];
