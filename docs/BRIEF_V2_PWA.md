# Mvugira — Brief v2 : PWA Frontend-first (reçu le 2026-12-09)

> Statut : **brief brut, en cadrage (Phase 1)**. Rien n'est validé tant que les
> questions de cadrage (voir `docs/PROGRESSION.md`, section « Cadrage v2 ») n'ont
> pas reçu de réponse. Quand il est validé, ses décisions sont reportées dans
> `docs/CAHIER_DES_CHARGES.md` (section v2) ; en cas de conflit avec la v1, la v2
> validée l'emporte.

## Exigences du porteur du projet (texte d'origine, résumé fidèle)

1. **Méthode** : Étape 0 clarification (questions courtes) → Étape 1 Design System
   (UI/UX Pro Max) → Étape 2 pages & composants (Taste).
2. **PWA légère et résiliente** : chargement rapide, cache intelligent des
   assets et données essentielles, chargement progressif, brouillons / file
   d'attente si la connexion est faible ou coupée.
3. **Écran 1 — Bénéficiaire (PWA)** :
   - Splash screen / onboarding à la première ouverture (infos clés,
     fonctionnement sécurisé, mode d'emploi).
   - Authentification selon les règles retenues (compte ou parcours anonyme fluide).
   - **Bouton central** de signalement → parcours guidé étape par étape
     (type d'abus/VBG, contexte, détails, preuves) jusqu'à l'envoi.
   - Suivi de statut « en temps réel » : « En cours » dès que l'équipe Mvugira
     valide et transmet aux partenaires ; affichage des réponses/messages reçus.
4. **Écran 2 — Équipe Mvugira (admin)** :
   - Statistiques et **mini-rapports / filtres personnalisables** (types,
     **province**, tendances).
   - **Partenaires & tags** : ajout (nom, profil, domaine d'aide, **photo**,
     **tags** métier/géographiques), génération et transmission des identifiants.
   - **Validation, assignation, supervision** : le système analyse le type/les
     tags d'un signalement et **suggère des partenaires** ; l'équipe valide
     l'envoi vers **les partenaires sélectionnés (plusieurs possibles)** ;
     traçabilité des messages partenaires → bénéficiaire (preuve en cas de litige).
   - **Notification** quand un partenaire modifie son profil ou ses tags.
5. **Écran 3 — Partenaire** (interface distincte de l'admin) :
   - Connexion par identifiants (e-mail + mot de passe fournis).
   - Profil éditable : photo, missions, tags (modification → notification admin).
   - Un signalement peut être envoyé à **plusieurs partenaires** ; chacun peut
     écrire au bénéficiaire, mais **A ne voit jamais les messages de B**.
6. **Synchronisation** : après la structure frontend, adapter MySQL + DRF
   (relation signalement ↔ partenaires multiples, messages cloisonnés par
   partenaire, historique des statuts, notifications profil/tags, endpoints).

## Impacts connus sur la v1 (à arbitrer en cadrage)
- v1 : un signalement → **une** organisation. v2 : **plusieurs** partenaires.
- v1 Q19 : la victime ne voit pas le nom de l'organisation. v2 : elle voit des messages de partenaires.
- v1 Q20 : pas de complément de dossier par la victime. v2 : échanges de messages.
- v1 Quick Exit efface le stockage local. v2 : brouillons hors ligne stockés sur l'appareil.
- Le prototype d'origine du hackathon est conservé sur `main` (`0d4df1a`) :
  sur `main`, à la racine de l'époque : `public/mvugira/` (HTML/JS/CSS) et `src/routes/index.tsx`.
