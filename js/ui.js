class UIController {
  constructor() {
    this.elements = {};
    this._cacheElements();
    this._bindEvents();
    this.callbacks = {};
  }

  _cacheElements() {
    this.elements = {
      fileInputA: document.getElementById('file-input-a'),
      fileInputB: document.getElementById('file-input-b'),
      demoBtn: document.getElementById('demo-btn'),
      atomScale: document.getElementById('atom-scale'),
      atomScaleVal: document.getElementById('atom-scale-val'),
      bondRadius: document.getElementById('bond-radius'),
      bondRadiusVal: document.getElementById('bond-radius-val'),
      renderMode: document.getElementById('render-mode'),
      distanceValue: document.getElementById('distance-value'),
      atomAInfo: document.getElementById('atom-a-info'),
      atomBInfo: document.getElementById('atom-b-info'),
      statusBar: document.getElementById('status-bar'),
      showSurface: document.getElementById('show-surface'),
      showAtoms: document.getElementById('show-atoms'),
      showBonds: document.getElementById('show-bonds'),
      surfaceResolution: document.getElementById('surface-resolution'),
      probeRadius: document.getElementById('probe-radius'),
      probeRadiusVal: document.getElementById('probe-radius-val'),
      surfaceOpacity: document.getElementById('surface-opacity'),
      surfaceOpacityVal: document.getElementById('surface-opacity-val'),
      potentialColor: document.getElementById('potential-color'),
      screenshotBtn: document.getElementById('screenshot-btn'),
      screenshotHdBtn: document.getElementById('screenshot-hd-btn')
    };
  }

  _bindEvents() {
    this.elements.atomScale.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.elements.atomScaleVal.textContent = val.toFixed(1);
      if (this.callbacks.onAtomScaleChange) this.callbacks.onAtomScaleChange(val);
    });

    this.elements.bondRadius.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.elements.bondRadiusVal.textContent = val.toFixed(2);
      if (this.callbacks.onBondRadiusChange) this.callbacks.onBondRadiusChange(val);
    });

    this.elements.renderMode.addEventListener('change', (e) => {
      if (this.callbacks.onRenderModeChange) this.callbacks.onRenderModeChange(e.target.value);
    });

    this.elements.fileInputA.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && this.callbacks.onFileLoadA) this.callbacks.onFileLoadA(file);
    });

    this.elements.fileInputB.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && this.callbacks.onFileLoadB) this.callbacks.onFileLoadB(file);
    });

    this.elements.demoBtn.addEventListener('click', () => {
      if (this.callbacks.onLoadDemo) this.callbacks.onLoadDemo();
    });

    this.elements.showSurface.addEventListener('change', (e) => {
      if (this.callbacks.onShowSurfaceChange) {
        this.callbacks.onShowSurfaceChange(e.target.checked);
      }
    });

    this.elements.showAtoms.addEventListener('change', (e) => {
      if (this.callbacks.onShowAtomsChange) {
        this.callbacks.onShowAtomsChange(e.target.checked);
      }
    });

    this.elements.showBonds.addEventListener('change', (e) => {
      if (this.callbacks.onShowBondsChange) {
        this.callbacks.onShowBondsChange(e.target.checked);
      }
    });

    this.elements.surfaceResolution.addEventListener('change', (e) => {
      if (this.callbacks.onSurfaceResolutionChange) {
        this.callbacks.onSurfaceResolutionChange(parseInt(e.target.value));
      }
    });

    this.elements.probeRadius.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.elements.probeRadiusVal.textContent = val.toFixed(1);
    });

    this.elements.probeRadius.addEventListener('change', (e) => {
      const val = parseFloat(e.target.value);
      if (this.callbacks.onProbeRadiusChange) {
        this.callbacks.onProbeRadiusChange(val);
      }
    });

    this.elements.surfaceOpacity.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.elements.surfaceOpacityVal.textContent = val.toFixed(2);
      if (this.callbacks.onSurfaceOpacityChange) {
        this.callbacks.onSurfaceOpacityChange(val);
      }
    });

    this.elements.potentialColor.addEventListener('change', (e) => {
      if (this.callbacks.onPotentialColorChange) {
        this.callbacks.onPotentialColorChange(e.target.checked);
      }
    });

    this.elements.screenshotBtn.addEventListener('click', () => {
      if (this.callbacks.onScreenshot) this.callbacks.onScreenshot(1);
    });

    this.elements.screenshotHdBtn.addEventListener('click', () => {
      if (this.callbacks.onScreenshot) this.callbacks.onScreenshot(2);
    });
  }

  on(event, callback) {
    this.callbacks[event] = callback;
  }

  setDistance(info) {
    if (!info) {
      this.elements.distanceValue.textContent = '-- Å';
      this.elements.distanceValue.classList.remove('active', 'warn', 'danger');
      this.elements.atomAInfo.textContent = '--';
      this.elements.atomBInfo.textContent = '--';
      return;
    }

    this.elements.distanceValue.textContent = `${info.distance.toFixed(3)} Å`;
    this.elements.distanceValue.classList.remove('active', 'warn', 'danger');

    if (info.distance < 1.5) {
      this.elements.distanceValue.classList.add('danger');
    } else if (info.distance < 2.5) {
      this.elements.distanceValue.classList.add('warn');
    } else {
      this.elements.distanceValue.classList.add('active');
    }

    this.elements.atomAInfo.textContent = `${info.atomA.atomName} (#${info.atomA.serial})`;
    this.elements.atomBInfo.textContent = `${info.atomB.atomName} (#${info.atomB.serial})`;
  }

  setStatus(message, type = 'info') {
    this.elements.statusBar.textContent = message;
    this.elements.statusBar.className = 'status-bar ' + type;
  }

  setSelected(key) {
    if (key) {
      this.setStatus(`已选中分子 ${key.toUpperCase()}，按住 Shift 拖拽可移动`, 'info');
    } else {
      this.setStatus('就绪', 'info');
    }
  }

  reset() {
    this.elements.fileInputA.value = '';
    this.elements.fileInputB.value = '';
    this.elements.atomScale.value = '1';
    this.elements.atomScaleVal.textContent = '1.0';
    this.elements.bondRadius.value = '0.08';
    this.elements.bondRadiusVal.textContent = '0.08';
    this.elements.renderMode.value = 'ball-stick';
    this.elements.showSurface.checked = false;
    this.elements.showAtoms.checked = true;
    this.elements.showBonds.checked = true;
    this.elements.surfaceResolution.value = '48';
    this.elements.probeRadius.value = '1.4';
    this.elements.probeRadiusVal.textContent = '1.4';
    this.elements.surfaceOpacity.value = '0.6';
    this.elements.surfaceOpacityVal.textContent = '0.6';
    this.elements.potentialColor.checked = false;
    this.setDistance(null);
    this.setStatus('就绪', 'info');
  }
}

export { UIController };
