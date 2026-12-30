import { Vector2D } from './vector2d.js';

/**
 * Base sprite supporting animation frames, named states, rotation, horizontal
 * flip, bounding box, and motion vector.
 * Ported from game.graphics.Sprite & game.GameObject.
 */
export class Sprite {
  constructor(initialStateKey, spriteFrames, priority = 0) {
    this.states = new Map();
    this.currentFrameIndex = 0;
    this.currentStateKey = '';
    this.frames = [];
    this.priority = priority;
    this.rotation = 0;
    this.flipped = false;
    this.visible = false;
    this.position = { x: 0, y: 0 };
    this.motionVector = new Vector2D(0, 0);

    this.addState(initialStateKey, spriteFrames);
    this.setState(initialStateKey);

    const first = this.frames[0];
    this.bounds = {
      x: 0,
      y: 0,
      width: first ? first.width : 0,
      height: first ? first.height : 0,
    };
  }

  setVisible(visible) {
    this.visible = Boolean(visible);
  }

  isVisible() {
    return this.visible;
  }

  getAngle() {
    return this.rotation;
  }

  rotate(degrees) {
    this.rotation += degrees;
  }

  rotateTo(degrees) {
    this.rotation = degrees;
  }

  setPosition(xOrPoint, y) {
    if (typeof xOrPoint === 'object' && xOrPoint !== null) {
      this.position.x = xOrPoint.x;
      this.position.y = xOrPoint.y;
    } else {
      this.position.x = xOrPoint;
      this.position.y = y;
    }
    this.bounds.x = this.position.x;
    this.bounds.y = this.position.y;
  }

  getPosition() {
    return { x: this.position.x, y: this.position.y };
  }

  flip() {
    this.motionVector = this.motionVector.multiply(new Vector2D(1, -1));
    this.flipped = !this.flipped;
  }

  setMotionVector(v) {
    this.motionVector = v;
  }

  getMotionVector() {
    return new Vector2D(this.motionVector);
  }

  addState(stateKey, spriteFrames) {
    this.states.set(stateKey, spriteFrames);
  }

  setState(stateKey) {
    if (this.currentStateKey === stateKey) return;
    const framesTemp = this.states.get(stateKey);
    if (!framesTemp) {
      throw new Error(`No such sprite state: ${stateKey}`);
    }
    this.currentFrameIndex = 0;
    this.frames = framesTemp;
    this.currentStateKey = stateKey;
  }

  getBounds() {
    return { ...this.bounds };
  }

  getCenterPoint() {
    return {
      x: this.position.x + Math.trunc(this.bounds.width / 2),
      y: this.position.y + Math.trunc(this.bounds.height / 2),
    };
  }

  advanceFrame() {
    if (this.frames.length <= 1) return;
    this.currentFrameIndex = (this.currentFrameIndex + 1) % this.frames.length;
  }

  paint(ctx) {
    if (!this.visible) return;
    const img = this.frames[this.currentFrameIndex];
    if (!img) return;

    const w = img.width;
    const h = img.height;

    if (this.rotation === 0 && !this.flipped) {
      ctx.drawImage(img, this.position.x, this.position.y);
    } else {
      ctx.save();
      ctx.translate(this.position.x + w / 2, this.position.y + h / 2);
      if (this.rotation !== 0) {
        ctx.rotate((this.rotation * Math.PI) / 180);
      }
      if (this.flipped) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(img, -w / 2, -h / 2);
      ctx.restore();
    }
  }
}

export function rectsIntersect(a, b) {
  return (
    a.width > 0 &&
    a.height > 0 &&
    b.width > 0 &&
    b.height > 0 &&
    b.x + b.width > a.x &&
    b.y + b.height > a.y &&
    a.x + a.width > b.x &&
    a.y + a.height > b.y
  );
}

export function pointDistance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
