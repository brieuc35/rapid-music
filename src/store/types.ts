import type { ReleaseStep } from '@/utils/plan-sortie'

export type { ReleaseStep }

export type ID = string

export interface Contract {
  id: ID
  title: string
  party: string // co-contractant (label, éditeur, manager…)
  type: 'Enregistrement' | 'Édition' | 'Distribution' | 'Management' | 'Booking' | 'Licence' | 'Autre'
  status: 'Actif' | 'En attente' | 'Expiré'
  startDate: string
  endDate: string
  value: number // montant / avance en €
  royaltyRate: number // % artiste
  notes: string
}

export interface Concert {
  id: ID
  venue: string
  city: string
  country: string
  date: string // ISO date
  time: string
  status: 'Confirmé' | 'Option' | 'Annoncé' | 'Terminé'
  capacity: number
  ticketsSold: number
  fee: number // cachet en €
  promoter: string
  notes: string
}

export interface Release {
  id: ID
  title: string
  type: 'Single' | 'EP' | 'Album' | 'Remix' | 'Featuring'
  date: string
  status: 'Publié' | 'Planifié' | 'Master prêt' | 'En production'
  cover: string // couleur d'accent hex pour la pochette
  streams: number
  isrc: string
  featuring: string
  notes: string
  /**
   * Le plan de sortie, propre à cette sortie-ci.
   *
   * Copié du modèle de l'artiste à la création, puis taillé à sa guise : une
   * étape ajoutée ou retirée ici ne touche ni les autres sorties ni le modèle.
   *
   * Facultatif, et il le restera : les sorties enregistrées avant l'arrivée de
   * l'onglet n'en ont pas, et le plan n'est créé qu'au moment où on l'ouvre —
   * fabriquer dix-sept étapes pour un album publié il y a deux ans n'aurait
   * aucun sens.
   */
  steps?: ReleaseStep[]
}

export interface RoyaltyEntry {
  id: ID
  platform: string
  period: string // ex "Juin 2026"
  streams: number
  amount: number // € nets
  color: string
}

export interface StudioSession {
  id: ID
  title: string
  studio: string
  date: string
  startTime: string
  endTime: string
  type: 'Enregistrement' | 'Mix' | 'Mastering' | 'Répétition' | 'Écriture' | 'Réunion' | 'Autre'
  cost: number
  engineer: string
  notes: string
}

export interface Contact {
  id: ID
  name: string
  role: string
  company: string
  /*  Ajouter une valeur ne demande aucune reprise des données existantes : les
   *  catégories déjà enregistrées figurent toujours dans la liste. C'est un
   *  renommage qui en demanderait une, comme pour les styles de musique. */
  category:
    | 'Label'
    | 'Booking'
    | 'Média'
    | 'Studio'
    | 'Management'
    | 'Équipe'
    | 'Juridique'
    | 'Autre'
  email: string
  phone: string
  favorite: boolean
  notes: string
}

export type TaskPriority = 'Haute' | 'Normale' | 'Basse'

/*  Les mêmes domaines que les onglets de l'application : une tâche naît presque
 *  toujours de quelque chose qui existe déjà — un contrat à relancer, une sortie
 *  à préparer. Ranger la tâche du même vocabulaire évite d'avoir à réexpliquer
 *  de quoi il s'agit. */
export type TaskCategory =
  | 'Concert'
  | 'Sortie'
  | 'Contrat'
  | 'Studio'
  | 'Promotion'
  | 'Administratif'
  | 'Autre'

export interface Task {
  id: ID
  title: string
  done: boolean
  /** Date ISO d'échéance, vide si la tâche n'a pas de date. */
  due: string
  priority: TaskPriority
  category: TaskCategory
  notes: string
  /**
   * Date ISO du moment où la tâche a été cochée, vide sinon.
   *
   * Sert à ranger les tâches faites de la plus récente à la plus ancienne, ce
   * que ni la date de création ni l'échéance ne permettent : on veut retrouver
   * ce qu'on vient de terminer, pas ce qui était dû en premier.
   */
  doneAt: string
}

export interface LabelInfo {
  name: string
  tagline: string
  founded: string
  location: string
  email: string
  website: string
  distribution: string
  publishing: string
  roster: { name: string; genre: string }[]
}

export interface ArtistProfile {
  stageName: string
  realName: string
  genre: string
  city: string
  /** Photo de profil encodée en data URL (vide = initiales affichées). */
  photo: string
  bio: string
  email: string
  phone: string
  instagram: string
  spotify: string
  website: string
}

/* -------------------------------------------------------------------------- */
/*  Réseau                                                                    */
/*                                                                            */
/*  Le fil appartient à un seul compte : les publications sont enregistrées    */
/*  dans le document de l'artiste et ne circulent donc pas entre utilisateurs.  */
/*  Un vrai réseau demanderait une collection commune, lisible par tous, avec   */
/*  ses propres règles de sécurité. Les comptes fournis sont une démonstration. */
/* -------------------------------------------------------------------------- */

export type PostCategory =
  | 'Certification'
  | 'Interview'
  | 'Sortie'
  | 'Industrie'
  | 'Concert'
  | 'Autre'

export interface SocialAccount {
  id: ID
  name: string
  handle: string
  /** Métier exercé : Journaliste, Label, Ingénieur du son, Booker… */
  role: string
  verified: boolean
  /** Couleur d'accent de l'avatar. */
  color: string
  /** Structure de rattachement (label, média, salle…). */
  company: string
  location: string
  /** Présentation professionnelle. */
  bio: string
  /** Compétences et domaines mis en avant. */
  specialties: string[]
  /** Nombre de relations affiché sur le profil. */
  connections: number
}

/** Nature d'une annonce publiée sur le réseau. */
export type OpportunityKind = 'Rémunéré' | 'Collaboration' | 'Bénévole'

export interface Opportunity {
  id: ID
  accountId: ID
  title: string
  /** Métier ou profil recherché. */
  role: string
  kind: OpportunityKind
  location: string
  description: string
  /** Date ISO de publication. */
  date: string
  /** Date limite de candidature, vide si aucune. */
  deadline: string
  saved: boolean
}

export interface Post {
  id: ID
  accountId: ID
  category: PostCategory
  content: string
  /** Date et heure ISO de publication. */
  date: string
  likes: number
  comments: number
  /** Aimé par l'artiste (état local). */
  liked: boolean
  /** Mis de côté pour lecture ultérieure. */
  saved: boolean
  tags: string[]
}

/* -------------------------------------------------------------------------- */
/*  Abonnement                                                                */
/*                                                                            */
/*  L'application n'a ni serveur ni prestataire de paiement : l'abonnement est */
/*  un indicateur local. Une facturation réelle exigerait un back-end.         */
/* -------------------------------------------------------------------------- */

/*  Gardé : l'écran d'accueil propose encore les deux formules, et nomme ce
 *  qu'il propose. Ce qui a disparu, c'est le `Subscription` rangé dans les
 *  données de l'artiste — une démonstration qu'il pouvait s'accorder seul. Le
 *  seul abonnement qui compte vit maintenant dans `abonnements/{uid}`, que le
 *  navigateur ne peut pas écrire. */
export type Plan = 'free' | 'pro'

export interface AppData {
  /**
   * Faux tant que l'artiste n'a pas rempli son profil d'accueil. Les données
   * déjà enregistrées avant l'arrivée de cet écran valent pour un profil fait :
   * on ne renvoie pas quelqu'un remplir ce qu'il a déjà.
   */
  onboarded: boolean
  artist: ArtistProfile
  label: LabelInfo
  contracts: Contract[]
  concerts: Concert[]
  releases: Release[]
  /**
   * Le modèle de plan de sortie de l'artiste, qui sert à garnir les sorties
   * suivantes.
   *
   * Vide tant qu'il n'a rien enregistré : c'est alors le modèle livré avec
   * l'application qui sert. Dès qu'il taille un plan à sa mesure et le garde,
   * c'est le sien qui s'applique — un musicien qui ne fait jamais de clip ne
   * doit pas retirer la même ligne à chaque sortie.
   */
  releasePlan?: ReleaseStep[]
  royalties: RoyaltyEntry[]
  studio: StudioSession[]
  contacts: Contact[]
  tasks: Task[]
  accounts: SocialAccount[]
  posts: Post[]
  opportunities: Opportunity[]
  /** Identifiants des comptes avec lesquels l'artiste est en relation. */
  following: ID[]
  /**
   * Date ISO de la dernière consultation du Réseau. Les publications
   * postérieures sont comptées comme non lues.
   */
  networkLastSeen: string
}
