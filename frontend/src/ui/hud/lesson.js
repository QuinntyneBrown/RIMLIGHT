// Speech and HUD coordination. See issues 093, 092.

import { actionGlyph, moveGlyph } from './glyphs.js'
import { htmlElement } from '../shared/elements.js'

let tutorialApp = null;
let tutorialRoot = null;
let tutorialCard = null;
let tutorialLesson = null;
let unsubscribeTutorial = null;
const glyphForInstruction = action => action === "move" ? moveGlyph(tutorialApp) : actionGlyph(tutorialApp, action);
const actionChords = lesson => (lesson.actions ?? []).map(item => `<span class="tk-combo">${(typeof item == "string" ? [item] : item).map(glyphForInstruction).join("<i>+</i>")}</span>`).join("");
function mountLessonPrompt(root, app) {
  tutorialApp = app;
  tutorialRoot = root;
  unsubscribeTutorial = app.input.onChange(() => {
    const value = tutorialCard?.querySelector(".tk-keys");
    if (value && tutorialLesson) {
      value.innerHTML = actionChords(tutorialLesson);
    }
  });
  const tutorialLesson2 = tutorialLesson;
  tutorialLesson = null;
  if (tutorialLesson2) {
    showLessonPrompt(tutorialLesson2);
  }
  return () => {
    unsubscribeTutorial?.();
    tutorialCard?.remove();
    tutorialApp = null;
    tutorialRoot = null;
    tutorialCard = null;
    tutorialLesson = null;
  };
}
function showLessonPrompt(lesson) {
  const tutorialLesson2 = tutorialLesson;
  tutorialLesson = lesson;
  if (!tutorialRoot) {
    return;
  }
  if (!(tutorialCard && tutorialLesson2 && tutorialLesson2.title === lesson.title && tutorialLesson2.text === lesson.text) && (dismissLesson(), tutorialCard = htmlElement(`tk tk-${lesson.tone ?? "hot"}`, tutorialRoot), htmlElement("tk-title", tutorialCard, "div", lesson.title), lesson.text && htmlElement("tk-text", tutorialCard, "div", lesson.text), lesson.actions?.length && (htmlElement("tk-keys", tutorialCard).innerHTML = actionChords(lesson)), lesson.progress)) {
    const value = htmlElement("tk-prog", tutorialCard);
    for (let index = 0; index < lesson.progress.total; index++) {
      htmlElement("", value, "i");
    }
  }
  const progress = lesson.progress;
  if (progress && tutorialCard) {
    tutorialCard.querySelectorAll(".tk-prog i").forEach((element, index2) => element.classList.toggle("on", index2 < progress.done));
    tutorialCard.classList.toggle("is-done", progress.done >= progress.total);
  }
}
function hideLessonPrompt() {
  tutorialLesson = null;
  dismissLesson();
}
function dismissLesson() {
  const element = tutorialCard;
  tutorialCard = null;
  if (element) {
    element.classList.add("is-out");
    window.setTimeout(() => element.remove(), 220);
  }
}

export { hideLessonPrompt, mountLessonPrompt, showLessonPrompt }
