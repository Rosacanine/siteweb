"""Déplace les concerts passés de content/concerts.json vers content/concerts-archive.json.

Usage :  python3 scripts/archive_concerts.py [--avant AAAA-MM-JJ] [--simuler]

Sans option, un concert est archivé quand son dernier jour (endDate, sinon date) est avant aujourd'hui.
  --avant AAAA-MM-JJ   archive les concerts finis avant cette date (par exemple --avant 2027-01-01 en début d'année)
  --simuler            affiche ce qui serait déplacé, sans toucher aux fichiers

Après le déplacement, content/concerts.json est trié du plus proche au plus lointain (les nouveaux concerts
se retrouvent à leur place) et content/concerts-archive.json du plus récent au plus ancien.
Aucune dépendance à installer. Lancer ensuite : node --test test/
"""
import argparse
import json
from datetime import date
from pathlib import Path

CONTENT = Path(__file__).resolve().parent.parent / 'content'
CURRENT_FILE = CONTENT / 'concerts.json'
ARCHIVE_FILE = CONTENT / 'concerts-archive.json'


def last_day(concert):
    return concert.get('endDate') or concert['date']


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, concerts):
    path.write_text(json.dumps(concerts, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description="Archive les concerts passés")
    parser.add_argument('--avant', default=date.today().isoformat(), help='date limite AAAA-MM-JJ (défaut : aujourd\'hui)')
    parser.add_argument('--simuler', action='store_true', help='ne modifie aucun fichier')
    options = parser.parse_args()
    date.fromisoformat(options.avant)  # arrête le script si la date est mal écrite

    current = read(CURRENT_FILE)
    archive = read(ARCHIVE_FILE)
    to_archive = [concert for concert in current if last_day(concert) < options.avant]
    to_keep = [concert for concert in current if last_day(concert) >= options.avant]

    print(f"{len(to_archive)} concert(s) déplacé(s) vers l'archive, {len(to_keep)} gardé(s) dans la liste courante.")
    for concert in sorted(to_archive, key=lambda item: item['date']):
        print(f"  {concert['date']}  {concert['venue']}")
    if options.simuler:
        print('Simulation : rien n\'a été modifié.')
        return

    # Tri stable : à date égale, l'ordre d'origine est conservé
    write(CURRENT_FILE, sorted(to_keep, key=lambda item: item['date']))
    write(ARCHIVE_FILE, sorted(to_archive + archive, key=lambda item: item['date'], reverse=True))
    print('Fichiers mis à jour. Vérifier avec : node --test test/')


main()
