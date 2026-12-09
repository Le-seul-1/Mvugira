# Mvugira — Cahier des charges (v1)

> Livrable de la Phase 1 (cadrage). Statut : **✅ validé le 2026-12-08**.
> Date : 2026-12-08. Source : audit de l'existant + séances de questions Q1 à Q22.

## 0. Contexte et principe directeur

Mvugira est une plateforme burundaise de signalement des **abus et Violences Basées sur le Genre (VBG)**.
Aucune logique « corruption » (déjà retirée du code).

Les victimes craignent les représailles. **Toute décision qui hésite entre confort et confidentialité tranche pour la confidentialité.**

**Approche (Q1)** : on garde et on renforce l'existant (Django REST Framework + MySQL, React/TanStack Start + shadcn), pas de réécriture.

## 1. Infrastructure

| Sujet | Décision |
|---|---|
| Base de données (Q2) | MySQL 8.4 installé localement (sans Docker), base `mvugira` en `utf8mb4_unicode_ci`. Utilisé en dev **et** pour les tests. SQLite retiré. ✅ Fait le 2026-12-08 (migrations appliquées, 6/6 tests verts). |
| Hébergement (Q11) | Non décidé. Configuration agnostique : réglages par variables d'environnement, proxy de confiance configurable (`NUM_PROXIES`), cache de throttling en mémoire en dev, Redis optionnel en production. |
| Anciennes données (Q15) | Supprimer `Backend/db.sqlite3` et les preuves de test de `Backend/media/evidence/`. |
| Réglages sûrs par défaut | `DEBUG=False` par défaut, pas de `SECRET_KEY` de repli, réglages HTTPS (HSTS, cookies sécurisés) activés hors dev, admin Django non exposé en production, pas de mots de passe en dur dans `docker-compose.yml`. |

## 2. Domaine métier

### 2.1 Types de VBG (Q3)
Liste fermée (remplace le texte libre `category`), traduite en rn/fr/en :
`HARCELEMENT`, `VIOLENCE_PHYSIQUE`, `VIOLENCE_SEXUELLE`, `VIOLENCE_PSYCHOLOGIQUE`, `VIOLENCE_ECONOMIQUE`, `ABUS_DE_POUVOIR`, `MARIAGE_FORCE_PRECOCE`, `AUTRE`.

### 2.2 Statuts et transitions (Q7)
```
RECU → EN_COURS → ORIENTE → CLOTURE
              └──────────→ CLOTURE
```
- Clôture : note obligatoire.
- Réouverture d'un dossier clôturé : **admin uniquement**.
- Le partenaire peut ajouter une note **sans** changer le statut.
- Toute transition est historisée (`ReportStatusHistory`).

### 2.3 Notes et messages (Q6)
- Note de partenaire = **interne par défaut** (jamais visible publiquement).
- Champ distinct : **message à la victime**, volontaire, affiché sur la page de suivi.
- Après transfert A → B : B voit le dossier, les preuves et l'historique des statuts, **pas les notes internes de A**. L'admin voit tout.

### 2.4 Anonymat et contact (Q8)
- Mode anonyme : nom et contact **interdits** (rejetés par l'API).
- Mode non anonyme : contact enregistré **uniquement si** consentement à être recontacté·e ; nom et contact **chiffrés au repos** (clé issue de l'environnement).
- `tracking_code` `MVG-XXXX-XXXX` (aléatoire cryptographique, ~2^40) ; réessai en cas de collision concurrente.

### 2.5 Conservation (Q16)
24 mois après la clôture (durée réglable par variable d'environnement) : suppression automatique des preuves et des données identifiantes ; conservation de données anonymes pour statistiques (type, province, dates).

## 3. Preuves multimédias (Q4, Q5)

- Formats acceptés : **images** (jpg, png, webp), **audio** (mp3, m4a, ogg), **vidéo** (mp4). Tout le reste est refusé (pas de PDF, HTML, SVG, documents).
- Type vérifié **par le contenu réel du fichier** (octets magiques), pas par l'extension ni le type annoncé par le client.
- Suppression des métadonnées : images ré-encodées proprement (EXIF/GPS), audio et vidéo via `ffmpeg`. Un fichier impossible à nettoyer est **refusé**, jamais stocké brut.
- Stockage : nom aléatoire (UUID) dans un dossier **non public**, sans `tracking_code` dans le chemin.
- Accès : **uniquement** par l'API (`GET …/evidence/<uuid>/`), réservé à l'admin et au partenaire assigné. `/media/` n'est plus servi publiquement.
- Limites existantes conservées : 25 Mo par fichier, 10 fichiers maximum.

## 4. Sécurité des comptes et de l'API

| Sujet | Décision |
|---|---|
| Rôles | `ADMIN_MVUGIRA`, `PARTNER` (rattaché obligatoirement à une organisation, y compris en modification), `BENEFICIARY` (optionnel). Le frontend se base sur le même critère d'admin que le backend (plus de `is_staff`). |
| Jetons (Q10) | Jeton d'accès **en mémoire** ; jeton de renouvellement en **cookie `httpOnly`, `Secure`, `SameSite=Strict`** posé par Django. Frontend et API sous le même domaine principal. Plus aucun jeton dans `localStorage`. |
| Connexion (Q21) | Mots de passe forts ; blocage 15 min après 5 échecs ; endpoint de **déconnexion** qui révoque le jeton ; premier admin créé par commande. 2FA reportée à la v2. Pas de données personnelles inutiles dans le jeton. |
| Throttling | Clé client fiable (pas de `X-Forwarded-For` falsifiable) ; limites dédiées sur la création de signalement, le suivi et la connexion. |
| Isolation | Filtrage par organisation dans les requêtes (déjà en place), à couvrir par des tests anti-IDOR. |
| Journal des consultations (Q17) | Enregistrement de qui a consulté quel dossier ou quelle preuve, et quand ; consultable par l'équipe Mvugira. |

## 5. Écrans

### 5.1 Écran 1 — Bénéficiaire (public, anonyme)
- Formulaire de signalement (existant) : liste fermée des types de VBG, règles d'anonymat/consentement, formats de preuves autorisés.
- Page de suivi par code (Q19) : statut, dates, **message du partenaire à la victime** ; affiche « Pris en charge par un partenaire » **sans nom d'organisation**. Le code n'apparaît **jamais dans l'URL**.
- **Quick Exit** (Q9), sur toutes les pages publiques :
  - bouton permanent + touche **Échap** ;
  - navigation publique en mode « replace » (une seule entrée Mvugira dans l'historique) ;
  - effacement de `localStorage` et `sessionStorage` ;
  - redirection vers une recherche « météo Bujumbura ».
- Numéros d'urgence (Q22) : emplacement prévu sur les pages signalement et suivi ; **numéros à fournir** par le porteur du projet (aucun numéro inventé).
- Mobile / connexion lente : police auto-hébergée ou police système (plus d'appel à Google Fonts), image `og-image.png` manquante à fournir ou à retirer.
- Complément de dossier par la victime (Q20) : **v2**.

### 5.2 Écran 2 — Équipe Mvugira (admin)
- Existant : liste et filtres des signalements, statistiques, assignation/transfert, gestion des organisations partenaires.
- Ajouts : **gestion des comptes des agents partenaires** (création, désactivation) (Q14) ; consultation du journal des consultations ; réouverture d'un dossier clôturé ; lecture de toutes les notes.

### 5.3 Écran 3 — Partenaire
- Existant : signalements assignés uniquement, changement de statut avec note.
- Ajouts : respect des transitions, note sans changement de statut, distinction note interne / message à la victime, téléchargement des preuves via l'API.
- Notification (Q18) : e-mail **neutre et sans détail** à l'assignation (affiché dans le terminal en dev) + compteur dans le tableau de bord.

## 6. Multilinguisme (Q12)
- react-i18next, langues `rn`, `fr` (langue de repli), `en`.
- Compléter les **66 clés manquantes en Kirundi**, marquées « à relire par une personne de langue maternelle » (relecteur à désigner).
- Traduire les pages 404 / erreur ; attribut `<html lang>` dynamique.
- Libellés des types de VBG et des statuts dans les trois langues.

## 7. Qualité (Q13)
- Backend : tests Django exécutés sur MySQL. Ajouter des tests pour l'assignation et le transfert, les transitions de statut, l'anti-IDOR, le throttling, les preuves (formats, métadonnées, accès) et les comptes. Les tests utilisent un `MEDIA_ROOT` temporaire.
- Frontend : mise en place de **Vitest + React Testing Library + MSW**, puis TDD strict (Phase 2).
- Audit sécurité et performance avec ECC avant la fusion finale (Phase 3).

## 8. Hors périmètre v1
Double authentification, complément de dossier par la victime, choix d'hébergement, relecture native du Kirundi, liste des numéros d'urgence.

## 9. Étapes suivantes
1. **Validation de ce document** par le porteur du projet.
2. **Phase 1 bis** : design system pour les nouveaux éléments d'interface (gestion des comptes partenaires, journal des consultations, message à la victime, Quick Exit, encart urgences).
3. **Phase 2** : plan en micro-tâches (`writing-plans`), puis exécution TDD par agents en parallèle, backend d'abord.
4. **Phase 3** : audit ECC.

---

# v2 — PWA Frontend-first (cadrage en cours)

> Source : `docs/BRIEF_V2_PWA.md`. Décisions ci-dessous **validées le 2026-12-09** (série 1, Q1–Q12, toutes « oui » aux recommandations).
> En cas de conflit avec la v1 ci-dessus, **la v2 l'emporte**.

| # | Sujet | Décision v2 |
|---|---|---|
| Q1 | Point de départ | On garde l'app React actuelle (TanStack Start, branchée API, Quick Exit, rn/fr/en) et on la transforme en PWA. On reprend du prototype d'origine (`main`, `public/mvugira/`) l'apparence/parcours qui plaisent au porteur du projet (à préciser en Phase 1 bis). |
| Q2 | Compte bénéficiaire | **Anonyme, sans compte.** Suivi par code `MVG-…`, mémorisé discrètement dans l'app et protégé par un **code PIN**. |
| Q3 | Multi-partenaires | Un signalement peut être envoyé à **plusieurs** partenaires. **Un fil de messages par partenaire** ; A ne voit jamais le fil de B ; l'équipe Mvugira voit tous les fils. (Remplace « une seule organisation » de la v1.) |
| Q4 | Réponse de la victime | La victime **peut répondre** dans chaque fil, **texte uniquement** (pas de nouvelle preuve). (Remplace v1 Q20.) |
| Q5 | Nom du partenaire | Côté victime, chaque fil porte un **nom neutre** (« Partenaire 1 », « Partenaire 2 »…). Le partenaire peut se présenter dans son message s'il le juge sûr. |
| Q6 | Validation | Statut « Reçu » jusqu'à validation par l'équipe ; « **En cours** » dès qu'elle valide et transmet. L'équipe peut **rejeter** un signalement abusif avec un message à la victime. |
| Q7 | Suggestion | Partenaires **suggérés** par tags de **type de VBG** + tags de **province** ; l'équipe **confirme toujours** (jamais d'envoi automatique). |
| Q8 | Modération des messages | Messages partenaires → victime **envoyés immédiatement** ; l'équipe peut tous les **relire** (traçabilité/litige) et **masquer** un message inapproprié. |
| Q9 | Brouillons hors ligne | Brouillon gardé sur l'appareil, **effacé par le Quick Exit** et **automatiquement 24 h** après la dernière modification. Envoi en **file d'attente** automatique au retour du réseau. |
| Q10 | Notifications victime | **Aucune notification push.** Mise à jour à l'ouverture de l'app + badge interne. |
| Q11 | Notifications équipe/partenaires | **Cloche + compteur** dans les tableaux de bord + e-mail neutre existant. L'équipe est notifiée quand un partenaire **modifie son profil ou ses tags**. |
| Q12 | Identifiants partenaires | Mot de passe **provisoire généré**, **changement obligatoire** à la 1re connexion ; transmis par l'équipe hors e-mail (jamais envoyé par e-mail). |

### Série 2 (Q13–Q22) — validée le 2026-12-09

| # | Sujet | Décision v2 |
|---|---|---|
| Q13 | Statut multi-partenaires | **Statut par partenaire** (Reçu / En cours / Orienté / Clôturé). Statut global côté victime : « En cours » tant qu'au moins un partenaire est actif ; « Clôturé » quand **tous** ont clôturé **ou** quand l'équipe Mvugira clôture le dossier. |
| Q14 | Fil clôturé | La victime voit « Partenaire N : terminé » et **ne peut plus écrire** dans ce fil ; les autres fils restent ouverts. |
| Q15 | Tags | **Liste fermée** gérée par l'équipe (pas de tags libres). Famille **Domaine** : les 8 types de VBG + services (Soutien psychologique, Aide juridique, Soins médicaux, Hébergement d'urgence). Famille **Zone** : les 18 provinces + « National ». |
| Q16 | PIN victime | PIN **4 chiffres** protégeant la liste des codes de suivi stockés dans l'app. **5 erreurs → codes effacés** de l'appareil (ressaisie manuelle possible). PIN oublié → même chose. |
| Q17 | Mini-rapports | **Filtres enregistrés** (période, types, provinces, statut, partenaire) → chiffres + graphiques simples (par type, par province, évolution) ; **export CSV sans donnée identifiante**. Pas d'éditeur libre. |
| Q18 | Photo partenaire | Logo/photo d'organisation, visible **par l'équipe et le partenaire uniquement, jamais par la victime** ; métadonnées retirées comme les preuves. |
| Q19 | Onboarding | 3 écrans courts, passables, affichés **une seule fois**, dans la langue choisie : « Mvugira t'écoute » · « Tu restes anonyme » (pas de compte, code, PIN) · « Sortie rapide » (bouton + Échap). Puis écran principal avec **bouton central « Signaler »**. Textes rédigés par Claude, **relus par le porteur du projet**. |
| Q20 | App installée | Nom et logo **« Mvugira »** ; option d'icône/nom neutre **reportée** (plus tard). |
| Q21 | Rafraîchissement | Vérification **toutes les 60 s** quand l'app est ouverte + au retour sur l'app (pas de connexion permanente). |
| Q22 | Ordre de travail | 1) Resynchroniser le frontend actuel avec le backend (suivi POST, cookie de renouvellement, téléchargement des preuves, codes VBG) · 2) Phase 1 bis : design system PWA validé par le porteur du projet · 3) Plan d'implémentation v2 : frontend d'abord, puis backend v2 (multi-partenaires, fils de messages, tags). |

**Cadrage v2 terminé** (série 1 + série 2). Points encore ouverts, hors blocage : textes d'onboarding à relire, préférences visuelles du prototype d'origine (Phase 1 bis), numéros d'urgence, relecteur Kirundi, hébergement.
