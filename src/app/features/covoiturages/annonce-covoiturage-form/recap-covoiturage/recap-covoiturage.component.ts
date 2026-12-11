import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { AdresseInput, Vehicule } from '../../../../core/models/api.models';
import { libelleMinutes } from '../../../../core/utils/duree';

/** Récapitulatif de l'annonce en cours de saisie ; les boutons d'envoi sont projetés dessous. */
@Component({
  selector: 'app-recap-covoiturage',
  imports: [DatePipe],
  templateUrl: './recap-covoiturage.component.html',
  styleUrl: './recap-covoiturage.component.css',
})
export class RecapCovoiturageComponent {
  readonly depart = input.required<AdresseInput>();
  readonly arrivee = input.required<AdresseInput>();
  /** Départ et arrivée estimée ; null tant que la date n'est pas saisie. */
  readonly debut = input<Date | null>(null);
  readonly fin = input<Date | null>(null);
  readonly dureeMinutes = input.required<number>();
  readonly vehicule = input<Vehicule | null>(null);
  readonly places = input.required<number>();
  /** Dernier moment pour modifier l'annonce (24 h avant le départ). */
  readonly limiteModification = input<Date | null>(null);

  protected readonly duree = computed(() => libelleMinutes(this.dureeMinutes()));
  protected readonly libellePlaces = computed(
    () => `${this.places()} ${this.places() > 1 ? 'passagers' : 'passager'}`,
  );
}
