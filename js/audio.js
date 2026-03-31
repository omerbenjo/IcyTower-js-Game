// ============================================
// AUDIO SYSTEM (Web Audio API Synthesizer + Background Music)
// 100% reliable - no external file dependencies for SFX
// ============================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Background music (HTML5 Audio)
const bgMusic = new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.15;

// Helper function to play a tone (short, gentle)
function playTone(frequency, type, duration, volume = 0.1) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    
    gainNode.gain.value = volume;
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration);
}

// Play frequency sweep
function playSweep(startFreq, endFreq, duration, type = 'sine', volume = 0.1) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFreq, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + duration);
    
    gainNode.gain.value = volume;
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration);
}

// Jump Sound: Quick ramp from 400Hz to 600Hz (short, gentle)
function playJumpSound() {
    playSweep(400, 600, 0.05, 'square', 0.08);
}

// Land Sound: Low thud at 150Hz (only plays once per jump)
function playLandSound() {
    playTone(150, 'sine', 0.05, 0.08);
}

// Combo Sound: Melodic "Ding" (sequence of 800Hz and 1200Hz)
function playComboSound() {
    playTone(800, 'sine', 0.08, 0.1);
    setTimeout(() => playTone(1200, 'sine', 0.1, 0.1), 80);
}

// Hit/Game Over: Descending slide from 300Hz to 100Hz
function playHitSound() {
    playSweep(300, 100, 0.3, 'sawtooth', 0.1);
}

// Trigger Game Over: Ensures sound and music-pause only happen once
function triggerGameOver() {
    if (!gameState.isGameOver) {
        gameState.isGameOver = true;
        if (!gameState.hasSavedScore) {
            saveScoreToLeaderboard(gameState.score);
        }
        bgMusic.pause();
        bgMusic.currentTime = 0;
        playHitSound();
        gameState.screenShakeTimer = 12;
    }
}
