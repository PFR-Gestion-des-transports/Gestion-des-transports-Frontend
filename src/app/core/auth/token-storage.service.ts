import { Injectable } from '@angular/core';

const CLE = 'gdt.token';

/** Stockage du JWT. localStorage : la session survit à un rechargement de page. */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  lire(): string | null {
    return localStorage.getItem(CLE);
  }

  enregistrer(token: string): void {
    localStorage.setItem(CLE, token);
  }

  effacer(): void {
    localStorage.removeItem(CLE);
  }
}
