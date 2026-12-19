// Concerts : la liste courante est dans content/concerts.json (celle que modifie le CMS),
// les concerts des années précédentes sont dans content/concerts-archive.json (même format).
// "À venir" et "passés" sont calculés avec la date du jour : il n'y a rien à déplacer à la main.
//
// Format d'une ligne : { "date": "2026-12-12", "endDate": "2026-12-14", "venue": "Salle", "city": "Ville (31)" }
//   date     jour du concert (ou premier jour), au format AAAA-MM-JJ
//   endDate  facultatif, dernier jour d'un concert ou d'une résidence sur plusieurs jours
//   venue    lieu
//   city     ville, peut rester vide
//
// Concerts passés : on affiche toujours les plus récents, sous les concerts à venir : ceux des RECENT_MONTHS
// derniers mois, au plus RECENT_MAX. Les autres sont derrière le bouton "+" de la section.
// Pour changer la durée ou le nombre, modifier les deux constantes ci-dessous.
(() => {
    const RECENT_MONTHS = 3;
    const RECENT_MAX = 5;

    // ─── Fonctions simples, testées avec node --test ───

    const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet',
        'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

    function parseIsoDate(isoDate) {
        const [year, month, day] = isoDate.split('-').map(Number);
        return new Date(year, month - 1, day);
    }

    function startOfDay(date) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }

    function lastDay(concert) {
        return parseIsoDate(concert.endDate || concert.date);
    }

    // "27 Mars 2026", "25 au 26 Novembre 2025", "30 Novembre au 2 Décembre 2025"
    function formatDateRange(concert) {
        const start = parseIsoDate(concert.date);
        const startText = `${start.getDate()} ${monthNames[start.getMonth()]} ${start.getFullYear()}`;
        if (!concert.endDate || concert.endDate === concert.date) return startText;

        const end = parseIsoDate(concert.endDate);
        const endText = `${end.getDate()} ${monthNames[end.getMonth()]} ${end.getFullYear()}`;
        if (start.getFullYear() !== end.getFullYear()) return `${startText} au ${endText}`;
        if (start.getMonth() !== end.getMonth()) return `${start.getDate()} ${monthNames[start.getMonth()]} au ${endText}`;
        return `${start.getDate()} au ${endText}`;
    }

    // Tri stable : à égalité de date, l'ordre du fichier est conservé.
    function splitConcerts(concerts, today) {
        const indexed = concerts.map((concert, index) => ({ concert, index }));
        const byDate = (direction) => (a, b) =>
            direction * (parseIsoDate(a.concert.date) - parseIsoDate(b.concert.date)) || a.index - b.index;
        const unwrap = (item) => item.concert;
        return {
            upcoming: indexed.filter((item) => lastDay(item.concert) >= today).sort(byDate(1)).map(unwrap),
            past: indexed.filter((item) => lastDay(item.concert) < today).sort(byDate(-1)).map(unwrap)
        };
    }

    // Sépare les concerts passés (du plus récent au plus ancien) : "recent" = finis depuis moins de `months` mois,
    // au plus `maxCount` ; tout le reste est "older".
    function splitRecentPast(pastConcerts, today, months, maxCount) {
        const limit = new Date(today.getFullYear(), today.getMonth() - months, today.getDate());
        const recent = pastConcerts.filter((concert) => lastDay(concert) >= limit).slice(0, maxCount);
        return { recent, older: pastConcerts.filter((concert) => !recent.includes(concert)) };
    }

    function isValidConcert(concert) {
        const isIsoDate = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text);
        return Boolean(concert) && isIsoDate(concert.date) && typeof concert.venue === 'string'
            && concert.venue.trim() !== '' && (concert.endDate === undefined || isIsoDate(concert.endDate));
    }

    function buildMusicEvents(upcomingConcerts) {
        return upcomingConcerts.map((concert) => {
            const event = {
                '@context': 'https://schema.org',
                '@type': 'MusicEvent',
                name: `Rosacanine en concert - ${concert.venue}`,
                startDate: concert.date,
                eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
                location: { '@type': 'Place', name: concert.venue },
                performer: { '@type': 'MusicGroup', name: 'Rosacanine' }
            };
            if (concert.endDate) event.endDate = concert.endDate;
            if (concert.city) event.location.address = concert.city;
            return event;
        });
    }

    if (typeof module !== 'undefined') {
        module.exports = { formatDateRange, splitConcerts, splitRecentPast, isValidConcert, buildMusicEvents };
    }
    if (typeof document === 'undefined') return;

    // ─── Page ───

    function createSeparator() {
        const separator = document.createElement('img');
        separator.className = 'sep-icon';
        separator.src = 'images/logo/icons/tiret2.svg';
        separator.alt = '';
        separator.setAttribute('aria-hidden', 'true');
        return separator;
    }

    function createRow(concert) {
        const time = document.createElement('time');
        time.setAttribute('datetime', concert.date);
        time.textContent = formatDateRange(concert);

        const venue = document.createElement('span');
        venue.className = 'lieu';
        venue.textContent = concert.venue;

        const city = document.createElement('span');
        city.className = 'ville';
        city.textContent = concert.city || '';

        const row = document.createElement('div');
        row.className = 'concert';
        row.append(time, createSeparator(), venue, createSeparator(), city);
        return row;
    }

    function renderConcerts(containerId, concerts, emptyMessage) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.textContent = '';

        if (concerts.length === 0) {
            if (!emptyMessage) return;
            const message = document.createElement('p');
            message.className = 'concerts-empty';
            message.textContent = emptyMessage;
            container.appendChild(message);
            return;
        }
        concerts.forEach((concert) => container.appendChild(createRow(concert)));
    }

    function publishMusicEvents(upcomingConcerts) {
        if (upcomingConcerts.length === 0) return;
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.textContent = JSON.stringify(buildMusicEvents(upcomingConcerts));
        document.head.appendChild(script);
    }

    function loadConcerts(url) {
        return fetch(url).then((response) => {
            if (!response.ok) throw new Error(`${url} : HTTP ${response.status}`);
            return response.json();
        });
    }

    // L'archive est facultative : si elle manque, on affiche quand même la liste courante.
    const archive = loadConcerts('content/concerts-archive.json').catch((error) => {
        console.warn('Archive des concerts indisponible', error);
        return [];
    });

    Promise.all([loadConcerts('content/concerts.json'), archive])
        .then(([current, archived]) => {
            const concerts = current.concat(archived);
            const valid = concerts.filter((concert) => {
                const ok = isValidConcert(concert);
                if (!ok) console.warn('Concert ignoré, ligne invalide :', concert);
                return ok;
            });
            const today = startOfDay(new Date());
            const { upcoming, past } = splitConcerts(valid, today);
            const { recent, older } = splitRecentPast(past, today, RECENT_MONTHS, RECENT_MAX);
            renderConcerts('concerts-avenir', upcoming, 'Aucun concert annoncé pour le moment.');
            renderConcerts('concerts-recents', recent, '');
            renderConcerts('concerts-passes', older, '');
            // Trait de séparation : sous "à venir" s'il y a des concerts récents, sinon devant les anciens
            document.getElementById('concerts-recents-bloc').hidden = recent.length === 0;
            document.getElementById('concerts-separateur-anciens').hidden = recent.length > 0;
            document.getElementById('concerts-toggle').hidden = older.length === 0;
            publishMusicEvents(upcoming);
        })
        .catch((error) => {
            console.error('Concerts indisponibles', error);
            renderConcerts('concerts-avenir', [], 'Les dates de concert sont momentanément indisponibles.');
        });
})();
