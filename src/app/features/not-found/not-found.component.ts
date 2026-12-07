import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="page centre">
      <h1>Page introuvable</h1>
      <p>Cette page n'existe pas.</p>
      <a routerLink="/accueil">Retour à l'accueil</a>
    </section>
  `,
})
export class NotFoundComponent {}
