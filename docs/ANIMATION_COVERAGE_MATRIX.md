# RogueMon — Move Animation & Sequence Coverage Matrix (`HYP-238` & `HYP-239`)

**Audit Date:** 2026-12-16  
**Implemented Moves Mapped:** 161 / 161 (100% explicit coverage; 0 fallbacks; verified by automated Vitest check `getMissingMoveAnimations()`).

## 1. Sequence Coverage Matrix (`HYP-239`)

| State / Sequence | Implementation Location | Before/After Visuals | Reduced Motion / Skip | Reload / State Order Safe |
|---|---|---|---|---|
| **Evolution & Branching Evolution** | `ProgressionModals.tsx` (`EvolutionModal`) | Bright-flash sprite morph + stat delta grid + branch preview | Instant toggle + safe Continue/Cancel | Yes (`pendingEvolutions` persisted in `RunState`) |
| **Transformations (Mega/G-Max/D-Max/Tera/Z-Move/Primal/Ultra/Bond Surge)** | `BattleScreen.tsx` (`TransformVisualOverlay`, `TRANSFORM` event) | Pulsing aura, Tera crystal crown, Max crimson clouds, form sprite swap | Static badge + immediate log text | Yes (`activeTransform` cleared on battle end/faint) |
| **DNA Fusion / Unfuse** | `FusionLabModal.tsx`, `fusionEngine.ts` | Dual-sprite composite preview + combined typing/ability | Static modal layout | Yes (`fusion` persisted on `PokemonInstance`) |
| **Capture Sequence** | `BattleScreen.tsx` (`BALL_THROW`, `BALL_SHAKE`, `CAUGHT`, `BALL_BROKE_FREE`) | Animated Pokéball arc, shake counter, catch burst + candy notice | Fast 90ms/reduced playback | Yes (party replacement modal if 6/6) |
| **Exceptional Encounter Reveal (Alpha/Perfect/Ancient/Divine)** | `BattleScreen.tsx` (`EXCEPTIONAL_REVEAL`, trait badges) | Trait icon badge, Aura glow, floating reveal banner | Static badge + log text | Yes (`exceptionalTrait` persisted on instance) |
| **Boss Phase 2 Enrage** | `battleEngine.ts` + `BattleScreen.tsx` (`STAT_STAGE` + Phase 2 message) | Shield shatter + Enrage surge callout + stat stage badges | Floating text + log | Yes (guarded by shield/stage check) |
| **Echo Finale & Echo Arena** | `runEngine.ts` (`createEchoFinaleEncounter`), `HallOfFameModal.tsx`, `App.tsx` | Echo Champion title plate, immutable snapshot team, isolated Arena | Standard battle speed/reduced motion | Yes (isolated from active run & Hall of Fame) |
| **Battle Entrance / Switch-In** | `BattleScreen.tsx` (`SWITCH_IN`) | Slide-in entrance animation + entry ability triggers | Instant render | Yes |
| **Fainting** | `BattleScreen.tsx` (`FAINT`) | Opacity/drop fade + forced switch prompt | Instant state update | Yes |
| **Victory & Defeat** | `App.tsx` (`phase === victory/gameover`), `BattleScreen.tsx` (`VICTORY`/`DEFEAT`) | Trophy/Skull summary panel, Gold/Wave/Hall of Fame summary | Static panel | Yes |

## 2. Full Move-to-Animation Coverage Table (`HYP-238`)

| Move ID | Animation Style | Primary / Secondary | Shake | Flash | Base Duration | Effect Description |
|---|---|---|---|---|---:|---|
| `tackle` | `impact_rush` | `#e2e8f0` / `#94a3b8` | false | false | 400ms | Direct kinetic charge impact |
| `scratch` | `claw_slash` | `#f8fafc` / `#cbd5e1` | false | false | 400ms | Sharp white triple-claw rakes |
| `pound` | `impact_rush` | `#f1f5f9` / `#cbd5e1` | false | false | 400ms | Heavy downward kinetic slam |
| `quick_attack` | `impact_rush` | `#fef08a` / `#ffffff` | false | true | 340ms | High-speed afterimage dash |
| `extreme_speed` | `impact_rush` | `#fde047` / `#38bdf8` | true | true | 360ms | Blinding Mach-2 golden flash rush |
| `slash` | `claw_slash` | `#ffffff` / `#facc15` | false | true | 420ms | Crisp glowing critical slash |
| `body_slam` | `impact_rush` | `#cbd5e1` / `#fbbf24` | true | false | 480ms | Full-weight shockwave drop |
| `double_edge` | `impact_rush` | `#f8fafc` / `#ef4444` | true | true | 520ms | Reckless crimson-white ram |
| `hyper_voice` | `debuff_wave` | `#f8fafc` / `#38bdf8` | true | true | 520ms | Expanding sonic shock rings |
| `tri_attack` | `energy_beam` | `#ef4444` / `#38bdf8` | true | true | 540ms | Tri-elemental Fire/Ice/Electric prism beam |
| `facade` | `impact_rush` | `#fb923c` / `#fde047` | true | true | 460ms | Burning determination strike |
| `headbutt` | `impact_rush` | `#e2e8f0` / `#fbbf24` | true | false | 440ms | Concussive skull impact |
| `double_slap` | `impact_rush` | `#fbcfe8` / `#ffffff` | false | false | 420ms | Rapid multi-slap bursts |
| `growl` | `debuff_wave` | `#cbd5e1` / `#94a3b8` | false | false | 440ms | Acoustic warning soundwaves |
| `tail_whip` | `debuff_wave` | `#fde047` / `#ffffff` | false | false | 420ms | Distracting charm ripples |
| `swords_dance` | `sword_dance` | `#38bdf8` / `#fde047` | false | true | 560ms | Orbiting luminous pixel broadswords |
| `protect` | `protect_shield` | `#34d399` / `#a7f3d0` | false | true | 500ms | Hexagonal emerald energy shield |
| `recover` | `heal_pulse` | `#4ade80` / `#fef08a` | false | true | 540ms | Ascending cellular restoration orbs |
| `shell_smash` | `sword_dance` | `#f97316` / `#facc15` | true | true | 560ms | Shattering shell surge aura |
| `glare` | `debuff_wave` | `#facc15` / `#ef4444` | false | true | 480ms | Intimidating paralyzing gaze |
| `sing` | `debuff_wave` | `#f472b6` / `#fbcfe8` | false | false | 520ms | Floating lullaby sound waves |
| `supersonic` | `debuff_wave` | `#a78bfa` / `#38bdf8` | false | false | 460ms | Disorienting ultrasonic rings |
| `belly_drum` | `sword_dance` | `#ef4444` / `#fde047` | true | true | 560ms | Thundering drum power surge |
| `ember` | `flame_stream` | `#fb923c` / `#fde047` | false | false | 440ms | Volley of glowing fire sparks |
| `flame_wheel` | `fire_burst` | `#f97316` / `#fde047` | false | true | 460ms | Spinning blazing wheel tackle |
| `fire_fang` | `venom_fang` | `#ef4444` / `#fb923c` | false | false | 450ms | Fiery jaw crunch burst |
| `fire_punch` | `fire_burst` | `#f97316` / `#fef08a` | true | true | 460ms | Blazing fist detonation |
| `flamethrower` | `flame_stream` | `#ef4444` / `#fde047` | true | true | 580ms | Sustained roaring jet of flames |
| `fire_blast` | `meteor_storm` | `#dc2626` / `#fef08a` | true | true | 640ms | Massive kanji-star inferno detonation |
| `flare_blitz` | `fire_burst` | `#ef4444` / `#facc15` | true | true | 560ms | Cloaked supersonic wildfire crash |
| `blaze_kick` | `fire_burst` | `#fb923c` / `#ef4444` | true | true | 480ms | Sweeping flaming arc kick |
| `heat_wave` | `flame_stream` | `#f97316` / `#dc2626` | true | true | 560ms | Scorching thermal wind torrent |
| `overheat` | `fire_burst` | `#b91c1c` / `#fef08a` | true | true | 640ms | Blinding white-hot supernova flare |
| `will_o_wisp` | `dark_orb` | `#818cf8` / `#38bdf8` | false | true | 520ms | Sinister orbiting ghostly blue flames |
| `sacred_fire` | `fire_burst` | `#f43f5e` / `#fde047` | true | true | 600ms | Mystical crimson-gold phoenix flames |
| `water_gun` | `tidal_wave` | `#38bdf8` / `#e0f2fe` | false | false | 420ms | Pressurized jet of water |
| `aqua_jet` | `impact_rush` | `#38bdf8` / `#ffffff` | false | true | 360ms | High-velocity aquatic torpedo dash |
| `water_pulse` | `tidal_wave` | `#0ea5e9` / `#bae6fd` | false | false | 480ms | Pulsing concentric water rings |
| `bubble_beam` | `tidal_wave` | `#60a5fa` / `#e0f2fe` | false | false | 480ms | Stream of shimmering pressurized bubbles |
| `waterfall` | `tidal_wave` | `#0284c7` / `#7dd3fc` | true | true | 500ms | Crashing vertical cascade rush |
| `scald` | `tidal_wave` | `#38bdf8` / `#fb923c` | true | false | 520ms | Steaming boiling water torrent |
| `surf` | `tidal_wave` | `#0284c7` / `#e0f2fe` | true | true | 600ms | Giant cresting tidal wave across arena |
| `aqua_tail` | `tidal_wave` | `#2563eb` / `#93c5fd` | true | false | 480ms | Raging ocean tail sweep |
| `muddy_water` | `tidal_wave` | `#a16207` / `#38bdf8` | true | false | 540ms | Surging murky brown floodwave |
| `hydro_pump` | `energy_beam` | `#0284c7` / `#e0f2fe` | true | true | 600ms | High-pressure hydro cannon blast |
| `crabhammer` | `impact_rush` | `#0ea5e9` / `#f8fafc` | true | true | 480ms | Crushing aquatic pincer smash |
| `vine_whip` | `claw_slash` | `#22c55e` / `#86efac` | false | false | 420ms | Snapping twin vine lashes |
| `absorb` | `heal_pulse` | `#4ade80` / `#bbf7d0` | false | false | 460ms | Draining green vitality orbs |
| `mega_drain` | `heal_pulse` | `#22c55e` / `#fde047` | false | true | 500ms | Dense stream of siphoned energy |
| `razor_leaf` | `claw_slash` | `#4ade80` / `#16a34a` | false | false | 460ms | Spinning volley of razor leaves |
| `bullet_seed` | `impact_rush` | `#84cc16` / `#fef08a` | false | false | 480ms | Rapid-fire seed barrage |
| `giga_drain` | `heal_pulse` | `#16a34a` / `#a3e635` | true | true | 540ms | Massive emerald life-drain beam |
| `seed_bomb` | `rock_barrage` | `#65a30d` / `#fde047` | true | false | 500ms | Exploding falling seed pods |
| `energy_ball` | `energy_beam` | `#22c55e` / `#fef08a` | true | true | 520ms | Concentrated emerald nature sphere |
| `leaf_blade` | `blade_cross` | `#10b981` / `#bbf7d0` | true | true | 480ms | Glowing emerald sword-leaf cross-slash |
| `solar_beam` | `energy_beam` | `#fde047` / `#4ade80` | true | true | 640ms | Charging solar core into blinding laser |
| `leaf_storm` | `wind_gust` | `#16a34a` / `#86efac` | true | true | 600ms | Whirling hurricane of sharp foliage |
| `leech_seed` | `toxic_splash` | `#4ade80` / `#166534` | false | false | 480ms | Arcing seed pods sprouting vines |
| `sleep_powder` | `toxic_splash` | `#38bdf8` / `#a7f3d0` | false | false | 500ms | Drifting shimmering sleep pollen |
| `spore` | `toxic_splash` | `#fde047` / `#f472b6` | false | true | 520ms | Dense hypnotic mushroom spore cloud |
| `synthesis` | `heal_pulse` | `#fde047` / `#4ade80` | false | true | 540ms | Sunbeam restorative glow |
| `thunder_shock` | `lightning_bolt` | `#fde047` / `#ffffff` | false | true | 420ms | Quick jolt of yellow lightning |
| `spark` | `lightning_bolt` | `#facc15` / `#38bdf8` | false | true | 440ms | Electrified dash with sparks |
| `thunder_punch` | `lightning_bolt` | `#facc15` / `#fef08a` | true | true | 460ms | Crackling electrified uppercut |
| `discharge` | `lightning_bolt` | `#fde047` / `#38bdf8` | true | true | 540ms | Radiating ring of electric arcs |
| `thunderbolt` | `lightning_bolt` | `#facc15` / `#ffffff` | true | true | 560ms | Concentrated vertical thunderbolt strike |
| `wild_charge` | `lightning_bolt` | `#eab308` / `#fef08a` | true | true | 520ms | High-voltage reckless tackle |
| `thunder` | `lightning_bolt` | `#fde047` / `#38bdf8` | true | true | 640ms | Sky-splitting storm lightning pillar |
| `volt_tackle` | `lightning_bolt` | `#facc15` / `#f97316` | true | true | 600ms | Blazing golden-electric blitz |
| `thunder_wave` | `lightning_bolt` | `#fde047` / `#a78bfa` | false | true | 460ms | Paralyzing static pulse web |
| `powder_snow` | `ice_beam` | `#bae6fd` / `#ffffff` | false | false | 460ms | Flurry of icy snow crystals |
| `ice_shard` | `ice_beam` | `#38bdf8` / `#e0f2fe` | false | true | 380ms | Rapid hurled glacial dagger |
| `icy_wind` | `wind_gust` | `#7dd3fc` / `#e0f2fe` | false | false | 480ms | Chilling frost gust |
| `ice_punch` | `ice_beam` | `#38bdf8` / `#ffffff` | true | true | 460ms | Frozen knuckle shatter impact |
| `icicle_spear` | `ice_beam` | `#0ea5e9` / `#bae6fd` | false | false | 500ms | Volley of sharp ice lances |
| `ice_beam` | `ice_beam` | `#38bdf8` / `#e0f2fe` | true | true | 580ms | Zig-zagging cryogenic beam & frost crystals |
| `blizzard` | `frost_nova` | `#bae6fd` / `#ffffff` | true | true | 640ms | Howling whiteout crystalline frost nova |
| `icicle_crash` | `meteor_storm` | `#38bdf8` / `#e0f2fe` | true | true | 560ms | Crashing giant icicles from above |
| `karate_chop` | `claw_slash` | `#ef4444` / `#fbbf24` | false | false | 420ms | Sharp martial downward chop |
| `mach_punch` | `impact_rush` | `#f97316` / `#fde047` | false | true | 340ms | Blinding priority fist strike |
| `double_kick` | `impact_rush` | `#ef4444` / `#fca5a5` | false | false | 440ms | Rapid twin martial kicks |
| `brick_break` | `claw_slash` | `#f97316` / `#ffffff` | true | true | 460ms | Barrier-shattering palm strike |
| `drain_punch` | `heal_pulse` | `#fb923c` / `#4ade80` | true | true | 500ms | Energy-siphoning martial punch |
| `aura_sphere` | `energy_beam` | `#38bdf8` / `#818cf8` | true | true | 540ms | Homing blue aura energy sphere |
| `cross_chop` | `blade_cross` | `#dc2626` / `#fde047` | true | true | 500ms | X-shaped high-crit double chop |
| `close_combat` | `impact_rush` | `#dc2626` / `#fbbf24` | true | true | 580ms | Relentless barrage of fierce blows |
| `focus_blast` | `energy_beam` | `#f97316` / `#fde047` | true | true | 620ms | Concentrated fiery-gold energy blast |
| `bulk_up` | `sword_dance` | `#ef4444` / `#fb923c` | false | true | 500ms | Muscular power-up crimson aura |
| `poison_sting` | `toxic_splash` | `#a855f7` / `#d8b4fe` | false | false | 400ms | Venomous needle dart |
| `acid` | `toxic_splash` | `#a3e635` / `#c084fc` | false | false | 440ms | Corrosive bubbling spray |
| `poison_jab` | `toxic_splash` | `#9333ea` / `#a3e635` | true | false | 460ms | Steeped venomous thrust |
| `sludge_bomb` | `toxic_splash` | `#9333ea` / `#d946ef` | true | false | 520ms | Hurled exploding sludge glob |
| `sludge_wave` | `tidal_wave` | `#7e22ce` / `#c084fc` | true | true | 580ms | Giant surging violet sludge wave |
| `gunk_shot` | `rock_barrage` | `#6b21a8` / `#a3e635` | true | true | 560ms | Heavy toxic barrage impact |
| `toxic` | `toxic_splash` | `#581c87` / `#e879f9` | false | true | 520ms | Bubbling lethal poison puddle |
| `mud_slap` | `quake_fissure` | `#b45309` / `#d97706` | false | false | 420ms | Splattering mud toss |
| `bulldoze` | `quake_fissure` | `#d97706` / `#fde047` | true | false | 500ms | Ground-stomping tremor |
| `dig` | `quake_fissure` | `#92400e` / `#fbbf24` | true | false | 520ms | Subterranean ambush eruption |
| `earth_power` | `quake_fissure` | `#f59e0b` / `#ef4444` | true | true | 560ms | Erupting golden tectonic pillar |
| `earthquake` | `quake_fissure` | `#d97706` / `#fef08a` | true | true | 640ms | Arena-shattering seismic fissures |
| `precipice_blades` | `quake_fissure` | `#dc2626` / `#fb923c` | true | true | 660ms | Jagged crimson stone blades erupting |
| `peck` | `impact_rush` | `#f8fafc` / `#93c5fd` | false | false | 380ms | Sharp beak jab |
| `wing_attack` | `wind_gust` | `#e2e8f0` / `#93c5fd` | false | false | 440ms | Wide sweeping wing strike |
| `aerial_ace` | `claw_slash` | `#e0f2fe` / `#ffffff` | false | true | 420ms | Unavoidable lightning-fast air slash |
| `air_slash` | `wind_gust` | `#bae6fd` / `#38bdf8` | true | true | 500ms | Crescent blade of slicing air |
| `drill_peck` | `impact_rush` | `#cbd5e1` / `#38bdf8` | true | false | 480ms | Corkscrew spinning beak strike |
| `hurricane` | `wind_gust` | `#94a3b8` / `#38bdf8` | true | true | 640ms | Roaring vortex tempest |
| `brave_bird` | `wind_gust` | `#38bdf8` / `#fde047` | true | true | 580ms | Blazing sky-dive impact |
| `roost` | `heal_pulse` | `#bae6fd` / `#4ade80` | false | true | 500ms | Feathered restorative perch glow |
| `confusion` | `energy_beam` | `#f472b6` / `#c084fc` | false | true | 460ms | Shimmering telekinetic pulse |
| `psybeam` | `energy_beam` | `#ec4899` / `#38bdf8` | false | true | 500ms | Prismatic rainbow psychic ray |
| `zen_headbutt` | `impact_rush` | `#f472b6` / `#38bdf8` | true | true | 480ms | Psychic-coated headbutt slam |
| `psychic` | `psychic_rings` | `#ec4899` / `#e879f9` | true | true | 580ms | Overwhelming telekinetic crush wave |
| `psyshock` | `psychic_rings` | `#d946ef` / `#fde047` | true | true | 540ms | Materialized psychic shockwave |
| `psystrike` | `meteor_storm` | `#c026d3` / `#38bdf8` | true | true | 640ms | Shattering astral psychic orb blast |
| `calm_mind` | `sword_dance` | `#f472b6` / `#818cf8` | false | true | 520ms | Serene glowing meditation rings |
| `agility` | `sword_dance` | `#38bdf8` / `#ffffff` | false | true | 460ms | Speed-blur afterimage rings |
| `hypnosis` | `debuff_wave` | `#a855f7` / `#f472b6` | false | true | 520ms | Hypnotic oscillating rings |
| `bug_bite` | `venom_fang` | `#84cc16` / `#bef264` | false | false | 420ms | Snapping mandible crunch |
| `silver_wind` | `wind_gust` | `#e2e8f0` / `#a3e635` | false | true | 520ms | Glittering powdery wind gust |
| `x_scissor` | `blade_cross` | `#84cc16` / `#fef08a` | true | true | 480ms | Crisp glowing green X-slash |
| `bug_buzz` | `debuff_wave` | `#a3e635` / `#fde047` | true | true | 540ms | Resonant sonic insect wave |
| `leech_life` | `heal_pulse` | `#84cc16` / `#ef4444` | true | false | 500ms | Draining crimson-green fangs |
| `megahorn` | `impact_rush` | `#65a30d` / `#fde047` | true | true | 580ms | Colossal green-gold horn ram |
| `quiver_dance` | `sword_dance` | `#a3e635` / `#f472b6` | false | true | 560ms | Mystical sparkling petal dance |
| `rock_throw` | `rock_barrage` | `#a8a29e` / `#d6d3d1` | false | false | 440ms | Hurled jagged boulder |
| `rock_tomb` | `rock_barrage` | `#78716c` / `#d97706` | true | false | 500ms | Falling enclosing stone slabs |
| `rock_slide` | `rock_barrage` | `#a8a29e` / `#fbbf24` | true | false | 560ms | Avalanche of tumbling boulders |
| `power_gem` | `energy_beam` | `#fbbf24` / `#f472b6` | true | true | 540ms | Sparkling gemstone prism laser |
| `stone_edge` | `rock_barrage` | `#d6d3d1` / `#fde047` | true | true | 560ms | Erupting razor-sharp stone spires |
| `head_smash` | `rock_barrage` | `#78716c` / `#ef4444` | true | true | 640ms | Cataclysmic rocky skull crash |
| `lick` | `dark_orb` | `#a855f7` / `#f472b6` | false | false | 400ms | Spectral ghostly swipe |
| `shadow_sneak` | `dark_orb` | `#4c1d95` / `#a855f7` | false | true | 380ms | Extending shadow ambush strike |
| `shadow_claw` | `claw_slash` | `#7c3aed` / `#e879f9` | true | true | 480ms | Wicked violet phantom claw slash |
| `shadow_ball` | `dark_orb` | `#6d28d9` / `#c084fc` | true | true | 560ms | Swirling dark spectral sphere |
| `confuse_ray` | `dark_orb` | `#fde047` / `#a855f7` | false | true | 500ms | Eerie erratic spectral ray |
| `dragon_breath` | `dragon_surge` | `#6366f1` / `#38bdf8` | false | true | 520ms | Mystic draconic energy breath |
| `dragon_claw` | `blade_cross` | `#4f46e5` / `#38bdf8` | true | true | 500ms | Fierce glowing indigo dragon cross-claws |
| `dragon_pulse` | `dragon_surge` | `#6366f1` / `#e879f9` | true | true | 580ms | Roaring draconic twin-helix shockwave |
| `outrage` | `fire_burst` | `#4f46e5` / `#ef4444` | true | true | 620ms | Unbridled crimson-violet draconic fury |
| `draco_meteor` | `rock_barrage` | `#f97316` / `#6366f1` | true | true | 680ms | Raining flaming cosmic dragon meteors |
| `dragon_dance` | `sword_dance` | `#6366f1` / `#f43f5e` | false | true | 560ms | Swirling draconic mystic rings |
| `bite` | `venom_fang` | `#52525b` / `#e4e4e7` | false | false | 440ms | Vicious clamping fangs |
| `sucker_punch` | `blade_cross` | `#27272a` / `#f43f5e` | true | true | 400ms | Sneaky shadow-step ambush |
| `night_slash` | `blade_cross` | `#3f3f46` / `#c084fc` | true | true | 480ms | Flash of dark-violet moonlight cross-slash |
| `crunch` | `venom_fang` | `#3f3f46` / `#f43f5e` | true | false | 480ms | Armor-breaking fang crunch |
| `dark_pulse` | `psychic_rings` | `#18181b` / `#a855f7` | true | true | 560ms | Expanding rings of dark malice |
| `nasty_plot` | `sword_dance` | `#581c87` / `#f43f5e` | false | true | 520ms | Scheming dark-crimson aura |
| `metal_claw` | `claw_slash` | `#cbd5e1` / `#94a3b8` | false | true | 440ms | Gleaming metallic claw rake |
| `bullet_punch` | `impact_rush` | `#e2e8f0` / `#38bdf8` | false | true | 360ms | Rapid silver priority fist |
| `iron_head` | `impact_rush` | `#94a3b8` / `#f8fafc` | true | true | 480ms | Metallic chrome headbutt smash |
| `flash_cannon` | `energy_beam` | `#e2e8f0` / `#38bdf8` | true | true | 560ms | Silver-white concentrated light beam |
| `meteor_mash` | `meteor_storm` | `#94a3b8` / `#fde047` | true | true | 600ms | Star-trailed comet fist impact |
| `iron_tail` | `blade_cross` | `#cbd5e1` / `#fde047` | true | true | 520ms | Gleaming steel tail cleave |
| `iron_defense` | `protect_shield` | `#94a3b8` / `#e2e8f0` | false | true | 500ms | Hardening metallic sheen barrier |
| `fairy_wind` | `wind_gust` | `#f472b6` / `#fbcfe8` | false | false | 460ms | Sparkling pastel fairy breeze |
| `draining_kiss` | `heal_pulse` | `#f472b6` / `#4ade80` | false | true | 480ms | Pink heart-sparkle vitality drain |
| `dazzling_gleam` | `psychic_rings` | `#f9a8d4` / `#fef08a` | true | true | 560ms | Blinding iridescent fairy flash |
| `play_rough` | `impact_rush` | `#f472b6` / `#fde047` | true | false | 520ms | Wild sparkling cloud scuffle |
| `moonblast` | `meteor_storm` | `#f472b6` / `#e0f2fe` | true | true | 640ms | Lunar orb crashing down in pink light |
| `charm` | `debuff_wave` | `#fbcfe8` / `#f472b6` | false | false | 460ms | Floating pastel charm ripples |
