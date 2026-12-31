<template>
  <!-- Le temps que Firebase rétablisse la session : ni l'un ni l'autre écran,
       pour ne pas faire apparaître la connexion à quelqu'un de déjà connecté.

       Et le temps de charger les données du compte : une session est connue
       avant elles, si bien qu'un compte tout neuf voyait le tableau de bord
       une seconde — celui de la démonstration, encore en mémoire — avant que
       l'accueil ne prenne sa place. -->
  <div v-if="!authReady || chargementCompte" class="boot">
    <span class="boot__mark"><BrandMark /></span>
  </div>

  <!--  Les documents légaux passent avant tout test de session : ils doivent
        s'ouvrir sans compte. Ils portent leur propre mise en page, sans le menu
        de l'application, et valent aussi bien pour un visiteur que pour un
        artiste connecté. -->
  <RouterView v-else-if="pagePublique" />

  <LoginView v-else-if="!isLoggedIn" />

  <!-- Compte tout neuf : le profil se crée avant d'entrer dans l'application. -->
  <OnboardingView v-else-if="needsOnboarding" />

  <div v-else class="app-shell">
    <!-- Mobile scrim -->
    <div class="scrim" :class="{ 'scrim--show': menuOpen }" @click="menuOpen = false" />

    <!-- Sidebar -->
    <aside class="sidebar" :class="{ 'sidebar--open': menuOpen }">
      <div class="brand">
        <div class="brand__mark">
          <BrandMark />
        </div>
        <div>
          <div class="brand__name">Rapid<b>Music</b></div>
          <div class="brand__tag">Gestion de carrière</div>
        </div>
      </div>

      <nav class="nav">
        <span class="nav__label">Pilotage</span>
        <RouterLink
          v-for="item in topNav"
          :key="item.path"
          :to="item.path"
          class="nav__item"
          @click="menuOpen = false"
        >
          <Icon :name="item.icon" />
          <span>{{ item.title }}</span>
          <span v-if="item.pro && !isPro" class="nav__pro">Pro</span>
          <span v-else-if="item.badge" class="nav__badge">{{ item.badge }}</span>
        </RouterLink>

        <span class="nav__label">Organisation</span>
        <RouterLink
          v-for="item in bottomNav"
          :key="item.path"
          :to="item.path"
          class="nav__item"
          @click="menuOpen = false"
        >
          <Icon :name="item.icon" />
          <span>{{ item.title }}</span>
          <span v-if="item.pro && !isPro" class="nav__pro">Pro</span>
          <span v-else-if="item.badge" class="nav__badge">{{ item.badge }}</span>
        </RouterLink>

      </nav>

      <div class="nav__foot">
        <div class="sync" :class="`sync--${syncState}`" :title="syncMessage || undefined">
          <span class="sync__dot" />
          {{ syncLabel }}
        </div>

        <!--  Referme le tiroir comme les autres liens : sans cela, il restait
              ouvert par-dessus la page d'abonnement qu'il venait d'ouvrir. -->
        <RouterLink v-if="!isPro" to="/abonnement" class="upsell" @click="menuOpen = false">
          <span class="upsell__ico"><Icon name="star" /></span>
          <div class="upsell__text">
            <b>Passer à Pro</b>
            <span>Revenus, contrats, cachets</span>
          </div>
        </RouterLink>

        <RouterLink
          to="/mon-profil"
          class="artist-chip"
          title="Voir mon profil"
          @click="menuOpen = false"
        >
          <!--  32 et non 36 : quatre pixels rendus au menu déroulant, où chaque
                ligne compte pour afficher tous les onglets sans dérouler. La
                taille venant d'une propriété, elle ne peut pas être ajustée par
                une règle mobile sans forcer le style en ligne. -->
          <Avatar
            :name="store.artist.stageName"
            :photo="store.artist.photo"
            :size="32"
            radius="50%"
            :font="13"
          />
          <div class="artist-chip__text">
            <div class="artist-chip__name">{{ store.artist.stageName }}</div>
            <div class="artist-chip__role">{{ store.artist.genre }}</div>
          </div>
          <Icon name="up" class="artist-chip__chevron" />
        </RouterLink>
      </div>
    </aside>

    <!-- Main -->
    <div class="main">
      <header class="topbar">
        <button class="icon-btn" @click="menuOpen = true" aria-label="Menu">
          <Icon name="menu" />
        </button>
        <RouterLink to="/tableau-de-bord" class="topbar__brand">
          <span class="topbar__mark"><BrandMark /></span>
          <span class="topbar__title">Rapid<b>Music</b></span>
        </RouterLink>
      </header>

      <!-- Adresse non confirmée : rappel visible mais qui ne bloque rien.
           Exiger la confirmation pour entrer enfermerait dehors quiconque
           n'aurait pas reçu le message. -->
      <div v-if="!emailVerified && !verifDismissed" class="verif">
        <Icon name="mail" />
        <div class="verif__text">
          <b>Confirmez votre adresse e-mail.</b>
          Un lien vous a été envoyé à {{ currentUser?.email }}. Sans confirmation, vous ne
          pourrez pas récupérer votre compte en cas de mot de passe oublié.
        </div>
        <div class="verif__actions">
          <button class="btn btn--sm btn--ghost" :disabled="verifBusy" @click="doResend">
            {{ verifBusy ? 'Envoi…' : 'Renvoyer le lien' }}
          </button>
          <button class="btn btn--sm btn--ghost" @click="doRefresh">C'est fait</button>
          <button class="verif__close" aria-label="Masquer" @click="verifDismissed = true">
            <Icon name="close" />
          </button>
        </div>
      </div>
      <p v-if="verifNote" class="verif__note">{{ verifNote }}</p>

      <RouterView v-slot="{ Component }">
        <component :is="Component" />
      </RouterView>
    </div>

    <!--  Barre d'onglets du téléphone. Quatre destinations, celles qu'on
          surveille tous les jours : le tiroir garde les cinq autres, qui se
          consultent sans se surveiller. Elle ne remplace donc pas le menu, elle
          met à portée du pouce ce qui servait deux fois par heure — et rend
          visibles des compteurs qui étaient cachés derrière un bouton. -->
    <nav class="tabbar" aria-label="Navigation principale">
      <RouterLink v-for="t in barreOnglets" :key="t.path" :to="t.path" class="tabbar__item">
        <span class="tabbar__ico">
          <Icon :name="t.icon" />
          <span v-if="t.badge" class="tabbar__badge">{{ t.badge > 99 ? '99+' : t.badge }}</span>
        </span>
        <span class="tabbar__label">{{ t.label }}</span>
      </RouterLink>
    </nav>
  </div>

  <!--  Une nouvelle version est en cache et attend. Elle n'est pas appliquée
        d'office : recharger au milieu d'une saisie ferait perdre ce qui est en
        train d'être écrit. Le bandeau est en dehors de la mise en page, pour
        rester visible quel que soit le défilement. -->
  <div v-if="majDisponible" class="maj" role="status">
    <Icon name="check" />
    <span class="maj__texte">Une nouvelle version est prête.</span>
    <button class="btn btn--sm btn--primary" :disabled="majEnCours" @click="appliquerMaj">
      {{ majEnCours ? 'Chargement…' : 'Recharger' }}
    </button>
    <button class="maj__close" aria-label="Plus tard" @click="majDisponible = false">
      <Icon name="close" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import Icon from './components/Icon.vue'
import Avatar from './components/Avatar.vue'
import BrandMark from './components/BrandMark.vue'
import LoginView from './views/LoginView.vue'
import OnboardingView from './views/OnboardingView.vue'
import {
  store,
  isLoggedIn,
  authReady,
  chargementCompte,
  needsOnboarding,
  isPro,
  openTasks,
  emailVerified,
  currentUser,
  resendVerification,
  refreshVerification,
} from './store'
import { majDisponible, majEnCours, appliquerMaj } from './pwa'
import { syncState, syncMessage } from './store/sync'
import { daysFromNow } from './utils/format'
import { retard as retardEtape } from './utils/plan-sortie'

const route = useRoute()

/** Vrai sur les documents légaux, consultables sans compte. */
const pagePublique = computed(() => route.meta.public === true)

const menuOpen = ref(false)

/* Bandeau de confirmation d'adresse. Masquable pour la session en cours : il
 * informe, il n'a pas à s'imposer à chaque écran. */
const verifDismissed = ref(false)
const verifBusy = ref(false)
const verifNote = ref('')

async function doResend() {
  verifBusy.value = true
  verifNote.value = ''
  try {
    await resendVerification()
    verifNote.value = 'Lien renvoyé. Pensez à regarder dans les indésirables.'
  } catch (e) {
    verifNote.value = e instanceof Error ? e.message : "L'envoi a échoué."
  } finally {
    verifBusy.value = false
  }
}

async function doRefresh() {
  verifNote.value = ''
  switch (await refreshVerification()) {
    case 'confirmee':
      verifNote.value = 'Adresse confirmée, merci.'
      break
    case 'en-attente':
      verifNote.value =
        "L'adresse n'est pas encore confirmée. Ouvrez le lien reçu par e-mail, puis réessayez."
      break
    case 'injoignable':
      verifNote.value = 'Vérification impossible : contrôlez votre connexion.'
      break
    case 'sans-session':
      verifNote.value = 'Votre session a expiré. Reconnectez-vous.'
      break
  }
}

const syncLabel = computed(() => {
  switch (syncState.value) {
    case 'saving':
      return 'Enregistrement…'
    case 'saved':
      return 'Enregistré'
    case 'offline':
      return 'Hors connexion'
    case 'error':
      return "Échec de l'enregistrement"
    default:
      return 'Prêt'
  }
})

const upcomingConcerts = computed(
  () => store.concerts.filter((c) => c.status !== 'Terminé' && daysFromNow(c.date) >= 0).length,
)
const upcomingSessions = computed(
  () => store.studio.filter((s) => daysFromNow(s.date) >= 0).length,
)

/*  Les étapes de plan de sortie dont l'échéance est passée, toutes sorties
 *  confondues. C'est la seule chose qu'un rétroplanning ait à signaler : ce
 *  qui vient se lit dans l'onglet, ce qui est en retard doit se voir sans
 *  l'ouvrir. */
const etapesEnRetard = computed(() =>
  store.releases.reduce(
    (total, r) =>
      total + (r.steps ?? []).filter((e) => retardEtape(e, r.date) > 0).length,
    0,
  ),
)
const pendingContracts = computed(
  () => store.contracts.filter((c) => c.status === 'En attente').length,
)

/*  Les quatre onglets de la barre du téléphone, dans l'ordre d'usage : le
 *  résumé, puis ce qui a des dates, puis ce qui se coche.
 *
 *  « Accueil » et non « Tableau de bord » : à quatre onglets sur une largeur de
 *  téléphone, chaque libellé dispose d'un quart de l'écran, et « Tableau de
 *  bord » n'y tient pas. L'icône est la même que dans le menu, la destination
 *  aussi. */
const barreOnglets = computed(() => [
  { path: '/tableau-de-bord', label: 'Accueil', icon: 'dashboard', badge: 0 },
  { path: '/concerts', label: 'Concerts', icon: 'concert', badge: upcomingConcerts.value },
  { path: '/taches', label: 'Tâches', icon: 'check', badge: openTasks.value.length },
  /*  Le profil plutôt que l'agenda : celui-ci reste à un geste, par le menu, et
   *  la quatrième place vaut mieux à ce qu'on cherche sans savoir où c'est. */
  { path: '/mon-profil', label: 'Profil', icon: 'user', badge: 0 },
])

const topNav = computed(() => [
  { path: '/tableau-de-bord', title: 'Tableau de bord', icon: 'dashboard', badge: 0 },
  { path: '/concerts', title: 'Concerts', icon: 'concert', badge: upcomingConcerts.value },
  { path: '/sorties', title: 'Sorties', icon: 'release', badge: store.releases.length },
  { path: '/royalties', title: 'Royalties', icon: 'money', badge: 0, pro: true },
  /*  Juste après les Sorties : le plan est le prolongement d'une sortie, pas
   *  une rubrique à part. Le compteur montre ce qui est en retard — c'est la
   *  seule chose d'un rétroplanning qui mérite qu'on lève les yeux. */
  {
    path: '/plan-de-sortie',
    title: 'Plan de sortie',
    icon: 'calendar',
    badge: etapesEnRetard.value,
    pro: true,
  },
])

const bottomNav = computed(() => [
  { path: '/studio', title: 'Agenda', icon: 'calendar', badge: upcomingSessions.value },
  /*  Juste après l'Agenda : les deux répondent à la même question, ce que j'ai à
   *  faire. Le compteur montre les tâches ouvertes, comme les autres entrées
   *  montrent ce qui attend. */
  { path: '/taches', title: 'Tâches', icon: 'check', badge: openTasks.value.length },
  { path: '/contrats', title: 'Contrats', icon: 'contract', badge: pendingContracts.value, pro: true },
  { path: '/contacts', title: 'Contacts', icon: 'contacts', badge: 0 },
  { path: '/label', title: 'Label', icon: 'label', badge: 0 },
])
</script>

