// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

// Preload roster index 3 on the sides screen and start the first draft cursor there, spacing additional cursors three athletes apart.
const featuredRosterIndex = 3;
// Reject moves to a team that already has three connected players while leaving the bench uncapped.
const seatsPerSide = 3;

export { featuredRosterIndex, seatsPerSide }
