// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

function launchSetup(app, flow, setup) {
  const practice = setup.rules.practice;
  flow.up = {
    hot: setup.home,
    cold: practice ? null : setup.away,
    plain: practice || !setup.rules.houseRule
  };
  app.startLocal(setup);
}
const resolveCourtChoice = (app, selectedCourt) => selectedCourt === "random" ? app.courts[Math.floor(Math.random() * app.courts.length)].id : selectedCourt;

export { launchSetup, resolveCourtChoice }
