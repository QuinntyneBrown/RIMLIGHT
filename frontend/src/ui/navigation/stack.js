// Route stack. See issues 017.

// Start at title and let go() push, back() pop only above the root, replace() swap the top and to() return to the last matching name or reset to title then menu.
class MenuRouteStack {
  stack = [{
    name: "title"
  }];
  subs = new Set();
  dir = 1;
  n = 0;
  get route() {
    return this.stack[this.stack.length - 1];
  }
  get depth() {
    return this.stack.length;
  }
  has(routeName) {
    return this.stack.some(entry => entry.name === routeName);
  }
  on(listener) {
    this.subs.add(listener);
    return () => {
      this.subs.delete(listener);
    };
  }
  change(direction) {
    this.dir = direction;
    this.n++;
    for (const item29 of [...this.subs]) {
      item29();
    }
  }
  go(route) {
    this.stack.push(route);
    this.change(1);
  }
  back() {
    if (this.stack.length > 1) {
      this.stack.pop();
      this.change(-1);
    }
  }
  replace(route, direction = 1) {
    this.stack[this.stack.length - 1] = route;
    this.change(direction);
  }
  to(routeName) {
    const lastMatchingIndex = this.stack.map(entry => entry.name).lastIndexOf(routeName);
    if (!(lastMatchingIndex >= 0 && lastMatchingIndex === this.stack.length - 1)) {
      if (lastMatchingIndex >= 0) {
        this.stack.length = lastMatchingIndex + 1;
      } else {
        this.stack = [{
          name: "title"
        }, {
          name: "menu"
        }];
      }
      this.change(-1);
    }
  }
  reset(...routes) {
    this.stack = routes;
    this.change(1);
  }
}

export { MenuRouteStack }
