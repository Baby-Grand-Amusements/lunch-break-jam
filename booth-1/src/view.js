export const VW = 1280, VH = 720;
const fit = Math.min(innerWidth / VW, innerHeight / VH);
export const view = { scale: Math.min(2, Math.max(1, Math.ceil(fit * (devicePixelRatio || 1) * 4) / 4)) };
export function setup(scene) { scene.cameras.main.setOrigin(0, 0).setZoom(view.scale); scene.input.mouse?.disableContextMenu(); }
