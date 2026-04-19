// Bauhaus Ludo Logic & Board Generation
const colors = ['red', 'green', 'yellow', 'blue'];
let currentTurnIdx = 0;
let currentRoll = null;
let rollReady = true;

const pathContainer = document.getElementById('path-container');
const CELL_SIZE_PCT = 100 / 15;

function createCell(row, col, bgColor = '#fff', isStar = false) {
    const el = document.createElement('div');
    el.style.position = 'absolute';
    el.style.width = `${CELL_SIZE_PCT}%`;
    el.style.height = `${CELL_SIZE_PCT}%`;
    el.style.left = `${col * CELL_SIZE_PCT}%`;
    el.style.top = `${row * CELL_SIZE_PCT}%`;
    el.style.border = `2px solid var(--color-text)`;
    el.style.backgroundColor = bgColor;
    el.style.boxSizing = 'border-box';
    if (isStar) {
        el.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:1.5rem;">?</div>`;
    }
    pathContainer.appendChild(el);
}

// Generate Cells (Visual)
for (let row = 0; row < 6; row++) {
    for (let col = 6; col < 9; col++) {
        let bg = '#fff';
        if (col === 7 && row > 0) bg = 'var(--color-green)';
        if (row === 1 && col === 8) bg = 'var(--color-green)';
        createCell(row, col, bg, (row===1 && col===8) || (row===2 && col===6)); 
        let bgBottom = '#fff';
        if (col === 7 && row < 5) bgBottom = 'var(--color-blue)';
        if (row === 4 && col === 6) bgBottom = 'var(--color-blue)';
        createCell(row + 9, col, bgBottom, (row===4 && col===6) || (row===3 && col===8));
    }
}
for (let col = 0; col < 6; col++) {
    for (let row = 6; row < 9; row++) {
        let bgLeft = '#fff';
        if (row === 7 && col > 0) bgLeft = 'var(--color-red)';
        if (row === 6 && col === 1) bgLeft = 'var(--color-red)';
        createCell(row, col, bgLeft, (row===6 && col===1) || (row===8 && col===2));
        let bgRight = '#fff';
        if (row === 7 && col < 5) bgRight = 'var(--color-yellow)';
        if (row === 8 && col === 4) bgRight = 'var(--color-yellow)';
        createCell(row, col + 9, bgRight, (row===8 && col===4) || (row===6 && col===3));
    }
}

// Game Map Coordinates
const mainPath = [
    {r:6, c:0}, {r:6, c:1}, {r:6, c:2}, {r:6, c:3}, {r:6, c:4}, {r:6, c:5}, 
    {r:5, c:6}, {r:4, c:6}, {r:3, c:6}, {r:2, c:6}, {r:1, c:6}, {r:0, c:6}, 
    {r:0, c:7}, {r:0, c:8}, 
    {r:1, c:8}, {r:2, c:8}, {r:3, c:8}, {r:4, c:8}, {r:5, c:8}, 
    {r:6, c:9}, {r:6, c:10}, {r:6, c:11}, {r:6, c:12}, {r:6, c:13}, {r:6, c:14}, 
    {r:7, c:14}, {r:8, c:14}, 
    {r:8, c:13}, {r:8, c:12}, {r:8, c:11}, {r:8, c:10}, {r:8, c:9}, 
    {r:9, c:8}, {r:10, c:8}, {r:11, c:8}, {r:12, c:8}, {r:13, c:8}, {r:14, c:8}, 
    {r:14, c:7}, {r:14, c:6}, 
    {r:13, c:6}, {r:12, c:6}, {r:11, c:6}, {r:10, c:6}, {r:9, c:6}, 
    {r:8, c:5}, {r:8, c:4}, {r:8, c:3}, {r:8, c:2}, {r:8, c:1}, {r:8, c:0}, 
    {r:7, c:0}
];

const homes = {
    red: [{r:7,c:1},{r:7,c:2},{r:7,c:3},{r:7,c:4},{r:7,c:5}],
    green: [{r:1,c:7},{r:2,c:7},{r:3,c:7},{r:4,c:7},{r:5,c:7}],
    yellow: [{r:7,c:13},{r:7,c:12},{r:7,c:11},{r:7,c:10},{r:7,c:9}],
    blue: [{r:13,c:7},{r:12,c:7},{r:11,c:7},{r:10,c:7},{r:9,c:7}]
};

const starts = { red: 1, green: 14, yellow: 27, blue: 40 };
let isAnimating = false;
const tokens = [];

// Initialize tokens
document.querySelectorAll('.token').forEach(el => {
    const color = el.classList.contains('red-token') ? 'red' :
                  el.classList.contains('green-token') ? 'green' :
                  el.classList.contains('yellow-token') ? 'yellow' : 'blue';
    
    tokens.push({
        el: el,
        id: el.dataset.id,
        color: color,
        state: 'base', // base, board, home, won
        pos: -1 // pos on board or home index
    });

    el.addEventListener('click', () => handleTokenClick(el.dataset.id));
});

const diceDisplay = document.getElementById('dice-display');
const turnDisplay = document.getElementById('turn-display');

function renderDice(number) {
    diceDisplay.innerHTML = '';
    const dotsConfigs = {
        1: [4],
        2: [0, 8],
        3: [0, 4, 8],
        4: [0, 2, 6, 8],
        5: [0, 2, 4, 6, 8],
        6: [0, 2, 3, 5, 6, 8]
    };
    const positions = dotsConfigs[number] || [];
    for(let i = 0; i < 9; i++) {
        const dotContainer = document.createElement('div');
        if (positions.includes(i)) {
            const dot = document.createElement('div');
            dot.className = 'dice-dot';
            dotContainer.appendChild(dot);
        }
        diceDisplay.appendChild(dotContainer);
    }
}
renderDice(6); // Default starting view

diceDisplay.addEventListener('click', (e) => {
    if (!rollReady || isAnimating) return;
    
    const currentColor = activeColors[currentTurnIdx];
    if (e && e.isTrusted && aiColorMap[currentColor]) return;

    rollReady = false;

    // Handle Alternate Modes
    if (diceMode !== 'classic') {
        runAltMode(diceMode, aiColorMap[currentColor]);
        return;
    }

    // --- Classic Mode ---
    let frames = 0;
    const rollInterval = setInterval(() => {
        renderDice(Math.floor(Math.random() * 6) + 1);
        // Brutalist rapid shaking
        const randomRot = Math.floor(Math.random() * 45 - 22.5);
        const randomScale = 1 + (Math.random() * 0.3);
        diceDisplay.style.transform = `rotate(${randomRot}deg) scale(${randomScale})`;
        
        frames++;
        if (frames > 15) {
            clearInterval(rollInterval);
            currentRoll = Math.floor(Math.random() * 6) + 1;
            renderDice(currentRoll);
            diceDisplay.style.transform = 'rotate(0deg) scale(1)';
            
            // Check if any moves are possible
            const currentColor = activeColors[currentTurnIdx];
            const playableTokens = tokens.filter(t => t.color === currentColor && canMove(t, currentRoll));

            if (playableTokens.length === 0) {
                setTimeout(nextTurn, 1000);
            } else {
                // Highlight tokens
                playableTokens.forEach(t => t.el.style.boxShadow = '0 0 10px 5px var(--color-bg)');
                
                // If it's AI, pick a token and click it
                if (aiColorMap[currentColor]) {
                    setTimeout(() => {
                        // AI Logic based on difficulty
                        let chosenToken = playableTokens[0];
                        if (aiDifficulty === 'brutal' || aiDifficulty === 'normal') {
                            // Prioritize kills
                            const killMove = playableTokens.find(t => canKill(t, currentRoll));
                            // Next, prioritize exiting base
                            const exitBaseMove = playableTokens.find(t => t.state === 'base' && currentRoll === 6);
                            // Choose
                            if (killMove && aiDifficulty === 'brutal') chosenToken = killMove;
                            else if (exitBaseMove) chosenToken = exitBaseMove;
                            else chosenToken = playableTokens[Math.floor(Math.random() * playableTokens.length)];
                        } else {
                            // Easy: Random
                            chosenToken = playableTokens[Math.floor(Math.random() * playableTokens.length)];
                        }
                        handleTokenClick(chosenToken.id, true);
                    }, 800); // give the player a moment to see the dice roll before moving
                }
            }
        }
    }, 50);
});

function nextTurn() {
    if(currentRoll !== 6) {
        currentTurnIdx = (currentTurnIdx + 1) % activeColors.length;
    }
    const color = activeColors[currentTurnIdx];
    turnDisplay.style.backgroundColor = `var(--color-${color})`;
    tokens.forEach(t => t.el.style.boxShadow = '');
    currentRoll = null;
    rollReady = true;
    isAnimating = false;

    // Trigger AI if applicable
    if (aiColorMap[color]) {
        checkAiTurn();
    }
}

function canMove(token, roll) {
    if (token.state === 'won') return false;
    if (token.state === 'base') return roll === 6;
    if (token.state === 'board') {
        const movedDist = getDistance(token.color, token.pos);
        return movedDist + roll <= 56;
    }
    if (token.state === 'home') {
        return token.pos + roll <= 5; // 5 is winning position
    }
    return false;
}

function canKill(token, roll) {
    if (token.state !== 'board') return false; // AI doesn't calculate base-exit kills easily in this iteration for simplicity, though we could
    const targetPos = (token.pos + roll) % 52;
    const safeSpots = [1, 9, 14, 22, 27, 35, 40, 48];
    if (safeSpots.includes(targetPos)) return false;

    return tokens.some(t => t.pos === targetPos && t.state === 'board' && t.color !== token.color);
}

function getDistance(color, pos) {
    const start = starts[color];
    if (pos >= start) return pos - start;
    return (52 - start) + pos;
}

function updateTokenEl(token) {
    if (token.state === 'board') {
        const coord = mainPath[token.pos % 52];
        moveEl(token.el, coord.r, coord.c);
    } else if (token.state === 'home') {
        if(token.pos >= 5) {
            token.state = 'won';
            token.el.style.display = 'none';
        } else {
            const coord = homes[token.color][token.pos];
            moveEl(token.el, coord.r, coord.c);
        }
    } else if (token.state === 'won') {
        token.el.style.display = 'none';
    } else if (token.state === 'base') {
        token.el.style.position = '';
        token.el.style.left = '';
        token.el.style.top = '';
        token.el.style.width = '';
        token.el.style.height = '';
        token.el.style.margin = ''; 
        token.el.style.zIndex = '';
        const baseContainer = document.querySelector(`.base.${token.color}-base .base-inner`);
        if (baseContainer) {
            baseContainer.appendChild(token.el);
        }
    }
}

function moveEl(el, r, c) {
    el.style.position = 'absolute';
    el.style.left = `${c * CELL_SIZE_PCT + (CELL_SIZE_PCT/6)}%`;
    el.style.top = `${r * CELL_SIZE_PCT + (CELL_SIZE_PCT/6)}%`;
    el.style.width = `${CELL_SIZE_PCT * 0.7}%`;
    el.style.height = `${CELL_SIZE_PCT * 0.7}%`;
    el.style.zIndex = '20';
    pathContainer.appendChild(el);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function handleTokenClick(id, isAiGenerated = false) {
    if (currentRoll === null || isAnimating) return;
    const token = tokens.find(t => t.id === id);
    if (!token) return;
    if (token.color !== activeColors[currentTurnIdx]) return;
    
    // Prevent human from moving AI token if they click fast
    if (aiColorMap[token.color] && !isAiGenerated) return;

    if (!canMove(token, currentRoll)) return;

    isAnimating = true;
    tokens.forEach(t => t.el.style.boxShadow = ''); // clear glows

    const rollUsed = currentRoll;
    let earnedBonusTurn = false;
    currentRoll = null; // hide immediately 

    // Do move steps explicitly to trigger CSS transition correctly
    if (token.state === 'base') {
        token.state = 'board';
        token.pos = starts[token.color];
        token.el.classList.remove('hop');
        void token.el.offsetWidth; 
        token.el.classList.add('hop');
        updateTokenEl(token);
        await sleep(300);
        token.el.classList.remove('hop');
    } else {
        // animate step by step
        for (let i = 0; i < rollUsed; i++) {
            if (token.state === 'board') {
                const dist = getDistance(token.color, token.pos);
                if (dist === 50) {
                    token.state = 'home';
                    token.pos = 0;
                } else {
                    token.pos = (token.pos + 1) % 52;
                }
            } else if (token.state === 'home') {
                token.pos++;
            }
            
            // Force animation restart mathematically
            token.el.classList.remove('hop');
            void token.el.offsetWidth; 
            token.el.classList.add('hop');
            
            updateTokenEl(token);
            await sleep(300); // Exact match with CSS
        }
        token.el.classList.remove('hop');
    }

    if(token.pos >= 5 && token.state === 'home') {
        token.state = 'won';
        earnedBonusTurn = true;
        updateTokenEl(token);
    }

    // Check kill
    if (token.state === 'board') {
        const safeSpots = [1, 9, 14, 22, 27, 35, 40, 48];
        if (!safeSpots.includes(token.pos)) {
            const hits = tokens.filter(t => t.id !== token.id && t.pos === token.pos && t.state === 'board' && t.color !== token.color);
            if (hits.length > 0) {
                earnedBonusTurn = true;
                // kill everyone else on that spot!
                hits.forEach(hit => {
                    hit.state = 'base';
                    hit.pos = -1;
                    
                    hit.el.classList.remove('hop');
                    void hit.el.offsetWidth;
                    hit.el.classList.add('hop');
                    
                    updateTokenEl(hit);
                    setTimeout(() => hit.el.classList.remove('hop'), 300);
                });
                
                const boardEl = document.querySelector('.ludo-board');
                boardEl.classList.add('board-shake');
                setTimeout(() => boardEl.classList.remove('board-shake'), 300);
                
                await sleep(300);
            }
        }
    }

    // Check win condition for color
    const wonCount = tokens.filter(t => t.color === token.color && t.state === 'won').length;
    if (wonCount === 4) {
        alert(`${token.color.toUpperCase()} WINS!`);
    }

    setTimeout(() => {
        // Temporarily restore for nextTurn logic check (6 or bonus turn = keep turn)
        currentRoll = (rollUsed === 6 || earnedBonusTurn) ? 6 : rollUsed; 
        nextTurn();
    }, 100);
}

// === HOME SCREEN LOGIC ===
let gameMode = 'friends'; // 'friends' or 'ai'
let aiDifficulty = 'normal'; // 'easy', 'normal', 'brutal'
let playerCount = 4;
let activeColors = ['red', 'green', 'yellow', 'blue'];
let aiColorMap = { red: false, green: false, yellow: false, blue: false };
let diceMode = 'classic';

function showMainMenu() {
    document.getElementById('player-menu').classList.add('hidden');
    document.getElementById('ai-menu').classList.add('hidden');
    document.getElementById('dice-menu').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
}

function showPlayerMenu(mode) {
    gameMode = mode;
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('ai-menu').classList.add('hidden');
    document.getElementById('dice-menu').classList.add('hidden');
    document.getElementById('player-menu-title').innerText = mode === 'ai' ? 'PLAY AGAINST AI' : 'MULTIPLAYER';
    document.getElementById('player-menu').classList.remove('hidden');
}

function selectPlayers(count) {
    playerCount = count;
    document.getElementById('player-menu').classList.add('hidden');
    document.getElementById('dice-menu').classList.remove('hidden');
}

function selectDiceMode(mode) {
    diceMode = mode;
    document.getElementById('dice-menu').classList.add('hidden');
    if (gameMode === 'ai') {
        document.getElementById('ai-menu').classList.remove('hidden');
    } else {
        startGame(); // default friends
    }
}

function startGame(difficulty = 'normal') {
    aiDifficulty = difficulty;
    
    // Set active colors based on count
    if (playerCount === 2) activeColors = ['red', 'yellow'];
    else if (playerCount === 3) activeColors = ['red', 'green', 'yellow'];    
    else activeColors = ['red', 'green', 'yellow', 'blue'];

    // If AI mode, 'red' is human, others are AI. If friends, all human.
    activeColors.forEach(color => {
        aiColorMap[color] = (gameMode === 'ai' && color !== 'red');
    });

    // Hide inactive tokens
    tokens.forEach(t => {
        if (!activeColors.includes(t.color)) {
            t.el.style.display = 'none';
        }
    });

    // Transition
    const homeScreen = document.getElementById('home-screen');
    homeScreen.classList.add('slide-out');

    setTimeout(() => {
        homeScreen.style.display = 'none';
        document.getElementById('game-screen').classList.remove('hidden');
        
        turnDisplay.style.backgroundColor = `var(--color-${activeColors[currentTurnIdx]})`;
        checkAiTurn();
    }, 600);
}

function checkAiTurn() {
    const currentColor = activeColors[currentTurnIdx];
    if (aiColorMap[currentColor]) {
        // It's the AI's turn! Wait a bit, then click the dice.
        setTimeout(() => {
            if (rollReady && !isAnimating) {
                diceDisplay.click();
            }
        }, Math.random() * 800 + 400); // 400ms - 1200ms delay for realism
    }

}

function runAltMode(mode, isAi) {
    const splash = document.createElement('div');
    splash.className = 'alt-mode-splash';
    splash.style.position = 'fixed';
    splash.style.top = '0';
    splash.style.left = '0';
    splash.style.width = '100vw';
    splash.style.height = '100vh';
    splash.style.backgroundColor = 'var(--color-bg)';
    splash.style.color = 'var(--color-text)';
    splash.style.zIndex = '9999';
    splash.style.display = 'flex';
    splash.style.flexDirection = 'column';
    splash.style.justifyContent = 'center';
    splash.style.alignItems = 'center';
    splash.style.fontFamily = "'Space Mono', monospace";
    splash.style.border = '16px solid var(--color-text)';
    splash.style.boxSizing = 'border-box';
    splash.style.backgroundImage = 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(0,0,0,0.05) 10px, rgba(0,0,0,0.05) 20px)';

    const title = document.createElement('h1');
    title.style.fontFamily = "'Bebas Neue', sans-serif";
    title.style.fontSize = '8rem';
    title.style.lineHeight = '0.9';
    title.style.textTransform = 'uppercase';
    title.style.marginBottom = '2rem';
    title.style.textAlign = 'center';
    title.style.color = 'var(--color-text)';
    title.style.textShadow = '6px 6px 0 var(--color-red)';
    title.style.webkitTextStroke = '0';

    const contentBox = document.createElement('div');
    contentBox.style.display = 'flex';
    contentBox.style.flexDirection = 'column';
    contentBox.style.alignItems = 'center';
    contentBox.style.gap = '2rem';
    contentBox.style.width = '100%';
    contentBox.style.maxWidth = '600px';
    contentBox.style.padding = '0 2rem';

    splash.appendChild(title);
    splash.appendChild(contentBox);
    document.body.appendChild(splash);

    // AI fast-forward execution
    if (isAi) {
        title.innerText = 'AI SYSTEM\nEVALUATING';
        title.style.textShadow = '6px 6px 0 var(--color-blue)';
        
        let result = aiDifficulty === 'brutal' ? 6 : (Math.floor(Math.random() * 6) + 1);
        if (mode === 'roulette' && Math.random() < 0.15) {
            result = -1; // Hazard outcome
        }

        const info = document.createElement('div');
        info.style.fontSize = '8rem';
        info.style.fontFamily = "'Bebas Neue', sans-serif";
        info.style.fontWeight = 'bold';
        info.style.color = result === -1 ? 'var(--color-red)' : 'var(--color-yellow)';
        info.style.textShadow = '4px 4px 0 #111';
        info.innerText = result === -1 ? 'HAZARD!' : result;
        contentBox.appendChild(info);

        setTimeout(() => finishAltMode(result, splash), 800);
        return;
    }

    // Brutalist Button Factory
    const createBtn = (text, bgMode = 'var(--color-yellow)') => {
        const btn = document.createElement('button');
        btn.innerText = text;
        btn.style.fontFamily = "'Bebas Neue', sans-serif";
        btn.style.fontSize = '3rem';
        btn.style.padding = '1rem 3rem';
        btn.style.background = bgMode;
        btn.style.color = '#111';
        btn.style.border = '4px solid #111';
        btn.style.boxShadow = '8px 8px 0 #111';
        btn.style.cursor = 'pointer';
        btn.style.textTransform = 'uppercase';
        btn.style.transition = 'transform 0.1s, box-shadow 0.1s';
        btn.onmousedown = () => {
            btn.style.transform = 'translate(4px, 4px)';
            btn.style.boxShadow = '4px 4px 0 #111';
        };
        btn.onmouseup = btn.onmouseleave = () => {
            btn.style.transform = 'translate(0, 0)';
            btn.style.boxShadow = '8px 8px 0 #111';
        };
        return btn;
    };

    if (mode === 'power') {
        title.innerText = 'POWER METER';
        title.style.textShadow = '6px 6px 0 var(--color-blue)';

        const meterContainer = document.createElement('div');
        meterContainer.style.width = '120px';
        meterContainer.style.height = '300px';
        meterContainer.style.border = '6px solid #111';
        meterContainer.style.background = '#fff';
        meterContainer.style.position = 'relative';
        meterContainer.style.overflow = 'hidden';
        meterContainer.style.display = 'flex';
        meterContainer.style.flexDirection = 'column-reverse';
        meterContainer.style.boxShadow = '10px 10px 0 #111';

        const fillEl = document.createElement('div');
        fillEl.style.width = '100%';
        fillEl.style.background = 'var(--color-yellow)';
        fillEl.style.borderTop = '4px solid #111';
        fillEl.style.transition = 'height 0.05s linear, background-color 0.05s linear';
        meterContainer.appendChild(fillEl);

        const valDisplay = document.createElement('div');
        valDisplay.style.position = 'absolute';
        valDisplay.style.top = '50%';
        valDisplay.style.left = '50%';
        valDisplay.style.transform = 'translate(-50%, -50%)';
        valDisplay.style.fontSize = '8rem';
        valDisplay.style.fontFamily = "'Bebas Neue', sans-serif";
        valDisplay.style.color = '#111';
        valDisplay.style.webkitTextStroke = '2px #fff';
        valDisplay.style.pointerEvents = 'none';
        meterContainer.appendChild(valDisplay);

        const stopBtn = createBtn('STOP MACHINE', 'var(--color-red)');
        stopBtn.style.color = '#fff';
        stopBtn.style.marginTop = '1rem';

        contentBox.appendChild(meterContainer);
        contentBox.appendChild(stopBtn);

        let val = 1;
        let up = true;
        const colorStops = ['#fff', 'var(--color-green)', 'var(--color-green)', 'var(--color-yellow)', 'var(--color-yellow)', 'var(--color-red)', 'var(--color-red)'];

        const iv = setInterval(() => {
            if (up) val++; else val--;
            if (val > 6) { val = 5; up = false; }
            if (val < 1) { val = 2; up = true; }
            
            fillEl.style.height = `${(val / 6) * 100}%`;
            fillEl.style.background = colorStops[val] || 'var(--color-yellow)';
            valDisplay.innerText = val;
        }, 60);

        stopBtn.onclick = () => {
            clearInterval(iv);
            stopBtn.disabled = true;
            stopBtn.style.opacity = '0.6';
            stopBtn.style.pointerEvents = 'none';
            meterContainer.style.transform = 'scale(1.1)';
            meterContainer.style.transition = 'transform 0.1s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
            setTimeout(() => finishAltMode(val, splash), 700);
        };

    } else if (mode === 'deck') {
        title.innerText = 'BAUHAUS DECK';
        title.style.textShadow = '6px 6px 0 var(--color-green)';

        const grid = document.createElement('div');
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = 'repeat(3, 1fr)';
        grid.style.gap = '1rem';
        grid.style.width = '100%';

        const deckBg = ['var(--color-red)', 'var(--color-blue)', 'var(--color-yellow)', '#fff', 'var(--color-green)', 'var(--color-bg)'];

        [1,2,3,4,5,6].sort(() => Math.random() - 0.5).forEach((num, idx) => {
            const card = document.createElement('button');
            card.innerText = "?";
            card.style.fontFamily = "'Bebas Neue', sans-serif";
            card.style.fontSize = '4rem';
            card.style.color = '#111';
            card.style.background = deckBg[idx];
            card.style.border = '4px solid #111';
            card.style.padding = '2rem 0';
            card.style.cursor = 'pointer';
            card.style.boxShadow = '6px 6px 0 #111';
            card.style.transition = 'transform 0.1s, box-shadow 0.1s, background-color 0.2s';
            
            card.onclick = () => {
                // Disable all
                Array.from(grid.children).forEach(c => c.style.pointerEvents = 'none');
                
                card.innerText = num;
                card.style.background = '#111';
                card.style.color = '#fff';
                card.style.transform = 'translate(4px, 4px) scale(1.1)';
                card.style.boxShadow = '2px 2px 0 #111';
                card.style.zIndex = '10';
                
                setTimeout(() => finishAltMode(num, splash), 800);
            };
            grid.appendChild(card);
        });
        contentBox.appendChild(grid);

    } else if (mode === 'mash') {
        title.innerText = 'PANIC MASH';
        title.style.textShadow = '6px 6px 0 var(--color-red)';

        const counterEl = document.createElement('div');
        counterEl.style.fontSize = '8rem';
        counterEl.style.fontFamily = "'Bebas Neue', sans-serif";
        counterEl.style.color = '#111';
        counterEl.innerText = '0';
        counterEl.style.transition = 'transform 0.05s';
        
        const bigMashBtn = createBtn('MASH!!!', 'var(--color-yellow)');
        bigMashBtn.style.width = '100%';
        bigMashBtn.style.fontSize = '5rem';
        bigMashBtn.style.padding = '3rem 1rem';

        contentBox.appendChild(counterEl);
        contentBox.appendChild(bigMashBtn);

        let clickCount = 0;
        let isActive = true;

        bigMashBtn.onclick = () => {
            if (!isActive) return;
            clickCount++;
            counterEl.innerText = clickCount;
            // Brutalist scale reaction
            const stretch = 1 + Math.min(clickCount * 0.05, 0.8);
            const skew = Math.random() * 10 - 5;
            counterEl.style.transform = `scale(${stretch}) rotate(${skew}deg)`;
            
            if (clickCount % 3 === 0) {
                document.body.style.backgroundColor = Math.random() > 0.5 ? 'var(--color-red)' : 'var(--color-blue)';
            }
        };

        setTimeout(() => {
            isActive = false;
            document.body.style.backgroundColor = '';
            bigMashBtn.style.opacity = '0.5';
            bigMashBtn.innerText = 'TIME UP';
            
            let res = Math.max(1, Math.min(6, Math.floor(clickCount / 4)));
            if (clickCount === 0) res = 1;
            
            counterEl.style.transform = 'scale(1)';
            counterEl.innerText = `SCORE: ${clickCount} -> ROLL: ${res}`;
            
            setTimeout(() => finishAltMode(res, splash), 1200);
        }, 1500);

    } else if (mode === 'roulette') {
        title.innerText = 'ROULETTE';
        title.style.textShadow = '6px 6px 0 var(--color-yellow)';

        const spinBox = document.createElement('div');
        spinBox.style.width = '240px';
        spinBox.style.height = '240px';
        spinBox.style.border = '8px solid #111';
        spinBox.style.borderRadius = '50%';
        spinBox.style.background = '#fff';
        spinBox.style.display = 'flex';
        spinBox.style.justifyContent = 'center';
        spinBox.style.alignItems = 'center';
        spinBox.style.boxShadow = '12px 12px 0 #111';
        spinBox.style.fontSize = '8rem';
        spinBox.style.fontFamily = "'Bebas Neue', sans-serif";
        spinBox.style.color = '#111';

        const triggerBtn = createBtn('STOP DIAL', 'var(--color-blue)');
        triggerBtn.style.color = '#fff';
        triggerBtn.style.marginTop = '2rem';

        contentBox.appendChild(spinBox);
        contentBox.appendChild(triggerBtn);

        let spinVal = 1;
        let pHazard = false;
        let deg = 0;
        
        const spinTimer = setInterval(() => {
            spinVal = Math.floor(Math.random() * 6) + 1;
            pHazard = Math.random() < 0.15;
            
            spinBox.innerText = pHazard ? '??' : spinVal;
            spinBox.style.background = pHazard ? 'var(--color-red)' : '#fff';
            spinBox.style.color = pHazard ? '#fff' : '#111';
            
            deg += 45;
            spinBox.style.transform = `rotate(${deg}deg)`;
        }, 60);

        triggerBtn.onclick = () => {
            clearInterval(spinTimer);
            triggerBtn.disabled = true;
            triggerBtn.style.pointerEvents = 'none';
            triggerBtn.style.opacity = '0.5';
            
            spinBox.style.transform = 'rotate(0deg) scale(1.1)';
            spinBox.style.transition = 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
            
            if (pHazard) {
                spinBox.innerText = 'HAZARD!';
                setTimeout(() => {
                    alert('HAZARD! Skip turn + lose piece!');
                    finishAltMode(-1, splash);
                }, 800);
            } else {
                setTimeout(() => finishAltMode(spinVal, splash), 800);
            }
        };
    }
}

function finishAltMode(result, splash) {
    if (splash) splash.remove();
    if (result === -1) {
        // hazard - skip
        currentRoll = null;
        setTimeout(nextTurn, 500);
        return;
    }
    
    currentRoll = result;
    renderDice(currentRoll);
    
    const currentColor = activeColors[currentTurnIdx];
    const playableTokens = tokens.filter(t => t.color === currentColor && canMove(t, currentRoll));

    if (playableTokens.length === 0) {
        setTimeout(nextTurn, 1000);
    } else {
        playableTokens.forEach(t => t.el.style.boxShadow = '0 0 10px 5px var(--color-text)');
        if (aiColorMap[currentColor]) {
            setTimeout(() => {
                let chosenToken = playableTokens[0];
                if (aiDifficulty === 'brutal' || aiDifficulty === 'normal') {
                    const killMove = playableTokens.find(t => canKill(t, currentRoll));
                    const exitBaseMove = playableTokens.find(t => t.state === 'base' && currentRoll === 6);
                    if (killMove && aiDifficulty === 'brutal') chosenToken = killMove;
                    else if (exitBaseMove) chosenToken = exitBaseMove;
                    else chosenToken = playableTokens[Math.floor(Math.random() * playableTokens.length)];
                } else {
                    chosenToken = playableTokens[Math.floor(Math.random() * playableTokens.length)];
                }
                handleTokenClick(chosenToken.id, true);
            }, 800);
        }
    }
}


/* End */
