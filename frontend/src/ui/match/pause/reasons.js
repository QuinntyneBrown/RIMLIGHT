// Pause menu, settings and subpages. See issues 095, 019.

// Recognize the three menu entries that can preview a page on non-pointer focus and open it on selection.
const isPausePage = section => section === "box" || section === "moves" || section === "settings";
// Use the same focus-loss message to select the local resume prompt and to allow a court click to resume when no pause page is open.
const pauseBlurReason = "You looked away";
// Report an explicit device disconnect before focus loss, then use the active device to name the caller in a game with multiple local seats.
function describePause(app) {
  const humanSeats = app.match?.setup?.humans ?? [];
  const devices = app.input.devices();
  const disconnectedSeat = humanSeats.find(item => devices.find(record => record.id === item.device)?.connected === false);
  if (disconnectedSeat) {
    if (humanSeats.length > 1) {
      return `${disconnectedSeat.name} lost the pad`;
    }
    return "The pad went dark";
  }
  if (document.hidden || !document.hasFocus()) {
    return pauseBlurReason;
  }
  const callingSeat = humanSeats.length > 1 ? humanSeats.find(item => item.device === app.input.active.id) : null;
  if (callingSeat) {
    return `${callingSeat.name} called time`;
  }
  return "Hold that thought";
}

export { describePause, isPausePage, pauseBlurReason }
