// Run against the loopback fixture. Set PLAYWRIGHT_MODULE to the installed Playwright module.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:8733';
const server = spawn(process.execPath, ['tests/school-trip/server.mjs'], { env:{...process.env,PORT:'8733',TRIP_TEST_MODE:'fixture'} });
async function check(engine, engineName) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport:{width:375,height:812} });
    const failures = [], outside = [];
    page.on('pageerror', e => failures.push(e.message));
    page.on('request', r => {if(!r.url().startsWith(origin+'/')) outside.push(r.url().split('?')[0]);});
    await page.goto(origin+'/osztalykirandulas/?utm_source=iskolai_kampany&utm_medium=email&utm_id=sc27_b01_19');
    await page.locator('[data-consent-accept]').click();
    const search=page.locator('#trip-search');
    await search.locator('[name=from]').fill('2027-05-14');
    await search.locator('[name=to]').fill('2027-05-16');
    await search.locator('button').click();
    const cards=page.locator('.trip-card');
    await cards.nth(2).waitFor();
    assert.match(await cards.nth(1).innerText(),/Telt/);
    assert.match(await cards.first().innerText(),/24 diákkal/);
    await cards.nth(1).getByRole('button').click();
    await page.waitForFunction(()=>document.querySelectorAll('.trip-card').length===3 && document.querySelectorAll('.band')[1].textContent==='Van hely');
    await cards.nth(2).getByRole('button').first().click();
    await page.locator('#choose:enabled').click();
    await page.locator('#kir').fill('990001'); await page.locator('#choices button').click();
    await page.locator('#teacher-name').fill('Minta Tanár');
    await page.locator('#email').fill(engineName==='webkit'?'szintetikus.pelda@freemail.hu':'szintetikus.pelda@gmail.com');
    const verificationRequests=[];
    await page.route('**/school-trip/verify',async route=>{
      verificationRequests.push(route.request().postDataJSON());
      if (verificationRequests.length===1) { await route.fetch(); await route.abort(); }
      else await route.continue();
    });
    await page.locator('#returning').check(); await page.locator('#next').click();
    await page.getByText(/A kérés most nem sikerült/).waitFor();
    await page.locator('#next').click();
    await page.locator('#code').waitFor();
    assert.deepEqual(verificationRequests[0],verificationRequests[1]);
    assert.equal(await page.locator('#resend').isDisabled(),true);
    const verificationId=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('schoolTrip.verification')).challenge.verificationId);
    await page.goto(origin+'/osztalykirandulas/#v='+verificationId+'.123456');
    await page.waitForFunction(()=>document.getElementById('code').value==='123456');
    assert.equal(new URL(page.url()).hash,'');
    await page.locator('#next').click(); await page.locator('#agree').check();
    let hold;
    await page.route('**/school-trip/hold',async route=>{
      hold=route.request().postDataJSON();await route.continue();
    });
    await page.locator('#next').click();await page.locator('#receipt').waitFor();
    assert.equal(hold.utm.id,'sc27_b01_19'); assert.equal(hold.utm.source,'iskolai_kampany'); assert.equal(hold.schoolOmId,'990001'); assert.equal(hold.utm.analyticsConsent,true);assert.equal(hold.consent,true);
    await page.goto(origin+'/demo-inbox');await page.locator('a').first().click();
    await page.locator('#feedback').click();await page.waitForFunction(()=>document.querySelector('#count').textContent.startsWith('1 /'));
    await page.reload();await page.getByText('Visszajelzés rögzítve').waitFor();
    assert.equal(await page.locator('#feedback').isDisabled(),true);
    await page.goto(origin+'/osztalykirandulas/szulok/#p=broken');
    await page.getByText(/A tájékoztató most nem nyitható/).waitFor();
    await page.reload();await page.getByText(/A tájékoztató most nem nyitható/).waitFor();
    assert.equal(await page.locator('#pack').isVisible(),false);
    await page.goto(origin+'/osztalykirandulas/');
    await search.locator('[name=from]').fill('2027-05-14');await search.locator('[name=to]').fill('2027-05-19');
    await page.route('**/school-trip/availability?**', r=>r.fulfill({json:{ generatedAt:'2020-01-01T00:00:00Z', buildings:[] }}));
    await search.locator('button').click();
    await page.getByText(/Most nem tudjuk ellenőrizni/).waitFor();
    assert.equal(await cards.count(),0);await page.locator('#inquiry-link').click();
    await page.locator('[data-tervezo-cta]').click();
    const message=decodeURIComponent(await page.locator('[data-mailto]').getAttribute('href'));
    assert.match(message,/2027-05-14/);assert.match(message,/Éjszakák: 5/);assert.doesNotMatch(message,/Az oldalon kiszámolt/);
    await page.locator('[data-close]').click();
    await page.unroute('**/school-trip/availability?**');await page.route('**/school-trip/availability?**',r=>r.abort());
    await search.locator('button').click();await page.getByText(/Most nem tudjuk ellenőrizni/).waitFor();
    assert.equal(await cards.count(),0);
    for(const width of [375,820,1440]) {
      await page.setViewportSize({width,height:900});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout overflow '+width);
    }
    assert.deepEqual(failures,[]);assert.deepEqual(outside,[]);
    console.log(engineName+' PASS · code, fragment restoration, hold, parent feedback, stale/offline fallback, privacy and responsive widths');
  } finally {await browser.close();}
}
async function checkInquiry(engine) {
  const b = await engine.launch();
  try {
    const page = await b.newPage({viewport:{width:393,height:852}});
    const activity = [];
    page.on('request', r => {
      if (r.method() === 'POST' || r.url().includes('/api/public/school-trip')) activity.push(r.url());
    });
    await page.goto('http://127.0.0.1:8735/osztalykirandulas/');
    await page.locator('[data-consent-decline]').click();
    await page.locator('.hero-cta .btn').click();
    const search = page.locator('#trip-search');
    await search.locator('[name=from]').fill('2027-05-12');
    await search.locator('[name=to]').fill('2027-05-14');
    await search.locator('[name=pupils]').fill('27');
    await search.getByRole('button', {name:'Megnézem a három házat'}).click();
    assert.equal(await page.locator('#hazak article').count(),3);
    await page.locator('#hazak article').nth(2).getByRole('button').click();
    const dialog = page.locator('[data-tervezo-dialog]');
    assert.equal(await dialog.locator('[name=preferredBuilding]').inputValue(),"Müller's 3");
    const message = decodeURIComponent(await dialog.locator('[data-mailto]').getAttribute('href'));
    assert.match(message,/2027-05-12 – 2027-05-14/);
    assert.match(message,/27 diák/);
    assert.match(message,/Választott ház: Müller's 3/);
    await dialog.locator('[data-close]').click();
    await search.locator('[name=pupils]').fill('26');
    // Use the sticky link directly after editing, without submitting the date form.
    await page.locator('[data-dock-link]').evaluate(link => link.click());
    await page.locator('[data-tervezo-cta]').click();
    const sticky = decodeURIComponent(await dialog.locator('[data-mailto]').getAttribute('href'));
    assert.match(sticky,/2027-05-12 – 2027-05-14/); assert.match(sticky,/26 diák/);
    assert.equal(await page.locator('#checkout').isVisible(),false);
    assert.deepEqual(activity,[]);
    console.log(engine.name()+' PASS default dates, house preference, manual inquiry; zero App calls');
  } finally { await b.close(); }
}
const inquiryServer = spawn(process.execPath,['tests/school-trip/server.mjs'],{env:{...process.env,PORT:'8735',TRIP_TEST_MODE:'inquiry'}});
try {
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',code=>reject(Error('server '+code)));});
  await check(webkit,'webkit');await check(chromium,'chromium');
  await checkInquiry(webkit);await checkInquiry(chromium);
} finally {server.kill();inquiryServer.kill();}
