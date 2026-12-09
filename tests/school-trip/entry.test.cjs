const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../../osztalykirandulas/entry.js'), 'utf8');
function open(search, hash) {
  const window = {addEventListener() {}}, history = { replaceState(_, __, href) { this.href = href; } };
  vm.runInNewContext(source, { URLSearchParams, window, history, location: { pathname: '/osztalykirandulas/', hash, search } });
  const result = JSON.parse(JSON.stringify(window.consumeSchoolEntry()));
  assert.equal(window.consumeSchoolEntry, undefined);
  return [result,history.href];
}
test('private fragments and unknown query parameters disappear before attribution', () => {
  for (const key of ['i','v','p']) {
    const [entry, url] = open('?utm_source=teacher@example.test&school=Test', '#'+key+'=test-secret');
    assert.equal(url, '/osztalykirandulas/'); assert.deepEqual(entry.utm,{});
  }
});
test('only allowlisted campaign constants enter the hold context', () => {
  const [entry] = open('?utm_source=mullers&utm_medium=email&utm_campaign=osztalykirandulas_2027&utm_content=person@example.test&utm_term=Name', '#i=sample');
  assert.deepEqual(entry.utm,{source:'mullers',medium:'email',campaign:'osztalykirandulas_2027'});
});
test('ordinary anchors remain usable', () => assert.equal(open('', '#tervezo')[1], undefined));
test('the App catalogue invitation retains its known source and opaque campaign ID', () => {
  const [entry] = open('?utm_source=iskolai_kampany&utm_medium=email&utm_id=sc27_b01_19', '#i=sample');
  assert.deepEqual(entry.utm,{source:'iskolai_kampany',medium:'email'});
  assert.equal(entry.campaignId,'sc27_b01_19');
});
test('the public campaign can distinguish search and social channels without accepting free text', () => {
  const [entry] = open('?utm_source=google&utm_medium=cpc&utm_campaign=osztalykirandulas_2027&utm_term=private', '');
  assert.deepEqual(entry.utm,{source:'google',medium:'cpc',campaign:'osztalykirandulas_2027'});
});
