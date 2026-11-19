// Slop Invaders Logic
const POOF_WORDS = ["Poof!", "Bam!", "Pow!", "Boom!", "Arrgh", "Blah!", "Foo!"];
const COOLDOWN_DURATION = 1000;

class Poof {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.creationTime = Date.now();
        this.lifespan = 4000; // 4 seconds
        this.word = POOF_WORDS[Math.floor(Math.random() * POOF_WORDS.length)];
        this.dots = [];
        this.size = Math.random() * 20 + 10;
        this.setupDots();
    }

    setupDots() {
        for (let i = 0; i < 20; i++) {
            // Create a dot with random initial spread velocity
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 0.5 + 0.5;
            this.dots.push({
                x: this.x + Math.cos(angle) * (Math.random() * this.size * 1.5),
                y: this.y + Math.sin(angle) * (Math.random() * this.size * 1.5),
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: Math.random() * 3 + 1,
                color: `hsl(${Math.random() * 360}, 100%, 60%)`
            });
        }
    }

    update() {
        // Check for expiration
        const now = Date.now();
        if (now - this.creationTime > this.lifespan) {
            return true; // Signal to be deleted
        }

        // Update dot positions (slow spread)
        this.dots.forEach(dot => {
            // Movement is scaled down to ensure slow spread
            dot.x += dot.vx * 0.2;
            dot.y += dot.vy * 0.2;
        });
        return false; // Not expired
    }

    draw(ctx) {
        // 1. Draw dots
        this.dots.forEach(dot => {
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
            ctx.fillStyle = dot.color;
            ctx.fill();
        });

        // 2. Draw word at the center
        ctx.font = `${this.size}px sans-serif`;
        ctx.fillStyle = 'red';
        ctx.textAlign = 'center';
        // Draw the word near the initial center point
        ctx.fillText(this.word, this.x, this.y + this.size / 3);
        ctx.textAlign = 'left'; // Reset alignment
    }
}

class SlopFace {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.sadnessLevel = Math.random() * 100; // For potential future emotion logic
    }

    draw(ctx) {
        // Draw a simple sad face rectangle as the base
        ctx.fillStyle = '#AAAAAA'; // Gray base color
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // Eyes (sad circles)
        const eyeSize = this.height * 0.1;
        const eyeOffset = this.width * 0.2;
        const eyeY = this.y + this.height * 0.3 + Math.random() * 5;

        ctx.fillStyle = 'black';
        // Left eye
        ctx.beginPath();
        ctx.arc(this.x + eyeOffset, eyeY, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        // Right eye
        ctx.beginPath();
        ctx.arc(this.x + this.width - eyeOffset, eyeY, eyeSize, 0, Math.PI * 2);
        ctx.fill();

        // Mouth (sad curve)
        ctx.beginPath();
        // Draw a simple arc for the mouth
        ctx.arc(this.x + this.width / 2, this.y + this.height * 0.7, this.height * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
    }

    update() {
        // SlopFace does not expire automatically
        return false;
    }

    // Check if a bullet is inside this SlopFace's rectangle
    checkBulletCollision(bullet) {
        // Check if bullet center (bullet.x, bullet.y) is within the rectangle
        return (
            bullet.x >= this.x &&
            bullet.x <= this.x + this.width &&
            bullet.y >= this.y &&
            bullet.y <= this.y + this.height
        );
    }
}
class Bullet {
    constructor(x, y, vx, vy, owner) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.radius = 4;
        this.color = 'cyan';
        this.owner = owner;
    }

    update() {
        // Update position based on velocity
        this.x += this.vx;
        this.y += this.vy;

        // Check if bullet is outside canvas boundaries (deallocate if outside)
        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            return true; // Signal to be deleted
        }
        return false; // Not expired
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
    }
}

let activeBullets = [];

function poofStorm(count) {
    for (let i = 0; i < count; i++) {
        // Spawn at random places on the screen, ensuring they are visible
        const x = Math.random() * (canvas.width - 200) + 100;
        const y = Math.random() * (canvas.height - 200) + 100;
        activePoofs.push(new Poof(x, y));
    }
}

function handleAllSlopFacesDestroyed() {
    console.log("All SlopFaces destroyed. Spawning Poof Storm and new SlopFaces.");

    // Goal 2: Spawn 25 Poof objects in random locations
    poofStorm(25);

    // Goal 2: Create three new SlopFace objects
    const slopBoxWidth = canvas.width * 0.9;
    const slopBoxHeight = canvas.height * 0.5 - (canvas.height * 0.05);
    const slopBoxXStart = canvas.width * 0.05;
    const slopBoxYStart = canvas.height * 0.05;
    const slopFaceHeight = canvas.height * 0.1;
    const slopFaceWidth = canvas.width * 0.15;

    for (let i = 0; i < 3; i++) {
        const randomX = slopBoxXStart + Math.random() * slopBoxWidth;
        const randomY = slopBoxYStart + Math.random() * slopBoxHeight - (slopFaceHeight / 2);

        const newSlopFace = new SlopFace(randomX, randomY, slopFaceWidth, slopFaceHeight);
        activeSlopFaces.push(newSlopFace);
    }
}

let gameState = 'stopped';
let canvas, ctx;
let playerAvatar = {
    x: 0, // Will be calculated based on mouse X
    y: 0, // Will be calculated based on bottom 10%
    width: 0,
    height: 0,
};
let playerScore = 0;
let scoreFlashState = { active: false, timer: 0 };
let activePoofs = [];
let activeSlopFaces = [];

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

function checkCollisions() {
    // Iterate over all SlopFaces
    activeSlopFaces.forEach(slopFace => {
        // Iterate over all player-owned bullets
        activeBullets.filter(bullet => bullet.owner === 'player').forEach(bullet => {
            // Check for collision
            if (slopFace.checkBulletCollision(bullet)) {
                // Collision occurred, call the existing hit function
                bulletHitSlopFace(bullet, slopFace);
            }
        });
    });
}
function updateEverything() {
    // 1. Update Player Position (Mouse Tracking)
    // Get mouse position relative to the canvas
    const mouseX = mousePos ? mousePos.x : canvas.width / 2;

    // Update avatar's X position, constraining it within canvas bounds
    playerAvatar.x = Math.min(Math.max(mouseX - playerAvatar.width / 2, 0), canvas.width - playerAvatar.width);

    // Update Poofs: remove expired ones
    activePoofs = activePoofs.filter(poof => !poof.update());


    // Update Bullets: remove expired ones
    activeBullets = activeBullets.filter(bullet => !bullet.update());


    
    // Other updates (e.g., enemy movement) would go here
    checkCollisions();
    // Goal 3: Check if activeSlopFaces is empty and handle respawn
    if (activeSlopFaces.length === 0) {
        handleAllSlopFacesDestroyed();
    }
}

function updateScore(points) {
    playerScore += points;
    scoreFlashState.active = true;
    scoreFlashState.timer = 0;
    console.log(`Score updated: +${points}. New score: ${playerScore}`);
}


function drawEverything() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Score
    drawScore(ctx, playerScore, scoreFlashState.active);

    //Draw SlopFaces
    activeSlopFaces.forEach(face => face.draw(ctx));

    // 1.5. Draw Poofs
    activePoofs.forEach(poof => poof.draw(ctx));
    // Draw Bullets
    activeBullets.forEach(bullet => bullet.draw(ctx));

    // 2. Draw Player Avatar
    ctx.fillStyle = 'purple';
    ctx.fillRect(playerAvatar.x, playerAvatar.y - playerAvatar.height, playerAvatar.width, playerAvatar.height);

    // 3. Draw UI elements if stopped
    if (gameState === 'stopped') {
        gameOverlay.style.display = 'flex';
        // Display instructions if needed, but we rely on the starting state for this
    } else {
        gameOverlay.style.display = 'none';
    }
}

function drawScore(context, score, isFlashing) {
    // Determine color: orange when flashing, white otherwise
    const color = isFlashing ? 'orange' : 'white';

    context.fillStyle = color;
    context.font = '30px sans-serif'; // Basic font

    // Draw score at top-left (e.g., 16px padding)
    context.fillText(`Score: ${score}`, 16, 30);
}

function bulletHitSlopFace(bullet, slopFace) {
    console.log("SlopFace hit");

    // Goal 1: Create a Poof object and add it
    const newPoof = new Poof(bullet.x, bullet.y);
    activePoofs.push(newPoof);

    // Goal 1: Deallocate the slopFace and bullet
    // Note: Deallocation relies on finding the object in the global array references.
    const bulletIndex = activeBullets.findIndex(b => b === bullet);
    if (bulletIndex > -1) {
        activeBullets.splice(bulletIndex, 1);
    }

    const slopFaceIndex = activeSlopFaces.findIndex(sf => sf === slopFace);
    if (slopFaceIndex > -1) {
        activeSlopFaces.splice(slopFaceIndex, 1);
    }

    // Goal 1: Increment the score by 10 points
    updateScore(10);
}

function gameLoop() {
    if (gameState === 'running') {
        updateEverything();
        drawEverything();
        requestAnimationFrame(gameLoop);
    } else {
        // Still draw the stopped state, even if gameLoop isn't technically running the 'update' cycle
        drawEverything();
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

    // --- SlopBox/SlopFace Spawning ---
    // Define SlopBox boundaries (5% margin top/sides)
    const slopBoxWidth = canvas.width * 0.9;
    const slopBoxHeight = canvas.height * 0.5 - (canvas.height * 0.05); // 50% height minus top gutter
    const slopBoxXStart = canvas.width * 0.05;
    const slopBoxYStart = canvas.height * 0.05;

    // Define SlopFace dimensions (10% screen height)
    const slopFaceHeight = canvas.height * 0.1;
    const slopFaceWidth = canvas.width * 0.15; // Proportional width

    // Spawn 3 SlopFaces randomly within SlopBox
    for (let i = 0; i < 3; i++) {
        const randomX = slopBoxXStart + Math.random() * slopBoxWidth;
        // Random Y within the height limits of the SlopBox, centered vertically on the face
        const randomY = slopBoxYStart + Math.random() * slopBoxHeight - (slopFaceHeight / 2);

        const newSlopFace = new SlopFace(randomX, randomY, slopFaceWidth, slopFaceHeight);
        activeSlopFaces.push(newSlopFace);
    }
    // -----------------------------------

    //start the click cooldown
    isCooldownActive = true;
        setTimeout(() => {
            isCooldownActive = false;
            console.log("Cooldown ended.");
        }, COOLDOWN_DURATION);

    // Initial Poof storm
    poofStorm(10);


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


// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    setupCanvas();

    // Event listeners
    startButton.addEventListener('click', startGame);
    canvas.addEventListener('mousemove', handleMouseMove);
    // Window click handler for spawning bullets
    window.addEventListener('click', (event) => {
        if (gameState === 'running' && !isCooldownActive) {
            // Spawn bullet from the top center of player avatar
            const bullet = new Bullet(playerAvatar.x + playerAvatar.width / 2, playerAvatar.y - playerAvatar.height, 0, -10, 'player');
            activeBullets.push(bullet);
        }
    });

    // Initial draw to show stopped state
    drawEverything();
});
