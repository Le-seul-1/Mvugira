# Mvugira — Journal de progression

> **À lire en premier par tout agent qui reprend le travail.**
> Ce fichier est mis à jour à **chaque étape terminée** (cocher, ajouter le commit, noter les blocages).
> Dernière mise à jour : 2026-12-08.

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

### Préparation Phase 2 — en attente du porteur du projet ⏳
- [x] Plan backend rédigé
- [ ] « plan ok » du porteur du projet sur le plan backend
- [x] `ffmpeg` installé (vérifié le 2026-12-08)
- [ ] Réorganisation git validée puis effectuée — voir section « Dépôt git » ci-dessous

### Phase 2 — Backend (mode subagent-driven, tâches **séquentielles**)
Pour chaque tâche : test qui échoue → code → tests verts → relecture par un agent → commit → push sur `bonheur-d` → **mise à jour de ce fichier**.

| # | Tâche | État | Commit |
|---|---|---|---|
| 0 | Prérequis + socle de tests (MEDIA_ROOT temporaire) | ⬜ | |
| 1 | Réglages sûrs par défaut | ⬜ | |
| 2 | Types de VBG en liste fermée | ⬜ | |
| 3 | Code de suivi robuste aux collisions | ⬜ | |
| 4 | Anonymat strict + identité chiffrée | ⬜ | |
| 5 | Preuves : formats autorisés + images nettoyées | ⬜ | |
| 6 | Preuves : audio/vidéo nettoyés par ffmpeg | ⬜ | |
| 7 | Journal des consultations | ⬜ | |
| 8 | Téléchargement authentifié des preuves | ⬜ | |
| 9 | Règles de statut, notes internes, message à la victime | ⬜ | |
| 10 | Notes cloisonnées après transfert | ⬜ | |
| 11 | Suivi public par POST, sans nom d'organisation | ⬜ | |
| 12 | Notification d'assignation + compteur partenaire | ⬜ | |
| 13 | Comptes : cookie, déconnexion, verrouillage | ⬜ | |
| 14 | Effacement automatique après 24 mois | ⬜ | |
| 15 | Vérification finale + documentation | ⬜ | |

Légende : ⬜ à faire · 🔄 en cours · ✅ terminé · ⛔ bloqué (expliquer dessous)

### Phase 1 bis — Design UI (UI/UX Pro Max + Taste) ⬜
Nouveaux éléments à designer puis faire valider : gestion des comptes partenaires, journal des consultations, message à la victime, Quick Exit renforcé, encart numéros d'urgence.

### Phase 2 — Frontend ⬜
Plan à écrire **après** la Phase 1 bis et la fin du backend (il dépend des changements d'API documentés en tâche 15).

### Phase 3 — Audit sécurité ECC ⬜
Demander au porteur du projet : `claude plugin enable ecc@ecc` + redémarrage ; à la fin : `claude plugin disable ecc@ecc`.

## Dépôt git
- État actuel : le dépôt est dans `Frontend/` (remote `github.com/Le-seul-1/Mvugira`), branche locale `bonheur-d` (pas encore poussée, au même niveau que `main`). Beaucoup de changements frontend non commités.
- Proposition en attente de validation : déplacer le dépôt à la racine `Mvugira/` sur `bonheur-d` (le frontend dans `Frontend/`, le backend dans `Backend/`), sans toucher `main`. Ajouter `private_media/` à `Backend/.gitignore` et vérifier qu'aucun secret n'est envoyé avant le premier push.

## Points en suspens (hors plan)
- Numéros d'urgence à afficher : **à fournir** par le porteur du projet (ne rien inventer).
- Relecteur natif du Kirundi : à désigner.
- Hébergement : non décidé.

## Journal
- 2026-12-08 — Audit, cadrage, cahier des charges validé, MySQL branché, plan backend rédigé, fichier de progression créé.
