# QUIZFLASH_PROGRESS.md — Rapport de progression et finalisation

Slogan : **« Un univers à apprendre. »**

## 1. Vérification des dépôts et de la banque de questions
- `paulinbrunnengreber-prog/quizflash-questions` : **200 077 QCM vérifiés** (0 collision, 0 enregistrement invalide), répartis sur tous les niveaux de la **6e à la Terminale**, **97 matières officielles** et **232 lots JSON** (`public/bank/catalog.json` + `public/bank/shards/`).
- Chargement paresseux des lots par `(niveau, matière)` avec mise en cache locale et téléchargement hors ligne optionnel par matière.

## 2. Architecture & Navigation conservées
- Navigation principale à **8 onglets** inchangée : `Accueil`, `Quiz`, `Flashcards`, `Mes cours`, `Galaxie`, `Planning`, `Amis`, `Profil`.
- Identité visuelle **Galaxy Pop** conservée (jaune solaire, fond crème, contours noirs élégants, modes clair/sombre, option de réduction des effets visuels dans le profil).
- Site **100 % gratuit** : aucune fiche de révision, aucun export PDF/Word, aucun abonnement, aucune monnaie réelle, aucune boîte à butin aléatoire et aucune pénalité en cas d’absence.

## 3. Fonctionnalités finalisées
- [x] **Révision intelligente** (`src/utils/smartRevision.ts`, `HomePage.tsx`, `QuizPage.tsx`) : analyse des points forts/faibles par matière et chapitre, recommandations de révision sur l’accueil, difficulté adaptative progressive, explications des notions à retravailler et bouton **« Réviser mes erreurs »** dans `Quiz` avec résolution automatique lorsqu’une question manquée est réussie.
- [x] **Répétition espacée des Flashcards (SRS)** (`src/utils/spacedRepetition.ts`, `FlashcardsPage.tsx`) : priorité automatique aux cartes difficiles, espacement progressif des cartes maîtrisées (`1j → 3j → 7j → 14j → ...`), compteur des cartes à réviser aujourd’hui, conservation des groupes personnalisés et possibilité de recommencer librement sans aucune pénalité.
- [x] **Partage des groupes de Flashcards entre amis** (`FlashcardsPage.tsx`, `FriendsPage.tsx`, `/sharedFlashcardGroups`) : groupes privés par défaut, envoi réservé aux amis acceptés, acceptation/refus par le destinataire, copie personnelle indépendante sans modifier l’original, et lancement d’une révision coopérative à deux sur les mêmes cartes.
- [x] **Boutique galactique gratuite intégrée à Galaxie** (`src/data/cosmetics.ts`, `GalaxyShopModal.tsx`, `GalaxyPage.tsx`) : 100 % financée par des points virtuels gagnés en révisant (fusées, satellites, décors spatiaux, apparences de planètes, fonds galactiques, avatars/cadres/bannières/titres de profil).
- [x] **Recherche globale (`Ctrl+K` / bouton loupe dans l’en-tête)** (`GlobalSearchModal.tsx`) : recherche instantanée par catégories dans les matières, chapitres du programme et de la banque 200k, cours importés, groupes de flashcards, cartes, amis et outils du site.
- [x] **Historique des révisions** (`ProfilePage.tsx`) : journal filtrable des quiz et séances de flashcards, scores, erreurs en attente et bouton **« Relancer ce quiz »** en 1 clic.
- [x] **Tutoriel de bienvenue interactif** (`WelcomeTutorialModal.tsx`) : présentation guidée en 5 étapes au premier lancement, bouton « Passer » à tout moment et bouton « Revoir le tutoriel » dans `Profil`.
- [x] **Centre de notifications & préférences** (`NotificationsPopover.tsx`) : cloche d’en-tête avec badge pour demandes d’amis, défis multijoueurs, groupes partagés, rappels du planning et suivi des signalements, avec activation/désactivation par catégorie, mode silencieux global et heures calmes.
- [x] **Sauvegarde & synchronisation multi-appareils + file hors ligne** (`firebaseService.ts`, `App.tsx`, `firestore.rules`) : synchronisation sécurisée par propriétaire (`/users/{uid}/sync/{learning|courses|planner|cosmetics|preferences}`), file d’attente automatique hors ligne avec synchronisation dès le retour de connexion et bouton manuel dans `Profil`.
- [x] **Mode hors connexion & PWA** (`vite.config.ts`, `QuizPage.tsx`, `ProfilePage.tsx`, `PWAInstallButton.tsx`) : téléchargement de lots de quiz hors connexion par matière/classe, indicateur hors ligne avec compteur de révisions en attente et gestion des lots stockés.

## 4. Vérifications techniques effectuées
- `npx eslint firestore.rules` : **0 erreur, 0 avertissement** ; règles déployées via `DeployRules`.
- `tsc --noEmit` (`lint_applet`) : **0 erreur TypeScript**.
- `vite build` (`compile_applet`) : **build production réussi**.
- Serveur local port `3000` & `/bank/catalog.json` : **HTTP 200**.

## 5. Actions manuelles recommandées avant mise en ligne publique
- **Console Firebase Authentication** : vérifier que les fournisseurs souhaités (*Google* et/ou *E-mail / Mot de passe*) sont activés dans *Firebase Console → Authentication → Sign-in method*.
- **Validation juridique (LCEN & RGPD)** : compléter les mentions légales (identité de l’éditeur, contact, hébergeur) et valider les modalités de consentement parental pour les moins de 15 ans.

