import { Component, input } from '@angular/core';

@Component({
  selector: 'app-vehicule-form',
  templateUrl: './vehicule-form.component.html',
})
export class VehiculeFormComponent {
  /** Paramètre :id de la route : absent en création, présent en modification. */
  readonly id = input<string>();
}
