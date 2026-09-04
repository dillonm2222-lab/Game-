// HUD, menus, shop, summary screens
'use strict';

const UI = { shopTab: 'suits', site: 'lake' };
const $ = (id) => document.getElementById(id);
const fmt = (n) => '$' + Math.round(n).toLocaleString();

UI.toast = function (msg, kind) {
  const box = $('toasts'); if (!box) return;
  if (box.lastChild && box.lastChild.textContent === msg) { box.lastChild.style.opacity = '1'; return; }
  const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 5) box.removeChild(box.firstChild);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.5s'; setTimeout(() => el.remove(), 500); }, kind === 'warn' || kind === 'legendary' ? 5000 : 3200);
};

UI.showScreen = function (name) {
  for (const s of document.querySelectorAll('.screen')) s.classList.add('hidden');
  if (name && name !== 'dive') $(name).classList.remove('hidden');
  $('hud').classList.toggle('hidden', name !== 'dive');
};

// ---------- HUD ----------
UI.updateHUD = function (game) {
  const p = game.player, w = game.world, b = w.biome;
  // Payload
  const grid = $('inv-grid'); grid.innerHTML = '';
  const slots = p.slots || 12;
  for (let i = 0; i < slots; i++) {
    const it = p.inventory[i]; const d = document.createElement('div');
    d.className = 'slot' + (it ? ' ' + it.tier : ''); d.title = it ? it.name : ''; d.textContent = it ? it.weight + 'kg' : '';
    grid.appendChild(d);
  }
  const wr = Math.min(1, p.weight / p.capacity);
  const wf = $('weight-fill'); wf.style.width = (wr * 100) + '%';
  wf.style.background = wr < 0.5 ? '#22c55e' : wr < 0.85 ? '#eab308' : '#ef4444';
  $('weight-text').textContent = Math.round(p.weight) + ' / ' + p.capacity + ' kg · speed ' + Math.round(p.speed / p.baseSpeed * 100) + '%';
  $('overload').classList.toggle('hidden', !p.overloaded);
  // Vitals
  $('hp-fill').style.width = (p.hp / p.maxHp * 100) + '%';
  $('panic-fill').style.width = p.panic + '%';
  $('bends-fill').style.width = p.bends + '%';
  $('depth-val').textContent = Math.round(p.depth);
  $('depth-limit').textContent = '/ suit limit ' + p.suit.maxDepth + ' m';
  $('depth').classList.toggle('over', p.overPressure);
  $('breach').classList.toggle('hidden', p.breaches <= 0);
  const warns = [];
  if (p.overPressure) warns.push('⚠ PRESSURE EXCEEDS SUIT RATING — ASCEND');
  if (p.ascentRate > DATA.CONST.BENDS_ASCENT_RATE && p.depth > 8) warns.push('⚠ ASCENDING TOO FAST — DECOMPRESSION WARNING');
  if (p.narcosis > 0) warns.push('NARCOSIS ' + p.narcosis.toFixed(1) + 's — CONTROLS INVERTED');
  if (p.stun > 0) warns.push('STUNNED ' + p.stun.toFixed(1) + 's');
  if (p.grabbed) warns.push('GRABBED — MASH WASD');
  if (w.blackTide > 0) warns.push('BLACK TIDE ' + Math.ceil(w.blackTide) + 's');
  if (p.meltdown > 0) warns.push('☢ MELTDOWN ' + p.meltdown.toFixed(0) + 's');
  if (p.o2 < 40 && p.maxO2 !== Infinity) warns.push('LOW OXYGEN');
  $('warn-line').textContent = warns[0] || (p.depth < 3 && Math.abs(p.x - w.boatX) < 140 ? '[E] EXTRACT TO THE BOAT' : '');
  UI.o2Gauge(p);
  // Weapon
  if (p.weapon) {
    const wd = DATA.WEAPONS[p.weapon];
    $('weapon-name').textContent = wd.name;
    $('weapon-ammo').textContent = wd.ammo === Infinity ? '∞' : p.ammo[p.weapon] + ' / ' + wd.ammo;
  } else { $('weapon-name').textContent = 'UNARMED'; $('weapon-ammo').textContent = ''; }
  $('quick').innerHTML = '<span class="q"><b>R</b> tape ' + p.tools.tape + '</span><span class="q"><b>X</b> flare ' + p.tools.flare + '</span><span class="q"><b>C</b> decoy ' + p.tools.decoy + '</span><span class="q"><b>Q</b> bait ' + p.bait + '</span><span class="q">torch ' + p.tools.torch + '</span><span class="q"><b>F</b> light ' + (p.flashlight ? Math.round(p.battery * 100) + '%' : 'OFF') + '</span>' + (p.fins.dash ? '<span class="q"><b>SHIFT</b> dash ' + (p.dashCd > 0 ? p.dashCd.toFixed(1) : 'READY') + '</span>' : '');
  // Zone
  const zone = b.zones.find(z => p.depth >= z.from && p.depth < z.to) || b.zones[0];
  $('zone-label').textContent = b.name.toUpperCase() + ' · ' + zone.name.toUpperCase();
  // Boss bar
  const boss = w.creatures.find(c => c.alive && c.def.difficulty === 'Boss' && (c.type !== 'kraken' || c.phase > 0) && Math.hypot(c.x - p.x, c.y - p.y) < 900);
  $('boss-bar').classList.toggle('hidden', !boss);
  if (boss) {
    let frac = boss.hp / boss.maxHp, name = boss.def.name;
    if (boss.type === 'kraken' && boss.phase === 1) { const alive = boss.tentacles.filter(t => t.alive); frac = alive.reduce((s, t) => s + t.hp, 0) / (30 * 4); name += ' — PHASE 1: SEVER THE TENTACLES'; }
    else if (boss.type === 'kraken') name += ' — PHASE ' + boss.phase + (boss.phase === 3 ? ' · CABLES SNAP IN ' + Math.ceil(boss.dragT) + 's' : '');
    $('boss-name').textContent = name; $('boss-fill').style.width = (frac * 100) + '%';
  }
  let obj = '<div>Haul: ' + fmt(p.inventory.reduce((s, i) => s + i.value, 0)) + ' · ' + p.inventory.length + '/' + p.slots + ' slots · ' + Math.floor(game.diveTime / 60) + ':' + String(Math.floor(game.diveTime % 60)).padStart(2, '0') + '</div>';
  for (const c of game.save.contracts || []) obj += '<div class="hc' + (c.done ? ' done' : '') + '">' + (c.done ? '✓ ' : '☐ ') + c.text + ' <span class="dim">' + Contracts.progressText(c) + ' · ' + fmt(c.reward) + '</span></div>';
  $('objective').innerHTML = obj;
  UI.radar(game);
};

UI.o2Gauge = function (p) {
  const c = $('o2-gauge'), ctx = c.getContext('2d'); ctx.clearRect(0, 0, 110, 110);
  const frac = p.maxO2 === Infinity ? 1 : p.o2 / p.maxO2;
  ctx.lineWidth = 10; ctx.strokeStyle = '#1e293b'; ctx.beginPath(); ctx.arc(55, 55, 44, 0, 6.28); ctx.stroke();
  ctx.strokeStyle = frac > 0.4 ? '#38bdf8' : frac > 0.2 ? '#fbbf24' : '#ef4444';
  ctx.beginPath(); ctx.arc(55, 55, 44, -1.57, -1.57 + frac * 6.28); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
  ctx.fillText(p.maxO2 === Infinity ? '∞' : Math.ceil(p.o2) + 's', 55, 52);
  ctx.font = '9px monospace'; ctx.fillStyle = '#94a3b8'; ctx.fillText('O2 ' + p.o2Burn.toFixed(1) + '×', 55, 68);
  if (p.breaches > 0) { ctx.fillStyle = '#f87171'; ctx.fillText('BREACH ×' + p.breaches, 55, 82); }
};

UI.radar = function (game) {
  const c = $('radar-canvas'), ctx = c.getContext('2d'), p = game.player, w = game.world, R = 75, range = 1100;
  ctx.clearRect(0, 0, 150, 150);
  ctx.fillStyle = 'rgba(2,20,40,0.9)'; ctx.beginPath(); ctx.arc(R, R, R, 0, 6.28); ctx.fill();
  ctx.strokeStyle = 'rgba(56,189,248,0.3)'; ctx.lineWidth = 1;
  for (const r of [25, 50, 74]) { ctx.beginPath(); ctx.arc(R, R, r, 0, 6.28); ctx.stroke(); }
  const pulse = (game.time % 3) / 3;
  ctx.strokeStyle = 'rgba(56,189,248,' + (1 - pulse) + ')'; ctx.beginPath(); ctx.arc(R, R, pulse * R, 0, 6.28); ctx.stroke();
  const toR = (x, y) => [R + (x - p.x) / range * R, R + (y - p.y) / range * R];
  // faint terrain echoes
  ctx.fillStyle = 'rgba(148,163,184,0.25)';
  for (const b of w.blocks) { if (b.broken || b.type === 'wall') continue; const [x, y] = toR(b.x + b.w / 2, b.y + b.h / 2); if (Math.hypot(x - R, y - R) < R) ctx.fillRect(x - 1, y - 1, Math.max(2, b.w / range * R), Math.max(2, b.h / range * R)); }
  // loot (scanner: all; sonar op: rare+)
  for (const l of w.loot) {
    if (l.picked) continue;
    const show = game.save.boat.scanner || (game.save.boat.sonarOp && ['rare', 'epic', 'legendary'].includes(l.tier)) || l.legendary;
    if (!show) continue;
    const [x, y] = toR(l.x, l.y); if (Math.hypot(x - R, y - R) > R) continue;
    ctx.fillStyle = DATA.TIERS[l.tier].color; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  // creatures
  for (const cr of w.creatures) {
    if (!cr.alive) continue;
    const [x, y] = toR(cr.x, cr.y); if (Math.hypot(x - R, y - R) > R) continue;
    ctx.fillStyle = cr.def.difficulty === 'Boss' ? '#f43f5e' : cr.def.difficulty === 'Moderate' ? '#fb923c' : '#facc15';
    ctx.beginPath(); ctx.arc(x, y, cr.def.difficulty === 'Boss' ? 4 : 2.5, 0, 6.28); ctx.fill();
  }
  // boat direction
  const ang = Math.atan2(0 - p.y, w.boatX - p.x);
  ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(R + Math.cos(ang) * 68, R + Math.sin(ang) * 68, 3, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(R, R, 2.5, 0, 6.28); ctx.fill();
};

// ---------- STORY ----------
UI.STORY = [
  '<div class="dir">The screen fades in from black. The heavy, rhythmic sound of a mechanical respirator. <i>Inhale. Exhale.</i></div><div class="dir">Rain lashes the glass of a rusted wheelhouse. A desk buried in unpaid bills, eviction notices, and a faded photograph of a salvage vessel: <b>THE SEABOUND SPIRIT</b>.</div><div class="dir">An old radio crackles to life.</div>',
  '<div class="cue">RADIO VOICE (static)</div><div class="line">"Captain? You reading me? Weather station says Hurricane Arthur is tracking over your coordinates in forty-eight hours. Pull anchor and head back to port. Now."</div><div class="dir">A hand turns the dial. It belongs to <b>Mac</b> — a third-generation deep-sea salvager who has spent his life chasing the ghost galleon <i>El Dorado</i> and its king\'s ransom in Aztec gold.</div>',
  '<div class="cue">MAC</div><div class="line">"Can\'t do that, Chloe. The bank seizes the boat on Monday. If I head back empty-handed, The Spirit gets auctioned off, and my grandfather\'s legacy goes with it."</div><div class="cue">CHLOE (over radio)</div><div class="line">"Mac, the sonar in that trench is off the charts. The plates shifted after last month\'s tremor. Cave-ins, rogue thermal currents, and... things moving down there that shouldn\'t be swimming in cold water. It\'s suicide."</div>',
  '<div class="dir">Through the storm, a massive, unnatural shadow slides beneath the black waves. The scanner blips: a concentrated signature of 24-karat gold, three hundred meters down.</div><div class="cue">MAC</div><div class="line">"She\'s right under me, Chloe. I can feel it. I\'m putting the suit on."</div><div class="dir">He seals the helmet with a heavy <b>CLANG</b>. The world goes muffled. He steps to the edge of the dive platform, looks into the churning black abyss... and jumps.</div><div class="dir" style="text-align:center;margin-top:20px;color:#b45309;font-size:26px;letter-spacing:8px">ABYSSAL GOLD</div>',
];
UI.showStory = function (onDone) {
  let i = 0; UI.showScreen('story');
  const draw = () => { $('story-text').innerHTML = UI.STORY[i]; $('btn-story-next').textContent = i === UI.STORY.length - 1 ? 'BEGIN' : '▶'; };
  $('btn-story-next').onclick = () => { Audio.play('click'); i++; if (i >= UI.STORY.length) { onDone(); } else draw(); };
  draw();
};

// ---------- SUMMARY ----------
UI.renderSummary = function (game, result) {
  UI.showScreen('summary');
  $('summary-title').textContent = result.success ? 'EXTRACTED — HAUL APPRAISAL' : 'DIVE FAILED';
  $('summary-title').style.color = result.success ? '#fbbf24' : '#f87171';
  $('summary-reason').textContent = result.reason + (result.success ? '' : ' — haul lost.');
  const conv = $('conveyor'); conv.innerHTML = '';
  const lines = $('summary-lines');
  const redraw = () => {
    lines.innerHTML = '';
    for (const it of result.items) { const d = document.createElement('div'); d.innerHTML = '<span style="color:' + DATA.TIERS[it.tier].color + '">' + it.name + (it.restored ? ' ✦ restored ×' + it.restored : '') + '</span><span>' + fmt(it.sale) + ' <span class="dim">(' + Math.round(it.mult * 100) + '% market)</span></span>'; lines.appendChild(d); }
    for (const l of result.extra) { const d = document.createElement('div'); d.innerHTML = '<span>' + l[0] + '</span><span>' + l[1] + '</span>'; lines.appendChild(d); }
    $('summary-total').textContent = fmt(Game.summaryTotal(result));
  };
  redraw();
  if (result.success) {
    result.items.forEach((it, i) => setTimeout(() => { const c = document.createElement('div'); c.className = 'coin'; c.style.background = DATA.TIERS[it.tier].color; conv.appendChild(c); Audio.play('clink'); }, i * 220));
  }
  const rb = $('restore-box'), ri = $('restore-items'); ri.innerHTML = '';
  const restorable = result.success && game.save.boat.bench ? result.items.filter(it => it.barnacled && !it.restored) : [];
  rb.classList.toggle('hidden', !restorable.length);
  for (const it of restorable) {
    const b = document.createElement('button'); b.textContent = 'Clean ' + it.name + ' ($200)';
    b.onclick = () => { if (game.save.wallet + Game.summaryTotal(result) < 200) { Audio.play('deny'); return; } result.extra.push(['Restoration: ' + it.name, '-$200']); const r = Math.random(); it.restored = r < 0.2 ? 3 : r < 0.55 ? 1.6 : 1; it.sale = it.base * it.mult * it.restored; Audio.play(it.restored > 1 ? 'pickup' : 'deny', 'epic'); UI.toast(it.restored > 1 ? 'Pristine! ' + it.name + ' is worth ×' + it.restored : 'Just barnacles. No change.', it.restored > 1 ? 'good' : ''); UI.renderSummary(game, result); };
    ri.appendChild(b);
  }
  $('btn-summary-ok').onclick = () => { Audio.play('click'); Game.finishSummary(result); };
};
