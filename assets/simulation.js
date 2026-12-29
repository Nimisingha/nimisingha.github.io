/* A deliberately simple ambulance dispatch illustration.
   It is NOT the published NetLogo model and its outputs are not research findings. */
const SITE = { x: .15, y: .60 };
const PLACES = {
  regional: { name: 'Regional hospital', x: .50, y: .17, beds: 4, care: 30, via: [[.15, .36], [.50, .36]] },
  city:     { name: 'City hospital',     x: .84, y: .52, beds: 5, care: 30, via: [[.15, .36], [.84, .36]] },
  field:    { name: 'Field hospital',    x: .44, y: .82, beds: 6, care: 25, via: [[.15, .82]] }
};
for (const p of Object.values(PLACES)) {
  p.path = [[SITE.x, SITE.y], ...p.via, [p.x, p.y]];
  p.legs = p.path.slice(1).map((b, i) => Math.hypot(b[0] - p.path[i][0], b[1] - p.path[i][1]));
  p.length = p.legs.reduce((a, b) => a + b, 0);
}
const SPEED = .05, CREWS = 6, PATIENTS = 36;

function createSim(rule, withField) {
  const open = withField ? ['field', 'regional', 'city'] : ['regional', 'city'];
  const s = {
    t: 0, rule, withField, open, started: 0, waitSum: 0, done: 0,
    // 0 = immediate, 1 = delayed, 2 = minor; the same casualties in every run
    waiting: Array.from({ length: PATIENTS }, (_, i) => [0, 1, 2, 1, 2, 2][i % 6]).sort(),
    crews: Array.from({ length: CREWS }, (_, i) => ({ state: 'idle', ready: i * 2, pos: 0 })),
    at: Object.fromEntries(open.map(k => [k, { queue: [], beds: [], treated: 0, inbound: 0 }]))
  };
  return s;
}
function choose(s) {
  if (s.rule === 'nearest') return s.open.reduce((a, b) => PLACES[b].length < PLACES[a].length ? b : a);
  const cost = k => {
    const p = PLACES[k], h = s.at[k];
    const ahead = h.queue.length + h.beds.length + h.inbound - p.beds + 1;
    return p.length / SPEED + Math.max(0, ahead) * p.care / p.beds;
  };
  return s.open.reduce((a, b) => cost(b) < cost(a) ? b : a);
}
function step(s, dt) {
  s.t += dt;
  for (const c of s.crews) {
    if (c.state === 'idle' && s.waiting.length && s.t >= c.ready) {
      c.to = choose(s); c.patient = s.waiting.shift(); c.state = 'out'; c.pos = 0; s.at[c.to].inbound++;
    } else if (c.state === 'out') {
      c.pos += SPEED * dt;
      if (c.pos >= PLACES[c.to].length) {
        s.at[c.to].inbound--; s.at[c.to].queue.push(c.patient); s.at[c.to].queue.sort();
        c.patient = null; c.state = 'back';
      }
    } else if (c.state === 'back') {
      c.pos -= SPEED * dt;
      if (c.pos <= 0) { c.pos = 0; c.state = 'idle'; c.ready = s.t + 2; }
    }
  }
  for (const k of s.open) {
    const h = s.at[k], p = PLACES[k];
    h.beds = h.beds.filter(b => { if (s.t >= b.until) { h.treated++; s.done++; return false; } return true; });
    while (h.queue.length && h.beds.length < p.beds) {
      h.beds.push({ level: h.queue.shift(), until: s.t + p.care }); s.started++; s.waitSum += s.t;
    }
  }
}
if (typeof module !== 'undefined') module.exports = { createSim, step, PATIENTS };

if (typeof document !== 'undefined') {
  const canvas = document.getElementById('sim-canvas'), g = canvas.getContext('2d');
  const out = document.getElementById('sim-result'), play = document.getElementById('sim-play');
  const TRIAGE = ['#e58f80', '#e6cb82', '#9cc7a8'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rule = 'nearest', withField = false, running = !still, sim, last = 0, hold = 0, previous = '', said = '', visible = true, W = 0, H = 0;

  const setup = () => (withField ? 'with' : 'without') + ' a field hospital, ' + (rule === 'nearest' ? 'nearest hospital' : 'shortest expected wait');
  const reset = () => { sim = createSim(rule, withField); hold = 0; };
  const size = () => {
    const r = devicePixelRatio || 1; W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * r; canvas.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); draw();
  };
  const line = (pts, w, c) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * H)); g.lineWidth = w; g.strokeStyle = c; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
  const dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
  const text = (t, x, y, a = 'center', c = '#f2f6f7', w = 600) => { g.font = w + ' 14px Barlow, Arial, sans-serif'; g.textAlign = a; g.fillStyle = c; g.fillText(t, x, y); };
  const along = (p, d) => {
    for (let i = 0; i < p.legs.length; i++) {
      if (d <= p.legs[i]) { const f = d / p.legs[i], a = p.path[i], b = p.path[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
      d -= p.legs[i];
    }
    return p.path[p.path.length - 1];
  };
  function draw() {
    if (!sim || !W) return;
    g.clearRect(0, 0, W, H);
    for (const k of ['regional', 'city', 'field']) if (k !== 'field' || withField) line(PLACES[k].path, 12, '#4f6c7c');
    // casualties still at the incident
    const sx = SITE.x * W, sy = SITE.y * H;
    dot(sx, sy, 34, '#c79a74');
    sim.waiting.forEach((l, i) => { const a = i * 2.4, r = 4.6 * Math.sqrt(i); dot(sx + r * Math.cos(a), sy + r * Math.sin(a), 3.7, '#2b3f4c'); dot(sx + r * Math.cos(a), sy + r * Math.sin(a), 2.8, TRIAGE[l]); });
    text('Incident', sx + (withField ? 40 : 0), withField ? sy + 5 : sy + 54, withField ? 'left' : 'center');
    for (const k of sim.open) {
      const p = PLACES[k], h = sim.at[k], x = p.x * W, y = p.y * H;
      if (k === 'field') { g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 24, y + 17); g.lineTo(x - 24, y + 17); g.closePath(); g.fillStyle = '#c79a74'; g.fill(); }
      else { g.fillStyle = '#f2f6f7'; g.fillRect(x - 18, y - 18, 36, 36); g.font = '600 24px Barlow, Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#2b3f4c'; g.fillText('H', x, y + 9); }
      // name, and treated count, clear of the roads
      const above = k === 'regional';
      text(p.name, x, above ? y - 27 : y + 36);
      const qx = x + 30;
      h.beds.forEach((b, i) => dot(qx + (i % 3) * 10, y - 12 + Math.floor(i / 3) * 10, 3.8, TRIAGE[b.level]));
      h.queue.forEach((l, i) => { g.beginPath(); g.arc(x - 30 - (i % 4) * 10, y - 12 + Math.floor(i / 4) * 10, 3.2, 0, 7); g.lineWidth = 1.8; g.strokeStyle = TRIAGE[l]; g.stroke(); });
      if (above) text(h.treated + ' treated', qx, y + 20, 'left', '#cddae0', 500); else text(h.treated + ' treated', x, y + 54, 'center', '#cddae0', 500);
    }
    for (const c of sim.crews) if (c.state !== 'idle') {
      const [px, py] = along(PLACES[c.to], Math.max(0, c.pos)), x = px * W, y = py * H;
      g.fillStyle = '#f2f6f7'; g.fillRect(x - 8, y - 6, 16, 12);
      if (c.patient !== null) dot(x, y, 4, TRIAGE[c.patient]);
    }
    const mean = sim.started ? Math.round(sim.waitSum / sim.started) : 0;
    const msg = sim.done === PATIENTS ? `All ${PATIENTS} treated. Average time to treatment: ${mean} simulated minutes.`
      : `${sim.done} of ${PATIENTS} treated after ${Math.round(sim.t)} simulated minutes.`;
    const full = msg + (previous ? ' Last run, ' + previous : '');
    if (full !== said) out.textContent = said = full;
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (running && visible) {
      if (sim.done < PATIENTS) { for (let i = 0; i < 4; i++) step(sim, dt * 2.2); }
      else if ((hold += dt) > 6) { remember(); reset(); }
      draw();
    }
    requestAnimationFrame(frame);
  }
  const remember = () => { if (sim.done === PATIENTS) previous = `${setup()}: ${Math.round(sim.waitSum / sim.started)}.`; };
  const label = () => { play.textContent = running ? 'Pause' : 'Play'; };
  document.querySelectorAll('[data-rule]').forEach(b => b.addEventListener('click', () => {
    remember(); rule = b.dataset.rule; document.querySelectorAll('[data-rule]').forEach(o => o.setAttribute('aria-pressed', o === b)); reset(); draw();
  }));
  document.getElementById('sim-field').addEventListener('click', e => {
    remember(); withField = !withField; e.currentTarget.setAttribute('aria-pressed', withField); reset(); draw();
  });
  play.addEventListener('click', () => { running = !running; label(); });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);
  label(); reset(); new ResizeObserver(size).observe(canvas); document.fonts?.ready.then(draw); requestAnimationFrame(frame);
}
