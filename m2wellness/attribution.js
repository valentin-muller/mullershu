(function () {
  'use strict';

  // The page and the inquiry endpoint apply the same rules to campaign labels.
  const LABELS = ['source', 'medium', 'campaign', 'content', 'term', 'ref'];

  function cleanLabel(value) {
    // An address in a link parameter is personal data, not a campaign label.
    if (typeof value !== 'string' || value.includes('@')) return '';
    return value.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 80);
  }
  function cleanHost(value) {
    return typeof value === 'string' && value.length <= 253 && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(value) ? value.toLowerCase() : '';
  }
  function cleanAttribution(raw) {
    const clean = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
    for (const key of LABELS) {
      const value = cleanLabel(raw[key]);
      if (value) clean[key] = value;
    }
    const referrer = cleanHost(raw.referrer);
    if (referrer) clean.referrer = referrer;
    return clean;
  }
  function fromVisit(search, referrer, host) {
    const query = new URLSearchParams(search);
    const bare = name => name.replace(/^www\./, '');
    let from = '';
    try { from = new URL(referrer).hostname; } catch { /* No referrer. */ }
    return cleanAttribution({
      ...Object.fromEntries(LABELS.map(key => [key, query.get(key === 'ref' ? 'ref' : 'utm_' + key)])),
      referrer: bare(from) === bare(host) ? '' : from
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {cleanAttribution, fromVisit};
    return;
  }

  // Existing Google tag in the published GTM-MF6W4DVF container.
  const MEASUREMENT_ID = 'G-HLJ3B6551Z';
  const attribution = fromVisit(location.search, document.referrer, location.hostname);
  const PARAMETERS = {source:'campaign_source', medium:'campaign_medium', campaign:'campaign_name',
    content:'campaign_content', term:'campaign_term', ref:'link_ref'};

  function consented() {
    try { return localStorage.getItem('mullers_cookie_consent_v1') === 'accepted'; }
    catch { return false; }
  }
  // Callers pass counts only; names, phone numbers and e-mail addresses never belong here.
  function track(name, counts) {
    if (!consented()) return;
    const parameters = {send_to:MEASUREMENT_ID, ...counts};
    for (const [key, parameter] of Object.entries(PARAMETERS)) {
      if (attribution[key]) parameters[parameter] = attribution[key];
    }
    window.dataLayer = window.dataLayer || [];
    try {
      // The Google tag reads commands as an arguments object, not as an array.
      (function () { window.dataLayer.push(arguments); })('event', name, parameters);
    } catch { /* A fault in the measuring code must not disturb the inquiry. */ }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (link.protocol === 'tel:') track('m2_click_call');
    else if (link.protocol === 'mailto:') track('m2_click_email');
  });
  window.MullersAttribution = {attribution, track};
}());
