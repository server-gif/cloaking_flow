const first = (userAgent, rules) => rules.find(([pattern]) => pattern.test(userAgent))?.[1] ?? 'Other';

// Order matters: many browsers also claim to be Chrome or Safari.
export function parseUserAgent(userAgent = '') {
  const tablet = /iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent);
  const mobile = /Mobile|iPhone|iPod|Android/i.test(userAgent);
  return {
    deviceType: tablet ? 'tablet' : mobile ? 'mobile' : 'desktop',
    os: first(userAgent, [[/Windows/i, 'Windows'], [/Android/i, 'Android'], [/iPhone|iPad|iPod/i, 'iOS'],
      [/Mac OS X/i, 'macOS'], [/Linux/i, 'Linux']]),
    browser: first(userAgent, [[/FBAN|FBAV/i, 'Facebook app'], [/Instagram/i, 'Instagram app'], [/Edg/i, 'Edge'],
      [/OPR|Opera/i, 'Opera'], [/SamsungBrowser/i, 'Samsung'], [/Firefox|FxiOS/i, 'Firefox'],
      [/Chrome|CriOS/i, 'Chrome'], [/Safari/i, 'Safari']]),
  };
}
