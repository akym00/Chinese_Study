#!/usr/bin/env python3
"""녹음한 mp3 폴더에서 manifest.json 을 만든다.  사용법:  python3 make-audio-manifest.py <mp3 폴더> [출력 manifest.json]
mp3 파일 이름은 zh-list.csv 의 '파일명(id)' (예: w001.mp3) 과 같아야 한다. 있는 파일만 manifest 에 들어가고, 없는 단어는 앱이 기계 음성으로 읽는다."""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
ids = json.load(open(os.path.join(here, 'zh-ids.json'), encoding='utf8'))   # 한자 -> id
folder = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(folder, 'manifest.json')
have = {f[:-4] for f in os.listdir(folder) if f.lower().endswith('.mp3')}
m = {zh: i + '.mp3' for zh, i in ids.items() if i in have}
json.dump(m, open(out, 'w', encoding='utf8'), ensure_ascii=False)
print(f'mp3 {len(have)}개 중 {len(m)}개를 manifest 에 등록 -> {out}')
extra = have - set(ids.values())
if extra: print('목록에 없는 파일 이름:', sorted(extra)[:10])
