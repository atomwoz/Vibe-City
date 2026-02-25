// Konfiguracja
const TILE_SIZE = 40;
let COLS = 0;
let ROWS = 0;

// Typy kafelków: 0: Pusty, 1: Droga, 2: Res, 3: Com, 4: Ind
let grid = [];
let currentTool = 1;

// Cykl czasu
// 0: Noc, 1: Dzień, 2: Wieczór
let timePhase = 1;
let timeTicks = 0;
const PHASE_DURATION = 1200; // Ilość klatek na fazę

// Agenci i budynki
let agents = [];
let buildings = { 2: [], 3: [], 4: [] }; // R, C, I

// Referencje UI
let canvas, ctx, infoDisplay;
