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
import {
  ReservationCovoiturage,
  ReservationVehicule,
  Utilisateur,
} from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { MesReservationsComponent } from './mes-reservations.component';

const utilisateur: Utilisateur = {
  id: 1,
  prenom: 'Camille',
  nom: 'Martin',
  email: 'camille@example.invalid',
  roles: ['COLLABORATEUR'],
  adresse: { id: 1, ville: 'Nantes', rue: 'du Port', numeroRue: '1' },
};
const covoiturage: ReservationCovoiturage = {
  id: 12,
  utilisateur,
  statut: 'PAS_COMMENCEE',
  covoiturage: {
    id: 7,
    nbrPlaceInitial: 3,
    nbrPlaceRestante: 2,
    dateHeureDebut: '2099-12-15T00:30:00',
    dureeMinutes: 60,
    adresseDepart: utilisateur.adresse,
    adresseArrivee: { id: 2, ville: 'Rennes', rue: 'de la Gare', numeroRue: '2' },
    statut: 'PAS_COMMENCER',
    vehiculeId: 3,
    conducteur: { id: 2, prenom: 'Ada', nom: 'Lovelace' },
  },
};
const vehicule: ReservationVehicule = {
  id: 42,
  utilisateur,
  statutReservation: 'PAS_COMMENCEE',
  dateHeureDebut: '2099-12-15T08:30:00',
  dateHeureFin: '2099-12-16T08:30:00',
  vehicule: {
    id: 5,
    immatriculation: 'AB-123-CD',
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
  },
};

describe('MesReservationsComponent', () => {
  let fixture: ComponentFixture<MesReservationsComponent>;
  let element: HTMLElement;
  let backend: HttpTestingController;
  const succes = vi.fn();
  const notifierErreur = vi.fn();
  const urlCovoiturages = apiUrl('/reservations-covoiturage/mes-reservations');
  const urlVehicules = apiUrl('/reservations-vehicules/mes-reservations');

  beforeEach(() => {
    registerLocaleData(localeFr);
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [MesReservationsComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        { provide: AuthService, useValue: { fermerSession: vi.fn() } },
        { provide: NotificationService, useValue: { succes, erreur: notifierErreur } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MesReservationsComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });
  afterEach(() => backend.verify());

  async function charger(covoiturages = [covoiturage], vehicules = [vehicule]): Promise<void> {
    TestBed.tick();
    backend.expectOne(urlCovoiturages).flush(covoiturages);
    backend.expectOne(urlVehicules).flush(vehicules);
    await fixture.whenStable();
  }
  function bouton(texte: string): HTMLButtonElement {
    const trouve = Array.from(element.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === texte,
    );
    if (!trouve) throw new Error(`Bouton introuvable : ${texte}`);
    return trouve;
  }
  function cliquer(texte: string): void {
    bouton(texte).click();
    fixture.detectChanges();
  }
  function saisir(nom: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement>(`[formControlName="${nom}"]`);
    if (!champ) throw new Error(`Champ introuvable : ${nom}`);
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('affiche les réservations et navigue au clavier entre les onglets', async () => {
    expect(element.textContent).toContain('Chargement…');
    await charger();
    expect(element.textContent).toContain('Nantes → Rennes');
    expect(element.textContent).toContain('15/12/2099 à 00:30');
    expect(element.querySelector('app-liste-reservations a')?.getAttribute('href')).toBe(
      '/covoiturages/7',
    );
    bouton('Covoiturages').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    await fixture.whenStable();
    expect(bouton('Véhicules de service').getAttribute('aria-selected')).toBe('true');
    expect(element.textContent).toContain('Renault Clio');
    expect(element.textContent).toContain('16/12/2099 à 08:30');
    expect(element.textContent).not.toContain('Nantes → Rennes');
  });

  it('conserve les réservations terminées et masque leurs actions', async () => {
    await charger(
      [{ ...covoiturage, statut: 'TERMINEE' }],
      [{ ...vehicule, statutReservation: 'ANNULEE' }],
    );
    expect(element.textContent).toContain('Terminée');
    expect(element.querySelector('app-liste-reservations button')).toBeNull();
    cliquer('Véhicules de service');
    expect(element.textContent).toContain('Annulée');
    expect(element.querySelector('app-liste-reservations button')).toBeNull();
  });

  it('gère séparément les listes vides', async () => {
    await charger([], []);
    expect(element.textContent).toContain('Aucune réservation');
    expect(element.querySelector('app-liste-reservations a')?.getAttribute('href')).toBe(
      '/covoiturages',
    );
    cliquer('Véhicules de service');
    expect(element.querySelector('app-liste-reservations a')?.getAttribute('href')).toBe(
      '/vehicules-service',
    );
  });

  it('isole une erreur de chargement et permet de recharger cet onglet', async () => {
    backend
      .expectOne(urlCovoiturages)
      .flush({ status: 500, message: 'Serveur indisponible.' }, { status: 500, statusText: '' });
    backend.expectOne(urlVehicules).flush([vehicule]);
    await fixture.whenStable();
    expect(element.textContent).toContain('Serveur indisponible.');
    expect(element.textContent).not.toContain('Aucune réservation');
    cliquer('Véhicules de service');
    expect(element.textContent).toContain('Renault Clio');
    cliquer('Covoiturages');
    cliquer('Réessayer');
    backend.expectOne(urlCovoiturages).flush([covoiturage]);
    await fixture.whenStable();
    expect(element.textContent).toContain('Nantes → Rennes');
    expect(notifierErreur).toHaveBeenCalledExactlyOnceWith('Serveur indisponible.');
  });

  it('confirme l’annulation du passager avec l’id de réservation et relit les statuts du back', async () => {
    await charger();
    cliquer('Annuler la réservation');
    backend.expectNone(apiUrl('/reservations-covoiturage/annuler'));
    cliquer('Confirmer l’annulation');
    const requete = backend.expectOne(apiUrl('/reservations-covoiturage/annuler'));
    expect(requete.request.method).toBe('PUT');
    expect(requete.request.body).toEqual({ reservationId: 12 });
    expect(bouton('Confirmer l’annulation').disabled).toBe(true);
    cliquer('Confirmer l’annulation');
    element.querySelector<HTMLButtonElement>('[aria-label="Fermer"]')?.click();
    fixture.detectChanges();
    expect(element.querySelector('app-confirmation')).not.toBeNull();
    requete.flush({ ...covoiturage, statut: 'ANNULEE' });
    await charger([{ ...covoiturage, statut: 'ANNULEE' }]);
    expect(element.textContent).toContain('Annulée');
    expect(element.querySelector('app-confirmation')).toBeNull();
    expect(succes).toHaveBeenCalledExactlyOnceWith('Réservation annulée.');
  });

  it('annule le véhicule par PATCH puis recharge après la réponse 204', async () => {
    await charger();
    cliquer('Véhicules de service');
    cliquer('Annuler la réservation');
    expect(element.querySelector('dialog')?.textContent).toContain('covoiturages');
    cliquer('Confirmer l’annulation');
    const requete = backend.expectOne(apiUrl('/reservations-vehicules/42/annuler'));
    expect(requete.request.method).toBe('PATCH');
    requete.flush(null, { status: 204, statusText: 'No Content' });
    await charger([covoiturage], [{ ...vehicule, statutReservation: 'ANNULEE' }]);
    expect(element.textContent).toContain('Annulée');
    expect(element.querySelector('app-liste-reservations button')).toBeNull();
  });

  it.each([400, 404, 409])(
    'affiche un refus %i sans changer le statut ni fermer la confirmation',
    async (status) => {
      await charger();
      cliquer('Annuler la réservation');
      cliquer('Confirmer l’annulation');
      backend
        .expectOne(apiUrl('/reservations-covoiturage/annuler'))
        .flush({ status, message: 'Annulation refusée.' }, { status, statusText: '' });
      await fixture.whenStable();
      expect(element.querySelector('dialog [role="alert"]')?.textContent).toContain(
        'Annulation refusée.',
      );
      expect(element.textContent).toContain('À venir');
      expect(bouton('Confirmer l’annulation').disabled).toBe(false);
      expect(succes).not.toHaveBeenCalled();
      expect(notifierErreur).not.toHaveBeenCalled();
    },
  );

  it('envoie les dates locales par PUT et conserve la saisie après un conflit', async () => {
    await charger();
    cliquer('Véhicules de service');
    cliquer('Modifier les dates');
    expect(
      element.querySelector<HTMLInputElement>('[formControlName="dateHeureDebut"]')?.value,
    ).toBe('2099-12-15T08:30');
    saisir('dateHeureDebut', '2099-12-20T08:30');
    saisir('dateHeureFin', '2099-12-21T08:30');
    cliquer('Enregistrer les modifications');
    const requete = backend.expectOne(apiUrl('/reservations-vehicules/42'));
    expect(requete.request.method).toBe('PUT');
    const dates = { dateHeureDebut: '2099-12-20T08:30:00', dateHeureFin: '2099-12-21T08:30:00' };
    expect(requete.request.body).toEqual(dates);
    requete.flush(
      { status: 409, message: 'Un covoiturage utilise ce véhicule.' },
      { status: 409, statusText: '' },
    );
    await fixture.whenStable();
    expect(element.querySelector('dialog')?.textContent).toContain(
      'Un covoiturage utilise ce véhicule.',
    );
    expect(
      element.querySelector<HTMLInputElement>('[formControlName="dateHeureDebut"]')?.value,
    ).toBe('2099-12-20T08:30');
    cliquer('Enregistrer les modifications');
    backend.expectOne(apiUrl('/reservations-vehicules/42')).flush({ ...vehicule, ...dates });
    await charger([covoiturage], [{ ...vehicule, ...dates }]);
    expect(element.querySelector('dialog')).toBeNull();
    expect(element.textContent).toContain('20/12/2099 à 08:30');
    expect(succes).toHaveBeenCalledExactlyOnceWith('Réservation modifiée.');
  });

  it('bloque une période invalide avant l’envoi', async () => {
    await charger();
    cliquer('Véhicules de service');
    cliquer('Modifier les dates');
    saisir('dateHeureFin', '2099-12-15T09:00');
    cliquer('Enregistrer les modifications');
    expect(element.querySelector('dialog')?.textContent).toContain(
      'La durée doit être comprise entre 1 et 7 jours.',
    );
    backend.expectNone(apiUrl('/reservations-vehicules/42'));
  });
});
