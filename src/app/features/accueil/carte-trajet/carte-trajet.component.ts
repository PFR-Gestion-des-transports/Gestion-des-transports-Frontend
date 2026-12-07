import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LIBELLES_TYPE_TRAJET } from '../../../shared/libelles/libelles';
import { TrajetAVenir } from '../prochains-trajets';

/** Carte d'un trajet à venir : pastille du rôle, date, itinéraire (ou véhicule) et détail. */
@Component({
  selector: 'app-carte-trajet',
  imports: [DatePipe, RouterLink],
  templateUrl: './carte-trajet.component.html',
  styleUrl: './carte-trajet.component.css',
})
export class CarteTrajetComponent {
  readonly trajet = input.required<TrajetAVenir>();

  protected readonly formatDate = 'EEE d MMM · HH:mm';

  protected readonly libelleType = computed(() => LIBELLES_TYPE_TRAJET[this.trajet().type]);
}
