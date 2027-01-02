/* Pirate Radio City prologue and finale cutscene scripts. */
"use strict";

window.CityCutscenes = (() => {
  function create({ relayBooth, TOWER, SPAWN, inspectorAtSpire, broadcastReport }) {
    const prologue = [
      {
        stamp: "PROLOGUE · 23:55 · 00.00 FM SPIRE",
        speaker: "DJ STATIC", portrait: "dj", fx: null,
        cam: () => ({ x: TOWER.x, y: TOWER.y - 90 }),
        text: "Mic check, rook! Look out over Pirate Radio City—six districts, six relays, one big glowing Spire tying the whole skyline together.",
      },
      {
        stamp: "23:56 · SUBWAY GRATE (NW)",
        speaker: "CONDUCTOR M.", portrait: "crew", fx: null,
        cam: () => ({ x: relayBooth("drums").x, y: relayBooth("drums").y }),
        text: "Down in the tunnels, Relay 01 drives the midnight drums off the third rail. Trains keep time so the whole block stays awake.",
      },
      {
        stamp: "23:57 · BRASS BELL ISLE",
        speaker: "HORNBLOWER", portrait: "hornblower", fx: null,
        cam: () => ({ x: relayBooth("brass").x, y: relayBooth("brass").y }),
        text: "And out across Grand Harbor, our golden Valve Bell carries the brass anthem clear past the lighthouse! Nothing can hush this bay!",
      },
      {
        stamp: "23:58 · COPPER NIGHT MARKET",
        speaker: "DJ STATIC", portrait: "dj", fx: null,
        cam: () => ({ x: 10200, y: 2850 }),
        text: "Every night at midnight, all six relays lock into 00.00 FM—drums, chords, brass, bass, arp, and lead hitting as one giant song.",
      },
      {
        stamp: "23:59 · SIGNAL INTERRUPTED",
        speaker: "INSPECTOR MUTE", portrait: "mute", fx: "jam", ripple: "#ffbd59", shake: 0.9,
        cam: () => ({ x: TOWER.x, y: TOWER.y - 20 }),
        text: "Attention, unauthorized listeners. By Dead Air Bureau Statute 00-Q, Quiet Hours commence immediately. Cut all six relays to approved hold music.",
      },
      {
        stamp: "00:00",
        speaker: "INSPECTOR MUTE", portrait: "mute", fx: "jam", cutoffStem: "drums", ripple: "#ff765c", sparks: "#ff765c", shake: 0.65,
        cam: () => ({ x: relayBooth("drums").x, y: relayBooth("drums").y }),
        text: "Subway master feed: SEALED. No trains, no kicks, no rhythmic tapping on the platform. Enjoy certified silence.",
      },
      {
        stamp: "00:00",
        speaker: "CLERK VALE", portrait: "vale", fx: "jam", cutoffStem: "chords", ripple: "#ffbd59", sparks: "#ff85bc", shake: 0.55,
        cam: () => ({ x: relayBooth("chords").x, y: relayBooth("chords").y }),
        text: "Wash & Spin's Vintage Tube? Confiscated straight into my sedan! Ugh, I'm already missing lunch over Form 404.",
      },
      {
        stamp: "00:01",
        speaker: "SIREN-4", portrait: "siren", fx: "jam", cutoffStem: "brass", ripple: "#8ec5ff", sparks: "#ffd166", shake: 0.7,
        cam: () => ({ x: relayBooth("brass").x, y: relayBooth("brass").y }),
        text: "HARBOR SWEEP COMPLETE. Valve Bell impounded under Ordinance 88. Brass Bell Isle designated a zero-decibel zone.",
      },
      {
        stamp: "00:01",
        speaker: "CLERK VALE", portrait: "vale", fx: "jam", cutoffStem: "bass", ripple: "#ffbd59", sparks: "#f5b17c", shake: 0.55,
        cam: () => ({ x: relayBooth("bass").x, y: relayBooth("bass").y }),
        text: "Overpass Diner's Sub-Amp Coil is logged on my Bureau manifest. Low end is officially above the municipal rumble limit!",
      },
      {
        stamp: "00:01",
        speaker: "INSPECTOR MUTE", portrait: "mute", fx: "jam", cutoffStem: "arp", ripple: "#ff765c", sparks: "#91e9ed", shake: 0.6,
        cam: () => ({ x: relayBooth("arp").x, y: relayBooth("arp").y }),
        text: "Sky Arcade relay: locked behind a rotating cipher. No rapid-fire arpeggios or high scores during Quiet Hours.",
      },
      {
        stamp: "00:02",
        speaker: "CLERK VALE", portrait: "vale", fx: "jam", cutoffStem: "lead", ripple: "#ffbd59", sparks: "#91adff", shake: 0.55,
        cam: () => ({ x: relayBooth("lead").x, y: relayBooth("lead").y }),
        text: "One Quiet Hours poster slapped over Clocktower Vinyl, and the lead relay drops flat to dead air. File your complaint in triplicate.",
      },
      {
        stamp: "00:02 · BUREAU PATROLS ACTIVE",
        speaker: "DJ STATIC", portrait: "dj", fx: null,
        cam: () => ({ x: 4600, y: 2800 }),
        text: "Heads up! Bureau cars and boats sweep 360° radar pings across streets & harbor. Honk [H] to lure them off—every arrest lands you in the Anechoic Chamber, and a 3rd strike knocks a live relay offline!",
      },
      {
        stamp: "00:02 · SIX CREWS WAITING",
        speaker: "DJ STATIC", portrait: "dj", fx: "toggle",
        cam: () => ({ x: relayBooth("chords").x, y: relayBooth("chords").y }),
        text: "Hold music?! Nobody puts this town in beige! Talk to each relay crew, beat Vale and Siren-4 at their own game, and dig up the Bureau's real files!",
      },
      {
        stamp: "00:03 · 00.00 FM SPIRE",
        speaker: "INSPECTOR MUTE", portrait: "mute", fx: null,
        cam: () => ({ x: TOWER.x, y: TOWER.y - 40 }),
        text: "Six silent towers. Zero listeners. Surely one tiny pair of headphones cannot disrupt municipal calm.",
      },
      {
        stamp: "00:03 · YOUR DIAL NOW",
        speaker: "DJ STATIC", portrait: "dj", fx: "unlock", ripple: "#ff85bc", sparks: "#ff85bc",
        cam: () => ({ x: SPAWN.x, y: SPAWN.y - 30 }),
        text: "Your turn, rook! Start at Subway Grate northwest of the plaza—or open the Atlas [M] and pick any relay. Let's blow the Bureau right off this map!",
      },
    ];

    const finale = [
      {
        stamp: "00:00 · ALL SIX RELAYS LIVE", speaker: "DJ STATIC", portrait: "dj", fx: "unlock", ripple: "#d4ee91",
        cam: () => ({ x: TOWER.x, y: TOWER.y - 70 }),
        text: "You're through. Keep those six relays linked. We have one shot before Mute reaches the manual switch.",
      },
      {
        stamp: "00:00 · THE CITY HEARS IT", speaker: "DJ STATIC", portrait: "dj",
        cam: () => ({ x: TOWER.x - 70, y: TOWER.y + 45 }),
        text: broadcastReport,
      },
      {
        stamp: "00:00 · MANUAL OVERRIDE", speaker: "INSPECTOR MUTE", portrait: "mute", fx: "jam", ripple: "#ffbd59",
        cam: () => ({ x: TOWER.x + 35, y: TOWER.y + 18 }),
        text: "The annex is offline. I can still pull every relay through this limiter. Hold the line, Vale.",
      },
      {
        stamp: "00:00 · SIGNAL OVERLOAD", speaker: "CLERK VALE", portrait: "vale", fx: "horn", shake: 0.75,
        cam: () => ({ x: TOWER.x, y: TOWER.y + 100 }),
        text: "Inspector, the needle's already past red. Let go of the switch.",
      },
      {
        stamp: "00:00 · BROADCAST", speaker: "DJ STATIC", portrait: "dj", fx: "explode",
        cam: () => ({ x: inspectorAtSpire.x, y: TOWER.y + 26 }),
        text: "Open the last channel. Send it!",
      },
      {
        stamp: "00:00 · CHANNEL CLEAR", speaker: "INSPECTOR MUTE", portrait: "mute",
        cam: () => ({ x: TOWER.x, y: TOWER.y + 40 }),
        text: "Is this thing still on? Someone tell Vale I found his clipboard.",
      },
      {
        stamp: "00:01 · SUBWAY GRATE", speaker: "CONDUCTOR M.", portrait: "crew", ripple: "#d4ee91",
        cam: () => relayBooth("drums"),
        text: "Midnight train's on beat. Commuters tapping shoes. Good run.",
      },
      {
        stamp: "00:01 · 24H LAUNDROMAT", speaker: "TUMBLE", portrait: "crew", ripple: "#ff85bc",
        cam: () => relayBooth("chords"),
        text: "Even the bubbles are dancing on beat tonight! Noodles are on me for the DJ—extra soft egg.",
      },
      {
        stamp: "00:01 · BRASS BELL ISLE", speaker: "HORNBLOWER", portrait: "hornblower", fx: "unlock", ripple: "#ffd166",
        cam: () => relayBooth("brass"),
        text: "I can hear you from the pier. The bell's ringing again, clear across the harbor.",
      },
      {
        stamp: "00:01 · OVERPASS DINER", speaker: "LATE SHIFT", portrait: "crew", ripple: "#f5b17c",
        cam: () => relayBooth("bass"),
        text: "Long-haulers three counties out just called in requesting 00.00 FM. Refills are free till 6 AM.",
      },
      {
        stamp: "00:01 · SKY ARCADE", speaker: "PIX", portrait: "crew", ripple: "#91e9ed",
        cam: () => relayBooth("arp"),
        text: "I had to put extra stools by Tape Runner. Nobody wants to go home.",
      },
      {
        stamp: "00:01 · CLOCKTOWER VINYL", speaker: "CLERK 09", portrait: "crew", ripple: "#91adff",
        cam: () => relayBooth("lead"),
        text: "People are waiting outside for a copy of the broadcast. I think I'll keep the shop open.",
      },
      {
        stamp: "00:02 · ON AIR", speaker: "DJ STATIC", portrait: "dj", fx: "broadcast", sparks: "#ff85bc", ripple: "#ff85bc",
        cam: () => ({ x: TOWER.x, y: TOWER.y - 26 }),
        text: "You're listening to Pirate Radio City. The crews are in the plaza. Come down when you're ready.",
      },
    ];

    return { prologue, finale };
  }

  return { create };
})();
