import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReservationVehicule, Vehicule } from '../../../../core/models/api.models';

/** Véhicule proposé au conducteur ; `reservation` est renseignée pour un véhicule de service. */
export interface OptionVehicule {
  vehicule: Vehicule;
  reservation: ReservationVehicule | null;
}

/**
 * Choix du véhicule d'un covoiturage, en deux groupes : mes voitures et les véhicules de service
 * que j'ai réservés sur tout le trajet. Sans véhicule, propose d'en réserver ou d'en ajouter un.
 */
@Component({
  selector: 'app-choix-vehicule',
  imports: [DatePipe, RouterLink],
  templateUrl: './choix-vehicule.component.html',
  styleUrl: './choix-vehicule.component.css',
})
export class ChoixVehiculeComponent {
  readonly options = input.required<OptionVehicule[]>();
  readonly vehiculeId = input<number | null>(null);
  /** Paramètres `?debut=&fin=` de la recherche de véhicules de service, calés sur le trajet. */
  readonly periodeRecherche = input<{ debut: string; fin: string } | null>(null);
  readonly choisir = output<number>();

  /** Groupes non vides, mes voitures d'abord. */
  protected readonly groupes = computed(() =>
    [
      { titre: 'Mes véhicules', options: this.options().filter((o) => !o.reservation) },
      {
        titre: 'Véhicules de service réservés sur ce créneau',
        options: this.options().filter((o) => o.reservation),
      },
    ].filter((g) => g.options.length > 0),
  );
  protected readonly formatDate = 'dd/MM HH:mm';
}
