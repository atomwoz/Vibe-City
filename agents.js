function updateBuildings() {
    buildings = { 2: [], 3: [], 4: [], 6: [] };
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            const type = grid[y][x];
            if (type >= 2) buildings[type].push({ x, y });
        }
    }
    updatePowerNetwork();
}

function getRandomBuilding(type) {
    const list = buildings[type].filter(b => isPowered[b.y][b.x]); // Tylko zasilane
    if (list.length === 0) return null;

    const capacityLimit = type === 4 ? 3 : 2;
    let counts = {};

    agents.forEach(a => {
        if (type === 4 && a.work) {
            const k = `${a.work.x},${a.work.y}`;
            counts[k] = (counts[k] || 0) + 1;
        }
        if (type === 3 && a.shop) {
            const k = `${a.shop.x},${a.shop.y}`;
            counts[k] = (counts[k] || 0) + 1;
        }
    });

    const available = list.filter(b => {
        const k = `${b.x},${b.y}`;
        return (counts[k] || 0) < capacityLimit;
    });

    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
}

function handleImmigration() {
    // Sprawdzanie czy domy mają jakiekolwiek połączenie do lewej krawędzi mapy (x=0)
    const residents = {};
    agents.forEach(a => {
        const key = `${a.home.x},${a.home.y}`;
        residents[key] = (residents[key] || 0) + 1;
    });

    buildings[2].filter(b => isPowered[b.y][b.x]).forEach(home => {
        const key = `${home.x},${home.y}`;
        const currentRes = residents[key] || 0;

        for (let i = currentRes; i < 2; i++) {
            // Spróbuj znaleźć drogę prowadzącą na lewą krawędź planszy (x == 0)
            let pathFromLeftEdge = [];
            let hwyY = -1;

            // Szukamy ścieżki od lewej krawędzi do domu
            for (let edgeY = 0; edgeY < ROWS; edgeY++) {
                if (grid[edgeY][0] === 1) { // Jeśli na lewym brzegu jest pole z drogą
                    const p = findPath(0, edgeY, home.x, home.y);
                    if (p.length > 0 || (home.x === 0 && Math.abs(home.y - edgeY) <= 1) || (home.x === 0 && home.y === edgeY)) {
                        pathFromLeftEdge = p;
                        hwyY = edgeY;
                        break; // Znaleziono wjazd i trasę!
                    }
                }
            }

            if (pathFromLeftEdge.length > 0 || hwyY !== -1) {
                let agent = {
                    x: -TILE_SIZE, // Zaczyna zza lewej strony ekranu
                    y: hwyY * TILE_SIZE + TILE_SIZE / 2,
                    home: { x: home.x, y: home.y },
                    work: getRandomBuilding(4),
                    shop: getRandomBuilding(3),
                    path: pathFromLeftEdge, // startuje na lewym brzegu
                    targetNode: null,
                    color: '#ffffff',
                    isImmigrating: true
                };

                pathFromLeftEdge.push({ x: home.x, y: home.y }); // Wejdź do domu!
                agents.push(agent);
                residents[key] = (residents[key] || 0) + 1;
            }
        }
    });
}

function assignDailyGoals() {
    updateBuildings();
    handleImmigration();

    let availableWork = [];
    buildings[4].filter(b => isPowered[b.y][b.x]).forEach(b => {
        for (let i = 0; i < 3; i++) availableWork.push(b);
    });

    let availableShop = [];
    buildings[3].filter(b => isPowered[b.y][b.x]).forEach(b => {
        for (let i = 0; i < 2; i++) availableShop.push(b);
    });

    availableWork.sort(() => 0.5 - Math.random());
    availableShop.sort(() => 0.5 - Math.random());

    let shuffledAgents = [...agents].sort(() => 0.5 - Math.random());

    shuffledAgents.forEach(a => {
        a.work = availableWork.length > 0 ? availableWork.pop() : null;
        a.shop = availableShop.length > 0 ? availableShop.pop() : null;
    });
}

function updateAgentPath(a) {
    if (a.isImmigrating) return; // Nie przeszkadzaj imigrantom w drodze do nowego domu!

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

                if (a.path.length === 0 && a.isImmigrating) {
                    a.isImmigrating = false; // Witamy w mieście!
                    updateAgentPath(a); // Aktualizujemy ścieżkę według pory dnia
                }
            } else {
                a.x += (dx / dist) * speed;
                a.y += (dy / dist) * speed;
            }
        }
    });
}
