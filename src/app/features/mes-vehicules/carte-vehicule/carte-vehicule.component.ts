import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Vehicule } from '../../../core/models/api.models';
import {
  CLASSE_PASTILLE_STATUT_VEHICULE,
  LIBELLES_CATEGORIE,
  LIBELLES_MOTORISATION,
  LIBELLES_STATUT_VEHICULE,
} from '../../../shared/libelles/libelles';

/**
 * Carte d'un véhicule personnel : photo, statut, plaque, caractéristiques et actions
 * (proposer un trajet s'il est en service, modifier, supprimer).
 */
@Component({
  selector: 'app-carte-vehicule',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './carte-vehicule.component.html',
  styleUrl: './carte-vehicule.component.css',
})
export class CarteVehiculeComponent {
  readonly vehicule = input.required<Vehicule>();
  readonly supprimer = output<Vehicule>();

  /** La photo n'a pas pu être chargée : on affiche l'illustration à la place. */
  protected readonly photoEnErreur = signal(false);

  protected readonly nom = computed(() => `${this.vehicule().marque} ${this.vehicule().modele}`);
  protected readonly afficherPhoto = computed(
    () => !!this.vehicule().urlPhoto && !this.photoEnErreur(),
  );
  protected readonly enService = computed(() => this.vehicule().statutVehicule === 'EN_SERVICE');
  protected readonly statut = computed(
    () => LIBELLES_STATUT_VEHICULE[this.vehicule().statutVehicule],
  );
  protected readonly classeStatut = computed(
    () => CLASSE_PASTILLE_STATUT_VEHICULE[this.vehicule().statutVehicule],
  );
  protected readonly categorie = computed(() => LIBELLES_CATEGORIE[this.vehicule().categorie]);
  protected readonly motorisation = computed(
    () => LIBELLES_MOTORISATION[this.vehicule().motorisation],
  );
}
