/**
 * 微信小程序运行 Three.js r160 所需的最小浏览器适配。
 * 必须在导入 three.module.js 之前执行。
 */

const g = typeof globalThis !== 'undefined' ? globalThis : (typeof global !== 'undefined' ? global : {});

function isWeChat() {
  return typeof wx !== 'undefined' && typeof wx.createOffscreenCanvas === 'function';
}

function ensureStyle(canvas) {
  if (!canvas.style) canvas.style = {};
  return canvas;
}

function ensureEvents(canvas) {
  if (typeof canvas.addEventListener !== 'function') {
    const listeners = canvas.__pelicanListeners || (canvas.__pelicanListeners = {});
    canvas.addEventListener = (type, fn) => {
      (listeners[type] || (listeners[type] = [])).push(fn);
    };
    canvas.removeEventListener = (type, fn) => {
      const list = listeners[type];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    };
  }
  if (typeof canvas.setAttribute !== 'function') canvas.setAttribute = () => {};
  return canvas;
}

function createOffscreen2D(width = 1, height = 1) {
  const canvas = wx.createOffscreenCanvas({ type: '2d', width, height });
  canvas.width = width;
  canvas.height = height;
  return ensureEvents(ensureStyle(canvas));
}

function installOffscreenCanvas() {
  if (typeof g.OffscreenCanvas === 'function') {
    try {
      if (new g.OffscreenCanvas(1, 1).getContext('2d')) return;
    } catch (e) { /* 继续安装小程序实现 */ }
  }
  g.OffscreenCanvas = function OffscreenCanvas(width, height) {
    return createOffscreen2D(width, height);
  };
}

function installDocument() {
  if (typeof g.document !== 'undefined' && typeof g.document.createElementNS === 'function') return;

  const documentStub = {
    createElementNS(_ns, name) {
      if (String(name).toLowerCase() === 'canvas') return createOffscreen2D(1, 1);
      return { style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {} };
    },
    createElement(name) {
      return documentStub.createElementNS('http://www.w3.org/1999/xhtml', name);
    },
  };
  g.document = documentStub;
}

function installWindow() {
  if (typeof g.window === 'undefined') g.window = g;
  if (typeof g.self === 'undefined') g.self = g;
  if (typeof g.navigator === 'undefined') g.navigator = { userAgent: 'wechat-miniprogram' };
  if (typeof g.performance === 'undefined' || typeof g.performance.now !== 'function') {
    g.performance = { now: () => Date.now() };
  }
  if (typeof g.HTMLCanvasElement === 'undefined') {
    // 保持未定义，让 Three.js 走通用 canvas 路径，避免 instanceof 误判。
  }
}

export function installAdapter() {
  if (!isWeChat()) return false;
  installWindow();
  installDocument();
  installOffscreenCanvas();
  return true;
}

export function prepareCanvas(canvas) {
  if (!canvas) return canvas;
  ensureStyle(canvas);
  ensureEvents(canvas);
  if (typeof canvas.requestAnimationFrame !== 'function' && typeof g.requestAnimationFrame === 'function') {
    canvas.requestAnimationFrame = g.requestAnimationFrame.bind(g);
    canvas.cancelAnimationFrame = g.cancelAnimationFrame.bind(g);
  }
  if (typeof g.requestAnimationFrame !== 'function' && typeof canvas.requestAnimationFrame === 'function') {
    g.requestAnimationFrame = canvas.requestAnimationFrame.bind(canvas);
    g.cancelAnimationFrame = canvas.cancelAnimationFrame.bind(canvas);
    if (g.window) {
      g.window.requestAnimationFrame = g.requestAnimationFrame;
      g.window.cancelAnimationFrame = g.cancelAnimationFrame;
    }
  }
  return canvas;
}

export function readWindowSize() {
  if (typeof wx !== 'undefined' && typeof wx.getWindowInfo === 'function') {
    const info = wx.getWindowInfo();
    return {
      width: info.windowWidth,
      height: info.windowHeight,
      dpr: info.pixelRatio || 1,
      safeTop: (info.safeArea && info.safeArea.top) || info.statusBarHeight || 0,
      safeBottom: info.safeArea ? Math.max(0, info.screenHeight - info.safeArea.bottom) : 0,
    };
  }
  if (typeof wx !== 'undefined' && typeof wx.getSystemInfoSync === 'function') {
    const info = wx.getSystemInfoSync();
    return {
      width: info.windowWidth,
      height: info.windowHeight,
      dpr: info.pixelRatio || 1,
      safeTop: info.statusBarHeight || 0,
      safeBottom: 0,
    };
  }
  return {
    width: g.innerWidth || 375,
    height: g.innerHeight || 667,
    dpr: g.devicePixelRatio || 1,
    safeTop: 0,
    safeBottom: 0,
  };
}

installAdapter();
