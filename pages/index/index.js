import { prepareCanvas, readWindowSize } from '../../libs/adapter.js';
import { createPelicanGame } from '../../js/game.js';

const emptyHud = {
  score: '0', coins: '0', distance: '0', smashes: '0', best: '0', readyBest: '0',
  lives: 3, healIndex: -1, combo: '', comboOn: false, toast: '', toastOn: false,
  energy: 100, energyLow: false, speed: '0 km/h', flash: false, lines: false,
  pops: [], readyHidden: false, overHidden: true, pauseHidden: true, errorHidden: true,
  errorMsg: '', finalScore: '0', finalCoins: '0', finalDistance: '0 m', finalBest: '0',
  finalSmashes: '0', newRecord: false, overTitle: '骑得不错', freeCam: false, freeLabel: '自由',
};

function touchPoint(t) {
  return {
    pointerId: t.identifier,
    clientX: t.clientX != null ? t.clientX : t.x,
    clientY: t.clientY != null ? t.clientY : t.y,
    button: 0,
  };
}

function pinchDistance(touches) {
  const a = touchPoint(touches[0]);
  const b = touchPoint(touches[1]);
  const dx = a.clientX - b.clientX;
  const dy = a.clientY - b.clientY;
  return Math.hypot(dx, dy);
}

Page({
  data: {
    hud: emptyHud,
    safeTop: 20,
    safeBottom: 12,
    toolbarTop: 98,
    bottomPad: 108,
    holdLeft: false,
    holdRight: false,
    holdBoost: false,
  },

  onLoad() {
    this.game = null;
    this.pinchStart = 0;
    this.canvasReady = false;
  },

  onReady() {
    this.boot();
  },

  onShow() {
    if (this.game) this.game.resize();
  },

  onHide() {
    if (this.game) this.game.hide();
  },

  onUnload() {
    if (this.game) this.game.destroy();
    this.game = null;
  },

  onResize() {
    this.layout();
    if (this.game) this.game.resize();
  },

  layout() {
    const size = readWindowSize();
    let capsuleBottom = size.safeTop + 32;
    try {
      const rect = wx.getMenuButtonBoundingClientRect();
      if (rect && rect.bottom) capsuleBottom = rect.bottom;
    } catch (e) { /* 开发者工具偶发取不到胶囊 */ }
    this.setData({
      safeTop: Math.max(size.safeTop, 12),
      safeBottom: Math.max(size.safeBottom, 10),
      toolbarTop: capsuleBottom + 86,
      bottomPad: 96 + Math.max(size.safeBottom, 10),
    });
    return size;
  },

  boot() {
    const size = this.layout();
    this.createSelectorQuery()
      .select('#game')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          this.setData({
            'hud.errorHidden': false,
            'hud.errorMsg': '无法创建画布，请升级微信后重试。',
          });
          return;
        }
        const canvas = prepareCanvas(res[0].node);
        const width = res[0].width || size.width;
        const height = res[0].height || size.height;
        canvas.width = width * size.dpr;
        canvas.height = height * size.dpr;

        this.game = createPelicanGame({
          canvas,
          storage: {
            get(key) {
              try { return wx.getStorageSync(key); } catch (e) { return ''; }
            },
            set(key, value) {
              try { wx.setStorageSync(key, value); } catch (e) { /* 忽略写入失败 */ }
            },
          },
          getSize: () => {
            const next = readWindowSize();
            return { width: next.width, height: next.height, dpr: next.dpr };
          },
          raf: (cb) => canvas.requestAnimationFrame(cb),
          caf: (id) => canvas.cancelAnimationFrame(id),
          onHud: (hud) => this.setData({ hud }),
        });
        this.canvasReady = true;
      });
  },

  onStart() { if (this.game) this.game.start(); },
  onJump() { if (this.game) this.game.jump(); },
  onCam() { if (this.game) this.game.cycleCamera(); },
  onFree() { if (this.game) this.game.toggleFreeCam(); },
  onReset() { if (this.game) this.game.resetOrbit(); },
  onPause() { if (this.game) this.game.pause(); },

  onHoldLeft() { this.setData({ holdLeft: true }); if (this.game) this.game.setHold('left', true); },
  onReleaseLeft() { this.setData({ holdLeft: false }); if (this.game) this.game.setHold('left', false); },
  onHoldRight() { this.setData({ holdRight: true }); if (this.game) this.game.setHold('right', true); },
  onReleaseRight() { this.setData({ holdRight: false }); if (this.game) this.game.setHold('right', false); },
  onHoldBoost() { this.setData({ holdBoost: true }); if (this.game) this.game.setHold('boost', true); },
  onReleaseBoost() { this.setData({ holdBoost: false }); if (this.game) this.game.setHold('boost', false); },

  onTouchStart(e) {
    if (!this.game) return;
    const touches = e.touches || [];
    if (touches.length >= 2) {
      this.pinchStart = pinchDistance(touches);
      this.game.pointerUp();
      return;
    }
    if (touches[0]) this.game.pointerDown(touchPoint(touches[0]));
  },

  onTouchMove(e) {
    if (!this.game) return;
    const touches = e.touches || [];
    if (touches.length >= 2) {
      const dist = pinchDistance(touches);
      if (this.pinchStart) this.game.zoomBy((this.pinchStart - dist) * 0.004);
      this.pinchStart = dist;
      return;
    }
    if (touches[0]) this.game.pointerMove(touchPoint(touches[0]));
  },

  onTouchEnd(e) {
    if (!this.game) return;
    const changed = (e.changedTouches && e.changedTouches[0]) || null;
    this.game.pointerUp(changed ? touchPoint(changed) : null);
    if (!e.touches || e.touches.length < 2) this.pinchStart = 0;
  },
});
