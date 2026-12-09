# Iskolai időpontválasztó

A meglévő A változat papírszínét, magyar Manrope betűit és a saját épületfotókat tartjuk meg. A házak, szobák, étkezés és a szülői kérdések fényképes bemutatása segít a pedagógusnak egyeztetni az osztállyal. A B változatból a sorrend került át. Az első gomb és a nyitókép utáni blokk rögtön az időponthoz vagy az ajánlatkérő kalkulátorhoz vezet. A két korábbi terv a 18f58b9 commitban hasonlítható össze. A felület egy pedagógust szólít meg, magázva.

## Működés és visszaállítás

A kiadható beállítás a `/osztalykirandulas/trip-config.js` fájlban `inquiry`, üres API-originnel. A kalkulátor tájékoztató árat ad. A levél előkészítése után a pedagógus küldi el az ajánlatkérést a saját postafiókjából. A statikus oldal a publikus Appból ebben a módban semmit nem kér le.

A `live` módhoz a jóváhagyott App-origin, az App oldali CORS-beállítás, az ellenőrzött KIR- és épülettörzs, a jóváhagyott árak és adatkezelési változat, valamint a kész foglalási és kézbesítési út szükséges. A `quote` és a kisebb létszámra kért második ajánlat ugyanazt az étkezési csomagot használja. Az opció végső ára mindig a szerver aláírt ajánlatából jön. A 72 órás határidőt követően a munkatárs intézkedik.

Visszaállításkor a mód ismét `inquiry`, és az előző ellenőrzött webes verzió telepíthető. Az Appban már létrejött opciókról a személyzet gondoskodik. A teljes landing visszavonása a kiadási PR revertjével lehetséges. Az ajánlatkérő gomb az éles API leállásakor is elérhető.

## Személyes linkek és mérés

Kampánysablon célja a már engedélyezett iskolai kampányban egy címzettre szabott közvetlen link. A szerveroldali sablonillesztés a kampányküldőhöz tartozik. A forrás és a kampány neve a meglévő kampányjelölésből érkezik; az egyedi üzenetazonosító és a meglévő GA4 ügyfélazonosító csak statisztikai hozzájárulás esetén kerülhet az OPTION forrásadataihoz. A felület sem a tanári űrlapra, sem a személyes szülői oldalra nem tölt be külső mérő- vagy munkamenetrögzítő szkriptet.

A személyes meghívó, az ellenőrző link és a szülői kulcs a link töredékében érkezik. A kliens ezeket az első saját szkripttel kiolvassa és eltávolítja a címsorból. A szülő a külön másolásgombbal kapja meg a teljes továbbküldhető linket. A kódos ellenőrzés adatai a saját böngészőlapon folytathatók. Másik lapról a kód kézzel is beírható. Az iskola kiválasztása és a pedagógus postafiókjának ellenőrzése külön lépés. Gmail- és Freemail-cím is használható.

## Szintetikus ellenőrzés

Az `npm run dev:school-trip` a 127.0.0.1:8732 címen indítja a memóriában futó tesztkiszolgálót. A `tests/` könyvtár a Vercel-telepítésből ki van zárva. A tesztmeghívó `/osztalykirandulas/#i=sample-invitation`, a tesztiskola OM-azonosítója 990001, a szintetikus kód 123456. A próbaadatok és postafiók a folyamat leállásával megszűnnek. A `/demo-inbox` és a `/demo-option` kizárólag helyi fixture-nézetek. A valódi S-APP tesztelőnézet külön integrációs ellenőrzés.

A külön App-előnézethez a helyi tesztkiszolgáló változói `TRIP_TEST_MODE=live`, `TRIP_PREVIEW_ORIGIN=<jóváhagyott szintetikus App-origin>` és `PORT=<engedélyezett port>`. A tanári ajánlat, a továbbküldhető szülői link és a 48 órás emlékeztető a holdból készül az App messages.ts sablonjaival. A weboldal a hold szülői adatlapját jeleníti meg. A levélküldés kizárólag az App jóváhagyott folyamatához tartozik.

## Független ellenőrzés és bemutató, 2026. december 9.

Az implementációs ellenőr az öt foglalási és adatkezelési javítást visszaolvasta a df0b55c verzióban. A mobilos ellenőr az ajánlatkérő utat, a szobabeosztást, a telt időpont alternatíváit, a fókuszt és a szülői visszajelzést ellenőrizte. Mindkét ellenőr PASS eredményt adott. A márkaellenőr az engedélyezett tényekhez mérte a GYIK-et. A 7a43f87 verzióban a létszámváltozásnál egyeztetést kérünk és a recepciós tájékoztatást az igazolt M1/M3 adatokra szűkítettük. A javítás visszaellenőrzése PASS.

Az iPhone 17 Pro, iOS 26.4 Simulator Safarijában mind a helyi tesztverzió, mind a valódi App-végpontok eldobható PostgreSQL-adatbázissal teljesítették az előjegyzést. Az App-próba ugyanannak a szintetikus foglalásnak a levélsori ajánlatát, szülői oldalát, visszajelzését és azonosító szerinti OPTION-nézetét ellenőrizte. A zárókép az App adatbázisából olvasó helyi nézet. A próba programozott kattintásokat használt. A videó a telefon teljes képernyőjét, az állapotsort és a Safari címsorát rögzítette. Fizikai készülékes érintési és VoiceOver-próba nem készült.

A futás eredeti integrációs videója a fejlesztői meghajtón található: `/Volumes/Dev/council2/school-landing/app-safari.mp4`. A 44 automatikus ellenőrzés kiterjedt az iskolai kalkulációra, a meglévő ajánlatkérőre és a hozzájárulásra. A Chromium és a WebKit végigment a kódos ellenőrzésen, a szülői visszajelzésen, a lejárt és elérhetetlen API esetén adott válaszon és az ajánlatkérő levél összeállításán. A mobilos laboratóriumi LCP 0,99–1,00 másodperc volt, hideg betöltésből, 4 Mbit/s kapcsolaton, 75 ms késleltetéssel, négyszeres CPU-lassítással. Éles látogatói LCP-ről nincs mérés ebben az ellenőrzésben.

## Az ajánlatkérő kiadási jelölt

A hub pontosítása alapján az ajánlatkérő oldalon is megadható a pontos érkezés, a hazautazás, a létszám és a kívánt ház. A három saját fényképes házkártya a kiválasztott épületet átadja a kézi levél-előkészítőnek. Az időpontot és a szabad helyet a panzió az ajánlatban igazolja vissza. A kiadási beállítás `mode = 'inquiry'`, `apiOrigin = ''`; az API-kliens ebben a módban a hálózati kérés előtt leáll.

A végleges, 34 másodperces bemutató helye `/Volumes/Dev/council2/school-landing/iskolai-elojegyzes-iphone.mp4`. A folyamatfelvételbe a tesztelőnézet külön lekéréseinek natív Safari-képernyőképei kerültek, hogy a három ház és a közeli alternatívák elolvashatók legyenek. A kiadás visszavonása a PR #71 revertjével és az előző, ellenőrzött Vercel-telepítés visszaállításával lehetséges.
