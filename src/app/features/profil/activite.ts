import { forkJoin, map, Observable, of, catchError } from 'rxjs';
import {
  Covoiturage,
  ReservationCovoiturage,
  ReservationVehicule,
  Vehicule,
} from '../../core/models/api.models';
import { estCovoiturageActif, estReservationActive } from '../../core/utils/statuts';

/** Un compteur de « Mon activité » : null si sa source n'a pas pu être chargée. */
export interface CompteurActivite {
  cle: string;
  nombre: number | null;
  libelle: string;
  lien: string;
  /** Teinte de la tuile, une couleur de pastille : '' (vert), 'bleu' ou 'jaune'. */
  teinte: '' | 'bleu' | 'jaune';
}

/** Sources de « Mon activité », chacune chargée par la page. */
export interface SourcesActivite {
  reservationsCovoiturage: Observable<ReservationCovoiturage[]>;
  reservationsVehicule: Observable<ReservationVehicule[]>;
  annonces: Observable<Covoiturage[]>;
  vehicules: Observable<Vehicule[]>;
}

/**
 * Compte les réservations (covoiturage et véhicule de service) et annonces à venir ou en cours,
 * et les véhicules personnels. Une source en échec donne un compteur null sans bloquer les autres
 * (l'intercepteur a déjà signalé l'erreur).
 */
export function chargerActivite(sources: SourcesActivite): Observable<CompteurActivite[]> {
  const ouNull = <T>(source: Observable<T>): Observable<T | null> =>
    source.pipe(catchError(() => of(null)));
  return forkJoin([
    ouNull(sources.reservationsCovoiturage),
    ouNull(sources.reservationsVehicule),
    ouNull(sources.annonces),
    ouNull(sources.vehicules),
  ]).pipe(
    map(([covoiturages, vehiculesService, annonces, vehicules]) =>
      compterActivite(covoiturages, vehiculesService, annonces, vehicules),
    ),
  );
}

export function compterActivite(
  reservationsCovoiturage: ReservationCovoiturage[] | null,
  reservationsVehicule: ReservationVehicule[] | null,
  annonces: Covoiturage[] | null,
  vehicules: Vehicule[] | null,
): CompteurActivite[] {
  const reservations =
    reservationsCovoiturage && reservationsVehicule
      ? reservationsCovoiturage.filter(
          (r) => estReservationActive(r.statut) && estCovoiturageActif(r.covoiturage),
        ).length +
        reservationsVehicule.filter((r) => estReservationActive(r.statutReservation)).length
      : null;
  const nbAnnonces = annonces ? annonces.filter(estCovoiturageActif).length : null;
  return [
    {
      cle: 'reservations',
      nombre: reservations,
      libelle: pluriel(reservations, 'Réservation à venir', 'Réservations à venir'),
      lien: '/reservations',
      teinte: '',
    },
    {
      cle: 'annonces',
      nombre: nbAnnonces,
      libelle: pluriel(
        nbAnnonces,
        'Annonce de covoiturage à venir',
        'Annonces de covoiturage à venir',
      ),
      lien: '/covoiturages/mes-annonces',
      teinte: 'bleu',
    },
    {
      cle: 'vehicules',
      nombre: vehicules ? vehicules.length : null,
      libelle: pluriel(vehicules?.length ?? null, 'Véhicule personnel', 'Véhicules personnels'),
      lien: '/mes-vehicules',
      teinte: 'jaune',
    },
  ];
}

function pluriel(nombre: number | null, singulier: string, plurielTexte: string): string {
  return nombre !== null && nombre > 1 ? plurielTexte : singulier;
}
