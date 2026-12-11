import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CLASSE_PASTILLE_STATUT_COVOITURAGE,
  LIBELLES_STATUT_COVOITURAGE,
} from '../../../../shared/libelles/libelles';
import { AnnonceAffichee } from '../annonces';

/** Carte d'une annonce de « Mes annonces » : trajet, date, places prises et actions. */
@Component({
  selector: 'app-carte-annonce',
  imports: [DatePipe, RouterLink],
  templateUrl: './carte-annonce.component.html',
  styleUrl: './carte-annonce.component.css',
})
export class CarteAnnonceComponent {
  readonly annonce = input.required<AnnonceAffichee>();

  readonly annuler = output<AnnonceAffichee>();
  readonly supprimer = output<AnnonceAffichee>();

  protected readonly formatDate = 'EEE d MMM · HH:mm';
  protected readonly libellesStatut = LIBELLES_STATUT_COVOITURAGE;
  protected readonly pastilles = CLASSE_PASTILLE_STATUT_COVOITURAGE;
  protected readonly places = computed(() => {
    const a = this.annonce();
    return a.statut === 'ANNULE'
      ? 'Réservations annulées'
      : `${a.placesPrises} / ${a.placesInitiales} ${a.placesPrises > 1 ? 'places prises' : 'place prise'}`;
  });
}
