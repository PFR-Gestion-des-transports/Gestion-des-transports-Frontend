import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { CovoiturageApiService } from '../../core/api/covoiturage-api.service';
import { ReservationCovoiturageApiService } from '../../core/api/reservation-covoiturage-api.service';
import { ReservationVehiculeApiService } from '../../core/api/reservation-vehicule-api.service';
import { UtilisateurApiService } from '../../core/api/utilisateur-api.service';
import { VehiculeApiService } from '../../core/api/vehicule-api.service';
import { ApiError } from '../../core/http/api-error';
import { Covoiturage, Vehicule } from '../../core/models/api.models';
import { AccueilComponent } from './accueil.component';

const annonce: Covoiturage = {
  id: 30,
  nbrPlaceInitial: 3,
  nbrPlaceRestante: 1,
  dateHeureDebut: '2026-12-09T17:45:00',
  dureeMinutes: 45,
  adresseDepart: { id: 1, ville: 'Montpellier', rue: 'rue A', numeroRue: '1' },
  adresseArrivee: { id: 2, ville: 'Sète', rue: 'rue B', numeroRue: '2' },
  statut: 'PAS_COMMENCER',
  vehiculeId: 5,
  conducteur: { id: 1, prenom: 'Camille', nom: 'Martin' },
};

const vehicule: Vehicule = {
  id: 7,
  immatriculation: 'GK-730-PM',
  marque: 'Peugeot',
  modele: '308 SW',
  urlPhoto: '',
  co2Km: 110,
  nombreDePlace: 5,
  categorie: 'COMPACTES',
  motorisation: 'HYBRIDE',
  estVehiculeService: true,
  statutVehicule: 'EN_SERVICE',
  utilisateurId: 99,
};

async function creer(vehicules: Observable<Vehicule[]>) {
  TestBed.configureTestingModule({
    imports: [AccueilComponent],
    providers: [
      provideRouter([]),
      { provide: UtilisateurApiService, useValue: { moi: () => of({ prenom: 'Camille' }) } },
      { provide: CovoiturageApiService, useValue: { mesAnnonces: () => of([annonce]) } },
      { provide: ReservationCovoiturageApiService, useValue: { mesReservations: () => of([]) } },
      { provide: ReservationVehiculeApiService, useValue: { mesReservations: () => of([]) } },
      { provide: VehiculeApiService, useValue: { listerVehiculesService: () => vehicules } },
    ],
  });
  const fixture = TestBed.createComponent(AccueilComponent);
  await fixture.whenStable();
  return fixture;
}

describe('AccueilComponent', () => {
  it("salue l'utilisateur et affiche ses trajets et les véhicules libres", async () => {
    const fixture = await creer(of([vehicule]));
    const texte: string = fixture.nativeElement.textContent;

    expect(texte).toContain('Bonjour Camille');
    expect(texte).toContain('Sète');
    expect(texte).toContain('Vous conduisez · 1 place restante');
    expect(texte).toContain('Peugeot 308 SW');
  });

  it("affiche l'état vide des véhicules", async () => {
    const fixture = await creer(of([]));
    expect(fixture.nativeElement.textContent).toContain(
      "Aucun véhicule de service libre aujourd'hui.",
    );
  });

  it("affiche l'erreur de chargement des véhicules sans bloquer les trajets", async () => {
    const fixture = await creer(throwError(() => new ApiError(500, 'Erreur interne du serveur.')));
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Erreur interne du serveur.',
    );
    expect(element.textContent).toContain('Sète');
  });

  it('lance la recherche de covoiturages avec les critères saisis', async () => {
    const fixture = await creer(of([]));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const element: HTMLElement = fixture.nativeElement;
    const arrivee = element.querySelector<HTMLInputElement>(
      'input[formControlName="villeArrivee"]',
    );
    if (!arrivee) {
      throw new Error('Champ « Arrivée » introuvable');
    }
    arrivee.value = ' Nîmes ';
    arrivee.dispatchEvent(new Event('input'));

    element.querySelector('app-recherche-rapide form')?.dispatchEvent(new Event('submit'));

    expect(navigate).toHaveBeenCalledWith(['/covoiturages'], {
      queryParams: { villeDepart: undefined, villeArrivee: 'Nîmes', date: undefined },
    });
  });
});
