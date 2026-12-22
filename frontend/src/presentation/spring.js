// Shared scene, shader, texture and geometry utilities. See issues 042.

class DampedSpring {
  x = 0;
  v = 0;
  a = 0;
  set(position) {
    this.x = position;
    this.v = this.a = 0;
  }
  to(target, speed, delta) {
    const value4 = Math.exp(-speed * delta);
    const value5 = this.x - target;
    const value6 = this.v + speed * value5;
    const ratio = (this.a + 2 * speed * this.v + speed * speed * value5) / 2;
    const value7 = value5 + (value6 + ratio * delta) * delta;
    const value8 = value6 + 2 * ratio * delta;
    this.x = target + value7 * value4;
    this.v = (value8 - speed * value7) * value4;
    this.a = (2 * ratio - 2 * speed * value8 + speed * speed * value7) * value4;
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
