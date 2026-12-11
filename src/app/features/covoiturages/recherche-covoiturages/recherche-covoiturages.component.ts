import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import {
  CovoiturageApiService,
  CriteresRechercheCovoiturage,
} from '../../../core/api/covoiturage-api.service';
import { ApiError } from '../../../core/http/api-error';
import { Covoiturage } from '../../../core/models/api.models';
import { depuisIsoLocal } from '../../../core/utils/date-iso';
import { LIBELLES_STATUT_COVOITURAGE } from '../../../shared/libelles/libelles';

type EtatRecherche =
  | { statut: 'chargement' }
  | { statut: 'succes'; covoiturages: Covoiturage[] }
  | { statut: 'erreur'; message: string };

@Component({
  selector: 'app-recherche-covoiturages',
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './recherche-covoiturages.component.html',
  styleUrl: './recherche-covoiturages.component.css',
})
export class RechercheCovoituragesComponent {
  private readonly api = inject(CovoiturageApiService);
  private readonly recherches = new Subject<CriteresRechercheCovoiturage>();

  protected readonly longueurVilleMax = 100;
  protected readonly libellesStatut = LIBELLES_STATUT_COVOITURAGE;
  // Critères reçus dans l'URL, notamment depuis la recherche rapide de l'accueil.
  private readonly criteresUrl = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly form = inject(NonNullableFormBuilder).group({
    villeDepart: [
      this.criteresUrl.get('villeDepart') ?? '',
      Validators.maxLength(this.longueurVilleMax),
    ],
    villeArrivee: [
      this.criteresUrl.get('villeArrivee') ?? '',
      Validators.maxLength(this.longueurVilleMax),
    ],
    date: [this.criteresUrl.get('date') ?? ''],
  });
  protected readonly etat = toSignal(
    this.recherches.pipe(
      startWith(this.form.getRawValue()),
      switchMap((criteres) =>
        this.api.rechercher(criteres).pipe(
          map((covoiturages): EtatRecherche => ({ statut: 'succes', covoiturages })),
          catchError((erreur: unknown) =>
            of<EtatRecherche>({
              statut: 'erreur',
              message:
                erreur instanceof ApiError && [400, 404, 409].includes(erreur.status)
                  ? erreur.message
                  : 'La recherche n’a pas abouti. Vous pouvez réessayer.',
            }),
          ),
          startWith<EtatRecherche>({ statut: 'chargement' }),
        ),
      ),
    ),
    { requireSync: true },
  );
  protected readonly chargement = computed(() => this.etat().statut === 'chargement');
  protected readonly resultats = computed(() => {
    const etat = this.etat();
    return etat.statut === 'succes'
      ? etat.covoiturages.map((covoiturage) => ({
          ...covoiturage,
          depart: depuisIsoLocal(covoiturage.dateHeureDebut),
        }))
      : [];
  });

  protected rechercher(): void {
    if (this.chargement()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.recherches.next(this.form.getRawValue());
  }
}
