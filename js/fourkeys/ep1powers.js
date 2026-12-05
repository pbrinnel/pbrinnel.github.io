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

    EP_CAP_KEYS.push('H');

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
    function ep1PowUpdate(dt) { shUpdate(dt); }
