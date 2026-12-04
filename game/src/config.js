// Starlight Survey — tuning constants. All values are game design, not code
// copied from anywhere: they set how the survey ship flies, scans and survives.
export const VIEW_W = 960; // play viewport width (right 320px is the HUD panel)
export const VIEW_H = 800;
export const WORLD_R = 2600; // radius of the star system, in world units

export const SHIP = {
  thrust: 260,
  turn: 3.4,
  brake: 0.92,
  maxSpeed: 320,
  radius: 13,
  fuelPerSecond: 1.6,
  startFuel: 100,
  startHull: 100,
  startOxygen: 100,
  oxygenPerSecond: 0.35,
};

export const SCAN = {
  range: 150,
  planetSeconds: 2.2,
  anomalySeconds: 3.0,
  asteroidSeconds: 1.2,
};

export const ROVER = {
  speed: 170,
  collectRange: 34,
};

export const SYSTEM = {
  seed: 20261204,
  planetCount: 6,
  anomalyCount: 3,
  asteroidCount: 26,
  stationOrbit: 420,
};

export const WIN = {
  // Chart is complete when every planet and every anomaly is scanned.
  chartForWin: 100,
};
