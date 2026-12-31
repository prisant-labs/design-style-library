"""Review gallery pictures and linked evidence without fetching any remote media."""
from __future__ import annotations

import argparse
from datetime import date
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
REGISTER = 'catalog/gallery-review.json'
OUT = '_local/verification/gallery-intake'
CREDITS = {'Forma contributors · Original graphic study',
           'Forma contributors · Original graphic interpretation',
           'Forma contributors · AI-generated interpretation'}
ROLES = ['anchor', 'variation', 'transfer', 'miss', 'repair']


def require(ok, why):
    if not ok:
        raise ValueError(why)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f'Duplicate record or field {key}')
        result[key] = value
    return result


def read(path):
    return json.loads(path.read_text('utf8'), object_pairs_hook=unique)


def digest(record):
    return sha256(json.dumps(record, sort_keys=True, ensure_ascii=False,
                             separators=(',', ':')).encode()).hexdigest()


def present(row, keys, key):
    for name in keys.split():
        require(isinstance(row.get(name), str) and row[name].strip(), f'{key} needs {name}')


def source_id(url):
    link = urlsplit(url)
    require(link.scheme == 'https' and link.hostname and not link.username and not link.password,
            'Evidence needs a public HTTPS link')
    # Page fragments, optional www and a trailing slash do not identify new works.
    return link.hostname.removeprefix('www.') + link.path.rstrip('/') + ('?' + link.query if link.query else '')


def webp(path):
    """Check the WebP container and size without a codec. Chromium tests decode the pixels."""
    raw = path.read_bytes()
    number = lambda pos, n: int.from_bytes(raw[pos:pos+n], 'little')
    require(raw[:4] == b'RIFF' and raw[8:12] == b'WEBP' and number(4, 4) == len(raw)-8,
            'Invalid WebP container')
    pos, frames = 12, []
    while pos < len(raw):
        name, size = raw[pos:pos+4], number(pos+4, 4)
        pos += 8
        require(pos+size <= len(raw) and name in (b'VP8 ', b'VP8L', b'VP8X', b'ALPH'),
                'Unexpected metadata, animation or truncated WebP')
        if name == b'VP8 ':
            require(size >= 10 and raw[pos+3:pos+6] == b'\x9d\x01\x2a', 'Bad VP8 header')
            frames.append((number(pos+6, 2) & 16383, number(pos+8, 2) & 16383))
        elif name == b'VP8L':
            require(size >= 5 and raw[pos] == 47, 'Bad lossless frame')
            bits = number(pos+1, 4)
            frames.append(((bits & 16383)+1, ((bits >> 14) & 16383)+1))
        pos += size+(size % 2)
    require(pos == len(raw) and len(frames) == 1, 'Require one still picture')
    w, h = frames[0]
    require(w >= 960 and w*2 == h*3, 'Expected a full-size 3:2 picture, not a thumbnail')
    return {'sha256': sha256(raw).hexdigest(), 'width': w, 'height': h, 'bytes': len(raw)}


def collect(root, groups, studies):
    """Keep one identity per picture, independent of notes, detail crops or links."""
    rows, files, works = {}, {}, {}
    require(set(studies) <= set(groups), 'Study missing gallery')
    for guide, group in groups.items():
        require(re.fullmatch('[a-z0-9-]+', guide), 'Bad guide key')
        present(group, 'credit rights rule', guide)
        require([record['key'] for record in group['examples']] == ROLES, f'{guide} needs five roles')
        study = studies.get(guide, {})
        for record in group['examples']:
            role = record['key']
            key = f'{guide}/{role}'
            present(record, 'alt title caption', key)
            credit = record.get('credit', group['credit'])
            rights = record.get('rights', group['rights'])
            require(credit in CREDITS, f'{key} needs a reviewed credit')
            require(isinstance(rights, str) and rights.startswith('MIT where rights exist. ') and
                    len(rights.split()) > 4 and not re.search(r'\b(unknown|unclear|pending|unverified)\b', rights, re.I),
                    f'{key} needs known rights or separate link-only evidence')
            asset = f'assets/examples/{key}.webp'
            info = webp(root/asset)
            fingerprint = info['sha256']
            require(fingerprint not in files, f'{key} repeats {files.get(fingerprint)}')
            files[fingerprint] = key
            regions = [d['box'] for d in study.get('details', []) if d['role'] == role]
            for x, y, w, h in regions:
                require(0 <= x < x+w <= 100 and 0 <= y < y+h <= 100, f'Invalid detail on {key}')
            rows[key] = dict(record, key=key, asset=asset, credit=credit, rights=rights,
                             rule=group['rule'], focus=regions or [[0, 0, 100, 100]],
                             alteration='Uncropped gallery image, encoded as WebP', **info)
        if guide in studies:
            require(isinstance(study.get('evidence'), list) and study['evidence'],
                    f'{guide} needs supporting evidence')
        for source in study.get('evidence', []):
            present(source, 'title creator date institution url rights observation relation', guide)
            require(source.get('linkOnly') is True and not any(f in source for f in ('image', 'asset', 'src')),
                    'Link-only evidence must not embed a reproduction')
            if source.get('termsUrl') is not None:
                source_id(source['termsUrl'])
            key = 'reference/' + source_id(source['url'])
            if key in works:
                require(guide not in works[key]['uses'], f'Repeated reference for {guide}')
                require(works[key]['source'] == {k: v for k, v in source.items() if k not in ('observation','relation')},
                        f'Conflicting descriptions for {key}')
            else:
                works[key] = {'source': {k: v for k, v in source.items() if k not in ('observation','relation')},
                              'uses': {}}
            works[key]['uses'][guide] = [source['observation'], source['relation']]
    return rows, works


def register(rows, works, previous, stamp=None):
    old = previous.get('records', {})
    records = {}
    for key, record in {**rows, **works}.items():
        signature = digest(record)
        if old.get(key, {}).get('signature') == signature:
            records[key] = old[key]
        else:
            records[key] = {'signature': signature, 'checked': stamp}
    return {'version': 1, 'records': records}


def check(rows, works, saved):
    expected = register(rows, works, saved)
    if expected != saved:
        a, b = expected['records'], saved.get('records', {})
        changed = sorted(k for k in set(a) | set(b) if a.get(k) != b.get(k))
        raise ValueError('Inventory changed. Review the sheet and update the register. ' + ', '.join(changed[:12]))
    for key, note in saved['records'].items():
        require(set(note) == {'checked','signature'} and isinstance(note['checked'], str),
                f'Incomplete review of {key}')
        require(date.fromisoformat(note['checked']) <= date.today(), f'Future review date on {key}')


def sheet(rows, works, names=None):
    names = names or {}
    guides = [key.split('/')[0] for key in rows if key.endswith('/anchor')]
    html = ['<!doctype html><html lang="en"><meta charset="utf-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1">',
            '<title>Gallery review · Design Style Library</title><style>body{margin:3vw;font:16px/1.45 system-ui;background:#f5f4ee;color:#182728}',
            'article{background:white;padding:1em}section{display:grid;gap:1em;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}',
            'img{width:100%;height:auto}small{display:block}nav{line-height:2}summary{cursor:pointer;font-weight:700}p{max-width:75ch}a{color:#234e69}</style><body>',
            '<h1>Gallery review</h1>',
            f'<p>{len(rows)} local pictures and {len(works)} separate source records. '
            'Check each image at full size. Review the caption, visible words, alternative text, credit and rights.</p>']
    html.append('<details id="contents" open><summary>Jump to a guide</summary><nav>')
    html.append(' · '.join(f'<a href="#guide-{k}">{escape(names.get(k, k))}</a>'
                            for k in sorted(guides, key=lambda k: names.get(k, k).casefold())))
    html.append(' · <a href="#links">Sources</a></nav></details>')
    for key, row in rows.items():
        if key.endswith('/anchor'):
            k = key.split('/')[0]
            html.append(f'<h2 id="guide-{k}">{escape(names.get(k, k))}</h2>'
                        f'<a href="#contents">All guides</a><p>{escape(row["rule"])}</p><section>')
        url = '../../../' + escape(row['asset'])
        html.append(f'<article><a href="{url}"><img src="{url}" loading="lazy" width="{row["width"]}" '
                    f'height="{row["height"]}" alt="{escape(row["alt"])}"></a>'
                    f'<small>{escape(key)}</small><h3>{escape(row["title"])}</h3>'
                    f'<p>{escape(row["caption"])}</p><p><b>Alt</b> · {escape(row["alt"])}</p>'
                    f'<small>{escape(row["credit"])}</small><small>{escape(row["rights"])}</small></article>')
        if key.endswith('/repair'):
            html.append('</section>')
    html.append('<h2 id="links">Link-only records</h2>')
    for value in works.values():
        s = value['source']
        html.append(f'<p><a href="{escape(s["url"])}">{escape(s["title"])}</a> · '
                    f'{escape(s["creator"])} · {escape(s["institution"])}<br>{escape(s["rights"])}</p>')
    return '\n'.join(html) + '</body></html>\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--preview', action='store_true', help='Write a local contact sheet and proposed register')
    parser.add_argument('--record', action='store_true', help='Record the last preview after reviewing it')
    args = parser.parse_args()
    require(not (args.preview and args.record), 'Preview and review separately')
    names = {g['key']: g['name'] for g in read(ROOT/'catalog/guides.json')}
    groups = read(ROOT/'catalog/examples.json')
    require(set(groups) <= names.keys(), 'Unknown guide')
    rows, works = collect(ROOT, groups, read(ROOT/'catalog/example-details.json'))
    path, out = ROOT/REGISTER, ROOT/OUT
    saved = read(path) if path.exists() else {}
    candidate = out/'candidate.json'
    if args.preview:
        out.mkdir(exist_ok=True, parents=True)
        proposal = register(rows, works, saved, date.today().isoformat())
        candidate.write_text(json.dumps(proposal, indent=2)+'\n', encoding='utf8')
        (out/'inventory.json').write_text(json.dumps({'pictures':rows,'references':works}, indent=2, ensure_ascii=False)+'\n', encoding='utf8')
        (out/'index.html').write_text(sheet(rows, works, names), encoding='utf8')
        print('Preview only. Review', OUT+'/index.html', 'and', OUT+'/inventory.json')
        return
    if args.record:
        proposal = read(candidate)
        check(rows, works, proposal)
        require(register(rows, works, saved, date.today().isoformat()) == proposal, 'Refresh the preview')
        path.write_text(json.dumps(proposal, indent=2)+'\n', encoding='utf8', newline='\n')
        saved = proposal
    check(rows, works, saved)
    print(len(rows), 'reviewed gallery pictures,', len(works), 'linked references')


if __name__ == '__main__':
    main()
