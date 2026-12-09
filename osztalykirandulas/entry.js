// Capture bearer links before loading any optional script or following a link.
(() => {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const sensitive = ['i', 'v', 'p'].some(key => fragment.has(key));
  const params = new URLSearchParams(location.search);
  const source = params.get('utm_source');
  const medium = params.get('utm_medium');
  const campaign = params.get('utm_campaign');
  // Only known campaign constants are eligible for attribution.
  const utm = {};
  if (medium === 'email' && ((source === 'mullers' && campaign === 'osztalykirandulas_2027') ||
      (source === 'iskolai_kampany' && campaign === null))) {
    Object.assign(utm, { source, medium });
    if (campaign) utm.campaign = campaign;
  }
  if (campaign === 'osztalykirandulas_2027' &&
      ['google','facebook','instagram'].includes(source) &&
      ['organic','social','cpc','paid_social','referral'].includes(medium)) Object.assign(utm, { source, medium, campaign });
  const content = params.get('utm_content');
  if (utm.source && /^v[1-9]\d*_(offer|program)$/.test(content)) utm.content = content;
  const id = params.get('utm_id');
  const campaignId = utm.source && /^sc27_b\d{2}_\d{2,4}$/.test(id || '') ? id : null;
  const entry = { campaignId, invitation: fragment.get('i'), verification: fragment.get('v'), parent: fragment.get('p'), utm };
  window.consumeSchoolEntry = () => { delete window.consumeSchoolEntry; return entry; };
  if (sensitive || location.search) history.replaceState(null, '', location.pathname + (sensitive ? '' : location.hash));
  // A second invitation or parent pack in the same Safari tab must replace all handlers.
  window.addEventListener('hashchange', () => {
    if (/^#(?:p|v|i)=/.test(location.hash)) {
      document.documentElement.inert = true;
      location.reload();
    }
  });
})();
