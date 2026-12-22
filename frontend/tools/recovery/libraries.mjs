// Only names referenced from outside the bundled libraries. Numeric values are checked against
// r187. Constructor identities come from prototype flags, signatures and the entry export table.
export const libraries = {
  three: {
    tb: 'PCFShadowMap', y2: 'FrontSide', El: 'BackSide', oh: 'DoubleSide',
    E5: 'NoBlending', Dp: 'NormalBlending', Y6: 'AdditiveBlending', ZK: 'CustomBlending',
    a5: 'AddEquation', JK: 'ZeroFactor', CE: 'OneFactor', aat: 'SrcColorFactor',
    az: 'OneMinusSrcAlphaFactor', Od: 'NoToneMapping', q5: 'RepeatWrapping',
    Md: 'ClampToEdgeWrapping', w7: 'MirroredRepeatWrapping', br: 'NearestFilter',
    tr: 'LinearFilter', X1: 'LinearMipmapLinearFilter', Eh: 'UnsignedByteType',
    Bd: 'UnsignedIntType', V1: 'FloatType', hh: 'HalfFloatType', dz: 'UnsignedInt101111Type',
    uz: 'RGBFormat', Y1: 'RGBAFormat', kS: 'RedFormat', sf: 'RGFormat',
    Fu: 'NoColorSpace', xl: 'SRGBColorSpace', x7: 'LinearSRGBColorSpace',
    Z6: 'DynamicDrawUsage', k7: 'GLSL3', nf: 'MathUtils', q0: 'Vector2',
    ch: 'Quaternion', Ct: 'Vector3', Ws: 'Matrix3', vr: 'Texture', on: 'Vector4',
    Ra: 'WebGLRenderTarget', xz: 'DataArrayTexture', hs: 'Matrix4', Ud: 'Euler',
    Aa: 'Object3D', d1: 'Group', Oe: 'Color', kz: 'Fog', Rg: 'Scene', r4: 'Box3',
    IYt: 'DataUtils', ci: 'BufferAttribute', En: 'Float32BufferAttribute', Rf: 'Sphere',
    Pi: 'BufferGeometry', frt: 'InterleavedBuffer', Ag: 'InterleavedBufferAttribute',
    Cu: 'Plane', RS: 'MeshBasicMaterial', Bn: 'Mesh', vj: 'SkinnedMesh', S7: 'Bone',
    h3: 'DataTexture', Mz: 'Skeleton', pF: 'InstancedBufferAttribute', PYt: 'InstancedMesh',
    Ob: 'Frustum', Mrt: 'Points', AS: 'CanvasTexture', Q6: 'DepthTexture',
    c3: 'BoxGeometry', Rz: 'CapsuleGeometry', Az: 'CircleGeometry', Tz: 'CylinderGeometry',
    Rrt: 'CatmullRomCurve3', Ez: 'ShapeUtils', Lj: 'IcosahedronGeometry', Yp: 'PlaneGeometry',
    R7: 'RingGeometry', Cz: 'SphereGeometry', Iz: 'TorusGeometry', lM: 'UniformsUtils',
    Cl: 'ShaderMaterial', Cj: 'RawShaderMaterial', Vrt: 'MeshStandardMaterial',
    Ij: 'MeshToonMaterial', Pj: 'MeshLambertMaterial', zj: 'MeshDepthMaterial',
    Jrt: 'TextureLoader', Qrt: 'HemisphereLight', _S: 'Camera', Ml: 'PerspectiveCamera',
    DYt: 'SpotLight', bC: 'PointLight', Ty: 'OrthographicCamera', CF: 'DirectionalLight',
    _y: 'InstancedBufferGeometry', LS: 'InstancedInterleavedBuffer', ilt: 'Raycaster',
    Gs: 'ShaderChunk', R0: 'UniformsLib', ud: 'ShaderLib', Ub: 'PMREMGenerator', J2t: 'WebGLRenderer'
  },
  'three/addons/shaders/SMAAShader.js': {ub: 'SMAABlendShader'},
  'three/addons/postprocessing/SMAAPass.js': {$4t: 'SMAAPass'},
  preact: {so: 'options', mit: 'createElement', qs: 'Fragment', Xp: 'render', wGt: 'createContext'},
  'preact/jsx-runtime': {O: 'jsx'},
  'preact/hooks': {u0: 'useState', Lo: 'useEffect', k1: 'useLayoutEffect', vs: 'useRef', A2: 'useMemo', xGt: 'useContext'}
};
