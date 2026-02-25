canvas = document.getElementById('gameCanvas');
ctx = canvas.getContext('2d');
infoDisplay = document.getElementById('info');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - document.getElementById('ui').offsetHeight;

    const newCols = Math.floor(canvas.width / TILE_SIZE);
    const newRows = Math.floor(canvas.height / TILE_SIZE);

    let newGrid = Array(newRows).fill().map(() => Array(newCols).fill(0));

    for (let y = 0; y < Math.min(ROWS, newRows); y++) {
        for (let x = 0; x < Math.min(COLS, newCols); x++) {
            if (grid[y] && grid[y][x] !== undefined) {
                newGrid[y][x] = grid[y][x];
            }
        }
    }
    grid = newGrid;
    COLS = newCols;
    ROWS = newRows;
}

window.addEventListener('resize', resize);

function setTool(toolId) {
    currentTool = toolId;
    document.querySelectorAll('#ui button').forEach(b => b.classList.remove('active'));
    const btns = ['btn-erase', 'btn-road', 'btn-res', 'btn-com', 'btn-ind'];
    document.getElementById(btns[toolId]).classList.add('active');
}

// Obsługa myszy
let isDrawing = false;
canvas.addEventListener('mousedown', (e) => { isDrawing = true; applyTool(e); });
canvas.addEventListener('mousemove', (e) => { if (isDrawing) applyTool(e); });
canvas.addEventListener('mouseup', () => {
    isDrawing = false;
    updateBuildings();
    // Wymuś zaktualizowanie ścieżek dla stojących w miejscu
    agents.forEach(a => {
        if (a.path.length === 0) updateAgentPath(a);
    });
});
canvas.addEventListener('mouseleave', () => isDrawing = false);

function applyTool(e) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / TILE_SIZE);
    const y = Math.floor((e.clientY - rect.top) / TILE_SIZE);

    if (x >= 0 && x < COLS && y >= 0 && y < ROWS) {
        if (grid[y][x] !== currentTool) {
            grid[y][x] = currentTool;
            updateBuildings();
            if (currentTool === 2) spawnAgents(x, y); // Spawn przy budowie Res

            // Przypisz nowe cele bezrobotnym i aktualizuj ścieżki po zbudowaniu docelowego budynku
            if (currentTool >= 3) {
                agents.forEach(a => {
                    if (!a.work && currentTool === 4) { a.work = getRandomBuilding(4); updateAgentPath(a); }
                    if (!a.shop && currentTool === 3) { a.shop = getRandomBuilding(3); updateAgentPath(a); }
                });
            }
        }
    }
}

function updateTime() {
    timeTicks++;
    if (timeTicks >= PHASE_DURATION) {
        timeTicks = 0;
        timePhase = (timePhase + 1) % 3;

        if (timePhase === 1) assignDailyGoals(); // Rano losujemy nową pracę/sklepy, jeśli powstały nowe

        updateAgentsBehavior();

        const phases = ["Noc (Powrót do domu)", "Dzień (Wyjazd do pracy)", "Wieczór (Wyjazd do sklepów)"];
        infoDisplay.innerText = `Pora: ${phases[timePhase]}`;
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Rysowanie siatki i stref
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            const type = grid[y][x];
            if (type === 0) continue;

            ctx.fillStyle =
                type === 1 ? '#7f8c8d' : // Droga
                    type === 2 ? '#2ecc71' : // Res
                        type === 3 ? '#3498db' : // Com
                            type === 4 ? '#f1c40f' : '#000'; // Ind

            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#2c3e50';
            ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
    }

    // Rysowanie agentów
    agents.forEach(a => {
        ctx.beginPath();
        ctx.arc(a.x, a.y, TILE_SIZE / 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.stroke();
        ctx.closePath();
    });

    // Overlay nocy
    if (timePhase === 0) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (timePhase === 2) {
        ctx.fillStyle = 'rgba(230, 126, 34, 0.2)'; // Pomarańczowy wieczór
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

function loop() {
    updateTime();
    moveAgents();
    draw();
    requestAnimationFrame(loop);
}

// Inicjalizacja
setTool(1);
resize();
assignDailyGoals();
loop();
