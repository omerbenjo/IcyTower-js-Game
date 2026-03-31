// ============================================
// Renderer and drawing logic
// ============================================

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
    // SCREEN SHAKE (Combo Intensity)
    // ============================================
    ctx.save();
    if (gameState.comboCount > 5) {
        const shakeStrength = Math.min(6, (gameState.comboCount - 5) * 0.7);
        const offsetX = (Math.random() - 0.5) * shakeStrength;
        const offsetY = (Math.random() - 0.5) * shakeStrength;
        ctx.translate(offsetX, offsetY);
    }

    // ============================================
    // ATMOSPHERIC BACKGROUND
    // Vertical gradient from Midnight Blue to Steel Blue
    // ============================================
    const bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
    bgGradient.addColorStop(0, '#191970');  // Midnight Blue at top
    bgGradient.addColorStop(1, '#4682B4'); // Steel Blue at bottom
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, GAME_WIDTH, gameHeight);

    // ============================================
    // SNOW WALLS (Side Boundaries)
    // Solid white walls on left and right edges
    // ============================================
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, WALL_WIDTH, gameHeight);
    ctx.fillRect(GAME_WIDTH - WALL_WIDTH, 0, WALL_WIDTH, gameHeight);

    // ============================================
    // DRAW FALLING SNOWFLAKES
    // ============================================
    drawSnowflakes();

    // ============================================
    // DISTANT STARS/SNOWFLAKES
    // ============================================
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
    // DRAW PLATFORMS
    // ============================================
    platforms.forEach(platform => {
        const iceGradient = ctx.createLinearGradient(platform.x, platform.y + platform.height, platform.x, platform.y);
        iceGradient.addColorStop(0, '#ADD8E6');
        iceGradient.addColorStop(1, '#FFFFFF');

        ctx.fillStyle = iceGradient;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(platform.x, platform.y, platform.width, 3);

        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 1;
        ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);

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
        ctx.font = 'bold 16px Arial';
        ctx.fillText('TOP 10 SCORES', startX, 120);

        const highScores = getLeaderboard();

        ctx.fillStyle = 'white';
        ctx.font = '12px Arial';

        if (highScores.length === 0) {
            ctx.fillText('No scores yet', startX, 145);
        } else {
            for (let i = 0; i < highScores.length; i++) {
                ctx.fillText((i + 1) + '. ' + highScores[i], startX, 145 + (i * 16));
            }
        }

        ctx.textAlign = 'left';
    }
}
