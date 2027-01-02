/* Routes and rules for challenges that run in the city view. */
"use strict";

window.CityChallenges = (() => {
  const BUS_SPEED = 325;
  const BUS_TIME_LIMIT = 58;
  const BUS_BANDS = ["Amber", "Cyan"];
  const BUS_RADIUS = 165;
  const LOCK_SECONDS = 0.65;
  const SYNC_COOLDOWN = 2.4;
  const busLaunch = { x: 9900, y: 2740, angle: 0 };
  const GATE_WIDTH = 156;
  const BUOY_COLOR = "#91e9ed";
  const BUS_COLOR = "#ffbd80";
  const CAR_RACE_COLOR = "#ff85bc";
  const BOAT_RACE_COLOR = "#ffd166";
  const RIVAL_AMBER = "#ffbd59";
  const CAR_GATE_WIDTH = 190;
  const BOAT_RACE_GATE_WIDTH = 142;
  const RIVAL_CAR_SPEED = 285;
  const RIVAL_BOAT_SPEED = 220;

  const carLaunch = { x: 2950, y: 4043, angle: Math.PI };
  const carGatePositions = [
    { x: 2480, y: 4043 }, { x: 2086, y: 4043 }, { x: 1670, y: 4043 },
    { x: 1220, y: 4043 }, { x: 1220, y: 3690 }, { x: 1220, y: 3371 },
    { x: 1045, y: 3371 },
  ];
  const boatRaceLaunch = { x: 960, y: 4580, angle: Math.PI / 2 };
  const boatRacePositions = [
    { x: 850, y: 4790 }, { x: 640, y: 5070 }, { x: 590, y: 5400 },
    { x: 645, y: 5700 }, { x: 870, y: 5890 }, { x: 1180, y: 5920 },
    { x: 1510, y: 5915 }, { x: 1700, y: 5760 }, { x: 1660, y: 5600 },
  ];

  function buildGates(positions, startPoint) {
    let distance = 0;
    return positions.map((point, index) => {
      const previous = positions[index - 1] || startPoint;
      const length = Math.hypot(point.x - previous.x, point.y - previous.y) || 1;
      distance += length;
      return { ...point, length, distance, dx: (point.x - previous.x) / length, dy: (point.y - previous.y) / length };
    });
  }

  function buildSchedule(path, speed) {
    const legs = [];
    let total = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const seconds = Math.hypot(b.x - a.x, b.y - a.y) / speed;
      legs.push({ begin: total, a, b, seconds, angle: Math.atan2(b.y - a.y, b.x - a.x) });
      total += seconds;
    }
    return { legs, total };
  }

  function sampleSchedule(schedule, t) {
    const clamped = Math.max(0, Math.min(schedule.total, t));
    const leg = schedule.legs.find((entry) => clamped <= entry.begin + entry.seconds)
      || schedule.legs[schedule.legs.length - 1];
    const u = Math.min(1, (clamped - leg.begin) / (leg.seconds || 1));
    return {
      x: leg.a.x + (leg.b.x - leg.a.x) * u,
      y: leg.a.y + (leg.b.y - leg.a.y) * u,
      angle: leg.angle,
      progress: clamped / (schedule.total || 1),
      done: t >= schedule.total,
    };
  }

  const busRoute = [
    { x: 9980, y: 2740 },
    { x: 10060, y: 2740, stop: "Noodle Row", fragment: "Phase", symbol: "●", band: 1, lane: 0 },
    { x: 11568, y: 2740 },
    { x: 11568, y: 3060, stop: "Tape Row", fragment: "Carrier", symbol: "◆", band: 0, lane: 1 },
    { x: 11568, y: 3371 },
    { x: 12240, y: 3371, stop: "Dispatch Test" },
    { x: 13398, y: 3371 },
    { x: 13398, y: 3000, stop: "Quay Link", fragment: "Unlock", symbol: "✦", band: 1, lane: 2 },
    { x: 13398, y: 2134 },
    { x: 11630, y: 2134, stop: "Crosstown", fragment: "Clock", symbol: "▣", band: 0, lane: 3 },
    { x: 9388, y: 2134 },
    { x: 9388, y: 2740 },
  ];
  const stops = busRoute.filter((point) => point.fragment);
  const busSchedule = [];
  let lapSeconds = 0;
  for (const [index, point] of busRoute.entries()) {
    const to = busRoute[(index + 1) % busRoute.length];
    const seconds = Math.hypot(to.x - point.x, to.y - point.y) / BUS_SPEED;
    busSchedule.push({ begin: lapSeconds, point, to, seconds });
    lapSeconds += seconds;
  }

  const launch = { x: 4290, y: 4370, angle: Math.PI / 2 };
  const gatePositions = [
    { x: 4290, y: 4520 }, { x: 4205, y: 4750 }, { x: 3950, y: 4920, node: 1 },
    { x: 3650, y: 5180 }, { x: 3680, y: 5500 }, { x: 3930, y: 5800 },
    { x: 4280, y: 5930 }, { x: 4660, y: 5890, node: 2 }, { x: 5040, y: 5715 },
    { x: 5310, y: 5410 }, { x: 5300, y: 5070 }, { x: 5180, y: 4740 },
    { x: 5100, y: 4395, node: 3 }, { x: 4770, y: 4380 }, { x: 4340, y: 4530 },
    { x: 4250, y: 4830 },
  ];
  const gates = buildGates(gatePositions, launch);
  const carGates = buildGates(carGatePositions, carLaunch);
  const boatRaceGates = buildGates(boatRacePositions, boatRaceLaunch);
  const carRivalSchedule = buildSchedule([carLaunch, ...carGatePositions], RIVAL_CAR_SPEED);
  const boatRivalSchedule = buildSchedule([boatRaceLaunch, ...boatRacePositions], RIVAL_BOAT_SPEED);

  function transmitterPatrol(time) {
    const node = gates.find((gate) => gate.node === 2);
    const phase = time * 0.84;
    return { x: node.x + 180 + Math.cos(phase) * 160, y: node.y + Math.sin(phase) * 100,
      angle: Math.atan2(Math.cos(phase) * 100, -Math.sin(phase) * 160) };
  }

  function busAt(time) {
    const lapTime = time % lapSeconds;
    const leg = busSchedule.find((entry) => lapTime < entry.begin + entry.seconds) || busSchedule[0];
    const fraction = (lapTime - leg.begin) / (leg.seconds || 1);
    return {
      x: leg.point.x + (leg.to.x - leg.point.x) * fraction,
      y: leg.point.y + (leg.to.y - leg.point.y) * fraction,
      angle: Math.atan2(leg.to.y - leg.point.y, leg.to.x - leg.point.x),
    };
  }

  function start(kind) {
    if (kind === "bus") {
      return {
        kind, elapsed: 0, countdown: 3, timeLeft: BUS_TIME_LIMIT,
        bus: busAt(0), recorded: new Set(), lock: 0, band: 0, syncCd: 0,
        hazards: [], nextHazard: 1.9, hitCd: 0, wrongBand: false,
      };
    }
    if (kind === "car-race") {
      return {
        kind, elapsed: 0, countdown: 3, crossed: 0, previous: { ...carLaunch },
        rival: { ...sampleSchedule(carRivalSchedule, 0), name: "CLERK VALE", sprite: "jammer" },
        hazards: [], nextHazard: 1.9, hitCd: 0,
      };
    }
    if (kind === "boat-race") {
      return {
        kind, elapsed: 0, countdown: 3, crossed: 0, previous: { ...boatRaceLaunch },
        rival: { ...sampleSchedule(boatRivalSchedule, 0), name: "SIREN-4", sprite: "sweep" },
        hazards: [], nextHazard: 1.7, hitCd: 0,
      };
    }
    return { kind, elapsed: 0, crossed: 0, nodeHold: 0, previous: { ...launch } };
  }

  function lockProgress(run) {
    return Math.min(1, run.lock / LOCK_SECONDS);
  }

  function gatesFor(kind) {
    if (kind === "car-race") return carGates;
    if (kind === "boat-race") return boatRaceGates;
    return gates;
  }

  function gateWidthFor(kind) {
    if (kind === "car-race") return CAR_GATE_WIDTH;
    if (kind === "boat-race") return BOAT_RACE_GATE_WIDTH;
    return GATE_WIDTH;
  }

  function target(run) {
    if (run.kind === "bus") return stops.find((stop) => !run.recorded.has(stop.stop));
    return gatesFor(run.kind)[run.crossed];
  }

  function progress(run, player) {
    const route = gatesFor(run.kind);
    const gate = route[run.crossed];
    if (!gate) return 1;
    const remaining = Math.max(0, Math.min(gate.length,
      (gate.x - player.x) * gate.dx + (gate.y - player.y) * gate.dy));
    return (gate.distance - remaining) / route[route.length - 1].distance;
  }

  // Check where the vehicle's path crosses the gate line. A fast vehicle can cross
  // the line between two rendered frames.
  function gateCrossing(gate, previous, current, width = GATE_WIDTH) {
    const before = (previous.x - gate.x) * gate.dx + (previous.y - gate.y) * gate.dy;
    const after = (current.x - gate.x) * gate.dx + (current.y - gate.y) * gate.dy;
    if (before >= 0 || after < 0) return null;
    const fraction = before / (before - after);
    const x = previous.x + (current.x - previous.x) * fraction;
    const y = previous.y + (current.y - previous.y) * fraction;
    const offset = -(x - gate.x) * gate.dy + (y - gate.y) * gate.dx;
    return Math.abs(offset) <= width / 2 ? fraction : null;
  }

  function update(run, dt, player) {
    if (run.countdown > 0) {
      run.countdown = Math.max(0, run.countdown - dt);
      return null;
    }
    run.elapsed += dt;
    if (run.kind === "bus") {
      run.timeLeft = Math.max(0, BUS_TIME_LIMIT - run.elapsed);
      if (run.timeLeft <= 0) return { failed: true, timeout: true };
      run.bus = busAt(run.elapsed);
      run.hitCd = Math.max(0, (run.hitCd || 0) - dt);
      if (!run.hazards) run.hazards = [];
      if (run.elapsed >= (run.nextHazard || 1.9)) {
        const bx = run.bus.x - Math.cos(run.bus.angle) * 44;
        const by = run.bus.y - Math.sin(run.bus.angle) * 44;
        run.hazards.push({ kind: "jam", x: bx, y: by, r: 24, maxR: 50, life: 4.5, maxLife: 4.5 });
        run.nextHazard = run.elapsed + 2.2;
      }
      for (let i = run.hazards.length - 1; i >= 0; i--) {
        const h = run.hazards[i];
        h.life -= dt;
        h.r = Math.min(h.maxR, h.r + dt * 10);
        if (h.life <= 0) { run.hazards.splice(i, 1); continue; }
        if (!h.hit && run.hitCd <= 0 && Math.hypot(player.x - h.x, player.y - h.y) <= h.r + 14) {
          h.hit = true;
          run.hitCd = 0.85;
          run.lock = 0;
          run.hazardBump = { kind: "jam", x: h.x, y: h.y };
        }
      }
      const next = target(run);
      run.syncCd = Math.max(0, (run.syncCd || 0) - dt);
      if (next) {
        Object.assign(run.bus, { stop: next.stop, fragment: next.fragment, symbol: next.symbol, band: next.band, lane: next.lane });
        const inRange = Math.hypot(player.x - run.bus.x, player.y - run.bus.y) <= BUS_RADIUS;
        run.wrongBand = run.syncCd <= 0 && inRange && run.band !== next.band;
        run.lock = run.syncCd <= 0 && inRange && run.band === next.band ? run.lock + dt : Math.max(0, run.lock - dt * 0.55);
        if (run.lock >= LOCK_SECONDS) {
          run.recorded.add(next.stop);
          run.lock = 0;
          run.syncCd = SYNC_COOLDOWN;
          run.wrongBand = false;
          return { x: run.bus.x, y: run.bus.y, fragment: `${next.symbol} ${next.fragment}`, lane: next.lane,
            complete: run.recorded.size === stops.length, hazard: run.hazardBump || null };
        }
      }
      if (run.hazardBump) { const b = run.hazardBump; run.hazardBump = null; return { hazard: b }; }
      return null;
    }

    const isRace = run.kind === "car-race" || run.kind === "boat-race";
    if (isRace) {
      const sched = run.kind === "car-race" ? carRivalSchedule : boatRivalSchedule;
      // Gentle 0.8s launch grace so the player can get off the line cleanly.
      const rTime = Math.max(0, run.elapsed - 0.8);
      const pos = sampleSchedule(sched, rTime);
      Object.assign(run.rival, pos);
      run.hitCd = Math.max(0, (run.hitCd || 0) - dt);
      if (!run.hazards) run.hazards = [];
      if (run.elapsed >= (run.nextHazard || 2) && !run.rival.done) {
        const bx = run.rival.x - Math.cos(run.rival.angle) * 28;
        const by = run.rival.y - Math.sin(run.rival.angle) * 28;
        if (run.kind === "car-race") {
          run.hazards.push({ kind: "jam", x: bx, y: by, r: 26, maxR: 52, life: 6.0, maxLife: 6.0 });
          run.nextHazard = run.elapsed + 2.4;
        } else {
          run.hazards.push({ kind: "wake", x: bx, y: by, r: 16, maxR: 88, life: 3.4, maxLife: 3.4 });
          run.nextHazard = run.elapsed + 2.1;
        }
      }
      for (let i = run.hazards.length - 1; i >= 0; i--) {
        const h = run.hazards[i];
        h.life -= dt;
        if (h.kind === "wake") h.r = Math.min(h.maxR, h.r + dt * 36);
        else h.r = Math.min(h.maxR, h.r + dt * 10);
        if (h.life <= 0) { run.hazards.splice(i, 1); continue; }
        if (!h.hit && run.hitCd <= 0 && Math.hypot(player.x - h.x, player.y - h.y) <= h.r + 14) {
          h.hit = true;
          run.hitCd = 0.85;
          run.hazardBump = { kind: h.kind, x: h.x, y: h.y };
        }
      }
    }

    const activeGates = gatesFor(run.kind);
    const width = gateWidthFor(run.kind);
    if (run.kind === "car-race") {
      if (run.rival.done) return { failed: true, rivalName: run.rival.name };
      const reached = activeGates.findLastIndex((gate, i) => i >= run.crossed &&
        (gateCrossing(gate, run.previous, player, width) !== null ||
          Math.hypot(player.x - gate.x, player.y - gate.y) <= 72));
      run.previous.x = player.x;
      run.previous.y = player.y;
      if (reached < 0) {
        if (run.hazardBump) { const b = run.hazardBump; run.hazardBump = null; return { hazard: b }; }
        return null;
      }
      run.crossed = reached + 1;
      const gate = activeGates[reached];
      return { x: gate.x, y: gate.y, gate: run.crossed, complete: run.crossed === activeGates.length, hazard: run.hazardBump || null };
    }
    const gate = activeGates[run.crossed];
    if (gate.node) {
      run.previous.x = player.x;
      run.previous.y = player.y;
      const inRange = Math.hypot(player.x - gate.x, player.y - gate.y) < 100;
      const steady = Math.hypot(player.vx || 0, player.vy || 0) < 75;
      const patrol = gate.node === 2 ? transmitterPatrol(run.elapsed) : null;
      run.nodeBlocked = !!patrol && inRange && Math.hypot(player.x - patrol.x, player.y - patrol.y) < 115;
      run.nodeHold = inRange && steady && !run.nodeBlocked ? run.nodeHold + dt : 0;
      if (run.nodeHold < 0.9) return null;
      run.crossed++;
      run.nodeHold = 0;
      return { x: gate.x, y: gate.y, gate: run.crossed, fragment: `Node ${gate.node} off` };
    }
    if (run.kind === "boat-race" && run.rival.done) return { failed: true, rivalName: run.rival.name };
    const fraction = gateCrossing(gate, run.previous, player, width);
    run.previous.x = player.x;
    run.previous.y = player.y;

    if (fraction !== null) {
      run.crossed++;
      return { x: gate.x, y: gate.y, gate: run.crossed, complete: run.crossed === activeGates.length, hazard: run.hazardBump || null };
    }
    if (run.hazardBump) { const b = run.hazardBump; run.hazardBump = null; return { hazard: b }; }
    return null;
  }

  function drawBuoys(ctx, run, bounds) {
    const activeGates = gatesFor(run.kind);
    const width = gateWidthFor(run.kind);
    const baseColor = run.kind === "car-race" ? CAR_RACE_COLOR : run.kind === "boat-race" ? BOAT_RACE_COLOR : BUOY_COLOR;
    const isCar = run.kind === "car-race";
    const from = Math.max(0, run.crossed - 1);
    const to = Math.min(activeGates.length, run.crossed + 3);
    const pulse = (typeof performance !== "undefined" ? performance.now() : 0) * 0.001;
    // Animated flowing chevron course guide pointing cleanly to the next gate!
    ctx.save();
    for (let i = run.crossed; i < to; i++) {
      const gate = activeGates[i];
      const startPt = activeGates[i - 1] || (isCar ? carLaunch : run.rival ? boatRaceLaunch : launch);
      if (Math.max(startPt.x, gate.x) < bounds.minX || Math.min(startPt.x, gate.x) > bounds.maxX ||
          Math.max(startPt.y, gate.y) < bounds.minY || Math.min(startPt.y, gate.y) > bounds.maxY) continue;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = i === run.crossed ? 3 : 2;
      ctx.globalAlpha = i === run.crossed ? 0.56 : 0.2;
      ctx.setLineDash([8, 14]);
      ctx.lineDashOffset = i === run.crossed ? -(pulse * 52) : 0;
      ctx.beginPath(); ctx.moveTo(startPt.x, startPt.y); ctx.lineTo(gate.x, gate.y); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    for (let i = from; i < to; i++) {
      const gate = activeGates[i];
      if (!visible(gate, bounds, width)) continue;
      const active = i === run.crossed;
      const isFinish = i === activeGates.length - 1;
      const light = i < run.crossed ? "#87cda8" : isFinish ? "#ffbd59" : active ? "#fff4d4" : baseColor;
      const leftX = gate.x - gate.dy * width / 2, leftY = gate.y + gate.dx * width / 2;
      const rightX = gate.x + gate.dy * width / 2, rightY = gate.y - gate.dx * width / 2;
      ctx.save();
      ctx.strokeStyle = light;
      ctx.globalAlpha = active ? 0.95 : 0.36;
      ctx.lineWidth = active ? (isFinish ? 5 : 3) : 2;
      ctx.setLineDash(isFinish ? [6, 6] : [9, 6]);
      ctx.beginPath(); ctx.moveTo(leftX, leftY); ctx.lineTo(rightX, rightY); ctx.stroke();
      ctx.setLineDash([]);
      if (active) {
        ctx.globalAlpha = 0.22 + 0.08 * Math.sin(pulse * 6);
        ctx.lineWidth = 18;
        ctx.beginPath(); ctx.moveTo(leftX, leftY); ctx.lineTo(rightX, rightY); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (isCar) {
        paintPylon(ctx, leftX, leftY, light, active, pulse);
        paintPylon(ctx, rightX, rightY, light, active, pulse);
      } else {
        paintBuoy(ctx, leftX, leftY, light, active, pulse);
        paintBuoy(ctx, rightX, rightY, light, active, pulse);
      }
      if (active && gate.node) {
        const ringR = 88 + Math.sin(pulse * 4.5) * 4;
        ctx.fillStyle = "rgba(155, 226, 228, 0.12)";
        ctx.beginPath(); ctx.arc(gate.x, gate.y, 92, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#9be2e4"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(gate.x, gate.y, ringR, 0, Math.PI * 2); ctx.stroke();
        // Progress arc when player steadies over transmitter node
        if (run.nodeHold > 0) {
          ctx.strokeStyle = "#d4ee91"; ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(gate.x, gate.y, 92, -Math.PI / 2, -Math.PI / 2 + Math.min(1, run.nodeHold / 0.9) * Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "#1a2436"; ctx.fillRect(gate.x - 14, gate.y - 14, 28, 26);
        ctx.strokeStyle = "#9be2e4"; ctx.lineWidth = 1.6; ctx.strokeRect(gate.x - 14, gate.y - 14, 28, 26);
        ctx.fillStyle = "#9be2e4"; ctx.fillRect(gate.x - 8, gate.y - 6, 16, 4);
      }
      if (active || (isCar && isFinish)) {
        const signWidth = isCar && isFinish ? 140 : 50;
        ctx.fillStyle = "rgba(18, 15, 34, 0.9)";
        ctx.beginPath(); ctx.roundRect(gate.x - signWidth / 2, gate.y - 38, signWidth, 23, 6); ctx.fill();
        ctx.strokeStyle = light; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = light;
        ctx.font = "bold 11.5px monospace"; ctx.textAlign = "center";
        ctx.fillText(gate.node ? "NODE " + gate.node : isFinish ? (isCar ? "IMPOUND GATE" : "FINISH") : String(i + 1), gate.x, gate.y - 22);
        ctx.translate(gate.x, gate.y);
        ctx.rotate(Math.atan2(gate.dy, gate.dx));
        if (isFinish) {
          const tiles = 14;
          const tile = width / tiles;
          for (let j = 0; j < tiles; j++) {
            const y = -width / 2 + j * tile;
            ctx.fillStyle = j % 2 ? "#231b31" : "#fff4df";
            ctx.fillRect(-10, y, 10, tile + 0.5);
            ctx.fillStyle = j % 2 ? "#fff4df" : "#231b31";
            ctx.fillRect(0, y, 10, tile + 0.5);
          }
        } else {
          const bob = Math.sin(pulse * 7) * 3;
          ctx.beginPath(); ctx.moveTo(-12 + bob, -9); ctx.lineTo(4 + bob, 0); ctx.lineTo(-12 + bob, 9);
          ctx.lineWidth = 3; ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function paintPylon(ctx, x, y, color, active = false, pulse = 0) {
    ctx.fillStyle = "rgba(8,6,18,0.48)"; ctx.beginPath(); ctx.ellipse(x, y + 4, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (active) {
      ctx.fillStyle = `${color}30`; ctx.beginPath(); ctx.arc(x, y - 12, 16 + Math.sin(pulse * 6) * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#1b1428"; ctx.fillRect(x - 10, y - 3, 20, 8);
    ctx.fillStyle = "#2f2442"; ctx.fillRect(x - 6, y - 18, 12, 16);
    ctx.fillStyle = color; ctx.fillRect(x - 5, y - 17, 10, 8);
    ctx.fillStyle = "#fff8df"; ctx.fillRect(x - 3, y - 21, 6, 4);
  }

  function drawTransmitterPatrol(ctx, run, bounds, now) {
    const p = transmitterPatrol(run.elapsed);
    if (!visible(p, bounds, 120)) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    const rg = ctx.createRadialGradient(0, 0, 12, 0, 0, 115);
    rg.addColorStop(0, "rgba(255,189,89,0.18)"); rg.addColorStop(1, "rgba(255,189,89,0.04)");
    ctx.fillStyle = rg; ctx.strokeStyle = "rgba(255,189,89,0.62)"; ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(0, 0, 115, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    const sweep = (now * 2.2) % (Math.PI * 2);
    ctx.fillStyle = "rgba(255,189,89,0.12)";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 115, sweep - 0.45, sweep); ctx.closePath(); ctx.fill();
    ctx.rotate(p.angle);
    ctx.drawImage(CityArt.vehicle("sweep", "#ffbd59"), -34, -20 + Math.sin(now * 2) * 2, 68, 40);
    ctx.restore();
  }

  function drawCargoShip(ctx, run, bounds) {
    const loop = run.rival.progress;
    const x = 1940 - loop * 95, y = 5540 + loop * 60;
    if (!visible({ x, y }, bounds, 165)) return;
    const t = (typeof performance !== "undefined" ? performance.now() : 0) * 0.001;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.32);
    // Water lap ripple & grounded dark hull shadow
    ctx.strokeStyle = "rgba(184,244,255,0.28)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 92 + Math.sin(t * 2) * 3, 44 + Math.sin(t * 2) * 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(6, 14, 28, 0.42)"; ctx.beginPath(); ctx.ellipse(4, 6, 86, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(CityArt.vehicle("sweep", "#ffd49a"), -85, -39, 170, 78);
    for (const [i, color] of ["#996060", "#597386", "#bb9767"].entries()) {
      const cx = -45 + i * 25;
      ctx.fillStyle = "#211c2c"; ctx.fillRect(cx, -13, 23, 25);
      ctx.fillStyle = color; ctx.fillRect(cx + 2, -11, 19, 19);
      ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.fillRect(cx + 3, -10, 2, 16);
      ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(cx + 12, -10, 2, 16);
    }
    // Bridge cabin lights & red/green port/starboard lamps
    ctx.fillStyle = "#ff5c6c"; ctx.beginPath(); ctx.arc(28, -22, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5cf2a4"; ctx.beginPath(); ctx.arc(28, 22, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe5b0"; ctx.fillRect(42, -8, 6, 16);
    ctx.restore();
    ctx.save();
    ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(20, 16, 36, 0.84)";
    ctx.beginPath(); ctx.roundRect(x - 42, y - 59, 84, 16, 7); ctx.fill();
    ctx.strokeStyle = "#ffd49a"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#ffe5b0"; ctx.fillText("CARGO SHIP", x, y - 47.5);
    ctx.restore();
  }

  function drawRival(ctx, run, bounds, now) {
    const r = run?.rival;
    if (run?.hazards?.length) {
      for (const h of run.hazards) {
        if (!visible(h, bounds, h.r + 16)) continue;
        const a = Math.max(0, h.life / h.maxLife);
        ctx.save();
        if (h.kind === "jam") {
          ctx.globalAlpha = h.hit ? a * 0.25 : Math.min(0.92, a * 0.78 + 0.14);
          const hg = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.r);
          hg.addColorStop(0, "rgba(255,189,89,0.28)"); hg.addColorStop(1, "rgba(255,120,76,0.06)");
          ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ffbd59"; ctx.lineWidth = 2.2; ctx.setLineDash([7, 5]);
          ctx.beginPath(); ctx.arc(h.x, h.y, h.r, now * 1.4, now * 1.4 + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = "#261c2e"; ctx.beginPath(); ctx.arc(h.x, h.y, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = Math.sin(now * 10 + h.x) > 0 ? "#ffeb85" : "#ff765c";
          ctx.beginPath(); ctx.arc(h.x, h.y, 3.5, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.globalAlpha = h.hit ? a * 0.2 : Math.min(0.85, a * 0.85);
          ctx.strokeStyle = "#8ec5ff"; ctx.lineWidth = 3.2;
          ctx.setLineDash([9, 7]);
          ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "#e6faff"; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(4, h.r - 8), 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    }
    if (run?.kind === "boat-race") drawCargoShip(ctx, run, bounds);
    if (!r || !visible(r, bounds, 260)) return;
    ctx.save();
    ctx.translate(r.x, r.y + (run.kind === "boat-race" ? Math.sin(now * 2.2) * 2 : 0));
    ctx.rotate(r.angle);
    // Contact shadow + layered amber Bureau searchlight cone
    ctx.fillStyle = "rgba(8,6,18,0.4)"; ctx.beginPath(); ctx.ellipse(0, 5, 32, 16, 0, 0, Math.PI * 2); ctx.fill();
    const lg = ctx.createRadialGradient(14, 0, 8, 14, 0, 150);
    lg.addColorStop(0, "rgba(255, 206, 112, 0.34)"); lg.addColorStop(1, "rgba(255, 189, 89, 0)");
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.arc(14, 0, 150, -0.36, 0.36); ctx.closePath();
    ctx.fillStyle = lg; ctx.fill();
    if (window.CityArt?.vehicle) {
      ctx.drawImage(CityArt.vehicle(r.sprite, RIVAL_AMBER), -34, -20, 68, 40);
    } else {
      ctx.fillStyle = "#262530"; ctx.fillRect(-26, -13, 52, 26);
      ctx.strokeStyle = RIVAL_AMBER; ctx.lineWidth = 2; ctx.strokeRect(-26, -13, 52, 26);
    }
    ctx.restore();
    ctx.save();
    ctx.font = "bold 9.5px monospace"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(22, 16, 36, 0.88)";
    ctx.beginPath(); ctx.roundRect(r.x - 40, r.y - 39, 80, 16, 8); ctx.fill();
    ctx.strokeStyle = RIVAL_AMBER; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = RIVAL_AMBER; ctx.fillText(r.name, r.x, r.y - 27.5);
    ctx.restore();
  }

  function paintBuoy(ctx, x, y, color, active = false, pulse = 0) {
    const rip = 13 + ((pulse * 12) % 8);
    ctx.strokeStyle = "rgba(184,244,255,0.28)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x, y + 3, rip, rip * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    if (active) {
      ctx.fillStyle = `${color}30`; ctx.beginPath(); ctx.arc(x, y - 10, 16 + Math.sin(pulse * 6) * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#102b40"; ctx.fillRect(x - 12, y - 3, 24, 9);
    ctx.fillStyle = "#221b32"; ctx.fillRect(x - 8, y - 11, 16, 12);
    ctx.fillStyle = color; ctx.fillRect(x - 7, y - 10, 14, 8);
    ctx.fillStyle = "#fcf1d7"; ctx.fillRect(x - 4, y - 17, 8, 7);
    ctx.fillStyle = "#613c4d"; ctx.fillRect(x - 7, y - 4, 14, 2);
  }

  function visible(point, bounds, padding) {
    return point.x + padding >= bounds.minX && point.x - padding <= bounds.maxX
      && point.y + padding >= bounds.minY && point.y - padding <= bounds.maxY;
  }

  function drawBusGround(ctx, run, bounds) {
    const pulse = (typeof performance !== "undefined" ? performance.now() : 0) * 0.001;
    if (run?.hazards?.length) {
      for (const h of run.hazards) {
        if (!visible(h, bounds, h.r + 16)) continue;
        const a = Math.max(0, h.life / h.maxLife);
        ctx.save();
        ctx.globalAlpha = h.hit ? a * 0.25 : Math.min(0.92, a * 0.78 + 0.14);
        const hg = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.r);
        hg.addColorStop(0, "rgba(255,189,89,0.28)"); hg.addColorStop(1, "rgba(255,120,76,0.06)");
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffbd59"; ctx.lineWidth = 2.2; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, pulse * 1.6, pulse * 1.6 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#261c2e"; ctx.beginPath(); ctx.arc(h.x, h.y, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = Math.sin(pulse * 10 + h.x) > 0 ? "#ffeb85" : "#ff765c";
        ctx.beginPath(); ctx.arc(h.x, h.y, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    const { bus } = run;
    const next = target(run);
    if (!next || !visible(bus, bounds, BUS_RADIUS + 30)) return;
    ctx.save();
    const matched = run.syncCd <= 0 && run.band === next.band;
    const tint = run.syncCd > 0 ? "#8899bb" : next.band === 1 ? "#91e9ed" : BUS_COLOR;
    const ringCol = run.syncCd > 0 || matched ? tint : "#ff7e8f";
    const rg = ctx.createRadialGradient(bus.x, bus.y, 24, bus.x, bus.y, BUS_RADIUS);
    rg.addColorStop(0, `${ringCol}${run.lock > 0 ? "36" : "18"}`);
    rg.addColorStop(1, `${ringCol}0a`);
    ctx.fillStyle = rg;
    ctx.strokeStyle = ringCol;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -(pulse * 22);
    ctx.lineWidth = matched ? 2.6 : 2;
    ctx.beginPath(); ctx.arc(bus.x, bus.y, BUS_RADIUS, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    if (run.lock > 0) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#d4ee91";
      ctx.beginPath(); ctx.arc(bus.x, bus.y, BUS_RADIUS, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * run.lock / LOCK_SECONDS); ctx.stroke();
    }
    ctx.fillStyle = "rgba(22, 16, 36, 0.9)";
    ctx.beginPath(); ctx.roundRect(bus.x - 50, bus.y - 54, 100, 21, 9); ctx.fill();
    ctx.strokeStyle = tint; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = tint; ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
    ctx.fillText(run.syncCd > 0 ? `SYNC ${run.syncCd.toFixed(1)}s` : `${next.symbol} ${BUS_BANDS[next.band].toUpperCase()}`, bus.x, bus.y - 39.5);
    ctx.restore();
  }

  function drawBus(ctx, bus) {
    const t = (typeof performance !== "undefined" ? performance.now() : 0) * 0.001;
    ctx.save();
    ctx.translate(bus.x, bus.y);
    ctx.rotate(bus.angle);
    ctx.fillStyle = "rgba(10, 7, 22, 0.45)";
    ctx.beginPath(); ctx.roundRect(-45, -14, 92, 34, 8); ctx.fill();
    const hg = ctx.createRadialGradient(40, 0, 6, 40, 0, 108);
    hg.addColorStop(0, "rgba(255, 226, 158, 0.28)"); hg.addColorStop(1, "rgba(255, 220, 140, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(39, -11); ctx.lineTo(118, -32); ctx.lineTo(118, 32); ctx.lineTo(39, 11);
    ctx.closePath(); ctx.fill();
    ctx.drawImage(CityArt.vehicle("bus", BUS_COLOR), -46, -23, 92, 46);
    // Live roof LED marquee & pulsing amber hazard beacons
    ctx.fillStyle = bus.band === 1 ? "#91e9ed" : "#ffd166";
    ctx.fillRect(-16, -6, 30, 3);
    if (bus.stop) {
      const blink = Math.sin(t * 10) > 0;
      ctx.fillStyle = blink ? "#ff5c6c" : "#802838";
      ctx.fillRect(-44, -12, 4, 6); ctx.fillRect(-44, 6, 4, 6);
    }
    ctx.restore();
  }

  function scoreKey(kind) {
    if (kind === "car-race") return kind + "-v3";
    if (kind === "harbor" || kind === "boat-race") return kind + "-v3";
    if (kind === "bus") return kind + "-v3";
    return kind;
  }

  return { start, update, target, progress, lockProgress, drawBuoys, drawRival, drawTransmitterPatrol, drawBusGround, drawBus, stops, scoreKey,
    launch, carLaunch, boatRaceLaunch, busLaunch, gatesFor,
    busColor: BUS_COLOR, busBands: BUS_BANDS, buoyColor: BUOY_COLOR, carRaceColor: CAR_RACE_COLOR, boatRaceColor: BOAT_RACE_COLOR,
    stopCount: stops.length, gateCount: gates.length, carGateCount: carGates.length, boatRaceGateCount: boatRaceGates.length };
})();
