<p align="center"><img src="icon128.png" width="96" alt=""></p>

<h1 align="center">SpeedAllVideo</h1>

<p align="center"><b>Accélérez ou ralentissez toutes les vidéos du web, de 0.25x à 4x, dans tous les onglets.</b><br>Gratuit, sans compte, sans pistage.</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/jjceccjojookhjpjgfpkejggiangilok"><img src="https://img.shields.io/badge/Chrome-Web%20Store-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Web Store"></a>
  <a href="https://addons.mozilla.org/firefox/addon/speedallvideo/"><img src="https://img.shields.io/badge/Firefox-Add--ons-FF7139?logo=firefoxbrowser&logoColor=white" alt="Firefox Add-ons"></a>
  <img src="https://img.shields.io/badge/version-1.3.2-2ea44f" alt="version 1.3.2">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-blue" alt="Licence MIT"></a>
</p>

<p align="center"><img src="chrome/store/demo/speedallvideo-demo.gif" width="640" alt="Démo : le hamster passe de 1x à 3x"></p>

## En bref

- **Une vitesse pour tous les onglets**, affichée sur l'icône de l'extension.
- **Fonctionne partout** : YouTube, sites de streaming, vidéos intégrées (iframe), lecteurs modernes (Shadow DOM), plein écran.
- **Un badge discret** en haut à droite de chaque vidéo, et un grand affichage à chaque changement de vitesse.
- **Raccourcis clavier** `S` / `D` / `R` (ralentir, accélérer, revenir à 1x), échangeables.
- **Respectueux** : ne touche à rien tant que vous n'avez pas choisi de vitesse, et ne collecte aucune donnée ([confidentialité](PRIVACY.md)).

## Installer

| Navigateur | Lien |
|---|---|
| **Chrome** (et navigateurs Chromium) | [Chrome Web Store](https://chromewebstore.google.com/detail/jjceccjojookhjpjgfpkejggiangilok) (lien actif dès la fin de l'examen par Google) |
| **Firefox** | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/speedallvideo/) |

La version Chrome (Manifest V3) est dans [`chrome/`](chrome/), avec son propre README, ses tests et sa fiche Store.

## Aperçu

| Grand affichage au changement | Badge et menu | Réglages |
|---|---|---|
| ![Grand affichage de la vitesse au changement](amo/screenshots/1-video-fr.png) | ![Badge discret et menu de réglage](amo/screenshots/2-popup-fr.png) | ![Réglages : pas, Forcer 1x, affichage, son, audio](amo/screenshots/3-options-fr.png) |

## Utilisation

- **Menu de l'extension** : vitesse actuelle, curseur, boutons `−` / `+`, vitesses prédéfinies (0.25 à 3), retour à 1x ; l'engrenage ouvre les réglages, le haut-parleur coupe le signal sonore.
- **Clavier** (hors champs de saisie) :

| Touche | Action |
|---|---|
| `S` | Ralentir (−0.25x par défaut) |
| `D` | Accélérer (+0.25x par défaut) |
| `R` | Revenir à 1x |

Glissez une lettre sur une autre (menu ou réglages) pour échanger deux raccourcis, par exemple `S` pour « speed » = accélérer.

## Fonctionnalités

- **Vitesse partagée** : un seul réglage pour tous les onglets ; l'icône affiche la vitesse courante (label long défilant).
- **Partout** : pages classiques, lecteurs en **iframe** (streaming, vidéos intégrées), lecteurs en **Shadow DOM** (Web Components), **plein écran**.
- **Badges sur chaque vidéo** : grand affichage central au changement de vitesse (taille relative à la vidéo), puis badge permanent en haut à droite, lisible sur tous les fonds. Recalé sous les en-têtes fixes, rogné par les zones qui défilent, masqué quand la vidéo est recouverte (galerie sous une page ouverte). Les deux sont masquables (réglages).
- **Badge global** : si aucune vidéo n'est visible mais qu'un conteneur de lecteur existe (ex : YouTube avant Play), la vitesse s'affiche dans ce conteneur.
- **Signal sonore** façon jeu vidéo (plus aigu = plus rapide) sur les raccourcis et les boutons. Joué d'office quand la vidéo elle-même est en plein écran (aucun affichage possible).
- **Respect du site** : la vitesse posée par le lecteur (menu YouTube…) est adoptée ; un retour à 1.0 n'est adopté qu'après un geste de l'utilisateur. La vitesse tient à l'épisode suivant.
- **Neutre à l'installation** : rien n'est modifié tant qu'aucune vitesse n'a été choisie.
- **Force 1x** : force la vitesse à 1.0x et mémorise celle choisie dans le lecteur du site (restaurée à la désactivation).
- **Audio** (option, désactivée par défaut) : applique aussi la vitesse aux lecteurs `<audio>` (podcasts, livres audio).
- **12 langues** (suit la langue du navigateur) : français, anglais, espagnol, allemand, italien, portugais (Brésil), néerlandais, polonais, russe, japonais, chinois simplifié, coréen.

## Développement

<details>
<summary><b>Installer depuis les sources (Firefox)</b></summary>

1. [about:debugging](about:debugging#/runtime/firefox) → **Ce Firefox** → **Charger un module complémentaire temporaire…**
2. Sélectionner le `manifest.json` de ce dossier.
3. Après une modification : **Recharger** dans about:debugging, puis recharger les onglets.

Icônes statiques du manifest : `python3 tools/make-icons.py` (Pillow requis).
</details>

<details>
<summary><b>Tests</b> (16 pages automatiques)</summary>

`test/` contient des pages HTML autonomes avec un `browser` simulé en mémoire (aucune extension ni serveur nécessaire).

```sh
npm install        # une fois : playwright-core (aucun navigateur téléchargé)
npm test           # lance toutes les pages automatiques dans Chrome headless
```

Le lanceur (`tools/run-tests.mjs`) utilise Google Chrome ou Chromium installé (variable `CHROME` pour un autre chemin) : la vidéo de test est en H.264. Les pages s'ouvrent aussi à la main dans un navigateur.

| Page | Vérifie |
|---|---|
| `index.html` | Rechargement, Force 1x, détection, anti-écho, raccourcis, double injection |
| `startup-test.html` (`?install`) | Vitesse du site conservée au chargement ; neutre à l'installation |
| `intent-test.html` | 1.0 écrit par le lecteur ignoré ; « Normal » choisi par l'utilisateur adopté |
| `robust-test.html` | Shadow DOM, épisode suivant, vidéo créée en JS, plein écran |
| `iframe-test.html` | Vidéo dans une iframe, raccourcis depuis la page ou le lecteur |
| `abs-test.html` | Vidéo en position absolue (structure YouTube), plein écran du document |
| `header-test.html` / `scroller-test.html` | Badge sous les en-têtes fixes, rogné par les zones qui défilent |
| `orphan-test.html` | Pas de badge en double quand une vidéo est remplacée |
| `cover-test.html` | Pas de badge pour les vidéos recouvertes par une autre couche de la page (galerie Civitai) |
| `flash-test.html` | Grand affichage dimensionné sur la vidéo |
| `display-test.html` | Options masquer badge / grand affichage |
| `sound-test.html` | Signal sonore (option, hauteur, plein écran de la vidéo) |
| `audio-test.html` | Option Audio : lecteurs `<audio>` inclus / remis à 1x |
| `force-test.html` / `overlay-test.html` | Pas à pas manuels |
</details>

<details>
<summary><b>Paquet et publication</b></summary>

```sh
npm run build      # → dist/speedallvideo-<version>.xpi (sans tests, outils ni docs, cf. exclude.txt)
```

Publication sur AMO : `npm run publish` (construit, valide avec `web-ext lint` puis envoie avec `web-ext sign`). Les clés d'API sont lues dans `~/.config/speedallvideo/amo.env`, hors du dépôt (voir `tools/publish.sh`).

La fiche AMO (description longue fr/en, captures) est dans `amo/`. Pour régénérer les captures (1280×800, fr + en) : `npm run screenshots` (ffmpeg requis).
</details>

<details>
<summary><b>Fichiers</b></summary>

| Fichier | Rôle |
|---|---|
| `manifest.json` | Manifest V2 (Firefox) |
| `background.js` | Vitesse courante, icône dynamique, diffusion aux onglets |
| `content.js` | Application de la vitesse, overlays, détection, raccourcis (toutes les frames) |
| `sound.js` | Signal sonore partagé (pages, popup, options) |
| `i18n.js`, `_locales/` | Traductions (12 langues) |
| `popup.html` / `popup.js` | Fenêtre d'action : vitesse, presets, reset, son |
| `options.html` / `options.js` | Réglages : pas, Force 1x, affichage, son |
| `test/` | Pages de test autonomes |
| `tools/` | Tests, construction du paquet, captures AMO, icônes |
| `chrome/` | Version Chrome (Manifest V3), avec ses tests et sa fiche Store |
| `chrome/store/demo/` | Vidéo de démo : page, hamster, tournage (`node rendre-hamster.mjs` puis `node enregistrer.mjs`) |
| `amo/` | Fiche addons.mozilla.org |
</details>

<details>
<summary><b>Réglages enregistrés</b> (storage.sync)</summary>

| Clé | Défaut | Usage |
|---|---|---|
| `defaultSpeed` | *(aucune : neutre)* | Vitesse courante partagée |
| `speedStep` | 0.25 | Pas des boutons ± et des raccourcis S/D |
| `forceOneX` | false | Force la vitesse à 1.0x |
| `hideBadge` | false | Masque le badge permanent |
| `hideFlash` | false | Masque le grand affichage au changement |
| `soundFx` | true | Signal sonore (icône du popup = case des options) |
| `withAudio` | false | Inclut les lecteurs `<audio>` |
| `keyMap` | `{slow:'s', fast:'d', reset:'r'}` | Lettres des raccourcis (permutation de s / d / r) |
</details>

## Origine et licence

Dérivée de [SpeedyVideo](https://addons.mozilla.org/fr/firefox/addon/speedy-video/) (Lin Cheng, MIT), réécrite et resserrée.
Licence MIT — voir [`LICENSE`](LICENSE).
