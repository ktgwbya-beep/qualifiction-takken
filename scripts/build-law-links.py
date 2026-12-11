#!/usr/bin/env python3
"""問題の出典（source.lawRefs）に出てくる法令の e-Gov ページと、条文へのリンク先（アンカー）を作る。

使い方: python3 scripts/build-law-links.py
- e-Gov 法令API（laws.e-gov.go.jp）から法令の XML を .cache/egov/ に取り寄せる（あれば使い回す）
- src/data/lawLinks.json を書き出す。画面の「詳しく調べる」はこのファイルを使う
- 法令名と e-Gov の法令ID の対応は下の LAWS に書く。新しい法令を問題で使ったら、ここに足して作り直す
"""
import json, os, re, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, '.cache', 'egov')
OUT = os.path.join(ROOT, 'src', 'data', 'lawLinks.json')
QDIR = os.path.join(ROOT, 'src', 'data', 'questions', 'takken')

# 問題の lawRefs での書き方 → e-Gov の法令ID
LAWS = {
    '民法': '129AC0000000089',
    '宅建業法': '327AC1000000176',
    '宅建業法施行令': '339CO0000000383',
    '宅建業法施行規則': '332M50004000012',
    '建築基準法': '325AC0000000201',
    '借地借家法': '403AC0000000090',
    '地方税法': '325AC0000000226',
    '都市計画法': '343AC0000000100',
    '都市計画法施行令': '344CO0000000158',
    '農地法': '327AC0000000229',
    '区分所有法': '337AC0000000069',
    '国土利用計画法': '349AC1000000092',
    '国土利用計画法施行令': '349CO0000000387',
    '不動産登記法': '416AC0000000123',
    '租税特別措置法': '332AC0000000026',
    '租税特別措置法施行令': '332CO0000000043',
    '住宅瑕疵担保履行法': '419AC0000000066',
    '土地区画整理法': '329AC0000000119',
    '登録免許税法': '342AC0000000035',
    '地価公示法': '344AC0000000049',
    '宅地造成及び特定盛土等規制法': '336AC0000000191',
    '宅地造成及び特定盛土等規制法施行令': '337CO0000000016',
    '印紙税法': '342AC0000000023',
    '住宅金融支援機構法': '417AC0000000082',
    '景品表示法': '337AC0000000134',
}
TITLES = {}  # e-Gov 上の正式な題名（XML から取る）

AB = {'Part': 'Pa', 'Chapter': 'Ch', 'Section': 'Se', 'Subsection': 'Ss', 'Division': 'Di', 'Article': 'At'}


def fetch(law_id):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, law_id + '.xml')
    if not os.path.exists(path) or os.path.getsize(path) < 1000:
        with urllib.request.urlopen(f'https://laws.e-gov.go.jp/api/1/lawdata/{law_id}', timeout=120) as r:
            open(path, 'wb').write(r.read())
    return path


def anchors_of(path):
    root = ET.parse(path).getroot()
    title = root.find('.//LawTitle')
    out = {}

    def walk(el, pre):
        for ch in el:
            if ch.tag in AB:
                cur = pre + [f"{AB[ch.tag]}_{ch.get('Num')}"]
                if ch.tag == 'Article':
                    out[ch.get('Num')] = 'Mp-' + '-'.join(cur)
                else:
                    walk(ch, cur)

    walk(root.find('.//MainProvision'), [])
    return (title.text if title is not None else ''), out


def main():
    names = sorted(LAWS, key=len, reverse=True)
    wanted = {n: set() for n in LAWS}
    for f in sorted(os.listdir(QDIR)):
        if f in ('topics.json', 'subjects.json') or not f.endswith('.json'):
            continue
        for q in json.load(open(os.path.join(QDIR, f), encoding='utf-8')):
            prev = None
            for ref in q['source']['lawRefs']:
                for part in ref.split('、'):
                    part = re.sub(r'（[^）]*）', '', part).strip()
                    law = next((n for n in names if part.startswith(n)), None)
                    if law is None and part.startswith('同法') and prev:
                        law = next((n for n in names if (prev + part[2:]).startswith(n) and n.startswith(prev)), None)
                    if law is None:
                        continue
                    base = re.sub(r'(施行令|施行規則)$', '', law)
                    prev = base
                    for m in re.finditer(r'(附則)?(\d+)条((?:の\d+)*)', part):
                        if not m.group(1):
                            wanted[law].add(m.group(2) + m.group(3).replace('の', '_'))
    laws = {}
    for name, law_id in LAWS.items():
        title, anchors = anchors_of(fetch(law_id))
        laws[name] = {
            'id': law_id,
            'title': title,
            'anchors': {k: anchors[k] for k in sorted(wanted[name]) if k in anchors},
        }
        missing = sorted(k for k in wanted[name] if k not in anchors)
        if missing:
            print(f'注意: {name} に見つからない条: {missing}', file=sys.stderr)
    data = {
        'note': 'scripts/build-law-links.py で作ったファイル。手で直さない。',
        'source': 'e-Gov 法令API（laws.e-gov.go.jp）',
        'generatedAt': date.today().isoformat(),
        'baseUrl': 'https://laws.e-gov.go.jp/law/',
        'laws': laws,
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'{OUT} を書きました（{sum(len(v["anchors"]) for v in laws.values())} 条）')


if __name__ == '__main__':
    main()
