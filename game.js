canvas = document.getElementById('gameCanvas');
ctx = canvas.getContext('2d');
infoDisplay = document.getElementById('info');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - document.getElementById('ui').offsetHeight;

    const newCols = Math.floor(canvas.width / TILE_SIZE);
    const newRows = Math.floor(canvas.height / TILE_SIZE);

    let newGrid = Array(newRows).fill().map(() => Array(newCols).fill(0));
    let newIsPowered = Array(newRows).fill().map(() => Array(newCols).fill(false));

    for (let y = 0; y < Math.min(ROWS, newRows); y++) {
        for (let x = 0; x < Math.min(COLS, newCols); x++) {
            if (grid[y] && grid[y][x] !== undefined) {
                newGrid[y][x] = grid[y][x];
            }
            if (isPowered[y] && isPowered[y][x] !== undefined) {
                newIsPowered[y][x] = isPowered[y][x];
            }
        }
    }
    grid = newGrid;
    isPowered = newIsPowered;
    COLS = newCols;
    ROWS = newRows;
}

window.addEventListener('resize', resize);

function setTool(toolId) {
    currentTool = toolId;
    document.querySelectorAll('#ui button').forEach(b => b.classList.remove('active'));
    const btns = ['btn-erase', 'btn-road', 'btn-res', 'btn-com', 'btn-ind', 'btn-hwy', 'btn-power'];
    document.getElementById(btns[toolId]).classList.add('active');
}

// Obsługa myszy
let isDrawing = false;
let hoverX = -1;
let hoverY = -1;

canvas.addEventListener('mousedown', (e) => { isDrawing = true; applyTool(e); });
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    hoverX = Math.floor((e.clientX - rect.left) / TILE_SIZE);
    hoverY = Math.floor((e.clientY - rect.top) / TILE_SIZE);
    if (isDrawing) applyTool(e);
});
canvas.addEventListener('mouseup', () => {
    isDrawing = false;
    updateBuildings();
    handleImmigration();
    // Wymuś zaktualizowanie ścieżek dla stojących w miejscu
    agents.forEach(a => {
        if (a.path.length === 0) updateAgentPath(a);
    });
});
canvas.addEventListener('mouseleave', () => {
    isDrawing = false;
    hoverX = -1;
    hoverY = -1;
});

function getToolCost(tool) {
    if (tool === 1) return COST_ROAD;
    if (tool >= 2 && tool <= 4) return COST_ZONE;
    if (tool === 6) return COST_POWER;
    return 0; // Buldożer jest za darmo
}

function applyTool(e) {
    if (hoverX >= 0 && hoverX < COLS && hoverY >= 0 && hoverY < ROWS) {
        let cost = getToolCost(currentTool);

        if (currentTool === 6) {
            // Elektrownia 2x2
            if (hoverX < COLS - 1 && hoverY < ROWS - 1) {
                let canPlace = money >= cost;
                for (let dy = 0; dy < 2; dy++) {
                    for (let dx = 0; dx < 2; dx++) {
                        if (grid[hoverY + dy][hoverX + dx] !== 0) canPlace = false;
                    }
                }
                if (canPlace) {
                    for (let dy = 0; dy < 2; dy++) {
                        for (let dx = 0; dx < 2; dx++) {
                            grid[hoverY + dy][hoverX + dx] = 6;
                        }
                    }
                    money -= cost;
                    updateBuildings();
                }
            }
        } else if (currentTool > 0) {
            // Inne budynki i drogi (1-5)
            if (grid[hoverY][hoverX] === 0 && money >= cost) {
                grid[hoverY][hoverX] = currentTool;
                money -= cost;
                updateBuildings();

                // Przypisz nowe cele bezrobotnym i aktualizuj ścieżki po zbudowaniu docelowego budynku
                if (currentTool >= 3 && currentTool <= 4) {
                    agents.forEach(a => {
                        if (!a.work && currentTool === 4) { a.work = getRandomBuilding(4); updateAgentPath(a); }
                        if (!a.shop && currentTool === 3) { a.shop = getRandomBuilding(3); updateAgentPath(a); }
                    });
                }
            }
        } else if (currentTool === 0) {
            // Buldożer
            if (grid[hoverY][hoverX] === 6) {
                let startX = hoverX, startY = hoverY;
                while (startX > 0 && grid[hoverY][startX - 1] === 6) startX--;
                while (startY > 0 && grid[startY - 1][hoverX] === 6) startY--;

                for (let dy = 0; dy < 2; dy++) {
                    for (let dx = 0; dx < 2; dx++) {
                        if (startY + dy < ROWS && startX + dx < COLS && grid[startY + dy][startX + dx] === 6) {
                            grid[startY + dy][startX + dx] = 0;
                        }
                    }
                }
                updateBuildings();
            } else if (grid[hoverY][hoverX] !== 0) {
                clearTile(hoverX, hoverY);
                grid[hoverY][hoverX] = 0;
                updateBuildings();
            }
        }
    }
}

function clearTile(x, y) {
    const oldType = grid[y][x];
    if (oldType === 2) {
        agents = agents.filter(a => a.home.x !== x || a.home.y !== y); // Eksmisja z domu
    } else if (oldType === 3) {
        agents.forEach(a => { if (a.shop && a.shop.x === x && a.shop.y === y) { a.shop = null; if (timePhase === 2) updateAgentPath(a); } });
    } else if (oldType === 4) {
        agents.forEach(a => { if (a.work && a.work.x === x && a.work.y === y) { a.work = null; if (timePhase === 1) updateAgentPath(a); } });
    }
}

function calculateDailyBalance() {
    let dailyIncome = 0;
    let dailyCosts = 0;

    // Zysk z zasilonych stref
    buildings[2].filter(b => isPowered[b.y][b.x]).forEach(() => dailyIncome += INCOME_RES);
    buildings[3].filter(b => isPowered[b.y][b.x]).forEach(() => dailyIncome += INCOME_COM);
    buildings[4].filter(b => isPowered[b.y][b.x]).forEach(() => dailyIncome += INCOME_IND);

    // Koszty dróg
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (grid[y][x] === 1 || grid[y][x] === 5) {
                if (grid[y][x] === 1) dailyCosts += UPKEEP_ROAD;
            }
        }
    }

    dailyBalance = dailyIncome - dailyCosts;
}

function updateTime() {
    timeTicks++;
    if (timeTicks >= PHASE_DURATION) {
        timeTicks = 0;
        timePhase = (timePhase + 1) % 3;

        // Ekonomia - Cykl Dobowy na początku dnia
        if (timePhase === 1) {
            assignDailyGoals(); // Rano losujemy nową pracę/sklepy, jeśli powstały nowe
            calculateDailyBalance();
            money += dailyBalance;
        }

        updateAgentsBehavior();

        const phases = ["Noc (Powrót do domu)", "Dzień (Wyjazd do pracy)", "Wieczór (Wyjazd do sklepów)"];
        document.getElementById('info').innerText = `Pora: ${phases[timePhase]}`;
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Rysowanie siatki i stref
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            const type = grid[y][x];
            if (type === 0) continue;

            let color = '#000';
            if (type === 1) color = '#7f8c8d'; // Droga
            else if (type === 2) color = isPowered[y][x] ? '#2ecc71' : '#1e5e3a'; // Res
            else if (type === 3) color = isPowered[y][x] ? '#3498db' : '#1d5277'; // Com
            else if (type === 4) color = isPowered[y][x] ? '#f1c40f' : '#7a6616'; // Ind
            else if (type === 5) color = '#95a5a6'; // Hwy
            else if (type === 6) color = '#f39c12'; // Elektrownia

            ctx.fillStyle = color;
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#2c3e50';
            ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
    }

    // Grupowanie agentów po siatce kafelków để rysować ich z offsetem jeśli są w tym samym miejscu
    let cellCounts = {};

    // Rysowanie agentów
    agents.forEach(a => {
        const cx = Math.floor(a.x);
        const cy = Math.floor(a.y);
        const key = `${cx},${cy}`;

        if (!cellCounts[key]) {
            cellCounts[key] = 0;
        }

        let offsetX = 0;
        let offsetY = 0;

        // Prostokątny układ agentów (jeśli są na tych samych współrzędnych wizualnych paska)
        if (cellCounts[key] === 1) { offsetX = TILE_SIZE / 4; offsetY = TILE_SIZE / 4; }
        else if (cellCounts[key] === 2) { offsetX = -TILE_SIZE / 4; offsetY = TILE_SIZE / 4; }
        else if (cellCounts[key] === 3) { offsetX = TILE_SIZE / 4; offsetY = -TILE_SIZE / 4; }
        else if (cellCounts[key] > 0) { offsetX = -TILE_SIZE / 4; offsetY = -TILE_SIZE / 4; }

        cellCounts[key]++;

        ctx.beginPath();
        ctx.arc(a.x + offsetX, a.y + offsetY, TILE_SIZE / 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.stroke();
        ctx.closePath();
    });

    // Rysowanie zarysu (hover)
    if (hoverX >= 0 && hoverX < COLS && hoverY >= 0 && hoverY < ROWS) {
        if (currentTool > 0) {
            let cost = getToolCost(currentTool);
            let width = currentTool === 6 ? 2 : 1;
            let height = currentTool === 6 ? 2 : 1;
            let canPlace = money >= cost;

            if (hoverX + width > COLS || hoverY + height > ROWS) {
                canPlace = false;
            } else {
                for (let dy = 0; dy < height; dy++) {
                    for (let dx = 0; dx < width; dx++) {
                        if (grid[hoverY + dy][hoverX + dx] !== 0) {
                            canPlace = false;
                        }
                    }
                }
            }

            ctx.fillStyle = canPlace ? 'rgba(46, 204, 113, 0.5)' : 'rgba(231, 76, 60, 0.5)';
            ctx.fillRect(hoverX * TILE_SIZE, hoverY * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
            ctx.strokeStyle = canPlace ? '#2ecc71' : '#e74c3c';
            ctx.lineWidth = 2;
            ctx.strokeRect(hoverX * TILE_SIZE, hoverY * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
            ctx.lineWidth = 1;
        } else if (currentTool === 0) {
            let targetX = hoverX;
            let targetY = hoverY;
            let width = 1;
            let height = 1;

            if (grid[hoverY][hoverX] === 6) {
                while (targetX > 0 && grid[hoverY][targetX - 1] === 6) targetX--;
                while (targetY > 0 && grid[targetY - 1][hoverX] === 6) targetY--;
                width = 2;
                height = 2;
            }

            if (grid[hoverY][hoverX] !== 0) {
                ctx.fillStyle = 'rgba(231, 76, 60, 0.5)';
                ctx.fillRect(targetX * TILE_SIZE, targetY * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
                ctx.strokeStyle = '#e74c3c';
                ctx.lineWidth = 2;
                ctx.strokeRect(targetX * TILE_SIZE, targetY * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
                ctx.lineWidth = 1;
            }
        }
    }

    // Overlay nocy
    if (timePhase === 0) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (timePhase === 2) {
        ctx.fillStyle = 'rgba(230, 126, 34, 0.2)'; // Pomarańczowy wieczór
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

function changeSpeed(delta) {
    if (delta > 0 && timeSpeed < 10) timeSpeed++;
    else if (delta < 0 && timeSpeed > 0) timeSpeed--;
    document.getElementById('speed-display').innerText = `x${timeSpeed}`;
}

function loop() {
    for (let i = 0; i < timeSpeed; i++) {
        updateTime();
        moveAgents();
    }

    document.getElementById('money-display').innerText = `$${money}`;
    const sign = dailyBalance >= 0 ? '+' : '';
    document.getElementById('balance-display').innerText = `${sign}$${dailyBalance}`;
    document.getElementById('balance-display').style.color = dailyBalance >= 0 ? '#2ecc71' : '#e74c3c';
    document.getElementById('pop-display').innerText = `Pop: ${agents.length}`;

    draw();
    requestAnimationFrame(loop);
}

// Inicjalizacja
setTool(1);
resize();
assignDailyGoals();
loop();
