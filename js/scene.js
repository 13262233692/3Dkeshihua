import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1117);

    this._setupCamera();
    this._setupRenderer();
    this._setupControls();
    this._setupLights();
    this._setupRaycaster();

    this.moleculeGroups = {};
    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);

    this._animate = this._animate.bind(this);
    this._animate();
  }

  _setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      2000
    );
    this.camera.position.set(0, 0, 30);
  }

  _setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false
    });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);
  }

  _setupControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 500;
    this.controls.target.set(0, 0, 0);
  }

  _setupLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambient);

    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(10, 20, 15);
    directional.castShadow = true;
    this.scene.add(directional);

    const fill = new THREE.DirectionalLight(0x88aaff, 0.3);
    fill.position.set(-10, -5, -10);
    this.scene.add(fill);
  }

  _setupRaycaster() {
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  _animate() {
    requestAnimationFrame(this._animate);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  addMolecule(key, renderer) {
    this.moleculeGroups[key] = renderer;
    this.scene.add(renderer.group);
  }

  removeMolecule(key) {
    if (this.moleculeGroups[key]) {
      this.scene.remove(this.moleculeGroups[key].group);
      this.moleculeGroups[key].dispose();
      delete this.moleculeGroups[key];
    }
  }

  clearMolecules() {
    for (const key of Object.keys(this.moleculeGroups)) {
      this.removeMolecule(key);
    }
  }

  frameAll() {
    const box = new THREE.Box3();
    let hasObjects = false;

    for (const key of Object.keys(this.moleculeGroups)) {
      const group = this.moleculeGroups[key].group;
      const b = new THREE.Box3().setFromObject(group);
      if (hasObjects) {
        box.union(b);
      } else {
        box.copy(b);
        hasObjects = true;
      }
    }

    if (hasObjects) {
      const center = new THREE.Vector3();
      box.getCenter(center);
      this.controls.target.copy(center);

      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      const dist = maxDim * 2.5;

      const dir = new THREE.Vector3(1, 0.8, 1.2).normalize();
      this.camera.position.copy(center).add(dir.multiplyScalar(dist));
      this.camera.near = dist / 100;
      this.camera.far = dist * 10;
      this.camera.updateProjectionMatrix();
    }
  }

  pickObject(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    const allMeshes = [];
    for (const key of Object.keys(this.moleculeGroups)) {
      this.moleculeGroups[key].group.traverse((child) => {
        if (child.isMesh && !child.userData.isSurface) allMeshes.push(child);
      });
    }

    const intersects = this.raycaster.intersectObjects(allMeshes, false);
    return intersects.length > 0 ? intersects[0].object : null;
  }

  getMoleculeKeyFromObject(obj) {
    for (const key of Object.keys(this.moleculeGroups)) {
      const group = this.moleculeGroups[key].group;
      if (obj === group || group.children.includes(obj)) return key;

      let parent = obj.parent;
      while (parent) {
        if (parent === group) return key;
        parent = parent.parent;
      }
    }
    return null;
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.clearMolecules();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}

export { SceneManager };
