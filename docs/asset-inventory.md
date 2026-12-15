# Captain Zeemo Game: Asset Inventory

How it works: every asset gets an ID and moves through the gates **Proposed → Approved (spend OK) → Generated → Implemented**, or goes to **Rejected** with a reason.
Nothing is generated until Ritu approves the spend. Costs are Higgsfield credits, quoted with the estimate tool before generating.
Last updated: 15 Dec 2026 (hybrid plan). Credits spent so far: **19.8** (balance 449.35 on 15 Dec, which includes spends from other work).

**Plan: hybrid (Ritu, 15 Dec).** Higgsfield for Zeemo, enemies, logo and backgrounds. Code-drawn art and code/CC0 sounds (e.g. Kenney.nl) for UI, props and SFX. **Fallback:** any code or CC0 asset that doesn't look or sound good enough gets proposed for Higgsfield with its own quote.
Source tags: **[HF]** = Higgsfield (costs credits) · **[Code]** = drawn or synthesised in code (0 cr) · **[CC0]** = free public-domain pack (0 cr).
**Totals (estimate):** batch 1 = 7 cr · batch 2 = about 9 cr · later = about 40 cr, +15–20 cr if the 2 music loops are generated (or 0 with a licensed or CC0 track).
**Phase 1 total: about 60 credits (about 78 with generated music), about 70 asset files.**

Style rules for every asset: original only, no brand logos or text on props, kid-safe, paper-cut look (flat colours, white paper edge, soft drop shadow, halftone dots).
Zeemo must keep his red polka-dot bow tie at the front, short hanging ears with dark tan tips, and **near-black eyeballs with a thin sliver of eye-white** at the edge (cartoon paper style only; Ritu, 15 Dec). **Underbite: none in the run pose** (mouth closed, no teeth showing). It's only for close-up and idle poses (Ritu, 15 Dec).

## Proposed (waiting for Ritu's spend approval)
Test batch 1: style test and logo, **7 credits total, all spent** (style test 3 cr + logo tests 4 cr). Logo tests are now under Generated.

Logo palette (contrast while keeping the felt feel): warm cream/tan felt (Zeemo), bow-tie red #D7262E, deep navy #1E2A5A for outlines and depth, sunny yellow #FFC93C accent, white paper edges. Must read clearly on light and dark backgrounds.

Batch 2: fanfare, Journey map and Hero Mode (proposed 15 Dec, **about 9 credits** with the hybrid plan, generated after the style is picked)
- [ ] [HF] **A-009 Zeemo celebrate pose**. Up on his hind legs, front paws up, happy tongue-out, bow tie at the front. *1 cr*
- [ ] [Code] **A-010 Results card frame**. A paper-cut scroll/card with a space for 3 paw-stars. *0 cr (was 1 cr on HF)* (the paw-star reuses the existing **Zeemo Paw Stamp** Element, 0 cr)
- [ ] [Code] **A-011 Fanfare jingle**, 4 s, original. *0 cr (HF fallback about 1.2 cr)*
- [ ] [Code/CC0] **A-012 Tally SFX**: counting tick, stamp thud, "new best" sparkle. *0 cr (HF fallback about 1.5 cr)*
- [ ] [HF] **A-013 to A-015 Journey map, Home house diorama**. 3 wide layers (back wall, path, foreground cut-outs). *2 cr each = 6 cr*
- [ ] [Code] **A-016 Journey node pedestal and locked door**. *0 cr (HF fallback 1 cr)*
- [ ] [HF] **A-017 Hero Mode HUD cape icon and Zeemo flying pose**. *2 cr*
- [ ] [Code] **A-018 Secret cushion prop** (the delivery box reuses the existing **Delivery Box** Element). *0 cr (HF fallback 1 cr)*
- [ ] [Code/CC0] **A-019 Hero Mode SFX**: power-up, countdown tick, power-down. *0 cr (HF fallback about 1.5 cr)*


## Approved (spend OK, not generated yet)
- [ ] *(none yet)*

## Approved style reference
- [x] [HF] **A-004 Zeemo style test, look D: "Soft felt and paper"**. The same pose, rounder and cuter, with a slightly felt-like texture and pastel shading. Transparent background. *GPT Image 2.6 · 1 cr · same refs* **Generated 15 Dec, 1 cr.** `art-source/style-test/A-004_soft-felt-paper.png` (job 21b36852). Notes: cutest and roundest; red collar with buckle ✓; near-black eyes with sliver ✓; mouth closed ✓. **✅ APPROVED 15 Dec as the game's art style** (soft felt and paper). All later Zeemo and character assets use this file as a style reference.

## Generated (waiting for Ritu's review)
- [x] [HF] **A-010 Felt cookie level markers (3 states)**. One transparent sheet: pale unbaked dough (locked), golden baked cookie with a cream centre for the number (current), same cookie with a bite + crumbs (completed). *GPT Image 2.6, high, 2k, transparent · 2 cr · ref: A-004* **Generated 15 Dec, 2 cr** (job 826a64e1). `art-source/ui/A-010_cookies-sheet.png`; web copies `assets/ui/cookie-dough|whole|bitten.webp` (256 px). Used on the Journey map (Ritu approved the spend 15 Dec).
- [x] [HF] **A-011 Felt road texture**. Seamless pastel felt-cobble strip, bent along the winding Journey road in code (Phaser Rope) with shadow, lip, grass tufts and pebbles. *GPT Image 2.6, high, 2k · 2 cr · ref: A-004* **Generated 15 Dec, 2 cr** (job 04a1ed84). `art-source/ui/A-011_felt-road-texture.png`; web copy `assets/ui/road-felt.webp` (798x192, tiles horizontally). Ritu approved the spend 15 Dec.
- [x] [HF] **A-012 Zeemo 3/4 run sheet (back + front)**. 2 rows x 4 run frames: three-quarter back view (running away/up) and three-quarter front view (running toward/down). Used for Zeemo's run on the portrait Journey map; he shrinks with distance. *GPT Image 2.6, high, 2k, transparent · 2 cr · ref: A-004* **Generated 15 Dec, 2 cr** (job b56ae0c5). `art-source/ui/A-012_zeemo-run-34-sheet.png`; web sheet `assets/ui/zeemo-run-34.webp` (227x200 frames, 0-3 back, 4-7 front). Ritu approved the spend 15 Dec.
- [x] [HF] **A-008 Pastel felt diorama background, wide (16:9)**. Layered felt shadow-box: peach scalloped curtains with polka-dot bows, powder-blue sky, butter clouds and sun, lilac and mint hills, peach cottage, mushrooms. Open sky for the logo. *GPT Image 2.6, high, 2k · 2 cr · ref: A-004* **Generated 15 Dec, 2 cr** (job 83200128). `art-source/backgrounds/A-008_home-bg-wide.png`; web copy `assets/backgrounds/diorama-wide.webp`. Used on landscape Home + Journey (idea #23, Ritu chose the diorama frame).
- [x] [HF] **A-009 Pastel felt diorama background, tall (9:16)**. Same scene for portrait phones: curtain top, big sky for the logo, hills + cottage low, plain ground for buttons. *GPT Image 2.6, high, 2k · 2 cr · ref: A-004* **Generated 15 Dec, 2 cr** (job 8f58d527). `art-source/backgrounds/A-009_home-bg-tall.png`; web copy `assets/backgrounds/diorama-tall.webp`. Used on portrait Home + Journey (idea #24).
- [x] [Code] **A-007c App icon: face-in-circle badge (Ritu's idea)**. Zeemo's head and bow tie cropped from the approved A-004 art inside a red felt ring with a white paper edge on navy felt, plus the CAPTAIN ZEEMO navy tab from L2 (A-006) below the bow tie. Built from existing approved art, *0 cr*. **Mock made 15 Dec.** `art-source/icon/A-007c_mock-1024.png` + preview. Notes: Zeemo instantly recognisable even at 48 px; the wording reads at 96 px and up, so the tiny favicon uses the face circle only. **✅ APPROVED by Ritu 15 Dec (no Higgsfield pass).** Exported: icon 1024/512/192, apple-touch 180, Android maskable 1024/512, favicon circle 1024/48/32/16 + favicon.ico, preview sheet. Scripts: compose-a007c-icon.py, compose-a007c-favicon.py.
- [x] [HF] **A-005 Logo test L1: "Felt badge stack"**. A round red felt badge reading **CAPTAIN ZEEMO** in cream letters, with a small paw-stamp. Below it, big **ZERO CHILL** letters in sunny yellow felt with a thick deep-navy outline and a white paper edge. A red polka-dot bow tie is tucked between the two parts. *GPT Image 2.6, high, 2k, transparent · 2 cr · ref: A-004* **Generated 15 Dec, 2 cr.** `art-source/logo-test/A-005_logo-L1-felt-badge-stack.png` (job ff05a93a). Notes: spelling correct ✓; strongest contrast and most readable at small sizes (good for app icon / favicon crops); clean transparency ✓; no Zeemo in it, so less personality.
- [x] [HF] **A-006 Logo test L2: "Hero cape banner"**. Bold cream felt **ZERO CHILL** letters with red outlines on a flowing red felt cape-banner. A small deep-navy felt tab on top reads **CAPTAIN ZEEMO**. Zeemo in A-004 style peeks over the top edge, tongue out, bow tie at the front. *GPT Image 2.6, high, 2k, transparent · 2 cr · ref: A-004* **Generated 15 Dec, 2 cr.** `art-source/logo-test/A-006_logo-L2-hero-cape-banner.png` (job 48c36a2c). Notes: spelling correct ✓; most heroic and on-brand, Zeemo peeking with tongue out, bow tie front ✓, ears hanging ✓; eyes read **dark brown rather than near-black**, and a red collar with gold buckle was added (as in A-004); busier at small sizes. **✅ Ritu picked L2 as the main title logo (15 Dec).** Ritu keeps L2 exactly as it is (no eye fix, 15 Dec).

## Rejected
- [x] [HF] **A-007b App icon: Zeemo-head silhouette (Higgsfield pass)**. Same brief as A-007: red felt head silhouette with long hanging ears (darker red, dark-tan tips), only CAPTAIN ZEEMO wording inside, polka-dot bow tie at the chin, navy felt background. *GPT Image 2.6, high, 2k, 1:1 · 2 cr · refs: A-006 + A-004* **Generated 15 Dec, 2 cr.** `art-source/icon/A-007b_icon-hf-master.png` (job 3eb2cf79). Notes: spelling correct ✓; much better felt texture; reads as a fluffy head with floppy ears; ears reach close to the left/right edges, so the phone-crop versions need it scaled down a little. Icon sizes to be exported after Ritu approves. **Not chosen (15 Dec): without a face it reads as a fluffy creature; replaced by A-007c.** File kept.
- [x] [Code] **A-007 App icon: Zeemo-head silhouette** (idea #22). Red felt in the shape of Zeemo's head from A-006, white paper edge, navy shadow, bow tie at the chin. Inside: only stylised wording, CAPTAIN small and arched on top, ZEEMO big across the middle (L2's cream felt letters, navy outline). No paw print or face (Ritu). Tiny favicon (16-32 px) = same silhouette + bow tie without words. Navy square background for Android/iOS masks. L2 (A-006) itself is the brand badge, so no separate badge. *0 cr in code (HF fallback about 2 cr)* **Drawn in code 15 Dec, 0 cr.** `art-source/icon/` (icon 1024/512/192, apple-touch 180, maskable 1024/512, favicon 48/32/16 without words, preview sheet; source script `draw-a007-icon.py`; font Fredoka, SIL Open Font License, file included). Notes: ZEEMO readable down to 48 px; ears are red felt with dark-tan fringe tips; navy felt background. **Rejected by Ritu 15 Dec ("looks like a red cauliflower"); replaced by A-007b.**
- [x] [HF] **A-001 Zeemo style test, look A: "Classic paper cut"**. Side view, mid-run, mouth closed with no underbite or teeth showing. Flat gold-tan and white paper layers, a thick white cut edge, soft shadow. Transparent background. *GPT Image 2.6, medium, 1k · 1 cr · refs: Captain Zeemo Element (62b7fe31…)* **Generated 15 Dec, 1 cr.** `art-source/style-test/A-001_classic-paper-cut.png` (job 95a72b9b). Notes: came out more felt-textured than flat; **green collar** (off-brand); bow tie front ✓, eye-white sliver ✓, mouth closed ✓. **Not chosen (Ritu picked A-004).** File kept for reference.
- [x] [HF] **A-002 Zeemo style test, look B: "Layered craft paper"**. The same pose with visible paper grain and 2–3 stacked layers for depth, like a cut-out diorama. Transparent background. *GPT Image 2.6 · 1 cr · same refs* **Generated 15 Dec, 1 cr.** `art-source/style-test/A-002_layered-craft-paper.png` (job ef882510). Notes: best layered depth; red collar ✓; eyes read **brown rather than near-black**; mouth closed ✓. **Not chosen (Ritu picked A-004).** File kept for reference.
- [x] **A-003 Zeemo style test, look C: "Comic paper cut"**. Rejected before generating (Ritu, 15 Dec): the comic style doesn't fit. 0 cr spent.

## Implemented (in the game)
Feel prototype placeholders, drawn in code with 0 credits. They will be replaced by the generated art:
- [x] **P-01 Zeemo (side poses + front idle sit, panting)**. Code-drawn paper shapes.
- [x] **P-02 Pigeon, Broccoli, Doomsday vacuum**. Code-drawn enemies.
- [x] **P-03 Treat bone, big treat, hero cape pickup, paw-stamp flag, paw health icons**
- [x] **P-04 Living room background**. Wallpaper, windows, sofa, shelf and lamp, plus floor tiles and cushion platforms, in day, sunset and night versions.
- [x] **P-05 Placeholder title "CAPTAIN ZEEMO"** on a red ribbon.
- [x] **P-06 Sound effects**. Simple synth sounds made in code (jump, spring, bark, treat, stomp, hurt, cape, clear, game over).

## Coming later (planned, not yet quoted per item)
[HF] Zeemo puppet parts and poses (about 12 cr), 3 enemies in 2 poses each (about 8 cr), level backgrounds and the Landing screen (about 15 cr), key props such as cushion platforms and the flag (about 5 cr).
[Code/CC0] UI, treats, paw icons, confetti and particles; about 16 sound effects; 2 jingles (0 cr).
Music: 2 loops, either [HF] generated (15–20 cr) or a licensed/CC0 track (0 cr). Ritu to decide.
Each [HF] batch gets its own quote here before any spend.

## Audio
- [x] [HF] **AU-001 Zeemo voice lines (8)**. Seed Audio with Ritu's own voice clip as reference (no clone fee). 0.1 cr each, **0.8 cr** total (15 Dec). `assets/audio/voice/zeemo-*.mp3`; masters `art-source/audio/voice/`.
- [ ] [CC0] **AU-002 Dog sounds** (happy bark, whine, howl, big bark). Freesound CC0 (Ritu downloads) or own recordings. 0 cr.
