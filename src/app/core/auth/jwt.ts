import { JwtPayload } from '../models/api.models';

/** Décode le payload d'un JWT, sans vérifier la signature (c'est le rôle du back). */
export function decoderJwt(token: string): JwtPayload | null {
  try {
    const partie = token.split('.')[1];
    if (!partie) {
      return null;
    }
    const base64 = partie.replace(/-/g, '+').replace(/_/g, '/');
    const complete = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const octets = Uint8Array.from(atob(complete), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(octets)) as JwtPayload;
  } catch {
    return null;
  }
}

/** Vrai si le token est expiré (exp est en secondes). Une marge évite d'envoyer un token sur le point d'expirer. */
export function estExpire(payload: JwtPayload, margeMs = 5_000): boolean {
  return payload.exp * 1000 - margeMs <= Date.now();
}
