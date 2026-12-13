import sequence from './sequence.json';
import { skeleton, origins, strikes, footCue } from './motion';
import { diagrams } from './diagrams';

const $ = (id) => document.getElementById(id);
const lang = document.documentElement.lang,
  es = lang === 'es',
  t = (en, sp) => (es ? sp : en);
const film = $('film'),
  audio = $('voiceTrack'),
  player = $('player'),
  canvas = $('figure');
const ink = diagrams($('overlay'), es);
const videoMarks = diagrams($('videoMarks'), es);
const moves = sequence.map((item) => item[lang]);
// Approximate first weight transfer. Lead into each figure just before count 1.
const first = 0.805,
  period = 60 / 161.8,
  at = (i) =>
    i === 0 ? 0 : i >= moves.length ? film.duration || 58.88 : first + i * 8 * period - 0.285;
const clock = (s) => '0:' + String(Math.floor(s)).padStart(2, '0');
const timeOf = (n) => first + n * period;
const buttons = (id) => Array.from($(id).querySelectorAll('button'));
const list = buttons('sequence'),
  modes = buttons('modes'),
  counts = buttons('counts');
const pressed = (id) => $(id).getAttribute('aria-pressed') === 'true';
const titles = (id, label) => {
  $(id).title = label;
  $(id).setAttribute('aria-label', label);
};
const side = t(['Left', 'Right'], ['Izq.', 'Der.']);
// Start slightly behind the filmed side view so both arms stay visible.
const cameraStart = -72;
let section = -1,
  beat = -1,
  view = 1,
  angle = cameraStart,
  studio,
  loading,
  raf,
  lock = 0,
  leadIn = 0,
  stoppedAt = -1;
const practice = $('practice');
const looping = () => practice.value === 'loop';
film.defaultPlaybackRate = film.playbackRate = +$('rate').value;
film.controls = false;

function syncVoice() {
  if (!pressed('voice') || film.paused || film.seeking) {
    audio.pause();
    return;
  }
  audio.playbackRate = film.playbackRate;
  if (Math.abs(film.currentTime - audio.currentTime) > 0.08) audio.currentTime = film.currentTime;
  if (audio.paused)
    audio.play().catch((err) => {
      if (err.name !== 'AbortError') {
        $('voice').setAttribute('aria-pressed', 'false');
        film.volume = 1;
      }
    });
}
function frame() {
  cancelAnimationFrame(raf);
  update();
  if (!film.paused) raf = requestAnimationFrame(frame);
}
function seek(time, intro = -1) {
  leadIn = intro;
  stoppedAt = -1;
  audio.pause();
  film.currentTime = time;
  update();
}
function select(i) {
  lock = Math.max(0, Math.min(moves.length - 1, i));
  previewNext();
  seek(at(lock), lock);
}
function step(d) {
  film.pause();
  let n = section * 8 + beat + d;
  if (beat === -1 && d < 0) n++;
  if (looping()) n = lock * 8 + ((n - lock * 8 + 8) % 8);
  seek(timeOf(Math.max(0, Math.min(151, n))));
}
function play() {
  if (film.paused) {
    if (film.ended) select(looping() ? lock : 0);
    if (practice.value === 'pause' && beat === 7) stoppedAt = section;
    film.play();
  } else film.pause();
}
function showSequence(expand = false) {
  const recall = practice.value === 'pause';
  $('sequenceTitle').hidden = recall;
  $('browse').hidden = !recall;
  $('sequence').hidden = recall && !expand;
  $('browse').setAttribute('aria-expanded', String(!$('sequence').hidden));
  $('browse').textContent = expand
    ? t('Hide figures', 'Ocultar figuras')
    : t('Show all figures', 'Ver todas las figuras');
}
$('browse').onclick = () => showSequence($('sequence').hidden);
function previewNext(reveal = false) {
  const quiz = practice.value === 'pause' && section < moves.length - 1 && !reveal;
  $('memory').hidden = quiz;
  $('reveal').hidden = !quiz;
  updateNextCue();
  updateQuestion();
}
// Introduce the next figure on 5 without interrupting the current hand cue.
function updateNextCue() {
  const target = looping() ? section : section + 1;
  const show = beat >= 4 && beat < 8 && !!moves[target] && !$('memory').hidden;
  $('upNext').hidden = !show;
  if (!show) return;
  // Avoid triggering the entrance animation or repeating a cue on every beat.
  const key = practice.value + target;
  if ($('upNext').dataset.key === key) return;
  $('upNext').dataset.key = key;
  $('upLabel').textContent = looping() ? t('Repeat', 'Repite') : t('Next up', 'Sigue');
  $('upMove').textContent = moves[target].prompt;
  $('upNext').querySelector('.still').style.backgroundPosition =
    list[target].querySelector('.still').style.backgroundPosition;
}
function updateQuestion() {
  const ask = film.paused && stoppedAt === section && $('memory').hidden;
  $('question').hidden = !ask;
  $('cue').hidden = ask;
}
$('reveal').onclick = () => previewNext(true);
function updateFigure(i) {
  section = i;
  const move = moves[i];
  previewNext();
  $('name').textContent = move.name;
  $('variant').textContent = move.variation;
  $('hands').textContent = move.hands;
  $('feet').textContent = move.feet;
  $('memory').textContent =
    moves[i + 1]?.name ?? t('Walk out and relax.', 'Sal caminando y relájate.');
  list.forEach((el, k) => el.setAttribute('aria-current', i === k ? 'step' : 'false'));
  $('prev').disabled = i === 0;
  $('next').disabled = i === 18;
  const words = move.chant.split(' ');
  $('call').textContent = words.slice(0, 3).join(' ');
  $('answer').textContent = words.slice(3).join(' ');
  counts.forEach((el, b) => {
    const j = strikes.indexOf(b);
    el.querySelector('span').textContent = j === -1 ? '–' : words[j];
    el.querySelector('small').textContent = j === -1 ? t('hold', 'pausa') : side[j % 2][0];
    titlesForStep(el, i, b);
  });
}
function titlesForStep(el, i, b) {
  const action = footCue(i, b, es) || t('Hold', 'Pausa');
  el.title = b + 1 + ' · ' + action;
  el.setAttribute('aria-label', el.title + ' · ' + el.querySelector('span').textContent);
}
function update() {
  const time = film.currentTime;
  // A selected figure gets a short lead-in. During continuous play, give
  // count 8 its full duration and never label the preparation as a step.
  const r = (time - first) / period;
  const tick = Math.floor(r + 0.002);
  if (tick >= leadIn * 8) leadIn = -1;
  if (!film.seeking && !film.paused) {
    if (looping() && time >= timeOf((lock + 1) * 8) - 0.008) {
      seek(timeOf(lock * 8));
      return;
    }
    if (
      practice.value === 'pause' &&
      section >= 0 &&
      section < moves.length - 1 &&
      stoppedAt !== section &&
      time >= timeOf(section * 8 + 7) &&
      time < timeOf((section + 1) * 8) + period
    ) {
      stoppedAt = section;
      film.pause();
      film.currentTime = timeOf(section * 8 + 7);
      return;
    }
  }
  const i = Math.max(leadIn, Math.min(moves.length - 1, Math.max(0, Math.floor(tick / 8))));
  const b = Math.max(-1, Math.min(8, tick - i * 8));
  const detail = pressed('notes');
  if (i !== section || beat !== b) {
    beat = b;
    if (i !== section) updateFigure(i);
    else updateNextCue();
    counts.forEach((el, k) => el.setAttribute('aria-current', String(k === b)));
    $('move').textContent = b === 8 ? t('Walk out', 'Salida libre') : moves[i].name;
    // He starts the second comb on the rest before 5.
    const second = b >= (i === 16 ? 3 : 4);
    $('cue').textContent =
      b === 8
        ? t('End of combination', 'Fin de la combinación')
        : i === 0 && (b === 2 || b === 3)
          ? t('Weight on left · practice in place', 'Peso al izquierdo · pisa en tu sitio')
          : second
            ? moves[i].second
            : moves[i].first;
    $('sing').dataset.half = b < 0 || b === 8 ? '' : b < 4 ? 'first' : 'second';
    const j = strikes.indexOf(b);
    $('beatLabel').textContent = b + 1 + ' · ';
    $('stepLabel').textContent =
      j < 0 ? t('Hold', 'Pausa') : side[j % 2] + ' · ' + footCue(i, b, es);
  }
  updateQuestion();
  $('beatLabel').hidden = view === 3 && strikes.includes(b);
  $('landing').hidden = b < 0 || b === 8 || (view !== 3 && (!detail || view === 2));
  $('scrub').value = time;
  $('time').textContent = clock(time) + ' / 0:59';
  // Both panes are rendered from the same video clock, including paused seeks.
  videoMarks.clear();
  if (b >= 0 && b < 8 && (detail || view === 2)) {
    videoMarks.video(sequence[i], b, r, i, view);
  }
  ink.clear();
  const pose = skeleton(Math.max(-0.99, r));
  if (view === 3) ink.floor(pose, origins[i], b, r, i);
  else {
    const points = studio
      ? studio.draw(pose, r, view === 2)
      : ink.fallback(pose, angle, view === 2);
    if (detail || view === 2) ink.hands(points);
  }
}
function reset() {
  angle = cameraStart;
  studio?.reset(angle, view === 2);
  update();
}
function changeMode(index) {
  view = index;
  modes.forEach((el, i) => el.setAttribute('aria-pressed', String(i + 1 === view)));
  const body = view === 1 || view === 2;
  canvas.hidden = !body;
  $('legend').hidden = false;
  $('camera').hidden = !body;
  $('viewHint').textContent = body
    ? t('Drag to rotate', 'Arrastra para girar')
    : t('Next step dotted', 'Siguiente en puntos');
  if (body && !loading) {
    loading = import('./studio.js')
      .then(({ studio: create }) => {
        studio = create(canvas, ink, update);
        reset();
      })
      .catch(() => {
        // Retain an interactive projected figure without WebGL.
        let start;
        canvas.onpointerdown = (e) => {
          start = [e.clientX, angle];
          canvas.setPointerCapture(e.pointerId);
        };
        canvas.onpointermove = (e) => {
          if (start) {
            angle = start[1] + (e.clientX - start[0]) * 0.65;
            update();
          }
        };
        canvas.onlostpointercapture = () => {
          start = null;
        };
      });
  }
  studio?.zoom(view === 2);
  update();
}
modes.forEach((el, i) => (el.onclick = () => changeMode(i + 1)));
$('home').onclick = reset;
$('rotate').onclick = () => {
  angle += 90;
  studio?.rotate();
  update();
};
counts.forEach(
  (el, k) =>
    (el.onclick = () => {
      film.pause();
      seek(timeOf(section * 8 + k));
    }),
);
list.forEach((el, i) => {
  el.querySelector('time').textContent = clock(at(i));
  el.onclick = () => {
    select(i);
    showSequence();
    $('salsa').scrollIntoView({ block: 'start' });
  };
});
practice.onchange = () => {
  lock = section;
  stoppedAt = -1;
  showSequence();
  previewNext();
  if (looping() && beat === 8) select(section);
};
$('voice').onclick = () => {
  $('voice').setAttribute('aria-pressed', String(!pressed('voice')));
  film.volume = pressed('voice') ? 0.22 : 1;
  if (pressed('voice') && !audio.readyState) audio.load();
  syncVoice();
};
$('notes').onclick = () => {
  $('notes').setAttribute('aria-pressed', String(!pressed('notes')));
  $('salsa').classList.toggle('detailed', pressed('notes'));
  update();
};
$('play').onclick = film.onclick = play;
$('model').onclick = (e) => {
  if (view === 3 && e.target === $('model')) play();
};
$('prev').onclick = () => select(section - 1);
$('next').onclick = () => select(section + 1);
$('less').onclick = () => step(-1);
$('more').onclick = () => step(1);
$('restart').onclick = () => {
  select(section);
  if (practice.value === 'pause') film.play();
};
$('start').onclick = () => {
  practice.value = 'all';
  showSequence();
  previewNext();
  select(0);
  $('salsa').scrollIntoView();
  film.play();
};
$('help').onclick = () => {
  film.pause();
  $('guide').showModal();
};
$('close').onclick = () => $('guide').close();
function scrubTo(seconds) {
  const time = Math.max(0, Math.min(film.duration || +$('scrub').max, seconds));
  seek(time);
  lock = section;
}
$('scrub').oninput = (e) => scrubTo(+e.target.value);
$('rate').onchange = (e) => {
  film.playbackRate = +e.target.value;
  syncVoice();
};
$('mute').onclick = () => {
  film.muted = !film.muted;
  titles(
    'mute',
    film.muted ? t('Unmute music', 'Activar música') : t('Mute music', 'Silenciar música'),
  );
  $('mute')
    .querySelector('path')
    .setAttribute(
      'd',
      'M3 9H7L12 5V19L7 15H3Z ' +
        (film.muted ? 'M16 10L21 15 M21 10L16 15' : 'M16 9Q19 12 16 15 M19 6Q25 12 19 18'),
    );
};
$('full').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (document.fullscreenEnabled) {
    try {
      await player.requestFullscreen();
      return;
    } catch {}
  }
  player.classList.toggle('expanded');
};
function playUI() {
  titles('play', film.paused ? t('Play', 'Reproducir') : t('Pause', 'Pausa'));
  $('play')
    .querySelector('path')
    .setAttribute('d', film.paused ? 'M7 4L20 12 7 20Z' : 'M7 5H10V19H7Z M15 5H18V19H15Z');
}
film.onplay = () => {
  playUI();
  frame();
  syncVoice();
};
film.onpause = () => {
  playUI();
  audio.pause();
  cancelAnimationFrame(raf);
  update();
};
film.onwaiting = () => audio.pause();
film.onplaying = syncVoice;
film.ontimeupdate = syncVoice;
film.onseeked = () => {
  update();
  syncVoice();
};
film.onended = () => {
  if (looping()) {
    select(lock);
    film.play();
  }
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') player.classList.remove('expanded');
  if (
    $('guide').open ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.target.matches('input:not(#scrub),select')
  )
    return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const direction = e.key === 'ArrowLeft' ? -1 : 1;
    if (e.shiftKey) select(section + direction);
    else {
      film.pause();
      scrubTo(film.currentTime + direction);
    }
    return;
  }
  if (e.code === 'Space' && !e.target.matches('button:focus-visible,a')) {
    e.preventDefault();
    play();
  }
  if (e.key === ',') step(-1);
  if (e.key === '.') step(1);
  if (e.key.toLowerCase() === 'l') {
    practice.value = looping() ? 'all' : 'loop';
    practice.onchange();
  }
});
// The site language switch navigates to the other static route. Resume the same beat.
const sessionKey = 'salsa-resume';
document.querySelector('.lang-toggle').addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  sessionStorage.setItem(
    sessionKey,
    JSON.stringify({
      time: film.currentTime,
      view,
      rate: film.playbackRate,
      practice: practice.value,
      leadIn,
      stoppedAt,
      voice: pressed('voice'),
      notes: pressed('notes'),
      playing: !film.paused,
      stamp: Date.now(),
    }),
  );
});
changeMode(1);
const state = JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
sessionStorage.removeItem(sessionKey);
if (state && Date.now() - state.stamp < 30000) {
  film.playbackRate = state.rate;
  $('rate').value = state.rate;
  for (const key of ['notes', 'voice']) if (state[key] !== pressed(key)) $(key).click();
  const restore = () => {
    practice.value = state.practice || 'all';
    showSequence();
    seek(state.time, state.leadIn);
    changeMode(state.view || 1);
    previewNext();
    lock = section;
    stoppedAt = state.stoppedAt ?? -1;
    if (state.playing) film.play().catch(() => {});
  };
  if (film.readyState) restore();
  else film.addEventListener('loadedmetadata', restore, { once: true });
}
