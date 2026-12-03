(function () {
  'use strict';
  const C = window.STUDY_CONFIG, T = C.timing;
  const Q = new URLSearchParams(location.search);
  const RESEARCHER = Q.get('researcher') === '1' || Q.get('preview') === '1';
  const SC_OVERRIDE = (Q.get('scenarios') || '').split(',').filter(id => C.scenarios.some(s => s.id === id));
  const SIDE_OVERRIDE = Q.get('side');
  const FIXED_T = C.teachingConditions.includes(Q.get('teaching')) ? Q.get('teaching') : null;
  const START = parseInt(Q.get('start') || '0', 10) || 0;
  const PID = Q.get('PROLIFIC_PID') || Q.get('pid') || 'P' + Math.random().toString(36).slice(2, 8);
  const SEED = Q.get('seed') ? parseInt(Q.get('seed'), 10) : Math.floor(Math.random() * 2 ** 31);

  // ---------- seeded RNG (?seed=N reproduces a participant's randomization) ----------
  let _s = SEED >>> 0;
  const rnd = () => { _s = (_s + 0x6D2B79F5) >>> 0; let t = _s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(rnd() * a.length)];

  // ---------- helpers ----------
  const A = p => 'assets/' + p;
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const stage = (el, inner, cls) => { el.innerHTML = '<div class="stage ' + (cls || '') + '">' + inner + '</div>'; return el.querySelector('.stage'); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function finishWith(jsPsych, extra) { clearTimers(); window.__skip = null; jsPsych.finishTrial(extra || {}); }

  // ---------- full screen ----------
  function enterFS() { try { const e = document.documentElement; (e.requestFullscreen || e.webkitRequestFullscreen).call(e); } catch (err) { } }
  function installFsGuard() {
    if (window.__fsGuard) return; window.__fsGuard = true;
    const onChange = () => {
      const inFS = !!(document.fullscreenElement || document.webkitFullscreenElement);
      let o = document.getElementById('fsguard');
      if (inFS) { if (o) o.remove(); return; }
      if (!o) { o = document.createElement('div'); o.id = 'fsguard'; o.innerHTML = '<div class="card"><h1>Please go back to full screen</h1><button class="btn">Return to full screen</button></div>'; document.body.appendChild(o); o.querySelector('button').onclick = enterFS; }
    };
    document.addEventListener('fullscreenchange', onChange); document.addEventListener('webkitfullscreenchange', onChange);
  }

  // ---------- plugins ----------
  const base = name => ({ name, version: '1.0.0', parameters: {}, data: {} });

  class ConsentPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '<div class="card left"><h1>' + t.title + '</h1><p>' + t.body + '</p><label><input type="checkbox" id="ck"> ' + t.checkbox + '</label><button class="btn" disabled>' + t.button + '</button></div>');
      const b = s.querySelector('button'), ck = s.querySelector('#ck'); ck.onchange = () => { b.disabled = !ck.checked; };
      const go = () => { el.innerHTML = ''; finishWith(this.jsPsych, { consent: true }); };
      b.onclick = go; window.__skip = go;
    }
  }
  ConsentPlugin.info = base('causation-consent');

  class ScreenPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '<div class="card"><h1>' + t.title + '</h1><p>' + (t.body || '') + '</p><button class="btn">' + t.button + '</button></div>');
      const t0 = performance.now();
      const go = () => { if (t.fullscreen) { enterFS(); installFsGuard(); } el.innerHTML = ''; finishWith(this.jsPsych, { rt: Math.round(performance.now() - t0) }); };
      s.querySelector('button').onclick = go; window.__skip = go;
    }
  }
  ScreenPlugin.info = base('causation-screen');

  class EndPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '<div class="card"><h1>' + t.title + '</h1><p>' + t.body + '</p><p id="msg"></p>' +
        ((RESEARCHER || !C.dataUrl) ? '<button class="btn sec" id="dl">Download data (CSV)</button> ' : '') + (C.completionUrl ? '<button class="btn" id="fin">Finish</button>' : '') + '</div>');
      const csv = () => this.jsPsych.data.get().csv();
      const dl = s.querySelector('#dl');
      if (dl) dl.onclick = () => { const b = new Blob([csv()], { type: 'text/csv' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = C.studyName + '_' + PID + '.csv'; a.click(); };
      const fin = s.querySelector('#fin'); if (fin) fin.onclick = () => { location.href = C.completionUrl; };
      if (C.dataUrl && !RESEARCHER) fetch(C.dataUrl, { method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: csv() })
        .then(() => { s.querySelector('#msg').textContent = 'Your responses were saved.'; })
        .catch(() => { s.querySelector('#msg').textContent = 'We could not save your responses automatically.'; if (!dl) s.insertAdjacentHTML('beforeend', '<button class="btn" id="dl2">Download my responses</button>'); const d2 = s.querySelector('#dl2'); if (d2) d2.onclick = () => { const b = new Blob([csv()], { type: 'text/csv' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = C.studyName + '_' + PID + '.csv'; a.click(); }; });
    }
  }
  EndPlugin.info = base('causation-end');

  // silent video (a storyboard rendered as video), played once, then advances
  class MediaPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '<video class="video" playsinline muted preload="auto"></video>');
      const v = s.querySelector('video'); v.muted = true; v.src = A(t.video);
      let finished = false;
      const end = () => { if (finished) return; finished = true; try { v.pause(); } catch (e) { } el.innerHTML = ''; finishWith(this.jsPsych, { video: t.video, video_duration_s: isFinite(v.duration) ? +v.duration.toFixed(2) : null }); };
      v.onended = end;
      v.onerror = () => { s.innerHTML = '<div class="card"><p>The video could not be loaded.</p><button class="btn">Continue</button></div>'; s.querySelector('button').onclick = end; };
      v.play().catch(() => { s.insertAdjacentHTML('beforeend', '<button class="btn" style="position:absolute">Click to play</button>'); s.querySelector('button').onclick = () => { s.querySelector('button').remove(); v.play(); }; });
      window.__skip = end;
    }
  }
  MediaPlugin.info = base('causation-media');

  // test trial: question + picture + two answer buttons (person / object), person always on the same side
  class AnswerPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const labels = { person: t.person_label, object: t.object_label };
      const order = t.person_side === 'left' ? ['person', 'object'] : ['object', 'person'];
      const s = stage(el, '<div class="testcol"><div class="qtop">' + esc(t.text) + '</div><div class="picwrap"><img class="testimg" src="' + A(t.image) + '" alt=""><div class="btnrow">' +
        order.map((e, i) => '<button class="ans" disabled data-ent="' + e + '" data-side="' + (i === 0 ? 'left' : 'right') + '">' + esc(labels[e]) + '</button>').join('') + '</div></div></div>');
      const btns = [...s.querySelectorAll('.ans')]; let t0 = performance.now(), done = false;
      later(() => { btns.forEach(b => b.disabled = false); t0 = performance.now(); }, T.answerButtonsDelayMs);
      const data = { scenario: t.scenario, condition: t.condition, prompt_type: t.prompt_type, prompt_text: t.text, person_side: t.person_side, person_label: t.person_label, object_label: t.object_label, test_image: t.image };
      const end = extra => { if (done) return; done = true; el.innerHTML = ''; finishWith(this.jsPsych, Object.assign(data, extra || {})); };
      btns.forEach(b => b.onclick = () => end({ response_entity: b.dataset.ent, response_side: b.dataset.side, response_label: b.textContent, rt: Math.round(performance.now() - t0) }));
      window.__skip = () => end({ skipped: true });
    }
  }
  AnswerPlugin.info = base('causation-answer');

  class LoadPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el) { stage(el, '<div class="card"><h1>Loading…</h1></div>'); preload().then(() => { el.innerHTML = ''; finishWith(this.jsPsych, {}); }); }
  }
  LoadPlugin.info = base('causation-load');

  // ---------- design / randomization ----------
  let scenarios = SC_OVERRIDE.length ? SC_OVERRIDE.map(id => C.scenarios.find(x => x.id === id))
    : shuffle(C.scenarios).slice(0, Math.min(C.scenariosPerParticipant, C.scenarios.length));
  if (!SC_OVERRIDE.length && !C.randomizeScenarioOrder) scenarios = C.scenarios.filter(x => scenarios.includes(x));
  const condOrders = scenarios.map(() => C.randomizeConditionOrder ? shuffle(C.conditions) : C.conditions.slice());
  const PERSON_SIDE = ['left', 'right'].includes(SIDE_OVERRIDE) ? SIDE_OVERRIDE : (['left', 'right'].includes(C.personSide) ? C.personSide : pick(['left', 'right']));
  const TEACH = FIXED_T || pick(C.teachingConditions);

  // ---------- timeline ----------
  const tl = [];
  scenarios.forEach((sc, k) => {
    const L = sc.label;
    const D = extra => Object.assign({ screen_label: '', participant: PID, seed: SEED, teaching_condition: TEACH, person_side: PERSON_SIDE, scenario: sc.id, scenario_position: k + 1 }, extra);
    const push = (label, type, params, data) => tl.push(Object.assign({ type, _label: label, data: D(Object.assign({ screen_label: label }, data || {})) }, params));
    push(L + ' · teaching video (' + TEACH + ')', MediaPlugin, { video: sc.training[TEACH] }, { phase: 'teaching' });
    condOrders[k].forEach((cond, e) => {
      const tag = L + ' · ' + cond + ' · ', dd = { condition: cond, event_position: e + 1 };
      push(tag + 'event video', MediaPlugin, { video: sc.events[cond] }, Object.assign({ phase: 'test_event' }, dd));
      const img = PERSON_SIDE === 'left' ? sc.test.person_left : sc.test.person_right;
      shuffle(C.promptTypes).forEach((pt, i) => {
        push(tag + 'question ' + (i + 1) + ' (' + pt + ')', AnswerPlugin, { scenario: sc.id, condition: cond, prompt_type: pt, text: sc.prompts[pt], image: img, person_side: PERSON_SIDE, person_label: sc.person, object_label: sc.object },
          Object.assign({ phase: 'test_question', trial_in_event: i + 1 }, dd));
      });
    });
    if (k < scenarios.length - 1) push(L + ' · next story screen', ScreenPlugin, { title: '', body: '', button: C.text.nextStory }, { phase: 'between' });
  });

  // ---------- preload ----------
  function preload() {
    const jobs = [];
    scenarios.forEach(sc => {
      Object.values(sc.training).concat(Object.values(sc.events)).forEach(p => jobs.push(new Promise(res => { const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.oncanplaythrough = v.onerror = res; v.src = A(p); setTimeout(res, 15000); })));
      [sc.test.person_left, sc.test.person_right].forEach(p => jobs.push(new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = A(p); })));
    });
    return Promise.all(jobs);
  }

  // ---------- run ----------
  const jsPsych = initJsPsych({ display_element: 'jspsych-target' });
  window.jsPsych = jsPsych;
  const pre = [
    { type: ConsentPlugin, title: C.text.consentTitle, body: C.text.consentBody, checkbox: C.text.consentCheckbox, button: C.text.consentButton, data: { phase: 'consent' } },
    { type: ScreenPlugin, fullscreen: C.requestFullscreen, button: 'Start', title: C.text.welcomeTitle, body: C.text.welcomeBody, _label: 'Instructions / start', data: { phase: 'welcome', participant: PID, seed: SEED } },
    { type: LoadPlugin, data: { phase: 'preload' } }
  ];
  const timeline = pre.concat(tl.slice(Math.min(START, tl.length)), [{ type: EndPlugin, title: C.text.endTitle, body: C.text.endBody, data: { phase: 'end' } }]);
  jsPsych.data.addProperties({ seed: SEED, teaching_condition: TEACH, person_side: PERSON_SIDE, scenario_order: scenarios.map(s => s.id).join('>'), condition_orders: condOrders.map(o => o.join('>')).join(' | ') });

  // ---------- researcher panel (?researcher=1) ----------
  if (RESEARCHER) {
    const ids = C.scenarios.map(x => x.id), pairs = []; ids.forEach((a, i) => ids.slice(i + 1).forEach(b => pairs.push(a + ',' + b)));
    const opt = (v, cur, l) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + (l || v) + '</option>';
    const rp = document.createElement('div'); rp.id = 'rp';
    rp.innerHTML = '<div><b>Researcher panel</b> <a href="#" id="rpm" style="float:right">–</a></div><div class="body"><h4>Design</h4>' +
      '<select id="rc">' + opt('', SC_OVERRIDE.join(','), 'random scenarios') + pairs.map(p => opt(p, SC_OVERRIDE.join(','), 'scenarios: ' + p.replace(',', ' + '))).join('') + '</select>' +
      '<select id="rd">' + opt('', SIDE_OVERRIDE || '', 'random person side') + opt('left', SIDE_OVERRIDE || '', 'person left') + opt('right', SIDE_OVERRIDE || '', 'person right') + '</select>' +
      '<select id="rt">' + opt('', FIXED_T || '', 'random teaching') + C.teachingConditions.map(c => opt(c, FIXED_T || '', 'teaching: ' + c)).join('') + '</select><button id="rr">Apply (reload)</button>' +
      '<p style="margin:4px 0">Teaching: <b>' + TEACH + '</b><br>Order: <b>' + scenarios.map(s => s.id).join(' → ') + '</b><br>Condition orders: <b>' + condOrders.map(o => o.join('→')).join(' | ') + '</b><br>Person side: <b>' + PERSON_SIDE + '</b><br>seed ' + SEED + '</p>' +
      '<button id="rs">Skip current screen (N)</button><h4>Jump to screen</h4>' + tl.map((x, i) => '<button class="j' + (i === START ? ' cur' : '') + '" data-i="' + i + '">' + (i + 1) + '. ' + x._label + '</button>').join('') + '</div>';
    document.body.appendChild(rp);
    const go = start => { const u = new URL(location.href); u.searchParams.set('researcher', '1'); const c = rp.querySelector('#rc').value; c ? u.searchParams.set('scenarios', c) : u.searchParams.delete('scenarios'); const sd = rp.querySelector('#rd').value; sd ? u.searchParams.set('side', sd) : u.searchParams.delete('side'); const tt = rp.querySelector('#rt').value; tt ? u.searchParams.set('teaching', tt) : u.searchParams.delete('teaching'); u.searchParams.set('seed', SEED); start ? u.searchParams.set('start', start) : u.searchParams.delete('start'); location.href = u; };
    rp.querySelector('#rr').onclick = () => go(START);
    rp.querySelector('#rs').onclick = () => window.__skip && window.__skip();
    rp.querySelector('#rpm').onclick = e => { e.preventDefault(); rp.classList.toggle('min'); };
    rp.querySelectorAll('.j').forEach(b => b.onclick = () => go(+b.dataset.i));
    addEventListener('keydown', e => { if ((e.key === 'n' || e.key === 'N') && window.__skip) window.__skip(); });
  }
  jsPsych.run(timeline);
})();
