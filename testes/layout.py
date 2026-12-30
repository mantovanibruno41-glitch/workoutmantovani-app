#!/usr/bin/env python3
"""Varredura de margem e corte em todas as telas, de 320 a 430 px. Rodar quando mudar o visual:

    python3 testes/layout.py

FALHOU = algo passa da borda ou uma tela não abriu. aviso = texto com reticências ou botão pequeno (conferir a olho)."""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'teclado.py')).read().split("with sync_playwright() as p:")[0])  # mesmo servidor e dados fictícios
S="""()=>{const o=[],W=innerWidth,F=document.querySelector('#sheet').hidden?document.querySelector('#main'):document.querySelector('#sheet .panel');
const n=e=>(e.className&&e.className.baseVal===undefined?'.'+String(e.className).trim().split(/\\s+/).slice(0,2).join('.'):e.tagName)+'«'+(e.textContent||e.value||'').trim().slice(0,22)+'»';
F.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(!r.width||!r.height||c.visibility==='hidden'||e.closest('svg')&&e.tagName!=='svg'||e.closest('[hidden]'))return;
 if(r.right>W+1||r.left<-1){let p=e.parentElement,ok=0;while(p&&p!==F){const s=getComputedStyle(p);if(s.overflowX!=='visible'){ok=1;break}p=p.parentElement}if(!ok&&!['absolute','fixed'].includes(c.position))o.push('FORA '+n(e))}
 if(e.children.length===0&&e.textContent.trim()&&c.overflow!=='visible'&&e.scrollWidth>e.clientWidth+1)o.push('CORTADO '+n(e));
 if(e.matches('button,select,input:not([type=checkbox]):not([type=file]):not([type=radio])')&&(r.height<40||r.width<32)&&c.opacity!=='0')o.push('TOQUE '+Math.round(r.width)+'x'+Math.round(r.height)+' '+n(e))});
 const t=document.querySelector('#tela');if(t.scrollWidth>t.clientWidth)o.push('ROLAGEM LATERAL');return [...new Set(o)]}"""
with sync_playwright() as p:
    b=p.chromium.launch();vistos={}
    for w in (320,375,393,430):
        for tr in (0,1):
            c=b.new_context(viewport={'width':w,'height':812},service_workers='block',has_touch=True,is_mobile=True,contrast='more');c.set_default_timeout(5000);g=c.new_page();g.on('pageerror',lambda e:vistos.setdefault(('erro de código','NAO ABRIU '+str(e)[:80]),[]).append(w))
            if tr:g.add_init_script('window.__MOCK_TREINADOR=1;window.__MOCK_MUITOS=4')
            g.goto(URL);g.wait_for_timeout(4200)
            def k(q,t=750):
                g.evaluate("q=>{const e=document.querySelector(q);if(!e)throw Error('sem '+q);e.click()}",q);g.wait_for_timeout(t)
            def v(nome):
                for x in g.evaluate(S): vistos.setdefault((nome,x),[]).append(w)
            def passo(nome,*qs):
                try:
                    for q in qs:k(q)
                    v(nome)
                except Exception as e: vistos.setdefault((nome,'NAO ABRIU '+str(e)[:70]),[]).append(w)
            if not tr:
                v('inicio');passo('capa','.pc-t');k('#sheet [data-act=close]')
                for x in('workout','cardio','hist','duvidas'):passo(x,f'.tabs [data-v={x}]')
                k('.tabs [data-v=hist]')
                for x in('list','fotos','medidas'):passo('evo '+x,f'[data-act=evo][data-v={x}]')
                k('.tabs [data-v=workout]');passo('treino','[data-act=start]');passo('foco','[data-act=focoTg]')
            else:
                v('alunos');passo('novo aluno','[data-act=novoAluno]');k('#sheet [data-act=close]');passo('exercicios','[data-act=abrirBiblio]');k('[data-act=backAlunos]');passo('aluno','[data-act=openAluno][data-id=demo-aluno]')
                for x in('cardio','hist','fotos','medidas','anam','dados','treinos'):passo('aluno '+x,f'[data-act=atab][data-v={x}]')
                passo('editor','[data-act=editPlan]');k('[data-act=donePlan]')
                passo('presencial','[data-act=presIniciar]','[data-act=start]');passo('opcoes','[data-act=prMenu]');passo('ajustar','#sheet [data-act=ajAbrir]');k('#sheet [data-act=close]')
            c.close()
    b.close()
    ruins = 0
    for (n, x), ws in vistos.items():
        grave = x.startswith(('FORA', 'ROLAGEM', 'NAO ABRIU')); ruins += grave
        print('FALHOU' if grave else 'aviso ', n, '|', x, '|', ws)
print('nenhuma tela passa da borda' if not ruins else f'{ruins} problemas de borda'); sys.exit(1 if ruins else 0)
