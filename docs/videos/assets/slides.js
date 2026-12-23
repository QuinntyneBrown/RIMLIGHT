const { videoNumber, parts } = document.body.dataset;
const slides = [...document.querySelectorAll("section")];
const folder = location.pathname.split("/").at(-2);
for (const [index, slide] of slides.entries()) {
  if (slide.dataset.shot) {
    slide.style.backgroundImage =
      'url("../../../.cache/video/' +
      folder +
      "/" +
      slide.dataset.shot +
      '.png")';
    continue;
  }
  const label = parts.split("|")[slide.dataset.part];
  slide.insertAdjacentHTML(
    "afterbegin",
    `<header><img src="../assets/mark.svg" alt="Rimlight"><b>${videoNumber} / ${label}</b></header>
  <svg viewBox="0 0 900 1080" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="6">
  <path d="M30 50H875V1030H30ZM30 320H493V760H30M30 115H330A425 425 0 0 1 330 965H30"/>
  <circle cx="493" cy="540" r="154"/><circle cx="123" cy="540" r="29"/><path d="M93 465V615"/></g></svg>
  <footer style="width:${(100 * (index + 1)) / slides.length}%"></footer>`,
  );
}
function show() {
  const n = Number(
    location.hash.slice(1) ||
      new URLSearchParams(location.search).get("slide") ||
      1,
  );
  slides.forEach((slide, i) => (slide.hidden = i !== n - 1));
}
window.onhashchange = show;
show();
