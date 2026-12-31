# Voxgaard — The Legend of the Cut Rope

Open Voxgaard.html or index.html in a browser with WebGL 2. All game assets are embedded. Choose New Game the first time. The clock starts when you move, strike or guard. Use Pause to mute the sound or adjust graphics.

Choose **Pause → Deeds** for 65 optional deeds. **Island** holds the original 40 and five Skarvik deeds, **Sagas** holds 20 challenges, and **Titles** shows the badges you have earned. Every deed is open from the start. Use the chevrons on Old Wisdom, The Long Road and Keeper of the Cut Rope to see what remains. Your progress travels with saves and backups. New Game clears it.

Every 10 deeds unlocks a title. Your highest title appears in Pause and Deeds. Banners and chimes celebrate new titles and 25%, 50%, 75% and 100% completion. A title and percentage earned together share one banner. Existing Legends keep their title when the journal grows.

| Deeds | Title |
| ---: | --- |
| 10 | Wanderer |
| 20 | Islander |
| 30 | Shield Bearer |
| 40 | Village Champion |
| 50 | Keeper of the Cut Rope |
| 60 | Legend of Voxgaard |

**What counts toward Sagas**

- Shield Wall counts 10 Viking blocks. Untouched counts five consecutive Viking defeats. Losing health resets both unfinished streaks. Against the Odds compares levels before you receive the kill XP. Blood and Iron and The Thousand Fallen count 500 and 1,000 Viking defeats. Defender of Voxgaard and Guardian of the Realm count five and 25 raids stopped.
- Raven Friend requires both ravens in view together. Golden Fortune requires a sighting of the golden boar. For Old Wisdom, listen to Torvox’s ferryman story at Ember Cove and hear the final Ashwick and Carrying Vox stories from each of the four village elders at 95 trust. Collect all four Cut Rope relics for the Keeper deed. The matching title comes from completing 50 deeds.
- Trusted Among the People requires 100 village trust. Visit the five settlements listed under Villages before island midnight for The Long Road. Each completed return crossing counts toward Across the Dark Water. Silver Tongue tracks spending in village shops. Wealth of a Jarl tracks hacksilver earned through sales and pickups. Spending never reduces that total. Moving silver between your pack, storage and projects earns nothing.
- For Master Angler and Breadwinner, every fish and loaf collected from Rope’s End counts, including batches. A Home Worth Returning To counts 50 completed rests. Faithful to Voxgaard counts 30 distinct local calendar dates with play. Skipping a day is fine. Rest does not advance that counter. For Reopen Voxgaard and continue playing, close and reopen the game, choose Continue and resume play.
- Older saves get credit for evidence they contain, including victories, defenses, known relics and existing silver. Unrecorded actions, streaks and prior play dates cannot be reconstructed. The townsfolk counter tracks 22 introductions including Skarvik residents. Overheard names and the pub crew do not count.

Walk with WASD or push the stick about halfway. Hold V while moving or push the stick to the rim to run. The rim lights up while running. Walking covers 2.4 metres per second and running covers 4.8. Guarding limits movement to 2 metres per second.

## Whispers of Voxgaard

Linger near pairs of villagers, outside the Crooked Horn, or within earshot of a quiet camp. You’ll hear short exchanges as you explore. Some are spoken in English and others use the island’s familiar murmurs. Voices fade with distance and sound muffled behind obstacles. Both kinds of conversation have subtitles, even with sound off. Trust and what you’ve done change what people say.

Under Pause → Whispers, each completed rumor has a place and day. Tap the play icon to hear a recorded exchange again with sound on. A discovery plays once per save, even if another pair knows a different telling. Later news about the same subject replaces the earlier account. An interrupted exchange can be heard again. The seven older camp stories also play once per save, then the Vikings keep talking and laughing around their fires.

Everyday exchanges stay off the page. Each can return after three in-game days. Near dusk, villagers may remind you about the troll if it’s still alive and you’ve already heard about it. This reminder has the same three-day cooldown. Immediate danger calls are unaffected.

## Shield wear, repair and upgrades

Find Ketvox at the blue shield bench on the east side of Stone Bay between 06:00 and 19:00. He repairs any damaged or broken shield for 1 iron and 1 bread when the village is safe. Repairs are available at any village trust. If you hit him, he still refuses until dawn. Upgrades require 50 trust and also restore full durability. Reinforced oak costs 2 iron and 1 bread. Iron-bound costs 4 iron and 2 bread. Successful blocks cost 20% and 40% less stamina respectively than with oak. The final handoff equips your shield. Continue Game resumes unfinished work.

Successful blocks sound different with each tier. Oak gives a hollow knock, reinforced oak lands with a lower thud and iron-bound adds a short metallic ring. Heavy blows sound deeper and louder.

A successful block costs 1 durability. Huscarls, Jarls and the Draugr cost 2, and forest trolls cost 3. Oak has 40 points, reinforced oak 60 and iron-bound 90. The ring around Guard turns yellow at 50% and red at 20%. Open the satchel for exact points. At zero, the last block still protects you but the shield breaks and drops out of view until restored. Older saves begin with full durability for their equipped tier.

## Installation

Run `node build.cjs` and deploy the generated docs folder together. The game and its service worker share a build ID. Each new worker stages the matching HTML for offline launch before offering Update & restart in Pause and on the title screen. The game checks on launch, on reconnect, when the page becomes visible and every 15 minutes while visible.

Serve the docs directory from the site root over HTTPS or localhost. Choose Install Voxgaard on the title screen, then open the installed app and start or continue a game. The welcome pack grants 2 bread and 1 tonic once per local profile. Keep a backup before changing browsers. The service worker caches the game for offline launches. Opening the standalone HTML file directly still works without installation.

## Frame pacing and diagnostics

Set MAX_RENDER_FPS in `pacing.mjs` and run `npm run build`. The default is 60. The independent simulation interval is 1/60 second. Rendering coalesces changes into a single presentation, including the reflection, main scene, composite and weapon passes. Values lower than 60 reduce presentation frequency. The game avoids drawing duplicate unchanged frames.

The previous loop updated and rendered once per callback. Speeds and durations already used seconds, but steering, collision resolution, AI decisions, particles and pose sampling depended on how often the loop ran. Fixed steps now drive those systems along with stamina, combat, the camera, day cycle and village schedules. Input events are handled immediately. The Web Audio clock, wall-clock save dates and three-second active autosave cadence are separate. There is no multiplayer clock or background simulation.

Hidden pages pause and cancel pending callbacks. Resume clears elapsed debt. A visible stall runs at most six ticks (100 ms), dropping any additional whole overdue ticks. Interruptions of 250 ms or more reset timing. These limits prevent a burst of actions on return. The cap governs average frame rate. Displays that cannot divide evenly into 60 present frames at alternating refresh intervals.

For local development, run `node build.cjs --diagnostics`, open index.html and evaluate `window.voxgaardPerformance()` in the console during play. Counters cover active callbacks since entry or resume. They include rendered FPS, updates per second, mean and longest draw interval in milliseconds, and skipped callbacks. Run `npm run build` to restore release files before distributing.

Run `node pacing-test.cjs` for deterministic browser gameplay with controlled callbacks and a draw counter in place of GPU work. Run `node benchmark.cjs` alone for real Chrome WebGL submissions using the earlier game loop in views/land-visual-base and the current loop. Results are in views/pacing-{before,after,rates}.json. Older visual benchmarks measure renderer throughput independently of the gameplay cap.

## Skarvik and the crossing

Follow the cross street east from Eagle’s Peak down to Ember Cove. Talk with Elder Torvox beside the shore fire at level 5 or higher with at least 85 village trust. Before you qualify, he shakes his head if you need both, takes a long puff if you need experience, or studies your sword if you need trust. Once you qualify he lowers his pipe and turns toward the sea. Hearing his story unlocks Jayvox. High trust alone never opens the crossing, including for older saves. Anyone already on Skarvik can still return home.

The pier east of Raven’s Rest is Jayvox’s mooring. He fishes while waiting at either pier. He fishes offshore in the morning. On most days he ties up between 11:00 and 14:00 and again between 17:00 and 20:00. Every fourth day he stays away. After Torvox introduces you, Jayvox charges for the round trip at Raven’s Rest. The fare is 8 hacksilver at 50–69 village trust, 6 at 70–84, 4 at 85–99 and 2 at 100. Below 50 he declines the outward crossing. Bringing Livvox home earns free passage for life, regardless of later trust changes. The Ferryman’s Coin still changes his schedule.

Tip Jayvox 2 hacksilver at either pier for 1 village trust, up to 100. He accepts one tip between dawns. Paying or tipping saves the transaction before the handoff animation. Look around freely during the 20-second ride. The return from Skarvik’s western pier is always available, even with no silver or trust. While you explore, Jayvox adds a fish to his tray every 30 seconds of active play, up to six. He unloads the catch on the mainland.

Skarvik has 12,795 square metres of land. Open Island map from Pause for a local relief map. The map has no objectives. Until introductions, the island trust display uses W for the widow and crossed swords for the warrior. It then uses R for Ragnavox and S for Stenvox. Inventory shows both names, scores and mainland trust. The widow and the warrior remember Ashwick differently. They have daily routines and may leave food, retreat from danger or refuse company.

Skarvik’s five training grounds hold fifteen level 10 instructors and fifteen level 1 recruits. They drill, eat, spar and stand guard. Watch from a distance before moving in. Each yard responds locally, and defeated Vikings stay down. Surviving Vikings keep their wounds across crossings, deaths and saved games. The ferry is always available for a retreat.

Torvox’s granddaughter Livvox disappeared while gathering herbs. Listen to what the people of Skarvik have heard near High Keep. Speak to her through the iron bars at the top of the tower. Talking leaves the gate locked until you choose to open it. Step inside and speak to her again when you’re ready for her to head to the boat. You can bring her home without clearing the entire garrison. After a rescue, travel back with Jayvox and visit the fire in Ember Cove.

Protecting the croft and tower from wolves and rats, sharing bread and fighting the garrison earn personal trust. Stealing fish, smashing crates, striking the residents or searching graves costs trust. The residents forgive a blow at dawn but remember changes to their scores. A barrow vambrace adds five percentage points of damage reduction. A white stag sometimes appears at first light.

The Draugr stirs near the southern stones between midnight and 03:00. Its defeat permanently quiets the barrows, clears grudges and gives both residents 100 trust. They’ll talk and offer supplies. They still react to later mistreatment. The encounter is optional.

Both coasts share the WebGL scene, lighting and clock. The distant island uses chunked terrain, hidden scenery outside the crossing and cached navigation. Mainland raids and AI pause during the voyage and the visit. The original island map export covers Voxgaard. The archive includes a separate Skarvik map and a silent portrait crossing preview.

## Landscape materials and benchmark

Open [Wood, stone & water](Voxgaard-Landscape.html) for a draggable offline comparison. Seven matched views cover longhouses, bark and grass, the shore, a waterfall and its cliffs, firelit interiors, exposed soil and snow. Timings cover four of those views on Medium at 390 × 844.

The shared environment shader uses one 96 × 96 × 8 texture array generated from a private deterministic seed. The channels hold surface slopes, tone and sparse accents. Timbers follow their long axis, with rings on cut ends. Static structural boxes receive two bits of contact shading per corner inside each batch. Moving vegetation keeps the original wind parameters. Terrain keeps its existing greedy geometry and corner occlusion. Water adds crossing swells and broken foam to the existing depth and reflection pass. No terrain heights, collision data or gameplay rules changed.

The recorded run order was before, after, after2, before2, before3, after3. Run `node environment-bench.cjs before` and repeat with each remaining label, then run `node environment-report.cjs`. The before runs use the snapshot under views/land-visual-base. Keep other benchmarks closed during measurement. Use `node environment-bench.cjs profiles --profiles` to render all seven views under four presets at dawn, noon, evening and night. This is a desktop Chrome test. A real handset may have different performance and thermal limits.

## Character rendering and performance

Open [the comparison](Voxgaard-Characters.html) offline to slide between matched shots. The figures still use the same jointed instanced boxes, with the original per-actor flash and death materials. Body, joint and equipment shading uses eight cached, normalized bytes per instance for rest-pose occlusion. The shared height and slope texture supplies grain and normal perturbations in box space. Character-specific shader code handles the material finishes, warm skin lighting approximation and woven borders. Fine detail fades by distance. The original contact-shadow batch includes two small moving boot patches near the player. The shaders run in the browser and are not baked into the Blockbench exports.

At 390 × 844 Medium in desktop Chrome on Intel Graphics, three runs per build gave median portrait FPS of 74.84 before and 74.91 after. The eight-character view measured 74.86 and 74.91. Without waiting for display refresh, 40-frame batches averaged 2.31 → 2.53 ms per portrait frame and 2.29 → 2.47 ms per crowd frame (medians across runs). These are staged views with fixed simulation steps. They exclude startup and combat AI, and cannot predict phone battery use or sustained mobile FPS.

Run `node character-bench.cjs before` and `node character-bench.cjs after` on the same machine. The baseline uses the original versions of the seven modified runtime files in views/character-base and shares the remaining modules. The recorded order was before, after, after2, before2, before3, after3, using each as the label argument. Run `node character-report.cjs` to rebuild the report after all six runs. Use `node character-bench.cjs profiles --profiles` to exercise all four quality modes at four times of day. Run benchmarks alone, separately from gameplay tests.

## Faces and longhouses

Look for raised or pinched brows, glances, blinks and changing mouths. Villagers react to danger, village trust and personal grudges. A raider can laugh over a horn, bare his teeth during the wind-up and shout as the axe comes down. Faces reuse the existing body instances, with detailed movements limited to nearby characters. Paired beast heads crown the mainland longhouses. Painted posts, framed windows and stone footings share the existing furniture detail pass.

Run `node face-test.cjs` after building to check the expressions, blink updates and distance cutoff. The test stages portrait views in `views/face-*.png`.

## Rope’s End

South of Raven’s Rest, follow the overgrown turnoff toward the water where the road bends west. Inspect the abandoned cottage. Spend **4 timber and 1 iron** to patch the roof and fill a straw bed. That makes Rope’s End yours and unlocks free rest beside the bed. You can tackle the remaining projects in any order.

Use **Projects** or **Finishes** at the cottage. Tap **+** to reserve one item for that job or **Deposit available** to reserve as much as you can. Tap **−** to return one to your pack. Deposits persist across visits. **Build now** spends those supplies first and takes only the balance from your pack. Stored items in the chest stay separate. The repair is saved before the first hammer strike.

| Project | Materials | Result |
| --- | --- | --- |
| Clear the old trail | 14 stone, 6 timber | A lantern and a timber-edged path to the road |
| Storage chest | 8 timber, 2 iron, 10 hacksilver | Room for 99 of each supply |
| Stone hearth | 16 stone, 6 timber, 2 iron | Brew a tonic from two fish |
| Barley garden | 6 timber, 4 stone, 4 seed pouches | One loaf every six real hours, up to four |
| Fishing creel | 8 timber, 2 iron, 20 hacksilver | One fish every eight real hours, up to three |
| Trophy wall | 10 timber, 4 iron, 2 leather, 25 hacksilver | Painted shields and a victory count |
| Roof & walls | 16 timber, 10 stone, 4 iron, 40 hacksilver | New roof, plank floor and unboarded windows |

The garden and creel keep producing while the game is closed. Sleeping advances only the island clock. **Pause → Deeds → Island → Rope’s End** shows the wait for your first loaf and first catch. Collect each at the cottage to earn its deed.

The eight finishes add furniture, a fur bed, woven textiles, entrance lanterns, stonework, a garden fence, painted gables and a covered porch. The first repair and every completed project count equally. At 4, 8 and 12 projects the cottage becomes a Weathered Cottage, a Comfortable Homestead and a Fine Norse Residence. Complete all 16 to raise the blue and gold standards of the **Hall of the Rope-Cutter**.

## Village gifts

At 30, 50, 70, 85 and 95 trust the chance of an offer from each worker rises to 10%, 20%, 30%, 40% and 50%. At 95 trust each elder has a separate 15% chance of offering a full-heal Hearth tonic or one of five personal keepsakes. Torvox still requires his level 5 introduction. Read the keepsake stories in the satchel. These gifts cannot be sold.

Accept up to three gifts across Voxgaard, one per giver. Each person has a fixed roll for the day. Dawn renews the rolls and cap after 90 seconds of active play since the last refresh. Movement and combat count, including five seconds after each action. Sleep, offline time, menus and boat trips do not. A missed refresh carries the same offers and cap forward. Personal grudges and looted villages block gifts until dawn. Skarvik keeps its separate local hospitality rules.

## Gather and trade

Approach cut logs, rock piles, bright ore or green-tied seed pouches. Tap Gather or press E. Each spot replenishes at dawn. Vikings drop 1–3 hacksilver at levels 1–2, 3–6 at levels 3–7 and 5–10 from level 8. The Last Troll carries 100–150. Relics are rolled separately.

The hacksilver icon marks merchants within five metres. Approach and tap Shop or press F to buy and sell at 26 trust. Talk (E) handles introductions, stories and crafting separately. Buy from a villager’s specialty or sell spare supplies. Buy prices start 25% above standard, reach standard at 50 trust and fall 10% at 75 or 20% at 90, rounded to the nearest piece. Merchants pay 25%, 50%, 60% or 70% of base value respectively, rounded down. A leather roll replaces one iron when stitching leather or hardened armor. Run node economy-test.cjs to check trade, gathering, saves and restoration order.

## Resting

Making a shelter makes Rope’s End yours. Only your bed there allows rest. Other beds belong to the residents, even at maximum trust. Stand beside your repaired bed. Tap **Rest until dawn** or press **R**, then confirm. You wake in the same spot at the next 06:00 with full health and stamina. No supplies are used. Morning restocks and forgiveness apply as usual. Resting saves your progress and pauses raid timers during the skipped hours.

## Saving on a phone

When changing to the renamed file, use **Download backup** in the previous game first. If Continue is unavailable in Voxgaard, choose **Load backup** and select that file. The internal browser storage key is unchanged for existing players.

Reopen the same file or address in the same browser profile and choose Continue Game. The game saves every three seconds of play, after progress changes, when paused and when sent to the background. Pause shows the last save time. Save & quit takes you back to the title. Starting over with New Game or replacing a save asks for confirmation.

People appear by trade or description until they introduce themselves. A villager who refuses to speak keeps their name private. Viking names appear when you hear them speak. Continue remembers the names you learned. New Game clears them. Older saves recover introductions from recorded help, crafting and travel where possible.

The save includes position, view direction, health, stamina, level, XP, inventory, weapon and armor tiers, trust, defeated Vikings, village defenses, villagers, the clock, Viking activities, active landings and raids, and the current day’s golden boar sighting. Time stands still while the game is closed. After a defeat, return to Raven’s Rest with your gear, XP and village progress.

Progress is stored locally. Before moving the game, switching browsers or clearing site data, choose Pause and Download backup. Use Load backup on the title screen to restore that JSON file. If the title screen warns that browser storage is blocked, download a backup before closing. A private browsing session may discard data when closed. Older saves, including those made on the rope bridge, open in this version. The elders, other villagers and mountain sentry join the roster without resetting an ongoing raid. If the fjord, a cliff, a camp, a building or the ruins at Ashwick block a saved position, the game moves the affected character to a nearby clear spot. You can save halfway across the bridge and resume there. Older builds without saving have no progress to import.

## XP and Viking ranks

The gold bar shows progress toward your next level. The satchel shows total XP, health and sword damage. The first promotion costs 120 XP. Each following promotion costs 50% more, with rounding at the cumulative threshold. A new character reaches levels 2 through 6 at 120, 300, 570, 975 and 1,583 total XP. Older saves keep their lifetime XP and level. A one-time adjustment preserves their percentage toward the next promotion to within one XP. The satchel shows the exact XP still needed. Each level adds 10 to current and maximum health and 3 damage per strike. Extra XP carries over. Gear upgrades bought with iron add to these bonuses. A new run resets your level and equipment.

| Level | Viking | Health | Axe damage before armor | XP | How to fight |
| --- | --- | ---: | ---: | ---: | --- |
| 1 | Scout | 64 | 13 | 30 | Strike early to interrupt a slow swing. |
| 2 | Raider | 94 | 17 | 45 | Watch the shorter windup and avoid trading blows. |
| 3 | Veteran | 140 | 22 | 65 | Block or step away. Once the axe lifts, a sword hit cannot interrupt the attack. |
| 4 | Huscarl | 186 | 28 | 90 | A raised shield absorbs about 80% of frontal damage. Block the axe to extend the opening for a counterattack. |
| 5 | Jarl | 248 | 35 | 130 | A clean hit triggers a second swing. Stop the first blow to prevent the follow-up. |

Scouts watch the harbor roads. Patrols keep returning as you defeat them. Up to ten hunters can be active, including a sentry on the mountain. Reinforcements arrive on distant roads at least 24 metres away. They normally match your level or arrive one level lower. There is an 8% chance of a hunter one level higher if none is already alive. After level 5, Veteran, Huscarl and Jarl styles return with higher health, damage and rewards. Fighting an enemy locks in its level.

The compass shows your heading. Nearby Vikings display their level, rank and attack cues above their health bar. A successful village defense grants 30 bonus XP once per raid. Attacking villagers earns no XP.

## The Legend of the Cut Rope

The Jarl’s singer gave you the name to make his men laugh. On the far shore, the families who escaped the burning village have taken it up as a welcome. Look for two loose ends of hemp bound with blue wool on the left doorpost of a hall. Aim at the knot outside and choose **Inspect cut rope**. Each village has its own custom. At Raven’s Rest, listen for an answer.

The number of marked doors follows your current trust. At 50 trust there are four, at 75 there are eight, and at 95 all eleven households display the sign. The marks have no effect on collision or which houses you can enter.

Jarl Hroth offers twelve silver rings for the warrior with the blue stone. Read his carved warrant on the right-hand lamp as you enter any village from the south. On the western road, Ashwick’s burned timbers still stand. Look closely at the remains of the gate, the split shield and the little wooden horse. Tap the prompt or press E to read. Each object can be examined at any time.

Watch the crews around their evening fires from the edge of the clearing. They trade conflicting accounts of the night Ashwick burned. Watchman Hakvox shouts “Rope-Cutter!” aloud. The other challenges and overheard exchanges appear in captions. A warrior who once stood beside you may lower his axe for a moment if he sees you before fighting starts. His hesitation survives a save and reload.

Conversations pause the world and show a close-up. At 0–25 trust villagers watch you warily, at 26–49 they nod and talk, and at 50–84 they welcome you. From 85 they may wave, laugh or bow. An individual grudge takes precedence until dawn. Skarvik residents judge you by their own trust and remain guarded below 60. Torvox keeps his own responses based on experience and trust. Scroll or choose **More** to reach further choices in a long conversation.

Choose **What does Vox mean?** with any of the four village elders. Each shares four stories about carrying the island’s name, at 60, 75, 85 and 95 village trust. Torvox has his own account by the fire in Ember Cove.

Choose **Ask about Ashwick** with Halvox, Voxyra, Ketvox or Voxvala. Each remembers a different part of that night. Their four accounts deepen at **60, 75, 85 and 95 trust**. The latest memory appears first. Tap any earlier title to hear it again. The elders decide how much to share based on your current trust across the island. You can visit them in any order, or simply explore. Nothing adds a mission, route marker or journal entry.

## Island map

Choose **Pause** and **Island map**, or press **M** during play. Pinch, scroll or use the zoom controls, then drag the map. **Fit** shows the entire island. A blue-green dot marks your position. Time stands still while you look. North is at the top.

Voxgaard spans 233 metres east to west and 265 metres north to south. The terrain has 31,332 square metres of land and reaches 22 metres above sea level. These numbers use the one-metre terrain cells at or above sea level, excluding open water and the bridge and pier decks. The map shows relief, contours every two metres, spot heights, woodland, settlements, camps, ruins and existing roads. The full-size export in **Voxgaard-Topography.png** has no player marker.

Follow the western trail beyond Ashwick to the stone circle at Crowstone, or take the trail south from Birch Hollow to Southwatch. Voxjar works under the hanging sword at Southwatch from 06:00 to 19:00. Bring a loaf of bread and 2 iron for tier two, then another loaf and 4 iron for tier three. He ignores village trust. He takes your blade and returns it after five hammer strikes. An interrupted upgrade resumes from the last autosave. Vikings keep clear of the forge yard. If you hurt him, he needs until dawn to forgive you.

The Last Troll hunts only in **the Deepwood**, the pine forest north of Ashwick and Crowstone, from 18:00 until 06:00. Look for the shaded woodland on the island map. Low mist gathers around splintered pines, fallen trunks and animal bones. At night you may hear the troll bellow from inside the forest as you approach. The warning falls silent once he is dead. He emerges among dense stands of pine and stops chasing when you leave the forest. He is level 20, with 2,500 HP. Wounds persist even if you die, rest, travel or reload. The troll deals 85–110 damage before armor. His attacks accelerate as his health falls. Old saves keep his remaining health even if your last encounter was elsewhere. Slaying him earns 1,000 XP and up to 25 trust. He never returns. Face the hearth inside restored Rope’s End and interact to mount his head. Earlier saves with a troll kill already qualify.

The Crooked Horn stands on the western trail near Crowstone’s stone circle. Three level 1 Vikings drink there from 06:00 to 11:00. You can watch through the windows safely. Entering at levels 1–2 provokes them. At levels 3–5 they watch you. Above 5 they glance up and return to their horns. Striking one starts a group fight at any level. They return next morning.

Face Voxbrand at the counter when the hall is peaceful. Small ale costs 2 hacksilver for 15 health, mead costs 5 for 35, and Crowstone Reserve costs 10 for 50 and adds 50% stamina recovery for a minute. Payment and healing happen together when the horn is set down. After the troll falls, one drink is free.

## Village voices

Nearby villagers exchange wordless murmurs, replies and laughter during work and by the hearth. Their faces change with their turn. Chatter goes quiet from 22:00 until 06:00 and during threats. A villager newly fleeing Vikings can cry out, with at least five seconds between local alarms. The eight effects in town.mp3 share the camp's directional audio channel and are embedded offline. Run `node town-test.cjs` to check conversations, silence and alarm cries.

## Camp voices

Viking pairs trade muffled murmurs, bellows and laughter as their captioned exchanges unfold. At a distance the voices grow softer and darker. Turning changes the stereo position. Combat, menus and the sound toggle interrupt the conversation audio. Six wordless effects generated with Sound are packed into camp.mp3 in two-second slots and embedded in the standalone HTML. Run `node camp-test.cjs` for an offline playback check.

## Life in the Viking camps

Look just to the right of the steps north of Raven’s Rest. A fire burns below a carved wooden face, with a painted throwing target on the back. There are seven small camps around the island. Watch from the road to see a Viking’s name, personality and occasional remarks. Combat cues take priority when someone attacks.

| Viking | What you might see |
| --- | --- |
| Hakvox and Voxgil, watchmen | Hakvox watches the ravens and fishes on the coast. Voxgil reads tracks and leaves offerings. |
| Vidvox and Knutvox, hunters | Vidvox practices axe throws. Knutvox prays at the mountain camp and takes an afternoon nap. |
| Voxulf, drunkard | Voxulf sleeps late and drinks from a horn. A tonic can restore up to 25 of his health once a day. |
| Voxgunn and Geirvox, warriors | Voxgunn trains with his axe. Geirvox splits wood and mends his shield. |
| Voxrolf, bully | He threatens villagers, demands tribute, drives livestock and blocks roads. |
| Voxlak and Skarvox, raiders | They search halls, tip barrels, raid stores and carry sacks away. Each can smash one crate a day when you are nearby. |
| Jarl | A Viking who reaches this rank commands the watch and receives salutes. |

Names follow the ten patrol slots as enemies return. Level determines combat strength. The same personality can turn up on a different road. Watchmen can sound a horn and alert a nearby companion. A survivor may discover a fallen Viking and kneel to mourn him.

Crews meet from 16:00. They patrol in pairs, change guards, spar, argue, share stories, raise horns or play hnefatafl. Different camps keep different evening schedules. After dark, look for the torches on patrol. A lone guard may take a quiet shift instead. Sleepers wake within 3.8 metres. You can get within about 5.25 metres of a Viking absorbed in a game. Walls can hide you.

During a raid at Raven’s Rest, an unseen hunter can arrive by longship. Watch the pier when the striped sail comes in. A Viking landing this way already counts toward the ten-hunter limit. Threats make villagers flee and livestock scatter. Only a successful raid depletes the village supplies. Theft scenes leave your inventory and the herd intact. A crate broken by a raider gives you no loot and can be rebuilt.

Run `node clip.cjs --warband` with FFmpeg on PATH to record the staged scenes again.

## Village elders

Each village has an elder. Look for a walking staff, grey hair and a fur collar near the main street by day or inside a hall after dark. The elders seek shelter when threatened. At **75 trust** they share their knowledge, tell a local tale and answer **Ask about the roads**. That answer names the nearest living Viking within 38 metres, gives the direction and describes what he is doing. Listening costs no trust.

| Village | Elder | Knowledge |
| --- | --- | --- |
| Raven’s Rest | Halvox | Landing parties and warning horns |
| Birch Hollow | Voxyra | Freyr’s boar and stolen supplies |
| Stone Bay | Ketvox | Shield timing and the Jarl’s second blow |
| Eagle’s Peak | Voxvala | Torch patrols and sleeping hunters |

## Viking movement

Vikings check whether their bodies can pass a lamp, tree, fence or crate before moving. If the direct approach is blocked, they look for an open side with a clear axe swing. They adjust when you move, a crate breaks or another character gets in the way. When the bridge is full, a waiting Viking checks again as space opens up. Raiders use the same steering when heading for supplies and returning to their posts.

In the open, Vikings keep their usual fighting distance. They can turn a little closer around a blind corner or inside a narrow doorway. They still need a clear swing to land a hit.

Run node clip.cjs --steering with FFmpeg on PATH to reproduce the scripted encounter.

## Viking camps and village property

Each of the seven mainland camps has a red crate marked with ivory crossed axes. Breaking one costs no trust and independently rolls a 25% chance of an ambush. A guard nearby can respond, or a hunter can approach from behind. The encounter uses the existing patrol limit. Within 12 metres a red warning below the compass shows the direction and distance of a pursuing Viking. A close opponent already in your sights yields the warning to flankers.

Look for a wooden X on the side of a crate. Two stand by the roadside lanterns in each of the four main villages, with three more in the yard behind the western hall. Southwatch has two crates for Oddvox to maintain. The first is on your right near the workbench in Raven’s Rest. Get close, look down until “Village crate” appears and tap the sword. The box breaks at blade contact. A find goes straight into the satchel.

Run node clip.cjs --crates with FFmpeg on PATH to record a new one. The sword swings are scripted and the loot uses the normal random rolls.

Walk within 1.55 metres of glowing loot to collect it. White marks ordinary supplies. Green, blue, purple and gold mark uncommon, rare, epic and legendary drops. A chime and an item count confirm each pickup. Uncollected drops stay in the save, with room for the latest 64. XP and trust change at the moment of the strike.

### Relics and rare drops

Your first Viking always drops a Silver arm ring alongside two iron. Equip it under Relics for 10% faster stamina recovery. Subsequent Vikings can leave an extra item alongside their two iron. The odds rise from 2% at levels 1–2 to 5% at 3–4, 10% at 5–7, 15% at 8–10 and 20% above that. Skarvik hunters use the player’s level. The Last Troll drops a guaranteed special item along with any missing troll crafting materials. Four percent of successful rolls try for a legendary item. Once a unique item has dropped, other finds replace repeats. Whetstones can stack and Stonehearts add 5 permanent health each up to 25.

Open Inventory, then All relics & materials. Equip one ring, one necklace and one cloak. Passive effects apply as soon as you pick up the item. A whetstone adds 15% damage for one day. A worn Severed Knot saves you from one lethal blow per dawn. At 75 trust, show the four Cut Rope relics to any village elder who is willing to talk. The Ferryman’s Coin keeps Jayvox on his midday and evening schedule every day. You still need Torvox’s introduction and 85 trust.

Freyvox lines existing armor with troll hide. At 50 trust, Ketvox binds the shield rim with giant’s bone. Voxjar sets a troll tooth into a necklace and restores the broken king’s blade as a tier 4 sword. Each recipe consumes its material at handoff. No extra supplies are needed.

Each crate has a 62% chance of a supply drop (16% bread, 13% iron, 6% tonic, 12% timber, 9% stone, 6% seeds). Marked Viking crates also drop 2–8 hacksilver. Between 06:00 and 19:00 a local worker walks to a broken village crate and rebuilds it with six hammer blows. Work pauses during danger or when the site is occupied, and resumes after loading a save. Repaired crates remain empty. At each of the seven Viking camps, an available Viking can put away his axe and rebuild a broken camp crate. Combat interrupts the work. Breaking it again can trigger an ambush but gives no more hacksilver. Breaking a village crate costs you **3 trust** even if the crate is empty. Vikings destroying crates have no effect on your trust. The gold-latched village food chests are separate and still need protection during raids.

At Raven’s Rest, face the six hanging fish on the drying rack beside the pier. Aim at a fish and tap **Steal fish** or press **E**. Each fish costs **5 trust**. Open the satchel and choose **Eat salt fish** to recover up to 20 health. You can carry fish overnight. Empty strings stay empty through saving and reloading until the rack refills at 06:00. Both theft and crate damage affect the trust that controls elder memories and village assistance.

## Village tales

Face the painted relief on the street side of each village’s north hall. Tap **Read carving** or press **E**. If you have at least 30 trust, you can also talk to a worker and choose **Tell me a tale**. Reading pauses play. It costs nothing, changes no stats and adds no objectives. The wall carving stays readable even if the storyteller is gone.

| Village | Tale | Figure above the banner |
| --- | --- | --- |
| Raven’s Rest | Odin’s ravens, Huginn and Muninn | Two ravens on a red banner |
| Birch Hollow | Freyr’s golden boar, Gullinbursti | A gilded boar on green |
| Stone Bay | Thor fishing for Jörmungandr | A hammer on teal |
| Eagle’s Peak | Ratatosk climbing Yggdrasil | An eagle on blue |

The carvings and animal figures are original designs. The [Swedish History Museum’s overview of Norse sources](https://historiska.se/en/explore-history/history-hub/sources-for-norse-mythology/) describes how scholars interpret motifs on picture stones and how written versions of the myths survived. The stories in the game are short retellings.

- The [National Museum of Denmark](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/religion-magic-death-and-rituals/the-viking-gods/) describes Odin’s two messengers and Freyr’s swift boar. The [Swedish History Museum](https://vikingar.historiska.se/objects.php?e=&l=en&showcase=f97d7e29-be95-4267-8037-904db18ecb41) recounts Loki’s wager and the smiths’ work.
- The [world tree and the Midgard serpent](https://historiska.se/en/explore-history/history-hub/the-mythological-world-of-the-vikings/) appear in several Norse stories. The game draws on the Prose Edda’s accounts of [Thor and Hymir](https://en.wikisource.org/wiki/The_Younger_Edda_%28tr._Anderson%29/The_Fooling_of_Gylfe/Chapter_14) and [the squirrel carrying insults](https://en.wikisource.org/wiki/The_Younger_Edda_%28tr._Anderson%29/The_Fooling_of_Gylfe/Chapter_7).

Run node clip.cjs --lore with FFmpeg on PATH to recreate the demonstration. The preview stages a quiet visit after the sentries have fallen.

### Living legends

Look down the main street in **Raven’s Rest** as you start. Huginn and Muninn fly low between the lamps, bank over the pier, then climb above the halls. Listen for the second bird answering the first. They make a circuit every 18 seconds, even after dark. The white gulls stay higher over the harbor.

**Birch Hollow** has a one-in-ten chance of a visit from Gullinbursti each in-game day you spend there. The game checks once when you first come within 16 metres of the village centre, or when the date changes if you’re already there. A visit can last 45 seconds of play. Look for gold bristles catching the light, drifting sparks and two ivory tusks. Give him space and he’ll pause to root around. Get too close and he’ll trot away.

Leaving and returning or using Continue Game preserves the roll. An active visit resumes with the remaining time. Neither sighting has a map marker or a combat reward. You can see both without reading the carvings first.

The preview stages a successful roll and shows the boar by day and at dusk. Run node clip.cjs --omens with FFmpeg on PATH to record it again.

### Drinking horns and helmets

Tap the red-filled horn on your belt or press **3** when wounded. A tonic restores 55 health immediately. Your left hand raises the silver-rimmed horn and tips it as the drink empties. Swinging or blocking takes priority over the animation. At full health you keep your tonic.

In the evening, look in the longhouses. Villagers lift their own horns as they settle by the hearth. They put them away for work or danger. The rim pattern draws on [a silver drinking horn fitting from Birka](https://vikingar.historiska.se/object_details.php?e=&l=en&object=42563165-C344-4E29-B56A-6E49DB1A6904) in the Swedish History Museum.

Raiders have short horns in iron sockets. Jarls wear longer, gold-banded horns. These are fantasy designs for the game. The [Museum of the Viking Age in Oslo](https://www.vikingtidsmuseet.no/english/viking-age/power-and-weapons/the-gjermundbu-helmet.html) describes horned figures in period art and the surviving evidence for battle helmets.

Run node clip.cjs --horns with FFmpeg on PATH to recreate it.

## Village life

The clock starts at 08:00. Move, strike or raise your shield to start the day. A full cycle takes five minutes of simulation time and stops in menus. Find Astravox at the loom, Voxinga in the barley, Voxjar at the Southwatch forge and Leifvox on the pier. Leifvox casts from the end of the pier and lands his catch in a basket. In Southwatch, Mayvox kneads dough and bakes loaves in a stone oven near Oddvox’s stall. Visit Southwatch before 17:00 to see Oddvox fell a birch southeast of his stall and carry logs home. He waits for the landing area to clear before the final swing. The stump remains until dawn and the tree regrows out of sight. Village workers alternate tasks and carry supplies before heading for shelter in the evening. The four elders walk between village gathering places and rest in the halls. Hens, sheep and pigs roam the yards. Look for gulls above Raven’s Rest during daylight.

Animal movement reserves room for each animal’s head, feet and hindquarters even while turning or lowering its head to graze. Pigs, sheep and hens try another direction if a lantern, building, fence or neighbour blocks their path. A restored crate prompts a check for a clear spot nearby.

Villagers can spot a living Viking within 5.7 metres, including one standing guard. Solid walls interrupt sight. When threatened, workers stow tools and put distance between themselves and the nearest attacker. They try a second hall if the first entrance is guarded. After the Viking leaves or falls, they wait a few seconds before returning to their current task. During raids they stay in cover. Saved positions now occupied by a bed move to a nearby clear spot on first load.

All thirteen halls have stone-edged fires, suspended cooking pots, timber benches with folded fleeces, wool bedding and carved stag headboards. Look for dyed yarn in the weaver’s house and painted shields or tool racks above the sleeping platforms. The two side aisles and the space by each entrance stay open.

Wildlife has limited visiting hours. Listen for warnings when a nearby villager spots a threat. Foxes, shore crabs and wasp nests earn 1 trust. Boars, wolves and giant spiders earn 2. Bears earn 4. Guard against a charge or sting with your shield. Deer, rabbits and squirrels flee unharmed. Each defeated animal stays away for at least one game day.

Rats dart between the storehouses and snakes wind through the grass and across trails. Get within three metres, look down and use the sword when the animal’s label appears. Rats and snakes each earn 1 trust, up to 100. You can recover trust even if villagers have stopped giving you supplies. Pests leave your raider tally, XP and iron unchanged. They return after at least 82 seconds of play once you move away. Saving and reopening preserves that delay.

After 64 seconds, a hunter can leave a nearby road to raid a village. A horn warns of the raid. When you are within 20 metres of the village center, the supplies bar shows how much food remains. Get close to draw the raider away or interrupt the axe with a sword hit. Protecting the chest earns 15 extra trust on top of 5 per defeated raider, capped at 100. Later raids can have two attackers. Losing the stores cuts off gifts in that settlement until dawn. New patrols can join future raids.

## Rendering and graphics

Pause to change quality. Medium is the default on narrow screens and High on wider ones. Low caps resolution, uses one shadow map and skips screen-space ambient occlusion, bloom and reflection rendering. Medium enables ambient occlusion, edge smoothing and HDR on compatible devices. High adds two shadow cascades, a reduced-resolution planar reflection and light shafts. Ultra uses three cascades, longer detail range and a higher pixel budget. Depth of field and camera-turn blur are optional and start off.

The island keeps its original block heights and paths. Fire rings and carved camp posts have solid footprints. The renderer draws only exposed terrain surfaces. It bakes ambient occlusion into the four corners of each face, then merges adjacent flat tiles only when their material, height, color and lighting agree. Moisture, elevation and proximity to the coast influence ground color. Warm edges catch sunlight, while recesses and the undersides of branches stay cool.

Pines have uneven tiers of boughs, highland snow caps and trailing lichen. Look under the birches for fallen leaves, mushrooms, roots and branches. Grass brushes aside as you pass. Clusters of flowers, shrubs, gravel and shoreline reeds use coordinate-based seeds and have no collision. Look for the stack of split firewood by the hall and the catch hanging up to dry near Leifvox’s pier. The islands and lookout on the horizon are scenery.

Wind moves the crowns, grass, flowers, banners, sails, smoke, leaves, pollen and water. Two layers of block clouds drift above a band of high haze. Morning mist gathers in low ground. The sun and moon cross the sky continuously, and the sea reflects the changing light. The original game clock still controls village routines, rest, raids and encounters. All 56 fires keep their individual flame movement and light. Outdoor firelight fades gradually at dawn and returns at dusk.

For optional gameplay recordings, use the clip commands below with FFmpeg. The archive includes the current Voxgaard screenshots and the island map.

## The expanded island

Raven’s Rest is a quiet starting harbor. Follow the wide, pale road between the lanterns. The loom and barley are on the left and the carpenter’s bench is on the right. At the first crossing, turn right to reach Leifvox on the pier. Narrow paths along the sides of the street lead to hall doors. At night the villagers rest on either side of the hearth. The northern path leads to a sentry 34 metres from spawn. The other two roads out of the harbor lead toward Birch Hollow and Stone Bay. An attentive sentry can spot you from ten metres away.

### Raven Fjord

Head north from Raven’s Rest, past the sentry and up the steps to the timber gateway. The rope bridge spans 24 metres of open water. The planks dip toward the centre, with rope rails on both sides. Look left midway across for the waterfall and right for the open sea. Listen for wooden footfalls, the occasional creak and the roar of the falls. Hunters can follow you across.

Beyond the second gateway, the trail bends west at the carved stones. It follows the far shore and turns south around the head of the fjord to meet the road toward Stone Bay. You can walk the loop in either direction. The lanterns at the bridge stay lit after dusk.

### Eagle’s Peak

Across the bridge, go straight between the two carved stones. The steps climb eleven metres to the blue and gold eagle banners above the pass. Three snow-covered halls surround a street leading to a watchtower. Meet Runvox by the sheep and Ivarvox at his workbench, or take shelter with them when the raiders come. The supply chest, dawn resupply, gifts and defense rewards work here as in the other villages.

### Fighting

A hit draws a bright slash across your view and briefly rocks the camera. The red edges fade and a number shows the HP lost after armor. A gold trail in the health bar shows the part you lost. Supported phones vibrate briefly while sound is on. The system’s reduced-motion setting disables the hit jolt and vibration and softens the flash. Blocks and missed swings leave the damage display clear.

The amber line below a raider’s health bar fills as he lifts his axe. Raise your shield before it fills or step out of range. Your sword reaches slightly farther than an axe. Watch for blue sparks on a successful block. Dropped axes and shields are visual effects. Iron goes straight to your inventory.

The fjord loop and raven calls were made with Sound. Web Audio plays the two croaks separately, changing their pitch slightly and fading them with distance. It also adds wingbeats, gusts of wind, nearby hearth crackles, footfalls, blade swings and impacts.


## How to play

- In portrait, use the left thumbstick to move. Drag the scenery with your right thumb to look. Tap the sword for one right-to-left cut. Hold it for alternating cuts. Raise the shield before the axe comes down. The turquoise bar shows stamina. Let go to recover.
- On desktop, use WASD to move and the mouse to aim. Left-click to attack or hold for repeated swings. Hold the right button to guard. Escape releases the mouse and pauses the game. Arrow keys, Space and Shift also work for looking, attacking and guarding. Press E to talk, I for inventory, and Escape to pause. Use 7 for bread and 8 for tonic, including on the number pad. The original 2 and 3 shortcuts still work.
- Explore Raven’s Rest, Birch Hollow, Stone Bay and Eagle’s Peak in any order. There are no assigned missions. Use the roads, lamps and compass to find your way, or go off the beaten path.
- Each hunter drops two iron and earns three trust. Look for Freyvox by the stretched hide in eastern Birch Hollow. From 06:00 to 19:00 she stitches leather for 2 iron (20% protection) and hardens it for 3 more (40%). For chainmail, take 4 iron to Voxjar in Southwatch, then bring his rings to Freyvox for a free fitting (60%). Both trades work at any village trust. Your satchel shows your armor and any rings you carry. Voxjar also reforges swords. Bread restores 25 health and a tonic restores 55.
- Walk up to a named villager and face them. They flee nearby raiders and may offer one supply when you talk. Hitting a villager reduces only their personal trust, by 15 for an elder or a woman and 5 for other men. They scowl up close and withhold all help and stories until 06:00, when personal trust returns to 100. Saving and continuing preserves the grudge. They scramble upright, flee and eventually return to their routines. They cannot die, and extra swings during recovery cost no additional trust. Older saves bring back any villagers previously lost. New games start at zero village trust. Workers share stories above 25 trust and offer gifts at 30 trust. Elders offer counsel at 75. Defending the villages can restore trust.

## Setting and reading

Voxgaard, its characters and their dialogue are fictional. The raids, upgrades, travel distances and trust scores are game mechanics. The settlements draw on Danish Viking Age archaeology. The National Museum of Denmark, JORVIK Viking Centre and museums in Sweden and Norway supplied the following references.

- [Farm life and everyday work](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/the-people/) — Most people lived by farming. The game separates raiders from local households.
- [Homes](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/the-people/viking-homes/) — Voxgrim explains the supports and fire in the timber halls. Look for the posts, sloping roofs, central cooking fires and plank beds that double as seats.
- [JORVIK Viking Centre](https://www.jorvikvikingcentre.co.uk/the-vikings/how-did-they-live/) describes hearth borders made with reused stone, tile or wood in Viking York.
- [Museum of the Viking Age, object C10408 I and II](https://www.vikingtidsmuseet.no/de-nye-utstillingene/key-objects-16.12..2021.pdf#page=68) shows stallion heads on Gokstad bedposts. Voxgaard’s carved antlers are an original design inspired by this animal ornament.
- [Clothes and jewellery](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/the-people/clothes-and-jewellery/) — Astravox, Voxyrsa, Sigvox, Voxinga and Runvox wear wool strap dresses over shifts, fastened with paired brooches and beads. The five women keep their previous jobs and relationships.
- [The Swedish History Museum](https://vikingar.historiska.se/object_details.php?e=&l=en&object=9440ACB8-D25C-4B8D-964D-CBD24CB88156) describes a small bronze figure in a long skirt with a hair knot. The high blonde buns, colors and weaving patterns are artistic choices.
- [Meat and fish](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/food/meat-and-fish/) — Leifvox and Voxyrsa describe preserving the catch and keeping animals for milk.
- [Trade](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/expeditions-and-raids/trade-in-the-viking-period/) — Sigvox describes barter and silver weighed in pieces.
- [Children](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/the-people/children/) — Voxnar talks about chores and wooden toys.

## Development

Use Node 22.13 or newer. Run npm ci and npm run build. Run npm test for Chrome combat, navigation, dialogue, work, dawn and raid checks, or npm run preview for portrait and desktop screenshots. These scripts use a local Chrome install. For testing over a trusted local network, serve the folder with npx serve . and open the printed network address on your phone.

The island uses a 208 × 248 × 52 solid voxel grid with half-height steps. The renderer batches visible terrain into instanced boxes. Soil and rock extend from each raised tile to its lowest neighbor. Only vegetation sways in the wind. Movement follows the top solid cells on land. Across the fjord the walking surface follows the same curve as the planks, with the seabed below. Terrain editing and multiplayer are outside this prototype.

The test suite includes node terrain-test.cjs. It checks the rendered columns for gaps and wind movement, then captures portrait hillside views across all four graphics presets.

Run node clip.cjs --fire with FFmpeg on PATH to recreate the 14-second portrait preview.

The renderer builds a grid of nearby fire sources for each square metre. Up to four sources overlap in a cell. Their influence falls smoothly to zero at 4.75 metres. The camera position has no effect on which lights reach a surface. The flame voxels and halos use two instanced draws per scene pass. Firelight uses distance and surface direction without separate shadow maps for each lamp.

Run node clip.cjs --peak with FFmpeg on PATH to record it. The preview uses scripted controls and cuts between locations.

Run node clip.cjs --fjord with FFmpeg on PATH to record it again.

The lead hand lifts the blade to shoulder height, extends into a cut and recovers low. The second hand grips below it and releases to raise the shield. A cut costs 13 stamina and makes contact after 0.30 seconds. A single cut settles after 0.80 seconds. A held attack starts the next cut from the opposite side after 0.53 seconds. Run node combat-preview.cjs to inspect the lift, cut, impact and recovery frame by frame. Run node clip.cjs with FFmpeg on PATH or set FFMPEG to its executable to render a six-second portrait demo. The recording uses fixed simulation steps and scripted controls.

Run node landscape-test.cjs --quick to check the terrain. To generate your own comparison, run node landscape-test.cjs --before on the baseline, then node landscape-test.cjs after changes and node compare.cjs to create Compare.html.

Open the fifteen files in models/ in Blockbench as free models. They include one model for each Viking rank, two workers, the four elders, a sword, DrinkingHorn.bbmodel, Raven.bbmodel and Gullinbursti.bbmodel. The raven’s wing tips pivot at the wrists. The boar has four leg joints and a pivot for rooting. Woman.bbmodel uses Astravox’s dress and hairstyle. They have grouped cubes and embedded palette textures. The game and exporter share the definitions in models.mjs, myth-models.mjs and progression.mjs. The exporter writes fresh .bbmodel copies on build. Save Blockbench edits under new names. There is no automatic import of edited models into the game.


## Test results and limits

- Run node atmosphere-test.mjs to check the continuity of the sun, moon, fog and lighting through 14,400 samples of the game day, independent cloud speeds, moving leaves, seeded plants and path clearance.
- Run `node atlas-export.cjs` after building to regenerate Voxgaard-Topography.png and views/rope-map.png from the actual game terrain.
- Run `node cut-rope-test.cjs` for the map controls, eleven doorposts and their trust thresholds, four bounty carvings, three Ashwick objects, all sixteen elder memories, Viking recognition and a saved hesitation.
- Run node watch-test.cjs for two in-game days of Viking activity, a saved hnefatafl match, the four elders on both sides of the trust threshold, a landing saved at sea, a warning horn, mourning, crate damage and a Jarl’s salute.
- Run node steering-test.cjs to check obstacle avoidance at 20 and 60 updates per second, moving targets, groups, crate removal, retreat and a blocked bridge. It also checks 5,000 seeded single-Viking chases in the four villages, starting within pursuit range.
- Run node crate-test.cjs to test a touch strike, loot, range, collision, save restoration, chest protection, trust costs, all six fish, healing, dawn restocking, legacy XP conversion and access to all 27 crates, ambush odds and warning directions.
- Run node horn-test.cjs to verify tonic use on touch, interruption by a block or attack, the evening routine, helmet variants, model exports and axe clearance across 2,610 poses. Portrait captures are in views/horn-*.png.
- Run node omens-test.cjs to check the ravens against village geometry across a full circuit, daily odds, re-entry, saving, older backups, expiration and the boar’s clearance at 20 and 60 updates per second. See views/omen-*.png.
- Run node herd-test.cjs to sample all 28 animals during grazing, raids, crate changes, close approaches and nightfall. The test measures the animated cubes at 20 and 60 updates per second and checks clearance against solid objects. Run node lore-test.cjs to check reading, dialogue, combat priority and trust on touch and keyboard. Images are in views/lore-*.png.
- Run node housing-test.cjs for the two aisles in each hall, tree clearance, the old bed positions, escape from an obstructed loom, shelter choices, two attackers and returning to work. Run node clip.cjs --hearths with FFmpeg on PATH for the scripted preview.
- Run node fire-test.cjs to check all 56 fires, their changing light and geometry, and the brightness of the same patch of road on both sides of the old lighting transition at every graphics preset. Screenshots in views/ include the bridge, village, hearth and mountain pass.
- The sword test checks the blade at contact on five viewport sizes and samples both swings at 20, 30, 60 and 90 frames per second. It checks that every follow-through can lead into the next swing or return to the starting pose.
- The village test checks that 28 paths are connected, including all eleven hall exits, the pier, the first sentry and the climb to Eagle’s Peak. It checks that villagers leave entrances open at night and an older save can be loaded after furniture moves.
- The progression test stages nine duels on one road and checks that more hunters appear after the ninth kill. It also exercises high-level patrols, elite shields, the Jarl’s follow-up, XP carryover and healing limits.
- The save test opens the offline game in an isolated Chrome profile, defeats a hunter, checks the armor guide in the satchel, restarts the browser and checks Continue Game. It covers New Game confirmation, backup download and restoring with storage disabled. The village tests save and restore a damaged chest mid-raid in each settlement.
- The terrain check found no gaps along 19,536 exposed edges and no moving terrain tiles across 22,195 rendered columns.
- Run node fjord-test.cjs to check both crossings, the rope rails, a pursuing Viking, the western trail with the bridge blocked, save migration and resuming on the deck. The test also captures the crossing by day and after dark in views/.
- Run node peak-test.cjs to check the width of the pass, armor, blocks, damage feedback, pest movement and rewards, the trust cap, respawn delays and older bridge saves.
- The Chrome tests exercised the touch controls, village paths, quiet start, sword, shield, death animation, equipment upgrades, healing and the trust penalty for knocking down a villager.
- All four villages lost supplies in unattended raid simulations. In the Raven’s Rest and Eagle’s Peak defense tests, defeating the attacker increased trust from 0 to 18. A separate test checked rest at night and replenishment at dawn.

- In a 390 × 844 Chrome viewport on Intel graphics the game measured 75 browser animation callbacks per second on all four presets over 90 intervals. The comparison checks reported no WebGL errors. This measures browser cadence in a short stationary scene. Sustained combat, thermal performance and physical phones have not been benchmarked.
- Comparison pairs use the same position, orientation, hour, graphics preset and viewport. Two cameras are set beside props for framing and are outside the walkable grid in both versions.
- The world retains its stylized voxel geometry. Reflections, bounce lighting, light shafts and screen-space occlusion are real-time approximations. The game uses frustum culling and distance-based geometry detail, without hardware occlusion queries. The soft-focus option uses depth and camera rotation only.
