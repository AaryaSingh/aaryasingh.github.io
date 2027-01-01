# Pirate Radio City

Open [city.html](../city.html) and start the radio. Restore six relays, then return to the 00.00 FM Spire to start the broadcast.

## Where to make changes

| Area | Files |
| --- | --- |
| Game entry and layout | [city.html](../city.html), [city.js](../assets/city/city.js), and [city.css](../assets/city/city.css) wire the page, simulation, input, and display together. |
| World | [world/](../assets/city/world/) defines districts, quests, terrain, collision, and travel stops. Terrain geometry is shared by collision, rendering, and the atlas. |
| Rendering | [render/](../assets/city/render/) draws sprites, ground tiles, interiors, the local map, and the atlas. |
| Gameplay | [gameplay/](../assets/city/gameplay/) contains relay tuning, Bureau patrols and the Anechoic Chamber, races, player motion, and Tape Runner. |
| Audio | [city-audio.js](../assets/city/city-audio.js) runs the Web Audio clock, stem charts, and sound effects. |
| Saved progress | [city-save.js](../assets/city/city-save.js) defines saved state and migrates older formats. |

Scripts load in the order listed in `city.html`. The world scripts initialize the map before the rest of the game starts. The save script uses the world and Bureau definitions.

## Local checks

- Start at the plaza. Check the clock, shop doors, and West Gantry Pier lights. Drive east at 2560 × 1440 and check for gaps in both High and Eco modes.
- Open the atlas with M. Set a waypoint and visit a station or ferry stop. On a phone, check that the joystick and Dash remain usable with the local map open. Dock and board the boat again.
- Follow the night bus near Copper Night Market for the arpeggio quest. Run the buoys from Central Pier for the bass coil, or race SIREN-4 from West Cargo Pier for the Valve Bell. Press R to restart or Esc to leave.
- Find the field records at Copper Night Market, East Breakwater, and Needle Island. Check their entries in the atlas.
- Play Tape Runner in Sky Arcade. After the broadcast, get the jetpack from Springstep Kicks. Hold J or Fly to take off, then release to land and refill.

The [graphics study](../city-study/index.html) documents the historical prototype and its archived patch.
