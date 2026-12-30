/**
 * 2D Vector utility class, ported from utilities.Vector2D.
 */
export class Vector2D {
  constructor(x = 0, y = 0) {
    if (typeof x === 'object' && x !== null) {
      if (typeof y === 'object' && y !== null) {
        // Vector2D(to, from) => to - from
        this.x = x.x - y.x;
        this.y = x.y - y.y;
      } else {
        // Clone Vector2D
        this.x = x.x;
        this.y = x.y;
      }
    } else {
      this.x = x;
      this.y = y;
    }
  }

  add(v) {
    return new Vector2D(this.x + v.x, this.y + v.y);
  }

  subtract(v) {
    return new Vector2D(this.x - v.x, this.y - v.y);
  }

  multiply(scalarOrVec) {
    if (typeof scalarOrVec === 'number') {
      return new Vector2D(this.x * scalarOrVec, this.y * scalarOrVec);
    }
    return new Vector2D(this.x * scalarOrVec.x, this.y * scalarOrVec.y);
  }

  mirror(normal) {
    const dotV = this.dot(normal);
    return new Vector2D(
      this.x - 2 * dotV * normal.x,
      this.y - 2 * dotV * normal.y
    );
  }

  project(v) {
    const len = v.getLength();
    return this.multiply(this.dot(v) / (len * len));
  }

  negate() {
    return new Vector2D(-this.x, -this.y);
  }

  dot(v) {
    return this.x * v.x + this.y * v.y;
  }

  norm() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  getLength() {
    return this.norm();
  }

  toLength(length) {
    const vectorLength = this.norm();
    return vectorLength === 0 ? this : this.multiply(length / vectorLength);
  }

  rotate(radians) {
    return new Vector2D(
      Math.cos(radians) * this.x - Math.sin(radians) * this.y,
      Math.sin(radians) * this.x + Math.cos(radians) * this.y
    );
  }

  getAngle() {
    return Math.atan2(this.y, this.x);
  }

  clone() {
    return new Vector2D(this.x, this.y);
  }
}
