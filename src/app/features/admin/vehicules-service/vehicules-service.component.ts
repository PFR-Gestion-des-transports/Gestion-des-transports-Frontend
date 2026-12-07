import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { StatutVehicule, Vehicule, VehiculeFlotte } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { CarteVehiculeComponent } from '../../../shared/components/carte-vehicule/carte-vehicule.component';
import { ConfirmationComponent } from '../../../shared/components/confirmation/confirmation.component';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { LIBELLES_STATUT_VEHICULE, options } from '../../../shared/libelles/libelles';
import { Flotte } from '../flotte';

type Filtre = StatutVehicule | 'TOUS';

/** « 2 réservations à venir », « 1 réservation à venir » ou l'accès à l'historique. */
function libelleReservations(nombre: number): string {
  if (nombre === 0) {
    return 'Historique des réservations';
  }
  return `${nombre} ${nombre > 1 ? 'réservations' : 'réservation'} en cours ou à venir`;
}

/**
 * Page « Administration › Véhicules de service » : toute la flotte, quel que soit le statut, avec
 * filtres et recherche. Ajout, modification et réservations d'un véhicule s'ouvrent en modale
 * (routes enfants) ; la flotte est mise à jour avec la réponse du back, sans être rechargée.
 */
@Component({
  selector: 'app-vehicules-service',
  imports: [
    RouterLink,
    RouterOutlet,
    CarteVehiculeComponent,
    ConfirmationComponent,
    EtatChargementComponent,
  ],
  templateUrl: './vehicules-service.component.html',
  styleUrl: './vehicules-service.component.css',
  providers: [{ provide: Flotte, useExisting: VehiculesServiceComponent }],
})
export class VehiculesServiceComponent implements Flotte {
  private readonly vehiculeApi = inject(VehiculeApiService);
  private readonly notification = inject(NotificationService);

  protected readonly flotte = rxResource({ stream: () => this.vehiculeApi.flotteService() });

  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly liste = computed(() => (this.flotte.hasValue() ? this.flotte.value() : []));
  protected readonly erreur = computed(() => this.flotte.error()?.message ?? null);

  protected readonly filtre = signal<Filtre>('TOUS');
  protected readonly recherche = signal('');

  protected readonly filtres = computed(() =>
    [{ valeur: 'TOUS' as Filtre, libelle: 'Tous' }, ...options(LIBELLES_STATUT_VEHICULE)].map(
      (f) => ({
        ...f,
        nombre: this.liste().filter((v) => f.valeur === 'TOUS' || v.statutVehicule === f.valeur)
          .length,
      }),
    ),
  );

  protected readonly visibles = computed(() => {
    const filtre = this.filtre();
    const texte = this.recherche().trim().toLowerCase();
    return this.liste()
      .filter((v) => filtre === 'TOUS' || v.statutVehicule === filtre)
      .filter(
        (v) =>
          !texte || `${v.immatriculation} ${v.marque} ${v.modele}`.toLowerCase().includes(texte),
      )
      .map((v) => ({
        vehicule: v,
        reservations: libelleReservations(v.nombreReservationsActives),
      }));
  });

  protected readonly resume = computed(() => {
    const total = this.liste().length;
    const enService = this.liste().filter((v) => v.statutVehicule === 'EN_SERVICE').length;
    return `${total} ${total > 1 ? 'véhicules' : 'véhicule'} · ${enService} en service`;
  });

  /** Véhicule dont la suppression attend confirmation. */
  protected readonly aSupprimer = signal<VehiculeFlotte | null>(null);
  protected readonly titreSuppression = computed(() => {
    const v = this.aSupprimer();
    return v ? `Supprimer la ${v.marque} ${v.modele} ?` : '';
  });
  protected readonly suppressionEnCours = signal(false);
  protected readonly erreurSuppression = signal<string | null>(null);

  vehicule(id: number): Vehicule | undefined {
    return this.liste().find((v) => v.id === id);
  }

  enregistre(vehicule: Vehicule): void {
    const avant = this.liste().find((v) => v.id === vehicule.id);
    // Sorti du service avec des réservations : le back les a annulées, on relit les compteurs.
    if (avant && avant.nombreReservationsActives > 0 && vehicule.statutVehicule !== 'EN_SERVICE') {
      this.flotte.reload();
      return;
    }
    const aJour: VehiculeFlotte = {
      ...vehicule,
      nombreReservationsActives: avant?.nombreReservationsActives ?? 0,
    };
    this.flotte.update((liste = []) =>
      avant ? liste.map((v) => (v.id === vehicule.id ? aJour : v)) : [...liste, aJour],
    );
  }

  reservationAnnulee(vehiculeId: number): void {
    this.flotte.update((liste = []) =>
      liste.map((v) =>
        v.id === vehiculeId
          ? { ...v, nombreReservationsActives: Math.max(0, v.nombreReservationsActives - 1) }
          : v,
      ),
    );
  }

  protected rechercher(texte: string): void {
    this.recherche.set(texte);
  }

  protected demanderSuppression(vehicule: Vehicule): void {
    this.erreurSuppression.set(null);
    this.aSupprimer.set(this.liste().find((v) => v.id === vehicule.id) ?? null);
  }

  protected annulerSuppression(): void {
    this.aSupprimer.set(null);
  }

  protected confirmerSuppression(): void {
    const vehicule = this.aSupprimer();
    if (!vehicule) {
      return;
    }
    this.suppressionEnCours.set(true);
    this.erreurSuppression.set(null);
    this.vehiculeApi
      .supprimer(vehicule.id)
      .pipe(finalize(() => this.suppressionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.aSupprimer.set(null);
          this.notification.succes('Véhicule de service supprimé.');
          this.flotte.update((liste = []) => liste.filter((v) => v.id !== vehicule.id));
        },
        error: (err: ApiError) => {
          if (err.status === 404 || err.status === 409) {
            this.erreurSuppression.set(err.message);
          }
        },
      });
  }
}
