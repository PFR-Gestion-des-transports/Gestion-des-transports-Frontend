import { creerMockInterceptor } from '../app/core/mock/mock.interceptor';

const apiUrl = '/api';

/**
 * Configuration du mode mock (npm run start:mock) : aucun appel ne part vers le back, les
 * réponses viennent de core/mock/donnees-mock.ts. Sert uniquement à voir le rendu d'un écran
 * (AGENTS.md § 5.6). Seul ce fichier importe le mock : il n'entre jamais dans le build de prod.
 */
export const environment = {
  production: false,
  apiUrl,
  intercepteursMock: [creerMockInterceptor(apiUrl)],
};
