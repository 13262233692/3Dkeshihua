const ATOM_DATA = {
  H:   { color: 0xffffff, radius: 0.31, name: '氢' },
  C:   { color: 0x333333, radius: 0.76, name: '碳' },
  N:   { color: 0x3050f8, radius: 0.71, name: '氮' },
  O:   { color: 0xff0d0d, radius: 0.66, name: '氧' },
  F:   { color: 0x90e050, radius: 0.57, name: '氟' },
  P:   { color: 0xff8000, radius: 1.07, name: '磷' },
  S:   { color: 0xffff30, radius: 1.05, name: '硫' },
  Cl:  { color: 0x1ff01f, radius: 1.02, name: '氯' },
  Br:  { color: 0xa62929, radius: 1.20, name: '溴' },
  I:   { color: 0x940094, radius: 1.39, name: '碘' },
  Fe:  { color: 0xe06633, radius: 1.32, name: '铁' },
  Ca:  { color: 0x3dff00, radius: 1.76, name: '钙' },
  Na:  { color: 0xab5cf2, radius: 1.66, name: '钠' },
  K:   { color: 0x8f40d4, radius: 2.03, name: '钾' },
  Mg:  { color: 0x8aff00, radius: 1.41, name: '镁' },
  Zn:  { color: 0x7d80b0, radius: 1.22, name: '锌' },
  Cu:  { color: 0xc88033, radius: 1.32, name: '铜' },
  Mn:  { color: 0x9c7ac7, radius: 1.39, name: '锰' },
  Co:  { color: 0xf090a0, radius: 1.26, name: '钴' },
  Ni:  { color: 0x50d050, radius: 1.24, name: '镍' },
  Se:  { color: 0xffa100, radius: 1.20, name: '硒' },
  B:   { color: 0xffb5b5, radius: 0.84, name: '硼' },
  Si:  { color: 0xf0c8a0, radius: 1.11, name: '硅' },
  Default: { color: 0xff1493, radius: 1.0, name: '未知' }
};

function getAtomData(element) {
  if (!element) return ATOM_DATA.Default;
  const key = element.trim().charAt(0).toUpperCase() + element.trim().slice(1).toLowerCase();
  return ATOM_DATA[key] || ATOM_DATA.Default;
}

function getAtomColor(element) {
  return getAtomData(element).color;
}

function getAtomRadius(element) {
  return getAtomData(element).radius;
}

function getAtomName(element) {
  return getAtomData(element).name;
}

export { ATOM_DATA, getAtomData, getAtomColor, getAtomRadius, getAtomName };
