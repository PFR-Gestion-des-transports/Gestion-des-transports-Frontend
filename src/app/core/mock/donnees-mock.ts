import {
  ConnexionResponse,
  Covoiturage,
  ReservationCovoiturage,
  ReservationVehicule,
  Utilisateur,
  Vehicule,
} from '../models/api.models';
import { versIsoLocal } from '../utils/date-iso';

/*
 * Données fictives du mode mock (AGENTS.md § 5.6), seul endroit où elles ont le droit d'exister.
 * Elles suivent exactement les DTO du back (api.models.ts) et les routes réelles : n'ajoute pas
 * de réponse pour une route que le back n'a pas. Les dates sont relatives à aujourd'hui pour que
 * les trajets restent « à venir ».
 */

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

const moi: Utilisateur = {
  id: 1,
  prenom: 'Camille',
  nom: 'Martin',
  email: 'camille.martin@exemple.fr',
  adresse: { id: 1, ville: 'Montpellier', rue: 'rue de la Loge', numeroRue: '12' },
  roles: ['COLLABORATEUR'],
};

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

const mesAnnonces: Covoiturage[] = [
  covoiturage(1, 'Montpellier', 'Sète', dansJours(4, 17, 45), { nbrPlaceRestante: 1 }),
  covoiturage(2, 'Montpellier', 'Béziers', dansJours(-3, 8, 0), { statut: 'TERMINE' }),
];

const mesReservationsCovoiturage: ReservationCovoiturage[] = [
  {
    id: 1,
    statut: 'PAS_COMMENCEE',
    utilisateur: moi,
    covoiturage: covoiturage(3, 'Montpellier', 'Nîmes', dansJours(2, 8, 15), {
      conducteur: { id: 2, prenom: 'Julien', nom: 'Roux' },
    }),
  },
];

const mesReservationsVehicule: ReservationVehicule[] = [
  {
    id: 1,
    dateHeureDebut: dansJours(3, 7, 30),
    dateHeureFin: dansJours(4, 18, 0),
    statutReservation: 'PAS_COMMENCEE',
    utilisateur: moi,
    vehicule: vehiculesService[3],
  },
];

const connexion = (): ConnexionResponse => ({ token: jetonMock(moi) });

const covoiturages = [...mesAnnonces, ...mesReservationsCovoiturage.map((r) => r.covoiturage)];
const reponsesCovoiturages: Record<string, () => Covoiturage> = Object.fromEntries(
  covoiturages.map((trajet) => [`GET /covoiturages/${trajet.id}`, () => trajet]),
);

/**
 * Réponses du mode mock, par « MÉTHODE /route » telle qu'appelée par les services de core/api
 * (paramètres de requête ignorés). Une route absente répond 404.
 */
export const REPONSES_MOCK: Record<string, () => unknown> = {
  'POST /auth/se-connecter': connexion,
  'POST /auth/creer-compte': connexion,
  'POST /auth/se-deconnecter': () => ({}),
  'GET /utilisateurs/me': () => moi,
  'GET /covoiturages/findall': () => covoiturages,
  ...reponsesCovoiturages,
  'GET /covoiturages/mes-annonces': () => mesAnnonces,
  'GET /reservations-covoiturage/mes-reservations': () => mesReservationsCovoiturage,
  'GET /reservations-vehicules/mes-reservations': () => mesReservationsVehicule,
  'GET /vehicules/service': () => vehiculesService,
  'GET /vehicules/mes-vehicules': () => mesVehicules,
  'GET /vehicules/disponibles': () => mesVehicules.filter((v) => v.statutVehicule === 'EN_SERVICE'),
  'POST /vehicules': () => mesVehicules[0],
  ...reponsesMesVehicules,
};
