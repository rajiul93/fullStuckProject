/** fetch for the client portal's API; a lost session goes back to the sign-in page. */
export async function clientApi<T = Record<string, unknown>>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers,
    },
    cache: 'no-store',
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && !path.endsWith('/login')) window.location.assign('/client/login');
    throw new Error(data.error || 'Request failed.');
  }
  return data as T;
}
