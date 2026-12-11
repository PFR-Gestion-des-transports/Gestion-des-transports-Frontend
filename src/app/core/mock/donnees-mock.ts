import { HttpRequest } from '@angular/common/http';
import {
  ConnexionResponse,
  Covoiturage,
  ReservationCovoiturage,
  ReservationVehicule,
  ReserverVehiculeServiceRequest,
  StatutReservation,
  Utilisateur,
  UtilisateurResume,
  Vehicule,
  VehiculeFlotte,
} from '../models/api.models';
import { depuisIsoLocal, versIsoLocal } from '../utils/date-iso';

/*
 * Données fictives du mode mock (AGENTS.md § 5.6), seul endroit où elles ont le droit d'exister.
 * Elles suivent exactement les DTO du back (api.models.ts) et les routes réelles : n'ajoute pas
 * de réponse pour une route que le back n'a pas. Les dates sont relatives à aujourd'hui pour que
 * les trajets restent « à venir ».
 */

/** Dans quelques heures, à la minute près : pour un trajet à moins de 24 h du départ. */
function dansHeures(heures: number): string {
  const date = new Date(Date.now() + heures * 3_600_000);
  date.setSeconds(0, 0);
  return versIsoLocal(date);
}

/** Date-heure ISO locale dans `jours` jours, à `heure`:`minute`. */
function dansJours(jours: number, heure: number, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + jours);
  date.setHours(heure, minute, 0, 0);
  return versIsoLocal(date);
}

/** JWT non signé, lisible par decoderJwt() : le front ne vérifie pas la signature. */
function jetonMock(utilisateur: Utilisateur): string {
  const base64Url = (objet: object): string =>
    btoa(JSON.stringify(objet)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const maintenant = Math.floor(Date.now() / 1000);
  const payload = {
    jti: 'mock',
    sub: utilisateur.email,
    roles: utilisateur.roles,
    iat: maintenant,
    exp: maintenant + 8 * 3600,
  };
  return `${base64Url({ alg: 'none', typ: 'JWT' })}.${base64Url(payload)}.mock`;
}

/** Compte connecté en mode mock : administrateur, pour voir aussi la section Administration. */
const moi: Utilisateur = {
  id: 1,
  prenom: 'Camille',
  nom: 'Martin',
  email: 'camille.martin@exemple.fr',
  adresse: { id: 1, ville: 'Montpellier', rue: 'rue de la Loge', numeroRue: '12' },
  roles: ['ADMINISTRATEUR', 'COLLABORATEUR'],
};

function collegue(
  id: number,
  prenom: string,
  nom: string,
  ville: string,
  admin = false,
): Utilisateur {
  return {
    id,
    prenom,
    nom,
    email: `${prenom}.${nom}@exemple.fr`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase(),
    adresse: { id, ville, rue: 'avenue de la Liberté', numeroRue: String(id * 3) },
    roles: admin ? ['ADMINISTRATEUR', 'COLLABORATEUR'] : ['COLLABORATEUR'],
  };
}

/** Comptes actifs vus par l'administration (GET /utilisateurs). */
const utilisateurs: Utilisateur[] = [
  moi,
  collegue(2, 'Julien', 'Roux', 'Nîmes'),
  collegue(3, 'Sophie', 'Bernard', 'Montpellier', true),
  collegue(4, 'Karim', 'Benali', 'Sète'),
  collegue(5, 'Léa', 'Fontaine', 'Lunel'),
  collegue(6, 'Thomas', 'Girard', 'Béziers'),
];

/** Collaborateur vu par les autres (UtilisateurResumeDTO). */
function resume({ id, prenom, nom }: Utilisateur): UtilisateurResume {
  return { id, prenom, nom };
}

function vehiculeService(
  id: number,
  marque: string,
  modele: string,
  immatriculation: string,
  modif: Partial<Vehicule> = {},
): Vehicule {
  return {
    id,
    immatriculation,
    marque,
    modele,
    urlPhoto: '',
    co2Km: 110,
    nombreDePlace: 5,
    categorie: 'COMPACTES',
    motorisation: 'ESSENCE',
    estVehiculeService: true,
    statutVehicule: 'EN_SERVICE',
    utilisateurId: 99,
    ...modif,
  };
}

const vehiculesService: Vehicule[] = [
  vehiculeService(100, 'Renault', 'Clio', 'FD-219-AB', { categorie: 'CITADINES_POLYVALENTES' }),
  vehiculeService(101, 'Peugeot', '308 SW', 'GK-730-PM', { motorisation: 'HYBRIDE', co2Km: 85 }),
  vehiculeService(102, 'Renault', 'Kangoo', 'EZ-104-TR', {
    nombreDePlace: 2,
    motorisation: 'ELECTRIQUE',
    co2Km: 0,
  }),
  vehiculeService(103, 'Peugeot', '208', 'HB-512-QS', { categorie: 'CITADINES_POLYVALENTES' }),
  vehiculeService(104, 'Toyota', 'Yaris', 'FS-388-NL', {
    categorie: 'CITADINES_POLYVALENTES',
    motorisation: 'HYBRIDE',
    co2Km: 92,
    statutVehicule: 'EN_REPARATION',
  }),
  vehiculeService(105, 'Dacia', 'Duster', 'DM-641-VC', {
    categorie: 'SUV',
    co2Km: 135,
    statutVehicule: 'HORS_SERVICE',
  }),
];

/** Véhicules personnels de l'utilisateur connecté (le 200 sert à ses annonces de covoiturage). */
const mesVehicules: Vehicule[] = [
  {
    id: 200,
    immatriculation: 'GL-482-KD',
    marque: 'Peugeot',
    modele: '308 SW',
    urlPhoto: 'https://photos.exemple.fr/vehicules/peugeot-308-sw.jpg',
    co2Km: 98,
    nombreDePlace: 5,
    categorie: 'COMPACTES',
    motorisation: 'HYBRIDE',
    estVehiculeService: false,
    statutVehicule: 'EN_SERVICE',
    utilisateurId: moi.id,
  },
  {
    id: 201,
    immatriculation: 'FT-117-RS',
    marque: 'Renault',
    modele: 'Zoé',
    urlPhoto: 'https://photos.exemple.fr/vehicules/renault-zoe.jpg',
    co2Km: 0,
    nombreDePlace: 5,
    categorie: 'CITADINES_POLYVALENTES',
    motorisation: 'ELECTRIQUE',
    estVehiculeService: false,
    statutVehicule: 'EN_SERVICE',
    utilisateurId: moi.id,
  },
  {
    id: 202,
    immatriculation: 'EX-905-PL',
    marque: 'Citroën',
    modele: 'C3',
    urlPhoto: 'https://photos.exemple.fr/vehicules/citroen-c3.jpg',
    co2Km: 112,
    nombreDePlace: 5,
    categorie: 'CITADINES_POLYVALENTES',
    motorisation: 'ESSENCE',
    estVehiculeService: false,
    statutVehicule: 'EN_REPARATION',
    utilisateurId: moi.id,
  },
];

/** GET, PUT et DELETE /vehicules/{id} pour chaque véhicule personnel. */
const reponsesMesVehicules: Record<string, () => unknown> = Object.fromEntries(
  mesVehicules.flatMap((v) => [
    [`GET /vehicules/${v.id}`, () => v],
    [`PUT /vehicules/${v.id}`, () => v],
    [`DELETE /vehicules/${v.id}`, () => null],
  ]),
);

function covoiturage(
  id: number,
  depart: string,
  arrivee: string,
  dateHeureDebut: string,
  modif: Partial<Covoiturage> = {},
): Covoiturage {
  return {
    id,
    nbrPlaceInitial: 3,
    nbrPlaceRestante: 2,
    dateHeureDebut,
    dureeMinutes: 60,
    adresseDepart: { id: id * 10, ville: depart, rue: 'rue de la Gare', numeroRue: '1' },
    adresseArrivee: { id: id * 10 + 1, ville: arrivee, rue: 'avenue Jean Jaurès', numeroRue: '8' },
    statut: 'PAS_COMMENCER',
    vehiculeId: 200,
    conducteur: { id: moi.id, prenom: moi.prenom, nom: moi.nom },
    ...modif,
  };
}

/** Mes annonces : à venir (dont une à moins de 24 h et une sans place prise), terminée, annulée. */
const mesAnnonces: Covoiturage[] = [
  covoiturage(1, 'Montpellier', 'Sète', dansJours(4, 17, 45), {
    nbrPlaceRestante: 1,
    dureeMinutes: 45,
  }),
  covoiturage(2, 'Montpellier', 'Béziers', dansJours(-3, 8, 0), {
    statut: 'TERMINE',
    nbrPlaceRestante: 0,
    dureeMinutes: 70,
  }),
  covoiturage(4, 'Montpellier', 'Lunel', dansHeures(20), {
    nbrPlaceInitial: 2,
    nbrPlaceRestante: 1,
    dureeMinutes: 30,
  }),
  covoiturage(5, 'Montpellier', 'Nîmes', dansJours(6, 7, 30), {
    nbrPlaceRestante: 3,
    dureeMinutes: 50,
  }),
  covoiturage(6, 'Sète', 'Montpellier', dansJours(-6, 18, 0), {
    statut: 'ANNULE',
    nbrPlaceInitial: 2,
    nbrPlaceRestante: 2,
    dureeMinutes: 45,
  }),
];

/** Annulation et suppression de mes annonces (réponses du back, les données ne changent pas). */
const reponsesMesAnnonces: Record<string, () => unknown> = Object.fromEntries(
  mesAnnonces.flatMap((trajet) => [
    [`PATCH /covoiturages/${trajet.id}/annuler`, () => ({ ...trajet, statut: 'ANNULE' })],
    [`DELETE /covoiturages/${trajet.id}`, () => null],
  ]),
);

const mesReservationsCovoiturage: ReservationCovoiturage[] = [
  {
    id: 1,
    statut: 'PAS_COMMENCEE',
    utilisateur: resume(moi),
    covoiturage: covoiturage(3, 'Montpellier', 'Nîmes', dansJours(2, 8, 15), {
      conducteur: resume(utilisateurs[1]),
    }),
  },
];

function reservationService(
  id: number,
  utilisateur: Utilisateur,
  vehicule: Vehicule,
  debut: [jours: number, heure: number],
  fin: [jours: number, heure: number],
  statutReservation: StatutReservation,
): ReservationVehicule {
  return {
    id,
    dateHeureDebut: dansJours(debut[0], debut[1]),
    dateHeureFin: dansJours(fin[0], fin[1]),
    statutReservation,
    utilisateur: resume(utilisateur),
    vehicule,
  };
}

/** Toutes les réservations de véhicules de service, de la plus récente à la plus ancienne. */
const reservationsService: ReservationVehicule[] = [
  reservationService(6, utilisateurs[3], vehiculesService[0], [9, 8], [11, 18], 'PAS_COMMENCEE'),
  reservationService(1, moi, vehiculesService[3], [3, 7], [4, 18], 'PAS_COMMENCEE'),
  reservationService(5, utilisateurs[1], vehiculesService[0], [2, 9], [3, 17], 'PAS_COMMENCEE'),
  reservationService(4, utilisateurs[4], vehiculesService[1], [-1, 8], [1, 18], 'COMMENCEE'),
  reservationService(3, utilisateurs[2], vehiculesService[0], [-6, 8], [-5, 18], 'ANNULEE'),
  reservationService(2, utilisateurs[5], vehiculesService[0], [-12, 8], [-10, 18], 'TERMINEE'),
];

const estActive = (r: ReservationVehicule): boolean =>
  r.statutReservation === 'PAS_COMMENCEE' || r.statutReservation === 'COMMENCEE';

const mesReservationsVehicule = reservationsService.filter((r) => r.utilisateur.id === moi.id);

/** Réponse du mock : reçoit la requête pour lire ses paramètres ou son corps. */
type ReponseMock = (requete: HttpRequest<unknown>) => unknown;

/** Réservations actives qui chevauchent ?dateDebut&dateFin (toutes si la période manque). */
function reservationsActivesSurPeriode(requete: HttpRequest<unknown>): ReservationVehicule[] {
  const debut = requete.params.get('dateDebut');
  const fin = requete.params.get('dateFin');
  return reservationsService.filter(
    (r) =>
      estActive(r) &&
      (!debut ||
        !fin ||
        (depuisIsoLocal(r.dateHeureDebut) < depuisIsoLocal(fin) &&
          depuisIsoLocal(r.dateHeureFin) > depuisIsoLocal(debut))),
  );
}

/** GET /vehicules/service : en service, et sans réservation active sur la période demandée. */
const vehiculesServiceLibres: ReponseMock = (requete) => {
  const enService = vehiculesService.filter((v) => v.statutVehicule === 'EN_SERVICE');
  if (!requete.params.has('dateDebut')) {
    return enService;
  }
  const pris = reservationsActivesSurPeriode(requete).map((r) => r.vehicule.id);
  return enService.filter((v) => !pris.includes(v.id));
};

/** GET /vehicules/service/mes-reservations : mes véhicules réservés sur la période. */
const vehiculesServiceReservesParMoi: ReponseMock = (requete) =>
  reservationsActivesSurPeriode(requete)
    .filter((r) => r.utilisateur.id === moi.id)
    .map((r) => r.vehicule);

function estDemandeReservation(corps: unknown): corps is ReserverVehiculeServiceRequest {
  return typeof corps === 'object' && corps !== null && 'vehiculeId' in corps;
}

/** POST /reservations-vehicules : renvoie la réservation demandée, sans l'ajouter aux données. */
const nouvelleReservation: ReponseMock = (requete) => {
  const demande = requete.body;
  if (!estDemandeReservation(demande)) {
    return null;
  }
  const vehicule = vehiculesService.find((v) => v.id === demande.vehiculeId) ?? vehiculesService[0];
  const reservation: ReservationVehicule = {
    id: 100,
    dateHeureDebut: demande.dateHeureDebut,
    dateHeureFin: demande.dateHeureFin,
    statutReservation: 'PAS_COMMENCEE',
    utilisateur: resume(moi),
    vehicule,
  };
  return reservation;
};

/** Flotte vue par l'administration, avec le nombre de réservations en cours ou à venir. */
const flotte: VehiculeFlotte[] = vehiculesService.map((v) => ({
  ...v,
  nombreReservationsActives: reservationsService.filter(
    (r) => r.vehicule.id === v.id && estActive(r),
  ).length,
}));

/** Routes d'un véhicule de service : fiche, modification, suppression, planning, historique. */
const reponsesVehiculesService: Record<string, () => unknown> = Object.fromEntries(
  vehiculesService.flatMap((v) => {
    const historique = reservationsService.filter((r) => r.vehicule.id === v.id);
    return [
      [`GET /vehicules/${v.id}`, () => v],
      [`PUT /vehicules/${v.id}`, () => v],
      [`DELETE /vehicules/${v.id}`, () => null],
      [`GET /reservations-vehicules/vehicule/${v.id}`, () => historique.filter(estActive)],
      [`GET /reservations-vehicules/vehicule/${v.id}/historique`, () => historique],
    ];
  }),
);

/** Annulation des réservations encore annulables. */
const reponsesReservationsService: Record<string, () => unknown> = Object.fromEntries(
  reservationsService
    .filter((r) => r.statutReservation === 'PAS_COMMENCEE')
    .map((r) => [`PATCH /reservations-vehicules/${r.id}/annuler`, () => null]),
);

/** Routes d'administration d'un compte. Le PATCH des rôles inverse le rôle administrateur. */
const reponsesUtilisateurs: Record<string, () => unknown> = Object.fromEntries(
  utilisateurs.flatMap((u) => [
    [`GET /utilisateurs/${u.id}`, () => u],
    [`PUT /utilisateurs/${u.id}`, () => u],
    [`DELETE /utilisateurs/${u.id}`, () => null],
    [
      `PATCH /utilisateurs/${u.id}/roles`,
      () => ({
        ...u,
        roles: u.roles.includes('ADMINISTRATEUR')
          ? ['COLLABORATEUR']
          : ['ADMINISTRATEUR', 'COLLABORATEUR'],
      }),
    ],
  ]),
);

const connexion = (): ConnexionResponse => ({ token: jetonMock(moi) });

const covoiturages = [...mesAnnonces, ...mesReservationsCovoiturage.map((r) => r.covoiturage)];
/** GET et PUT /covoiturages/{id} ; le PUT renvoie l'annonce sans la modifier. */
const reponsesCovoiturages: Record<string, () => Covoiturage> = Object.fromEntries(
  covoiturages.flatMap((trajet) => [
    [`GET /covoiturages/${trajet.id}`, () => trajet],
    [`PUT /covoiturages/${trajet.id}`, () => trajet],
  ]),
);

/**
 * Réponses du mode mock, par « MÉTHODE /route » telle qu'appelée par les services de core/api
 * (paramètres de requête ignorés). Une route absente répond 404.
 */
export const REPONSES_MOCK: Record<string, ReponseMock> = {
  'POST /auth/se-connecter': connexion,
  'POST /auth/creer-compte': connexion,
  'POST /auth/se-deconnecter': () => ({}),
  'GET /utilisateurs/me': () => moi,
  'PATCH /utilisateurs/me/mot-de-passe': () => null,
  'GET /covoiturages/findall': () => covoiturages,
  ...reponsesCovoiturages,
  'GET /covoiturages/mes-annonces': () => mesAnnonces,
  'POST /covoiturages/create': () => mesAnnonces[0],
  ...reponsesMesAnnonces,
  'GET /reservations-covoiturage/mes-reservations': () => mesReservationsCovoiturage,
  'GET /reservations-vehicules/mes-reservations': () => mesReservationsVehicule,
  'GET /vehicules/service': vehiculesServiceLibres,
  'GET /vehicules/service/mes-reservations': vehiculesServiceReservesParMoi,
  'POST /reservations-vehicules': nouvelleReservation,
  'GET /vehicules/service/flotte': () => flotte,
  'POST /vehicules/service': () => vehiculesService[0],
  'GET /utilisateurs': () => utilisateurs,
  'GET /vehicules/mes-vehicules': () => mesVehicules,
  'GET /vehicules/disponibles': () => mesVehicules.filter((v) => v.statutVehicule === 'EN_SERVICE'),
  'POST /vehicules': () => mesVehicules[0],
  ...reponsesMesVehicules,
  ...reponsesVehiculesService,
  ...reponsesReservationsService,
  ...reponsesUtilisateurs,
};
