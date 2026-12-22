// Authoring checks are separate from the game's untrusted custom-athlete validator.
function byId(kind,records) {
  const table=new Map()
  for(const record of records) {
    if(!record.id)throw Error('Missing '+kind+' ID')
    if(table.has(record.id)) throw Error('Duplicate '+kind+' '+record.id)
    table.set(record.id,record)
  }
  return table
}

export function checkCatalog({roster,crews,courts,perks,tricks,dunks,emotes}) {
  const athletes=byId('athlete',roster)
  const teams=byId('crew',crews)
  const venues=byId('court',courts)
  const references={sigTrick:byId('trick',tricks),sigDunk:byId('dunk',dunks),taunt:byId('emote',emotes)}
  for(const athlete of roster) {
    const {id,crew,perk}=athlete
    if(!teams.get(crew)?.members.includes(id))throw Error(id+' has invalid crew '+crew)
    if(!Object.hasOwn(perks,perk))throw Error(id+' has invalid perk '+perk)
    for (const [field,choices] of Object.entries(references)) {
      if (!choices.has(athlete[field]))throw Error(id+' has invalid '+field+' '+athlete[field])
    }
  }
  for(const crew of crews) {
    if(venues.get(crew.court)?.crew!==crew.id)throw Error(crew.id+' has no home court')
    if(crew.members.length!==3||new Set(crew.members).size!==3)throw Error(crew.id+' needs three distinct members')
    for(const name of crew.members) {
      if (athletes.get(name)?.crew!==crew.id)throw Error(crew.id+' has invalid member '+name)
    }
  }
  for(const court of courts) {
    if(teams.get(court.crew)?.court!==court.id)throw Error(court.id+' has invalid home crew')
  }
}
