import { Component, computed, input, output, signal } from '@angular/core';
import { DUREE_MAX_MINUTES } from '../../../../core/utils/covoiturage';
import { libelleMinutes } from '../../../../core/utils/duree';

/** Durées les plus courantes, proposées en un clic ; « Autre » ouvre la saisie en heures et minutes. */
const DUREES_PROPOSEES = [30, 45, 60, 90, 120];

/** Choix de la durée estimée d'un trajet, en minutes. N'a pas d'état métier : il émet la durée. */
@Component({
  selector: 'app-choix-duree',
  templateUrl: './choix-duree.component.html',
  styleUrl: './choix-duree.component.css',
})
export class ChoixDureeComponent {
  /** Durée actuelle, en minutes. */
  readonly minutes = input.required<number>();
  readonly choisir = output<number>();

  protected readonly options = DUREES_PROPOSEES.map((m) => ({
    minutes: m,
    libelle: libelleMinutes(m),
  }));
  protected readonly heuresMax = DUREE_MAX_MINUTES / 60;
  private readonly autreDemande = signal(false);
  /** Saisie libre ouverte à la demande, ou d'office si la durée ne fait pas partie des raccourcis. */
  protected readonly autre = computed(
    () => this.autreDemande() || !DUREES_PROPOSEES.includes(this.minutes()),
  );
  protected readonly heures = computed(() => Math.floor(this.minutes() / 60));
  protected readonly reste = computed(() => this.minutes() % 60);

  protected choisirRaccourci(minutes: number): void {
    this.autreDemande.set(false);
    this.choisir.emit(minutes);
  }

  protected ouvrirAutre(): void {
    this.autreDemande.set(true);
  }

  /** Champs vides ou invalides comptent pour 0 : la validation du formulaire signale une durée nulle. */
  protected saisir(heures: number, minutes: number): void {
    const valeur = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0);
    this.choisir.emit(valeur(heures) * 60 + valeur(minutes));
  }
}
