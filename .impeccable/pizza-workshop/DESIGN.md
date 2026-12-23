# Pizza workshop — route design

Applies only to /blog/pizza-workshop/. Since 2026-12-23 the page carries the final campaign email's own elements, because the owner found the email visually stronger than the first page.

**Tokens** (pizza-workshop.css): paper #f5f1e8, ink #1f1a14, terracotta #a34124 (buttons, prices, links), orange #c96226 (only the large bold third headline line; 3.5:1), secondary ink #68584b, rule #cbbba9, warm surface #ebe0d1. Dark price band: paper text, #f0bb99 prices. Georgia bold headings and buttons, Arial body. No network fonts.

**Signature elements, from the email**
- Handwritten notes 1–2–3 and arrows on the illustration: `assets/note-N.svg`, `arrow-N.svg`, vectorised from the email art. The same notes are the headings of the three photo steps, so the drawing is the map and the photos are the proof.
- Torn-paper price tag: `assets/paper.webp` without lettering; prices are HTML text. The parents' message uses the same paper through `border-image`.
- Illustration at full column width on phones.

**Audience:** any group. School classes come first in every list, because our school letters link here; then companies, families and friends.

**Order:** offer and first button → large real photo → who it is for → three steps → practical questions → what is included and the three price levels → request for a date. The first button and the phone bar lead to `#idopont`; the last button opens the prepared letter.

**Prices** (owner, 2026-12-23): staying with us 6 990, under 14 4 999; a class staying elsewhere 7 990, under 14 5 999; other outside groups 8 990 with no under-14 price. No struck-through price. Every price on the page says who it is for. No minimum group size is published.

**Phone bar:** below 680 px, only between the first button and `#idopont`; never over the request or the footer.

**Behaviour** (pizza-workshop.js): the first two answers (group, staying with us or not) choose the price, the visible fields, the letter and its subject, so an outside group is recognisable in the inbox. Counts in a field that disappears move to the common field. The parents' message shows only for a class, folded, below the form. Nothing is sent or stored. Without JavaScript the empty letter asks the same questions; phone and email work. Prices for guests must match `osztalykirandulas/tervezo.js`; `npm run test:pizza-workshop` checks this, the visible prices and the structured data.

**Address:** magázás, plural, as in our school emails. **Photos** are real, show adults and are not described as a school class. Lodging prices stay off the page; they change by date.

**Assets:** `python3 source/email-look.py`, then `node source/optimize.cjs`.
