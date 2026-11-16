// --- GAME STATE ---
let gameState = 'stopped';
let canvas, ctx;
let playerAvatar = {
    x: 0, // Will be calculated based on mouse X
    y: 0, // Will be calculated based on bottom 10%
    width: 0,
    height: 0,
};
let isCooldownActive = false;
const COOLDOWN_DURATION = 1000; // 1000 milliseconds

// --- DOM ELEMENTS & SETUP ---
const gameOverlay = document.getElementById('gameOverlay');
const startButton = document.getElementById('startButton');
const gameInstructions = document.getElementById('gameInstructions');

function setupCanvas() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    // Set canvas dimensions to match window size
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    // Recalculate avatar dimensions upon resize
    playerAvatar.width = canvas.width * 0.05;
    playerAvatar.height = canvas.width * 0.1; // Relative sizing based on screen width
    playerAvatar.y = canvas.height * 0.9; // Bottom 10%
}

// --- GAME LOGIC FUNCTIONS ---

function update() {
    // 1. Update Player Position (Mouse Tracking)
    // Get mouse position relative to the canvas
    const mouseX = mousePos ? mousePos.x : canvas.width / 2;

    // Update avatar's X position, constraining it within canvas bounds
    playerAvatar.x = Math.min(Math.max(mouseX - playerAvatar.width / 2, 0), canvas.width - playerAvatar.width);

    // Other updates (e.g., enemy movement) would go here
}

function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Player Avatar
    ctx.fillStyle = 'purple';
    ctx.fillRect(playerAvatar.x, playerAvatar.y - playerAvatar.height, playerAvatar.width, playerAvatar.height);

    // Draw UI elements if stopped
    if (gameState === 'stopped') {
        gameOverlay.style.display = 'flex';
        // Display instructions if needed, but we rely on the starting state for this
    } else {
        gameOverlay.style.display = 'none';
    }
}

function gameLoop() {
    if (gameState === 'running') {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    } else {
        // Still draw the stopped state, even if gameLoop isn't technically running the 'update' cycle
        draw();
    }
}

function startGame() {
    if (gameState !== 'stopped') return;

    console.log("Game Started.");
    gameState = 'running';
    isCooldownActive = true; // Start cooldown immediately

    gameOverlay.style.display = 'none';
    // Reset player position to center upon starting
    playerAvatar.x = canvas.width / 2 - playerAvatar.width / 2;

    // Start the game loop
    requestAnimationFrame(gameLoop);
}

function stopGame() {
    if (gameState === 'stopped') return;

    console.log("Game Stopped by click.");
    gameState = 'stopped';
    isCooldownActive = false; // Release cooldown

    gameOverlay.style.display = 'flex';
}

// --- INPUT HANDLERS ---
let mousePos = null;

function handleMouseMove(event) {
    if (gameState === 'running') {
        mousePos = event;
    }
}

function handleMouseClick(event) {
    if (gameState === 'running' && !isCooldownActive) {
        // Stop game logic
        stopGame();

        // Implement 1000ms input suppression/cooldown
        setTimeout(() => {
            isCooldownActive = false;
            console.log("Cooldown ended.");
        }, COOLDOWN_DURATION);
    } else if (gameState === 'stopped') {
        // Handle starting the game via button or click (if button is hidden)
        // For now, we rely on the start button, but click on canvas should probably only stop.
    }
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    setupCanvas();

    // Event listeners
    startButton.addEventListener('click', startGame);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleMouseClick);

    // Initial draw to show stopped state
    draw();
});
