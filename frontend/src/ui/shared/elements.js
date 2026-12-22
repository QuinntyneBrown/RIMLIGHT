// Shared icons, colors, style and DOM helpers. See issues 017.

function htmlElement(className, parent, tag, text) {
  const element = document.createElement(tag ?? "div");
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  parent?.appendChild(element);
  return element;
}
const svgNamespace = "http://www.w3.org/2000/svg";
function svgElement(tag, attributes, parent) {
  const elementNS = document.createElementNS(svgNamespace, tag);
  for (const value in attributes) {
    elementNS.setAttribute(value, String(attributes[value]));
  }
  parent?.appendChild(elementNS);
  return elementNS;
}

export { htmlElement, svgElement }
