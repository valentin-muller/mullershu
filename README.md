# Müller's Siófok website

Existing Hungarian static HTML/CSS/JavaScript website, with one Vercel Node function for complete Mellow calendar inquiries. No frontend framework or bundling step.

## Development and checks

- `npm run dev`: static preview at http://127.0.0.1:8000. This does not run the inquiry endpoint.
- `npm run check`: shared and affected Mellow JavaScript syntax checks.
- `npm run test:inquiry`: calendar, guest-field and server/mail validation tests.
- Use `vercel dev` for local Vercel function execution. Install dependencies with `npm ci` when running the function/tests.

Shared site code lives in `style.css`, `script.js` and `assets/consent.*`; the homepage, building pages, blog and legal pages are static. `mullers2-wellness/mellow/` has page-local styles/scripts, original property photos, separate illustrated hero elements and optimized Blender-rendered illustrations. Its design/source records live in `.impeccable/mullers2-mellow/`. Keep public content in Hungarian, preserve consent and the existing coming-soon booking links outside the inquiry form.

## Verified connections

- GitHub: https://github.com/valentin-muller/mullershu
- Vercel project: `mullershu`, ID `prj_utRPeCBA6mewo8fi8qxqai5USYcy`, team `team_V6PA2ftkD2q2mm0UoMbDbglT`.
- Production branch: `main`; primary domain https://www.mullerssiofok.hu/.
- Additional domains include the `müllers.hu` aliases, `mullerssiofok.hu` and `mullershotelsiofok.hu`.
- Production requires verified commits. Use a dedicated `codex/` branch and a GitHub PR; verify both the merged commit and the Ready deployment rather than assuming a push deployed.
- Production publishing requires owner release intent. The owner has authorized release for the current Mellow changes.
- `.vercel/`, `.env*` and local output remain ignored. `.vercelignore` excludes offline design/Blender sources and local tooling from uploads.

## Inquiry configuration

`api/mellow-inquiry.js` is the only backend function. It delivers a validated plain-text inquiry to `mullers106@gmail.com` using TLS Gmail SMTP, with the guest as Reply-To. It does not create a reservation, confirm availability or connect to the Müllers app. Required fields: name, postal address, phone, email, number of guests, arrival and departure. Dates are requests; availability is personally confirmed.

The owner must configure `GMAIL_APP_PASSWORD` in Vercel Production and redeploy. Use a separate Google application password for that mailbox, not an account password, and never put credentials in source, docs or chat. Without configuration, sending is disabled and phone/email alternatives remain available. A real delivery is only verified after a labeled test inquiry is accepted and read back through the approved Gmail connector.

Warm-instance throttling and request deduplication are best-effort, not global or durable. Add Vercel Firewall rate limiting for broader public traffic. Runtime/configuration and validation details: `.impeccable/mullers2-mellow/calendar-inquiry-v1/gmail-integration.md`.

## Primary visual target

Design and verify iPhone Safari first, then smaller phones, iPad and desktop. Simulator or physical iPhone screenshots are required to claim Safari validation; desktop viewport emulation is supplementary. Check actual usable height and browser bars, loading, first/reverse scroll and readable titles. Latest v3 courtyard illustration was inspected in iPhone17Pro iOS26.4 Simulator Safari on2026-10-04; physical-device and full native touch/scroll checks remain unverified. Consent omission in local screenshot fixtures does not alter shipped consent.

## Mellow release check — 2026-10-04

All21 calendar/inquiry tests and affected JavaScript syntax checks pass. The v3 courtyard sack is inspected in actual iPhone17Pro Simulator Safari with browser controls. GitHub authentication is restored. Production Gmail credentials remain unconfigured, so the inquiry sender must stay disabled and contact alternatives remain available. GitHub's signed commit flow is used for the release record because Vercel correctly rejects unsigned preview commits.

## School-trip offer 2027

The owner authorized replacing the 2026 school-trip advertisement with the approved 2027 article on 2026-11-02. `/blog/osztalykirandulas/` keeps its stable URL and uses route-only `blog/2027.css`, `blog/2027.js` and responsive original/illustrated assets under `assets/blog/2027/`. Fonts are locally hosted with SIL licenses. The homepage and blog listing promote the 2027 offer. The existing program guide is retained for a separate owner review, so links to it use year-neutral wording. Other offers, Mellow pages, booking/inquiry and consent behavior are preserved.

Also run `node --check blog/2027.js`. Visual review targets iPhone Safari first; the owner-approved local design and recent Simulator Safari captures are retained in the original authoring checkout. Asset provenance identifies the supplied originals; the first school-memory photo has incorrect EXIF orientation which was normalized in its web variants.

## Iskolai kampány kapcsolatfelvételi mérése

A két iskolai oldal a meglévő `GTM-MF6W4DVF` konténer Google-tagjával
(`G-HLJ3B6551Z`) küldi a `school_phone_click`, `school_email_click`,
`school_program_click`, `school_offer_click` és `school_pdf_download` eseményt.
A `assets/school-campaign-analytics.js` nem tölt be új követőkódot, és csak a
jelenlegi sütidöntés elfogadása után mér. Elutasítás, visszavonás vagy nem
olvasható tároló mellett nem küld eseményt.

A jóváhagyott `mullers/email/osztalykirandulas_2027` kampány öt UTM-mezője
szűk értékellenőrzés után megmarad a két iskolai oldal közötti linkeken és az
aktuális böngészőmunkamenetben. Név, e-mail, telefonszám, levéltartalom és
leiratkozási token nem kerül az új eseményparaméterekbe. A jelölés egy iskolai
üzenetre utal, nem igazolja a kattintó személyét. Az e-mail-/telefonkattintás
érdeklődési szándék, nem beérkezett ajánlatkérés vagy megtörtént telefonhívás.
Ezeken az oldalakon nincs ajánlatkérő űrlap; sikeres érdeklődést a valóban
beérkezett Gmail-levélből vagy rögzített telefonos egyeztetésből számolunk.

Ellenőrzés: `npm run check` és `npm run test:school-analytics` (6 teszt a
hozzájárulásról, visszavonásról, adatminimalizálásról, hibás kampányjelölésről,
linkátadásról és ismételt betöltésről). A helyi Chrome-próba `sc27_b00_00`
azonosítója kizárólag teszt; nem valódi iskola. A kampányriport csak a valódi
weboldali hostot és az adott köteg ismert üzenetazonosítóit veheti figyelembe.
A 2026-11-02-i új iPhone Safari-ellenőrzés a zárolt Mac miatt még függőben;
a Chrome-próba nem iPhone Safari-ellenőrzés.

Mentés/helyreállítás: nincs adatmodell, titok, új szolgáltatás vagy módosított
GTM-/GA4-fiókbeállítás. A script és a két behivatkozás Gitből állítható vissza;
a javítás visszavonása után a meglévő alap GA4/Clarity és a sütikezelés megmarad.

A Vercel ezen a projekten ellenőrzött commit-aláírást követel. A publikáláshoz GitHub által aláírt commit szükséges; a védelmet nem kapcsoljuk ki.

## School article typography - 2026-11-03

The school-trip article loads its own typography.css after blog/2027.css. Sora variable headings and emphasis (weight 600) match the main site, paired with the existing Work Sans reading face and 1.65 body line height. The font is self-hosted from the official google/fonts Sora source with the SIL license; Hungarian accents are included. The owner removed the IFA sentence. Offer dates stay unchanged. Only the school article loads this typography override. iPhone 17 Pro / iOS 26.4 Simulator Safari and supplementary 375/1440px layouts were checked; full native gesture/bar transitions remain unverified.

## 2027-es iskolai időpontválasztó

A `/osztalykirandulas/` útvonal alapbeállítása ajánlatkérés. A pedagógus pontos dátumot, létszámot és házat választhat. A kalkulációval előkészített ajánlatkérést a saját levelezőjéből küldheti el. Az időpontválasztó, az ellenőrzött iskolai előjegyzés és a szülői visszajelzés helyi kipróbálásához az `npm run dev:school-trip` parancs indít szintetikus API-t. A döntés, a kapcsoló és a visszaállítás az [iskolai felület leírásában](.impeccable/osztalykirandulas-landing/2026-12-09/school-web.md) szerepel.

Az `npm run test:osztalykirandulas` a kalkulációt és a kampányadatok szűrését ellenőrzi. Az `npm run test:school-trip:browser` külön helyi fixture-rel tesztel WebKitben és Chromiumban. A futtató a telepített Playwrightot vagy a `PLAYWRIGHT_MODULE` változóban megadott telepítést használja.

## M2 Wellness: kereshetőség, mérés, férőhely

A `/m2wellness` (záró perjel nélkül) az M2 csoportos fő oldala, csak ez kereshető. A `mullers2/valtozat/`, `mullers2-wellness/` és `mullers2-wellness/mellow/` noindex marad.

- **Hozzájárulás:** a közös `assets/consent.*` tölti be a `GTM-MF6W4DVF` konténert, kizárólag elfogadás után. Elutasítás mellett az űrlap ugyanúgy működik.
- **Események:** `m2_form_start`, `generate_lead` (csak a szerver visszaigazolása után), `m2_click_call`, `m2_click_email`. A meglévő Google-tag (`G-HLJ3B6551Z`) kapja őket az iskolai oldalak mintájára, ezért a konténert nem kell módosítani. Paraméterek: `guests`, `nights`, `campaign_*`, `link_ref`. Név, telefonszám és e-mail-cím nem kerülhet bele.
- **Kampányforrás:** a `m2wellness/attribution.js` az `utm_*` és a `ref` jelölést, valamint a hivatkozó oldal hosztnevét olvassa ki. Nem tárolja, csak az érdeklődéssel küldi el. Ugyanez a fájl tisztítja az értékeket a szerveren. A levél tárgya szögletes zárójelben jelzi a kampányt (`[m2-b2b-logisztika]`, jelölés nélkül `[közvetlen]`), a fejléc `X-Mullers-Campaign`. Belső linken `?ref=` használható, `utm_*` nem.
- **Férőhely:** legfeljebb 42 fő. Az űrlap és az API közös határa a `m2wellness/inquiry-fields.js` `MAX_GUESTS` értéke; ha változik, az `index.html` `max` attribútumát és a GYIK szövegét is írd át.

Ellenőrzés: `npm run test:inquiry` és `npm run test:m2wellness:browser` (Chromium és WebKit). A böngészős próba a valódi API-t memóriában tartott levelekkel futtatja, és minden külső kérést leállít.
