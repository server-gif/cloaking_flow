let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => { onUnauthorized = handler; };

// Returns the whole JSON body. Throws an Error with a readable message.
export async function request(path, method = 'GET', body) {
  let res;
  try {
    res = await fetch(`/api/v1/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server');
  }
  const json = await res.json().catch(() => ({ error: 'Server did not respond correctly' }));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('auth/')) onUnauthorized();
    const details = Object.entries(json.fields ?? {}).map(([k, v]) => `${k.replaceAll('_', ' ')}: ${v}`).join(', ');
    throw new Error(details || json.error);
  }
  return json;
}

export const api = async (path, method, body) => (await request(path, method, body)).data;
