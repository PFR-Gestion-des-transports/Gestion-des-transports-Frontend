import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localeFr from '@angular/common/locales/fr';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { apiUrl } from '../../../core/http/api-url';
import { errorInterceptor } from '../../../core/http/error.interceptor';
import { Covoiturage, ReservationCovoiturage } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { DetailCovoiturageComponent } from './detail-covoiturage.component';

const trajet: Covoiturage = {
  id: 7,
  nbrPlaceInitial: 3,
  nbrPlaceRestante: 2,
  dateHeureDebut: '2099-12-15T00:30:00',
  dureeMinutes: 60,
  adresseDepart: { id: 1, ville: 'Nantes', rue: 'du Port', numeroRue: '12' },
  adresseArrivee: { id: 2, ville: 'Rennes', rue: 'de la Gare', numeroRue: '3' },
  statut: 'PAS_COMMENCER',
  vehiculeId: 5,
  conducteur: { id: 2, prenom: 'Ada', nom: 'Lovelace' },
};
const reservation: ReservationCovoiturage = {
  id: 42,
  statut: 'PAS_COMMENCEE',
  covoiturage: { ...trajet, nbrPlaceRestante: 0 },
  utilisateur: {
    id: 1,
    prenom: 'Camille',
    nom: 'Martin',
    email: 'camille@example.invalid',
    roles: ['COLLABORATEUR'],
    adresse: trajet.adresseDepart,
  },
};

describe('DetailCovoiturageComponent', () => {
  let fixture: ComponentFixture<DetailCovoiturageComponent>;
  let element: HTMLElement;
  let backend: HttpTestingController;
  const notifierErreur = vi.fn();
  const url = apiUrl('/covoiturages/7');
  const urlReservation = apiUrl('/reservations-covoiturage/create');

  beforeEach(() => {
    registerLocaleData(localeFr);
    notifierErreur.mockReset();
    TestBed.configureTestingModule({
      imports: [DetailCovoiturageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        { provide: AuthService, useValue: { fermerSession: vi.fn() } },
        { provide: NotificationService, useValue: { erreur: notifierErreur } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });
  afterEach(() => backend.verify());

  function creer(id = '7'): void {
    fixture = TestBed.createComponent(DetailCovoiturageComponent);
    fixture.componentRef.setInput('id', id);
    element = fixture.nativeElement;
    fixture.detectChanges();
  }
  async function charger(covoiturage: Covoiturage | null = trajet): Promise<void> {
    backend.expectOne(url).flush(covoiturage);
    await fixture.whenStable();
  }
  function reserver(): void {
    const bouton = element.querySelector<HTMLButtonElement>('button.accent');
    if (!bouton) throw new Error('Bouton de réservation absent');
    bouton.click();
    fixture.detectChanges();
  }

  it('charge le détail par id et affiche les adresses, conducteur, durée et date locale', async () => {
    creer();
    expect(element.textContent).toContain('Chargement…');
    expect(element.querySelector('button.accent')).toBeNull();
    const requete = backend.expectOne(url);
    expect(requete.request.method).toBe('GET');
    requete.flush(trajet);
    await fixture.whenStable();
    expect(element.textContent).toContain('Nantes → Rennes');
    expect(element.textContent).toContain('12 du Port');
    expect(element.textContent).toContain('3 de la Gare');
    expect(element.textContent).toContain('Ada Lovelace');
    expect(element.textContent).toContain('60 min');
    expect(element.textContent).toContain('À venir');
    expect(element.querySelector('time')?.textContent?.trim()).toBe('15/12/2099 à 00:30');
  });

  it('réserve une seule fois et affiche le nombre de places renvoyé par le serveur', async () => {
    creer();
    await charger();
    reserver();
    reserver();
    const requete = backend.expectOne(urlReservation);
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual({ covoiturageId: 7 });
    expect(element.querySelector<HTMLButtonElement>('button.accent')?.disabled).toBe(true);
    requete.flush(reservation, { status: 201, statusText: 'Created' });
    await fixture.whenStable();
    expect(element.textContent).toContain('Places restantes : 0');
    expect(element.textContent).toContain('Votre place est réservée.');
    expect(element.querySelector('button.accent')).toBeNull();
    expect(element.querySelector('a[href="/reservations"]')).not.toBeNull();
  });

  it.each([400, 404, 409])(
    'affiche le refus %i tel quel et permet une nouvelle tentative',
    async (status) => {
      creer();
      await charger();
      reserver();
      backend
        .expectOne(urlReservation)
        .flush(
          { status, message: 'Réservation refusée par le serveur.' },
          { status, statusText: '' },
        );
      await fixture.whenStable();
      expect(element.querySelector('[role="alert"]')?.textContent).toContain(
        'Réservation refusée par le serveur.',
      );
      expect(element.textContent).toContain('Places restantes : 2');
      expect(notifierErreur).not.toHaveBeenCalled();
      reserver();
      backend.expectOne(urlReservation).flush(reservation);
      await fixture.whenStable();
      expect(element.querySelector('[role="alert"]')).toBeNull();
      expect(element.textContent).toContain('Votre place est réservée.');
    },
  );

  it('laisse la notification des erreurs 500 à l’intercepteur', async () => {
    creer();
    await charger();
    reserver();
    backend
      .expectOne(urlReservation)
      .flush({ status: 500, message: 'Erreur interne.' }, { status: 500, statusText: '' });
    await fixture.whenStable();
    expect(notifierErreur).toHaveBeenCalledExactlyOnceWith('Erreur interne.');
    expect(element.textContent).toContain('Vous pouvez réessayer.');
    expect(element.querySelector<HTMLButtonElement>('button.accent')?.disabled).toBe(false);
  });

  it.each(['abc', '0', '-1', '1.5', ''])(
    'ne fait aucun appel HTTP pour un id invalide : %s',
    async (id) => {
      creer(id);
      await fixture.whenStable();
      backend.expectNone(() => true);
      expect(element.textContent).toContain('L’identifiant du covoiturage est invalide.');
    },
  );

  it('gère un détail introuvable puis une nouvelle tentative de chargement', async () => {
    creer();
    backend
      .expectOne(url)
      .flush({ status: 404, message: 'Covoiturage introuvable.' }, { status: 404, statusText: '' });
    await fixture.whenStable();
    expect(element.textContent).toContain('Covoiturage introuvable.');
    expect(element.querySelector('button.accent')).toBeNull();
    element.querySelector<HTMLButtonElement>('app-etat-chargement button')?.click();
    fixture.detectChanges();
    await charger();
    expect(element.textContent).toContain('Nantes → Rennes');
  });

  it('gère une réponse sans covoiturage', async () => {
    creer();
    await charger(null);
    expect(element.textContent).toContain('Ce covoiturage n’est pas disponible.');
    expect(element.querySelector('button.accent')).toBeNull();
  });

  it.each<Covoiturage['statut']>(['EN_COURS', 'TERMINE', 'ANNULE'])(
    'n’offre pas la réservation pour le statut %s',
    async (statut) => {
      creer();
      await charger({ ...trajet, statut });
      expect(element.textContent).toContain('Ce covoiturage n’est plus ouvert aux réservations.');
      expect(element.querySelector('button.accent')).toBeNull();
    },
  );

  it('affiche un covoiturage complet à partir du nombre renvoyé par le back', async () => {
    creer();
    await charger({ ...trajet, nbrPlaceRestante: 0 });
    expect(element.textContent).toContain('Ce covoiturage est complet.');
    expect(element.querySelector('button.accent')).toBeNull();
  });

  it('annule le chargement précédent lorsque le paramètre de route change', async () => {
    creer();
    const ancienneRequete = backend.expectOne(url);
    fixture.componentRef.setInput('id', '8');
    fixture.detectChanges();
    expect(ancienneRequete.cancelled).toBe(true);
    backend.expectOne(apiUrl('/covoiturages/8')).flush({ ...trajet, id: 8 });
    await fixture.whenStable();
    reserver();
    const nouvelleReservation = backend.expectOne(urlReservation);
    expect(nouvelleReservation.request.body).toEqual({ covoiturageId: 8 });
    fixture.destroy();
    expect(nouvelleReservation.cancelled).toBe(true);
  });

  it('ne remplace pas un autre trajet avec une réservation tardive et ne reste pas bloqué au retour', async () => {
    creer();
    await charger();
    reserver();
    const ancienneReservation = backend.expectOne(urlReservation);
    fixture.componentRef.setInput('id', '8');
    fixture.detectChanges();
    backend.expectOne(apiUrl('/covoiturages/8')).flush({ ...trajet, id: 8, nbrPlaceRestante: 3 });
    ancienneReservation.flush(reservation);
    await fixture.whenStable();
    expect(element.textContent).toContain('Places restantes : 3');
    expect(element.textContent).not.toContain('Votre place est réservée.');
    fixture.componentRef.setInput('id', '7');
    fixture.detectChanges();
    await charger(reservation.covoiturage);
    expect(element.textContent).toContain('Votre place est réservée.');
    expect(element.textContent).not.toContain('Réservation en cours…');
  });
});
