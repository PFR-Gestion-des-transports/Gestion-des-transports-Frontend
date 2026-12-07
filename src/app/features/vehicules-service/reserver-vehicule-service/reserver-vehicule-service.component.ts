import { Component, input } from '@angular/core';

@Component({
  selector: 'app-reserver-vehicule-service',
  templateUrl: './reserver-vehicule-service.component.html',
})
export class ReserverVehiculeServiceComponent {
  /** Paramètre :id de la route. */
  readonly id = input.required<string>();
}
