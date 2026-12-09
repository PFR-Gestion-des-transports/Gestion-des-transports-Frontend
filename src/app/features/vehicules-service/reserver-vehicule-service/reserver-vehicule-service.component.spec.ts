import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ReservationVehiculeApiService } from '../../../core/api/reservation-vehicule-api.service';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { ReservationVehicule, Vehicule } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { versIsoLocal } from '../../../core/utils/date-iso';
import { Periode, VehiculesDisponibles } from '../vehicules-disponibles';
import { ReserverVehiculeServiceComponent } from './reserver-vehicule-service.component';

const yaris: Vehicule = {
  id: 14,
  immatriculation: 'GB-118-LT',
  marque: 'Toyota',
  modele: 'Yaris',
  urlPhoto: '',
  co2Km: 92,
  nombreDePlace: 5,
  categorie: 'CITADINES_POLYVALENTES',
  motorisation: 'HYBRIDE',
  estVehiculeService: true,
  statutVehicule: 'EN_SERVICE',
  utilisateurId: 99,
};

function dansJours(jours: number, heure: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + jours);
  date.setHours(heure, 0, 0, 0);
  return date;
}

const periode: Periode = { debut: dansJours(3, 8), fin: dansJours(4, 18) };

function reservation(id: number, debut: Date, fin: Date): ReservationVehicule {
  return {
    id,
    dateHeureDebut: versIsoLocal(debut),
    dateHeureFin: versIsoLocal(fin),
    statutReservation: 'PAS_COMMENCEE',
    utilisateur: { id: 5, prenom: 'Julie', nom: 'Petit' },
    vehicule: yaris,
  };
}

describe('ReserverVehiculeServiceComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
  });

  async function creer(
    planning: ReservationVehicule[],
    reserver = vi.fn(() => of(reservation(80, periode.debut, periode.fin))),
  ) {
    const page = { periode: () => periode, vehicule: () => yaris, reserve: vi.fn() };
    const succes = vi.fn();
    TestBed.configureTestingModule({
      imports: [ReserverVehiculeServiceComponent],
      providers: [
        provideRouter([]),
        { provide: VehiculesDisponibles, useValue: page },
        { provide: VehiculeApiService, useValue: { recuperer: () => of(yaris) } },
        {
          provide: ReservationVehiculeApiService,
          useValue: { listerActivesParVehicule: () => of(planning), reserver },
        },
        { provide: NotificationService, useValue: { succes } },
      ],
    });
    const fixture = TestBed.createComponent(ReserverVehiculeServiceComponent);
    fixture.componentRef.setInput('id', '14');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const confirmer = () => element.querySelector<HTMLButtonElement>('button[type="submit"]');
    return { fixture, element, page, reserver, succes, confirmer };
  }

  it('part de la période recherchée et réserve le véhicule', async () => {
    const { fixture, element, page, reserver, succes, confirmer } = await creer([]);
    expect(element.querySelector('h2')?.textContent).toBe('Réserver la Toyota Yaris');
    expect(element.textContent).toContain('Durée : 1 jour et 10 h');
    expect(element.textContent).toContain('le véhicule est libre');

    confirmer()?.click();
    await fixture.whenStable();
    expect(reserver).toHaveBeenCalledWith({
      vehiculeId: 14,
      dateHeureDebut: versIsoLocal(periode.debut),
      dateHeureFin: versIsoLocal(periode.fin),
    });
    expect(page.reserve).toHaveBeenCalled();
    expect(succes.mock.calls[0][0]).toContain('Toyota Yaris réservée du');
  });

  it('bloque l’envoi quand le planning chevauche les dates choisies', async () => {
    const { element, reserver, confirmer } = await creer([
      reservation(60, dansJours(4, 9), dansJours(5, 17)),
      reservation(61, dansJours(9, 9), dansJours(10, 17)),
    ]);
    expect(element.querySelector('[role="alert"].alerte')?.textContent).toContain(
      'Déjà réservé par Julie Petit du',
    );
    const lignes = element.querySelectorAll('app-planning-vehicule li');
    expect(lignes[0].classList).toContain('conflit');
    expect(lignes[0].textContent).toContain('Chevauche vos dates');
    expect(lignes[1].classList).not.toContain('conflit');
    expect(confirmer()?.disabled).toBe(true);
    expect(reserver).not.toHaveBeenCalled();
  });

  it('affiche le refus du back près du formulaire', async () => {
    const message =
      'Un véhicule de service est déjà réservé à ce nom sur ces dates (Renault Mégane) : une seule réservation à la fois';
    const { fixture, element, page, confirmer } = await creer(
      [],
      vi.fn(() => throwError(() => new ApiError(409, message))),
    );
    confirmer()?.click();
    await fixture.whenStable();
    expect(element.querySelector('[role="alert"].alerte')?.textContent).toContain(message);
    expect(page.reserve).not.toHaveBeenCalled();
  });
});
