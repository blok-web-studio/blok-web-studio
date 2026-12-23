/*
 * Counts visits for the BLOK dashboard. Sets no cookies and stores nothing on the visitor's device.
 * Does nothing when the browser asks not to be tracked, or in a browser signed in to the dashboard.
 *
 * Add to a page:  <script defer src="/visits.js"></script>
 * It looks for #brief (the brief section), #brief-form with its .q[data-q] questions, #build and the
 * SECTIONS below. Any other element can report itself with data-visit="work:dewen".
 * How far someone got is sent once, when they leave. src/main.ts says how the 3D scene went with
 * performance.mark('scene:shown'), 'scene:no_webgl', 'scene:load_error' or 'scene:reduced_motion'.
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
  send({ type: 'view', path: location.pathname, referrer: document.referrer, utm: query.get('from') || query.get('utm_source') || '' });

  var section = document.getElementById('brief');
  if (section && 'IntersectionObserver' in window) {
    var form = document.getElementById('brief-form') || section;
    var seen = new IntersectionObserver(function (entries) {
      if (entries.some(function (x) { return x.isIntersecting; })) { seen.disconnect(); event('saw_brief'); }
    }, { threshold: 0.25 });
    seen.observe(form);
  }
  document.addEventListener('input', function (e) {
    if (e.isTrusted && e.target.closest('#brief-form')) { began = true; event('started_brief'); }
  });

  /* How far they got */
  var SECTIONS = ['craft', 'services', 'work', 'process', 'build', 'care', 'faq', 'brief'];
  var reached = [], timers = {}, question = -1, began = false, last = '';
  var looked = !document.hidden; // the page was in front at some point
  var hiddenAt = looked ? Infinity : 0; // when it first was not. A scene that came later has no fair time

  if ('IntersectionObserver' in window) {
    // A section counts once it has been in the middle of the screen for a second, so passing it on the way does not.
    var middle = new IntersectionObserver(function (entries) {
      entries.forEach(function (x) {
        var id = x.target.id;
        clearTimeout(timers[id]);
        if (x.isIntersecting) timers[id] = setTimeout(function () { if (!document.hidden) { reached.push(id); middle.unobserve(x.target); } }, 1000);
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    SECTIONS.forEach(function (id) { var el = document.getElementById(id); if (el) middle.observe(el); });
  }
  var questions = [].slice.call(document.querySelectorAll('#brief-form .q[data-q]'));
  document.addEventListener('focusin', function (e) {
    question = Math.max(question, questions.indexOf(e.target.closest('.q')));
  });

  function scene() {
    var marks = performance.getEntriesByType('mark').filter(function (m) { return m.name.indexOf('scene:') === 0; });
    if (marks.length) {
      var name = marks[0].name.slice(6), at = marks[0].startTime;
      return { scene: name, ms: name === 'shown' && hiddenAt > at ? Math.round(at) : undefined };
    }
    // the page takes this class back when its script cannot be loaded
    if (document.documentElement.classList.contains('no-js')) return { scene: 'load_error' };
    return { scene: 'left_early' };
  }
  function leave() {
    if (!looked || !document.getElementById('world')) return;
    var how = scene();
    var body = { type: 'leave', seen: reached, step: began && question >= 0 ? questions[question].getAttribute('data-q') : undefined, scene: how.scene, ms: how.ms };
    var now = JSON.stringify(body);
    if (now !== last) { last = now; send(body); }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { looked = true; return; }
    hiddenAt = Math.min(hiddenAt, performance.now());
    leave();
  });
  addEventListener('pagehide', leave);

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
