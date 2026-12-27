import numpy as np, wave
SR=44100
def bell(f, dur, t_on, total, amp=1.0, partials=((1,1.0,1.0),(2.0,0.18,1.8),(3.0,0.06,2.6),(4.07,0.10,3.5)), decay=2.4, drop=0.0):
    t=np.arange(int(total*SR))/SR; x=np.zeros_like(t); m=t>=t_on; tt=t[m]-t_on
    env=(1-np.exp(-tt/0.004))*np.exp(-tt*decay/dur)          # 부드러운 시작(4ms) + 지수 감쇠
    fr=f*(1-drop*(1-np.exp(-tt/0.25)))
    ph=2*np.pi*np.cumsum(fr)/SR
    for k,a,dk in partials: x[m]+=a*np.sin(k*ph)*np.exp(-tt*dk*decay/dur*0.6)
    x[m]*=env*amp; return x
def reverb(x, d=(0.031,0.047,0.071,0.097), g=0.22):
    y=x.copy()
    for i,dd in enumerate(d):
        n=int(dd*SR); z=np.zeros_like(x); z[n:]=x[:-n]; y+=z*g*(0.8**i)
    return y
def save(name,x):
    x=x/np.max(np.abs(x))*0.8; x=np.int16(x*32767)
    with wave.open(name,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes())
T=1.6
ok=bell(783.99,0.9,0.00,T,0.9)+bell(1046.5,0.9,0.18,T,0.85)+bell(1318.5,1.2,0.36,T,0.9)   # 솔-도-미: 딩·동·댕(올라가며 밝게)
save('ok.wav',reverb(ok))
no=bell(329.63,0.55,0.0,0.9,1.0,partials=((1,1.0,1.0),(2.0,0.25,1.6),(2.76,0.08,2.4)),decay=2.6,drop=0.04)   # 미(낮게) 한 번: 땡 — 끝이 살짝 내려감
save('no.wav',reverb(no,g=0.15))
