"""Check publication safeguards on isolated copies, never on the catalog itself."""
from copy import deepcopy
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
import sys

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root/'tools'))
sys.dont_write_bytecode = True
import gallery_intake as intake


def reject(text, fn, *args):
    try:
        fn(*args)
    except ValueError as exc:
        assert text in str(exc), (text, str(exc))
    else:
        raise AssertionError(f'Expected rejection for {text}')


groups = {'art-deco': intake.read(root/'catalog/examples.json')['art-deco']}
studies = {'art-deco': intake.read(root/'catalog/example-details.json')['art-deco']}
with TemporaryDirectory() as directory:
    base = Path(directory)
    rel = Path('assets/examples/art-deco')
    shutil.copytree(root/rel, base/rel)
    args = (base, groups, studies)
    rows, works = intake.collect(*args)
    assert len(rows) == 5 and len(works) == 2
    assert rows['art-deco/anchor']['focus'] == [studies['art-deco']['details'][0]['box']]
    assert rows['art-deco/miss']['focus'] == [[0, 0, 100, 100]]
    assert all(w['source']['linkOnly'] for w in works.values())
    html = intake.sheet(rows, works)
    assert html.count('<img ') == 5 and 'src="https:' not in html
    assert html.count('<a href="https:') == 2
    saved = intake.register(rows, works, {}, date.today().isoformat())
    intake.check(rows, works, saved)

    for field, value, reason in [('credit', '', 'credit'), ('rights', 'Unknown', 'rights'),
                                 ('alt', '', 'alt')]:
        broken = deepcopy(groups)
        broken['art-deco']['examples'][0][field] = value
        reject(reason, intake.collect, base, broken, studies)
    broken = deepcopy(studies)
    del broken['art-deco']['evidence']
    reject('supporting evidence', intake.collect, base, groups, broken)
    for absent in (None, [], 'link'):
        broken['art-deco']['evidence'] = absent
        reject('supporting evidence', intake.collect, base, groups, broken)
    # A gallery can still stand on its own without a teaching record.
    assert not intake.collect(base, groups, {})[1]
    broken = deepcopy(studies)
    evidence = broken['art-deco']['evidence']
    evidence.append(dict(evidence[0], url=evidence[0]['url']+'#detail'))
    reject('Repeated reference', intake.collect, base, groups, broken)
    evidence.pop()
    evidence[0]['image'] = 'unexpected.webp'
    reject('Link-only', intake.collect, base, groups, broken)
    del evidence[0]['image']
    evidence[0]['url'] = 'file:private'
    reject('HTTPS', intake.collect, base, groups, broken)
    reject('Duplicate record', intake.unique, [('a', 1), ('a', 2)])

    broken = deepcopy(groups)
    broken['art-deco']['examples'][0]['caption'] = '<script>New description</script>'
    changed, _ = intake.collect(base, broken, studies)
    assert '<script>' not in intake.sheet(changed, works)
    reject('Inventory changed', intake.check, changed, works, saved)
    reject('Inventory changed', intake.check, rows, {}, saved)
    changed = deepcopy(rows)
    changed['art-deco/anchor']['sha256'] = '0'*64
    reject('Inventory changed', intake.check, changed, works, saved)
    changed = deepcopy(saved)
    changed['records']['art-deco/anchor']['checked'] = '9999-01-01'
    reject('Future review', intake.check, rows, works, changed)

    anchor = base/rel/'anchor.webp'
    shutil.copyfile(base/rel/'repair.webp', anchor)
    reject('repeats', intake.collect, *args)
    shutil.copyfile(root/'assets/covers/art-deco.webp', anchor)
    reject('thumbnail', intake.collect, *args)
    anchor.write_bytes(anchor.read_bytes()[:-1])
    reject('Invalid WebP container', intake.collect, *args)

print('Gallery intake rejects repeats, missing credit, unclear rights, unsafe links, invalid pictures and stale reviews.')
