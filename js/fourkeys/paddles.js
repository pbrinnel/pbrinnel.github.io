'use strict';

    // ---- the paddles ---------------------------------------------------------------
    // What you hold for a whole run, so a variant has to read at a glance and
    // has to give up as much as it gains. Every one is the same photograph with
    // something done to it -- a wash, a rim, a light, some specks, BLUR's
    // quills -- over a handful of factors on the paddle the game already has:
    //
    //   len    how long he is            angle  how far his ends throw a head
    //   edge   spin off his ends         swipe  spin from his own travel
    //   dip    how far he leans for one going past
    //   deck   how wide his flat middle is, so how much of him is a curve
    //   caps   how long a capsule lasts him
    //   split  two of him, with a hole down the middle
    //   favour a capsule he is partial to     portal  PORTAL on for as long as he is
    //   heavy  hits a head of his lands on silver and gold at once
    //   bump   how much more each brick bounce speeds the heads up
    //   chu    heads charge up and throw lightning
    //
    // Nothing here touches how fast he answers the pointer: on a phone the
    // finger IS the paddle, and a paddle that lagged would read as the game
    // ignoring you.
    // `lore` is a few lines of where each one is from, for his PADDLE UNLOCKED
    // card. A famous Brandon in it is written {odin}, {surtr} or {angel}: it
    // prints as "Brandon" in that Brandon's own face, and the rest of the
    // line in the plain voice of nobody in particular -- the memories' rule
    // (MEM_VOICE), so you can tell which one is meant without being told.
    const LAB_PAD = {};
    // Paddles renamed after they shipped: the id each one had, and the id it
    // has now. Progress kept in this browser and leaderboard rows still
    // carry the old ids.
    const PAD_WAS = { gilt: 'gilded', frost: 'crystalline', ember: 'magma' };
    const padNow = k => Object.hasOwn(PAD_WAS, k) ? PAD_WAS[k] : k;
    function padsRenamed(pads) {
        const out = {};
        for (const k of Object.keys(pads)) out[padNow(k)] = pads[k];
        return out;
    }
    let labP = null;
    let padBits = [];               // specks of whatever he sheds
    let deckAtPad = -1;             // the deck cache holds per width AND per paddle
    const PAD_BAKE = 320;           // tints are baked this long and scaled

    let GILDED_LEN = 0.85;   // gilded: shorter...
    let GILDED_CAPS = 1.6;   // ...and every capsule lasts him longer, by this much
    let GILDED_SHINE = 3;    // seconds a sweep of light takes to cross him
    let STAT_LEN   = 1.2;    // statue: longer...
    let STAT_ANGLE = 0.65;   // ...flatter off his ends...
    let STAT_SPIN  = 0.35;   // ...and stone hardly grips, so he puts little spin on
    let STAT_DIP   = 1.3;    // ...but he leans further after one going past
    let STAT_HEAVY = 2;      // ...and a head off him lands this many hits on silver and gold at once
    let CRYST_LEN  = 0.95;   // crystalline: a touch shorter...
    let CRYST_EDGE = 1.5;    // ...spin off his ends...
    let CRYST_SWIPE = 2.2;   // ...and off his travel, both far easier
    let CRYST_DECK = 0.6;    // ...on a narrower flat, so more of him is a curve
    let CRYST_FLAKES = 10;   // snowflakes a second coming off him...
    let CRYST_BIG  = 0.25;   // ...this share of them a big one, six of him heads out
    let ICE_SECS   = 1;      // an icy brick struck sends the head off at full speed this long...
    let ICE_RAMP   = 0.15;   // ...getting there over this, and coming back down over twice it
    let ICE_TURN   = 0.35;   // ...turned this far (rad) the way it is spinning, at the most spin
    let MAGMA_LEN  = 0.75;   // magma: shorter, but not MULTI's 0.7...
    let MAGMA_CATCH = 0.3;   // ...but a brick a head of his breaks has this chance of going up in embers
    let MAGMA_SPREAD = 0.45; // ...a burning brick this chance of catching each one beside it
    let MAGMA_SPREAD_AT = 1; // ...seconds into burning that it does
    let MAGMA_CRIT = 0.15;   // ...and a wound on a boss from a head of his this chance of counting double
    let MAGMA_GLOW = 0.45;   // how much light he gives off
    let MAGMA_SPARKS = 17;   // sparks a second rising off him
    let MAGMA_ASH  = 6;      // wisps of smoke a second: ambiance, never something to look at...
    let MAGMA_ASH_S = 2.5;   // ...so each only about this many px either side of its middle...
    let MAGMA_ASH_A = 0.3;   // ...and at most this solid
    let PAIR_LEN   = 0.62;   // TWINS: two of him, each this much of one
    let PAIR_QUAD  = 0.7;    // ...and under DOUBLE, four, each this much of one of the two
    let PAD_MARK   = 3;      // seconds a head CRYSTALLINE or MAGMA hits wears his frost or fire
    let V2_GLOSS   = 0.22;   // MODERN: how bright the gloss along his top is...
    let V2_GLINT   = 5;      // ...seconds between one glint and the next...
    let V2_SWEEP   = 0.9;    // ...and how long a glint takes to cross him
    let PAD_FAVOUR = 0.5;    // MULTI, PRINCE: this share of capsules is his, before the usual roll
    let MULTI_LEN  = 0.7;    // MULTI: shorter, since every other capsule is a spare head
    let MULTI_SLIP = 4;      // MULTI: px each of his two misprints is out of register, at the game's size...
    let MULTI_PRINT = 0.45;  // ...and how strongly each shows
    let SL_LEN     = 1.2;    // SELF-LEVELING: longer, since he is a nuisance to handle
    let SL_RISE    = 4;      // ...seconds left still to go from flat to upright
    let SL_STILL   = 40;     // ...px/s of movement at or above which he stops rising, and past which he lies down
    let SL_TRAVEL  = 250;    // ...px of movement past that which takes him from upright to flat
    let SL_DOWN    = 0.25;   // ...the least seconds that takes, however hard he is flicked
    let SL_REHIT   = 0.12;   // ...seconds after a hit before a head can count as hitting him again
    let BLUR_LEN   = 0.75;   // BLUR: shorter, so there is less of him to whack with
    let BLUR_SPIN  = 4;      // ...turns a second he spins through, all the way round, at full speed
    let BLUR_SPIN_X = 3;     // ...times the spin a hit off him puts on a head, off his ends and his travel both
    let BLUR_TRAIL = 3;      // ...afterimages of him following round behind
    let BLUR_GAP   = 0.3;    // ...seconds after a whack he only keeps that head out of him
    let BLUR_KICK  = 0.5;    // ...and seconds a whacked head takes to slow back to the game's speed
    let BLUR_UP    = 0.35;   // ...the least share of a whacked head's speed that is upward
    let BLUR_RAMP  = 1.5;    // ...seconds from flat to full spin once a head is served
    let BLUR_SETTLE = 0.25;  // ...and seconds he takes to lie flat again when no head is in play
    let BLUR_BAND  = 40;     // ...px either side of the middle where he keeps the way he is turning
    let BLUR_FLIP  = 0.4;    // ...and seconds to swing from full one way to full the other
    // CHU (Episode 1): his heads charge and discharge (CHU's lightning, below)
    let CHU_LEN    = 0.9;    // CHU: a little shorter
    let CHU_BUMP   = 1.012;  // ...times the usual speed-up on every brick bounce, up to MAX_SPEED
    let CHU_FILL   = 0.08;   // charge a second a head gains going flat out and spinning flat out (full is 1)...
    let CHU_JOLT   = 0.6;    // ...and the charge a hit off him gives one leaving flat out and spinning flat out
    let CHU_LIN    = 0.4;    // ...the share of each of those from its speed
    let CHU_SPIN   = 0.6;    // ...and from its spin
    let CHU_SLOW   = 200;    // px/s at or under which speed puts nothing in
    let CHU_MIN    = 0.2;    // charge at or under which a brick contact never sets it off...
    let CHU_CURVE  = 1;      // ...the chance climbing from there to certain at full, to this power
    let CHU_KEEP   = 0;      // charge a head keeps after a discharge
    let CHU_LO     = 1;      // bricks near the one touched that a discharge takes at no charge...
    let CHU_HI     = 3;      // ...and at full
    let CHU_REACH  = 2.1;    // how far from the one touched it jumps, in bricks
    let CHU_HOP    = 0.05;   // seconds between one bolt and the next
    let CHU_BURST  = 1.1;    // the burst's radius at the brick touched, in bricks' widths
    let CHU_RATE   = 2;      // most discharges in any one second, over every head (never past CHU_RATE_MAX)
    let CHU_BITE   = 2;      // a discharge on a boss makes that wound this many times over
    let CHU_BOLT   = 0.35;   // seconds a bolt takes to fade
    let CHU_JAG    = 9;      // px a bolt strays either side of its line
    let CHU_CRACKLE = 5;     // times a second the sparks round a charged head move
    LAB_KNOBS.push('CHU_LEN', 'CHU_BUMP', 'CHU_FILL', 'CHU_JOLT', 'CHU_LIN', 'CHU_SPIN', 'CHU_SLOW', 'CHU_CURVE',
                   'CHU_MIN', 'CHU_BURST', 'CHU_KEEP', 'CHU_LO', 'CHU_HI', 'CHU_REACH', 'CHU_HOP', 'CHU_RATE', 'CHU_BITE',
                   'CHU_BOLT', 'CHU_JAG', 'CHU_CRACKLE');
    LAB_KNOBS.push('SL_LEN', 'SL_RISE', 'SL_STILL', 'SL_TRAVEL', 'SL_DOWN', 'SL_REHIT');
    LAB_KNOBS.push('PAD_FAVOUR', 'MULTI_LEN', 'MULTI_SLIP', 'MULTI_PRINT',
                   'BLUR_LEN', 'BLUR_SPIN', 'BLUR_SPIN_X', 'BLUR_TRAIL', 'BLUR_GAP', 'BLUR_KICK', 'BLUR_UP', 'BLUR_RAMP', 'BLUR_SETTLE', 'BLUR_BAND', 'BLUR_FLIP');
    LAB_KNOBS.push('GILDED_LEN', 'GILDED_CAPS', 'GILDED_SHINE', 'STAT_LEN', 'STAT_ANGLE', 'STAT_SPIN',
                   'STAT_DIP', 'STAT_HEAVY', 'CRYST_LEN', 'CRYST_EDGE', 'CRYST_SWIPE', 'CRYST_DECK', 'CRYST_FLAKES', 'CRYST_BIG', 'ICE_SECS', 'ICE_RAMP', 'ICE_TURN',
                   'MAGMA_LEN', 'MAGMA_CATCH', 'MAGMA_SPREAD', 'MAGMA_SPREAD_AT', 'MAGMA_CRIT', 'MAGMA_GLOW', 'MAGMA_SPARKS', 'PAIR_LEN', 'PAIR_QUAD', 'PAD_MARK', 'V2_GLOSS', 'V2_GLINT', 'V2_SWEEP');
    LAB_KNOBS.push('MAGMA_ASH', 'MAGMA_ASH_S', 'MAGMA_ASH_A');

    const V2_RIM    = '#e6edf5';
    const GILDED_INK = '#efb920', GILDED_RIM = '#ffe9a3';
    const CRYST_INK = '#8fe3f2', CRYST_RIM = '#dff6ff';
    const MAGMA_INK = '#e2683a', MAGMA_RIM = '#ffb072';
    const PAIR_INK  = '#8f7fc4';      // DOUBLE's own color, since he is two of him
    // MULTI's own color, as TWINS has DOUBLE's, and a blue to print against it
    const MULTI_INK = '#e0c060', MULTI_BLUE = '#5b8cc4';
    // PRINCE and CHELL are dressed rather than washed (padDress): a color
    // for his shirt and one for his jeans, after who each is named for
    const PRINCE_TOP = '#a8c64e', PRINCE_LEGS = '#8a4fb0', PRINCE_RIM = '#d7ee8c';
    const CHELL_TOP = '#f4f1ea', CHELL_LEGS = '#e0692c', CHELL_RIM = '#ff9a3c';
    const BLUR_INK = '#3a6fe0', BLUR_RIM = '#a9c8ff';
    // SELF-LEVELING is dressed in a spirit level's greens
    const SL_TOP = '#2fc4a8', SL_LEGS = '#14705f', SL_RIM = '#9ff0dc';
    const CHU_INK = '#ffd21f', CHU_RIM = '#fff19a', CHU_BOOT = '#9a6418', CHU_CHEEK = '#e8231f', CHU_CORE = '#fffbe0';
    // BLUR is dressed as Sonic (blurLook): his blue, his peach and his shoes' red
    const BLUR_BLUE = '#2b7cf5', BLUR_PEACH = '#f6c99b', BLUR_RED = '#e3242b';

    // ---- what the game asks -------------------------------------------------------
    function labPadUse(key) {
        labP = LAB_PAD[key] || LAB_PAD.standard;
        labPFrom = null;
        deckAtW = -1;                 // his flat may be a different width now
        padBits = [];
        chuClear();
        padStandReset();
    }
    // The same, but over `secs`: the one in hand fades as the new one comes in,
    // and his length goes from one to the other. What he does is the new one's
    // at once. The VOID's end uses it to hand you the standard paddle.
    let labPFrom = null, labPFade = 0, labPFadeSecs = 1;
    function labPadFade(key, secs) {
        const was = labP;
        labPadUse(key);
        if (was !== labP && secs > 0) { labPFrom = was; labPFade = 0; labPFadeSecs = secs; }
    }
    const labPadFadeK = () => labPFrom ? Math.min(1, labPFade / labPFadeSecs) : 1;
    // how much every look is drawn at: set round each call below, 1 otherwise
    let padK = 1;
    const padLenOf = v => v && v.len ? v.len() : 1;
    const labPadLen   = () => labPFrom ? padLenOf(labPFrom) + (padLenOf(labP) - padLenOf(labPFrom)) * labPadFadeK() : padLenOf(labP);
    // a boss may grow you too: the VOID's end stands you up to Odin's height
    const labPadW     = () => labPadLen() * (labB && labB.padGrow ? labB.padGrow() : 1);
    const labPadAngle = () => labP && labP.angle ? labP.angle() : 1;
    const labPadEdge  = () => labP && labP.edge ? labP.edge() : 1;
    const labPadSwipe = () => labP && labP.swipe ? labP.swipe() : 1;
    const labPadDip   = () => labP && labP.dip ? labP.dip() : 1;
    const labPadDeck  = () => labP && labP.deck ? labP.deck() : 1;
    const labPadCaps  = () => labP && labP.caps ? labP.caps() : 1;
    const labPadSplit = () => !!(labP && labP.split);
    const labPadFavour = () => (labP && labP.favour) || null;
    // What he is tinted with, for the heads LASER grows on his ends: `tint` is the ink
    // and the share of it his skin lays over him (null: bare photograph); a dressed
    // paddle's share is its dressA. Stone is its own look, so it has no ink here.
    const labPadHead = () => {
        const t = labP && labP.tint;
        return { key: (labP && labP.name) || '', stone: !!(labP && labP.stone),
                 ink: t ? t[0] : null, wash: t ? (t[1] !== undefined ? t[1] : labP.dressA) : 0 };
    };
    const labPadPortal = () => !!(labP && labP.portal);
    const labPadBlur = () => !!(labP && labP.blur);
    const labPadSL   = () => !!(labP && labP.selfLevel);
    const labPadChu  = () => !!(labP && labP.chu);
    const labPadBump = () => labP && labP.bump ? labP.bump() : 1;
    const labPadHeavy = () => labP && labP.heavy ? labP.heavy() : 1;
    const padQuadOf = v => v && v.quad ? v.quad() : 1;
    const labPadQuad  = () => labPFrom ? padQuadOf(labPFrom) + (padQuadOf(labP) - padQuadOf(labPFrom)) * labPadFadeK() : padQuadOf(labP);

    // what the panel prints about whatever is in hand
    function labPadState() {
        const say = [];
        if (labPadW() !== 1) say.push(Math.round(labPadW() * 100) + '% long');
        if (labPadAngle() !== 1) say.push('angle ×' + labPadAngle().toFixed(2));
        if (labPadEdge() !== 1 || labPadSwipe() !== 1) {
            say.push('spin ×' + labPadEdge().toFixed(2) + ' / ×' + labPadSwipe().toFixed(2));
        }
        if (labPadDeck() !== 1) say.push('flat ×' + labPadDeck().toFixed(2));
        if (labPadDip() !== 1) say.push('lean ×' + labPadDip().toFixed(2));
        if (labPadCaps() !== 1) say.push('capsules ×' + labPadCaps().toFixed(2));
        if (labPadSplit()) say.push('two of him');
        if (labPadFavour()) say.push(Math.round(PAD_FAVOUR * 100) + '% ' + labPadFavour());
        if (labPadPortal()) say.push('PORTAL always');
        if (labPadBlur()) say.push('spinning ' + BLUR_SPIN + '/s');
        if (labPadChu()) say.push('heads charge up');
        if (labPadSL()) say.push('stands up when still');
        if (labPadHeavy() > 1) say.push('×' + labPadHeavy() + ' on silver and gold');
        return { name: (labP && labP.name) || LAB_PAD.standard.name, line: say.join(' · ') || 'as the game has him' };
    }

    // Whatever he sheds, he sheds wherever he is on screen -- the town
    // included, which is where a paddle is chosen and has to show what it is.
    function labPadUpdate(dt) {
        if (labPFrom && (labPFade += dt) >= labPFadeSecs) labPFrom = null;
        if (labP && labP.step && !(king && phase === 'fall') && !padQuiet()) labP.step(dt);
        padMarkStep(dt);
        padBurnStep(dt);
        padIceStep(dt);
        chuStep(dt);
        for (const b of padBits) {
            b.t += dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.vy += b.g * dt;
            if (b.sway) b.x += Math.sin(b.t * 3 + b.ph) * b.sway * dt;
        }
        padBits = padBits.filter(b => b.t < b.life);
        for (const x of magmaBlasts) x.t += dt;
        magmaBlasts = magmaBlasts.filter(x => x.t < MAGMA_BLAST);
    }

    // A boss may fade all of you (padAlpha, set here and put back at the end of
    // labPadOver) and lay a skin over whatever you are holding (padSkin). While
    // one paddle fades into another both are drawn, each at its share (padK).
    const padAlphaNow = () => labB && labB.padAlpha ? labB.padAlpha() : 1;
    // The town's gate swap puts the new paddle in your hands but keeps him off
    // the screen until his mini is off the rack (menuPadWaiting). His looks wait
    // the same time, and come on with him as he walks in: drawn and shed for the
    // whole wait they showed at the edge of the screen, or where the last one stood.
    const padQuiet = () => typeof menuPadWaiting === 'function' && menuPadWaiting();
    function padBoth(part, args) {
        if (padQuiet()) return;
        const a = padAlphaNow(), k = labPadFadeK();
        if (labPFrom && labPFrom[part]) { padK = a * (1 - k); labPFrom[part](...args); }
        if (labP && labP[part]) { padK = a * k; labP[part](...args); }
        padK = 1;
        ctx.globalAlpha = a;
    }
    function labPadUnder() {
        ctx.globalAlpha = padAlphaNow();
        padBoth('under', []);
    }
    function labPadSkin(sg, o) {
        padBoth('skin', [sg, o]);
        if (labB && labB.padSkin) labB.padSkin(sg, o);
    }
    function labPadOver() {
        padBoth('over', []);
        for (const x of magmaBlasts) {
            const k = x.t / MAGMA_BLAST, r = x.r * (0.3 + 0.7 * Math.sqrt(k));
            // fire and CHU's burst glow; JOHN STONE's thud is only the ring
            if (!x.ink || x.glow) {
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = (1 - k) * 0.8;
                ctx.drawImage(padGlow(x.glow || MAGMA_INK), x.x - r * 1.2, x.y - r * 1.2, r * 2.4, r * 2.4);
                ctx.globalCompositeOperation = 'source-over';
            }
            ctx.globalAlpha = 1 - k;
            ctx.strokeStyle = x.ink || MAGMA_RIM;
            ctx.lineWidth = 4 * (1 - k) + 1;
            ctx.beginPath();
            ctx.arc(x.x, x.y, r, 0, 7);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        for (const b of padBits) {
            const a = Math.max(0, 1 - b.t / b.life) * b.a;
            const baked = b.kind === 'bigflake' ? padFlakeSprite(b.ink) : b.kind === 'head' ? padHeadSprite(b.ink) : null;
            if (baked) {
                // s is half its width, as a flake's is
                const w = b.s * 2, h = w * baked.height / baked.width;
                ctx.save();
                ctx.globalAlpha = a;
                ctx.translate(b.x, b.y);
                ctx.rotate(b.ph + b.t * (b.kind === 'head' ? 0.6 : 0.8));
                ctx.drawImage(baked, -w / 2, -h / 2, w, h);
                ctx.restore();
                continue;
            }
            if (b.kind === 'head') continue;     // his art is not in yet
            // a big flake whose sprite is not ready yet is drawn as a small one
            if (b.kind === 'flake' || b.kind === 'bigflake') {
                // a six-armed speck of ice, turning as it goes
                ctx.globalAlpha = a;
                ctx.strokeStyle = b.ink;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                for (let k = 0; k < 3; k++) {
                    const r = b.ph + b.t * 1.5 + k * Math.PI / 3;
                    const dx = Math.cos(r) * b.s, dy = Math.sin(r) * b.s;
                    ctx.moveTo(b.x - dx, b.y - dy);
                    ctx.lineTo(b.x + dx, b.y + dy);
                }
                ctx.stroke();
                continue;
            }
            if (b.kind === 'glow') {
                // a spark with light round it, added to what is under it
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = a * 0.55;
                ctx.drawImage(padGlow(b.ink), b.x - b.s * 2.4, b.y - b.s * 2.4, b.s * 4.8, b.s * 4.8);
                ctx.globalAlpha = a;
                ctx.fillStyle = '#fff1d6';
                ctx.fillRect(b.x - b.s / 4, b.y - b.s / 4, b.s / 2, b.s / 2);
                ctx.globalCompositeOperation = 'source-over';
                continue;
            }
            ctx.globalAlpha = a;
            ctx.fillStyle = b.ink;
            ctx.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s);
        }
        ctx.globalAlpha = 1;
    }

    // A spark's light, baked once per color, so each spark in a frame is a
    // drawImage rather than a gradient of its own: MAGMA keeps dozens alive.
    const padGlows = new Map();
    function padGlow(ink) {
        if (padGlows.has(ink)) return padGlows.get(ink);
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const g = c.getContext('2d');
        const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, ink);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 64, 64);
        padGlows.set(ink, c);
        return c;
    }

    // Specks big enough to be him, baked small once so a speck is one
    // drawImage and never the whole photograph scaled down every frame. They
    // are the photograph washed, not a flat silhouette: flat, a head is a
    // potato and nobody in particular.
    const PAD_SPECK_BAKE = 96;        // px across a baked speck
    const padSpecks = new Map();
    function padBakeSpeck(key, w, h, ink, wash, draw) {
        if (padSpecks.has(key)) return padSpecks.get(key);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d');
        if (!draw(g)) return null;     // his art is not in yet
        g.filter = 'none';
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = ink;
        g.globalAlpha = wash;
        g.fillRect(0, 0, w, h);
        padSpecks.set(key, c);
        return c;
    }
    // a snowflake of six of him, boots at the middle and heads out, lifted
    // pale so the ink over him reads as ice
    function padFlakeSprite(ink) {
        const R = PAD_SPECK_BAKE / 2;
        return padBakeSpeck('flake' + ink, R * 2, R * 2, ink, 0.7, g => {
            const body = shapeSprite('padFlakeRaw', null, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, false);
            if (!body) return false;
            const th = R / SHAPE_ASPECT;
            g.filter = 'grayscale(1) contrast(0.5) brightness(3)';
            g.translate(R, R);
            for (let k = 0; k < 6; k++) {
                g.save();
                g.rotate(k * Math.PI / 3);
                g.drawImage(body, 0, -th / 2, R, th);
                g.restore();
            }
            g.setTransform(1, 0, 0, 1, 0, 0);
            return true;
        });
    }
    // his head gone gray and soft as smoke, with `ink` through it. The blur
    // needs room round him or it is cut off square at the canvas edge.
    const PAD_ASH_BLUR = 3;           // px of blur at PAD_SPECK_BAKE: past about 6 he is no longer anyone
    function padHeadSprite(ink) {
        const w = PAD_SPECK_BAKE, h = Math.round(w * BALL_RY / BALL_RX), m = PAD_ASH_BLUR * 2;
        return padBakeSpeck('head' + ink, w + 2 * m, h + 2 * m, ink, 0.35, g => {
            if (!ready(ballImg)) return false;
            g.filter = 'blur(' + PAD_ASH_BLUR + 'px) grayscale(1) contrast(1.35) brightness(1.05)';
            g.drawImage(ballImg, m, m, w, h);
            return true;
        });
    }

    // one speck of whatever he is shedding
    // (null when there are too many already)
    function padBit(x, y, ink, life, vx, vy, g, s, a, kind, sway) {
        if (padBits.length > 400) return null;
        const b = { x, y, ink, t: 0, life, vx: vx || 0, vy: vy || 0, g: g === undefined ? 90 : g,
                    s: s || 2 + Math.random() * 2, a: a === undefined ? 0.9 : a,
                    kind: kind || 'speck', sway: sway || 0, ph: Math.random() * 6.28 };
        padBits.push(b);
        return b;
    }

    // ---- what touches him ------------------------------------------------------------
    // The part of him that something at (x, y) is touching, or null. It is
    // an ellipse rx by ry round that point, tested against his own outline
    // turned the way he is turned (paddle.dip, as heads meet him), so a
    // paddle that leans, or BLUR all the way round, is hit where he is
    // and missed where he is not. Every capsule and every boss's attack asks
    // this, each with the size it always used, so a level paddle is hit just
    // as he was when each of them tested a flat box of their own.
    function padNear(x, y, rx, ry) {
        if (ry === undefined) ry = rx;
        const py = padCY();
        for (const sg of segs()) {
            const hw = sg.w / 2, a = paddle.dip[sg.i] || 0, ca = Math.cos(a), sa = Math.sin(a);
            const dx = x - sg.cx, dy = y - py;
            if (Math.abs(dx) > hw + rx + 4 || Math.abs(dy) > hw + ry + 4) continue;
            const lx = dx * ca + dy * sa, ly = dy * ca - dx * sa;
            const e = outlineAt(lx, hw);
            if (e && ly >= e.top && ly <= e.bot) return sg;          // inside him
            for (let u = -hw; u <= hw; u += 3) {
                const o = outlineAt(u, hw);
                if (!o) continue;
                for (const v of [o.top, o.bot]) {
                    const ex = (sg.cx + u * ca - v * sa - x) / rx, ey = (py + u * sa + v * ca - y) / ry;
                    if (ex * ex + ey * ey <= 1) return sg;
                }
            }
        }
        return null;
    }

    // ---- the mark he leaves on a head ----------------------------------------------
    // A head CRYSTALLINE or MAGMA sends back carries a little of him away with it:
    // his tint over it and his specks coming off it, both fading out over
    // PAD_MARK. It changes nothing about the head -- it is how you see which
    // paddle hit it, and a thing to watch as it goes.
    function labPadHit(ball) {
        if (labP && labP.mark) ball.mark = { key: labP.mark, t: PAD_MARK };
        chuJolt(ball);
    }

    function padMarkStep(dt) {
        if (!balls) return;
        for (const b of balls) {
            const m = b.mark;
            if (!m) continue;
            if ((m.t -= dt) <= 0) { b.mark = null; continue; }
            const k = m.t / PAD_MARK;
            const p = LAB_PAD[m.key];
            if (p && p.shed && Math.random() < dt * p.shedRate * k) p.shed(b.x + (Math.random() - 0.5) * BALL_RX * 1.4,
                                                                      b.y + (Math.random() - 0.5) * BALL_RY * 1.4, k);
        }
    }

    // his tint over the head, turned with it, as strong as the mark has left
    function labPadBall(b, rx) {
        chuBall(b, rx);
        const m = b.mark;
        const p = m && LAB_PAD[m.key];
        if (!p) return;
        const sp = headSprite2('flat', p.ink);
        if (!sp) return;
        const w = rx * 2, h = w * (BALL_RY / BALL_RX);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.globalAlpha = 0.5 * (m.t / PAD_MARK);
        ctx.drawImage(sp, -w / 2, -h / 2, w, h);
        ctx.restore();
    }

    // ---- JOHN STONE's weight ---------------------------------------------------------
    // A head off JOHN STONE strikes silver and gold STAT_HEAVY hits at once
    // (hitBrick), and the blow lands with a thud of its own.
    // the heavy blow landing: a ring of the statues' paler stone and a spray
    // of grit off the brick, bigger than any plain hit's
    function labPadThud(b) {
        magmaBlasts.push({ x: b.x + bw / 2, y: b.y + bh / 2, t: 0, r: (bw + GAP) * 0.6, ink: STONE_RIM });
        for (let n = 0; n < 18; n++) {
            const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 110;
            padBit(b.x + bw / 2 + (Math.random() - 0.5) * bw * 0.6, b.y + bh / 2,
                   Math.random() < 0.5 ? STONE_RIM : STONE, 0.5 + Math.random() * 0.4,
                   Math.cos(a) * v, Math.sin(a) * v - 30, 260, 2 + Math.random() * 2.5);
        }
    }

    // ---- MAGMA's wildfire -------------------------------------------------------
    // A brick broken by a head that MAGMA has marked has MAGMA_CATCH of going
    // up: it bursts in embers and every brick next to it (corners too)
    // catches. A burning brick wears the head's mark -- his tint, his sparks
    // -- and burns up when PAD_MARK is out, scoring as if you had hit it. Each
    // has one roll of MAGMA_SPREAD for each brick beside it, MAGMA_SPREAD_AT into
    // its burning, so now and then a vein of it runs on through the wall.
    // Only the wall's own bricks down to their last hit ever burn: never a
    // boss, stone, a mini-boss, or silver or gold with more than one hit in it.
    let labHitBy = null;             // the head a hit is from, while the engine hands it over

    function padBurnable(o) {
        return o.alive && !o.lab && !o.burn && 'YGORSA'.includes(o.kind) && o.hp === 1;
    }
    function padBeside(b) {
        const px = (bw + GAP) * 1.01, py = (bh + GAP) * 1.01;
        return bricks.filter(o => o !== b && Math.abs(o.x - b.x) <= px && Math.abs(o.y - b.y) <= py);
    }
    function padIgnite(o) { o.burn = { t: PAD_MARK, spread: MAGMA_SPREAD_AT, rolled: false }; }

    // a brick has just been broken, by whatever labHitBy says
    // Going up is a blast you cannot miss -- a flash, a ring of heat thrown
    // out over the bricks it lights, and a spray of embers -- and a brick
    // burning out goes with a smaller one, so each link of a vein shows.
    let magmaBlasts = [];
    const MAGMA_BLAST = 0.4;           // seconds a blast takes to spread and fade
    function magmaBlast(x, y, big) { magmaBlasts.push({ x, y, t: 0, r: (bw + GAP) * (big ? 1.5 : 0.8) }); }

    function labBrickGone(b) {
        if (!magmaLit() || Math.random() >= MAGMA_CATCH) return;
        magmaBurst(b.x + bw / 2, b.y + bh / 2);
        for (const o of padBeside(b)) if (padBurnable(o)) padIgnite(o);
    }
    // whether the head a hit is from carries MAGMA's fire
    const magmaLit = () => !!(labHitBy && labHitBy.mark && labHitBy.mark.key === 'magma');
    // going up: the blast and a spray of embers
    function magmaBurst(x, y) {
        magmaBlast(x, y, true);
        for (let n = 0; n < 40; n++) {
            const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160;
            padBit(x, y, Math.random() < 0.4 ? MAGMA_RIM : MAGMA_INK, 0.5 + Math.random() * 0.6,
                   Math.cos(a) * v, Math.sin(a) * v - 40, 60, 2 + Math.random() * 2.5, 0.95, 'glow');
        }
    }

    // ---- MAGMA's crit ----------------------------------------------------------------
    // A boss has no bricks to set alight, so a head carrying MAGMA's fire
    // has MAGMA_CRIT of going up on him instead: the same burst a brick
    // catching makes, and the wound counts double. Every boss asks this for
    // what a wound takes off him; anything else is n as it was.
    function labBite(n, cx, cy) {
        if (chuBossZap(cx, cy)) return n * CHU_BITE;
        if (!magmaLit() || Math.random() >= MAGMA_CRIT) return n;
        if (cx !== undefined) magmaBurst(cx, cy);
        return n * 2;
    }

    function padBurnStep(dt) {
        if (phase !== 'play' || !bricks) return;
        const shed = LAB_PAD.magma.shed;
        for (const b of bricks) {
            const f = b.burn;
            if (!f) continue;
            if (!b.alive) { b.burn = null; continue; }
            f.t -= dt;
            if (!f.rolled && PAD_MARK - f.t >= f.spread) {
                f.rolled = true;
                for (const o of padBeside(b)) if (padBurnable(o) && Math.random() < MAGMA_SPREAD) padIgnite(o);
            }
            const k = Math.max(0, f.t / PAD_MARK);
            if (Math.random() < dt * 45) shed(b.x + Math.random() * bw, b.y + Math.random() * bh, Math.max(0.6, k));
            if (f.t <= 0) {
                b.burn = null;
                if (b.alive) {
                    magmaBlast(b.x + bw / 2, b.y + bh / 2, false);
                    hitBrick(b, b.x + bw / 2, b.y + bh / 2);
                }
            }
        }
    }

    // ---- CHU's lightning ----------------------------------------------------------
    // With CHU in hand every head in play carries a charge, 0 to 1. It takes
    // most of it as a jolt off him (chuJolt), more the faster and spinnier it
    // leaves, so a swipe counts for more than waiting; a little trickles in
    // as it flies (chuStep). A head that touches a brick may let it go
    // (labPadStruck): the chance climbs with the charge and is certain when
    // full. A discharge bursts at that brick and throws a bolt to each of
    // CHU_LO to CHU_HI near it, the fuller the more, hitting each once. Bricks
    // only: never stone, a boss or a mini-boss. A boss has nothing to jump to,
    // so a discharge there makes the wound CHU_BITE times over (labBite), as
    // MAGMA's crit does. Either way the head is emptied to CHU_KEEP.
    //
    // Discharges are rationed over all heads together (chuMay), whatever the
    // sliders say: a burst is small and fades, but a fistful of heads must not
    // turn the wall into a strobe.
    const CHU_RATE_MAX = 3;       // the most flashes a second WCAG 2.3.1 allows
    let chuLinks = [], chuBolts = [], chuSpent = [], chuNow = 0;
    function chuClear() { chuLinks = []; chuBolts = []; chuSpent = []; }

    const chuCharge = b => b.chg || 0;
    const chuOdds = c => c >= 1 ? 1 : c <= CHU_MIN ? 0 : Math.pow((c - CHU_MIN) / (1 - CHU_MIN), CHU_CURVE);

    // how charged up a head's motion is, 0 to 1, from its speed and its spin
    function chuVigor(b) {
        const v = Math.hypot(b.vx, b.vy);
        const lin = Math.max(0, Math.min(1, (v - CHU_SLOW) / Math.max(1, MAX_SPEED - CHU_SLOW)));
        const spin = Math.min(1, Math.abs(turnOf(b)) / SPIN_MAX);
        return CHU_LIN * lin + CHU_SPIN * spin;
    }
    // how fast a head is taking on charge in flight, a second
    const chuFill = b => CHU_FILL * chuVigor(b);
    const chuAdd = (b, n) => { b.chg = Math.min(1, chuCharge(b) + n); };
    // ...and what a hit off him puts in at once, asked as it leaves (labPadHit)
    function chuJolt(b) { if (labPadChu()) chuAdd(b, CHU_JOLT * chuVigor(b)); }

    function chuStep(dt) {
        chuNow += dt;
        for (const z of chuBolts) z.t += dt;
        chuBolts = chuBolts.filter(z => z.t < CHU_BOLT);
        if (phase !== 'play' || !balls) { chuLinks = []; return; }
        if (labPadChu()) for (const b of balls) if (!b.stuck) chuAdd(b, chuFill(b) * dt);
        for (const l of chuLinks) {
            l.t -= dt;
            if (l.t > 0) continue;
            const o = l.to;
            // gone already, or a new wall since it was aimed
            if (phase !== 'play' || !o.alive || !bricks.includes(o)) continue;
            const x = o.x + bw / 2, y = o.y + bh / 2;
            chuBoltAdd(l.x, l.y, x, y);
            chuSparks(x, y, 6);
            hitBrick(o, x, y);
        }
        chuLinks = chuLinks.filter(l => l.t > 0);
    }

    // one more discharge this second? (and if so, it is counted)
    function chuMay() {
        chuSpent = chuSpent.filter(t => chuNow - t < 1);
        if (chuSpent.length >= Math.min(CHU_RATE, CHU_RATE_MAX)) return false;
        chuSpent.push(chuNow);
        return true;
    }
    function chuRoll(ball) {
        if (!labPadChu() || !ball || Math.random() >= chuOdds(chuCharge(ball)) || !chuMay()) return 0;
        const c = chuCharge(ball);
        ball.chg = CHU_KEEP;
        return c;
    }

    const chuZappable = o => o.alive && !o.lab && 'YGORSA'.includes(o.kind);
    // the bricks a discharge at `src` jumps to: the `n` nearest within reach
    function chuNear(src, n) {
        const far = o => Math.hypot((src.x - o.x) / (bw + GAP), (src.y - o.y) / (bh + GAP));
        return bricks.filter(o => o !== src && chuZappable(o))
            .map(o => ({ o, d: far(o) + Math.random() * 0.1 }))        // ties go either way
            .filter(c => c.d <= CHU_REACH)
            .sort((a, b) => a.d - b.d)
            .slice(0, n).map(c => c.o);
    }

    // hitBrick asks this of every brick a head touches that is not a boss's
    function labPadStruck(ball, b) {
        if (b.kind === 'Z') return;
        const c = chuRoll(ball);
        if (!c) return;
        const x = b.x + bw / 2, y = b.y + bh / 2;
        chuBoltAdd(ball.x, ball.y, x, y);
        chuBurst(x, y);
        chuNear(b, Math.round(CHU_LO + (CHU_HI - CHU_LO) * c)).forEach((to, i) => chuLinks.push(
            { t: (i + 1) * CHU_HOP, to, x, y }));
    }
    // ...and a wound on a boss asks this
    function chuBossZap(cx, cy) {
        const ball = labHitBy;
        if (!chuRoll(ball) || cx === undefined) return false;
        chuBoltAdd(ball.x, ball.y, cx, cy);
        for (let k = 0; k < 3; k++) {
            const a = Math.random() * Math.PI * 2;
            chuBoltAdd(cx, cy, cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
        }
        chuBurst(cx, cy);
        return true;
    }

    // MAGMA's burst in his yellow: a glowing ring thrown out, and a spray
    function chuBurst(x, y) {
        magmaBlasts.push({ x, y, t: 0, r: (bw + GAP) * CHU_BURST, ink: CHU_INK, glow: CHU_INK });
        chuSparks(x, y, 30);
    }
    function chuSparks(x, y, count) {
        for (let n = 0; n < (count || 14); n++) {
            const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 140;
            padBit(x, y, CHU_INK, 0.3 + Math.random() * 0.3, Math.cos(a) * v, Math.sin(a) * v, 120,
                   1.5 + Math.random() * 1.5, 0.9, 'glow');
        }
    }

    function chuBoltAdd(x1, y1, x2, y2) { chuBolts.push({ x1, y1, x2, y2, t: 0, seed: Math.random() * 1000 }); }

    // a bolt is a string of his heads, flat yellow and drawn long, along a
    // jagged line; the same seed gives the same line, so it holds still
    const chuHash = n => { const h = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return h - Math.floor(h); };
    function chuString(x1, y1, x2, y2, seed, wide, jag, alpha) {
        const sp = headSprite2('flat', CHU_INK), core = headSprite2('flat', CHU_CORE);
        if (!sp || !core) return;
        const len = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.max(2, Math.round(len / 16));
        const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
        let ax = x1, ay = y1;
        for (let i = 1; i <= n; i++) {
            const k = i === n ? 0 : (chuHash(seed + i * 7.31) - 0.5) * 2 * jag;
            const bx = x1 + (x2 - x1) * i / n + nx * k, by = y1 + (y2 - y1) * i / n + ny * k;
            const seg = Math.hypot(bx - ax, by - ay) * 1.3;
            ctx.save();
            ctx.translate((ax + bx) / 2, (ay + by) / 2);
            ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2);
            ctx.globalAlpha = alpha;
            ctx.drawImage(sp, -wide / 2, -seg / 2, wide, seg);
            ctx.drawImage(core, -wide / 5, -seg * 0.45, wide / 2.5, seg * 0.9);
            ctx.restore();
            ax = bx; ay = by;
        }
    }
    // the bolts, over the field
    function labPadBolts() {
        for (const z of chuBolts) {
            const fade = 1 - z.t / CHU_BOLT;
            chuString(z.x1, z.y1, z.x2, z.y2, z.seed, 4 + 4 * fade, CHU_JAG, Math.min(1, fade * 1.5));
        }
        ctx.globalAlpha = 1;
    }
    // A charged head: yellow coming up through it, a glow round it, and little
    // bolts off it, more and longer the fuller it is. Steady light, and the
    // bolts only move CHU_CRACKLE times a second.
    function chuBall(b, rx) {
        const c = labPadChu() ? chuCharge(b) : 0;
        if (c < 0.05) return;
        const ry = rx * (BALL_RY / BALL_RX);
        const sp = headSprite2('flat', CHU_INK);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.45 * c * c;
        ctx.drawImage(padGlow(CHU_INK), b.x - ry * 2, b.y - ry * 2, ry * 4, ry * 4);
        ctx.globalCompositeOperation = 'source-over';
        if (sp) {
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            ctx.globalAlpha = 0.4 * c;
            ctx.drawImage(sp, -rx, -ry, rx * 2, ry * 2);
        }
        ctx.restore();
        const n = Math.floor(c * 4), tick = Math.floor(clock * CHU_CRACKLE);
        for (let i = 0; i < n; i++) {
            const seed = tick * 17.3 + i * 101.7, a = (i + chuHash(seed)) / n * Math.PI * 2;
            const r0 = ry * 0.9, r1 = ry * (1.25 + 0.55 * c * chuHash(seed + 3));
            chuString(b.x + Math.cos(a) * r0, b.y + Math.sin(a) * r0,
                      b.x + Math.cos(a + 0.45) * r1, b.y + Math.sin(a + 0.45) * r1, seed, 2.5, 5, 0.9);
        }
        ctx.globalAlpha = 1;
    }

    // ---- CRYSTALLINE's ice -----------------------------------------------------------------
    // A head CRYSTALLINE has marked that strikes a silver or gold and leaves it
    // standing leaves it icy. The next head to strike an icy brick, whoever
    // sent it, goes off it at MAX_SPEED for ICE_SECS, turned a little the way
    // it is spinning -- and the ice is spent, unless that head is CRYSTALLINE's
    // too and the brick still stands.
    // Any strike on an icy brick shatters its ice (SHATTERED), a LASER bolt's
    // too; only a head is sent off by it.
    function labBrickStruck(b) {
        const ball = labHitBy;
        if (b.icy && !ball) { b.icy = false; if (round) round.shattered++; }
        if (!ball) return;
        if (b.icy) {
            b.icy = false;
            if (round) round.shattered++;
            const a = ICE_TURN * Math.max(-1, Math.min(1, ball.spin / SPIN_MAX));
            const c = Math.cos(a), sn = Math.sin(a);
            [ball.vx, ball.vy] = [ball.vx * c - ball.vy * sn, ball.vx * sn + ball.vy * c];
            ball.ice = { t: 0 };
            for (let n = 0; n < 12; n++) {
                padBit(b.x + Math.random() * bw, b.y + Math.random() * bh, Math.random() < 0.5 ? CRYST_RIM : CRYST_INK,
                       0.6 + Math.random() * 0.4, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 60,
                       2 + Math.random() * 2, 0.9, 'flake');
            }
        }
    }
    // ...and one that it did not break
    function labBrickHeld(b) {
        const ball = labHitBy;
        if (ball && ball.mark && ball.mark.key === 'crystalline' && b.hp >= 1 && !b.lab) b.icy = true;
    }
    function padIceStep(dt) {
        if (!balls) return;
        for (const b of balls) {
            const ic = b.ice;
            if (!ic) continue;
            ic.t += dt;
            const full = MAX_SPEED / Math.max(1, effSpeed());
            const up = Math.min(1, ic.t / ICE_RAMP), down = Math.max(0, (ic.t - ICE_SECS) / (ICE_RAMP * 2));
            b.boost = 1 + (Math.max(1, full) - 1) * up * (1 - Math.min(1, down));
            if (down >= 1) { b.ice = null; b.boost = 1; }
            else if (Math.random() < dt * 40) padBit(b.x, b.y, CRYST_RIM, 0.5, 0, 0, 0, 2, 0.8, 'flake');
        }
    }

    // a burning or icy brick's tint, over it where drawBrick has it
    function labPadBurn(b) {
        if (b.icy) {
            const sp = shapeSprite('iceCrystal', CRYST_INK, bw, bh, true);
            if (sp) {
                ctx.globalAlpha = 0.45 + 0.08 * Math.sin(clock * 2 + b.x);
                ctx.drawImage(sp, -bw / 2, -bh / 2, bw, bh);
                ctx.globalAlpha = 1;
            }
        }
        const f = b.burn;
        if (!f) return;
        const sp = shapeSprite('burnMagma', MAGMA_INK, bw, bh, true);
        if (!sp) return;
        ctx.globalAlpha = 0.5 + 0.35 * Math.max(0, 1 - f.t / PAD_MARK) + 0.12 * Math.sin(clock * 9 + b.x);
        ctx.drawImage(sp, -bw / 2, -bh / 2, bw, bh);
        ctx.globalAlpha = 1;
    }

    // somewhere along one of him, picked at random
    function padSomewhere(spread) {
        const all = segs();
        const sg = all[(Math.random() * all.length) | 0];
        return { sg, x: sg.cx + (Math.random() - 0.5) * sg.w * spread };
    }

    // a level sprite laid over one of him, the way the sluggish tint is
    function padLay(sg, o, sprite, alpha) {
        if (!sprite) return;
        const tw = sg.w, th = tw / SHAPE_ASPECT;
        ctx.save();
        ctx.translate(sg.cx, padY() + o * JIG_PADDLE);
        ctx.rotate(segWig(sg.i) + paddle.dip[sg.i]);
        ctx.globalAlpha = padK * (alpha);
        ctx.drawImage(sprite, -tw / 2, -th / 2, tw, th);
        ctx.globalAlpha = padK;
        ctx.restore();
    }

    const padTint = (key, ink) => shapeSprite(key, ink, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, false);
    const padFlat = (key, ink) => shapeSprite(key, ink, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, true);

    // his outline, in one color, a little proud of him all round
    function padRim(key, ink, grow, alpha) {
        const sp = padFlat(key, ink);
        if (!sp) return;
        for (const sg of segs()) {
            const o = paddle.jt[sg.i] > 0 ? wobble(paddle.jt[sg.i]) : 0;
            const tw = sg.w + grow * 2, th = tw / SHAPE_ASPECT;
            ctx.save();
            ctx.translate(sg.cx, padY() + o * JIG_PADDLE);
            ctx.rotate(segWig(sg.i) + paddle.dip[sg.i]);
            ctx.globalAlpha = padK * (alpha);
            ctx.drawImage(sp, -tw / 2, -th / 2, tw, th);
            ctx.globalAlpha = padK;
            ctx.restore();
        }
    }

    // one of them at any size: his look without his behavior. `locked` draws
    // him as the stone he is until you have earned him, and `fade` is for the
    // one nosing in off the wall in the hub, which has not arrived yet.
    function labPadIcon(key, x, y, w, locked, fade) {
        const p = LAB_PAD[key];
        if (!p) return;
        const a0 = fade === undefined ? 1 : fade;
        const lay = (sprite, a, dx, ww, dy) => {
            if (!sprite) return;
            const hh = ww / SHAPE_ASPECT;
            ctx.globalAlpha = a * a0;
            ctx.drawImage(sprite, x + dx - ww / 2, y + (dy || 0) - hh / 2, ww, hh);
            ctx.globalAlpha = 1;
        };
        // the game's own colors are asked for here rather than held on the
        // variant: these files are injected at the top of the closure, where
        // every const of the game's is still in its dead zone
        const rim = p.stone ? STONE_RIM : p.rim;
        const parts = p.twin ? [[-w * 0.28, w * 0.55], [w * 0.28, w * 0.55]] : [[0, w]];
        for (const [dx, ww] of parts) {
            if (locked) {
                lay(shapeSprite('padStone', STONE, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, 'statue'), 0.8, dx, ww);
                continue;
            }
            // what sits behind him in play, where it holds still: MAGMA's glow,
            // BLUR's quills. What moves with him (trails, sparks, flakes) does not
            if (p.iconUnder) p.iconUnder(x + dx, y, ww, a0);
            if (rim) lay(padFlat('padRimI' + rim, rim), 0.5, dx, ww * 1.06);
            if (p.prints) {
                // out of register by as much of him as they are in play
                const slip = MULTI_SLIP * ww / PADDLE_W;
                ctx.globalCompositeOperation = 'lighter';
                for (const [ink, ux, uy] of p.prints) lay(padFlat('padPrint' + ink, ink), MULTI_PRINT, dx + ux * slip, ww, uy * slip);
                ctx.globalCompositeOperation = 'source-over';
            }
            if (p.stone) lay(shapeSprite('padStone', STONE, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, 'statue'), 1, dx, ww);
            else {
                lay(shapeSprite('padIcon', null, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, false), 1, dx, ww);
                // a dress that cannot be made yet (or at all) leaves his plain tint
                const dress = p.dress && p.dress();
                if (dress) lay(dress, p.dressA, dx, ww);
                else if (p.ink && !p.prints) lay(padTint('padTint' + p.ink, p.ink), 0.8, dx, ww);
                if (p.iconOver) p.iconOver(x + dx, y, ww, a0);
            }
        }
    }

    // ---- the variants -------------------------------------------------------------
    // MODERN: what you start with. The first game's paddle with a coat of polish
    // -- a pale rim, a gloss along his top and a glint now and then -- and not
    // one number changed, so everything the other variants trade against is
    // still him. The key stays 'standard' so progress already saved still has
    // him in it.
    LAB_PAD.standard = {
        name: 'MODERN',
        rim: V2_RIM,
        blurb: 'starting paddle',
        lore: 'Reborn and freshly polished.',
        under() { padRim('padRimV', V2_RIM, 2, 0.45); },
        skin(sg, o) {
            ctx.save();
            ctx.translate(sg.cx, padY() + o * JIG_PADDLE);
            ctx.rotate(segWig(sg.i) + paddle.dip[sg.i]);
            padPolish(sg.w, padK);
            ctx.restore();
        },
        // the same polish on the icon, which has no skin pass of its own
        iconOver(x, y, w, a) {
            ctx.save();
            ctx.translate(x, y);
            padPolish(w, a);
            ctx.restore();
        }
    };
    // MODERN's gloss and glint, centered on the origin at width tw and at `k`
    // of full strength
    function padPolish(tw, k) {
        const sp = padFlat('padGloss', '#ffffff');
        if (!sp) return;
        const gl = padGloss(sp), th = tw / SHAPE_ASPECT;
        ctx.save();
        ctx.globalAlpha = k * V2_GLOSS;
        ctx.drawImage(gl, -tw / 2, -th / 2, tw, th);
        // the glint: a narrow band crossing him, then nothing until the next
        const t = (clock % V2_GLINT) / V2_SWEEP;
        if (t < 1) {
            ctx.beginPath();
            ctx.rect(-tw / 2 + (t * 1.2 - 0.1) * tw, -th, tw * 0.08, th * 2);
            ctx.clip();
            ctx.globalAlpha = k * 0.3;
            ctx.drawImage(sp, -tw / 2, -th / 2, tw, th);
        }
        ctx.restore();
    }
    // in hand from the first frame: nothing picks a paddle until a gate does,
    // and he has a look of his own to show before then
    labP = LAB_PAD.standard;

    // His outline in white, fading out down him, baked once: a hard-edged
    // band of light reads as a seam across his legs, not as a shine.
    let padGlossBake = null;
    function padGloss(sp) {
        if (padGlossBake || !sp) return padGlossBake;
        const c = document.createElement('canvas');
        c.width = sp.width; c.height = sp.height;
        const g = c.getContext('2d');
        g.drawImage(sp, 0, 0);
        g.globalCompositeOperation = 'destination-in';
        const fade = g.createLinearGradient(0, 0, 0, c.height);
        fade.addColorStop(0, 'rgba(0,0,0,1)');
        fade.addColorStop(0.6, 'rgba(0,0,0,0)');
        g.fillStyle = fade;
        g.fillRect(0, 0, c.width, c.height);
        return (padGlossBake = c);
    }

    // CLASSIC: the first game's paddle, bare. Nothing but the photograph and
    // nothing changed about how he plays -- he is MODERN without the polish,
    // there to be carried for old times' sake. The first level you win gives him.
    LAB_PAD.classic = { name: 'CLASSIC', blurb: 'the original · plays the same as MODERN',
                        lore: 'Brandon' };

    // GILDED: gold leaf over the photograph, with a sweep of light crossing him
    // every few seconds. Shorter than standard, and everything he catches
    // lasts him longer.
    LAB_PAD.gilded = {
        name: 'GILDED',
        ink: GILDED_INK, rim: GILDED_RIM, tint: [GILDED_INK, 0.8],
        blurb: '15% shorter · power-ups last 60% longer',
        lore: 'Leafed in the gold of the harvest {odin} blessed when he walked these fields.',
        len: () => GILDED_LEN,
        caps: () => GILDED_CAPS,
        under() { padRim('padRimG', GILDED_RIM, 3, 0.5); },
        skin(sg, o) {
            padLay(sg, o, padTint('padGilded', GILDED_INK), this.tint[1]);
            ctx.save();
            ctx.translate(sg.cx, padY() + o * JIG_PADDLE);
            ctx.rotate(segWig(sg.i) + paddle.dip[sg.i]);
            padShine(sg.w, padK);
            ctx.restore();
        },
        iconOver(x, y, w, a) {
            ctx.save();
            ctx.translate(x, y);
            padShine(w, a);
            ctx.restore();
        }
    };
    // GILDED's band of light crossing him, centered on the origin at width tw
    function padShine(tw, k) {
        const sp = padFlat('padShine', '#fff6d8');
        if (!sp) return;
        const th = tw / SHAPE_ASPECT, t = (clock % GILDED_SHINE) / GILDED_SHINE;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-tw / 2 + (t * 1.3 - 0.15) * tw, -th, tw * 0.15, th * 2);
        ctx.clip();
        ctx.globalAlpha = k * 0.34;
        ctx.drawImage(sp, -tw / 2, -th / 2, tw, th);
        ctx.restore();
    }

    // JOHN STONE: carved, rimmed in pale stone, and shedding dust when struck.
    // Longer than standard and he leans further after a head going past, but
    // stone hardly grips: flat returns, and next to no spin, which is money.
    // What he scores with instead is weight: his heads hit silver and gold
    // STAT_HEAVY times at once (JOHN STONE's weight, above).
    LAB_PAD.statue = {
        name: 'JOHN STONE',
        stone: true,
        blurb: '20% longer, leans 30% further · -65% spin, 35% flatter ends · 2x damage to silver & gold',
        lore: 'Carved larger than life from the ruins\' own stone. Imbued with the power of his likeness.',
        len: () => STAT_LEN,
        angle: () => STAT_ANGLE,
        edge: () => STAT_SPIN,
        swipe: () => STAT_SPIN,
        dip: () => STAT_DIP,
        heavy: () => STAT_HEAVY,
        under() { padRim('padRimS', STONE_RIM, 3, 0.9); },
        skin(sg, o) {
            padLay(sg, o, shapeSprite('padStone', STONE, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, 'statue'), 1);
        },
        step() {
            for (const sg of segs()) {
                if (paddle.jt[sg.i] < 0.8) continue;
                padBit(sg.cx + (Math.random() - 0.5) * sg.w, padY() + padH() / 2,
                       STONE_RIM, 0.7 + Math.random() * 0.4, (Math.random() - 0.5) * 60, -20 - Math.random() * 40);
            }
        }
    };

    // CRYSTALLINE: cold and bright, throwing sparks as he travels. Spin goes on him
    // far more easily, both off his ends and off his own travel -- and spin is
    // the multiplier -- but his flat middle is narrow, so most of him is the
    // curve of his own outline and a return is less of a sure thing.
    // each flake: where across him (his widths from his middle), its phase in
    // the loop, half-width in px at PADDLE_W, loops per second, rim colored or
    // ink, big or a speck. Big ones are slower, as in play.
    const CRYST_ICON_FALL = 1.3;      // his heights a flake drifts before it starts over
    const CRYST_ICON_FLAKES = [
        [-0.30, 0.00, 11, 0.16, true, true], [0.26, 0.45, 9, 0.18, false, true],
        [0.02, 0.20, 3, 0.35, true, false], [-0.12, 0.70, 2.5, 0.40, false, false],
        [0.40, 0.55, 3, 0.33, false, false], [-0.42, 0.85, 2.5, 0.38, true, false]
    ];
    LAB_PAD.crystalline = {
        name: 'CRYSTALLINE',
        ink: CRYST_INK, rim: CRYST_RIM, tint: [CRYST_INK, 0.82],
        blurb: '5% shorter, 40% smaller sweet spot · +50% end spin, +120% moving spin · ices what it cannot break',
        lore: 'Cut from the ice that sealed the city when {odin} vanished. Forever cold to the touch.',
        len: () => CRYST_LEN,
        edge: () => CRYST_EDGE,
        swipe: () => CRYST_SWIPE,
        deck: () => CRYST_DECK,
        under() { padRim('padRimF', CRYST_RIM, 2.5, 0.55); },
        skin(sg, o) { padLay(sg, o, padTint('padCrystal', CRYST_INK), this.tint[1]); },
        // the icon has no simulation, so each flake is a loop worked out from the
        // clock: it starts at his edge, drifts down CRYST_ICON_FALL of his height
        // while it sways and turns, fading in and out, then starts over
        iconOver(x, y, w, a) {
            const u = w / PADDLE_W, th = w / SHAPE_ASPECT;
            const big = padFlakeSprite(CRYST_RIM);
            for (const [fx, ph, s, rate, rim, bigOne] of CRYST_ICON_FLAKES) {
                const t = (clock * rate + ph) % 1;
                const env = Math.min(1, t / 0.2, (1 - t) / 0.3);
                const half = s * u;
                ctx.save();
                ctx.translate(x + fx * w + Math.sin(clock * 1.3 + ph * 6.28) * 0.04 * w,
                              y + (0.35 + t * CRYST_ICON_FALL) * th);
                ctx.rotate(clock * (bigOne ? 0.6 : 1.5) + ph * 6.28);
                ctx.globalAlpha = a * env * (bigOne ? 0.8 : 0.7);
                if (bigOne && big) {
                    ctx.drawImage(big, -half, -half * big.height / big.width, half * 2, half * 2 * big.height / big.width);
                } else {
                    // a six-armed speck, as a small flake is drawn in play
                    ctx.strokeStyle = rim ? CRYST_RIM : CRYST_INK;
                    ctx.lineWidth = Math.max(0.8, 1.2 * u);
                    ctx.beginPath();
                    for (let k = 0; k < 3; k++) {
                        const ang = k * Math.PI / 3, dx = Math.cos(ang) * half, dy = Math.sin(ang) * half;
                        ctx.moveTo(-dx, -dy);
                        ctx.lineTo(dx, dy);
                    }
                    ctx.stroke();
                }
                ctx.restore();
            }
        },
        mark: 'crystalline',
        shedRate: 21,
        // one of his flakes, off a head he has hit
        shed(x, y, k) {
            padBit(x, y, Math.random() < 0.5 ? CRYST_RIM : CRYST_INK, 0.9 + Math.random() * 0.6,
                   (Math.random() - 0.5) * 16, 8 + Math.random() * 12, 8, 1.8 + Math.random() * 1.8,
                   0.85 * k + 0.15, 'flake', 16);
        },
        step(dt) {
            // flakes coming off him all the time, drifting down and wandering
            // as they go, the big ones slower and longer, so there is time to
            // see what they are made of...
            if (Math.random() < dt * CRYST_FLAKES) {
                const p = padSomewhere(0.95), big = Math.random() < CRYST_BIG;
                padBit(p.x, padY() + (Math.random() - 0.5) * padH() * 0.6,
                       Math.random() < 0.5 ? CRYST_RIM : CRYST_INK, (big ? 2.2 : 1.4) + Math.random() * 1.2,
                       (Math.random() - 0.5) * 14, (big ? 4 : 6) + Math.random() * (big ? 8 : 14), big ? 4 : 8,
                       big ? 9 + Math.random() * 4 : 2 + Math.random() * 2.2, 0.85,
                       big ? 'bigflake' : 'flake', 18 + Math.random() * 16);
            }
            // ...and a spray of ice behind him when he travels
            const fast = Math.min(1, Math.abs(paddle.vx) / 500);
            for (let n = 0; n < 2; n++) {
                if (Math.random() > fast * 0.56) continue;
                const p = padSomewhere(1);
                padBit(p.x, padY() + (Math.random() - 0.5) * padH(),
                       CRYST_RIM, 0.5 + Math.random() * 0.4, -paddle.vx * 0.12 + (Math.random() - 0.5) * 40,
                       -30 - Math.random() * 40, 40, 1.5 + Math.random() * 2);
            }
        }
    };

    // MAGMA: lit from underneath, throwing sparks that rise. Much shorter than
    // standard, but a head off him carries his fire into the wall, and now
    // and then a brick it breaks goes up and the fire runs on from there
    // (MAGMA's wildfire, above) -- or, on a boss, the wound counts double
    // (MAGMA's crit).
    // each icon spark: where across him (his widths from his middle), its phase
    // in the loop, life in seconds, starting speed up (px/s at PADDLE_W), size,
    // rim colored or ink, and how far it weaves. MAGMA_ICON_LIFT is the
    // acceleration up, the -30 gravity the sparks have in play.
    const MAGMA_ICON_LIFT = 30;
    const MAGMA_ICON_SPARKS = [
        [-0.38, 0.00, 1.3, 55, 3.2, false, 18], [-0.22, 0.35, 1.0, 80, 2.4, true, 24],
        [-0.08, 0.65, 1.5, 50, 3.6, false, 20], [0.06, 0.15, 1.1, 95, 2.2, true, 26],
        [0.20, 0.80, 1.4, 60, 3.0, false, 16], [0.34, 0.50, 1.2, 75, 2.6, true, 22],
        [0.42, 0.25, 1.6, 45, 3.4, false, 20], [-0.30, 0.90, 0.9, 100, 2.0, true, 28]
    ];
    // the light round him, for a paddle `w` wide centered on (x, y)
    function padMagmaGlow(x, y, w, k) {
        const r = w * 0.95;
        const g = ctx.createRadialGradient(x, y, 8, x, y, r);
        g.addColorStop(0, MAGMA_INK);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        // a steady light with a slow breath in it: nothing here flashes
        ctx.globalAlpha = k * (MAGMA_GLOW * (0.85 + 0.15 * Math.sin(clock * 1.7)));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    LAB_PAD.magma = {
        name: 'MAGMA',
        ink: MAGMA_INK, rim: MAGMA_RIM, tint: [MAGMA_INK, 0.72],
        blurb: '25% shorter · 30% of breaks ignite neighbors · 15% chance of 2x boss damage',
        lore: 'Forged in the fire of {surtr}\'s footsteps, he still remembers his name.',
        len: () => MAGMA_LEN,
        under() {
            // round the middle of however many of him there are, so it follows
            // the takeover's climb as well as paddle.x
            const all = segs();
            padMagmaGlow((all[0].cx + all[all.length - 1].cx) / 2, padY(), padW(), padK);
            padRim('padRimE', MAGMA_RIM, 2.5, 0.5);
        },
        iconUnder(x, y, w, a) { padMagmaGlow(x, y, w, a); },
        // sparks lifting off him, as in play but each one a loop worked out from
        // the clock: it rises from just above his middle, speeding up by
        // MAGMA_ICON_LIFT as it goes, weaving, and fades out over its life
        iconOver(x, y, w, a) {
            const u = w / PADDLE_W, th = w / SHAPE_ASPECT;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const [fx, ph, life, v0, s, rim, sway] of MAGMA_ICON_SPARKS) {
                const t = (clock / life + ph) % 1, age = t * life;
                const rise = (v0 * age + 0.5 * MAGMA_ICON_LIFT * age * age) * u;
                const sx = x + fx * w + Math.sin(clock * 3 + ph * 6.28) * sway * u * 0.3;
                const sy = y - 0.25 * th - rise, half = s * u;
                const ink = rim ? MAGMA_RIM : MAGMA_INK, fade = a * Math.min(1, t / 0.1) * (1 - t) * 0.95;
                ctx.globalAlpha = fade * 0.55;
                ctx.drawImage(padGlow(ink), sx - half * 2.4, sy - half * 2.4, half * 4.8, half * 4.8);
                ctx.globalAlpha = fade;
                ctx.fillStyle = '#fff1d6';
                ctx.fillRect(sx - half / 4, sy - half / 4, half / 2, half / 2);
            }
            ctx.restore();
        },
        skin(sg, o) { padLay(sg, o, padTint('padMagma', MAGMA_INK), this.tint[1]); },
        mark: 'magma',
        shedRate: 20,
        // one of his sparks, off a head he has hit
        shed(x, y, k) {
            padBit(x, y, Math.random() < 0.4 ? MAGMA_RIM : MAGMA_INK, 0.5 + Math.random() * 0.5,
                   (Math.random() - 0.5) * 30, -30 - Math.random() * 40, -20, 1.8 + Math.random() * 2,
                   0.95 * k + 0.05, 'glow', 20);
        },
        step(dt) {
            // sparks lifting off him with light round them, weaving as they
            // climb, and left behind when he moves
            let n = MAGMA_SPARKS * dt;
            while (n > 0) {
                if (Math.random() < n) {
                    const p = padSomewhere(0.9);
                    padBit(p.x, padY() - padH() * (0.1 + Math.random() * 0.3),
                           Math.random() < 0.4 ? MAGMA_RIM : MAGMA_INK, 0.8 + Math.random() * 0.9,
                           (Math.random() - 0.5) * 30 - paddle.vx * 0.08, -40 - Math.random() * 70, -30,
                           2 + Math.random() * 2.5, 0.95, 'glow', 20 + Math.random() * 30);
                }
                n -= 1;
            }
            // a thin smoke of his heads, drifting up slower and greyer,
            // turning over as it goes
            if (Math.random() < dt * MAGMA_ASH) {
                const p = padSomewhere(0.8);
                padBit(p.x, padY() - padH() * 0.2, '#8a7f76', 1.8 + Math.random(),
                       (Math.random() - 0.5) * 20, -18 - Math.random() * 20, -4, MAGMA_ASH_S * (0.8 + 0.4 * Math.random()), MAGMA_ASH_A, 'head');
            }
        }
    };

    // TWINS: two of him, always, in DOUBLE's own color, each one shorter
    // than standard. Wider reach than anybody and a hole down the middle of
    // it -- and DOUBLE, when it drops, makes four of him, smaller again.
    LAB_PAD.pair = {
        name: 'TWINS',
        ink: PAIR_INK, twin: true, tint: [PAIR_INK, 0.62],
        blurb: 'two of him, each 38% shorter · a hole down the middle',
        lore: 'Soldiers. Brandons. How much longer?',
        len: () => PAIR_LEN,
        split: () => true,
        quad: () => PAIR_QUAD,
        under() {
            // an echo of where each of them was, so the hole is easy to read
            const sp = padFlat('padPairGhost', PAIR_INK);
            if (!sp) return;
            for (const sg of segs()) {
                for (const e of TRAIL) {
                    const tx = trailAt(e.back);
                    if (tx === null) continue;
                    const dx = tx - paddle.x;
                    if (Math.abs(dx) < 1.5) continue;
                    const tw = sg.w, th = tw / SHAPE_ASPECT;
                    ctx.save();
                    ctx.translate(sg.cx + dx, padY());
                    ctx.rotate(segWig(sg.i) + paddle.dip[sg.i]);
                    ctx.globalAlpha = padK * (e.a);
                    ctx.drawImage(sp, -tw / 2, -th / 2, tw, th);
                    ctx.globalAlpha = padK;
                    ctx.restore();
                }
            }
        },
        skin(sg, o) { padLay(sg, o, padTint('padPair', PAIR_INK), this.tint[1]); }
    };

    // ---- the ones bosses buy --------------------------------------------------------
    // These three, and BLUR below, come with bosses beaten, counted over
    // every run (MENU_SLAIN_PADS in menu.js), or each with a flawless win of
    // a stage (MENU_FLAWLESS_PADS). These three lean on the
    // capsules: MULTI and PRINCE get PAD_FAVOUR of capsules as their own
    // before the usual roll (the falling capsule in engine.js), and CHELL has
    // PORTAL on all the time (ptOn in powers.js). MULTI pays for his in
    // length; PRINCE and CHELL play as MODERN does.

    // Him in two colors, cut where the photograph is: his shirt and head
    // run from PAD_BELT to his right end and take `top`, his jeans take
    // `legs`, and `boots` puts his boots, left of PAD_BOOTS, back in `top`.
    const PAD_BELT  = [0.5, 0.6];     // across him, where his jeans give way to his shirt
    const PAD_BOOTS = [0.1, 0.17];    // ...and where his boots give way to his jeans
    const padDresses = new Map();
    function padDress(key, top, legs, boots) {
        if (padDresses.has(key)) return padDresses.get(key);
        const a = padTint(key + 'Top', top), b = padTint(key + 'Legs', legs);
        if (!a || !b) return null;
        const c = document.createElement('canvas');
        c.width = a.width; c.height = a.height;
        const g = c.getContext('2d');
        g.drawImage(b, 0, 0);
        g.globalCompositeOperation = 'destination-in';
        const cut = g.createLinearGradient(0, 0, c.width, 0);
        cut.addColorStop(0, boots ? 'rgba(0,0,0,0)' : '#000');
        if (boots) { cut.addColorStop(PAD_BOOTS[0], 'rgba(0,0,0,0)'); cut.addColorStop(PAD_BOOTS[1], '#000'); }
        cut.addColorStop(PAD_BELT[0], '#000');
        cut.addColorStop(PAD_BELT[1], 'rgba(0,0,0,0)');
        g.fillStyle = cut;
        g.fillRect(0, 0, c.width, c.height);
        g.globalCompositeOperation = 'destination-over';
        g.drawImage(a, 0, 0);
        padDresses.set(key, c);
        return c;
    }

    // MULTI: his photograph as it is, over two more prints of him out of
    // register, gold up and left and blue down and right, so there is more
    // than one of him without anything washed over him (a gold wash read as
    // GILDED). `ink` is only for his card.
    LAB_PAD.multi = {
        name: 'MULTI',
        ink: MULTI_INK,
        prints: [[MULTI_INK, -1, -0.5], [MULTI_BLUE, 1, 0.5]],     // color, and which way it slips
        favour: 'M',
        len: () => MULTI_LEN,
        blurb: '30% shorter · 50% of power-ups are MULTI',
        lore: 'Countless soldiers. Countless Brandons. Forever.',
        under() {
            ctx.globalCompositeOperation = 'lighter';
            for (const [ink, ux, uy] of this.prints) {
                const sp = padFlat('padPrint' + ink, ink);
                if (!sp) continue;
                for (const sg of segs()) {
                    const o = paddle.jt[sg.i] > 0 ? wobble(paddle.jt[sg.i]) : 0;
                    const tw = sg.w, th = tw / SHAPE_ASPECT;
                    ctx.save();
                    ctx.translate(sg.cx + ux * MULTI_SLIP, padY() + o * JIG_PADDLE + uy * MULTI_SLIP);
                    ctx.rotate(segWig(sg.i) + paddle.dip[sg.i]);
                    ctx.globalAlpha = padK * MULTI_PRINT;
                    ctx.drawImage(sp, -tw / 2, -th / 2, tw, th);
                    ctx.restore();
                }
            }
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = padK;
        }
    };

    // PRINCE: green over purple, and nothing more.
    LAB_PAD.prince = {
        name: 'PRINCE',
        ink: PRINCE_TOP, rim: PRINCE_RIM, tint: [PRINCE_TOP],
        favour: 'K',
        dress: () => padDress('padPrince', PRINCE_TOP, PRINCE_LEGS, false),
        dressA: 0.85,
        blurb: '50% of power-ups are KATAMARI, where they can be',
        lore: 'The smallest Brandon there ever was, he rolls up whatever has been left lying around.',
        under() { padRim('padRimP', PRINCE_RIM, 2.5, 0.5); },
        skin(sg, o) { padLay(sg, o, this.dress(), this.dressA); }
    };

    // CHELL: white over orange, with white boots, and PORTAL's edges lit
    // for as long as he is in hand, outside the town.
    LAB_PAD.chell = {
        name: 'CHELL',
        ink: CHELL_LEGS, rim: CHELL_RIM, tint: [CHELL_TOP],
        portal: true,
        dress: () => padDress('padChell', CHELL_TOP, CHELL_LEGS, true),
        dressA: 0.8,
        blurb: 'PORTAL always on',
        lore: 'Never speaks.',
        under() { padRim('padRimC', CHELL_RIM, 2.5, 0.5); },
        skin(sg, o) { padLay(sg, o, this.dress(), this.dressA); }
    };

    // ---- SELF-LEVELING: standing up -----------------------------------------------
    // Left alone he slowly stands on end, head up; moving him lays him flat.
    // slU is how far up he is, 0 flat to 1 upright, and it turns into the same
    // paddle.dip everything that draws him already turns him by. He stands on
    // his feet: his middle rises as he turns (slLift), so his lowest point
    // stays where it is when he is flat. Only his own body is raised. padY()
    // is left alone, since bosses aim at it as the floor he walks on, so what
    // measures or draws HIM uses padCY().
    //
    // What moves him is real time (rdt), so under SUPERHOT, where the world
    // stops while he does, he still stands up. Outside play -- waiting to
    // serve, the town -- he lies flat, so a serve leaves a level top.
    let slU = 0, slA = 0;              // share upright, and the angle now
    let slFrom = 0, slD = 0;           // this frame's turn, spread over the substeps
    let slRate = 0, slRise = 0;        // ...as rad/s, and his middle's climb in px/s
    let slShove = 0;                   // px a head with a wall behind it has pushed him, this frame
    let slOwed = 0;                    // lying down earned by movement and not yet done

    const slLiftAt = a => a === 0 ? 0
        : padW() / 2 * Math.abs(Math.sin(a)) + bodyHalfH(padW()) * (Math.abs(Math.cos(a)) - 1);
    const slLift = () => slLiftAt(slA);
    const padCY = () => padY() - slLift();
    // how much nearer a wall his middle may go for being turned
    function slNarrow() {
        if (slA === 0) return 0;
        const hw = segW() / 2;
        return Math.max(0, hw - hw * Math.abs(Math.cos(slA)) - bodyHalfH(segW()) * Math.abs(Math.sin(slA)));
    }

    function padStandReset() { slU = slA = slFrom = slD = slRate = slRise = slShove = slOwed = 0; }

    function padStandTurn(rdt) {
        slShove = 0;
        if (!labPadSL()) { if (slU || slA) padStandReset(); return; }
        slFrom = slA;
        const down = rdt / Math.max(0.01, SL_DOWN);
        if (phase === 'play' && LAB.mini !== 'menu' && !ascendPose) {
            const v = Math.abs(paddle.vx);
            const up = rdt / Math.max(0.1, SL_RISE) * Math.max(0, 1 - v / Math.max(1, SL_STILL));
            const back = Math.max(0, v - SL_STILL) * rdt / Math.max(1, SL_TRAVEL);
            // a flick covers its ground in a frame or two, faster than he can
            // lie down, so what it earned is kept and paid out over the next few
            slOwed = Math.min(slU, slOwed + back);
            const lay = Math.min(slOwed, down);
            slOwed -= lay;
            slU = Math.max(0, Math.min(1, slU + (slOwed > 0 ? 0 : up) - lay));
        } else { slOwed = 0; slU = Math.max(0, slU - down); }
        const to = slU === 0 ? 0 : -slU * Math.PI / 2;      // negative: his right end, the head, up
        slD = to - slFrom;
        slRate = slD / Math.max(1e-4, rdt);
        slRise = (slLiftAt(to) - slLiftAt(slFrom)) / Math.max(1e-4, rdt);
        slA = to;
        for (const sg of segs()) paddle.dip[sg.i] = slA;
        // laid down against a wall, he is moved in off it, which is no swipe
        const x = padLimit(paddle.x);
        if (x !== paddle.x) paddle.x = paddle.prevX = x;
    }
    // how far his ends travel this frame, in px
    const padStandSweep = () => Math.abs(slD) * padW();
    function padStandAt(k) {
        if (!slD) return;
        slA = slFrom + slD * k;
        for (const sg of segs()) paddle.dip[sg.i] = slA;
    }

    // A head against him at any angle. The usual catch takes heads coming down
    // onto a top that is near enough level, and upright he is a wall. So the
    // head is pushed out of whichever part of his outline it is in, out the
    // side it was on when last clear of him (b.slSide), and then:
    //
    //   off his top face or an end, where that is turned up: a paddle hit, the
    //     same as any, aimed by where on him it landed and how he is turned
    //   off anything else: a plain bounce off the surface as it moves, which
    //     can leave it still falling
    //
    // It never sticks: it keeps at least a little speed up or down. And with a
    // wall behind it, HE gives way, so it is not squeezed into either.
    function padStandHit(b, s) {
        const rmax = Math.max(bRX(), bRY());
        const py = padCY();
        for (const sg of segs()) {
            const hw = sg.w / 2, a = paddle.dip[sg.i] || 0, ca = Math.cos(a), sa = Math.sin(a);
            const dx = b.x - sg.cx, dy = b.y - py;
            const lx = dx * ca + dy * sa, ly = dy * ca - dx * sa;
            if (Math.abs(lx) > hw + rmax || Math.abs(ly) > hw + rmax) continue;
            // the nearest of his outline to the head's middle, in his own frame,
            // d below zero when the middle is inside him. Inside is judged where
            // the middle is, never off a column beside it
            const here = bodyAt(lx, hw), inside = !!here && ly > here.top && ly < here.bot;
            let best = null;
            for (let x = lx - rmax; x <= lx + rmax; x += 1.5) {
                const e = bodyAt(x, hw);
                if (!e) continue;
                const y = inside ? (ly - e.top < e.bot - ly ? e.top : e.bot) : Math.max(e.top, Math.min(e.bot, ly));
                const d = Math.hypot(lx - x, ly - y);
                if (!best || d < Math.abs(best.d)) best = { x, y, d: inside ? -d : d };
            }
            const ex = Math.max(-hw + 1, Math.min(hw - 1, lx)), e0 = bodyAt(ex, hw);
            const side = e0 && ly < (e0.top + e0.bot) / 2 ? -1 : 1;
            if (!best || best.d >= rmax) { b.slSide = { i: sg.i, s: side }; continue; }
            const was = b.slSide && b.slSide.i === sg.i ? b.slSide.s : side;
            let nx, ny;
            if (e0 && Math.abs(lx) < hw - 1 && (best.d < 0 || side !== was)) {
                best = { x: ex, y: was < 0 ? e0.top : e0.bot, d: -1 };
                nx = 0; ny = was;
            } else if (best.d > 1e-3) { nx = (lx - best.x) / best.d; ny = (ly - best.y) / best.d; }
            else { nx = 0; ny = was; }
            const wx = nx * ca - ny * sa, wy = nx * sa + ny * ca;
            // how far the head reaches that way, turned as it is
            const cb = Math.cos(b.angle), sb = Math.sin(b.angle);
            const nu = wx * cb + wy * sb, nv = wy * cb - wx * sb;
            const r = Math.hypot(bRX() * nu, bRY() * nv);
            if (best.d >= r) { b.slSide = { i: sg.i, s: side }; continue; }
            const ox = best.x + nx * r, oy = best.y + ny * r;
            b.x = sg.cx + ox * ca - oy * sa;
            b.y = py + ox * sa + oy * ca;
            // pushed into a wall: the head stays inside it and he moves instead
            if (!powWrap(b)) {
                const rx = extX(b), x = Math.max(rx, Math.min(LW - rx, b.x));
                if (x !== b.x) { slShove += x - b.x; paddle.x += x - b.x; b.x = x; }
            }
            // the surface where it struck, moving with him, his turn and his rise
            const qx = best.x * ca - best.y * sa, qy = best.x * sa + best.y * ca;
            const ux = paddle.vx - slRate * qy, uy = slRate * qx - slRise;
            const dot = (b.vx - ux) * wx + (b.vy - uy) * wy;
            if (dot >= 0) return;                       // already leaving him
            const face = ny < -0.7;
            const fresh = !(b.slT && clock < b.slT);
            if (wy < -(face ? 0.35 : 0.5) && fresh) {
                const half = hw * Math.abs(ca) + bodyHalfH(sg.w) * Math.abs(sa);
                const off = Math.max(-1, Math.min(1, face ? lx / hw : (b.x - sg.cx) / half));
                const dipped = DIP_MAX > 0 ? Math.min(1, Math.abs(a) / DIP_MAX) : 0;
                aim(b, off * MAX_ANGLE * labPadAngle() * (face ? 1 - dipped : 1)
                       + (face ? a : 0) + segWig(sg.i));
                const kick = Math.max(-SPIN_KICK, Math.min(SPIN_KICK,
                                      off * SPIN_EDGE * labPadEdge() + paddle.vx * SPIN_SWIPE * labPadSwipe()));
                b.spin = Math.max(-SPIN_MAX, Math.min(SPIN_MAX, b.spin + kick / SPIN_INERTIA));
                if (kick) b.kickDir = Math.sign(kick);
                b.slT = clock + SL_REHIT;
                paddle.jt[sg.i] = 1;
                paddle.tilt[sg.i] = off;
                labPadHit(b);
                combo = 0;
                b.pierced.clear();
                b.boost = 1;
                if (++hits === 4 || hits === 12) bumpSpeed(1.12);
                return;
            }
            const rvx = b.vx - 2 * dot * wx, rvy = b.vy - 2 * dot * wy;
            const len = Math.hypot(rvx, rvy) || 1;
            let vx = rvx / len * s, vy = rvy / len * s;
            if (Math.abs(vy) < s * 0.16) {
                vy = (vy < 0 ? -1 : 1) * s * 0.16;
                vx = (vx < 0 ? -1 : 1) * Math.sqrt(s * s - vy * vy);
            }
            b.vx = vx; b.vy = vy;
            return;
        }
    }

    // KATAMARI's lump against him: lifted out of whichever face the deepest of
    // it is nearest, since turned over the usual lift off his top would carry
    // the lump clean across him.
    function padStandLump(b, sg) {
        const hw = sg.w / 2, a = paddle.dip[sg.i] || 0, ca = Math.cos(a), sa = Math.sin(a), py = padCY();
        let best = null;
        katEach(b, (x, y) => {
            const dx = x - sg.cx, dy = y - py;
            const lx = dx * ca + dy * sa, ly = dy * ca - dx * sa;
            const e = Math.abs(lx) <= hw && bodyAt(lx, hw);
            if (!e || ly < e.top || ly > e.bot) return;
            const top = ly - e.top < e.bot - ly, depth = top ? ly - e.top : e.bot - ly;
            if (!best || depth > best.depth) best = { lx, depth, top };
        });
        if (!best) return false;
        const nx = best.top ? sa : -sa, ny = best.top ? -ca : ca;
        b.x += nx * best.depth; b.y += ny * best.depth;
        const dot = b.vx * nx + b.vy * ny;
        if (dot < 0) {
            if (best.top && ny < -0.35) katPadHit(b, sg, best.lx, 0);
            else { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; }
        }
        return true;
    }

    // ---- BLUR: spinning ---------------------------------------------------------
    // A hit off him puts BLUR_SPIN_X times the usual spin on a head, and he
    // spins himself: all the way round, up to BLUR_SPIN turns a second. With no
    // head in play -- waiting to serve, a life just lost -- he settles flat
    // over BLUR_SETTLE, so a serve leaves a level top, and once it is in
    // play he winds up from still over BLUR_RAMP, so the head's first trip
    // home finds him at full speed or nearly. His turn is paddle.dip, which
    // everything that draws him already turns him by. It is set once a frame
    // (padBlurTurn) and spread across the substeps (padBlurAt), with his
    // ends' sweep counted toward how many there are, so an end cannot jump a
    // head between two looks.
    //
    // The top of him moves the way he turns, so a head he strikes from above
    // is mostly flicked that way. Turning one way all the time, every head
    // went right, and one out by the right wall could only be spiked into it.
    // So he turns toward the middle of the field from whichever half he is
    // in -- clockwise on the left, the other way on the right -- keeps his
    // way inside BLUR_BAND of the middle so he is not forever changing his
    // mind, and swings round over BLUR_FLIP rather than at once.
    let blurA = 0, blurFrom = 0, blurD = 0, blurRate = 0, blurDir = 1, blurFlip = false;
    function padBlurTurn(dt) {
        // a head he whacked slows back to the game's speed (padBlurHit)
        for (const b of balls || []) {
            if (!b.blurKick) continue;
            b.boost = Math.max(1, b.boost - (b.blurKick - 1) * dt / BLUR_KICK);
            if (b.boost <= 1) b.blurKick = 0;
        }
        if (!labPadBlur()) { blurD = 0; blurRate = 0; blurA = 0; return; }
        blurFrom = blurA;
        if (phase === 'play') {
            const dir = paddle.x < LW / 2 - BLUR_BAND ? 1 : paddle.x > LW / 2 + BLUR_BAND ? -1 : blurDir;
            if (dir !== blurDir && blurRate) blurFlip = true;
            blurDir = dir;
            const want = blurDir * BLUR_SPIN;
            const secs = blurFlip ? BLUR_FLIP / 2 : BLUR_RAMP;
            const step = secs > 0 ? BLUR_SPIN * dt / secs : Infinity;
            blurRate = blurRate < want ? Math.min(want, blurRate + step) : Math.max(want, blurRate - step);
            if (blurRate === want) blurFlip = false;
            blurD = blurRate * Math.PI * 2 * dt;
        } else {
            // the short way round to lying flat, his top up: at most half a
            // turn, so at this pace he is level inside BLUR_SETTLE
            blurRate = 0; blurFlip = false;
            blurDir = paddle.x > LW / 2 ? -1 : 1;
            const step = Math.PI * dt / Math.max(1e-3, BLUR_SETTLE);
            blurD = -Math.sign(blurA) * Math.min(Math.abs(blurA), step);
        }
        blurA = Math.atan2(Math.sin(blurA + blurD), Math.cos(blurA + blurD));
        for (const sg of segs()) paddle.dip[sg.i] = blurFrom + blurD;
    }
    // how far his ends travel this frame, in px
    const padBlurSweep = () => Math.abs(blurD) * padW() / 2;
    function padBlurAt(k) {
        if (!blurD) return;
        for (const sg of segs()) paddle.dip[sg.i] = blurFrom + blurD * k;
    }

    // A head against him, from any side, going any way. The usual catch
    // takes heads coming down onto his top, and turned over his top faces the
    // floor. Here the head is pushed out of whichever part of his outline it
    // is in or nearest, so it is never inside him, and bounced off that
    // surface as it is moving -- his travel and his spin both -- so a
    // whirling end whacks it off at an angle nobody can call: that is his
    // cost. But always up, with at least BLUR_UP of its speed: let it go
    // any way at all and it was spiked down past him too fast to see, which
    // only ever read as the game taking a life for nothing.
    //
    // A head is measured as the ellipse it is, along the line it is struck
    // on. As a circle of its average size, one turned long side on sank into
    // him by most of the difference.
    //
    // A head is pushed out the side of him it was on the last time it was
    // clear of him (b.blurSide), not the nearest way out: an end sweeping
    // onto a head can carry its middle past his own, and the nearest way out
    // was then straight through him and out underneath -- a head that
    // jumped through him and fell, which nobody could see happen.
    //
    // His ends sweep far faster than a head flies. Slowed to the game's speed
    // the moment it was whacked, a head was caught again by the next sweep,
    // and the next, and churned round him. So it leaves at the speed of the
    // part of him that struck it (b.boost, at most what MAX_SPEED allows) and
    // eases back down over BLUR_KICK; and for BLUR_GAP after a whack he
    // gives it no second whack. In that time one flying away from his middle
    // is let go entirely: pushed out of every end that swept onto it, it was
    // carried round and round him in jumps, and that is the teleporting.
    // One heading back in is still kept out of him.
    function padBlurHit(b, s) {
        const rmax = Math.max(bRX(), bRY());
        const w = blurRate * Math.PI * 2, py = padY();
        const calm = b.blurT && clock < b.blurT;
        if (calm && (b.x - paddle.x) * b.vx + (b.y - py) * b.vy > 0) return;      // on its way out
        for (const sg of segs()) {
            const hw = sg.w / 2, a = paddle.dip[sg.i], ca = Math.cos(a), sa = Math.sin(a);
            const dx = b.x - sg.cx, dy = b.y - py;
            const lx = dx * ca + dy * sa, ly = dy * ca - dx * sa;
            if (Math.abs(lx) > hw + rmax || Math.abs(ly) > hw + rmax) continue;
            // the nearest of him to the head's middle, in his own frame
            let best = null;
            for (let x = lx - rmax; x <= lx + rmax; x += 1.5) {
                const e = outlineAt(x, hw);
                if (!e) continue;
                const inside = ly > e.top && ly < e.bot;
                const y = inside ? (ly - e.top < e.bot - ly ? e.top : e.bot) : Math.max(e.top, Math.min(e.bot, ly));
                const d = Math.hypot(lx - x, ly - y) * (inside ? -1 : 1);
                if (!best || d < best.d) best = { x, y, d, up: y === e.top };
            }
            // which side of him it is on, while it is clear of him
            const side = () => {
                const e = outlineAt(Math.max(-hw + 1, Math.min(hw - 1, lx)), hw);
                return ly < (e ? (e.top + e.bot) / 2 : 0) ? -1 : 1;
            };
            if (!best || best.d >= rmax) { b.blurSide = { i: sg.i, s: side() }; continue; }
            // the way out of him: back out the side it came from, over him,
            // or the nearest way off an end
            const was = b.blurSide && b.blurSide.i === sg.i ? b.blurSide.s : side();
            let nx, ny;
            const ex = Math.max(-hw + 1, Math.min(hw - 1, lx)), e0 = outlineAt(ex, hw);
            const over = e0 && Math.abs(lx) < hw - 1;
            const wrong = best.d < 0 || (over && Math.sign(ly - (e0.top + e0.bot) / 2) !== was);
            if (over && wrong) {
                best = { x: ex, y: was < 0 ? e0.top : e0.bot, d: -1 };
                nx = 0; ny = was;
            } else if (best.d > 1e-3) { nx = (lx - best.x) / best.d; ny = (ly - best.y) / best.d; }
            else { nx = 0; ny = was; best = { x: best.x, y: was < 0 ? (e0 ? e0.top : best.y) : (e0 ? e0.bot : best.y), d: -1 }; }
            const wx = nx * ca - ny * sa, wy = nx * sa + ny * ca;
            // how far the head reaches that way, turned as it is
            const cb = Math.cos(b.angle), sb = Math.sin(b.angle);
            const nu = wx * cb + wy * sb, nv = wy * cb - wx * sb;
            const r = Math.hypot(bRX() * nu, bRY() * nv);
            if (best.d >= r) { b.blurSide = { i: sg.i, s: side() }; continue; }
            const ox = best.x + nx * r, oy = best.y + ny * r;
            b.x = sg.cx + ox * ca - oy * sa;
            b.y = py + ox * sa + oy * ca;
            if (calm) {
                // just whacked: kept out of him, turned back if heading in,
                // and still going up
                const dot = b.vx * wx + b.vy * wy;
                if (dot < 0) { b.vx -= 2 * dot * wx; b.vy -= 2 * dot * wy; }
                padBlurUp(b);
                return;
            }
            // the surface where it struck, moving with him and with his turn
            const px = best.x * ca - best.y * sa, pyy = best.x * sa + best.y * ca;
            const sx = paddle.vx - w * pyy, sy = w * px;
            let rx = b.vx - sx, ry = b.vy - sy;
            const dot = rx * wx + ry * wy;
            if (dot >= 0) continue;                   // already leaving him
            rx -= 2 * dot * wx; ry -= 2 * dot * wy;
            let vx = rx + sx, vy = ry + sy;
            const base = effSpeed(), len = Math.hypot(vx, vy) || 1;
            const kick = Math.max(1, Math.min(Math.max(1, MAX_SPEED / Math.max(1, base)), len / base));
            const sp = base * kick;
            b.vx = vx / len * sp; b.vy = vy / len * sp;
            padBlurUp(b);
            // the spin, as off any paddle: how far out on him it struck, left
            // or right of his middle as it looks on screen, and how fast he is
            // moving -- each times his own edge and swipe (BLUR_SPIN_X)
            const off = Math.max(-1, Math.min(1, px / hw));
            const turn = Math.max(-SPIN_KICK, Math.min(SPIN_KICK,
                                  off * SPIN_EDGE * labPadEdge() + paddle.vx * SPIN_SWIPE * labPadSwipe()));
            b.spin = Math.max(-SPIN_MAX, Math.min(SPIN_MAX, b.spin + turn / SPIN_INERTIA));
            if (turn) b.kickDir = Math.sign(turn);   // ENGLISH turns whichever way this was
            b.blurT = clock + BLUR_GAP;
            // coming home, as off any paddle
            paddle.jt[sg.i] = 1;
            labPadHit(b);
            combo = 0;
            b.pierced.clear();
            b.boost = kick;
            b.blurKick = kick;
            if (++hits === 4 || hits === 12) bumpSpeed(1.12);
            return;
        }
    }

    // A head off him goes up, with at least BLUR_UP of its speed, the rest
    // kept going the way it was across -- one under his middle too. Edge-on,
    // a head came down past his end, under his middle, and his end then
    // swept down onto it and batted it into the floor. Lying over it, he
    // holds it a moment until his turn lets it go, and it goes up.
    function padBlurUp(b) {
        const sp = Math.hypot(b.vx, b.vy) || 1, up = Math.max(0.16, BLUR_UP);
        if (b.vy <= -sp * up) return;
        b.vy = -Math.max(Math.abs(b.vy), sp * up);
        b.vx = Math.sign(b.vx || (Math.random() < 0.5 ? -1 : 1)) * Math.sqrt(Math.max(0, sp * sp - b.vy * b.vy));
    }

    // ---- BLUR's look: Sonic -------------------------------------------------------
    // Him, dressed as classic Sonic. Most of it is the photograph colored
    // where it already is something: blue all over, peach where he is skin
    // and white on his hands, his boot red with a white strap and a white
    // cuff. On his face, a white patch over both eyes and a peach muzzle,
    // each with his own features multiplied back through, and the muzzle
    // kept inside his outline so the blue of his head goes all the way round
    // it. Green eyes, Sonic's nose and a smirk were tried and dropped: at his
    // size in play they read as smudges, where the white and the peach read.
    //
    // Which part of him each pixel is comes from BLUR_PARTS, measured off the
    // photo once by .claude/blur-parts.py (on Paul's Mac, with the places it
    // measures from) and kept here: each pixel's red is its part plus one, 0
    // where he is not. The game never reads the photo's own pixels, because
    // a page opened as a file may not, and he has to look the same opened
    // from a file as online.
    //
    // The quills are the one thing drawn rather than found (blurQuills), and
    // they are only art: the ball meets his outline as it always has. So none
    // stands up past his crown, where a head comes down onto him; each base
    // is hidden behind his head and only the points show, out past his end
    // and down. The front one's top edge leaves his crown on its tangent, so
    // it reads as more of his head and squares off the round back of it.
    //
    // Baked once, the first time he is drawn with both images in. Should it
    // fail anyway, he is drawn in BLUR_INK as before rather than not at all.
    const BLUR_SHOW = 0.75, BLUR_MUZZLE_SHOW = 0.6;   // how much of his own eyes and face come back through
    const BLUR_WASH = 0.97;                           // how thickly the colors are laid over the photograph
    const BLUR_SOFT = 1.5;                            // px of feather between one color and the next
    // the quills: each one's base, from and to, then where its point is, in
    // degrees round the middle of his head (0 straight out his end, + down),
    // and how far past his outline the point reaches, in BLUR_QUILL px. Back
    // one first; the last is the front one.
    const BLUR_QUILLS = [[38, 80, 80, 1.6], [10, 52, 54, 1], [-32, 12, 26, 1]];
    const BLUR_QUILL = 38;
    const BLUR_QUILL_IN = 0.75;                       // their bases, as a share of his outline: behind his head
    const BLUR_QUILL_PAD = 0.1;                       // of his length, the room round him they are drawn in
    const BLUR_QUILL_INK = [66, 120, 201];            // the blue his head comes out as, so they are more of it
    // his outline round the middle of his head (BLUR_HEAD_MID), measured off
    // the photo: degrees as above, px of the levelled photo (SHAPE.bw wide)
    const BLUR_HEAD_MID = [0.93, 0.24];
    const BLUR_HEAD_R = [[-150, 50], [-135, 54], [-120, 59], [-105, 66], [-90, 71], [-75, 74], [-60, 75], [-45, 74],
                         [-30, 68], [-15, 61], [0, 55], [15, 50], [30, 47], [45, 47], [60, 52], [75, 62]];

    // the parts, in the order blurDress colors them
    const BL_WHITE = 4, BL_EYE = 5, BL_FACE = 6;
    const BLUR_PARTS = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAeAAAACqCAIAAAD6Agt8AAAHgUlEQVR42u3d3XbjJhQGUHCUef/ntWzTq3ZNJ07GP4AOsPfqVTvNxBJ8Oj5CIiUAasgp5do/EIBWuVkENECoXK6S1AIaoHdQFgENELkRXAQ0QOQWcBHQAGGbv99l9MmZAIh5PdgcGoCYXQUVNMDx6ZwFNMBAd+QENECIdM4CGiBs7ZzdJAQODKDyYyAWnY1kHTQQPlnKqiFYBDQw02srJitRi4AGWrcsImd05PgT0MAwuVbWa+8WAQ2MEmdlsZtvAhoY8u7ZCksjBDQw5Hf/FRauFQ+qAO32PI12CckuloCqOWAdnZ0XQAoEjOns1ADmf8CMHvdj6kGDdrPLjI8GmPbdS+nsTAEmfMCMfvPzft77l7vzBZjt72d0rhrN/WPa+6BBOvukz6WzswaY5Ad4PJ33nqs4NuU0WKohnR/2q8/F9WsuX5woUDhL58eO8Dm1aqbfL5pFNkhnHi+lG2V0fq2tIa9BOq9cPt89zucgTxJqWIN0Xlz5959GXenycgWtmgbpnKboTlTfB+AcKqDFNIjmEXO5+mZadTO6ZkDLaBDNI6Zz3YAulVZMl3duEspo1omzIqDnjeZup3h/adSdPDnOOo9s5O7/r3SOn84p3iqR/y4Yp0uDt3uIaSbI5fgP5knnUdI5RXthv4xmmlwOGNNhK3rp/H4RXfoE6aYrzbxVZD6uNy2alxverQteMc2sCVWk8xTlc5/zuD/5a3RqRWwymkkjKXec5NI5rbQdTNdesY4H04dRbrnAlqbd5xxyPeV2yN8nplkkid6PbNHc+WTd3TGrQ3aXOKstdDxYNoBy431OaTEgq9TX+0DL4ZTSk43jIpRdotLMq+ua9kBKwPXK+cvCwN2YGrnEgNV6IK0XAuVDojpH2pYR5R4q6NZrK/eXftQWfHorsUUzLGsba25/SmrpDKPZX63Et0En9udjzy4WQ0M0w6EP+u9v9Em2uWd1nui1v/3X4Ypm6L+0ru1NwiCz+vJ185hU5z5AbnZXIT+11UJqeLtDNJPcJ3x7Uu9vl4O5Yjmd23z+/GpAF0EDAvqIjM4/bktYet4kzPFeD7b/+IxW+fIE590+gHAHnm1G53Ytyi1kNOfaLzgtj/1wD+DCmkX0+e3q+1ypAN2mqZqr//K/XxulM8j0zun8Z0Bf/hbYefCXnb8c5UVMAynqnoTV90Ar4yxrs5gaxnUO89eVFgG9cjT/sAOp1AYZ3TSd7wT0pdm+yGXAaPYQByyS4OcYBfjfK2glM7BaEf0rvXvD8NygTXpKjbu3ohkIntG/4jU3vg3oXTcDII2zikPJDLhb2LN8/jagd9EMzJ7R59jpnN5/F4dQBpato89H7aiy/+2l+KIZkPJNE3L7+Z1wn3IZ4KCV0fnxzaXKUI+EXIwjINV5O9L5oN5vDrSzrIAGYsT0OcbNuRxr928BDQyu9F8HfRF5ACnwgyoyGiDuk4RKaYDU5VWXLz7qLaMBWmf0yaEEiJnRrwe0IhogHfKoN7BaNec54eqHvQhowJZsySqOpMsB0ple50IFDeKASXdUUURDkGjO8l1AAxMXzjJ6wjPbqFFy+ebFp0p7aBep1nKkMIc0aA9avAJstfJ0E8oAVb+RbBVr3k0cQ/J4hc+SIt4kvCTvwwMsPUxDPuotl4E05uYmh/wCW4sI3oQydIyA6kVitpZj4gq6WyjvT669AxlN0p/xIWHoca6CjnAYPxxBOY4BbDrEJKAFPcYeAppeM7P8/18W01hGi3sBjZoLJxQBjemNk5i8bhQTm7Ts0xmGxLEHUEBjKoIKGlBEI6AxCUFAA4poWp0FAQ3SARU0SX+DUTPaIBHQgDoaAY0JjCI6/MwS0CApUEFjAgMCGmhxDdbl6HzABTSKaKcYFTQAAhpoVETrcghoIFlvh4DGrFNEI6ABl3MENAorENDIaKyJRkAjo0kaHQIaGQ0IaEARrcoR0CiikdE2G8PEY70vzjeHtUFxo4JGHY0oqTNHqk+ZDwMLdbRz6ooe88OqoDHr4LkZUXwvQUbD4nNBQCOjkSZBZ4GARkaDax4yGgz+5BY9Bg0B6rKbdDbXMG4I/sX5JppNNAwdIjc3b9JZDxoIe1U4SWcBjRuGKN4nGN4CGhm9opvcGWFgC2iGeewVdbSjBEppRbSCQ0Ajo1EeGsPJWikMKQJH5E06m00YVUQL6Nu9X+MmnU0lDCxOy3fJI3fn7KiCmHaO4v5uee3bG2YQBpna+ZUuxByldPD03wxTOnyFlNF6Gm/+zrcllx4JaPq1+cS0dLaizvnCrCBV7CScjMOkPUjSkkZF1rYZPVaVoMXBYfWLpAbVDIagy2GaY43tbbEmm9mBgbhuu3+pjC7mBRiRjWIiN4uejwUCupgOYFwOGgof0tlEgIkH6ASLCD9mDOhi/MMiI3X6pdwfamfDHmIOXI/ShI3pm+80MEd23337h/B9KtpG3+6kKEQApXS02rn4pgiI6QMD+vTNfy1aeYCMPjaX//hjxb0WQEyHck1uhgNEyuhrsloJIFhMX5PlpACVMvr625+/vvRDrsl6f4BKMX11XAQ0EC2mRXNd/wBDZHksL+ukGQAAAABJRU5ErkJggg==';
    const blurPartsImg = Object.assign(new Image(), { src: BLUR_PARTS });
    function blurParts(W, H) {
        const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.drawImage(blurPartsImg, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data, part = new Int8Array(W * H);
        for (let i = 0; i < part.length; i++) part[i] = d[i * 4] - 1;
        return part;
    }

    // Each part as its own wash, laid over the photograph. The strap and
    // cuff are over dark denim, where a wash alone came out gray, so they
    // take a solid white over it; the eyes and face take their color with
    // his own features multiplied back through.
    function blurDress() {
        return partsDress([BLUR_BLUE, BLUR_PEACH, '#ffffff', BLUR_RED, '#ffffff', '#ffffff', BLUR_PEACH],
                          { [BL_WHITE]: 0.7 }, { [BL_EYE]: BLUR_SHOW, [BL_FACE]: BLUR_MUZZLE_SHOW });
    }
    // him in one color a part (`ink`, in BLUR_PARTS's order); `solid` lays that
    // much flat color over a part, `show` brings that much of himself back
    function partsDress(ink, solid, show) {
        const raw = shapeSprite('padBlurRaw', null, PAD_BAKE, PAD_BAKE / SHAPE_ASPECT, false);
        const W = raw.width, H = raw.height, part = blurParts(W, H);
        const canvas = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
        const c = canvas(), g = c.getContext('2d');
        g.drawImage(raw, 0, 0);
        for (let k = 0; k < ink.length; k++) {
            const m = canvas(), mg = m.getContext('2d'), px = mg.createImageData(W, H);
            for (let i = 0; i < part.length; i++) if (part[i] === k) px.data[i * 4 + 3] = 255;
            mg.putImageData(px, 0, 0);
            const t = canvas(), tg = t.getContext('2d');
            tg.drawImage(padTint('padBlurPart' + ink[k], ink[k]), 0, 0, W, H);
            if (solid[k]) {
                tg.globalCompositeOperation = 'source-atop';
                tg.globalAlpha = solid[k];
                tg.drawImage(padFlat('padBlurFlat' + ink[k], ink[k]), 0, 0, W, H);
                tg.globalAlpha = 1;
            }
            if (show[k]) {
                tg.globalCompositeOperation = 'source-atop';
                tg.fillStyle = ink[k];
                tg.fillRect(0, 0, W, H);
                tg.globalCompositeOperation = 'multiply';
                tg.globalAlpha = show[k];
                tg.filter = 'grayscale(1) brightness(1.7) contrast(1.6)';
                tg.drawImage(raw, 0, 0);
                tg.filter = 'none';
                tg.globalAlpha = 1;
                tg.globalCompositeOperation = 'destination-in';
                tg.drawImage(raw, 0, 0);
            }
            tg.globalCompositeOperation = 'destination-in';
            tg.filter = 'blur(' + BLUR_SOFT + 'px)';
            tg.drawImage(m, 0, 0);
            g.globalAlpha = solid[k] || show[k] ? 1 : BLUR_WASH;
            g.drawImage(t, 0, 0);
            g.globalAlpha = 1;
        }
        return c;
    }

    // his outline round the middle of his head, at `deg`
    function blurHeadR(deg) {
        for (let i = 1; i < BLUR_HEAD_R.length; i++) {
            const [a1, r1] = BLUR_HEAD_R[i];
            if (deg <= a1) { const [a0, r0] = BLUR_HEAD_R[i - 1]; return r0 + (r1 - r0) * (deg - a0) / (a1 - a0); }
        }
        return BLUR_HEAD_R[BLUR_HEAD_R.length - 1][1];
    }
    // the quills, on a canvas BLUR_QUILL_PAD bigger than him all round
    function blurQuills(dress) {
        const W = dress.width, H = dress.height, k = W / SHAPE.bw, p = Math.round(BLUR_QUILL_PAD * W);
        const q = Object.assign(document.createElement('canvas'), { width: W + 2 * p, height: H + 2 * p });
        const g = q.getContext('2d');
        const shade = t => 'rgb(' + BLUR_QUILL_INK.map(v => Math.round(Math.min(255, v * t))).join(',') + ')';
        g.translate(p, p);
        const cx = BLUR_HEAD_MID[0] * W, cy = BLUR_HEAD_MID[1] * H;
        const at = (deg, r) => [cx + Math.cos(deg * Math.PI / 180) * r * k, cy + Math.sin(deg * Math.PI / 180) * r * k];
        g.lineJoin = 'round';
        g.lineWidth = 0.004 * W;
        g.strokeStyle = shade(0.5);
        BLUR_QUILLS.forEach(([a0, a1, tip, reach], i) => {
            const pt = at(tip, blurHeadR(tip) + BLUR_QUILL * reach);
            const m0 = (a0 + tip) / 2, m1 = (a1 + tip) / 2;
            g.beginPath();
            g.moveTo(...at(a0, blurHeadR(a0) * BLUR_QUILL_IN));
            if (i === BLUR_QUILLS.length - 1) {
                // up onto his outline at the crown, then off it along its tangent
                const on = at(a0, blurHeadR(a0) * 0.99), on2 = at(a0 + 2, blurHeadR(a0 + 2) * 0.99);
                const tx = on2[0] - on[0], ty = on2[1] - on[1], tl = Math.hypot(tx, ty);
                const run = Math.hypot(pt[0] - on[0], pt[1] - on[1]) / 2;
                g.lineTo(...on);
                g.quadraticCurveTo(on[0] + tx / tl * run, on[1] + ty / tl * run, ...pt);
            } else {
                // the top bows out and the underside in, so it sweeps back
                g.quadraticCurveTo(...at(m0 - 4, blurHeadR(m0) + BLUR_QUILL * reach * 0.55), ...pt);
            }
            g.quadraticCurveTo(...at(m1 + 2, blurHeadR(m1) * 0.98), ...at(a1, blurHeadR(a1) * BLUR_QUILL_IN));
            g.closePath();
            const fill = g.createLinearGradient(...at((a0 + a1) / 2, blurHeadR((a0 + a1) / 2)), ...pt);
            fill.addColorStop(0, shade(0.85));
            fill.addColorStop(1, shade(1.1));
            g.fillStyle = fill;
            g.fill();
            g.stroke();
        });
        q.pad = p / W;
        return q;
    }

    // null until his photo and BLUR_PARTS are in, false if he cannot be made
    let blurLook = null;
    const blurIn = img => img.complete && img.naturalWidth;
    function blurSonic() {
        if (blurLook !== null || !blurIn(paddleImg) || !blurIn(blurPartsImg)) return blurLook;
        try {
            const dress = blurDress();
            blurLook = { dress, quills: blurQuills(dress) };
        } catch (e) {
            blurLook = false;
        }
        return blurLook;
    }
    // his quills on one of him, turned `turn` further than he is
    function blurQuillsOn(sg, o, alpha, turn) {
        blurQuillsAt(sg.cx, padY() + o * JIG_PADDLE, sg.w, segWig(sg.i) + paddle.dip[sg.i] + turn, padK * alpha);
    }
    function blurQuillsAt(x, y, tw, rot, alpha) {
        const q = blurLook.quills, th = tw / SHAPE_ASPECT, pw = q.pad * tw;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        ctx.drawImage(q, -tw / 2 - pw, -th / 2 - pw, tw + 2 * pw, th + 2 * pw);
        ctx.restore();
    }

    // BLUR: Sonic, with afterimages of himself following round behind.
    LAB_PAD.blur = {
        name: 'BLUR',
        ink: BLUR_INK, rim: BLUR_RIM, tint: [BLUR_INK, 0.7],
        blur: true,
        len: () => BLUR_LEN,
        edge: () => BLUR_SPIN_X,
        swipe: () => BLUR_SPIN_X,
        dress: () => blurSonic() ? blurLook.dress : null,
        dressA: 1,
        blurb: '25% shorter, +200% spin · never stops spinning · knocks heads upward',
        lore: 'The fastest Brandon.',
        under() {
            const look = blurSonic();
            const sp = look ? look.dress : padTint('padBlurTrail', BLUR_INK);
            if (!sp) return;
            for (const sg of segs()) {
                const o = paddle.jt[sg.i] > 0 ? wobble(paddle.jt[sg.i]) : 0;
                const tw = sg.w, th = tw / SHAPE_ASPECT;
                for (let k = BLUR_TRAIL; k >= 1; k--) {
                    const turn = -k * 0.22 * (Math.sign(blurRate) || blurDir), alpha = 0.32 * (1 - k / (BLUR_TRAIL + 1));
                    if (look) blurQuillsOn(sg, o, alpha, turn);
                    ctx.save();
                    ctx.translate(sg.cx, padY() + o * JIG_PADDLE);
                    ctx.rotate(segWig(sg.i) + paddle.dip[sg.i] + turn);
                    ctx.globalAlpha = padK * alpha;
                    ctx.drawImage(sp, -tw / 2, -th / 2, tw, th);
                    ctx.restore();
                }
            }
            ctx.globalAlpha = padK;
            padRim('padRimB', BLUR_RIM, 2.5, 0.5);
            // behind his photograph, so his head hides their bases
            if (look) for (const sg of segs()) blurQuillsOn(sg, paddle.jt[sg.i] > 0 ? wobble(paddle.jt[sg.i]) : 0, 1, 0);
            ctx.globalAlpha = padK;
        },
        iconUnder(x, y, w, a) { if (blurSonic()) blurQuillsAt(x, y, w, 0, a); },
        skin(sg, o) {
            if (blurSonic()) padLay(sg, o, blurLook.dress, 1);
            else padLay(sg, o, padTint('padBlur', BLUR_INK), this.tint[1]);
        }
    };

    // ---- CHU: yellow, red cheeks ---------------------------------------------------
    // BLUR's parts in his own colors: yellow all over with his face coming
    // back through it, a brown boot, and two red cheeks. The cheeks are the one
    // drawn shape, flat discs laid along the lean of his face, placed by eye as
    // shares of his levelled box.
    const CHU_COAT = 0.3;
    const CHU_SHOW = 0.7;                             // how much of his own face comes back through
    const CHU_CHEEKS = [[0.884, 0.292], [0.940, 0.372]];
    const CHU_CHEEK_R = [0.016, 0.014];               // of his length, along his eyes and down his face
    let chuLook = null;
    function chuDress() {
        if (chuLook !== null || !blurIn(paddleImg) || !blurIn(blurPartsImg)) return chuLook;
        try {
            const c = partsDress([CHU_INK, CHU_INK, CHU_INK, CHU_BOOT, CHU_BOOT, CHU_INK, CHU_INK], {},
                                 { 1: CHU_SHOW, [BL_EYE]: CHU_SHOW, [BL_FACE]: CHU_SHOW });
            const g = c.getContext('2d'), W = c.width, H = c.height;
            g.globalCompositeOperation = 'source-atop';
            // one more thin coat, to brighten the yellow and take in the odd
            // pixel along his legs that no part claims
            g.globalAlpha = CHU_COAT;
            g.fillStyle = CHU_INK;
            g.fillRect(0, 0, W, H);
            g.globalAlpha = 0.9;
            g.fillStyle = CHU_CHEEK;
            for (const [x, y] of CHU_CHEEKS) {
                g.beginPath();
                g.ellipse(x * W, y * H, CHU_CHEEK_R[0] * W, CHU_CHEEK_R[1] * W, PADDLE_LEVEL, 0, Math.PI * 2);
                g.fill();
            }
            chuLook = c;
        } catch (e) {
            chuLook = false;
        }
        return chuLook;
    }

    // SELF-LEVELING: Episode 1's; the town shows him only while epOn() (menuPadList).
    // How he stands up is padStandTurn, and what meets him, padStandHit.
    LAB_PAD.leveling = {
        name: 'SELF-LEVELING',
        ink: SL_TOP, rim: SL_RIM, tint: [SL_TOP],
        selfLevel: true,
        len: () => SL_LEN,
        dress: () => padDress('padLevel', SL_TOP, SL_LEGS, true),
        dressA: 0.85,
        blurb: '20% longer \u00b7 stands up when still \u00b7 move to lay him flat',
        lore: '...',
        under() { padRim('padRimSL', SL_RIM, 2.5, 0.5); },
        skin(sg, o) { padLay(sg, o, this.dress(), this.dressA); }
    };

    // CHU: Episode 1's; the town shows him only while epOn() (menuPadList).
    LAB_PAD.chu = {
        name: 'CHU',
        ink: CHU_INK, rim: CHU_RIM, tint: [CHU_INK, 0.75],
        chu: true,
        len: () => CHU_LEN,
        bump: () => CHU_BUMP,
        dress: () => chuDress() || null,
        dressA: 1,
        blurb: '10% shorter · fast, spinning heads charge and arc lightning · speeds up faster',
        lore: 'Brandon',
        under() { padRim('padRimH', CHU_RIM, 2.5, 0.5); },
        skin(sg, o) {
            if (chuDress()) padLay(sg, o, chuLook, 1);
            else padLay(sg, o, padTint('padChu', CHU_INK), this.tint[1]);
        },
        step(dt) {
            // a stray spark off him now and then
            if (Math.random() > dt * 4) return;
            const p = padSomewhere(0.9);
            padBit(p.x, padY() - padH() * 0.3, CHU_INK, 0.3 + Math.random() * 0.2, (Math.random() - 0.5) * 80,
                   -40 - Math.random() * 40, 100, 1.5 + Math.random(), 0.9, 'glow');
        }
    };
