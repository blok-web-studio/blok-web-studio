/*
 * Counts visits for the BLOK dashboard. Sets no cookies and stores nothing on the visitor's device.
 * Does nothing when the browser asks not to be tracked, or in a browser signed in to the dashboard.
 *
 * Add to a page:  <script defer src="/visits.js"></script>
 * It looks for #brief (the brief section), #brief-form and #build. Any other element can report
 * itself with data-visit="work:dewen".
 */
(function () {
  var nav = navigator;
  if (nav.globalPrivacyControl || nav.doNotTrack === '1' || nav.webdriver) return;
  try { if (localStorage.getItem('blok-owner')) return; } catch (e) { /* storage is blocked: count as usual */ }

  var sent = {};
  function send(body) {
    fetch('/api/visit', { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(function () {});
  }
  function event(name) {
    if (sent[name]) return;
    sent[name] = true;
    send({ type: 'event', name: name });
  }

  var query = new URLSearchParams(location.search);
  send({ type: 'view', path: location.pathname, referrer: document.referrer, utm: query.get('utm_source') || '' });

  var section = document.getElementById('brief');
  if (section && 'IntersectionObserver' in window) {
    var form = document.getElementById('brief-form') || section;
    var seen = new IntersectionObserver(function (entries) {
      if (entries.some(function (x) { return x.isIntersecting; })) { seen.disconnect(); event('saw_brief'); }
    }, { threshold: 0.25 });
    seen.observe(form);
  }
  document.addEventListener('input', function (e) {
    if (e.isTrusted && e.target.closest('#brief-form')) event('started_brief');
  });

  var CONTACT = [['whatsapp', /wa\.me|whatsapp\.com/], ['instagram', /instagram\.com/], ['fiverr', /fiverr\.com/], ['email', /^mailto:/]];
  var WORK = [['dewen', /\/dewen\//], ['wrenfield', /\/wrenfield\//], ['glyphix', /glyphix\.site/]];
  document.addEventListener('click', function (e) {
    var marked = e.target.closest('[data-visit]');
    if (marked) event(marked.getAttribute('data-visit'));
    if (e.target.closest('#build button')) event('used_builder');
    var link = e.target.closest('a[href]');
    if (!link) return;
    CONTACT.forEach(function (c) { if (c[1].test(link.href)) event('contact:' + c[0]); });
    WORK.forEach(function (w) { if (w[1].test(link.href)) event('work:' + w[0]); });
  });
})();
