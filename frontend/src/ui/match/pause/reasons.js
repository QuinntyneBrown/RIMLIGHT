// Pause menu, settings and subpages. See issues 095, 019.

const isPausePage = section => section === "box" || section === "moves" || section === "settings";
const pauseBlurReason = "You looked away";
function describePause(app) {
  const values = app.match?.setup?.humans ?? [];
  const value = app.input.devices();
  const entry = values.find(item => value.find(record => record.id === item.device)?.connected === false);
  if (entry) {
    if (values.length > 1) {
      return `${entry.name} lost the pad`;
    }
    return "The pad went dark";
  }
  if (document.hidden || !document.hasFocus()) {
    return pauseBlurReason;
  }
  const entry2 = values.length > 1 ? values.find(item => item.device === app.input.active.id) : null;
  if (entry2) {
    return `${entry2.name} called time`;
  }
  return "Hold that thought";
}

export { describePause, isPausePage, pauseBlurReason }
