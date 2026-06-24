/* ============================================================
 * MVUGIRA — SPA Prototype (vanilla JS)
 * Architecture pensée pour brancher facilement un backend réel:
 *   - api.* : couche d'accès données (actuellement localStorage)
 *   - router : navigation entre écrans
 *   - state : draft du signalement en cours
 *   - views : rendu de chaque écran
 * ============================================================ */

/* -------- Icônes SVG (réutilisables) -------- */
const I = {
  shield: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  bell: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  arrow: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>`,
  back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
  check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  bigCheck: `<svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  alert: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  money: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  school: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
  briefcase: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
  book: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  church: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v6M9 5h6M4 22V11l8-4 8 4v11M9 22v-5h6v5"/></svg>`,
  more: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1"/><circle cx="17" cy="12" r="1"/><circle cx="7" cy="12" r="1"/></svg>`,
  heart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  scale: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M5 7h14M5 7l-3 7h6zM19 7l3 7h-6zM8 21h8"/></svg>`,
  users: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  doc: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  download: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  image: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.5-3.5L9 21"/></svg>`,
  video: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
  mic: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10a7 7 0 0 1-14 0M12 19v3"/></svg>`,
  x: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  phone: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.94.36 1.85.7 2.73a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.35-1.27a2 2 0 0 1 2.11-.45c.88.34 1.79.57 2.73.7A2 2 0 0 1 22 16.92z"/></svg>`,
  mail: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>`,
  quote: `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M9.17 6C5.76 6 3 8.76 3 12.17v4.66c0 .65.53 1.17 1.17 1.17H8c.65 0 1.17-.52 1.17-1.17v-3.83c0-.65-.52-1.17-1.17-1.17H6.33C6.7 9.7 7.85 8.5 9.17 8.5c.46 0 .83-.37.83-.83V6.83A.83.83 0 0 0 9.17 6zm11 0c-3.4 0-6.17 2.76-6.17 6.17v4.66c0 .65.52 1.17 1.17 1.17h3.83c.65 0 1.17-.52 1.17-1.17v-3.83c0-.65-.52-1.17-1.17-1.17H17.33c.37-2.13 1.52-3.33 2.84-3.33.46 0 .83-.37.83-.83V6.83A.83.83 0 0 0 20.17 6z"/></svg>`,
  user: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  mask: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c0-4 3-7 9-7s9 3 9 7-3 8-9 8-9-4-9-8z"/><circle cx="9" cy="11" r="1"/><circle cx="15" cy="11" r="1"/></svg>`,
  edit: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
};

/* -------- Données statiques (modifiables) -------- */
const SECTEURS = [
  { id: "scolaire", label: "Milieu scolaire", icon: I.school, desc: "Écoles, collèges, lycées" },
  { id: "academique", label: "Milieu académique", icon: I.book, desc: "Universités, instituts" },
  {
    id: "profession",
    label: "Milieu professionnel",
    icon: I.briefcase,
    desc: "Travail, entreprise",
  },
  { id: "religieux", label: "Milieu religieux", icon: I.church, desc: "Communautés de foi" },
  { id: "autre", label: "Autre", icon: I.more, desc: "Public, communautaire" },
];

const CATEGORIES = {
  abus: {
    scolaire: [
      "Violence physique",
      "Harcèlement scolaire",
      "Harcèlement sexuel",
      "Discrimination",
      "Intimidation",
      "Abus verbal",
    ],
    academique: [
      "Harcèlement sexuel",
      "Discrimination",
      "Notes contre faveurs",
      "Abus de pouvoir",
      "Intimidation",
    ],
    profession: [
      "Harcèlement au travail",
      "Harcèlement sexuel",
      "Violence physique",
      "Discrimination",
      "Abus de pouvoir",
    ],
    religieux: [
      "Abus de confiance",
      "Harcèlement sexuel",
      "Manipulation psychologique",
      "Discrimination",
    ],
    autre: ["Violence physique", "Harcèlement", "Discrimination", "Abus verbal", "Autre"],
  },
  corruption: {
    scolaire: [
      "Vente de notes",
      "Faveurs contre admission",
      "Détournement de frais",
      "Favoritisme",
    ],
    academique: [
      "Vente de notes",
      "Diplômes contre paiement",
      "Détournement de bourse",
      "Favoritisme",
    ],
    profession: [
      "Pots-de-vin",
      "Détournement de fonds",
      "Embauche frauduleuse",
      "Conflit d'intérêts",
    ],
    religieux: ["Détournement de dons", "Abus financier", "Trafic d'influence"],
    autre: ["Pots-de-vin", "Extorsion", "Détournement", "Trafic d'influence", "Autre"],
  },
};

// Découpage administratif du Burundi (province > commune > zone > collines)
// Chargé depuis burundi.json au démarrage.
let BURUNDI = {};

const SERVICES = [
  {
    id: "psy",
    label: "Assistance psychologique",
    sub: "Soutien et écoute",
    icon: I.heart,
    desc: "Soutien psychologique gratuit et confidentiel pour les jeunes victimes ou témoins.",
    phone: "+257 22 21 11 22",
    email: "soutien@mvugira.bi",
  },
  {
    id: "jur",
    label: "Assistance juridique",
    sub: "Conseils légaux",
    icon: I.scale,
    desc: "Accompagnement juridique pour comprendre vos droits et engager des démarches.",
    phone: "+257 22 22 33 44",
    email: "justice@mvugira.bi",
  },
  {
    id: "com",
    label: "Assistance communautaire",
    sub: "Médiation locale",
    icon: I.users,
    desc: "Mise en relation avec des médiateurs communautaires de votre province.",
    phone: "+257 22 25 67 89",
    email: "communaute@mvugira.bi",
  },
  {
    id: "pro",
    label: "Protection des jeunes",
    sub: "Mise en sécurité",
    icon: I.shield,
    desc: "Cellule d'urgence pour la protection immédiate des mineurs et des jeunes vulnérables.",
    phone: "+257 117 (urgence)",
    email: "protection@mvugira.bi",
  },
];

const RESOURCES = [
  { title: "SNJPS — Stratégie Nationale", sub: "Document officiel · 2,4 Mo" },
  { title: "Guide de prévention des abus", sub: "Brochure · 1,1 Mo" },
  { title: "Lutter contre la corruption", sub: "Guide pratique · 980 Ko" },
];

const QUOTES = [
  { text: "La paix commence par la responsabilité.", author: "Mvugira" },
  { text: "Votre voix peut protéger d'autres jeunes.", author: "Mvugira" },
  { text: "Ensemble, construisons des communautés plus sûres.", author: "Mvugira" },
  { text: "Signaler, c'est défendre la justice et la dignité.", author: "Mvugira" },
];

const ONBOARDING = [
  {
    title: "Votre voix compte",
    text: "Mvugira permet aux jeunes de signaler les abus et la corruption afin de contribuer à une société plus juste et pacifique.",
  },
  {
    title: "Signalez en toute sécurité",
    text: "Vous pouvez effectuer un signalement avec ou sans identité et joindre des preuves en quelques étapes.",
  },
  {
    title: "Construisons la paix",
    text: "Chaque signalement contribue à renforcer la justice, la protection et la paix dans nos communautés.",
  },
];

// Timer pour le carrousel automatique de l'onboarding
let onboardingTimer = null;

/* -------- Couche API (simulée — prête pour backend réel) -------- */
const api = {
  KEY: "mvugira.reports",
  ONBOARD: "mvugira.onboarded",
  seeded: false,
  _read() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) || "[]");
    } catch {
      return [];
    }
  },
  _write(arr) {
    localStorage.setItem(this.KEY, JSON.stringify(arr));
  },
  list() {
    let reports = this._read();
    if (!reports.length && !this.seeded) {
      // Seed de démonstration
      reports = [
        {
          ref: "MVG-2026-001",
          type: "abus",
          secteur: "scolaire",
          categorie: "Harcèlement scolaire",
          status: "recu",
          date: Date.now() - 86400000 * 2,
        },
        {
          ref: "MVG-2026-002",
          type: "corruption",
          secteur: "academique",
          categorie: "Vente de notes",
          status: "encours",
          date: Date.now() - 86400000 * 5,
        },
        {
          ref: "MVG-2026-003",
          type: "abus",
          secteur: "profession",
          categorie: "Discrimination",
          status: "traite",
          date: Date.now() - 86400000 * 12,
        },
      ];
      this._write(reports);
      this.seeded = true;
    }
    return reports;
  },
  create(report) {
    const reports = this._read();
    const num = String(reports.length + 4).padStart(3, "0");
    const ref = `MVG-2026-${num}`;
    const full = { ref, status: "recu", date: Date.now(), ...report };
    reports.unshift(full);
    this._write(reports);
    return full;
  },
  onboarded() {
    return localStorage.getItem(this.ONBOARD) === "1";
  },
  setOnboarded() {
    localStorage.setItem(this.ONBOARD, "1");
  },
};

/* -------- État global -------- */
const state = {
  route: "home",
  draft: null, // signalement en cours
  obSlide: 0,
  helpId: null,
  lastRef: null,
};

function resetDraft() {
  state.draft = {
    type: null,
    secteur: null,
    categorie: null,
    description: "",
    province: "",
    commune: "",
    evidence: [],
    identite: null,
  };
}

// Sauve les champs courants de l'étape "déclaration" avant un re-render.
function saveDeclFields() {
  const desc = document.getElementById("desc");
  if (desc) state.draft.description = desc.value;
  const prov = document.getElementById("province");
  if (prov) state.draft.province = prov.value;
  const com = document.getElementById("commune");
  if (com) state.draft.commune = com.value;
}

/* -------- Routeur -------- */
const root = document.getElementById("app");
function navigate(route, opts = {}) {
  state.route = route;
  Object.assign(state, opts);
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

/* -------- Toast -------- */
const toastEl = document.getElementById("toast");
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}

/* -------- Helpers d'affichage -------- */
const STATUS_LABEL = { recu: "Reçu", encours: "En cours", traite: "Traité" };
const TYPE_LABEL = { abus: "Abus", corruption: "Corruption" };
const SECTEUR_LABEL = Object.fromEntries(SECTEURS.map((s) => [s.id, s.label]));

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

/* ============================================================
   VIEWS
   ============================================================ */

function viewOnboarding() {
  const s = ONBOARDING[state.obSlide];

  // Démarrer le carrousel automatique
  if (!onboardingTimer) {
    onboardingTimer = setInterval(() => {
      state.obSlide = (state.obSlide + 1) % ONBOARDING.length;
      render();
    }, 3000); // Change de slide toutes les 3 secondes
  }

  return `
    <div class="onboarding">
      <div class="ob-art">
        <div class="glyph">
          ${state.obSlide === 0 ? I.shield : state.obSlide === 1 ? I.mask : I.users}
        </div>
      </div>
      <div class="ob-text">
        <h1>${s.title}</h1>
        <p>${s.text}</p>
      </div>
      <div class="ob-dots">
        ${ONBOARDING.map((_, i) => `<span class="${i === state.obSlide ? "active" : ""}"></span>`).join("")}
      </div>
      <div class="ob-cta">
        <button class="btn btn-primary" data-act="ob-finish">
          Commencer ${I.arrow}
        </button>
      </div>
    </div>
  `;
}

function viewHome() {
  const reports = api.list();
  return `
    <div class="screen">
      <header class="app-header">
        <div class="logo">
          <div class="logo-mark">${I.shield}</div>
          Mvugira
        </div>
        <button class="icon-btn" data-act="messages" aria-label="Messages">
          ${I.bell}<span class="dot"></span>
        </button>
      </header>

      <div class="home-hero">
        <div class="hi">Bienvenue</div>
        <h1>Que souhaitez-vous faire&nbsp;aujourd'hui&nbsp;?</h1>
      </div>

      <div class="cta-main" data-act="start-report">
        <div class="cta-icon">${I.alert}</div>
        <div class="cta-text">
          <strong>Signaler un problème</strong>
          <span>Abus ou corruption · &lt; 2 min</span>
        </div>
        <div class="cta-arrow">${I.arrow}</div>
      </div>

      <section class="section">
        <div class="section-head"><h2>Mes signalements</h2><a href="#" data-act="noop">Voir tout</a></div>
        ${
          reports.length
            ? `<div class="report-list">${reports
                .slice(0, 3)
                .map(
                  (r) => `
          <div class="report-card">
            <div>
              <div class="ref">${r.ref}</div>
              <div class="meta">${TYPE_LABEL[r.type] || r.type} · ${formatDate(r.date)}</div>
            </div>
            <span class="status ${r.status}">${STATUS_LABEL[r.status]}</span>
          </div>`,
                )
                .join("")}</div>`
            : `<div class="empty">Aucun signalement pour le moment.</div>`
        }
      </section>

      <section class="section">
        <div class="section-head"><h2>Besoin d'aide ?</h2></div>
        <div class="grid-2">
          ${SERVICES.map(
            (s) => `
            <div class="help-card" data-act="help" data-id="${s.id}">
              <div class="icon">${s.icon}</div>
              <div class="label">${s.label}</div>
              <div class="sub">${s.sub}</div>
            </div>`,
          ).join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>Ressources</h2></div>
        <div class="grid-2">
          ${RESOURCES.map(
            (r) => `
            <div class="resource-card" data-act="download" data-name="${r.title}">
              <div class="icon">${I.doc}</div>
              <div class="label">${r.title}</div>
              <div class="sub">${r.sub}</div>
            </div>`,
          ).join("")}
        </div>
      </section>

      <div class="quote-slider">
        <div class="q-icon">${I.quote}</div>
        <div class="quote" id="quote-text">"${QUOTES[0].text}"</div>
        <div class="author">— ${QUOTES[0].author}</div>
      </div>

      <div class="spacer-lg"></div>
    </div>
  `;
}

function stepHeader(progress) {
  return `
    <header class="step-header">
      <button class="back" data-act="back" aria-label="Retour">${I.back}</button>
      <div class="step-progress"><div style="width:${progress}%"></div></div>
    </header>
  `;
}

function viewType() {
  const d = state.draft;
  return `
    <div class="screen">
      ${stepHeader(20)}
      <div class="step-body">
        <div class="eyebrow">Étape 1 / 4</div>
        <h1>Que souhaitez-vous signaler ?</h1>
        <p class="lead">Choisissez la nature du fait à signaler.</p>
        <div class="choice-grid">
          ${[
            {
              id: "abus",
              label: "Abus",
              desc: "Violence, harcèlement, discrimination",
              icon: I.alert,
            },
            {
              id: "corruption",
              label: "Corruption",
              desc: "Pots-de-vin, détournement, fraude",
              icon: I.money,
            },
          ]
            .map(
              (c) => `
            <button class="choice ${d.type === c.id ? "selected" : ""}" data-act="pick-type" data-id="${c.id}">
              <div class="icon">${c.icon}</div>
              <div class="title">${c.label}</div>
              <div class="desc">${c.desc}</div>
              <div class="check">${d.type === c.id ? I.check : ""}</div>
            </button>`,
            )
            .join("")}
        </div>
      </div>
    </div>
  `;
}

function viewSecteur() {
  const d = state.draft;
  return `
    <div class="screen">
      ${stepHeader(40)}
      <div class="step-body">
        <div class="eyebrow">Étape 2 / 4</div>
        <h1>Dans quel milieu le fait s'est-il produit ?</h1>
        <p class="lead">Sélectionnez le contexte qui correspond le mieux.</p>
        <div class="list-choice">
          ${SECTEURS.map(
            (s) => `
            <button class="choice ${d.secteur === s.id ? "selected" : ""}" data-act="pick-secteur" data-id="${s.id}">
              <div class="icon">${s.icon}</div>
              <div>
                <div class="title">${s.label}</div>
                <div class="desc">${s.desc}</div>
              </div>
              <div class="check">${d.secteur === s.id ? I.check : ""}</div>
            </button>`,
          ).join("")}
        </div>
      </div>
    </div>
  `;
}

function viewCategorie() {
  const d = state.draft;
  const cats = (CATEGORIES[d.type] || {})[d.secteur] || [];
  return `
    <div class="screen">
      ${stepHeader(60)}
      <div class="step-body">
        <div class="eyebrow">Étape 3 / 4</div>
        <h1>Précisez la catégorie</h1>
        <p class="lead">${TYPE_LABEL[d.type]} · ${SECTEUR_LABEL[d.secteur]}</p>
        <div class="list-choice">
          ${cats
            .map(
              (c) => `
            <button class="choice ${d.categorie === c ? "selected" : ""}" data-act="pick-categorie" data-id="${c}">
              <div>
                <div class="title">${c}</div>
              </div>
              <div class="check">${d.categorie === c ? I.check : ""}</div>
            </button>`,
            )
            .join("")}
        </div>
      </div>
    </div>
  `;
}

function viewDeclaration() {
  const d = state.draft;
  return `
    <div class="screen">
      ${stepHeader(80)}
      <div class="step-body">
        <div class="eyebrow">Étape 4 / 4</div>
        <h1>Décrivez les faits</h1>
        <p class="lead">Donnez le plus de détails utiles. Vos informations restent confidentielles.</p>

        <div class="field">
          <label for="desc">Description</label>
          <textarea id="desc" class="textarea" placeholder="Date, lieu, personnes impliquées, ce qui s'est passé...">${d.description || ""}</textarea>
        </div>

        <div class="field">
          <label for="province">Province</label>
          <select id="province" class="select">
            <option value="">— Choisir une province —</option>
            ${Object.keys(BURUNDI)
              .sort()
              .map((p) => `<option ${d.province === p ? "selected" : ""}>${p}</option>`)
              .join("")}
          </select>
        </div>

        <div class="field">
          <label for="commune">Commune</label>
          <select id="commune" class="select" ${!d.province ? "disabled" : ""}>
            <option value="">${d.province ? "— Choisir une commune —" : "— Sélectionnez d'abord une province —"}</option>
            ${
              d.province
                ? Object.keys(BURUNDI[d.province] || {})
                    .sort()
                    .map((c) => `<option ${d.commune === c ? "selected" : ""}>${c}</option>`)
                    .join("")
                : ""
            }
          </select>
        </div>

        <div class="field">
          <label>Ajouter des preuves <span class="hint" style="margin-left:6px">(facultatif)</span></label>
          <div class="evidence-row">
            <button class="evidence-btn" data-act="add-evidence" data-kind="image">${I.image}Image</button>
            <button class="evidence-btn" data-act="add-evidence" data-kind="video">${I.video}Vidéo</button>
            <button class="evidence-btn" data-act="add-evidence" data-kind="audio">${I.mic}Audio</button>
          </div>
          <div class="evidence-list">
            ${d.evidence
              .map(
                (e, i) => `
              <div class="evidence-item">
                <div class="ico">${e.kind === "image" ? I.image : e.kind === "video" ? I.video : I.mic}</div>
                <div class="name">${e.name}</div>
                <div class="size">${e.size}</div>
                <button class="rm" data-act="rm-evidence" data-i="${i}" aria-label="Retirer">${I.x}</button>
              </div>`,
              )
              .join("")}
          </div>
        </div>
      </div>
      <div class="step-footer">
        <button class="btn btn-primary" data-act="open-identity">Continuer ${I.arrow}</button>
      </div>
    </div>
  `;
}

function viewIdentitySheet() {
  const d = state.draft;
  const mode = (d.identite && d.identite.mode) || "anonyme";
  return `
    <div class="overlay" data-act="close-overlay">
      <div class="sheet" data-stop>
        <div class="grip"></div>
        <h2>Souhaitez-vous rester anonyme ?</h2>
        <p class="lead">Le mode anonyme protège votre identité. Vous pouvez aussi vous identifier pour un suivi personnalisé.</p>

        <div class="radio-card ${mode === "anonyme" ? "selected" : ""}" data-act="set-mode" data-mode="anonyme">
          <div class="r"></div>
          <div class="body">
            <strong>Anonyme</strong>
            <span>Votre nom n'est jamais transmis. Un contact reste utile pour vous tenir informé.</span>
          </div>
        </div>

        <div class="radio-card ${mode === "identifie" ? "selected" : ""}" data-act="set-mode" data-mode="identifie">
          <div class="r"></div>
          <div class="body">
            <strong>Identifié</strong>
            <span>Vous communiquez votre nom et votre contact pour un suivi prioritaire.</span>
          </div>
        </div>

        <div class="spacer"></div>

        ${
          mode === "identifie"
            ? `
          <div class="field">
            <label>Nom complet</label>
            <input class="input" id="id-name" value="${(d.identite && d.identite.nom) || ""}" placeholder="Votre nom" />
          </div>`
            : ""
        }

        <div class="field">
          <label>Téléphone ou email</label>
          <input class="input" id="id-contact" value="${(d.identite && d.identite.contact) || ""}" placeholder="+257 ... ou vous@exemple.com" />
        </div>

        <button class="btn btn-primary" data-act="confirm-identity">Continuer ${I.arrow}</button>
      </div>
    </div>
  `;
}

function viewConfirm() {
  const d = state.draft;
  return `
    <div class="screen">
      ${stepHeader(100)}
      <div class="step-body">
        <div class="eyebrow">Récapitulatif</div>
        <h1>Vérifiez avant d'envoyer</h1>
        <p class="lead">Relisez attentivement. Vous pouvez encore modifier.</p>

        <div class="summary-card">
          <div class="summary-row"><span class="k">Type</span><span class="v">${TYPE_LABEL[d.type]}</span></div>
          <div class="summary-row"><span class="k">Secteur</span><span class="v">${SECTEUR_LABEL[d.secteur]}</span></div>
          <div class="summary-row"><span class="k">Catégorie</span><span class="v">${d.categorie}</span></div>
          <div class="summary-row"><span class="k">Description</span><span class="v">${(d.description || "—").slice(0, 140)}${d.description.length > 140 ? "…" : ""}</span></div>
          <div class="summary-row"><span class="k">Localisation</span><span class="v">${d.commune ? `${d.commune}, ${d.province}` : d.province || "—"}</span></div>
          <div class="summary-row"><span class="k">Preuves</span><span class="v">${d.evidence.length} fichier(s)</span></div>
          <div class="summary-row"><span class="k">Identité</span><span class="v">${d.identite?.mode === "identifie" ? "Identifié" : "Anonyme"}</span></div>
        </div>
      </div>
      <div class="step-footer">
        <div class="btn-row">
          <button class="btn btn-secondary" data-act="back-edit">${I.edit} Modifier</button>
          <button class="btn btn-primary" data-act="submit">Confirmer ${I.check}</button>
        </div>
      </div>
    </div>
  `;
}

function viewSuccess() {
  return `
    <div class="screen success">
      <div class="success-icon">${I.bigCheck}</div>
      <h1>Signalement transmis</h1>
      <p>Votre signalement a été reçu en toute sécurité. Une équipe le traite dans les plus brefs délais.</p>
      <div class="ref-pill">${I.shield} ${state.lastRef}</div>
      <div class="actions">
        <button class="btn btn-primary" data-act="go-home">Retour à l'accueil</button>
        <button class="btn btn-outline" data-act="go-home">Voir mes signalements</button>
      </div>
    </div>
  `;
}

function viewHelp() {
  const s = SERVICES.find((x) => x.id === state.helpId);
  if (!s) return viewHome();
  return `
    <div class="screen">
      <header class="step-header">
        <button class="back" data-act="go-home" aria-label="Retour">${I.back}</button>
        <div style="font-weight:700">Assistance</div>
      </header>
      <div class="step-body help-detail">
        <div class="icon-lg">${s.icon}</div>
        <h1>${s.label}</h1>
        <p class="lead">${s.desc}</p>
        <div class="contact-row">
          <div class="ic">${I.phone}</div>
          <div class="info"><div class="lbl">Téléphone</div><div class="val">${s.phone}</div></div>
        </div>
        <div class="contact-row">
          <div class="ic">${I.mail}</div>
          <div class="info"><div class="lbl">Email</div><div class="val">${s.email}</div></div>
        </div>
        <div class="spacer-lg"></div>
        <button class="btn btn-primary" data-act="call" data-phone="${s.phone}">Appeler maintenant</button>
      </div>
    </div>
  `;
}

function viewMessages() {
  const msgs = [
    {
      from: "Cellule MVG-002",
      time: "hier",
      preview: "Nous avons besoin d'une précision concernant le lieu du fait signalé.",
    },
    {
      from: "Soutien psychologique",
      time: "2 jours",
      preview: "Un rendez-vous d'écoute gratuit est disponible cette semaine.",
    },
    {
      from: "Mvugira",
      time: "5 jours",
      preview: "Bienvenue sur Mvugira. Vos signalements sont confidentiels.",
    },
  ];
  return `
    <div class="screen">
      <header class="step-header">
        <button class="back" data-act="go-home">${I.back}</button>
        <div style="font-weight:700">Messages</div>
      </header>
      <div class="step-body">
        ${msgs
          .map(
            (m) => `
          <div class="message-item">
            <div class="avatar">${m.from[0]}</div>
            <div class="body">
              <div class="top"><div class="from">${m.from}</div><div class="time">${m.time}</div></div>
              <div class="preview">${m.preview}</div>
            </div>
          </div>`,
          )
          .join("")}
      </div>
    </div>
  `;
}

/* -------- Slider de citations -------- */
let quoteIdx = 0,
  quoteTimer;
function startQuoteSlider() {
  clearInterval(quoteTimer);
  const el = document.getElementById("quote-text");
  if (!el) return;
  quoteTimer = setInterval(() => {
    quoteIdx = (quoteIdx + 1) % QUOTES.length;
    const q = QUOTES[quoteIdx];
    el.style.opacity = 0;
    setTimeout(() => {
      el.textContent = `"${q.text}"`;
      el.style.transition = "opacity .4s";
      el.style.opacity = 1;
    }, 200);
  }, 4500);
}

/* -------- Rendu principal -------- */
function render() {
  let html = "";
  let overlay = "";
  switch (state.route) {
    case "onboarding":
      html = viewOnboarding();
      break;
    case "home":
      html = viewHome();
      break;
    case "type":
      html = viewType();
      break;
    case "secteur":
      html = viewSecteur();
      break;
    case "categorie":
      html = viewCategorie();
      break;
    case "declaration":
      html = viewDeclaration();
      break;
    case "confirm":
      html = viewConfirm();
      break;
    case "success":
      html = viewSuccess();
      break;
    case "help":
      html = viewHelp();
      break;
    case "messages":
      html = viewMessages();
      break;
    default:
      html = viewHome();
  }
  if (state.route === "declaration" && state._showIdentity) overlay = viewIdentitySheet();
  root.innerHTML = html + overlay;
  if (state.route === "home") startQuoteSlider();
}

/* -------- Gestion des événements (délégation) -------- */
root.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act]");
  if (!t) return;
  const act = t.dataset.act;
  const id = t.dataset.id;

  // Fermer l'overlay uniquement si on a cliqué sur le fond (pas sur la sheet)
  if (act === "close-overlay") {
    if (e.target.closest("[data-stop]")) return; // clic à l'intérieur de la sheet → ignorer
    state._showIdentity = false;
    render();
    return;
  }

  switch (act) {
    case "ob-finish":
      // Arrêter le carrousel automatique
      if (onboardingTimer) {
        clearInterval(onboardingTimer);
        onboardingTimer = null;
      }
      api.setOnboarded();
      navigate("home");
      break;

    case "start-report":
      resetDraft();
      navigate("type");
      break;

    case "back":
      // navigation arrière simple selon l'étape
      if (state.route === "type") navigate("home");
      else if (state.route === "secteur") navigate("type");
      else if (state.route === "categorie") navigate("secteur");
      else if (state.route === "declaration") navigate("categorie");
      else if (state.route === "confirm") navigate("declaration");
      else navigate("home");
      break;

    case "pick-type":
      state.draft.type = id;
      render();
      // Navigation automatique après sélection
      setTimeout(() => {
        if (state.draft.type) navigate("secteur");
      }, 300);
      break;
    case "to-secteur":
      if (state.draft.type) navigate("secteur");
      break;
    case "pick-secteur":
      state.draft.secteur = id;
      render();
      // Navigation automatique après sélection
      setTimeout(() => {
        if (state.draft.secteur) navigate("categorie");
      }, 300);
      break;
    case "to-categorie":
      if (state.draft.secteur) navigate("categorie");
      break;
    case "pick-categorie":
      state.draft.categorie = id;
      render();
      // Navigation automatique après sélection
      setTimeout(() => {
        if (state.draft.categorie) navigate("declaration");
      }, 300);
      break;
    case "to-declaration":
      if (state.draft.categorie) navigate("declaration");
      break;

    case "add-evidence": {
      const kind = t.dataset.kind;
      const names = {
        image: ["photo_lieu.jpg", "capture.png", "scene.jpg"],
        video: ["video_temoignage.mp4", "clip.mov"],
        audio: ["audio_note.m4a", "enregistrement.mp3"],
      };
      const sizes = { image: "420 Ko", video: "8,2 Mo", audio: "1,4 Mo" };
      const pool = names[kind];
      const name = pool[Math.floor(Math.random() * pool.length)];
      saveDeclFields();
      state.draft.evidence.push({ kind, name, size: sizes[kind] });
      render();
      break;
    }
    case "rm-evidence": {
      const i = +t.dataset.i;
      saveDeclFields();
      state.draft.evidence.splice(i, 1);
      render();
      break;
    }

    case "open-identity": {
      saveDeclFields();
      state.draft.description = (state.draft.description || "").trim();
      if (!state.draft.description) {
        toast("Veuillez décrire les faits.");
        return;
      }
      if (!state.draft.province) {
        toast("Veuillez choisir une province.");
        return;
      }
      if (!state.draft.commune) {
        toast("Veuillez choisir une commune.");
        return;
      }
      state._showIdentity = true;
      if (!state.draft.identite) state.draft.identite = { mode: "anonyme", contact: "", nom: "" };
      render();
      break;
    }
    case "set-mode": {
      state.draft.identite = state.draft.identite || {};
      state.draft.identite.mode = t.dataset.mode;
      render();
      break;
    }
    case "confirm-identity": {
      const contact = document.getElementById("id-contact");
      const nameEl = document.getElementById("id-name");
      state.draft.identite.contact = contact ? contact.value.trim() : "";
      if (state.draft.identite.mode === "identifie") {
        state.draft.identite.nom = nameEl ? nameEl.value.trim() : "";
        if (!state.draft.identite.nom) {
          toast("Veuillez indiquer votre nom.");
          return;
        }
      }
      if (!state.draft.identite.contact) {
        toast("Veuillez saisir un moyen de contact.");
        return;
      }
      state._showIdentity = false;
      navigate("confirm");
      break;
    }

    case "back-edit":
      navigate("declaration");
      break;

    case "submit": {
      const created = api.create({
        type: state.draft.type,
        secteur: state.draft.secteur,
        categorie: state.draft.categorie,
        description: state.draft.description,
        localisation: state.draft.commune
          ? `${state.draft.commune}, ${state.draft.province}`
          : state.draft.province,
        province: state.draft.province,
        commune: state.draft.commune,
        evidenceCount: state.draft.evidence.length,
        identite: state.draft.identite,
      });
      state.lastRef = created.ref;
      navigate("success");
      break;
    }

    case "go-home":
      navigate("home");
      break;
    case "messages":
      navigate("messages");
      break;

    case "help":
      navigate("help", { helpId: id });
      break;
    case "call":
      toast("Appel simulé vers " + t.dataset.phone);
      break;
    case "download":
      toast("Téléchargement simulé : " + t.dataset.name);
      break;
    case "noop":
      e.preventDefault();
      break;
  }
});

// Sélection en cascade Province → Commune
root.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "province") {
    saveDeclFields();
    state.draft.province = t.value;
    state.draft.commune = "";
    render();
  } else if (t.id === "commune") {
    state.draft.commune = t.value;
  }
});

/* -------- Bootstrap -------- */
resetDraft();
state.route = api.onboarded() ? "home" : "onboarding";

// Charge le découpage administratif puis effectue le premier rendu
fetch("burundi.json")
  .then((r) => r.json())
  .then((data) => {
    BURUNDI = data;
  })
  .catch(() => {
    BURUNDI = {};
  })
  .finally(() => render());
