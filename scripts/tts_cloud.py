# 이 클라우드 환경용: edge_tts 가 HTTPS 프록시를 거치게 한 뒤 저장소의 tts_batch.py 를 그대로 실행
import os, sys, runpy, types
import certifi
certifi.where = lambda: '/root/.ccr/ca-bundle.crt'   # 프록시 인증서 포함 묶음
sys.modules['truststore'] = types.SimpleNamespace(inject_into_ssl=lambda: None)   # Windows 인증서 대신
import edge_tts
_C = edge_tts.Communicate
class C(_C):
    def __init__(self, *a, **k):
        k.setdefault('proxy', os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy'))
        super().__init__(*a, **k)
edge_tts.Communicate = C
script = sys.argv[1]; sys.argv = sys.argv[1:]
runpy.run_path(script, run_name='__main__')
