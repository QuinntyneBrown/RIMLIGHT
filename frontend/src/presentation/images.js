// Preview studio, menu stage, roster layout and portraits. See issues 080.

// Set the final portrait width and height in pixels after downsampling the double-resolution render.
const portraitSize = {
  w: 512,
  h: 640
};
// Build the document-relative WebP path used to preload built-in portraits after stage preparation and to display them by athlete ID.
const rosterPortraitPath = athleteId => `./img/portraits/${athleteId}.webp`;
// Build one document-relative WebP path per court ID for image preloading, menu artwork and the preview texture loader.
const courtPreviewPath = courtId => `./img/courts/${courtId}.webp`;

export { courtPreviewPath, portraitSize, rosterPortraitPath }
