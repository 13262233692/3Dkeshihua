import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { getAtomRadius } from './atomData.js';

class SurfaceGenerator {
  constructor(options = {}) {
    this.options = {
      probeRadius: options.probeRadius ?? 1.4,
      resolution: options.resolution ?? 64,
      isoValue: options.isoValue ?? 0.0,
      enableUvs: options.enableUvs ?? false,
      enableColors: options.enableColors ?? true,
      ...options
    };
  }

  generateSES(atoms, moleculeGroup) {
    const expandedAtoms = atoms.map(a => ({
      position: a.position.clone(),
      radius: getAtomRadius(a.element) + this.options.probeRadius,
      element: a.element,
      charge: a.charge ?? this._getDefaultCharge(a.element)
    }));

    const box = this._computeBoundingBox(expandedAtoms);
    const padding = this.options.probeRadius * 3;
    box.min.subScalar(padding);
    box.max.addScalar(padding);

    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);

    const mc = new MarchingCubes(
      this.options.resolution,
      null,
      this.options.enableUvs,
      this.options.enableColors
    );

    mc.isolation = this.options.isoValue;

    for (const atom of expandedAtoms) {
      const strength = atom.radius * 1.5;
      const x = (atom.position.x - box.min.x) / maxDim;
      const y = (atom.position.y - box.min.y) / maxDim;
      const z = (atom.position.z - box.min.z) / maxDim;

      const color = this._getElementColor(atom.element);
      mc.addBall(x, y, z, strength, color.r, color.g, color.b);
    }

    const surface = mc.generateBufferGeometry();

    const center = new THREE.Vector3();
    box.getCenter(center);
    surface.translate(-center.x, -center.y, -center.z);

    const scale = maxDim / this.options.resolution;
    surface.scale(scale, scale, scale);

    surface.computeVertexNormals();

    const potentialData = this._computeVertexPotentials(surface, expandedAtoms, moleculeGroup);

    return {
      geometry: surface,
      potentialData,
      box,
      center,
      scale,
      atoms: expandedAtoms
    };
  }

  _computeVertexPotentials(geometry, atoms, moleculeGroup) {
    const positions = geometry.attributes.position;
    const potentials = new Float32Array(positions.count);

    const worldPos = new THREE.Vector3();
    const atomWorldPos = new THREE.Vector3();

    for (let i = 0; i < positions.count; i++) {
      worldPos.fromBufferAttribute(positions, i);
      moleculeGroup.localToWorld(worldPos);

      let potential = 0;
      for (const atom of atoms) {
        atomWorldPos.copy(atom.position);
        moleculeGroup.localToWorld(atomWorldPos);

        const dx = worldPos.x - atomWorldPos.x;
        const dy = worldPos.y - atomWorldPos.y;
        const dz = worldPos.z - atomWorldPos.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist > 0.1) {
          potential += atom.charge / dist;
        }
      }

      potentials[i] = potential;
    }

    return potentials;
  }

  _computeBoundingBox(atoms) {
    const box = new THREE.Box3();
    for (const atom of atoms) {
      const r = atom.radius;
      const p = atom.position;
      box.expandByPoint(new THREE.Vector3(p.x - r, p.y - r, p.z - r));
      box.expandByPoint(new THREE.Vector3(p.x + r, p.y + r, p.z + r));
    }
    return box;
  }

  _getDefaultCharge(element) {
    const charges = {
      H: 0.07, C: -0.05, N: -0.18, O: -0.28, F: -0.25,
      P: 0.25, S: 0.15, Cl: -0.18, Br: -0.14, I: -0.09
    };
    return charges[element] ?? 0.0;
  }

  _getElementColor(element) {
    const colors = {
      H: { r: 1.0, g: 1.0, b: 1.0 },
      C: { r: 0.2, g: 0.2, b: 0.2 },
      N: { r: 0.19, g: 0.31, b: 0.97 },
      O: { r: 1.0, g: 0.05, b: 0.05 },
      F: { r: 0.56, g: 0.88, b: 0.31 },
      P: { r: 1.0, g: 0.5, b: 0.0 },
      S: { r: 1.0, g: 1.0, b: 0.19 },
      Cl: { r: 0.12, g: 0.94, b: 0.12 },
      Default: { r: 1.0, g: 0.08, b: 0.58 }
    };
    return colors[element] || colors.Default;
  }
}

function mapPotentialToColor(potential, minPot, maxPot) {
  const normalized = (potential - minPot) / (maxPot - minPot);

  const h = (1.0 - normalized) * 0.66;
  const s = 0.9;
  const l = 0.5;

  const color = new THREE.Color();
  color.setHSL(Math.max(0, Math.min(0.66, h)), s, l);
  return color;
}

export { SurfaceGenerator, mapPotentialToColor };
