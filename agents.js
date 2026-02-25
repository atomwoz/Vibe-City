function updateBuildings() {
    buildings = { 2: [], 3: [], 4: [] };
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            const type = grid[y][x];
            if (type >= 2) buildings[type].push({ x, y });
        }
    }
}

function getRandomBuilding(type) {
    const list = buildings[type];
    if (list.length === 0) return null;
    return list[Math.floor(Math.random() * list.length)];
}

function spawnAgents(homeX, homeY) {
    // 2 agentów na strefę mieszkalną
    for (let i = 0; i < 2; i++) {
        let agent = {
            x: homeX * TILE_SIZE + TILE_SIZE / 2,
            y: homeY * TILE_SIZE + TILE_SIZE / 2,
            home: { x: homeX, y: homeY },
            work: getRandomBuilding(4),
            shop: getRandomBuilding(3),
            path: [],
            targetNode: null,
            color: '#ffffff'
        };
        agents.push(agent);
        updateAgentPath(agent);
    }
}

function assignDailyGoals() {
    updateBuildings();
    agents.forEach(a => {
        a.work = getRandomBuilding(4);
        a.shop = getRandomBuilding(3);
    });
}

function updateAgentPath(a) {
    let target = null;
    if (timePhase === 0) target = a.home; // Noc -> Dom
    else if (timePhase === 1) target = a.work; // Dzień -> Praca
    else if (timePhase === 2) target = a.shop; // Wieczór -> Sklep

    if (target) {
        const currGridX = Math.floor(a.x / TILE_SIZE);
        const currGridY = Math.floor(a.y / TILE_SIZE);
        a.path = findPath(currGridX, currGridY, target.x, target.y);
        // Dodaj sam cel jako ostatni punkt, żeby weszli do budynku
        if (a.path.length > 0 || (Math.abs(currGridX - target.x) + Math.abs(currGridY - target.y) <= 1)) {
            a.path.push({ x: target.x, y: target.y });
        }
    } else {
        a.path = [];
    }
}

function updateAgentsBehavior() {
    agents.forEach(a => updateAgentPath(a));
}

function moveAgents() {
    const speed = 2;
    agents.forEach(a => {
        if (a.path && a.path.length > 0) {
            const targetNode = a.path[0];
            const targetPx = targetNode.x * TILE_SIZE + TILE_SIZE / 2;
            const targetPy = targetNode.y * TILE_SIZE + TILE_SIZE / 2;

            const dx = targetPx - a.x;
            const dy = targetPy - a.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < speed) {
                a.x = targetPx;
                a.y = targetPy;
                a.path.shift(); // Osiągnięto węzeł
            } else {
                a.x += (dx / dist) * speed;
                a.y += (dy / dist) * speed;
            }
        }
    });
}
