/* SpeedAllVideo — popup : vitesse courante, slider, presets, reset */
document.addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id);

    // Intégrée dans la page (bouton de YouTube mobile, cf. content.js) : la page
    // ne peut pas lire notre taille, on la lui envoie.
    if (location.hash === '#embed' && window.parent !== window) {
        document.documentElement.classList.add('embed');
        const send = () => {
            const r = document.body.getBoundingClientRect(); // le corps, pas la fenêtre (qui a la taille du cadre)
            parent.postMessage({ savPopupSize: [Math.ceil(r.width), Math.ceil(r.height)] }, '*');
        };
        new ResizeObserver(send).observe(document.body);
        send();
    }
    const speedEl = $('speed');
    const slider = $('slider');
    const status = $('status');
    const presets = [...document.querySelectorAll('.preset')];

    const MIN = 0.25;
    const MAX = 4;
    let step = 0.25; // pas de réglage (options)
    let current = 1.0;

    const clamp = s => Math.min(MAX, Math.max(MIN, s));
    const round2 = s => Math.round(s * 100) / 100;

    function stepDescs() { // descriptions S/D selon le pas réglé
        $('slowDesc').textContent = t('slowDown', step);
        $('fastDesc').textContent = t('speedUp', step);
    }
    stepDescs();

    function render() {
        speedEl.textContent = current.toFixed(2) + 'x';
        slider.value = current;
        presets.forEach(b => b.classList.toggle('active', Math.abs(parseFloat(b.dataset.speed) - current) < 0.001));
    }

    function flash(msg, ms) {
        status.textContent = msg;
        setTimeout(() => { status.textContent = ''; }, ms);
    }

    // Son : MÊME réglage que la case « Signal sonore » des options (soundFx),
    // activé par défaut ; l'icône haut-parleur le coupe / le rétablit.
    let sound = true;
    const mute = $('mute');
    function renderMute() {
        mute.classList.toggle('off', !sound);
        mute.setAttribute('aria-label', t(sound ? 'muteAria' : 'unmuteAria'));
        mute.title = t(sound ? 'muteAria' : 'unmuteAria');
    }
    renderMute();
    browser.storage.sync.get('soundFx').then(res => { sound = res.soundFx !== false; renderMute(); });
    browser.storage.onChanged.addListener(ch => { if (ch.soundFx) { sound = ch.soundFx.newValue !== false; renderMute(); } });
    mute.addEventListener('click', () => {
        sound = !sound;
        browser.storage.sync.set({ soundFx: sound });
        renderMute();
        if (sound) blip(current, current); // confirmation : on entend le son réactivé
    });

    // Raccourcis : glisser une lettre sur une autre échange les deux (keymap.js)
    initKeyDrag(() => { if (sound) blip(current, current); });

    // Engrenage : ouvre la page des paramètres de l'extension
    const gear = $('gear');
    gear.title = t('settingsAria');
    gear.addEventListener('click', () => { browser.runtime.openOptionsPage(); window.close(); });

    function setSpeed(s) {
        const prev = current;
        current = round2(clamp(s));
        if (sound && current !== prev) blip(current, prev);
        render();
        browser.runtime.sendMessage({ action: 'setSpeed', speed: current });
        flash(t('speedUpdated'), 750);
    }

    // Pas de réglage depuis le stockage (pilote les boutons ± et le slider)
    browser.storage.sync.get('speedStep').then(res => {
        const s = parseFloat(res.speedStep);
        if (s > 0 && s <= MAX) {
            step = s;
            slider.step = String(s);
            stepDescs();
        }
    });

    // Vitesse actuelle depuis le background
    browser.runtime.sendMessage({ action: 'getCurrentSpeed' }, res => {
        if (res && res.speed) {
            current = res.speed;
            render();
        }
    });

    slider.addEventListener('input', () => setSpeed(parseFloat(slider.value)));

    $('minus').addEventListener('click', () => setSpeed(current - step));
    $('plus').addEventListener('click', () => setSpeed(current + step));

    presets.forEach(b => b.addEventListener('click', () => setSpeed(parseFloat(b.dataset.speed))));

    // Reset : retour à l'état « rien de forcé » — vitesse 1x ET Force 1x désactivé.
    $('reset').addEventListener('click', () => {
        setSpeed(1.0);
        browser.storage.sync.set({ forceOneX: false });
    });
});
