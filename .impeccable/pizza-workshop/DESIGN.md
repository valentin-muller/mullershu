# Pizza workshop — route design

Applies only to /blog/pizza-workshop/. Since 2026-12-23 the page carries the final campaign email's own elements, because the owner found the email visually stronger than the first page.

**Tokens** (pizza-workshop.css): paper #f5f1e8, ink #1f1a14, terracotta #a34124 (buttons, prices, links), orange #c96226 (only the large bold third headline line; 3.5:1), secondary ink #68584b, rule #cbbba9, warm surface #ebe0d1. Dark price band: paper text, #f0bb99 prices. Georgia bold headings and buttons, Arial body. No network fonts.

**Signature elements, from the email**
- Handwritten notes 1–2–3 and arrows on the illustration: `assets/note-N.svg`, `arrow-N.svg`, vectorised from the email art. The same notes are the headings of the three photo steps, so the drawing is the map and the photos are the proof.
- Torn-paper price tag: `assets/paper.webp` without lettering; prices are HTML text. The parents' message uses the same paper through `border-image`.
- Illustration at full column width on phones.

**Order:** offer and first button → large real photo → three steps → how it fits the trip → what is included and prices → message for parents → request for a date. The first button and the phone bar lead to `#idopont`; the last button opens the prepared letter.

**Phone bar:** below 680 px, only between the first button and `#idopont`; never over the request or the footer.

**Behaviour** (pizza-workshop.js): writes the mailto letter and the class total from the typed values, copies it when there is no mail app, shares or copies the parents' message. Nothing is sent or stored. Without JavaScript the empty letter, phone and email still work. Prices must match `osztalykirandulas/tervezo.js`; `npm run test:pizza-workshop` checks this.

**Address:** magázás, plural, as in our school emails. **Photos** are real, show adults and are not described as a school class. Lodging prices stay off the page; they change by date.

**Assets:** `python3 source/email-look.py`, then `node source/optimize.cjs`.
