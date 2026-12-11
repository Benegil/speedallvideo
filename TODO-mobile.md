# TODO : SpeedAllVideo sur mobile (Firefox Android) + Short YouTube

Noté le 11/12/2026. Objectif : un Short tourné sur un vrai téléphone, quand
l'extension marchera bien sur les sites vidéo les plus regardés sur mobile.

## Ce qui existe déjà (1.3.4+)
- `manifest.json` déclare `gecko_android` (Firefox Android 120+).
- **Méthode générique** : la pastille tactile (content.js, « Pilotage tactile »).
  Sur écran tactile, un toucher sur n'importe quelle <video> fait apparaître
  « 1.5x » en haut à gauche ; un toucher l'ouvre : 1 · 1.25 · 1.5 · 2 · 3.
  Elle passe par overlayOf(v), donc tous les sites, Shadow DOM compris.
- **Bouton propre à m.youtube.com** : ytInsert(), dans .player-controls-top,
  avant la roue des réglages, il ouvre popup.html sur la vidéo.
- Page de test : test/touch-test.html.

## 1. Liste des sites à vérifier sur le Pixel (Firefox Android)
Pour chacun : la pastille apparaît ? le toucher arrive jusqu'à elle (pas avalé
par le lecteur) ? la vitesse tient ? plein écran ? lecteur dans une iframe ?
- [ ] m.youtube.com (bouton dédié + pastille)
- [ ] Twitch (m.twitch.tv)
- [ ] Vimeo (et lecteur Vimeo intégré dans d'autres sites)
- [ ] Dailymotion
- [ ] Facebook / Instagram (vidéos web)
- [ ] X / Twitter
- [ ] Reddit
- [ ] TikTok web
- [ ] Arte, France.tv, Twitch VOD
- [ ] Coursera / Udemy / Khan Academy (cours, public visé)
- [ ] Spotify / podcasts web (<audio>, option « lecteurs audio »)
- [ ] un lecteur JW Player / Video.js / Plyr générique

## 2. Générique d'abord, spécifique en dernier recours
- Corriger la pastille générique pour qu'elle passe partout : z-index,
  pointer-events, toucher capturé par le lecteur (écouter en phase capture
  sur l'overlay), plein écran (rehome), iframes (all_frames).
- Bouton « intégré » seulement là où la pastille est vraiment gênée.
  Si besoin, un tableau de sélecteurs { site: zone de commandes } dans un seul
  code commun (dessin + menu de ytInsert réutilisés), pas une version par site.
- Ajouter des pages de test pour chaque cas corrigé (test/*.html).

## 3. Short YouTube sur le Pixel (pilotage USB, adb)
- Débogage USB activé sur le Pixel 8, `adb devices`.
- Remote debugging Firefox (about:debugging) pour installer/charger la
  version de dev et lire la console.
- Tournage : `adb shell screenrecord` (ou scrcpy --record), scénario :
  m.youtube.com → vidéo → bouton → 3x → la vidéo accélère.
- Montage 1080×1920 : message « YouTube s'arrête à 2x sur téléphone,
  avec Firefox jusqu'à 4x », écran de fin « Firefox Android · gratuit ».
- Le Short « PC » déjà fait (chrome/store/demo/speedallvideo-short.mp4)
  reste en réserve, pas publié.
