<template>
  <div class="page">
    <PageHeader
      :title="`Bonjour ${store.artist.stageName} 👋`"
      subtitle="Voici l'essentiel de votre carrière aujourd'hui."
    />

    <!--  Ordre voulu : ce qui approche d'abord (les concerts), puis le
          catalogue, les contrats, et ce qui reste à faire. Les quatre mènent à
          leur onglet — une case qui ne s'ouvre sur rien invite au clic pour
          rien. -->
    <div class="grid grid--stats" style="margin-bottom: 26px">
      <RouterLink to="/concerts" class="stat stat--link">
        <div class="stat__ico" style="background: var(--violet-100); color: var(--violet-600)">
          <Icon name="concert" />
        </div>
        <div class="stat__val mono">{{ upcomingConcerts.length }}</div>
        <div class="stat__label">Concerts à venir</div>
        <div class="stat__delta">
          <Icon name="ticket" style="width: 14px; height: 14px" />
          {{ number(totalTickets) }} billets vendus
        </div>
      </RouterLink>

      <RouterLink to="/sorties" class="stat stat--link">
        <div class="stat__ico" style="background: var(--blue-bg); color: var(--blue)">
          <Icon name="release" />
        </div>
        <div class="stat__val mono">{{ compact(streamsDeLAnnee) }}</div>
        <div class="stat__label">Streams des sorties de {{ anneeEnCours }}</div>
        <div class="stat__delta">
          <Icon name="music" style="width: 14px; height: 14px" />
          {{ sortiesDeLAnnee.length }} sortie{{ sortiesDeLAnnee.length > 1 ? 's' : '' }}
          en {{ anneeEnCours }}
        </div>
      </RouterLink>

      <RouterLink to="/contrats" class="stat stat--link">
        <div class="stat__ico" style="background: var(--amber-bg); color: var(--amber)">
          <Icon name="contract" />
        </div>
        <div class="stat__val mono">{{ pendingContracts }}</div>
        <div class="stat__label">Contrats en attente</div>
        <div class="stat__delta">
          <Icon name="check" style="width: 14px; height: 14px" />
          {{ activeContracts }} actifs
        </div>
      </RouterLink>

      <RouterLink to="/taches" class="stat stat--link">
        <div class="stat__ico" style="background: var(--green-bg); color: var(--green)">
          <Icon name="check" />
        </div>
        <div class="stat__val mono">{{ openTasks.length }}</div>
        <div class="stat__label">Tâches à faire</div>
        <!-- Le retard passe devant tout le reste : c'est la seule chose qui
             demande une décision aujourd'hui. À défaut, on dit qu'il n'y en a
             pas — une ligne vide laisserait douter du calcul. -->
        <div class="stat__delta" :class="enRetard ? 'stat__delta--down' : 'stat__delta--up'">
          <Icon :name="enRetard ? 'clock' : 'check'" style="width: 14px; height: 14px" />
          {{ enRetard ? `${enRetard} en retard` : 'aucune en retard' }}
        </div>
      </RouterLink>
    </div>

    <div class="grid grid--2">
      <!-- Agenda -->
      <div class="card">
        <div class="section-head" style="padding: 18px 20px 0">
          <span class="section-head__title">Agenda</span>
          <!--  Deux actions distinctes, et c'est voulu : « Calendrier » emmène
                voir, le « + » emmène ajouter. Réunies sur un seul bouton, la
                promesse ne serait pas tenue — on annoncerait un ajout et on
                déposerait l'artiste devant une liste, à chercher le bouton une
                seconde fois. -->
          <div class="hstack" style="gap: 6px">
            <RouterLink to="/studio" class="btn btn--subtle btn--sm">Calendrier</RouterLink>
            <RouterLink
              :to="{ path: '/studio', query: { nouveau: '1' } }"
              class="btn btn--ghost btn--sm btn--ico"
              title="Ajouter un évènement"
              aria-label="Ajouter un évènement"
            >
              <Icon name="plus" />
            </RouterLink>
          </div>
        </div>
        <div class="list" style="margin-top: 8px">
          <div v-for="s in upcomingSessions.slice(0, 4)" :key="s.id" class="row">
            <div class="stat__ico" style="width: 38px; height: 38px; margin: 0; background: var(--brand-gradient-soft); color: var(--violet-600)">
              <Icon name="calendar" style="width: 18px; height: 18px" />
            </div>
            <div class="row__main">
              <div class="row__title">{{ s.title }}</div>
              <div class="row__sub">{{ s.studio }} · {{ formatDate(s.date) }} · {{ s.startTime }}</div>
            </div>
            <span class="badge badge--gray badge--plain">{{ relativeDay(s.date) }}</span>
          </div>
          <EmptyState
            v-if="!upcomingSessions.length"
            icon="calendar"
            title="Agenda libre"
            text="Aucun évènement planifié."
          />
        </div>
      </div>

      <!--  Prochaine sortie.

            Elle a remplacé « Revenus par plateforme », qui vivait des relevés
            de distributeur que presque personne ne saisissait : une carte vide
            sur l'écran le plus regardé de l'application. Celle-ci se remplit
            toute seule à partir de la date d'une sortie. -->
      <div class="card card--pad">
        <div class="section-head">
          <span class="section-head__title">Prochaine sortie</span>
          <RouterLink v-if="isPro" to="/plan-de-sortie" class="btn btn--subtle btn--sm">
            Détails
          </RouterLink>
          <RouterLink v-else to="/abonnement" class="btn btn--subtle btn--sm">
            <Icon name="star" /> Pro
          </RouterLink>
        </div>

        <template v-if="prochaineSortie">
          <div
            class="hstack"
            style="justify-content: space-between; align-items: baseline; gap: 12px; margin-top: 8px"
          >
            <b style="font-size: 15.5px">{{ prochaineSortie.title }}</b>
            <span class="soft" style="font-size: 13px; white-space: nowrap">
              dans {{ joursAvantSortie }} j
            </span>
          </div>
          <div class="row__sub">
            {{ prochaineSortie.type }} · {{ formatDate(prochaineSortie.date) }}
          </div>

          <!--  L'avancement du plan n'est montré qu'aux abonnés, comme les
                montants l'étaient avant lui. Le nom et la date de la sortie,
                eux, restent visibles : ils ne sont pas la contrepartie de
                l'abonnement, l'artiste les a saisis lui-même. -->
          <template v-if="isPro && planSortie.total">
            <div class="bar" style="margin-top: 14px">
              <div
                class="bar__fill"
                :style="{
                  width: Math.round(planSortie.part * 100) + '%',
                  background: 'var(--brand-gradient)',
                }"
              />
            </div>
            <div
              class="hstack"
              style="justify-content: space-between; font-size: 12.5px; margin-top: 7px"
            >
              <span class="soft">{{ planSortie.faites }} / {{ planSortie.total }} étapes</span>
              <span v-if="planSortie.enRetard" style="color: var(--red); font-weight: 600">
                {{ planSortie.enRetard }} en retard
              </span>
            </div>
            <p v-if="etapeSuivante" class="prochaine">
              <Icon :name="planSortie.enRetard ? 'bell' : 'spark'" />
              <span>{{ etapeSuivante.title }}</span>
            </p>
          </template>

          <p v-else-if="isPro" class="prochaine">
            <Icon name="calendar" />
            <RouterLink to="/plan-de-sortie">Construire le plan de cette sortie</RouterLink>
          </p>
          <p v-else class="prochaine">
            <Icon name="star" />
            <span>Le plan de sortie et ses échéances sont dans l'offre Pro.</span>
          </p>
        </template>

        <EmptyState
          v-else
          icon="release"
          title="Aucune sortie planifiée"
          text="Ajoutez une date de sortie, et son plan se construira autour d'elle."
        />
      </div>
    </div>

    <div class="grid grid--2" style="margin-top: 18px">
      <!-- Prochains concerts -->
      <div class="card">
        <div class="section-head" style="padding: 18px 20px 0">
          <span class="section-head__title">Prochains concerts</span>
          <RouterLink to="/concerts" class="btn btn--subtle btn--sm">Tout voir</RouterLink>
        </div>
        <div class="list" style="margin-top: 8px">
          <div v-for="c in upcomingConcerts.slice(0, 4)" :key="c.id" class="row">
            <div class="datechip">
              <span class="datechip__d">{{ dayNum(c.date) }}</span>
              <span class="datechip__m">{{ monthShort(c.date) }}</span>
            </div>
            <div class="row__main">
              <div class="row__title">{{ c.venue }}</div>
              <div class="row__sub">{{ c.city }} · {{ c.country }} · {{ c.time }}</div>
            </div>
            <span class="badge" :class="concertBadge(c.status)">{{ c.status }}</span>
          </div>
          <EmptyState
            v-if="!upcomingConcerts.length"
            icon="concert"
            title="Aucun concert à venir"
            text="Planifiez votre prochaine date."
          />
        </div>
      </div>

      <!-- Dernières sorties -->
      <div class="card">
        <div class="section-head" style="padding: 18px 20px 0">
          <span class="section-head__title">Dernières sorties</span>
          <RouterLink to="/sorties" class="btn btn--subtle btn--sm">Catalogue</RouterLink>
        </div>
        <div class="list" style="margin-top: 8px">
          <div v-for="r in recentReleases" :key="r.id" class="row">
            <div class="cover" :style="{ background: coverGradient(r.cover) }">
              <Icon name="music" style="width: 16px; height: 16px; color: #fff" />
            </div>
            <div class="row__main">
              <div class="row__title">{{ r.title }}</div>
              <div class="row__sub">{{ r.type }} · {{ formatDate(r.date) }}</div>
            </div>
            <div class="vstack" style="align-items: flex-end">
              <b class="mono" style="font-size: 13.5px">{{ compact(r.streams) }}</b>
              <span class="muted" style="font-size: 12px">streams</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import Icon from '@/components/Icon.vue'
import EmptyState from '@/components/EmptyState.vue'
import { store, isPro, openTasks, overdueTasks } from '@/store'
import {
  number,
  compact,
  formatDate,
  dayNum,
  monthShort,
  relativeDay,
  daysFromNow,
} from '@/utils/format'
import { avancement, prochaineEtape, aujourdhui } from '@/utils/plan-sortie'

/*  La prochaine sortie à paraître, s'il y en a une. Celles déjà parues ne sont
 *  pas candidates : la carte sert à savoir ce qui arrive, pas ce qui est fait. */
const prochaineSortie = computed(() => {
  const jour = aujourdhui()
  return (
    store.releases
      .filter((r) => r.date && r.date >= jour)
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
  )
})

const joursAvantSortie = computed(() =>
  prochaineSortie.value ? Math.max(0, daysFromNow(prochaineSortie.value.date)) : 0,
)

const planSortie = computed(() => {
  const r = prochaineSortie.value
  return r?.steps?.length
    ? avancement(r.steps, r.date)
    : { faites: 0, total: 0, enRetard: 0, aVenir: 0, part: 0 }
})

const etapeSuivante = computed(() => {
  const r = prochaineSortie.value
  return r?.steps?.length ? prochaineEtape(r.steps, r.date) : null
})

const upcomingConcerts = computed(() =>
  store.concerts
    .filter((c) => c.status !== 'Terminé' && daysFromNow(c.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date)),
)

const totalTickets = computed(() => upcomingConcerts.value.reduce((s, c) => s + c.ticketsSold, 0))

/* -------------------------------------------------------------------------- */
/*  Streams de l'année                                                        */
/*                                                                            */
/*  Année civile en cours, et pas les douze derniers mois : c'est l'année      */
/*  qu'on compare d'un bilan à l'autre, et celle qui figure sur les décomptes. */
/*                                                                            */
/*  Ce sont les streams des sorties de l'année, ce qui n'est pas la même chose */
/*  que les streams écoutés pendant l'année : chaque sortie ne retient qu'un   */
/*  total depuis sa parution, sans historique mois par mois. Un titre de 2025  */
/*  continue d'être écouté en 2026, mais ses écoutes restent comptées avec     */
/*  2025. Le libellé de la case dit donc « sorties de 2026 » et non            */
/*  « streams en 2026 ».                                                       */
/*                                                                            */
/*  Le détail mois par mois n'existe nulle part dans l'application : il vivait */
/*  dans l'onglet Royalties, retiré parce qu'il réclamait des relevés de       */
/*  distributeur que presque personne ne saisissait. Il se lit chez le         */
/*  distributeur, qui le tient à jour tout seul.                               */
/* -------------------------------------------------------------------------- */

const anneeEnCours = computed(() => String(new Date().getFullYear()))

const sortiesDeLAnnee = computed(() =>
  // Une sortie sans date n'appartient à aucune année : `slice` renvoie une
  // chaîne vide, qui ne correspond à aucune année, elle est donc écartée.
  store.releases.filter((r) => r.date.slice(0, 4) === anneeEnCours.value),
)
const streamsDeLAnnee = computed(() =>
  sortiesDeLAnnee.value.reduce((s, r) => s + r.streams, 0),
)
const activeContracts = computed(() => store.contracts.filter((c) => c.status === 'Actif').length)
const pendingContracts = computed(
  () => store.contracts.filter((c) => c.status !== 'Actif' && c.status !== 'Expiré').length,
)

/** Nombre de tâches dont l'échéance est passée. */
const enRetard = computed(() => overdueTasks.value.length)

const upcomingSessions = computed(() =>
  store.studio
    .filter((s) => daysFromNow(s.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date)),
)

const recentReleases = computed(() =>
  [...store.releases]
    .filter((r) => r.status === 'Publié')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4),
)

function concertBadge(status: string): string {
  return status === 'Confirmé'
    ? 'badge--green'
    : status === 'Option'
      ? 'badge--amber'
      : 'badge--blue'
}

function coverGradient(hex: string): string {
  return `linear-gradient(135deg, ${hex}, ${hex}bb)`
}
</script>

<style scoped>
/* La carte des notifications est cliquable, sans se distinguer des autres. */
.stat--link {
  display: block;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.08s;
}
.stat--link:hover {
  border-color: var(--violet-400);
  box-shadow: var(--shadow);
}
.stat--link:active {
  transform: translateY(1px);
}
/* La ligne de bas de carte « prochaine étape » / « construire le plan ».
   L'icône porte une taille, sans quoi elle occupe toute la hauteur que la
   ligne lui laisse — un calendrier de trois centimètres à côté de son texte. */
.prochaine {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 13px 0 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--text-soft);
}
.prochaine svg {
  width: 15px;
  height: 15px;
  flex: none;
  color: var(--violet-600);
}
.prochaine a {
  color: var(--violet-600);
  text-decoration: underline;
}

.datechip {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: var(--brand-gradient-soft);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.datechip__d {
  font-weight: 700;
  font-size: 17px;
  line-height: 1;
  color: var(--violet-700);
}
.datechip__m {
  font-size: 11px;
  color: var(--violet-600);
  text-transform: uppercase;
}
.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}
.cover {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: var(--shadow-sm);
}
</style>
