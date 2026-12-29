import { createPelicanGame } from '../js/game.js';

const canvas = document.getElementById('game');
const $ = (id) => document.getElementById(id);

function applyHud(hud) {
  $('score').textContent = hud.score;
  $('coins').textContent = hud.coins;
  $('distance').textContent = hud.distance;
  $('smashes').textContent = hud.smashes;
  $('best').textContent = hud.best;
  $('ready-best').textContent = hud.readyBest;
  $('speed-val').textContent = hud.speed;
  $('energy-fill').style.width = hud.energy + '%';
  $('energy-fill').classList.toggle('low', hud.energyLow);
  $('combo').textContent = hud.combo;
  $('combo').classList.toggle('on', hud.comboOn);
  $('toast').textContent = hud.toast;
  $('toast').classList.toggle('on', hud.toastOn);
  $('flash').classList.toggle('on', hud.flash);
  $('speed-lines').classList.toggle('on', hud.lines);
  $('ready-screen').classList.toggle('hidden', hud.readyHidden);
  $('over-screen').classList.toggle('hidden', hud.overHidden);
  $('pause-screen').classList.toggle('hidden', hud.pauseHidden);
  $('error-screen').classList.toggle('hidden', hud.errorHidden);
  $('error-msg').textContent = hud.errorMsg;
  $('final-score').textContent = hud.finalScore;
  $('final-coins').textContent = hud.finalCoins;
  $('final-distance').textContent = hud.finalDistance;
  $('final-best').textContent = hud.finalBest;
  $('final-smashes').textContent = hud.finalSmashes;
  $('over-title').textContent = hud.overTitle;
  $('new-record').classList.toggle('hidden', !hud.newRecord);
  $('btn-free').textContent = hud.freeLabel;
  $('btn-free').classList.toggle('active', hud.freeCam);
  [...$('lives').children].forEach((el, i) => el.classList.toggle('lost', i >= hud.lives));
  $('fx-layer').innerHTML = hud.pops.map(p =>
    `<div class="pop" style="left:${p.left};top:${p.top};color:${p.color}">${p.text}</div>`
  ).join('');
}

function bindHold(el, down, up) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); down(); });
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
}

const game = createPelicanGame({
  canvas,
  storage: {
    get: (key) => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
  },
  getSize: () => ({ width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio || 1 }),
  onHud: applyHud,
});

window.PelicanRide = game;
window.addEventListener('resize', () => game.resize());
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  game.onKeyDown(e.code);
});
window.addEventListener('keyup', (e) => game.onKeyUp(e.code));
window.addEventListener('blur', () => game.clearKeys());

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => game.pointerDown(e));
canvas.addEventListener('pointermove', (e) => game.pointerMove(e));
canvas.addEventListener('pointerup', (e) => game.pointerUp(e));
canvas.addEventListener('pointercancel', (e) => game.pointerUp(e));
canvas.addEventListener('wheel', (e) => { e.preventDefault(); game.zoomBy(e.deltaY * 0.0012); }, { passive: false });

bindHold($('btn-left'), () => game.setHold('left', true), () => game.setHold('left', false));
bindHold($('btn-right'), () => game.setHold('right', true), () => game.setHold('right', false));
bindHold($('btn-boost'), () => game.setHold('boost', true), () => game.setHold('boost', false));
$('btn-jump').addEventListener('pointerdown', (e) => { e.preventDefault(); game.jump(); });
$('btn-cam').addEventListener('click', () => game.cycleCamera());
$('btn-free').addEventListener('click', () => game.toggleFreeCam());
$('btn-reset').addEventListener('click', () => game.resetOrbit());
$('btn-pause').addEventListener('click', () => game.pause());
$('btn-start').addEventListener('click', () => game.start());
$('btn-restart').addEventListener('click', () => game.start());
$('btn-resume').addEventListener('click', () => game.pause());
