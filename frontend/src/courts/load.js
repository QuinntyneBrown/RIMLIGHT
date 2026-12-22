// The court ID is a catalog key. Only the selected venue and its props need to load.
const venues = {
  crown: () => import('./venues/crown.js'),
  deepend: () => import('./venues/deepend.js'),
  glasshouse: () => import('./venues/glasshouse.js'),
  icebox: () => import('./venues/icebox.js'),
  lantern: () => import('./venues/lantern.js'),
  mirage: () => import('./venues/mirage.js'),
  morro: () => import('./venues/morro.js'),
  nineclouds: () => import('./venues/nineclouds.js'),
  pier: () => import('./venues/pier.js'),
  underline: () => import('./venues/underline.js'),
}

export async function loadCourt(courtId,buildContext) {
  if (!Object.hasOwn(venues,courtId)) {
    throw new Error("Court '"+courtId+"' is not part of this build (src/client/courts/"+courtId+".ts is missing)")
  }
  const scene = await venues[courtId]()
  return scene.build(buildContext)
}
