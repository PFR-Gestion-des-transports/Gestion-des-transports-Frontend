import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { forkJoin } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { Motorisation, ReservationVehicule, Vehicule } from '../../../core/models/api.models';
import {
  depuisChampDateHeure,
  depuisIsoLocal,
  versChampDateHeure,
  versIsoLocal,
} from '../../../core/utils/date-iso';
import { CarteVehiculeComponent } from '../../../shared/components/carte-vehicule/carte-vehicule.component';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { LIBELLES_MOTORISATION, options } from '../../../shared/libelles/libelles';
import { RecherchePeriodeComponent } from '../recherche-periode/recherche-periode.component';
import {
  chevauche,
  Periode,
  periodeParDefaut,
  VehiculesDisponibles,
} from '../vehicules-disponibles';

type Filtre = Motorisation | 'TOUS';

/** Ce que la page sait des véhicules de service pour la période recherchée. */
interface Disponibilites {
  /** Tous les véhicules de service en service. */
  tous: Vehicule[];
  /** Ceux qui n'ont aucune réservation active sur la période. */
  libres: Vehicule[];
  /** Ceux que j'ai réservés sur la période. */
  miens: Vehicule[];
}

/** Valeur d'un paramètre `?debut=` / `?fin=` (format d'un champ datetime-local), ou null. */
function lireParametre(valeur: string | undefined): Date | null {
  if (!valeur) {
    return null;
  }
  const date = depuisIsoLocal(depuisChampDateHeure(valeur));
  return Number.isFinite(date.getTime()) ? date : null;
}

/**
 * Page « Véhicules de service » : pour la période de l'URL (demain 8 h → après-demain 8 h par
 * défaut), les véhicules libres à réserver, puis ceux déjà pris, dont les miens. La réservation
 * s'ouvre en modale (route enfant `:id/reserver`) ; la liste est ensuite mise à jour sans être
 * rechargée.
 */
@Component({
  selector: 'app-liste-vehicules-service',
  imports: [
    DatePipe,
    RouterLink,
    RouterOutlet,
    CarteVehiculeComponent,
    EtatChargementComponent,
    RecherchePeriodeComponent,
  ],
  templateUrl: './liste-vehicules-service.component.html',
  styleUrl: './liste-vehicules-service.component.css',
  providers: [{ provide: VehiculesDisponibles, useExisting: ListeVehiculesServiceComponent }],
})
export class ListeVehiculesServiceComponent implements VehiculesDisponibles {
  private readonly vehiculeApi = inject(VehiculeApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Paramètres de requête `?debut=2026-12-09T08:00&fin=2026-12-10T08:00`. */
  readonly debut = input<string>();
  readonly fin = input<string>();

  readonly periode = computed<Periode>(() => {
    const debut = lireParametre(this.debut());
    const fin = lireParametre(this.fin());
    return debut && fin && fin > debut ? { debut, fin } : periodeParDefaut();
  });
  protected readonly formatDate = 'EEE d MMM, HH:mm';

  protected readonly disponibilites = rxResource({
    params: () => this.periode(),
    stream: ({ params: periode }) =>
      forkJoin({
        tous: this.vehiculeApi.listerVehiculesService(),
        libres: this.vehiculeApi.listerVehiculesService(periode),
        miens: this.vehiculeApi.vehiculesServiceReservesParMoi(periode.debut, periode.fin),
      }),
  });
  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  private readonly donnees = computed<Disponibilites>(() =>
    this.disponibilites.hasValue()
      ? this.disponibilites.value()
      : { tous: [], libres: [], miens: [] },
  );
  protected readonly erreur = computed(() => this.disponibilites.error()?.message ?? null);

  protected readonly filtre = signal<Filtre>('TOUS');
  protected readonly recherche = signal('');
  protected readonly filtres = computed(() =>
    [{ valeur: 'TOUS' as Filtre, libelle: 'Toutes' }, ...options(LIBELLES_MOTORISATION)].map(
      (f) => ({
        ...f,
        nombre: this.donnees().libres.filter(
          (v) => f.valeur === 'TOUS' || v.motorisation === f.valeur,
        ).length,
      }),
    ),
  );
  protected readonly filtresActifs = computed(
    () => this.filtre() !== 'TOUS' || this.recherche().trim() !== '',
  );

  protected readonly flotteVide = computed(() => this.donnees().tous.length === 0);

  protected readonly libres = computed(() => this.donnees().libres.filter((v) => this.visible(v)));
  protected readonly pris = computed(() => {
    const { tous, libres, miens } = this.donnees();
    return tous
      .filter((v) => !libres.some((l) => l.id === v.id))
      .filter((v) => this.visible(v))
      .map((vehicule) => ({ vehicule, estAMoi: miens.some((m) => m.id === vehicule.id) }));
  });

  protected readonly resume = computed(() => {
    const nombre = this.donnees().libres.length;
    return `${nombre} ${nombre > 1 ? 'véhicules libres' : 'véhicule libre'}`;
  });

  vehicule(id: number): Vehicule | undefined {
    return this.donnees().tous.find((v) => v.id === id);
  }

  reserve(reservation: ReservationVehicule): void {
    const periodeReservee = {
      debut: depuisIsoLocal(reservation.dateHeureDebut),
      fin: depuisIsoLocal(reservation.dateHeureFin),
    };
    if (!chevauche(periodeReservee, this.periode())) {
      return;
    }
    const vehicule = reservation.vehicule;
    this.disponibilites.update((d) =>
      d
        ? {
            ...d,
            libres: d.libres.filter((v) => v.id !== vehicule.id),
            miens: d.miens.some((v) => v.id === vehicule.id) ? d.miens : [...d.miens, vehicule],
          }
        : d,
    );
  }

  protected rechercher(periode: Periode): void {
    void this.router.navigate(['.'], {
      relativeTo: this.route,
      queryParams: {
        debut: versChampDateHeure(versIsoLocal(periode.debut)),
        fin: versChampDateHeure(versIsoLocal(periode.fin)),
      },
    });
  }

  protected effacerFiltres(): void {
    this.filtre.set('TOUS');
    this.recherche.set('');
  }

  private visible(v: Vehicule): boolean {
    const filtre = this.filtre();
    const texte = this.recherche().trim().toLowerCase();
    return (
      (filtre === 'TOUS' || v.motorisation === filtre) &&
      (!texte || `${v.marque} ${v.modele} ${v.immatriculation}`.toLowerCase().includes(texte))
    );
  }
}
