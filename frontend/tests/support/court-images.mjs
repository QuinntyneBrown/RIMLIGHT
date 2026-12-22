import assert from 'node:assert/strict'

// Install only in the isolated fixture page. Return quantized tile averages, alongside
// the draw statistics, so a browser test can compare poses without saving a screenshot.
export function installCapture(reuseApplication=false) {
  const {Graphics,PerspectiveCamera}=game
  const width=192,height=112
  const camera=new PerspectiveCamera(44,width/height,.1,400)
  const gfx=reuseApplication?window.app.gfx:new Graphics(document.createElement('canvas'),'low')
  gfx.resize(width,height,1)
  gfx.finish.uGrain.value=0
  const gl=gfx.renderer.getContext()
  const errors=[]
  gfx.renderer.debug.onShaderError=(context,program,vertex,fragment)=>{
    errors.push([context.getProgramInfoLog(program),context.getShaderInfoLog(vertex),context.getShaderInfoLog(fragment)])
  }
  function shot(render){
    render()
    if(errors.length)throw Error('Shader error '+JSON.stringify(errors).slice(0,350))
    const pixels=new Uint8Array(width*height*4)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Bad WebGL frame')
    const tiles=[]
    for(let y=0;y<height;y+=8)for(let x=0;x<width;x+=8){
      const rgb=[0,0,0]
      for(let row=y;row<y+8;row++)for(let col=x;col<x+8;col++)
        for(let i=0;i<3;i++)rgb[i]+=pixels[(row*width+col)*4+i]/64
      tiles.push(...rgb)
    }
    return tiles
  }
  function inspect(root){
    const meshes=[]
    root.traverse(node=>{
      if(!node.geometry || !node.material)return
      const {geometry,material}=node
      if(!geometry.boundingBox)geometry.computeBoundingBox()
      const {min,max}=geometry.boundingBox
      const attributes={}
      for(const [name,attribute] of Object.entries(geometry.attributes)){
        const array=attribute.array
        const values=[]
        for(const f of [0,.25,.65,.95]){
          const start=Math.floor(array.length*f)
          for(const n of array.subarray(start,start+6))values.push(n)
        }
        attributes[name]=[attribute.count,attribute.itemSize,...values]
      }
      meshes.push([node.name,[...min,...max],geometry.instanceCount,material.name,material.type,
        material.color?.getHex(),node.matrixWorld.elements.slice(),attributes])
    })
    return meshes
  }
  window.capture={gfx,camera,shot,inspect}
}

export function compareFrame(actual,expected,label,tolerance=2){
  assert.equal(actual.length,expected.length,label)
  assert.ok(Math.max(...actual)-Math.min(...actual)>10,label+' has no contrast')
  const delta=Math.max(...actual.map((value,i)=>Math.abs(value-expected[i])))
  assert.ok(delta<=tolerance,label+' maximum 8x8 tile error '+delta+' > '+tolerance)
}

