import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import {
  CovoiturageApiService,
  CriteresRechercheCovoiturage,
} from '../../core/api/covoiturage-api.service';
import { ReservationCovoiturageApiService } from '../../core/api/reservation-covoiturage-api.service';
import { ReservationVehiculeApiService } from '../../core/api/reservation-vehicule-api.service';
import { UtilisateurApiService } from '../../core/api/utilisateur-api.service';
import { VehiculeApiService } from '../../core/api/vehicule-api.service';
import { EtatChargementComponent } from '../../shared/components/etat-chargement/etat-chargement.component';
import { CarteTrajetComponent } from './carte-trajet/carte-trajet.component';
import { prochainsTrajets } from './prochains-trajets';
import { RechercheRapideComponent } from './recherche-rapide/recherche-rapide.component';

/** Nombre de trajets à venir affichés sur l'accueil. */
const NB_TRAJETS = 3;
/** Nombre de véhicules de service libres affichés sur l'accueil. */
const NB_VEHICULES = 3;

/**
 * Accueil de l'utilisateur connecté : recherche rapide de covoiturage, raccourcis, ses prochains
 * trajets (passager, conducteur, véhicule de service) et les véhicules de service libres
 * aujourd'hui.
 */
@Component({
  selector: 'app-accueil',
  imports: [RouterLink, CarteTrajetComponent, EtatChargementComponent, RechercheRapideComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.css',
})
export class AccueilComponent {
  private readonly router = inject(Router);
  private readonly utilisateurApi = inject(UtilisateurApiService);
  private readonly covoiturageApi = inject(CovoiturageApiService);
  private readonly reservationCovoiturageApi = inject(ReservationCovoiturageApiService);
  private readonly reservationVehiculeApi = inject(ReservationVehiculeApiService);
  private readonly vehiculeApi = inject(VehiculeApiService);

  protected readonly profil = rxResource({ stream: () => this.utilisateurApi.moi() });

  protected readonly trajets = rxResource({
    stream: () =>
      forkJoin([
        this.reservationCovoiturageApi.mesReservations(),
        this.covoiturageApi.mesAnnonces(),
        this.reservationVehiculeApi.mesReservations(),
      ]).pipe(
        map(([reservations, annonces, reservationsVehicule]) =>
          prochainsTrajets(reservations, annonces, reservationsVehicule, NB_TRAJETS),
        ),
      ),
  });

  /** Véhicules de service sans réservation entre maintenant et minuit. */
  protected readonly vehicules = rxResource({
    stream: () => {
      const debut = new Date();
      const fin = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + 1);
      return this.vehiculeApi
        .listerVehiculesService({ debut, fin })
        .pipe(map((vehicules) => vehicules.slice(0, NB_VEHICULES)));
    },
  });

  protected readonly prenom = computed(() =>
    this.profil.hasValue() ? this.profil.value().prenom : null,
  );
  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly listeTrajets = computed(() =>
    this.trajets.hasValue() ? this.trajets.value() : [],
  );
  protected readonly listeVehicules = computed(() =>
    this.vehicules.hasValue() ? this.vehicules.value() : [],
  );
  protected readonly erreurTrajets = computed(() => this.trajets.error()?.message ?? null);
  protected readonly erreurVehicules = computed(() => this.vehicules.error()?.message ?? null);

  protected rechercher(criteres: CriteresRechercheCovoiturage): void {
    void this.router.navigate(['/covoiturages'], { queryParams: criteres });
  }
}
