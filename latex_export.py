"""Local, repeatable export. Only generated files are replaced; chapters are never edited."""
from pathlib import Path
import argparse, hashlib, json, os, re, tempfile

CHAPTERS = {
    'inbox': 'Not yet assigned', 'introduction': 'Introduction',
    'related-work': 'Related Work', 'background': 'Theoretical Background',
    'concepts': 'Design and Implementation', 'method': 'Study Method',
    'results': 'Results', 'discussion': 'Discussion', 'conclusion': 'Conclusion',
}
ESC = {'\\': r'\textbackslash{}', '{': r'\{', '}': r'\}', '&': r'\&', '%': r'\%',
       '$': r'\$', '#': r'\#', '_': r'\_', '~': r'\textasciitilde{}', '^': r'\textasciicircum{}'}

def tex(value):
    return ''.join(ESC.get(c, c) for c in str(value or '')).replace('\x00', '')

def citekey(paper):
    pid = str(paper['id'])
    if not re.fullmatch(r'[A-Za-z0-9_-]+', pid):
        raise ValueError('Invalid paper identifier')
    return 'lib-' + pid

def annotation_key(p):
    return 'doi:' + p['doi'].strip().lower() if p.get('doi') else 'paper:' + str(p['id'])

def citation(p, h=None):
    h = h or {}
    page = h.get('printedPage', '').strip()
    locator = tex(page) if page else ('PDF p.~' + str(h['page']) if h.get('page') else '')
    return r'\autocite' + ('[' + locator + ']' if locator else '') + '{' + citekey(p) + '}'

def atomic(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', dir=path.parent, encoding='utf-8', delete=False) as f:
        f.write(content)
        name = f.name
    os.replace(name, path)

def export_library(root, state, target):
    root, target = Path(root), Path(target)
    data = json.loads((root / 'Recherche-Daten.json').read_text())
    mapping_path = root / 'Kapitelstruktur.json'
    chapter_mapping = json.loads(mapping_path.read_text()).get('assignments', {}) if mapping_path.exists() else {}
    papers = {str(p['id']): p for p in data['papers']}
    papers.update({str(p['id']): p for p in state.get('papers', [])})
    overrides_path = target / 'literature' / 'metadata-overrides.json'
    overrides = json.loads(overrides_path.read_text()) if overrides_path.exists() else {}
    bibliography, records, report = [], [], []
    grouped = {k: [] for k in CHAPTERS}
    for pid, original in papers.items():
        p = {**original, **overrides.get(citekey(original), {})}
        p['id'] = original['id']
        kind = p.get('kind', '')
        typ = 'article' if kind == 'Zeitschriftenartikel' else 'inproceedings' if 'Konferenz' in kind or 'Workshop' in kind else 'misc'
        authors = p.get('authorList') or [p.get('authors') or 'Unknown author']
        fields = {'title': '{' + tex(p['title']) + '}', 'author': ' and '.join(tex(a) for a in authors)}
        if p.get('year'): fields['year'] = str(p['year'])
        if p.get('venue'):
            fields['journaltitle' if typ == 'article' else 'booktitle' if typ == 'inproceedings' else 'howpublished'] = tex(p['venue'])
        for key in ['doi', 'url', 'volume', 'number', 'pages', 'publisher']:
            if p.get(key): fields[key] = tex(p[key])
        bibliography.append('@' + typ + '{' + citekey(p) + ',\n' + ',\n'.join('  ' + k + ' = {' + v + '}' for k, v in fields.items()) + '\n}\n')
        ann = state.get('annotations', {}).get(annotation_key(original), {})
        suggested = chapter_mapping.get(pid, {}).get('primary', 'inbox')
        paper_chapter = ann.get('chapter') or suggested
        if paper_chapter not in CHAPTERS: paper_chapter = 'inbox'
        evaluated = ann.get('reviewed', ann.get('status') == 'read')
        issues = []
        if not p.get('doi'): issues.append('DOI missing; check whether one exists')
        if not p.get('year'): issues.append('Year missing')
        if not p.get('pages') and typ in ['article', 'inproceedings']: issues.append('Page range or article number not recorded')
        report.append({'key': citekey(p), 'title': p['title'], 'issues': issues, 'evaluated': evaluated})
        items = [h for h in state.get('highlights', {}).get(pid, []) if not h.get('archived')]
        for h in items:
            if not h.get('comment', '').strip(): continue
            chapter = h.get('chapter') if h.get('chapter') in CHAPTERS else paper_chapter
            current_sha = state.get('documents', {}).get(pid, {}).get('sha256')
            old_version = bool(current_sha and current_sha != h.get('documentSha'))
            text = tex(h['comment'].strip()) + ' ' + citation(p, h)
            lines = [r'\subsection*{' + tex(p['title']) + '}',
                     r'\noindent\textit{' + ('Evaluated' if evaluated else 'Still to evaluate') + '; rating: ' + str(ann.get('rating') or '--') + r'/5.}\par',
                     '% Thought ID: ' + str(h['id']), '% Citation key: ' + citekey(p)]
            if not h.get('printedPage'): lines += ['% CHECK: locator is a PDF file page, not a verified printed page.']
            if old_version: lines += [r'\noindent\textbf{Source belongs to an earlier PDF version.}\par']
            lines += [text, '']
            grouped[chapter].append('\n'.join(lines))
            records.append({'paperId': pid, 'citekey': citekey(p), 'chapter': chapter, 'evaluated': evaluated,
                            'rating': ann.get('rating'), 'oldVersion': old_version, 'thought': h})
        for field,label in [('summary','My summary'),('usage','Planned use in the thesis')]:
            if ann.get(field,'').strip():
                grouped[paper_chapter].append(r'\subsection*{' + tex(p['title']) + ' -- '+label+'}\n' + tex(ann[field].strip()) + ' ' + citation(p) + '\n')
                records.append({'paperId':pid,'citekey':citekey(p),'chapter':paper_chapter,field:ann[field],'evaluated':evaluated})
        if ann.get('note', '').strip():
            grouped[paper_chapter].append(r'\subsection*{' + tex(p['title']) + ' -- general note}\n' + tex(ann['note'].strip()) + ' ' + citation(p) + '\n')
            records.append({'paperId': pid, 'citekey': citekey(p), 'chapter': paper_chapter, 'generalNote': ann['note'], 'evaluated': evaluated})
    atomic(target / 'literature/library.bib', '% GENERATED. Correct metadata in metadata-overrides.json; export again.\n\n' + '\n'.join(bibliography))
    inputs = []
    for slug, label in CHAPTERS.items():
        content = '% GENERATED. Copy chosen passages into chapters/; do not write here.\n'
        content += r'\section{' + label + '}\n' + ('\n'.join(grouped[slug]) or 'No thoughts assigned yet.\n')
        atomic(target / ('notes/generated/' + slug + '.tex'), content)
        inputs.append(r'\input{notes/generated/' + slug + '}')
    atomic(target / 'notes/generated/all.tex', '\n'.join(inputs) + '\n')
    atomic(target / 'notes/generated/provenance.json', json.dumps(records, ensure_ascii=False, indent=2))
    atomic(target / 'literature/metadata-review.json', json.dumps(report, ensure_ascii=False, indent=2))
    result = {'papers': len(papers), 'thoughts': len(records), 'evaluated': sum(x['evaluated'] for x in report),
              'path': str(target), 'missingPrintedPages': sum(bool(r.get('thought')) and not r['thought'].get('printedPage') for r in records)}
    atomic(target / 'notes/generated/export-info.json', json.dumps(result, ensure_ascii=False, indent=2))
    return result

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--library', type=Path, default=Path(__file__).resolve().parent)
    parser.add_argument('--state', type=Path)
    parser.add_argument('--target', type=Path)
    args = parser.parse_args()
    state_path = args.state or args.library / 'Meine Bibliothek/Notizen.json'
    print(json.dumps(export_library(args.library, json.loads(state_path.read_text()), args.target or args.library.parent / 'Masterarbeit LaTeX'), ensure_ascii=False))
