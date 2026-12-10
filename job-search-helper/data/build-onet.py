#!/usr/bin/env python3
"""Builds data/onet.json for the job search helper from the O*NET database files.

How to run (from this folder), after downloading these five Excel files from
https://www.onetcenter.org/database.html into one folder:
  Occupation Data.xlsx, Related Occupations.xlsx, Sample of Reported Titles.xlsx,
  Job Zones.xlsx, Job Zone Reference.xlsx

    python3 -I build-onet.py <folder with the Excel files> <database version, like 31.0>

What it keeps:
  - every occupation that has related occupations (its title, description, Job Zone)
  - for each one, its 20 related occupations in O*NET's own order
  - the job titles people reported for each occupation (for the search box)
  - the Job Zone names and their education lines, word for word
Nothing is reworded. Columns that the app doesn't use are left out.
The files are only read as text (no macros run).
"""
import html, json, re, sys, zipfile
from pathlib import Path


def rows(path):
    """Reads the first sheet of an .xlsx file into a list of rows of text."""
    z = zipfile.ZipFile(path)
    shared = []
    if 'xl/sharedStrings.xml' in z.namelist():
        x = z.read('xl/sharedStrings.xml').decode('utf-8')
        for si in re.findall(r'<si>(.*?)</si>', x, re.S):
            shared.append(html.unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>', si, re.S))))
    sheet = sorted(n for n in z.namelist() if n.startswith('xl/worksheets/sheet'))[0]
    x = z.read(sheet).decode('utf-8')
    out = []
    for row in re.findall(r'<row[^>]*>(.*?)</row>', x, re.S):
        r = []
        for attrs, inner in re.findall(r'<c([^>]*?)(?:/>|>(.*?)</c>)', row, re.S):
            v = re.search(r'<v>(.*?)</v>', inner or '', re.S)
            t = re.search(r'<t[^>]*>(.*?)</t>', inner or '', re.S)
            if 't="s"' in attrs and v:
                r.append(shared[int(v.group(1))])
            elif t:
                r.append(html.unescape(t.group(1)))
            else:
                r.append(html.unescape(v.group(1)) if v else '')
        out.append(r)
    return out


def main():
    folder, version = Path(sys.argv[1]), sys.argv[2]
    occ = rows(folder / 'Occupation Data.xlsx')[1:]
    rel = rows(folder / 'Related Occupations.xlsx')[1:]
    rep = rows(folder / 'Sample of Reported Titles.xlsx')[1:]
    zones = rows(folder / 'Job Zones.xlsx')[1:]
    zone_ref = rows(folder / 'Job Zone Reference.xlsx')[1:]

    # Related occupations, in O*NET's order (the "Index" column, 1 to 20)
    related = {}
    for code, _title, rcode, _rtitle, _tier, index in rel:
        related.setdefault(code, []).append((int(index), rcode))
    keep = set(related)
    for pairs in related.values():
        keep.update(c for _, c in pairs)

    zone_of = {r[0]: int(r[2]) for r in zones}
    occ = [o for o in occ if o[0] in keep]
    occ.sort(key=lambda o: o[1].lower())
    index_of = {o[0]: i for i, o in enumerate(occ)}

    data = {
        'version': version,
        # [code, title, description, Job Zone or 0]
        'occ': [[o[0], o[1], o[2], zone_of.get(o[0], 0)] for o in occ],
        # for each occupation above, the positions of its related occupations
        'rel': [[index_of[c] for _, c in sorted(related.get(o[0], []))] for o in occ],
        # [reported job title, position of its occupation, 1 if O*NET shows it in My Next Move]
        'titles': sorted(
            ([r[2], index_of[r[0]], 1 if r[3] == 'Y' else 0] for r in rep if r[0] in index_of),
            key=lambda t: (t[0].lower(), t[1])),
        # Job Zone number -> [name, education line], word for word
        'zones': {r[0]: [r[1], r[3]] for r in zone_ref},
    }
    out = Path(__file__).resolve().parent / 'onet.json'
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f"{out.name}: {len(data['occ'])} occupations, {len(data['titles'])} job titles, "
          f"{out.stat().st_size // 1024} KB")


if __name__ == '__main__':
    main()
