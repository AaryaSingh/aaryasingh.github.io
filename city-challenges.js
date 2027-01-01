/* Routes and rules for challenges that run in the city view. */
"use strict";

window.CityChallenges = (() => {
  const BUS_SPEED = 230;
  const BUS_RADIUS = 116;
  const LOCK_SECONDS = 0.9;
  const GATE_WIDTH = 220;
  const BUOY_COLOR = "#91e9ed";
  const BUS_COLOR = "#ffbd80";

  const busRoute = [
    { x: 9980, y: 2740 },
    { x: 10060, y: 2740, stop: "Noodle Row" },
    { x: 11230, y: 2740 },
    { x: 11230, y: 3020, stop: "Tape Row" },
    { x: 11230, y: 3370 },
    { x: 10030, y: 3370, stop: "Station Street" },
    { x: 9980, y: 3370 },
  ];
  const stops = busRoute.filter((point) => point.stop);
  const busSchedule = [];
  let lapSeconds = 0;
  for (const [index, point] of busRoute.entries()) {
    if (point.stop) {
      busSchedule.push({ begin: lapSeconds, point, to: point, seconds: 5.5, stop: point.stop });
      lapSeconds += 5.5;
    }
    const to = busRoute[(index + 1) % busRoute.length];
    const seconds = Math.hypot(to.x - point.x, to.y - point.y) / BUS_SPEED;
    busSchedule.push({ begin: lapSeconds, point, to, seconds });
    lapSeconds += seconds;
  }

  const launch = { x: 4290, y: 4370, angle: Math.PI / 2 };
  const gatePositions = [
    { x: 4300, y: 4495 }, { x: 4230, y: 4680 }, { x: 4020, y: 4900 },
    { x: 3910, y: 5140 }, { x: 4130, y: 5210 }, { x: 4240, y: 5035 },
    { x: 4260, y: 4840 },
  ];
  const gates = gatePositions.map((point, index) => {
    const previous = gatePositions[index - 1] || launch;
    const length = Math.hypot(point.x - previous.x, point.y - previous.y);
    return { ...point, dx: (point.x - previous.x) / length, dy: (point.y - previous.y) / length };
  });

  function busAt(time) {
    const lapTime = time % lapSeconds;
    const leg = busSchedule.find((entry) => lapTime < entry.begin + entry.seconds);
    if (leg.stop) {
      const index = busRoute.indexOf(leg.point);
      const previous = busRoute[(index + busRoute.length - 1) % busRoute.length];
      return { ...leg.point, angle: Math.atan2(leg.point.y - previous.y, leg.point.x - previous.x) };
    }
    const fraction = (lapTime - leg.begin) / leg.seconds;
    return {
      x: leg.point.x + (leg.to.x - leg.point.x) * fraction,
      y: leg.point.y + (leg.to.y - leg.point.y) * fraction,
      angle: Math.atan2(leg.to.y - leg.point.y, leg.to.x - leg.point.x),
    };
  }

  function start(kind) {
    return kind === "bus"
      ? { kind, elapsed: 0, bus: busAt(0), recorded: new Set(), lock: 0 }
      : { kind, elapsed: 0, crossed: 0, onBeat: 0, previous: { ...launch } };
  }

  function lockProgress(run) {
    return Math.min(1, run.lock / LOCK_SECONDS);
  }

  function target(run) {
    if (run.kind === "bus") return stops.find((stop) => !run.recorded.has(stop.stop));
    return gates[run.crossed];
  }

  // Check where the boat's path crosses the buoy line. A fast boat can cross
  // the line between two rendered frames.
  function gateCrossing(gate, previous, current) {
    const before = (previous.x - gate.x) * gate.dx + (previous.y - gate.y) * gate.dy;
    const after = (current.x - gate.x) * gate.dx + (current.y - gate.y) * gate.dy;
    if (before >= 0 || after < 0) return null;
    const fraction = before / (before - after);
    const x = previous.x + (current.x - previous.x) * fraction;
    const y = previous.y + (current.y - previous.y) * fraction;
    const offset = -(x - gate.x) * gate.dy + (y - gate.y) * gate.dx;
    return Math.abs(offset) <= GATE_WIDTH / 2 ? fraction : null;
  }

  function update(run, dt, player, beat, beatSeconds) {
    run.elapsed += dt;
    if (run.kind === "bus") {
      run.bus = busAt(run.elapsed);
      const stop = run.bus.stop;
      const inRange = stop && !run.recorded.has(stop) &&
        Math.hypot(player.x - run.bus.x, player.y - run.bus.y) <= BUS_RADIUS;
      run.lock = inRange ? run.lock + dt : 0;
      if (run.lock < LOCK_SECONDS) return null;
      run.recorded.add(stop);
      run.lock = 0;
      return { x: run.bus.x, y: run.bus.y, complete: run.recorded.size === stops.length };
    }

    const gate = target(run);
    const fraction = gateCrossing(gate, run.previous, player);
    run.previous.x = player.x;
    run.previous.y = player.y;
    if (fraction === null) return null;
    const crossingBeat = beat - (1 - fraction) * dt / beatSeconds;
    const onBeat = Math.abs(crossingBeat - Math.round(crossingBeat)) <= 0.23 + 1e-9;
    run.crossed++;
    if (onBeat) run.onBeat++;
    return { x: gate.x, y: gate.y, onBeat, complete: run.crossed === gates.length };
  }

  function drawBuoys(ctx, run, bounds, beatPhase) {
    const from = Math.max(0, run.crossed - 1);
    const to = Math.min(gates.length, run.crossed + 3);
    for (let i = from; i < to; i++) {
      const gate = gates[i];
      if (!visible(gate, bounds, GATE_WIDTH)) continue;
      const active = i === run.crossed;
      const pulse = active && (beatPhase < 0.23 || beatPhase > 0.77);
      const light = i < run.crossed ? "#87cda8" : pulse ? "#fff4a6" : BUOY_COLOR;
      const leftX = gate.x - gate.dy * GATE_WIDTH / 2, leftY = gate.y + gate.dx * GATE_WIDTH / 2;
      const rightX = gate.x + gate.dy * GATE_WIDTH / 2, rightY = gate.y - gate.dx * GATE_WIDTH / 2;
      ctx.save();
      ctx.strokeStyle = light;
      ctx.globalAlpha = pulse ? 1 : active ? 0.78 : 0.36;
      ctx.lineWidth = active ? 3 : 2;
      ctx.setLineDash([9, 6]);
      ctx.beginPath(); ctx.moveTo(leftX, leftY); ctx.lineTo(rightX, rightY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      paintBuoy(ctx, leftX, leftY, light);
      paintBuoy(ctx, rightX, rightY, light);
      if (active) {
        ctx.fillStyle = "#18243a";
        ctx.fillRect(gate.x - 13, gate.y - 16, 26, 21);
        ctx.strokeStyle = light;
        ctx.strokeRect(gate.x - 13, gate.y - 16, 26, 21);
        ctx.fillStyle = pulse ? "#fff4a6" : "#eadbc8";
        ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
        ctx.fillText(String(i + 1), gate.x, gate.y - 2);
      }
      ctx.restore();
    }
  }

  function paintBuoy(ctx, x, y, color) {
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
    const point = target(run);
    if (visible(point, bounds, 48)) {
      ctx.save();
      ctx.strokeStyle = BUS_COLOR;
      ctx.lineWidth = 2;
      ctx.strokeRect(point.x - 44, point.y - 23, 88, 46);
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#21182f";
      ctx.fillRect(point.x - 48, point.y + 24, 96, 18);
      ctx.fillStyle = BUS_COLOR;
      ctx.fillText(point.stop, point.x, point.y + 36);
      ctx.restore();
    }
    const { bus } = run;
    if (!bus.stop || run.recorded.has(bus.stop) || !visible(bus, bounds, BUS_RADIUS)) return;
    ctx.save();
    ctx.fillStyle = "#ffbd801b";
    ctx.strokeStyle = BUS_COLOR;
    ctx.setLineDash([6, 9]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bus.x, bus.y, BUS_RADIUS, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    if (run.lock > 0) {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(bus.x, bus.y, BUS_RADIUS, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * run.lock / LOCK_SECONDS); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBus(ctx, bus) {
    ctx.save();
    ctx.translate(bus.x, bus.y);
    ctx.rotate(bus.angle);
    ctx.drawImage(CityArt.vehicle("bus", BUS_COLOR), -46, -23, 92, 46);
    ctx.restore();
  }

  return { start, update, target, lockProgress, drawBuoys, drawBusGround, drawBus, launch,
    busColor: BUS_COLOR, buoyColor: BUOY_COLOR, stopCount: stops.length, gateCount: gates.length };
})();
