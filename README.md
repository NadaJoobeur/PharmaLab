# PharmaLab

Application desktop de pharmacologie clinique construite avec Electron.js et Python pour assister des calculs et predictions lies a la posologie de certains medicaments, notamment Tacrolimus et Vancomycine.

## Objectif du projet

PharmaLab propose une interface locale permettant de :

- selectionner un module therapeutique par medicament ;
- saisir des donnees patient ;
- executer un modele Python de prediction a partir de modeles `.pkl` ;
- afficher les resultats cliniques et certaines recommandations de calcul ;
- sauvegarder certaines donnees de session dans un fichier JSON local.

## Stack technique

- Desktop shell : Electron `^37.2.3`
- Frontend desktop : HTML, CSS, JavaScript vanilla
- Communication desktop/backend : IPC Electron (`ipcMain`, `ipcRenderer`)
- Backend scientifique local : Python
- Bridge Node <-> Python : `python-shell`
- Chargement des modeles ML : `joblib`
- Calcul numerique Python : `numpy`
- Packaging Windows : `electron-packager`

## Architecture

### 1. Processus principal Electron

Fichier principal : `main.js`

Responsabilites :

- creation de la fenetre Electron ;
- chargement des vues HTML ;
- gestion des evenements IPC ;
- execution du script Python de prediction ;
- sauvegarde externe des donnees dans `Documents/pharmalab_saves.json`.

Le handler principal de prediction est expose via :

- `ipcMain.handle('predict', ...)`

Il recoit les donnees du renderer, appelle `predict_model.py`, parse la reponse JSON et renvoie le resultat au frontend.

### 2. Frontend Electron

Fichiers principaux :

- `index.html`
- `renderer.js`
- `styles/style.css`

Responsabilites :

- affichage de l'ecran d'accueil ;
- navigation entre les modules medicaments ;
- gestion des controles de fenetre ;
- rendu des formulaires et des resultats.

### 3. Modules metier par medicament

Dossier : `views/`

Organisation actuelle :

- `views/Tacro/` : parcours Tacrolimus
- `views/Vanco/` : parcours Vancomycine

Chaque module contient ses propres vues HTML et sa logique renderer associee.

Exemples :

- `views/Tacro/renderer.js`
- `views/Vanco/renderer.js`

### 4. Backend Python et modeles

Script principal : `predict_model.py`

Modeles charges depuis le dossier `models/` :

- `models/model.pkl`
- `models/model_Sup.pkl`
- `models/vanco.pkl`

Le script :

- valide les donnees entrantes ;
- choisit le modele selon `modelType` ;
- charge le modele avec `joblib` ;
- execute `predict(...)` ;
- renvoie une reponse JSON standardisee sur la sortie standard.

## Arborescence utile

```text
PharmaLab/
|-- assets/
|-- models/
|-- styles/
|   `-- style.css
|-- views/
|   |-- Tacro/
|   `-- Vanco/
|-- index.html
|-- main.js
|-- package.json
|-- predict_model.py
`-- renderer.js
```

## Prerequis

Avant execution, verifier les outils suivants :

- Node.js 18+ recommande
- npm
- Python 3.10+ recommande
- la commande `python` doit etre disponible dans le terminal

## Installation

### 1. Cloner le projet

```powershell
git clone https://github.com/NadaJoobeur/PharmaLab.git
cd PharmaLab
```

### 2. Installer les dependances Node

```powershell
npm install
```

### 3. Installer les dependances Python

Le projet ne contient pas encore de `requirements.txt`, donc installer au minimum :

```powershell
pip install numpy joblib
```

## Execution en developpement

Depuis la racine du projet :

```powershell
npm start
```

Ce script lance :

```powershell
npx electron .
```

## Packaging Windows

Pour generer une version packagée Windows :

```powershell
npm run package
```

Script associe dans `package.json` :

```json
"package": "electron-packager . Pharmalab --platform=win32 --arch=x64 --overwrite"
```

## Workflow Git minimal

### Recuperer les derniers changements

```powershell
git pull origin main
```

### Verifier l'etat local

```powershell
git status
```

### Envoyer ses changements

```powershell
git add .
git commit -m "Votre message"
git push origin main
```

Si vous travaillez sur une branche de fonctionnalite :

```powershell
git push -u origin feature/nom-de-branche
```

## Changer le depot distant vers GitHub

Si le depot local pointe encore vers un ancien remote, vous pouvez remplacer `origin` par le nouveau depot :

```powershell
git remote set-url origin https://github.com/NadaJoobeur/PharmaLab.git
git remote -v
git push -u origin main
```

Alternative plus propre si vous voulez conserver l'ancien remote :

```powershell
git remote rename origin old-origin
git remote add origin https://github.com/NadaJoobeur/PharmaLab.git
git push -u origin main
```

## Collaboration GitHub

Pour inviter une collaboratrice sur le depot GitHub :

1. Ouvrir le depot `NadaJoobeur/PharmaLab` sur GitHub.
2. Aller dans `Settings`.
3. Ouvrir `Collaborators and teams` ou `Manage access` selon l'interface.
4. Cliquer sur `Add people`.
5. Saisir le nom d'utilisateur GitHub ou l'email de la collaboratrice.
6. Envoyer l'invitation.

La personne invitee devra accepter l'invitation depuis GitHub.

## Recommandations de maintenance

- Eviter de versionner `node_modules/` dans Git.
- Eviter de versionner les builds de sortie comme `Pharmalab-win32-x64/`.
- Ajouter a terme un `requirements.txt` pour fiabiliser l'environnement Python.
- Activer `contextIsolation: true` et desactiver `nodeIntegration` dans Electron si le projet evolue vers une distribution plus large.

## Notes techniques

- L'application est actuellement orientee Windows, notamment pour le packaging.
- Le script Python est appele localement depuis Electron ; il n'y a pas d'API distante.
- Les donnees sauvegardees sont stockees localement dans un fichier JSON dans le dossier Documents de l'utilisateur.
- Le projet repose sur des modeles `.pkl`, donc l'execution correcte depend de la presence des fichiers dans `models/`.

## Auteurs

Projet realise dans un cadre collaboratif autour d'un outil de support au calcul pharmacologique et a la prediction clinique.
