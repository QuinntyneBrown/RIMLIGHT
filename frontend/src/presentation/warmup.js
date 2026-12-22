// Shader rehearsal and live presentation controller. See issues 091, 094.

// Restore neutral postprocessing before the stage or match adds this frame’s effects, keeping the impact color, panel and print references intact.
function resetPostEffects(effects) {
  effects.radial = 0;
  effects.radialX = .5;
  effects.radialY = .5;
  effects.aberration = 0;
  effects.impact = 0;
  effects.invert = 0;
  effects.lines = 0;
  effects.flash = 0;
  effects.fade = 0;
  effects.bars = 0;
  effects.saturation = 1;
}
// Start compiling the court against the scene render target before adding players, ignore asynchronous compilation failure and immediately reset the target to null.
function prepareSceneShaders(graphics, scene, camera) {
  const renderer = graphics.renderer;
  renderer.setRenderTarget(graphics.sceneRT);
  renderer.compileAsync(scene, camera).catch(() => {});
  renderer.setRenderTarget(null);
}
// Cap the number of distinct programs given an extra use count at 260 per renderer program list.
const programRetentionLimit = 260;
// Remember which programs already received an extra use count without keeping discarded programs alive.
let retainedPrograms = new WeakSet();
// Count each retained program once toward the cap until the renderer replaces its program list.
let retainedProgramCount = 0;
// Compare program lists by identity so a new list starts with an empty retention set and a fresh budget.
let currentPrograms = null;
// After warmup at detail 2 or higher, increment usedTimes once per distinct program whose type omits “Shader”, up to the cap for the current list.
function retainPrograms(graphics) {
  const programs = graphics.renderer.info.programs;
  if (programs !== currentPrograms) {
    currentPrograms = programs;
    retainedPrograms = new WeakSet();
    retainedProgramCount = 0;
  }
  for (const item of programs ?? []) {
    if (retainedProgramCount < programRetentionLimit && !retainedPrograms.has(item) && !/Shader/.test(item.type ?? "")) {
      retainedPrograms.add(item);
      retainedProgramCount++;
      item.usedTimes++;
    }
  }
}
// Overlap shader compilation with optional setup, then force a warmup draw and restore visibility, culling and zero instance counts even if the draw throws.
async function warmUpScene(graphics, scene, camera, draw, prepareDuringCompile) {
  const renderer = graphics.renderer;
  renderer.setRenderTarget(graphics.sceneRT);
  const compilation = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await prepareDuringCompile?.();
  await compilation.catch(() => {});
  graphics.warm();
  const hiddenObjects = [];
  const frustumCulledObjects = [];
  const emptyInstancedGeometries = [];
  scene.traverse(mesh => {
    if (!mesh.visible) {
      hiddenObjects.push(mesh);
      mesh.visible = true;
    }
    if (mesh.frustumCulled) {
      frustumCulledObjects.push(mesh);
      mesh.frustumCulled = false;
    }
    const geometry = mesh.geometry;
    if (geometry?.isInstancedBufferGeometry && geometry.instanceCount === 0) {
      emptyInstancedGeometries.push(geometry);
      geometry.instanceCount = 1;
    }
  });
  try {
    draw();
  } finally {
    for (const hiddenObject of hiddenObjects) {
      hiddenObject.visible = false;
    }
    for (const frustumCulledObject of frustumCulledObjects) {
      frustumCulledObject.frustumCulled = true;
    }
    for (const emptyInstancedGeometry of emptyInstancedGeometries) {
      emptyInstancedGeometry.instanceCount = 0;
    }
  }
}

export { prepareSceneShaders, resetPostEffects, retainPrograms, warmUpScene }
