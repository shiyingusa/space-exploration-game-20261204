// The survey ship: Newtonian-ish flight with drag-free drift, thrust,
// rotation, fuel burn and hull damage on hard impacts with asteroids.
import { SHIP } from './config.js';

export class Ship {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 470;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.fuel = SHIP.startFuel;
    this.hull = SHIP.startHull;
    this.oxygen = SHIP.startOxygen;
    this.ore = 0;
    this.data = 0;
    this.thrusting = false;
    this.target = null; // {x, y, label} autopilot target, or null
    this.alive = true;
  }

  steerToward(tx, ty) {
    const want = Math.atan2(ty - this.y, tx - this.x);
    let diff = want - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  update(dt, input, world) {
    if (!this.alive) return;
    const turn = SHIP.turn * dt;
    let thrust = false;
    if (input.held('ArrowLeft', 'a')) this.angle -= turn;
    if (input.held('ArrowRight', 'd')) this.angle += turn;
    if (input.held('ArrowUp', 'w')) thrust = true;
    if (this.target) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const dist = Math.hypot(dx, dy);
      const diff = this.steerToward(this.target.x, this.target.y);
      if (Math.abs(diff) > 0.12) {
        this.angle += Math.sign(diff) * Math.min(turn, Math.abs(diff));
      } else if (dist > 40) {
        // Ease off as we close: cruise speed scales with distance, so the
        // ship settles beside a moving planet instead of overshooting it.
        const closing = dist > 0 ? (this.vx * dx + this.vy * dy) / dist : 0;
        const want = Math.min(SHIP.maxSpeed, dist * 1.1);
        if (closing < want) thrust = true;
        else {
          this.vx *= 0.97;
          this.vy *= 0.97;
        }
      }
      if (dist < 40 && !this.target.planet) this.target = null;
    }
    if (input.held('ArrowDown', 's')) {
      this.vx *= SHIP.brake;
      this.vy *= SHIP.brake;
    }
    if (thrust && this.fuel > 0) {
      this.vx += Math.cos(this.angle) * SHIP.thrust * dt;
      this.vy += Math.sin(this.angle) * SHIP.thrust * dt;
      this.fuel = Math.max(0, this.fuel - SHIP.fuelPerSecond * dt);
      this.thrusting = true;
    } else {
      this.thrusting = false;
    }
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > SHIP.maxSpeed) {
      this.vx = (this.vx / speed) * SHIP.maxSpeed;
      this.vy = (this.vy / speed) * SHIP.maxSpeed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.oxygen = Math.max(0, this.oxygen - SHIP.oxygenPerSecond * dt);
    // Bounce softly off the system's edge.
    const d = Math.hypot(this.x, this.y);
    if (d > 2550) {
      this.x *= 2550 / d;
      this.y *= 2550 / d;
      this.vx *= -0.4;
      this.vy *= -0.4;
    }
    // Asteroid impacts hurt.
    for (const a of world.asteroids) {
      if (a.mined) continue;
      const dd = Math.hypot(a.x - this.x, a.y - this.y);
      if (dd < a.radius + SHIP.radius) {
        const sp = Math.hypot(this.vx, this.vy);
        this.hull = Math.max(0, this.hull - Math.max(2, sp * 0.06));
        const nx = (this.x - a.x) / (dd || 1);
        const ny = (this.y - a.y) / (dd || 1);
        this.vx = nx * 120;
        this.vy = ny * 120;
        this.x = a.x + nx * (a.radius + SHIP.radius + 2);
        this.y = a.y + ny * (a.radius + SHIP.radius + 2);
      }
    }
    if (this.hull <= 0 || this.oxygen <= 0 || this.fuel <= 0) {
      // Fuel alone does not kill instantly: the ship drifts until oxygen runs
      // out, but a dead stick with no fuel is stranded — call it lost.
      if (this.fuel <= 0 && speed < 5) this.alive = false;
      if (this.hull <= 0 || this.oxygen <= 0) this.alive = false;
    }
  }
}
