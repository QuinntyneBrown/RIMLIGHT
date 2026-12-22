// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

// Prepare the loading screen before starting local play, hiding the opponent in practice and the rule callout in practice or when house rules are off.
function launchSetup(app, flow, setup) {
  const isPractice = setup.rules.practice;
  flow.up = {
    hot: setup.home,
    cold: isPractice ? null : setup.away,
    plain: isPractice || !setup.rules.houseRule
  };
  app.startLocal(setup);
}
// Use one uniform draw across the court list for Anywhere and pass explicit court IDs through without consuming a draw.
const resolveCourtChoice = (app, selectedCourt) => selectedCourt === "random" ? app.courts[Math.floor(Math.random() * app.courts.length)].id : selectedCourt;

export { launchSetup, resolveCourtChoice }
