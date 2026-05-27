import * as THREE from 'three';

class DockingTool {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
    this.selectedKey = null;
    this.isDragging = false;
    this.dragPlane = new THREE.Plane();
    this.dragOffset = new THREE.Vector3();
    this.intersectionPoint = new THREE.Vector3();
    this.originalPosition = new THREE.Vector3();

    this.atomAInfo = null;
    this.atomBInfo = null;
    this.minDistance = null;

    this.onDistanceUpdate = null;
    this.onSelectionChange = null;

    this._worker = null;
    this._workerPending = false;
    this._workerQueued = false;
    this._lastCalcTime = 0;
    this._calcThrottleMs = 32;
    this._cachedAtoms = { A: null, B: null };

    this._setupWorker();
    this._setupEventListeners();
  }

  _setupWorker() {
    try {
      this._worker = new Worker(new URL('./distance.worker.js', import.meta.url), {
        type: 'module'
      });

      this._worker.onmessage = (e) => {
        this._workerPending = false;
        const { distance, atomA, atomB } = e.data;

        if (distance != null && atomA && atomB) {
          this.minDistance = distance;
          this.atomAInfo = {
            element: atomA.element,
            atomName: atomA.atomName,
            serial: atomA.serial
          };
          this.atomBInfo = {
            element: atomB.element,
            atomName: atomB.atomName,
            serial: atomB.serial
          };

          if (this.onDistanceUpdate) {
            this.onDistanceUpdate({
              distance,
              atomA: this.atomAInfo,
              atomB: this.atomBInfo
            });
          }
        } else {
          this.minDistance = null;
          this.atomAInfo = null;
          this.atomBInfo = null;
          if (this.onDistanceUpdate) {
            this.onDistanceUpdate(null);
          }
        }

        if (this._workerQueued) {
          this._workerQueued = false;
          this._scheduleDistanceCalc();
        }
      };

      this._worker.onerror = (err) => {
        console.error('Worker error:', err);
        this._workerPending = false;
      };
    } catch (e) {
      console.warn('Web Worker 加载失败，回退到主线程计算:', e);
      this._worker = null;
    }
  }

  _setupEventListeners() {
    const dom = this.sceneManager.renderer.domElement;

    this._onPointerDown = (e) => this._handlePointerDown(e);
    this._onPointerMove = (e) => this._handlePointerMove(e);
    this._onPointerUp = () => this._handlePointerUp();
    this._onKeyDown = (e) => this._handleKeyDown(e);

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('keydown', this._onKeyDown);
  }

  _handlePointerDown(e) {
    if (e.button !== 0) return;

    const obj = this.sceneManager.pickObject(e);
    if (!obj) return;

    const key = this.sceneManager.getMoleculeKeyFromObject(obj);
    if (!key) return;

    if (e.shiftKey || this.selectedKey === key) {
      this._startDrag(e, obj, key);
    } else {
      this.selectMolecule(key);
    }
  }

  _startDrag(e, obj, key) {
    this.selectedKey = key;
    this.isDragging = true;
    this.sceneManager.controls.enabled = false;

    const group = this.sceneManager.moleculeGroups[key].group;
    this.originalPosition.copy(group.position);

    const cameraDirection = new THREE.Vector3();
    this.sceneManager.camera.getWorldDirection(cameraDirection);
    this.dragPlane.setFromNormalAndCoplanarPoint(
      cameraDirection,
      group.position
    );

    this.sceneManager.raycaster.ray.intersectPlane(this.dragPlane, this.intersectionPoint);
    this.dragOffset.copy(this.intersectionPoint).sub(group.position);

    if (this.onSelectionChange) this.onSelectionChange(key);
  }

  _handlePointerMove(e) {
    if (!this.isDragging || !this.selectedKey) return;

    this.sceneManager.raycaster.setFromCamera(this.sceneManager.pointer, this.sceneManager.camera);

    if (this.sceneManager.raycaster.ray.intersectPlane(this.dragPlane, this.intersectionPoint)) {
      const group = this.sceneManager.moleculeGroups[this.selectedKey].group;
      group.position.copy(this.intersectionPoint.sub(this.dragOffset));
      this._scheduleDistanceCalc();
    }
  }

  _handlePointerUp() {
    if (this.isDragging) {
      this.isDragging = false;
      this.sceneManager.controls.enabled = true;
    }
  }

  _handleKeyDown(e) {
    if (e.key === 'a' || e.key === 'A') {
      const keys = Object.keys(this.sceneManager.moleculeGroups);
      if (keys.length >= 1) this.selectMolecule(keys[0]);
    } else if (e.key === 'b' || e.key === 'B') {
      const keys = Object.keys(this.sceneManager.moleculeGroups);
      if (keys.length >= 2) this.selectMolecule(keys[1]);
    } else if (e.key === 'c' || e.key === 'C') {
      this.deselectMolecule();
    } else if (e.key === 'Escape') {
      this.deselectMolecule();
      this._handlePointerUp();
    }
  }

  selectMolecule(key) {
    if (!this.sceneManager.moleculeGroups[key]) return;

    this.selectedKey = key;
    const group = this.sceneManager.moleculeGroups[key].group;

    group.traverse((child) => {
      if (child.isMesh && child.material && child.material.emissive) {
        child.material.emissive.setHex(0x222222);
      }
    });

    for (const k of Object.keys(this.sceneManager.moleculeGroups)) {
      if (k !== key) {
        this.sceneManager.moleculeGroups[k].group.traverse((child) => {
          if (child.isMesh && child.material && child.material.emissive) {
            child.material.emissive.setHex(0x000000);
          }
        });
      }
    }

    this.updateDistance();
    if (this.onSelectionChange) this.onSelectionChange(key);
  }

  deselectMolecule() {
    for (const k of Object.keys(this.sceneManager.moleculeGroups)) {
      this.sceneManager.moleculeGroups[k].group.traverse((child) => {
        if (child.isMesh && child.material && child.material.emissive) {
          child.material.emissive.setHex(0x000000);
        }
      });
    }
    this.selectedKey = null;
    if (this.onSelectionChange) this.onSelectionChange(null);
  }

  _collectAtoms(group) {
    const atoms = [];
    group.traverse((child) => {
      if (child.isMesh && child.userData.isAtom) {
        const pos = child.userData.originalPosition;
        atoms.push({
          x: pos.x,
          y: pos.y,
          z: pos.z,
          element: child.userData.element,
          atomName: child.userData.atomName,
          serial: child.userData.serial
        });
      }
    });
    return atoms;
  }

  _scheduleDistanceCalc() {
    const now = performance.now();

    if (this._worker) {
      if (this._workerPending) {
        this._workerQueued = true;
        return;
      }

      const elapsed = now - this._lastCalcTime;
      if (elapsed < this._calcThrottleMs) {
        setTimeout(() => this._scheduleDistanceCalc(), this._calcThrottleMs - elapsed);
        return;
      }

      this._updateDistanceAsync();
    } else {
      if (now - this._lastCalcTime >= this._calcThrottleMs) {
        this._updateDistanceSync();
      } else {
        setTimeout(() => this._updateDistanceSync(), this._calcThrottleMs);
      }
    }
  }

  _updateDistanceAsync() {
    const keys = Object.keys(this.sceneManager.moleculeGroups);
    if (keys.length < 2) {
      this.minDistance = null;
      this.atomAInfo = null;
      this.atomBInfo = null;
      if (this.onDistanceUpdate) this.onDistanceUpdate(null);
      return;
    }

    const groupA = this.sceneManager.moleculeGroups[keys[0]].group;
    const groupB = this.sceneManager.moleculeGroups[keys[1]].group;

    groupA.updateMatrixWorld(true);
    groupB.updateMatrixWorld(true);

    if (!this._cachedAtoms.A || this._cachedAtoms.A.length === 0) {
      this._cachedAtoms.A = this._collectAtoms(groupA);
    }
    if (!this._cachedAtoms.B || this._cachedAtoms.B.length === 0) {
      this._cachedAtoms.B = this._collectAtoms(groupB);
    }

    this._workerPending = true;
    this._lastCalcTime = performance.now();

    this._worker.postMessage({
      atomsA: this._cachedAtoms.A,
      atomsB: this._cachedAtoms.B,
      matrixA: groupA.matrixWorld.elements.slice(),
      matrixB: groupB.matrixWorld.elements.slice()
    });
  }

  _updateDistanceSync() {
    const keys = Object.keys(this.sceneManager.moleculeGroups);
    if (keys.length < 2) {
      this.minDistance = null;
      this.atomAInfo = null;
      this.atomBInfo = null;
      if (this.onDistanceUpdate) this.onDistanceUpdate(null);
      return;
    }

    const groupA = this.sceneManager.moleculeGroups[keys[0]].group;
    const groupB = this.sceneManager.moleculeGroups[keys[1]].group;

    const worldPosA = new THREE.Vector3();
    const worldPosB = new THREE.Vector3();

    let minDist = Infinity;
    let closestA = null;
    let closestB = null;

    const atomsA = [];
    groupA.traverse((child) => {
      if (child.isMesh && child.userData.isAtom) atomsA.push(child);
    });

    const atomsB = [];
    groupB.traverse((child) => {
      if (child.isMesh && child.userData.isAtom) atomsB.push(child);
    });

    for (const a of atomsA) {
      a.getWorldPosition(worldPosA);
      for (const b of atomsB) {
        b.getWorldPosition(worldPosB);
        const dist = worldPosA.distanceTo(worldPosB);
        if (dist < minDist) {
          minDist = dist;
          closestA = a;
          closestB = b;
        }
      }
    }

    if (closestA && closestB) {
      this.minDistance = minDist;
      this.atomAInfo = {
        element: closestA.userData.element,
        atomName: closestA.userData.atomName,
        serial: closestA.userData.serial
      };
      this.atomBInfo = {
        element: closestB.userData.element,
        atomName: closestB.userData.atomName,
        serial: closestB.userData.serial
      };

      if (this.onDistanceUpdate) {
        this.onDistanceUpdate({
          distance: minDist,
          atomA: this.atomAInfo,
          atomB: this.atomBInfo
        });
      }
    }

    this._lastCalcTime = performance.now();
  }

  updateDistance() {
    this._cachedAtoms = { A: null, B: null };
    this._scheduleDistanceCalc();
  }

  dispose() {
    const dom = this.sceneManager.renderer.domElement;
    dom.removeEventListener('pointerdown', this._onPointerDown);
    dom.removeEventListener('pointermove', this._onPointerMove);
    dom.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);

    if (this._worker) {
      this._worker.terminate();
      this._worker = null;
    }
  }
}

export { DockingTool };
