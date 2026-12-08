# Backend Mvugira — sécurisation et domaine VBG — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Amener le backend Django existant au niveau du cahier des charges validé : domaine VBG fermé, preuves sûres (formats, métadonnées, accès), anonymat et chiffrement, règles de statut, cloisonnement des notes, comptes durcis, journal des consultations, notifications et conservation limitée.

**Architecture:** On garde les apps `accounts` et `reports` et les préfixes d'URL `api/auth|admin|partner|public`. La logique métier va dans des modules de service ciblés (`reports/evidence.py`, `reports/workflow.py`, `reports/audit.py`, `reports/notifications.py`, `accounts/lockout.py`, `accounts/cookies.py`). Les vues restent minces. Les tests passent de `reports/tests.py` à des paquets `tests/` par sujet.

**Tech Stack:** Python 3.14, Django 6.1, DRF, SimpleJWT (blacklist), MySQL 8.4 via PyMySQL, Pillow, `filetype` (détection par octets magiques), `cryptography` (Fernet), `ffmpeg`/`ffprobe` (binaires système).

**Spec:** `docs/CAHIER_DES_CHARGES.md` (validé le 2026-12-08).

## Global Constraints

- Toutes les commandes se lancent depuis `Backend/`. Pour les tests : `.venv/bin/python manage.py test <label> -v 2`. Base de test MySQL `test_mvugira` en `utf8mb4_unicode_ci`, jamais SQLite.
- Ne jamais lire, afficher ni committer le contenu de `Backend/.env`. On ajoute des clés à `.env.example` uniquement, avec des valeurs factices.
- Les codes de statut **existants** sont conservés : `RECEIVED`, `IN_PROGRESS`, `REFERRED`, `CLOSED` (= Reçu / En cours / Orienté / Clôturé du cahier des charges).
- Codes des types de VBG, **mot pour mot** : `HARCELEMENT`, `VIOLENCE_PHYSIQUE`, `VIOLENCE_SEXUELLE`, `VIOLENCE_PSYCHOLOGIQUE`, `VIOLENCE_ECONOMIQUE`, `ABUS_DE_POUVOIR`, `MARIAGE_FORCE_PRECOCE`, `AUTRE`.
- Formats de preuve autorisés (détectés par le contenu) : `image/jpeg`, `image/png`, `image/webp`, `audio/mpeg`, `audio/mp4` (m4a), `audio/ogg`, `video/mp4`. Tout le reste est refusé. 25 Mo maximum par fichier, 10 fichiers maximum.
- Un fichier dont on n'a pas pu retirer les métadonnées est **refusé** (400), jamais stocké brut.
- Le `tracking_code` n'apparaît jamais dans un chemin de fichier, dans une URL de l'API, dans un e-mail ni dans un journal.
- Les messages d'erreur destinés à l'utilisateur sont en français (comme l'existant).
- Les tests qui écrivent des fichiers héritent de `reports.tests.base.PrivateMediaTestMixin` (MEDIA_ROOT temporaire).
- Conservation : `RETENTION_DAYS` (par défaut `730`). Verrouillage de connexion : 5 échecs, puis blocage de 15 minutes.
- Commits : seulement si un dépôt git existe (voir Task 0) ; un commit par tâche, message `type(portée): résumé`.

## Review Focus

1. **Preuve déguisée** : un `.jpg` qui contient en réalité du HTML ou un SVG doit être refusé (400) et rien ne doit être écrit sur le disque. → test dans la Task 5.
2. **Vidéo de téléphone avec GPS** (balise `location` dans un mp4) : le GPS doit disparaître du fichier stocké. → test dans la Task 6.
3. **Partenaire B qui devine l'id d'une preuve du partenaire A** : réponse 404, et aucune entrée dans le journal des consultations. → test dans la Task 8.
4. **Victime qui tape son code en minuscules ou avec des espaces** (`" mvg-ab12-cd34 "`) : le suivi doit fonctionner. → test dans la Task 11.
5. **Échec de l'envoi de l'e-mail de notification** (SMTP en panne) : l'assignation doit quand même réussir. → test dans la Task 12.

---

### Task 0: Prérequis et socle de tests

**Files:**
- Modify: `Backend/requirements.txt`, `Backend/.env.example`
- Create: `Backend/reports/tests/__init__.py`, `Backend/reports/tests/base.py`, `Backend/accounts/tests/__init__.py`
- Move: `Backend/reports/tests.py` → `Backend/reports/tests/test_legacy.py`

**Interfaces:**
- Produces: `PrivateMediaTestMixin`, un mixin de `TestCase` qui fait `override_settings(MEDIA_ROOT=<tempdir>)` dans `setUpClass` et supprime le dossier dans `tearDownClass`. Produces aussi `make_partner(org_name: str) -> (User, PartnerOrganization)` et `make_admin() -> User` dans `reports/tests/base.py`.

- [ ] **Step 1 (humain)** : demander au porteur du projet de lancer `! sudo apt install -y ffmpeg`. Vérifier avec `ffmpeg -version | head -1`.
- [ ] **Step 2** : ajouter `filetype>=1.2` et `cryptography>=44` à `requirements.txt`, puis `.venv/bin/pip install -r requirements.txt`.
- [ ] **Step 3** : déplacer `reports/tests.py` vers `reports/tests/test_legacy.py` et faire hériter ses classes de `PrivateMediaTestMixin`.
- [ ] **Step 4** : lancer `.venv/bin/python manage.py test -v 2`. Résultat attendu : 6 tests OK, et aucun nouveau fichier dans `Backend/media/`.
- [ ] **Step 5 (si git)** : commit `test: paquets de tests et MEDIA_ROOT temporaire`.

---

### Task 1: Réglages sûrs par défaut

**Files:**
- Modify: `Backend/config/settings.py`, `Backend/config/urls.py`, `Backend/docker-compose.yml`, `Backend/.env.example`
- Test: `Backend/reports/tests/test_settings.py`

**Interfaces:**
- Produces : `settings.FIELD_ENCRYPTION_KEY` (str, obligatoire), `settings.RETENTION_DAYS` (int), `settings.MEDIA_ROOT = BASE_DIR / "private_media"`.

- [ ] **Step 1: tests qui échouent**
  - `test_media_is_not_served` : `self.client.get("/media/anything.jpg").status_code == 404`, même avec `override_settings(DEBUG=True)` (l'URL n'est plus déclarée).
  - `test_django_admin_hidden_by_default` : `/admin/` renvoie 404 quand `DJANGO_ADMIN_ENABLED` est absent. Rendre l'URLconf dépendante de `settings.DJANGO_ADMIN_ENABLED` et recharger avec `reload(config.urls)` + `clear_url_caches()`.
  - `test_throttle_ident_ignores_forwarded_for` : `settings.REST_FRAMEWORK["NUM_PROXIES"] == 0`, et `AnonRateThrottle().get_ident(req)` renvoie `REMOTE_ADDR` même quand `HTTP_X_FORWARDED_FOR="1.2.3.4"`.
- [ ] **Step 2** : lancer les tests → FAIL.
- [ ] **Step 3: implémenter**
  - `DEBUG = env_bool("DJANGO_DEBUG", False)`.
  - `SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]` (plus de valeur de repli).
  - Supprimer l'ajout forcé de `testserver`.
  - `NUM_PROXIES = int(os.getenv("DJANGO_NUM_PROXIES", "0"))` dans `REST_FRAMEWORK`.
  - `MEDIA_ROOT = BASE_DIR / "private_media"`.
  - `DJANGO_ADMIN_ENABLED = env_bool("DJANGO_ADMIN_ENABLED", False)`.
  - Supprimer le `static(MEDIA_URL…)` de `urls.py`.
  - Hors DEBUG : `SECURE_SSL_REDIRECT = env_bool("DJANGO_SSL_REDIRECT", True)`, `SECURE_HSTS_SECONDS = 31536000`, `SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = True`, `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")` seulement si `NUM_PROXIES > 0`.
  - `FIELD_ENCRYPTION_KEY = os.environ["FIELD_ENCRYPTION_KEY"]`.
  - `RETENTION_DAYS = int(os.getenv("RETENTION_DAYS", "730"))`.
  - `EMAIL_BACKEND` : console si DEBUG, sinon SMTP (`EMAIL_HOST` etc. depuis l'environnement). `DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "no-reply@mvugira.local")`.
  - `docker-compose.yml` : remplacer les mots de passe en dur par `${DB_PASSWORD}` / `${MYSQL_ROOT_PASSWORD}`.
  - `.env.example` : ajouter `FIELD_ENCRYPTION_KEY=` avec la commande de génération en commentaire (`python -c "from cryptography.fernet import Fernet;print(Fernet.generate_key().decode())"`), `RETENTION_DAYS=730`, `DJANGO_NUM_PROXIES=0`, `DJANGO_ADMIN_ENABLED=False`.
  - Ajouter à `Backend/.env` une vraie clé Fernet générée (**sans l'afficher**) et `DJANGO_ADMIN_ENABLED=True` pour le développement.
  - Ajouter `private_media/` à `.gitignore`.
- [ ] **Step 4** : lancer toute la suite → PASS. Puis `DJANGO_DEBUG=False .venv/bin/python manage.py check --deploy`. Résultat attendu : plus de W004, W008, W012, W016 ni W018.
- [ ] **Step 5** : commit `fix(config): réglages sûrs par défaut, médias privés`.

---

### Task 2: Types de VBG en liste fermée

**Files:**
- Modify: `Backend/reports/models.py` (`Report.category`), `Backend/reports/admin.py` (filtre)
- Create: migration `reports/0002_*`
- Test: `Backend/reports/tests/test_categories.py`

**Interfaces:**
- Produces : `Report.Category(models.TextChoices)` avec les 8 codes des Global Constraints ; `category = CharField(max_length=30, choices=Report.Category.choices)`. Les libellés en français reprennent le cahier des charges §2.1.

- [ ] **Step 1: tests**
  - `test_rejects_free_text_category` : un POST public avec `category="Harcèlement sexuel"` → 400, et la clé `category` est présente dans l'erreur.
  - `test_accepts_each_category` : boucle `subTest` sur les 8 codes → 201.
- [ ] **Step 2** : FAIL. **Step 3** : implémenter, `makemigrations reports`. Mettre à jour `test_legacy.py` pour utiliser `HARCELEMENT`. **Step 4** : PASS. **Step 5** : commit `feat(reports): types de VBG en liste fermée`.

---

### Task 3: Code de suivi robuste aux collisions

**Files:**
- Modify: `Backend/reports/models.py` (`Report.save`)
- Test: `Backend/reports/tests/test_tracking_code.py`

- [ ] **Step 1: test** `test_save_retries_on_integrity_error` : un rapport existe avec le code `MVG-AAAA-AAAA`. On patche `reports.models.generate_tracking_code` avec `side_effect=["MVG-AAAA-AAAA", "MVG-BBBB-BBBB"]` **et** on patche le contrôle `exists()` pour forcer la collision en base. Le nouveau rapport doit avoir `MVG-BBBB-BBBB`.
- [ ] **Step 2** : FAIL. **Step 3** : dans `save()` à la création, jusqu'à 5 tentatives, chacune dans `transaction.atomic()`, en capturant `IntegrityError` sur `tracking_code` ; à la 5ᵉ, on relance l'erreur. **Step 4** : PASS. **Step 5** : commit.

---

### Task 4: Anonymat strict et identité chiffrée

**Files:**
- Create: `Backend/reports/fields.py`
- Modify: `Backend/reports/models.py` (`reporter_name`, `reporter_contact`), `Backend/reports/serializers.py` (`PublicReportCreateSerializer.validate/create`), migration
- Test: `Backend/reports/tests/test_anonymity.py`

**Interfaces:**
- Produces : `EncryptedTextField(models.TextField)`, qui chiffre avec `Fernet(settings.FIELD_ENCRYPTION_KEY)` dans `get_prep_value` et déchiffre dans `from_db_value`. Une chaîne vide est stockée vide.

- [ ] **Step 1: tests**
  - `test_anonymous_rejects_identity` : `is_anonymous=True` + `reporter_name="Aline"` → 400 sur `reporter_name`. Même chose avec `reporter_contact`.
  - `test_contact_dropped_without_consent` : `is_anonymous=False`, nom, contact, `consent_to_contact=False` → 201, et `reporter_contact == ""` en base.
  - `test_identity_encrypted_at_rest` : après création avec consentement, `connection.cursor()` lit `SELECT reporter_name, reporter_contact FROM reports_report` : la valeur brute ne contient ni `"Aline"` ni `"+257"`, mais `Report.objects.get().reporter_name == "Aline"`.
- [ ] **Step 2** : FAIL. **Step 3** : implémenter, avec une migration `AlterField` (la base est vide, pas de reprise de données). **Step 4** : PASS. **Step 5** : commit.

---

### Task 5: Preuves — formats autorisés et images nettoyées

**Files:**
- Create: `Backend/reports/evidence.py` (remplace `strip_image_metadata` et `detect_media_type` de `services.py`, qui sont supprimés)
- Modify: `Backend/reports/serializers.py` (`validate_evidences`, `create`), `Backend/reports/models.py` (`Evidence`, `evidence_upload_to`, migration)
- Test: `Backend/reports/tests/test_evidence_images.py`

**Interfaces:**
- Produces :
  - `class RejectedEvidence(Exception)` (message en français, prêt à afficher).
  - `ALLOWED_MIME: dict[str, tuple[str, str]]` : mime → (`Evidence.MediaType`, extension).
  - `sniff(uploaded) -> tuple[str, str, str]` : (mime, media_type, ext), via `filetype.guess` sur les 261 premiers octets. Lève `RejectedEvidence` si le format est inconnu ou absent de la liste.
  - `sanitize(uploaded) -> tuple[ContentFile, str, str]` : (fichier propre, media_type, mime). Pour les images, à implémenter ici ; pour l'audio et la vidéo, délègue à la Task 6.
  - `Evidence.public_id = UUIDField(default=uuid4, unique=True, editable=False)`.
  - `Evidence.MediaType` perd `DOCUMENT`.
  - `evidence_upload_to` → `evidence/%Y/%m/<uuid4hex>.<ext>`, sans aucun lien avec le rapport.

- [ ] **Step 1: tests** (images générées avec Pillow dans les tests)
  - `test_jpeg_exif_gps_removed` : JPEG avec EXIF contenant une GPSInfo → le fichier stocké n'a pas d'EXIF (`Image.open(f).getexif()` vide, et `b"Exif"` absent des octets).
  - `test_png_text_chunks_removed` : PNG avec `PngInfo` `Author=Secret` → `b"Secret"` absent du fichier stocké.
  - `test_palette_png_preserved` : une image en mode `P` garde les mêmes pixels après nettoyage (`ImageChops.difference(...).getbbox() is None` après conversion RGBA).
  - `test_html_disguised_as_jpg_rejected` : `SimpleUploadedFile("x.jpg", b"<html><script>…", "image/jpeg")` → 400, et aucun fichier sous `MEDIA_ROOT`, aucun `Report` créé (création atomique).
  - `test_svg_rejected`, `test_pdf_rejected` → 400.
  - `test_stored_path_has_no_tracking_code` : `report.tracking_code not in evidence.file.name`, et le nom correspond à `^evidence/\d{4}/\d{2}/[0-9a-f]{32}\.(jpg|png|webp)$`.
  - `test_original_extension_ignored` : un PNG envoyé sous le nom `a.html` est stocké en `.png`.
- [ ] **Step 2** : FAIL. **Step 3** : implémenter. Image : `ImageOps.exif_transpose`, puis enregistrement dans le même format, sans passer `exif=`, `icc_profile=` ni `pnginfo`. Conserver le mode `P` et la transparence. Pas de `getdata()`. Toute la création (rapport et preuves) se fait dans `transaction.atomic()`. Si une preuve est refusée, les fichiers déjà écrits sont supprimés. **Step 4** : PASS. **Step 5** : commit.

---

### Task 6: Preuves — audio et vidéo nettoyés par ffmpeg

**Files:**
- Modify: `Backend/reports/evidence.py`
- Test: `Backend/reports/tests/test_evidence_av.py`

**Interfaces:**
- Produces : `strip_av_metadata(src_path: str, ext: str) -> bytes`, qui lance `ffmpeg -v error -i src -map 0 -map_metadata -1 -map_chapters -1 -c copy -fflags +bitexact -flags:v +bitexact -flags:a +bitexact -f <fmt> dst` via `subprocess.run(..., timeout=120, check=True)`, en écrivant dans un dossier temporaire. Si ffmpeg échoue ou dépasse le délai → `RejectedEvidence`.

- [ ] **Step 1: tests** (médias générés dans `setUpTestData` avec `ffmpeg -f lavfi -i sine=d=1` et `-metadata title=SECRET -metadata location=+03.38+029.36/`)
  - `test_mp4_location_removed` : `ffprobe -show_format -show_streams -of json` sur le fichier stocké → ni `SECRET` ni `location` dans les tags. Le flux est toujours décodable (`duration > 0`).
  - Même test pour `mp3`, `m4a` et `ogg` (`subTest`).
  - `test_corrupt_mp4_rejected` : 400 avec des octets `ftyp` valides mais un contenu tronqué.
- [ ] **Step 2** : FAIL. **Step 3** : implémenter. **Step 4** : PASS. **Step 5** : commit.

---

### Task 7: Journal des consultations

**Files:**
- Create: `Backend/reports/audit.py`
- Modify: `Backend/reports/models.py` (`AccessLog`, migration), `Backend/reports/views.py` (`retrieve` admin et partenaire), `Backend/reports/serializers.py`, `Backend/reports/admin_urls.py`
- Test: `Backend/reports/tests/test_access_log.py`

**Interfaces:**
- Produces :
  - `AccessLog(user FK PROTECT, report FK SET_NULL null, evidence FK SET_NULL null, action CharField choices VIEW_REPORT|DOWNLOAD_EVIDENCE, ip GenericIPAddressField null, created_at auto)`.
  - `log_access(request, action: str, report: Report, evidence: Evidence | None = None) -> None`.
  - `GET /api/admin/access-logs/?report=<id>&user=<id>`, réservé à `IsAdminMvugira`, paginé, champs `id, user, user_name, report, tracking_code, evidence, action, ip, created_at`.

- [ ] **Step 1: tests** : quand un partenaire ouvre le détail d'un dossier → 1 `AccessLog(VIEW_REPORT)`. Une **liste** ne crée aucune entrée. Un partenaire qui appelle `/api/admin/access-logs/` reçoit 403. Un admin filtre par `report` et ne voit que les entrées de ce rapport.
- [ ] **Step 2–5** : FAIL → implémenter (en surchargeant `retrieve` dans les deux viewsets) → PASS → commit.

---

### Task 8: Téléchargement authentifié des preuves

**Files:**
- Modify: `Backend/reports/views.py`, `Backend/reports/serializers.py` (`EvidenceSerializer.url`)
- Test: `Backend/reports/tests/test_evidence_download.py`

**Interfaces:**
- Consumes : `log_access` (Task 7), `Evidence.public_id` (Task 5).
- Produces :
  - action `@action(detail=True, url_path=r"evidence/(?P<public_id>[0-9a-f-]{36})")` sur `AdminReportViewSet` et `PartnerReportViewSet`. Elle renvoie une `FileResponse` avec `as_attachment=True`, `filename="preuve-<n>.<ext>"`, `Content-Type` = mime stocké, `X-Content-Type-Options: nosniff` et `Cache-Control: no-store`.
  - `EvidenceSerializer.url` = chemin de cette action (préfixe selon le viewset, transmis par le contexte `evidence_url_prefix`).
  - `Evidence.mime` CharField(50) rempli à la création (migration).

- [ ] **Step 1: tests**
  - Le partenaire assigné télécharge → 200, octets identiques au fichier stocké, 1 `AccessLog(DOWNLOAD_EVIDENCE)`.
  - Le partenaire B (autre organisation), avec un `public_id` valide de A → 404, et **aucun** `AccessLog` créé.
  - Une requête anonyme → 401.
  - Le champ `url` dans le détail ne commence pas par `/media/`.
- [ ] **Step 2–5** : FAIL → implémenter → PASS → commit.

---

### Task 9: Règles de statut, notes internes et message à la victime

**Files:**
- Create: `Backend/reports/workflow.py`
- Modify: `Backend/reports/models.py` (`ReportStatusHistory` : supprimer `is_internal`, ajouter `public_message` TextField blank et `author_organization` FK SET_NULL null ; `Report` : ajouter `closed_at` DateTimeField null), `Backend/reports/views.py` (`assign`, `update_status`, nouvelle action admin `reopen`), `Backend/reports/serializers.py` (`ReportStatusUpdateSerializer`, `ReportAssignSerializer`), migration
- Test: `Backend/reports/tests/test_workflow.py`

**Interfaces:**
- Produces :
  - `PARTNER_TRANSITIONS: dict[str, set[str]] = {RECEIVED: {IN_PROGRESS}, IN_PROGRESS: {REFERRED, CLOSED}, REFERRED: {CLOSED}, CLOSED: set()}`.
  - `class TransitionError(ValueError)`.
  - `record_event(report, user, *, to_status: str | None = None, note: str = "", public_message: str = "") -> ReportStatusHistory`. Si `to_status` vaut None ou le statut courant, c'est une note sans changement de statut. Il faut alors au moins `note` ou `public_message`, sinon `TransitionError`. La fonction valide contre `PARTNER_TRANSITIONS` quand `user.is_partner`. Un passage à `CLOSED` exige `note`, et `closed_at` est mis à jour. Elle remplit `author_organization = user.organization` pour un partenaire et `None` pour un admin.
  - `reopen(report, admin_user, note: str) -> ReportStatusHistory` : `CLOSED → IN_PROGRESS`, note obligatoire, `closed_at = None`.
  - `POST /api/partner/reports/{id}/status/` accepte `{status?, note?, public_message?}`. `TransitionError` → 400 `{"status": [msg]}`.
  - `POST /api/admin/reports/{id}/reopen/` `{note}`.
  - `assign` passe par `record_event` (la note de l'admin est interne).

- [ ] **Step 1: tests** : `CLOSED → IN_PROGRESS` par un partenaire → 400 ; `REFERRED → IN_PROGRESS` → 400 ; une note seule (sans `status`) → 200, statut inchangé, 1 entrée d'historique ; une clôture sans note → 400 ; une réouverture par un admin → `IN_PROGRESS` et `closed_at` remis à None ; une réouverture par un partenaire → 403 ; `public_message` est enregistré.
- [ ] **Step 2–5** : FAIL → implémenter → PASS → commit.

---

### Task 10: Notes cloisonnées après transfert

**Files:**
- Modify: `Backend/reports/serializers.py` (`PartnerReportSerializer.history`)
- Test: `Backend/reports/tests/test_partner_isolation.py`

**Interfaces:**
- Consumes : `author_organization` (Task 9).
- Produces : dans l'historique d'un partenaire, toutes les entrées restent visibles (statuts et dates). En revanche, `note` est remplacé par `null` quand `author_organization` est renseigné et différent de l'organisation du lecteur. Les notes d'admin (`author_organization` null) restent lisibles. Les vues admin restent inchangées et voient tout.

- [ ] **Step 1: tests** : A écrit la note `"chef de colline"`, l'admin transfère à B → le détail vu par B ne contient pas `"chef de colline"`, mais il contient la note de transfert de l'admin. Le détail admin contient les deux. Un partenaire qui accède au dossier d'une autre organisation via `/api/partner/reports/{id}/` → 404 (anti-IDOR).
- [ ] **Step 2–5** : FAIL → implémenter → PASS → commit.

---

### Task 11: Suivi public par POST, sans nom d'organisation

**Files:**
- Modify: `Backend/reports/public_urls.py`, `Backend/reports/views.py` (`PublicReportTrackView`), `Backend/reports/serializers.py` (`PublicTrackingSerializer`)
- Test: `Backend/reports/tests/test_tracking.py`

**Interfaces:**
- Produces :
  - `POST /api/public/reports/track/` avec le corps `{"tracking_code": str}`. L'ancienne route GET `…/track/<code>/` est **supprimée**.
  - Réponse : `{tracking_code, status, handled_by_partner: bool, created_at, updated_at, history: [{status, at, message}]}`. `history` ne contient que les changements de statut et les entrées qui ont un `public_message`. Elle ne contient jamais `note`.
  - La réponse au POST de création utilise le même sérialiseur.
  - Le code est normalisé avec `strip().upper()`, et une absence de code renvoie 404.

- [ ] **Step 1: tests**
  - `" mvg-xxxx-xxxx "` (en minuscules, avec des espaces) → 200.
  - La réponse ne contient ni le nom de l'organisation, ni `category`, ni `province`, ni `description`, ni `note`.
  - Le `public_message` d'un partenaire apparaît dans `history[-1]["message"]`.
  - Un GET sur `/api/public/reports/track/MVG-…/` → 404 ou 405.
  - Au-delà de 20 requêtes par minute → 429.
- [ ] **Step 2–5** : FAIL → implémenter → PASS → commit.

---

### Task 12: Notification d'assignation et compteur partenaire

**Files:**
- Create: `Backend/reports/notifications.py`
- Modify: `Backend/reports/models.py` (`Report.partner_seen_at` null, migration), `Backend/reports/views.py` (`assign`, `PartnerReportViewSet.retrieve`, `PartnerStatsView`), `Backend/reports/partner_urls.py`
- Test: `Backend/reports/tests/test_notifications.py`

**Interfaces:**
- Produces :
  - `notify_assignment(organization: PartnerOrganization) -> None`. Elle envoie **un** e-mail avec le sujet `"Mvugira — nouveau dossier assigné"` et le corps `"Un nouveau dossier a été assigné à votre organisation. Connectez-vous à votre espace Mvugira pour le consulter."`. Destinataires : `organization.contact_email` + les e-mails des membres actifs, sans doublon. Les exceptions sont capturées et journalisées (`logger.warning`, sans aucun identifiant de dossier).
  - L'assignation (et le transfert) remet `partner_seen_at` à `None`. Le `retrieve` d'un partenaire le renseigne s'il est vide.
  - `GET /api/partner/stats/` → `{"unseen": int, "by_status": {...}}`, limité à l'organisation du partenaire.

- [ ] **Step 1: tests** : après une assignation, `len(mail.outbox) == 1`, et ni le sujet ni le corps ne contiennent le `tracking_code`, la description ou la catégorie. Avec `send_mail` patché pour lever `SMTPException`, l'assignation renvoie quand même 200. `unseen` passe de 1 à 0 après l'ouverture du détail, puis remonte à 1 après un transfert vers cette organisation.
- [ ] **Step 2–5** : FAIL → implémenter (envoi via `transaction.on_commit`) → PASS → commit.

---

### Task 13: Comptes du personnel — cookie, déconnexion, verrouillage

**Files:**
- Create: `Backend/accounts/lockout.py`, `Backend/accounts/cookies.py`
- Modify: `Backend/accounts/views.py`, `Backend/accounts/urls.py`, `Backend/accounts/serializers.py`, `Backend/config/settings.py` (`CORS_ALLOW_CREDENTIALS = True`, taux `login: 10/min`)
- Test: `Backend/accounts/tests/test_auth.py`, `Backend/accounts/tests/test_users.py`

**Interfaces:**
- Produces :
  - `REFRESH_COOKIE = "mvugira_refresh"`. `set_refresh_cookie(response, token: str)` pose le cookie avec `httponly=True`, `secure=not settings.DEBUG`, `samesite="Strict"`, `path="/api/auth/"` et `max_age` = durée de vie du jeton de renouvellement. `clear_refresh_cookie(response)` le supprime.
  - `POST /api/auth/token/` → corps `{access, user}` (**sans** `refresh`) + cookie. Throttle scope `login`.
  - `POST /api/auth/token/refresh/` lit le cookie et renvoie `{access}` avec un nouveau cookie (rotation). Cookie absent ou invalide → 401.
  - `POST /api/auth/logout/` met le jeton de renouvellement du cookie sur liste noire et efface le cookie → 204, même si le cookie est absent.
  - `lockout.is_locked(username: str) -> bool`, `lockout.register_failure(username: str) -> None`, `lockout.reset(username: str) -> None`. Basé sur le cache, clé `lockout:<username.lower()>`, 5 échecs puis blocage de 900 secondes. Un compte bloqué → 429 avec le message `"Trop de tentatives. Réessayez dans 15 minutes."`, même quand le mot de passe est correct.
  - Le jeton ne contient plus `full_name` (seulement `role`).
  - `UserSerializer` expose `is_admin_mvugira` (lecture seule) et applique la règle « un `PARTNER` doit avoir une organisation », y compris en modification partielle.

- [ ] **Step 1: tests** : le login pose un cookie `HttpOnly` et `SameSite=Strict`, sans `refresh` dans le corps ; le refresh par cookie → 200 ; l'ancien jeton de renouvellement réutilisé après rotation → 401 ; après logout, le refresh → 401 ; 5 mauvais mots de passe puis le bon → 429, puis le login réussit en simulant l'expiration du blocage (`cache.delete` ou un temps patché) ; le jeton décodé ne contient pas `full_name` ; un `PATCH /api/admin/users/{id}/` avec `{"organization": null}` sur un partenaire → 400 ; `/api/auth/me/` contient `is_admin_mvugira`.
- [ ] **Step 2–5** : FAIL → implémenter → PASS → commit.

---

### Task 14: Effacement automatique après 24 mois

**Files:**
- Create: `Backend/reports/management/__init__.py`, `Backend/reports/management/commands/__init__.py`, `Backend/reports/management/commands/purge_closed_reports.py`
- Modify: `Backend/reports/models.py` (`Report.purged_at` null, migration)
- Test: `Backend/reports/tests/test_retention.py`

**Interfaces:**
- Consumes : `closed_at` (Task 9).
- Produces : la commande `purge_closed_reports [--dry-run]`. Pour chaque rapport `CLOSED` dont `closed_at <= now - RETENTION_DAYS jours` et `purged_at is None`, elle :
  - supprime les fichiers et les lignes `Evidence` ;
  - vide `reporter_name`, `reporter_contact`, `description` et `commune` ;
  - vide `note` et `public_message` de l'historique ;
  - renseigne `purged_at`.

  Elle conserve `tracking_code`, `category`, `sector`, `province`, `status` et les dates. Elle affiche le **nombre** de dossiers purgés, jamais leurs codes.

- [ ] **Step 1: tests** : un dossier clôturé depuis 731 jours est purgé (le fichier n'existe plus sur le disque, les champs sont vides, `category` est conservé). Un dossier clôturé depuis 729 jours n'est pas touché. Un dossier `IN_PROGRESS` ancien n'est pas touché. `--dry-run` ne modifie rien. Une deuxième exécution ne fait rien.
- [ ] **Step 2–5** : FAIL → implémenter → PASS → commit.

---

### Task 15: Vérification finale et documentation

**Files:**
- Modify: `Backend/README.md`

- [ ] **Step 1** : lancer `.venv/bin/python manage.py test -v 2`. Résultat attendu : tout est vert sur MySQL, et `Backend/media/` comme `Backend/private_media/` sont inchangés.
- [ ] **Step 2** : lancer `DJANGO_DEBUG=False .venv/bin/python manage.py check --deploy`. Résultat attendu : aucune erreur ; les avertissements restants sont listés dans le README.
- [ ] **Step 3** : dans le README, documenter les nouvelles variables d'environnement, l'installation de `ffmpeg`, la création du premier admin (`createsuperuser`, reconnu admin Mvugira via `is_superuser`), la planification quotidienne de `purge_closed_reports` (cron), les **changements d'API pour le frontend** (suivi en POST, cookie de renouvellement, logout, URLs des preuves, `public_message`, `partner/stats`, `access-logs`, codes de catégorie) et l'emplacement des numéros d'urgence (côté frontend, à fournir).
- [ ] **Step 4** : commit `docs: backend v1 sécurisé`.
