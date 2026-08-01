/**
 * Load bundled MindStage IIFE once, expose as ESM.
 * Bundle is local (no CDN).
 */

let loadPromise = null;

function sdkFromGlobal() {
  const g = typeof globalThis !== 'undefined' ? globalThis : window;
  return g.MindStageSDK || null;
}

export function loadMindStageSdk() {
  const existing = sdkFromGlobal();
  if (existing?.renderMindMapFromJSON) return Promise.resolve(existing);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('./mindstage-sdk.min.js', import.meta.url).href;
    script.async = true;
    script.onload = () => {
      const sdk = sdkFromGlobal();
      if (!sdk?.renderMindMapFromJSON) {
        reject(new Error('MindStageSDK global missing after script load'));
        return;
      }
      resolve(sdk);
    };
    script.onerror = () => reject(new Error('failed to load vendor/mindstage/mindstage-sdk.min.js'));
    document.head.appendChild(script);
  });

  return loadPromise;
}
