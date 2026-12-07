import { Component, inject, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { CriteresRechercheCovoiturage } from '../../../core/api/covoiturage-api.service';

/** Longueur maximale d'une ville côté back (AdresseInput.ville). */
const VILLE_MAX = 100;

/** Formulaire de recherche rapide de covoiturage (départ, arrivée, jour), tous champs facultatifs. */
@Component({
  selector: 'app-recherche-rapide',
  imports: [ReactiveFormsModule],
  templateUrl: './recherche-rapide.component.html',
  styleUrl: './recherche-rapide.component.css',
})
export class RechercheRapideComponent {
  readonly rechercher = output<CriteresRechercheCovoiturage>();

  protected readonly villeMax = VILLE_MAX;
  protected readonly formulaire = inject(NonNullableFormBuilder).group({
    villeDepart: [''],
    villeArrivee: [''],
    date: [''],
  });

  protected valider(): void {
    const { villeDepart, villeArrivee, date } = this.formulaire.getRawValue();
    this.rechercher.emit({
      villeDepart: villeDepart.trim() || undefined,
      villeArrivee: villeArrivee.trim() || undefined,
      date: date || undefined,
    });
  }
}
