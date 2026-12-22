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
    // It holds the flag and the list of the paddles the episode adds, and nothing
    // else. The content is in files of its own; the engine and the town ask
    // here. Loaded before the engine like every module, so nothing in it reads
    // an engine name at load time.
    //
    // The episode's capsules are the RARE ones: CAPS in engine.js marks each
    // `rare`, and only WILD hands one out (powers.js), and only while epOn().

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

    // Paddles the episode adds (their art and rules are in paddles.js). They are
    // in the town's rack, the debug menu and the save only while epOn(): see
    // menuPadList and menuPadOk in menu.js. Nothing in play hands one over yet:
    // the debug menu is the only way to own them.
    const EP_PADS = ['chu', 'leveling'];
