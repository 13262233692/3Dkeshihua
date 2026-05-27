import * as THREE from 'three';
import { getAtomColor, getAtomRadius, getAtomName } from './atomData.js';
import { SurfaceGenerator, mapPotentialToColor } from './surfaceGenerator.js';

const BOND_COLOR = 0x888888;
const BOND_SEGMENTS = 12;
const ATOM_SEGMENTS = 24;

class MoleculeRenderer {
  constructor(moleculeData, options = {}) {
    this.data = moleculeData;
    this.options = {
      atomScale: options.atomScale ?? 1.0,
      bondRadius: options.bondRadius ?? 0.08,
      renderMode: options.renderMode ?? 'ball-stick',
      surfaceResolution: options.surfaceResolution ?? 48,
      probeRadius: options.probeRadius ?? 1.4,
      surfaceOpacity: options.surfaceOpacity ?? 0.6,
      showAtoms: options.showAtoms ?? true,
      showBonds: options.showBonds ?? true,
      showSurface: options.showSurface ?? false,
      potentialColorMap: options.potentialColorMap ?? false,
      ...options
    };

    this.group = new THREE.Group();
    this.atomsGroup = new THREE.Group();
    this.bondsGroup = new THREE.Group();
    this.surfaceGroup = new THREE.Group();
    this.group.add(this.atomsGroup);
    this.group.add(this.bondsGroup);
    this.group.add(this.surfaceGroup);

    this.atoms = [];
    this.bonds = [];
    this.surfaceMesh = null;
    this.surfaceGenerator = null;
    this._surfaceData = null;

    this._build();
  }

  _build() {
    this._clear();

    const { atoms, bonds, atomMap } = this.data;

    for (const atom of atoms) {
      const mesh = this._createAtomMesh(atom);
      mesh.userData = {
        ...atom,
        isAtom: true,
        originalPosition: atom.position.clone()
      };
      this.atomsGroup.add(mesh);
      this.atoms.push(mesh);
    }

    for (const bond of bonds) {
      const a = atomMap.get(bond.from);
      const b = atomMap.get(bond.to);
      if (!a || !b) continue;

      const bondMeshes = this._createBondMeshes(a, b);
      for (const bm of bondMeshes) {
        bm.userData = {
          isBond: true,
          atomA: a.serial,
          atomB: b.serial
        };
        this.bondsGroup.add(bm);
        this.bonds.push(bm);
      }
    }

    this.atomsGroup.visible = this.options.showAtoms;
    this.bondsGroup.visible = this.options.showBonds;

    if (this.options.showSurface) {
      this.generateSurface();
    }
  }

  _clear() {
    [this.atomsGroup, this.bondsGroup, this.surfaceGroup].forEach(group => {
      while (group.children.length > 0) {
        const obj = group.children[0];
        group.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      }
    });
    this.atoms = [];
    this.bonds = [];
    this.surfaceMesh = null;
    this._surfaceData = null;
  }

  _createAtomMesh(atom) {
    const color = getAtomColor(atom.element);
    const radius = getAtomRadius(atom.element) * this.options.atomScale;
    const geometry = new THREE.SphereGeometry(radius, ATOM_SEGMENTS, ATOM_SEGMENTS);

    let material;
    if (this.options.renderMode === 'wire') {
      material = new THREE.MeshBasicMaterial({
        color,
        wireframe: true
      });
    } else if (this.options.renderMode === 'space-fill') {
      material = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.1,
        roughness: 0.5
      });
    } else {
      material = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.2,
        roughness: 0.4
      });
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(atom.position);
    return mesh;
  }

  _createBondMeshes(atomA, atomB) {
    const posA = atomA.position;
    const posB = atomB.position;
    const dir = new THREE.Vector3().subVectors(posB, posA);
    const length = dir.length();
    const halfLen = length / 2;

    const results = [];

    const colorA = getAtomColor(atomA.element);
    const colorB = getAtomColor(atomB.element);

    const bondGeom = new THREE.CylinderGeometry(
      this.options.bondRadius,
      this.options.bondRadius,
      halfLen,
      BOND_SEGMENTS
    );

    if (this.options.renderMode === 'wire') {
      const mat = new THREE.MeshBasicMaterial({
        color: BOND_COLOR,
        wireframe: true
      });
      const mesh = new THREE.Mesh(bondGeom, mat);
      mesh.position.copy(posA).lerp(posB, 0.5);
      mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );
      mesh.scale.y = 2;
      results.push(mesh);
    } else {
      const matA = new THREE.MeshStandardMaterial({
        color: colorA,
        metalness: 0.2,
        roughness: 0.5
      });
      const meshA = new THREE.Mesh(bondGeom, matA);
      meshA.position.copy(posA).lerp(posB, 0.25);
      meshA.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );
      results.push(meshA);

      const matB = new THREE.MeshStandardMaterial({
        color: colorB,
        metalness: 0.2,
        roughness: 0.5
      });
      const meshB = new THREE.Mesh(bondGeom, matB);
      meshB.position.copy(posA).lerp(posB, 0.75);
      meshB.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );
      results.push(meshB);
    }

    return results;
  }

  updateOptions(options) {
    const needRebuild = options.showAtoms !== undefined && options.showAtoms !== this.options.showAtoms ||
      options.showBonds !== undefined && options.showBonds !== this.options.showBonds ||
      options.atomScale !== undefined || options.bondRadius !== undefined ||
      options.renderMode !== undefined;

    const needSurface = options.showSurface !== undefined &&
      options.showSurface !== this.options.showSurface ||
      options.surfaceResolution !== undefined ||
      options.probeRadius !== undefined ||
      options.potentialColorMap !== undefined;

    Object.assign(this.options, options);

    if (needRebuild) {
      this._build();
    } else {
      this.atomsGroup.visible = this.options.showAtoms;
      this.bondsGroup.visible = this.options.showBonds;
      if (needSurface) {
        if (this.options.showSurface) {
          this.generateSurface();
        } else {
          this._clearSurface();
        }
      }
    }
  }

  generateSurface() {
    this._clearSurface();

    if (!this.surfaceGenerator) {
      this.surfaceGenerator = new SurfaceGenerator({
        resolution: this.options.surfaceResolution,
        probeRadius: this.options.probeRadius
      });
    } else {
      this.surfaceGenerator.options.resolution = this.options.surfaceResolution;
      this.surfaceGenerator.options.probeRadius = this.options.probeRadius;
    }

    const atoms = this.data.atoms;
    const surfaceData = this.surfaceGenerator.generateSES(atoms, this.group);
    this._surfaceData = surfaceData;

    this._createSurfaceMesh(surfaceData);
  }

  _createSurfaceMesh(surfaceData) {
    const { geometry, potentialData } = surfaceData;

    let material;
    if (this.options.potentialColorMap && potentialData) {
      const colors = new Float32Array(potentialData.length * 3);
      let minPot = Infinity;
      let maxPot = -Infinity;

      for (let i = 0; i < potentialData.length; i++) {
        minPot = Math.min(minPot, potentialData[i]);
        maxPot = Math.max(maxPot, potentialData[i]);
      }

      for (let i = 0; i < potentialData.length; i++) {
        const color = mapPotentialToColor(potentialData[i], minPot, maxPot);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }

      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: this.options.surfaceOpacity,
        roughness: 0.3,
        metalness: 0.1
      });
    } else {
      material = new THREE.MeshStandardMaterial({
        color: 0x88aaff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: this.options.surfaceOpacity,
        roughness: 0.3,
        metalness: 0.1
      });
    }

    this.surfaceMesh = new THREE.Mesh(geometry, material);
    this.surfaceMesh.userData.isSurface = true;
    this.surfaceGroup.add(this.surfaceMesh);
  }

  _clearSurface() {
    while (this.surfaceGroup.children.length > 0) {
      const obj = this.surfaceGroup.children[0];
      this.surfaceGroup.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    }
    this.surfaceMesh = null;
    this._surfaceData = null;
  }

  setSurfaceOpacity(opacity) {
    this.options.surfaceOpacity = opacity;
    if (this.surfaceMesh && this.surfaceMesh.material) {
      this.surfaceMesh.material.opacity = opacity;
    }
  }

  getSurfaceData() {
    return this._surfaceData;
  }

  center() {
    const box = new THREE.Box3().setFromObject(this.group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    this.group.position.sub(center);
  }

  getBoundingBox() {
    return new THREE.Box3().setFromObject(this.group);
  }

  dispose() {
    this._clear();
  }
}

export { MoleculeRenderer };
