#!/usr/bin/env python3
"""중국어 음원 소리 크기 맞추기 (2026-12-26): audio/zh/*/*.mp3 를 같은 체감 크기(-16 LUFS)로.
파일마다 크기가 -14 ~ -28 LUFS 로 달라 작은 파일(예: 比较 w296, B역 남성 음성)이 작게 들렸다.
방법: 통합 음량을 잰 뒤 그만큼 증폭하고, 봉우리가 -1.5 dBTP 를 넘지 않게 리미터. 이미 맞춘 파일(±0.7dB)은 건너뜀.
사용: python3 scripts/normalize_audio.py [파일 또는 폴더 ...]   (기본: audio/zh 전체, ffmpeg 필요)
새 음원을 만든 뒤에도 한 번 돌리면 된다."""
import concurrent.futures as cf, json, os, re, subprocess, sys, tempfile
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET, PEAK = -16.0, -1.5

def measure(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    j = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr).group(0))
    return float(j['input_i']), float(j['input_tp'])

def probe(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate,channels,bit_rate', '-of', 'json', p], capture_output=True, text=True)
    s = json.loads(r.stdout)['streams'][0]
    return int(s['sample_rate']), int(s['channels']), int(s.get('bit_rate') or 48000)

def one(p):
    try:
        i, tp = measure(p)
    except Exception as e:
        return p, 'skip', str(e)[:60]
    if i == float('-inf') or i < -60:   # 0.4초보다 짧은 한 글자 단어는 통합 음량을 못 잰다 → 평균 음량(+2dB ≈ LUFS)으로
        r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
        m = re.search(r'mean_volume: (-?[\d.]+) dB', r.stderr)
        if not m: return p, 'skip', 'silent'
        i = float(m.group(1)) + 2
    g = TARGET - i
    if abs(g) <= 0.7: return p, 'ok', f'{i:.1f}'
    sr, ch, br = probe(p)
    lim = 10 ** (PEAK / 20)
    af = f'volume={g:.2f}dB,alimiter=limit={lim:.4f}:attack=2:release=50:level=disabled'
    tmp = p + '.tmp.mp3'
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', p, '-af', af, '-ar', str(sr), '-ac', str(ch), '-b:a', str(max(48000, min(br, 128000))), tmp], check=True)
    os.replace(tmp, p)
    return p, 'fix', f'{i:.1f}→{TARGET:.0f} ({g:+.1f}dB)'

def files(args):
    roots = args or [os.path.join(REPO, 'audio', 'zh')]
    for r in roots:
        if os.path.isfile(r): yield r
        else:
            for d, _, fs in os.walk(r):
                for f in sorted(fs):
                    if f.endswith('.mp3'): yield os.path.join(d, f)

if __name__ == '__main__':
    fl = list(files(sys.argv[1:])); n = {'fix': 0, 'ok': 0, 'skip': 0}
    with cf.ThreadPoolExecutor(os.cpu_count() or 4) as ex:
        for p, st, msg in ex.map(one, fl):
            n[st] += 1
            if st == 'skip': print('건너뜀', os.path.relpath(p, REPO), msg)
    print(f'{len(fl)}개: 고침 {n["fix"]} · 그대로 {n["ok"]} · 건너뜀 {n["skip"]}')
