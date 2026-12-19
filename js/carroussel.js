// Carrousel de photos de la page d'accueil : la liste des photos est dans content/photos.json (ordre d'affichage),
// une entrée par photo : { "src": chemin de l'image, "alt": description facultative }.
(() => {
    const slider = document.querySelector('.slider');
    const dots = document.getElementById('photo-dots');
    const goBackButton = document.getElementById('goback-btn');
    const goNextButton = document.getElementById('gonext-btn');
    let photoCount = 0;
    let allDots = [];

    // La largeur d'une diapositive est relue à chaque fois : elle change avec la taille de la fenêtre.
    const slideWidth = () => slider.clientWidth;

    function currentSlideIndex() {
        const index = Math.round(slider.scrollLeft / slideWidth());
        return Math.min(Math.max(index, 0), photoCount - 1);
    }

    function updateNavigation() {
        const index = currentSlideIndex();
        // Attribut hidden (et non style en ligne) : sur petit écran, la feuille de style cache de toute façon les flèches.
        goBackButton.hidden = index === 0;
        goNextButton.hidden = index === photoCount - 1;
        allDots.forEach((dot, dotIndex) => {
            dot.classList.toggle('active', dotIndex === index);
            dot.setAttribute('aria-pressed', String(dotIndex === index));
        });
    }

    function buildCarousel(photos) {
        photoCount = photos.length;
        photos.forEach((photo, index) => {
            const image = document.createElement('img');
            image.src = photo.src;
            image.alt = photo.alt || `Photo ${index + 1} sur ${photoCount} du groupe Rosacanine`;
            // Le carrousel est en bas de page : les photos ne se chargent que lorsqu'on s'en approche.
            image.loading = 'lazy';
            image.width = 1600;
            image.height = 1200;
            image.classList.add('slide');
            slider.appendChild(image);

            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'dot';
            dot.setAttribute('aria-label', `Photo ${index + 1}`);
            dot.addEventListener('click', () => slider.scrollTo({ left: index * slideWidth() }));
            dots.appendChild(dot);
        });
        allDots = [...dots.children];

        slider.addEventListener('scroll', updateNavigation);
        goBackButton.addEventListener('click', () => slider.scrollBy(-slideWidth(), 0));
        goNextButton.addEventListener('click', () => slider.scrollBy(slideWidth(), 0));
        slider.scrollTo(0, 0);
        updateNavigation();
    }

    fetch('content/photos.json')
        .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then((photos) => {
            if (!Array.isArray(photos) || photos.length === 0) throw new Error('content/photos.json est vide');
            if (!photos.every((photo) => photo && typeof photo.src === 'string')) throw new Error('content/photos.json : chaque photo doit avoir un "src"');
            buildCarousel(photos);
        })
        .catch((error) => console.error('Carrousel indisponible', error));
})();
