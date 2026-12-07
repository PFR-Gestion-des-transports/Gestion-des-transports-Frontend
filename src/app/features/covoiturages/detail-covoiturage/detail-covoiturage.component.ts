import { Component, input } from '@angular/core';

@Component({
  selector: 'app-detail-covoiturage',
  templateUrl: './detail-covoiturage.component.html',
})
export class DetailCovoiturageComponent {
  /** Paramètre :id de la route. */
  readonly id = input.required<string>();
}
