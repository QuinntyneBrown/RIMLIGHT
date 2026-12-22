// Shared scene, shader, texture and geometry utilities. See issues 042.

// Smooth a scalar target with exponential decay while carrying velocity and acceleration between frames and clearing both on a snap.
class DampedSpring {
  x = 0;
  v = 0;
  a = 0;
  set(position) {
    this.x = position;
    this.v = this.a = 0;
  }
  to(target, speed, delta) {
    const decay = Math.exp(-speed * delta);
    const offset = this.x - target;
    const linearCoefficient = this.v + speed * offset;
    const quadraticCoefficient = (this.a + 2 * speed * this.v + speed * speed * offset) / 2;
    const polynomial = offset + (linearCoefficient + quadraticCoefficient * delta) * delta;
    const derivative = linearCoefficient + 2 * quadraticCoefficient * delta;
    this.x = target + polynomial * decay;
    this.v = (derivative - speed * polynomial) * decay;
    this.a = (2 * quadraticCoefficient - 2 * speed * derivative + speed * speed * polynomial) * decay;
    return this.x;
  }
}
const defaultCameraPose = () => ({
  x: 0,
  y: 4,
  z: 13,
  yaw: Math.PI,
  pitch: -.15,
  roll: 0,
  fov: 40
});

export { DampedSpring, defaultCameraPose }
