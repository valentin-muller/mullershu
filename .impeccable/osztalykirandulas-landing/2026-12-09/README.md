# /osztalykirandulas landing prototype — night of 8→9 Dec 2026

Owner request (8 Dec night): „having an osztálykirándulás landing page like we have www.mullerssiofok.hu/m2wellness would be an amazing thing to have. But it needs to be unbelievably convincing and beautiful. Build prototype for testing.”

**State: prototype on a branch + Vercel preview. Not approved, not merged, not on production.** Owner-unavailable mode: two working directions instead of image variants; owner chooses in the morning (agent recommendation below, owner review pending).

## Directions
| | Route | Idea | Trade-off |
|---|---|---|---|
| A „Osztályfőnöki füzet” | `/osztalykirandulas/` | Warm editorial paper look in the M2 Wellness family (Manrope + Georgia italic, cream, sunset orange from the Siófok graffiti wall). Story first: why Siófok → prices → houses → itinerary → pizza → meals → rooms/safety (real room photos) → calculator → booking steps → FAQ (teachers / parents tabs). | Most reassuring for parents and careful teachers; calculator is far down (hero CTA + sticky mobile bar jump to it). |
| B „Balaton-plakát” | `/osztalykirandulas/b/` | Bold poster: dark lake-navy aerial hero, price-led headline, live countdown to 31 Dec, calculator as the 2nd screen, then numbers strip, house rail, timeline itinerary, pizza poster, meals, parent checklist, FAQ accordion. | Fastest to a number on a phone at night; colder first impression for a parent. |

**Agent recommendation (owner review pending):** B's order (calculator second) with A's warmth and A's parent/rooms content — Gemini (teacher + parent personas) reached the same conclusion. Unmodified, A is the safer page.

## Fact sheet (only these facts are used)
- Accommodation 5 999 / 4 999 / 3 999 Ft/fő/éj for 1 / 2 / 3 nights; valid 1 Apr–1 Jul and 1 Sep–1 Nov 2027 — live /blog/osztalykirandulas; checked against App options (23 fő 2 éj 229 954, 25 fő 2 éj 249 950, 34 fő 1 éj 203 966 Ft).
- Meals: under 14 breakfast 1 999 (both kinds), lunch/dinner 2 499, chaperones same; 14+ traditional 1 999, buffet 2 999, lunch/dinner 2 999; pizza workshop u14 4 999, 14+ and adults 6 990; always offer pizza instead of one dinner — ~/Operations/templates/school-email/TEMPLATE.md, D052.
- Below 15 people: custom, discounted offer close to the class price — D052.
- No tourist tax for pupils and chaperones — owner rule 2026-12-04.
- Year-end notice (confirmed + deposit by 31 Dec 2026, then prices change) — owner 2026-12-07.
- Booking: option + deposit ~30 000 Ft, 3 days, flexible extension; deposit makes it final — approved offer template.
- Returning school: second class same season → max 2 teachers per class stay free, meals paid — approved template.
- Check-in 15:00, rooms left by 10:00, luggage storage all day; departure lunch in M1/M3, M2 groups lunch in M1 (~10 min walk) — TEMPLATE.md.
- M2: wellness not usable by school groups, common spaces are (fireplace lobby, big terrace) — owner 2026-11-25.
- Accessibility wording — owner 2026-11-27. „több száz diák” — owner-approved scale (copy VOICE p12; „több ezer” is banned).
- Houses: addresses, klíma (M1, M2) / ventilátor (M3), recepció M1 központi / M3 saját, 150 m to Víztorony (M2), 5–10 min to shore/Víztorony/station — live building pages. M3 largest house — App bed counts (M1 70, M2 42, M3 118).
- Programmes — /blog/programajanlo content.json; „filmvetítés” only „házon belül” (never kerti).
- Photos — our own website/Drive photos, no guests' faces.

## Gemini (Neon) critique → what changed
See `neon-critique-teacher-parent.md`. Applied: price qualifier („3 éjszakánál, étkezés nélkül”), /fő/éj on B night chips, why both u14 breakfasts cost the same, validity + booking steps next to B's calculator, per-student cost in the result header, „wellnessrészlegét”, „a szobák elhagyása 10:00-ig”, „a vacsorát a diákok sütik”, honest M3 line („klíma helyett ventilátorral”), reception text no longer implies nobody is reachable after 17:00, real room/bathroom photo strip in A, more parent FAQ in B, singular magázás in the closing line, B title cleaned, „ártól”. Not applied (needs the owner): see open questions.

## Open owner questions (nothing invented)
1. Lemondási feltételek, visszajár-e az előleg? (Teachers and parents both ask.)
2. Az ott-tartózkodás alatt laknak-e más vendégek ugyanabban a házban? (Hero says „egy házban”.)
3. Este/éjjel kit hívhat a kísérő tanár? (Now: „érkezéskor megkapják a közvetlen elérhetőségünket” — confirm.)
4. Milyen allergiát/diétát tudunk vállalni, és mit kap az allergiás gyerek a pizza-workshopon?
5. 14 év alatti osztály kísérője a pizza-workshopon 4 999 vagy 6 990 Ft? (Calculator uses 6 990 per TEMPLATE.md.)
6. Kiírhatjuk-e a házak férőhelyét (M1 70, M2 osztálynak ~24, M3 118 ágy)?
7. Ágynemű, törölköző benne van-e? Buszparkolás? Számla iskola/alapítvány nevére?
8. A „minimális létszámváltozás” mondat nyilvánosan is mehet? (facts.json: confirm.)
9. Vannak-e idézhető tanári visszajelzések / Google-értékelések, illetve 2026-os iskolai csoportszám?
10. Megszólítás: a weboldal-szabály „ti”, a feladat és az iskolai levelek magázás — a prototípus magázik.

## Verification
- Unit tests `npm run test:osztalykirandulas` (8 pass) incl. the three real App totals; `npm run check` green.
- Playwright WebKit 390×844 and 1440×900 + Chromium 390: no horizontal overflow, no console errors, no failed requests; stepper, 3-night + lunch total, dialog + mailto, small-group state, sticky dock. Not verified: physical iPhone Safari, iOS Simulator, real Lighthouse run.
