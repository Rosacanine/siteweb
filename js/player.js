// Lecteur audio : l'album affiché, sa pochette et ses morceaux sont dans content/player.json.
//
// Format : { "active": "id-de-l-album", "albums": [ { "id", "title", "cover", "tracks": [ { "title", "file" } ] } ] }
//   active   id de l'album affiché à l'ouverture de la page
//   cover    image carrée de la pochette
//   tracks   morceaux dans l'ordre d'écoute (la numérotation 01, 02... est automatique)
//
// Avec plusieurs albums, des points sous la pochette et des flèches sur ses bords (comme dans le carrousel de photos) permettent d'en changer (un seul album : aucun point).
//
// Les boutons, la barre de position et le volume sont dans index.html et stylés dans home.css.
// L'élément <audio> ne sert que de moteur : ses commandes natives sont masquées.
(() => {
    // ─── Fonctions simples, testées avec node --test ───

    function isValidAlbum(album) {
        return Boolean(album) && typeof album.id === 'string' && album.id !== ''
            && typeof album.title === 'string' && album.title !== ''
            && typeof album.cover === 'string' && album.cover !== ''
            && Array.isArray(album.tracks) && album.tracks.length > 0
            && album.tracks.every((track) => track && typeof track.title === 'string' && track.title !== ''
                && typeof track.file === 'string' && track.file !== '');
    }

    // Les albums valides, dans l'ordre du fichier.
    function validAlbums(config) {
        return (config && Array.isArray(config.albums) ? config.albums : []).filter(isValidAlbum);
    }

    // Album affiché à l'ouverture : l'album "active", ou le premier album valide si "active" est absent ou inconnu.
    function pickAlbum(config) {
        const albums = validAlbums(config);
        return albums.find((album) => album.id === config.active) || albums[0] || null;
    }

    function formatTrackNumber(index) {
        return String(index + 1).padStart(2, '0');
    }

    // 188.8 -> "3:08"
    function formatTime(seconds) {
        if (!isFinite(seconds) || seconds < 0) return '0:00';
        const whole = Math.floor(seconds);
        const rest = whole % 60;
        return `${Math.floor(whole / 60)}:${rest < 10 ? '0' : ''}${rest}`;
    }

    // Nom du fichier téléchargé : "Rosacanine - Réponds-moi.mp3" (sans les caractères interdits dans un nom de fichier)
    function downloadName(title) {
        return `Rosacanine - ${title.replace(/[\\/:*?"<>|]/g, '').trim()}.mp3`;
    }

    if (typeof module !== 'undefined') {
        module.exports = { isValidAlbum, validAlbums, pickAlbum, formatTrackNumber, formatTime, downloadName };
    }
    if (typeof document === 'undefined') return;

    // ─── Page ───

    const byId = (id) => document.getElementById(id);

    // Partie jouée de la barre, en rose (la variable --fill est lue par home.css)
    function setFill(range) {
        const max = Number(range.max) || 1;
        range.style.setProperty('--fill', `${Number(range.value) / max * 100}%`);
    }

    function playSafely(audio) {
        const playing = audio.play();
        if (playing) playing.catch(() => { /* lecture bloquée par le navigateur */ });
    }

    // Volume, mémorisé dans le navigateur
    function wireVolume(audio, muteButton, volume) {
        let stored = null;
        try { stored = window.localStorage.getItem('rosacanine-volume'); } catch (error) { /* stockage indisponible */ }
        if (stored !== null && !isNaN(Number(stored))) {
            audio.volume = Math.min(1, Math.max(0, Number(stored)));
        }

        const showVolume = () => {
            volume.value = audio.muted ? 0 : audio.volume;
            setFill(volume);
            muteButton.classList.toggle('is-muted', audio.muted || audio.volume === 0);
            muteButton.setAttribute('aria-label', audio.muted ? 'Remettre le son' : 'Couper le son');
        };

        volume.addEventListener('input', () => {
            audio.muted = false;
            audio.volume = Number(volume.value);
            try { window.localStorage.setItem('rosacanine-volume', String(audio.volume)); } catch (error) { /* ignoré */ }
        });
        muteButton.addEventListener('click', () => { audio.muted = !audio.muted; });
        audio.addEventListener('volumechange', showVolume);
        showVolume();
    }

    // Menu "..." : un panneau avec le téléchargement du morceau en cours
    function wireMenu(menuButton, menuPanel, downloadLink) {
        const closeMenu = (returnFocus) => {
            menuPanel.hidden = true;
            menuButton.setAttribute('aria-expanded', 'false');
            if (returnFocus) menuButton.focus();
        };

        menuButton.addEventListener('click', () => {
            const willOpen = menuPanel.hidden;
            menuPanel.hidden = !willOpen;
            menuButton.setAttribute('aria-expanded', String(willOpen));
        });
        downloadLink.addEventListener('click', () => closeMenu(false));
        document.addEventListener('click', (event) => {
            if (!menuPanel.hidden && !event.target.closest('.player-menu')) closeMenu(false);
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !menuPanel.hidden) closeMenu(true);
        });
    }

    // Commandes de l'écran de verrouillage et du casque (quand le navigateur les propose)
    function wireMediaSession(actions) {
        if (!('mediaSession' in navigator)) return;
        try {
            Object.entries(actions).forEach(([name, handler]) => navigator.mediaSession.setActionHandler(name, handler));
        } catch (error) { /* action non gérée par ce navigateur */ }
    }

    function showTrackOnLockScreen(album, track) {
        if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
        navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title,
            artist: 'Rosacanine',
            album: album.title,
            artwork: [{ src: album.cover }]
        });
    }

    // Les boutons, le volume et le menu sont branchés une seule fois. Seuls la pochette, la liste des morceaux
    // et le morceau en cours changent quand on passe d'un album à l'autre (showAlbum).
    function buildPlayer(albums, firstAlbum) {
        const cover = byId('player-cover');
        const audio = byId('audioPlayer');
        const list = byId('trackList');
        const albumButtons = byId('player-albums');
        const albumPrevious = byId('album-prev');
        const albumNext = byId('album-next');
        const playButton = byId('player-play');
        const previousButton = byId('player-prev');
        const nextButton = byId('player-next');
        const seek = byId('player-seek');
        const currentTime = byId('player-current');
        const totalTime = byId('player-total');
        const downloadLink = byId('player-download');
        if (!cover || !audio || !list || !playButton || !seek) return;

        let album = firstAlbum;
        let currentIndex = 0;
        let items = [];

        // Aspect du bouton lecture/pause
        function showPlayState(isPlaying) {
            playButton.classList.toggle('is-playing', isPlaying);
            playButton.setAttribute('aria-label', isPlaying ? 'Pause' : 'Lecture');
        }

        function select(index, shouldPlay) {
            currentIndex = index;
            const track = album.tracks[index];
            audio.src = track.file;
            items.forEach((item, itemIndex) => {
                item.classList.toggle('active', itemIndex === index);
                item.firstChild.setAttribute('aria-current', String(itemIndex === index));
            });
            nextButton.disabled = index + 1 >= album.tracks.length;
            seek.value = 0;
            seek.max = 100;
            setFill(seek);
            currentTime.textContent = '0:00';
            totalTime.textContent = '0:00';
            downloadLink.href = track.file;
            downloadLink.setAttribute('download', downloadName(track.title));
            showTrackOnLockScreen(album, track);
            if (shouldPlay) playSafely(audio);
        }

        // Affiche un album : pochette, liste des morceaux (un bouton par titre, utilisable au clavier), premier morceau prêt.
        // La lecture en cours est arrêtée.
        function showAlbum(newAlbum) {
            audio.pause();
            showPlayState(false); // changer la source juste après annule l'événement "pause" : on met le bouton à jour ici
            album = newAlbum;
            cover.src = album.cover;
            cover.alt = `Pochette : ${album.title} - Rosacanine`;
            byId('player-heading').textContent = `Écouter : ${album.title}`;
            [...albumButtons.children].forEach((button) => {
                const isShown = button.dataset.albumId === album.id;
                button.classList.toggle('active', isShown);
                button.setAttribute('aria-pressed', String(isShown));
            });
            // Flèches sur la pochette : comme dans le carrousel, cachées aux deux bouts de la liste
            const albumIndex = albums.indexOf(album);
            if (albumPrevious) albumPrevious.hidden = albumIndex <= 0;
            if (albumNext) albumNext.hidden = albumIndex >= albums.length - 1;

            list.textContent = '';
            items = album.tracks.map((track, index) => {
                const number = document.createElement('em');
                number.textContent = formatTrackNumber(index);
                const dash = document.createElement('span');
                dash.textContent = '-';
                const title = document.createElement('span');
                title.textContent = track.title;

                const button = document.createElement('button');
                button.type = 'button';
                button.append(number, dash, title);
                button.addEventListener('click', () => select(index, true));

                const item = document.createElement('li');
                item.appendChild(button);
                list.appendChild(item);
                return item;
            });
            select(0, false);
        }

        // Points de choix de l'album, comme ceux du carrousel de photos (seulement s'il y a plusieurs albums)
        if (albumButtons && albums.length > 1) {
            albums.forEach((choice) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'dot';
                button.dataset.albumId = choice.id;
                button.setAttribute('aria-label', `Album ${choice.title}`);
                button.addEventListener('click', () => {
                    if (choice !== album) showAlbum(choice);
                });
                albumButtons.appendChild(button);
            });
        }

        if (albumPrevious) albumPrevious.addEventListener('click', () => showAlbum(albums[albums.indexOf(album) - 1]));
        if (albumNext) albumNext.addEventListener('click', () => showAlbum(albums[albums.indexOf(album) + 1]));

        // Lecture, pause, précédent, suivant
        playButton.addEventListener('click', () => {
            if (audio.paused) playSafely(audio); else audio.pause();
        });
        audio.addEventListener('play', () => showPlayState(true));
        audio.addEventListener('pause', () => showPlayState(false));
        previousButton.addEventListener('click', () => {
            // Comme sur la plupart des lecteurs : après 3 secondes, un clic recommence le morceau.
            if (audio.currentTime > 3 || currentIndex === 0) audio.currentTime = 0;
            else select(currentIndex - 1, !audio.paused);
        });
        nextButton.addEventListener('click', () => {
            if (currentIndex + 1 < album.tracks.length) select(currentIndex + 1, !audio.paused);
        });
        audio.addEventListener('ended', () => {
            if (currentIndex + 1 < album.tracks.length) select(currentIndex + 1, true);
        });

        // Position dans le morceau
        const showProgress = () => {
            seek.value = audio.currentTime;
            setFill(seek);
            currentTime.textContent = formatTime(audio.currentTime);
            seek.setAttribute('aria-valuetext', `${formatTime(audio.currentTime)} sur ${formatTime(audio.duration)}`);
        };
        audio.addEventListener('loadedmetadata', () => {
            seek.max = audio.duration;
            totalTime.textContent = formatTime(audio.duration);
            showProgress();
        });
        audio.addEventListener('timeupdate', showProgress);
        seek.addEventListener('input', () => {
            audio.currentTime = Number(seek.value);
            showProgress();
        });

        wireVolume(audio, byId('player-mute'), byId('player-volume'));
        wireMenu(byId('player-menu-button'), byId('player-menu-panel'), downloadLink);
        wireMediaSession({
            play: () => playSafely(audio),
            pause: () => audio.pause(),
            previoustrack: () => previousButton.click(),
            nexttrack: () => nextButton.click()
        });

        showAlbum(firstAlbum);
    }

    fetch('content/player.json')
        .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then((config) => {
            const album = pickAlbum(config);
            if (!album) throw new Error('Aucun album valide dans content/player.json');
            buildPlayer(validAlbums(config), album);
        })
        .catch((error) => {
            console.error('Lecteur indisponible', error);
            byId('player').textContent = 'Le lecteur est momentanément indisponible.';
        });
})();
