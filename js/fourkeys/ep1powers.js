'use strict';

    // ==== EPISODE 1: the capsules ===================================================
    // What Episode 1 adds to the capsules, behind epOn() (episode.js): each letter
    // is in EP_CAP_KEYS, so none drops while the episode is dark. Loaded before the
    // engine like every module, reading nothing of its at load time; CAPS in
    // engine.js carries each one's name, colour, letter and seconds, and the engine
    // reaches in through the hooks named below.
    //
    // H  SUPERHOT BRANDON: time moves when he does. The whole world runs on a
    //    clock that follows how fast he is going (update in engine.js scales its
    //    dt by shTime()): heads, bosses, mini-bosses, LASER and the rest hold still
    //    in the air while he does, and run at full speed once he is sweeping
    //    across at SH_FULL or more. What stays in real time is him, and the
    //    capsules' own countdown, so the effect cannot be waited out.
    //
    //    Because a head only moves while he does, he always meets it moving, so a
    //    hit carries his swipe into the head's spin without anything added.

    // I  ISOMETRIC BRANDON: the camera swings round to a corner and tips back, and
    //    everything on the field turns out to have height. The engine still draws
    //    its flat frame, but the bricks, the paddle, the heads and the capsules
    //    are drawn onto layers of their own (isoWith points ctx at one), and
    //    isoPresent then lays the frame out on a canvas of its own, in screen
    //    space: the floor first, then each layer built up from slices, each slice
    //    the layer drawn a little higher up the screen and a little darker, the
    //    top the layer as drawn. Nothing is drawn but his photographs, shaded.
    //    A brick's height is drawn at random per brick (a hash of when it was first
    //    seen), the paddle's is a fixed thick slab, and a head is a dome: slices
    //    that shrink to a cap. The pointer is mapped back through the inverse of the
    //    matrix (isoPointer) so he goes where the hand is. It eases in and out
    //    over IS_EASE seconds (IS_INTRO when a screen opens, always from flat): a
    //    slow change, never a cut, since the whole screen moves.

    // N  TENET BRANDON: every TN_EVERY seconds, time turns round for everything but
    //    him. Not by replaying anything: each head's speed swings from full forward
    //    through a stop to full the other way (its direction is turned round as it
    //    passes the stop), so it retraces its way by motion alone, and swings back
    //    the same way at the next turn, and when the capsule runs out. Events are
    //    not undone: what a head broke stays broken. Only the heads and the falling
    //    capsule run back; the bosses' own clocks cannot go backward without
    //    breaking, so they go on as they were.

    EP_CAP_KEYS.push('H', 'I', 'N');

    let SH_FULL    = 220;   // px/s he moves at for the world to run at full speed
    let SH_TRICKLE = 0;     // the share of full speed the world keeps while he is still
    let SH_EASE    = 0.08;  // seconds the clock takes to follow him, so one jittery frame of a mouse is not felt
    LAB_KNOBS.push('SH_FULL', 'SH_TRICKLE', 'SH_EASE');

    // The world's clock, 1 for real time. It is kept after the capsule runs out
    // until it is back up to 1, so everything speeds up over SH_EASE instead of
    // jumping to full speed from wherever he was standing.
    let shT = 1;

    function shUpdate(dt) {
        if (fx.H <= 0 && shT >= 1) return;
        let want = 1;
        if (fx.H > 0) {
            const trickle = Math.min(1, Math.max(0, SH_TRICKLE));
            want = trickle + (1 - trickle) * Math.min(1, Math.abs(paddle.vx) / Math.max(1, SH_FULL));
        }
        shT += (want - shT) * (1 - Math.exp(-dt / Math.max(1e-3, SH_EASE)));
        if (shT > 0.999) shT = 1;
    }

    // what the engine multiplies the heads' dt by
    function shTime() { return shT; }

    // called once a frame by the engine, after paddle.vx is read
    function ep1PowUpdate(dt) { shUpdate(dt); isoUpdate(dt); tnUpdate(dt); }

    // ---- ISOMETRIC -------------------------------------------------------------------
    let IS_ROT      = 45;    // degrees the field is turned
    let IS_TILT     = 0.5;   // how much of its depth is left, tipped back (1: straight on)
    let IS_SLAB     = 14;    // px of thickness of the floor
    let IS_EASE     = 0.8;   // seconds to swing in or out
    let IS_INTRO    = 1.2;   // seconds the turn-in takes when a screen opens, from flat (smoothstep: slow, fast, slow)
    let ISO_SLICE_GROUP = 1; // a head's dome slices that share one outline: 1 gives every slice its own size (smooth), more reads chunky
    let IS_MAXSCALE = 1.6;   // most the field is enlarged, on screen, to fill the window
    let IS_STEP     = 2;     // px between slices of a thing's height
    let IS_SHADE    = 0.5;   // how dark its sides are
    let IS_BRICK_LO = 4;     // the lowest a brick is (px)
    let IS_BRICK_HI = 12;    // ...and the tallest
    let IS_PAD_H    = 18;    // the paddle's thickness
    let IS_BALL_H   = 22;    // how high a head's dome rises
    let IS_THING_H  = 9;     // a capsule or a mini-boss
    LAB_KNOBS.push('IS_ROT', 'IS_TILT', 'IS_SLAB', 'IS_EASE', 'IS_INTRO', 'ISO_SLICE_GROUP', 'IS_MAXSCALE', 'IS_STEP', 'IS_SHADE',
                   'IS_BRICK_LO', 'IS_BRICK_HI', 'IS_PAD_H', 'IS_BALL_H', 'IS_THING_H');

    // the layers: four of bricks, by height, then the rest. A layer is drawn once a
    // frame and built up whole, so a brick's height can only be one of four.
    const ISO_PAD_ROW = 0.9;   // how far down the field a finger on the thumb pad is taken to be
    const ISO_BRICKS = 4, ISO_THINGS = ISO_BRICKS, ISO_PADDLE = ISO_BRICKS + 1, ISO_BALLS = ISO_BRICKS + 2;

    let isoScreen = null;    // which screen the view was last laid out for (isoUpdate)
    let isoIntro = false;    // the turn-in of a screen that has just opened is under way
    let isoP = 0;            // progress 0..1, moved toward the capsule being on or off
    let isoGeo = null;       // the view now in force, or null when upright
    let isoLay = null;       // where the stage canvas sits in the page, measured upright
    let isoRealRect = null;  // the stage's own getBoundingClientRect, while ours stands in
    let isoView = null;      // the canvas the picture is laid out on
    let isoLayers = [];      // { cv, cx, dark, dcx, used }
    let isoBalls = [];       // where each head was drawn this frame, for its dome
    let isoJolt = [0, 0];
    const isoIds = new WeakMap();
    let isoNext = 0;
    const isoMine = new WeakSet();

    const isoStage = () => document.getElementById('stage');
    const isoSmooth = () => isoP * isoP * (3 - 2 * isoP);

    function isoUpdate(dt) {
        // Q's own view is held. It stays out of the town, which is upright wherever he stands.
        const town = LAB.mini === 'menu';
        const held = labPadIso() && !town;
        const want = fx.I > 0 || held ? 1 : 0;
        // A screen opening (the town to a level, or one wall to the next) always starts
        // flat and turns in over IS_INTRO, whether the view comes from Q or the capsule.
        // A lost head keeps the view as it is.
        const screen = town ? 'town' : stage;
        if (screen !== isoScreen) {
            isoScreen = screen;
            if (want === 1 && isoP > 0) { isoP = 0; isoApply(0); }
            isoIntro = want === 1;
        }
        if (isoP === want && (want === 1 || !isoGeo)) { isoIntro = false; return; }      // settled
        const step = dt / Math.max(0.05, isoIntro && want === 1 ? IS_INTRO : IS_EASE);
        isoP = want > isoP ? Math.min(1, isoP + step) : Math.max(0, isoP - step);
        isoApply(isoSmooth());
    }

    // the view for progress t: the matrix, the scale, and where the middle of the field lands
    function isoApply(t) {
        const cv = isoStage();
        if (!cv) return;
        if (t <= 0) {
            cv.style.visibility = '';
            if (isoView) isoView.style.display = 'none';
            if (isoRealRect) { delete cv.getBoundingClientRect; isoRealRect = null; }
            isoGeo = null;
            return;
        }
        if (!isoRealRect) {
            isoRealRect = cv.getBoundingClientRect.bind(cv);
            const r = isoRealRect();
            isoLay = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: cv.offsetWidth, h: cv.offsetHeight };
        }
        const { cx, cy, w, h } = isoLay;
        const a0 = IS_ROT * t * Math.PI / 180, k = 1 + (IS_TILT - 1) * t, c = Math.cos(a0), s = Math.sin(a0);
        const m = { a: c, b: s * k, c: -s, d: c * k };
        // The most the picture can take up, so nothing is cut off: the diamond
        // itself, the tallest thing standing on its far corner, and the slab
        // under its near one.
        let bw = 0, bh = 0;
        for (const [x, y] of [[-LW / 2, -LH / 2], [LW / 2, -LH / 2], [LW / 2, LH / 2], [-LW / 2, LH / 2]]) {
            bw = Math.max(bw, Math.abs(m.a * x + m.c * y) * 2);
            bh = Math.max(bh, Math.abs(m.b * x + m.d * y) * 2);
        }
        const up = Math.max(IS_BRICK_HI, IS_PAD_H, IS_BALL_H, IS_THING_H) * t, down = IS_SLAB * t;
        const base = w / LW;
        // fitted to the box the game has, which is the whole window unless a lab keeps part of it
        const vw = document.body.clientWidth, vh = Math.min(document.body.clientHeight, innerHeight);
        const fit = Math.min(base * IS_MAXSCALE, vw * 0.92 / bw, (vh * 0.92 - up - down) / bh);
        const sc = base + (fit - base) * t;
        const ox = cx + (vw / 2 - cx) * t, oy = cy + (vh / 2 + (up - down) / 2 - cy) * t;
        cv.style.visibility = 'hidden';
        // the game reads the pointer as a share of this box, so hand it a plain one
        cv.getBoundingClientRect = () => ({ left: 0, top: 0, right: w, bottom: h, width: w, height: h, x: 0, y: 0 });
        isoGeo = { m, sc, ox, oy, w, h, t,
            // field -> screen
            T: [m.a * sc, m.b * sc, m.c * sc, m.d * sc, ox - sc * (m.a * LW / 2 + m.c * LH / 2), oy - sc * (m.b * LW / 2 + m.d * LH / 2)] };
    }

    // a screen point to the matching point of the plain box the game reads the pointer off
    function isoPointer(sx, sy) {
        const { m, sc, ox, oy, w } = isoGeo;
        const dx = (sx - ox) / sc, dy = (sy - oy) / sc, det = m.a * m.d - m.b * m.c;
        const fx_ = (m.d * dx - m.c * dy) / det + LW / 2, fy_ = (-m.b * dx + m.a * dy) / det + LH / 2;
        return [fx_ * w / LW, fy_ * w / LW];
    }

    // The game's own handlers read the pointer off the canvas's box, which is
    // wrong once it is turned. Each event is stopped here and sent again from the
    // place on the plain box that the pointer is over. Capture, so it comes first.
    for (const type of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel']) {
        addEventListener(type, e => {
            if (!isoGeo || isoMine.has(e)) return;
            if (e.target && e.target.closest && e.target.closest('#debug, #lab')) return;
            e.stopImmediatePropagation();
            // The thumb pad (a phone held upright) is a rail under the picture, not
            // a part of it: a finger on it steers by how far along the rail it is,
            // as it does when the field is flat, since the diamond's own mapping
            // would send the same finger somewhere off the field.
            const pad = e.target && e.target.closest && e.target.closest('#pad');
            let x, y;
            if (pad) {
                const r = pad.getBoundingClientRect();
                x = (e.clientX - r.left) / Math.max(1, r.width) * isoGeo.w;
                y = isoGeo.h * ISO_PAD_ROW;
            } else [x, y] = isoPointer(e.clientX, e.clientY);
            const n = new PointerEvent(type, { clientX: x, clientY: y, pointerType: e.pointerType, pointerId: e.pointerId,
                isPrimary: e.isPrimary, button: e.button, buttons: e.buttons, bubbles: true, cancelable: true });
            isoMine.add(n);
            e.target.dispatchEvent(n);
        }, true);
    }
    // the stage moves when the window does: measure it again
    addEventListener('resize', () => setTimeout(() => {
        if (!isoGeo) return;
        isoRealRect = null;
        delete isoStage().getBoundingClientRect;
        isoApply(isoSmooth());
    }, 0));

    // ---- the layers --------------------------------------------------------------------
    function isoLayer(i) {
        const st = isoStage();
        let L = isoLayers[i];
        if (!L) {
            L = isoLayers[i] = { cv: document.createElement('canvas'), dark: document.createElement('canvas'), used: false };
            L.cx = L.cv.getContext('2d');
            L.dcx = L.dark.getContext('2d');
        }
        if (L.cv.width !== st.width || L.cv.height !== st.height) {
            L.cv.width = L.dark.width = st.width;
            L.cv.height = L.dark.height = st.height;
        }
        return L;
    }

    // the start of a frame: empty every layer, and say if there is anything to lay out
    function isoBegin() {
        if (!isoGeo) return;
        for (let i = 0; i < ISO_BALLS + 1; i++) {
            const L = isoLayer(i);
            L.cx.setTransform(1, 0, 0, 1, 0, 0);
            L.cx.clearRect(0, 0, L.cv.width, L.cv.height);
            L.used = false;
        }
        isoBalls = [];
    }
    // the jolt off a killing blow shakes the layers as it shakes the rest
    function isoShake(jx, jy) { isoJolt = [jx, jy]; }

    // Run a drawing with ctx pointed at a layer. Upright, it just runs.
    function isoWith(i, fn) {
        if (!isoGeo) { fn(); return; }
        const L = isoLayer(i), keep = ctx, k = isoStage().width / LW;
        L.used = true;
        L.cx.setTransform(k, 0, 0, k, 0, 0);
        L.cx.translate(isoJolt[0], isoJolt[1]);
        ctx = L.cx;
        try { fn(); } finally { ctx = keep; }
    }
    function isoBall(x, y, r, fn) {
        if (isoGeo) isoBalls.push({ x, y, r });
        isoWith(ISO_BALLS, fn);
    }
    // a brick's own height, from when it was first seen: stable, and the same
    // whatever the wall does around it
    function isoBrickLayer(b) {
        let id = isoIds.get(b);
        if (id === undefined) { id = isoNext++; isoIds.set(b, id); }
        const h = Math.sin(id * 12.9898 + 78.233) * 43758.5453;
        return Math.min(ISO_BRICKS - 1, Math.floor((h - Math.floor(h)) * ISO_BRICKS));
    }
    const isoBrickH = i => IS_BRICK_LO + (IS_BRICK_HI - IS_BRICK_LO) * ((i + 0.5) / ISO_BRICKS);

    // ---- laying the frame out ----------------------------------------------------------
    function isoPresent() {
        if (!isoGeo) return;
        const st = isoStage();
        if (!isoView) {
            isoView = document.createElement('canvas');
            isoView.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:1;';
            st.parentNode.insertBefore(isoView, st.nextSibling);
        }
        isoView.style.display = '';
        isoView.style.cursor = st.style.cursor;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        if (isoView.width !== Math.round(innerWidth * dpr) || isoView.height !== Math.round(innerHeight * dpr)) {
            isoView.width = Math.round(innerWidth * dpr);
            isoView.height = Math.round(innerHeight * dpr);
            isoView.style.width = innerWidth + 'px';
            isoView.style.height = innerHeight + 'px';
        }
        const g = isoView.getContext('2d'), T = isoGeo.T, t = isoGeo.t;
        const at = z => g.setTransform(T[0] * dpr, T[1] * dpr, T[2] * dpr, T[3] * dpr, T[4] * dpr, (T[5] - z) * dpr);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, isoView.width, isoView.height);

        // the floor: a slab, built the way the rest is, down the screen
        const corners = [[0, 0], [LW, 0], [LW, LH], [0, LH]];
        const slab = IS_SLAB * t;
        for (let z = slab; z >= 0; z -= IS_STEP) {
            at(-z);
            g.fillStyle = z === 0 ? '#100e0c' : (z >= slab - IS_STEP ? '#14110e' : '#2a2520');
            g.beginPath();
            corners.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
            g.fill();
        }
        // everything the layers do not carry: the HUD, the rings, the shade
        at(0);
        g.drawImage(isoStage(), 0, 0, LW, LH);

        const stack = (L, h) => {
            if (!L.used) return;
            L.dcx.setTransform(1, 0, 0, 1, 0, 0);
            L.dcx.globalCompositeOperation = 'copy';
            L.dcx.drawImage(L.cv, 0, 0);
            L.dcx.globalCompositeOperation = 'source-atop';
            L.dcx.fillStyle = 'rgba(8,6,4,' + IS_SHADE + ')';
            L.dcx.fillRect(0, 0, L.dark.width, L.dark.height);
            L.dcx.globalCompositeOperation = 'source-over';
            const n = Math.max(1, Math.round(h * t / IS_STEP));
            for (let i = 0; i <= n; i++) {
                at(i / n * h * t);
                g.drawImage(i < n ? L.dark : L.cv, 0, 0, LW, LH);
            }
        };
        for (let i = 0; i < ISO_BRICKS; i++) stack(isoLayers[i], isoBrickH(i));
        stack(isoLayers[ISO_THINGS], IS_THING_H);
        stack(isoLayers[ISO_PADDLE], IS_PAD_H);

        // the heads: a dome, slices that shrink toward a cap, dark at the foot and
        // lit at the top. Each is cut out of the layer round where it was drawn.
        const L = isoLayers[ISO_BALLS];
        if (L && L.used) {
            L.dcx.setTransform(1, 0, 0, 1, 0, 0);
            L.dcx.globalCompositeOperation = 'copy';
            L.dcx.drawImage(L.cv, 0, 0);
            L.dcx.globalCompositeOperation = 'source-atop';
            L.dcx.fillStyle = 'rgba(8,6,4,' + Math.min(0.85, IS_SHADE + 0.2) + ')';
            L.dcx.fillRect(0, 0, L.dark.width, L.dark.height);
            L.dcx.globalCompositeOperation = 'source-over';
            const k = L.cv.width / LW, N = Math.max(3, Math.round(IS_BALL_H / IS_STEP));
            for (const b of isoBalls) {
                const R = b.r * 1.7, sx = (b.x + isoJolt[0] - R) * k, sy = (b.y + isoJolt[1] - R) * k, sw = 2 * R * k;
                const cx = b.x + isoJolt[0], cy = b.y + isoJolt[1];
                for (let i = 0; i <= N; i++) {
                    const u = i / N, z = u * IS_BALL_H * t;
                    const ug = Math.min(1, Math.floor(i / Math.max(1, Math.round(ISO_SLICE_GROUP))) * Math.max(1, Math.round(ISO_SLICE_GROUP)) / N);
                    const sz = Math.sqrt(1 - (ug * 0.93) * (ug * 0.93));
                    at(z);
                    g.translate(cx, cy);
                    g.scale(sz, sz);
                    g.translate(-cx, -cy);
                    g.globalAlpha = 1;
                    g.drawImage(L.dark, sx, sy, sw, sw, cx - R, cy - R, 2 * R, 2 * R);
                    g.globalAlpha = Math.pow(u, 1.3);
                    g.drawImage(L.cv, sx, sy, sw, sw, cx - R, cy - R, 2 * R, 2 * R);
                }
                g.globalAlpha = 1;
            }
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
    }


    // ---- TENET -----------------------------------------------------------------------
    let TN_EVERY = 3;       // seconds between one turn and the next
    let TN_FIRST = 1;       // seconds after pickup before the first
    let TN_EASE  = 1.0;     // seconds each turn takes to swing through the stop
    let TN_MIN   = 0.03;    // never quite stopped, or a head would lose which way it was going
    LAB_KNOBS.push('TN_EVERY', 'TN_FIRST', 'TN_EASE', 'TN_MIN');

    let tnP = 0;            // 0 forward, 1 fully back
    let tnF = 1;            // the factor a head's speed is scaled by, 1 to -1
    let tnWant = 0;         // which way it is swinging to
    let tnT = 0;            // seconds to the next turn

    function tnUpdate(dt) {
        if (fx.N > 0) {
            if (tnT === 0 && tnWant === 0 && tnP === 0) tnT = TN_FIRST;     // a fresh pickup
            tnT -= dt;
            if (tnT <= 0) { tnWant = 1 - tnWant; tnT = TN_EVERY; }
        } else { tnWant = 0; tnT = 0; }
        if (tnP === tnWant) return;
        const step = dt / Math.max(0.05, TN_EASE);
        tnP = tnWant > tnP ? Math.min(1, tnP + step) : Math.max(0, tnP - step);
        tnF = Math.cos(Math.PI * tnP * tnP * (3 - 2 * tnP));
    }
    const tnFactor = () => tnF;

    // a head's speed. Its stored direction is turned round the once it passes the
    // stop, so after that it simply flies the way it came, and walls, bricks and
    // him treat it as they always have.
    function tnSpeed(b, s) {
        const sign = tnF < 0 ? -1 : 1;
        if ((b.tnSign || 1) !== sign) { b.vx = -b.vx; b.vy = -b.vy; b.tnSign = sign; }
        return tnF === 1 ? s : s * Math.max(TN_MIN, Math.abs(tnF));
    }
