import { describe, expect, it, vi } from 'vitest';
import { getCsrfToken, getCurrentSession } from '../src/services/authService.js';

describe('authentication service', () => {
  it('loads the backend session with same-origin cookies', async () => {
    const session = {
      authenticated: true,
      role: 'auditor_lead',
      user: { subject: 'keycloak-sub', username: 'lead.auditor' }
    };
    const fetchImpl = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => session
    });

    await expect(getCurrentSession(fetchImpl)).resolves.toEqual(session);
    expect(fetchImpl).toHaveBeenCalledWith('/api/v1/session', {
      credentials: 'include',
      headers: { Accept: 'application/json' }
    });
  });

  it('treats an unauthorized session as signed out', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ status: 401, ok: false });

    await expect(getCurrentSession(fetchImpl)).resolves.toBeNull();
  });

  it('does not convert backend failures into an unauthenticated success', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ status: 503, ok: false });

    await expect(getCurrentSession(fetchImpl))
      .rejects.toThrow('Session check failed (HTTP 503).');
  });

  it('rejects malformed authenticated session payloads', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({
        authenticated: true,
        role: 'auditor_lead',
        user: { username: 'lead.auditor' }
      })
    });

    await expect(getCurrentSession(fetchImpl))
      .rejects.toThrow('The authentication service returned an invalid session.');
  });

  it('requires a valid backend CSRF token response', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'csrf-token', headerName: 'X-XSRF-TOKEN' })
    });

    await expect(getCsrfToken(fetchImpl))
      .resolves.toEqual({ token: 'csrf-token', headerName: 'X-XSRF-TOKEN' });
  });

  it('rejects malformed CSRF responses', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: '' })
    });

    await expect(getCsrfToken(fetchImpl))
      .rejects.toThrow('The authentication service returned an invalid CSRF token.');
  });
});
