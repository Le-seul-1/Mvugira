# Frontend — resynchronisation avec l'API backend v1 — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que l'application React actuelle refonctionne de bout en bout avec le backend sécurisé (tâches 2, 8, 11 et 13 du plan backend), **sans refonte visuelle** : la refonte PWA viendra après la Phase 1 bis.

**Architecture:** On ne change que la couche données et les branchements : `src/lib/api.ts` (jeton en mémoire, cookie de renouvellement), `src/lib/auth.tsx`, un nouveau `src/lib/tracking.ts`, un nouveau `src/lib/evidence.ts`, les codes de VBG de `src/lib/reportOptions.ts` et les locales. Les pages sont modifiées uniquement pour appeler ces fonctions.

**Tech Stack:** React 19, TanStack Start/Router, axios, react-i18next, Vite. Nouveau pour les tests : Vitest, @testing-library/react, @testing-library/jest-dom, jsdom, MSW.

**Spec:** `docs/CAHIER_DES_CHARGES.md` (v1 §4, §5.1, §6, §7 et v2 Q22). Changements d'API : `Backend/README.md`. Liste des écarts : `docs/PROGRESSION.md`, section « Désynchronisation connue ».

## Global Constraints

- Aucun changement visuel au-delà du strict nécessaire (même composants shadcn, mêmes classes). Toute nouveauté d'interface attend la Phase 1 bis.
- **Aucun jeton dans `localStorage` ni `sessionStorage`.** Le jeton d'accès vit en mémoire (variable de module). Le jeton de renouvellement est uniquement dans le cookie `httpOnly` `mvugira_refresh` posé par Django (`path=/api/auth/`).
- Le code de suivi `MVG-…` n'apparaît **jamais dans une URL** du frontend.
- Codes de VBG envoyés à l'API, **mot pour mot** : `HARCELEMENT`, `VIOLENCE_PHYSIQUE`, `VIOLENCE_SEXUELLE`, `VIOLENCE_PSYCHOLOGIQUE`, `VIOLENCE_ECONOMIQUE`, `ABUS_DE_POUVOIR`, `MARIAGE_FORCE_PRECOCE`, `AUTRE`.
- Est admin côté frontend : `user.is_admin_mvugira === true` (plus jamais `is_staff`).
- En dev, le frontend et l'API doivent être sur **le même hôte** (`localhost` des deux côtés), sinon le cookie `SameSite=Strict` n'est pas envoyé. `VITE_API_URL=http://localhost:8000/api`.
- Toute nouvelle clé i18n est ajoutée dans `fr`, `en` **et** `rn` (traduction rn marquée `// à relire` en commentaire).
- Commandes depuis `Frontend/` : `npm test` (Vitest), `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- Un seul agent à la fois. Commit et push sur `bonheur-d` à la fin de chaque tâche, puis mise à jour de `docs/PROGRESSION.md`.

## Review Focus

1. **Session expirée pendant le travail d'un partenaire** : une requête renvoie 401 → un seul appel de renouvellement (même avec plusieurs requêtes simultanées), puis la requête est rejouée ; si le renouvellement échoue → retour à `/login`. → Task 3.
2. **Rechargement de la page par un admin connecté** : la session doit être restaurée grâce au cookie (aucun jeton stocké), sans passer par l'écran de connexion. → Task 3.
3. **Victime qui ouvre le suivi juste après son signalement** : le code est prérempli sans passer par l'URL, et l'historique du navigateur ne contient pas le code. → Task 2.
4. **Partenaire qui clique sur une preuve** : le fichier se télécharge avec son jeton ; une erreur 404 (dossier transféré entre-temps) affiche un message au lieu d'un onglet vide. → Task 4.
5. **Ancien navigateur qui a encore `mvugira.access` / `mvugira.refresh` / `mvugira.user` en `localStorage`** (version précédente) : ces clés sont supprimées au démarrage. → Task 3.

---

### Task 0: Outils de test

**Files:**
- Modify: `Frontend/package.json` (script `"test": "vitest run"`, devDependencies)
- Create: `Frontend/vitest.config.ts`, `Frontend/src/test/setup.ts`, `Frontend/src/test/server.ts`, `Frontend/src/test/smoke.test.ts`

**Interfaces:**
- Produces : `server` (MSW `setupServer()` dans `src/test/server.ts`, démarré, réinitialisé et arrêté dans `setup.ts`) ; `API = "http://localhost:8000/api"` exporté par `server.ts` et utilisé comme `VITE_API_URL` des tests (`vitest.config.ts` → `define` ou `env`).

- [ ] **Step 1** : `npm i -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom msw`.
- [ ] **Step 2** : `vitest.config.ts` séparé de `vite.config.ts` (le plugin TanStack Start ne doit pas être chargé) : plugin `@vitejs/plugin-react`, `environment: "jsdom"`, `setupFiles: ["src/test/setup.ts"]`, alias `@` → `src`. `setup.ts` importe `@testing-library/jest-dom/vitest`, gère le cycle de vie de MSW (`onUnhandledRequest: "error"`) et vide `localStorage`/`sessionStorage` après chaque test.
- [ ] **Step 3** : `smoke.test.ts` : `expect(1 + 1).toBe(2)`. Lancer `npm test` → PASS.
- [ ] **Step 4** : commit `test(frontend): Vitest, Testing Library et MSW`.

---

### Task 1: Codes de VBG du backend

**Files:**
- Modify: `Frontend/src/lib/reportOptions.ts`, `Frontend/src/locales/fr.ts`, `en.ts`, `rn.ts`, `Frontend/src/routes/report.tsx` (si des ids en dur)
- Test: `Frontend/src/lib/reportOptions.test.ts`

**Interfaces:**
- Produces : `CATEGORY_OPTIONS` dont les `id` sont les 8 codes des Global Constraints, `labelKey = "report.category.<CODE>"`.

- [ ] **Step 1: tests**
  - `CATEGORY_OPTIONS.map(o => o.id)` égale exactement la liste des 8 codes, dans cet ordre.
  - Pour chaque option et chaque langue (`fr`, `en`, `rn`) : la clé `labelKey` existe dans la ressource et n'est pas vide.
- [ ] **Step 2** : FAIL. **Step 3** : implémenter. Libellés fr = ceux du cahier des charges §2.1 (Harcèlement, Violence physique, Violence sexuelle, Violence psychologique, Violence économique, Abus de pouvoir, Mariage forcé ou précoce, Autre). Supprimer les anciennes clés (`harassment`, `discrimination`…). **Step 4** : PASS + `npx tsc --noEmit`. **Step 5** : commit.

---

### Task 2: Suivi par POST, code jamais dans l'URL

**Files:**
- Create: `Frontend/src/lib/tracking.ts`
- Modify: `Frontend/src/lib/types.ts` (`TrackingReport`), `Frontend/src/routes/track.tsx`, `Frontend/src/routes/report.tsx` (lien « Voir le suivi »), locales
- Test: `Frontend/src/lib/tracking.test.ts`, `Frontend/src/routes/track.test.tsx`

**Interfaces:**
- Produces :
  - `normalizeCode(raw: string): string` (`trim().toUpperCase()`).
  - `trackReport(code: string): Promise<TrackingReport>` → `POST /public/reports/track/` avec `{ tracking_code }`.
  - `rememberCodeForTracking(code: string): void` et `takeCodeForTracking(): string | null`, une variable de module **en mémoire**, consommée une seule fois. Pas de stockage navigateur.
  - `TrackingReport = { tracking_code; status; handled_by_partner: boolean; created_at; updated_at; history: { status; at; message: string }[] }`.
  - La route `/track` n'a **plus** de paramètre de recherche `code` (supprimer `validateSearch`).

- [ ] **Step 1: tests**
  - `trackReport(" mvg-ab12-cd34 ")` envoie le corps `{ tracking_code: "MVG-AB12-CD34" }` (vérifié par un handler MSW).
  - La page de suivi, après `rememberCodeForTracking("MVG-AB12-CD34")`, préremplit le champ et lance la recherche ; elle affiche le `message` de la dernière entrée d'historique et le libellé « pris en charge par un partenaire » quand `handled_by_partner` vaut true.
  - Une réponse 404 affiche le message « introuvable » existant.
  - Après le signalement, le lien vers le suivi a un `href` qui ne contient pas `MVG-`.
- [ ] **Step 2** : FAIL. **Step 3** : implémenter. Afficher les messages de l'historique sous chaque étape, avec la même mise en page que l'existant. Ajouter les clés i18n `track.handledByPartner` et `track.messageFromPartner` dans les 3 langues. **Step 4** : PASS. **Step 5** : commit.

---

### Task 3: Session par cookie, jeton en mémoire, déconnexion

**Files:**
- Modify: `Frontend/src/lib/api.ts`, `Frontend/src/lib/auth.tsx`, `Frontend/src/lib/types.ts` (`AuthUser.is_admin_mvugira: boolean`), `Frontend/.env.example`, tout composant qui appelle `logout()` (attendre la promesse)
- Test: `Frontend/src/lib/api.test.ts`, `Frontend/src/lib/auth.test.tsx`

**Interfaces:**
- Produces :
  - `api` créé avec `withCredentials: true`.
  - `getAccessToken(): string | null` et `setAccessToken(token: string | null): void` (mémoire uniquement).
  - `refreshAccessToken(): Promise<string | null>` → `POST /auth/token/refresh/` sans corps ; une seule requête en vol à la fois (promesse partagée).
  - Intercepteur 401 : renouvelle puis rejoue une fois ; en cas d'échec → `setAccessToken(null)` puis redirection `/login`, sauf si on y est déjà ou si c'est une route `/auth/`.
  - `purgeLegacyStorage(): void` supprime `mvugira.access`, `mvugira.refresh` et `mvugira.user`. Appelée une fois au chargement du module dans le navigateur.
  - `AuthProvider` : au montage, `refreshAccessToken()`, puis `GET /auth/me/` si un jeton a été obtenu. `login()` stocke `data.access` en mémoire. `logout(): Promise<void>` → `POST /auth/logout/`, puis efface l'état même si l'appel échoue. `isAdmin = user?.is_admin_mvugira === true`.
  - Supprimer `REFRESH_TOKEN_KEY`, `USER_KEY`, `setTokens`, `clearTokens` et `hasTokens`.

- [ ] **Step 1: tests (MSW)**
  - Après `login()`, `localStorage` et `sessionStorage` sont vides, et `getAccessToken()` vaut le jeton renvoyé.
  - Avec deux requêtes protégées simultanées qui renvoient 401, le handler de refresh n'est appelé **qu'une fois** et les deux requêtes réussissent ensuite.
  - Refresh en 401 → `getAccessToken()` vaut null et `window.location.replace` est appelé avec `/login` (espion).
  - Montage d'`AuthProvider` avec un refresh qui réussit et `/auth/me/` qui renvoie un admin → `user` est chargé sans appeler `login`.
  - Un utilisateur `{ is_staff: true, is_admin_mvugira: false }` → `isAdmin` vaut false.
  - `logout()` appelle `POST /auth/logout/`, et `user` devient null même si l'appel répond 500.
  - Avec `localStorage["mvugira.refresh"] = "x"` présent avant l'import, la clé disparaît.
- [ ] **Step 2** : FAIL. **Step 3** : implémenter. Dans `.env.example`, `VITE_API_URL=http://localhost:8000/api`, avec un commentaire qui explique la règle du même hôte. **Step 4** : PASS + `tsc`. **Step 5** : commit.

---

### Task 4: Téléchargement authentifié des preuves

**Files:**
- Create: `Frontend/src/lib/evidence.ts`, `Frontend/src/components/EvidenceLink.tsx`
- Modify: `Frontend/src/routes/admin.index.tsx`, `Frontend/src/components/PartnerDashboard.tsx` (remplacer les deux `<a href={evidence.url}>` par `<EvidenceLink>`), locales
- Test: `Frontend/src/lib/evidence.test.ts`, `Frontend/src/components/EvidenceLink.test.tsx`

**Interfaces:**
- Consumes : `api`, `getAccessToken` (Task 3).
- Produces :
  - `API_ORIGIN = new URL(API_URL).origin`.
  - `downloadEvidence(url: string, filename: string): Promise<void>`. `url` est le chemin absolu renvoyé par l'API (`/api/admin/reports/1/evidence/<uuid>/`). La fonction fait `api.get(url, { baseURL: API_ORIGIN, responseType: "blob" })`, puis crée une URL d'objet, déclenche le téléchargement avec un `<a download>` temporaire, puis appelle `revokeObjectURL`.
  - `EvidenceLink({ evidence, index })` : un bouton avec le même aspect que le lien actuel, et le libellé `t("evidence.label", { n: index + 1 })` suivi du type de média. En cas d'erreur, il affiche `toast.error(t("evidence.downloadError"))` (sonner, déjà présent).

- [ ] **Step 1: tests** : `downloadEvidence("/api/partner/reports/3/evidence/abc/", "preuve-1")` appelle `http://localhost:8000/api/partner/reports/3/evidence/abc/` avec l'en-tête `Authorization: Bearer <jeton>` (MSW). Le bouton affiche « Preuve 1 ». Une réponse 404 affiche le toast d'erreur.
- [ ] **Step 2–5** : FAIL → implémenter → PASS → commit.

---

### Task 5: Vérification de bout en bout

- [ ] **Step 1** : `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` → tous verts. Le build écrit dans `dist/` : ne pas le committer s'il est ignoré, et le vérifier avec `git status`.
- [ ] **Step 2** : démarrer le backend (`cd Backend && .venv/bin/python manage.py runserver localhost:8000`) et le frontend (`npm run dev` sur `localhost`). Avec le skill `run`, ou à la main, dérouler ce parcours :
  1. créer un signalement anonyme avec une photo ;
  2. ouvrir le suivi depuis l'écran de succès (aucun `MVG-` dans la barre d'adresse) ;
  3. se connecter en admin et recharger la page (la session tient) ;
  4. assigner le dossier à un partenaire ;
  5. se connecter en partenaire et télécharger la preuve ;
  6. changer le statut (partenaire), puis vérifier le nouveau statut dans le suivi. L'écriture d'un message à la victime arrivera avec la refonte v2 ;
  7. se déconnecter.
- [ ] **Step 3** : dans `docs/PROGRESSION.md`, retirer la section « Désynchronisation connue », cocher l'étape 1 de la « Suite de la v2 », compléter le journal ; puis commit et push.
