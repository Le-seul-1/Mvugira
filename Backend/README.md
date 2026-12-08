# Mvugira — API (Django REST Framework)

API du signalement d'abus et de violences basées sur le genre (VBG) au Burundi.
Ce service gère les signalements anonymes, les preuves nettoyées de leurs
métadonnées, l'assignation aux organisations partenaires et le suivi par code.

> Ce backend ne traite **que** les abus et VBG (harcèlement, violences
> physiques/sexuelles/psychologiques, abus de pouvoir, discrimination). Aucune
> logique « corruption ».

## Sommaire

- [Stack](#stack)
- [Démarrage rapide](#démarrage-rapide)
- [Configuration MySQL](#configuration-mysql)
- [Variables d'environnement](#variables-denvironnement)
- [Comptes et rôles](#comptes-et-rôles)
- [Endpoints](#endpoints)
- [Sécurité et confidentialité](#sécurité-et-confidentialité)
- [Conservation des données](#conservation-des-données)
- [Tests](#tests)

## Stack

- Python 3.12+ (testé avec 3.14)
- Django 6 / Django REST Framework
- SimpleJWT (access en mémoire + refresh en cookie httpOnly)
- MySQL 8 (`utf8mb4`) pour le développement et les tests
- Pillow (images), `filetype` (détection par octets magiques),
  `cryptography` (chiffrement Fernet), `ffmpeg`/`ffprobe` (audio/vidéo)
- `PyMySQL` (pur Python) : aucun paquet système `libmysqlclient-dev` requis

## Démarrage rapide

```bash
cd Backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
sudo apt install -y ffmpeg        # nettoyage audio/vidéo

cp .env.example .env
# Renseigner au moins DJANGO_SECRET_KEY, DB_* et FIELD_ENCRYPTION_KEY :
#   python -c "from cryptography.fernet import Fernet;print(Fernet.generate_key().decode())"

python manage.py migrate
python manage.py createsuperuser   # reconnu admin Mvugira via is_superuser
python manage.py runserver 127.0.0.1:8000
```

L'API répond sur `http://127.0.0.1:8000/api/`. L'administration Django
(`/admin/`) est **masquée par défaut** : l'activer en développement avec
`DJANGO_ADMIN_ENABLED=True`.

MySQL est la base cible. `DB_ENGINE=sqlite` reste possible pour un démarrage
sans serveur, mais n'est plus le mode prévu.

## Configuration MySQL

MySQL 8 avec `utf8mb4` est indispensable pour le Kirundi, le Français et les
emoji des descriptions libres.

```sql
CREATE DATABASE mvugira
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'mvugira'@'localhost' IDENTIFIED BY 'un-mot-de-passe-fort';
GRANT ALL PRIVILEGES ON mvugira.* TO 'mvugira'@'localhost';
FLUSH PRIVILEGES;
```

Puis dans `.env` :

```env
DB_ENGINE=mysql
DB_NAME=mvugira
DB_USER=mvugira
DB_PASSWORD=un-mot-de-passe-fort
DB_HOST=127.0.0.1
DB_PORT=3306
```

Un `docker-compose.yml` est fourni (mots de passe lus dans l'environnement,
jamais en dur) :

```bash
DB_PASSWORD=… MYSQL_ROOT_PASSWORD=… docker compose up -d
```

## Variables d'environnement

Voir `.env.example`. Les principales :

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | **obligatoire** | Clé secrète Django (aucune valeur de repli) |
| `DJANGO_DEBUG` | `False` | Mode debug (HTTPS et cookies sécurisés désactivés seulement en dev) |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1,0.0.0.0` | Hôtes autorisés |
| `DJANGO_NUM_PROXIES` | `0` | Proxies de confiance (`0` = `X-Forwarded-For` ignoré) |
| `DJANGO_ADMIN_ENABLED` | `False` | Expose `/admin/` |
| `DJANGO_SSL_REDIRECT` | `True` | Redirection HTTPS hors debug |
| `FIELD_ENCRYPTION_KEY` | **obligatoire** | Clé Fernet pour chiffrer les données identifiantes |
| `RETENTION_DAYS` | `730` | Conservation après clôture avant effacement |
| `DB_ENGINE` | `mysql` | `mysql` ou `sqlite` |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `mvugira` | Connexion MySQL |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | Serveur MySQL |
| `DB_SOCKET` | vide | Socket Unix prioritaire |
| `CORS_ALLOWED_ORIGINS` | frontend local | Origines autorisées (cookies inclus) |
| `EVIDENCE_MAX_SIZE_MB` | `25` | Taille max. d'une preuve |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, `DEFAULT_FROM_EMAIL` | — | Envoi SMTP hors debug (console en debug) |

## Comptes et rôles

Trois rôles, portés par `accounts.User` :

| Rôle | Accès |
| --- | --- |
| `ADMIN_MVUGIRA` | Tous les signalements, statistiques, organisations, comptes, journal |
| `PARTNER` | Uniquement les signalements assignés à **son** organisation (rattachement obligatoire) |
| `BENEFICIARY` | Compte bénéficiaire optionnel (le signalement reste possible sans compte) |

Un `PARTNER` doit toujours avoir une organisation, y compris lors d'une
modification partielle (`PATCH`).

## Endpoints

### Public (aucun jeton requis)

| Méthode | URL | Description |
| --- | --- | --- |
| `POST` | `/api/public/reports/` | Créer un signalement (multipart, preuves incluses) |
| `POST` | `/api/public/reports/track/` | Suivre un signalement : corps `{"tracking_code": "..."}` |

Le code est normalisé (`" mvg-ab12-cd34 "` fonctionne). Le suivi renvoie
`tracking_code`, `status`, `handled_by_partner`, les dates et un historique
`[{status, at, message}]` : **jamais** le nom d'organisation, la catégorie, la
province, la description ni les notes internes.

Types de VBG (`category`, liste fermée) : `HARCELEMENT`, `VIOLENCE_PHYSIQUE`,
`VIOLENCE_SEXUELLE`, `VIOLENCE_PSYCHOLOGIQUE`, `VIOLENCE_ECONOMIQUE`,
`ABUS_DE_POUVOIR`, `MARIAGE_FORCE_PRECOCE`, `AUTRE`.

### Authentification

| Méthode | URL | Description |
| --- | --- | --- |
| `POST` | `/api/auth/token/` | Renvoie `{access, user}` et pose le cookie `mvugira_refresh` |
| `POST` | `/api/auth/token/refresh/` | Lit le cookie, renvoie `{access}` (rotation) |
| `POST` | `/api/auth/logout/` | Révoque le refresh du cookie, l'efface → 204 |
| `GET` | `/api/auth/me/` | Profil courant (dont `is_admin_mvugira`) |

Le jeton de renouvellement n'est **jamais** dans le corps de la réponse : il
voyage dans un cookie `HttpOnly`, `SameSite=Strict` (et `Secure` hors debug),
limité à `/api/auth/`. 5 échecs de connexion bloquent le compte 15 minutes
(réponse 429).

### Équipe Mvugira (`ADMIN_MVUGIRA`)

| Méthode | URL | Description |
| --- | --- | --- |
| `GET` | `/api/admin/reports/` | Liste filtrée (`?status=`, `?search=`, `?unassigned=1`) |
| `GET` | `/api/admin/reports/{id}/` | Détail complet (preuves, historique) |
| `GET` | `/api/admin/reports/{id}/evidence/{public_id}/` | Télécharger une preuve |
| `POST` | `/api/admin/reports/{id}/assign/` | Assigner / transférer à une organisation |
| `POST` | `/api/admin/reports/{id}/reopen/` | Rouvrir un dossier clôturé (`{"note": ...}`) |
| `GET` | `/api/admin/access-logs/` | Journal des consultations (`?report=`, `?user=`) |
| `GET` | `/api/admin/stats/` | Compteurs du tableau de bord |
| `CRUD` | `/api/admin/partners/` | Organisations partenaires |
| `CRUD` | `/api/admin/users/` | Comptes |

### Partenaires (`PARTNER`)

| Méthode | URL | Description |
| --- | --- | --- |
| `GET` | `/api/partner/reports/` | Signalements de son organisation uniquement |
| `GET` | `/api/partner/reports/{id}/` | Détail (404 si autre organisation) |
| `GET` | `/api/partner/reports/{id}/evidence/{public_id}/` | Télécharger une preuve assignée |
| `POST` | `/api/partner/reports/{id}/status/` | Changer le statut, ajouter une note ou un message ({status?, note?, public_message?}) |
| `GET` | `/api/partner/stats/` | `{"unseen": n, "by_status": {...}}` pour son organisation |

Transitions d'un partenaire : `RECEIVED → IN_PROGRESS → REFERRED|CLOSED`,
`REFERRED → CLOSED`, `CLOSED` définitif (seul l'admin rouvre). Une note est
obligatoire pour clôturer. Une note sans statut est acceptée. Le champ
`public_message` est destiné à la victime (visible via son code) ; `note`
reste interne.

### Preuves et formats

Formats acceptés, **détectés par le contenu réel** (jamais l'extension ni le
type annoncé) : images `jpg`, `png`, `webp` ; audio `mp3`, `m4a`, `ogg` ;
vidéo `mp4`. 25 Mo max par fichier, 10 fichiers max. Un fichier impossible à
nettoyer est refusé (400), jamais stocké brut.

Les preuves ne sont **jamais** servies par `/media/` : uniquement par les
actions `…/evidence/{public_id}/` ci-dessus, qui journalisent chaque accès.

## Sécurité et confidentialité

- **Anonymat strict** : en mode anonyme, nom et contact sont refusés (400).
  Hors anonymat, le contact n'est gardé qu'avec consentement explicite.
- **Chiffrement au repos** : nom et contact du signalant sont chiffrés (Fernet)
  dans la base.
- **Métadonnées** : images ré-encodées (EXIF/GPS/texte supprimés), audio et
  vidéo recopiés par `ffmpeg` sans métadonnées ni chapitres.
- **Stockage privé** : `MEDIA_ROOT = private_media/`, noms UUID par année/mois,
  sans code de suivi dans le chemin.
- **Étanchéité partenaires** : queryset filtré par organisation (404 sinon),
  notes d'une autre organisation masquées dans l'historique.
- **Journal des consultations** : chaque ouverture de dossier ou téléchargement
  de preuve est enregistré (qui, quoi, IP, quand).
- **Anti-abus** : throttling sur la création (`10/min`), le suivi (`20/min`) et
  la connexion (`10/min`) ; clé client basée sur l'IP réelle (pas de
  `X-Forwarded-For` falsifiable).
- **Jetons** : access 30 min en mémoire, refresh 7 jours en cookie httpOnly,
  rotation + liste noire.
- **Réglages sûrs** : `DEBUG=False` par défaut, `SECRET_KEY` obligatoire, HSTS
  et cookies sécurisés hors debug, admin Django masqué.

### Avertissements `check --deploy` restants

`DJANGO_DEBUG=False python manage.py check --deploy` ne signale plus que :

- `security.W009` : la `DJANGO_SECRET_KEY` de développement est courte — en
  production, en générer une longue et aléatoire.
- `security.W021` : `SECURE_HSTS_PRELOAD` non activé (choix de déploiement :
  à n'activer qu'une fois le domaine en HTTPS stable).

## Conservation des données

Les dossiers clôturés depuis plus de `RETENTION_DAYS` jours (730 par défaut)
sont effacés : preuves supprimées, champs identifiants et notes vidés,
`purged_at` renseigné. Les données anonymes (type, province, dates, statut)
restent pour les statistiques.

Planification quotidienne (cron) :

```cron
0 3 * * * cd /chemin/vers/Backend && .venv/bin/python manage.py purge_closed_reports
```

Option d'inspection : `python manage.py purge_closed_reports --dry-run`.

## Tests

```bash
. .venv/bin/activate
python manage.py test -v 2
```

Les tests tournent sur MySQL (base `test_mvugira`) avec un `MEDIA_ROOT`
temporaire. Ils couvrent : codes de suivi, création + suivi public, absence de
fuite, formats et métadonnées des preuves (images, audio, vidéo), accès
authentifié aux preuves, journal des consultations, transitions de statut,
cloisonnement des notes, notifications, comptes (cookie, déconnexion,
verrouillage) et conservation.

## Frontend

- Les numéros d'urgence seront affichés par le frontend : emplacement prévu,
  **numéros à fournir** par le porteur du projet.
- Le frontend doit envoyer les requêtes avec `credentials: "include"` vers
  `/api/auth/` pour le cookie de renouvellement, et garder l'access token en
  mémoire uniquement.
