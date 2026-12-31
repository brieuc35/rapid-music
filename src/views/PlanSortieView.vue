<template>
  <div class="page">
    <PageHeader
      title="Plan de sortie"
      subtitle="Ce qu'il reste à faire avant — et après — chaque sortie."
    >
      <template v-if="sortie && sortie.steps?.length" #actions>
        <button class="btn btn--primary" @click="ouvrirNouvelle">
          <Icon name="plus" /> Ajouter une étape
        </button>
      </template>
    </PageHeader>

    <ProGate
      title="Ne ratez plus une date qui compte"
      lead="Le plan de sortie place les étapes d'une sortie autour de sa date, et vous dit ce qui est en retard pendant qu'il est encore temps."
      :features="[
        'Un rétroplanning complet par sortie, de la préparation au bilan',
        'Les échéances qui ne se rattrapent pas : pitch éditorial, déclarations',
        'Entièrement modifiable : ajoutez, retirez et déplacez vos propres étapes',
        'Déplacez la sortie, les étapes suivent toutes seules',
      ]"
    >
      <!--  Dit d'emblée que rien n'est imposé. C'est la première question que
            se pose quelqu'un devant une liste de dix-sept étapes écrites par
            quelqu'un d'autre, et y répondre en haut de page évite qu'il la
            referme en se disant que ça ne lui correspond pas. -->
      <div class="sur-mesure">
        <span class="sur-mesure__ico"><Icon name="edit" /></span>
        <p>
          <b>Ce plan est le vôtre.</b> Le modèle de départ n'est qu'une proposition :
          renommez, déplacez, supprimez les étapes, ajoutez les vôtres. Vous pouvez
          ensuite le garder comme modèle pour vos prochaines sorties.
        </p>
      </div>

      <!-- Aucune sortie enregistrée : il n'y a rien à planifier. -->
      <div v-if="!sorties.length" class="vide">
        <span class="vide__ico"><Icon name="release" /></span>
        <h2>Aucune sortie pour l'instant</h2>
        <p>
          Le plan se construit autour de la date d'une sortie. Créez-en une, et ses
          étapes se placeront toutes seules.
        </p>
        <RouterLink to="/sorties" class="btn btn--primary">
          <Icon name="release" /> Aller aux sorties
        </RouterLink>
      </div>

      <template v-else>
        <!-- Le choix de la sortie -->
        <div class="choix">
          <button
            v-for="r in sorties"
            :key="r.id"
            class="chip"
            :class="{ 'chip--actif': r.id === choisie, 'chip--passee': estPassee(r) }"
            @click="choisie = r.id"
          >
            {{ r.title }}
            <span class="chip__date">{{ etiquetteDate(r) }}</span>
          </button>
        </div>

        <template v-if="sortie">
          <!-- Pas encore de plan : on laisse choisir le point de départ. -->
          <div v-if="!sortie.steps?.length" class="vide">
            <span class="vide__ico"><Icon name="calendar" /></span>
            <h2>Construire le plan de « {{ sortie.title }} »</h2>

            <!--  Une sortie déjà parue ne se prépare plus : lui proposer
                  seize étapes dont quinze seraient en retard à la seconde où
                  on les crée découragerait pour rien. Le plan reste possible —
                  relance presse, déclaration SPPF, bilan des trente jours se
                  font après —, mais on dit d'abord ce qu'il en est. -->
            <p v-if="estPassee(sortie)">
              <b>Cette sortie est déjà parue</b>, le {{ formatDate(sortie.date) }}. Un plan
              sert surtout avant : les étapes de préparation apparaîtraient toutes en
              retard. Il reste utile pour ce qui se passe après — relance presse,
              déclaration des droits voisins, bilan.
            </p>
            <p v-else>
              Le modèle couvre {{ MODELE.length }} étapes, du mastering au bilan des
              trente premiers jours. Vous pourrez tout modifier ensuite.
            </p>

            <div class="vide__boutons">
              <button class="btn btn--primary" @click="creer(true)">
                <Icon name="spark" /> Partir du modèle
              </button>
              <button class="btn btn--subtle" @click="creer(false)">
                <Icon name="plus" /> Partir de zéro
              </button>
            </div>
            <RouterLink v-if="estPassee(sortie)" to="/sorties" class="vide__lien">
              Créer plutôt une sortie à venir
            </RouterLink>
          </div>

          <template v-else>
            <!-- La carte de tête -->
            <div class="hero">
              <div class="hero__haut">
                <div class="hero__ident">
                  <h2 class="hero__titre">{{ sortie.title }}</h2>
                  <p class="hero__meta">
                    {{ sortie.type }} · sortie le {{ formatDate(sortie.date, LONG) }}
                  </p>
                </div>
                <div class="compte" :class="{ 'compte--passee': joursRestants < 0 }">
                  <b>{{ Math.abs(joursRestants) }}</b>
                  <span>{{ joursRestants < 0 ? 'JOURS PASSÉS' : 'JOURS' }}</span>
                </div>
              </div>

              <div class="jauge">
                <div class="jauge__barre">
                  <div class="jauge__plein" :style="{ width: `${Math.round(etat.part * 100)}%` }"></div>
                </div>
                <div class="jauge__texte">
                  <span>{{ etat.faites }} étape{{ etat.faites > 1 ? 's' : '' }} sur {{ etat.total }}</span>
                  <span>
                    <template v-if="etat.enRetard">{{ etat.enRetard }} en retard · </template>
                    {{ etat.aVenir }} à venir
                  </span>
                </div>
              </div>

              <!--  L'encadré ne dit pas seulement qu'on est en retard : il dit
                    s'il est encore temps, et jusqu'à quand. Un retard
                    rattrapable et un retard définitif ne demandent pas la même
                    réaction. -->
              <div v-if="suivante" class="alerte" :class="{ 'alerte--calme': !retardSuivante }">
                <Icon :name="retardSuivante ? 'bell' : 'spark'" class="alerte__ico" />
                <div>
                  <b>
                    <template v-if="retardSuivante">
                      « {{ suivante.title }} » devait être fait il y a
                      {{ retardSuivante }} jour{{ retardSuivante > 1 ? 's' : '' }}
                    </template>
                    <template v-else>
                      Prochaine étape : {{ suivante.title }}
                    </template>
                  </b>
                  <p>
                    {{ suivante.why || 'Échéance le ' + formatDate(dateDe(suivante), LONG) + '.' }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Les phases -->
            <div v-for="phase in PHASES" :key="phase" class="phase">
              <template v-if="parPhase(sortie.steps, phase).length">
                <h3 class="phase__titre">
                  {{ phase }}
                  <span class="phase__compte">
                    {{ parPhase(sortie.steps, phase).filter((e) => e.done).length }}
                    sur {{ parPhase(sortie.steps, phase).length }}
                  </span>
                </h3>
                <div class="liste">
                  <div
                    v-for="e in parPhase(sortie.steps, phase)"
                    :key="e.id"
                    class="etape"
                    :class="{ 'etape--faite': e.done, 'etape--retard': retard(e, sortie.date) > 0 }"
                  >
                    <!--  Une vraie case à cocher : le clavier et les lecteurs
                          d'écran la reconnaissent sans qu'on réexplique ce
                          qu'elle fait. -->
                    <label class="coche">
                      <input type="checkbox" :checked="e.done" @change="basculer(e)" />
                      <span><Icon name="check" /></span>
                    </label>

                    <button class="etape__corps" @click="ouvrir(e)">
                      <span class="etape__titre">{{ e.title }}</span>
                      <span v-if="e.why" class="etape__pourquoi">{{ e.why }}</span>
                      <span class="etape__bas">
                        <span class="date">{{ formatDate(dateDe(e)) }}</span>
                        <span v-if="retard(e, sortie.date) > 0" class="etiq etiq--retard">
                          En retard de {{ retard(e, sortie.date) }} j
                        </span>
                        <span v-if="e.remind !== SANS_RAPPEL && !e.done" class="etiq etiq--rappel">
                          <Icon name="bell" /> {{ libelleRappel(e.remind) }}
                        </span>
                      </span>
                    </button>

                    <Icon name="edit" class="etape__crayon" />
                  </div>
                </div>
              </template>
            </div>

            <!-- Le pied : modèle et remise à zéro -->
            <div class="pied">
              <p class="pied__texte">
                Les dates se déduisent de la date de sortie : déplacez « {{ sortie.title }} »
                dans l'onglet Sorties, et les {{ etat.total }} étapes suivent.
              </p>
              <div class="pied__actions">
                <button class="btn btn--subtle btn--sm" @click="garderCommeModele">
                  <Icon name="bookmark" /> Garder comme modèle
                </button>
                <button class="btn btn--subtle btn--sm" @click="aSupprimer = 'plan'">
                  <Icon name="trash" /> Effacer ce plan
                </button>
              </div>
              <p v-if="motModele" class="pied__ok">{{ motModele }}</p>
            </div>
          </template>
        </template>
      </template>

      <!-- La fiche d'une étape -->
      <Modal
        :open="!!brouillon"
        :title="nouvelle ? 'Nouvelle étape' : 'Modifier l’étape'"
        @close="brouillon = null"
      >
        <template v-if="brouillon">
          <div class="field">
            <label for="p-titre">Intitulé</label>
            <input id="p-titre" v-model="brouillon.title" maxlength="90" placeholder="Ex : relancer le tourneur" />
          </div>

          <div class="field--row">
            <div class="field">
              <label for="p-phase">Phase</label>
              <select id="p-phase" v-model="brouillon.phase">
                <option v-for="p in PHASES" :key="p">{{ p }}</option>
              </select>
            </div>
            <div class="field">
              <label for="p-quand">Quand</label>
              <select id="p-quand" v-model="quand">
                <option value="avant">Avant la sortie</option>
                <option value="jour">Le jour de la sortie</option>
                <option value="apres">Après la sortie</option>
              </select>
            </div>
            <div v-if="quand !== 'jour'" class="field">
              <label for="p-jours">Combien de jours</label>
              <input id="p-jours" v-model.number="jours" type="number" min="1" max="365" />
            </div>
          </div>

          <!--  La date calculée, affichée en direct : c'est elle qui rend le
                décalage compréhensible. « Trente-cinq jours avant » ne parle à
                personne ; « le 18 décembre » si. -->
          <p v-if="sortie" class="apercu">
            <Icon name="calendar" />
            Cette étape tombera le <b>{{ formatDate(dateDe(brouillon), LONG) }}</b>
          </p>

          <div class="field">
            <label for="p-rappel">Rappel</label>
            <select id="p-rappel" v-model.number="brouillon.remind">
              <option :value="SANS_RAPPEL">Aucun</option>
              <option :value="0">Le jour même</option>
              <option v-for="n in [1, 2, 3, 5, 7, 14]" :key="n" :value="n">
                {{ n }} jour{{ n > 1 ? 's' : '' }} avant
              </option>
            </select>
          </div>

          <div class="field" style="margin-bottom: 0">
            <label for="p-pourquoi">Pourquoi (facultatif)</label>
            <textarea
              id="p-pourquoi"
              v-model="brouillon.why"
              rows="2"
              placeholder="Ce qu'il faut savoir sur cette étape"
            />
          </div>
        </template>

        <template #footer>
          <button v-if="!nouvelle" class="btn btn--danger" @click="aSupprimer = 'etape'">
            <Icon name="trash" /> Supprimer
          </button>
          <button class="btn btn--subtle" @click="brouillon = null">Annuler</button>
          <button class="btn btn--primary" :disabled="!brouillon?.title.trim()" @click="enregistrer">
            <Icon name="check" /> Enregistrer
          </button>
        </template>
      </Modal>

      <ConfirmDialog
        :open="aSupprimer === 'etape'"
        :label="`l’étape « ${brouillon?.title} »`"
        @confirm="supprimerEtape"
        @cancel="aSupprimer = null"
      />
      <ConfirmDialog
        :open="aSupprimer === 'plan'"
        :label="`les ${etat.total} étapes du plan de « ${sortie?.title} »`"
        @confirm="effacerPlan"
        @cancel="aSupprimer = null"
      />
    </ProGate>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import ProGate from '@/components/ProGate.vue'
import Icon from '@/components/Icon.vue'
import Modal from '@/components/Modal.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { store } from '@/store'
import { formatDate } from '@/utils/format'
import type { Release } from '@/store/types'
import {
  aujourdhui,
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
  SANS_RAPPEL,
  type ReleaseStep,
} from '@/utils/plan-sortie'

const LONG: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }

/*  Les sorties datées, la plus proche de la date de sortie en tête. Une sortie
 *  sans date n'a pas de plan possible : tout s'y calcule à partir d'elle. */
const sorties = computed(() =>
  store.releases.filter((r) => r.date).sort((a, b) => b.date.localeCompare(a.date)),
)

const choisie = ref('')

/*  La sortie mise en avant à l'ouverture : la prochaine à paraître, ou à
 *  défaut la dernière parue. C'est celle sur laquelle on a quelque chose à
 *  faire ; ouvrir sur un album publié il y a deux ans ne servirait personne. */
watch(
  sorties,
  (liste) => {
    if (choisie.value && liste.some((r) => r.id === choisie.value)) return
    const jour = aujourdhui()
    const aVenir = [...liste].filter((r) => r.date >= jour).sort((a, b) => a.date.localeCompare(b.date))
    choisie.value = (aVenir[0] ?? liste[0])?.id ?? ''
  },
  { immediate: true },
)

const sortie = computed(() => sorties.value.find((r) => r.id === choisie.value) ?? null)

function estPassee(r: Release) {
  return r.date < aujourdhui()
}

function etiquetteDate(r: Release) {
  return formatDate(r.date, { day: 'numeric', month: 'short' })
}

const joursRestants = computed(() =>
  sortie.value ? joursEntre(aujourdhui(), sortie.value.date) : 0,
)

const etat = computed(() =>
  sortie.value?.steps?.length
    ? avancement(sortie.value.steps, sortie.value.date)
    : { faites: 0, total: 0, enRetard: 0, aVenir: 0, part: 0 },
)

const suivante = computed(() =>
  sortie.value?.steps?.length ? prochaineEtape(sortie.value.steps, sortie.value.date) : null,
)

const retardSuivante = computed(() =>
  suivante.value && sortie.value ? retard(suivante.value, sortie.value.date) : 0,
)

function dateDe(e: ReleaseStep) {
  return sortie.value ? dateEtape(sortie.value.date, e.offset) : ''
}

function libelleRappel(n: number) {
  if (n === 0) return 'Le jour même'
  return `J-${n}`
}

/* -------------------------------------------------------------------------- */
/*  Créer et modifier                                                          */
/* -------------------------------------------------------------------------- */

function creer(depuisModele: boolean) {
  if (!sortie.value) return
  /*  Le modèle de l'artiste s'il en a gardé un, celui de l'application sinon. */
  const modele = store.releasePlan?.length ? modeleDepuis(store.releasePlan) : MODELE
  sortie.value.steps = depuisModele ? planNeuf(modele) : []
  if (!depuisModele) ouvrirNouvelle()
}

function basculer(e: ReleaseStep) {
  e.done = !e.done
  e.doneAt = e.done ? new Date().toISOString() : ''
}

/*  L'étape en cours de modification, et son décalage décomposé en deux champs
 *  compréhensibles : un sens et un nombre de jours. Un entier signé serait
 *  plus court à écrire et incompréhensible à l'usage. */
const brouillon = ref<ReleaseStep | null>(null)
const nouvelle = ref(false)
const quand = ref<'avant' | 'jour' | 'apres'>('avant')
const jours = ref(7)

watch([quand, jours], () => {
  if (!brouillon.value) return
  const n = Math.max(1, Math.min(365, Math.round(jours.value || 1)))
  brouillon.value.offset = quand.value === 'jour' ? 0 : quand.value === 'avant' ? -n : n
})

function ouvrir(e: ReleaseStep) {
  nouvelle.value = false
  brouillon.value = { ...e }
  quand.value = e.offset === 0 ? 'jour' : e.offset < 0 ? 'avant' : 'apres'
  jours.value = Math.abs(e.offset) || 7
}

function ouvrirNouvelle() {
  nouvelle.value = true
  brouillon.value = {
    id: idEtape(),
    title: '',
    offset: -7,
    phase: 'Promotion',
    why: '',
    done: false,
    doneAt: '',
    remind: 3,
  }
  quand.value = 'avant'
  jours.value = 7
}

function enregistrer() {
  const b = brouillon.value
  if (!b || !sortie.value || !b.title.trim()) return
  b.title = b.title.trim()

  const liste = sortie.value.steps ?? (sortie.value.steps = [])
  const i = liste.findIndex((e) => e.id === b.id)
  if (i === -1) liste.push({ ...b })
  else liste[i] = { ...b }

  brouillon.value = null
}

/* -------------------------------------------------------------------------- */
/*  Supprimer                                                                  */
/* -------------------------------------------------------------------------- */

const aSupprimer = ref<'etape' | 'plan' | null>(null)

function supprimerEtape() {
  const b = brouillon.value
  if (b && sortie.value?.steps) {
    sortie.value.steps = sortie.value.steps.filter((e) => e.id !== b.id)
  }
  aSupprimer.value = null
  brouillon.value = null
}

function effacerPlan() {
  if (sortie.value) sortie.value.steps = []
  aSupprimer.value = null
}

/* -------------------------------------------------------------------------- */
/*  Le modèle de l'artiste                                                     */
/* -------------------------------------------------------------------------- */

const motModele = ref('')

function garderCommeModele() {
  if (!sortie.value?.steps?.length) return
  store.releasePlan = planNeuf(modeleDepuis(sortie.value.steps))
  motModele.value = `Modèle enregistré : vos prochaines sorties partiront de ces ${sortie.value.steps.length} étapes.`
  window.setTimeout(() => (motModele.value = ''), 6000)
}
</script>

<style scoped>
/* Le bandeau « ce plan est le vôtre » */
.sur-mesure {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  background: var(--brand-gradient-soft);
  border-radius: var(--radius);
  padding: 14px 16px;
  margin-bottom: 16px;
}
.sur-mesure__ico {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 9px;
  background: var(--brand-gradient);
  color: #fff;
}
.sur-mesure__ico svg {
  width: 16px;
  height: 16px;
}
.sur-mesure p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--text-soft);
}
.sur-mesure b {
  color: var(--text);
}

/* Les écrans vides */
.vide {
  background: var(--surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: 34px 24px;
  text-align: center;
}
.vide__ico {
  display: inline-grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: var(--brand-gradient);
  color: #fff;
}
.vide__ico svg {
  width: 25px;
  height: 25px;
}
.vide h2 {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 14px 0 6px;
}
.vide p {
  color: var(--text-soft);
  font-size: 14px;
  line-height: 1.6;
  max-width: 420px;
  margin: 0 auto 20px;
}
.vide__boutons {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}
.vide__lien {
  display: inline-block;
  margin-top: 16px;
  font-size: 13px;
  color: var(--violet-600);
  text-decoration: underline;
}
.vide b {
  color: var(--text);
}

/* Le choix de la sortie */
.choix {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.chip {
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  border-radius: 999px;
  padding: 7px 14px;
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-soft);
  cursor: pointer;
  max-width: 100%;
}
.chip__date {
  font-weight: 500;
  font-size: 12.5px;
  opacity: 0.75;
}
.chip--actif {
  background: var(--violet-600);
  border-color: var(--violet-600);
  color: #fff;
}
.chip--passee:not(.chip--actif) {
  color: var(--text-muted);
  font-weight: 500;
}

/* La carte de tête */
.hero {
  background: var(--surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: 22px;
  margin-bottom: 4px;
}
/* Pas de `flex-wrap` : le compte à rebours tient à droite du titre même sur un
   téléphone, et passer à la ligne le laissait flotter seul à gauche. */
.hero__haut {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
}
.hero__ident {
  min-width: 0;
}
.hero__titre {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0;
}
.hero__meta {
  color: var(--text-soft);
  font-size: 13.5px;
  margin: 5px 0 0;
}
.compte {
  background: var(--brand-gradient);
  color: #fff;
  border-radius: var(--radius);
  padding: 11px 15px;
  text-align: center;
  flex: none;
}
.compte--passee {
  background: var(--text-muted);
}
.compte b {
  display: block;
  font-size: 23px;
  font-weight: 800;
  line-height: 1.1;
}
.compte span {
  font-size: 10.5px;
  opacity: 0.92;
  letter-spacing: 0.02em;
}

.jauge {
  margin-top: 18px;
}
.jauge__barre {
  height: 9px;
  border-radius: 99px;
  background: var(--violet-100);
  overflow: hidden;
}
.jauge__plein {
  height: 100%;
  background: var(--brand-gradient);
  border-radius: 99px;
  transition: width 0.3s;
}
.jauge__texte {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  color: var(--text-muted);
  margin-top: 7px;
}

.alerte {
  display: flex;
  gap: 11px;
  align-items: flex-start;
  background: var(--red-bg);
  border-radius: var(--radius);
  padding: 13px 15px;
  margin-top: 16px;
}
.alerte--calme {
  background: var(--violet-50);
}
.alerte__ico {
  width: 19px;
  height: 19px;
  flex: none;
  color: var(--red);
  margin-top: 1px;
}
.alerte--calme .alerte__ico {
  color: var(--violet-600);
}
.alerte b {
  display: block;
  color: var(--red);
  font-size: 14px;
  line-height: 1.45;
  margin-bottom: 3px;
}
.alerte--calme b {
  color: var(--violet-700);
}
.alerte p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--text-soft);
}

/* Les phases */
.phase {
  margin-top: 22px;
}
.phase__titre {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 0 0 10px;
  padding: 0 4px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.phase__compte {
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  font-size: 12.5px;
}

.liste {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}
.etape {
  display: flex;
  gap: 12px;
  padding: 13px 14px;
  border-bottom: 1px solid var(--border);
  align-items: flex-start;
}
.etape:last-child {
  border-bottom: 0;
}

.coche {
  position: relative;
  width: 21px;
  height: 21px;
  flex: none;
  margin-top: 2px;
  cursor: pointer;
}
.coche input {
  position: absolute;
  opacity: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  cursor: pointer;
}
.coche span {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  border-radius: 7px;
  border: 1.6px solid var(--border-strong);
  background: var(--surface);
}
.coche svg {
  width: 13px;
  height: 13px;
  color: #fff;
  opacity: 0;
}
.etape--faite .coche span {
  background: var(--green);
  border-color: var(--green);
}
.etape--faite .coche svg {
  opacity: 1;
}
.etape--retard .coche span {
  border-color: var(--red);
}
.coche input:focus-visible + span {
  box-shadow: 0 0 0 3px var(--violet-100);
}

/* Le corps est un bouton : toucher l'étape ouvre sa fiche. */
.etape__corps {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.etape__titre {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--text);
}
.etape--faite .etape__titre {
  color: var(--text-muted);
  font-weight: 500;
  text-decoration: line-through;
  text-decoration-color: var(--border-strong);
}
.etape__pourquoi {
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--text-soft);
}
.etape__bas {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 3px;
}
.date {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-soft);
}
.etape--retard .date {
  color: var(--red);
}
.etiq {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 99px;
}
.etiq svg {
  width: 11px;
  height: 11px;
}
.etiq--retard {
  background: var(--red-bg);
  color: var(--red);
}
.etiq--rappel {
  background: var(--surface-2);
  color: var(--text-muted);
  border: 1px solid var(--border);
}
.etape__crayon {
  width: 15px;
  height: 15px;
  flex: none;
  color: var(--text-muted);
  margin-top: 5px;
  opacity: 0.6;
}

/* La date calculée, dans la fiche d'une étape */
.apercu {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--violet-50);
  border-radius: var(--radius-sm);
  padding: 10px 13px;
  margin: 0 0 16px;
  font-size: 13.5px;
  color: var(--text-soft);
}
.apercu svg {
  width: 15px;
  height: 15px;
  flex: none;
  color: var(--violet-600);
}
.apercu b {
  color: var(--text);
}

/* Le pied */
.pied {
  margin-top: 24px;
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-card);
  padding: 16px;
}
.pied__texte {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-soft);
}
.pied__actions {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
}
.pied__ok {
  margin: 12px 0 0;
  background: var(--green-bg);
  color: var(--green);
  border-radius: var(--radius-sm);
  padding: 9px 12px;
  font-size: 13px;
  line-height: 1.5;
}
</style>
