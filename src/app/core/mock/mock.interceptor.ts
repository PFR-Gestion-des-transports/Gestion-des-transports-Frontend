import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { delay, Observable, of, throwError } from 'rxjs';
import { REPONSES_MOCK } from './donnees-mock';

/** Latence simulée, pour voir l'état « chargement » des écrans. */
const LATENCE_MS = 400;

/**
 * Mode mock uniquement (AGENTS.md § 5.6) : répond aux appels du back avec les données de
 * donnees-mock.ts, sans rien envoyer sur le réseau. Une route absente de REPONSES_MOCK répond 404
 * avec un message qui le dit. Branché par environment.mock.ts, jamais par app.config.ts.
 */
export function creerMockInterceptor(prefixeApi: string): HttpInterceptorFn {
  return (req, next) => {
    if (!req.url.startsWith(`${prefixeApi}/`)) {
      return next(req);
    }
    const chemin = req.url.slice(prefixeApi.length).split('?')[0];
    const cle = `${req.method} ${chemin}`;
    const reponse = REPONSES_MOCK[cle];
    const resultat: Observable<HttpResponse<unknown>> = reponse
      ? of(new HttpResponse({ status: 200, body: reponse(req) }))
      : throwError(
          () =>
            new HttpErrorResponse({
              status: 404,
              url: req.url,
              error: {
                status: 404,
                message: `Mode mock : pas de réponse pour « ${cle} » (core/mock/donnees-mock.ts).`,
              },
            }),
        );
    return resultat.pipe(delay(LATENCE_MS));
  };
}
