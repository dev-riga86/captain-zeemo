# Captain Zeemo: The Game — Requirements (v1, prototype)

*Draft 15 Dec 2026. Purpose: brief for a separate Claude session that builds a playable browser prototype. The social media work stays in its own session.*

---

## 1. The brand in one paragraph

**Captain Zeemo** is a small dog with big opinions and zero chill. He is an AI-animated version of a real Shih Tzu, starring in short comedy episodes on YouTube Shorts and Instagram Reels (Mon · Wed · Fri). He talks only through deadpan "inner voice" thought bubbles. He is convinced he is the Captain of the house, defending it from everyday "villains": the pigeon, the delivery man at the door, broccoli, the vacuum cleaner ("Doomsday"), and anything else that dares to exist.

- **Bio:** "Small dog. Big opinions. Zero chill. 🐾 Captain of the house · Guilty until sniffed innocent."
- **YouTube:** https://www.youtube.com/@CaptainZeemo
- **Instagram:** https://www.instagram.com/captain.zeemo/
- **Threads:** @captain.zeemo · **X:** @CaptainZeemo
- **Tone:** cute, deadpan, cheeky, never mean. Family-friendly. Comic-book energy (BOOM! POW! WOOF!).

## 2. Captain Zeemo — the character

| Trait | Detail |
|---|---|
| Breed / coat | Shih Tzu. Gold-tan and white coat; white face and muzzle with gold-brown patches around the eyes and ears |
| Signature look | **Red bow tie with white polka dots** (always at the front of the collar), short-trimmed ears with darker tan tips hanging close to the head, a small **underbite** |
| Eyes | Near-black, no eye whites |
| Expression | Small natural smile or deadpan. Cheeky = tongue tip out + head tilt. Ears never perk up. Top teeth never show |
| Personality | Proud, dramatic, self-appointed hero. Thinks every defeat was "all part of the plan" or a "strategic retreat" |
| Real habits (great game mechanics) | Rolls things under the sofa to hide them ("Banished. To the Shadow Realm."). Stands on his hind legs to beg or celebrate. Sits on things to claim them |
| Outfits / skins | Red polka-dot bow tie (default) · hero costume (blue felt eye mask with a white Z, red silky cape, round shield brooch with a white paw print, no bow tie) · holiday knit bow tie · tux bandana · gold bow tie with shiny red polka dots · coloured bow tie variants (yellow, royal blue, orange) |

**Supporting cast (from the episodes):**
- **Mommy** — off-screen voice only. **Daddy** — Zeemo's favourite human, only mentioned, never shown. Humans never show faces (a hand, feet or slippers at most).
- **The Squeakers** — Zeemo's squeaky-toy squad: Mistar Muscles (faded bodybuilder toy), Count Dooki (long-neck duck), Betti (plush octopus), BowZilla (blue cartoon dino chew toy), Banjee. Possible allies, helpers or collectibles.
- **Stripes the Squirrel** — garden rival and cookie thief.

## 3. Game concept

- **Genre:** 2D side-scrolling runner/platformer ("Zeemo's running journey").
- **Art style:** paper-cut / layered cut-out look, bright pastel comic palettes, halftone dots, comic burst words on hits (BOOM! POW! WOOF!).
- **Must be original:** run-and-jump platforming is a common genre, but every character, level, sound and visual is our own. Do not copy or imitate any existing game's characters, worlds, music or look.
- **Platform for the prototype:** web browser (HTML5/JS), playable on mobile with touch, and on desktop with a keyboard. A mobile app comes later, only if the prototype tests well.
- **Future-proof for Android and iOS:** the owner may scale this to native Android and iOS apps. Choose a tech stack now that can be ported without a rewrite. For example, a web game engine (such as Phaser) that can be wrapped into app-store builds (such as with Capacitor), or an engine that exports to web, Android and iOS from one project (such as Godot). Also design for:
  - portrait-first touch controls and different screen sizes and notches
  - offline play
  - asset sizes suitable for app stores
  - save data kept separate from game code, so it can later sync to an account

## 4. Core gameplay

- **Run:** auto-run or player-controlled (pick whichever tests better; offer both if cheap).
- **Jump:** tap = small hop, hold = higher jump. Double jump = Zeemo's hind-leg "spring".
- **Bark:** a short-range "WOOF!" shockwave that stuns small enemies (with a cooldown).
- **Sit:** sit on an object or enemy to claim or squash it (Zeemo's real "possession is nine-tenths of the law" move).
- **Hide in the Shadow Realm:** roll enemies or items under sofas or beds to banish them, and find secret areas there.
- **Collect:** treats (score), bow ties (currency or skins), paw stamps (level stars).
- **Health:** 3 paws. Lose one per hit, and gain one back from a rare big treat.
- **Failure lines:** short deadpan quips on game over ("Strategic. Retreat.", "That was a test.").

## 5. Levels — unlimited, with variation

**No fixed list of levels or bosses.** The game should support endless or very many levels, built from reusable themed chunks with small changes each time.

- **Themes (biomes), expandable at any time:** Home (living room, sofa, kitchen, dining corner), Garden, the Front Door, Walk (street and park), Store Room, Beach, plus seasonal or weekly themes that mirror the channel (Christmas, Doomsday/comic chaos, Wizard/starry spell, monsoon, Diwali, birthday…).
- **Procedural or semi-procedural generation:** stitch hand-made level chunks in a random order, with seeded variation in:
  - platform heights, gaps and object placement
  - enemy mix and density (difficulty rises with the level number)
  - time of day and palette (day, sunset, night)
  - weather (sun, rain, snow)
  - a random "mutator" per level (e.g. slippery tiles, a vacuum chase, low gravity, "the floor is lava", treats doubled)
- **Every N levels:** a boss or mini-boss encounter, or a bonus round (e.g. a treat-shower dash).
- **Easy to add content:** themes, enemies and items should be data-driven (config/JSON), so new episode villains can drop into the game without code changes.

## 6. Enemies and bosses — open-ended

Enemies come from the episodes and keep growing as the channel adds new "villains". Examples only, **not** a limit:
- The Pigeon (swoops from above), Broccoli (bounces), the robot vacuum / **Doomsday** (chases, sucks you in), Stripes the Squirrel (steals treats), the Curtain Ghost, a red Crab (beach), a brown cat, the delivery man's sneakers (stomp from the doorway), the bath ("the B-word") as a hazard.
- **Behaviour patterns to reuse:** walker, flyer, bouncer, charger, thief, stationary hazard, chaser.
- **Bosses:** large versions with 2–3 phases (e.g. Doomsday: chase → suction → overheat and break down).

## 7. Power-ups (examples, expandable)

| Power-up | Effect |
|---|---|
| Hero cape | Glide over long gaps |
| Wizard hat | Cast a spell (turns enemies into treats) |
| Delivery box | Hide inside for a shield for a few seconds |
| Squeaker toy | A helper squad member joins for a short time (e.g. Mistar Muscles punches, Count Dooki honks) |
| Gold bow tie | Score multiplier |

## 8. Audio

- Barks, woofs, grrs, comic hits, whooshes and short jingles, all **licensed** (own recordings, royalty-free with a licence, or commissioned/generated). No meme clips or copyrighted music.
- Optional: Zeemo's voice lines for quips (the channel already has a consistent voice).

## 9. Prototype scope (Phase 1)

1. One playable theme (Home), endless-run with chunk stitching.
2. Zeemo with run, jump, double jump, bark, and 3-paw health.
3. 3 enemy types (e.g. Pigeon, Broccoli, Vacuum) plus treats.
4. 1 power-up (hero cape).
5. Score, best score, game-over screen with a Zeemo quip and a "Play again" button.
6. Mobile touch controls; runs well on a mid-range Android phone.
7. A shareable web link to test with fans (e.g. a link in the Instagram/YouTube bio, or a Story).

**Phase 2 (if fans like it):** more themes, a boss, skins (bow ties and outfits), daily challenge, leaderboard, seasonal events that match the channel's weekly themes.
**Phase 3:** a mobile app build, monetisation (cosmetic skins, rewarded ads, sponsored levels from pet brands, always disclosed).

## 10. When to build what

- Prototype now is fine as a cheap test. A full mobile game only once the channel shows traction (suggested trigger: about 50k combined followers or steady brand interest).
- Measure from the prototype: plays per visitor, average run length, replay rate, shares.

## 11. Rules and guardrails

- **Original IP only:** no characters, names, logos, music or level designs from other games, films or brands (no superhero names, no wizard-franchise names or symbols, no trademarked monsters).
- **No brand logos** on props (shoes, boxes, toys).
- **Privacy:** family appear only as "Mommy" and "Daddy" (voice or mentions); other family members only by pet names; no real names or locations.
- **AI disclosure:** label AI-generated art where platforms or stores require it.
- **Kid-safe** content and tone.

## 12. Available assets (Higgsfield account)

Existing Higgsfield Elements can be reused for game art (sprites, backgrounds, key art):
- Captain Zeemo (character) `62b7fe31-d415-4cf5-a86f-814babacb792`
- Captain Zeemo Hero Costume `5e8944a8-077d-481d-82aa-47cec50e16e2`
- Doomsday the Vacuum `c751243b-45ab-41a3-a83d-7f3248ca5933` · The Pigeon `9a9d4bb5-7128-4db9-bded-8973741d55ee` · Stripes the Squirrel `fb587def…` (full id in Higgsfield Elements)
- Squeakers: Mistar Muscles `f4015cae-ea9a-4e71-b3f4-bde0b9a2883d`, Count Dooki `740d269b-6f9c-42fb-9352-7c4fd8360589`, Betti `4f9b2ae2-0e10-4e63-9e9e-39ce6a9ba55e` (BowZilla and Banjee are also in Elements)
- Sets: Zeemo's Living Room `7661c989-b0ad-4c5f-bb82-b9a332732828`, Sofa Perch `8bfb36c2-dc1a-4ac8-94b0-8181cdde0067`, Front Door `85ea579c-380a-45c5-9705-da900149f5a6`, Garden `a8026014-5700-46e4-b82c-0007db5c3be4`, Dining Corner `ccaab4cc-81a8-4e44-921e-0711ae7d352a`, The Shadow Realm `c1293d58-2756-4ce4-aba6-212f5177ed8d`, Store Room `9efa98df-35ed-4504-8a77-3a41cf3e9409`, Christmas Corner `efcb0d27-3ea9-4619-bdcc-674f7693fce3`
- Props: Delivery Box `8ab87a54-8cc0-496f-b14d-f049832438c6`, Santa's Cookie `6660fd49-3fe9-4399-b1f2-28d5e0e9fe19`, Zeemo Paw Stamp `bd7b82fb-5917-4d23-a90c-f73186019f30`, Holiday Knit Bow Tie `cc948b0d-2019-493c-9cd3-3b726f425ec9`, Tux Bandana `c8b45c19-df71-4e8c-a0af-9becb0091f3f`
- Brand: "CAPTAIN ZEEMO" hero title logo (transparent PNG) and profile picture in the Higgsfield Avatar folder.

Note: the episode art is photoreal. For the game's paper-cut style, generate new stylised sprites using these Elements as character references, so Zeemo stays recognisable (bow tie, underbite, ear shape, coat colours).
