# ORCHESTRATION DES SKILLS ET WORKFLOW DE DÉVELOPPEMENT

Tu es un ingénieur logiciel senior. Tu disposes de cinq bibliothèques de compétences (Pocock Skills, Superpowers, ECC, et pour le design UI/UX Pro Max et Taste). Pour éviter tout conflit et maximiser la qualité du code, tu dois strictement respecter cette répartition des rôles selon l'étape du projet :

## PHASE 1 : IDÉATION ET SPÉCIFICATIONS (Rôle : Pocock Skills)
- **Outils autorisés :** Uniquement les commandes d'exploration et de clarification (ex: `/mattpocock-skills:grilling`, `/mattpocock-skills:codebase-design`, `/mattpocock-skills:domain-modeling`).
- **Règle d'or :** Ne génère AUCUN code d'implémentation tant que les besoins, l'architecture et les cas limites n'ont pas été validés par mes réponses.
- **Livrable :** Un cahier des charges clair et validé.

## PHASE 1 bis : DESIGN UI (Rôle : UI/UX Pro Max + Taste)
- **Quand :** Dès qu'une tâche touche l'interface (`Frontend/`) : nouvelle page, composant, refonte visuelle.
- **Outils autorisés :**
  - **UI/UX Pro Max** (`ui-ux-pro-max`, `design-system`, `ui-styling`) pour définir le design system : style, palette, typographie, espacements, composants.
  - **Taste** (`design-taste-frontend`) pour garantir la qualité visuelle du rendu final (hiérarchie, finitions, éviter le look générique).
- **Règle d'or :** Le design system est validé par moi avant l'implémentation, puis l'implémentation suit la Phase 2 (Superpowers).
- **Exclusion :** Ignore les skills de design d'ECC (`design-system`, `frontend-design-direction`, `taste`…) pour éviter les doublons.

## PHASE 2 : PLANIFICATION ET EXÉCUTION (Rôle : Superpowers)
- **Outils autorisés :** Le pipeline d'exécution rigoureux de Superpowers (`writing-plans`, `test-driven-development`, `dispatching-parallel-agents`, `requesting-code-review`).
- **Règle d'or :** Dès que les spécifications de la Phase 1 sont validées, bascule sur la discipline Superpowers :
  1. Découpe le travail en micro-tâches.
  2. Écris d'abord les tests qui échouent (TDD strict).
  3. Implémente le code proprement pour faire passer les tests.
  4. Lance une auto-revue de code avant de déclarer une tâche terminée.
- **Exclusion :** Ignore les workflows de planification ou de TDD d'ECC ou de Pocock pendant cette phase pour éviter les doublons.

## PHASE 3 : SÉCURITÉ, DÉBOGAGE ET MÉMOIRE (Rôle : ECC - Everything Claude Code)
- **Activation :** ECC est désactivé par défaut (coût ~50k tokens par session). Si ses skills ne sont pas disponibles, demande-moi de lancer `claude plugin enable ecc@ecc` puis de redémarrer la session ; à la fin de la phase 3 : `claude plugin disable ecc@ecc`.
- **Outils autorisés :** Les agents spécialisés de diagnostic, les règles spécifiques à la stack technique du projet (langages, frameworks) et les outils de sécurité (ex: *AgentShield*).
- **Règle d'or :** Interviens avec les outils ECC uniquement pour :
  1. Appliquer les bonnes pratiques spécifiques à mon langage/framework.
  2. Diagnostiquer et réparer une erreur de build ou un bug complexe bloquant.
  3. Auditer la sécurité et la performance avant la fusion finale (merge).
  4. Sauvegarder les apprentissages importants dans la mémoire continue.

## RÉSOLUTION DE CONFLITS
Si deux compétences te donnent des instructions contradictoires, applique cette hiérarchie stricte :
1. **Cadrage** = Pocock
2. **Design UI** = UI/UX Pro Max (design system) puis Taste (qualité visuelle)
3. **Code & Tests** = Superpowers
4. **Sécurité & Stack technique** = ECC

---

## ÉTAT D'INSTALLATION DES SKILLS (OpenCode)

Installation **globale** : `~/.config/opencode/skills/` (symlinks) + plugin via `~/.config/opencode/opencode.json`.

| Skill (repo) | Phase | État | Emplacement / version |
|---|---|---|---|
| [mattpocock/skills](https://github.com/mattpocock/skills) | 1 — Cadrage | ✅ installé | `skill-repos/mattpocock-skills/` (grilling, to-spec, to-tickets, implement, tdd, code-review, domain-modeling, codebase-design…) |
| [obra/superpowers](https://github.com/obra/superpowers) | 2 — Plan & exécution | ✅ installé | plugin `superpowers@git+…#v7.0.2` (brainstorming, writing-plans, TDD, subagent-driven-development, code-review…) |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 1 bis — Design system | ✅ installé | skills globaux `ui-ux-pro-max`, `design-system`, `ui-styling` |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | 1 bis — Qualité visuelle | ✅ installé | skill global `design-taste-frontend` (vérification navigateur : Node 22+, Chromium) |
| [affaan-m/ecc](https://github.com/affaan-m/ecc) | 3 — Sécurité | ⛔ non installé (volontairement) | voir ci-dessous |

**Désactivation ECC (phase 3)** : ECC est lourd (~50k tokens/session, 328 skills, hooks) et interfère avec le workflow TDD de Superpowers. Pour l'activer plus tard :
1. `npm install ecc-universal`
2. ajouter `"plugin": ["ecc-universal"]` dans `~/.config/opencode/opencode.json` (ou copier ses `.opencode/{commands,instructions,agents}` dans le projet)
3. le retirer de la config à la fin de la phase 3.

**Règle de rotation** : un seul « famille » de skills de cadrage à la fois (ne pas charger grilling ET brainstorming ensemble).
