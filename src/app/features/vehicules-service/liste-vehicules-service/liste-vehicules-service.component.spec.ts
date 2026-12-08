import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ReservationVehicule, Vehicule } from '../../../core/models/api.models';
import { versIsoLocal } from '../../../core/utils/date-iso';
import { ListeVehiculesServiceComponent } from './liste-vehicules-service.component';

function vehicule(
  id: number,
  marque: string,
  modele: string,
  modif: Partial<Vehicule> = {},
): Vehicule {
  return {
    id,
    immatriculation: `AA-${id}-BB`,
    marque,
    modele,
    urlPhoto: '',
    co2Km: 92,
    nombreDePlace: 5,
    categorie: 'CITADINES_POLYVALENTES',
    motorisation: 'HYBRIDE',
    estVehiculeService: true,
    statutVehicule: 'EN_SERVICE',
    utilisateurId: 99,
    ...modif,
  };
}

const yaris = vehicule(14, 'Toyota', 'Yaris');
const megane = vehicule(11, 'Renault', 'Mégane', { motorisation: 'ELECTRIQUE', co2Km: 0 });
const octavia = vehicule(17, 'Škoda', 'Octavia', { motorisation: 'ESSENCE' });
const c4 = vehicule(13, 'Citroën', 'ë-C4', { motorisation: 'ELECTRIQUE', co2Km: 0 });

describe('ListeVehiculesServiceComponent', () => {
  async function creer(
    donnees: { tous: Vehicule[]; libres: Vehicule[]; miens: Vehicule[] },
    parametres: { debut?: string; fin?: string } = {},
  ) {
    const lister = vi.fn((periode?: { debut: Date; fin: Date }) =>
      of(periode ? donnees.libres : donnees.tous),
    );
    TestBed.configureTestingModule({
      imports: [ListeVehiculesServiceComponent],
      providers: [
        provideRouter([]),
        {
          provide: VehiculeApiService,
          useValue: {
            listerVehiculesService: lister,
            vehiculesServiceReservesParMoi: () => of(donnees.miens),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ListeVehiculesServiceComponent);
    if (parametres.debut) fixture.componentRef.setInput('debut', parametres.debut);
    if (parametres.fin) fixture.componentRef.setInput('fin', parametres.fin);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, lister };
  }

  const texteDe = (element: HTMLElement, selecteur: string) =>
    Array.from(element.querySelectorAll(selecteur)).map((e) => e.textContent?.trim() ?? '');

  it('sépare les véhicules libres de ceux déjà réservés, dont les miens', async () => {
    const { element } = await creer({
      tous: [yaris, megane, octavia, c4],
      libres: [yaris, octavia],
      miens: [c4],
    });
    expect(element.querySelectorAll('app-carte-vehicule').length).toBe(2);
    expect(element.textContent).toContain('2 véhicules libres du');
    expect(texteDe(element, 'a.bouton:not(.secondaire)')).toEqual(['Réserver', 'Réserver']);
    // Les cartes de la liste publique n'ont ni « Modifier » ni « Supprimer ».
    expect(element.querySelector('app-carte-vehicule .supprimer')).toBeNull();

    const pris = element.querySelectorAll('li.pris');
    expect(pris.length).toBe(2);
    expect(pris[0].textContent).toContain('Renault Mégane');
    expect(pris[0].textContent).toContain('Indisponible');
    expect(pris[0].textContent).toContain('Voir le planning');
    expect(pris[1].textContent).toContain('Votre réservation');
    expect(pris[1].querySelector('a')?.getAttribute('href')).toBe('/reservations');
  });

  it('cherche sur la période de l’URL', async () => {
    const { lister } = await creer(
      { tous: [yaris], libres: [yaris], miens: [] },
      { debut: '2030-03-04T09:00', fin: '2030-03-05T18:00' },
    );
    const periode = lister.mock.calls.map((appel) => appel[0]).find((p) => !!p);
    expect(periode && versIsoLocal(periode.debut)).toBe('2030-03-04T09:00:00');
    expect(periode && versIsoLocal(periode.fin)).toBe('2030-03-05T18:00:00');
  });

  it('cherche de demain 8 h à après-demain 8 h sans période dans l’URL', async () => {
    const { lister } = await creer({ tous: [yaris], libres: [yaris], miens: [] });
    const periode = lister.mock.calls.map((appel) => appel[0]).find((p) => !!p);
    const demain = new Date();
    demain.setDate(demain.getDate() + 1);
    demain.setHours(8, 0, 0, 0);
    expect(periode?.debut).toEqual(demain);
  });

  it('filtre les véhicules libres par motorisation', async () => {
    const { fixture, element } = await creer({
      tous: [yaris, megane, octavia],
      libres: [yaris, megane, octavia],
      miens: [],
    });
    expect(texteDe(element, '.filtres button')).toEqual([
      'Toutes · 3',
      'Électrique · 1',
      'Essence · 1',
      'Hybride · 1',
    ]);
    element.querySelectorAll<HTMLButtonElement>('.filtres button')[1].click();
    await fixture.whenStable();
    expect(texteDe(element, 'app-carte-vehicule h3')).toEqual(['Renault Mégane']);
  });

  it('explique l’absence de véhicule libre', async () => {
    const { element } = await creer({ tous: [yaris], libres: [], miens: [] });
    expect(element.textContent).toContain('Aucun véhicule libre sur ces dates');
    expect(element.querySelectorAll('li.pris').length).toBe(1);
  });

  it('passe le véhicule réservé dans « Déjà réservés » sans recharger', async () => {
    const { fixture, element, lister } = await creer({
      tous: [yaris, octavia],
      libres: [yaris, octavia],
      miens: [],
    });
    const appels = lister.mock.calls.length;
    const page = fixture.componentInstance;
    const { debut, fin } = page.periode();
    const reservation: ReservationVehicule = {
      id: 70,
      dateHeureDebut: versIsoLocal(debut),
      dateHeureFin: versIsoLocal(fin),
      statutReservation: 'PAS_COMMENCEE',
      utilisateur: { id: 1, prenom: 'Camille', nom: 'Martin' },
      vehicule: yaris,
    };
    page.reserve(reservation);
    await fixture.whenStable();
    expect(texteDe(element, 'app-carte-vehicule h3')).toEqual(['Škoda Octavia']);
    expect(element.querySelector('li.pris')?.textContent).toContain('Votre réservation');
    expect(lister.mock.calls.length).toBe(appels);
  });
});
