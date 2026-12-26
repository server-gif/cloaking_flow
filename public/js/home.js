const getData = (url) => fetch(url).then((res) => (res.ok ? res.json() : {})).then((body) => body.data).catch(() => undefined);

// If a website is marked "Main" in the dashboard, this page counts its visits and shows its ads.
getData('/api/public/main-site').then((site) => {
  if (!site) return;
  const script = document.createElement('script');
  script.src = '/sdk.js';
  script.dataset.site = site.site_key;
  document.body.append(script);
});
