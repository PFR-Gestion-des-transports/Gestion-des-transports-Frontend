// Modèles de l'API Gestion des transports (backend Spring Boot, branche develop au 07/12/2026,
// après les corrections des PR #29 à #32 et les routes d'administration de la PR #36 du back).
// Dates : chaînes ISO locales sans fuseau, ex. "2026-12-15T08:30:00" (LocalDateTime côté Java).

// ---------- Enums ----------
export type Role = 'COLLABORATEUR' | 'ADMINISTRATEUR';
export type Categorie =
  | 'MICRO_URBAINES'
  | 'MINI_CITADINES'
  | 'CITADINES_POLYVALENTES'
  | 'COMPACTES'
  | 'BERLINES_TAILLE_S'
  | 'BERLINES_TAILLE_M'
  | 'BERLINES_TAILLE_L'
  | 'SUV'
  | 'TOUT_TERRAINS'
  | 'PICK_UP';
export type Motorisation = 'ELECTRIQUE' | 'ESSENCE' | 'HYBRIDE';
export type StatutVehicule = 'HORS_SERVICE' | 'EN_SERVICE' | 'EN_REPARATION';
export type StatutCovoiturage = 'PAS_COMMENCER' | 'EN_COURS' | 'TERMINE' | 'ANNULE';
export type StatutReservation = 'PAS_COMMENCEE' | 'COMMENCEE' | 'TERMINEE' | 'ANNULEE';

/** Date-heure ISO locale, ex. "2026-12-15T08:30:00". */
export type IsoLocalDateTime = string;

// ---------- Erreurs ----------
/**
 * Corps de toute erreur du back (ErreurDTO). Codes notables : 400 règle métier ou validation,
 * 401 token absent, invalide, expiré ou révoqué, 403 droits insuffisants, 404 introuvable,
 * 409 conflit (email ou immatriculation déjà pris, suppression impossible), 415 corps non JSON.
 */
export interface Erreur {
  status: number;
  message: string;
}

// ---------- Auth ----------
export interface ConnexionRequest {
  email: string;
  motDePasse: string;
}
export interface CreerCompteRequest {
  prenom: string;
  nom: string;
  email: string;
  motDePasse: string;
  ville: string;
  rue: string;
  numeroRue: string; // 10 caractères max
}
export interface ConnexionResponse {
  token: string;
}
/** Contenu du JWT (HS256, validité 1h). Pas d'id utilisateur dedans. */
export interface JwtPayload {
  jti: string;
  sub: string; // email
  roles: Role[];
  iat: number;
  exp: number; // secondes epoch
}

// ---------- Adresse ----------
export interface AdresseInput {
  ville: string; // 100 max
  rue: string; // 150 max
  numeroRue: string; // 10 max
}
export interface Adresse extends AdresseInput {
  id: number;
}

// ---------- Utilisateur ----------
export interface Utilisateur {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  adresse: Adresse;
  roles: Role[];
}
/**
 * Collaborateur vu par les autres (UtilisateurResumeDTO) : conducteur d'un covoiturage, auteur
 * d'une réservation de véhicule de service. Ni email, ni adresse, ni rôle.
 */
export interface UtilisateurResume {
  id: number;
  prenom: string;
  nom: string;
}
/** PATCH /utilisateurs/{id}/roles (admin) : COLLABORATEUR est toujours conservé. */
export interface ModifierRolesRequest {
  estAdministrateur: boolean;
}
/** PATCH /utilisateurs/me/mot-de-passe : nouveau mot de passe de 8 à 72 caractères. */
export interface ModifierMotDePasseRequest {
  motDePasseActuel: string;
  nouveauMotDePasse: string;
}
export interface ModifierUtilisateurRequest {
  prenom: string;
  nom: string;
  adresse: AdresseInput;
}

// ---------- Véhicule ----------
export interface Vehicule {
  id: number;
  immatriculation: string;
  marque: string;
  modele: string;
  urlPhoto: string;
  co2Km: number;
  nombreDePlace: number;
  categorie: Categorie;
  motorisation: Motorisation;
  estVehiculeService: boolean;
  statutVehicule: StatutVehicule;
  utilisateurId: number;
}
/** Véhicule de service vu par l'admin (VehiculeFlotteDTO, GET /vehicules/service/flotte). */
export interface VehiculeFlotte extends Vehicule {
  /** Réservations au statut PAS_COMMENCEE ou COMMENCEE. */
  nombreReservationsActives: number;
}
export interface CreerVehiculeRequest {
  immatriculation: string;
  marque: string;
  modele: string;
  urlPhoto: string;
  co2Km: number; // >= 0, forcé à 0 si ELECTRIQUE
  nombreDePlace: number; // >= 2
  categorie: Categorie;
  motorisation: Motorisation;
  statutVehicule: StatutVehicule;
}
export type ModifierVehiculeRequest = CreerVehiculeRequest;
export interface ModifierStatutVehiculeRequest {
  statutVehicule: StatutVehicule;
}

// ---------- Réservation de véhicule de service ----------
export interface ReservationVehicule {
  id: number;
  dateHeureDebut: IsoLocalDateTime;
  dateHeureFin: IsoLocalDateTime;
  statutReservation: StatutReservation;
  utilisateur: UtilisateurResume;
  vehicule: Vehicule;
}
export interface ReserverVehiculeServiceRequest {
  vehiculeId: number;
  dateHeureDebut: IsoLocalDateTime; // dans le futur
  dateHeureFin: IsoLocalDateTime; // entre début + 1 jour et début + 7 jours
}
export interface ModifierReservationVehiculeRequest {
  dateHeureDebut: IsoLocalDateTime;
  dateHeureFin: IsoLocalDateTime;
}

// ---------- Covoiturage ----------
export interface Covoiturage {
  id: number;
  nbrPlaceInitial: number;
  nbrPlaceRestante: number;
  dateHeureDebut: IsoLocalDateTime;
  /** Durée estimée du trajet, en minutes : fixe le passage automatique EN_COURS puis TERMINE. */
  dureeMinutes: number;
  adresseDepart: Adresse;
  adresseArrivee: Adresse;
  statut: StatutCovoiturage;
  vehiculeId: number;
  conducteur: UtilisateurResume;
}
export interface CreerCovoiturageRequest {
  nbrPlaceInitial: number; // >= 1 et <= places du véhicule moins le conducteur
  dateHeureDebut: IsoLocalDateTime; // dans le futur
  dureeMinutes: number; // obligatoire, entre 1 et 1440
  adresseDepart: AdresseInput;
  adresseArrivee: AdresseInput;
  vehiculeId: number; // véhicule personnel du conducteur, ou de service réservé par lui sur tout le trajet
}
/** Le statut ne se modifie plus par le PUT : annulation via PATCH /covoiturages/{id}/annuler. */
export type ModifierCovoiturageRequest = CreerCovoiturageRequest;
export interface ModifierPlacesCovoiturageRequest {
  nbrPlaceRestante: number; // >= 0 et <= nbrPlaceInitial moins les places réservées
}

// ---------- Réservation de covoiturage ----------
export interface ReservationCovoiturage {
  id: number;
  covoiturage: Covoiturage;
  /** Passager : résumé seulement, le conducteur ne voit ni son email, ni son adresse, ni ses rôles. */
  utilisateur: UtilisateurResume;
  statut: StatutReservation;
}
export interface CreerReservationCovoiturageRequest {
  covoiturageId: number;
}
export interface AnnulerReservationCovoiturageRequest {
  reservationId: number;
}
