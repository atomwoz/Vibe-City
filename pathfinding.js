// Wyszukiwanie ścieżki (BFS tylko po drogach)
function findPath(startX, startY, endX, endY) {
    const queue = [{ x: startX, y: startY, path: [] }];
    const visited = new Set();
    visited.add(`${startX},${startY}`);

    const dirs = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

    while (queue.length > 0) {
        const curr = queue.shift();

        // Jeśli jesteśmy obok celu
        if (Math.abs(curr.x - endX) + Math.abs(curr.y - endY) === 1 || (curr.x === endX && curr.y === endY)) {
            return curr.path;
        }

        for (let d of dirs) {
            const nx = curr.x + d.x;
            const ny = curr.y + d.y;
            const key = `${nx},${ny}`;

            if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && !visited.has(key)) {
                // Można wejść tylko na drogę (lub cel, ale to obsłużone wyżej)
                if (grid[ny][nx] === 1) {
                    visited.add(key);
                    queue.push({ x: nx, y: ny, path: [...curr.path, { x: nx, y: ny }] });
                }
            }
        }
    }
    return []; // Brak ścieżki
}

function updatePowerNetwork() {
    isPowered = Array(ROWS).fill().map(() => Array(COLS).fill(false));
    const powerPlants = buildings[6] || [];

    // Obliczamy pulę mocy
    let availablePower = powerPlants.length * POWER_SUPPLY;

    if (powerPlants.length > 0) {
        let queue = [];
        powerPlants.forEach(p => {
            isPowered[p.y][p.x] = true;
            queue.push({ x: p.x, y: p.y });
        });

        const dirs = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

        while (queue.length > 0 && availablePower > 0) {
            const curr = queue.shift();

            for (let d of dirs) {
                const nx = curr.x + d.x;
                const ny = curr.y + d.y;

                if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && !isPowered[ny][nx]) {
                    const type = grid[ny][nx];

                    if (type === 1 || type === 6) { // Drogi nie pobierają potęgi, po prostu przesyłają dalej prąd
                        isPowered[ny][nx] = true;
                        queue.push({ x: nx, y: ny });
                    } else if (type >= 2 && type <= 4) {
                        let cost = 0;
                        if (type === 2) cost = POWER_RES;
                        if (type === 3) cost = POWER_COM;
                        if (type === 4) cost = POWER_IND;

                        if (availablePower >= cost) {
                            availablePower -= cost;
                            isPowered[ny][nx] = true;
                            // domy, comy i indy nie przesyłają prądu dalej po zasileniu, tylko zabierają (end nodes)
                        } // W przeciwnym razie nie zostaje oznaczony jako zasilony
                    }
                }
            }
        }
    }

    // Eksmituj wszystkich z domów, które straciły prąd
    agents = agents.filter(a => isPowered[a.home.y][a.home.x]);

    // Zresetuj pracę i sklepy agentom, jeśli ich cel stracił prąd
    agents.forEach(a => {
        if (a.work && !isPowered[a.work.y][a.work.x]) {
            a.work = null;
            if (timePhase === 1) updateAgentPath(a);
        }
        if (a.shop && !isPowered[a.shop.y][a.shop.x]) {
            a.shop = null;
            if (timePhase === 2) updateAgentPath(a);
        }
    });

    // Przelicz aktualny balans dzienny po zmianach na mapie
    calculateDailyBalance();
}
