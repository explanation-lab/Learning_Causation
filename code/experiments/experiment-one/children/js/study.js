(function () {
  'use strict';
  const C = window.STUDY_CONFIG, T = C.timing;
  const Q = new URLSearchParams(location.search);
  const GROUP = Q.get('group') === 'adults' ? 'adults' : 'children';
  const RESEARCHER = Q.get('researcher') === '1' || Q.get('preview') === '1';
  const SC_OVERRIDE = (Q.get('scenarios') || '').split(',').filter(id => C.scenarios.some(s => s.id === id));
  const SIDE_OVERRIDE = Q.get('side');
  const FIXED_T = ['lexical', 'periphrastic'].includes(Q.get('teaching')) ? Q.get('teaching') : null;
  const START = parseInt(Q.get('start') || '0', 10) || 0;
  const PID = Q.get('pid') || 'P' + Math.random().toString(36).slice(2, 8);
  const SEED = Q.get('seed') ? parseInt(Q.get('seed'), 10) : Math.floor(Math.random() * 2 ** 31);

  // ---------- seeded RNG (so researchers can reproduce a participant with ?seed=) ----------
  let _s = SEED >>> 0;
  const rnd = () => { _s = (_s + 0x6D2B79F5) >>> 0; let t = _s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(rnd() * a.length)];

  // ---------- helpers ----------
  const vid = p => 'assets/' + p, aud = n => 'assets/audio/' + n + C.audioExt;
  const AUDIO_OK = {};
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const stage = (el, inner, cls) => { el.innerHTML = '<div class="stage ' + (cls || '') + '">' + inner + '</div>'; return el.querySelector('.stage'); };
  const bullseyeSVG = (cls) => '<div class="bull ' + (cls || '') + '"><svg viewBox="0 0 100 100"><circle class="r1" cx="50" cy="50" r="48" fill="#d9262c"/><circle class="r2" cx="50" cy="50" r="33" fill="#ffd23f"/><circle class="r3" cx="50" cy="50" r="17" fill="#d9262c"/><circle cx="50" cy="50" r="5" fill="#fff"/></svg></div>';

  let actx = null;
  function beep(freq, ms, vol) {
    if (!C.attentionSound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = freq; g.gain.value = vol || 0.15;
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + ms / 1000);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000);
    } catch (e) { }
  }
  function playNarration(name) {
    const src = aud(name);
    if (!AUDIO_OK[src]) return null;
    const a = new Audio(src);
    const done = new Promise(res => { a.onended = res; a.onerror = res; });
    a.play().catch(() => { });
    return { a, done };
  }
  function finishWith(jsPsych, extra) { clearTimers(); window.__skip = null; jsPsych.finishTrial(extra || {}); }

  // ---------- plugins ----------
  const base = name => ({ name, version: '1.0.0', parameters: {}, data: {} });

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

  class ScreenPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '<div class="card"><h1>' + t.title + '</h1><p>' + (t.body || '') + '</p><button class="btn">' + t.button + '</button></div>');
      const t0 = performance.now();
      const go = () => { if (t.fullscreen) { enterFS(); installFsGuard(); } el.innerHTML = ''; finishWith(this.jsPsych, { rt: Math.round(performance.now() - t0) }); };
      s.querySelector('button').onclick = go; window.__skip = go;
    }
  }
  ScreenPlugin.info = base('tort-screen');

  class EndPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '<div class="card"><h1>' + t.title + '</h1><p id="msg"></p><button class="btn" id="dl">Download data (CSV)</button></div>');
      const csv = () => this.jsPsych.data.get().csv();
      s.querySelector('#dl').onclick = () => {
        const b = new Blob([csv()], { type: 'text/csv' }), a = document.createElement('a');
        a.href = URL.createObjectURL(b); a.download = C.studyName + '_' + PID + '.csv'; a.click();
      };
      if (C.dataUrl && !RESEARCHER) {
        fetch(C.dataUrl, { method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: csv() })
          .then(() => { s.querySelector('#msg').textContent = 'Data saved.'; })
          .catch(() => { s.querySelector('#msg').textContent = 'Could not upload data — please use the download button.'; });
      }
    }
  }
  EndPlugin.info = base('tort-end');

  // bullseye flash (attention getter)
  class AttentionPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      stage(el, bullseyeSVG(t.static ? '' : 'flash'));
      if (!t.static) { beep(880, 140); const iv = setInterval(() => beep(880, 140), 500); timers.push(iv); }
      const end = () => { el.innerHTML = ''; finishWith(this.jsPsych, { duration_ms: t.duration }); };
      later(end, t.duration); window.__skip = end;
    }
  }
  AttentionPlugin.info = base('tort-attention');

  // bouncing-object looking training (left / right)
  class BouncePlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '');
      let i = 0;
      const step = () => {
        if (i >= t.sides.length) return end();
        const side = t.sides[i++];
        s.innerHTML = '<div class="lane ' + side + '"><div class="ball"></div></div>';
        const ball = s.querySelector('.ball');
        ball.addEventListener('animationiteration', () => beep(520, 90, .12));
        beep(520, 90, .12);
        later(() => { s.innerHTML = ''; later(step, 400); }, t.perSide);
      };
      const end = () => { el.innerHTML = ''; finishWith(this.jsPsych, { sides: t.sides.join(',') }); };
      window.__skip = end; step();
    }
  }
  BouncePlugin.info = base('tort-bounce');

  // video (+ optional narration audio) played once
  class MediaPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const s = stage(el, '<video class="video" playsinline muted preload="auto"></video>');
      const v = s.querySelector('video'); v.muted = true; v.src = vid(t.video); v.defaultPlaybackRate = v.playbackRate = t.speed || 1;
      let vDone = false, aDone = true, narr = null, finished = false;
      const end = () => { if (finished) return; finished = true; try { v.pause(); narr && narr.a.pause(); } catch (e) { } el.innerHTML = ''; finishWith(this.jsPsych, { video: t.video, narration_played: !!narr }); };
      const check = () => { if (vDone && aDone) end(); };
      v.onended = () => { later(() => { vDone = true; check(); }, t.hold || 0); };
      v.onerror = () => { s.innerHTML = '<div class="card"><p>Video could not be loaded.</p><button class="btn">Continue</button></div>'; s.querySelector('button').onclick = end; };
      v.onplaying = () => { v.playbackRate = t.speed || 1; if (t.narration && !narr) { narr = playNarration(t.narration); if (narr) { aDone = false; narr.done.then(() => { aDone = true; check(); }); } } };
      v.play().catch(() => { s.insertAdjacentHTML('beforeend', '<button class="btn" style="position:absolute">Tap to play</button>'); s.querySelector('button').onclick = () => { s.querySelector('button').remove(); v.play(); }; });
      window.__skip = end;
    }
  }
  MediaPlugin.info = base('tort-media');

  // test trial: question (audio/text) with centre fixation, then left/right pictures
  class TestPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      const adults = GROUP === 'adults';
      const narr = () => playNarration(t.audio);
      const showText = adults || RESEARCHER || !AUDIO_OK[aud(t.audio)];
      const s = stage(el, (C.questionFixation ? bullseyeSVG('small') : '') + (showText ? '<div class="qtext">' + t.text + '</div>' : ''));
      let finished = false, t1 = null;
      const data = { scenario: t.scenario, condition: t.condition, prompt_type: t.prompt_type, prompt_text: t.text, person_side: t.person_side, test_image: t.image, question_audio_played: false };
      const end = (extra) => { if (finished) return; finished = true; el.innerHTML = ''; finishWith(this.jsPsych, Object.assign(data, extra || {})); };
      const showPictures = () => {
        t1 = performance.now();
        s.innerHTML = '<img class="testimg" src="assets/' + t.image + '" alt="">' + (showText ? '<div class="qtext">' + t.text + '</div>' : '');
        if (adults) {
          s.insertAdjacentHTML('beforeend', '<div class="clickzone l"></div><div class="clickzone r"></div>');
          const resp = side => end({ response_side: side, response_entity: side === t.person_side ? 'person' : 'object', rt: Math.round(performance.now() - t1) });
          s.querySelector('.l').onclick = () => resp('left'); s.querySelector('.r').onclick = () => resp('right');
        } else later(() => end({ look_ms: T.childLookMs }), T.childLookMs);
      };
      const a = narr();
      if (a) { data.question_audio_played = true; a.done.then(() => later(showPictures, 300)); }
      else later(showPictures, T.questionNoAudioMs);
      window.__skip = () => end({ skipped: true });
    }
  }
  TestPlugin.info = base('tort-test');

  // options preview: the two pictures are shown BEFORE the bullseye flash and the question
  class PreviewPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el, t) {
      stage(el, '<img class="testimg" src="assets/' + t.image + '" alt="">');
      const end = () => { el.innerHTML = ''; finishWith(this.jsPsych, { image: t.image, preview_ms: t.duration }); };
      later(end, t.duration); window.__skip = end;
    }
  }
  PreviewPlugin.info = base('tort-preview');

  // ---------- design / randomization ----------
  // 1) each participant gets N scenarios chosen at random (?scenarios=a,b overrides)
  let scenarios = SC_OVERRIDE.length ? SC_OVERRIDE.map(id => C.scenarios.find(x => x.id === id))
    : shuffle(C.scenarios).slice(0, Math.min(C.scenariosPerParticipant, C.scenarios.length));
  if (!SC_OVERRIDE.length && !C.randomizeScenarioOrder) scenarios = C.scenarios.filter(x => scenarios.includes(x));
  // 2) from each scenario: ALL test conditions, in random order
  const condOrders = scenarios.map(() => C.randomizeConditionOrder ? shuffle(C.conditions) : C.conditions.slice());
  // 3) the person stays on the same side for every test picture of this participant
  const PERSON_SIDE = ['left', 'right'].includes(SIDE_OVERRIDE) ? SIDE_OVERRIDE : (['left', 'right'].includes(C.personSide) ? C.personSide : pick(['left', 'right']));
  // 4) teaching condition (between subjects)
  const TEACH = FIXED_T || pick(C.teachingConditions);

  // ---------- timeline ----------
  const tl = [];
  scenarios.forEach((sc, k) => {
    const L = sc.label;
    const D = extra => Object.assign({ screen_label: '', participant: PID, group: GROUP, seed: SEED, teaching_condition: TEACH, person_side: PERSON_SIDE, scenario: sc.id, scenario_position: k + 1 }, extra);
    const push = (label, type, params, data) => tl.push(Object.assign({ type, _label: label, data: D(Object.assign({ screen_label: label }, data || {})) }, params));
    // teaching (once per scenario)
    push(L + ' · teaching video (' + TEACH + ')', MediaPlugin, { video: sc.training[TEACH], narration: sc.id + '_training_' + TEACH, speed: T.teachSpeed, hold: T.teachEndHoldMs }, { phase: 'teaching' });
    // all test events of this scenario, random order
    condOrders[k].forEach((cond, e) => {
      const tag = L + ' · ' + cond + ' · ', dd = { condition: cond, event_position: e + 1 };
      if (C.lookingSetup === 'event' || (C.lookingSetup === 'scenario' && e === 0))
        push(tag + 'looking setup (bouncing object)', BouncePlugin, { sides: T.bounceSides, perSide: T.bounceMsPerSide }, Object.assign({ phase: 'look_setup_bounce' }, dd));
      push(tag + 'event video', MediaPlugin, { video: sc.events[cond], narration: sc.id + '_' + cond }, Object.assign({ phase: 'test_event' }, dd));
      const img = PERSON_SIDE === 'left' ? sc.test.person_left : sc.test.person_right;
      shuffle(C.promptTypes).forEach((pt, i) => {
        const d2 = Object.assign({ prompt_type: pt, trial_in_event: i + 1 }, dd);
        // options first -> bullseye flash -> question -> options again
        push(tag + 'test ' + (i + 1) + ' options first', PreviewPlugin, { image: img, duration: GROUP === 'adults' ? T.previewMsAdults : T.previewMs }, Object.assign({ phase: 'test_options_preview' }, d2));
        push(tag + 'test ' + (i + 1) + ' bullseye flash', AttentionPlugin, { duration: T.quickFlashMs }, Object.assign({ phase: 'test_flash' }, d2));
        push(tag + 'test ' + (i + 1) + ' question (' + pt + ')', TestPlugin, { scenario: sc.id, condition: cond, prompt_type: pt, text: sc.prompts[pt], audio: sc.id + '_q_' + pt, image: img, person_side: PERSON_SIDE }, Object.assign({ phase: 'test_question' }, d2));
      });
    });
    if (k < scenarios.length - 1) push(L + ' · next story screen', ScreenPlugin, { title: '', body: '', button: C.text.nextStory }, { phase: 'between' });
  });

  // ---------- asset list + preload ----------
  function allAudioNames() {
    const n = [];
    C.scenarios.forEach(sc => { C.teachingConditions.forEach(tc => n.push(sc.id + '_training_' + tc)); C.conditions.forEach(c => n.push(sc.id + '_' + c)); C.promptTypes.forEach(p => n.push(sc.id + '_q_' + p)); });
    return n;
  }
  function preload() {
    const jobs = [];
    const lim = (p) => new Promise(r => setTimeout(r, T.audioLoadTimeoutMs, p));
    scenarios.forEach(sc => {
      const vids = Object.values(sc.training).concat(Object.values(sc.events));
      vids.forEach(p => jobs.push(new Promise(res => { const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.oncanplaythrough = v.onerror = res; v.src = vid(p); setTimeout(res, 15000); })));
      [sc.test.person_left, sc.test.person_right].forEach(p => jobs.push(new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = 'assets/' + p; })));
    });
    allAudioNames().forEach(n => { const src = aud(n); jobs.push(new Promise(res => { const a = new Audio(); a.preload = 'auto'; a.oncanplaythrough = () => { AUDIO_OK[src] = true; res(); }; a.onerror = () => { AUDIO_OK[src] = false; res(); }; a.src = src; setTimeout(() => { if (AUDIO_OK[src] === undefined) AUDIO_OK[src] = false; res(); }, T.audioLoadTimeoutMs); })); });
    return Promise.all(jobs);
  }

  // ---------- run ----------
  const jsPsych = initJsPsych({ display_element: 'jspsych-target' });
  window.jsPsych = jsPsych;
  const t0 = {
    type: ScreenPlugin, fullscreen: C.requestFullscreen, button: 'Start', _label: 'Welcome / start',
    title: GROUP === 'adults' ? C.text.adultWelcomeTitle : C.text.childWelcomeTitle,
    body: GROUP === 'adults' ? C.text.adultWelcomeBody : C.text.childWelcomeBody,
    data: { screen_label: 'welcome', phase: 'welcome', participant: PID, group: GROUP, seed: SEED }
  };
  // loading gate: waits for assets, then lets the researcher / participant continue
  class LoadPlugin {
    constructor(j) { this.jsPsych = j; }
    trial(el) { stage(el, '<div class="card"><h1>Loading…</h1></div>'); preload().then(() => { el.innerHTML = ''; finishWith(this.jsPsych, { audio_found: Object.keys(AUDIO_OK).filter(k => AUDIO_OK[k]).length }); }); }
  }
  LoadPlugin.info = base('tort-load');
  const body = tl.slice(Math.min(START, tl.length));
  const timeline = [t0, { type: LoadPlugin, data: { phase: 'preload' } }].concat(body, [{ type: EndPlugin, title: C.text.endTitle, data: { phase: 'end' } }]);
  jsPsych.data.addProperties({ seed: SEED, teaching_condition: TEACH, person_side: PERSON_SIDE, scenario_order: scenarios.map(s => s.id).join('>'), condition_orders: condOrders.map(o => o.join('>')).join(' | ') });

  // ---------- researcher panel ----------
  if (RESEARCHER) {
    const ids = C.scenarios.map(x => x.id), pairs = []; ids.forEach((a, i) => ids.slice(i + 1).forEach(b => pairs.push(a + ',' + b)));
    const rp = document.createElement('div'); rp.id = 'rp';
    const opt = (v, cur, l) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + (l || v) + '</option>';
    rp.innerHTML = '<div><b>Researcher panel</b> <a href="#" id="rpm" style="float:right">–</a></div><div class="body">' +
      '<h4>Design</h4><select id="rg">' + opt('children', GROUP) + opt('adults', GROUP) + '</select>' +
      '<select id="rc">' + opt('', SC_OVERRIDE.join(','), 'random scenarios') + pairs.map(p => opt(p, SC_OVERRIDE.join(','), 'scenarios: ' + p.replace(',', ' + '))).join('') + '</select>' +
      '<select id="rd">' + opt('', SIDE_OVERRIDE || '', 'random person side') + opt('left', SIDE_OVERRIDE || '', 'person left') + opt('right', SIDE_OVERRIDE || '', 'person right') + '</select>' +
      '<select id="rt">' + opt('', FIXED_T || '', 'random teaching') + C.teachingConditions.map(c => opt(c, FIXED_T || '', 'teaching: ' + c)).join('') + '</select><button id="rr">Apply (reload)</button>' +
      '<p style="margin:4px 0">Teaching: <b>' + TEACH + '</b><br>Order: <b>' + scenarios.map(s => s.id).join(' → ') + '</b><br>Condition orders: <b>' + condOrders.map(o => o.join('→')).join(' | ') + '</b><br>Person side: <b>' + PERSON_SIDE + '</b><br>seed ' + SEED + '</p>' +
      '<button id="rs" class="sec">Skip current screen (N)</button><h4>Jump to screen</h4>' +
      tl.map((x, i) => '<button class="j' + (i === START ? ' cur' : '') + '" data-i="' + i + '">' + (i + 1) + '. ' + x._label + '</button>').join('') + '</div>';
    document.body.appendChild(rp);
    const go = (start) => { const u = new URL(location.href); u.searchParams.set('researcher', '1'); u.searchParams.set('group', rp.querySelector('#rg').value); const c = rp.querySelector('#rc').value; c ? u.searchParams.set('scenarios', c) : u.searchParams.delete('scenarios'); const sd = rp.querySelector('#rd').value; sd ? u.searchParams.set('side', sd) : u.searchParams.delete('side'); const tt = rp.querySelector('#rt').value; tt ? u.searchParams.set('teaching', tt) : u.searchParams.delete('teaching'); u.searchParams.set('seed', SEED); start ? u.searchParams.set('start', start) : u.searchParams.delete('start'); location.href = u; };
    rp.querySelector('#rr').onclick = () => go(START);
    rp.querySelector('#rs').onclick = () => window.__skip && window.__skip();
    rp.querySelector('#rpm').onclick = e => { e.preventDefault(); rp.classList.toggle('min'); };
    rp.querySelectorAll('.j').forEach(b => b.onclick = () => go(+b.dataset.i));
    addEventListener('keydown', e => { if ((e.key === 'n' || e.key === 'N') && window.__skip) window.__skip(); });
  }
  jsPsych.run(timeline);
})();
