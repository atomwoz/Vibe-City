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
