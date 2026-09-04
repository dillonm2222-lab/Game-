// Salvage shop: upgrade rails, drawn icons, before/after stats, live diver preview, contracts board
'use strict';

UI.CATS = [
  ['suits', 'SUITS', 'suit', DATA.SUITS, 'suit'],
  ['rigs', 'SALVAGE RIG', 'rig', DATA.RIGS, 'rig'],
  ['weapons', 'WEAPONS', 'weapon', null, null],
  ['tanks', 'O2 TANKS', 'tank', DATA.TANKS, 'tank'],
  ['fins', 'PROPULSION', 'fins', DATA.FINS, 'fins'],
  ['lights', 'LIGHTS', 'light', DATA.LIGHTS, 'light'],
  ['boat', 'BOAT & CREW', 'boat', null, null],
  ['supplies', 'SUPPLIES', 'supply', null, null],
  ['contracts', 'CONTRACTS', null, null, null],
];
UI.shopTab = 'suits';
UI.selected = null;

// ---------- ICONS (vector, drawn on small canvases) ----------
UI.drawIcon = function (cv, cat, item, tierIdx) {
  const ctx = cv.getContext('2d'), S = cv.width; ctx.clearRect(0, 0, S, S);
  ctx.save(); ctx.translate(S / 2, S / 2); const u = S / 64; ctx.scale(u, u); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const t = tierIdx || 0;
  const tierCol = ['#94a3b8', '#4ade80', '#60a5fa', '#c084fc', '#fbbf24'][Math.min(4, t)];
  switch (cat) {
    case 'suits': {
      const body = ['#0f172a', '#334155', '#b45309', '#525c6b', '#6d28d9'][t];
      ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 8, 12 + t * 1.5, 17 + t, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = t >= 2 ? '#e5e7eb' : '#1e293b'; ctx.beginPath(); ctx.arc(0, -14, 10 + (t >= 2 ? 2 : 0), 0, 6.28); ctx.fill();
      ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(3, -14, 5, 0, 6.28); ctx.fill();
      if (t >= 3) { ctx.fillStyle = '#fde68a'; ctx.fillRect(-16, 0, 4, 4); ctx.fillRect(12, 0, 4, 4); }
      if (t === 4) { ctx.strokeStyle = 'rgba(167,139,250,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 2, 26, 0, 6.28); ctx.stroke(); }
      break;
    }
    case 'rigs': {
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
      if (t === 0) { ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(14, -10); ctx.lineTo(18, 20); ctx.lineTo(-18, 20); ctx.closePath(); ctx.fill(); for (let i = -12; i <= 12; i += 6) { ctx.beginPath(); ctx.moveTo(i, -8); ctx.lineTo(i, 18); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-10, -10); ctx.quadraticCurveTo(0, -24, 10, -10); ctx.stroke(); }
      else if (t === 1) { ctx.fillStyle = '#78350f'; ctx.fillRect(-20, -18, 40, 36); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.strokeRect(-14, -12, 28, 24); ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(20, 0); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke(); }
      else if (t === 2) { ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.ellipse(0, -8, 16, 14, 0, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-6, 22); ctx.moveTo(8, 4); ctx.lineTo(6, 22); ctx.stroke(); ctx.fillStyle = '#fbbf24'; ctx.fillRect(-10, 20, 20, 6); }
      else { ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.ellipse(0, 2, 20, 10, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#1e293b'; ctx.fillRect(-6, -14, 12, 8); ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(14, 2, 4, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -14, 12, 3.4, 6.0); ctx.stroke(); }
      break;
    }
    case 'weapons': {
      const id = item.id;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
      if (id === 'speargun') { ctx.fillStyle = '#475569'; ctx.fillRect(-22, -3, 30, 6); ctx.fillRect(-14, 3, 8, 10); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(26, 0); ctx.stroke(); ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(20, -4); ctx.lineTo(20, 4); ctx.fill(); }
      else if (id === 'lance') { ctx.fillStyle = '#b45309'; ctx.fillRect(-24, -4, 34, 8); ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(28, 0); ctx.lineTo(10, 6); ctx.fill(); ctx.fillStyle = '#1e293b'; ctx.fillRect(-20, 4, 8, 10); }
      else if (id === 'shock') { ctx.fillStyle = '#1e3a8a'; ctx.fillRect(-24, -5, 36, 10); ctx.fillRect(-16, 5, 8, 12); ctx.strokeStyle = '#a5f3fc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(20, -2); ctx.lineTo(14, 0); ctx.lineTo(26, 8); ctx.stroke(); }
      else if (id === 'torpedo') { ctx.fillStyle = '#374151'; ctx.fillRect(-26, -8, 40, 16); ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.ellipse(16, 0, 10, 6, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#1e293b'; ctx.fillRect(-18, 8, 8, 10); }
      else { ctx.fillStyle = '#111827'; ctx.fillRect(-28, -6, 52, 12); ctx.fillStyle = '#fde68a'; ctx.fillRect(-20, -3, 36, 6); ctx.shadowColor = '#fde68a'; ctx.shadowBlur = 12; ctx.fillRect(16, -2, 12, 4); ctx.shadowBlur = 0; }
      break;
    }
    case 'tanks': {
      const n = [1, 2, 2, 1][t];
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 14; ctx.fillStyle = t === 3 ? '#4ade80' : t === 2 ? '#0ea5e9' : '#9ca3af'; ctx.fillRect(x - 6, -18, 12, 36); ctx.fillStyle = '#374151'; ctx.fillRect(x - 3, -24, 6, 6); }
      if (t === 2) { ctx.strokeStyle = '#a5f3fc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 22, 14, 3.4, 6.0); ctx.stroke(); }
      if (t === 3) { ctx.fillStyle = '#facc15'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 9, k * 2.09, k * 2.09 + 1.05); ctx.fill(); } }
      break;
    }
    case 'fins': {
      ctx.fillStyle = ['#64748b', '#0ea5e9', '#1e293b', '#f97316', '#ef4444'][t];
      ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(8, -18); ctx.lineTo(14 + t * 2, 20); ctx.lineTo(-14 - t * 2, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(-7, -18, 14, 8);
      if (t >= 3) { ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.moveTo(-8, 20); ctx.lineTo(0, 30 + t * 2); ctx.lineTo(8, 20); ctx.fill(); }
      break;
    }
    case 'lights': {
      ctx.fillStyle = '#374151'; ctx.fillRect(-24, -6, 14, 12);
      const cone = [0.35, 0.55, 0.7, 0.9][t];
      ctx.fillStyle = ['rgba(253,224,71,0.5)', 'rgba(255,255,255,0.6)', 'rgba(167,139,250,0.6)', 'rgba(56,189,248,0.6)'][t];
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.arc(-10, 0, 40, -cone, cone); ctx.closePath(); ctx.fill();
      if (t === 3) { ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; for (const r of [14, 24, 34]) { ctx.beginPath(); ctx.arc(-10, 0, r, -1.2, 1.2); ctx.stroke(); } }
      break;
    }
    case 'boat': {
      const id = item.id; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.fillStyle = '#94a3b8';
      if (id === 'winch') { ctx.beginPath(); ctx.arc(0, -10, 12, 0, 6.28); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 16); ctx.arc(-4, 20, 5, -1.57, 2.5); ctx.stroke(); }
      else if (id === 'decomp') { ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 14, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(-8, 0, 5, 0, 6.28); ctx.arc(8, 0, 5, 0, 6.28); ctx.fill(); }
      else if (id === 'scanner') { ctx.strokeStyle = '#38bdf8'; for (const r of [8, 16, 24]) { ctx.beginPath(); ctx.arc(0, 4, r, 3.3, 6.1); ctx.stroke(); } ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, 4, 3, 0, 6.28); ctx.fill(); }
      else if (id === 'bench') { ctx.fillStyle = '#78350f'; ctx.fillRect(-24, 4, 48, 8); ctx.fillRect(-18, 12, 6, 12); ctx.fillRect(12, 12, 6, 12); ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(0, -6, 8, 0, 6.28); ctx.fill(); }
      else if (id === 'medic') { ctx.fillStyle = '#ef4444'; ctx.fillRect(-6, -20, 12, 40); ctx.fillRect(-20, -6, 40, 12); }
      else { ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(0, 0, 16, 3.14, 6.28); ctx.stroke(); ctx.fillStyle = '#1e293b'; ctx.fillRect(-20, 0, 8, 12); ctx.fillRect(12, 0, 8, 12); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, 12); ctx.quadraticCurveTo(16, 24, 4, 22); ctx.stroke(); }
      break;
    }
    case 'supplies': {
      const id = item.id;
      if (id === 'tape') { ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 6.28); ctx.fill(); ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.28); ctx.fill(); ctx.fillStyle = '#e5e7eb'; ctx.fillRect(14, -4, 12, 8); }
      else if (id === 'flare') { ctx.fillStyle = '#7f1d1d'; ctx.fillRect(-4, -8, 8, 28); ctx.fillStyle = '#5eead4'; ctx.shadowColor = '#5eead4'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(0, -14, 7, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0; }
      else if (id === 'decoy') { ctx.fillStyle = '#facc15'; ctx.fillRect(-6, -6, 12, 12); ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; for (const r of [12, 20, 28]) { ctx.beginPath(); ctx.arc(0, 0, r, -0.6, 0.6); ctx.stroke(); } }
      else { ctx.fillStyle = '#374151'; ctx.fillRect(-20, -4, 24, 8); ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(26, 0); ctx.lineTo(4, 6); ctx.fill(); ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.moveTo(8, -3); ctx.lineTo(20, 0); ctx.lineTo(8, 3); ctx.fill(); }
      break;
    }
  }
  ctx.restore();
  // tier stripe
  ctx.fillStyle = tierCol; ctx.fillRect(0, S - 3, S, 3);
};

// ---------- STATS ----------
UI.itemStats = function (cat, it) {
  const pct = v => Math.round(v * 100) + '%';
  switch (cat) {
    case 'suits': return [['Health', it.maxHp], ['Armor', pct(it.armor)], ['Depth rating', it.maxDepth + ' m'], ['Bonus capacity', '+' + it.capacity + ' kg'], ['Weight penalty relief', pct(it.weightRelief)], ['Stealth', it.stealth ? 'YES (light off)' : 'no'], ['Floodlights', it.floodlight ? 'YES' : 'no']];
    case 'rigs': return [['Capacity', it.capacity + ' kg'], ['Slots', it.slots], ['Heavy-item relief', pct(it.heavyRelief)], ['Drone', it.drone ? 'YES' : 'no']];
    case 'tanks': return [['Oxygen', it.o2 === Infinity ? 'Infinite' : it.o2 + ' s'], ['Silent (no bubbles)', it.quiet ? 'YES' : 'no'], ['Meltdown risk', it.meltdown ? 'YES' : 'no']];
    case 'fins': return [['Speed', pct(it.speedMult)], ['Dash', it.dash ? 'YES (' + (it.dashCd || 5) + ' s cooldown)' : 'no']];
    case 'lights': return [['Range', it.radius + ' px'], ['Beam width', pct(it.cone)], ['Flicker', it.flicker ? 'yes' : 'no'], ['UV loot reveal', it.uv ? 'YES' : 'no'], ['Sonar pulse (V)', it.sonar ? 'YES' : 'no']];
    case 'weapons': return [['Damage', it.dmg], ['Ammo per dive', it.ammo === Infinity ? 'Unlimited' : it.ammo], ['Fire rate', (1 / it.cooldown).toFixed(1) + '/s'], ['Type', it.type === 'projectile' ? (it.explode ? 'Explosive' : 'Projectile') : it.type === 'melee' ? 'Melee (nose stun)' : it.type === 'chain' ? 'Chain lightning' : 'Piercing rail']];
    default: return [];
  }
};

// ---------- MAIN RENDER ----------
UI.renderShop = function (game) {
  const s = game.save;
  UI.showScreen('shop');
  Contracts.refill(s);
  $('wallet').textContent = fmt(s.wallet);
  $('materials').innerHTML = '<span class="mat crystal">◆ ' + (s.crystals || 0) + ' Abyssal Crystals</span> <span class="mat eye">◉ ' + (s.krakenEyes || 0) + ' Kraken Eyes</span>';
  // Category nav
  const nav = $('shop-cats'); nav.innerHTML = '';
  for (const [id, label] of UI.CATS) {
    const b = document.createElement('button'); b.className = id === UI.shopTab ? 'active' : '';
    const cv = document.createElement('canvas'); cv.width = cv.height = 36;
    if (id === 'contracts') { const c2 = cv.getContext('2d'); c2.fillStyle = '#fbbf24'; c2.fillRect(8, 6, 20, 26); c2.fillStyle = '#020617'; for (let i = 0; i < 4; i++) c2.fillRect(11, 11 + i * 5, 14, 2); }
    else { const [, , , track] = UI.CATS.find(c => c[0] === id); const idx = track ? (s[UI.CATS.find(c => c[0] === id)[4]] - 1) : 0; const item = id === 'weapons' ? { id: Weapons.owned(s).slice(-1)[0] || 'speargun' } : id === 'boat' ? { id: 'winch' } : id === 'supplies' ? { id: 'tape' } : track[idx]; UI.drawIcon(cv, id, item, idx); }
    b.appendChild(cv); const sp = document.createElement('span'); sp.textContent = label; b.appendChild(sp);
    if (id === 'contracts') { const n = (s.contracts || []).filter(c => c.done).length; if (n) { const badge = document.createElement('em'); badge.textContent = n; b.appendChild(badge); } }
    b.onclick = () => { UI.shopTab = id; UI.selected = null; Audio.play('click'); UI.renderShop(game); };
    nav.appendChild(b);
  }
  UI.renderRail(game);
  UI.renderSide(game);
  UI.renderSites(game);
};

UI.renderRail = function (game) {
  const s = game.save, cat = UI.shopTab, rail = $('rail'), detail = $('detail');
  rail.innerHTML = ''; detail.innerHTML = '';
  const def = UI.CATS.find(c => c[0] === cat);
  const [, label, kind, track, key] = def;
  $('rail-title').textContent = label;
  let items = [];
  if (track) items = track.map((it, i) => ({ it, i, kind, key, cost: it.cost, owned: s[key] >= it.tier, equipped: s[key] === it.tier, next: s[key] === it.tier - 1, locked: s[key] < it.tier - 1, needCrystals: it.crystals && (s.crystals || 0) < it.crystals, req: it.crystals ? it.crystals + ' Abyssal Crystals' : null, name: it.name, desc: it.desc }));
  else if (cat === 'weapons') items = DATA.WEAPON_ORDER.map((id, i) => { const w = DATA.WEAPONS[id]; return { it: Object.assign({ id }, w), i, kind: 'weapon', cost: w.cost, owned: !!s.weapons[id], equipped: !!s.weapons[id], next: !s.weapons[id], locked: false, needCrystals: w.crystals && (s.krakenEyes || 0) < 1, req: w.crystals ? '1 Kraken Eye (kill the Kraken)' : null, name: w.name, desc: w.desc }; });
  else if (cat === 'boat') items = Object.keys(DATA.BOAT).map((id, i) => { const b = DATA.BOAT[id]; return { it: Object.assign({ id }, b), i, kind: 'boat', cost: b.cost, owned: !!s.boat[id], equipped: !!s.boat[id], next: !s.boat[id], locked: false, name: b.name, desc: b.desc }; });
  else if (cat === 'supplies') items = Object.keys(DATA.SUPPLIES).map((id, i) => { const it = DATA.SUPPLIES[id]; return { it: Object.assign({ id }, it), i, kind: 'supply', cost: it.cost, owned: false, equipped: false, next: s.supplies[id] < it.max, locked: s.supplies[id] >= it.max, name: it.name + '  (' + s.supplies[id] + '/' + it.max + ')', desc: it.desc, stock: s.supplies[id], max: it.max }; });
  else if (cat === 'contracts') { UI.renderContractsBoard(game, detail, true); rail.innerHTML = '<div class="dim">Three contracts are posted at a time. Finish one and it pays out when you get back to the boat. Abandon one to get a different job.</div>'; return; }

  if (UI.selected === null || UI.selected >= items.length) UI.selected = Math.max(0, items.findIndex(x => x.next && !x.locked));
  // Rail nodes
  const linear = !!track;
  items.forEach((x, idx) => {
    if (linear && idx > 0) { const link = document.createElement('div'); link.className = 'link' + (x.owned ? ' on' : ''); rail.appendChild(link); }
    const node = document.createElement('div');
    node.className = 'node' + (x.equipped ? ' equipped' : x.owned ? ' owned' : x.next && !x.locked ? ' next' : ' locked') + (idx === UI.selected ? ' sel' : '') + (x.next && !x.locked && s.wallet >= x.cost && !x.needCrystals ? ' afford' : '');
    const cv = document.createElement('canvas'); cv.width = cv.height = 56; UI.drawIcon(cv, cat, x.it, x.i); node.appendChild(cv);
    const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = linear ? 'T' + (x.i + 1) : (x.owned ? '✓' : x.locked ? 'MAX' : fmt(x.cost)); node.appendChild(cap);
    node.onclick = () => { UI.selected = idx; Audio.play('click'); UI.renderRail(game); };
    rail.appendChild(node);
  });
  // Detail card
  const x = items[UI.selected]; if (!x) return;
  const cur = track ? track[s[key] - 1] : null;
  const stats = UI.itemStats(cat, x.it), curStats = cur ? UI.itemStats(cat, cur) : null;
  let rows = '';
  stats.forEach((st, i) => { const before = curStats ? curStats[i][1] : null; const changed = before !== null && String(before) !== String(st[1]); rows += '<tr' + (changed ? ' class="chg"' : '') + '><td>' + st[0] + '</td><td>' + (before !== null && !x.equipped ? before + ' <i>→</i> ' : '') + '<b>' + st[1] + '</b></td></tr>'; });
  const state = x.equipped ? (cat === 'weapons' || cat === 'boat' ? 'OWNED' : 'EQUIPPED') : x.owned ? 'OWNED (older tier)' : x.locked ? (cat === 'supplies' ? 'FULLY STOCKED' : 'LOCKED — buy T' + x.i + ' first') : x.needCrystals ? 'NEEDS ' + x.req : (s.wallet >= x.cost ? 'AVAILABLE' : 'NEED ' + fmt(x.cost - s.wallet) + ' MORE');
  const big = document.createElement('canvas'); big.width = big.height = 120; UI.drawIcon(big, cat, x.it, x.i);
  detail.innerHTML = '<div class="d-head"><div class="d-icon"></div><div><div class="d-state ' + (x.equipped ? 'ok' : x.locked || x.needCrystals ? 'bad' : '') + '">' + state + '</div><div class="d-name">' + x.name + '</div><div class="d-desc">' + x.desc + (x.req && !x.equipped ? ' <span class="req">Requires ' + x.req + '.</span>' : '') + '</div></div></div>' + (rows ? '<table class="stats">' + rows + '</table>' : '') + '<div class="d-foot"><div class="d-cost">' + (x.equipped ? '' : x.cost === 0 ? 'FREE' : fmt(x.cost)) + '</div></div>';
  detail.querySelector('.d-icon').appendChild(big);
  const btn = document.createElement('button'); btn.className = 'buy';
  const can = !x.equipped && !x.locked && !x.needCrystals && s.wallet >= x.cost && !(x.owned && cat !== 'supplies');
  btn.textContent = x.equipped ? '✓ ' + (cat === 'weapons' || cat === 'boat' ? 'OWNED' : 'EQUIPPED') : x.owned ? 'OWNED' : cat === 'supplies' ? 'BUY ONE' : x.cost === 0 ? 'EQUIP' : 'BUY & EQUIP';
  btn.disabled = !can;
  btn.onclick = () => { Game.buy(x.kind, x.it); detail.classList.add('flash'); setTimeout(() => detail.classList.remove('flash'), 400); UI.renderShop(game); };
  detail.querySelector('.d-foot').appendChild(btn);
};

UI.renderSide = function (game) {
  const s = game.save;
  UI.drawPreview(game);
  const suit = DATA.SUITS[s.suit - 1], rig = DATA.RIGS[(s.rig || 1) - 1], tank = DATA.TANKS[s.tank - 1], fins = DATA.FINS[s.fins - 1], light = DATA.LIGHTS[s.light - 1];
  $('loadout').innerHTML = '<div><b>' + suit.name + '</b> · rated ' + suit.maxDepth + ' m</div><div><b>' + rig.name + '</b> · ' + (rig.capacity + suit.capacity) + ' kg · ' + rig.slots + ' slots</div><div>' + tank.name + ' · ' + (tank.o2 === Infinity ? '∞' : tank.o2 + ' s') + '</div><div>' + fins.name + ' · ' + Math.round(fins.speedMult * 100) + '% speed</div><div>' + light.name + '</div><div>' + (Weapons.owned(s).map(w => DATA.WEAPONS[w].name).join(', ') || 'no weapon') + '</div><div>Tape ' + s.supplies.tape + ' · Flares ' + s.supplies.flare + ' · Decoys ' + s.supplies.decoy + ' · Torch ' + s.supplies.torch + '</div>';
  UI.renderContractsBoard(game, $('contracts-side'), false);
  $('market').innerHTML = Object.keys(s.market).map(t => '<span style="color:' + DATA.TIERS[t].color + '">' + DATA.TIERS[t].name + ' ' + Math.round(s.market[t] * 100) + '%</span>').join(' · ');
  $('career').innerHTML = 'Dives ' + s.stats.dives + ' · Deaths ' + s.stats.deaths + ' · Earned ' + fmt(s.stats.earned) + ' · Best haul ' + fmt(s.stats.best) + ' · Kills ' + s.stats.kills + ' · Contracts ' + (s.stats.contracts || 0);
};

UI.renderContractsBoard = function (game, el, full) {
  const s = game.save; el.innerHTML = '';
  for (const c of s.contracts) {
    const d = document.createElement('div'); d.className = 'contract' + (c.done ? ' done' : '');
    d.innerHTML = '<div class="c-check">' + (c.done ? '✓' : '☐') + '</div><div class="c-body"><div class="c-text">' + c.text + '</div><div class="c-prog">' + (c.done ? 'COMPLETE — paid at the boat' : Contracts.progressText(c)) + (c.perDive ? ' · resets each dive' : '') + '</div></div><div class="c-pay">' + fmt(c.reward) + '</div>';
    if (full && !c.done) { const b = document.createElement('button'); b.className = 'small'; b.textContent = 'Abandon'; b.onclick = () => { Contracts.abandon(s, c.id); Game.persist(); Audio.play('click'); UI.renderShop(game); }; d.appendChild(b); }
    el.appendChild(d);
  }
};

UI.drawPreview = function (game) {
  const cv = $('diver-preview'), ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#0c4a6e'); g.addColorStop(1, '#020617'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  const fake = Player.create(game.save, DATA.BIOMES[0]); fake.x = 0; fake.y = 0; fake.weapon = null;
  ctx.save(); ctx.translate(cv.width / 2, cv.height / 2 - 4); ctx.scale(2.4, 2.4);
  fake.facing = 1;
  Render.diver(ctx, fake, { time: performance.now() / 1000, effects: {} });
  if (fake.drone) { ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.ellipse(-30, -26, 9, 5, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fde68a'; ctx.fillRect(-24, -27, 3, 3); }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = '10px monospace'; ctx.fillText('MAC · ' + DATA.SUITS[game.save.suit - 1].name.toUpperCase(), 8, cv.height - 8);
};

UI.renderSites = function (game) {
  const s = game.save, sites = $('sites'); sites.innerHTML = '';
  for (const b of DATA.BIOMES) {
    const btn = document.createElement('button'); const ok = s.suit >= b.requiredSuit;
    btn.innerHTML = b.name + '<small>' + b.subtitle + (ok ? '' : ' · needs Suit T' + b.requiredSuit) + '</small>';
    btn.className = UI.site === b.id ? 'active' : ''; btn.disabled = !ok;
    btn.onclick = () => { UI.site = b.id; Audio.play('click'); UI.renderSites(game); };
    sites.appendChild(btn);
  }
  if (!DATA.BIOMES.find(b => b.id === UI.site && s.suit >= b.requiredSuit)) UI.site = 'lake';
};
