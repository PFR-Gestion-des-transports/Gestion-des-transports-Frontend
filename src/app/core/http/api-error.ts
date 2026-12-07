import { HttpErrorResponse } from '@angular/common/http';

/**
 * Erreur normalisée renvoyée par tous les appels HTTP (voir errorInterceptor).
 * Le back répond toujours { status, message } avec un message en français affichable tel quel.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static depuisHttp(err: HttpErrorResponse): ApiError {
    if (err.status === 0) {
      return new ApiError(
        0,
        'Impossible de joindre le serveur. Vérifiez que le back est lancé (et le proxy ou le CORS).',
      );
    }
    const message = extraireMessage(err.error);
    return new ApiError(err.status, message ?? messageParDefaut(err.status));
  }
}

function extraireMessage(corps: unknown): string | null {
  if (typeof corps === 'string') {
    try {
      return extraireMessage(JSON.parse(corps));
    } catch {
      return corps.trim() || null;
    }
  }
  if (
    corps &&
    typeof corps === 'object' &&
    'message' in corps &&
    typeof corps.message === 'string'
  ) {
    return corps.message;
  }
  return null;
}

function messageParDefaut(status: number): string {
  switch (status) {
    case 400:
      return 'La requête est invalide.';
    case 401:
      return 'Vous devez vous connecter.';
    case 403:
      return "Vous n'avez pas les droits pour cette action.";
    case 404:
      return 'Élément introuvable.';
    case 409:
      return 'Conflit avec des données existantes.';
    default:
      return status >= 500 ? 'Erreur interne du serveur.' : `Erreur inattendue (${status}).`;
  }
}
