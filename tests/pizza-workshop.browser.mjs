// Valódi böngészőben járja végig a pizza-workshop oldalt. PLAYWRIGHT_MODULE: a telepített Playwright modul.
// PIZZA_URL-lel éles vagy előnézeti címen is fut; semmit nem küld el.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const port = 8742;
const url = process.env.PIZZA_URL || `http://127.0.0.1:${port}/blog/pizza-workshop/`;
const server = process.env.PIZZA_URL ? null : spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { stdio: 'ignore' });
if (server) await new Promise(done => setTimeout(done, 900));

const subjectOf = href => new URL(href).searchParams.get('subject');
const letterOf = href => new URL(href).searchParams.get('body');
async function open(browser, options = {}, consent = 'declined') {
  const context = await browser.newContext({ locale: 'hu-HU', viewport: { width: 390, height: 844 }, ...options });
  if (consent) await context.addInitScript(value => { try { localStorage.setItem('mullers_cookie_consent_v1', value); } catch {} }, consent);
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', error => page.problems.push(error.message));
  page.on('response', response => { if (response.status() >= 400) page.problems.push(response.status() + ' ' + response.url()); });
  await page.goto(url, { waitUntil: 'load' });
  return page;
}

async function run(engine, name) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 390, 768, 1440]) {
      const page = await open(browser, { viewport: { width, height: width > 700 ? 900 : 780 } });
      const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      assert.ok(size[0] <= size[1], `${name} ${width}: vízszintes túlcsúszás ${size}`);
      const small = await page.evaluate(() => [...document.querySelectorAll('main a, main button, main summary, main .choices label, main input:not([type=radio])')]
        .filter(el => el.offsetParent && !el.closest('.trip-link') && el.getBoundingClientRect().height < 44).map(el => el.outerHTML));
      assert.deepEqual(small, [], `${name} ${width}: 44 px-nél kisebb érintési felület`);
      assert.deepEqual(page.problems, []);
      await page.context().close();
    }

    // Telefon: felső gomb az első képernyőn, alsó sáv a kellő helyen, kitöltött levél
    const page = await open(browser, { hasTouch: true });
    const cta = await page.locator('.hero-action').boundingBox();
    assert.ok(cta.y + cta.height < 700, 'a felső gomb az első képernyőn van');
    const dock = page.locator('[data-dock]');
    const visible = () => dock.evaluate(el => getComputedStyle(el).visibility === 'visible');
    assert.equal(await visible(), false);
    await page.locator('#feltetek').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-dock]')).visibility === 'visible');
    await page.waitForTimeout(300);
    await dock.locator('a').click();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-dock]')).visibility === 'hidden');
    await page.waitForFunction(() => Math.abs(document.querySelector('#idopont').getBoundingClientRect().top) < 60);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    assert.equal(await visible(), false, 'a lap alján a sáv nem takar semmit');

    assert.doesNotMatch(letterOf(await page.locator('[data-mail]').getAttribute('href')), /kiszámolt ár/);
    // Osztály, nálunk száll meg
    const mail = async read => read(await page.locator('[data-mail]').getAttribute('href'));
    const sum = page.locator('[data-sum]'), parents = page.locator('[data-parents]');
    assert.equal(await page.getByLabel('Iskola neve').count(), 0);
    assert.equal(await parents.isVisible(), false);
    await page.getByLabel('Osztály', { exact: true }).check();
    await page.getByLabel('Igen, már foglaltunk').check();
    assert.equal(await parents.isVisible(), true);
    await page.getByLabel('Iskola neve').fill('Minta Általános Iskola');
    await page.getByLabel('Lehetséges időpontok').fill('május 24–26.');
    await page.getByLabel('Diákok 14 év alatt').fill('24');
    await page.getByLabel('Kísérők').fill('2');
    await sum.getByText('133 956 Ft').waitFor();
    assert.match(await mail(letterOf), /24 fő × 4 999 Ft \+ 2 fő × 6 990 Ft = 133 956 Ft/);
    // Ugyanez az osztály máshol száll meg
    await page.getByLabel('Nem, csak a workshopra jönnénk').check();
    await sum.getByText('159 956 Ft').waitFor();
    assert.equal(await mail(subjectOf), 'Pizza-workshop – külsős osztály, szállás nélkül');
    // Külsős cég: egy létszámmező, a már beírt létszám megmarad, nincs gyerekár
    await page.getByLabel('Cég', { exact: true }).check();
    await sum.getByText('26 fő × 8 990 Ft').waitFor();
    assert.equal(await page.getByLabel('Létszám').inputValue(), '26');
    assert.equal(await page.locator('.letter-form input[type=number]:visible').count(), 1);
    assert.equal(await parents.isVisible(), false);
    assert.equal(await page.getByLabel('Iskola neve').count(), 0);
    assert.equal(await page.getByLabel('Cég neve').count(), 1);
    assert.equal(await mail(subjectOf), 'Pizza-workshop – külsős cég, szállás nélkül');
    assert.doesNotMatch(await sum.textContent() + await mail(letterOf), /14 év/);
    // Vissza az osztályhoz: a beírt bontás visszatér
    await page.getByLabel('Osztály', { exact: true }).check();
    await page.getByLabel('Igen, szállást is kérünk').check();
    await sum.getByText('133 956 Ft').waitFor();
    assert.equal(await page.getByLabel('Diákok 14 év alatt').inputValue(), '24');
    assert.equal(await page.getByLabel('Diákok 14 évtől').inputValue(), '');
    // Ha közben átírták a közös létszámot, az marad érvényes
    await page.getByLabel('Család, barátok').check();
    await page.getByLabel('Nem, csak a workshopra jönnénk').check();
    await page.getByLabel('Létszám').fill('1500');
    assert.equal(await page.getByLabel('Létszám').inputValue(), '999');
    await page.getByLabel('Létszám').fill('10');
    await page.getByLabel('Igen, szállást is kérünk').check();
    await sum.getByText('10 fő × 6 990 Ft').waitFor();
    assert.equal(await page.getByLabel('14 év alatt').inputValue(), '');
    await page.getByLabel('Osztály', { exact: true }).check();
    assert.match(await mail(letterOf), /Minta Általános Iskola/);

    // Böngésző Vissza gombja: ha a böngésző visszatölti a mezőket, az ár és a levél is velük egyezik
    const back = await open(browser);
    await back.getByLabel('Osztály', { exact: true }).check();
    await back.getByLabel('Igen, már foglaltunk').check();
    await back.getByLabel('Diákok 14 év alatt').fill('24');
    await back.getByLabel('Kísérők').fill('2');
    await back.locator('.trip-link a').first().click();
    await back.waitForURL(/osztalykirandulas/);
    await back.goBack({ waitUntil: 'load' });
    await back.waitForTimeout(700);
    const state = await back.evaluate(() => { const e = document.querySelector('[data-letter]').elements; return [e.group.value, e.stay.value, e.young.value, e.older.value, e.adults.value]; });
    assert.deepEqual(state, ['class', 'booked', '24', '', '2']);
    assert.match(await back.locator('[data-sum]').textContent(), /133 956 Ft/);
    await back.context().close();

    // Másolás: vágólapra, tiltott vágólapnál kijelölhető szöveg
    await page.evaluate(() => { window.copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: text => { window.copied.push(text); return Promise.resolve(); } } }); });
    await page.locator('[data-copy]').click();
    await page.getByText('Kimásolva').first().waitFor();
    assert.match(await page.evaluate(() => window.copied[0]), /Minta Általános Iskola/);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('tiltva')) } }));
    await page.locator('[data-copy]').click();
    await page.locator('[data-letter-text]').waitFor();
    assert.deepEqual(page.problems, []);
    await page.context().close();

    // Nagyított szöveg: sem a lap, sem az alsó sáv nem lóg ki oldalra
    for (const width of [320, 390]) {
      const zoom = await open(browser, { viewport: { width, height: 780 } });
      await zoom.evaluate(() => {
        const sizes = [...document.querySelectorAll('body *')].map(el => [el, parseFloat(getComputedStyle(el).fontSize)]);
        for (const [el, size] of sizes) el.style.fontSize = size * 1.3 + 'px';
        document.querySelector('[data-dock]').classList.add('on');
      });
      await zoom.waitForTimeout(300);
      const over = await zoom.evaluate(() => [document.documentElement.scrollWidth, document.querySelector('[data-dock] .button').getBoundingClientRect().right]);
      assert.ok(over[0] <= width && over[1] <= width, `${name} ${width}, 130%: ${over}`);
      await zoom.context().close();
    }

    // Szülői üzenet: megosztás telefonon, másolás gépen
    for (const phone of [true, false]) {
      const context = await browser.newContext({ hasTouch: phone, isMobile: phone, viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 900 } });
      await context.addInitScript(phone => {
        localStorage.setItem('mullers_cookie_consent_v1', 'declined'); window.sent = [];
        Object.defineProperty(navigator, 'share', { configurable: true, value: phone ? data => { window.sent.push(data.text); return Promise.resolve(); } : undefined });
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: text => { window.sent.push(text); return Promise.resolve(); } } });
      }, phone);
      const share = await context.newPage(); await share.goto(url);
      await share.getByLabel('Osztály', { exact: true }).check();
      await share.getByLabel('Igen, már foglaltunk').check();
      await share.locator('[data-parents] summary').click();
      await share.getByRole('button', { name: phone ? 'Továbbküldöm a szülőknek' : 'Üzenet másolása' }).click();
      const text = await share.evaluate(() => window.sent[0]);
      assert.match(text, /^Kedves Szülők!\n\n/);
      assert.match(text, /14 év alatt 4 999 Ft\/fő, 14 évtől 6 990 Ft\/fő/);
      assert.match(text, /https:\/\/www\.mullerssiofok\.hu\/blog\/pizza-workshop\/$/);
      await context.close();
    }

    // Az oldal minden hivatkozása él, a horgonyok léteznek
    const links = await open(browser);
    const targets = await links.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => a.href));
    for (const target of new Set(targets)) {
      const link = new URL(target);
      if (link.protocol === 'mailto:') { assert.equal(link.pathname, 'mullers106@gmail.com'); continue; }
      if (link.protocol === 'tel:') { assert.equal(link.pathname, '+36204131146'); continue; }
      assert.equal((await links.request.get(target)).status(), 200, target);
      if (link.hash && link.pathname === new URL(url).pathname) assert.equal(await links.locator(link.hash).count(), 1, link.hash);
    }
    await links.context().close();

    // Magas telefonon a süti-kérdés nem takarja a felső gombot (kisebb kijelzőn egy koppintás után látszik); JavaScript nélkül minden tartalom és a levél is elérhető
    const consent = await open(browser, {}, null);
    await consent.locator('#consent-banner').waitFor();
    const banner = await consent.locator('#consent-banner').boundingBox(), button = await consent.locator('.hero-action').boundingBox();
    assert.ok(button.y + button.height <= banner.y, 'a süti-kérdés nem takarja a felső gombot');
    await consent.context().close();
    const plain = await open(browser, { javaScriptEnabled: false }, null);
    assert.equal(await plain.locator('[data-letter]').isVisible(), false);
    assert.match(letterOf(await plain.locator('[data-mail]').getAttribute('href')), /Csoport \(osztály, cég, család vagy barátok\)[\s\S]*Szállás \(/);
    assert.equal(await dockHidden(plain), true);
    await plain.context().close();
    console.log(name + ': rendben');
  } finally { await browser.close(); }
}
const dockHidden = async page => !(await page.locator('[data-dock]').isVisible());
try { await run(webkit, 'WebKit'); await run(chromium, 'Chromium'); } finally { server?.kill(); }
