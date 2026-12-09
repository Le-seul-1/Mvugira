# Mvugira PWA v2 — Design system & structure des pages

> Statut : **design system validé** (2026-12-09, hérité du front de `main`).
> Structure des pages proposée, à valider avant implémentation.
> Source des décisions produit : `docs/CAHIER_DES_CHARGES.md` (section v2, Q1–Q22).

## 1. Design system (validé)

Hérité du prototype `main` (`public/mvugira/styles.css`) : « vert paix, ocre Burundi, neutres ».

### Palette
| Rôle | Couleur | Règle |
|---|---|---|
| Primaire | `#0B6E4F` (green-700) | Boutons, liens — 6.25:1 sur blanc |
| Primaire profond | `#064E3B` (green-900) | Titres sur fond clair — 9.23:1 |
| Vert clair | `#10B981` (green-500) | **Décoratif seulement** (2.54:1) |
| Ocre | `#D97706` | Accents et grandes icônes ; texte fin en `#B45309` |
| Neutres | échelle `ink` `#0F172A → #F8FAFC` | Texte, bordures, surfaces |
| Danger | `#DC2626` | Urgence, erreurs — 4.83:1 |
| Fond | dégradé `#F0FAF5 → #F8FAFC` | Comme `main` |

- Thème clair uniquement (mode sombre reporté).
- États de statut : Reçu (ink), En cours (ocre), Orienté (bleu info `#2563EB`), Clôturé (vert-700).

### Typographie
- **Plus Jakarta Sans**, auto-hébergée en `.woff2` (repli `system-ui`), base **16 px**, secondaire 14 px min.
- h1 26 / h2 20 / h3 16, graisses 800/700/600/500/400 comme `main`.
- Les libellés doivent tolérer +30 % de longueur (fr/en/rn).

### Formes
- Rayons 14 (champ/bouton), 20 (carte), 26 (grand bloc) ; ombres douces de `main`.
- Espacement 4 px : 4 · 8 · 12 · 16 · 24 · 32 · 48. Cibles tactiles ≥ 44×44 px.

### Mouvement
- Entrées 350 ms (fade + léger translate, comme `main`), interactions 150 ms, `prefers-reduced-motion` respecté.

## 2. Architecture des espaces

Trois interfaces distinctes, même identité visuelle :

| Espace | Public | Forme |
|---|---|---|
| Bénéficiaire | victimes, sans compte | PWA mobile, coque centrée ≤ 480 px |
| Équipe Mvugira | `ADMIN_MVUGIRA` | Dashboard responsive (desktop d'abord) |
| Partenaire | `PARTNER` | Dashboard responsive, distinct de l'admin |

Rafraîchissement : toutes les 60 s quand l'app est ouverte + au retour sur l'app (Q21). Aucun push.

## 3. Espace bénéficiaire (PWA)

### Pages
| Route | Contenu |
|---|---|
| `/` | En-tête logo + pastille ; héros ; **bouton central « Signaler »** ; accès « Suivre un signalement » ; bandeau urgence |
| `/onboarding` | 3 écrans passables, une seule fois (Q19) : « Mvugira t'écoute » · « Tu restes anonyme » · « Sortie rapide » |
| `/signaler` | Parcours guidé en étapes (stepper) |
| `/suivi` | Liste des codes enregistrés (protégée par PIN) + saisie d'un code |
| `/suivi/detail` | Statut global, journal, **fils de messages par partenaire** (état en mémoire, jamais de code dans l'URL) |
| `/aide` | Numéros d'urgence (à fournir) et conseils |

### Parcours de signalement (`/signaler`)
1. **Type de VBG** (8 cartes-radio) · 2. **Contexte** (secteur, province, commune) · 3. **Détails** (description) · 4. **Preuves** (images/audio/vidéo, 10 max) · 5. **Récapitulatif** → envoi.
- Brouillon local sauvegardé à chaque étape (effacé par Quick Exit et après 24 h, Q9).
- Hors ligne : bandeau « Enregistré sur l'appareil, envoi automatique au retour du réseau ».
- Succès : code affiché, bouton copier, consigne de confidentialité.

### Sécurité et discrétion
- **Sortie rapide** permanente (bouton + touche Échap) sur toutes les pages publiques : remplace l'historique, efface les données locales (hors brouillons, qui sont effacés aussi), redirige vers « météo Bujumbura ».
- **PIN 4 chiffres** sur la liste des codes ; 5 erreurs → codes effacés (Q16).
- Textes neutres, aucun nom d'organisation visible (Q5), pas de contenu sensible dans les métadonnées de partage.

### Composants
`MobileShell` · `AppHeader` · `PrimaryCTA` (gros bouton central) · `OnboardingSlides` · `Stepper` · `RadioCardGroup` · `TextField` / `Textarea` / `Select` · `EvidenceDropzone` · `OfflineBanner` · `DraftBadge` · `CodeCard` (code + copier) · `PinPad` · `StatusBadge` · `ThreadMessage` · `Timeline` · `QuickExitButton` · `EmergencyBanner` · `Toast` · `Skeleton` · `EmptyState`.

## 4. Espace équipe Mvugira (admin)

### Pages
| Route | Contenu |
|---|---|
| `/admin/connexion` | Identifiants ; changement obligatoire si mot de passe provisoire |
| `/admin` | Vue d'ensemble : chiffres clés, cloche + compteur |
| `/admin/signalements` | Liste dense, filtres (statut, type, province, partenaire, période) |
| `/admin/signalements/:id` | Détail complet |
| `/admin/partenaires` | Organisations : logo, profil, tags, identifiants |
| `/admin/comptes` | Agents partenaires (créer/désactiver) |
| `/admin/rapports` | Filtres enregistrés, graphiques, export CSV (Q17) |
| `/admin/journal` | Journal des consultations |

### Détail d'un signalement
- Identité chiffrée affichée au personnel, description, preuves (téléchargement journalisé).
- **Validation** : accepter (statut « En cours ») ou **rejeter** avec message à la victime (Q6).
- **Suggestion de partenaires** par tags type VBG + province, **confirmation manuelle toujours requise** (Q7) ; envoi à plusieurs partenaires.
- **Fils de messages** : tous les fils visibles, **modération** (masquer un message, Q8) ; message à la victime ; notes internes.
- Réouverture d'un dossier clôturé ; historique complet.

### Composants
`DashboardShell` (sidebar + topbar) · `StatCard` · `DataTable` (tri, filtres, pagination) · `FilterBar` · `PartnerSuggestion` · `MultiSelect` · `ThreadPanel` · `ModerationMenu` · `StatusBadge` · `TagChip` · `ConfirmDialog` · `Chart` (barres/lignes simples) · `CsvExportButton` · `NotificationBell` · `AuditTable`.

## 5. Espace partenaire

### Pages
| Route | Contenu |
|---|---|
| `/partenaire/connexion` | Identifiants (mot de passe provisoire → changement obligatoire) |
| `/partenaire` | Tableau de bord : cloche + compteur, ses dossiers |
| `/partenaire/dossiers` | Liste filtrée par statut de son organisation |
| `/partenaire/dossiers/:id` | Détail : **uniquement son fil**, statut de son organisation, réponse à la victime |
| `/partenaire/profil` | Photo/logo, missions, tags (édition → notification admin, Q11) |

### Règles
- Le partenaire ne voit **que son fil** : jamais les messages d'un autre partenaire (Q3) ; l'admin voit tout.
- Statut **par partenaire** (Q13) ; quand il clôture, la victime voit « Partenaire N : terminé » et ne peut plus écrire dans ce fil (Q14).
- La victime peut **répondre** en texte dans chaque fil (Q4).

### Composants
`DashboardShell` · `NotificationBell` · `ReportList` · `PartnerThread` (messages + réponse) · `PartnerStatusControl` · `ProfileForm` · `TagSelector` (liste fermée, Q15) · `LogoUpload` (métadonnées retirées, Q18).

## 6. Bibliothèque de composants partagés

- **Mise en page** : `MobileShell`, `DashboardShell`, `AuthLayout`, `PageHeader`.
- **Navigation** : `AppHeader`, `Sidebar`, `BottomNav` (≤ 5), `Tabs`, `Breadcrumbs`.
- **Formulaires** : `TextField`, `Textarea`, `Select`, `RadioCardGroup`, `Checkbox`, `PinPad`, `FileDropzone`, `Stepper`.
- **Données** : `StatusBadge`, `TagChip`, `DataTable`, `StatCard`, `Timeline`, `ThreadMessage`, `Chart`, `EmptyState`, `Skeleton`.
- **Retour** : `Toast`, `Alert`, `ConfirmDialog`, `Modal`, `Sheet`.
- **Sécurité/PWA** : `QuickExitButton`, `EmergencyBanner`, `OfflineBanner`, `InstallPrompt`, `UpdatePrompt`.

Tous les composants : accessibles (label visible, focus, contraste 4.5:1, 44 px), traduits fr/en/rn, icônes SVG Lucide (jamais d'emoji).

## 7. Responsive

- Bénéficiaire : mobile d'abord, coque 480 px centrée ; desktop = cadre arrondi comme `main`.
- Admin/partenaire : desktop 1280+, tablette 768+, mobile en pile lisible.
- Points de rupture Tailwind : `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280.

## 8. Points restant à trancher

1. ~~Affichage côté victime d'un message masqué~~ → **tranché le 2026-12-09 : caché complètement** (la victime ne voit rien).
2. Stockage local des codes et brouillons : chiffrement sur l'appareil (en plus du PIN) ?
3. Textes d'onboarding (rédigés puis à relire par le porteur).
4. Numéros d'urgence (à fournir).
