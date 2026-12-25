#!/usr/bin/env python3
"""HSK 모의문제 듣기(listen)·대화(dialog) 음원 만들기 → audio/zh/h/<문제 id>.mp3 (2026-12-26)
- 앱(stepHsk)은 이 파일을 먼저 틀고, 없으면 예전처럼 ZH_IDS 음원 → 기기 음성으로 읽는다.
- 듣기 = Xiaoxiao. 대화 = 줄마다 A 는 Xiaoxiao, B 는 Yunxi(남성), 줄 사이 0.5초 쉼(ffmpeg 필요).
- 없는 파일만 만든다. 문제 문장을 고쳤으면 그 파일을 지우고 다시 돌린다.
- 클라우드 세션: python3 scripts/tts_cloud.py scripts/tts_hsk.py   /  Windows: python -X utf8 scripts/tts_hsk.py"""
import asyncio, json, os, re, subprocess, sys, tempfile
import edge_tts
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, 'audio', 'zh', 'h')
VA, VB = 'zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural'

def questions():
    for f in ('hsk1.json', 'hsk2-3.json'):
        j = json.load(open(os.path.join(REPO, 'questions', f), encoding='utf-8'))
        for q in (j if isinstance(j, list) else (j.get('questions') or j.get('items'))):
            if q.get('type') in ('listen', 'dialog') and q.get('zh'): yield q

async def tts(text, voice, path):
    for k in range(4):
        try:
            await edge_tts.Communicate(text, voice).save(path)
            if os.path.getsize(path) > 1500: return
        except Exception as e:
            print('  다시 시도', k + 1, e)
        await asyncio.sleep(2 + k * 3)
    raise RuntimeError('음성 생성 실패: ' + text)

async def one(q):
    out = os.path.join(OUT, q['id'] + '.mp3')
    if os.path.exists(out): return 0
    with tempfile.TemporaryDirectory() as td:
        parts = []
        for n, ln in enumerate([l for l in q['zh'].split('\n') if l.strip()]):
            m = re.match(r'^([A-Za-z])[：:]\s*(.*)$', ln.strip())
            sp, text = (m.group(1).upper(), m.group(2)) if m else ('A', ln.strip())
            p = os.path.join(td, f'{n}.mp3'); await tts(text, VB if sp == 'B' else VA, p); parts.append(p)
        if len(parts) == 1:
            os.replace(parts[0], out + '.part')
        else:
            args, flt = [], ''
            for k, p in enumerate(parts): args += ['-i', p]
            args += ['-f', 'lavfi', '-t', '0.5', '-i', 'anullsrc=r=24000:cl=mono']
            sil = len(parts)
            seq = ''.join(f'[{k}:a]' + (f'[{sil}:a]' if k < len(parts) - 1 else '') for k in range(len(parts)))
            n = len(parts) * 2 - 1
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *args, '-filter_complex', f'{seq}concat=n={n}:v=0:a=1[o]', '-map', '[o]', '-ac', '1', '-ar', '24000', '-b:a', '48k', '-f', 'mp3', out + '.part'], check=True)
        os.replace(out + '.part', out)
    print(q['id'], '저장'); return 1

async def main():
    os.makedirs(OUT, exist_ok=True)
    qs = list(questions()); n = 0
    for q in qs: n += await one(q)
    miss = [q['id'] for q in qs if not os.path.exists(os.path.join(OUT, q['id'] + '.mp3'))]
    print(f'문제 {len(qs)}개 중 새로 {n}개, 빠진 것 {len(miss)}개', miss[:5])

if __name__ == '__main__':
    asyncio.run(main())
