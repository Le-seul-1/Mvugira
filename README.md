# 🗣️ Mvugira - Votre voix compte

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19.2.0-blue)](https://reactjs.org/)
[![TanStack Start](https://img.shields.io/badge/TanStack%20Start-1.167.50-orange)](https://tanstack.com/start)

## 📖 À propos

**Mvugira** est une plateforme mobile-first conçue pour les jeunes du Burundi, leur permettant de signaler les abus et la corruption en toute sécurité. Notre mission est de promouvoir la paix, la justice et la transparence en donnant une voix à ceux qui en ont besoin.

### 🎯 Objectifs

- 🛡️ Offrir un canal sécurisé pour signaler les abus et la corruption
- 🤝 Promouvoir la paix et la justice sociale
- 📱 Fournir une interface mobile-first accessible à tous
- 🔒 Garantir l'anonymat et la sécurité des utilisateurs

## ✨ Fonctionnalités

- 📍 Carte interactive du Burundi pour localiser les signalements
- 🔐 Système de signalement anonyme et sécurisé
- 📊 Visualisation des données de signalement
- 🌐 Interface multilingue (Français, Kirundi)
- 📱 Design responsive optimisé pour mobile
- 🎨 Interface moderne avec Tailwind CSS et shadcn/ui

## 🚀 Technologies utilisées

### Frontend
- **React 19.2.0** - Bibliothèque UI moderne
- **TanStack Start** - Framework full-stack React
- **TanStack Router** - Routage type-safe
- **TanStack Query** - Gestion d'état serveur
- **Tailwind CSS 4.2.1** - Framework CSS utility-first
- **shadcn/ui** - Composants UI réutilisables
- **Lucide React** - Icônes modernes

### Build & Dev Tools
- **Vite 8.0.16** - Build tool ultra-rapide
- **TypeScript 5.8.3** - Typage statique
- **ESLint & Prettier** - Qualité et formatage du code
- **Nitro** - Serveur de production

## 📋 Prérequis

- Node.js >= 18.0.0
- npm >= 9.0.0

## 🛠️ Installation

1. **Cloner le dépôt**
```bash
git clone https://github.com/Le-seul-1/Mvugira.git
cd Mvugira
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Lancer le serveur de développement**
```bash
npm run dev
```

L'application sera accessible sur `http://localhost:5173/`

## 📜 Scripts disponibles

```bash
# Développement
npm run dev          # Démarre le serveur de développement

# Build
npm run build        # Build de production
npm run build:dev    # Build de développement

# Preview
npm run preview      # Prévisualise le build de production

# Qualité du code
npm run lint         # Vérifie le code avec ESLint
npm run format       # Formate le code avec Prettier
```

## 📁 Structure du projet

```
Mvugira/
├── public/              # Fichiers statiques
│   └── mvugira/        # Application Mvugira standalone
├── src/
│   ├── components/     # Composants React réutilisables
│   │   └── ui/        # Composants UI shadcn
│   ├── hooks/         # Hooks React personnalisés
│   ├── lib/           # Utilitaires et helpers
│   ├── routes/        # Routes de l'application
│   ├── router.tsx     # Configuration du routeur
│   ├── server.ts      # Point d'entrée serveur
│   └── styles.css     # Styles globaux
├── vite.config.ts     # Configuration Vite
├── tsconfig.json      # Configuration TypeScript
└── package.json       # Dépendances et scripts
```

## 🔧 Configuration

### Variables d'environnement

Créez un fichier `.env` à la racine du projet :

```env
# Configuration de l'application
VITE_APP_NAME=Mvugira
VITE_APP_URL=http://localhost:5173

# Configuration API (à adapter selon vos besoins)
# VITE_API_URL=https://api.mvugira.bi
```

## 🚢 Déploiement

### Build de production

```bash
npm run build
```

Les fichiers de production seront générés dans le dossier `.output/`.

### Déploiement sur Vercel/Netlify

Le projet est compatible avec les plateformes de déploiement modernes :

1. Connectez votre dépôt GitHub
2. Configurez les variables d'environnement
3. Déployez automatiquement à chaque push

## 🤝 Contribution

Les contributions sont les bienvenues ! Pour contribuer :

1. Forkez le projet
2. Créez une branche pour votre fonctionnalité (`git checkout -b feature/AmazingFeature`)
3. Committez vos changements (`git commit -m 'Add some AmazingFeature'`)
4. Poussez vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une Pull Request

### Guidelines de contribution

- Suivez les conventions de code existantes
- Écrivez des messages de commit clairs et descriptifs
- Testez vos modifications avant de soumettre
- Mettez à jour la documentation si nécessaire

## 📝 License

Ce projet est sous licence MIT. Voir le fichier [LICENSE](LICENSE) pour plus de détails.

## 👥 Auteurs

- **Équipe Mvugira** - *Développement initial*

## 🙏 Remerciements

- Merci à tous les contributeurs qui ont participé à ce projet
- Merci à la communauté open-source pour les outils et bibliothèques utilisés
- Merci aux jeunes du Burundi pour leur confiance et leur engagement

## 📞 Contact

Pour toute question ou suggestion, n'hésitez pas à :
- Ouvrir une issue sur GitHub
- Nous contacter via [votre email de contact]

---

**Mvugira** - *Votre voix compte pour un Burundi meilleur* 🇧🇮