// ============================================
// Renderer and drawing logic
// ============================================

// Helper function to draw a 5-pointed star
function drawStar(x, y, points, outerRadius, innerRadius) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const px = x + radius * Math.cos(angle);
        const py = y + radius * Math.sin(angle);
        if (i === 0) {
            ctx.moveTo(px, py);
        } else {
            ctx.lineTo(px, py);
        }
    }
    ctx.closePath();
}

// Helper function to draw a detailed spring
function drawSpring(springX, springY) {
    const coilWidth = 14;
    const coilHeight = 16;
    const coils = 6;
    
    // Draw dark gray base plate
    ctx.fillStyle = '#404040';
    ctx.fillRect(springX - 12, springY + coilHeight / 2, 24, 4);
    
    // Draw metallic zigzag coil
    ctx.strokeStyle = '#C0C0C0'; // Shiny silver
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    const startX = springX - coilWidth / 2;
    const endX = springX + coilWidth / 2;
    const stepY = coilHeight / coils;
    
    ctx.moveTo(startX, -coilHeight / 2);
    for (let i = 0; i < coils; i++) {
        const y1 = -coilHeight / 2 + (i * stepY) + stepY / 2;
        const y2 = -coilHeight / 2 + (i + 1) * stepY;
        ctx.lineTo(endX, y1);
        ctx.lineTo(startX, y2);
    }
    ctx.stroke();
}

function drawSnowflakes() {
    ctx.fillStyle = 'white';
    gameState.snowflakes.forEach(flake => {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawEnemiesAndBullets() {
    // Draw bullets
    gameState.bullets.forEach(bullet => {
        if (enemyImages['blue'] && enemyImages['blue'].complete && enemyImages['blue'].naturalWidth > 0) {
            ctx.drawImage(enemyImages['blue'], bullet.x - 5, bullet.y - 5, 10, 10);
        }
    });

    // Draw enemies
    gameState.enemies.forEach(enemy => {
        if (enemyImages[enemy.color] && enemyImages[enemy.color].complete && enemyImages[enemy.color].naturalWidth > 0) {
            ctx.drawImage(enemyImages[enemy.color], enemy.x, enemy.y, enemy.width, enemy.height);
        }
    });
}

function drawGame() {
    // Clear canvas using game dimensions
    ctx.clearRect(0, 0, GAME_WIDTH, gameHeight);

    // ============================================
    // START SCREEN RENDERING
    // Show themed background with blur when game hasn't started
    // ============================================
    if (!gameState.isStarted) {
        // Draw themed background (Ice/Fire/Earth based on theme)
        let bgGradient;
        switch(gameState.currentTheme) {
            case 'fire':
                bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
                bgGradient.addColorStop(0, '#4b0000');
                bgGradient.addColorStop(1, '#000000');
                break;
            case 'earth':
                bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
                bgGradient.addColorStop(0, '#0b3d16');
                bgGradient.addColorStop(1, '#3d2b1f');
                break;
            default: // ice
                bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
                bgGradient.addColorStop(0, '#191970');
                bgGradient.addColorStop(1, '#4682B4');
        }
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, GAME_WIDTH, gameHeight);
        
        // Draw walls
        ctx.fillStyle = gameState.currentTheme === 'earth' ? '#696969' : 'white';
        ctx.fillRect(0, 0, WALL_WIDTH, gameHeight);
        ctx.fillRect(GAME_WIDTH - WALL_WIDTH, 0, WALL_WIDTH, gameHeight);
        
        // Draw darker overlay for start screen
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(0, 0, GAME_WIDTH, gameHeight);
        
        // Draw webcam video in circular clip (if available)
        const videoElement = document.getElementById('webcamPreview');
        if (videoElement && videoElement.readyState >= 2) {
            const centerX = GAME_WIDTH / 2;
            const centerY = 160;
            const radius = 50;
            
            // Pulsing glow effect around webcam
            const glowPulse = Math.sin(Date.now() / 300) * 5 + 10;
            ctx.save();
            ctx.shadowColor = '#00d4ff';
            ctx.shadowBlur = glowPulse;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius + 3, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(0, 212, 255, 0.8)';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.restore();
            
            ctx.save();
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            
            // Draw video flipped horizontally (mirror effect)
            ctx.translate(centerX, centerY);
            ctx.scale(-1, 1);
            ctx.drawImage(videoElement, -radius, -radius, radius * 2, radius * 2);
            ctx.restore();
            
            // Draw 3px white border around circle
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Draw pulsating title
        const pulseScale = 1 + Math.sin(Date.now() / 300) * 0.05;
        ctx.save();
        ctx.translate(GAME_WIDTH / 2, 200);
        ctx.scale(pulseScale, pulseScale);
        ctx.translate(-GAME_WIDTH / 2, -200);
        
        // Title glow
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#00d4ff';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('ICY TOWER', GAME_WIDTH / 2, 200);
        ctx.shadowBlur = 0;
        ctx.restore();
        
        // Subtitle
        ctx.fillStyle = '#87CEEB';
        ctx.font = '16px Arial';
        ctx.fillText('Climb to the top!', GAME_WIDTH / 2, 240);
        ctx.textAlign = 'left';
        
        return; // Don't draw rest of game when not started
    }

    // ============================================
    // SCREEN SHAKE (Combo Intensity + Theme Transition)
    // Skip shake on game over
    // ============================================
    ctx.save();
    let shakeStrength = 0;
    
    if (!gameState.isGameOver) {
        // Theme transition shake
        if (gameState.screenShakeTimer > 0) {
            shakeStrength = 8;
        }
        // Combo shake
        if (gameState.comboCount > 5) {
            shakeStrength = Math.max(shakeStrength, Math.min(6, (gameState.comboCount - 5) * 0.7));
        }
    }
    
    if (shakeStrength > 0) {
        const offsetX = (Math.random() - 0.5) * shakeStrength;
        const offsetY = (Math.random() - 0.5) * shakeStrength;
        ctx.translate(offsetX, offsetY);
    }
    
    // Theme transition flash effect (1-second full-screen white flash when theme changes)
    if (gameState.screenShakeTimer > 0 && gameState.screenShakeTimer <= 60) {
        // Full screen white flash that fades out quickly (1 second = 60 frames at 60fps)
        const flashAlpha = gameState.screenShakeTimer > 30 ? 
            (60 - gameState.screenShakeTimer) / 30 : // Fade out
            gameState.screenShakeTimer / 30; // Flash in
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha * 0.6})`;
        ctx.fillRect(0, 0, GAME_WIDTH, gameHeight);
    }

    // ============================================
    // ATMOSPHERIC BACKGROUND (Theme-based image)
    // ============================================
    switch(gameState.currentTheme) {
        case 'ice': ctx.drawImage(bgIce, 0, 0, GAME_WIDTH, gameHeight); break;
        case 'fire': ctx.drawImage(bgFire, 0, 0, GAME_WIDTH, gameHeight); break;
        case 'earth': ctx.drawImage(bgEarth, 0, 0, GAME_WIDTH, gameHeight); break;
    }

    // ============================================
    // WALLS (Theme-based)
    // ============================================
    switch(gameState.currentTheme) {
        case 'fire':
            // Glowing Lava walls
            const lavaGradientLeft = ctx.createLinearGradient(0, 0, WALL_WIDTH, 0);
            lavaGradientLeft.addColorStop(0, '#ff4500');
            lavaGradientLeft.addColorStop(0.5, '#ff8c00');
            lavaGradientLeft.addColorStop(1, '#8b0000');
            ctx.fillStyle = lavaGradientLeft;
            ctx.fillRect(0, 0, WALL_WIDTH, gameHeight);
            
            const lavaGradientRight = ctx.createLinearGradient(GAME_WIDTH - WALL_WIDTH, 0, GAME_WIDTH, 0);
            lavaGradientRight.addColorStop(0, '#8b0000');
            lavaGradientRight.addColorStop(0.5, '#ff8c00');
            lavaGradientRight.addColorStop(1, '#ff4500');
            ctx.fillStyle = lavaGradientRight;
            ctx.fillRect(GAME_WIDTH - WALL_WIDTH, 0, WALL_WIDTH, gameHeight);
            break;
        case 'earth':
            // Stone/Ancient Brick walls
            const stoneGradientLeft = ctx.createLinearGradient(0, 0, WALL_WIDTH, 0);
            stoneGradientLeft.addColorStop(0, '#696969');
            stoneGradientLeft.addColorStop(0.5, '#808080');
            stoneGradientLeft.addColorStop(1, '#505050');
            ctx.fillStyle = stoneGradientLeft;
            ctx.fillRect(0, 0, WALL_WIDTH, gameHeight);
            
            // Add crack details
            ctx.strokeStyle = '#333333';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(5, 100); ctx.lineTo(8, 120);
            ctx.moveTo(12, 250); ctx.lineTo(10, 280);
            ctx.moveTo(6, 400); ctx.lineTo(9, 430);
            ctx.stroke();
            
            const stoneGradientRight = ctx.createLinearGradient(GAME_WIDTH - WALL_WIDTH, 0, GAME_WIDTH, 0);
            stoneGradientRight.addColorStop(0, '#505050');
            stoneGradientRight.addColorStop(0.5, '#808080');
            stoneGradientRight.addColorStop(1, '#696969');
            ctx.fillStyle = stoneGradientRight;
            ctx.fillRect(GAME_WIDTH - WALL_WIDTH, 0, WALL_WIDTH, gameHeight);
            
            ctx.strokeStyle = '#333333';
            ctx.beginPath();
            ctx.moveTo(GAME_WIDTH - 5, 150); ctx.lineTo(GAME_WIDTH - 8, 180);
            ctx.moveTo(GAME_WIDTH - 12, 350); ctx.lineTo(GAME_WIDTH - 10, 390);
            ctx.stroke();
            break;
        default: // ice
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, WALL_WIDTH, gameHeight);
            ctx.fillRect(GAME_WIDTH - WALL_WIDTH, 0, WALL_WIDTH, gameHeight);
    }

    // ============================================
    // PARTICLES (Theme-based)
    // ============================================
    switch(gameState.currentTheme) {
        case 'fire':
            // Orange/Yellow flickering embers
            gameState.snowflakes.forEach(flake => {
                const flicker = Math.random() * 0.3 + 0.7;
                ctx.fillStyle = Math.random() > 0.5 ? 
                    `rgba(255, 200, 0, ${flicker})` : 
                    `rgba(255, 100, 0, ${flicker})`;
                ctx.beginPath();
                ctx.arc(flake.x, flake.y, 2, 0, Math.PI * 2);
                ctx.fill();
            });
            // Ember particles
            ctx.fillStyle = '#FF4500';
            for(let i = 0; i < 20; i++) {
                const ex = (i * 37 + Date.now() / 50) % GAME_WIDTH;
                const ey = (i * 53 + Date.now() / 30) % gameHeight;
                ctx.fillRect(ex, ey, 2, 2);
            }
            break;
        case 'earth':
            // Small brown dust particles or green leaves
            gameState.snowflakes.forEach(flake => {
                ctx.fillStyle = Math.random() > 0.3 ? '#8B4513' : '#228B22';
                ctx.beginPath();
                ctx.arc(flake.x, flake.y, 1.5, 0, Math.PI * 2);
                ctx.fill();
            });
            // Dust particles
            ctx.fillStyle = '#A0522D';
            for(let i = 0; i < 15; i++) {
                const dx = (i * 41 + Date.now() / 100) % GAME_WIDTH;
                const dy = (i * 29 + Date.now() / 80) % gameHeight;
                ctx.fillRect(dx, dy, 1, 1);
            }
            break;
        default: // ice
            drawSnowflakes();
            // Distant stars/snowflakes
            const starPositions = [
                {x: 45, y: 120}, {x: 180, y: 80}, {x: 320, y: 200}, {x: 450, y: 150}, {x: 580, y: 90},
                {x: 700, y: 180}, {x: 120, y: 300}, {x: 250, y: 350}, {x: 380, y: 280}, {x: 520, y: 400},
                {x: 650, y: 320}, {x: 80, y: 450}, {x: 200, y: 500}, {x: 340, y: 480}, {x: 480, y: 550},
                {x: 600, y: 470}, {x: 720, y: 520}, {x: 30, y: 600}, {x: 150, y: 680}, {x: 280, y: 620},
                {x: 410, y: 700}, {x: 540, y: 650}, {x: 670, y: 720}, {x: 100, y: 750}, {x: 230, y: 800},
                {x: 360, y: 780}, {x: 490, y: 850}, {x: 620, y: 770}, {x: 750, y: 830}, {x: 50, y: 880},
                {x: 170, y: 920}, {x: 300, y: 870}, {x: 430, y: 950}, {x: 560, y: 900}, {x: 690, y: 980},
                {x: 20, y: 1020}, {x: 140, y: 1080}, {x: 270, y: 1050}, {x: 400, y: 1120}, {x: 530, y: 1060},
                {x: 660, y: 1150}, {x: 90, y: 1180}, {x: 220, y: 1230}, {x: 350, y: 1200}, {x: 480, y: 1280},
                {x: 610, y: 1220}, {x: 740, y: 1300}, {x: 60, y: 1340}, {x: 190, y: 1400}, {x: 320, y: 1360},
                {x: 450, y: 1440}, {x: 580, y: 1380}, {x: 710, y: 1460}, {x: 110, y: 1500}, {x: 240, y: 1560},
                {x: 370, y: 1520}, {x: 500, y: 1600}, {x: 630, y: 1540}, {x: 760, y: 1620}
            ];
            ctx.fillStyle = 'white';
            starPositions.forEach(star => ctx.fillRect(star.x, star.y, 1, 1));
    }

    // ============================================
    // SCORE HUD (Glassmorphism with Theme Glow)
    // ============================================
    if (!gameState.isGameOver) {
        const hudX = 10;
        const hudY = 10;
        const hudWidth = 130;
        const hudHeight = 35;
        const hudRadius = 8;

        // Determine theme color for border and glow
        const themeColor = gameState.currentTheme === 'fire' ? '#FF4500' : 
                          gameState.currentTheme === 'earth' ? '#228B22' : '#00d4ff';

        // Outer glow effect
        ctx.save();
        ctx.shadowColor = themeColor;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = themeColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudWidth, hudHeight, hudRadius);
        ctx.stroke();
        ctx.restore();

        // Glassmorphism effect
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudWidth, hudHeight, hudRadius);
        ctx.fill();
        
        // Neon border
        ctx.strokeStyle = themeColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudWidth, hudHeight, hudRadius);
        ctx.stroke();

        ctx.fillStyle = 'white';
        ctx.font = 'bold 18px Arial';
        ctx.fillText('Score: ' + gameState.score, hudX + 12, hudY + 24);
    }

    // ============================================
    // DIFFICULTY UP
    // ============================================
    if (gameState.difficultyUpTimer > 0 && !gameState.isGameOver) {
        let opacity = gameState.difficultyUpTimer / 120;
        let yPos = 100 - ((1 - opacity) * 40);

        ctx.fillStyle = `rgba(255, 50, 50, ${opacity})`;
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('DIFFICULTY UP!', GAME_WIDTH / 2, yPos);
        ctx.textAlign = 'left';
    }

    // ============================================
    // COMBO TEXT DISPLAY + BAR (Enhanced with Pulsing)
    // ============================================
    if (gameState.comboTimer > 0) {
        // ============================================
        // Horizontal Combo Progress Bar (under Score HUD)
        // ============================================
        const comboBarX = 10;
        const comboBarY = 52;
        const comboBarWidth = 130;
        const comboBarHeight = 6;
        const comboProgress = gameState.comboTimer / gameState.maxComboTimer;
        
        // Background bar
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.roundRect(comboBarX, comboBarY, comboBarWidth, comboBarHeight, 3);
        ctx.fill();
        
        // Gradient that changes from Yellow to Red as timer runs out
        const comboGradient = ctx.createLinearGradient(comboBarX, 0, comboBarX + comboBarWidth, 0);
        comboGradient.addColorStop(0, '#FFFF00');
        comboGradient.addColorStop(0.5, '#FFA500');
        comboGradient.addColorStop(1, '#FF4500');
        
        ctx.fillStyle = comboGradient;
        ctx.beginPath();
        ctx.roundRect(comboBarX, comboBarY, comboBarWidth * comboProgress, comboBarHeight, 3);
        ctx.fill();
        
        // ============================================
        // Pulsating Combo Text
        // ============================================
        const baseFont = 16;
        const scaleUp = gameState.comboCount > 5 ? 1.3 : 1;
        const glowPulse = Math.sin(Date.now() / 100) * 0.3 + 0.7;
        
        // Pulsing scale transform
        const pulseScale = 1 + Math.sin(Date.now() / 100) * 0.1;
        
        // Text with glow
        ctx.save();
        ctx.translate(player.x + player.width / 2, player.y - 20);
        ctx.scale(pulseScale, pulseScale);
        ctx.translate(-(player.x + player.width / 2), -(player.y - 20));
        
        ctx.shadowColor = '#FFFF00';
        ctx.shadowBlur = 15 * glowPulse;
        ctx.fillStyle = '#FFFF00';
        ctx.font = 'bold ' + Math.floor(baseFont * scaleUp) + 'px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(gameState.comboText, player.x + player.width / 2, player.y - 20);
        ctx.restore();
        ctx.textAlign = 'left';
        
        // ============================================
        // Existing Vertical Combo Power Bar (right side)
        // ============================================
        const barX = GAME_WIDTH - WALL_WIDTH - 15;
        const barY = 20;
        const barWidth = 10;
        const barTotalHeight = gameHeight - 40;
        const barHeight = (gameState.comboTimer / gameState.maxComboTimer) * barTotalHeight;
        const barFillY = barY + (barTotalHeight - barHeight);
        
        // Bar background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barTotalHeight + 4);
        
        // Bar fill with gradient based on combo count
        const barGradient = ctx.createLinearGradient(0, barFillY, 0, barFillY + barHeight);
        if (gameState.comboCount >= 10) {
            barGradient.addColorStop(0, '#FF00FF');
            barGradient.addColorStop(1, '#FF4500');
        } else if (gameState.comboCount >= 5) {
            barGradient.addColorStop(0, '#FFFF00');
            barGradient.addColorStop(1, '#FF4500');
        } else {
            barGradient.addColorStop(0, '#FFA500');
            barGradient.addColorStop(1, '#FF6347');
        }
        ctx.fillStyle = barGradient;
        ctx.fillRect(barX, barFillY, barWidth, barHeight);
    }

    // ============================================
    // DRAW PLATFORMS (Image-based)
    // ============================================
    platforms.forEach(platform => {
        // Select platform image based on theme
        let currentPlatformImg;
        switch(gameState.currentTheme) {
            case 'ice': currentPlatformImg = platformIce; break;
            case 'fire': currentPlatformImg = platformFire; break;
            case 'earth': currentPlatformImg = platformEarth; break;
        }
        
        // Draw platform image
        ctx.drawImage(currentPlatformImg, platform.x, platform.y, platform.width, platform.height);

        // Draw spring on top of image
        if (platform.hasSpring) {
            const springX = platform.x + platform.width / 2;
            const springY = platform.y - 8;
            drawSpring(springX, springY);
        }

        // Draw star on top of image
        if (platform.hasStar) {
            const starX = platform.x + platform.width / 2;
            const starY = platform.y - 12;
            ctx.fillStyle = '#FFFF00'; // bright yellow
            drawStar(starX, starY, 5, 8, 3.5);
            ctx.fill();
            ctx.strokeStyle = '#FFD700'; // golden outline
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        // Draw floor number
        if (platform.number > 0 && platform.number % 10 === 0) {
            ctx.fillStyle = '#191970';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(platform.number, platform.x + platform.width / 2, platform.y + 25);
            ctx.textAlign = 'left';
        }
    });

    // ============================================
    // DRAW PLAYER (Vector-based - Leonardo Style)
    // ============================================
    // Constants for player size (matching original Icy Tower proportions)
    const PLAYER_WIDTH = 40;
    const PLAYER_HEIGHT = 45;
    
    // Calculate squash/stretch based on velocity
    const squashStretch = player.velY < -5 ? 1.2 : (player.velY > 5 ? 0.85 : 1);
    
    // Draw player using vector graphics based on theme
    // Anchor feet exactly to mathematical floor
    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y + player.height);
    ctx.scale(1 / squashStretch, squashStretch);
    ctx.translate(-PLAYER_WIDTH / 2, -PLAYER_HEIGHT);
    
    // Base dimensions
    const baseWidth = PLAYER_WIDTH;
    const baseHeight = PLAYER_HEIGHT;
    
    // Elemental Contrast: Reverse theme logic for visual contrast
    // Ice background → Fire golem (orange/red)
    // Fire background → Ice golem (blue/white)  
    // Earth background → Ice golem (blue/white for high contrast)
    const contrastTheme = gameState.currentTheme === 'fire' ? 'ice' : 'fire';
    
    if (contrastTheme === 'ice') {
        // ============================================
        // ICE GOLEM - Crystalline, sharp edges, blue gradient
        // ============================================
        
        // Body gradient - light blue to white
        const bodyGradient = ctx.createLinearGradient(0, 0, baseWidth, baseHeight);
        bodyGradient.addColorStop(0, '#87CEEB');
        bodyGradient.addColorStop(0.5, '#E0FFFF');
        bodyGradient.addColorStop(1, '#B0E0E6');
        
        // Crystalline torso with jagged edges
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.2, baseHeight * 0.3); // top left
        ctx.lineTo(baseWidth * 0.3, baseHeight * 0.15); // jagged point 1
        ctx.lineTo(baseWidth * 0.4, baseHeight * 0.25); // jagged valley
        ctx.lineTo(baseWidth * 0.5, baseHeight * 0.1);  // top center spike
        ctx.lineTo(baseWidth * 0.6, baseHeight * 0.25); // jagged valley
        ctx.lineTo(baseWidth * 0.7, baseHeight * 0.15); // jagged point 2
        ctx.lineTo(baseWidth * 0.8, baseHeight * 0.3); // top right
        ctx.lineTo(baseWidth * 0.85, baseHeight * 0.5); // right side
        ctx.lineTo(baseWidth * 0.75, baseHeight * 0.7); // bottom right
        ctx.lineTo(baseWidth * 0.5, baseHeight * 0.75); // bottom center
        ctx.lineTo(baseWidth * 0.25, baseHeight * 0.7); // bottom left
        ctx.lineTo(baseWidth * 0.15, baseHeight * 0.5); // left side
        ctx.closePath();
        ctx.fillStyle = bodyGradient;
        ctx.fill();
        
        // Ice crystal outline
        ctx.strokeStyle = '#4682B4';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Crystal shards/spikes around head
        ctx.fillStyle = '#B0E0E6';
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            const shardX = baseWidth * (0.3 + i * 0.08);
            const shardY = baseHeight * 0.12;
            ctx.moveTo(shardX, shardY);
            ctx.lineTo(shardX + 3, shardY - 8);
            ctx.lineTo(shardX + 6, shardY);
            ctx.closePath();
            ctx.fill();
        }
        
        // Arc eyes - minimalistic
        ctx.fillStyle = '#191970';
        ctx.beginPath();
        ctx.arc(baseWidth * 0.35, baseHeight * 0.4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(baseWidth * 0.65, baseHeight * 0.4, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Feet - blob style (at bottom of player box)
        ctx.fillStyle = '#87CEEB';
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.3, baseHeight, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.7, baseHeight, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        
    } else if (contrastTheme === 'fire') {
        // ============================================
        // FIRE GOLEM - Molten lava texture, radial gradients
        // ============================================
        
        // Molten body - layered radial gradients
        const outerGradient = ctx.createRadialGradient(
            baseWidth * 0.5, baseHeight * 0.5, 0,
            baseWidth * 0.5, baseHeight * 0.5, baseWidth * 0.45
        );
        outerGradient.addColorStop(0, '#FF4500');  // orange core
        outerGradient.addColorStop(0.5, '#FF6347'); // red
        outerGradient.addColorStop(1, '#8B0000');   // dark red outer
        
        // Main body - circular torso
        ctx.beginPath();
        ctx.arc(baseWidth * 0.5, baseHeight * 0.45, baseWidth * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = outerGradient;
        ctx.fill();
        
        // Inner glow - orange core
        const innerGradient = ctx.createRadialGradient(
            baseWidth * 0.5, baseHeight * 0.4, 0,
            baseWidth * 0.5, baseHeight * 0.4, baseWidth * 0.2
        );
        innerGradient.addColorStop(0, '#FFA500');
        innerGradient.addColorStop(1, 'rgba(255, 69, 0, 0)');
        
        ctx.beginPath();
        ctx.arc(baseWidth * 0.5, baseHeight * 0.4, baseWidth * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = innerGradient;
        ctx.fill();
        
        // Dynamic flames rising from head using bezierCurveTo
        const time = Date.now() / 200;
        ctx.fillStyle = '#FF4500';
        
        // Left flame
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.35, baseHeight * 0.2);
        ctx.bezierCurveTo(
            baseWidth * 0.25 - Math.sin(time) * 5, baseHeight * 0.05,
            baseWidth * 0.3 - Math.cos(time) * 3, baseHeight * 0.1,
            baseWidth * 0.4, baseHeight * 0.15
        );
        ctx.closePath();
        ctx.fill();
        
        // Center flame (taller)
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.45, baseHeight * 0.15);
        ctx.bezierCurveTo(
            baseWidth * 0.5 - Math.sin(time + 1) * 8, baseHeight * 0.02,
            baseWidth * 0.55 + Math.cos(time + 1) * 4, baseHeight * 0.08,
            baseWidth * 0.55, baseHeight * 0.18
        );
        ctx.closePath();
        ctx.fill();
        
        // Right flame
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.55, baseHeight * 0.2);
        ctx.bezierCurveTo(
            baseWidth * 0.65 + Math.sin(time + 2) * 4, baseHeight * 0.05,
            baseWidth * 0.7 + Math.cos(time + 2) * 3, baseHeight * 0.12,
            baseWidth * 0.65, baseHeight * 0.22
        );
        ctx.closePath();
        ctx.fill();
        
        // Arc eyes - glowing yellow
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(baseWidth * 0.35, baseHeight * 0.4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(baseWidth * 0.65, baseHeight * 0.4, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Feet - blob style with lava glow (at bottom of player box)
        ctx.fillStyle = '#FF6347';
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.3, baseHeight, 12, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.7, baseHeight, 12, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        
    } else if (contrastTheme === 'earth') {
        // ============================================
        // EARTH GOLEM - Blocky, structured, brown soil texture
        // ============================================
        
        // Body gradient - brown soil texture
        const bodyGradient = ctx.createLinearGradient(0, 0, baseWidth, baseHeight);
        bodyGradient.addColorStop(0, '#8B4513');
        bodyGradient.addColorStop(0.5, '#A0522D');
        bodyGradient.addColorStop(1, '#6B3E26');
        
        // Blocky torso with rounded corners using arcTo
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.2, baseHeight * 0.35);
        ctx.arcTo(baseWidth * 0.5, baseHeight * 0.1, baseWidth * 0.8, baseHeight * 0.35, 8);
        ctx.arcTo(baseWidth * 0.9, baseHeight * 0.5, baseWidth * 0.8, baseHeight * 0.7, 6);
        ctx.arcTo(baseWidth * 0.5, baseHeight * 0.85, baseWidth * 0.2, baseHeight * 0.7, 6);
        ctx.arcTo(baseWidth * 0.1, baseHeight * 0.5, baseWidth * 0.2, baseHeight * 0.35, 8);
        ctx.closePath();
        ctx.fillStyle = bodyGradient;
        ctx.fill();
        
        // Stone texture lines
        ctx.strokeStyle = '#5D3A1A';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.25, baseHeight * 0.4);
        ctx.lineTo(baseWidth * 0.45, baseHeight * 0.38);
        ctx.moveTo(baseWidth * 0.55, baseHeight * 0.45);
        ctx.lineTo(baseWidth * 0.75, baseHeight * 0.42);
        ctx.moveTo(baseWidth * 0.3, baseHeight * 0.6);
        ctx.lineTo(baseWidth * 0.7, baseHeight * 0.58);
        ctx.stroke();
        
        // Moss/vines around head and shoulders - green blobs
        ctx.fillStyle = '#228B22';
        
        // Left shoulder vine
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.2, baseHeight * 0.35, 6, 4, -0.3, 0, Math.PI * 2);
        ctx.fill();
        
        // Right shoulder vine
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.8, baseHeight * 0.35, 6, 4, 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        // Head top moss
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.5, baseHeight * 0.2, 15, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Vines curving down
        ctx.strokeStyle = '#228B22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.15, baseHeight * 0.35);
        ctx.quadraticCurveTo(baseWidth * 0.12, baseHeight * 0.5, baseWidth * 0.18, baseHeight * 0.55);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(baseWidth * 0.85, baseHeight * 0.35);
        ctx.quadraticCurveTo(baseWidth * 0.88, baseHeight * 0.5, baseWidth * 0.82, baseHeight * 0.55);
        ctx.stroke();
        
        // Arc eyes - dark brown
        ctx.fillStyle = '#3D2314';
        ctx.beginPath();
        ctx.arc(baseWidth * 0.35, baseHeight * 0.42, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(baseWidth * 0.65, baseHeight * 0.42, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Feet - blob style (at bottom of player box)
        ctx.fillStyle = '#6B3E26';
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.3, baseHeight, 12, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(baseWidth * 0.7, baseHeight, 12, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.restore();

    // ============================================
    // STAR POWER-UP EFFECT: Glowing Player
    // ============================================
    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;
    if (gameState.starTimer > 0) {
        const glowRadiusX = (player.width / 2) + 12;
        const glowRadiusY = (player.height / 2) + 8;
        ctx.strokeStyle = `rgba(255, 215, 0, ${0.7 + Math.sin(Date.now() / 100) * 0.3})`; // pulsing golden glow
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, glowRadiusX, glowRadiusY, 0, 0, Math.PI * 2);
        ctx.stroke();
    }

    // ============================================
    // DRAW ENEMIES AND BULLETS
    // ============================================
    drawEnemiesAndBullets();

    // Restore from optional shake transform
    ctx.restore();

    // ============================================
    // GAME OVER UI
    // ============================================
    if (gameState.isGameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, GAME_WIDTH, gameHeight);

        const startX = GAME_WIDTH / 2;

        ctx.fillStyle = '#FF4444';
        ctx.font = 'bold 40px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', startX, 80);

        ctx.fillStyle = 'white';
        ctx.font = '24px Arial';
        ctx.fillText('Your Score: ' + gameState.score, startX, 130);

        ctx.fillStyle = '#00FF00';
        ctx.font = '20px Arial';
        ctx.fillText('Press R to Restart', startX, 170);

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 24px Arial';
        ctx.fillText('TOP 10 SCORES (' + gameState.controlMode.toUpperCase() + ')', startX, 230);

        const highScores = getLeaderboard();

        ctx.font = '18px Arial';

        if (highScores.length === 0) {
            ctx.fillText('No scores yet', startX, 270);
        } else {
            // Semi-transparent dark background for the list
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.roundRect(startX - 100, 245, 200, Math.min(highScores.length, 10) * 28 + 30, 8);
            ctx.fill();
            
            // Draw header row
            ctx.fillStyle = '#AAAAAA';
            ctx.fillText('#', startX - 85, 275);
            ctx.fillText('Name', startX - 40, 275);
            ctx.fillText('Score', startX + 50, 275);
            
            // Colors for top 3
            const topColors = ['#FFD700', '#C0C0C0', '#CD7F32']; // Gold, Silver, Bronze
            const topGlows = ['#FFD700', '#C0C0C0', '#CD7F32'];
            
            for (let i = 0; i < Math.min(highScores.length, 10); i++) {
                const entry = highScores[i];
                const name = entry.name || 'Guest';
                const score = entry.score || 0;
                
                // Perfectly aligned columns
                const rankX = startX - 85;
                const nameX = startX - 40;
                const scoreX = startX + 50;
                const rowY = 300 + (i * 25);
                
                if (i < 3) {
                    // Top 3 with medal colors and glow
                    ctx.save();
                    ctx.shadowColor = topGlows[i];
                    ctx.shadowBlur = 10;
                    ctx.fillStyle = topColors[i];
                    ctx.fillText((i + 1) + '.', rankX, rowY);
                    ctx.fillText(name, nameX, rowY);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillText(score.toString(), scoreX, rowY);
                    ctx.restore();
                } else {
                    // 4th+ in silver
                    ctx.fillStyle = '#C0C0C0';
                    ctx.fillText((i + 1) + '.', rankX, rowY);
                    ctx.fillText(name, nameX, rowY);
                    ctx.fillStyle = '#E0E0E0';
                    ctx.fillText(score.toString(), scoreX, rowY);
                }
            }
        }

        ctx.textAlign = 'left';
    }
}
