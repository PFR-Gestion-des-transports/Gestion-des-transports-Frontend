import { Component, input } from '@angular/core';

@Component({
  selector: 'app-annonce-covoiturage-form',
  templateUrl: './annonce-covoiturage-form.component.html',
})
export class AnnonceCovoiturageFormComponent {
  /** Paramètre :id de la route : absent en création, présent en modification. */
  readonly id = input<string>();
}
