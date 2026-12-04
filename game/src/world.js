// The unmapped star system of Starlight Survey: a star, six planets worth
// reaching, three anomalies, an asteroid belt and the home waystation.
// Generation is seeded, so the same system greets every player.
import { makeRng, range, pick } from './rng.js';
import { SYSTEM } from './config.js';

const PLANET_TYPES = [
  { kind: 'rocky', color: '#b08968', names: ['Ferrum', 'Cinder', 'Basalt'] },
  { kind: 'desert', color: '#d9a441', names: ['Dune', 'Sirocco', 'Ember'] },
  { kind: 'ocean', color: '#3f8fbf', names: ['Pelagia', 'Tide', 'Nerida'] },
  { kind: 'ice', color: '#bfe3ea', names: ['Glacier', 'Frost', 'Halcyon'] },
  { kind: 'gas', color: '#d98a5f', names: ['Zephyr', 'Goliath', 'Aurelia'] },
  { kind: 'volcanic', color: '#c94f38', names: ['Magma', 'Pyre', 'Vulcan'] },
];

const ANOMALIES = [
  { kind: 'derelict', label: 'Derelict freighter', color: '#e8d27a' },
  { kind: 'signal', label: 'Ancient signal beacon', color: '#7ae8c9' },
  { kind: 'crystals', label: 'Crystal field', color: '#c98ae8' },
];

export function buildSystem(seed = SYSTEM.seed) {
  const rng = makeRng(seed);
  const planets = PLANET_TYPES.map((t, i) => {
    const orbit = 520 + i * 330 + range(rng, -40, 40);
    return {
      id: i,
      name: pick(rng, t.names),
      kind: t.kind,
      color: t.color,
      orbit,
      radius: t.kind === 'gas' ? range(rng, 52, 64) : range(rng, 26, 44),
      angle: range(rng, 0, Math.PI * 2),
      speed: (0.05 + rng() * 0.05) * (i % 2 === 0 ? 1 : -1) * (700 / orbit),
      scanned: false,
      samples: 3,
      samplesTaken: 0,
      ore: Math.floor(range(rng, 20, 60)),
      data: Math.floor(range(rng, 15, 40)),
    };
  });
  const anomalies = ANOMALIES.map((a, i) => {
    const ang = range(rng, 0, Math.PI * 2);
    const r = range(rng, 700, 2300);
    return {
      id: i,
      ...a,
      x: Math.cos(ang) * r,
      y: Math.sin(ang) * r,
      scanned: false,
      data: Math.floor(range(rng, 25, 50)),
    };
  });
  const asteroids = [];
  for (let i = 0; i < SYSTEM.asteroidCount; i++) {
    const ang = range(rng, 0, Math.PI * 2);
    const r = range(rng, 1380, 1720);
    asteroids.push({
      id: i,
      x: Math.cos(ang) * r,
      y: Math.sin(ang) * r,
      radius: range(rng, 8, 16),
      ore: Math.floor(range(rng, 8, 20)),
      mined: false,
    });
  }
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({
      x: range(rng, -2600, 2600),
      y: range(rng, -2600, 2600),
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
    });
  }
  return {
    name: "Kepler's Wake",
    star: { x: 0, y: 0, radius: 110 },
    station: { name: 'Waystation Kestrel', orbit: SYSTEM.stationOrbit, angle: 0.6, radius: 22 },
    planets,
    anomalies,
    asteroids,
    stars,
  };
}

export function planetPos(p, time) {
  const a = p.angle + p.speed * time;
  return { x: Math.cos(a) * p.orbit, y: Math.sin(a) * p.orbit };
}

export function stationPos(system, time) {
  const a = system.station.angle + 0.02 * time;
  return { x: Math.cos(a) * system.station.orbit, y: Math.sin(a) * system.station.orbit };
}

export function chartPercent(system) {
  const total = system.planets.length + system.anomalies.length;
  const done =
    system.planets.filter((p) => p.scanned).length +
    system.anomalies.filter((a) => a.scanned).length;
  return Math.round((done / total) * 100);
}

export function reachableList(system, time) {
  return system.planets.map((p) => {
    const pos = planetPos(p, time);
    return { name: p.name, kind: p.kind, scanned: p.scanned, x: pos.x, y: pos.y };
  });
}
