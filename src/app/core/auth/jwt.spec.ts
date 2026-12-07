import { decoderJwt, estExpire } from './jwt';

function fauxToken(payload: object): string {
  const encoder = (o: object) =>
    btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encoder({ alg: 'HS256' })}.${encoder(payload)}.signature`;
}

describe('jwt', () => {
  it('lit email, rôles et expiration', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const payload = decoderJwt(
      fauxToken({ sub: 'a@b.fr', roles: ['ADMINISTRATEUR'], exp, iat: 0, jti: 'x' }),
    );
    expect(payload?.sub).toBe('a@b.fr');
    expect(payload?.roles).toEqual(['ADMINISTRATEUR']);
    expect(payload && estExpire(payload)).toBe(false);
  });

  it('renvoie null pour un token illisible', () => {
    expect(decoderJwt('pas-un-jwt')).toBeNull();
  });

  it('détecte un token expiré', () => {
    const payload = decoderJwt(fauxToken({ sub: 'a', roles: [], exp: 1, iat: 0, jti: 'x' }));
    expect(payload && estExpire(payload)).toBe(true);
  });
});
