import * as THREE from 'three';
import { SceneManager } from './scene.js';
import { MoleculeRenderer } from './moleculeRenderer.js';
import { loadPDBFromFile, parsePDB } from './moleculeLoader.js';
import { DockingTool } from './dockingTool.js';
import { UIController } from './ui.js';
import { DEMO_MOLECULES } from './demoData.js';
import { ScreenshotExporter } from './screenshotExporter.js';

class App {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.sceneManager = new SceneManager(this.container);
    this.ui = new UIController();
    this.dockingTool = new DockingTool(this.sceneManager);

    this.renderers = {};
    this.renderOptions = {
      atomScale: 1.0,
      bondRadius: 0.08,
      renderMode: 'ball-stick',
      showAtoms: true,
      showBonds: true,
      showSurface: false,
      surfaceResolution: 48,
      probeRadius: 1.4,
      surfaceOpacity: 0.6,
      potentialColorMap: false
    };

    this.screenshotExporter = new ScreenshotExporter(
      this.sceneManager.renderer,
      this.sceneManager.camera,
      this.sceneManager.scene
    );

    this._setupUI();
    this._setupDocking();
    this._loadDemo();
  }

  _setupUI() {
    this.ui.on('onFileLoadA', (file) => this._loadMolecule('A', file));
    this.ui.on('onFileLoadB', (file) => this._loadMolecule('B', file));
    this.ui.on('onLoadDemo', () => this._loadDemo());

    this.ui.on('onAtomScaleChange', (val) => {
      this.renderOptions.atomScale = val;
      this._rebuildAll();
    });

    this.ui.on('onBondRadiusChange', (val) => {
      this.renderOptions.bondRadius = val;
      this._rebuildAll();
    });

    this.ui.on('onRenderModeChange', (val) => {
      this.renderOptions.renderMode = val;
      this._rebuildAll();
    });

    this.ui.on('onShowSurfaceChange', (val) => {
      this.renderOptions.showSurface = val;
      this._updateSurfaceOptions();
    });

    this.ui.on('onShowAtomsChange', (val) => {
      this.renderOptions.showAtoms = val;
      this._updateSurfaceOptions();
    });

    this.ui.on('onShowBondsChange', (val) => {
      this.renderOptions.showBonds = val;
      this._updateSurfaceOptions();
    });

    this.ui.on('onSurfaceResolutionChange', (val) => {
      this.renderOptions.surfaceResolution = val;
      if (this.renderOptions.showSurface) {
        this._updateSurfaceOptions();
      }
    });

    this.ui.on('onProbeRadiusChange', (val) => {
      this.renderOptions.probeRadius = val;
      if (this.renderOptions.showSurface) {
        this._updateSurfaceOptions();
      }
    });

    this.ui.on('onSurfaceOpacityChange', (val) => {
      this.renderOptions.surfaceOpacity = val;
      for (const key of Object.keys(this.renderers)) {
        this.renderers[key].setSurfaceOpacity(val);
      }
    });

    this.ui.on('onPotentialColorChange', (val) => {
      this.renderOptions.potentialColorMap = val;
      if (this.renderOptions.showSurface) {
        this._updateSurfaceOptions();
      }
    });

    this.ui.on('onScreenshot', (scale) => {
      this._takeScreenshot(scale);
    });
  }

  _setupDocking() {
    this.dockingTool.onDistanceUpdate = (info) => {
      this.ui.setDistance(info);
    };

    this.dockingTool.onSelectionChange = (key) => {
      this.ui.setSelected(key);
    };
  }

  async _loadMolecule(key, file) {
    this.ui.setStatus(`正在加载分子 ${key}...`, 'info');

    try {
      const data = await loadPDBFromFile(file);
      this._buildMolecule(key, data);
      this.ui.setStatus(`分子 ${key} 加载成功，${data.atoms.length} 个原子，${data.bonds.length} 个键`, 'active');
    } catch (err) {
      console.error(err);
      this.ui.setStatus(`加载失败: ${err.message}`, 'error');
    }
  }

  _buildMolecule(key, data) {
    this.sceneManager.removeMolecule(key);

    const renderer = new MoleculeRenderer(data, this.renderOptions);
    renderer.center();

    if (key === 'B' && this.renderers.A) {
      const boxA = this.renderers.A.getBoundingBox();
      const boxB = renderer.getBoundingBox();
      const sizeA = new THREE.Vector3();
      boxA.getSize(sizeA);
      const sizeB = new THREE.Vector3();
      boxB.getSize(sizeB);
      const offset = Math.max(sizeA.x, sizeA.y, sizeA.z) / 2 +
                     Math.max(sizeB.x, sizeB.y, sizeB.z) / 2 + 5;
      renderer.group.position.x = offset;
    }

    this.sceneManager.addMolecule(key, renderer);
    this.renderers[key] = renderer;
    this.sceneManager.frameAll();
    this.dockingTool.updateDistance();
  }

  _rebuildAll() {
    for (const key of Object.keys(this.renderers)) {
      const oldRenderer = this.renderers[key];
      const data = oldRenderer.data;
      const position = oldRenderer.group.position.clone();

      this.sceneManager.removeMolecule(key);

      const newRenderer = new MoleculeRenderer(data, this.renderOptions);
      newRenderer.group.position.copy(position);

      this.sceneManager.addMolecule(key, newRenderer);
      this.renderers[key] = newRenderer;
    }
    this.dockingTool.updateDistance();
  }

  _loadDemo() {
    this.sceneManager.clearMolecules();
    this.renderers = {};

    const dataA = parsePDB(DEMO_MOLECULES.ethanol);
    const dataB = parsePDB(DEMO_MOLECULES.benzene);

    this._buildMolecule('A', dataA);
    this._buildMolecule('B', dataB);

    this.ui.setStatus('已加载示例分子: 乙醇 (A) & 苯 (B)', 'active');
  }

  _updateSurfaceOptions() {
    for (const key of Object.keys(this.renderers)) {
      this.renderers[key].updateOptions({
        showSurface: this.renderOptions.showSurface,
        showAtoms: this.renderOptions.showAtoms,
        showBonds: this.renderOptions.showBonds,
        surfaceResolution: this.renderOptions.surfaceResolution,
        probeRadius: this.renderOptions.probeRadius,
        surfaceOpacity: this.renderOptions.surfaceOpacity,
        potentialColorMap: this.renderOptions.potentialColorMap
      });
    }
  }

  async _takeScreenshot(scale = 1) {
    this.ui.setStatus('正在生成截图...', 'info');

    try {
      const filename = `molecule_view_${new Date().toISOString().slice(0, 10)}.png`;

      const dataURL = this.screenshotExporter.captureCurrentView({
        scale,
        transparent: false,
        filename
      });

      this.ui.setStatus(`截图已导出: ${filename}`, 'active');
    } catch (err) {
      console.error('截图失败:', err);
      this.ui.setStatus(`截图失败: ${err.message}`, 'error');
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new App();
});
