// Konfiguracja
const TILE_SIZE = 40;
let COLS = 0;
let ROWS = 0;

// Ekonomia i Limity
const START_MONEY = 30000;
const COST_ROAD = 100, COST_ZONE = 70, COST_POWER = 15000;
const UPKEEP_ROAD = 5, INCOME_RES = 1, INCOME_COM = 4, INCOME_IND = 15;
const POWER_RES = 1, POWER_COM = 3, POWER_IND = 10, POWER_SUPPLY = 100;

let money = START_MONEY;
let dailyBalance = 0;

// Typy kafelków: 0: Pusty, 1: Droga, 2: Res, 3: Com, 4: Ind, 5: Hwy, 6: Elektrownia
let grid = [];
let isPowered = []; // Tablica boolean określająca, czy kafelek ma prąd
let currentTool = 1;

// Cykl czasu
// 0: Noc, 1: Dzień, 2: Wieczór
let timePhase = 1;
let timeTicks = 0;
const PHASE_DURATION = 1200; // Ilość klatek na fazę
let timeSpeed = 1;

// Agenci i budynki
let agents = [];
let buildings = { 2: [], 3: [], 4: [], 6: [] }; // R, C, I, Elektrownia

// Referencje UI
let canvas, ctx, infoDisplay;
