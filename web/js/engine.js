import { audioPlayer } from './audioPlayer.js';
import {
  Passenger,
  Platform,
  Player,
  RefuelPlatform,
  Ship,
  ShipMovement,
} from './entities.js';
import { pointDistance, rectsIntersect } from './sprite.js';
import { Vector2D } from './vector2d.js';

export const SCREEN_WIDTH = 640;
export const SCREEN_HEIGHT = 480;
export const FIXED_STEP_MS = 1000 / 60;

/**
 * Core game simulation: ship physics, collisions, passenger spawning,
 * landing, pickups, dropoffs, and refueling.
 * Ported faithfully from game.Engine.
 */
export class Engine {
  constructor() {
    this.players = [];
    this.passengers = [];
    this.inactors = [];

    this.movesLeft = [false, false];
    this.movesRight = [false, false];
    this.movesUp = [false, false];
    this.movesDown = [false, false];

    this.isRunning = false;
    this.paused = false;
    this.elapsedMs = 0;
    this.lastPassengerSpawnTime = 0;
    this.gravity = new Vector2D(0, 0.075);
  }

  init() {
    this.players = [
      new Player('Player1', '#0000ff'),
      new Player('Player2', '#ff0000'),
    ];

    const ships = [
      new Ship(this.players[0], { x: 200, y: 100 }),
      new Ship(this.players[1], { x: 100, y: 300 }),
    ];

    this.players[0].setShip(ships[0]);
    this.players[1].setShip(ships[1]);

    this.movesLeft = [false, false];
    this.movesRight = [false, false];
    this.movesUp = [false, false];
    this.movesDown = [false, false];

    this.passengers = [];

    this.inactors = [
      new Platform({ x: 100, y: 100 }),
      new Platform({ x: 500, y: 400 }),
      new Platform({ x: 300, y: 300 }),
      new Platform({ x: 100, y: 450 }),
      new Platform({ x: 50, y: 320 }),
      new RefuelPlatform({ x: 200, y: 200 }),
    ];

    this.elapsedMs = 0;
    this.lastPassengerSpawnTime = 0;
    this.paused = false;
  }

  start() {
    if (this.players.length === 0) {
      this.init();
    }
    this.elapsedMs = 0;
    this.lastPassengerSpawnTime = 0;
    this.isRunning = true;
    this.paused = false;
  }

  stop() {
    this.isRunning = false;
    this.paused = false;
    this.releaseAllInputs();
  }

  togglePause() {
    if (!this.isRunning) return false;
    this.paused = !this.paused;
    if (this.paused) {
      this.releaseAllInputs();
    }
    return this.paused;
  }

  releaseAllInputs() {
    this.movesLeft = [false, false];
    this.movesRight = [false, false];
    this.movesUp = [false, false];
    this.movesDown = [false, false];
  }

  getPlayers() {
    return this.players;
  }

  p1Left(active) {
    this.movesLeft[0] = active;
  }
  p1Right(active) {
    this.movesRight[0] = active;
  }
  p1Up(active) {
    this.movesUp[0] = active;
  }
  p1Down(active) {
    this.movesDown[0] = active;
  }

  p2Left(active) {
    this.movesLeft[1] = active;
  }
  p2Right(active) {
    this.movesRight[1] = active;
  }
  p2Up(active) {
    this.movesUp[1] = active;
  }
  p2Down(active) {
    this.movesDown[1] = active;
  }

  /**
   * Advance the simulation by one 60Hz fixed tick.
   */
  step() {
    if (!this.isRunning || this.paused) return;

    this.elapsedMs += FIXED_STEP_MS;

    this.updateShipPositions();
    this.resolveCollisions();
    this.spawnPassenger();

    // Update animated visuals at the same 60Hz cadence as the original paint loop
    for (const passenger of this.passengers) {
      passenger.update();
    }
    for (const player of this.players) {
      player.getShip().tickVisuals();
    }
  }

  render(ctx) {
    for (const inactor of this.inactors) {
      inactor.paint(ctx);
    }

    for (const passenger of this.passengers) {
      passenger.paint(ctx);
    }

    for (const player of this.players) {
      player.getShip().paint(ctx);
    }
  }

  updateShipPositions() {
    for (let i = 0; i < this.players.length; i++) {
      const ship = this.players[i].getShip();
      let motion = ship.getMotionVector();

      if (this.movesLeft[i] && !ship.hasLanded()) {
        motion = motion.add(ShipMovement.LEFT);
      }
      if (this.movesRight[i] && !ship.hasLanded()) {
        motion = motion.add(ShipMovement.RIGHT);
      }
      if (this.movesDown[i] && !ship.hasLanded()) {
        motion = motion.add(ShipMovement.DOWN);
      }

      if (this.movesUp[i]) {
        motion = motion.add(ShipMovement.UP);
        if (ship.hasLanded()) {
          ship.liftOff();
        }
        ship.setState('thrust');
      } else {
        ship.setState('default');
      }

      // Apply gravity
      motion = motion.add(this.gravity);

      // Speed limit
      if (motion.getLength() > 10) {
        motion = motion.toLength(10);
      }

      ship.setMotionVector(motion);

      const pos = ship.getPosition();
      pos.x += Math.round(motion.x);
      pos.y += Math.round(motion.y);

      // Wrap around screen
      if (pos.x > SCREEN_WIDTH) pos.x = 0;
      if (pos.x < 0) pos.x = SCREEN_WIDTH;
      if (pos.y > SCREEN_HEIGHT) pos.y = 0;
      if (pos.y < 0) pos.y = SCREEN_HEIGHT;

      ship.setPosition(pos);
    }
  }

  spawnPassenger() {
    const secsSinceSpawn = Math.round(
      (this.elapsedMs - this.lastPassengerSpawnTime) / 1000
    );

    if (secsSinceSpawn >= 5 && this.passengers.length < this.players.length) {
      const source = this.getEmptyPlatform();
      if (!source) return;

      let destination = null;
      let attempts = 0;
      do {
        destination = this.getEmptyPlatform();
        attempts += 1;
      } while (destination === source && attempts < 50);

      if (!destination || destination === source) return;

      destination.setDestination(true);

      const passenger = new Passenger(source, destination);
      source.setPassenger(passenger);
      this.passengers.push(passenger);
      passenger.setVisible(true);

      this.lastPassengerSpawnTime = this.elapsedMs;

      const clipIdx = Math.floor(Math.random() * 3) + 1;
      audioPlayer.playEffect(`Taxi${clipIdx}`, false);
    }
  }

  getEmptyPlatform() {
    const candidates = this.inactors.filter(
      (pf) =>
        pf instanceof Platform &&
        !(pf instanceof RefuelPlatform) &&
        !pf.isInhabited() &&
        !pf.isDestination()
    );
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  land(ship, pf) {
    ship.land();
    const player = ship.getOwner();

    if (pf instanceof RefuelPlatform) {
      pf.refuel(ship);
    } else {
      if (pf.isInhabited() && !ship.hasPassenger()) {
        const p = pf.getPassenger();
        ship.pickUpPassenger(p);
        pf.setPassenger(null);
        p.setVisible(false);
        p.getDestination().showArrow(player.getArrow());
      }

      if (ship.hasPassenger() && ship.getPassenger().getDestination() === pf) {
        const p = ship.getPassenger();
        pf.setDestination(false);

        const idx = this.passengers.indexOf(p);
        if (idx !== -1) {
          this.passengers.splice(idx, 1);
        }

        ship.dropOffPassenger();
        this.lastPassengerSpawnTime = this.elapsedMs;
        pf.hideArrow();

        player.addScore(1);
        player.addCredits(100);
      }
    }
  }

  resolveCollisions() {
    for (let i = 0; i < this.players.length; i++) {
      const ship = this.players[i].getShip();
      const center = ship.getCenterPoint();

      // Ship-to-ship elastic collision
      for (let j = i + 1; j < this.players.length; j++) {
        const ship2 = this.players[j].getShip();
        if (ship.hasLanded() || ship2.hasLanded()) continue;

        const center2 = ship2.getCenterPoint();
        const distance = pointDistance(center, center2);

        if (distance <= ship.getRadius() + ship2.getRadius()) {
          const v1 = ship.getMotionVector();
          const v2 = ship2.getMotionVector();

          const n = new Vector2D(center, center2).toLength(1);
          const a1 = v1.dot(n);
          const a2 = v2.dot(n);

          let force = n.multiply(a1 - a2);
          if (force.getLength() < 1) {
            force = force.toLength(1);
          }

          ship.setMotionVector(v1.subtract(force));
          ship2.setMotionVector(v2.add(force));

          const dmg = Math.trunc(-force.getLength());
          ship.addEnergy(dmg);
          ship2.addEnergy(dmg);

          ship.setShielded(true);
          ship2.setShielded(true);

          audioPlayer.playEffect('shieldBump', false);
        }
      }

      // Ship-to-inactor collision
      for (const inactor of this.inactors) {
        if (!rectsIntersect(ship.getBounds(), inactor.getBounds())) {
          continue;
        }

        const vertices = inactor.getVertices();
        let closest = vertices[0];
        let normal = null;

        for (let k = 0; k < vertices.length; k++) {
          const p = vertices[k];
          const q = vertices[(k + 1) % vertices.length];

          const pq = new Vector2D(q, p);
          const pqLength = pq.getLength();
          const n = pq.toLength(1);
          const c = new Vector2D(center, p);
          const factor = n.dot(c);

          let test;
          if (factor < 0) {
            test = p;
          } else if (factor > pqLength) {
            test = q;
          } else {
            const px = n.multiply(factor);
            test = {
              x: p.x + Math.trunc(px.x),
              y: p.y + Math.trunc(px.y),
            };
          }

          if (pointDistance(test, center) <= pointDistance(closest, center)) {
            closest = test;
            normal = new Vector2D(n.y, n.x).negate();

            if (factor < 0 || factor > pqLength) {
              normal = new Vector2D(center, closest).toLength(1);
            }
          }
        }

        if (pointDistance(closest, center) <= ship.getRadius()) {
          let motion = ship.getMotionVector();
          const inactorP = inactor.getPosition();
          const inactorB = inactor.getBounds();

          if (
            motion.getLength() < 2 &&
            center.y < closest.y &&
            center.x > inactorP.x &&
            center.x < inactorB.width + inactorP.x
          ) {
            this.land(ship, inactor);
          }

          if (!ship.hasLanded()) {
            audioPlayer.playEffect('shieldBump', false);
            ship.addEnergy(Math.trunc(-motion.getLength()));

            if (normal) {
              motion = motion.mirror(normal);
              ship.setMotionVector(motion);
            }
            ship.setShielded(true);
          }
        }
      }
    }
  }
}
