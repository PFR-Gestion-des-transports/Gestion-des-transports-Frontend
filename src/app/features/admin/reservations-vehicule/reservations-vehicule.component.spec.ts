import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ReservationVehiculeApiService } from '../../../core/api/reservation-vehicule-api.service';
import { ReservationVehicule, StatutReservation, Vehicule } from '../../../core/models/api.models';
import { Flotte } from '../flotte';
import { ReservationsVehiculeComponent } from './reservations-vehicule.component';

const clio: Vehicule = {
  id: 100,
  immatriculation: 'FD-219-AB',
  marque: 'Renault',
  modele: 'Clio',
  urlPhoto: '',
  co2Km: 110,
  nombreDePlace: 5,
  categorie: 'COMPACTES',
  motorisation: 'ESSENCE',
  estVehiculeService: true,
  statutVehicule: 'EN_SERVICE',
  utilisateurId: 99,
};

function reservation(id: number, prenom: string, statut: StatutReservation): ReservationVehicule {
  return {
    id,
    dateHeureDebut: '2026-12-15T08:00:00',
    dateHeureFin: '2026-12-16T18:00:00',
    statutReservation: statut,
    utilisateur: { id, prenom, nom: 'Roux' },
    vehicule: clio,
  };
}

const aVenir = reservation(1, 'Julien', 'PAS_COMMENCEE');
const enCours = reservation(2, 'Léa', 'COMMENCEE');
const terminee = reservation(3, 'Karim', 'TERMINEE');

describe('ReservationsVehiculeComponent', () => {
  const api = {
    listerActivesParVehicule: vi.fn(() => of([aVenir, enCours])),
    historiqueParVehicule: vi.fn(() => of([aVenir, enCours, terminee])),
    annuler: vi.fn(() => of(undefined)),
  };
  const flotte = { vehicule: vi.fn(() => clio), enregistre: vi.fn(), reservationAnnulee: vi.fn() };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.clearAllMocks();
  });

  async function creer() {
    TestBed.configureTestingModule({
      imports: [ReservationsVehiculeComponent],
      providers: [
        provideRouter([]),
        { provide: ReservationVehiculeApiService, useValue: api },
        { provide: Flotte, useValue: flotte },
      ],
    });
    const fixture = TestBed.createComponent(ReservationsVehiculeComponent);
    fixture.componentRef.setInput('id', '100');
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('liste les réservations actives, annulables seulement si elles ne sont pas commencées', async () => {
    const { element } = await creer();
    expect(element.querySelector('h2')?.textContent).toBe(
      'Réservations · Renault Clio (FD-219-AB)',
    );
    const lignes = element.querySelectorAll('.reservations li');
    expect(lignes.length).toBe(2);
    expect(lignes[0].textContent).toContain('À venir');
    expect(lignes[0].querySelector('button')?.textContent).toContain('Annuler');
    expect(lignes[1].textContent).toContain('En cours');
    expect(lignes[1].querySelector('button')).toBeNull();
  });

  it("bascule sur l'historique complet", async () => {
    const { fixture, element } = await creer();
    Array.from(element.querySelectorAll<HTMLButtonElement>('.filtres button'))
      .find((b) => b.textContent?.includes('Historique'))
      ?.click();
    await fixture.whenStable();
    expect(api.historiqueParVehicule).toHaveBeenCalledWith(100);
    expect(element.querySelectorAll('.reservations li').length).toBe(3);
    expect(element.textContent).toContain('Terminée');
  });

  it('annule une réservation après confirmation et prévient la flotte', async () => {
    const { fixture, element } = await creer();
    element.querySelector<HTMLButtonElement>('.reservations li button')?.click();
    await fixture.whenStable();
    expect(element.textContent).toContain('Annuler la réservation de Julien Roux ?');
    element.querySelector<HTMLButtonElement>('app-confirmation button.danger')?.click();
    await fixture.whenStable();
    expect(api.annuler).toHaveBeenCalledWith(1);
    expect(flotte.reservationAnnulee).toHaveBeenCalledWith(100);
    expect(element.querySelectorAll('.reservations li').length).toBe(1);
  });
});
