// Inclusive declaration slots in the entry script. Keep top-level initializers
// with their tables. Each range supplies the filename and source header together.
const groups=[
  [4930,4942,'atlas','073','Color and relief atlas pages, repaint registry and jersey numbers'],
  [4943,4965,'fields','073','Signed distance fields, interpolation and radial surface samples'],
  [4966,4984,'weave','076','Tiled fabric texture array and shader declarations for relief in millimetres'],
  [4985,4993,'seams','075','Canvas paths for relief, hems, stitches and gathered cloth'],
  [4994,5004,'flex','073','Skin flex channels, side flag and extremity scales'],
  [5005,5009,'proportions','073','Body fields in metres and digit dimensions in the rest pose'],
  [5010,5026,'faces','074','Face presets, per-athlete variations and head proportions'],
  [5027,5041,'skeleton','073','Bone indices, mirrored hands, bind pose and helper joint rotations'],
  [5042,5050,'weights','073','Accumulate and normalize the four strongest bone weights per vertex'],
  [5051,5062,'arm-depth','076','Pack sleeve depth bias and resolve overlap in clip space'],
  [5063,5069,'mesh','073','Vertex attributes, mirrored geometry, normals and indexed draws'],
  [5070,5086,'head','074','Head field, facial surface grid, ear mesh and texture coordinates'],
  [5087,5090,'features','074','Expression deltas and placement of head geometry in the bind pose'],
  [5091,5121,'hairline','077','Scalp profiles, facial hair contours and coverage by headwear'],
  [5122,5126,'scalp','077','Face atlas coordinates and layered hair strokes'],
  [5127,5129,'strands','077','Hair mesh builder and strand textures'],
  [5130,5137,'vectors','073','Three-dimensional points, path distances and angular sampling'],
  [5138,5146,'strands','077','Hair mesh builder and strand textures'],
  [5147,5158,'beard','077','Beard and moustache surfaces, clumps and suspension chains'],
  [5159,5161,'bone-matrices','073','Compose world transforms from local translations and quaternions'],
  [5162,5168,'sweep','077','Path resampling and curved accessory surfaces'],
  [5169,5182,'trim','075','Cloth detail, embroidery paths and crew crests'],
  [5183,5184,'attachments','077','Extruded outlines and skin weights for attached pieces'],
  [5185,5195,'fabric','075','Garment presets, fit, motion parameters and cuff painting'],
  [5196,5216,'folds','075','Quadratic fold sampling, displacement, grid normals and shading'],
  [5217,5224,'shirt-folds','075','Shirt and sleeve fold placement and flex weights'],
  [5225,5231,'skin','074','Body surface blending, curvature shading and tapered marks'],
  [5232,5242,'fingers','074','Finger rest pose, bone weights, nail geometry and hand textures'],
  [5243,5249,'neck','074','Blend the neck seam and sample torso rings by azimuth'],
  [5250,5263,'body','074','Build torso, arm and leg skin with shoulder blending and glove tint'],
  [5264,5265,'torso','074','Sample the torso along a tilted cross section'],
  [5266,5276,'clothing','075','Drape garments over the body and attach weighted panels to the rig'],
  [5277,5285,'trousers','075','Leg wraps, fold displacements and lower garment geometry'],
  [5286,5294,'lettering','075','Cloth patterns, jersey lettering, labels and stitched edges'],
  [5295,5311,'shoe-last','075','Interpolate the shoe surface from perimeter and height samples'],
  [5312,5320,'shoe-paint','075','Draw panels, crests and sole details on the shoe atlas'],
  [5321,5325,'shoe-mesh','075','Build shoe geometry and interpolate the throat across the upper'],
  [5326,5351,'shoe-style','075','Assemble shoe panels, laces, perforations and tread'],
  [5352,5374,'shoe-forms','075','Shoe forms and recipes by style and variant'],
  [5375,5386,'footwear','075','Fit socks and shoes along the shin and ankle'],
  [5387,5400,'trouser-folds','075','Distribute folds along the hips, knees and ankles'],
  [5401,5401,'bottoms','075','Fit the cut and hem to the lower body'],
  [5402,5413,'pockets','075','Paint seams and attach snaps, drawstrings, pockets and tights'],
  [5414,5418,'edging','075','Follow garment openings with folded and torn edges'],
  [5419,5434,'closures','075','Studs, pockets, collars, zips and overall straps'],
  [5435,5438,'hood','075','Drape the hood and front pocket over the outer layer'],
  [5439,5444,'surfaces','075','Cut, paint and combine top layers and collect coverage for skin and attachments'],
  [5445,5448,'contact-shadow','076','Project soft contact shadows onto the court under both feet'],
  [5449,5451,'face-uniforms','076','Shader vector counts shared with the facial animation writer'],
  [5480,5499,'expression','074','Combine rest poses, gaze and expression channels for the head mesh and shaders'],
  [5500,5510,'blade','077','Blade profile, woven texture and lower leg attachment'],
  [5511,5527,'bands','077','Shared limb bands, pad shapes, labels and side selection'],
  [5528,5541,'arms','077','Sleeves, wraps, gloves, watches and bracelets'],
  [5542,5542,'legs','077','Knee pads, compression sleeves and tape on the leg'],
  [5543,5566,'props','077','Build, pin and suspend carried objects on the moving torso'],
  [5567,5575,'accessories','077','Neck chains, pendants, whistles, scarves and towels'],
  [5576,5605,'dynamics','078','Fixed substeps, strand contacts and cloth clearance in metres'],
  [5606,5616,'waist','077','Aprons, belts and tied shirts. Assemble the accessories around the body'],
  [5617,5617,'colliders','078','Register chest, waist and limb contacts with the attachment solver'],
  [5618,5622,'hair-presets','077','Styling gradients, motion parameters and projection onto the scalp'],
  [5623,5626,'hair','077','Build the selected hairstyle and tuck it under headwear'],
  [5627,5628,'hair-presets','077','Styling gradients, motion parameters and projection onto the scalp'],
  [5629,5631,'locks','077','Long hair, hanging locks and bobs'],
  [5632,5640,'headwear','077','Hats, headbands and fit adjustments for hair and expressions']
]

export const athleteFiles=new Map()
export const athleteHeaders=new Map()
for(const [first,last,name,issue,purpose] of groups){
  const file='athletes/'+name+'.js'
  athleteHeaders.set(file,{purpose,issues:[issue]})
  for(let slot=first;slot<=last;slot++){
    if(athleteFiles.has(slot))throw Error('Duplicate athlete owner for slot '+slot)
    athleteFiles.set(slot,file)
  }
}
