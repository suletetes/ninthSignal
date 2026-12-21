// Authored presentation skins (R19). Data only: the puzzle engine never sees these,
// so a skin cannot change solver semantics. Selected with ?skin=<name>.
export const SKINS = {
  signal: {
    name: 'Signal',
    description: 'The default cyan signal-laboratory palette.',
    network: {
      accepted: '#65efd2', acceptedFill: '#163c3b', pending: '#34495b', current: '#f4c77b',
      idle: '#415565', idleFill: '#101b28', text: '#c1cfda', core: '#65efd2', coreFill: '#0b1823',
    },
    graph: {edge: '#55d9f4', nodeFill: '#142b40', nodeStroke: '#648398', text: '#ffffff'},
  },
  lattice: {
    name: 'Lattice',
    description: 'Warm amber instrument panel.',
    network: {
      accepted: '#f4c77b', acceptedFill: '#3c311b', pending: '#4b3f2a', current: '#65efd2',
      idle: '#565043', idleFill: '#1d1810', text: '#d8cbb6', core: '#f4c77b', coreFill: '#1d1810',
    },
    graph: {edge: '#f4c77b', nodeFill: '#2b2118', nodeStroke: '#8a7452', text: '#ffffff'},
  },
  orbital: {
    name: 'Orbital',
    description: 'Violet deep-space telemetry.',
    network: {
      accepted: '#c9a8ff', acceptedFill: '#2a1f3d', pending: '#3d3350', current: '#65efd2',
      idle: '#4c4260', idleFill: '#140f1d', text: '#cdc2dd', core: '#c9a8ff', coreFill: '#140f1d',
    },
    graph: {edge: '#b48cff', nodeFill: '#221a33', nodeStroke: '#75628f', text: '#ffffff'},
  },
};

export const SKIN_NAMES = Object.keys(SKINS);

export function skinByName(name) {
  return Object.hasOwn(SKINS, name) ? SKINS[name] : SKINS.signal;
}
