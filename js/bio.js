// Biographie : les textes sont dans content/bio.json.
// Dans le JSON, le nom du groupe s'écrit simplement "RosaCanine" : le C rose est ajouté ici.
//
// Chaque texte est une seule chaîne : un retour à la ligne = un nouveau paragraphe.
//
// Dans le HTML, un élément avec data-bio="short" (ou "more") reçoit les paragraphes correspondants.
(() => {
    const brandName = 'RosaCanine';

    // "a\n\nb\n" -> ["a", "b"] : une ligne = un paragraphe, les lignes vides sont ignorées
    function splitParagraphs(text) {
        return text.split('\n').map((line) => line.trim()).filter((line) => line !== '');
    }

    function appendWithBrand(parent, text) {
        text.split(brandName).forEach((part, index) => {
            if (index > 0) {
                const letter = document.createElement('span');
                letter.className = 'accent';
                letter.textContent = 'C';
                parent.append('Rosa', letter, 'anine');
            }
            parent.append(part);
        });
    }

    function fillBio(element, text) {
        element.textContent = '';
        splitParagraphs(text).forEach((text) => {
            const paragraph = document.createElement('p');
            appendWithBrand(paragraph, text);
            element.appendChild(paragraph);
        });
    }

    function loadBio() {
        const elements = document.querySelectorAll('[data-bio]');
        if (elements.length === 0) return;

        fetch('content/bio.json')
            .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .then((bio) => {
                elements.forEach((element) => {
                    const text = bio[element.dataset.bio];
                    if (typeof text === 'string') fillBio(element, text);
                });
            })
            .catch((error) => console.error('Biographie indisponible', error));
    }

    if (typeof module !== 'undefined') module.exports = { splitParagraphs };
    if (typeof document === 'undefined') return;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadBio);
    else loadBio();
})();
