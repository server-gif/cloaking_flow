/* Add to every website:
   <div data-ad="top_banner"></div>
   <script async src="https://YOUR-SERVER/sdk.js" data-site="SITE_KEY"></script> */
(function () {
  var script = document.currentScript;
  var server = new URL(script.src).origin;
  var site = script.getAttribute('data-site');

  var visitor;
  try {
    visitor = localStorage.getItem('sm_vid');
    if (!visitor) {
      visitor = Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem('sm_vid', visitor);
    }
  } catch (e) { visitor = 'no-storage'; }

  fetch(server + '/api/public/view', {
    method: 'POST',
    keepalive: true,
    body: JSON.stringify({ site: site, visitor_id: visitor, page_url: location.href, referrer: document.referrer })
  }).catch(function () {});

  function showAds(ads) {
    var found = ads.filter(function (ad) { return document.querySelector('[data-ad="' + ad.slot_key + '"]'); });
    if (!found.length) return;
    window.googletag = window.googletag || { cmd: [] };
    var gpt = document.createElement('script');
    gpt.async = true;
    gpt.src = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js';
    document.head.appendChild(gpt);
    googletag.cmd.push(function () {
      var ids = found.map(function (ad) {
        var box = document.querySelector('[data-ad="' + ad.slot_key + '"]');
        box.id = box.id || 'sm-ad-' + ad.slot_key;
        var slot = googletag.defineSlot(ad.ad_unit_path, ad.sizes, box.id);
        if (slot) slot.addService(googletag.pubads());
        return box.id;
      });
      googletag.enableServices();
      ids.forEach(function (id) { googletag.display(id); });
    });
  }

  function loadAds() {
    fetch(server + '/api/public/ads?site=' + encodeURIComponent(site))
      .then(function (r) { return r.json(); })
      .then(function (r) { showAds(r.data || []); })
      .catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadAds);
  else loadAds();
})();
