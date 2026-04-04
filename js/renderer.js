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
    
    // Theme transition flash effect (white flash when shake is from theme change)
    if (gameState.screenShakeTimer > 10) {
        const flashAlpha = (gameState.screenShakeTimer - 10) / 15;
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha * 0.4})`;
        ctx.fillRect(0, 0, GAME_WIDTH, gameHeight);
    }

    // ============================================
    // ATMOSPHERIC BACKGROUND (Theme-based with pulsing)
    // ============================================
    const pulseIntensity = Math.sin(Date.now() / 1000) * 0.05; // Subtle 5% pulse
    let bgGradient;
    switch(gameState.currentTheme) {
        case 'fire':
            bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
            bgGradient.addColorStop(0, `rgb(${75 + pulseIntensity * 50}, 0, 0)`);   // Dark Red at top
            bgGradient.addColorStop(1, '#000000'); // Black at bottom
            break;
        case 'earth':
            bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
            bgGradient.addColorStop(0, `rgb(${11 + pulseIntensity * 20}, ${61 + pulseIntensity * 20}, ${22 + pulseIntensity * 20})`);  // Deep Forest Green at top
            bgGradient.addColorStop(1, '#3d2b1f'); // Dark Brown at bottom
            break;
        default: // ice
            bgGradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
            bgGradient.addColorStop(0, `rgb(${25 + pulseIntensity * 20}, ${25 + pulseIntensity * 20}, ${112 + pulseIntensity * 20})`);  // Midnight Blue at top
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
    // SCORE HUD (Glassmorphism)
    // ============================================
    if (!gameState.isGameOver) {
        const hudX = 10;
        const hudY = 10;
        const hudWidth = 130;
        const hudHeight = 35;
        const hudRadius = 8;

        // Glassmorphism effect
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudWidth, hudHeight, hudRadius);
        ctx.fill();
        
        // Neon border
        ctx.strokeStyle = gameState.currentTheme === 'fire' ? '#FF4500' : 
                         gameState.currentTheme === 'earth' ? '#228B22' : '#00d4ff';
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
    // COMBO TEXT DISPLAY + BAR (Enhanced)
    // ============================================
    if (gameState.comboTimer > 0) {
        // Combo Power Bar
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
        
        // Pulsating neon glow for combo text
        const baseFont = 16;
        const scaleUp = gameState.comboCount > 5 ? 1.3 : 1;
        const glowPulse = Math.sin(Date.now() / 100) * 0.3 + 0.7;
        
        // Text glow
        ctx.save();
        ctx.shadowColor = '#FFFF00';
        ctx.shadowBlur = 15 * glowPulse;
        ctx.fillStyle = '#FFFF00';
        ctx.font = 'bold ' + Math.floor(baseFont * scaleUp) + 'px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(gameState.comboText, player.x + player.width / 2, player.y - 20);
        ctx.restore();
        ctx.textAlign = 'left';
    }

    // ============================================
    // DRAW PLATFORMS (Theme-based enhanced textures)
    // ============================================
    platforms.forEach(platform => {
        let platformGradient, topColor, strokeColor, glowColor;
        
        switch(gameState.currentTheme) {
            case 'fire':
                // Dark Grey volcanic rock with glowing orange top edges
                platformGradient = ctx.createLinearGradient(platform.x, platform.y + platform.height, platform.x, platform.y);
                platformGradient.addColorStop(0, '#2F2F2F');  // Dark grey
                platformGradient.addColorStop(0.7, '#3D3D3D'); // Slightly lighter
                platformGradient.addColorStop(1, '#FF4500');  // Glowing orange top
                topColor = '#FF4500';
                strokeColor = '#1a1a1a';
                glowColor = '#FF4500';
                break;
            case 'earth':
                // Mossy Rock (Dark Brown with bright green mossy top + vines)
                platformGradient = ctx.createLinearGradient(platform.x, platform.y + platform.height, platform.x, platform.y);
                platformGradient.addColorStop(0, '#3d2b1f');  // Dark brown
                platformGradient.addColorStop(0.6, '#4a3728'); // Brown
                platformGradient.addColorStop(1, '#228B22');  // Bright green moss
                topColor = '#228B22';
                strokeColor = '#2F2F2F';
                glowColor = null;
                break;
            default: // ice
                // Light Blue/White ice gradient with crystal shimmer
                platformGradient = ctx.createRadialGradient(
                    platform.x + platform.width / 2, platform.y + platform.height / 2, 0,
                    platform.x + platform.width / 2, platform.y + platform.height / 2, platform.width / 2
                );
                platformGradient.addColorStop(0, '#FFFFFF');
                platformGradient.addColorStop(0.5, '#ADD8E6');
                platformGradient.addColorStop(1, '#87CEEB');
                topColor = '#E0FFFF';
                strokeColor = '#4169E1';
                glowColor = '#87CEEB';
        }

        // Draw platform body
        ctx.fillStyle = platformGradient;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Theme-specific platform enhancements
        if (gameState.currentTheme === 'fire') {
            // Lava edge glow
            ctx.shadowColor = glowColor;
            ctx.shadowBlur = 15;
            ctx.fillStyle = topColor;
            ctx.fillRect(platform.x, platform.y, platform.width, 4);
            ctx.shadowBlur = 0;
            
            // Dramatic shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(platform.x, platform.y + platform.height - 3, platform.width, 3);
        } else if (gameState.currentTheme === 'earth') {
            // Draw small vines on top edge
            ctx.fillStyle = '#32CD32';
            for (let v = 0; v < platform.width; v += 15) {
                const vineHeight = 3 + Math.sin(v) * 2;
                ctx.fillRect(platform.x + v, platform.y - vineHeight + 2, 2, vineHeight);
            }
            
            // Moss patches
            ctx.fillStyle = '#90EE90';
            for (let m = 0; m < 3; m++) {
                const mx = platform.x + 10 + (m * platform.width / 4);
                ctx.beginPath();
                ctx.ellipse(mx, platform.y + 2, 4, 2, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        } else {
            // Ice crystal shimmer on top
            ctx.fillStyle = topColor;
            ctx.fillRect(platform.x, platform.y, platform.width, 3);
            
            // Crystal highlights
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.beginPath();
            ctx.moveTo(platform.x + 5, platform.y);
            ctx.lineTo(platform.x + 8, platform.y - 3);
            ctx.lineTo(platform.x + 11, platform.y);
            ctx.fill();
            
            // Subtle glow
            ctx.shadowColor = glowColor;
            ctx.shadowBlur = 8;
            ctx.strokeStyle = 'rgba(135, 206, 235, 0.3)';
            ctx.lineWidth = 1;
            ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);
            ctx.shadowBlur = 0;
        }

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);

        if (platform.hasSpring) {
            // Draw detailed spring using new function
            const springX = platform.x + platform.width / 2;
            const springY = platform.y - 8;
            drawSpring(springX, springY);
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
    // DRAW PLAYER (Elemental Golem)
    // Stylized character with theme-based colors and animations
    // ============================================
    const centerX = player.x + player.width / 2;
    const bottomY = player.y + player.height;
    
    // Determine theme-based colors
    let bodyColor, hairColor, eyeColor;
    switch(gameState.currentTheme) {
        case 'fire':
            bodyColor = '#FF6B35'; // Orange-red
            hairColor = '#FF4500'; // Red-orange flame
            eyeColor = '#FFD700';  // Golden eyes
            break;
        case 'earth':
            bodyColor = '#8B7355'; // Brown
            hairColor = '#228B22'; // Green vines
            eyeColor = '#90EE90';  // Light green
            break;
        default: // ice
            bodyColor = '#87CEEB'; // Sky blue
            hairColor = '#E0FFFF'; // Ice crystal
            eyeColor = '#000080';  // Dark blue
    }
    
    // Bobbing animation based on frame/time
    const bobOffset = Math.sin(Date.now() / 150) * 2;
    const bodyY = bottomY - 10 + bobOffset;
    const bodyWidth = player.width;
    const bodyHeight = player.height - 2;
    
    // Draw body (rounded rectangle - Golem torso)
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(centerX - bodyWidth / 2, bodyY - bodyHeight, bodyWidth, bodyHeight, 4);
    ctx.fill();
    
    // Body highlight (top edge)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(centerX - bodyWidth / 2, bodyY - bodyHeight, bodyWidth, 4);
    
    // Draw arms (short stubby arms)
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(centerX - bodyWidth / 2 - 4, bodyY - bodyHeight + 6, 4, 8, 2); // Left arm
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(centerX + bodyWidth / 2, bodyY - bodyHeight + 6, 4, 8, 2); // Right arm
    ctx.fill();
    
    // Draw legs (short stubby legs)
    ctx.beginPath();
    ctx.roundRect(centerX - bodyWidth / 3, bodyY - 4, 5, 6, 2); // Left leg
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(centerX + bodyWidth / 3 - 5, bodyY - 4, 5, 6, 2); // Right leg
    ctx.fill();
    
    // Draw eyes (large, expressive)
    const eyeY = bodyY - bodyHeight + 8 + bobOffset;
    const eyeSize = 4;
    const eyeSpacing = 5;
    
    // Left eye white
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(centerX - eyeSpacing, eyeY, eyeSize + 1, 0, Math.PI * 2);
    ctx.fill();
    // Right eye white
    ctx.beginPath();
    ctx.arc(centerX + eyeSpacing, eyeY, eyeSize + 1, 0, Math.PI * 2);
    ctx.fill();
    
    // Left eye pupil
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(centerX - eyeSpacing, eyeY, eyeSize, 0, Math.PI * 2);
    ctx.fill();
    // Right eye pupil
    ctx.beginPath();
    ctx.arc(centerX + eyeSpacing, eyeY, eyeSize, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw hair (flame/ice spike based on theme)
    const hairY = bodyY - bodyHeight - 2 + bobOffset;
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    if (gameState.currentTheme === 'fire') {
        // Flame hair - triangle spikes
        ctx.moveTo(centerX - 4, hairY);
        ctx.lineTo(centerX - 2, hairY - 8);
        ctx.lineTo(centerX, hairY - 2);
        ctx.lineTo(centerX + 2, hairY - 10);
        ctx.lineTo(centerX + 4, hairY);
    } else if (gameState.currentTheme === 'earth') {
        // Vine/leaf hair - small leaf shapes
        ctx.ellipse(centerX - 3, hairY - 4, 3, 5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(centerX + 3, hairY - 4, 3, 5, 0.3, 0, Math.PI * 2);
        ctx.ellipse(centerX, hairY - 6, 2, 4, 0, 0, Math.PI * 2);
    } else {
        // Ice crystal hair - pointed spikes
        ctx.moveTo(centerX - 3, hairY);
        ctx.lineTo(centerX - 4, hairY - 7);
        ctx.lineTo(centerX, hairY - 3);
        ctx.lineTo(centerX + 4, hairY - 8);
        ctx.lineTo(centerX + 3, hairY);
    }
    ctx.fill();

    // ============================================
    // STAR POWER-UP EFFECT: Glowing Player
    // ============================================
    if (gameState.starTimer > 0) {
        const centerY = player.y + player.height / 2;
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
            // Draw header row
            ctx.fillStyle = '#AAAAAA';
            ctx.fillText('#', startX - 80, 270);
            ctx.fillText('Name', startX - 30, 270);
            ctx.fillText('Score', startX + 60, 270);
            
            for (let i = 0; i < highScores.length; i++) {
                const entry = highScores[i];
                const name = entry.name || 'Guest';
                const score = entry.score || 0;
                
                // Gold glow for top 3
                if (i < 3) {
                    ctx.save();
                    ctx.shadowColor = '#FFD700';
                    ctx.shadowBlur = 8;
                    ctx.fillStyle = '#FFD700'; // Gold for name
                    ctx.fillText((i + 1) + '. ' + name, startX - 80, 300 + (i * 25));
                    ctx.fillStyle = '#FFFFFF'; // White for score
                    ctx.fillText(score.toString(), startX + 60, 300 + (i * 25));
                    ctx.restore();
                } else {
                    ctx.fillStyle = '#C0C0C0'; // Silver for 4th+
                    ctx.fillText((i + 1) + '. ' + name, startX - 80, 300 + (i * 25));
                    ctx.fillStyle = '#E0E0E0';
                    ctx.fillText(score.toString(), startX + 60, 300 + (i * 25));
                }
            }
        }

        ctx.textAlign = 'left';
    }
}
