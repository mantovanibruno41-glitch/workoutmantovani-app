#!/usr/bin/env python3
"""Teste do zoom e do teclado ao marcar séries. RODAR ANTES DE TODA PUBLICAÇÃO:

    python3 testes/teclado.py            (usa a pasta do app)
    python3 testes/teclado.py /outra/pasta

Usa dados fictícios (testes/simulado). Sai com erro se algum item falhar.
Limite: roda no Chromium com toque simulado; o teclado real do iPhone só se confere no aparelho."""
import sys, os, re, shutil, tempfile, threading, functools, http.server
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, '..'))
D = tempfile.mkdtemp(); shutil.copytree(APP, D, dirs_exist_ok=True, ignore=shutil.ignore_patterns('.git', 'testes', 'node_modules'))
for f in os.listdir(AQUI + '/simulado'): shutil.copy(AQUI + '/simulado/' + f, D)
c = open(D + '/config.js').read()
c = re.sub(r"(SUPABASE_URL = ')[^']*", r"\1https://demo.invalid", c); c = re.sub(r"(SUPABASE_ANON_KEY = ')[^']*", r"\1demo-demo-demo-demo-demo-demo", c); open(D + '/config.js', 'w').write(c)
h = open(D + '/index.html').read(); alvo = '<script type="module" src="app.js"></script>'; assert alvo in h
h = h.replace(alvo, '<script>window.SUPA_LIB="./mock-supabase.js";window.__MOCK_LOGADO=1</script>' + alvo)
h = re.sub(r'<link[^>]*fonts\.g[^>]*>', '', h); open(D + '/index.html', 'w').write(h)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=D)); threading.Thread(target=sv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{sv.server_address[1]}/index.html'; falhas = []; feitos = 0
def ok(nome, cond, det=''):
    global feitos; feitos += 1; print(('ok     ' if cond else 'FALHOU ') + nome + ('' if cond else f'  {det}')); cond or falhas.append(nome)
CAMPOS = """()=>[...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),select,textarea')].filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).map(e=>(e.id||e.className||Object.keys(e.dataset).join('.')||e.name||e.tagName)+' '+getComputedStyle(e).fontSize)"""
with sync_playwright() as p:
    b = p.chromium.launch()
    def nova(tr=False, pre=''):
        cx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block', locale='pt-BR'); cx.set_default_timeout(6000); g = cx.new_page()
        g.on('pageerror', lambda e: ok('sem erro de código', False, str(e)[:200]))
        if tr: g.add_init_script('window.__MOCK_TREINADOR=1')
        if pre: g.add_init_script(pre)
        g.goto(URL); g.wait_for_selector('#main [data-act]'); g.wait_for_timeout(3000); return g
    def k(g, s, t=700): g.evaluate("s=>{const e=document.querySelector(s);if(!e)throw Error('não achei '+s);e.click()}", s); g.wait_for_timeout(t)
    def letras(g, tela): x = sorted(set(g.evaluate(CAMPOS))); ok(f'campos com 16px ou mais: {tela}', not x, x)
    g = nova()
    for v in ('home', 'cardio', 'hist', 'duvidas', 'workout'): g.tap(f'.tabs [data-v={v}]'); g.wait_for_timeout(600); letras(g, v)
    # capa do treino
    k(g, '.pc-t', 900); x = g.evaluate("(()=>{const p=document.querySelector('#sheet .panel'),b=p.querySelector('[data-act=start]').getBoundingClientRect();return {n:[...p.querySelectorAll('.capa-n dd')].map(e=>+e.textContent),li:p.querySelectorAll('.capa-l li').length,foto:!!p.querySelector('.capa-f'),lado:p.scrollWidth<=p.clientWidth,botao:b.bottom<=innerHeight&&b.top>0}})()")
    ok('capa do treino: foto, números e botão à vista', x['foto'] and x['n'][0] == x['li'] and x['n'][1] > 0 and x['lado'] and x['botao'], x); k(g, '.capa-x')
    k(g, '[data-act=start]', 1200); g.evaluate("document.querySelectorAll('details.notes').forEach(d=>d.open=true)"); letras(g, 'treino com notas abertas')
    g.evaluate("document.querySelectorAll('details.notes').forEach(d=>d.open=false)")
    ta = g.evaluate("['.sr input','.sr','.ex','.chk','#main'].map(s=>s+':'+getComputedStyle(document.querySelector(s)).touchAction).filter(x=>x.endsWith(':auto'))"); ok('toque duplo não amplia a tela', not ta, ta)
    # marcar cada série do 1º exercício com o teclado aberto
    n = g.evaluate("document.querySelectorAll('.ex[data-exi=\"0\"] .chk').length")
    for i in range(n):
        kg = f'[data-f=kg][data-ei="0"][data-si="{i}"]'; g.locator(kg).scroll_into_view_if_needed(); g.tap(kg); g.wait_for_timeout(120); g.fill(kg, str(50 + i))
        g.evaluate("s=>{window._c=document.querySelector(s);window._m=document.querySelector('.ex[data-exi=\"0\"] img,.ex[data-exi=\"0\"] video');window._y=scrollY;window._r=[];const o=window._st||(window._st=window.scrollTo);window.scrollTo=(...a)=>{window._r.push(a);o.apply(window,a)}}", kg)
        g.tap(f'.chk[data-ei="0"][data-si="{i}"]'); g.wait_for_timeout(700)
        r = g.evaluate("([s,i])=>({campo:document.querySelector(s)===window._c,gif:!window._m||window._m.isConnected,y:Math.abs(scrollY-window._y),rol:window._r.length,kb:document.body.classList.contains('kb'),foco:document.activeElement.tagName,val:document.querySelector(s).value,feito:!!document.querySelectorAll('.ex[data-exi=\"0\"] .sr:not(.hd)')[i].classList.contains('done')})", [kg, i])
        ok(f'série {i + 1}: marcou e guardou a carga', r['feito'] and r['val'] == str(50 + i), r)
        ok(f'série {i + 1}: tela não foi recriada (campo e GIF são os mesmos)', r['campo'] and r['gif'], r)
        ok(f'série {i + 1}: página não rolou', r['y'] <= 1 and r['rol'] == 0, r)
        ok(f'série {i + 1}: teclado fechou e o menu voltou', not r['kb'] and r['foco'] not in ('INPUT', 'TEXTAREA'), r)
        ok(f'série {i + 1}: descanso visível', g.evaluate("(()=>{const r=document.querySelector('#rest');return i=>true&&(!r.hidden)})()(0)") or i == n - 1)
    ok('zoom da tela continua em 1', g.evaluate('visualViewport.scale') == 1)
    k(g, f'.chk[data-ei="0"][data-si="0"]'); ok('desmarcar funciona', g.evaluate("!document.querySelector('.ex[data-exi=\"0\"] .sr:not(.hd)').classList.contains('done')"))
    k(g, f'.chk[data-ei="0"][data-si="0"]')
    a = g.evaluate("document.querySelectorAll('.ex[data-exi=\"0\"] .chk').length")
    if g.query_selector('[data-act=addSet][data-ei="0"]'):
        k(g, '[data-act=addSet][data-ei="0"]'); k(g, '[data-act=delSet][data-ei="0"]'); ok('adicionar e tirar série funciona', a == g.evaluate("document.querySelectorAll('.ex[data-exi=\"0\"] .chk').length"))
    # abrir e fechar GIF e folha com o campo em uso não pode reabrir o teclado
    foco = "document.activeElement.tagName"
    q = '[data-f=kg][data-ei="1"][data-si="0"]'; g.focus(q); k(g, '[data-act=gifZoom]'); k(g, '.gz-x', 500); ok('fechar o GIF não abre o teclado', g.evaluate(foco) not in ('INPUT', 'TEXTAREA'), g.evaluate(foco))
    g.focus(q); k(g, '[data-act=mInfo]'); k(g, '#sheet [data-act=close]', 700); ok('fechar a folha não abre o teclado', g.evaluate(foco) not in ('INPUT', 'TEXTAREA'), g.evaluate(foco))
    g.context.close()
    # descanso fora da sequência: a próxima série é a do exercício que o aluno está fazendo
    g = nova(); g.tap('.tabs [data-v=workout]'); k(g, '[data-act=start]', 1200)
    nome = lambda i: g.evaluate("i=>document.querySelector(`.ex[data-exi='${i}'] h3`).textContent.trim()", i)
    seg = lambda i: int(re.search(r'descanso (\d+)s', g.evaluate("i=>document.querySelector(`.ex[data-exi='${i}'] .ex-h p`).textContent", i)).group(1))
    ler = lambda: g.evaluate("(()=>{const r=document.querySelector('#rest'),[m,s]=document.querySelector('#restT').textContent.split(':').map(Number),c=document.querySelector('.sr.cur');return {on:!r.hidden,s:m*60+s,ex:document.querySelector('#restX').textContent,tx:document.querySelector('#restN').textContent,cur:c?+c.closest('.ex').dataset.exi:null}})()")
    def marca(ei, si):
        g.evaluate("([a,b])=>{const r=document.querySelector(`[data-f=reps][data-ei='${a}'][data-si='${b}']`);if(!+r.value){r.value='10';r.dispatchEvent(new Event('input',{bubbles:true}))}}", [ei, si]); k(g, f'.chk[data-ei="{ei}"][data-si="{si}"]', 500)
    N = g.evaluate("document.querySelectorAll('.ex[data-exi]').length"); U = N - 1; q = g.evaluate("i=>document.querySelectorAll(`.chk[data-ei='${i}']`).length", U)
    marca(3, 0); x = ler(); ok('fora da ordem: descanso e próxima série do exercício feito', x['on'] and x['ex'] == nome(3) and x['tx'].startswith('Série 2') and x['cur'] == 3 and abs(x['s'] - seg(3)) <= 2, x)
    marca(1, 0); x = ler(); ok('trocou de exercício: o descanso passa a ser do novo', x['ex'] == nome(1) and x['cur'] == 1 and abs(x['s'] - seg(1)) <= 2, x)
    g.evaluate("(()=>{const i=document.querySelector(`[data-f=kg][data-ei='2'][data-si='0']`);i.value='33';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); g.wait_for_timeout(500); x = ler(); ok('digitou a carga em outro exercício: a próxima série acompanha', x['ex'] == nome(2) and '33 kg' in x['tx'], x)
    x = g.evaluate("(()=>{const r=document.querySelector('#rest');return {h:r.offsetHeight,b:[...r.querySelectorAll('.btn')].map(b=>Math.min(b.offsetWidth,b.offsetHeight))}})()"); ok('descanso compacto, com botões de 44px', x['h'] <= 76 and min(x['b']) >= 44, x)
    k(g, '.chk[data-ei="1"][data-si="0"]', 500); ok('desmarcar a série encerra o descanso dela', not ler()['on'], ler())
    for i in range(q): marca(U, i)
    x = ler(); ok('terminou o último da ficha: descansa e volta ao que ficou para trás', x['on'] and x['ex'] == nome(0) and x['cur'] == 0, x)
    k(g, '[data-act=focoTg]', 900); k(g, '[data-act=focoIr][data-v="1"]', 600); x = ler(); ok('modo foco: a próxima série é a do exercício aberto', x['ex'] == nome(1), x); k(g, '[data-act=focoTg]', 900)
    g.context.close()
    # bi-set e tri-set: uma série de cada exercício seguido e só depois o descanso (o do último)
    for tit, bl, seq, resto in (
        ('bi-set marcado nos dois', "{1:{m:'biset',rest:10},2:{m:'biset',rest:75}}", [1, 2], 75),
        ('bi-set marcado só no primeiro', "{3:{m:'biset',rest:15}}", [3, 4], 90),
        ('tri-set (método renomeado)', "{1:{m:'outro',rest:10},2:{m:'outro',rest:10},3:{m:'outro',rest:80}}", [1, 2, 3], 80),
        ('três bi-sets seguidos sem descanso no meio', "{1:{m:'biset',rest:10},2:{m:'biset',rest:10},3:{m:'biset',rest:80}}", [1, 2, 3], 80)):
        g = nova(pre=f'window.__MOCK_BLOCOS={bl}'); g.tap('.tabs [data-v=workout]'); k(g, '[data-act=start]', 1200); ruim = []
        for v in range(3):
            for i, ei in enumerate(seq):
                marca(ei, v); x = ler(); fim = i == len(seq) - 1
                if not fim and (x['on'] or x['cur'] != seq[i + 1]): ruim.append((v, ei, x))
                if fim and (not x['on'] or abs(x['s'] - resto) > 2 or (v < 2 and x['cur'] != seq[0])): ruim.append((v, ei, x))
        ok(tit + ': sem descanso no meio, descanso no fim, volta ao primeiro', not ruim, ruim); g.context.close()
    g = nova(pre="window.__MOCK_BLOCOS={1:{m:'outro',md:'Carga máxima para 4 a 6 repetições'}}"); g.tap('.tabs [data-v=workout]'); k(g, '[data-act=start]', 1200); marca(1, 0); x = ler(); ok('"Outro" com texto livre não vira tri-set', x['on'] and x['cur'] == 1, x); g.context.close()
    g = nova(pre="window.__MOCK_BLOCOS={1:{m:'biset',rest:10},2:{m:'biset',rest:75}}"); g.tap('.tabs [data-v=workout]'); k(g, '[data-act=start]', 1200); k(g, '[data-act=focoTg]', 700); k(g, '[data-act=focoIr][data-v="1"]', 500)
    aberto = lambda: g.evaluate("+document.querySelector('.ex[data-exi]').dataset.exi"); marca(1, 0); g.wait_for_timeout(1200); a1 = aberto(); marca(2, 0); g.wait_for_timeout(1200); a2 = aberto(); ok('modo foco: bi-set alterna entre os dois exercícios', (a1, a2) == (2, 1), (a1, a2))
    k(g, '[data-act=focoTg]', 700); k(g, '[data-act=exDepois][data-ei="1"]', 700); fim = g.evaluate("[...document.querySelectorAll('.ex[data-exi] h3')].slice(-2).map(e=>e.textContent.trim())"); ok('fazer depois leva o bi-set inteiro', fim == ['LEG PRESS 45°', 'CADEIRA EXTENSORA'], fim); g.context.close()
    # treino feito vira ficha (caso Carol: exercícios novos, meta e descanso vindos da ficha), com desfazer
    g = nova(True); g.evaluate("""()=>{const P=__DB.planos[0].dados.planos,H=__DB.sessoes.filter(s=>s.plano_id==='pA').sort((a,b)=>a.inicio<b.inicio?1:-1)[0];window._h=H.id;
      H.exercicios=[{name:'CADEIRA ABDUTORA ARTICULADA',g:'Glúteos',g2:'Abdutores',sets:[{kg:12.5,reps:15},{kg:15,reps:12}]},{name:'LEG PRESS 45°',g:'Quadríceps',sets:[{kg:50,reps:5,m:'reconh'},{kg:60,reps:11},{kg:75,reps:8,mt:'6-8',dsc:120}]},{name:'ROSCA DIRETA',g:'Bíceps',sets:[{kg:10,reps:9}]}];
      window._antes=JSON.stringify(P.find(p=>p.id==='pA'));window._b=JSON.stringify(P.find(p=>p.id==='pB'))}""")
    k(g, '[data-act=openAluno]', 1300); k(g, '[data-act=atab][data-v=hist]', 700); k(g, '[data-act=hm][data-v=list]', 700)
    g.evaluate("(()=>{const b=document.querySelector(`[data-act=fxAbrir][data-id='${window._h}']`);if(!b)throw Error('sem botão');b.click()})()"); g.wait_for_timeout(700); letras(g, 'usar como ficha')
    x = g.evaluate("(()=>({alvo:document.querySelector('[data-fx=alvo]').value,l:document.querySelector('#sheet .panel').scrollWidth<=innerWidth,v:[...document.querySelectorAll('#sheet .eh-r')].map(r=>[...r.querySelectorAll('input')].map(i=>i.value).join('|'))}))()")
    ok('usar como ficha: traz carga feita, meta e descanso certos', x['alvo'] == 'pA' and x['l'] and x['v'] == ['15|12,5|60', '12|15|60', '12|50|90', '12|60|90', '6-8|75|120', '12|10|45'], x)
    # teclado do iPhone simulado: a folha tem de ficar inteira na área visível, com o campo à vista, com e sem deslocamento da janela
    ruim = []
    for q in ('[data-fx=foco]', '[data-fx=kg][data-ei="1"][data-si="2"]', '[data-fx=rest][data-ei="2"][data-si="0"]'):
        for topo, alt in ((0, 500), (180, 500), (320, 460)):
            g.evaluate("""([q,t,h])=>{document.querySelector(q).focus({preventScroll:true});for(const [k,v] of [['height',h],['offsetTop',t]])Object.defineProperty(visualViewport,k,{configurable:true,get:()=>v});visualViewport.dispatchEvent(new Event('resize'))}""", [q, topo, alt]); g.wait_for_timeout(450)
            y = g.evaluate("q=>{const p=document.querySelector('#sheet .panel').getBoundingClientRect(),c=document.querySelector(q).getBoundingClientRect();return [p.top,p.bottom,c.top,c.bottom].map(Math.round)}", q)
            if y[0] < topo - 1 or abs(y[1] - topo - alt) > 1 or y[2] < y[0] or y[3] > y[1]: ruim.append((q, topo, alt, y))
    ok('teclado aberto: folha inteira na área visível, com o campo à vista', not ruim, ruim)
    g.evaluate("(()=>{document.activeElement.blur();delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'))})()"); g.wait_for_timeout(500)
    y = g.evaluate("(()=>{const p=document.querySelector('#sheet .panel').getBoundingClientRect();return [Math.round(p.bottom),innerHeight,document.documentElement.classList.contains('tec')]})()"); ok('teclado fechado: folha volta para a borda de baixo', y[0] == y[1] and not y[2], y)
    g.evaluate("(()=>{const i=document.querySelector('[data-fx=reps][data-ei=\"0\"][data-si=\"1\"]');i.value='10-12';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); k(g, '[data-act=fxSalvar]', 1200)
    x = g.evaluate("(()=>{const P=__DB.planos[0].dados.planos,p=P.find(p=>p.id==='pA');return {n:p.name,q:P.length,b:JSON.stringify(P.find(p=>p.id==='pB'))===window._b,ex:p.ex.map(e=>[e.name,e.sets,e.rest,e.sp.map(s=>s.reps+'/'+s.m+'/'+(s.rest||''))])}})()")
    ok('usar como ficha: substitui só o treino escolhido', x['n'] == 'Treino A' and x['q'] == 2 and x['b'] and x['ex'] == [['CADEIRA ABDUTORA ARTICULADA', 2, 60, ['15/normal/', '10-12/normal/']], ['LEG PRESS 45°', 3, 90, ['12/reconh/', '12/normal/', '6-8/normal/120']], ['ROSCA DIRETA', 1, 45, ['12/normal/']]], x)
    k(g, '[data-act=fxDesfaz]', 1200); ok('usar como ficha: desfazer devolve o treino anterior', g.evaluate("JSON.stringify(__DB.planos[0].dados.planos.find(p=>p.id==='pA'))===window._antes"))
    g.evaluate("document.querySelector(`[data-act=fxAbrir][data-id='${window._h}']`).click()"); g.wait_for_timeout(600); g.evaluate("(()=>{const s=document.querySelector('[data-fx=alvo]');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}))})()"); g.wait_for_timeout(300); k(g, '[data-act=fxSalvar]', 1200)
    ok('usar como ficha: criar treino novo usa a próxima letra', g.evaluate("__DB.planos[0].dados.planos.map(p=>p.name)") == ['Treino A', 'Treino B', 'Treino C']); g.context.close()
    g = nova(); k(g, '.tabs [data-v=hist]', 900); k(g, '[data-act=evo][data-v=list]', 700); ok('aluno não vê "Usar como ficha"', not g.query_selector('[data-act=fxAbrir]')); g.context.close()
    g = nova(True); letras(g, 'alunos'); k(g, '[data-act=novoAluno]'); letras(g, 'novo aluno'); k(g, '#sheet [data-act=close]')
    k(g, '[data-act=abrirBiblio]', 900); letras(g, 'biblioteca'); k(g, '[data-act=backAlunos]'); k(g, '[data-act=openAluno]', 1300)
    for v in ('cardio', 'hist', 'dados', 'medidas', 'anam', 'treinos'): k(g, f'[data-act=atab][data-v={v}]'); letras(g, 'aluno, ' + v)
    k(g, '[data-act=editPlan]', 900); letras(g, 'editar ficha'); k(g, '[data-act=donePlan]')
    k(g, '[data-act=presIniciar]', 1300); k(g, '[data-act=start]', 1200); letras(g, 'treino presencial')
    q = '[data-f=kg][data-ei="0"][data-si="0"]'; g.tap(q); g.evaluate("s=>{window._c=document.querySelector(s);window._y=scrollY}", q); g.tap('.chk[data-ei="0"][data-si="0"]'); g.wait_for_timeout(600)
    ok('presencial: marcar série não recria nem rola a tela', g.evaluate("s=>document.querySelector(s)===window._c&&Math.abs(scrollY-window._y)<=1", q))
    # o que é fixo não anda com a página: só o conteúdo rola (falha do iPhone: menu subia para o meio da tela)
    fixo = "(()=>{const b=document.querySelector('#tabs').getBoundingClientRect();return {pe:Math.round(innerHeight-b.bottom),doc:document.scrollingElement.scrollTop,rola:document.querySelector('#tela').scrollTop}})()"
    q = '[data-f=reps][data-ei="1"][data-si="0"]'; g.tap(q); g.wait_for_timeout(300); g.evaluate('document.activeElement.blur()'); g.wait_for_timeout(500); vistos = []
    for dy in (300, 700, 1200, 400): g.evaluate('y=>scrollTo(0,y)', dy); g.wait_for_timeout(80); vistos.append(g.evaluate(fixo))
    ok('menu preso no rodapé ao rolar depois do teclado', all(v['pe'] == 0 and v['doc'] == 0 for v in vistos) and vistos[2]['rola'] > 500, vistos)
    ok('a página em si não rola (só o conteúdo)', g.evaluate("(()=>{const s=document.scrollingElement;s.scrollTop=300;const r=s.scrollTop;s.scrollTop=0;return s.scrollHeight<=innerHeight+1||r===0})()"))
    # ajustar exercício: descanso por série, no treino e na ficha
    ficha = lambda: g.evaluate("JSON.parse(JSON.stringify(__DB.planos[0].dados.planos.find(p=>p.id==='pA').ex[2]))")
    muda = lambda s, v: g.evaluate("([s,v])=>{const i=document.querySelector(s);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}", [s, v])
    tempos = lambda: g.evaluate("[...document.querySelectorAll('[data-f=rest][data-ei=\"2\"]')].map(i=>i.value)")
    g.evaluate("(()=>{const b=document.createElement('button');b.dataset.act='ajAbrir';b.dataset.ei='2';b.id='abreAj';document.querySelector('#main').appendChild(b)})()"); k(g, '#abreAj', 700)
    muda('[data-aj=rest][data-si="1"]', '90'); muda('[data-aj=rest][data-si="2"]', '120'); antes = ficha(); ok('ajustar: campo geral fica vazio quando varia por série', g.evaluate("document.querySelector('[data-aj=todas]').value") == '')
    k(g, '[data-act=ajSalvar]:not([data-ficha])', 900); ok('ajustar só neste treino: descanso por série aplicado, ficha igual', tempos() == ['60', '90', '120'] and ficha() == antes, (tempos(), ficha()))
    if not g.query_selector('#abreAj'): g.evaluate("(()=>{const b=document.createElement('button');b.dataset.act='ajAbrir';b.dataset.ei='2';b.id='abreAj';document.querySelector('#main').appendChild(b)})()")
    k(g, '#abreAj', 700); ok('ajustar: reabre com o descanso de cada série', g.evaluate("[...document.querySelectorAll('[data-aj=rest]')].map(i=>i.value)") == ['60', '90', '120'])
    k(g, '[data-act=ajSalvar][data-ficha="1"]', 1200); f = ficha(); ok('ajustar e salvar: ficha guarda o descanso por série', [str(x.get('rest') or f['rest']) for x in f['sp']] == ['60', '90', '120'] and len(f['sp']) == 3 and f['sp'][2]['m'] == 'drop', f)
    # Tempo (s) mudado na própria série vai para a ficha, sem mexer no resto
    fe = lambda n: g.evaluate("n=>JSON.parse(JSON.stringify(__DB.planos[0].dados.planos.find(p=>p.id==='pA').ex[n]))", n)
    troca = lambda s, v: g.evaluate("([s,v])=>{const i=document.querySelector(s);i.focus();i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));i.blur()}", [s, v])
    a0 = fe(3); troca('[data-f=rest][data-ei="3"][data-si="1"]', '150'); troca('[data-f=rest][data-ei="3"][data-si="2"]', '45'); g.wait_for_timeout(900); f = fe(3)
    ok('presencial: tempo mudado na série vai para a ficha', [int(x.get('rest') or f['rest']) for x in f['sp']] == [60, 150, 45] and [(x['reps'], x['kg'], x['m']) for x in f['sp']] == [(x['reps'], x['kg'], x['m']) for x in a0['sp']], f)
    k(g, '[data-act=ajMais][data-ei="4"]', 400); a0 = fe(4); troca('[data-f=rest][data-ei="4"][data-si="4"]', '200'); g.wait_for_timeout(700); ok('presencial: série extra do dia não muda a ficha', fe(4) == a0, fe(4))
    g.evaluate("(()=>{window._up=__DB.planos[0];__DB.planos[0].dados.planos.find(p=>p.id==='pA').ex[5].name='OUTRO NOME'})()"); troca('[data-f=rest][data-ei="5"][data-si="0"]', '70'); g.wait_for_timeout(700); ok('presencial: exercício que não está na ficha não quebra nada', fe(5).get('rest') == 45, fe(5)); g.evaluate("__DB.planos[0].dados.planos.find(p=>p.id==='pA').ex[5].name='Panturrilha em pé'")
    muda('[data-f=reps][data-ei="2"][data-si="1"]', '10'); k(g, '.chk[data-ei="2"][data-si="1"]', 500); x = g.evaluate("document.querySelector('#restT').textContent"); ok('o cronômetro usa o descanso da série', x in ('1:30', '1:29'), x)
    # com "Aumentar contraste" ligado no iPhone (o do Bruno usa), as linhas continuam suaves
    cx = b.new_context(viewport={'width': 393, 'height': 844}, contrast='more', service_workers='block'); g = cx.new_page(); g.add_init_script('window.__MOCK_TREINADOR=1'); g.goto(URL); g.wait_for_selector('.card'); g.wait_for_timeout(1500)
    al = g.evaluate("[...document.querySelectorAll('.card,.al-q,.al-fb,.btn.ghost')].map(e=>getComputedStyle(e).borderTopColor.match(/rgba\\(.*, ([\\d.]+)\\)/)).filter(Boolean).map(m=>+m[1])"); ok('linhas suaves com contraste aumentado', al and max(al) <= .15, al); cx.close()
    # Início: logo, data e saudação alinhadas com o texto do cartão, nos dois modos; nada encavalado
    for larg in (320, 393):
        cx = b.new_context(viewport={'width': larg, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block'); g = cx.new_page(); g.goto(URL); g.wait_for_selector('.h2-logo'); g.wait_for_timeout(2500)
        x = g.evaluate("(()=>{const L=q=>document.querySelector(q).getBoundingClientRect();return [L('.h2-logo').left,L('.h2-date').left,L('.h2-hi').left,L('.hero h2').left,L('.h2-pf').left-L('.h2-logo').right,innerWidth-L('.h2-pf').right]})()")
        ok(f'{larg}px: topo do Início alinhado com o cartão', max(x[:4]) - min(x[:4]) < 1 and x[4] >= 6 and x[5] >= 8, x); cx.close()
    # nada cortado na lateral, nos celulares pequenos e grandes
    for larg in (320, 375, 393, 430):
        for n in (3, 4):
            cx = b.new_context(viewport={'width': larg, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block', locale='pt-BR'); g = cx.new_page()
            g.add_init_script(f'window.__MOCK_TREINADOR=1;window.__MOCK_MUITOS={n}'); g.goto(URL); g.wait_for_selector('.al-fx'); g.wait_for_timeout(2500)
            fora = "s=>[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth-8||r.left<8||e.scrollWidth>e.clientWidth+1}).map(e=>e.textContent)"
            x = g.evaluate(fora, '.al-fb'); ok(f'{larg}px, {n} filtros: todos inteiros na tela', g.locator('.al-fb').count() == n and not x, x)
            if n == 3:
                k(g, '[data-act=openAluno]', 1300); x = g.evaluate(fora, '.seg.s7 button'); linhas = g.evaluate("new Set([...document.querySelectorAll('.seg.s7 button')].map(e=>Math.round(e.getBoundingClientRect().top))).size")
                ok(f'{larg}px: abas do aluno inteiras em 2 linhas', linhas == 2 and not x, (linhas, x))
            ok(f'{larg}px, {n} filtros: página sem rolagem lateral', g.evaluate('Math.max(document.documentElement.scrollWidth,document.querySelector("#tela").scrollWidth)<=innerWidth')); cx.close()
    b.close()
# regras fixas no código
css = open(D + '/styles.css').read(); ok('regra dos 16px no CSS', 'textarea{font-size:16px!important}' in css); ok('regra do toque duplo no CSS', 'touch-action:manipulation}' in css.split('ZOOM NO IPHONE')[-1])
ok('trava de zoom do iPhone no index.html', 'maximum-scale=1' in open(D + '/index.html').read())
shutil.rmtree(D, ignore_errors=True)
print(f'\n{feitos - len(falhas)} de {feitos} itens passaram'); sys.exit(1 if falhas else 0)
