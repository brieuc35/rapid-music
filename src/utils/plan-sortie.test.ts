/* -------------------------------------------------------------------------- */
/*  Tests du plan de sortie                                                    */
/*                                                                            */
/*    npm test                                                                 */
/*                                                                            */
/*  Ce qui est éprouvé ici tient en une phrase : une sortie se décale toujours, */
/*  et le plan doit se décaler avec elle sans que personne n'y touche. Le reste */
/*  — ce qui est en retard, ce qu'il faut faire en premier — en découle.        */
/* -------------------------------------------------------------------------- */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  avancement,
  dateEtape,
  idEtape,
  joursEntre,
  MODELE,
  modeleDepuis,
  parPhase,
  PHASES,
  planNeuf,
  prochaineEtape,
  retard,
  type ReleaseStep,
} from './plan-sortie.js'

const SORTIE = '2027-01-22'

/** Une étape, que chaque test déforme à sa guise. */
function etape(modif: Partial<ReleaseStep> = {}): ReleaseStep {
  return {
    id: 'e1',
    title: 'Pitch éditorial Spotify',
    offset: -28,
    phase: 'Droits et plateformes',
    why: '',
    done: false,
    doneAt: '',
    remind: 7,
    ...modif,
  }
}

/* -------------------------------------------------------------------------- */
/*  Les dates, déduites de la sortie                                           */
/* -------------------------------------------------------------------------- */

test('une étape se place avant la sortie', () => {
  assert.equal(dateEtape(SORTIE, -28), '2026-12-25')
})

test('une étape se place après la sortie, et le jour même', () => {
  assert.equal(dateEtape(SORTIE, 30), '2027-02-21')
  assert.equal(dateEtape(SORTIE, 0), SORTIE)
})

test('le décalage traverse les mois et les années', () => {
  //  Le cas qui casse les calculs écrits à la main.
  assert.equal(dateEtape('2027-01-05', -10), '2026-12-26')
  assert.equal(dateEtape('2028-03-01', -1), '2028-02-29', 'année bissextile')
})

test('déplacer la sortie déplace toutes les étapes, sans rien y toucher', () => {
  //  C'est la raison d'être de l'onglet. Le plan est inchangé ; seules les
  //  dates rendues bougent, parce qu'elles sont calculées et non enregistrées.
  const plan = planNeuf()
  const avant = plan.map((e) => dateEtape(SORTIE, e.offset))
  const apres = plan.map((e) => dateEtape('2027-02-12', e.offset))

  assert.equal(avant.length, apres.length)
  for (const [i, d] of avant.entries()) {
    assert.equal(joursEntre(d, apres[i]), 21, `l'étape ${i} n'a pas suivi la sortie`)
  }
})

test('une date illisible ne fait rien exploser', () => {
  assert.equal(dateEtape('', -28), '')
  assert.equal(dateEtape('pas une date', -28), '')
})

/* -------------------------------------------------------------------------- */
/*  Le retard                                                                  */
/* -------------------------------------------------------------------------- */

test('une étape dont l’échéance est passée est en retard', () => {
  assert.equal(retard(etape(), SORTIE, '2026-12-31'), 6)
})

test('une étape à venir n’est pas en retard', () => {
  assert.equal(retard(etape(), SORTIE, '2026-12-20'), 0)
})

test('une étape cochée n’est jamais en retard', () => {
  //  Elle est faite. Le lui rappeler ne servirait qu'à décourager.
  assert.equal(retard(etape({ done: true }), SORTIE, '2027-06-01'), 0)
})

test('le jour de l’échéance ne compte pas comme un retard', () => {
  assert.equal(retard(etape(), SORTIE, '2026-12-25'), 0)
})

/* -------------------------------------------------------------------------- */
/*  Ce qu'il faut faire en premier                                             */
/* -------------------------------------------------------------------------- */

test('le retard le plus ancien passe devant', () => {
  //  C'est lui qui risque de ne plus être rattrapable.
  const plan = [
    etape({ id: 'a', title: 'Dossier de presse', offset: -25 }),
    etape({ id: 'b', title: 'Pitch Spotify', offset: -28 }),
  ]
  assert.equal(prochaineEtape(plan, SORTIE, '2026-12-31')?.id, 'b')
})

test('sans retard, c’est la prochaine échéance', () => {
  const plan = [
    etape({ id: 'a', offset: -7 }),
    etape({ id: 'b', offset: -21 }),
  ]
  assert.equal(prochaineEtape(plan, SORTIE, '2026-12-01')?.id, 'b')
})

test('une étape cochée n’est jamais proposée', () => {
  const plan = [etape({ id: 'a', offset: -28, done: true }), etape({ id: 'b', offset: -7 })]
  assert.equal(prochaineEtape(plan, SORTIE, '2026-12-31')?.id, 'b')
})

test('un plan entièrement coché ne propose rien', () => {
  //  Et c'est un bon moment pour n'afficher aucun encadré.
  assert.equal(prochaineEtape([etape({ done: true })], SORTIE, '2027-01-01'), null)
  assert.equal(prochaineEtape([], SORTIE, '2027-01-01'), null)
})

/* -------------------------------------------------------------------------- */
/*  L'avancement                                                               */
/* -------------------------------------------------------------------------- */

test('l’avancement compte les faites, les retards et le reste', () => {
  const plan = [
    etape({ id: 'a', offset: -60, done: true }),
    etape({ id: 'b', offset: -28 }),
    etape({ id: 'c', offset: -7 }),
    etape({ id: 'd', offset: 30 }),
  ]
  const a = avancement(plan, SORTIE, '2026-12-31')
  assert.deepEqual(
    { faites: a.faites, total: a.total, enRetard: a.enRetard, aVenir: a.aVenir },
    { faites: 1, total: 4, enRetard: 1, aVenir: 2 },
  )
  assert.equal(a.part, 0.25)
})

test('un plan vide ne divise pas par zéro', () => {
  const a = avancement([], SORTIE, '2026-12-31')
  assert.equal(a.part, 0)
  assert.equal(a.total, 0)
})

/* -------------------------------------------------------------------------- */
/*  Le plan sur mesure                                                         */
/* -------------------------------------------------------------------------- */

test('un plan neuf reprend le modèle, rien de coché', () => {
  const plan = planNeuf()
  assert.equal(plan.length, MODELE.length)
  assert.equal(plan.every((e) => !e.done), true)
  assert.equal(plan.every((e) => e.id !== ''), true)
})

test('deux plans ne partagent aucune étape', () => {
  //  Sans copie, tailler le plan de « Gravité » retaillerait celui d'« Horizon ».
  const a = planNeuf()
  const b = planNeuf()
  a[0].title = 'Modifié'
  a[0].done = true
  assert.notEqual(b[0].title, 'Modifié')
  assert.equal(b[0].done, false)
  assert.notEqual(a[0].id, b[0].id)
})

test('chaque identifiant d’étape est unique', () => {
  const ids = new Set(Array.from({ length: 200 }, () => idEtape()))
  assert.equal(ids.size, 200)
})

test('le modèle gardé oublie l’avancement mais garde l’ordre', () => {
  const plan = [
    etape({ id: 'a', title: 'Deuxième', offset: -7, done: true, doneAt: '2026-12-01' }),
    etape({ id: 'b', title: 'Première', offset: -28 }),
  ]
  const m = modeleDepuis(plan)
  assert.deepEqual(m.map((e) => e.title), ['Première', 'Deuxième'])
  assert.equal('done' in m[0], false, 'le modèle ne doit pas porter d’avancement')
  assert.equal('id' in m[0], false, 'ni les identifiants d’une sortie passée')
})

test('un modèle sur mesure fait un plan sur mesure', () => {
  const m = modeleDepuis([etape({ title: 'Relancer le tourneur', offset: -40 })])
  const plan = planNeuf(m)
  assert.equal(plan.length, 1)
  assert.equal(plan[0].title, 'Relancer le tourneur')
  assert.equal(plan[0].done, false)
})

/* -------------------------------------------------------------------------- */
/*  Le rangement par phase                                                     */
/* -------------------------------------------------------------------------- */

test('une phase range ses étapes par échéance, pas par ordre de saisie', () => {
  //  Une étape ajoutée à la main doit se glisser à sa place dans la
  //  chronologie, et non s'empiler à la fin.
  const plan = [
    etape({ id: 'tard', offset: -7, phase: 'Promotion' }),
    etape({ id: 'tot', offset: -25, phase: 'Promotion' }),
    etape({ id: 'ailleurs', offset: -1, phase: 'Préparation' }),
  ]
  assert.deepEqual(parPhase(plan, 'Promotion').map((e) => e.id), ['tot', 'tard'])
})

test('le modèle livré couvre les quatre phases', () => {
  for (const p of PHASES) {
    assert.ok(MODELE.some((e) => e.phase === p), `aucune étape en « ${p} »`)
  }
})

test('le pitch Spotify reste à 28 jours', () => {
  //  Ce n'est pas un arrondi de confort : en deçà de 7 jours, Spotify n'examine
  //  plus le pitch. Le modèle garde la marge qui rend l'étape rattrapable.
  const pitch = MODELE.find((e) => e.title.includes('Spotify'))
  assert.ok(pitch)
  assert.equal(pitch.offset, -28)
})
