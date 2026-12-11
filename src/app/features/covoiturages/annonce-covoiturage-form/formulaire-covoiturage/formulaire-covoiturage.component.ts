import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';
import {
  Covoiturage,
  CreerCovoiturageRequest,
  ReservationVehicule,
  Vehicule,
} from '../../../../core/models/api.models';
import { groupeAdresse } from '../../../../core/utils/adresse';
import {
  DELAI_MODIFICATION_HEURES,
  departApres,
  DUREE_MAX_MINUTES,
  DUREE_MIN_MINUTES,
  finEstimee,
  limiteModification,
  reservationCouvre,
} from '../../../../core/utils/covoiturage';
import {
  depuisChampDateHeure,
  depuisIsoLocal,
  versChampDateHeure,
  versIsoLocal,
} from '../../../../core/utils/date-iso';
import { ChampsAdresseComponent } from '../../../../shared/components/champs-adresse/champs-adresse.component';
import { ChoixDureeComponent } from '../choix-duree/choix-duree.component';
import { ChoixVehiculeComponent, OptionVehicule } from '../choix-vehicule/choix-vehicule.component';
import { RecapCovoiturageComponent } from '../recap-covoiturage/recap-covoiturage.component';

const DUREE_PAR_DEFAUT = 45;
/** Une réservation de véhicule de service dure au moins un jour : la recherche proposée aussi. */
const DUREE_RECHERCHE_SERVICE_MS = 86_400_000;

/**
 * Formulaire unique d'une annonce de covoiturage, en création comme en modification. Il ne fait
 * aucun appel : la page lui fournit mes véhicules et mes réservations de véhicules de service,
 * envoie la requête émise par `valider` et lui repasse `enCours` et l'`erreur` du back.
 */
@Component({
  selector: 'app-formulaire-covoiturage',
  imports: [
    ReactiveFormsModule,
    ChampsAdresseComponent,
    ChoixDureeComponent,
    ChoixVehiculeComponent,
    RecapCovoiturageComponent,
  ],
  templateUrl: './formulaire-covoiturage.component.html',
  styleUrl: './formulaire-covoiturage.component.css',
})
export class FormulaireCovoiturageComponent implements OnInit {
  /** Annonce à modifier, recopiée dans le formulaire à l'ouverture ; null en création. */
  readonly covoiturage = input<Covoiturage | null>(null);
  /** Mes véhicules personnels en service. */
  readonly vehiculesPerso = input.required<Vehicule[]>();
  /** Mes réservations de véhicules de service, filtrées ici sur le créneau du trajet. */
  readonly reservationsService = input.required<ReservationVehicule[]>();
  readonly libelleValider = input.required<string>();
  readonly enCours = input(false);
  /** Message d'erreur du back (400, 404, 409), affiché près du bouton d'envoi. */
  readonly erreur = input<string | null>(null);

  readonly valider = output<CreerCovoiturageRequest>();
  readonly annuler = output<void>();

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    adresseDepart: groupeAdresse(this.fb),
    adresseArrivee: groupeAdresse(this.fb),
    dateHeureDebut: ['', Validators.required],
    dureeMinutes: [
      DUREE_PAR_DEFAUT,
      [Validators.required, Validators.min(DUREE_MIN_MINUTES), Validators.max(DUREE_MAX_MINUTES)],
    ],
    vehiculeId: [null as number | null, Validators.required],
    nbrPlaceInitial: [1, [Validators.required, Validators.min(1)]],
  });
  protected readonly valeur = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly debut = computed(() => {
    const champ = this.valeur().dateHeureDebut;
    const date = champ ? depuisIsoLocal(depuisChampDateHeure(champ)) : null;
    return date && Number.isFinite(date.getTime()) ? date : null;
  });
  protected readonly fin = computed(() => {
    const debut = this.debut();
    return debut ? finEstimee(debut, this.valeur().dureeMinutes) : null;
  });
  protected readonly limiteModification = computed(() => {
    const debut = this.debut();
    return debut ? limiteModification(debut) : null;
  });

  /** Mes voitures, puis les véhicules de service réservés sur tout le trajet (un par véhicule). */
  protected readonly options = computed<OptionVehicule[]>(() => {
    const perso = this.vehiculesPerso().map((vehicule) => ({ vehicule, reservation: null }));
    const debut = this.debut();
    const fin = this.fin();
    if (!debut || !fin) {
      return perso;
    }
    const service = this.reservationsService()
      .filter((r) => reservationCouvre(r, debut, fin))
      .filter((r, i, liste) => liste.findIndex((x) => x.vehicule.id === r.vehicule.id) === i)
      .map((reservation) => ({ vehicule: reservation.vehicule, reservation }));
    return [...perso, ...service];
  });
  protected readonly vehicule = computed(
    () => this.options().find((o) => o.vehicule.id === this.valeur().vehiculeId)?.vehicule ?? null,
  );
  /** Véhicule choisi qui ne convient plus (date ou durée changée) : à choisir de nouveau. */
  protected readonly vehiculeIndisponible = computed(
    () => this.valeur().vehiculeId !== null && this.vehicule() === null,
  );
  /** Le conducteur occupe une place. */
  protected readonly placesMax = computed(() => (this.vehicule()?.nombreDePlace ?? 2) - 1);
  /** Places déjà prises (réservations et places retirées hors application), en modification. */
  protected readonly placesPrises = computed(() => {
    const c = this.covoiturage();
    return c ? c.nbrPlaceInitial - c.nbrPlaceRestante : 0;
  });
  protected readonly periodeRecherche = computed(() => {
    const debut = this.debut();
    return debut
      ? {
          debut: versChampDateHeure(versIsoLocal(debut)),
          fin: versChampDateHeure(
            versIsoLocal(new Date(debut.getTime() + DUREE_RECHERCHE_SERVICE_MS)),
          ),
        }
      : null;
  });
  protected readonly delaiDepart = computed(() =>
    this.covoiturage() ? DELAI_MODIFICATION_HEURES : 0,
  );

  ngOnInit(): void {
    this.form.controls.dateHeureDebut.addValidators(departApres(this.delaiDepart()));
    const c = this.covoiturage();
    if (c) {
      const adresse = ({ numeroRue, rue, ville }: Covoiturage['adresseDepart']) => ({
        numeroRue,
        rue,
        ville,
      });
      this.form.setValue({
        adresseDepart: adresse(c.adresseDepart),
        adresseArrivee: adresse(c.adresseArrivee),
        dateHeureDebut: versChampDateHeure(c.dateHeureDebut),
        dureeMinutes: c.dureeMinutes,
        vehiculeId: c.vehiculeId,
        nbrPlaceInitial: c.nbrPlaceInitial,
      });
    }
  }

  protected inverser(): void {
    const { adresseDepart, adresseArrivee } = this.form.getRawValue();
    this.form.patchValue({ adresseDepart: adresseArrivee, adresseArrivee: adresseDepart });
  }

  protected choisirDuree(minutes: number): void {
    this.form.controls.dureeMinutes.setValue(minutes);
    this.form.controls.dureeMinutes.markAsTouched();
  }

  protected choisirVehicule(id: number): void {
    this.form.controls.vehiculeId.setValue(id);
    this.changerPlaces(0);
  }

  /** Ajoute `ecart` places, dans les bornes du véhicule choisi. */
  protected changerPlaces(ecart: number): void {
    const places = this.form.controls.nbrPlaceInitial;
    places.setValue(Math.min(this.placesMax(), Math.max(1, places.value + ecart)));
  }

  protected envoyer(): void {
    if (this.form.invalid || this.vehiculeIndisponible()) {
      this.form.markAllAsTouched();
      return;
    }
    const { vehiculeId, dateHeureDebut, ...valeurs } = this.form.getRawValue();
    if (vehiculeId === null) {
      return;
    }
    this.valider.emit({
      ...valeurs,
      vehiculeId,
      dateHeureDebut: depuisChampDateHeure(dateHeureDebut),
    });
  }
}
