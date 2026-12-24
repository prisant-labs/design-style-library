"""Expected guide and distinct-picture totals from the checked-in catalog."""
import json
from pathlib import Path

catalog = Path(__file__).resolve().parents[1] / 'catalog'
guides = json.loads((catalog / 'guides.json').read_text('utf8'))
works = json.loads((catalog / 'objects.json').read_text('utf8'))
GUIDE_COUNT = len(guides)
PICTURE_COUNT = len({g['art'].get('work', g['key']) for g in guides}
                    | {w['key'] for w in works})
