# QUIZFLASH V2 — RAPPORT DE MISE À JOUR MOBILE, CORRECTIONS ET VÉRIFICATION

Ce rapport récapitule les corrections, refontes et vérifications réellement effectuées sur le dépôt QuizFlash V2.

---

## 1. Correction de la banque de questions (`public/bank/`)

### Diagnostic du bug critique
- **Double préfixe `/bank/shards/shards/`** : dans `public/bank/catalog.json`, les chemins des shards sont déjà préfixés par `shards/...` (ex. `shards/6e__mathematiques.json`), ce qui pouvait provoquer des requêtes erronées vers `/bank/shards/shards/...` ou échouer selon la base URL.
- **Absence de tolérance réseau & reprise sur erreur** : une erreur HTTP transitoire ou une réponse HTML de fallback mettait la page Quiz en échec silencieux ou bloquait sur `0 matière / 0 chapitre / 0 QCM` sans bouton de relance explicite ni purge du cache en mémoire.
- **Cache Service Worker (PWA)** : le précaching Workbox doit éviter d’embarquer les 232 shards en précaching statique tout en servant le catalogue en `NetworkFirst` et les shards à la demande en `StaleWhileRevalidate` (uniquement pour les statuts `200`, avec `navigateFallbackDenylist` excluant `/bank/`).

### Corrections apportées (`src/utils/questionBank.ts`, `src/components/QuizPage.tsx`, `vite.config.ts`)
- **`resolveBankUrl()`** : normalisation stricte des chemins relatifs/absolus (`BASE_URL`, suppression des doublons `bank/` et `shards/shards/`) et chargement paresseux d’un seul shard `(classe, matière)` à la fois (cache LRU borné à `8` shards en mémoire).
- **`fetchJsonWithRetry()`** : timeout réseau (`12 s`), 2 tentatives automatiques avec `cache: 'reload'` au retry, rejet explicite des réponses HTML (`<!doctype` / `<html`) et codes HTTP d’erreur.
- **Écran d’erreur et bouton `Réessayer`** : en cas d’échec, `QuizPage` affiche un bloc d’erreur explicite avec le bouton **« Réessayer »** appelant `resetBankCacheForRetry()` puis `loadBankCatalog(true)`. La banque vide n’est jamais affichée comme fonctionnelle.
- **Déduplication & anti-répétition** : `deduplicateRawQuestions()` filtre les doublons par `id` et par énoncé normalisé ; `recordUsedQuizQuestions()` maintient un historique de session (`800` derniers identifiants) pour éviter la répétition dans un même quiz et d’une série à l’autre.

### Comptage réel vérifié sur disque (`public/bank/catalog.json`)
- **QCM distincts totaux** : `200 077` (`totalRecordsRead: 200077`, `distinctIds: 200077`, `collisions: 0`, `invalid: 0`)
- **Matières couvertes** : `97` matières
- **Fichiers shards** : `232` shards JSON dans `public/bank/shards/`
- **Répartition par classe (`gradeTotals`)** :
  - `6e` : `21 060` QCM
  - `5e` : `26 500` QCM
  - `4e` : `28 700` QCM
  - `3e` : `38 600` QCM
  - `2de` : `21 811` QCM
  - `1re` : `31 620` QCM
  - `Terminale` : `31 786` QCM

---

## 2. Authentification Google & E-mail sur mobile (`src/firebase.ts`, `src/components/Modals.tsx`, `src/App.tsx`)

### Diagnostic
- Sur Safari iOS et certains navigateurs mobiles, `signInWithPopup` est fréquemment bloqué ou échoue si la persistance n’est pas prête ou si `getRedirectResult(auth)` n’est pas traité au chargement.
- Dans les navigateurs intégrés (Instagram, TikTok, Snapchat, Facebook, Google App, Android WebView), Google OAuth bloque la connexion (`disallowed_useragent`).

### Corrections apportées
- **Persistance explicite (`authPersistenceReady`)** : initialisation séquentielle `indexedDBLocalPersistence` → `browserLocalPersistence` → `browserSessionPersistence` avant toute connexion.
- **Stratégie Google mobile/desktop** :
  - Utilisation directe de `signInWithRedirect(auth, googleProvider)` sur navigateur mobile (et hors iframe) avec récupération systématique dans `src/App.tsx` via `getRedirectResult(auth)` après `authPersistenceReady` pour éviter les boucles de chargement.
  - Bascule automatique vers `signInWithRedirect` en cas d’erreur `popup-blocked` / `popup-closed-by-user` / `operation-not-supported-in-this-environment` sur desktop/iframe.
- **Détection des navigateurs intégrés (`detectInAppBrowser`)** : affichage d’un avertissement clair expliquant comment ouvrir QuizFlash dans Safari ou Chrome.
- **E-mail, création de compte, mot de passe oublié & visibilité** :
  - Messages d’erreur Firebase traduits en français compréhensible (`auth/invalid-credential`, `auth/email-already-in-use`, `auth/popup-blocked`, `auth/unauthorized-domain`, etc.).
  - Boutons « Afficher / Masquer le mot de passe » accessibles sur les champs mot de passe (`AuthModal`).
  - Réinitialisation via `sendPasswordResetEmail`, déconnexion et reconnexion vérifiées dans le flux Auth/Profil.

### Actions manuelles requises dans la Console Firebase
Configuration active vérifiée dans `firebase-applet-config.json` :
- **Projet Firebase** : `my-angel-1190`
- **Auth Domain** : `my-angel-1190.firebaseapp.com`
- **Base Firestore** : `ai-studio-quizzzflahslastv-bcc87772-d5c7-4e15-876f-9f2a3ad63019`

Dans **Firebase Console → Authentication → Settings → Authorized domains**, vérifier manuellement que sont bien ajoutés :
1. Le domaine final de production (ex. domaine personnalisé ou Vercel/Firebase Hosting) et `my-angel-1190.firebaseapp.com`.
2. Les domaines de prévisualisation utilisés pour les tests réels sur téléphone (ex. URL d’aperçu AI Studio ou domaine de staging).
3. Vérifier dans **Authentication → Sign-in method** que **Google** et **Adresse e-mail / Mot de passe** sont activés, avec un e-mail d’assistance configuré pour l’écran de consentement OAuth.

---

## 3. Refonte mobile, navigation à 4 destinations & Mode Invité strict

- **Navigation principale limitée à 4 destinations** (`src/App.tsx`, `src/components/ReviseHubPage.tsx`, `src/components/MySpacePage.tsx`) :
  - `Accueil` (`home`)
  - `Réviser` (`revise`) regroupant : **Quiz**, **Flashcards**, **Mes cours**
  - `Galaxie` (`galaxy`)
  - `Mon espace` (`space`) regroupant : **Planning**, **Amis**, **Profil**, **Paramètres**, **Historique**
- **Ergonomie tactile & iPhone safe areas** (`src/index.css`) : zones tactiles `>= 44px`, respect de `env(safe-area-inset-top/bottom)`, zéro débordement horizontal sur `320px` à `1440px`, identité Galaxy jaune/violet conservée en modes clair et sombre.
- **Mode Invité strict (`!firebaseUser`)** (`src/components/GuestNoticeCard.tsx`, `src/App.tsx`) :
  - Accès invité limité à l’aperçu Accueil, quiz découverte `5` questions, `4` flashcards du programme, aperçu lecture seule de la Galaxie et pages d’information.
  - Blocage double (UI + gardes dans les handlers de `App.tsx`) des éditions de profil, CRUD/partage de flashcards, achats/personnalisation Galaxie, amis/salons, cours importés, planning/contrôles et écritures cloud.

---

## 4. Clavier QuizFlash, Flashcards 2026–2027, Galaxie & Planning

- **Clavier QuizFlash optionnel (`src/components/CustomKeyboard.tsx`)** : modes `Maths` et `Langues`, bascule instantanée vers le `Clavier téléphone`, désactivé sur e-mail, mot de passe, authentification et champs texte longs (`shouldUseCustomKeyboard()`).
- **Flashcards 2026–2027 & SRS 4 niveaux (`src/pages/FlashcardsPage.tsx`, `src/data/curriculumChapters.ts`, `src/utils/spacedRepetition.ts`)** :
  - Hiérarchie stricte **Classe → Matière → Chapitre → Notion → Flashcards** sans mélange de niveaux scolaires, recherche de notions, multi-sélection de chapitres, filtres de difficulté/nombre/formulations et drill de **Réponse écrite** relié au `CustomKeyboard`.
  - Évaluation espacée à 4 boutons : **À revoir**, **Difficile**, **Bien compris**, **Maîtrisé**.
- **QuizFlash Galaxie (`src/pages/GalaxyPage.tsx`, `src/components/GalaxyShopModal.tsx`)** :
  - Système solaire avec planètes, lunes de chapitres, décorations/constellations/stations, zoom tactile pincement à 2 doigts + glisser + boutons `+` / `-` / `Vue générale`, personnalisation des noms/drapeaux, boutique 100 % gratuite, Missions, Musée et **Mode graphique léger**.
- **Planning (`src/components/PlanningPage.tsx`, `src/utils/planningGenerator.ts`)** :
  - 3 onglets épurés (`Aujourd'hui`, `Cette semaine`, `Mes contrôles`), génération automatique de révisions espacées avant chaque contrôle, report `+1j`, édition/suppression et lancement direct vers Cours / Flashcards / Quiz.
- **Performance (`src/App.tsx`, `vite.config.ts`)** : chargement paresseux via `React.lazy` + `Suspense` des pages lourdes (`QuizPage`, `FlashcardsPage`, `CoursesPage`, `GalaxyPage`, `PlanningPage`, `FriendsPage`, `ProfilePage`, `AdminPanelModal`, `GlobalSearchModal`).

---

## 5. Vérifications et tests automatisés réellement exécutés

Toutes les commandes suivantes ont été exécutées localement après la dernière modification et ont réussi (`exit code 0`) :

1. **Vérification TypeScript (`npx tsc --noEmit`)** : 0 erreur.
2. **Build de production Vite + PWA (`npm run build`)** : réussi (`1689` modules transformés, chunks séparés par page + `dist/sw.js` généré).
3. **Validation ESLint des règles Firestore (`npx eslint firestore.rules`)** : 0 erreur.
4. **Tests unitaires Vitest (`npx vitest run`)** : **6 fichiers / 14 tests réussis** :
   - `src/__tests__/questionBank.test.ts` (4 tests : URLs, intégrité réelle de `catalog.json` = `200 077` QCM / `97` matières / `232` shards, déduplication & anti-répétition, gestion HTTP 500 & HTML fallback)
   - `src/__tests__/spacedRepetition.test.ts` (2 tests : SRS 4 niveaux + comptage des cartes dues)
   - `src/__tests__/planningGenerator.test.ts` (2 tests : génération espacée & report `+1j`)
   - `src/__tests__/guestMode.test.ts` (2 tests : plafonds et restrictions invité)
   - `src/__tests__/customKeyboard.test.tsx` (2 tests : règles de contexte + saisie maths & bascule clavier natif)
   - `src/__tests__/curriculumChapters.test.ts` (2 tests : couverture `6e`–`Terminale` & non-mélange des niveaux)
5. **Tests E2E Playwright (`PLAYWRIGHT_BROWSERS_PATH=/ms-playwright npx playwright test --reporter=list`)** : **11 / 11 tests réussis** sur Chromium headless (`vite preview --port 4173`) :
   - 7 tests de mise en page multi-écrans (`320`, `375`, `390`, `430`, `768`, `1024`, `1440`) : barre de navigation à 4 destinations, cibles tactiles `>= 44px`, `0` débordement horizontal, `0` erreur JS.
   - Test de reprise sur HTTP 500 (`Réessayer`) puis chargement réel des `200 077` QCM et lancement du quiz découverte `5` questions (`Question 1 / 5`).
   - Test Flashcards invité `4` cartes avec **Réponse écrite**, `CustomKeyboard`, bascule `Clavier téléphone`, retournement et 4 boutons SRS (`Carte 1 / 4` → `Carte 2 / 4`).
   - Test Mode Invité strict sur Mes cours, Planning, Amis et bascule `Mode léger` sur Galaxie.
   - Test thème clair/sombre, bouton œil mot de passe dans `AuthModal` et indicateur `Mode hors ligne`.

### Limites nécessitant un contrôle manuel sur appareils réels
- **Safari iPhone réel & Chrome Android réel** : les tests E2E automatisés ont tourné sur Chromium headless multi-viewports ; les gestes tactiles physiques (pincement 2 doigts sur Galaxie, clavier virtuel iOS) et la redirection OAuth Google réelle (`signInWithRedirect`) doivent être validés sur un iPhone (Safari) et un smartphone Android (Chrome) avec les domaines autorisés dans Firebase Console.
