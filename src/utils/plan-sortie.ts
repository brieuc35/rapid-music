/* -------------------------------------------------------------------------- */
/*  Le plan de sortie : ce qui se calcule sans rien afficher                    */
/*                                                                            */
/*  Une seule date est saisie — celle de la sortie, dans l'onglet Sorties — et  */
/*  les étapes se placent autour d'elle. C'est toute l'idée : un rétroplanning  */
/*  tenu à la main cesse d'être juste dès que la sortie se décale, et une       */
/*  sortie se décale toujours.                                                 */
/*                                                                            */
/*  D'où un décalage en jours plutôt qu'une date : « vingt-huit jours avant »   */
/*  reste vrai quand le 22 janvier devient le 12 février, et les dix-sept       */
/*  étapes suivent sans qu'on y touche.                                        */
/*                                                                            */
/*  Rien ici ne connaît Vue ni le réseau : ces fonctions décident ce qui est en */
/*  retard, ce qui vient ensuite et à quelle date — c'est-à-dire tout ce qui    */
/*  serait pénible à vérifier à l'écran.                                       */
/* -------------------------------------------------------------------------- */

/** Les quatre temps d'une sortie. L'ordre est celui de l'affichage. */
export const PHASES = [
  'Préparation',
  'Droits et plateformes',
  'Promotion',
  'Le jour J et après',
] as const

export type StepPhase = (typeof PHASES)[number]

/** Une étape du plan, telle qu'elle est enregistrée. */
export interface ReleaseStep {
  id: string
  title: string
  /**
   * Décalage en jours par rapport à la date de sortie : négatif avant, positif
   * après, zéro le jour même.
   */
  offset: number
  phase: StepPhase
  /** Pourquoi cette étape existe. Vide si elle se passe d'explication. */
  why: string
  done: boolean
  /** Date ISO où elle a été cochée, vide sinon. */
  doneAt: string
  /**
   * Rappel : nombre de jours **avant l'échéance**. `-1` veut dire aucun.
   *
   * Enregistré dès maintenant, même si rien ne le lit encore : le jour où les
   * rappels seront envoyés, les plans déjà bâtis les porteront. L'inverse —
   * ajouter le champ après coup — obligerait chaque artiste à repasser sur ses
   * dix-sept étapes.
   */
  remind: number
}

/** Aucun rappel pour cette étape. */
export const SANS_RAPPEL = -1

/* -------------------------------------------------------------------------- */
/*  Le modèle livré                                                            */
/*                                                                            */
/*  Il n'est qu'un point de départ : chaque artiste le taille à sa mesure, et  */
/*  les étapes d'une sortie lui appartiennent dès qu'elle est créée. Un        */
/*  musicien qui ne fait jamais de clip retire la ligne ; un autre ajoute      */
/*  « envoyer aux salles pour le booking ».                                    */
/*                                                                            */
/*  Les décalages ne sont pas des arrondis de confort. J-28 est la limite      */
/*  au-delà de laquelle un pitch éditorial Spotify n'est plus examiné ;        */
/*  J-35 laisse au distributeur le temps de pousser le titre avant cette       */
/*  date-là. Les déplacer n'est pas interdit, mais ce n'est pas anodin.        */
/* -------------------------------------------------------------------------- */

type Modele = Omit<ReleaseStep, 'id' | 'done' | 'doneAt'>

export const MODELE: Modele[] = [
  { title: 'Mastering terminé', offset: -60, phase: 'Préparation', why: '', remind: 7 },
  {
    title: 'Pochette finalisée',
    offset: -45,
    phase: 'Préparation',
    why: 'Carrée, 3000 × 3000 pixels minimum, sans logo de plateforme.',
    remind: 3,
  },
  {
    title: 'Titres, crédits et métadonnées',
    offset: -42,
    phase: 'Préparation',
    why: 'Orthographe des featurings, noms des auteurs et compositeurs : ils ne se corrigent plus après la mise en ligne.',
    remind: 3,
  },
  {
    title: 'Envoi au distributeur',
    offset: -35,
    phase: 'Préparation',
    why: 'Sept jours d’avance sur le pitch Spotify : le titre doit déjà être chez lui pour pouvoir être proposé.',
    remind: 7,
  },

  {
    title: 'Pitch éditorial Spotify for Artists',
    offset: -28,
    phase: 'Droits et plateformes',
    why: 'La seule porte vers les playlists éditoriales. Un pitch envoyé à moins de 7 jours de la sortie n’est plus examiné.',
    remind: 7,
  },
  {
    title: 'Déclaration des œuvres à la SACEM',
    offset: -21,
    phase: 'Droits et plateformes',
    why: 'Sans déclaration, les droits d’auteur de cette sortie ne vous sont pas reversés.',
    remind: 3,
  },
  { title: 'Pre-save ouvert', offset: -21, phase: 'Droits et plateformes', why: '', remind: 3 },

  {
    title: 'Dossier de presse prêt',
    offset: -25,
    phase: 'Promotion',
    why: 'Biographie, photo haute définition, titre en écoute privée.',
    remind: 5,
  },
  { title: 'Envoi presse et radios', offset: -14, phase: 'Promotion', why: '', remind: 3 },
  {
    title: 'Playlists indépendantes et curateurs',
    offset: -14,
    phase: 'Promotion',
    why: '',
    remind: 3,
  },
  { title: 'Teasers réseaux sociaux', offset: -7, phase: 'Promotion', why: '', remind: 2 },
  { title: 'Clip ou visualiseur en ligne', offset: -3, phase: 'Promotion', why: '', remind: 2 },

  {
    title: 'Annonce : post, story, remerciements',
    offset: 0,
    phase: 'Le jour J et après',
    why: '',
    remind: 0,
  },
  {
    title: 'Relance presse et curateurs',
    offset: 7,
    phase: 'Le jour J et après',
    why: '',
    remind: 1,
  },
  {
    title: 'Déclaration SPPF / SCPP',
    offset: 15,
    phase: 'Le jour J et après',
    why: 'Les droits voisins du producteur, distincts de ceux de la SACEM. Souvent oubliés.',
    remind: 3,
  },
  {
    title: 'Bilan des 30 premiers jours',
    offset: 30,
    phase: 'Le jour J et après',
    why: '',
    remind: 1,
  },
]

/* -------------------------------------------------------------------------- */
/*  Les dates                                                                  */
/* -------------------------------------------------------------------------- */

/** Aujourd'hui, en ISO court. Isolé pour que les tests puissent s'en passer. */
export function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * La date d'une étape : la sortie, décalée de son nombre de jours.
 *
 * Le calcul se fait à midi UTC et non à minuit. Minuit se situe la veille dans
 * les fuseaux à l'ouest de Greenwich : une date rendue par ce calcul y
 * reculerait d'un jour, et une étape prévue le 22 janvier s'afficherait au 21.
 * Midi laisse douze heures de marge de chaque côté, ce qui couvre tous les
 * fuseaux habités.
 */
export function dateEtape(sortie: string, decalage: number): string {
  const d = new Date(`${sortie}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return ''
  d.setUTCDate(d.getUTCDate() + decalage)
  return d.toISOString().slice(0, 10)
}

/** Nombre de jours entre deux dates ISO, du premier au second. */
export function joursEntre(depuis: string, jusqua: string): number {
  const a = new Date(`${depuis}T12:00:00Z`).getTime()
  const b = new Date(`${jusqua}T12:00:00Z`).getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.round((b - a) / 86400000)
}

/**
 * De combien de jours cette étape est-elle en retard ? `0` si elle ne l'est pas.
 *
 * Une étape cochée n'est jamais en retard, quelle que soit sa date : elle est
 * faite, et le rappeler ne servirait qu'à décourager.
 */
export function retard(etape: ReleaseStep, sortie: string, jour = aujourdhui()): number {
  if (etape.done) return 0
  const echeance = dateEtape(sortie, etape.offset)
  if (!echeance) return 0
  return Math.max(0, joursEntre(echeance, jour))
}

/* -------------------------------------------------------------------------- */
/*  L'état d'un plan                                                           */
/* -------------------------------------------------------------------------- */

export interface Avancement {
  faites: number
  total: number
  enRetard: number
  aVenir: number
  /** Part faite, de 0 à 1. Zéro pour un plan vide, plutôt qu'une division par zéro. */
  part: number
}

export function avancement(
  etapes: ReleaseStep[],
  sortie: string,
  jour = aujourdhui(),
): Avancement {
  const faites = etapes.filter((e) => e.done).length
  const enRetard = etapes.filter((e) => retard(e, sortie, jour) > 0).length
  return {
    faites,
    total: etapes.length,
    enRetard,
    aVenir: etapes.length - faites - enRetard,
    part: etapes.length ? faites / etapes.length : 0,
  }
}

/**
 * Ce qu'il faut faire en premier.
 *
 * Les étapes en retard passent devant, la plus ancienne d'abord : c'est elle
 * qui risque de ne plus être rattrapable. À défaut, la prochaine échéance.
 *
 * Rend `null` quand tout est coché — il n'y a alors rien à mettre en avant, et
 * c'est un bon moment pour ne rien afficher du tout.
 */
export function prochaineEtape(
  etapes: ReleaseStep[],
  sortie: string,
  jour = aujourdhui(),
): ReleaseStep | null {
  const restantes = etapes.filter((e) => !e.done)
  if (!restantes.length) return null

  const enRetard = restantes
    .filter((e) => retard(e, sortie, jour) > 0)
    .sort((a, b) => a.offset - b.offset)
  if (enRetard.length) return enRetard[0]

  return [...restantes].sort((a, b) => a.offset - b.offset)[0]
}

/**
 * Les étapes d'une phase, rangées par échéance.
 *
 * Par décalage et non par ordre de saisie : une étape ajoutée à la main doit se
 * glisser à sa place dans la chronologie, pas s'empiler à la fin. C'est ce qui
 * permet d'ajouter « relancer le tourneur » sans avoir à la déplacer ensuite.
 */
export function parPhase(etapes: ReleaseStep[], phase: StepPhase): ReleaseStep[] {
  return etapes.filter((e) => e.phase === phase).sort((a, b) => a.offset - b.offset)
}

/* -------------------------------------------------------------------------- */
/*  Fabriquer un plan                                                          */
/* -------------------------------------------------------------------------- */

let compteur = 0

/** Un identifiant d'étape, unique dans la session. */
export function idEtape(): string {
  compteur += 1
  return `e${Date.now().toString(36)}${compteur.toString(36)}`
}

/**
 * Le plan d'une sortie neuve, tiré du modèle de l'artiste.
 *
 * Copié et non partagé : les étapes appartiennent à la sortie dès sa création.
 * Modifier le plan de « Gravité » ne doit rien changer à celui d'« Horizon »,
 * ni au modèle — sans quoi tailler un plan sur mesure reviendrait à retailler
 * tous les autres.
 */
export function planNeuf(modele: Modele[] = MODELE): ReleaseStep[] {
  return modele.map((m) => ({ ...m, id: idEtape(), done: false, doneAt: '' }))
}

/**
 * Le modèle à garder pour les prochaines sorties, tiré d'un plan existant.
 *
 * Ce qui a été coché ne fait pas partie du modèle : on garde la liste des
 * étapes et leurs décalages, pas l'avancement d'une sortie particulière.
 */
export function modeleDepuis(etapes: ReleaseStep[]): Modele[] {
  return etapes
    .slice()
    .sort((a, b) => a.offset - b.offset)
    .map(({ title, offset, phase, why, remind }) => ({ title, offset, phase, why, remind }))
}
