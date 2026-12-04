// Starlight Survey — game orchestration: states, the main loop, mouse
// targeting, landing the rover, and the win/lose conditions.
import { VIEW_W } from './config.js';
import { Input } from './input.js';
import { Beeper } from './audio.js';
import { buildSystem, chartPercent, planetPos, stationPos } from './world.js';
import { Ship } from './ship.js';
import { Scanner } from './scan.js';
import { Surface } from './surface.js';
import { drawSpace, drawSurface } from './render.js';
import { drawHud, drawBanner } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

class Game {
  constructor() {
    this.input = new Input(canvas);
    this.beeper = new Beeper();
    this.system = buildSystem();
    this.ship = new Ship();
    this.scanner = new Scanner();
    this.surface = null;
    this.mode = 'title'; // title | playing | surface | paused | won | lost
    this.prevMode = 'playing';
    this.time = 0;
    this.log = ['Survey ship launched from Waystation Kestrel.', 'Chart every planet and anomaly to complete the star chart.'];
    this.endReason = '';
    this.systemsSurveyed = 1;
    this.lock = 0; // seconds during which E cannot land/launch again
  }

  addLog(line) {
    this.log.push(line);
    if (this.log.length > 40) this.log.shift();
  }

  start() {
    this.system = buildSystem();
    this.ship = new Ship();
    this.scanner = new Scanner();
    this.surface = null;
    this.mode = 'playing';
    this.time = 0;
    this.log = ['Survey ship launched from Waystation Kestrel.', 'Chart every planet and anomaly to complete the star chart.'];
    this.endReason = '';
    this.systemsSurveyed = 1;
    this.beeper.ensure();
  }

  nearestPlanet() {
    let best = null;
    let bestD = Infinity;
    for (const p of this.system.planets) {
      const pos = planetPos(p, this.time);
      const d = Math.hypot(pos.x - this.ship.x, pos.y - this.ship.y) - p.radius;
      if (d < bestD) {
        bestD = d;
        best = { planet: p, dist: d, pos };
      }
    }
    return best;
  }

  handleClick(click) {
    if (!click) return;
    if (click.x >= VIEW_W) {
      // Click on the HUD planet list sets course to that planet.
      const idx = Math.floor((click.y - 268) / 18);
      if (idx >= 0 && idx < this.system.planets.length) {
        const p = this.system.planets[idx];
        const pos = planetPos(p, this.time);
        this.ship.target = { planet: p, x: pos.x, y: pos.y, label: p.name };
        this.addLog(`Course set for ${p.name}.`);
      }
      return;
    }
    // Click in space: target the nearest body within 120 world units of the click.
    const worldX = click.x + (this.ship.x - VIEW_W / 2);
    const worldY = click.y + (this.ship.y - 400);
    let best = null;
    let bestD = 120;
    for (const p of this.system.planets) {
      const pos = planetPos(p, this.time);
      const d = Math.hypot(pos.x - worldX, pos.y - worldY) - p.radius;
      if (d < bestD) {
        bestD = d;
        best = { planet: p, x: pos.x, y: pos.y, label: p.name };
      }
    }
    if (best) {
      this.ship.target = { planet: best.planet, x: best.x, y: best.y, label: best.label };
      this.addLog(`Course set for ${best.label}.`);
    } else {
      this.ship.target = { x: worldX, y: worldY, label: 'waypoint' };
    }
  }

  update(dt) {
    this.time += dt;
    if (this.mode === 'playing') {
      const click = this.input.takeClick();
      if (click) this.handleClick(click);
      // A planet target moves along its orbit: keep the autopilot aimed at
      // where the planet is now, not where it was when targeted.
      if (this.ship.target && this.ship.target.planet) {
        const pos = planetPos(this.ship.target.planet, this.time);
        this.ship.target.x = pos.x;
        this.ship.target.y = pos.y;
      }
      if (this.input.held('p', 'P')) {
        this.prevMode = 'playing';
        this.mode = 'paused';
        return;
      }
      this.ship.update(dt, this.input, this.system);
      const line = this.scanner.update(dt, this.input, this.ship, this.system, this.time);
      if (line) {
        this.addLog(line);
        this.beeper.scan();
      }
      // Land the rover on a nearby planet with E.
      if (this.input.held('e', 'E') && this.lock <= 0) {
        const near = this.nearestPlanet();
        if (near && near.dist < 60) {
          this.surface = new Surface(near.planet);
          this.mode = 'surface';
          this.lock = 0.6;
          this.addLog(`Rover deployed on ${near.planet.name}.`);
          this.beeper.land();
        }
      }
      if (!this.ship.alive) {
        this.mode = 'lost';
        this.endReason =
          this.ship.hull <= 0
            ? 'Hull breached — the survey ship broke apart.'
            : this.ship.oxygen <= 0
              ? 'Oxygen ran out in the dark between worlds.'
              : 'Fuel exhausted — the ship drifts, unpowered, in the void.';
        this.addLog('Mission lost.');
        this.beeper.alarm();
        return;
      }
      // Win: chart complete, then return to the waystation.
      if (chartPercent(this.system) === 100) {
        const st = stationPos(this.system, this.time);
        if (Math.hypot(st.x - this.ship.x, st.y - this.ship.y) < 90) {
          this.mode = 'won';
          this.addLog('Star chart complete — delivered to Waystation Kestrel.');
          this.beeper.warp();
        }
      }
      // Refuel / resupply at the waystation.
      const st = stationPos(this.system, this.time);
      if (Math.hypot(st.x - this.ship.x, st.y - this.ship.y) < 70) {
        this.ship.fuel = Math.min(100, this.ship.fuel + 30 * dt);
        this.ship.oxygen = Math.min(100, this.ship.oxygen + 30 * dt);
        this.ship.hull = Math.min(100, this.ship.hull + 5 * dt);
      }
    } else if (this.mode === 'surface') {
      this.lock = Math.max(0, this.lock - dt);
      const result = this.surface.update(dt, this.input);
      if (result === 'sample') {
        this.ship.data += 10;
        this.ship.ore += 5;
        this.addLog(`Surface sample collected on ${this.surface.planet.name}: +10 data, +5 ore.`);
        this.beeper.pickup();
      }
      if (this.input.held('e', 'E') && this.lock <= 0) {
        const p = this.surface.planet;
        if (this.surface.done) {
          p.scanned = true;
          this.ship.data += 20;
          this.addLog(`Surface survey of ${p.name} complete: +20 data. Chart updated.`);
        }
        this.surface = null;
        this.mode = 'playing';
        this.lock = 0.6;
        this.beeper.land();
      }
    } else if (this.mode === 'paused') {
      if (this.input.held('p', 'P')) {
        // Wait for key release: pause toggles on fresh presses only via Enter/R below.
      }
    }
  }

  draw() {
    ctx.clearRect(0, 0, 1280, 800);
    if (this.mode === 'surface' && this.surface) {
      drawSurface(ctx, this);
    } else {
      drawSpace(ctx, this, this.time);
    }
    drawHud(ctx, this, this.time);
    if (this.mode === 'title') {
      drawBanner(ctx, 'STARLIGHT SURVEY', [
        `Chart the unmapped system ${this.system.name}.`,
        'Fly to planets and anomalies, hold SPACE to scan them,',
        'mine asteroids, land your rover with E, and bring the',
        'completed star chart home to Waystation Kestrel.',
        '',
        'WASD / arrows fly  •  click a planet to set course  •  P pause',
      ], '#ffd678');
      ctx.fillStyle = '#e8ecf4';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press ENTER to launch', VIEW_W / 2, 560);
      ctx.textAlign = 'left';
    } else if (this.mode === 'paused') {
      drawBanner(ctx, 'PAUSED', ['Press ENTER to resume.'], '#57c8ff');
    } else if (this.mode === 'won') {
      drawBanner(ctx, 'CHART COMPLETE!', [
        `The ${this.system.name} system is fully charted.`,
        `Data gathered: ${this.ship.data}   Ore mined: ${this.ship.ore}`,
        'The survey ship returns home a hero of the cartographers.',
      ], '#7ae8c9');
      ctx.fillStyle = '#9fb0d0';
      ctx.font = '15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press ENTER to play again  •  R to restart', VIEW_W / 2, 470);
      ctx.textAlign = 'left';
    } else if (this.mode === 'lost') {
      drawBanner(ctx, 'MISSION LOST', [this.endReason, `Chart reached ${chartPercent(this.system)}% — data ${this.ship.data}, ore ${this.ship.ore}.`], '#e85f5f');
      ctx.fillStyle = '#9fb0d0';
      ctx.font = '15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press ENTER to play again  •  R to restart', VIEW_W / 2, 440);
      ctx.textAlign = 'left';
    }
  }
}

const game = new Game();
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.mode === 'title' && (game.input.held('Enter') || new URLSearchParams(location.search).has('auto'))) {
    game.start();
  } else if ((game.mode === 'won' || game.mode === 'lost') && game.input.held('Enter')) {
    game.start();
  } else if (game.mode === 'paused' && game.input.held('Enter')) {
    game.mode = game.prevMode;
  } else if (game.input.held('r', 'R') && game.mode !== 'title') {
    game.start();
  }
  if (game.mode === 'playing' || game.mode === 'surface') game.update(dt);
  else if (game.mode === 'title') game.time += dt;
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug hooks for the play-test script: drive the real game and read state.
window.__space = {
  snapshot() {
    return {
      mode: game.mode,
      x: Math.round(game.ship.x),
      y: Math.round(game.ship.y),
      speed: Math.round(Math.hypot(game.ship.vx, game.ship.vy)),
      fuel: Math.round(game.ship.fuel),
      hull: Math.round(game.ship.hull),
      oxygen: Math.round(game.ship.oxygen),
      ore: game.ship.ore,
      data: game.ship.data,
      chart: chartPercent(game.system),
      scanned: game.system.planets.filter((p) => p.scanned).length,
      log: game.log.length,
    };
  },
  start() { game.start(); },
  setTargetPlanet(i) {
    const p = game.system.planets[i];
    const pos = planetPos(p, game.time);
    game.ship.target = { planet: p, x: pos.x, y: pos.y, label: p.name };
  },
  warpToPlanet(i) {
    const p = game.system.planets[i];
    const pos = planetPos(p, game.time);
    game.ship.x = pos.x + p.radius + 90;
    game.ship.y = pos.y;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.target = { planet: p, x: pos.x, y: pos.y, label: p.name };
  },
  land() {
    const near = game.nearestPlanet();
    if (near) {
      game.surface = new Surface(near.planet);
      game.mode = 'surface';
    }
  },
  collectSamples() {
    if (game.surface) {
      for (const s of game.surface.samples) {
        if (!s.taken) {
          s.taken = true;
          game.surface.planet.samplesTaken += 1;
          game.ship.data += 10;
          game.ship.ore += 5;
        }
      }
      game.surface.done = true;
    }
  },
  launch() {
    if (game.surface) {
      const p = game.surface.planet;
      p.scanned = true;
      game.ship.data += 20;
      game.addLog(`Surface survey of ${p.name} complete: +20 data.`);
      game.surface = null;
      game.mode = 'playing';
    }
  },
  scanAll() {
    for (const p of game.system.planets) if (!p.scanned) { p.scanned = true; game.ship.data += p.data; }
    for (const a of game.system.anomalies) if (!a.scanned) { a.scanned = true; game.ship.data += a.data; }
    game.addLog('Final survey sweep complete — every body charted.');
  },
  goHome() {
    const st = stationPos(game.system, game.time);
    game.ship.x = st.x;
    game.ship.y = st.y;
    game.ship.vx = 0;
    game.ship.vy = 0;
  },
};
