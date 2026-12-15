// Slop Invaders Logic
const POOF_WORDS = ["Poof!", "Bam!", "Pow!", "Boom!", "Arrgh", "Blah!", "Foo!"];
const STARTUP_COOLDOWN_DURATION = 1000;
const FIRING_COOLDOWN_DURATION = 500;
const POOF_GRAVITY = 0.2;
const GAME_STATE = { STOPPED: 'stopped', RUNNING: 'running', INTERMISSION: 'intermission' };
const soundAssets = {
    "Player.Explode": {
        pathArray: ["player/thump.wav", "player/dril.wav"]
    }
};

function playASound(soundKey) {
    const asset = soundAssets[soundKey];
    if (!asset) {
        console.error(`Sound asset not found for key: ${soundKey}`);
        return;
    }

    const pathArray = asset.pathArray;
    const randomPath = pathArray[Math.floor(Math.random() * pathArray.length)];

    // Assuming browser environment where Audio constructor works
    try {
        const soundFilePath = `./res/wav/${randomPath}`;
        const audio = new Audio(soundFilePath);
        audio.play().catch(e => {
            console.warn(`Audio playback failed for ${soundKey}. User may need to interact first. Error:`, e);
        });
    } catch (e) {
        console.error(`Error creating or playing sound for ${soundKey}:`, e);
    }
}

var isPlayerShootingCooldownActive = false;

class Poof {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.creationTime = Date.now();
        this.lifespan = 2000; // 2 seconds
        this.word = POOF_WORDS[Math.floor(Math.random() * POOF_WORDS.length)];
        this.dots = [];
        this.size = Math.random() * 20 + 10;
        this.setupDots();
    }

    setupDots() {
        for (let i = 0; i < 20; i++) {
            // Create a dot with random initial spread velocity
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 0.9 + 0.5;
            this.dots.push({
                x: this.x + Math.cos(angle) * (Math.random() * this.size * 1.5),
                y: this.y + Math.sin(angle) * (Math.random() * this.size * 1.5),
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 5,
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
            // Apply gravity
            dot.vy += POOF_GRAVITY;
            // Movement is scaled down to ensure slow spread
            dot.x += dot.vx * 0.2;
            dot.y += dot.vy * 0.2;
        });
        return false; // Not expired
    }

    draw(ctx) {
        // 1. Draw dots
        this.dots.forEach(dot => {
            // Calculate fade factor: 1.0 at start, 0.0 at end
            const timeElapsed = Date.now() - this.creationTime;
            const remainingRatio = Math.max(0, (this.lifespan - timeElapsed) / this.lifespan);
            let alpha = remainingRatio;

            ctx.beginPath();
            ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
            ctx.fillStyle = dot.color;
            ctx.globalAlpha = alpha;
            ctx.fill();
        });
        ctx.globalAlpha = 1.0; // Reset global alpha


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
        this.spawnBulletTimer = Math.floor(Math.random() * 4001) + 4000;
    }

    draw(ctx) {
        // Goal 1: Draw the SlopFace image instead of manual shapes.
        // Image drawing uses this.width and this.height to maintain size correctly.
        if (slopFaceImage.complete && slopFaceImage.naturalWidth > 0) {
            ctx.drawImage(slopFaceImage, this.x, this.y, this.width, this.height);
        } else {
            // Fallback placeholder if image hasn't loaded
            ctx.fillStyle = '#AAAAAA'; // Gray base color
            ctx.fillRect(this.x, this.y, this.width, this.height);
        }
    }

    update() {
        // Countdown the spawn timer
        this.spawnBulletTimer -= 50; // Game loop runs every 50ms
        if (this.spawnBulletTimer <= 0) {
            // Timer elapsed: spawn bullet and reset timer
            this.spawnBullet();
            // Reset timer to a new random value (4000ms to 8000ms)
            this.spawnBulletTimer = Math.floor(Math.random() * 4001) + 4000;
            return false; // Not expired/removed
        }
        return false; // Not expired/removed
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

    spawnBullet() {
        // Spawn a bullet from the center of the SlopFace object
        // This implements the refactoring goal: moving bullet spawning into the SlopFace class
        const bullet = new Bullet(this.x + this.width / 2, this.y + this.height / 2,
                                   (Math.random() - 0.5) * 2, 2 + (Math.random() * 2), this);
        activeBullets.push(bullet);
    }
}

class SlopBox {
    constructor(canvas) {
        this.width = canvas.width * 0.9;
        this.height = canvas.height * 0.5 - (canvas.height * 0.05);
        this.xStart = canvas.width * 0.05;
        this.yStart = canvas.height * 0.05;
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

function createSlopFaces() {
    const slopBox = new SlopBox(canvas);

    // Define SlopFace dimensions (10% screen height)
    const slopFaceHeight = canvas.height * 0.1;
    const slopFaceWidth = canvas.width * 0.15; // Proportional width



    for (let i = 0; i < Math.min(waveNumber, 20); i++) {
        const randomX = slopBox.xStart + Math.random() * slopBox.width;
        // Random Y within the height limits of the SlopBox, centered vertically on the face
        const randomY = slopBox.yStart + Math.random() * slopBox.height - (slopFaceHeight / 2);

        const newSlopFace = new SlopFace(randomX, randomY, slopFaceWidth, slopFaceHeight);
        activeSlopFaces.push(newSlopFace);
    }

}

function handleAllSlopFacesDestroyed() {
    waveNumber++;
    console.log(`All SlopFaces destroyed.s (Wave: ${waveNumber}).`);
    gameState = GAME_STATE.INTERMISSION; // Goal 2: Set gameState to 'Intermission'
}

function endOfIntermission() {
    console.log("Intermission ended. Resuming game.");
    createSlopFaces(); // Start new wave
    gameState = GAME_STATE.RUNNING;
    intermissionLoopCounter = 0; // Reset counter
}

let gameState = GAME_STATE.STOPPED;
let canvas, ctx;
class PlayerAvatar {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.width = 0;
        this.height = 0;
        this.alive = true;
    }

    update(mouseX) {
        if (!this.alive) return;

        // Update avatar's X position, constraining it within canvas bounds
        this.x = Math.min(Math.max(mouseX - this.width / 2, 0), canvas.width - this.width);
    }

    draw(ctx) {
        if (!this.alive) return;
        // Draw player avatar image
        ctx.drawImage(playerImage, this.x, this.y - this.height, this.width, this.height);
    }
    collisionCheck(bullet) {
        // Check if bullet center (bullet.x, bullet.y) is within the PlayerAvatar's rectangle
        // The player's Y is at the bottom (this.y), height goes up.
        return (
            bullet.x >= this.x &&
            bullet.x <= this.x + this.width &&
            bullet.y >= this.y - this.height &&
            bullet.y <= this.y
        );
    }
    // Explode method
    explode() {
        if (this.alive) {
            // Goal 4: Spawn a Poof at the player's location (centered)
            const newPoof = new Poof(this.x + this.width / 2, this.y - this.height / 2);
            activePoofs.push(newPoof);
            // Play sound on explosion
            playASound('Player.Explode');
            // Goal 4: Set 'alive' to false
            this.alive = false;
        }
    }
}
let playerAvatar = new PlayerAvatar();
let playerScore = 0;
let scoreFlashState = { active: false, timer: 0 };
let activePoofs = [];
let waveNumber = 1;
let activeSlopFaces = [];
let activeTallyObjects = [];
let intermissionLoopCounter = 0;
let logoImage = new Image(); // Logo state management
let playerImage = new Image(); 
let slopFaceImage = new Image(); 
let tallyImage = new Image(); 



// --- DOM ELEMENTS & SETUP ---
const gameOverlay = document.getElementById('gameOverlay');
const startButton = document.getElementById('startButton');
const gameInstructions = document.getElementById('gameInstructions');

function setupCanvas() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    // Recalculate avatar dimensions and position using the class properties
    playerAvatar.width = canvas.width * 0.1;
    playerAvatar.height = canvas.height * 0.1;
playerAvatar.width = 0.05 * canvas.height; // Preserve aspect ratio (based on previous 1:2 ratio: 0.05/0.1)
    playerAvatar.y = canvas.height * 0.9; // Bottom 10%
}

// --- GAME LOGIC FUNCTIONS ---

function playerDiedDoEndgame() {
                // Goal 5: Trigger the 2-second loop delay before stopping the game
                // This stops all subsequent game loops and waits for the delay.
                // Clear active game elements and stop the game after 2 seconds
                setTimeout(() => {
                    stopGame();
                }, 2000);

}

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
        activeBullets.filter(bullet => bullet.owner !== 'player').forEach(bullet => {
            // Goal 5: Check collision using the PlayerAvatar class method
            if (playerAvatar.collisionCheck(bullet)) {
                // Collision occurred.
                // 1. Trigger the avatar explosion
                playerAvatar.explode();
                playerDiedDoEndgame();
            }
        });
    });
}
function updateEverything() {
    // 1. Update Player Position (Mouse Tracking)
    // Get mouse position relative to the canvas
    const mouseX = mousePos ? mousePos.x : canvas.width / 2;

    // Update avatar's state using the class method
    playerAvatar.update(mouseX);

    // Update Poofs: remove expired ones
    activePoofs = activePoofs.filter(poof => !poof.update());


    // Update Bullets: remove expired ones
    activeBullets = activeBullets.filter(bullet => !bullet.update());

    activeSlopFaces = activeSlopFaces.filter(rec => !rec.update());

    activeTallyObjects = activeTallyObjects.filter(rec => !rec.update());
    
    // Other updates (e.g., enemy movement) would go here
    if (gameState === GAME_STATE.INTERMISSION) {
        intermissionLoopCounter++;
        if (intermissionLoopCounter >= 100) {
            endOfIntermission();
        }
        return; // Skip normal game logic during intermission
    }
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

    // Handle Intermission State Display
    if (gameState === GAME_STATE.INTERMISSION) {
        ctx.fillStyle = 'white';
        ctx.font = 'bold 72px sans-serif'; // Very large font
        ctx.textAlign = 'center';
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        ctx.fillText(`Wave ${waveNumber}`, centerX, centerY);
        ctx.textAlign = 'left'; // Reset alignment for subsequent draws
    }

    // Draw background logo if stopped and loaded
    if (gameState === GAME_STATE.STOPPED && logoImage.complete && logoImage.naturalWidth > 0) {
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const imgWidth = logoImage.naturalWidth;
        const imgHeight = logoImage.naturalHeight;

        // Calculate scale factor to fit while maintaining aspect ratio
        const scaleFactor = Math.min(canvasWidth / imgWidth, canvasHeight / imgHeight);

        // Calculate scaled dimensions
        const scaledWidth = imgWidth * scaleFactor;
        const scaledHeight = imgHeight * scaleFactor;

        // Apply opacity
        ctx.globalAlpha = 0.9;
        // Draw image, centered on the canvas
        const offsetX = (canvasWidth - scaledWidth) / 2;
        const offsetY = (canvasHeight - scaledHeight) / 2;
        ctx.drawImage(logoImage, offsetX, offsetY, scaledWidth, scaledHeight);
        ctx.globalAlpha = 1.0; // Reset alpha
    }

    drawScore(ctx, playerScore, scoreFlashState.active);

    //Draw SlopFaces
    activeSlopFaces.forEach(face => face.draw(ctx));

    // 1.5. Draw Poofs
    activePoofs.forEach(poof => poof.draw(ctx));
    // Draw Tally Objects (Goal 4)
    activeTallyObjects.forEach(tally => tally.draw(ctx));
    // Draw Bullets
    activeBullets.forEach(bullet => bullet.draw(ctx));

    // 2. Draw Player Avatar
    playerAvatar.draw(ctx);

    // 3. Draw UI elements if stopped
    if (gameState === GAME_STATE.STOPPED) {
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
    if (gameState !== GAME_STATE.STOPPED) {
        updateEverything();
        drawEverything();
        requestAnimationFrame(gameLoop);
    } else {
        // Still draw the stopped state, even if gameLoop isn't technically running the 'update' cycle
        drawEverything();
    }
}

function startGame() {
    if (gameState !== GAME_STATE.STOPPED) return;

    console.log("Game Started.");
    waveNumber = 1;
    gameState = GAME_STATE.INTERMISSION;

    gameOverlay.style.display = 'none';
    // Reset player position to center upon starting
    playerAvatar.x = canvas.width / 2 - playerAvatar.width / 2;
    playerAvatar.alive = true;



    //start the click cooldown
    startFiringCooldown(STARTUP_COOLDOWN_DURATION);

    // Initial Poof storm
    poofStorm(10);

    // Start the game loop
    requestAnimationFrame(gameLoop);
}

function startFiringCooldown(durationMilliseconds)
{
    isPlayerShootingCooldownActive = true; 

        setTimeout(() => {
            isPlayerShootingCooldownActive = false;
            console.log("Cooldown ended.");
        }, durationMilliseconds);
}

function stopGame() {
                    activeBullets = [];
                    activeSlopFaces = [];
                    activePoofs = [];

    gameState = GAME_STATE.STOPPED;

    console.log("Game Stopped by click.");
    gameState = GAME_STATE.STOPPED;
    isPlayerShootingCooldownActive = false; // Release cooldown

    gameOverlay.style.display = 'flex';
}

// --- INPUT HANDLERS ---
let mousePos = null;

function handleMouseMove(event) {
    if (gameState !== GAME_STATE.STOPPED) {
        mousePos = event;
    }
}


// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {

    // Load the background logo for the stopped state
    // Load the background logo for the stopped state
    logoImage.onload = () => {
        drawEverything();
    };
    logoImage.onerror = () => {
        console.error("Failed to load logo image.");
    };
    logoImage.src = 'res/img/logo/logo2.png'; // Using relative path from project root
    // Load Player Avatar image
    playerImage.onload = () => {
        console.log("Player image loaded successfully.");
    };
    playerImage.onerror = () => {
        console.error("Failed to load player image.");
    };
    playerImage.src = 'res/img/player/S1.png';
    // Load Tally image
    tallyImage = new Image();
    tallyImage.onload = () => {
        console.log("Tally image loaded successfully.");
    };
    tallyImage.onerror = () => {
        console.error("Failed to load Tally image");
    };
    tallyImage.src = 'res/img/Tally/T1.png';


    slopFaceImage.onload = () => {
        console.log("slopFaceImage loaded successfully.");
    };
    slopFaceImage.onerror = () => {
        console.error("Failed to load slopFaceImage");
    };
    slopFaceImage.src = 'res/img/SlopFaces/A1.png';


    setupCanvas();

    // Event listeners
    startButton.addEventListener('click', startGame);
    canvas.addEventListener('mousemove', handleMouseMove);
    // Window click handler for spawning bullets
    window.addEventListener('click', (event) => {
        if (gameState === GAME_STATE.RUNNING && !isPlayerShootingCooldownActive) {
            // Spawn bullet from the top center of player avatar
startFiringCooldown(FIRING_COOLDOWN_DURATION);

            const bullet = new Bullet(playerAvatar.x + playerAvatar.width / 2, playerAvatar.y - playerAvatar.height, 0, -10, 'player');
            activeBullets.push(bullet);
        }
    });

    // Initial draw to show stopped state
    drawEverything();
});


// --- TALLY CLASS ---
class Tally {
    constructor(canvas) {
        this.canvas = canvas;
        this.width = canvas.width * 0.15; // Assume proportional size
        this.height = canvas.height * 0.05; // 5% of canvas height
        this.y = this.height * 0.5;

        // Goal 2: Randomly pick x coordinate (extreme left or right)
        const extremePositions = [0, canvas.width - this.width];
        this.x = extremePositions[Math.floor(Math.random() * 2)];

        // Goal 2: Calculate deltaX
        this.deltaX = Math.round((canvas.width - this.x) / 100);
        if (this.x > 0)
        {
           this.deltaX = -this.deltaX;
        }
this.deltaX = this.deltaX * 0.1;

        // Goal 6: Random shoot countdown (20 to 50)
        this.shootCountdown = Math.floor(Math.random() * 100) + 100;
    }

    // Goal 3: Update method
    update() {
        // Change x coordinate by deltaX
        this.x += this.deltaX;

        // Check if x is outside the canvas's size, deallocate if outside
        if (this.x < 0 || this.x > this.canvas.width) {
            return true; // Signal for deletion
        }

        // Goal 6: Countdown
        if (this.shootCountdown > 0) {
            this.shootCountdown--;
            if (this.shootCountdown < 50 && this.shootCountdown % 5 == 0) {
               this.bulletSpray();
            }
            return false; // Not expired
        }
    }

    // Goal 7: Bullet spray method
    bulletSpray() {
        // Spawn 5 Bullet objects, owned by Tally, located at the center-point of Tally.
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        for (let i = 0; i < 5; i++) {
            // Aimed downward with a slight random angle
            const angle = Math.PI / 2 + (Math.random() - 0.5) * Math.PI / 2; // Range from down-left to down-right
            const speed = 3;

            // Convert angle to vx, vy
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            const newBullet = new Bullet(centerX, centerY, vx, vy, 'tally');
            activeBullets.push(newBullet);
        }
    }

    // Goal 8: Collision check
    collisionCheck(bullet) {
        // Check if bullet center (bullet.x, bullet.y) is within the Tally's rectangle
        return (
            bullet.x >= this.x &&
            bullet.x <= this.x + this.width &&
            bullet.y >= this.y &&
            bullet.y <= this.y + this.height
        );
    }

    // Goal 5: Draw method
    draw(ctx) {

        // Draw the image
        if (tallyImage.complete && tallyImage.naturalWidth > 0) {
            // Maintain aspect ratio while keeping height at 5% of canvas height
            const targetHeight = ctx.canvas.height * 0.05;

            const aspectRatio = tallyImage.naturalWidth / tallyImage.naturalHeight;
            const targetWidth = targetHeight * aspectRatio;

            ctx.drawImage(tallyImage, this.x, this.y, targetWidth, targetHeight);
        } else {
            // Fallback placeholder
            ctx.fillStyle = 'green';
            ctx.fillRect(this.x, this.y, this.width, this.height);
        }
    }

    // Helper to deallocate (called when hit)
    deallocate(poofLocation) {
        // Create Poof object at the hit location
        activePoofs.push(new Poof(poofLocation.x, poofLocation.y));
    }
}
// --- END TALLY CLASS ---

if (typeof module !== 'undefined') 
{
module.exports = { Poof, SlopFace, Bullet, PlayerAvatar, Tally };
}