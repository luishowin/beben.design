/* ═══════════════════════════════════════════════════════════════
   ARCADIA — arcade.js
   Shared runtime for every game under /games/. Load in <head>
   (no defer).

   iOS standalone notes:
   - Installed-app storage is partitioned from the Safari tab, so
     scores set while browsing won't appear inside the install.
   - WebAudio obeys the hardware mute switch; silent mode = no SFX.
   - No vibration API and no beforeinstallprompt on iOS — haptics
     and the install button are Android-only enhancements.
   - Out-of-scope links open an in-app browser sheet (expected for
     the "← bebendesign.com" escape link on the hub).
   ═══════════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    var SETTINGS_KEY = 'beben-arcade-settings';
    var SCORES_KEY = 'beben-arcade-scores';
    var ACH_KEY = 'beben-arcade-achievements';
    var DEFAULTS = { sound: true, volume: 70, haptics: true, hintDismissed: false, lastPlayed: null, crt: true, gameBackground: true };
    var SLUGS = ['snake', '2048', 'blockfall', 'brick-bash', 'wingbeat',
        'pixel-dash', 'skystack', 'paddle-duel', 'star-swarm', 'sudoku', 'four-in-a-row',
        'five-letter', 'dune-surf', 'safari-hop', 'pocket-putt', 'void-dodger', 'maze-muncher',
        'hop-across', 'wave-rider', 'solitaire', 'checkers', 'chess'];

    /* ── storage helpers (Safari private mode throws) ─────────── */
    function readJSON(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            if (!raw) return Object.assign({}, fallback);
            return Object.assign({}, fallback, JSON.parse(raw));
        } catch (e) { return Object.assign({}, fallback); }
    }
    function writeJSON(key, obj) {
        try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { /* ignore */ }
    }

    /* ── settings ─────────────────────────────────────────────── */
    var settingsData = readJSON(SETTINGS_KEY, DEFAULTS);
    // dark-only since v2: drop the stale theme key from pre-neon installs
    if ('theme' in settingsData) {
        delete settingsData.theme;
        writeJSON(SETTINGS_KEY, settingsData);
    }
    var settingsListeners = [];

    var settings = {
        get: function (key) { return settingsData[key]; },
        set: function (key, val) {
            settingsData[key] = val;
            writeJSON(SETTINGS_KEY, settingsData);
            settingsListeners.forEach(function (fn) { fn(key, val); });
        },
        onChange: function (fn) { settingsListeners.push(fn); }
    };

    // CRT scanline mode — applied before first paint (arcade.js is in <head>)
    if (settingsData.crt) document.documentElement.classList.add('arc-crt');

    function applyGameBackground() {
        document.documentElement.classList.toggle('arc-game-background', settingsData.gameBackground === true);
    }
    applyGameBackground();
    settings.onChange(function (key) {
        if (key === 'gameBackground') applyGameBackground();
    });

    /* ── palette for canvas games (cached; accent set in init) ── */
    var paletteCache = null;
    function palette() {
        if (!paletteCache) {
            var cs = getComputedStyle(document.documentElement);
            function v(name) { return cs.getPropertyValue(name).trim(); }
            paletteCache = {
                bg: v('--bg'),
                bgSoft: v('--bg-soft'),
                headers: v('--headers'),
                red: v('--neon-red'),
                yellow: v('--neon-yellow'),
                text: v('--text'),
                muted: v('--text-muted'),
                border: v('--border'),
                gridLine: v('--grid-line'),
                accent: v('--accent'),
                neon: {
                    blue: v('--neon-blue'),
                    pink: v('--neon-pink'),
                    lime: v('--neon-lime'),
                    yellow: v('--neon-yellow'),
                    purple: v('--neon-purple'),
                    orange: v('--neon-orange'),
                    red: v('--neon-red')
                }
            };
        }
        return paletteCache;
    }

    /* ── swipe/tap detector (2048, snake, blockfall soft drop) ── */
    function swipe(el, onSwipe, o) {
        o = o || {};
        var min = o.min || 16, active = null;
        el.addEventListener('pointerdown', function (e) {
            if (active || e.button !== 0 || e.target.closest('button, a, .arc-bar, .arc-overlay')) return;
            if (!e.isPrimary) return;
            active = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
            e.target.setPointerCapture(e.pointerId);
        });
        function move(e) {
            if (!active || active.id !== e.pointerId) return;
            var dx = e.clientX - active.x, dy = e.clientY - active.y;
            var ax = Math.abs(dx), ay = Math.abs(dy);
            if (Math.max(ax, ay) < min || (e.type === 'pointermove' && Math.max(ax, ay) < Math.min(ax, ay) * 1.15)) {
                if (e.type === 'pointerup') {
                    active = null;
                    if (o.onTap) o.onTap(e);
                }
                return;
            }
            var ms = performance.now() - active.t;
            active = null; // one decision per gesture, as soon as the threshold is crossed
            onSwipe(ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'),
                { dist: Math.max(ax, ay), ms: ms });
        }
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', move);
        el.addEventListener('lostpointercapture', function (e) {
            if (active && e.pointerId === active.id) active = null;
        });
        document.addEventListener('arc-pause', function () { active = null; });
    }

    /* ── scores ───────────────────────────────────────────────── */
    var scores = {
        best: function (slug) {
            var all = readJSON(SCORES_KEY, {});
            return typeof all[slug] === 'number' ? all[slug] : null;
        },
        submit: function (slug, value, opts) {
            var lower = !!(opts && opts.lowerIsBetter);
            var all = readJSON(SCORES_KEY, {});
            var prev = typeof all[slug] === 'number' ? all[slug] : null;
            var isNew = (lower || value > 0) && (prev === null || (lower ? value < prev : value > prev));
            if (isNew) { all[slug] = value; writeJSON(SCORES_KEY, all); achRecordBest(); }
            return { best: isNew ? value : prev, isNew: isNew };
        }
    };

    /* ── environment ──────────────────────────────────────────── */
    var env = {
        standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
        ios: /iP(hone|ad|od)/.test(navigator.userAgent) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
        touch: 'ontouchstart' in window || navigator.maxTouchPoints > 0
    };

    /* ── audio: lazy AudioContext + tiny 8-bit synth ──────────── */
    var ctx = null, master = null, noiseBuf = null;

    function volume() {
        return settingsData.sound ? Math.min(100, Math.max(0, +settingsData.volume || 0)) * 0.002 : 0;
    }
    settings.onChange(function (key) {
        if (master && (key === 'sound' || key === 'volume')) {
            master.gain.setTargetAtTime(volume(), ctx.currentTime, 0.008);
        }
    });
    function unlockAudio() {
        if (!ctx) {
            try {
                var AC = window.AudioContext || window.webkitAudioContext;
                ctx = new AC({ latencyHint: 'interactive' });
                master = ctx.createGain();
                master.gain.value = volume();
                var filter = ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.value = 4600;
                master.connect(filter);
                filter.connect(ctx.destination);
            } catch (e) { return; }
        }
        if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(function () {});
    }
    // iOS can interrupt audio after a call. Retry on the next real gesture.
    document.addEventListener('pointerdown', unlockAudio, true);
    document.addEventListener('keydown', unlockAudio, true);

    function envelope(g, t, dur, peak) {
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }

    function tone(freq, dur, type, o) {
        if (!master || ctx.state === 'closed') return;
        o = o || {};
        var t0 = ctx.currentTime + (o.when || 0);
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = type || 'square';
        osc.frequency.setValueAtTime(freq, t0);
        if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t0 + dur);
        envelope(g, t0, dur, o.vol || 0.4);
        osc.connect(g); g.connect(master);
        osc.start(t0); osc.stop(t0 + dur + 0.03);
    }

    function noise(dur, o) {
        if (!master || ctx.state === 'closed') return;
        o = o || {};
        if (!noiseBuf) {
            noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
            var data = noiseBuf.getChannelData(0);
            for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        var t0 = ctx.currentTime + (o.when || 0);
        var src = ctx.createBufferSource();
        src.buffer = noiseBuf; src.loop = true;
        var lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = o.freq || 800;
        var g = ctx.createGain();
        envelope(g, t0, dur, o.vol || 0.5);
        src.connect(lp); lp.connect(g); g.connect(master);
        src.start(t0); src.stop(t0 + dur + 0.03);
    }

    function chime(hz, delay) {
        tone(hz, 0.19, 'triangle', { when: delay, vol: 0.48 });
        tone(hz * 2, 0.09, 'sine', { when: delay, vol: 0.11 });
    }
    function chord(notes) {
        notes.forEach(function (f, i) { chime(f, i * 0.073); });
    }
    var SFX = {
        tap:     function () { tone(640, 0.065, 'triangle', { slideTo: 415 }); },
        move:    function () { tone(290, 0.06, 'sine', { slideTo: 204, vol: 0.28 }); },
        coin:    function () { chord([784, 1175]); },
        merge:   function () { tone(247, 0.14, 'triangle', { slideTo: 494 }); chime(740, 0.05); },
        drop:    function () { noise(0.08, { freq: 1000, vol: 0.23 }); tone(180, 0.16, 'sine', { slideTo: 65, vol: 0.63 }); },
        clear:   function () { chord([523, 659, 784]); },
        flap:    function () { tone(330, 0.125, 'triangle', { slideTo: 700 }); noise(0.075, { freq: 1700, vol: 0.12 }); },
        bounce:  function (pitch) { tone(pitch || 660, 0.09, 'triangle', { slideTo: (pitch || 660) * 0.67 }); },
        boom:    function () { noise(0.32, { freq: 1250 }); tone(140, 0.34, 'triangle', { slideTo: 40, vol: 0.65 }); },
        fanfare: function () { chord([392, 523, 659, 784, 1046]); },
        select:  function () { chord([440, 659]); },
        coinup:  function () { chord([659, 988, 1319]); },
        denied:  function () { tone(260, 0.19, 'triangle', { slideTo: 130 }); },
        achieve: function () { chord([659, 784, 988, 1319]); },
        piece:   function () { noise(0.055, { freq: 2400 }); tone(400, 0.08, 'sine', { slideTo: 215 }); },
        card:    function () { noise(0.12, { freq: 3100, vol: 0.28 }); noise(0.06, { when: 0.045 }); },
        surf:    function () { noise(0.4, { freq: 2800, vol: 0.24 }); tone(285, 0.15, 'sine', { slideTo: 650 }); }
    };

    /* jingle: data-driven note sequence for per-game flourishes.
       Each step is [freq, dur, wave?]; freq 0 = rest. */
    function playJingle(seq) {
        var when = 0;
        for (var i = 0; i < seq.length; i++) {
            var s = seq[i];
            if (s[0] > 0) tone(s[0], s[1], s[2] || 'triangle', { when: when, vol: 0.46 });
            when += s[1];
        }
    }

    var lastSound = {};
    var audio = {
        play: function (name, pitch) {
            if (!volume() || !master) return;
            var now = performance.now();
            if (now - lastSound[name] < (name === 'fanfare' ? 450 : 35)) return;
            lastSound[name] = now;
            var fn = SFX[name];
            if (fn) { try { fn(pitch); } catch (e) { /* ignore */ } }
        },
        jingle: function (seq) {
            if (!volume() || !seq) return;
            try { playJingle(seq); } catch (e) { /* ignore */ }
        }
    };

    /* ── haptics (Android only; iOS has no vibration API) ─────── */
    var BUZZ = { light: 10, medium: 25, success: [15, 40, 15], error: [40, 60, 40] };
    var haptics = {
        buzz: function (kind) {
            if (!settingsData.haptics || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
            if (!('vibrate' in navigator)) return;
            try { navigator.vibrate(BUZZ[kind] || 10); } catch (e) { /* ignore */ }
        }
    };

    /* ── achievements (entirely offline) ──────────────────────── */
    var ACH_DEFS = [
        { id: 'first-play',     name: 'First Play',    check: function (s) { return s.stats.totalPlays >= 1; } },
        { id: 'regular',        name: 'Regular',       check: function (s) { return s.stats.totalPlays >= 25; } },
        { id: 'tourist',        name: 'Tourist',       check: function (s) { return SLUGS.every(function (slug) { return s.stats.plays[slug]; }); } },
        { id: 'record-breaker', name: 'Record Breaker', check: function (s) { return s.stats.newBests >= 5; } },
        { id: 'installed',      name: 'Installed',     check: function () { return env.standalone; } },
        { id: 'streak-3',       name: '3-Day Streak',  check: function (s) { return maxStreak(s.stats.daysPlayed) >= 3; } },
        { id: 'night-owl',      name: 'Night Owl',     check: function () { var h = new Date().getHours(); return h < 5; } },
        { id: 'crt-head',       name: 'CRT Head',      check: function (s) { return !!s.stats.crtToggled; } }
    ];

    var achStore = normalizeAch(readJSON(ACH_KEY, {}));
    function normalizeAch(s) {
        s.unlocked = s.unlocked || {};
        s.stats = s.stats || {};
        s.stats.plays = s.stats.plays || {};
        s.stats.totalPlays = s.stats.totalPlays || 0;
        s.stats.newBests = s.stats.newBests || 0;
        s.stats.daysPlayed = s.stats.daysPlayed || {};
        return s;
    }
    function saveAch() { writeJSON(ACH_KEY, achStore); }

    function today() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }
    function maxStreak(days) {
        var keys = Object.keys(days);
        if (!keys.length) return 0;
        var set = {}, best = 0;
        keys.forEach(function (k) { set[k] = true; });
        keys.forEach(function (k) {
            var parts = k.split('-').map(Number);
            var prev = new Date(parts[0], parts[1] - 1, parts[2] - 1);
            var pk = prev.getFullYear() + '-' + (prev.getMonth() + 1) + '-' + prev.getDate();
            if (set[pk]) return;                 // not the start of a run
            var run = 1, cur = new Date(parts[0], parts[1] - 1, parts[2]);
            while (true) {
                cur.setDate(cur.getDate() + 1);
                var ck = cur.getFullYear() + '-' + (cur.getMonth() + 1) + '-' + cur.getDate();
                if (set[ck]) run++; else break;
            }
            if (run > best) best = run;
        });
        return best;
    }

    function achUnlock(id) {
        if (achStore.unlocked[id]) return;
        var def = null;
        for (var i = 0; i < ACH_DEFS.length; i++) if (ACH_DEFS[i].id === id) def = ACH_DEFS[i];
        if (!def) return;
        achStore.unlocked[id] = Date.now();
        saveAch();
        toast('Achievement — ' + def.name);
        audio.play('achieve');
        haptics.buzz('success');
    }
    function achCheckAll() {
        ACH_DEFS.forEach(function (def) {
            if (!achStore.unlocked[def.id] && def.check(achStore)) achUnlock(def.id);
        });
    }
    function achRecordPlay(slug) {
        if (slug) achStore.stats.plays[slug] = (achStore.stats.plays[slug] || 0) + 1;
        achStore.stats.totalPlays++;
        var t = today();
        achStore.stats.daysPlayed[t] = true;
        pruneDays();
        saveAch();
        achCheckAll();
    }
    function achRecordBest() {
        achStore.stats.newBests++;
        saveAch();
        achCheckAll();
    }
    function pruneDays() {
        var keys = Object.keys(achStore.stats.daysPlayed);
        if (keys.length <= 45) return;
        keys.map(function (k) {
            var p = k.split('-').map(Number);
            return { k: k, t: new Date(p[0], p[1] - 1, p[2]).getTime() };
        }).sort(function (a, b) { return a.t - b.t; })
          .slice(0, keys.length - 45)
          .forEach(function (o) { delete achStore.stats.daysPlayed[o.k]; });
    }

    var achievements = {
        all: function () {
            return ACH_DEFS.map(function (d) {
                return { id: d.id, name: d.name, unlocked: !!achStore.unlocked[d.id] };
            });
        },
        count: function () {
            return { unlocked: Object.keys(achStore.unlocked).length, total: ACH_DEFS.length };
        },
        check: achCheckAll,
        openPanel: openAchPanel
    };

    /* ── wake lock ────────────────────────────────────────────── */
    var wakeLock = null;
    function requestWake() {
        if (!('wakeLock' in navigator)) return;
        navigator.wakeLock.request('screen').then(function (lock) { wakeLock = lock; }, function () {});
    }
    function releaseWake() {
        if (wakeLock) { try { wakeLock.release(); } catch (e) { /* ignore */ } wakeLock = null; }
    }

    /* ── shared DOM bits ──────────────────────────────────────── */
    var state = { opts: null, paused: false, over: false, silentPause: false };
    var toastEl = null, toastTimer = 0;
    var pauseEl = null, settingsEl = null, overEl = null;

    function toast(msg) {
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.className = 'arc-toast';
            toastEl.setAttribute('role', 'status');
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = msg;
        toastEl.classList.add('arc-toast--show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('arc-toast--show'); }, 2800);
    }

    // Isolate controls in every modal, including the game-specific mode pickers.
    function syncPanels() {
        var layers = document.querySelectorAll('body > .arc-overlay');
        var top = layers[layers.length - 1];
        document.querySelectorAll('body > main, body > header, body > .arc-overlay').forEach(function (node) {
            node.inert = !!top && node !== top;
        });
        if (top && !top.contains(document.activeElement)) {
            var focus = top.querySelector('.arc-action--primary') || top.querySelector('button');
            if (focus) focus.focus({ preventScroll: true });
        }
    }
    function showPanel(el) {
        var panel = el.querySelector('.arc-panel');
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        var title = el.querySelector('.arc-panel-title, .arc-over-title, .arc-pause-msg');
        if (title) el.setAttribute('aria-label', title.textContent);
        if (panel && state.opts && !panel.classList.contains('arc-settings-panel')) {
            var art = document.createElement('img');
            art.className = 'arc-art';
            art.alt = '';
            art.src = '../icons/games/' + state.opts.slug + '.webp';
            panel.prepend(art);
            if (!panel.querySelector('a') && panel.querySelector('.arc-panel-title')) {
                var back = document.createElement('a');
                back.className = 'arc-exit';
                back.href = '../';
                back.textContent = 'Back to games';
                panel.appendChild(back);
            }
        }
        var previous = document.activeElement;
        document.body.appendChild(el);
        syncPanels();
        var observer = new MutationObserver(function () {
            if (el.isConnected) return;
            observer.disconnect();
            syncPanels();
            if (!document.querySelector('.arc-overlay') && previous.isConnected && !state.opts) previous.focus();
        });
        observer.observe(document.body, { childList: true });
    }

    function pauseOverlay(show) {
        if (show && !pauseEl) {
            pauseEl = document.createElement('div');
            pauseEl.className = 'arc-overlay';
            pauseEl.innerHTML = '<div class="arc-panel arc-pause"><div class="arc-panel-title">Paused</div>' +
                '<p class="arc-instructions"></p><div class="arc-actions">' +
                '<button class="arc-action arc-action--primary">Resume</button>' +
                '<button class="arc-action">Settings</button></div></div>';
            pauseEl.querySelector('.arc-instructions').textContent = state.opts.guide;
            pauseEl.querySelector('.arc-action--primary').onclick = resumeGame;
            pauseEl.querySelector('.arc-action:last-child').onclick = openSettings;
            showPanel(pauseEl);
        } else if (!show && pauseEl) {
            pauseEl.remove(); pauseEl = null;
        }
    }

    function pauseGame(silent) {
        if (!state.opts || state.paused || state.over) return;
        state.paused = true;
        document.dispatchEvent(new Event('arc-pause'));
        state.silentPause = !!silent;
        if (state.opts.onPause) state.opts.onPause();
        if (!silent) pauseOverlay(true);
    }
    function resumeGame() {
        if (!state.opts || !state.paused) return;
        state.paused = false;
        audio.play('select');
        state.silentPause = false;
        pauseOverlay(false);
        if (state.opts.onResume) state.opts.onResume();
    }

    /* settings panel */
    function buildToggleRow(label, key) {
        var row = document.createElement('div');
        row.className = 'arc-row';
        var btn = document.createElement('button');
        btn.className = 'arc-toggle';
        btn.setAttribute('aria-label', label);
        function paint() {
            var on = !!settingsData[key];
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.textContent = on ? 'ON' : 'OFF';
        }
        btn.addEventListener('click', function () {
            settings.set(key, !settingsData[key]);
            paint();
            audio.play('tap');
            haptics.buzz('light');
        });
        paint();
        row.appendChild(document.createTextNode(label));
        row.appendChild(btn);
        return row;
    }

    /* CRT toggle — its own row so it can call setCRT (class + achievement) */
    function buildCrtRow() {
        var row = document.createElement('div');
        row.className = 'arc-row';
        var btn = document.createElement('button');
        btn.className = 'arc-toggle';
        btn.setAttribute('aria-label', 'CRT mode');
        function paint() {
            btn.setAttribute('aria-pressed', settingsData.crt ? 'true' : 'false');
            btn.textContent = settingsData.crt ? 'ON' : 'OFF';
        }
        btn.addEventListener('click', function () { setCRT(!settingsData.crt); paint(); audio.play('tap'); });
        paint();
        row.appendChild(document.createTextNode('CRT Mode'));
        row.appendChild(btn);
        return row;
    }
    function setCRT(on) {
        settings.set('crt', on);
        document.documentElement.classList.toggle('arc-crt', on);
        // CRT is on by default now — the achievement tracks having
        // actually played with the toggle (konami or settings).
        if (on && !achStore.stats.crtToggled) {
            achStore.stats.crtToggled = true;
            saveAch();
            achCheckAll();
        }
    }
    function toggleCRT() {
        setCRT(!settingsData.crt);
        toast('CRT mode ' + (settingsData.crt ? 'on' : 'off'));
        audio.play('coinup');
    }

    /* Konami code — desktop CRT easter egg */
    var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    var konamiPos = 0;
    document.addEventListener('keydown', function (e) {
        var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        konamiPos = (k === KONAMI[konamiPos]) ? konamiPos + 1 : (k === KONAMI[0] ? 1 : 0);
        if (konamiPos === KONAMI.length) { konamiPos = 0; toggleCRT(); }
    });

    /* achievements panel */
    function openAchPanel() {
        var el = document.createElement('div');
        el.className = 'arc-overlay';
        var panel = document.createElement('div');
        panel.className = 'arc-panel';
        var c = achievements.count();
        var html = '<div class="arc-panel-title">Achievements ' + c.unlocked + '/' + c.total + '</div>';
        achievements.all().forEach(function (a) {
            html += '<div class="arc-row" style="text-transform:none">' +
                '<span>' + (a.unlocked ? a.name : '???') + '</span>' +
                '<span style="color:' + (a.unlocked ? 'var(--accent)' : 'var(--text-muted)') + '">' +
                (a.unlocked ? '★' : '☆') + '</span></div>';
        });
        panel.innerHTML = html;
        var actions = document.createElement('div');
        actions.className = 'arc-actions';
        var close = document.createElement('button');
        close.className = 'arc-action arc-action--primary';
        close.textContent = 'Close';
        close.addEventListener('click', function () { el.remove(); audio.play('tap'); });
        actions.appendChild(close);
        panel.appendChild(actions);
        el.appendChild(panel);
        showPanel(el);
    }

    function openSettings() {
        if (settingsEl) return;
        var wasPaused = state.paused;
        if (state.opts && !state.over) pauseGame(true);

        settingsEl = document.createElement('div');
        settingsEl.className = 'arc-overlay';
        var panel = document.createElement('div');
        panel.className = 'arc-panel arc-settings-panel';
        panel.innerHTML = '<div class="arc-panel-title">Settings</div>';
        panel.appendChild(buildToggleRow('Sound', 'sound'));
        var row = document.createElement('label');
        row.className = 'arc-row';
        row.innerHTML = 'Volume <input type="range" min="0" max="100" step="5" aria-label="Volume">';
        var slider = row.querySelector('input');
        slider.value = settingsData.volume;
        slider.oninput = function () { settings.set('volume', Number(slider.value)); };
        slider.onchange = function () { audio.play('coin'); };
        panel.appendChild(row);
        panel.appendChild(buildToggleRow('Haptics', 'haptics'));
        panel.appendChild(buildCrtRow());
        panel.appendChild(buildToggleRow('Game Background', 'gameBackground'));

        var actions = document.createElement('div');
        actions.className = 'arc-actions';
        var close = document.createElement('button');
        close.className = 'arc-action arc-action--primary';
        close.textContent = 'Close';
        close.addEventListener('click', function () {
            settingsEl.remove(); settingsEl = null;
            // if we auto-paused for the panel, hand back a visible pause
            if (state.opts && state.paused && state.silentPause && !wasPaused && !state.over) {
                state.silentPause = false;
                pauseOverlay(true);
            }
        });
        actions.appendChild(close);
        panel.appendChild(actions);

        settingsEl.appendChild(panel);
        showPanel(settingsEl);
    }

    /* game-over overlay */
    function gameOver(o) {
        state.over = true;
        pauseOverlay(false);
        if (overEl) { overEl.remove(); overEl = null; }

        overEl = document.createElement('div');
        overEl.className = 'arc-overlay';
        var panel = document.createElement('div');
        panel.className = 'arc-panel';
        panel.style.textAlign = 'center';

        var html = '<div class="arc-over-title">' + (o.title || 'Game Over') + '</div>' +
            '<div class="arc-over-label">' + (o.label || 'Score') + '</div>' +
            '<div class="arc-over-score">' + o.score + '</div>';
        if (o.best !== null && o.best !== undefined) {
            html += '<span class="arc-best-chip">BEST ' + o.best + '</span>';
        }
        if (o.isNew) html += '<span class="arc-newbest">NEW BEST</span>';
        panel.innerHTML = html;

        var actions = document.createElement('div');
        actions.className = 'arc-actions';
        var replay = document.createElement('button');
        replay.className = 'arc-action arc-action--primary';
        replay.textContent = o.replayLabel || 'Replay';
        replay.addEventListener('click', function () {
            overEl.remove(); overEl = null;
            state.over = false;
            audio.play('tap');
            if (o.onReplay) o.onReplay();
        });
        var hub = document.createElement('a');
        hub.className = 'arc-action';
        hub.href = '../';
        hub.textContent = 'Hub';
        actions.appendChild(replay);
        actions.appendChild(hub);
        panel.appendChild(actions);

        overEl.appendChild(panel);
        showPanel(overEl);

        var jingles = (state.opts && state.opts.jingles) || {};
        var alreadyCelebrating = performance.now() - lastSound.fanfare < 450;
        if (alreadyCelebrating) return;
        if (o.isNew && Number(String(o.score).split(' ')[0]) !== 0) {
            if (jingles.best) audio.jingle(jingles.best);
            else audio.play('fanfare');
            haptics.buzz('success');
        } else if (jingles.over) {
            audio.jingle(jingles.over);
        }
    }

    function setScore(text) {
        var slot = document.querySelector('.arc-score-slot');
        if (slot && slot.textContent !== String(text)) slot.textContent = text;
    }

    /* ── game init: bar + lifecycle wiring ────────────────────── */
    var ACCENTS = {
        blue: '--neon-blue', pink: '--neon-pink', lime: '--neon-lime',
        yellow: '--neon-yellow', purple: '--neon-purple',
        orange: '--neon-orange', red: '--neon-red'
    };

    document.addEventListener('keydown', function (e) {
        var modal = document.querySelector('.arc-overlay:not([inert])');
        if (modal) {
            e.stopImmediatePropagation();
            if (e.key === 'Escape') {
                e.preventDefault();
                if (settingsEl || !state.opts) modal.querySelector('.arc-action--primary').click();
                else if (pauseEl) resumeGame();
            } else if (e.repeat && (e.key === ' ' || e.key === 'Enter')) e.preventDefault();
            return;
        }
        if (!state.opts) return;
        if (e.key === 'Escape') {
            e.stopImmediatePropagation();
            if (!e.repeat) pauseGame();
        } else if (e.ctrlKey || e.metaKey || e.altKey ||
            ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button, a, input'))) {
            e.stopImmediatePropagation();
        }
    }, true);

    function init(opts) {
        state.opts = opts || {};
        document.body.classList.add('arc-playing');
        if (navigator.standalone) document.documentElement.classList.add('ios-standalone');
        if (opts && opts.slug) settings.set('lastPlayed', opts.slug);
        if (opts && opts.accent) {
            var val = ACCENTS[opts.accent] ? 'var(' + ACCENTS[opts.accent] + ')' : opts.accent;
            document.documentElement.style.setProperty('--accent', val);
            paletteCache = null;
        }
        achRecordPlay(opts && opts.slug);
        document.body.dataset.game = opts.slug;
        var surface = document.querySelector('canvas.arc-surface');
        if (surface) surface.setAttribute('aria-label', opts.title + '. ' + opts.guide);
        var guide = document.createElement('footer');
        guide.className = 'arc-guide';
        guide.textContent = opts.guide;
        document.body.appendChild(guide);

        var bar = document.createElement('header');
        bar.className = 'arc-bar';
        bar.innerHTML =
            '<a class="arc-back" href="../" aria-label="Back to ARCADIA">&lt; BACK</a>' +
            '<img class="arc-mark" alt="" src="../icons/games/' + opts.slug + '.webp">' +
            '<span class="arc-title"></span>' +
            '<span class="arc-score-slot"></span>' +
            '<button class="arc-btn arc-audio" aria-label="Sound"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="waves" d="M15 8q4 4 0 8M18 5q7 7 0 14"/><path class="cross" d="m16 9 6 6m0-6-6 6"/></svg></button>' +
            '<button class="arc-btn arc-pause-btn" aria-label="Pause"></button>' +
            '<button class="arc-btn arc-gear" aria-label="Settings"></button>';
        bar.querySelector('.arc-title').textContent = opts.title || '';
        document.body.prepend(bar);
        var mute = bar.querySelector('.arc-audio');
        function syncSound() { mute.setAttribute('aria-pressed', String(!!volume())); }
        syncSound();
        settings.onChange(syncSound);
        mute.onclick = function () {
            var enable = !volume();
            if (enable && !settingsData.volume) settings.set('volume', DEFAULTS.volume);
            settings.set('sound', enable);
            audio.play('tap');
            mute.blur();
        };

        // Keep drags alive outside the playfield, and reject stray fingers.
        if (surface) {
            if (opts.slug !== 'paddle-duel') {
                ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
                    surface.addEventListener(type, function (e) {
                        if (!e.isPrimary) e.stopImmediatePropagation();
                    }, true);
                });
            }
            surface.addEventListener('pointerdown', function (e) {
                if (e.button !== 0 || (!e.isPrimary && opts.slug !== 'paddle-duel')) {
                    e.stopImmediatePropagation();
                    return;
                }
                surface.setPointerCapture(e.pointerId);
            }, true);
        }

        bar.querySelector('.arc-pause-btn').addEventListener('click', function () {
            if (state.over) return;
            audio.play('tap');
            if (state.paused) resumeGame(); else pauseGame();
        });
        bar.querySelector('.arc-gear').addEventListener('click', function () {
            audio.play('tap');
            openSettings();
        });

        document.addEventListener('visibilitychange', function () {
            if (document.hidden) {
                if (!document.querySelector('.arc-overlay')) pauseGame();
                if (ctx && ctx.state === 'running') ctx.suspend();
                releaseWake();
            } else {
                if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
                requestWake();
            }
        });

        window.addEventListener('blur', function () {
            if (!document.querySelector('.arc-overlay')) pauseGame();
        });
        // Safari pinch + stray scrolls inside the locked viewport
        document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
        document.addEventListener('touchmove', function (e) {
            if (e.target.closest('.arc-panel, [data-scroll]')) return;
            e.preventDefault();
        }, { passive: false });

        requestWake();
        registerSW();

        // the bar + arc-playing layout change the stage box; refit any
        // canvas that was fitted before init ran
        setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 0);
    }

    /* ── canvas fitting ───────────────────────────────────────── */
    function fitCanvas(canvas, o) {
        o = o || {};
        var stage = canvas.parentElement;
        var out = { canvas: canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, dpr: 1 };
        function fit() {
            var cs = getComputedStyle(stage);
            var bw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            var bh = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
            var w = bw, h = bh;
            if (o.aspect) {
                if (bw / bh > o.aspect) { h = bh; w = bh * o.aspect; }
                else { w = bw; h = bw / o.aspect; }
            }
            // Keep the simulation in fixed world units through rotation and browser
            // chrome changes. Only the backing store and CSS rectangle resize.
            var logicalW = o.maxW || w;
            var limit = o.displayMax || logicalW * 1.3;
            if (w > limit) { h *= limit / w; w = limit; }
            w = Math.max(1, Math.floor(w)); h = Math.max(1, Math.floor(h));
            var dpr = Math.min(window.devicePixelRatio || 1, 3);
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            var width = Math.round(w * dpr), height = Math.round(h * dpr);
            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
            }
            out.w = logicalW;
            out.h = o.aspect ? logicalW / o.aspect : h;
            out.dpr = width / out.w;
            out.ctx.setTransform(out.dpr, 0, 0, height / out.h, 0, 0);
            if (o.onResize) o.onResize(out);
        }
        fit();
        window.addEventListener('resize', fit);
        if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
        out.refit = fit;
        return out;
    }

    /* ── fixed-timestep loop ────────────────────────────────────
       Physics steps at 240 Hz: fine enough that motion reads as
       smooth on any display refresh rate (60/75/90/120/144 Hz). */
    function loop(o) {
        var step = o.step || 1000 / 240;
        var raf = 0, last = 0, acc = 0, running = false, paused = false;
        // Turn-based games repaint when something changes. Only CPU turns
        // need a continuous clock. Coalesce input and layout events per frame.
        function wake() {
            if (!running || paused || raf) return;
            last = performance.now();
            raf = requestAnimationFrame(frame);
        }
        if (o.idle) {
            ['pointerdown', 'pointerup', 'click', 'keydown', 'resize'].forEach(function (type) {
                window.addEventListener(type, wake, true);
            });
            if (window.ResizeObserver) new ResizeObserver(wake).observe(document.querySelector('.arc-stage'));
        }
        function frame(t) {
            raf = 0;
            if (!running || paused) return;
            var dt = t - last;
            last = t;
            acc += Math.min(100, Math.max(0, dt));
            var n = 0;
            while (!paused && running && acc >= step && n < 24) { o.update(step / 1000); acc -= step; n++; }
            if (n === 24) acc %= step;
            o.render(acc / step);
            if (running && !paused && (!o.idle || !o.idle())) raf = requestAnimationFrame(frame);
        }
        return {
            start: function () {
                if (running) return;
                running = true; paused = false;
                last = performance.now(); acc = 0;
                raf = requestAnimationFrame(frame);
            },
            stop: function () { running = false; cancelAnimationFrame(raf); raf = 0; },
            pause: function () { paused = true; cancelAnimationFrame(raf); raf = 0; },
            resume: function () { if (!running) this.start(); paused = false; wake(); },
            isPaused: function () { return paused; }
        };
    }

    /* ── install hint (hub) ───────────────────────────────────── */
    var deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredPrompt = e;
    });

    function installHint(container) {
        if (env.standalone || settingsData.hintDismissed) return;

        function dismissBtn() {
            var x = document.createElement('button');
            x.className = 'arc-hint-close';
            x.setAttribute('aria-label', 'Dismiss');
            x.textContent = '×';
            x.addEventListener('click', function () {
                settings.set('hintDismissed', true);
                container.innerHTML = '';
            });
            return x;
        }

        if (env.ios) {
            var hint = document.createElement('div');
            hint.className = 'arc-hint';
            hint.innerHTML = '<span>Install the arcade: tap <strong>Share</strong> &#9654; <strong>Add to Home Screen</strong>. Plays offline, no ads, ever.</span>';
            hint.appendChild(dismissBtn());
            container.appendChild(hint);
            return;
        }

        function renderInstall() {
            container.innerHTML = '';
            var hint = document.createElement('div');
            hint.className = 'arc-hint';
            var span = document.createElement('span');
            span.innerHTML = 'Install the arcade &mdash; plays offline, no ads, ever.';
            var btn = document.createElement('button');
            btn.className = 'arc-action arc-action--primary';
            btn.textContent = 'Install';
            btn.addEventListener('click', function () {
                if (!deferredPrompt) return;
                deferredPrompt.prompt();
                deferredPrompt = null;
                container.innerHTML = '';
            });
            hint.appendChild(span);
            hint.appendChild(btn);
            hint.appendChild(dismissBtn());
            container.appendChild(hint);
        }

        if (deferredPrompt) renderInstall();
        else window.addEventListener('beforeinstallprompt', function () { setTimeout(renderInstall, 0); }, { once: true });
    }

    /* ── service worker ───────────────────────────────────────── */
    var swRegistered = false, reloaded = false;
    function registerSW() {
        if (swRegistered || !('serviceWorker' in navigator)) return;
        swRegistered = true;
        var hadController = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
            if (!hadController) {
                hadController = true;
                toast('Offline ready ✓');
                return;
            }
            if (state.opts) {
                toast('Arcade updated — new stuff on the hub');
            } else if (!reloaded) {
                reloaded = true;
                location.reload();
            }
        });
        var doRegister = function () {
            navigator.serviceWorker.register('/games/sw.js', { updateViaCache: 'none' }).catch(function () {});
        };
        if (document.readyState === 'complete') doRegister();
        else window.addEventListener('load', doRegister);
    }

    // Shared board interaction: select, drag to a destination or use arrows + Enter.
    function boardInput(view, select) {
        var cursor = { x: 4, y: 6 }, keyboard = false, start = null;
        var canvas = view.canvas;
        function cell(e) {
            var r = canvas.getBoundingClientRect();
            var x = Math.floor((e.clientX - r.left) * 8 / r.width);
            var y = Math.floor((e.clientY - r.top) * 8 / r.height);
            return x >= 0 && y >= 0 && x < 8 && y < 8 ? { x: x, y: y } : null;
        }
        canvas.addEventListener('pointerdown', function (e) {
            keyboard = false;
            start = cell(e);
            if (start) { cursor = { x: start.x, y: start.y }; select(start); }
        });
        canvas.addEventListener('pointerup', function (e) {
            if (!start || !e.isPrimary) return;
            var end = cell(e);
            if (end && (end.x !== start.x || end.y !== start.y)) select(end, true);
            start = null;
        });
        canvas.addEventListener('lostpointercapture', function () { start = null; });
        document.addEventListener('arc-pause', function () { start = null; });
        document.addEventListener('keydown', function (e) {
            var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
            if (d) {
                cursor.x = Math.max(0, Math.min(7, cursor.x + d[0]));
                cursor.y = Math.max(0, Math.min(7, cursor.y + d[1]));
            } else if (e.key === 'Enter' || e.key === ' ') {
                if (!e.repeat) select({ x: cursor.x, y: cursor.y });
            } else return;
            e.preventDefault();
            keyboard = true;
        });
        return function () {
            if (!keyboard) return;
            var s = view.w / 8;
            view.ctx.strokeStyle = '#fff'; view.ctx.lineWidth = 3;
            view.ctx.strokeRect(cursor.x * s + 2, cursor.y * s + 2, s - 4, s - 4);
        };
    }

    // Lightweight canvas details share the game's clock, including pause.
    var reduced = matchMedia('(prefers-reduced-motion: reduce)');
    var art = {
        prompt: function (v, text, at) {
            var c = v.ctx;
            c.save();
            c.font = 'bold ' + Math.round(v.w * 0.035) + 'px monospace';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            var w = Math.min(v.w * 0.92, c.measureText(text).width + v.w * 0.1);
            var h = v.w * 0.1, y = v.h * (at || 0.6);
            c.fillStyle = '#080d20ed';
            c.strokeStyle = '#ffffff55';
            c.lineWidth = 1;
            c.beginPath();
            c.roundRect((v.w - w) / 2, y - h / 2, w, h, h * 0.2);
            c.fill(); c.stroke();
            c.fillStyle = '#f3f6ff';
            c.fillText(text, v.w / 2, y, w - 16);
            c.restore();
        },
        sky: function (v, colors) {
            var c = v.ctx;
            var gradient = c.createLinearGradient(0, 0, 0, v.h);
            colors.forEach(function (color, i) { gradient.addColorStop(i / (colors.length - 1), color); });
            c.fillStyle = gradient;
            c.fillRect(0, 0, v.w, v.h);
        },
        stars: function (v, t) {
            var c = v.ctx;
            c.save();
            for (var i = 0; i < 90; i++) {
                var size = 1 + i % 3;
                var x = ((i * 89) % 97) / 97 * v.w;
                var y = ((i * 47) % 101) / 101 * v.h;
                c.globalAlpha = 0.12 * size;
                c.fillStyle = i % 4 ? '#fff' : '#65edff';
                c.fillRect(x, reduced.matches ? y : (y + t * size * 9) % v.h, size, size);
            }
            c.restore();
        },
        trail: function (ctx, ball, r, color) {
            if (reduced.matches) return;
            ctx.save();
            ctx.fillStyle = color;
            for (var i = 1; i <= 7; i++) {
                ctx.globalAlpha = (8 - i) * 0.045;
                var s = r * (1 - i / 9);
                ctx.fillRect(ball.x - i * ball.vx * 0.014 - s, ball.y - i * ball.vy * 0.014 - s, s * 2, s * 2);
            }
            ctx.restore();
        },
        hearts: function (ctx, count, x, y, color) {
            ctx.fillStyle = color;
            for (var i = 0; i < count; i++) {
                var a = x + 19 * i;
                ctx.fillRect(a + 2, y, 4, 2); ctx.fillRect(a + 8, y, 4, 2);
                ctx.fillRect(a, y + 2, 14, 5);
                for (var j = 1; j < 4; j++) ctx.fillRect(a + j * 2, y + 5 + j * 2, 14 - j * 4, 2);
            }
        }
    };

    /* ── public API ───────────────────────────────────────────── */
    window.Arcade = {
        init: init,
        art: art,
        boardInput: boardInput,
        settings: settings,
        scores: scores,
        audio: audio,
        haptics: haptics,
        env: env,
        palette: palette,
        swipe: swipe,
        fitCanvas: fitCanvas,
        loop: loop,
        installHint: installHint,
        registerSW: registerSW,
        openSettings: openSettings,
        achievements: achievements,
        toggleCRT: toggleCRT,
        ui: {
            gameOver: gameOver,
            showPanel: showPanel,
            pauseOverlay: pauseOverlay,
            toast: toast,
            setScore: setScore
        }
    };
})();
