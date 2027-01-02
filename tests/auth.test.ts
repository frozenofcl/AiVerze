import { describe, it, expect } from 'vitest';
import { isAdminUser } from '../src/shared/lib/supabase';

describe('Admin Authorization Security (SEC-02)', () => {
  it('approves the owner UUID and rejects email alone', () => {
    expect(isAdminUser({ id: '20f48b0a-737d-4b78-9098-847a8ba450e8' })).toBe(true);
    expect(isAdminUser({ email: 'frozennheart47@gmail.com' })).toBe(false);
    expect(isAdminUser({ email: 'sabareeshgm47@gmail.com' })).toBe(false);
    expect(isAdminUser({ email: 'SabareeshGM47@gmail.com' })).toBe(false);
  });

  it('approves users with verified server-side app_metadata.role = "admin"', () => {
    const verifiedAdmin = {
      email: 'team-lead@aiverse.org',
      app_metadata: { role: 'admin' },
    };
    expect(isAdminUser(verifiedAdmin)).toBe(true);
  });

  it('rejects regular users without admin role', () => {
    const normalUser = {
      email: 'contributor@example.com',
      app_metadata: { role: 'developer' },
    };
    expect(isAdminUser(normalUser)).toBe(false);
  });

  it('PREVENTS PRIVILEGE ESCALATION: rejects users spoofing role in user_metadata', () => {
    // Attack scenario: user calls supabase.auth.updateUser({ data: { role: 'admin' } })
    // which populates user_metadata, NOT app_metadata.
    const maliciousUser = {
      email: 'attacker@evil.corp',
      user_metadata: { role: 'admin' },
      app_metadata: { role: 'developer' },
    };
    expect(isAdminUser(maliciousUser)).toBe(false);

    const attackerNoAppMeta = {
      email: 'attacker2@evil.corp',
      user_metadata: { role: 'admin' },
    };
    expect(isAdminUser(attackerNoAppMeta)).toBe(false);
  });

  it('handles empty, null, or undefined users gracefully without throwing', () => {
    expect(isAdminUser(null)).toBe(false);
    expect(isAdminUser(undefined)).toBe(false);
    expect(isAdminUser({})).toBe(false);
  });
});
