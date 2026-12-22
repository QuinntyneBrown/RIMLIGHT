// Shader rehearsal and live presentation controller. See issues 091, 094.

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
function prepareSceneShaders(graphics, scene, camera) {
  const renderer = graphics.renderer;
  renderer.setRenderTarget(graphics.sceneRT);
  renderer.compileAsync(scene, camera).catch(() => {});
  renderer.setRenderTarget(null);
}
const programRetentionLimit = 260;
let retainedPrograms = new WeakSet();
let retainedProgramCount = 0;
let currentPrograms = null;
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
    for (const emptyInstancedGeometrie of emptyInstancedGeometries) {
      emptyInstancedGeometrie.instanceCount = 0;
    }
  }
}

export { prepareSceneShaders, resetPostEffects, retainPrograms, warmUpScene }
