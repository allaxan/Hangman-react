# Hangman React Frontend

Frontend React + Vite pour le jeu du pendu.

## Fonctionnalites

- Recuperation d'un mot aleatoire depuis l'API 
- Affichage dynamique des lettres trouvees et des underscores
- Figure du pendu qui évolue selon les erreurs
- Gestion victoire / défaite
- Clavier visuel + clavier physique
- Changement de langue (`en-GB` / `fr-FR`)
- Gestion d'erreur API avec message utilisateur
- Interface responsive (desktop + mobile)

## Prerequis

- API : `https://hangman.alexischarp.fr/`

## Installation

```bash
npm install
```

## Lancer en dev

```bash
npm run dev
```

## Build de production

```bash
npm run build
```

## Lint

```bash
npm run lint
```

## Configuration API

Par defaut, le frontend appelle:

`https://hangman.alexischarp.fr/`

Si cette API ne repond pas, le frontend tente automatiquement une API locale sur:

`http://localhost:3333`

Tu peux surcharger avec une variable d'environnement Vite:

`VITE_API_URL=https://hangman.alexischarp.fr/`

Et personnaliser l'URL de secours locale:

`VITE_LOCAL_API_URL=http://localhost:3333`
