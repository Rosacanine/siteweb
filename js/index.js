// Petits comportements de la page d'accueil : année du copyright et boutons "+" qui déplient une zone.
(() => {
    // Année du copyright : de l'année de départ (data-from) jusqu'à l'année en cours
    const copyrightYears = document.getElementById('copyright-years');
    if (copyrightYears) {
        const firstYear = Number(copyrightYears.dataset.from);
        const currentYear = new Date().getFullYear();
        copyrightYears.textContent = currentYear > firstYear ? `${firstYear}-${currentYear}` : String(firstYear);
    }

    // Un bouton qui affiche ou cache une zone (classe "visible" sur la zone, "active" sur le bouton)
    function setupToggle(button, target, closedLabel, openLabel) {
        if (!button || !target) return;
        button.addEventListener('click', () => {
            const isOpen = target.classList.toggle('visible');
            button.classList.toggle('active', isOpen);
            button.setAttribute('aria-expanded', String(isOpen));
            button.setAttribute('aria-label', isOpen ? openLabel : closedLabel);
        });
    }

    setupToggle(document.getElementById('bio-toggle'), document.getElementById('bio-suite'),
        'Développer la biographie', 'Réduire la biographie');
    setupToggle(document.getElementById('concerts-toggle'), document.getElementById('concerts-passes-bloc'),
        'Afficher les anciens concerts', 'Masquer les anciens concerts');
})();
