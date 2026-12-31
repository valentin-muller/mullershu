// No real letter and no real analytics hit: the transport is in memory and every outside request is stopped.
// Set PLAYWRIGHT_MODULE to the installed Playwright module.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { origin, reset, sent, server } from './server.mjs';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PRIVATE = ['Teszt', 'Vendég', '7654321', 'teszt@example.com'];
const day = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const events = page => page.evaluate(() => (window.dataLayer || []).filter(entry => entry[0] === 'event').map(entry => ({name:entry[1], ...entry[2]})));
const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function visit(browser, query = '', [width, height] = [390, 664], now) {
  const page = await browser.newPage({viewport:{width, height}, hasTouch:width < 1000, isMobile:width < 1000, locale:'hu-HU'});
  if (now) await page.clock.setFixedTime(new Date(now));
  page.outside = [];
  page.failures = [];
  page.on('pageerror', error => page.failures.push(error.message));
  await page.route(url => !url.href.startsWith(origin), route => { page.outside.push(route.request().url()); return route.abort(); });
  // Letters open through a detached link, so the test records the link instead of starting a mail app.
  await page.addInitScript(() => {
    window.letters = [];
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { this.protocol === 'mailto:' ? window.letters.push(this.href) : click.call(this); };
  });
  await page.goto(origin + '/m2wellness' + query);
  return page;
}
async function fill(page, guests = 14) {
  await page.locator('#idopont [name=arrivalDate]').fill(day(30));
  await page.locator('#idopont [name=departureDate]').fill(day(32));
  await page.locator('#idopont [name=guests]').fill(String(guests));
  await page.locator('#idopont button').click();
}
async function submit(page) {
  for (const [name, value] of Object.entries({familyName:'Teszt', givenName:'Vendég', phone:'+36307654321', email:'teszt@example.com'})) await page.locator(`#details [name=${name}]`).fill(value);
  await page.locator('#details [type=submit]').click();
}
const gtm = page => page.outside.filter(url => url.includes('googletagmanager.com'));

async function check(engine, name) {
  const browser = await engine.launch();
  try {
    for (const group of ['disztribucio', 'uzleti', 'muszaki', 'logisztika', '']) {
      reset();
      const page = await visit(browser, group && `?utm_source=mullers&utm_medium=email&utm_campaign=m2-b2b-${group}&fbclid=secret`);
      assert.deepEqual(gtm(page), [], 'no measurement before the choice');
      await page.locator('[data-consent-accept]').click();
      await fill(page);
      const posted = page.waitForRequest(request => request.method() === 'POST');
      await submit(page);
      const expected = group ? {source:'mullers', medium:'email', campaign:'m2-b2b-' + group} : {};
      assert.deepEqual((await posted).postDataJSON().attribution, expected);
      await page.locator('#success').waitFor();
      assert.equal(sent().length, 1);
      assert.ok(sent()[0].subject.endsWith(group ? `[m2-b2b-${group}]` : '[közvetlen]'), sent()[0].subject);
      assert.ok(sent()[0].text.includes(group ? `Kampány: m2-b2b-${group}` : 'Kampány: nincs (közvetlen)'));
      const recorded = await events(page);
      assert.deepEqual(recorded.map(event => event.name), ['m2_form_start', 'generate_lead']);
      assert.equal(recorded[1].guests, 14);
      assert.equal(recorded[1].nights, 2);
      assert.equal(recorded[1].campaign_name, expected.campaign);
      assert.equal(gtm(page).length, 1);
      for (const secret of PRIVATE) assert.ok(!JSON.stringify(recorded).includes(secret), secret);
      assert.deepEqual(page.failures, []);
      await page.close();
    }

    // Declined: no container, no events, and the inquiry still arrives.
    reset();
    let page = await visit(browser, '?ref=mullers2');
    await page.locator('[data-consent-decline]').click();
    await fill(page);
    await submit(page);
    await page.locator('#success').waitFor();
    assert.ok(sent()[0].subject.endsWith('[mullers2]'));
    assert.deepEqual(gtm(page), []);
    assert.deepEqual(await events(page), []);
    await page.close();

    // Sending switched off: the prepared letter carries the campaign and never appears in the page.
    reset({enabled:false});
    page = await visit(browser, '?utm_campaign=m2-b2b-logisztika');
    await page.locator('[data-consent-accept]').click();
    await fill(page);
    await submit(page);
    const fallback = page.locator('.fallback');
    await fallback.waitFor();
    const markup = await page.content();
    for (const secret of PRIVATE) assert.ok(!markup.includes(encodeURIComponent(secret)) && !markup.includes('=' + secret), secret);
    await fallback.click();
    const [letter] = await page.evaluate(() => window.letters);
    assert.match(decodeURIComponent(letter), /E-mail: teszt@example\.com\r\n\r\nHivatkozás: m2-b2b-logisztika$/);
    assert.deepEqual((await events(page)).map(event => event.name), ['m2_form_start', 'm2_click_email']);
    assert.equal(sent().length, 0);
    await page.close();

    // Call clicks are counted without the number; a group over the limit hears what to do.
    page = await visit(browser);
    await page.locator('[data-consent-accept]').click();
    await page.evaluate(() => { const link = document.querySelector('.ending-actions [href^="tel:"]'); link.addEventListener('click', event => event.preventDefault()); link.dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true})); });
    assert.deepEqual(await events(page), [{name:'m2_click_call', send_to:'G-HLJ3B6551Z'}]);
    await fill(page, 43);
    assert.equal(await page.locator('#inquiry').evaluate(dialog => dialog.open), false);
    assert.match(await page.locator('#idopont [name=guests]').evaluate(input => input.validationMessage), /legfeljebb 42 főt/);
    await fill(page, 42);
    assert.equal(await page.locator('#inquiry').evaluate(dialog => dialog.open), true);
    await page.close();

    // A booked stay cannot be picked in the calendar or typed in; the days around it stay open.
    page = await visit(browser, '', [390, 664], '2026-12-28T10:00:00Z');
    await page.locator('[data-consent-decline]').click();
    const cell = key => page.locator(`#stay-dates [data-date="${key}"]`);
    const date = name => page.locator(`#idopont [name=${name}]`);
    const message = name => date(name).evaluate(input => input.validationMessage);
    await page.locator('a[href="#idopont"]').last().evaluate(link => link.click());
    await cell('2026-12-31').waitFor();
    assert.equal(await cell('2026-12-31').isDisabled(), true);
    assert.match(await cell('2026-12-31').getAttribute('aria-label'), /, foglalt$/);
    await cell('2026-12-30').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.date), '2027-01-02');
    assert.equal(await cell('2027-01-01').isDisabled(), true);
    if (process.env.SHOTS) await page.screenshot({path:`${process.env.SHOTS}/${name}-januar.png`});
    await page.locator('#stay-dates [data-month="-1"]').click();
    if (process.env.SHOTS) await page.screenshot({path:`${process.env.SHOTS}/${name}-december.png`});
    await cell('2026-12-29').click();
    assert.equal(await cell('2026-12-31').isDisabled(), false);
    assert.doesNotMatch(await cell('2026-12-31').getAttribute('aria-label'), /foglalt/);
    assert.equal(await page.locator('#stay-dates [data-month="1"]').isDisabled(), true);
    await cell('2026-12-31').click();
    assert.equal(await date('departureDate').inputValue(), '2026-12-31');
    assert.equal(await message('departureDate'), '');
    await date('departureDate').fill('2027-01-03');
    assert.match(await message('departureDate'), /már foglalt/);
    await date('arrivalDate').fill('2027-01-01');
    assert.match(await message('arrivalDate'), /már foglalt/);
    await date('arrivalDate').fill('2027-01-02');
    await date('departureDate').fill('2027-01-04');
    await date('guests').fill('11');
    await page.locator('#idopont button').click();
    assert.equal(await page.locator('#inquiry').evaluate(dialog => dialog.open), true);
    assert.deepEqual(page.failures, []);
    await page.close();

    // On the booked days themselves the calendar opens on the first free day.
    page = await visit(browser, '', [390, 664], '2026-12-31T10:00:00Z');
    await page.locator('[data-consent-decline]').click();
    await page.locator('a[href="#idopont"]').last().evaluate(link => link.click());
    assert.equal(await page.evaluate(() => document.activeElement.dataset.date), '2027-01-02');
    assert.deepEqual(page.failures, []);
    await page.close();

    // The open banner covers neither the heading, the date form nor the floating button.
    for (const size of [[375, 553], [390, 664], [402, 714], [820, 1106], [1181, 650], [1366, 650], [1440, 900]]) {
      page = await visit(browser, '', size);
      const box = selector => page.locator(selector).boundingBox();
      const clear = async (other, when) => {
        const banner = await box('#consent-banner');
        assert.ok(banner.y >= 0 && banner.y + banner.height <= size[1], `${size} ${when}: banner is on screen ${JSON.stringify(banner)}`);
        for (const selector of other) assert.ok(!overlaps(banner, await box(selector)), `${size} ${when}: banner covers ${selector}`);
      };
      await page.waitForTimeout(300);
      await clear(size[0] > 760 ? ['#title', '.intro p', '#idopont', '.fixed-offer'] : ['#title', '.intro p', '#idopont'], 'first screen');
      await page.locator('#tudnivalok').evaluate(element => element.scrollIntoView({block:'start', behavior:'instant'}));
      await page.locator('.fixed-offer').waitFor();
      await page.waitForTimeout(700);
      await clear(['.fixed-offer'], 'further down');
      await page.locator('.ending-actions').evaluate(element => element.scrollIntoView({block:'start', behavior:'instant'}));
      await page.waitForTimeout(300);
      await clear([], 'closing section');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.close();
    }
    console.log(name + ': ok');
  } finally { await browser.close(); }
}
await new Promise(resolve => server.listen(8003, '127.0.0.1', resolve));
try { await check(chromium, 'Chromium'); await check(webkit, 'WebKit'); }
finally { server.close(); server.closeAllConnections(); }
