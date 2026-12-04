export const getCurrentSession = async (fetchImpl = globalThis.fetch) => {
  const response = await fetchImpl('/api/v1/session', {
    credentials: 'include',
    headers: { Accept: 'application/json' }
  });

  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(`Session check failed (HTTP ${response.status}).`);
  }

  const session = await response.json();
  if (session?.authenticated !== true
    || !session.user
    || typeof session.user !== 'object'
    || typeof session.user.subject !== 'string'
    || !session.user.subject
    || typeof session.role !== 'string') {
    throw new Error('The authentication service returned an invalid session.');
  }
  return session;
};

export const getCsrfToken = async (fetchImpl = globalThis.fetch) => {
  const response = await fetchImpl('/api/v1/csrf', {
    credentials: 'include',
    headers: { Accept: 'application/json' }
  });

  if (!response.ok) {
    throw new Error(`CSRF token request failed (HTTP ${response.status}).`);
  }

  const csrf = await response.json();
  if (typeof csrf?.token !== 'string' || !csrf.token
    || typeof csrf.headerName !== 'string' || !csrf.headerName) {
    throw new Error('The authentication service returned an invalid CSRF token.');
  }
  return csrf;
};
