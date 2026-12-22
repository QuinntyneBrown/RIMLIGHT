// Appearance presets, editor options, randomization and identities. See issues 103, 104.

import optionNames from '../../../data/modes/creator/draft/options/optionNames.json' with {type:'json'}

const optionLabel = id => optionNames[id] ?? id[0].toUpperCase() + id.slice(1).replace(/_/g, " ");
const asOptions = (ids, labels = {}) => ids.map(item => ({
  v: item,
  label: labels[item] ?? optionLabel(item)
}));
const setOptionalField = (record, key, value) => {
  if (value === undefined || value === false) {
    delete record[key];
  } else {
    record[key] = value;
  }
};

export { asOptions, optionLabel, setOptionalField }
