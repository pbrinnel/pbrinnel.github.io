'use strict';

    // ---- FOUR KEYS: Episode 1, and whether anyone can see it yet ---------------------
    // The coordinator for Brandon 2: Episode 1. Everything the episode adds is
    // behind epOn(): nothing of it drops, shows or counts unless that is true.
    // Until EP1_RELEASED is flipped it is true only in a browser where the debug
    // menu has switched it on, so it can be played on the live site while every
    // other player has the game as it was.
    //
    // This is a gate against stumbling into it, not against reading it: the repo
    // is public and the debug code is in brandon2.html's source. What has to
    // stay a surprise stays out of the repo until release.
    //
    // It holds the flag and the list of what the episode adds, and nothing
    // else. The content is in files of its own; the engine and the town ask
    // here. Loaded before the engine like every module, so nothing in it reads
    // an engine name at load time.

    // The one switch that releases it. Flip it, bump every ?v in brandon2.html,
    // and everyone has what the flag gave Paul.
    const EP1_RELEASED = false;

    // The flag, in this browser only. It is not in the .brandon save: a save
    // exported while testing must not carry the tester's switch to anyone.
    const EP_KEY = 'brandon2.ep1';
    let epFlag = false;
    try { epFlag = localStorage.getItem(EP_KEY) === '1'; } catch (e) { /* a private window: off */ }

    function epOn() { return EP1_RELEASED || epFlag; }

    // On for this browser alone. Scores from such a run are not posted (see
    // qualifies in engine.js), so nobody's board ever holds one a player
    // could not reach.
    function epPreview() { return epFlag && !EP1_RELEASED; }

    function epSet(on) {
        epFlag = !!on;
        try {
            if (epFlag) localStorage.setItem(EP_KEY, '1');
            else localStorage.removeItem(EP_KEY);
        } catch (e) { /* a private window just will not remember */ }
    }

    // Capsule letters the episode adds. engine.js's CAPS carries their names
    // and colours like any capsule's. They are never in the standard pool: they
    // reach it only through an active Brand's swaps (brandPool), which is also
    // how they get into WILD's cycle and the pity counts, both of which are made
    // from that pool.
    const EP_CAP_KEYS = [];

    // Paddles the episode adds (their art and rules are in paddles.js). They are
    // in the town's rack, the debug menu and the save only while epOn(): see
    // menuPadList and menuPadOk in menu.js. Q is handed over by a flawless win
    // of stage EP_Q_FLAWLESS (menuBeatSlew), the way CHELL is by the CITY's.
    const EP_PADS = ['q'];
    const EP_Q_FLAWLESS = 5;

    // ---- Brands ---------------------------------------------------------------------
    // A Brand is a switch in the BRANDS menu that changes the run while it is
    // on. Owning the episode is what unlocks them: with epOn() false none is
    // selectable and none counts as on, whatever a save says. Adding one is one
    // entry here (and a pinned token in menu.js's M_SAVE_BRANDS).
    //   id     the key menu.brands keeps it under
    //   name   what the BRANDS menu calls it
    //   blurb  one line for the menu
    //   swaps  { standard capsule letter: the episode's letter that takes its
    //            place in the pool }, so the replacement drops exactly as often
    //            as the one it replaces
    const BRANDS = [
        { id: 'time', name: 'BRAND OF TIME & SPACE',
          blurb: 'bends time and space in place of three of the usual capsules',
          swaps: { W: 'H', T: 'I', E: 'N' } }
    ];

    // The most Brands that may be on at once. Infinity is no limit; a number
    // gives the old three-slot idea back without touching anything else.
    const BRANDS_MAX = Infinity;

    // The Brands that are on right now. The switches are kept with the town's
    // progress (menu.js), which is why they are asked for through menuHas.
    function brandsOn() {
        if (!epOn() || typeof menuHas !== 'function') return [];
        return BRANDS.filter(b => menuHas('brands', b.id));
    }

    // Turns a Brand on or off, and says whether it took: not while the episode
    // is dark, and not past BRANDS_MAX.
    function brandSet(id, on) {
        if (!epOn() || typeof menuSet !== 'function' || !BRANDS.some(b => b.id === id)) return false;
        if (on && !menuHas('brands', id) && brandsOn().length >= BRANDS_MAX) return false;
        menuSet('brands', id, !!on);
        return true;
    }

    // The standard pool, as the active Brands leave it. A swapped-in capsule
    // takes the place of the one it replaces only where that one was in the pool
    // to begin with, so a screen that never gets WIGGLY (a boss's) gets no
    // SUPERHOT either, and the pool is the size it always was.
    function brandPool(pool) {
        const swap = {};
        if (epOn()) for (const b of brandsOn()) Object.assign(swap, b.swaps);
        return pool.filter(k => !EP_CAP_KEYS.includes(k)).map(k => swap[k] || k);
    }
