#!/usr/bin/env python3
"""data/week-*.json 에서 음성 목록(zh-list.csv)과 zh-ids.json/zh-ids.js 를 만든다. 이미 있는 항목의 id 는 그대로 두고 새 주차 것만 이어서 번호를 붙인다."""
import csv, json, os
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
old = {r[3]: r[0][:-4] for r in list(csv.reader(open(os.path.join(here, 'zh-list.csv'), encoding='utf-8-sig')))[1:]}
cnt = {}
for i in old.values(): cnt[i[0]] = max(cnt.get(i[0], 0), int(i[1:]))
rows, ids = [], dict(old)
def add(week, kind, pre, zh, py, ko):
    zh = zh.strip()
    if not zh or zh in ids: return
    cnt[pre] = cnt.get(pre, 0) + 1; ids[zh] = f'{pre}{cnt[pre]:03d}'
    rows.append([ids[zh] + '.mp3', week, kind, zh, py, ko])
for w in range(13, 37):
    d = json.load(open(os.path.join(root, 'data', f'week-{w:03d}.json'), encoding='utf-8'))
    for v in d.get('vocab', []): add(w, '단어', 'w', v['zh'], v['py'], v['ko'])
    for v in d.get('sentences', []): add(w, '문장', 's', v['zh'], v['py'], v['ko'])
    for g in d.get('grammar', []):
        for e in g.get('examples', []): add(w, '문법예문', 'g', e['zh'], e['py'], e['ko'])
    for v in d.get('dialogue', []): add(w, '회화', 'd', v['zh'], v['py'], v['ko'])
    for g in d.get('corner', {}).get('groups', []):
        for e in g.get('items', []): add(w, '코너', 'c', e['zh'], e['py'], e['ko'])
head = ['파일명(id)', '주차', '구분', '한자', '병음', '뜻']
allrows = list(csv.reader(open(os.path.join(here, 'zh-list.csv'), encoding='utf-8-sig')))[1:] + rows
for name, rs in (('zh-list.csv', allrows), ('zh-list-w13-36.csv', rows)):
    with open(os.path.join(here, name), 'w', encoding='utf-8-sig', newline='') as f:
        c = csv.writer(f); c.writerow(head); c.writerows(rs)
json.dump(ids, open(os.path.join(here, 'zh-ids.json'), 'w', encoding='utf-8'), ensure_ascii=False)
open(os.path.join(root, 'zh-ids.js'), 'w', encoding='utf-8').write('/* 한자/문장 -> 녹음 파일 id (audio/zh/<id>.mp3). audio/zh-list.csv 와 같은 내용 */\nconst ZH_IDS = ' + json.dumps(ids, ensure_ascii=False) + ';\n')
from collections import Counter
print('신규', len(rows), Counter(r[2] for r in rows), '전체', len(allrows))
