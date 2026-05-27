import * as THREE from 'three';

function parsePDB(text) {
  const atoms = [];
  const bonds = [];
  const lines = text.split('\n');

  const atomMap = new Map();

  for (const line of lines) {
    const record = line.substring(0, 6).trim();

    if (record === 'ATOM' || record === 'HETATM') {
      const serial = parseInt(line.substring(6, 11).trim(), 10);
      const atomName = line.substring(12, 16).trim();
      const resName = line.substring(17, 20).trim();
      const x = parseFloat(line.substring(30, 38));
      const y = parseFloat(line.substring(38, 46));
      const z = parseFloat(line.substring(46, 54));
      const element = line.substring(76, 78).trim() || extractElement(atomName);

      if (!isNaN(x) && !isNaN(y) && !isNaN(z)) {
        const atom = {
          serial,
          atomName,
          resName,
          element,
          position: new THREE.Vector3(x, y, z),
          index: atoms.length
        };
        atoms.push(atom);
        atomMap.set(serial, atom);
      }
    } else if (record === 'CONECT') {
      const atom1 = parseInt(line.substring(6, 11).trim(), 10);
      const atom2 = parseInt(line.substring(11, 16).trim(), 10);
      const atom3 = parseInt(line.substring(16, 21).trim(), 10);
      const atom4 = parseInt(line.substring(21, 26).trim(), 10);

      if (atom1 && atom2) bonds.push({ from: atom1, to: atom2 });
      if (atom1 && atom3) bonds.push({ from: atom1, to: atom3 });
      if (atom1 && atom4) bonds.push({ from: atom1, to: atom4 });
    }
  }

  if (bonds.length === 0 && atoms.length > 0) {
    bonds.push(...computeBondsFromDistance(atoms));
  }

  return { atoms, bonds, atomMap };
}

function extractElement(atomName) {
  if (!atomName) return 'C';
  const cleaned = atomName.replace(/\d/g, '').trim();
  if (cleaned.length <= 2) return cleaned.charAt(0).toUpperCase();
  return cleaned.substring(0, 2).trim() || 'C';
}

function computeBondsFromDistance(atoms) {
  const bonds = [];
  const covalentRadii = {
    H: 0.31, C: 0.76, N: 0.71, O: 0.66, F: 0.57,
    P: 1.07, S: 1.05, Cl: 1.02, Br: 1.20, I: 1.39,
    Fe: 1.32, Ca: 1.76, Na: 1.66, K: 2.03, Mg: 1.41,
    Zn: 1.22, Cu: 1.32, Mn: 1.39, Co: 1.26, Ni: 1.24,
    Se: 1.20, B: 0.84, Si: 1.11
  };

  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const a = atoms[i];
      const b = atoms[j];
      const dist = a.position.distanceTo(b.position);
      const rA = covalentRadii[a.element] || 1.0;
      const rB = covalentRadii[b.element] || 1.0;
      const threshold = (rA + rB) * 1.15 + 0.3;

      if (dist < threshold) {
        bonds.push({ from: a.serial, to: b.serial });
      }
    }
  }
  return bonds;
}

async function loadPDBFromFile(file) {
  const text = await file.text();
  return parsePDB(text);
}

async function loadPDBFromURL(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`无法加载: ${url}`);
  const text = await response.text();
  return parsePDB(text);
}

export { parsePDB, loadPDBFromFile, loadPDBFromURL, computeBondsFromDistance };
