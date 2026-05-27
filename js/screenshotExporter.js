import * as THREE from 'three';

class ScreenshotExporter {
  constructor(renderer, camera, scene) {
    this.renderer = renderer;
    this.camera = camera;
    this.scene = scene;
  }

  captureCurrentView(options = {}) {
    const {
      scale = 2,
      transparent = false,
      filename = `molecule_${Date.now()}.png`
    } = options;

    const canvas = this.renderer.domElement;
    const width = canvas.width;
    const height = canvas.height;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width * scale;
    tempCanvas.height = height * scale;
    const ctx = tempCanvas.getContext('2d');

    const originalSize = new THREE.Vector2();
    this.renderer.getSize(originalSize);
    const originalClearAlpha = this.renderer.getClearAlpha();
    const originalClearColor = this.renderer.getClearColor(new THREE.Color());
    const originalPixelRatio = this.renderer.getPixelRatio();

    try {
      this.renderer.setPixelRatio(scale);
      this.renderer.setSize(width, height, false);

      if (transparent) {
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.setClearAlpha(0);
      }

      this.renderer.preserveDrawingBuffer = true;
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);

      ctx.drawImage(
        canvas,
        0, 0, width * scale, height * scale
      );

      const dataURL = tempCanvas.toDataURL('image/png');
      this._download(dataURL, filename);

      return dataURL;
    } finally {
      this.renderer.setPixelRatio(originalPixelRatio);
      this.renderer.setSize(originalSize.x, originalSize.y, false);
      this.renderer.setClearColor(originalClearColor, originalClearAlpha);
      this.renderer.preserveDrawingBuffer = false;
    }
  }

  capturePNG(options = {}) {
    const {
      width = 1920,
      height = 1080,
      transparent = false,
      filename = `molecule_${Date.now()}.png`
    } = options;

    const originalSize = new THREE.Vector2();
    this.renderer.getSize(originalSize);
    const originalAspect = this.camera.aspect;
    const originalClearAlpha = this.renderer.getClearAlpha();
    const originalClearColor = this.renderer.getClearColor(new THREE.Color());

    const aspect = width / height;

    try {
      this.renderer.setSize(width, height, false);
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();

      if (transparent) {
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.setClearAlpha(0);
      }

      this.renderer.preserveDrawingBuffer = true;
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);

      const dataURL = this.renderer.domElement.toDataURL('image/png');
      this._download(dataURL, filename);

      return dataURL;
    } finally {
      this.renderer.setSize(originalSize.x, originalSize.y, false);
      this.camera.aspect = originalAspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setClearColor(originalClearColor, originalClearAlpha);
      this.renderer.preserveDrawingBuffer = false;
    }
  }

  _download(dataURL, filename) {
    const link = document.createElement('a');
    link.href = dataURL;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export { ScreenshotExporter };
