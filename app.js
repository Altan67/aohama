import { makeScene } from './scene.js';
import { viewpoint, views, walk, clamp, cycle, phase, inTrain, timetable } from './walk.js';
import { Journey, trainViews, rideView, windowView } from './journey.js';
import { ambience } from './sound.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#scene'),
  dialog = $('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const aspect = () => innerWidth / innerHeight;
let index = ['quai', 'baie', 'gare', 'portes'].indexOf(params.get('vue'));
const windowSeat = params.get('vue') === 'fenetre';
const carriage = windowSeat || params.get('vue') === 'rame';
const nearDoor = params.get('vue') === 'trajet';
const initialStation = Number(params.get('gare') === 'minami');
if (index < 0) index = nearDoor ? 3 : 0;
const journey = new Journey();
let interior = 0;
let lastDisplay = '';
let view = viewpoint(index, aspect()),
  // The train approaches in the opening view. A still frame starts at the stop.
  time =
    !reduced && index === 0 && params.get('heure') !== 'nuit'
      ? cycle - 5.4
      : index === 3
        ? reduced
          ? 3.403
          : 0.48
        : 0,
  mode = Number(params.get('heure') === 'nuit'),
  night = mode,
  shower = Number(params.get('meteo') === 'pluie'),
  rain = shower;
let running = !reduced,
  audio = null,
  audible = false,
  dirty = true,
  free = false;
if (carriage) time = windowSeat ? 26.1 : 22;
if (nearDoor) time = 6.83;
let toastTimer;
function notify(text) {
  const node = $('#toast');
  node.textContent = text;
  node.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('visible'), 1900);
}
function used() {
  document.body.classList.add('used');
  free = dirty = true;
}
function toggleHUD() {
  const hidden = document.body.classList.toggle('quiet');
  $('.hud').inert = hidden;
  if (hidden) canvas.focus({ preventScroll: true });
}
function label(button, name, icon, shortcut) {
  const target = $(button);
  target.setAttribute('aria-label', name);
  target.title = name + ' (' + shortcut + ')';
  target.querySelector('use').setAttribute('href', '#' + icon);
}
function lighting(value) {
  mode = value;
  $('#day').setAttribute('aria-pressed', String(!mode));
  $('#night').setAttribute('aria-pressed', String(!!mode));
  $('.time').textContent = mode ? '20:15' : '18:42';
  if (reduced || !running) night = mode;
  dirty = true;
}
function weather(value) {
  shower = value;
  $('#rain').setAttribute('aria-pressed', String(!!value));
  const label = value ? 'Nuit' : 'Nuit et feux d’artifice';
  $('#night').setAttribute('aria-label', label);
  $('#night').title = label + ' (T)';
  $('#rain').title = (value ? 'Arrêter la pluie' : 'Activer la pluie') + ' (G)';
  if (reduced || !running) rain = value;
  dirty = true;
}
function setView(i, station = view.station || 0) {
  journey.reset();
  free = false;
  index = i;
  view = { ...viewpoint(index, aspect(), station), station };
  $('#angle span').textContent = views[i].name;
  $('#angle').setAttribute(
    'aria-label',
    views[i].name + '. Voir ' + views[(i + 1) % views.length].name.toLowerCase(),
  );
  dirty = true;
}
function refreshJourney() {
  const info = journey.info(view, time);
  const { aboard, approach, action, stop, end, remaining, rolling, progress, active } = info;
  if (aboard && journey.scenic && phase(time) > 22 && !reduced) interior = 1;
  const place = aboard && !approach ? end : stop;
  const t = phase(time);
  const event = aboard
    ? rolling
      ? 'Arrivée dans ' + remaining + ' s'
      : approach
        ? t < 1.88
          ? 'Ouverture'
          : 'À quai'
        : 'Départ dans ' + Math.ceil(18 - t) + ' s'
    : 'Ligne côtière';
  if (aboard) $('#track').style.setProperty('--along', (approach ? 100 : progress * 100).toFixed(2) + '%');
  const key = [place.code, action, event, info.skip, interior, index, approach, aboard, active].join('/');
  if (key === lastDisplay) return;
  lastDisplay = key;
  document.body.classList.toggle('aboard', aboard);
  document.body.classList.toggle('guiding', !!journey.guide);
  $('h1').firstChild.nodeValue = place.name;
  $('h1 span').innerHTML = place.kana[0] + '<br>' + place.kana[1];
  $('#event').textContent = event;
  $('#service').hidden = $('#track').hidden = !aboard;
  $('#service').textContent = approach ? 'Arrêt • AO ' + place.code : 'Prochain arrêt • AO ' + place.code;
  $('#travel span').textContent = action;
  $('#travel').classList.toggle('active', active);
  $('#travel use').setAttribute('href', active ? '#close' : '#rail');
  $('#travel').title = (active ? 'Annuler' : action) + ' (E)';
  $('#travel').setAttribute('aria-label', active ? action + '. Annuler' : action);
  $('#skip').hidden = !info.skip;
  const names = aboard ? trainViews : views.map((v) => v.name),
    n = aboard ? interior : index;
  $('#angle span').textContent = names[n];
  $('#angle').setAttribute('aria-label', names[n] + '. Voir ' + names[(n + 1) % names.length].toLowerCase());
}
function syncPlayback() {
  label(
    '#motion',
    running ? 'Mettre en pause' : 'Reprendre l’animation',
    running ? 'pause' : 'play',
    'Espace',
  );
  label('#audio', audible ? 'Couper le son' : 'Activer le son', audible ? 'sound' : 'mute', 'M');
  audio?.active(running && audible && !dialog.open && !document.hidden);
  dirty = true;
}
$('#rain').onclick = () => weather(1 - shower);
$('#day').onclick = () => lighting(0);
$('#night').onclick = () => lighting(1);
$('#angle').onclick = () => {
  if (!inTrain(view)) return setView((index + 1) % views.length);
  interior = (interior + 1) % trainViews.length;
  journey.face(view, time, interior);
  used();
};
$('#travel').onclick = () => {
  clearInput();
  used();
  time = journey.start(view, time);
  if (journey.booked) notify('Descente automatique au prochain arrêt');
  if (journey.guide?.boarding) interior = 0;
  running = true;
  syncPlayback();
  refreshJourney();
  canvas.focus({ preventScroll: true });
};
$('#skip').onclick = () => {
  if (!journey.info(view, time).skip) return;
  time = journey.advance(view, time, cycle - 7.5 - phase(time));
  running = true;
  used();
  syncPlayback();
  canvas.focus({ preventScroll: true });
};
$('#motion').onclick = () => {
  running = !running;
  if (!running) {
    night = mode;
    rain = shower;
  }
  syncPlayback();
};
$('#audio').onclick = () => {
  try {
    audio ??= ambience();
    audible = !audible;
    if (audible && !running) notify('Le son reprendra avec l’animation.');
    syncPlayback();
  } catch {
    notify('Son indisponible sur cet appareil.');
  }
};
$('#help').onclick = () => {
  clearInput();
  dialog.showModal();
  syncPlayback();
};
dialog.onclose = () => {
  syncPlayback();
  canvas.focus({ preventScroll: true });
};
$('#resume').onclick = $('#close').onclick = () => dialog.close();
// Replay just the stop with the current lighting and weather. This is
// an explicit play action, even for visitors who start on a still frame.
$('#boarding').onclick = () => {
  clearInput();
  setView(3, 0);
  time = 0.48;
  running = true;
  if (dialog.open) dialog.close();
  syncPlayback();
};
$('#reset').onclick = () => {
  time = 0;
  setView(0, 0);
  lighting(0);
  weather(0);
  rain = night = 0;
  dialog.close();
};
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
if (document.fullscreenEnabled) {
  $('#fullscreen').hidden = false;
  $('#fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify('Plein écran indisponible.');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    const full = document.fullscreenElement;
    label('#fullscreen', full ? 'Quitter le plein écran' : 'Plein écran', full ? 'shrink' : 'expand', 'F');
  });
}

const keys = new Set(),
  pointers = new Map();
const held = (...list) => Number(list.some((key) => keys.has(key)));
const shortcuts = {
  e: '#travel',
  n: '#skip',
  b: '#boarding',
  g: '#rain',
  m: '#audio',
  v: '#angle',
  f: '#fullscreen',
  p: '#capture',
  '?': '#help',
  ' ': '#motion',
};
const motionKeys = [
  'arrowleft',
  'arrowup',
  'arrowright',
  'arrowdown',
  'z',
  'q',
  's',
  'd',
  'w',
  'a',
  'c',
  'i',
  'j',
  'k',
  'l',
  'shift',
  '+',
  '=',
  '-',
];
window.addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const key = e.key.toLowerCase();
  if (key === ' ' && e.target.closest('button,a')) return;
  if (motionKeys.includes(key)) {
    e.preventDefault();
    keys.add(key);
    used();
  } else if (!e.repeat) {
    if (key === 't') lighting(1 - mode);
    else if (key === 'h') toggleHUD();
    else if (key === 'r') {
      setView(0, 0);
      time = 0;
    } else if (key === 'escape' && document.body.classList.contains('quiet')) toggleHUD();
    else if (Object.hasOwn(shortcuts, key)) {
      e.preventDefault();
      $(shortcuts[key]).click();
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
function rotate(dx, dy) {
  journey.turn();
  view.yaw += dx;
  view.pitch = clamp(view.pitch + dy, -1.38, 1.38);
  used();
}
function zoom(delta) {
  view.fov = clamp(view.fov + delta, 28, 77);
  used();
}
let lastTap = -Infinity;
function span() {
  const [a, b] = pointers.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || pointers.size >= 2) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: false });
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  const pinch = pointers.size === 2,
    previous = pinch ? span() : 0;
  if (Math.abs(dx) + Math.abs(dy) < 2 && !p.moved) return;
  Object.assign(p, { x: e.clientX, y: e.clientY, moved: true });
  if (pinch) zoom((previous - span()) * 0.155);
  else {
    const factor = ((view.fov / 62) * 2.12) / Math.max(395, Math.min(innerHeight, innerWidth));
    rotate(dx * factor, dy * factor);
  }
});
function pointerUp(e) {
  const p = pointers.get(e.pointerId);
  if (p && !p.moved && e.type === 'pointerup') {
    if (e.timeStamp - lastTap < 340) {
      toggleHUD();
      lastTap = -Infinity;
    } else lastTap = e.timeStamp;
  }
  pointers.delete(e.pointerId);
}
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, pointerUp);
canvas.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    zoom(e.deltaY * 0.034);
  },
  { passive: false },
);

const stick = $('#stick');
let joystick = null,
  sx = 0,
  sy = 0;
function releaseStick() {
  joystick = null;
  sx = sy = 0;
  stick.firstElementChild.style.transform = '';
}
function steer(e) {
  if (e.pointerId !== joystick) return;
  const r = stick.getBoundingClientRect();
  const x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2;
  const scale = Math.max(r.width * 0.34, Math.hypot(x, y));
  sx = x / scale;
  sy = -y / scale;
  stick.firstElementChild.style.transform =
    'translate(' + sx * r.width * 0.29 + 'px,' + -sy * r.width * 0.29 + 'px)';
  used();
}
stick.onpointerdown = (e) => {
  if (joystick !== null) return;
  joystick = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  steer(e);
};
stick.onpointermove = steer;
stick.onlostpointercapture = releaseStick;
function clearInput() {
  releaseStick();
  keys.clear();
  pointers.clear();
}
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => {
  clearInput();
  syncPlayback();
});

function fallback() {
  document.body.classList.add('failed');
  $('#fallback').hidden = false;
  $('#loading').hidden = true;
  running = false;
  syncPlayback();
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  fallback();
});
canvas.addEventListener('webglcontextrestored', () => location.reload());

async function start() {
  const scene = await makeScene(canvas);
  setView(index, initialStation);
  if (carriage) {
    view = windowSeat ? windowView(initialStation, time) : rideView(initialStation, time);
    if (windowSeat) {
      journey.window = true;
      interior = 1;
    }
    free = true;
  }
  refreshJourney();
  lighting(mode);
  weather(shower);
  syncPlayback();
  let quality = 1,
    frames = 0,
    work = 0,
    previous = 0,
    bob = 0,
    stride = 0,
    footfall = 0;
  function resize() {
    scene.resize(quality);
    if (!free) view = { ...viewpoint(index, aspect(), view.station), station: view.station };
    dirty = true;
  }
  window.addEventListener('resize', resize);
  function step(now) {
    requestAnimationFrame(step);
    const elapsed = now - previous;
    if (running && elapsed < 1000 / 62 && !dirty) return;
    previous = now;
    if (document.hidden || dialog.open || document.body.classList.contains('failed')) return;
    if (!running && !dirty && !keys.size && !sx && !sy) return;
    const dt = Math.min(0.09, Math.max(0, elapsed * 0.001));
    if (running) time = journey.advance(view, time, dt);
    if (journey.guide && !journey.guide.boarding && !journey.guide.manualLook) interior = 2;
    const dx = held('l') - held('j'),
      dy = held('i') - held('k');
    if (dx || dy) rotate(-dx * dt * 1.65, dy * dt * 1.47);
    const wheel = held('-') - held('=', '+');
    if (wheel) zoom(wheel * dt * 36);
    const side = sx + held('arrowright', 'd') - held('arrowleft', 'q', 'a');
    const forward = sy + held('arrowup', 'z', 'w') - held('arrowdown', 's');
    const speed = held('c') ? 1.31 : journey.guide ? 1.68 : inTrain(view) ? 1.76 : held('shift') ? 6.2 : 3.01;
    const walking = Math.hypot(side, forward);
    const lastX = view.x,
      lastZ = view.z;
    const wasRiding = inTrain(view);
    if (walking) {
      journey.cancel();
      const lastTrain = scene.lastTrain;
      const delta = timetable(time).z - lastTrain;
      if (delta) for (const p of scene.neighbours) if (p.train) p.z += delta;
      walk(view, side, forward, dt * speed, scene.neighbours, time);
      if (!inTrain(view)) {
        journey.booked = false;
        journey.arrived = false;
      }
    } else if (running || (!journey.guide && journey.look)) journey.guideStep(view, time, dt, reduced);
    if (wasRiding && !inTrain(view)) index = 0;
    refreshJourney();
    const travel = Math.hypot(view.x - lastX, view.z - lastZ);
    const eye = held('c') ? 1.07 : 1.6;
    view.height += (eye - view.height) * (reduced ? 1 : 1 - Math.exp(-dt * 17));
    const footsteps = travel / (speed > 4 ? 1.39 : speed < 2 ? 0.56 : 0.947);
    stride += footsteps * Math.PI * 2;
    footfall += footsteps;
    if (footfall >= 1) {
      footfall %= 1;
      audio?.step(speed, rain, view.x);
    }
    bob += ((!reduced && travel > 0.0001 ? 0.022 * Math.sin(stride) : 0) - bob) * Math.min(1, dt * 11);
    night += clamp(mode - night, -dt * 1.35, dt * 1.35);
    rain += clamp(shower - rain, -dt * 0.72, dt * 0.72);
    const framing = journey.focus(view, time, dt, reduced);
    const state = scene.draw(view, time, night, bob, rain, reduced);
    audio?.update(time, night, state, view, rain);
    dirty = framing || !!journey.look || Math.abs(bob) > 0.0005 || Math.abs(eye - view.height) > 0.001;
    $('#loading').hidden = true;
    // Keep input responsive on low-power GPUs, and leave the full resolution
    // available for stills. Ignore pauses or suspended browser tabs.
    if (running && elapsed < 500) {
      work += elapsed;
      frames++;
      if (frames === 32) {
        if (work / frames > 39 && quality > 0.62) {
          quality = Math.max(0.6, quality - 0.15);
          resize();
        }
        frames = work = 0;
      }
    }
  }
  $('#capture').onclick = () => {
    if (quality < 1) scene.resize(1);
    scene.draw(view, time, night, bob, rain, reduced);
    canvas.toBlob((blob) => {
      if (!blob) {
        notify('Photo indisponible.');
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download =
        (inTrain(view) ? 'Aoshio-' : view.station ? 'Minami-' : 'Aohama-') +
        (mode ? '2015' : '1842') +
        (shower ? '-pluie' : '') +
        '.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      notify('Photo enregistrée');
    });
    if (quality < 1) scene.resize(quality);
    dirty = true;
  };
  requestAnimationFrame(step);
}
start().catch((e) => {
  console.error(e);
  fallback();
});
