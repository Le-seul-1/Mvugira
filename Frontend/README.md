# 🗣️ Mvugira — Votre voix compte

Plateforme mobile-first permettant aux jeunes du Burundi de **signaler les abus
et les violences basées sur le genre (VBG)** en toute sécurité : harcèlement,
violences physiques, sexuelles ou psychologiques, abus de pouvoir,
discrimination.

Le signalement peut être **totalement anonyme**. Un code de suivi
(`MVG-XXXX-XXXX`) permet de consulter l'avancement sans compte.

> Ce projet ne traite **que** les abus et VBG. Aucune fonctionnalité « corruption ».

## ✨ Fonctionnalités

### Espace bénéficiaire (public)

- Formulaire de signalement en 4 étapes : type d'abus → milieu → faits → identité.
- Dépôt optionnel de preuves (images, vidéos, audio, documents).
- Mode anonyme par défaut, ou identifié avec consentement de recontact.
- Écran de confirmation avec code de suivi copiable.
- Suivi par code : statut, organisation en charge, historique public.
- Bouton **Sortie rapide** permanent qui efface le stockage local et redirige
  vers une page neutre.
- Interface en **Kirundi**, **Français** et **Anglais**.

### Tableau de bord Mvugira (`ADMIN_MVUGIRA`)

- Vue globale de tous les signalements avec recherche, filtre par statut et
  filtre « non assignés ».
- Statistiques : total, non assignés, répartition par statut, partenaires actifs.
- Détail complet : description, signalant (ou anonyme), consentement, preuves,
  historique.
- Assignation / transfert à une organisation partenaire avec note.
- Gestion des organisations partenaires (création, activation/désactivation).

### Espace partenaire (`PARTNER`)

- Uniquement les signalements assignés à **son** organisation.
- Détail du dossier et contact visible seulement si la personne a consenti.
- Mise à jour du statut : Reçu, En cours, Orienté, Clôturé.
- Notes internes et journal d'historique.

## 🧱 Stack

- **React 19** + **TanStack Start / Router**
- **Tailwind CSS 4** + composants shadcn/ui
- **Axios** avec intercepteurs JWT (refresh automatique)
- **react-i18next** (Kirundi `rn`, Français `fr`, Anglais `en`)
- **Lucide React** pour les icônes
- API : **Django REST Framework** + MySQL (`utf8mb4`) — voir `../Backend/README.md`

## 📋 Prérequis

- Node.js >= 18, npm >= 9
- L'API Mvugira démarrée sur `http://127.0.0.1:8000`

## 🛠️ Installation

```bash
npm install
cp .env.example .env   # si absent, créer le fichier
npm run dev
```

L'application est accessible sur **http://localhost:3000**.

### Variables d'environnement

```env
# URL de base de l'API (sans slash final)
VITE_API_URL=http://127.0.0.1:8000/api

# Destination du bouton « Sortie rapide »
VITE_QUICK_EXIT_URL=https://www.google.com
```

## 📜 Scripts

```bash
npm run dev          # Serveur de développement (port 3000)
npm run build        # Build de production
npm run preview      # Prévisualisation du build
npm run lint         # ESLint
npm run format       # Prettier
```

## 📁 Structure

```
src/
├── components/
│   ├── ui/                 # Composants shadcn/ui
│   ├── AppHeader.tsx       # En-tête public
│   ├── StaffLayout.tsx     # En-tête des espaces staff
│   ├── PartnerDashboard.tsx
│   ├── ProtectedRoute.tsx  # Garde JWT + rôle
│   ├── QuickExit.tsx       # Sortie rapide permanente
│   ├── LanguageSwitcher.tsx
│   └── StatusBadge.tsx
├── data/burundi.json       # Provinces / communes
├── lib/
│   ├── api.ts              # Axios + refresh JWT
│   ├── auth.tsx            # Contexte d'authentification
│   ├── i18n.ts             # Configuration i18next
│   ├── reportOptions.ts    # Catégories, milieux, statuts
│   ├── burundi.ts          # Accès au découpage administratif
│   ├── format.ts           # Dates, tailles, libellés
│   └── types.ts            # Types partagés avec l'API
├── locales/                # fr.ts, en.ts, rn.ts
└── routes/
    ├── __root.tsx          # Shell, AuthProvider, Quick Exit
    ├── index.tsx           # Accueil
    ├── report.tsx          # Formulaire de signalement
    ├── track.tsx           # Suivi par code
    ├── login.tsx           # Connexion staff
    ├── admin.tsx           # Layout équipe Mvugira
    ├── admin.index.tsx     # Dashboard signalements
    ├── admin.partners.tsx  # Organisations partenaires
    └── partner.tsx         # Dashboard partenaire
```

## 🔐 Routes et accès

| Route | Accès |
| --- | --- |
| `/` | Public |
| `/report` | Public (aucun compte requis) |
| `/track` | Public (code de suivi) |
| `/login` | Public |
| `/admin`, `/admin/partners` | `ADMIN_MVUGIRA` (ou superuser) |
| `/partner` | `PARTNER` rattaché à une organisation active |

Une session expirée est rafraîchie automatiquement ; en cas d'échec, la
personne est renvoyée vers `/login`.

## 🌍 Langues

La langue choisie est mémorisée dans `localStorage`. Les traductions Kirundi
(`src/locales/rn.ts`) sont une **base de travail** à relire par un locuteur
natif ; les clés manquantes retombent automatiquement sur le français.

## 🚢 Déploiement

```bash
npm run build
```

Configurer `VITE_API_URL` vers l'API de production, autoriser l'origine du
frontend dans `CORS_ALLOWED_ORIGINS` côté backend, et servir le build via
Nitro/Vercel/Netlify.

## 🤝 Contribution

1. Forkez le dépôt.
2. Créez une branche (`git checkout -b feature/ma-fonctionnalite`).
3. Vérifiez `npm run lint` et `npx tsc --noEmit`.
4. Ouvrez une Pull Request.

## 📝 Licence

MIT — voir [LICENSE](LICENSE).

---

**Mvugira** — *Votre voix compte pour un Burundi meilleur* 🇧🇮
