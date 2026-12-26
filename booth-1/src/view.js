export const VW = 1280, VH = 720;
export const BLEED = 340; // scenery painted past each side of the 1280-wide table, for wide windows
const fit = Math.min(innerWidth / VW, innerHeight / VH);
export const view = { scale: Math.min(2, Math.max(1, Math.ceil(fit * (devicePixelRatio || 1) * 4) / 4)) };
export function setup(scene) { // the canvas fills the window; the table sits in the middle of it
  const cam = scene.cameras.main, fitCam = () => { const { width, height } = scene.scale.gameSize; cam.setSize(width, height).setOrigin(0, 0).setZoom(view.scale).setScroll((VW - width / view.scale) / 2, (VH - height / view.scale) / 2); };
  fitCam(); scene.scale.on('resize', fitCam); scene.events.once('shutdown', () => scene.scale.off('resize', fitCam)); scene.input.mouse?.disableContextMenu();
}
export const cover = (scene, color, alpha, depth) => scene.add.rectangle(-2000, -1500, VW + 4000, VH + 3000, color, alpha).setOrigin(0).setDepth(depth); // hides the whole window
