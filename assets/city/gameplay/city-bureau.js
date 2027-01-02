/* Dead Air Bureau — Act 1 antagonists, patrol units, slap-over posters, and Clue Board.
 * Keeps patrol AI, cone detection, foghorn lure, and Clue Board graph cleanly modular.
 */
"use strict";

window.CityBureau = (() => {
  const BUREAU_DARK = "#262530";
  const BUREAU_AMBER = "#ffbd59";
  const BUREAU_STATIC = "#d8dce6";
  const POSTER_LISTENERS = 1400;

  // 8 smug "QUIET HOURS" Bureau posters slapped across plazas & docks (E to rip & tag!)
  const POSTERS = [
    { id: "p_plaza", x: 4510, y: 2875, label: "Plaza Kiosk", dist: "00.00 FM Plaza" },
    { id: "p_ramen", x: 4165, y: 2645, label: "Ramen Alley", dist: "Central Ave" },
    { id: "p_park", x: 5250, y: 2875, label: "Echo Park Gate", dist: "Echo Park" },
    { id: "p_docks", x: 1410, y: 3440, label: "Cargo Crate", dist: "West Cargo Docks" },
    { id: "p_market", x: 9880, y: 2560, label: "Market Pole", dist: "Copper Night Market" },
    { id: "p_quay", x: 12360, y: 3940, label: "Quay Wall", dist: "East Breakwater" },
    { id: "p_ridge", x: 6160, y: 345, label: "Terrace Pillar", dist: "North Highlands" },
    { id: "p_brass", x: 4725, y: 5475, label: "Bell Isle Post", dist: "Brass Bell Isle" },
    { id: "p_cove", x: 1120, y: 6820, label: "Shell Stage Post", dist: "Driftwood Cove" },
    { id: "p_saltpine", x: -985, y: 5590, label: "Club Gazebo Post", dist: "Saltpine Reserve" },
  ];

  // 11 land & harbor Bureau patrols with 360° expanding radar ping + long forward beam!
  // Base 4 units patrol immediately (0+ relays); reinforcements deploy as relays come online.
  const PATROL_DEFS = [
    {
      id: "vale",
      name: "CLERK VALE",
      kind: "jammer",
      portrait: "vale",
      minRelays: 0,
      waypoints: [
        { x: 9660, y: 2740 },
        { x: 11260, y: 2740 },
        { x: 11260, y: 3370 },
        { x: 9660, y: 3370 },
      ],
      speed: 140,
      coneLen: 330,
      coneHalf: 0.44,
      pingRadius: 235,
      color: BUREAU_AMBER,
      voice: {
        goal: "Keep Copper Night Market ticketed silent so Inspector Mute stops docking his overtime.",
        quirks: "Snarky middle-manager efficiency, form/violation jargon, weary sarcasm.",
        worldview: "Sees pirate DJs as unpaid overtime in loud sneakers.",
      },
      quips: [
        "Form 12-B logged! Unlicensed groove near Copper Market—off to the Anechoic Chamber.",
        "Do you have ANY idea how much paperwork 120 BPM creates? Cuff 'em!",
        "Tip: Horn [H] blasts confuse my scanner loop. Please don't write that down.",
      ],
    },
    {
      id: "siren",
      name: "SIREN-4",
      kind: "sweep",
      portrait: "siren",
      minRelays: 0,
      waypoints: [
        { x: 4100, y: 5060 },
        { x: 5150, y: 5060 },
        { x: 5150, y: 5680 },
        { x: 4100, y: 5680 },
      ],
      speed: 122,
      coneLen: 365,
      coneHalf: 0.48,
      pingRadius: 270,
      color: BUREAU_STATIC,
      voice: {
        goal: "Sweep Lighthouse Channel clean of unauthorized launches and brass bells.",
        quirks: "Clipped automated maritime scanner codes, cold radar phrasing.",
        worldview: "Classifies every floating radio as a channel obstruction.",
      },
      quips: [
        "SECTOR-06 LOCK. Unauthorized hull intercepted—transferring to Anechoic Chamber.",
        "DECIBEL ADVISORY: Harbor arrest complete. Outer waters returned to silence.",
        "Tip: Foghorn [H] echo pings divert Siren-4's bearing off Brass Bell Isle.",
      ],
    },
    {
      id: "hush",
      name: "AGENT HUSH",
      kind: "jammer",
      portrait: "vale",
      minRelays: 1, // Keep 00.00 FM Plaza & Relay 01 onboarding safe before Midtown patrols deploy!
      waypoints: [
        { x: 2894, y: 2134 },
        { x: 6306, y: 2134 },
        { x: 6306, y: 3371 },
        { x: 2894, y: 3371 },
      ],
      speed: 146,
      coneLen: 335,
      coneHalf: 0.43,
      pingRadius: 235,
      color: BUREAU_AMBER,
      quips: [
        "Midtown ping sweep caught you loud and clear! Enjoy the foam wedges, DJ.",
        "Carrying unlicensed bass past Central Plaza? That's a chamber visit.",
      ],
    },
    {
      id: "buoy7",
      name: "BUOY-7",
      kind: "sweep",
      portrait: "siren",
      minRelays: 0,
      waypoints: [
        { x: 1850, y: 4760 },
        { x: 3650, y: 4760 },
        { x: 3650, y: 5350 },
        { x: 1850, y: 5350 },
      ],
      speed: 128,
      coneLen: 360,
      coneHalf: 0.46,
      pingRadius: 265,
      color: BUREAU_STATIC,
      quips: [
        "WEST CHANNEL BREACH. Towing suspect to Bureau soundproof holding.",
      ],
    },
    {
      id: "static_c",
      name: "CARRIER-2",
      kind: "jammer",
      portrait: "vale",
      minRelays: 1,
      waypoints: [
        { x: 2894, y: 3371 },
        { x: 6306, y: 3371 },
        { x: 6306, y: 4043 },
        { x: 2894, y: 4043 },
      ],
      speed: 150,
      coneLen: 340,
      coneHalf: 0.44,
      pingRadius: 245,
      color: BUREAU_AMBER,
      quips: [
        "Overpass radar ping hit 100%! Time for some acoustic silence.",
      ],
    },
    {
      id: "cove_watch",
      name: "COVE WATCH",
      kind: "sweep",
      portrait: "siren",
      minRelays: 1,
      waypoints: [
        { x: 3600, y: 6050 },
        { x: 5200, y: 6050 },
        { x: 5200, y: 6750 },
        { x: 3600, y: 6750 },
      ],
      speed: 132,
      coneLen: 365,
      coneHalf: 0.47,
      pingRadius: 275,
      color: BUREAU_STATIC,
      quips: [
        "SOUTH HARBOR PING LOCK. Return to shore after your chamber visit.",
      ],
    },
    {
      id: "warden03",
      name: "WARDEN 03",
      kind: "jammer",
      portrait: "mute",
      minRelays: 2,
      waypoints: [
        { x: 2894, y: 634 },
        { x: 6306, y: 634 },
        { x: 6306, y: 1686 },
        { x: 2894, y: 1686 },
      ],
      speed: 154,
      coneLen: 345,
      coneHalf: 0.44,
      pingRadius: 250,
      color: BUREAU_STATIC,
      quips: [
        "Active relays triggered Highlands lockdown. Report to the chamber.",
      ],
    },
    {
      id: "east_mid",
      name: "STATIC-8",
      kind: "jammer",
      portrait: "vale",
      minRelays: 3,
      waypoints: [
        { x: 6306, y: 1686 },
        { x: 9660, y: 1686 },
        { x: 9660, y: 3371 },
        { x: 6306, y: 3371 },
      ],
      speed: 156,
      coneLen: 345,
      coneHalf: 0.44,
      pingRadius: 250,
      color: BUREAU_AMBER,
      quips: [
        "East Midtown radar ping locked! Off to Holding Bay 01.",
      ],
    },
    {
      id: "quietvan",
      name: "QUIET VAN",
      kind: "jammer",
      portrait: "vale",
      minRelays: 4,
      waypoints: [
        { x: 1220, y: 2134 },
        { x: 2894, y: 2134 },
        { x: 2894, y: 4043 },
        { x: 1220, y: 4043 },
      ],
      speed: 158,
      coneLen: 350,
      coneHalf: 0.45,
      pingRadius: 255,
      color: BUREAU_AMBER,
      quips: [
        "Westside noise sweep complete. Loading contraband headphones now.",
      ],
    },
    {
      id: "sonar9",
      name: "SONAR-9",
      kind: "sweep",
      portrait: "siren",
      minRelays: 5,
      waypoints: [
        { x: 5750, y: 4860 },
        { x: 8450, y: 4860 },
        { x: 8450, y: 6100 },
        { x: 5750, y: 6100 },
      ],
      speed: 138,
      coneLen: 380,
      coneHalf: 0.48,
      pingRadius: 290,
      color: BUREAU_STATIC,
      quips: [
        "EAST BAY LOCK. Five active stems exceeded maritime tolerance.",
      ],
    },
    {
      id: "outer_rim",
      name: "ECHO-0",
      kind: "jammer",
      portrait: "mute",
      minRelays: 5,
      waypoints: [
        { x: 1220, y: 634 },
        { x: 4600, y: 634 },
        { x: 4600, y: 1686 },
        { x: 1220, y: 1686 },
      ],
      speed: 162,
      coneLen: 355,
      coneHalf: 0.45,
      pingRadius: 260,
      color: BUREAU_STATIC,
      quips: [
        "Upper Terrace sweep complete. Silence restored.",
      ],
    },
  ];

  // Outer Wilds–inspired Clue Board connecting existing city-expansion.js records & exhibits!
  const CLUES = [
    {
      id: "copper-exchange", source: "landmark", x: 175, y: 185,
      title: "Repair Tag", where: "Copper Night Market", color: "#ffc284",
      summary: "All six relays received the exact same replacement switch on the same night.",
      hint: "Inspect Tape Exchange inside Copper Night Market.",
    },
    {
      id: "quay-ledger", source: "landmark", x: 485, y: 145,
      title: "Harbor Ledger", where: "East Breakwater", color: "#81ded8",
      summary: "Six crates marked 'sound gear' actually held Bureau limiter switches. Return page missing.",
      hint: "Check Harbor Dispatch on the East Breakwater quay.",
    },
    {
      id: "east-archive", source: "exhibit", x: 255, y: 405,
      title: "Archive Tape", where: "Record Archive (Interior)", color: "#ffbd80",
      summary: "Old recordings name all six operators; the newest filing lists only one unnamed office.",
      hint: "Enter Record Archive south of Copper Night Market.",
    },
    {
      id: "east-dispatch", source: "exhibit", x: 525, y: 390,
      title: "Night Ferry Log", where: "Dispatch Office (Interior)", color: "#81ded8",
      summary: "Ferry crews stayed running on signal lamps after midnight radio silence began.",
      hint: "Enter Dispatch Office on East Breakwater.",
    },
    {
      id: "needle-test", source: "landmark", x: 805, y: 180,
      title: "Test Cut Vinyl", where: "Needle Island", color: "#ffb185",
      summary: "Leaked recording: a Bureau voice orders operators off the air after midnight.",
      hint: "Sail or ferry to Needle Island to find Test Groove.",
    },
    {
      id: "needle-workroom", source: "exhibit", x: 785, y: 405,
      title: "Press Notes", where: "Needle Press Workroom", color: "#ffd166",
      summary: "Two copies of the leaked test cut were pressed — one kept safely outside the city.",
      hint: "Enter Needle Press Workroom on Needle Island.",
    },
    {
      id: "quiet-hq", source: "derived", x: 500, y: 270,
      title: "Evidence for the Broadcast", where: "00.00 FM Spire", color: "#ff85bc",
      summary: "The Far Lantern master recording identifies who ordered the shutdown. The harbor ledger and Needle Island test cut can also support the broadcast.",
      hint: "Recover the master recording in Lead, or find the Harbor Ledger and the Needle Island Test Cut.",
    },
  ];

  const CLUE_EDGES = [
    ["copper-exchange", "quay-ledger"],
    ["copper-exchange", "east-archive"],
    ["quay-ledger", "east-dispatch"],
    ["quay-ledger", "quiet-hq"],
    ["needle-test", "needle-workroom"],
    ["needle-test", "quiet-hq"],
  ];

  function spawnUnit(def) {
    return {
      def,
      idx: 0,
      x: def.waypoints[0].x,
      y: def.waypoints[0].y,
      angle: 0,
      lure: null,
      alert: false,
      alertBeam: false,
      sweepPhase: 0,
      pingPhase: Math.random(),
    };
  }

  function createState() {
    return {
      jam: 0,
      hum: 0,
      hitCd: 0,
      spottedName: "",
      removedIds: new Set(),
      units: PATROL_DEFS.filter((d) => (d.minRelays || 0) === 0).map(spawnUnit),
    };
  }

  // Scale active land & harbor patrols dynamically with the number of connected relays!
  function syncPatrolCount(state, capturedCount, broadcasted) {
    if (!state) return;
    if (broadcasted) { state.units = []; return; }
    const activeIds = new Set(state.units.map((u) => u.def.id));
    state.units = state.units.filter((u) => !state.removedIds?.has(u.def.id) && (u.def.minRelays || 0) <= capturedCount);
    for (const def of PATROL_DEFS) {
      if (state.removedIds?.has(def.id)) continue;
      if ((def.minRelays || 0) <= capturedCount && !activeIds.has(def.id)) {
        state.units.push(spawnUnit(def));
      }
    }
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // Horn / Foghorn lure: draws any Bureau patrol within range toward the echo!
  function lure(state, x, y, radius = 640) {
    let lured = null;
    for (const u of state.units) {
      if (Math.hypot(u.x - x, u.y - y) <= radius) {
        u.lure = { x, y, timer: 4.8 };
        lured = u.def;
      }
    }
    return lured;
  }

  function update(state, dt, player, opts) {
    const { activeInterior, mode } = opts;
    if (state.hitCd > 0) state.hitCd = Math.max(0, state.hitCd - dt);
    let maxProx = 0;
    let spottedBy = null;
    let fastLock = false;
    // Patrol radar pings detect the player even if audio is muted (never during interiors/challenges/cooldown).
    const canDetect = mode === "roam" && !activeInterior && !opts.inChallenge && !opts.warpBusy && state.hitCd <= 0;

    for (const u of state.units) {
      const def = u.def;
      let tx, ty, spd = def.speed;
      if (u.lure && (u.lure.timer -= dt) > 0) {
        tx = u.lure.x; ty = u.lure.y; spd = def.speed * 0.85;
      } else {
        u.lure = null;
        const wp = def.waypoints[u.idx];
        tx = wp.x; ty = wp.y;
        if (Math.hypot(tx - u.x, ty - u.y) < 18) {
          u.idx = (u.idx + 1) % def.waypoints.length;
        }
      }
      const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
      if (d > 6) {
        const step = Math.min(d, spd * dt);
        u.x += (dx / d) * step;
        u.y += (dy / d) * step;
        const desired = Math.atan2(dy, dx);
        u.angle += normAngle(desired - u.angle) * Math.min(1, dt * 4.5);
      }
      u.sweepPhase += dt * 1.4;
      u.pingPhase = ((u.pingPhase || 0) + dt * 0.62) % 1;
      const scanAngle = u.angle + Math.sin(u.sweepPhase) * 0.34;
      u.scanAngle = scanAngle;

      // Distance for Bureau detuned AM hum, 360° radar ping ring & high-gain forward beam detection!
      const pdx = player.x - u.x, pdy = player.y - u.y, pd = Math.hypot(pdx, pdy);
      if (!activeInterior && pd < 600) {
        maxProx = Math.max(maxProx, 1 - pd / 600);
      }
      const pingR = def.pingRadius || 235;
      let inPing = false, inBeam = false;
      if (canDetect) {
        if (pd <= pingR) inPing = true;
        if (pd < def.coneLen) {
          const pa = Math.atan2(pdy, pdx);
          if (Math.abs(normAngle(pa - scanAngle)) <= def.coneHalf) inBeam = true;
        }
      }
      const inside = inPing || inBeam;
      u.alert = inside;
      u.alertBeam = inBeam || pd <= 110;
      if (inside) {
        spottedBy = u;
        if (u.alertBeam) fastLock = true;
      }
    }

    if (spottedBy) {
      state.jam = Math.min(1, state.jam + dt * (fastLock ? 0.95 : 0.64));
      state.spottedName = spottedBy.def.name;
    } else {
      state.jam = Math.max(0, state.jam - dt * 0.48);
      if (state.jam <= 0.02) state.spottedName = "";
    }
    state.hum = Math.min(1, Math.max(maxProx * 0.65, state.jam));

    if (state.jam >= 1 && spottedBy) {
      state.jam = 0;
      state.spottedName = "";
      state.hitCd = 4.5;
      const a = Math.atan2(player.y - spottedBy.y, player.x - spottedBy.x);
      return { caught: spottedBy.def, pushX: Math.cos(a) * 145, pushY: Math.sin(a) * 145 };
    }
    return null;
  }

  function drawPatrolField(ctx, u, bounds, now, eco) {
    const def = u.def;
    const pingR = def.pingRadius || 235;
    const cull = Math.max(def.coneLen, pingR) + 54;
    if (u.x + cull < bounds.minX || u.x - cull > bounds.maxX || u.y + cull < bounds.minY || u.y - cull > bounds.maxY) return;

    const pp = u.pingPhase || 0;
    const isAlert = !!u.alert;
    const isBeamAlert = !!u.alertBeam && isAlert;
    const isLure = !!u.lure && !isAlert;
    const ringRgb = isAlert ? "255, 96, 80" : isLure ? "128, 232, 238" : "255, 196, 98";
    const coneRgb = isBeamAlert ? "255, 92, 76" : isAlert ? "255, 148, 92" : isLure ? "128, 232, 238" : "255, 224, 152";

    // 1. Ground-plane 360° radar ping perimeter (slower lock zone)
    ctx.save();
    ctx.translate(u.x, u.y);
    if (!eco) {
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, pingR);
      grad.addColorStop(0, `rgba(${ringRgb}, ${isAlert ? 0.17 : 0.08})`);
      grad.addColorStop(0.75, `rgba(${ringRgb}, ${isAlert ? 0.11 : 0.045})`);
      grad.addColorStop(1, `rgba(${ringRgb}, ${isAlert ? 0.22 : 0.1})`);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = `rgba(${ringRgb}, ${isAlert ? 0.12 : 0.055})`;
    }
    ctx.beginPath();
    ctx.arc(0, 0, pingR, 0, Math.PI * 2);
    ctx.fill();

    // Dashed outer perimeter + crisp 4-cardinal range ticks
    ctx.strokeStyle = `rgba(${ringRgb}, ${isAlert ? 0.85 : isLure ? 0.56 : 0.48})`;
    ctx.lineWidth = isAlert ? 2.1 : 1.7;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, pingR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (pingR - 9), Math.sin(a) * (pingR - 9));
      ctx.lineTo(Math.cos(a) * (pingR + 4), Math.sin(a) * (pingR + 4));
      ctx.stroke();
    }

    // Dual expanding sonar ripples (1 lightweight outline in Eco so timing remains readable!)
    const ringCount = eco ? 1 : 2;
    for (let i = 0; i < ringCount; i++) {
      const ph = (pp + i * 0.5) % 1;
      const waveR = 16 + ph * (pingR - 16);
      ctx.beginPath();
      ctx.arc(0, 0, waveR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${ringRgb}, ${((isAlert ? 0.72 : 0.46) * (1 - ph)).toFixed(3)})`;
      ctx.lineWidth = eco ? 1.5 : 2.1;
      ctx.stroke();
    }

    // Subtle 360° phosphor rotating sweep arm
    if (!eco) {
      const sweepAng = (now * 2.1 + (u.sweepPhase || 0) * 0.35) % (Math.PI * 2);
      ctx.fillStyle = `rgba(${ringRgb}, ${isAlert ? 0.14 : 0.08})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, pingR, sweepAng - 0.38, sweepAng);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(${ringRgb}, ${isAlert ? 0.62 : 0.34})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweepAng) * pingR, Math.sin(sweepAng) * pingR);
      ctx.stroke();
    }
    ctx.restore();

    // 2. High-gain forward search beam (fast lock zone — visually distinct from 360° ping!)
    const scanAngle = u.scanAngle ?? u.angle;
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.rotate(scanAngle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, def.coneLen, -def.coneHalf, def.coneHalf);
    ctx.closePath();
    if (!eco) {
      const cGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, def.coneLen);
      cGrad.addColorStop(0, `rgba(${coneRgb}, ${isBeamAlert ? 0.44 : 0.28})`);
      cGrad.addColorStop(0.65, `rgba(${coneRgb}, ${isBeamAlert ? 0.26 : 0.15})`);
      cGrad.addColorStop(1, `rgba(${coneRgb}, 0.04)`);
      ctx.fillStyle = cGrad;
    } else {
      ctx.fillStyle = `rgba(${coneRgb}, ${isBeamAlert ? 0.28 : 0.15})`;
    }
    ctx.fill();

    // Crisp leading beam rims + midpoint range arc
    ctx.strokeStyle = `rgba(${coneRgb}, ${isBeamAlert ? 0.9 : isAlert ? 0.72 : 0.56})`;
    ctx.lineWidth = isBeamAlert ? 2.2 : 1.7;
    ctx.stroke();

    ctx.strokeStyle = `rgba(${coneRgb}, ${isBeamAlert ? 0.52 : 0.28})`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, def.coneLen * 0.55, -def.coneHalf * 0.94, def.coneHalf * 0.94);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tip chevron along beam axis so fast-lock direction reads at a glance
    ctx.strokeStyle = `rgba(${coneRgb}, ${isBeamAlert ? 0.92 : 0.62})`;
    ctx.lineWidth = 1.8;
    const tip = def.coneLen - 16;
    ctx.beginPath();
    ctx.moveTo(tip - 8, -8);
    ctx.lineTo(tip, 0);
    ctx.lineTo(tip - 8, 8);
    ctx.stroke();
    ctx.restore();
  }

  function drawPatrolUnit(ctx, u, bounds, now, eco, player = null, jamPct = 0) {
    const def = u.def;
    const pingR = def.pingRadius || 235;
    const cull = Math.max(def.coneLen, pingR) + 54;
    if (u.x + cull < bounds.minX || u.x - cull > bounds.maxX || u.y + cull < bounds.minY || u.y - cull > bounds.maxY) return;

    const isAlert = !!u.alert;
    const isLure = !!u.lure && !isAlert;

    // Subtle rooftop-piercing warning perimeter & lock tether when player is inside/near alert
    if (player && isAlert) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 96, 80, 0.32)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(u.x, u.y, pingR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 118, 92, 0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(u.x, u.y - 6);
      ctx.lineTo(player.x, player.y - (player.z || 0) - 14);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Grounded contact shadow + crisp vehicle sprite
    const bobY = def.kind === "sweep" ? Math.sin(now * 2.1) * 2 : 0;
    ctx.save();
    ctx.translate(u.x, u.y + bobY);
    ctx.rotate(u.angle);
    ctx.fillStyle = "rgba(7, 5, 16, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 6, 31, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    if (window.CityArt?.vehicle) {
      ctx.drawImage(window.CityArt.vehicle(def.kind, def.color), -34, -20, 68, 40);
    } else {
      ctx.fillStyle = BUREAU_DARK; ctx.fillRect(-24, -12, 48, 24);
      ctx.strokeStyle = def.color; ctx.lineWidth = 2; ctx.strokeRect(-24, -12, 48, 24);
    }
    ctx.restore();

    // High-contrast status badge + circular capture-lock gauge when alert
    ctx.save();
    ctx.textAlign = "center";
    if (isAlert || isLure) {
      const bx = u.x, by = u.y - 35;
      ctx.fillStyle = "rgba(20, 15, 34, 0.92)";
      ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isAlert ? "rgba(255, 118, 92, 0.35)" : "#ffe06e";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (isAlert && jamPct > 0.01) {
        ctx.strokeStyle = "#ff5c4c";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(bx, by, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, jamPct));
        ctx.stroke();
      }
      ctx.font = "800 11px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
      ctx.fillStyle = isAlert ? "#ff765c" : "#ffe06e";
      ctx.fillText(isAlert ? "!" : "?", bx, by + 4);
    } else {
      ctx.font = "700 8.5px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
      const tw = ctx.measureText(def.name).width;
      const pw = tw + 10, ph = 14, px = u.x - pw / 2, py = u.y - 35;
      ctx.fillStyle = "rgba(18, 14, 30, 0.78)";
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = eco ? "rgba(255, 189, 89, 0.4)" : "rgba(255, 189, 89, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = "#ebe6f2";
      ctx.fillText(def.name, u.x, py + 10);
    }
    ctx.restore();
  }

  function drawPatrol(ctx, u, bounds, now, eco, player = null, jamPct = 0) {
    drawPatrolField(ctx, u, bounds, now, eco);
    drawPatrolUnit(ctx, u, bounds, now, eco, player, jamPct);
  }

  function drawPoster(ctx, poster, tagged, bounds, now) {
    if (poster.x + 36 < bounds.minX || poster.x - 36 > bounds.maxX || poster.y + 36 < bounds.minY || poster.y - 36 > bounds.maxY) return;
    ctx.save();
    ctx.translate(poster.x, poster.y);
    // Wooden/steel sign backing + subtle shadow
    ctx.fillStyle = "rgba(8, 6, 18, 0.48)"; ctx.fillRect(-11, 2, 24, 7);
    ctx.fillStyle = "#2b2a36"; ctx.fillRect(-12, -26, 24, 28);
    if (tagged) {
      // Tagged with vibrant 00.00 FM sticker!
      ctx.fillStyle = "#ff85bc"; ctx.fillRect(-10, -24, 20, 22);
      ctx.fillStyle = "#17142a"; ctx.fillRect(-8, -19, 16, 6);
      ctx.fillStyle = "#d4ee91"; ctx.font = "700 6px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("00.00", 0, -14);
      ctx.fillStyle = "#fff4cf"; ctx.fillRect(-5, -10, 10, 5);
    } else {
      // Smug monochrome Dead Air Bureau "QUIET HOURS" flyer!
      const flick = Math.sin(now * 5 + poster.x) > 0.7 ? "#fff" : "#d8dce6";
      ctx.fillStyle = "#3a3946"; ctx.fillRect(-10, -24, 20, 22);
      ctx.strokeStyle = BUREAU_AMBER; ctx.lineWidth = 1.2; ctx.strokeRect(-10, -24, 20, 22);
      ctx.fillStyle = flick; ctx.fillRect(-7, -20, 14, 3);
      ctx.fillStyle = BUREAU_AMBER; ctx.fillRect(-6, -14, 12, 2);
      ctx.fillStyle = "#8a8c9c"; ctx.fillRect(-7, -9, 14, 2);
      ctx.fillRect(-5, -5, 10, 2);
    }
    ctx.restore();
  }

  function isClueFound(clue, gameState) {
    if (clue.source === "landmark") return !!gameState.landmarks?.[clue.id];
    if (clue.source === "exhibit") return !!gameState.exhibits?.[clue.id];
    if (clue.source === "derived") return hasBroadcastEvidence(gameState);
    return false;
  }

  function hasBroadcastEvidence(gameState) {
    return !!(gameState.evidence?.["lead-master-recording"] ||
      (gameState.landmarks?.["quay-ledger"] && gameState.landmarks?.["needle-test"]));
  }

  function clueCount(gameState) {
    return CLUES.filter((c) => c.source !== "derived" && isClueFound(c, gameState)).length;
  }

  function listenersCount(gameState, capturedCount) {
    const tagged = POSTERS.filter((p) => gameState.posters?.[p.id]).length;
    return 120 + capturedCount * 1150 + tagged * POSTER_LISTENERS +
      (gameState.broadcasted ? 12000 : 0) + (gameState.evidenceAired ? 3600 : 0);
  }

  function drawClueBoard(canvas, gameState, selectedId) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const byId = new Map(CLUES.map((c) => [c.id, c]));
    // Draw yarn edges connecting clues!
    for (const [aId, bId] of CLUE_EDGES) {
      const a = byId.get(aId), b = byId.get(bId);
      const af = isClueFound(a, gameState), bf = isClueFound(b, gameState);
      ctx.save();
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineCap = "round";
      if (af && bf) {
        ctx.strokeStyle = "#4b2026"; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = "#d9474e"; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = "#ffad91"; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.8;
      } else {
        ctx.strokeStyle = "#bf5960a6"; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
      }
      ctx.stroke();
      ctx.restore();
    }

    const hits = [];
    for (const c of CLUES) {
      const found = isClueFound(c, gameState);
      const sel = c.id === selectedId;
      const cw = c.source === "derived" ? 196 : 168, ch = c.source === "derived" ? 78 : 66;
      const rx = c.x - cw / 2, ry = c.y - ch / 2;
      ctx.fillStyle = "#34201787"; ctx.fillRect(rx + 4, ry + 5, cw, ch);
      ctx.fillStyle = found ? "#f8e5bb" : "#d9c29c"; ctx.fillRect(rx, ry, cw, ch);
      ctx.strokeStyle = sel ? "#792b34" : "#976745";
      ctx.lineWidth = sel ? 3 : 2; ctx.strokeRect(rx, ry, cw, ch);
      // Pin tack
      ctx.fillStyle = found ? "#9b3437" : "#7b695a";
      ctx.beginPath(); ctx.arc(c.x, ry + 4, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#472922";
      ctx.font = "700 12px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
      ctx.fillText(found ? c.title.toUpperCase() : "UNKNOWN LEAD", c.x, c.y - 4);
      ctx.fillStyle = "#674735";
      ctx.font = "10.5px ui-rounded, 'Hiragino Maru Gothic ProN', 'Fredoka', 'Arial Rounded MT Bold', sans-serif";
      ctx.fillText(found ? c.where : "Investigate the city", c.x, c.y + 16);
      hits.push({ clue: c, rx, ry, w: cw, h: ch, found });
    }
    return hits;
  }

  return {
    POSTERS, PATROL_DEFS, CLUES, POSTER_LISTENERS,
    createState, syncPatrolCount, lure, update, drawPatrol, drawPatrolField, drawPatrolUnit, drawPoster,
    isClueFound, hasBroadcastEvidence, clueCount, listenersCount, drawClueBoard,
  };
})();
