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

    // ============================================
    // ATMOSPHERIC BACKGROUND (Theme-based)
    // ============================================
    let bgGradient;
    switch(gameState.currentTheme) {
        case 'fire':
            bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
            bgGradient.addColorStop(0, '#4b0000');  // Dark Red at top
            bgGradient.addColorStop(1, '#000000'); // Black at bottom
            break;
        case 'earth':
            bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
            bgGradient.addColorStop(0, '#0b3d16');  // Deep Forest Green at top
            bgGradient.addColorStop(1, '#3d2b1f'); // Dark Brown at bottom
            break;
        default: // ice
            bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
            bgGradient.addColorStop(0, '#191970');  // Midnight Blue at top
            bgGradient.addColorStop(1, '#4682B4'); // Steel Blue at bottom
    }
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, GAME_WIDTH, gameHeight);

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
    // SCORE HUD
    // ============================================
    if (!gameState.isGameOver) {
        const hudX = 10;
        const hudY = 10;
        const hudWidth = 130;
        const hudHeight = 35;
        const hudRadius = 8;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudWidth, hudHeight, hudRadius);
        ctx.fill();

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
    // COMBO TEXT DISPLAY + BAR
    // ============================================
    if (gameState.comboTimer > 0) {
        const barX = GAME_WIDTH - WALL_WIDTH - 15;
        const barY = 20;
        const barWidth = 10;
        const barTotalHeight = gameHeight - 40;
        const barHeight = (gameState.comboTimer / gameState.maxComboTimer) * barTotalHeight;
        const barFillY = barY + (barTotalHeight - barHeight);

        ctx.fillStyle = 'rgba(255, 165, 0, 0.9)';
        ctx.fillRect(barX, barFillY, barWidth, barHeight);

        const baseFont = 16;
        const scaleUp = gameState.comboCount > 5 ? 1.3 : 1;
        ctx.fillStyle = '#FFFF00';
        ctx.font = 'bold ' + Math.floor(baseFont * scaleUp) + 'px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(gameState.comboText, player.x + player.width / 2, player.y - 20);
        ctx.textAlign = 'left';
    }

    // ============================================
    // DRAW PLATFORMS (Theme-based)
    // ============================================
    platforms.forEach(platform => {
        let platformGradient, topColor, strokeColor;
        
        switch(gameState.currentTheme) {
            case 'fire':
                // Dark Grey volcanic rock with glowing orange top edges
                platformGradient = ctx.createLinearGradient(platform.x, platform.y + platform.height, platform.x, platform.y);
                platformGradient.addColorStop(0, '#2F2F2F');  // Dark grey
                platformGradient.addColorStop(0.7, '#3D3D3D'); // Slightly lighter
                platformGradient.addColorStop(1, '#FF4500');  // Glowing orange top
                topColor = '#FF4500';
                strokeColor = '#1a1a1a';
                break;
            case 'earth':
                // Mossy Rock (Dark Brown with bright green mossy top)
                platformGradient = ctx.createLinearGradient(platform.x, platform.y + platform.height, platform.x, platform.y);
                platformGradient.addColorStop(0, '#3d2b1f');  // Dark brown
                platformGradient.addColorStop(0.6, '#4a3728'); // Brown
                platformGradient.addColorStop(1, '#228B22');  // Bright green moss
                topColor = '#228B22';
                strokeColor = '#2F2F2F';
                break;
            default: // ice
                // Light Blue/White ice gradient
                platformGradient = ctx.createLinearGradient(platform.x, platform.y + platform.height, platform.x, platform.y);
                platformGradient.addColorStop(0, '#ADD8E6');
                platformGradient.addColorStop(1, '#FFFFFF');
                topColor = '#FFFFFF';
                strokeColor = '#333333';
        }

        ctx.fillStyle = platformGradient;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        ctx.fillStyle = topColor;
        ctx.fillRect(platform.x, platform.y, platform.width, 3);

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);

        if (platform.hasSpring) {
            // Draw zigzag spring coil
            const springX = platform.x + platform.width / 2;
            const springY = platform.y - 8;
            const coilWidth = 12;
            const coilHeight = 10;
            
            ctx.strokeStyle = '#808080'; // metallic grey
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(springX - coilWidth / 2, springY - coilHeight / 2);
            ctx.lineTo(springX, springY - coilHeight / 2);
            ctx.lineTo(springX - coilWidth / 4, springY);
            ctx.lineTo(springX + coilWidth / 4, springY);
            ctx.lineTo(springX, springY + coilHeight / 2);
            ctx.lineTo(springX - coilWidth / 2, springY + coilHeight / 2);
            ctx.stroke();
        }

        if (platform.hasStar) {
            // Draw 5-pointed star
            const starX = platform.x + platform.width / 2;
            const starY = platform.y - 8;
            ctx.fillStyle = '#FFFF00'; // bright yellow
            drawStar(starX, starY, 5, 8, 3.5);
            ctx.fill();
            ctx.strokeStyle = '#FFD700'; // golden outline
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        if (platform.number > 0 && platform.number % 10 === 0) {
            ctx.fillStyle = '#191970';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(platform.number, platform.x + platform.width / 2, platform.y + platform.height - 2);
            ctx.textAlign = 'left';
        }
    });

    // ============================================
    // DRAW PLAYER (Snowman)
    // ============================================
    const centerX = player.x + player.width / 2;
    const bottomY = player.y + player.height;

    const lowerRadius = player.width / 2;
    const lowerCenterY = bottomY - lowerRadius;
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(centerX, lowerCenterY, lowerRadius, 0, Math.PI * 2);
    ctx.fill();

    const upperRadius = player.width / 3;
    const upperCenterY = lowerCenterY - lowerRadius - upperRadius + 2;
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(centerX, upperCenterY, upperRadius, 0, Math.PI * 2);
    ctx.fill();

    const eyeOffsetX = upperRadius * 0.3;
    const eyeOffsetY = upperRadius * 0.2;
    const eyeRadius = 2;
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(centerX - eyeOffsetX, upperCenterY - eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + eyeOffsetX, upperCenterY - eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    const noseLength = upperRadius * 0.5;
    const noseBaseY = upperCenterY + upperRadius * 0.1;
    ctx.strokeStyle = 'orange';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, noseBaseY);
    ctx.lineTo(centerX + noseLength, noseBaseY + 2);
    ctx.stroke();

    // ============================================
    // STAR POWER-UP EFFECT: Glowing Player
    // ============================================
    if (gameState.starTimer > 0) {
        const glowRadius = lowerRadius + 6;
        ctx.strokeStyle = `rgba(255, 215, 0, ${0.7 * (gameState.starTimer / 360)})`; // golden glow
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, lowerCenterY, glowRadius, 0, Math.PI * 2);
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
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', startX, 30);

        ctx.fillStyle = 'white';
        ctx.font = '14px Arial';
        ctx.fillText('Your Score: ' + gameState.score, startX, 60);

        ctx.fillStyle = '#00FF00';
        ctx.font = '14px Arial';
        ctx.fillText('Press R to Restart', startX, 85);

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 14px Arial';
        ctx.fillText('TOP 10 SCORES', startX, 115);

        const highScores = getLeaderboard();

        ctx.fillStyle = 'white';
        ctx.font = '11px Arial';

        if (highScores.length === 0) {
            ctx.fillText('No scores yet', startX, 135);
        } else {
            for (let i = 0; i < highScores.length; i++) {
                const entry = highScores[i];
                const name = entry.name || 'Guest';
                const score = entry.score || 0;
                
                // Color code: name in yellow, score in white
                ctx.fillStyle = '#FFD700'; // Gold for name
                ctx.fillText((i + 1) + '. ' + name, startX - 50, 130 + (i * 12));
                ctx.fillStyle = '#FFFFFF'; // White for score
                ctx.fillText(score.toString(), startX + 30, 130 + (i * 12));
            }
        }

        ctx.textAlign = 'left';
    }
}
