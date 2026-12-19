// Vidéos YouTube : la liste est dans content/videos.json (modifiable dans Pages CMS).
// Pour chaque vidéo, une vignette (façade) est affichée ; le lecteur YouTube n'est chargé qu'au clic.
// L'API YouTube sert à désactiver les sous-titres. Elle est chargée au premier survol ou clic sur une vignette.
// Un clic qui arrive avant la fin du chargement est mis en attente, puis exécuté.
//
// Format d'une ligne de content/videos.json : { "url": "https://youtu.be/xeBsfkXbw5A", "thumbnail": "images/photos/video-1.webp" }
//   url        lien YouTube copié depuis le navigateur ou le bouton Partager (watch?v=, youtu.be/, shorts/, embed/)
//   thumbnail  facultatif : image du site à la place de la vignette fournie par YouTube
(() => {
    // ─── Fonctions simples, testées avec node --test ───

    const VIDEO_ID_PATTERN = /^[\w-]{11}$/;
    const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'];

    // Renvoie l'identifiant de la vidéo (11 caractères) ou null si le lien n'est pas reconnu.
    function extractVideoId(link) {
        if (typeof link !== 'string') return null;
        const text = link.trim();
        if (VIDEO_ID_PATTERN.test(text)) return text;

        let url;
        try {
            url = new URL(text);
        } catch (error) {
            return null;
        }
        const segments = url.pathname.split('/').filter(Boolean);
        let candidate = null;
        if (url.hostname === 'youtu.be') candidate = segments[0];
        else if (YOUTUBE_HOSTS.includes(url.hostname)) {
            if (url.searchParams.has('v')) candidate = url.searchParams.get('v');
            else if (['shorts', 'embed', 'live'].includes(segments[0])) candidate = segments[1];
        }
        return VIDEO_ID_PATTERN.test(candidate || '') ? candidate : null;
    }

    // Vignette fournie par YouTube (16/9). "maxresdefault" n'existe pas pour toutes les vidéos : voir fallbackThumbnailUrl.
    function thumbnailUrl(videoId) {
        return `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
    }

    function fallbackThumbnailUrl(videoId) {
        return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    }

    if (typeof module !== 'undefined') {
        module.exports = { extractVideoId, thumbnailUrl, fallbackThumbnailUrl };
    }
    if (typeof document === 'undefined') return;

    // ─── Page ───

    let apiCallbacks = [];
    let apiRequested = false;

    function loadApi() {
        if (apiRequested) return;
        apiRequested = true;

        const previousReadyHandler = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            if (typeof previousReadyHandler === 'function') previousReadyHandler();
            const callbacks = apiCallbacks;
            apiCallbacks = [];
            callbacks.forEach((callback) => callback());
        };

        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.onerror = () => { apiRequested = false; }; // réseau bloqué : nouvel essai au prochain clic
        document.head.appendChild(tag);
    }

    function whenApiReady(callback) {
        if (window.YT && window.YT.Player) {
            callback();
            return;
        }
        apiCallbacks.push(callback);
        loadApi();
    }

    function startPlayer(containerId, videoId) {
        new YT.Player(containerId, {
            videoId,
            host: 'https://www.youtube-nocookie.com',
            playerVars: {
                autoplay: 1,
                rel: 0,
                cc_load_policy: 0, // pas de sous-titres par défaut
                hl: 'fr'
            },
            events: {
                onReady: (event) => {
                    const player = event.target;
                    player.playVideo();
                    // Force la désactivation de la piste de sous-titres dès la lecture
                    try {
                        player.unloadModule('captions');
                        player.setOption('captions', 'track', {});
                    } catch (error) { /* module de sous-titres non chargé */ }
                }
            }
        });
    }

    function attachFacade(facade, index) {
        facade.addEventListener('pointerenter', loadApi, { once: true });

        facade.addEventListener('click', () => {
            const videoId = facade.dataset.id;
            if (!videoId || facade.dataset.started) return;
            facade.dataset.started = 'true';

            // La vignette reste affichée tant que l'API n'est pas prête.
            whenApiReady(() => {
                const containerId = `yt-player-container-${index}`;
                const container = document.createElement('div');
                container.id = containerId;
                facade.textContent = '';
                facade.appendChild(container);
                startPlayer(containerId, videoId);
            });
        });
    }

    function createFacade(video, videoId) {
        const image = document.createElement('img');
        image.src = video.thumbnail || thumbnailUrl(videoId);
        image.alt = 'Rosacanine - Cliquez pour lire la vidéo';
        image.loading = 'lazy';
        image.decoding = 'async';
        // Sans vignette du site : YouTube n'a pas toujours la grande image. Il répond alors par une erreur
        // ou par une image de 120 px de large : dans les deux cas on prend la version moyenne.
        if (!video.thumbnail) {
            image.className = 'from-youtube';
            const useFallback = () => { image.src = fallbackThumbnailUrl(videoId); };
            image.addEventListener('error', useFallback, { once: true });
            image.addEventListener('load', () => {
                if (image.naturalWidth <= 120 && !image.src.includes('hqdefault')) useFallback();
            });
        }

        const playButton = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        playButton.setAttribute('class', 'play-btn');
        playButton.setAttribute('viewBox', '0 0 68 48');
        playButton.setAttribute('aria-hidden', 'true');
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#yt-play');
        playButton.appendChild(use);

        const facade = document.createElement('div');
        facade.className = 'youtube-facade';
        facade.dataset.id = videoId;
        facade.append(image, playButton);

        const main = document.createElement('div');
        main.className = 'video-main';
        main.appendChild(facade);
        const wrap = document.createElement('div');
        wrap.className = 'video-wrap';
        wrap.appendChild(main);
        return { wrap, facade };
    }

    const section = document.getElementById('videos');
    const list = document.getElementById('videos-list');
    if (!section || !list) return;

    fetch('content/videos.json')
        .then((response) => {
            if (!response.ok) throw new Error(`content/videos.json : HTTP ${response.status}`);
            return response.json();
        })
        .then((videos) => {
            let shown = 0;
            videos.forEach((video) => {
                const videoId = extractVideoId(video && video.url);
                if (!videoId) {
                    console.warn('Vidéo ignorée, lien YouTube non reconnu :', video);
                    return;
                }
                const { wrap, facade } = createFacade(video, videoId);
                list.appendChild(wrap);
                attachFacade(facade, shown);
                shown += 1;
            });
            section.hidden = shown === 0;
        })
        .catch((error) => {
            console.error('Vidéos indisponibles', error);
            section.hidden = true;
        });
})();
