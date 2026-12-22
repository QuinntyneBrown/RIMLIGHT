// Creator controls and appearance details. See issues 103.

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
const lockerSelection = {
  tab: "people",
  who: "",
  crew: ""
};
const focusCustom = athleteId => {
  lockerSelection.tab = "people";
  lockerSelection.who = athleteId;
};

export { focusCustom, lockerSelection, lockerTabs }
