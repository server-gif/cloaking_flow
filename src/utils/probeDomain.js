export const APP_NAME = 'site-manager';

// Returns nothing when the host serves this application, otherwise the reason.
export async function probeDomain(host) {
  try {
    const res = await fetch(`http://${host}/health`, { signal: AbortSignal.timeout(5000) });
    const body = await res.json();
    return body.app === APP_NAME ? undefined : 'The domain answers, but not with this application';
  } catch {
    return 'Could not reach the domain. Point its DNS to this server and try again';
  }
}
