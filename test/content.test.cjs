// Lancer : node --test test/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { splitParagraphs } = require('../js/bio.js');
const { extractVideoId } = require('../js/youtube.js');
const { formatDateRange, splitConcerts, splitRecentPast, isValidConcert, buildMusicEvents } = require('../js/concerts.js');

const root = path.join(__dirname, '..');
const concerts = ['content/concerts.json', 'content/concerts-archive.json']
    .flatMap((file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')));
const bio = JSON.parse(fs.readFileSync(path.join(root, 'content/bio.json'), 'utf8'));

test('chaque concert (liste courante et archive) est valide', () => {
    concerts.forEach((concert, index) => {
        assert.ok(isValidConcert(concert), `ligne ${index + 1} invalide : ${JSON.stringify(concert)}`);
        if (concert.endDate) assert.ok(concert.endDate >= concert.date, `ligne ${index + 1} : endDate avant date`);
    });
});

test('les dates existent vraiment dans le calendrier', () => {
    concerts.forEach((concert) => {
        [concert.date, concert.endDate].filter(Boolean).forEach((isoDate) => {
            const [year, month, day] = isoDate.split('-').map(Number);
            const date = new Date(year, month - 1, day);
            assert.strictEqual(date.getMonth(), month - 1, `${isoDate} n'existe pas`);
            assert.strictEqual(date.getDate(), day, `${isoDate} n'existe pas`);
        });
    });
});

test('formatage des dates', () => {
    assert.strictEqual(formatDateRange({ date: '2026-03-27' }), '27 Mars 2026');
    assert.strictEqual(formatDateRange({ date: '2024-06-01' }), '1 Juin 2024');
    assert.strictEqual(formatDateRange({ date: '2025-11-25', endDate: '2025-11-26' }), '25 au 26 Novembre 2025');
    assert.strictEqual(formatDateRange({ date: '2025-11-30', endDate: '2025-12-02' }), '30 Novembre au 2 Décembre 2025');
    assert.strictEqual(formatDateRange({ date: '2025-12-30', endDate: '2026-01-02' }), '30 Décembre 2025 au 2 Janvier 2026');
    assert.strictEqual(formatDateRange({ date: '2026-03-27', endDate: '2026-03-27' }), '27 Mars 2026');
});

test('à venir et passés se calculent avec la date du jour', () => {
    const list = [
        { date: '2026-12-12', venue: 'A' },
        { date: '2026-12-13', venue: 'B' },
        { date: '2026-12-20', venue: 'C' },
        { date: '2026-12-11', endDate: '2026-12-13', venue: 'Résidence' },
        { date: '2026-01-01', venue: 'D' }
    ];
    const { upcoming, past } = splitConcerts(list, new Date(2026, 11, 13));
    assert.deepStrictEqual(upcoming.map((c) => c.venue), ['Résidence', 'B', 'C']);
    assert.deepStrictEqual(past.map((c) => c.venue), ['A', 'D']);
});

test('à égalité de date, l\'ordre du fichier est conservé', () => {
    const list = [
        { date: '2024-04-26', venue: 'premier' },
        { date: '2024-04-26', venue: 'deuxième' },
        { date: '2024-04-26', venue: 'troisième' }
    ];
    const { past } = splitConcerts(list, new Date(2026, 0, 1));
    assert.deepStrictEqual(past.map((c) => c.venue), ['premier', 'deuxième', 'troisième']);
});

test('les concerts passés récents : 3 mois au plus, 5 au maximum, le reste est ancien', () => {
    const past = [
        { date: '2026-12-01', venue: 'récent' },
        { date: '2026-09-13', venue: 'pile 3 mois' },
        { date: '2026-09-12', venue: 'ancien' }
    ];
    const today = new Date(2026, 11, 13);
    const byMonths = splitRecentPast(past, today, 3, 5);
    assert.deepStrictEqual(byMonths.recent.map((c) => c.venue), ['récent', 'pile 3 mois']);
    assert.deepStrictEqual(byMonths.older.map((c) => c.venue), ['ancien']);

    const byCount = splitRecentPast(past, today, 3, 1);
    assert.deepStrictEqual(byCount.recent.map((c) => c.venue), ['récent']);
    assert.deepStrictEqual(byCount.older.map((c) => c.venue), ['pile 3 mois', 'ancien']);
});

test('les données structurées ne contiennent que les concerts à venir', () => {
    const events = buildMusicEvents([{ date: '2027-01-01', venue: 'Salle', city: 'Toulouse (31)' }]);
    assert.strictEqual(events[0]['@type'], 'MusicEvent');
    assert.strictEqual(events[0].startDate, '2027-01-01');
    assert.strictEqual(events[0].location.address, 'Toulouse (31)');
});

test('content/bio.json contient les deux blocs de texte', () => {
    ['short', 'more'].forEach((key) => {
        assert.strictEqual(typeof bio[key], 'string', `bloc "${key}" absent ou pas un texte`);
        assert.ok(splitParagraphs(bio[key]).length > 0, `bloc "${key}" vide`);
    });
});

test('un retour à la ligne fait un paragraphe, les lignes vides sont ignorées', () => {
    assert.deepStrictEqual(splitParagraphs('a\n\n  b  \n'), ['a', 'b']);
    assert.deepStrictEqual(splitParagraphs(''), []);
});

test('content/photos.json liste des photos qui existent', () => {
    const photos = JSON.parse(fs.readFileSync(path.join(root, 'content/photos.json'), 'utf8'));
    assert.ok(Array.isArray(photos) && photos.length > 0, 'liste de photos vide');
    photos.forEach((photo) => {
        assert.strictEqual(typeof photo.src, 'string', `photo sans "src" : ${JSON.stringify(photo)}`);
        assert.ok(fs.existsSync(path.join(root, photo.src)), `photo introuvable : ${photo.src}`);
        assert.ok(photo.alt === undefined || typeof photo.alt === 'string', `"alt" doit être un texte : ${photo.src}`);
    });
});

// ─── Lecteur : content/player.json ───
const { isValidAlbum, validAlbums, pickAlbum, formatTrackNumber, formatTime, downloadName } = require('../js/player.js');
const player = JSON.parse(fs.readFileSync(path.join(root, 'content/player.json'), 'utf8'));

test('chaque album du lecteur est valide', () => {
    assert.ok(player.albums.length > 0, 'aucun album');
    player.albums.forEach((album) => assert.ok(isValidAlbum(album), `album invalide : ${JSON.stringify(album).slice(0, 80)}`));
});

test('l\'album actif existe et les identifiants sont uniques', () => {
    const ids = player.albums.map((album) => album.id);
    assert.strictEqual(new Set(ids).size, ids.length, 'deux albums ont le même id');
    assert.ok(ids.includes(player.active), `"active" vaut "${player.active}", absent de la liste ${ids.join(', ')}`);
});

test('les pochettes et les morceaux existent dans le dépôt', () => {
    player.albums.forEach((album) => {
        assert.ok(fs.existsSync(path.join(root, album.cover)), `pochette introuvable : ${album.cover}`);
        album.tracks.forEach((track) => assert.ok(fs.existsSync(path.join(root, track.file)), `fichier introuvable : ${track.file}`));
    });
});

test('choix de l\'album et numérotation', () => {
    const albums = [
        { id: 'a', title: 'A', cover: 'a.png', tracks: [{ title: 't', file: 'a.mp3' }] },
        { id: 'b', title: 'B', cover: 'b.png', tracks: [{ title: 't', file: 'b.mp3' }] },
        { id: 'cassé', title: 'C' }
    ];
    assert.strictEqual(pickAlbum({ active: 'b', albums }).id, 'b');
    assert.strictEqual(pickAlbum({ active: 'inconnu', albums }).id, 'a');
    assert.strictEqual(pickAlbum({ active: 'cassé', albums }).id, 'a');
    assert.strictEqual(pickAlbum({ albums: [] }), null);
    assert.strictEqual(formatTrackNumber(0), '01');
    assert.strictEqual(formatTrackNumber(11), '12');
});

test('affichage du temps de lecture', () => {
    assert.strictEqual(formatTime(0), '0:00');
    assert.strictEqual(formatTime(188.8), '3:08');
    assert.strictEqual(formatTime(59.99), '0:59');
    assert.strictEqual(formatTime(600), '10:00');
    assert.strictEqual(formatTime(NaN), '0:00');
    assert.strictEqual(formatTime(Infinity), '0:00');
});

test('nom du fichier téléchargé', () => {
    assert.strictEqual(downloadName('Réponds-moi'), 'Rosacanine - Réponds-moi.mp3');
    assert.strictEqual(downloadName('A/B: "test"?'), 'Rosacanine - AB test.mp3');
});

test('les images affichées par le site sont légères (les originaux vont dans images/hd/)', () => {
    const maxKilobytes = 400;
    const walk = (folder) => fs.readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((entry) => {
        const relative = path.join(folder, entry.name);
        if (entry.isDirectory()) return entry.name === 'hd' ? [] : walk(relative);
        return /\.(png|jpe?g|webp)$/i.test(entry.name) ? [relative] : [];
    });
    walk('images').forEach((image) => {
        const kilobytes = fs.statSync(path.join(root, image)).size / 1024;
        assert.ok(kilobytes <= maxKilobytes, `${image} pèse ${Math.round(kilobytes)} Ko (maximum ${maxKilobytes} Ko) : voir scripts/convert_image.py`);
    });
});

// ─── Typographie : tiret simple uniquement ───
test('aucun tiret long (cadratin ou demi-cadratin) dans le site', () => {
    const folders = ['.', 'js', 'style', 'content', 'docs', 'test', 'scripts'];
    const extensions = ['.html', '.js', '.css', '.json', '.md', '.xml', '.cjs', '.py'];
    folders.forEach((folder) => {
        fs.readdirSync(path.join(root, folder), { withFileTypes: true })
            .filter((entry) => entry.isFile() && extensions.includes(path.extname(entry.name)))
            .forEach((entry) => {
                const relative = path.join(folder, entry.name);
                if (relative === path.join('test', 'content.test.cjs')) return;
                const lines = fs.readFileSync(path.join(root, relative), 'utf8').split('\n');
                lines.forEach((line, index) => {
                    assert.ok(!/[–—]/.test(line), `${relative}:${index + 1} contient un tiret long`);
                });
            });
    });
});

test('les anciennes adresses /epk et /musique renvoient vers une ancre qui existe sur l\'accueil', () => {
    const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    ['epk', 'musique'].forEach((page) => {
        const redirect = fs.readFileSync(path.join(root, `${page}.html`), 'utf8');
        const anchor = redirect.match(/url=\.\/#([\w-]+)"/)[1];
        assert.ok(home.includes(`id="${anchor}"`), `${page}.html renvoie vers #${anchor}, absent de index.html`);
    });
});

test("index.html ne pointe vers aucun fichier local manquant", () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const links = [...html.matchAll(/(?:src|href|srcset)="([^"#:]+)"/g)].map((match) => match[1]);
    assert.ok(links.length > 0);
    links.forEach((link) => assert.ok(fs.existsSync(path.join(root, link)), `fichier introuvable : ${link}`));
});

test('validAlbums garde les albums valides, dans l\'ordre du fichier', () => {
    const valid = (id) => ({ id, title: id, cover: 'c.webp', tracks: [{ title: 't', file: 't.mp3' }] });
    const albums = [valid('a'), { id: 'cassé' }, valid('b')];
    assert.deepStrictEqual(validAlbums({ albums }).map((album) => album.id), ['a', 'b']);
    assert.deepStrictEqual(validAlbums({}), []);
    assert.deepStrictEqual(validAlbums(null), []);
});

// ─── Vidéos : content/videos.json ───
test('extractVideoId reconnaît les formats de liens YouTube', () => {
    const id = 'xeBsfkXbw5A';
    [
        `https://www.youtube.com/watch?v=${id}`,
        `https://www.youtube.com/watch?v=${id}&t=42s`,
        `https://youtube.com/watch?feature=share&v=${id}`,
        `https://m.youtube.com/watch?v=${id}`,
        `https://music.youtube.com/watch?v=${id}`,
        `https://youtu.be/${id}`,
        `https://youtu.be/${id}?si=abcdef`,
        `https://www.youtube.com/shorts/${id}`,
        `https://www.youtube.com/embed/${id}`,
        `https://www.youtube-nocookie.com/embed/${id}`,
        `https://www.youtube.com/live/${id}`,
        `  ${id}  `
    ].forEach((link) => assert.strictEqual(extractVideoId(link), id, link));
});

test('extractVideoId refuse ce qui n\'est pas un lien de vidéo YouTube', () => {
    ['', 'bonjour', 'https://example.com/watch?v=xeBsfkXbw5A', 'https://www.youtube.com/@rosacanineofficiel',
        'https://www.youtube.com/watch?v=court', 'https://youtu.be/', null, undefined, 42
    ].forEach((link) => assert.strictEqual(extractVideoId(link), null, String(link)));
});

test('content/videos.json : chaque lien est reconnu et chaque vignette existe', () => {
    const videos = JSON.parse(fs.readFileSync(path.join(root, 'content/videos.json'), 'utf8'));
    assert.ok(Array.isArray(videos), 'videos.json doit être une liste');
    videos.forEach((video) => {
        assert.ok(extractVideoId(video.url), `lien YouTube non reconnu : ${JSON.stringify(video)}`);
        if (video.thumbnail) assert.ok(fs.existsSync(path.join(root, video.thumbnail)), `vignette introuvable : ${video.thumbnail}`);
    });
});
