# Mvugira — API (Django REST Framework)

API du signalement d'abus et de violences basées sur le genre (VBG) au Burundi.
Ce service gère les signalements anonymes, les preuves nettoyées de leurs
métadonnées, l'assignation aux organisations partenaires et le suivi par code.

> Ce backend ne traite **que** les abus et VBG (harcèlement, violences
> physiques/sexuelles/psychologiques, abus de pouvoir, discrimination). Aucune
> logique « corruption ».

## Sommaire

- [Stack](#stack)
- [Démarrage rapide (SQLite)](#démarrage-rapide-sqlite)
- [Configuration MySQL](#configuration-mysql)
- [Variables d'environnement](#variables-denvironnement)
- [Comptes et rôles](#comptes-et-rôles)
- [Endpoints](#endpoints)
- [Sécurité et confidentialité](#sécurité-et-confidentialité)
- [Tests](#tests)

## Stack

- Python 3.12+ (testé avec 3.14)
- Django 6 / Django REST Framework
- SimpleJWT (access + refresh)
- MySQL 8 (`utf8mb4`) en production, SQLite possible en développement
- Pillow pour le nettoyage EXIF des images
- `PyMySQL` (pur Python) : aucun paquet système `libmysqlclient-dev` requis

## Démarrage rapide (SQLite)

```bash
cd Backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Dans .env, mettre DB_ENGINE=sqlite pour démarrer sans serveur MySQL

python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000
```

L'API répond sur `http://127.0.0.1:8000/api/` et l'administration Django sur
`http://127.0.0.1:8000/admin/`.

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

Un `docker-compose.yml` est fourni pour lancer MySQL localement :

```bash
docker compose up -d
```

## Variables d'environnement

Voir `.env.example`. Les principales :

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | valeur de dev | Clé secrète Django |
| `DJANGO_DEBUG` | `True` | Mode debug |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Hôtes autorisés |
| `DB_ENGINE` | `mysql` | `mysql` ou `sqlite` |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `mvugira` | Connexion MySQL |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | Serveur MySQL |
| `DB_SOCKET` | vide | Socket Unix prioritaire |
| `CORS_ALLOWED_ORIGINS` | frontend local | Origines autorisées |
| `EVIDENCE_MAX_SIZE_MB` | `25` | Taille max. d'une preuve |

## Comptes et rôles

Trois rôles, portés par `accounts.User` :

| Rôle | Accès |
| --- | --- |
| `ADMIN_MVUGIRA` | Tous les signalements, statistiques, organisations, comptes |
| `PARTNER` | Uniquement les signalements assignés à **son** organisation |
| `BENEFICIARY` | Compte bénéficiaire optionnel (le signalement reste possible sans compte) |

Créer un compte partenaire depuis l'admin Django ou via `POST /api/admin/users/`
en renseignant `role: "PARTNER"` **et** une `organization`.

## Endpoints

### Public (aucun jeton requis)

| Méthode | URL | Description |
| --- | --- | --- |
| `POST` | `/api/public/reports/` | Créer un signalement (multipart, preuves incluses) |
| `GET` | `/api/public/reports/track/{code}/` | Suivre un signalement par code |

Le suivi public ne renvoie **jamais** le nom, le contact, la description ni les
notes internes. Seuls le statut, la catégorie, le secteur, la localisation, la
structure en charge et l'historique public sont exposés.

### Authentification

| Méthode | URL | Description |
| --- | --- | --- |
| `POST` | `/api/auth/token/` | Obtenir `access` + `refresh` + profil |
| `POST` | `/api/auth/token/refresh/` | Rafraîchir l'access token |
| `GET` | `/api/auth/me/` | Profil courant |

Exemple :

```bash
curl -X POST http://127.0.0.1:8000/api/auth/token/ \
  -H 'Content-Type: application/json' \
  -d '{"username": "admin", "password": "…"}'
```

### Équipe Mvugira (`ADMIN_MVUGIRA`)

| Méthode | URL | Description |
| --- | --- | --- |
| `GET` | `/api/admin/reports/` | Liste filtrée (`?status=`, `?search=`, `?unassigned=1`) |
| `GET` | `/api/admin/reports/{id}/` | Détail complet (preuves, historique) |
| `POST` | `/api/admin/reports/{id}/assign/` | Assigner / transférer à une organisation |
| `GET` | `/api/admin/stats/` | Compteurs du tableau de bord |
| `CRUD` | `/api/admin/partners/` | Organisations partenaires |
| `CRUD` | `/api/admin/users/` | Comptes |

### Partenaires (`PARTNER`)

| Méthode | URL | Description |
| --- | --- | --- |
| `GET` | `/api/partner/reports/` | Signalements de son organisation uniquement |
| `GET` | `/api/partner/reports/{id}/` | Détail (404 si autre organisation) |
| `POST` | `/api/partner/reports/{id}/status/` | Mettre à jour le statut + note interne |

Statuts : `RECEIVED` → `IN_PROGRESS` → `REFERRED` → `CLOSED`.
Un partenaire ne peut pas revenir à `RECEIVED` ; une note est obligatoire pour
clôturer un dossier.

## Sécurité et confidentialité

- **Anonymat** : un signalement peut être créé sans compte. Le `tracking_code`
  (`MVG-XXXX-XXXX`) est généré avec `secrets` et vérifié en base.
- **EXIF/GPS** : chaque image est ré-encodée dans une image neuve, ce qui
  supprime EXIF, GPS, XMP et commentaires. Les formats non décodables (HEIC sans
  plugin, SVG…) sont refusés plutôt que stockés avec leurs métadonnées.
- **Noms de fichiers opaques** : le nom d'origine est conservé en base pour
  l'affichage, mais le stockage utilise un UUID.
- **Étanchéité partenaires** : le queryset partenaire est filtré par
  organisation ; un dossier d'une autre organisation renvoie 404.
- **Contact** : le numéro/email du signalant n'est visible par un partenaire que
  si `consent_to_contact` est vrai.
- **Anti-abus** : throttling DRF sur la création (`10/min`) et le suivi
  (`20/min`), pour limiter le spam et l'énumération de codes.
- **JWT** : access 30 min, refresh 7 jours, rotation + liste noire.

⚠️ En production, servez les médias via un stockage privé (S3 signé ou Nginx
avec contrôle d'accès) plutôt que `MEDIA_URL` public.

## Tests

```bash
. .venv/bin/activate
python manage.py test
```

Les tests couvrent : génération/unicité du code, création + suivi anonyme,
absence de fuite dans le suivi public, isolation entre partenaires, refus des
images illisibles et suppression effective des métadonnées EXIF.
