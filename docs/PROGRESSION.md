# Mvugira — Journal de progression

> **À lire en premier par tout agent qui reprend le travail.**
> Ce fichier est mis à jour à **chaque étape terminée** (cocher, ajouter le commit, noter les blocages).
> Dernière mise à jour : 2026-12-09.

## Documents de référence
- Règles de travail (phases, skills) : `CLAUDE.md`
- Cahier des charges validé : `docs/CAHIER_DES_CHARGES.md`
- Plan backend (16 tâches) : `docs/superpowers/plans/2026-12-08-backend-securisation-vbg.md`

## Règles à respecter absolument
- Ne **jamais** afficher, lire à voix haute ni committer `Backend/.env` (contient le mot de passe MySQL, la SECRET_KEY…).
- Le porteur du projet **n'utilise pas Docker** : MySQL 8.4 est installé nativement. Les commandes `sudo` sont lancées **par lui** (`! sudo …`).
- Statuts : on garde les codes existants `RECEIVED`, `IN_PROGRESS`, `REFERRED`, `CLOSED`.
- Tests backend : `cd Backend && .venv/bin/python manage.py test -v 2` (sur MySQL, base de test `test_mvugira`).
- Communication avec le porteur du projet : en français, explications simples.

## État d'avancement

### Phase 1 — Cadrage ✅
- [x] Audit backend + frontend par agents (2026-12-08)
- [x] Questions de cadrage Q1–Q22 répondues
- [x] Cahier des charges validé (2026-12-08)
- [x] MySQL branché : base `mvugira` utf8mb4, utilisateur `mvugira`, migrations appliquées, 6/6 tests verts
- [x] Anciennes données SQLite et preuves de test supprimées (par le porteur du projet)

### Préparation Phase 2 ✅
- [x] Plan backend rédigé
- [ ] « plan ok » du porteur du projet sur le plan backend — ⚠️ jamais donné : l'agent OpenCode a exécuté le plan sans cette validation (constaté le 2026-12-09)
- [x] `ffmpeg` installé (vérifié le 2026-12-08)
- [x] Réorganisation git effectuée (dépôt remonté à la racine) — voir section « Dépôt git » ci-dessous
- [x] Skills OpenCode installés (mattpocock, superpowers, ui-ux-pro-max, taste) — voir `CLAUDE.md`

### Phase 2 — Backend (mode subagent-driven, tâches **séquentielles**) ✅
Pour chaque tâche : test qui échoue → code → tests verts → relecture par un agent → commit → push sur `bonheur-d` → **mise à jour de ce fichier**.

| # | Tâche | État | Commit |
|---|---|---|---|
| 0 | Prérequis + socle de tests (MEDIA_ROOT temporaire) | ✅ | `074772c` |
| 1 | Réglages sûrs par défaut | ✅ | `4b55419` |
| 2 | Types de VBG en liste fermée | ✅ | `6b53dd9` |
| 3 | Code de suivi robuste aux collisions | ✅ | `f0f389b` |
| 4 | Anonymat strict + identité chiffrée | ✅ | `c17738e` |
| 5 | Preuves : formats autorisés + images nettoyées | ✅ | `c02b274` |
| 6 | Preuves : audio/vidéo nettoyés par ffmpeg | ✅ | `f27a34e` |
| 7 | Journal des consultations | ✅ | `7f3cbd5` |
| 8 | Téléchargement authentifié des preuves | ✅ | `57ac1a6` |
| 9 | Règles de statut, notes internes, message à la victime | ✅ | `cb47c96` |
| 10 | Notes cloisonnées après transfert | ✅ | `f3f92da` |
| 11 | Suivi public par POST, sans nom d'organisation | ✅ | `f8d3f2c` |
| 12 | Notification d'assignation + compteur partenaire | ✅ | `31970fe` |
| 13 | Comptes : cookie, déconnexion, verrouillage | ✅ | `0c948b7` |
| 14 | Effacement automatique après 24 mois | ✅ | `5375950` |
| 15 | Vérification finale + documentation | ✅ | `3d6d762` |
| 13 bis | Corrections issues de la relecture (voir ci-dessous) | ✅ | voir journal |

Légende : ⬜ à faire · 🔄 en cours · ✅ terminé · ⛔ bloqué (expliquer dessous)

### Phase 1 bis — Design UI (UI/UX Pro Max + Taste) ⬜
Nouveaux éléments à designer puis faire valider : gestion des comptes partenaires, journal des consultations, message à la victime, Quick Exit renforcé, encart numéros d'urgence.

### Phase 2 — Frontend ⬜
Plan à écrire **après** la Phase 1 bis et la fin du backend (il dépend des changements d'API documentés en tâche 15).

### Phase 3 — Audit sécurité ECC ⬜
ECC **non installé volontairement** jusqu'à cette phase (lourd, conflit de hooks avec Superpowers). Procédure exacte documentée dans `CLAUDE.md` (section « État d'installation des skills »).

## Dépôt git
- Le dépôt couvre toute la racine `Mvugira/` (remote `github.com/Le-seul-1/Mvugira`), avec `Frontend/` et `Backend/`. `main` = `0d4df1a`, intacte.
- Travail sur la branche `bonheur-d`, **poussée sur GitHub après chaque étape** (dernier push : `3d6d762`, 2026-12-09).
- Aucun secret suivi : `.env`, `.venv`, `private_media/`, `media/`, `*.sqlite3`, `node_modules`, `.superpowers/` sont ignorés.
- Anciennes données de test (SQLite, 4 images) déplacées par OpenCode dans `/tmp/opencode/mvugira-residual-backup/` : effacées au prochain redémarrage, rien ne les utilise.
- ⚠️ **Un seul agent à la fois** : les tests utilisent une base unique `test_mvugira` ; deux agents en parallèle se cassent mutuellement leurs tests (incident du 2026-12-09).

### Tâche 13 bis — corrections issues de la relecture (2026-12-09)
| # | Problème | État |
|---|---|---|
| 1 | Commentaire JPEG (`COM`) et profil ICC PNG survivent au nettoyage (`reports/evidence.py`) | ✅ |
| 3 | ffmpeg `-map 0` recopie pistes de données/sous-titres ; test sans piste vidéo | ✅ |
| 4 | `InvalidToken` non capturé dans `reports/fields.py` → 500 sur toute la liste | ✅ |
| 5 | `original_name` exposé aux partenaires | ✅ |
| 6 | Après transfert, B voit `changed_by_name` et `public_message` de A | ✅ |
| 7 | E-mail : destinataires visibles entre eux (`To`) ; pas d'`EMAIL_TIMEOUT` | ✅ |
| 8 | `DecompressionBombError` → 500 ; ffmpeg sans `-nostdin`/format forcé/`-protocol_whitelist` ; `reporter_name` chiffré dans `search_fields` ; tests de réglages trop faibles | ✅ |

### Compléments 13 bis (relecture du correctif, 2026-12-09) ✅
Photos MPO des téléphones récents acceptées (image principale en JPEG) ; images > 40 M pixels refusées ;
`FIELD_ENCRYPTION_KEY` validée au démarrage (`config/crypto.py`, clés multiples pour rotation) ;
identité en lecture seule dans l'admin Django ; une seule connexion SMTP, un e-mail par destinataire ;
migration `0010` qui efface les anciens noms de fichiers. **88 tests verts sur MySQL.**

## Cadrage v2 (PWA) — en cours ⏳
Brief reçu le 2026-12-09 : `docs/BRIEF_V2_PWA.md`. Questions Q1–Q12 posées au porteur du projet (point de départ du frontend,
compte bénéficiaire, multi-partenaires, réponses de la victime, nom des partenaires visible, validation/rejet par l'équipe,
suggestion par tags, modération des messages, brouillons hors ligne, pas de push pour la victime, notifications internes,
identifiants partenaires).
- ✅ Série 1 (Q1–Q12) validée le 2026-12-09 → reportée dans `docs/CAHIER_DES_CHARGES.md`, section « v2 ».
- ✅ Série 2 (Q13–Q22) validée le 2026-12-09 → **cadrage v2 terminé** (voir `docs/CAHIER_DES_CHARGES.md`, section v2).

### Suite de la v2 — ordre décidé (Q22)
| # | Étape | État |
|---|---|---|
| 1 | Resynchroniser le frontend actuel avec le backend — plan : `docs/superpowers/plans/2026-12-09-frontend-resync-api.md` (6 tâches, 0 à 5) — « plan ok » donné le 2026-12-09 (« continue ») | ✅ |
| 2 | Phase 1 bis : design system PWA (UI/UX Pro Max + Taste), validé par le porteur du projet | ✅ |
| 3 | Plan d'implémentation v2 : frontend PWA puis backend v2 (multi-partenaires, fils, tags) | ⬜ |
Le prototype d'origine du hackathon reste sur `main` (`0d4df1a`, dossier `public/mvugira/`).

## Points en suspens (hors plan)
- Numéros d'urgence à afficher : **à fournir** par le porteur du projet (ne rien inventer).
- Relecteur natif du Kirundi : à désigner.
- Hébergement : non décidé.

## Journal
- 2026-12-08 — Audit, cadrage, cahier des charges validé, MySQL branché, plan backend rédigé, fichier de progression créé.
- 2026-12-08 — Dépôt git remonté à la racine (3 commits sur `bonheur-d`, secrets vérés, `main` intacte) ; skills OpenCode installés (mattpocock déjà présent, superpowers v7.0.2 en plugin, ui-ux-pro-max + taste en symlinks globaux, ECC reporté en phase 3) ; push `bonheur-d` prêt, en attente du feu vert.
- 2026-12-09 — Phase 2 backend terminée : les 16 tâches du plan exécutées en TDD strict (68 tests verts sur MySQL), `check --deploy` propre hors W009/W021 documentés, README backend mis à jour.
- 2026-12-09 — Vérification par Claude Code : 68/68 tests verts ; OpenCode arrêté ; 18 commits poussés sur `bonheur-d` (`3d6d762`) ; relecture des tâches 0–13 → tâche 13 bis ouverte ; `.superpowers/` ignoré.
- 2026-12-09 — Tâche 13 bis terminée (corrections + compléments de relecture, 88 tests verts) ; libellé de repli pour les preuves dans le frontend ; désynchronisation frontend/backend documentée ; brief v2 PWA enregistré, cadrage v2 lancé (Q1–Q12).
- 2026-12-09 — Cadrage v2 : série 1 (Q1–Q12) validée et reportée dans le cahier des charges ; série 2 posée.
- 2026-12-09 — Cadrage v2 : série 2 (Q13–Q22) validée ; cadrage v2 terminé ; prochaine étape : plan de resynchronisation frontend.
- 2026-12-09 — Plan de resynchronisation frontend rédigé (tâches 0–5) ; en attente de validation du porteur du projet.
- 2026-12-09 — Resync frontend : tâche 0 terminée (commit 2ee704e)
- 2026-12-09 — Resync frontend : tâche 1 terminée (commit 4c158f6)
- 2026-12-09 — Resync frontend : tâche 2 terminée (commit 98f122c)
- 2026-12-09 — Resync frontend : tâche 3 terminée (commit 11656dd)
- 2026-12-09 — Resync frontend : tâche 4 terminée (téléchargement authentifié des preuves via axios/blob, composant `EvidenceLink`, 23 tests verts)
- 2026-12-09 — Resync frontend : tâche 5 terminée. Partie automatisée validée (23 tests Vitest, `tsc --noEmit`, lint, build), puis parcours de bout en bout dans un vrai Chromium : signalement VBG anonyme avec photo → suivi par POST depuis l'écran de succès (aucun `MVG-` dans l'URL) → connexion admin, session conservée après rechargement (cookie) → assignation au partenaire → téléchargement authentifié de la preuve → changement de statut par le partenaire → suivi public à jour → déconnexions. Aucune erreur JavaScript ni erreur CORS ; seuls des 401 attendus (tentative de restauration de session sans cookie) et un 404 de `favicon.ico` préexistant. Section « Désynchronisation connue » retirée.
- 2026-12-09 — Phase 1 bis terminée : design system PWA validé par le porteur (identité héritée du front de `main` : vert paix + ocre Burundi + neutres, contrastes vérifiés) et structure des pages/composants validée → `docs/DESIGN_PWA_V2.md`. Message masqué par l'équipe : caché complètement côté victime.
