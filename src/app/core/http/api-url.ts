import { environment } from '../../../environments/environment';

/** URL de base du back, sans slash final ('/api' en dev via le proxy). */
export const API_URL = environment.apiUrl;

/** Construit l'URL complète d'une route du back : apiUrl('/covoiturages/findall'). */
export function apiUrl(chemin: string): string {
  return `${API_URL}${chemin}`;
}

/** Vrai si la requête part vers notre back (et pas vers un service externe). */
export function estRequeteApi(url: string): boolean {
  return url.startsWith(`${API_URL}/`);
}

/** Routes publiques : pas de token à envoyer, et un 401 y veut dire « identifiants faux ». */
const ROUTES_AUTH_PUBLIQUES = ['/auth/se-connecter', '/auth/creer-compte'];

export function estRouteAuthPublique(url: string): boolean {
  return ROUTES_AUTH_PUBLIQUES.some((chemin) => url === apiUrl(chemin));
}
