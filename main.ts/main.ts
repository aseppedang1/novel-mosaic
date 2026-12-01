/*
 * NOVEL MOSAIC - an original arcade game
 * Built for the make.fun bounty "Make the best arcade game" (2026).
 * Single-file game: canvas + WebAudio, no external assets, works offline.
 * How to play: move the prism, match its colour to a falling tile,
 * then shoot the tile. Wrong colour = combo lost. Bombs cost a life.
 * Plain JavaScript in a .ts file (no TypeScript-only syntax), so the
 * same file also runs as plain JS.
 */
(function () {
  'use strict';
  var W = 960, H = 640, GROUND_Y = 596;
  var COLORS = [
    { name: 'RUBY', main: '#ff4d6d', dark: '#a4133c', light: '#ff8fa3' },
    { name: 'AMBER', main: '#ffb703', dark: '#9c6d00', light: '#ffd166' },
    { name: 'JADE', main: '#2ec4b6', dark: '#0f7a6e', light: '#7fe7dc' },
    { name: 'AZURE', main: '#4cc9f0', dark: '#1d6fa8', light: '#90e0ef' },
    { name: 'VIOLET', main: '#b5179e', dark: '#6d0a5e', light: '#e07ad0' }
  ];
  var canvas = document.createElement('canvas');
  canvas.id = 'novel-mosaic-game';
  canvas.width = W; canvas.height = H;
  canvas.setAttribute('aria-label', 'Novel Mosaic arcade game');
  canvas.style.cssText = 'display:block;margin:0 auto;max-width:100vw;max-height:100vh;background:#070714;touch-action:none;cursor:crosshair';
  document.body.style.margin = '0';
  document.body.style.background = '#070714';
  document.body.style.overflow = 'hidden';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.style.width = Math.floor(W * s) + 'px';
    canvas.style.height = Math.floor(H * s) + 'px';
  }
  window.addEventListener('resize', fit); fit();
  // ---- audio (WebAudio, generated, no files) ----
  var ac = null, muted = false;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') { ac.resume(); }
    return ac;
  }
  function beep(freq, dur, type, vol, slide) {
    if (muted) return; var a = audio(); if (!a) return;
    try {
      var o = a.createOscillator(), g = a.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(freq, a.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), a.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.06, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
    } catch (e) {}
  }
  function sfx(name) {
    if (name === 'shoot') beep(720, 0.08, 'square', 0.04, 320);
    else if (name === 'hit') { beep(520, 0.1, 'triangle', 0.09, 940); beep(1040, 0.08, 'sine', 0.05, 1560); }
    else if (name === 'wrong') beep(180, 0.16, 'sawtooth', 0.06, 90);
    else if (name === 'bomb') { beep(120, 0.4, 'sawtooth', 0.12, 40); beep(60, 0.35, 'square', 0.08, 30); }
    else if (name === 'star') { beep(880, 0.12, 'sine', 0.08, 1320); beep(1320, 0.14, 'sine', 0.06, 1760); }
    else if (name === 'level') { beep(440, 0.1, 'triangle', 0.08, 660); setTimeout(function () { beep(660, 0.1, 'triangle', 0.08, 880); }, 90); setTimeout(function () { beep(880, 0.16, 'triangle', 0.08, 1320); }, 180); }
    else if (name === 'over') { beep(392, 0.2, 'triangle', 0.09, 300); setTimeout(function () { beep(311, 0.2, 'triangle', 0.09, 220); }, 180); setTimeout(function () { beep(233, 0.4, 'triangle', 0.09, 110); }, 360); }
    else if (name === 'start') { beep(523, 0.1, 'triangle', 0.08, 659); setTimeout(function () { beep(784, 0.16, 'triangle', 0.08, 1046); }, 100); }
  }
  // ---- state ----
  var state = 'menu'; // menu | playing | paused | over
  var score = 0, best = 0, lives = 3, level = 1, combo = 0, bestCombo = 0;
  var destroyed = 0, spawned = 0, shake = 0, time = 0, attract = 0;
  var colorIndex = 0, fireCooldown = 0, spawnTimer = 0, flash = 0;
  var tiles = [], shots = [], parts = [], floats = [], stars = [];
  try { best = parseInt(window.localStorage.getItem('novel-mosaic-best') || '0', 10) || 0; } catch (e) { best = 0; }
  function saveBest() { try { window.localStorage.setItem('novel-mosaic-best', String(best)); } catch (e) {} }
  var player = { x: W / 2, y: GROUND_Y - 34, w: 118, h: 20, targetX: W / 2, speed: 620 };
  var keys = {};
  function canvasX(clientX) { var r = canvas.getBoundingClientRect(); return (clientX - r.left) * (W / r.width); }
  // ---- input ----
  function startGame() {
    if (state === 'playing') return;
    score = 0; lives = 3; level = 1; combo = 0; bestCombo = 0; destroyed = 0; spawned = 0;
    tiles = []; shots = []; parts = []; floats = []; colorIndex = 0; fireCooldown = 0; spawnTimer = 0.4; flash = 0;
    player.x = W / 2; player.targetX = W / 2;
    state = 'playing'; sfx('start');
  }
  function gameOver() {
    state = 'over'; if (score > best) { best = score; saveBest(); }
    sfx('over'); shake = 14;
  }
  function loseLife(reason) {
    lives -= 1; combo = 0; shake = 12; flash = 0.35;
    floats.push({ x: player.x, y: player.y - 30, txt: reason, life: 1.1, col: '#ff5d5d' });
    sfx('bomb');
    if (lives <= 0) gameOver();
  }
  function cycleColor(dir) { colorIndex = (colorIndex + (dir || 1) + COLORS.length) % COLORS.length; beep(600 + colorIndex * 90, 0.05, 'sine', 0.04); }
  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === ' ' || k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') e.preventDefault();
    keys[k] = true; audio();
    if (k === 'm' || k === 'M') { muted = !muted; return; }
    if (state === 'menu' || state === 'over') {
      if (k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'ArrowDown') startGame();
      return;
    }
    if (state === 'playing') {
      if (k === 'p' || k === 'P' || k === 'Escape') { state = 'paused'; return; }
      if (k === 'c' || k === 'C' || k === 'x' || k === 'X' || k === 'ArrowUp' || k === 'w' || k === 'W') cycleColor(1);
      if (k === ' ') fire();
    } else if (state === 'paused') {
      if (k === 'p' || k === 'P' || k === 'Escape' || k === ' ') state = 'playing';
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.key] = false; });
  canvas.addEventListener('mousemove', function (e) { player.targetX = canvasX(e.clientX); });
  canvas.addEventListener('mousedown', function (e) {
    audio();
    if (e.button === 2) { if (state === 'playing') cycleColor(1); return; }
    if (state === 'menu' || state === 'over') { startGame(); return; }
    if (state === 'paused') { state = 'playing'; return; }
    player.targetX = canvasX(e.clientX); fire();
  });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('touchstart', function (e) { e.preventDefault(); audio(); if (state === 'menu' || state === 'over') { startGame(); return; } if (state === 'playing') { player.targetX = canvasX(e.touches[0].clientX); fire(); } }, { passive: false });
  canvas.addEventListener('touchmove', function (e) { e.preventDefault(); player.targetX = canvasX(e.touches[0].clientX); }, { passive: false });
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); if (state === 'playing') cycleColor(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  // ---- spawning ----
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function spawnTile() {
    spawned += 1;
    var roll = Math.random();
    var kind = 'tile';
    if (roll < 0.10) kind = 'bomb';
    else if (roll < 0.18) kind = 'star';
    var size = kind === 'star' ? 30 : rand(30, 44);
    var col = Math.floor(Math.random() * COLORS.length);
    var speed = rand(55, 95) + level * 14 + Math.min(90, spawned * 0.35);
    tiles.push({ x: rand(50, W - 50), y: -30, size: size, vy: speed, vx: rand(-18, 18), col: col, kind: kind, rot: rand(0, Math.PI), vr: rand(-0.6, 0.6), wob: rand(0, Math.PI * 2) });
  }
  function fire() {
    if (state !== 'playing' || fireCooldown > 0) return;
    fireCooldown = 0.22;
    shots.push({ x: player.x, y: player.y - 14, vy: -620, col: colorIndex, size: 9 });
    sfx('shoot');
  }
  function burst(x, y, col, n, power) {
    for (var i = 0; i < (n || 14); i++) {
      var a = Math.random() * Math.PI * 2, sp = rand(40, 200) * (power || 1);
      parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: rand(0.35, 0.8), max: 0.8, size: rand(3, 8), col: col });
    }
  }
  function addScore(n, x, y, txt) {
    var mult = 1 + Math.min(4, Math.floor(combo / 4));
    var pts = n * mult; score += pts;
    floats.push({ x: x, y: y, txt: (txt || ('+' + pts)) + (mult > 1 ? ' x' + mult : ''), life: 0.9, col: '#ffffff' });
    if (score > best) best = score;
    if (score >= 1000 * Math.floor((score - pts) / 1000) + 1000 && lives < 5) { /* handled below */ }
    var milestone = Math.floor(score / 1000);
    if (milestone > Math.floor((score - pts) / 1000) && lives < 5) { lives += 1; floats.push({ x: W / 2, y: 200, txt: 'EXTRA LIFE!', life: 1.4, col: '#7CFC9A' }); sfx('level'); }
  }
  // ---- update ----
  function update(dt) {
    time += dt; attract += dt;
    if (flash > 0) flash -= dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    if (fireCooldown > 0) fireCooldown -= dt;
    var i, j;
    // background stars drift always
    if (stars.length < 70 && Math.random() < 0.3) stars.push({ x: rand(0, W), y: -4, vy: rand(12, 40), size: rand(1, 3), tw: rand(0, 6) });
    for (i = stars.length - 1; i >= 0; i--) { stars[i].y += stars[i].vy * dt; stars[i].tw += dt; if (stars[i].y > H + 6) stars.splice(i, 1); }
    for (i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; if (p.life <= 0) parts.splice(i, 1); }
    for (i = floats.length - 1; i >= 0; i--) { floats[i].y -= 34 * dt; floats[i].life -= dt; if (floats[i].life <= 0) floats.splice(i, 1); }
    if (state === 'menu') {
      // attract mode: tiles drift down for a lively title screen
      spawnTimer -= dt;
      if (spawnTimer <= 0 && tiles.length < 14) { spawnTimer = 0.5; spawnTile(); tiles[tiles.length - 1].vy *= 0.55; }
      for (i = tiles.length - 1; i >= 0; i--) { var t = tiles[i]; t.y += t.vy * dt; t.rot += t.vr * dt; if (t.y > H + 50) tiles.splice(i, 1); }
      player.x += (player.targetX - player.x) * Math.min(1, dt * 6);
      return;
    }
    if (state !== 'playing') return;
    // player movement: keys or mouse target
    var move = 0;
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) move -= 1;
    if (keys['ArrowRight'] || keys['d'] || keys['D']) move += 1;
    if (move !== 0) { player.x += move * player.speed * dt; player.targetX = player.x; }
    else { player.x += (player.targetX - player.x) * Math.min(1, dt * 14); }
    player.x = Math.max(player.w / 2, Math.min(W - player.w / 2, player.x));
    if (keys[' ']) fire();
    // spawn tiles, faster as levels rise
    spawnTimer -= dt;
    var interval = Math.max(0.42, 1.05 - level * 0.07);
    if (spawnTimer <= 0) { spawnTimer = interval * rand(0.75, 1.25); spawnTile(); if (level >= 3 && Math.random() < 0.3) spawnTile(); }
    // level up every 20 destroyed tiles
    var newLevel = 1 + Math.floor(destroyed / 20);
    if (newLevel > level) { level = newLevel; sfx('level'); floats.push({ x: W / 2, y: 240, txt: 'LEVEL ' + level + ' - FASTER!', life: 1.4, col: '#ffd166' }); }
    // shots
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.y += s.vy * dt;
      if (s.y < -20) { shots.splice(i, 1); continue; }
      for (j = tiles.length - 1; j >= 0; j--) {
        var tl = tiles[j];
        if (Math.abs(s.x - tl.x) < tl.size / 2 + s.size && Math.abs(s.y - tl.y) < tl.size / 2 + s.size) {
          shots.splice(i, 1);
          if (tl.kind === 'bomb') { burst(tl.x, tl.y, '#ff5d5d', 26, 1.4); tiles.splice(j, 1); loseLife('BOMB! -1 LIFE'); break; }
          if (tl.kind === 'star') { combo += 1; bestCombo = Math.max(bestCombo, combo); burst(tl.x, tl.y, '#ffd700', 22, 1.2); tiles.splice(j, 1); addScore(50, tl.x, tl.y, 'STAR'); sfx('star'); destroyed += 1; break; }
          if (s.col === tl.col) { combo += 1; bestCombo = Math.max(bestCombo, combo); burst(tl.x, tl.y, COLORS[tl.col].main, 16, 1); tiles.splice(j, 1); addScore(10, tl.x, tl.y); sfx('hit'); destroyed += 1; break; }
          combo = 0; burst(s.x, s.y, '#888888', 6, 0.6); floats.push({ x: tl.x, y: tl.y - 20, txt: 'WRONG COLOUR', life: 0.7, col: '#ff8fa3' }); sfx('wrong'); break;
        }
      }
    }
    // tiles fall; landing costs a life (except bombs, which just fizzle)
    for (i = tiles.length - 1; i >= 0; i--) {
      var tt = tiles[i]; tt.y += tt.vy * dt; tt.x += tt.vx * dt + Math.sin(time * 2 + tt.wob) * 12 * dt; tt.rot += tt.vr * dt;
      if (tt.x < 26) { tt.x = 26; tt.vx = Math.abs(tt.vx); } if (tt.x > W - 26) { tt.x = W - 26; tt.vx = -Math.abs(tt.vx); }
      if (tt.y >= GROUND_Y) {
        tiles.splice(i, 1);
        if (tt.kind === 'bomb') { burst(tt.x, GROUND_Y, '#555555', 8, 0.7); }
        else if (tt.kind === 'star') { burst(tt.x, GROUND_Y, '#ffd700', 8, 0.7); }
        else { burst(tt.x, GROUND_Y, COLORS[tt.col].main, 10, 0.8); loseLife('MISSED TILE! -1 LIFE'); if (state !== 'playing') return; }
      }
    }
  }
  // ---- rendering ----
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function drawTile(t) {
    ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.rot * 0.35);
    var s = t.size, h = s / 2;
    if (t.kind === 'bomb') {
      ctx.fillStyle = '#1c1c28'; roundRect(-h, -h, s, s, 7); ctx.fill();
      ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ff5d5d'; ctx.beginPath(); ctx.arc(-6, -5, 3.4, 0, Math.PI * 2); ctx.arc(6, -5, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 5, 5, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillText('BOMB', 0, h - 4);
    } else if (t.kind === 'star') {
      ctx.fillStyle = '#ffd700'; ctx.beginPath();
      for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 === 0) ? h + 4 : h - 8; var px = Math.cos(a) * r, py = Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#7a5b00'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText('+50', 0, 4);
    } else {
      var c = COLORS[t.col];
      ctx.fillStyle = c.dark; roundRect(-h + 2, -h + 3, s, s, 6); ctx.fill();
      ctx.fillStyle = c.main; roundRect(-h, -h, s, s, 6); ctx.fill();
      ctx.fillStyle = c.light; roundRect(-h + 4, -h + 4, s - 8, (s - 8) / 2, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; roundRect(-h, -h, s, s, 6); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText(c.name, 0, 4);
    }
    ctx.restore();
  }
  function drawHUD() {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + String(score).padStart(6, '0'), 14, 30);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px monospace';
    ctx.fillText('BEST ' + best, 250, 29);
    ctx.fillStyle = '#ffffff'; ctx.fillText('LEVEL ' + level, 400, 29);
    var hearts = ''; for (var i = 0; i < Math.max(0, lives); i++) hearts += '♥';
    ctx.fillStyle = '#ff4d6d'; ctx.font = 'bold 20px monospace'; ctx.fillText(hearts || '—', 520, 30);
    if (combo >= 2) { ctx.fillStyle = '#7fe7dc'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'right'; ctx.fillText('COMBO x' + (1 + Math.min(4, Math.floor(combo / 4))) + '  (' + combo + ')', W - 14, 29); }
    ctx.textAlign = 'left';
    // current colour swatch
    var c = COLORS[colorIndex];
    ctx.fillStyle = '#000000'; ctx.fillRect(14, H - 34, 210, 24);
    ctx.fillStyle = c.main; ctx.fillRect(18, H - 30, 16, 16);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace';
    ctx.fillText('PRISM: ' + c.name + '  [C / ↑ / wheel = change]', 40, H - 17);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9aa0b5'; ctx.font = '12px monospace';
    ctx.fillText('← → / mouse move   ·   SPACE / click shoot   ·   P pause   ·   M mute', W - 14, H - 17);
    ctx.textAlign = 'left';
  }
  function drawMenu() {
    ctx.fillStyle = 'rgba(4,4,18,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 26px monospace'; ctx.fillText('— AN ORIGINAL ARCADE GAME —', W / 2, 150);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 84px monospace'; ctx.fillText('NOVEL', W / 2, 235);
    ctx.fillStyle = '#ff4d6d'; ctx.font = 'bold 84px monospace'; ctx.fillText('MOSAIC', W / 2, 320);
    ctx.fillStyle = '#7fe7dc'; ctx.font = 'bold 20px monospace';
    ctx.fillText('Match the prism colour. Blast the falling tiles.', W / 2, 368);
    ctx.fillText('Wrong colour breaks your combo. Bombs cost a life.', W / 2, 396);
    ctx.fillStyle = (Math.floor(time * 2) % 2 === 0) ? '#ffffff' : '#ffd166';
    ctx.font = 'bold 24px monospace'; ctx.fillText('PRESS SPACE OR CLICK TO PLAY', W / 2, 460);
    ctx.fillStyle = '#9aa0b5'; ctx.font = '15px monospace';
    ctx.fillText('← → or mouse to move  ·  SPACE / click to shoot  ·  C / ↑ / wheel to change colour', W / 2, 500);
    ctx.fillText('Gold stars are worth +50 in any colour. Every 1,000 points earns an extra life.', W / 2, 526);
    if (best > 0) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 18px monospace'; ctx.fillText('BEST SCORE: ' + best, W / 2, 566); }
    ctx.textAlign = 'left';
  }
  function drawOver() {
    ctx.fillStyle = 'rgba(20,2,8,0.78)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d5d'; ctx.font = 'bold 64px monospace'; ctx.fillText('GAME OVER', W / 2, 230);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px monospace'; ctx.fillText('SCORE  ' + score, W / 2, 300);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 22px monospace';
    ctx.fillText('BEST  ' + best + '    ·    TILES BLASTED  ' + destroyed + '    ·    BEST COMBO  ' + bestCombo, W / 2, 348);
    ctx.fillStyle = (Math.floor(time * 2) % 2 === 0) ? '#ffffff' : '#ffd166';
    ctx.font = 'bold 22px monospace'; ctx.fillText('PRESS SPACE OR CLICK TO PLAY AGAIN', W / 2, 420);
    ctx.textAlign = 'left';
  }
  function drawPaused() {
    ctx.fillStyle = 'rgba(4,4,18,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 56px monospace'; ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.fillStyle = '#9aa0b5'; ctx.font = '18px monospace'; ctx.fillText('Press P or Space to continue', W / 2, H / 2 + 34); ctx.textAlign = 'left';
  }
  function render() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b0b2a'); g.addColorStop(0.6, '#120e33'); g.addColorStop(1, '#070714');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    var i;
    for (i = 0; i < stars.length; i++) { var st = stars[i]; ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(st.tw)); ctx.fillStyle = '#cdd6ff'; ctx.fillRect(st.x, st.y, st.size, st.size); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(127,231,220,0.16)'; ctx.lineWidth = 1;
    for (i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i * 80, 46); ctx.lineTo(i * 80, GROUND_Y); ctx.stroke(); }
    for (i = 0; i < tiles.length; i++) drawTile(tiles[i]);
    for (i = 0; i < shots.length; i++) { var s = shots[i]; ctx.fillStyle = COLORS[s.col].light; ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); ctx.fill(); }
    // prism player
    var c = COLORS[colorIndex];
    ctx.save(); ctx.translate(player.x, player.y);
    ctx.fillStyle = c.dark; roundRect(-player.w / 2, -4, player.w, player.h + 8, 9); ctx.fill();
    ctx.fillStyle = c.main; roundRect(-player.w / 2, -8, player.w, player.h, 9); ctx.fill();
    ctx.fillStyle = c.light; roundRect(-player.w / 2 + 6, -8, player.w - 12, 7, 5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('◆ ' + c.name + ' ◆', 0, 6);
    ctx.fillStyle = c.main; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(0, -26); ctx.lineTo(8, -8); ctx.closePath(); ctx.fill();
    ctx.restore();
    for (i = 0; i < parts.length; i++) { var pt = parts[i]; ctx.globalAlpha = Math.max(0, pt.life / pt.max); ctx.fillStyle = pt.col; ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(W, GROUND_Y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,77,109,0.12)'; ctx.fillRect(0, GROUND_Y + 3, W, H - GROUND_Y - 3);
    ctx.textAlign = 'left';
    for (i = 0; i < floats.length; i++) { var f = floats[i]; ctx.globalAlpha = Math.max(0, Math.min(1, f.life)); ctx.fillStyle = f.col; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText(f.txt, f.x, f.y); }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
    if (flash > 0) { ctx.fillStyle = 'rgba(255,60,60,' + Math.min(0.35, flash) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
    ctx.restore();
    if (state === 'playing' || state === 'paused' || state === 'over') drawHUD();
    if (state === 'menu') drawMenu();
    if (state === 'over') drawOver();
    if (state === 'paused') drawPaused();
  }
  var last = 0;
  function loop(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    update(dt); render();
    window.requestAnimationFrame(loop);
  }
  window.requestAnimationFrame(loop);
})();
