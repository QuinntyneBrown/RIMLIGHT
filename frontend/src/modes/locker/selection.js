// Creator controls and appearance details. See issues 103.

// Keep People, Crews and Numbers in wraparound order with records as the internal value for Numbers.
const lockerTabs = [{
  v: "people",
  label: "People"
}, {
  v: "crews",
  label: "Crews"
}, {
  v: "records",
  label: "Numbers"
}];
// Remember the tab, athlete ID and crew ID across Locker mounts for the current session.
const lockerSelection = {
  tab: "people",
  who: "",
  crew: ""
};
// Select People and the saved athlete ID before the editor updates the profile and navigates back.
const focusCustom = athleteId => {
  lockerSelection.tab = "people";
  lockerSelection.who = athleteId;
};

export { focusCustom, lockerSelection, lockerTabs }
