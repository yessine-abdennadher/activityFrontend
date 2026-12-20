# WIN — Plan d'action production et lancement Sfax

**Date :** 17 décembre 2026  
**Référence :** `WIN_AUDIT_TECHNIQUE.md`  
**Objectif :** stabiliser le produit existant sans refonte, puis valider son usage et son modèle commercial à Sfax.

Ce plan reprend les anomalies rapportées dans l'audit précédent, non reproduites sur les commits actuels. Les durées sont indicatives, pour organiser le travail, et non des engagements. Aucun changement de code n'a été réalisé.

## Phase 0 — Baseline et feature freeze

- [ ] Identifier les commits exacts backend/frontend et sous-modules.
- [ ] Créer une branche de stabilisation et un environnement staging isolé.
- [ ] Installer les dépendances depuis les lockfiles ; lancer builds, lint, typecheck, tests et npm audit.
- [ ] Reproduire les anomalies et créer un ticket par ID avec preuve, responsable, statut et test de régression.
- [ ] Suspendre les nouvelles fonctionnalités hors bloqueurs.

**Sortie :** baseline reproductible ; backlog priorisé ; données de test sans informations réelles.

## Phase 1 — Sécurité (P0 puis P1, 3–5 jours indicatifs)

- [ ] SEC-01 à SEC-15 : vérifier Google côté serveur et rejeter tout échec ; sécuriser liaison de comptes, JWT, refresh, désactivation, récupération et vérification email.
- [ ] ACL-01 à ACL-09 : DTO stricts, droits par rôle, propriété, approbation et abonnement appliqués sur toutes les routes.
- [ ] NOT-01 à NOT-10 : isolation des destinataires, états de lecture individuels, pagination et déduplication.
- [ ] API-01/02 : supprimer fallback HTTP et IP de développement des builds production.
- [ ] DEV-01/02 : supprimer comptes et seed de démonstration en production ; contrôler les secrets et révoquer les sessions si exposition suspectée.

**Tests de sortie :** jeton Google invalide refusé ; compte désactivé refusé ; partenaire A ne modifie pas B ; Standard ne bénéficie pas de Premium ; activité non approuvée invisible ; notifications isolées ; aucune connexion HTTP production. Aucun P0 sécurité ouvert.

## Phase 2 — Données fiables (2–4 jours)

- [ ] DATA-01 à DATA-16 : supprimer mocks, coordonnées, notes, prix, horaires et contacts fictifs ; afficher état inconnu lorsque nécessaire.
- [ ] PRO-01 à PRO-09 : dates structurées, expiration, bornes de prix/réductions, déduplication et contrôle des offres.
- [ ] ELEC-01 à ELEC-07 : fraîcheur des signalements, agrégation, distinction générateur/courant, limitation spam.
- [ ] Préparer migration des anciennes données et sauvegarde avant migration.

**Sortie :** une base vide affiche des états vides ; aucune promotion expirée ; aucun prix inventé ; données historiques migrées et vérifiées.

## Phase 3 — Recommandations (3–5 jours)

- [ ] REC-01 à REC-17 : valider critères, filtrer ville et visibilité, respecter les limites explicites de budget/distance/durée, calculer distance réelle, intégrer mood et disponibilité.
- [ ] Clarifier budget par personne ou groupe et distinguer préférence souple de contrainte obligatoire.
- [ ] Uniformiser les identifiants de catégories, villes et groupes entre langues.
- [ ] Filtrer en MongoDB, calculer le score sur candidats admissibles, trier et paginer.
- [ ] Présenter séparément les alternatives hors critères, sur consentement utilisateur.

**Sortie :** tests déterministes budget, distance, ville, météo, groupe, mood, horaires, résultat vide et panne API.

## Phase 4 — API, médias, avis et favoris (3–5 jours)

- [ ] API-03 à API-12 : client HTTP central, timeout, retry sûr, refresh single-flight, contrats et erreurs cohérents.
- [ ] UP-01 à UP-09 : taille harmonisée, validation de contenu, quotas, stockage durable, nettoyage.
- [ ] REV-01 à REV-08 : unicité des avis selon règles métier, concurrence, pagination, intégrité des favoris et suppression.
- [ ] Tester perte réseau, reprise, upload invalide, avatar, favori refusé, session expirée.

**Sortie :** aucun parcours critique ne masque un échec par une réussite fictive ; pas de perte de session sur simple panne réseau.

## Phase 5 — Performance et frontend (3–5 jours)

- [ ] DB-01 à DB-13 : index et plans de requêtes, pagination, validations, tableaux bornés, télémétrie et projections publiques.
- [ ] FE-01 à FE-15 : pagination catalogue, cache isolé, rollback, RTL/i18n, listes virtualisées, états d'erreur et typage.
- [ ] Prioriser les parcours critiques ; reporter les refactorings P2 sans impact lancement.
- [ ] Tester sur téléphones Android/iOS réels et connexion mobile lente.

**Sortie :** catalogue complet accessible, navigation et compte stables, performances mesurées sous charge représentative.

## Phase 6 — Déploiement et release (4–7 jours)

- [ ] DEV-03 à DEV-12 : démarrage stable, configuration obligatoire, readiness MongoDB, CORS, proxy, limitation débit, arrêt propre et logs filtrés.
- [ ] CI/CD : lint, typecheck, tests et build bloquants ; déploiement staging avant production ; rollback documenté.
- [ ] HTTPS, secrets hors dépôt, monitoring erreurs/crashes, alertes et sauvegardes.
- [ ] Tester réellement restauration MongoDB et rollback.
- [ ] Vérifier EAS, permissions mobiles, confidentialité, suppression de compte et exigences stores applicables.
- [ ] Vérifier paiement, activation, expiration et révocation abonnements ; ne pas vendre de fonctionnalités non validées.
- [ ] Auditer chatbot, landing, dépendances et historique Git restant.

**Sortie :** release reproductible, staging validé, alertes reçues, restauration testée, documentation opérationnelle disponible.

## Phase 7 — Préparation commerciale Sfax (en parallèle)

Ne pas limiter WIN au sport. Positionnement : assistant local pour cafés, restaurants, loisirs, culture, sorties, bons plans et événements.

| Segment | Objectif catalogue indicatif |
|---|---:|
| Cafés et salons de thé | 35 |
| Restaurants et fast-foods | 35 |
| Pâtisseries et glaciers | 15 |
| Divertissement et gaming | 15 |
| Sport | 15 |
| Culture et ateliers | 10 |
| Nature et sorties gratuites | 10 |
| Loisirs familiaux | 10 |
| Hôtels et espaces événementiels | 5 |
| Total | 150 |

- [ ] Prospecter 20–30 partenaires ; vérifier prix, horaires, contacts, photos et autorisations de publication.
- [ ] Proposer une période pilote gratuite avec conditions claires ; recueillir des offres et événements réels.
- [ ] Préparer contenu TikTok/Instagram : sorties à petit budget, idées couple/famille, bons plans du weekend.
- [ ] Slogan proposé : **WIN — وين تمشي، شنوة تعمل، وقدّاش تصرف.**
- [ ] Mesurer impressions, clics de contact et retours partenaires ; ne pas assimiler les clics à des réservations confirmées.

## Phase 8 — Beta privée et décision GO/NO-GO (7–14 jours)

- [ ] Recruter 50–100 testeurs et 10–20 partenaires pilotes.
- [ ] Collecter feedback, incidents et données de qualité ; traiter les blocages chaque jour.
- [ ] Mesurer activation, retour à J7, recherches sans résultat, clics de contact, erreurs et volonté de payer.
- [ ] Tester une tarification Pro/Premium avec les partenaires sans présumer de leur consentement.

### Critères de lancement public

- [ ] Tous les P0 fermés avec tests de régression réussis.
- [ ] P1 des parcours essentiels fermés ; autres reports documentés et acceptés.
- [ ] Aucun mock ni information commerciale trompeuse en production.
- [ ] Authentification, permissions, notifications et abonnements vérifiés.
- [ ] Recommandations, recherche, contacts, promotions et événements testés.
- [ ] Builds physiques Android/iOS validés selon plateformes lancées.
- [ ] Monitoring, sauvegardes et rollback testés.
- [ ] Catalogue local vérifié et beta sans incident bloquant non résolu.

## Indicateurs après lancement

| Indicateur | Mesure |
|---|---|
| Activation | Première recherche/recommandation réussie |
| Rétention | Utilisateurs revenant à J7 et J30 |
| Qualité catalogue | Part des fiches complètes et vérifiées |
| Utilité | Recherches sans résultat et clics de contact |
| Valeur partenaire | Contacts et conversions confirmées séparément |
| Revenus | Abonnements réellement payés et renouvellements |
| Stabilité | Crashes, erreurs API, latence et incidents |

Objectifs initiaux à tester : 1 000 utilisateurs, 30 partenaires et 10 partenaires disposés à payer. Ce ne sont ni des résultats acquis ni des seuils universels de réussite. Ne pas étendre à d'autres villes avant de vérifier rétention et valeur partenaire à Sfax.

## Ordre de travail

Sécurité → données fiables → recommandations → API et stabilité → exploitation → beta → lancement commercial. Les partenaires et le marketing se préparent en parallèle. Pas de réécriture intégrale ni de nouvelles fonctionnalités non indispensables avant validation du pilote.
