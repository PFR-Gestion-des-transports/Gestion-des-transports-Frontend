/**
 * Configuration de développement (ng serve).
 * '/api' passe par proxy.conf.json, qui renvoie vers http://localhost:8080 :
 * cela contourne l'absence de CORS côté back (point C1 de l'audit).
 * Une fois le CORS ajouté au back, on peut mettre directement 'http://localhost:8080'.
 */
export const environment = {
  production: false,
  apiUrl: '/api',
};
