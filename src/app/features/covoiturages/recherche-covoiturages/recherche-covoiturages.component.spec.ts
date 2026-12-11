import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localeFr from '@angular/common/locales/fr';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { apiUrl } from '../../../core/http/api-url';
import { errorInterceptor } from '../../../core/http/error.interceptor';
import { Covoiturage } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { RechercheCovoituragesComponent } from './recherche-covoiturages.component';

const trajet: Covoiturage = {
  id: 7,
  nbrPlaceInitial: 3,
  nbrPlaceRestante: 0,
  dateHeureDebut: '2026-12-15T00:30:00',
  dureeMinutes: 60,
  adresseDepart: { id: 1, ville: 'Nantes', rue: 'du Port', numeroRue: '1' },
  adresseArrivee: { id: 2, ville: 'Rennes', rue: 'de la Gare', numeroRue: '2' },
  statut: 'PAS_COMMENCER',
  vehiculeId: 1,
  conducteur: { id: 1, prenom: 'Ada', nom: 'Lovelace' },
};

describe('RechercheCovoituragesComponent', () => {
  let fixture: ComponentFixture<RechercheCovoituragesComponent>;
  let element: HTMLElement;
  let backend: HttpTestingController;
  const notifierErreur = vi.fn();
  const fermerSession = vi.fn();
  const url = apiUrl('/covoiturages/findall');

  beforeEach(() => {
    registerLocaleData(localeFr);
    notifierErreur.mockReset();
    fermerSession.mockReset();
    TestBed.configureTestingModule({
      imports: [RechercheCovoituragesComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        { provide: AuthService, useValue: { fermerSession } },
        { provide: NotificationService, useValue: { erreur: notifierErreur } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RechercheCovoituragesComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  function repondre(covoiturages: Covoiturage[]): void {
    const requete = backend.expectOne(url);
    expect(requete.request.method).toBe('GET');
    requete.flush(covoiturages);
    fixture.detectChanges();
  }

  function saisir(champ: string, valeur: string): void {
    const input = element.querySelector<HTMLInputElement>(`[formControlName="${champ}"]`);
    if (!input) throw new Error(`Champ ${champ} absent`);
    input.value = valeur;
    input.dispatchEvent(new Event('input'));
  }

  function rechercher(): void {
    element
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  }

  it('charge les annonces et affiche les données réelles et le lien de détail', () => {
    expect(element.textContent).toContain('Chargement des covoiturages');
    expect(element.querySelector('button')?.disabled).toBe(true);
    repondre([trajet]);
    expect(element.textContent).toContain('Nantes → Rennes');
    expect(element.textContent).toContain('Ada Lovelace');
    expect(element.textContent).toContain('Places restantes : 0');
    expect(element.textContent).toContain('À venir');
    expect(element.querySelector('time')?.textContent?.trim()).toBe('15/12/2026 à 00:30');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/covoiturages/7');
    expect(element.querySelector('button')?.disabled).toBe(false);
  });

  it('combine les critères saisis sans décaler le jour local et masque les anciens résultats pendant le chargement', () => {
    repondre([trajet]);
    saisir('villeDepart', ' nAnTeS ');
    saisir('villeArrivee', 'REN');
    saisir('date', '2026-12-15');
    rechercher();
    expect(element.querySelector('article')).toBeNull();
    rechercher(); // Une deuxième soumission pendant le chargement ne crée pas de requête.
    repondre([
      trajet,
      { ...trajet, id: 8, dateHeureDebut: '2026-12-16T00:30:00' },
      { ...trajet, id: 9, adresseArrivee: { ...trajet.adresseArrivee, ville: 'Angers' } },
    ]);
    expect(element.querySelectorAll('article')).toHaveLength(1);
  });

  it('affiche un état vide après une recherche sans résultat', () => {
    repondre([]);
    expect(element.textContent).toContain('Aucun covoiturage ne correspond');
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it.each([400, 404, 409])('affiche le message %i tel quel puis permet de réessayer', (status) => {
    backend
      .expectOne(url)
      .flush({ status, message: 'Recherche indisponible.' }, { status, statusText: '' });
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      'Recherche indisponible.',
    );
    expect(element.textContent).not.toContain('Aucun covoiturage');
    expect(notifierErreur).not.toHaveBeenCalled();
    rechercher();
    repondre([trajet]);
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelectorAll('article')).toHaveLength(1);
  });

  it('laisse la notification des erreurs serveur à l’intercepteur', () => {
    backend
      .expectOne(url)
      .flush({ status: 500, message: 'Erreur interne.' }, { status: 500, statusText: '' });
    fixture.detectChanges();
    expect(notifierErreur).toHaveBeenCalledExactlyOnceWith('Erreur interne.');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Vous pouvez réessayer');
    expect(element.textContent).not.toContain('Aucun covoiturage');
  });

  it('refuse une ville trop longue et affiche une erreur de validation', () => {
    repondre([]);
    saisir('villeDepart', 'a'.repeat(101));
    rechercher();
    backend.expectNone(url);
    expect(element.querySelector('.erreur-champ')?.textContent).toContain('100 caractères');
  });

  it('annule la requête quand la page est détruite', () => {
    const requete = backend.expectOne(url);
    fixture.destroy();
    expect(requete.cancelled).toBe(true);
  });
});

describe('RechercheCovoituragesComponent depuis la recherche rapide de l’accueil', () => {
  it('reprend les critères de l’URL dans le formulaire et la première recherche', () => {
    registerLocaleData(localeFr);
    TestBed.configureTestingModule({
      imports: [RechercheCovoituragesComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({
                villeDepart: 'Nantes',
                villeArrivee: 'Rennes',
                date: '2026-12-15',
              }),
            },
          },
        },
      ],
    });
    const backend = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(RechercheCovoituragesComponent);
    const element: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const champ = (nom: string) =>
      element.querySelector<HTMLInputElement>(`[formControlName="${nom}"]`)?.value;
    expect(champ('villeDepart')).toBe('Nantes');
    expect(champ('villeArrivee')).toBe('Rennes');
    expect(champ('date')).toBe('2026-12-15');
    backend
      .expectOne(apiUrl('/covoiturages/findall'))
      .flush([
        trajet,
        { ...trajet, id: 8, dateHeureDebut: '2026-12-16T08:00:00' },
        { ...trajet, id: 9, adresseDepart: { ...trajet.adresseDepart, ville: 'Brest' } },
      ]);
    fixture.detectChanges();
    expect(element.querySelectorAll('article')).toHaveLength(1);
    backend.verify();
  });
});
