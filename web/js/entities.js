import { dataPreLoader } from './dataPreLoader.js';
import { Sprite } from './sprite.js';
import { Vector2D } from './vector2d.js';

/**
 * Ship movement thrust vectors.
 * Ported from game.ShipMovement.
 */
const SPEED = 0.2;
export const ShipMovement = {
  UP: new Vector2D(0, -SPEED),
  DOWN: new Vector2D(0, SPEED),
  LEFT: new Vector2D(-SPEED, 0),
  RIGHT: new Vector2D(SPEED, 0),
};

/**
 * Destination indicator wedge drawn above a passenger's target platform.
 * Ported from game.inactor.Arrow.
 */
export class Arrow {
  constructor(color) {
    this.color = color;
    this.position = { x: 0, y: 0 };
    this.size = { width: 50, height: 50 };
  }

  setPosition(x, y) {
    this.position.x = x;
    this.position.y = y;
  }

  paint(ctx) {
    // Java AWT fillArc(x - w/2, y - h, w, h, 110, -40):
    // Oval center is (x, y - h/2), radius = w/2 = 25.
    // AWT 110° -> 70° (CCW from 3 o'clock) maps to Canvas -110° -> -70° (CW).
    const cx = this.position.x;
    const cy = this.position.y - this.size.height / 2;
    const r = this.size.width / 2;
    const startRad = (-110 * Math.PI) / 180;
    const endRad = (-70 * Math.PI) / 180;

    ctx.save();
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startRad, endRad, false);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Represents a player (ship owner, score, credits, color, arrow).
 * Ported from game.Player.
 */
export class Player {
  constructor(name = 'UnnamedPlayer', color = '#ff0000') {
    this.name = name;
    this.credits = 0;
    this.score = 0;
    this.color = color;
    this.arrow = new Arrow(color);
    this.vessel = null;
  }

  setShip(ship) {
    this.vessel = ship;
  }

  getShip() {
    return this.vessel;
  }

  setCredits(credits) {
    this.credits = credits;
  }

  getCredits() {
    return this.credits;
  }

  addCredits(credits) {
    this.credits += credits;
  }

  getArrow() {
    return this.arrow;
  }

  getScore() {
    return this.score;
  }

  setScore(score) {
    this.score = score;
  }

  addScore(score) {
    this.score += score;
  }

  getName() {
    return this.name;
  }

  getColor() {
    return this.color;
  }
}

/**
 * Player-controlled space taxi ship.
 * Ported from game.actor.Ship.
 */
export class Ship extends Sprite {
  static MAX_ENERGY = 100;

  constructor(player, position = { x: 0, y: 0 }) {
    super('default', [dataPreLoader.getImage('ship' + player.getName())], 1);
    this.setPosition(position);

    this.addState('thrust', [
      dataPreLoader.getImage('ship_thrust' + player.getName()),
    ]);

    this.energy = Ship.MAX_ENERGY;
    this.credits = 0;
    this.landed = false;
    this.owner = player;
    this.passenger = null;
    this.shielded = false;
    this.shieldDropoffCounter = 0;

    const first = this.frames[0];
    this.shieldRadius = first
      ? Math.trunc(Math.max(first.width, first.height) / 2)
      : 7;

    this.setVisible(true);
  }

  setEnergy(energy) {
    this.energy = energy;
  }

  addEnergy(delta) {
    this.energy += delta;
  }

  getEnergy() {
    return this.energy;
  }

  setShielded(shielded) {
    this.shielded = shielded;
    this.shieldDropoffCounter = 50;
  }

  isShielded() {
    return this.shielded;
  }

  land() {
    this.setMotionVector(new Vector2D(0, 0));
    this.landed = true;
  }

  liftOff() {
    this.setMotionVector(new Vector2D(0, -2));
    const pos = this.getPosition();
    this.setPosition(pos.x, pos.y - 3);
    this.landed = false;
  }

  hasLanded() {
    return this.landed;
  }

  pickUpPassenger(p) {
    this.passenger = p;
  }

  dropOffPassenger() {
    this.passenger = null;
  }

  hasPassenger() {
    return this.passenger !== null;
  }

  getPassenger() {
    return this.passenger;
  }

  getOwner() {
    return this.owner;
  }

  getRadius() {
    return this.shieldRadius;
  }

  tickVisuals() {
    this.rotateTo(this.motionVector.x * 8);
    if (this.shielded) {
      if (this.shieldDropoffCounter > 0) {
        this.shieldDropoffCounter -= 1;
      } else {
        this.setShielded(false);
      }
    }
  }

  paint(ctx) {
    this.rotateTo(this.motionVector.x * 8);
    super.paint(ctx);

    if (this.shielded && this.shieldDropoffCounter > 0) {
      const center = this.getCenterPoint();
      const radius = this.shieldRadius + 2;
      ctx.save();
      ctx.strokeStyle = this.owner.getColor();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/**
 * Passenger waiting on a source platform to be transported to a destination.
 * Ported from game.actor.Passenger.
 */
export class Passenger extends Sprite {
  constructor(source, destination) {
    super(
      'DEFAULT',
      [
        dataPreLoader.getImage('manWalk1'),
        dataPreLoader.getImage('manWalk2'),
        dataPreLoader.getImage('manWalk3'),
        dataPreLoader.getImage('manWalk4'),
        dataPreLoader.getImage('manWalk5'),
        dataPreLoader.getImage('manWalk6'),
      ],
      1
    );
    this.setPosition(-10, -10);

    this.source = source;
    this.destination = destination;
    this.walkingRight = true;

    const pfBounds = source.getBounds();
    const myBounds = this.getBounds();

    this.rightX = pfBounds.width + pfBounds.x - myBounds.width;
    this.leftX = pfBounds.x;

    const x = pfBounds.x + Math.floor(Math.random() * (this.rightX - this.leftX));
    // Matches Java: pfBounds.y + bounds.y where initial position was (-10, -10)
    const y = pfBounds.y + myBounds.y;

    this.setPosition(x, y);
  }

  getSource() {
    return this.source;
  }

  getDestination() {
    return this.destination;
  }

  update() {
    if (!this.visible) return;

    this.advanceFrame();

    const pos = this.getPosition();
    if (pos.x >= this.rightX && this.walkingRight) {
      this.walkingRight = false;
      this.flip();
    } else if (pos.x <= this.leftX && !this.walkingRight) {
      this.walkingRight = true;
      this.flip();
    }

    pos.x += this.walkingRight ? 1 : -1;
    this.setPosition(pos);
  }
}

/**
 * Static world geometry with rectangular vertices for collision detection.
 * Ported from game.inactor.Inactor.
 */
export class Inactor extends Sprite {
  constructor(initialStateKey, spriteFrames, priority, position) {
    super(initialStateKey, spriteFrames, priority);
    this.setPosition(position);
  }

  getVertices() {
    const p = this.position;
    const b = this.bounds;
    return [
      { x: p.x, y: p.y },
      { x: p.x + b.width - 1, y: p.y },
      { x: p.x + b.width - 1, y: p.y + b.height - 1 },
      { x: p.x, y: p.y + b.height - 1 },
    ];
  }
}

/**
 * Landing platform with base structure, optional passenger, and destination arrow.
 * Ported from game.inactor.Platform.
 */
export class Platform extends Inactor {
  constructor(position, image = dataPreLoader.getImage('platform')) {
    super('default', [image], 0, position);
    this.arrow = null;
    this.showingArrow = false;
    this.passenger = null;
    this.destinationFlag = false;
    this.baseImage = dataPreLoader.getImage('platform_base');
    this.setVisible(true);
  }

  setBaseImage(img) {
    this.baseImage = img;
  }

  showArrow(arrow, show = true) {
    this.arrow = arrow;
    this.showingArrow = show;
    const x = this.position.x + Math.trunc(this.bounds.width / 2);
    const y = this.position.y - 5;
    arrow.setPosition(x, y);
  }

  hideArrow() {
    this.arrow = null;
    this.showingArrow = false;
  }

  setDestination(dest) {
    this.destinationFlag = dest;
  }

  isDestination() {
    return this.destinationFlag;
  }

  isInhabited() {
    return this.passenger !== null;
  }

  setPassenger(pass) {
    this.passenger = pass;
  }

  getPassenger() {
    return this.passenger;
  }

  paint(ctx) {
    super.paint(ctx);

    if (this.baseImage) {
      const baseX =
        this.bounds.x +
        Math.trunc(this.bounds.width / 2) -
        Math.trunc(this.baseImage.width / 2);
      const baseY = this.bounds.y - this.baseImage.height;
      ctx.drawImage(this.baseImage, baseX, baseY);
    }

    if (this.showingArrow && this.arrow) {
      this.arrow.paint(ctx);
    }
  }
}

/**
 * Refuel platform that restores ship energy in exchange for credits.
 * Ported from game.inactor.RefuelPlatform.
 */
export class RefuelPlatform extends Platform {
  static FUEL_INCREMENT = 1;
  static FUEL_COST = 1;

  constructor(position) {
    super(position, dataPreLoader.getImage('refuel_platform'));
    this.setBaseImage(dataPreLoader.getImage('refuel_base'));
  }

  refuel(ship) {
    if (!ship.hasLanded()) return false;

    const player = ship.getOwner();
    if (player.getCredits() > RefuelPlatform.FUEL_COST) {
      if (ship.getEnergy() < Ship.MAX_ENERGY - RefuelPlatform.FUEL_INCREMENT) {
        player.addCredits(
          -RefuelPlatform.FUEL_COST * RefuelPlatform.FUEL_INCREMENT
        );
        ship.addEnergy(RefuelPlatform.FUEL_INCREMENT);
      } else {
        player.addCredits(
          -RefuelPlatform.FUEL_COST * (Ship.MAX_ENERGY - ship.getEnergy())
        );
        ship.setEnergy(Ship.MAX_ENERGY);
      }
      return ship.getEnergy() !== Ship.MAX_ENERGY;
    }

    return false;
  }

  showArrow() {}
  hideArrow() {}
}
