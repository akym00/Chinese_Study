#!/usr/bin/env python3
"""zh-list.csv 의 한자를 음성 합성(TTS)으로 mp3 로 만든다. 파일 이름은 목록의 '파일명(id)'(예: w001.mp3)과 같다.

사용법 (본인 PC 에서, 인터넷 연결 필요)
  1) Python 3 설치 후:   pip install edge-tts
  2) python make-tts.py zh-list-w1-4.csv out                  ← out 폴더에 mp3 생성 (기본: 무료 Edge 음성)
     python make-tts.py zh-list-w1-4.csv out --types 단어      ← 단어만
     python make-tts.py zh-list-w1-4.csv out --voice zh-CN-YunxiNeural --rate -10%   ← 남성 음성, 10% 느리게
     python make-tts.py zh-list-w1-4.csv out --engine azure --key <키> --region koreacentral   ← Azure Speech(공식 서비스)
  3) out 폴더의 mp3 를 GitHub audio/zh/ 에 올리면 끝.
이미 만들어진 파일은 건너뛰므로 중간에 끊겨도 다시 실행하면 이어서 한다. 목소리를 바꾸려면 out 폴더를 지우고 다시."""
import argparse, asyncio, csv, os, sys, urllib.request

ap = argparse.ArgumentParser()
ap.add_argument('csv'); ap.add_argument('out')
ap.add_argument('--engine', choices=['edge', 'azure'], default='edge')
ap.add_argument('--voice', default='zh-CN-XiaoxiaoNeural')
ap.add_argument('--rate', default='-5%')           # 단어는 또렷하게 약간 느리게
ap.add_argument('--types', default='', help='예: 단어  또는  단어,문장')
ap.add_argument('--key', default=os.environ.get('AZURE_SPEECH_KEY', ''))
ap.add_argument('--region', default=os.environ.get('AZURE_SPEECH_REGION', 'koreacentral'))
a = ap.parse_args()
want = {t for t in a.types.split(',') if t}
rows = [r for r in csv.reader(open(a.csv, encoding='utf-8-sig'))][1:]
rows = [r for r in rows if not want or r[2] in want]
os.makedirs(a.out, exist_ok=True)

def clean(t):   # 한자 아닌 장식 기호 제거
    return t.replace('…', '，').replace('~', '').strip()

async def edge(text, path):
    import edge_tts
    await edge_tts.Communicate(text, a.voice, rate=a.rate).save(path)

def azure(text, path):
    ssml = f'<speak version="1.0" xml:lang="zh-CN"><voice name="{a.voice}"><prosody rate="{a.rate}">{text}</prosody></voice></speak>'
    req = urllib.request.Request(f'https://{a.region}.tts.speech.microsoft.com/cognitiveservices/v1', data=ssml.encode('utf8'), headers={
        'Ocp-Apim-Subscription-Key': a.key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3', 'User-Agent': 'zh-study'})
    open(path, 'wb').write(urllib.request.urlopen(req, timeout=30).read())

async def main():
    done = fail = 0
    for r in rows:
        fn, zh = r[0], clean(r[3]); path = os.path.join(a.out, fn)
        if os.path.exists(path) and os.path.getsize(path) > 500: continue
        try:
            if a.engine == 'edge': await edge(zh, path)
            else: azure(zh, path)
            done += 1; print('OK ', fn, zh)
        except Exception as e:
            fail += 1; print('실패', fn, zh, e)
    print(f'완료 {done}개, 실패 {fail}개 → {a.out}')
if a.engine == 'azure' and not a.key: sys.exit('--key 가 필요합니다')
asyncio.run(main())
