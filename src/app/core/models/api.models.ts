// Modèles de l'API Gestion des transports (backend Spring Boot, branche develop, état au 07/12/2026).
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
  utilisateur: Utilisateur;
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
  // nbrPlaceRestante et conducteur absents du DTO actuel (point C10 de l'audit)
  dateHeureDebut: IsoLocalDateTime;
  adresseDepart: Adresse;
  adresseArrivee: Adresse;
  statut: StatutCovoiturage;
  vehiculeId: number;
}
export interface CreerCovoiturageRequest {
  nbrPlaceInitial: number; // >= 1 et <= places du véhicule
  dateHeureDebut: IsoLocalDateTime;
  adresseDepart: AdresseInput;
  adresseArrivee: AdresseInput;
  vehiculeId: number;
}
export interface ModifierCovoiturageRequest extends CreerCovoiturageRequest {
  statut: StatutCovoiturage;
}
export interface ModifierPlacesCovoiturageRequest {
  nbrPlaceRestante: number; // >= 0 et <= nbrPlaceInitial
}

// ---------- Réservation de covoiturage ----------
export interface ReservationCovoiturage {
  id: number;
  covoiturage: Covoiturage;
  utilisateur: Utilisateur;
  statut: StatutReservation;
}
export interface CreerReservationCovoiturageRequest {
  covoiturageId: number;
}
export interface AnnulerReservationCovoiturageRequest {
  reservationId: number;
}
