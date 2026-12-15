import os,sys,json,time,subprocess,threading,traceback,winreg,math,wave,struct,glob,ctypes
import faulthandler; faulthandler.dump_traceback_later(540,exit=True)
import numpy as np, psutil, requests, imageio_ffmpeg
from PIL import ImageGrab, Image, ImageDraw, ImageFont
from pywinauto import Desktop, keyboard, mouse
ctypes.windll.user32.SetProcessDPIAware(); ctypes.windll.user32.SetWindowPos.argtypes=[ctypes.c_void_p,ctypes.c_void_p]+[ctypes.c_int]*4+[ctypes.c_uint]
FF=imageio_ffmpeg.get_ffmpeg_exe(); OUT=os.path.abspath('out'); W=r'C:\Show'; os.makedirs(OUT,exist_ok=True); os.makedirs(W,exist_ok=True); NFO={}
AD=os.environ['APPDATA']; LAD=os.environ['LOCALAPPDATA']
def log(*a): print(*a,flush=True)
def shot(n,win=None,pad=0):
    b=None
    if win is not None:
        r=win.rectangle(); b=(max(0,r.left+8),max(0,r.top),r.right-8,r.bottom-8)
    im=ImageGrab.grab(b); im.save(f'{OUT}/{n}.png'); log('shot',n,im.size)
def jw(p,o):
    os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w',encoding='utf-8').write(json.dumps(o,ensure_ascii=False,indent=1))
REP={'audio':('AudioPlayer','AUDIOPLAYER-Setup-{v}.exe',1),'vh':('VIDEOHOST-PLAYER','VIDEOHOST-PLAYER-Setup-{v}.exe',1),'ps':('PlayerSlice','PLAYERSLICE-Setup.exe',1),'sc':('SHOWCALLER','SHOWCALLER-Setup-{v}.exe',1),'pdf':('PDFSHOW','PDFSHOW-Setup-{v}.exe',1),'ip':('IPscout','IPscout-Setup-{v}.exe',1),'bs':('BROADSport','BROADSport-Setup-{v}.exe',1),'kf':('KEYFILL-PLAY','KEYFILL-PLAY-Setup-{v}.exe',1),'yt':('YTdownloader','YTDownloader-Setup-{v}.exe',1),'ms':('MAPSIM-releases','MapSim-Setup.exe',0),'rp':('RenderPRO','RenderPRO-Setup.exe',0),'clock':('StudioCLOCK','StudioClock-Setup-{v}.exe',0),'loop':('loopgen','LOOPGEN-Setup-{v}.exe',0),'cap':('Capshow','CAPSHOW-Setup-{v}.exe',1)}
KEYS=[(h,r'Software\Microsoft\Windows\CurrentVersion\Uninstall'+x) for h in (winreg.HKEY_CURRENT_USER,winreg.HKEY_LOCAL_MACHINE) for x in ('',)]+[(winreg.HKEY_LOCAL_MACHINE,r'Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall')]
def installed():
    d={}
    for h,k in KEYS:
        try: r=winreg.OpenKey(h,k)
        except OSError: continue
        for i in range(winreg.QueryInfoKey(r)[0]):
            s=winreg.EnumKey(r,i); q=winreg.OpenKey(r,s); g=lambda n:(winreg.QueryValueEx(q,n)[0] if n in [winreg.EnumValue(q,j)[0] for j in range(winreg.QueryInfoKey(q)[1])] else '')
            loc=str(g('InstallLocation')).strip('"') or os.path.dirname(str(g('UninstallString')).strip('"').split('.exe')[0]); d[s]=(str(g('DisplayName')),loc)
    return d
def install(k):
    repo,f,inno=REP[k]; tag=requests.get(f'https://github.com/NunesDanielPT/{repo}/releases/latest',timeout=60).url.split('/')[-1]; fn=f.format(v=tag.lstrip('v')); p=f'{W}\\{k}.exe'
    r=requests.get(f'https://github.com/NunesDanielPT/{repo}/releases/download/{tag}/{fn}',timeout=600); open(p,'wb').write(r.content); before=set(installed())
    subprocess.run([p]+(['/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART'] if inno else ['/S']),timeout=400); time.sleep(3); now=installed(); new=[now[x] for x in now if x not in before]; log(k,tag,new)
    loc=new[0][1] if new else ''; size=sum(os.path.getsize(os.path.join(a,b)) for a,_,c in os.walk(loc) for b in c) if loc and os.path.isdir(loc) else 0
    for q in psutil.process_iter(['exe']):
        try:
            if loc and (q.info['exe'] or '').lower().startswith(loc.lower()): q.kill()
        except Exception: pass
    NFO[k]={'version':tag,'setup':len(r.content),'disk':size,'dir':loc}; return loc
def exe(loc,n): return next(iter(glob.glob(loc+'\\**\\'+n,recursive=True)),None)
def use(loc,k,label):
    P=[]
    for q in psutil.process_iter(['exe']):
        try:
            if (q.info['exe'] or '').lower().startswith(loc.lower()): P.append(q)
        except Exception: pass
    for q in P:
        try:q.cpu_percent()
        except Exception:pass
    time.sleep(3); m=c=0
    for q in P:
        try:m+=q.memory_info().rss;c+=q.cpu_percent()
        except Exception:pass
    NFO[k].setdefault('use',{})[label]={'ram_mb':round(m/1e6),'cpu_pct_of_one_core':round(c),'procs':len(P)}; log(k,label,NFO[k]['use'][label],'cores',psutil.cpu_count())
def killall(loc):
    for q in psutil.process_iter(['exe']):
        try:
            if (q.info['exe'] or '').lower().startswith(loc.lower()): q.kill()
        except Exception: pass
    time.sleep(1)
def win(rx,t=40,**k):
    w=Desktop(backend='uia').window(title_re=rx,found_index=0,**k); w.wait('visible',timeout=t); return w
def front(w,x=0,y=0,cx=1600,cy=940):
    h=w.handle; u=ctypes.windll.user32; u.ShowWindow(h,9); u.SetWindowPos(h,-1,x,y,cx,cy,0x40); u.SetWindowPos(h,-2,x,y,cx,cy,0x40)
    try: w.set_focus()
    except Exception as e: log('focus',e)
    time.sleep(1)
U=ctypes.windll.user32
def w32(sub,t=25):
    e=time.time()+t
    while time.time()<e:
        for q in Desktop(backend='win32').windows():
            if q.is_visible() and sub in q.window_text(): return q.handle
        time.sleep(.5)
    raise TimeoutError(sub)
def place(h,x,y,cx=0,cy=0,top=True): log('place',h); U.ShowWindowAsync(h,9); U.SetWindowPos(h,-1 if top else -2,x,y,cx,cy,0x4040|(0 if cx else 1)); U.SetForegroundWindow(h); time.sleep(.8)
def grab(h,n,client=False):
    from ctypes import wintypes as T
    r=T.RECT()
    if client:
        U.GetClientRect(h,ctypes.byref(r)); p=T.POINT(0,0); U.ClientToScreen(h,ctypes.byref(p)); b=(p.x,p.y,p.x+r.right,p.y+r.bottom)
    else: ctypes.windll.dwmapi.DwmGetWindowAttribute(h,9,ctypes.byref(r),16); b=(max(0,r.left),max(0,r.top),r.right,r.bottom)
    ImageGrab.grab(b).save(f'{OUT}/{n}.png'); log('grab',n,b)
def web(url,n,cx=390,cy=804):
    from playwright.sync_api import sync_playwright
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(channel='chrome'); g=b.new_context(viewport={'width':cx,'height':cy},device_scale_factor=2,locale='pt-PT',is_mobile=True,has_touch=True).new_page(); g.goto(url,wait_until='commit'); time.sleep(3); g.screenshot(path=f'{OUT}/{n}.png'); b.close(); log('web',n)
    except Exception as e: log('web falhou',n,str(e)[:300])
def wins():
    for w in Desktop(backend='win32').windows():
        if w.is_visible() and w.window_text(): log('   janela:',w.window_text()[:80],w.rectangle())

# ---------- conteúdos ----------
def track(name,bpm,secs,seed,amp):
    sr=44100; r=np.random.default_rng(seed); n=int(sr*secs); t=np.arange(n)/sr; x=np.zeros(n); b=60/bpm; k=np.arange(int(sr*.3))/sr; kick=np.sin(2*np.pi*(50*k+60*(1-np.exp(-k*30))/30))*np.exp(-k*11); s=np.arange(int(sr*.18))/sr; snare=r.normal(0,.5,len(s))*np.exp(-s*24); h=r.normal(0,.25,int(sr*.05))*np.exp(-np.arange(int(sr*.05))/sr*70)
    scale=[0,3,5,7,10]; i=0
    while i*b<secs-.4:
        e=min(1,.3+i/24) if i<24 else (.45 if (i//32)%4==2 else 1); p=int(i*b*sr)
        for a,o,g in ((kick,0,.95 if i%4 in(0,2) or e==1 else 0),(snare,0,.7 if i%4 in(1,3) else 0),(h,int(b*sr/2),.6)):
            q=p+o; m=min(len(a),n-q); 
            if m>0 and g: x[q:q+m]+=a[:m]*g*e
        f=110*2**(scale[(i*7+seed)%5]/12); m=min(int(sr*b*.9),n-p); tt=np.arange(m)/sr; x[p:p+m]+=(np.sign(np.sin(2*np.pi*f*tt))*.16+np.sin(2*np.pi*f*3*tt)*.1)*np.exp(-tt*3)*e; i+=1
    f=int(sr*2); x[-f:]*=np.linspace(1,0,f); x=np.tanh(x*1.3)*amp
    with wave.open(f'{W}\\{name}.wav','wb') as o: o.setparams((2,2,sr,0,'NONE','')); o.writeframes((np.repeat(x[:,None],2,1)*32000).astype('<i2').tobytes())
def video(name,src,secs,size='1920x1080'):
    subprocess.run([FF,'-y','-loglevel','error','-f','lavfi','-i',src.replace('SIZE',size),'-f','lavfi','-i',f'sine=f=220:d={secs},volume=0.25','-t',str(secs),'-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-g','25','-c:a','aac','-shortest',f'{W}\\{name}.mp4'],check=True)
def media():
    for a in [('Entrada do publico',124,150,1,.9),('Separador premios',128,24,2,.35),('Intervalo',110,140,3,.55),('Encerramento',126,130,4,.95),('Vinheta abertura',120,18,5,.7),('Aplausos',100,12,6,.5)]: track(*a)
    G='gradients=s=SIZE:r=25:n=4:speed=0.012:c0={}:c1={}:c2={}:c3={}'
    T=",drawtext=fontfile='C\\:/Windows/Fonts/segoeuib.ttf':text='{}':fontsize=150:fontcolor=white:x=(w-tw)/2:y=(h-th)/2"
    for n,c,txt,s in [('Abertura_4K',('0x1a0b4b','0xff2e63','0xff8a1f','0x2a1470'),'ENCONTRO 2026',60),('Video institucional',('0x003049','0x1ec8f0','0x0a7a5a','0x002030'),'QUEM SOMOS',95),('Separador',('0x3a0ca3','0xf72585','0x4361ee','0x7209b7'),'PREMIOS',12),('Agradecimentos',('0x0b1d3a','0xffc83a','0xb5179e','0x0b1d3a'),'OBRIGADO',45)]: video(n,G.format(*c)+T.format(txt),s)

def safe(k,f):
    try: f()
    except Exception: log('!!!',k); traceback.print_exc(); wins(); 
    try: shot('debug-'+k)
    except Exception: pass

# ---------- apps ----------
def simples(L):
    o=json.load(open(W+r'\Evento.audioplayer',encoding='utf-8')); o['Playlists'][0]['Stacks']=[]
    for t in o['Playlists'][0]['Tracks']: t['StackId']=None
    jw(W+r'\Simples.audioplayer',o); return L
def a_audio(simple=False):
    L=install('audio'); jw(LAD+r'\AudioPlayer\settings.json',{'Language':'pt','ShowTutorialOnStart':False,'CheckUpdates':False,'Normalize':True,'TargetLufs':-16.0,'AutoMix':True})
    tr=lambda n,g,sid=None,a='Demonstração',**k:{'Path':f'{W}\\{n}.wav','Title':k.pop('t',n),'Artist':a,'Genre':g,'StackId':sid,**k}
    pads=[('Abertura','Vinheta abertura',0,8,0),('Prémios','Separador premios',0,6,0),('Entrada orador','Vinheta abertura',8,15,0),('Aplausos','Aplausos',0,9,0),('Cama de fundo','Intervalo',26,44,1),('Subida','Entrada do publico',11,23,0),('Vencedor','Encerramento',30,42,0),('Suspense','Intervalo',60,80,1),('Batida','Entrada do publico',46,62,1),('Corte curto','Separador premios',8,11,2),('Fecho','Encerramento',110,128,0),('Pausa','Intervalo',90,112,1)]
    jw(W+r'\Evento.audioplayer',{'Version':1,'App':'AUDIOPLAYER','Normalize':True,'TargetLufs':-16.0,'AutoMix':True,'CrossfadeSeconds':8.0,'Playlists':[{'Name':'Encontro 2026','Stacks':[{'Id':'s1','Name':'Receção','Color':'#3DA5F4','Mode':1},{'Id':'s2','Name':'Cerimónia','Color':'#E74C3C','Mode':0}],'Tracks':[tr('Entrada do publico','House','s1',t='Entrada do público'),tr('Intervalo','Lounge','s1'),tr('Vinheta abertura','Vinheta','s2',t='Vinheta de abertura'),tr('Separador premios','Vinheta','s2',t='Separador de prémios'),tr('Aplausos','Efeito','s2'),tr('Encerramento','House','s2')]},{'Name':'Jantar','Stacks':[],'Tracks':[tr('Intervalo','Lounge')]}],
      'Jam':{'Exclusive':False,'Pads':[{'Index':i,'Name':n,'Path':f'{W}\\{f}.wav','Start':a,'End':b,'Mode':m,'GainDb':0,'FadeOut':.2,'Duration':{'Entrada do publico':150,'Separador premios':24,'Intervalo':140,'Encerramento':130,'Vinheta abertura':18,'Aplausos':12}[f]} for i,(n,f,a,b,m) in enumerate(pads)]}})
    if simple: return simples(L)
    subprocess.Popen([exe(L,'AudioPlayer.exe'),W+r'\Evento.audioplayer']); time.sleep(8); w=win('.*AUDIOPLAYER.*'); front(w); time.sleep(14)
    use(L,'audio','aberto'); 
    try: w.child_window(title_re='Entrada do p.*',found_index=0).click_input(double=True)
    except Exception as e: log(e); keyboard.send_keys('{SPACE}')
    time.sleep(9); shot('audio-main',w); front(w,0,0,1700,960); time.sleep(2); shot('audio-main2',w); use(L,'audio','a tocar')
    front(w); mouse.click(coords=(900,14))
    try: w.child_window(title_re='.*JAM.*',control_type='Button',found_index=0).click_input()
    except Exception as e: log('jam',e); mouse.click(coords=(w.rectangle().right-330,w.rectangle().top+52))
    time.sleep(4); j=w32('— JAM'); place(j,40,20,1560,960); wins()
    w2=Desktop(backend='uia').window(handle=j)
    def btn(x,y):  # fracoes da janela
        from ctypes import wintypes as T
        r=T.RECT(); ctypes.windll.dwmapi.DwmGetWindowAttribute(j,9,ctypes.byref(r),16); mouse.click(coords=(int(r.left+(r.right-r.left)*x),int(r.top+(r.bottom-r.top)*y)))
    grab(j,'jam-0'); btn(.295,.965); time.sleep(.2); btn(.165,.058); time.sleep(1.5); grab(j,'jam-1')
    for i,(x,y) in enumerate([(.2,.45),(.43,.45),(.2,.61),(.64,.77),(.64,.61)]): btn(x,y); time.sleep(.7 if i<4 else 1.2); grab(j,f'jam-{i+2}')
    btn(.97,.063); time.sleep(1); grab(j,'jam-7'); btn(.12,.063); time.sleep(1); btn(.08,.2); time.sleep(2); grab(j,'jam-8')
    web('http://127.0.0.1:9101/api/status','web-audio'); killall(L)
def a_audio2():
    L=a_audio(True); subprocess.Popen([exe(L,'AudioPlayer.exe'),W+r'\Simples.audioplayer']); time.sleep(16); w=win('.*AUDIOPLAYER.*'); front(w,0,0,1600,920)
    try: w.child_window(title_re='Entrada do p.*',found_index=0).click_input(double=True)
    except Exception as e: log(e)
    time.sleep(1); keyboard.send_keys('{SPACE}'); time.sleep(12); shot('audio-simple',w); keyboard.send_keys('{SPACE}'); time.sleep(5); shot('audio-simple2',w); killall(L)
def a_vh():
    L=install('vh'); K=r'Software\Daniel Nunes\VTHOST Studio'
    def reg(k,v):
        a,_,b=k.rpartition('/'); h=winreg.CreateKey(winreg.HKEY_CURRENT_USER,K+('\\'+a if a else '')); winreg.SetValueEx(h,b,0,winreg.REG_SZ,v)
    cue=lambda i,n,f,**k:{'id':f'C{i}','name':n,'path':f'{W}/{f}.mp4'.replace('\\','/'),'playCount':1,'normalize':True,**k}
    jw(W+r'\Evento.vthost',{'format':'vthost-project','version':2,'name':'Encontro 2026','width':1920,'height':1080,'cues':[cue(1,'Abertura_4K','Abertura_4K',fadeIn=1.0,color='#e0452b'),cue(2,'Vídeo institucional','Video institucional',crossfade=1.0,notes='Baixar a sala antes do GO'),cue(3,'Prémio revelação','Separador',block='B1'),cue(4,'Prémio carreira','Separador',block='B1'),cue(5,'Prémio público','Separador',block='B1'),cue(6,'Agradecimentos','Agradecimentos',fadeOut=2.0)],'blocks':[{'id':'B1','name':'Entrega de prémios','loop':True,'end':'pause','color':'#1ec8f0'}],
      'outputs':[{'id':'O1','name':'Programa','type':'window','enabled':True,'windowWidth':1280,'windowHeight':720},{'id':'O2','name':'DSM palco','type':'window','enabled':True,'windowWidth':1280,'windowHeight':720,'dsm':True,'dsmLabelLength':'DURAÇÃO','dsmLabelRemaining':'FALTA'}]})
    for k,v in {'language':'pt_PT','lastProject':'C:/Show/Evento.vthost','general/autoStartMigrated013':'true','general/autoStartEngine':'true','general/confirmQuit':'false','general/openLastProject':'true','engine/lockCursor':'false'}.items(): reg(k,v)
    subprocess.Popen([exe(L,'vthost-studio.exe')],cwd=L); time.sleep(22); wins(); w=win('VIDEOHOST PLAYER.*')
    use(L,'vh','aberto com motor'); front(w); mouse.click(coords=(700,8)); keyboard.send_keys('{SPACE}'); time.sleep(12); wins(); use(L,'vh','1080p a tocar em 2 saídas')
    D={n:w32(n) for n in ('DSM palco','VIDEOHOST - Programa')}; M=w32('VIDEOHOST PLAYER')
    for h in D.values(): U.SetWindowPos(h,-2,2500,40,0,0,0x4041)
    place(M,0,0,1800,1000); time.sleep(2); grab(M,'vh-main'); web('http://127.0.0.1:8088/','web-vh'); time.sleep(8); grab(M,'vh-main2')
    for n,(k,h) in enumerate(D.items()):
        for o in D.values(): U.SetWindowPos(o,-2,2500,40,0,0,0x4041)
        place(h,30,30); time.sleep(1); grab(h,f'vh-o{n}',True)
    for h in D.values(): U.SetWindowPos(h,-2,2500,40,0,0,0x4041)
    place(M,0,0,1800,1000); keyboard.send_keys('^{RIGHT}'); time.sleep(6); grab(M,'vh-main3')
    for n,(k,h) in enumerate(D.items()):
        for o in D.values(): U.SetWindowPos(o,-2,2500,40,0,0,0x4041)
        place(h,30,30); time.sleep(.6); grab(h,f'vh-p{n}',True)
    for n in ('vthost-engine.exe','vthost-watchdog.exe'): subprocess.run(['taskkill','/f','/im',n],capture_output=True)
    killall(L)
def a_ps():
    L=install('ps'); jw(LAD+r'\PLAYERSLICE\settings.json',{'language':'pt','checkUpdates':False,'webEnabled':True})
    g=lambda i,t,n,a,b,**k:{'id':i,'path':'gen:','name':n,'loop':0,'fit':0,'gen':{'type':t,'colorA':a,'colorB':b,'speed':1.0,'size':.5,'intensity':1.0,'complexity':.5,'beatSync':True,'beatDiv':1.0,'pulse':.5,'transparent':False}}
    src=open(W+r'\genpath.txt').read().strip() if os.path.exists(W+r'\genpath.txt') else 'gen:'
    LY=[('LATERAL E',[60,140,1000,1880]),('CENTRO',[1400,200,4880,1400]),('LATERAL D',[6620,140,1000,1880]),('RODAPÉ',[1400,1720,4880,340])]; V=[('Video institucional',0),('Abertura_4K',0),('Separador',0),('Agradecimentos',0)]
    lay=[]; cid=100
    for li,(n,r) in enumerate(LY):
        cl=[]
        for c in range(6): cl.append({'id':cid,'path':f'{W}\\{V[(c+li)%4][0]}.mp4','name':V[(c+li)%4][0],'loop':0,'fit':0}); cid+=1
        lay.append({'id':10+li,'name':n,'opacity':1.0,'useRegion':True,'region':r,'color':0,'clips':cl})
    sl=lambda i,n,inp,o,**k:{'id':i,'name':n,'enabled':True,'sourceLayer':0,'input':inp,'out':o,'rotation':0.0,**k}
    jw(W+r'\Palco.psproj',{'app':'PLAYERSLICE','format':1,'nextId':900,'composition':{'name':'Palco principal','width':7680,'height':2160,'fps':50,'bpm':124.0,'columns':[{'name':x} for x in ['Abertura','Orador 1','Vídeo','Prémios','Intervalo','Fecho']],'layers':lay,'activeStack':0,'stacks':[{'name':'Gala','active':True}],'cues':[{'number':'1','name':'Abertura','stack':0,'column':0},{'number':'2','name':'Orador 1','stack':0,'column':1}]},
     'screens':[{'id':50,'name':'LED CENTRO','device':4,'width':1920,'height':1080,'slices':[sl(60,'CENTRO',[1400,200,4880,1400],[960,330,1840,520]),sl(61,'RODAPÉ',[1400,1720,4880,340],[960,800,1840,130])]},{'id':51,'name':'LATERAIS','device':4,'width':1920,'height':1080,'slices':[sl(62,'LATERAL E',[60,140,1000,1880],[470,540,520,960]),sl(63,'LATERAL D',[6620,140,1000,1880],[1450,540,520,960],rotation=4.0)]}]})
    subprocess.Popen([exe(L,'PLAYERSLICE.exe'),W+r'\Palco.psproj'],cwd=L); time.sleep(12); wins(); w=win('.*PLAYERSLICE.*'); front(w,0,0,1900,1030); time.sleep(3); use(L,'ps','aberto'); keyboard.send_keys('{F1}'); time.sleep(6); shot('ps-main',w); use(L,'ps','4 layers a tocar'); keyboard.send_keys('^e'); time.sleep(4); wins(); shot('ps-slices'); web('http://127.0.0.1:8090/','web-ps'); killall(L)
def a_sc():
    L=install('sc'); jw(AD+r'\SHOWCALLER\settings.json',{'Language':'pt','CheckUpdatesOnStartup':False,'OutputsOn':False,'ShowScriptPanel':True})
    t0=datetime.datetime.now()-datetime.timedelta(hours=9,minutes=29,seconds=20)
    def rel(p):
        h,m,x=map(int,p.split(':')); return (t0+datetime.timedelta(hours=h,minutes=m)).strftime('%H:%M:00')
    D=[('cam','Câmaras','#4FA3FF'),('som','Som','#2ECC71'),('vid','Vídeo','#FF8A1F'),('luz','Luz','#FFD84A'),('pal','Palco','#A066FF')]
    C=[('1','Abertura de portas','','09:00:00','00:30:00',['Plano geral','Música de sala','Loop do evento','Sala a 60%','']),('2','Abertura de sessão','Helena Duarte','09:30:00','00:05:00',['Planos fechados ao púlpito','2 lapelas + púlpito','PowerPoint em PiP','Frontal a 80%','Retirar mesa']),('3','Vídeo institucional','','09:35:00','00:02:10',['Plano geral','Som do vídeo','Abertura_4K em full','Blackout','Entrada da mesa redonda']),('4','Mesa redonda','4 oradores','09:37:00','00:25:00',['Alternar 2 e 3','4 headsets','Oráculos','Palco quente','']),('5','Perguntas do público','','10:02:00','00:10:00',['Câmara 4 à plateia','2 micros de mão','Logótipo','Sala a 40%','Micros na plateia']),('6','Intervalo','','10:12:00','00:20:00',['Plano geral','Música','Loop','Sala a 100%','Montar prémios']),('7','Entrega de prémios','Apresentadora','10:32:00','00:15:00',['Steady em palco','Separadores','Nomes dos vencedores','Seguidor','Troféus à direita']),('8','Encerramento','','10:47:00','00:08:00',['Planos largos','Música final','Agradecimentos','Sala a 100%',''])]
    jw(W+r'\Evento.showcaller',{'format':'showcaller','version':1,'name':'Encontro Nacional de Eventos','venue':'Auditório','departments':[{'id':a,'name':b,'color':c} for a,b,c in D],'cues':[{'id':'q'+n,'number':n,'title':t,'speaker':s,'plannedStart':rel(p),'duration':d,'script':'Muito bom dia a todos e sejam bem-vindos.\n\nÉ com enorme gosto que abrimos mais uma edição deste encontro.' if n=='2' else '','values':{D[i][0]:v[i] for i in range(5) if v[i]}} for n,t,s,p,d,v in C]})
    subprocess.Popen([exe(L,'SHOWCALLER.exe') or exe(L,'ShowCaller.exe'),W+r'\Evento.showcaller']); time.sleep(10); wins(); w=win('.*SHOWCALLER.*'); front(w,0,0,1900,940); time.sleep(1); use(L,'sc','aberto'); r=w.rectangle(); mouse.click(coords=(r.right-110,r.top+130)); time.sleep(1.5); mouse.click(coords=(r.right-110,r.top+130)); time.sleep(5); shot('sc-main',w); web('http://127.0.0.1:8080/','web-sc0'); H=requests.get('http://127.0.0.1:8080/',timeout=5).text; import re; V=re.findall(r'/view/[^"\'<> ]+',H); log(V); [web('http://127.0.0.1:8080'+v,f'web-sc-{i}') for i,v in enumerate(dict.fromkeys(V))];  web('http://127.0.0.1:8080/caller','web-sc3',1180,820); killall(L)
def a_pdf():
    from reportlab.pdfgen import canvas; from reportlab.lib.colors import HexColor as H
    def deck(fn,title,col,S):
        c=canvas.Canvas(fn,pagesize=(960,540))
        for i,(h,b) in enumerate(S):
            c.setFillColor(H(col if i==0 else '#ffffff')); c.rect(0,0,960,540,0,1); c.setFillColor(H('#ffffff' if i==0 else col)); c.setFont('Helvetica-Bold',62 if i==0 else 44); c.drawString(64,300 if i==0 else 440,h); c.setFillColor(H('#ffffff' if i==0 else '#33363b')); c.setFont('Helvetica',26)
            for j,l in enumerate(b): c.drawString(64,(240 if i==0 else 370)-j*44,('' if i==0 else '•  ')+l)
            if i%3==2:
                for j,v in enumerate([90,140,120,200,170,240]): c.setFillColor(H(col if j==5 else '#d5d8dd')); c.rect(520+j*62,70,46,v,0,1)
            c.showPage()
        c.save()
    S=[('Resultados do ano',['Encontro Nacional de Eventos']),('O que mudou',['Equipas mais pequenas','Montagens mais curtas','Mais ecrãs por palco']),('Os números',['128 eventos','Mais 24% do que em 2025']),('Próximos passos',['Formação em março','Nova frota de LED']),('O que aprendemos',['Ensaiar sempre','Plano B para o vídeo']),('Em resumo',['Mais com menos tempo']),('Obrigado',['Perguntas?'])]
    deck(W+r'\Helena Duarte.pdf','',"#c43a22",S); deck(W+r'\Rui Matos.pdf','',"#1f5fbf",S[:5]); deck(W+r'\Painel final.pdf','',"#1a7a4a",S[1:])
    jw(W+r'\Helena Duarte.pdf.notes.json',{'1':'Agradecer à organização.','2':'Falar dos três pontos sem ler o slide.\nPassar para os números com a pergunta: quanto crescemos?','3':'Parar dois segundos no gráfico. Dizer o total antes de mostrar a comparação.'})
    jw(AD+r'\PDFSHOW\settings.json',{'OpenOutputOnStart':False,'CheckUpdates':False,'CheckForUpdates':False,'Language':'pt'}); jw(W+r'\Evento.pdfshow',{'Version':1,'Items':[{'Path':W+'\\'+n+'.pdf','RelativePath':n+'.pdf','Title':n,'DurationMinutes':m} for n,m in (('Helena Duarte',15),('Rui Matos',10),('Painel final',20))]})
    L=install('pdf'); subprocess.Popen([exe(L,'PDFSHOW.exe'),W+r'\Evento.pdfshow']); time.sleep(10); wins(); w=win('.*PDFSHOW.*'); front(w,0,0,1600,920); time.sleep(1); use(L,'pdf','aberto'); keyboard.send_keys('{PGDN}'); time.sleep(1.5); keyboard.send_keys('{PGDN}'); time.sleep(4); shot('pdf-main',w)
    web('http://127.0.0.1:8090/','web-pdf')
    from urllib.request import urlopen
    try: open(OUT+'/pdf-remote.html','wb').write(urlopen('http://127.0.0.1:8090/',timeout=5).read())
    except Exception as e: log(e)
    killall(L)
def a_ip():
    L=install('ip'); subprocess.Popen([exe(L,'IPscout.exe'),'--demo']); time.sleep(9); wins(); w=win('.*IPscout.*'); front(w,0,0,1600,920); use(L,'ip','aberto'); time.sleep(3); shot('ip-main',w); killall(L)
def a_rest():
    for k,e in (('bs','BROADSport.exe'),('kf','KeyfillPlay.exe'),('ms','MapSim.exe'),('rp','RenderPRO.exe'),('clock','StudioClock.exe'),('loop','LOOPGEN.exe'),('yt','YTDownloader.exe'),('cap','CAPSHOW.exe')):
        def f(k=k,e=e):
            L=install(k)
            if k=='cap': return
            x=exe(L,e) or next(iter(glob.glob(L+'\\*.exe')),None); subprocess.Popen([x]); time.sleep(14); use(L,k,'aberto'); shot('open-'+k); killall(L)
        safe(k,f)
import datetime
subprocess.run(['reg','add',r'HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon','/v','AutoRestartShell','/t','REG_DWORD','/d','0','/f'],capture_output=True); subprocess.run(['taskkill','/f','/im','explorer.exe'],capture_output=True)
for q in Desktop(backend='win32').windows():
    if 'hosted-compute' in q.window_text(): ctypes.windll.user32.ShowWindow(q.handle,0)
media()
for k,f in (('audio',a_audio),('audio2',a_audio2),('vh',a_vh),('ps',a_ps),('sc',a_sc),('pdf',a_pdf),('ip',a_ip),('rest',a_rest)):
    if not os.environ.get('ONLY') or k in os.environ['ONLY'].split(','): safe(k,f); jw(OUT+'/info.json',NFO)

faulthandler.cancel_dump_traceback_later(); log('fim'); os._exit(0)
