// HUD elements, team score and marker positions. See issues 092.

import { specialKinds, teamSpecials } from '../../catalog/lookups.js'

const specialPaths = {
  [specialKinds.Lights]: '<path d="M12 1.6a7.6 7.6 0 0 0-4.6 13.6c.9.7 1.3 1.4 1.3 2.3h6.6c0-.9.4-1.6 1.3-2.3A7.6 7.6 0 0 0 12 1.6Z"/><path d="M8.7 19h6.6v1.7H8.7zM10 21.6h4V23h-4z"/><path d="M3.2 21.8 20.8 2.2" fill="none" stroke="var(--sp-cut,#0b0a12)" stroke-width="4.4"/><path d="M3.2 21.8 20.8 2.2" fill="none" stroke="currentColor" stroke-width="2"/>',
  [specialKinds.Fire]: '<path d="M13.2.8c.7 4-1 5.7-2.9 7.9-.4-1.5-1.1-2.5-2.2-3.4.3 3.3-3.6 5.7-3.6 10.1 0 4.4 3.4 7.8 7.5 7.8s7.5-3.3 7.5-7.8c0-6-4.600-7.500-6.300-14.600Zm-1 20.200c-2 0-3.300-1.400-3.300-3.200 0-2.100 2-2.900 2.900-5.200 1.800 1.700 3.500 3.200 3.500 5.300 0 1.800-1.200 3.100-3.100 3.100Z" fill-rule="evenodd"/>',
  [specialKinds.Air]: '<path d="m12 1 9 9.300h-5.300v3.400H8.300v-3.400H3Z"/><path d="M8.300 15.600h7.400v2.900H8.300zM8.300 20.400h7.400V23H8.300z"/>',
  [specialKinds.Freeze]: '<path d="M12 1v22M2.500 6.500l19 11M21.500 6.500l-19 11M8.700 2.800 12 5.600l3.300-2.800M8.700 21.200l3.300-2.800 3.300 2.800M2.200 10.600l4.100-1.500-.7-4.300M21.800 13.400l-4.100 1.500.7 4.300M21.800 10.600l-4.100-1.500.7-4.300M2.200 13.400l4.100 1.500-.7 4.300" fill="none" stroke="currentColor" stroke-width="2.100"/>',
  [specialKinds.Quake]: '<path d="M1 9.200h8.200l2.500 3.300-2.900 3.400 3.300 3.300-1.300 3.300H1Z"/><path d="M12.600 9.200H23v13.300H13.900l1.500-3.600-3.300-3.200 3-3.300Z"/><path d="m12.900 1-4.100 4.700 3.300.300-1 2.400h2.100l2.200-4.200-3.200-.300 2.300-2.900Z"/>'
};
const specialIcon = special => `<svg class="sp-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${specialPaths[special in specialPaths ? special : 0]}</svg>`;
const specialName = special => (teamSpecials[special] ?? teamSpecials[0]).name;

export { specialIcon, specialName }
