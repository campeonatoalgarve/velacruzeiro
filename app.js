{
const S = JSON.parse(document.getElementById('state').textContent);
/* Cópia do estado tal como está no servidor (base para juntar alterações em caso de gravações simultâneas). */
let BASE_TXT=JSON.stringify(S);
/* Modalidade desta página: 'lig' (vela ligeira) ou 'cru' (cruzeiros), dita pelo index.html (GAS.mod). O servidor é o mesmo.
   Ao receber o estado, o que é da outra modalidade fica posto de lado em OUTRA (não se mostra nem se altera) e volta a ser
   junto ao estado quando se grava, para uma página nunca apagar os dados da outra. Sem «mod» = vela ligeira.
   Etapas, classes e rankings têm «mod»; regatas, inscritos, presenças e ausências seguem a etapa ou a classe; avisos,
   documentos e sinais seguem a etapa e, sem etapa (gerais), o seu próprio «mod». */
const MOD = (window.GAS&&GAS.mod)==='cru'?'cru':'lig';
const modDe = x => x&&x.mod==='cru'?'cru':'lig';
/* Chaves do navegador (rascunhos, vista, posição): nos cruzeiros levam «_cru», para não se misturarem com as da vela ligeira (que não mudam). */
const SK = k => MOD==='cru'?k+'_cru':k;
const NOME_CAMP = MOD==='cru'?'Campeonato do Algarve de Vela de Cruzeiro':'Campeonato do Algarve de Vela Ligeira';
const CLS_ORC='cru-orc';
/* Funções só dos cruzeiros (cruzeiros.js, carregado só por essa página); ligadas mais abaixo, antes de desenhar a página. */
let CRU=null;
const cruDe = clsId => CRU&&clsId===CLS_ORC?CRU:null;
function partirMod(T){
  const O={}, stM={}, clM={[CLS_ORC]:'cru'};
  /* Cruzeiros: classe única ORC (os subgrupos são calculados a partir de cada barco, não são classes). */
  if(MOD==='cru'){ if(!(T.classes||[]).some(c=>c&&c.id===CLS_ORC)) (T.classes||(T.classes=[])).push({id:CLS_ORC,name:'ORC',cats:[],mod:'cru'});
    T.entries=T.entries||{}; T.entries[CLS_ORC]=T.entries[CLS_ORC]||[]; }
  (T.stages||[]).forEach(x=>{ if(x&&x.id!=null) stM[x.id]=modDe(x); }); (T.classes||[]).forEach(x=>{ if(x&&x.id!=null) clM[x.id]=modDe(x); });
  const daSt=id=>(stM[id]||'lig')===MOD, daCl=id=>(clM[id]||'lig')===MOD, daItem=x=>x&&x.stage&&stM[x.stage]?stM[x.stage]===MOD:modDe(x)===MOD;
  const arr=(k,f)=>{ if(!Array.isArray(T[k])) return; const a=[],b=[]; T[k].forEach(x=>(f(x)?a:b).push(x)); T[k]=a; if(b.length) O[k]=b; };
  const obj=(k,f)=>{ const v=T[k]; if(!v||typeof v!=='object'||Array.isArray(v)) return; const b={}; let n=0; Object.keys(v).forEach(id=>{ if(!f(id)){ b[id]=v[id]; delete v[id]; n++; } }); if(n) O[k]=b; };
  ['stages','classes','rankings'].forEach(k=>arr(k,x=>modDe(x)===MOD));
  arr('races',r=>daSt(r&&r.stage)); ['notices','docs','sinais'].forEach(k=>arr(k,daItem));
  obj('entries',daCl); obj('present',daSt); obj('out',daSt);
  if(MOD==='cru'){ O.__season=T.season; T.season=T.seasonCru||T.season;   // nos cruzeiros, a época à vista é a dos cruzeiros
    O.__rules=T.rules; T.rules=regrasCru(T.rulesCru); }   // e os descartes também são os deles (rulesCru)
  return O; }
/* Descartes dos cruzeiros (regulamento): 0 até 3, 1 com 4 ou mais. Na etapa conta por regata; no ranking do Campeonato, por prova. */
function regrasCru(r){ const de=l=>Array.isArray(l)&&l.length?l.slice():[0,0,0,1]; return {etapa:de(r&&r.etapa), ranking:de(r&&r.ranking)}; }
/* Estado completo para gravar: cópia do que está à vista + o que ficou posto de lado. Nos cruzeiros, o que se cria aqui leva mod:'cru'. */
function juntarMod(T){
  if(MOD==='cru'){ const marca=x=>{ if(x&&typeof x==='object'&&!x.mod) x.mod='cru'; };
    ['stages','classes','rankings'].forEach(k=>(T[k]||[]).forEach(marca)); ['notices','docs'].forEach(k=>(T[k]||[]).forEach(x=>{ if(x&&!x.stage) marca(x); })); }
  if('__season' in OUTRA){ T.seasonCru=T.season; T.season=OUTRA.__season; }
  if('__rules' in OUTRA){ T.rulesCru=T.rules; T.rules=OUTRA.__rules; }
  /* Segunda defesa: o que esta página envia leva só o que é desta modalidade; o da outra vem sempre de OUTRA (como chegou do servidor). */
  const stM={}, clM={[CLS_ORC]:'cru'};
  [T.stages,OUTRA.stages].forEach(L=>(L||[]).forEach(x=>{ if(x&&x.id!=null&&!(x.id in stM)) stM[x.id]=modDe(x); }));
  [T.classes,OUTRA.classes].forEach(L=>(L||[]).forEach(x=>{ if(x&&x.id!=null&&!(x.id in clM)) clM[x.id]=modDe(x); }));
  const daSt=id=>(stM[id]||'lig')===MOD, daCl=id=>(clM[id]||'lig')===MOD, daItem=x=>x&&x.stage&&stM[x.stage]?stM[x.stage]===MOD:modDe(x)===MOD;
  let tirados=0;
  const arr=(k,f)=>{ if(!Array.isArray(T[k])) return; const n=T[k].length; T[k]=T[k].filter(f); tirados+=n-T[k].length; };
  const obj=(k,f)=>{ const v=T[k]; if(!v||typeof v!=='object'||Array.isArray(v)) return; Object.keys(v).forEach(id=>{ if(!f(id)){ delete v[id]; tirados++; } }); };
  ['stages','classes','rankings'].forEach(k=>arr(k,x=>modDe(x)===MOD));
  arr('races',r=>daSt(r&&r.stage)); ['notices','docs','sinais'].forEach(k=>arr(k,daItem));
  obj('entries',daCl); obj('present',daSt); obj('out',daSt);
  if(tirados&&window.console) console.warn('juntarMod: '+tirados+' elemento(s) da outra modalidade não foram enviados');
  Object.keys(OUTRA).forEach(k=>{ if(k==='__season'||k==='__rules') return; const b=OUTRA[k]; if(Array.isArray(b)) T[k]=(Array.isArray(T[k])?T[k]:[]).concat(b); else T[k]=Object.assign({},b,(T[k]&&typeof T[k]==='object')?T[k]:{}); });
  return T; }
let OUTRA=partirMod(S);
/* Histórico desta modalidade. As tabelas de cruzeiros das épocas antigas (Cruzeiros ORC, ORC Sportboat, Cruzeiros NHC, Cruzeiros)
   estão na parte «orc» das épocas da vela ligeira: na vela ligeira tiram-se; nos cruzeiros ficam só elas, juntas na mesma época
   com as entradas novas de cruzeiros (mod:'cru'). Épocas que ficam vazias não aparecem. */
function histDaMod(L){
  const tem=h=>(h.classes||[]).length||(h.orc||[]).length;
  if(MOD==='lig') return L.filter(h=>modDe(h)==='lig').map(h=>(h.orc||[]).length?Object.assign({},h,{orc:[]}):h).filter(tem);
  const P=new Map();
  L.forEach(h=>{ const x=modDe(h)==='cru'?h:{season:h.season,classes:[],orc:h.orc||[]}; if(!tem(x)) return;
    const y=P.get(h.season); if(!y){ P.set(h.season,Object.assign({},x,{classes:[...(x.classes||[])],orc:[...(x.orc||[])]})); return; }
    y.classes.push(...(x.classes||[])); y.orc.push(...(x.orc||[])); });
  return [...P.values()]; }
/* Histórico das épocas anteriores: vem num pedido à parte (?api=historico), só quando é preciso. */
const HIST={p:null, err:false};
function pedirAPI(api,fresco){ return window.pedirGAS ? pedirGAS(api,undefined,fresco) : fetch(GAS.api+'?api='+api,{credentials:'omit',cache:'no-store'}).then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.text(); }); }
function loadHistorico(){
  if(S.history||!window.GAS||!GAS.api) return Promise.resolve();
  // Épocas antigas (2011/12 a 2015/16), tiradas dos PDF e HTML da ARVS: ficam em historico-antigo.json, ao lado da página.
  const antigo=MOD!=='lig'?Promise.resolve([]):fetch('historico-antigo.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[]);
  if(!HIST.p) HIST.p=Promise.all([pedirAPI('historico'),antigo]).then(([t,A])=>{ const H=JSON.parse(t), tem=new Set(H.map(h=>h.season));
    S.history=H.concat((A||[]).filter(h=>!tem.has(h.season))).sort((a,b)=>b.season.localeCompare(a.season)); S.history=histDaMod(S.history); HIST.err=false; }).catch(e=>{ HIST.p=null; HIST.err=true; throw e; });
  return HIST.p; }
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = x => x == null ? '' : (Math.round(x*10)/10).toString().replace('.', ',');
const uid = () => Math.random().toString(36).slice(2, 9);
const nowTxt = () => new Date().toLocaleString('pt-PT', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'});
const normSail = s => String(s||'').toUpperCase().replace(/POR|[\s\-–.]/g,'').replace(/^0+(?=\d)/,'');
const CODES = ['DNF','DNS','OCS','UFD','BFD','RET','DSQ','DNE','DGM','DNC','SCP','ZFP','RDG','RDGa','RDGb'];
const clubName = c => (S.clubs.find(x=>x.code===c)||{}).name || (typeof CLUB_NAME!=='undefined'&&CLUB_NAME[c]) || c;
/* Possíveis organizadores de uma etapa: os clubes da época e todos os clubes do mapa inicial */
const orgCodes = () => { const L=S.clubs.map(k=>k.code); Object.keys(MAP.clubs||{}).forEach(c=>{ if(!L.includes(c)) L.push(c); }); return L; };
const cls = id => S.classes.find(c=>c.id===id);
const stage = id => S.stages.find(s=>s.id===id);
/* Etapas do campeonato pontuam para o ranking; «provas» (prova:true) não pontuam e têm as suas próprias classes:
   as do campeonato (inscritos da época) ou classes só dessa prova (c.prova = id da prova), com lista de inscritos própria. */
const pontua = st => !!st && !st.prova;
/* Organizadores de uma etapa: o clube e, se houver, o 2.º clube */
const ehOrg = (st,c) => !!st && !!c && (st.club===c || st.club2===c) && !(CAP.provas && c===V.club && !CAP.provas.includes(st.id)); // gestor de cruzeiros só de algumas provas
/* «Gestor de cruzeiros»: {CLUBE:'todas'|[ids das etapas]} (formato antigo: só o código do clube = todas) */
const gMapa = g => !g ? {} : typeof g==='string' ? {[g]:'todas'} : (typeof g==='object'&&!Array.isArray(g)?g:{});
const gClubes = g => Object.keys(gMapa(g));
const gPrim = g => gClubes(g)[0]||'';
const gResumo = g => Object.entries(gMapa(g)).map(([c,p])=>c+(p==='todas'?' (todas as provas)':' ('+(p||[]).length+' prova'+((p||[]).length===1?'':'s')+')')).join(', ');
const gSoTodas = g => { const m=gMapa(g), k=Object.keys(m); return k.length<=1&&(!k.length||m[k[0]]==='todas'); };
const orgTxt = st => [st.club,st.club2].filter(Boolean).map(clubName).join(' + ');
const etapas = () => S.stages.filter(pontua);
const nEtapa = st => pontua(st)?etapas().indexOf(st)+1:0;
const nomeEtapa = st => pontua(st)?`Etapa ${nEtapa(st)} · ${st.name}`:st.name;
const clsCampeonato = () => S.classes.filter(c=>!c.prova);
function classesDe(st){ if(typeof st==='string') st=stage(st); return st&&st.prova?(st.classes||[]).map(cls).filter(Boolean):clsCampeonato(); }
const stagesDaCls = c => S.stages.filter(st=>classesDe(st).some(k=>k.id===c.id));
const clsNome = c => c.prova?`${c.name} (${stage(c.prova)?.name||'prova'})`:c.name;
function usaCls(list){ if(list.length&&!list.some(c=>c.id===V.cls)){ V.cls=list[0].id; V.cat=''; } return list; }

/* ---------- motor de pontuação (Apêndice A — validado contra os ficheiros Sailwave 2025/26) ---------- */
const PEN_RACE=new Set(['DNF','DNS','OCS','UFD','BFD','DSQ','RET','DNE','DGM']), FIN_CODES=new Set(['SCP','ZFP']), NO_DISC=new Set(['DNE','DGM']);
function discardsFor(list,n){ if(!n||!list||!list.length) return 0; return list[Math.min(n,list.length)-1]||0; }
/* SCP/ZFP (RRV 2025-2028, 44.3(c)): soma aos pontos a % indicada (por defeito 20%) da pontuação de DNF, arredondada à décima (0,05 para cima); nunca pior que DNF */
const scpPct = x => { const v=parseFloat(String(x?.pct??'').replace(',','.')); return x?.code==='SCP'&&v>0&&v<=100?v:20; };
const dec1 = v => Math.floor(v*10+0.5+1e-9)/10;
const penPontos = (x,dnf) => dec1(scpPct(x)/100*dnf);
/* Quem chegou, pela ordem da folha → [{x,g,lugar}]. «tie» liga uma linha à anterior da folha; g = grupo de empatados. Se a linha anterior foi desclassificada
   (na folha ou por uma decisão do júri) ou não conta (f), a seguinte não passa a empatar com quem chegou antes. */
const chegou = x => !x.code||FIN_CODES.has(x.code);
function chegadas(L,f){ let g=0; const A=[]; (L||[]).forEach(x=>{ if(!x.tie) g++; if(chegou(x)&&(!f||f(x))) A.push({x,g}); });
  A.forEach((a,i)=>{ a.lugar=i&&A[i-1].g===a.g?A[i-1].lugar:i+1; }); return A; }
function scoreSeries(entries,races,discList,porEtapa=false){
  const N=entries.length, ids=new Set(entries), T={}, redress=[];
  entries.forEach(e=>T[e]={id:e,pts:[],codes:[]});
  /* Ranking (porEtapa): quem não tem nenhum resultado numa etapa leva DNC = atletas do ranking + 1;
     quem tem pelo menos 1 resultado na etapa e falha/não termina uma regata leva DNF = atletas da etapa + 1. */
  const naEtapa={};
  if(porEtapa) races.forEach(r=>{ const set=naEtapa[r.stage]||(naEtapa[r.stage]=new Set()); (r.results||[]).forEach(x=>{ if(ids.has(x.e)&&x.code!=='DNC') set.add(x.e); }); });
  races.forEach((r,ri)=>{
    const P=porEtapa?naEtapa[r.stage]:null;
    const res=(r.results||[]).filter(x=>ids.has(x.e)&&(!P||P.has(x.e)));
    const boats=P?P.size:new Set(res.filter(x=>x.code!=='DNC').map(x=>x.e)).size;
    const got={}; let place=0,i=0; const fin=chegadas(r.results,x=>ids.has(x.e)&&(!P||P.has(x.e)));
    while(i<fin.length){ let j=i+1; while(j<fin.length&&fin[j].g===fin[i].g) j++;
      const avg=(place+1+place+(j-i))/2;
      for(let k=i;k<j;k++){ const x=fin[k].x; if(got[x.e]) continue; got[x.e]={p:FIN_CODES.has(x.code)?Math.min(dec1(avg+penPontos(x,boats+1)),boats+1):avg,c:x.code||''}; }
      place+=j-i; i=j; }
    for(const x of res){ if(got[x.e]) continue;
      if(x.code==='DNC') got[x.e]=P?{p:boats+1,c:'DNF'}:{p:N+1,c:'DNC'};
      else if(x.code==='RDG') got[x.e]={p:+x.pts||N+1,c:'RDG'};
      else if(x.code==='RDGa'||x.code==='RDGb'){ got[x.e]={p:null,c:x.code}; redress.push([x.e,ri,x.code]); }
      else got[x.e]={p:boats+1,c:x.code}; }
    for(const e of entries){ const g=got[e]||(P&&P.has(e)?{p:boats+1,c:'DNF'}:{p:N+1,c:'DNC'}); T[e].pts.push(g.p); T[e].codes.push(g.c); }
  });
  for(const [e,ri,c] of redress){ const t=T[e], pool=t.pts.filter((p,i)=>i!==ri&&p!=null&&(c==='RDGa'||i<ri));
    t.pts[ri]=pool.length?Math.round(10*pool.reduce((a,b)=>a+b,0)/pool.length)/10:N+1; }
  const nd=discardsFor(discList,races.length);
  const rows=Object.values(T).map(t=>{ const idx=t.pts.map((p,i)=>i).filter(i=>!NO_DISC.has(t.codes[i])).sort((a,b)=>t.pts[b]-t.pts[a]||a-b);
    const ds=new Set(idx.slice(0,nd)); t.disc=t.pts.map((p,i)=>ds.has(i));
    t.total=t.pts.reduce((a,b)=>a+b,0); t.nett=t.pts.reduce((a,p,i)=>a+(ds.has(i)?0:p),0);
    t.kept=t.pts.filter((p,i)=>!ds.has(i)).sort((a,b)=>a-b); return t; });
  const cmp=(a,b)=>{ if(Math.abs(a.nett-b.nett)>1e-9) return a.nett-b.nett;
    for(let i=0;i<Math.min(a.kept.length,b.kept.length);i++) if(a.kept[i]!==b.kept[i]) return a.kept[i]-b.kept[i];
    for(let i=a.pts.length-1;i>=0;i--) if(a.pts[i]!==b.pts[i]) return a.pts[i]-b.pts[i]; return 0; };
  rows.sort(cmp); rows.forEach((r,i)=>r.rank=(i&&cmp(rows[i-1],r)===0)?rows[i-1].rank:i+1);
  return {rows,discards:nd};
}
const stageOrder = id => S.stages.findIndex(s=>s.id===id);
function racesOf(clsId, stageId){
  return S.races.filter(r=>r.cls===clsId && (!stageId||r.stage===stageId)).sort((a,b)=>stageOrder(a.stage)-stageOrder(b.stage)||a.n-b.n);
}
function raceLabel(r){ if(r.prova) return stage(r.stage)?.code||stage(r.stage)?.name||''; if(!pontua(stage(r.stage))) return (stage(r.stage)?.code||'')+String(r.n).padStart(2,'0'); const all=racesOf(r.cls).filter(x=>pontua(stage(x.stage))); const i=all.indexOf(r); return (stage(r.stage)?.code||'')+String(i+1).padStart(2,'0'); }
function entriesWithResult(rs){ const s=new Set(); rs.forEach(r=>r.results.forEach(x=>{ if(x.e&&x.code!=='DNC') s.add(x.e); })); return s; }
/* Cruzeiros: tempos reais e corrigidos de cada regata calculada por ToD/ToT (só aparece quando a regata tem tempos). */
function temposRegatas(clsId,T){
  if(MOD!=='cru'||!T) return '';
  const rs=(T.races||[]).filter(r=>r.tm&&r.tm.m&&(r.results||[]).some(x=>x.tc!=null)); if(!rs.length) return '';
  return rs.map(r=>{ const L=r.results.filter(x=>x.tc!=null), t1=L[0], tod=r.tm.m==='tod'; let pos=0;
    return `<details class="card" style="margin-top:12px"><summary><b>R${r.n}</b> · tempos corrigidos · ${tod?'tempo sobre distância (ToD)'+(r.tm.d?', '+esc(r.tm.d)+' milhas':''):'tempo sobre tempo (ToT)'} · largada às ${esc(r.tm.l||'')}</summary>
     <div class="scroll"><table><thead><tr><th class="n">Pos.</th><th>Vela</th><th>Barco</th><th>Chegada</th><th class="n">Tempo real</th><th class="n">${tod?'ToD':'ToT'}</th><th class="n">Pen. (s)</th><th class="n">T. corrigido</th><th class="n">Dif. 1.º</th></tr></thead><tbody>
     ${L.map((x,i)=>{ if(!x.tie) pos=i+1; const e=entryById(clsId,x.e), rt=x.rt?(tod?x.rt.tod:x.rt.tot):'';
       return `<tr><td class="n pos">${pos}</td><td>${esc(e.sail||x.sail||'')}</td><td>${esc(e.name||'')}</td><td>${esc(x.ch||'')}</td><td class="n">${hmsTxt(x.tr)}</td><td class="n">${rt===''?'':esc(String(rt).replace('.',','))}</td><td class="n">${x.pn?esc(String(x.pn)):''}</td><td class="n">${hmsTxt(x.tc)}</td><td class="n">${i?hmsTxt(x.tc-t1.tc):''}</td></tr>`; }).join('')}</tbody></table></div></details>`; }).join(''); }
function etapaTable(clsId, stageId, grupo){
  if(cruDe(clsId)) return CRU.etapa(stageId,grupo);
  const rs=racesOf(clsId,stageId); if(!rs.length) return null;
  const ids=entriesWithResult(rs); const pres=S.present[stageId]||{};
  S.entries[clsId].forEach(e=>{ if(pres[e.id]) ids.add(e.id); });
  return {races:rs, ...scoreSeries([...ids], rs, S.rules.etapa, true)};
}
const parStages = () => etapas().filter(st=>st.par).map(st=>st.id);
const hasPar = clsId => /^o(inf|juv)$/.test(clsId);
/* Cruzeiros: cada prova (etapa) vale um resultado, o lugar na classificação dessa prova. Só entram os barcos que fizeram
   pelo menos uma regata no Campeonato; quem falta a uma prova leva DNC = esses barcos + 1. */
function rankingPorProva(clsId){
  const races=etapas().map(st=>{ const t=etapaTable(clsId,st.id); if(!t) return null;
    const com=entriesWithResult(t.races); let ant=null;
    return {stage:st.id, cls:clsId, n:1, prova:true, status:t.races.every(r=>r.status==='confirmada')?'confirmada':'provisoria',
      results:t.rows.filter(x=>com.has(x.id)).map(x=>{ const tie=ant===x.rank; ant=x.rank; return {e:x.id,tie}; })}; }).filter(Boolean);
  if(!races.length) return null;
  return {races, ...scoreSeries([...entriesWithResult(races)], races, S.rules.ranking)};
}
function rankingTable(clsId, par=false, grupo){
  if(cruDe(clsId)) return CRU.ranking(grupo);
  if(MOD==='cru') return rankingPorProva(clsId);
  const ps=parStages(); const rs=racesOf(clsId).filter(r=>pontua(stage(r.stage))&&(!par||ps.includes(r.stage))); if(!rs.length) return null;
  const ids=entriesWithResult(rs);
  Object.entries(S.present).forEach(([stId,p])=>{ if(!pontua(stage(stId))||(par&&!ps.includes(stId))) return; S.entries[clsId].forEach(e=>{ if(p[e.id]) ids.add(e.id); }); });
  return {races:rs, ...scoreSeries([...ids], rs, S.rules.ranking, true)};
}
const entryById = (clsId,id) => S.entries[clsId].find(e=>e.id===id) || {name:'?',sail:'',club:'',cats:[]};

/* ---------- estado da sessão ---------- */
const V = {route:'inicio', rk:'ca', cls:(S.classes[0]||{}).id, cat:'', stage:null, hseason:0, hcls:null, role:'public', club:null, sec:'chegadas', editor:null, msg:null};
const CAP = {user:null, artifact:null, assets:null, sample:null, me:null, names:{}};
function stageStatus(st){ const rs=S.races.filter(r=>r.stage===st.id); if(!rs.length) return st.imported?'b-none':'b-none';
  return rs.every(r=>r.status==='confirmada')?'b-conf':'b-prov'; }
function stageStatusTxt(st){ const rs=S.races.filter(r=>r.stage===st.id); if(!rs.length) return st.note||'Por realizar';
  return rs.every(r=>r.status==='confirmada')?'Confirmada':'Provisória'; }
V.stage = ((S.stages.find(s=>S.races.some(r=>r.stage===s.id))||S.stages[0])||{}).id;

/* ---------- vistas públicas ---------- */
function header(){
  const items=[['inicio','Início'],['etapas','Etapas'],['documentos','Documentos'],['ranking','Ranking'],['historico','Histórico']];
  if(V.role!=='public'||CAP.gas) items.push(['clubes','A minha conta']);
  return `${window.APPM&&APPM.troca?APPM.troca():''}<header class="top"><div class="wrap"><a class="home" href="#inicio" title="Página inicial" onclick="if((location.hash||'#inicio')==='#inicio')window.scrollTo(0,0)"><img src="${S.logo}" alt="ARVS"><div class="brand">Campeonato do Algarve<small>Associação Regional de Vela do Sul</small></div></a>
  <nav>${items.map(([h,t])=>`<a href="#${h}" ${V.route===h?'aria-current="page"':''}>${t}</a>`).join('')}${window.APPM&&APPM.botao?APPM.botao():''}</nav>${CAP.gas&&CAP.code&&V.role!=='public'?`<div class="sess"><span>${esc(CAP.me||'')}</span>${gerirComo()}${['admin','club','coach','juiz','athlete'].includes(V.role)?'<button type="button" data-act="contau">Dados da conta</button>':''}<button type="button" data-act="gassair">Terminar sessão</button></div>`:''}</div></header>`;
}
/* Mapa do Algarve: limites dos concelhos da CAOP (DGT), EPSG:3763 simplificado a ~200 m; 1 unidade ≈ 150 m */
const MAP={"kmPx": 6.639, "W": 1000, "H": 528.4, "mun": {"ALBUFEIRA": "M541,353L515,344L510,341L507,341L500,343L496,342L488,343L487,345L481,345L478,347L473,344L466,344L463,346L463,348L457,350L454,350L447,354L442,353L437,354L436,352L433,352L421,342L421,338L423,333L423,330L428,322L429,315L434,303L440,302L447,302L448,301L453,301L454,303L458,304L461,301L464,301L466,300L469,301L472,298L474,295L472,290L469,287L469,279L470,279L470,276L471,273L471,266L473,266L473,263L475,262L477,256L478,248L479,248L484,248L484,249L488,250L489,251L493,252L497,255L504,257L509,259L517,260L518,262L518,266L521,270L523,268L525,272L524,276L522,278L522,281L520,281L518,288L518,290L515,294L515,297L515,300L510,302L508,304L506,306L509,309L511,309L506,316L502,313L500,313L500,318L503,322L505,323L506,326L509,328L513,327L516,328L525,328L526,329L523,331L522,333L523,335L540,352Z", "ALCOUTIM": "M947,133L934,132L933,134L930,133L929,134L926,133L926,134L922,133L919,129L916,129L915,127L912,124L909,126L908,130L905,129L904,125L901,122L899,123L897,125L894,121L891,123L890,119L887,119L886,120L883,116L880,118L877,118L877,121L872,121L873,117L871,116L870,117L870,120L866,124L865,123L863,125L861,125L860,128L855,127L853,129L851,130L847,128L843,129L842,131L842,136L843,135L845,138L845,142L843,145L842,151L841,150L839,153L835,157L838,162L837,163L834,162L832,162L834,166L830,168L829,171L831,172L830,177L831,179L830,182L832,188L833,195L829,201L825,202L824,204L819,199L818,200L814,199L814,200L810,202L808,204L806,203L805,199L803,198L801,193L803,191L798,190L793,187L789,186L784,187L778,186L775,184L777,177L775,173L776,168L775,165L769,164L768,158L766,157L765,153L761,149L763,147L761,145L761,142L759,140L760,137L755,134L755,131L753,128L750,129L748,127L746,128L744,125L739,124L738,125L732,128L730,130L728,129L724,131L722,130L717,131L711,129L709,127L705,127L701,128L693,124L689,126L689,124L688,122L686,124L686,121L680,115L682,111L686,107L683,106L679,103L680,101L681,100L679,96L679,93L677,95L676,93L678,90L679,87L682,88L688,89L690,84L694,83L695,86L697,86L700,85L699,80L702,76L708,77L710,76L714,77L718,73L718,68L721,67L719,72L721,74L727,71L727,69L732,66L735,63L736,60L740,62L746,58L747,56L749,54L752,53L754,54L755,52L753,51L753,48L756,48L756,50L760,53L764,51L765,49L767,48L765,47L767,45L769,46L772,45L773,41L776,41L776,44L779,44L781,41L782,41L784,37L787,39L791,39L793,37L804,37L806,34L810,37L814,34L817,38L820,37L819,40L821,40L822,42L823,42L826,38L830,39L832,42L837,44L838,46L842,42L841,38L843,39L844,37L850,37L853,35L854,31L852,29L857,26L860,28L862,25L864,18L865,17L871,19L871,22L875,21L876,20L878,21L881,19L882,23L884,23L884,20L888,21L891,21L894,19L895,17L896,19L899,17L900,19L901,18L903,21L908,22L912,21L915,24L914,29L915,33L918,39L921,41L925,42L928,44L930,48L927,53L927,59L929,65L934,71L935,74L933,81L933,85L934,90L936,93L941,97L940,100L933,101L931,103L932,106L938,110L941,112L944,118Z", "ALJEZUR": "M214,112L213,114L216,117L216,122L217,125L219,126L217,129L218,132L216,134L216,136L215,135L211,134L208,137L207,136L207,139L208,141L207,145L203,141L200,140L199,144L204,149L205,151L204,154L199,154L198,156L196,157L195,160L195,163L197,166L191,166L188,166L189,170L187,174L183,174L182,176L179,177L177,178L176,180L179,185L180,188L182,191L181,192L180,195L181,201L179,205L179,208L180,210L179,216L172,218L173,231L172,233L172,236L171,239L168,241L166,241L166,244L163,244L162,246L159,247L157,246L157,250L158,251L157,253L153,255L155,261L153,263L149,268L146,269L144,269L141,270L138,269L133,272L134,275L125,279L122,283L118,284L117,284L113,285L110,289L107,291L105,290L103,291L96,291L95,295L93,296L91,293L89,295L88,294L84,292L83,293L81,291L79,291L79,288L81,287L83,283L83,280L80,277L79,277L80,273L78,271L79,268L79,265L75,262L79,259L83,259L88,254L91,248L93,245L97,237L97,236L103,224L106,217L109,207L108,202L105,197L106,194L107,192L105,188L100,189L99,188L102,185L100,178L102,178L102,177L100,173L100,169L103,169L108,161L111,155L115,152L116,148L117,149L119,147L118,144L119,143L121,142L125,132L126,128L128,128L130,123L136,111L136,109L138,106L141,100L141,89L143,84L148,80L148,82L152,86L153,85L157,86L159,85L163,85L165,86L168,87L168,89L170,90L174,88L175,90L174,91L174,94L175,95L177,93L178,94L175,97L175,100L179,100L181,101L182,104L182,109L184,115L187,113L190,114L190,111L193,113L195,112L196,114L200,112L201,114L204,114L205,112L211,115L213,111Z", "CASTRO MARIM": "M947,133L947,140L946,145L942,150L942,154L945,162L945,168L944,173L945,180L948,187L948,192L950,196L956,203L955,207L950,215L949,219L950,224L957,230L961,239L962,243L961,251L958,249L956,249L955,251L957,255L955,259L951,259L950,257L947,256L944,256L943,259L943,262L941,265L938,265L934,267L931,266L930,265L928,266L927,269L926,273L929,277L909,282L907,283L907,280L903,274L904,272L901,269L899,268L898,265L894,263L891,255L890,246L890,244L889,241L889,236L889,231L888,229L890,223L889,218L890,216L888,216L886,217L885,216L883,217L878,217L876,219L876,221L873,220L870,221L868,220L868,217L867,216L862,218L859,216L857,213L856,212L854,209L853,210L849,207L847,207L847,203L844,201L843,201L842,197L837,195L833,195L832,188L830,182L831,179L830,177L831,172L829,171L830,168L834,166L832,162L834,162L837,163L838,162L835,157L839,153L841,150L842,151L843,145L845,142L845,138L843,135L842,136L842,131L843,129L847,128L851,130L853,129L855,127L860,128L861,125L863,125L865,123L866,124L870,120L870,117L871,116L873,117L872,121L877,121L877,118L880,118L883,116L886,120L887,119L890,119L891,123L894,121L897,125L899,123L901,122L904,125L905,129L908,130L909,126L912,124L915,127L916,129L919,129L922,133L926,134L926,133L929,134L930,133L933,134L934,132Z", "FARO": "M650,301L653,303L653,307L659,308L659,307L663,307L664,309L667,309L666,311L671,315L677,314L677,315L681,314L681,313L688,313L690,310L693,310L693,308L699,310L702,312L703,311L705,314L707,314L710,316L711,325L709,327L708,330L711,331L713,333L715,332L717,335L717,338L715,342L713,342L712,347L709,347L710,349L704,351L700,356L694,357L691,357L690,355L687,357L686,354L683,354L681,362L684,371L683,374L682,383L683,390L686,396L686,399L691,399L692,402L697,402L700,406L703,409L706,409L717,403L721,403L725,404L729,406L725,410L721,412L708,419L695,427L691,434L686,435L679,435L674,434L662,430L656,429L647,424L646,422L641,420L636,417L625,407L616,400L623,397L623,394L626,392L625,388L626,386L625,380L623,377L621,376L621,369L622,367L627,370L628,368L629,363L627,361L634,360L636,357L635,356L637,354L636,352L634,349L634,346L630,346L631,341L630,339L623,338L620,340L619,335L617,334L615,329L612,326L613,323L616,318L624,316L623,314L628,313L630,309L633,310L634,306L639,304L640,304L641,300L643,301Z", "LAGOA": "M398,332L393,334L393,335L390,335L385,337L382,341L379,340L378,341L370,342L369,343L367,343L363,344L360,344L356,343L354,344L350,342L348,340L341,339L335,336L334,335L329,333L324,333L324,332L319,333L311,329L309,330L309,326L304,327L307,323L306,320L305,313L302,308L304,303L311,301L317,297L318,295L318,288L319,286L322,286L327,283L329,277L331,277L335,277L342,275L344,277L348,289L349,290L346,292L347,297L350,296L355,298L359,300L360,302L367,299L369,299L371,302L373,302L379,300L382,297L389,295L391,299L389,302L392,310L392,317L388,318L388,322L391,326L397,330Z", "LAGOS": "M213,249L215,252L216,256L219,257L220,259L223,259L225,260L225,263L228,266L232,265L232,268L233,269L234,273L233,274L236,283L241,288L243,295L247,297L247,301L249,302L248,305L249,310L250,313L250,318L250,317L238,319L232,322L227,325L222,330L221,332L221,335L222,336L221,340L221,342L222,344L221,348L219,346L211,344L202,344L196,345L190,343L186,343L180,346L176,350L175,350L170,352L169,352L164,353L160,354L158,351L155,339L156,335L159,334L157,333L155,331L157,330L156,325L155,325L152,320L146,316L146,310L144,309L143,312L140,312L137,312L134,306L134,301L130,302L124,300L120,295L117,296L113,292L114,288L116,287L117,284L118,284L122,283L125,279L134,275L133,272L138,269L141,270L144,269L146,269L149,268L153,263L155,261L153,255L157,253L158,251L157,250L157,246L159,247L162,246L163,244L166,244L166,241L168,241L171,239L174,238L177,242L178,241L180,243L185,242L186,238L188,237L193,239L193,233L196,235L199,234L203,236L206,239L207,243L206,248L208,251L209,252Z", "LOULÉ": "M680,101L679,103L683,106L686,107L682,111L680,115L686,121L686,124L686,126L687,128L686,132L684,135L680,143L675,145L675,149L677,151L677,155L673,159L673,162L672,169L669,170L668,172L666,173L667,177L667,180L671,183L672,185L672,188L675,189L677,189L678,191L685,198L683,199L682,204L678,204L674,207L675,211L677,211L679,216L675,219L669,220L667,222L669,223L666,224L666,226L668,228L668,232L671,236L668,238L669,243L667,245L668,251L666,250L663,250L660,248L661,246L659,240L653,243L647,244L642,248L643,253L641,256L637,257L636,261L639,264L640,268L642,268L644,272L644,276L642,278L643,284L642,286L647,286L648,291L648,295L650,301L643,301L641,300L640,304L639,304L634,306L633,310L630,309L628,313L623,314L624,316L616,318L613,323L612,326L615,329L617,334L619,335L620,340L623,338L630,339L631,341L630,346L634,346L634,349L636,352L637,354L635,356L636,357L634,360L627,361L629,363L628,368L627,370L622,367L621,369L621,376L623,377L625,380L626,386L625,388L626,392L623,394L623,397L616,400L594,385L582,375L569,366L559,360L550,356L541,353L540,352L523,335L522,333L523,331L526,329L525,328L516,328L513,327L509,328L506,326L505,323L503,322L500,318L500,313L502,313L506,316L511,309L509,309L506,306L508,304L510,302L515,300L515,297L515,294L518,290L518,288L520,281L522,281L522,278L524,276L525,272L523,268L521,270L518,266L518,262L517,260L509,259L504,257L497,255L493,252L489,251L488,250L484,249L484,248L479,248L480,234L482,228L484,227L483,223L485,223L487,218L487,216L489,214L489,210L494,205L497,199L499,197L500,194L504,195L506,194L511,191L508,186L503,180L502,174L499,173L499,169L503,166L506,162L504,159L505,156L508,155L510,156L513,157L515,159L516,159L523,162L525,161L528,163L534,162L537,163L539,164L543,163L549,165L552,165L553,167L559,165L563,167L567,165L571,167L571,169L577,172L580,168L582,168L587,162L589,161L586,160L590,159L591,157L594,157L593,155L596,155L593,152L597,150L599,150L598,148L599,146L603,148L606,145L605,144L607,142L608,143L611,142L612,140L612,143L614,144L616,139L620,141L621,139L620,137L618,136L619,134L616,136L615,135L616,133L614,130L612,131L613,128L615,127L616,124L613,124L613,121L615,118L615,115L623,116L626,114L626,112L624,108L628,108L629,110L632,111L636,106L638,105L641,106L642,110L650,105L651,107L650,110L657,108L659,103L662,104L661,107L666,105L669,105L668,109L671,108L672,104L673,103L673,99L675,99Z", "MONCHIQUE": "M348,132L351,132L356,135L363,140L365,140L368,145L367,149L365,150L368,156L364,158L363,161L361,162L360,164L361,167L364,168L362,173L357,173L358,177L354,178L353,180L359,187L358,188L359,192L357,192L358,196L357,197L353,197L351,194L349,195L348,197L343,197L341,200L339,200L334,202L333,207L336,208L336,210L334,212L332,212L332,214L329,216L325,222L322,222L323,226L320,228L315,226L314,225L316,224L315,223L313,224L311,222L306,220L304,223L302,223L300,222L297,222L293,225L291,226L287,222L284,222L284,225L283,223L281,224L279,223L276,222L274,218L269,215L268,212L269,207L267,205L266,201L264,202L263,209L260,210L258,205L254,208L252,206L250,201L248,204L250,208L249,211L246,212L244,214L245,216L243,220L244,224L243,229L239,233L236,238L232,236L232,231L233,228L230,228L230,225L225,224L224,225L223,229L220,230L223,232L219,242L215,241L213,243L214,246L213,249L209,252L208,251L206,248L207,243L206,239L203,236L199,234L196,235L193,233L193,239L188,237L186,238L185,242L180,243L178,241L177,242L174,238L171,239L172,236L172,233L173,231L172,218L179,216L180,210L179,208L179,205L181,201L180,195L181,192L182,191L180,188L179,185L176,180L177,178L179,177L182,176L183,174L187,174L189,170L188,166L191,166L197,166L195,163L195,160L196,157L198,156L199,154L204,154L205,151L204,149L199,144L200,140L203,141L207,145L208,141L207,139L207,136L208,137L211,134L215,135L216,136L216,134L218,132L217,129L219,126L217,125L216,122L216,117L213,114L214,112L215,114L217,112L218,110L219,112L221,111L222,113L225,111L228,113L228,115L231,121L231,123L233,123L236,124L234,127L236,127L237,130L240,130L241,128L243,122L246,120L248,114L251,111L257,110L261,112L263,110L269,110L272,110L277,106L279,103L283,106L298,117L300,120L302,120L310,126L312,126L313,128L315,127L315,124L317,123L320,124L325,123L330,125L333,124L335,126L339,128L344,130Z", "OLHÃO": "M779,367L771,373L764,378L752,386L745,391L739,396L735,398L736,400L729,406L729,406L725,404L721,403L717,403L706,409L703,409L700,406L697,402L692,402L691,399L686,399L686,396L683,390L682,383L683,374L684,371L681,362L683,354L686,354L687,357L690,355L691,357L694,357L700,356L704,351L710,349L709,347L712,347L713,342L715,342L717,338L717,335L715,332L713,333L711,331L708,330L709,327L711,325L710,316L718,316L720,317L721,314L723,314L725,313L726,315L728,314L736,312L739,313L743,310L747,313L752,311L757,311L756,313L759,321L760,326L759,332L760,333L761,338L763,343L764,347L767,353L770,358L774,361Z", "PORTIMÃO": "M302,223L303,225L303,228L301,230L300,233L301,236L304,237L308,235L308,241L310,242L308,245L308,248L309,249L308,254L310,258L313,259L313,262L316,264L321,264L323,265L327,270L330,274L329,277L327,283L322,286L319,286L318,288L318,295L317,297L311,301L304,303L302,308L305,313L306,320L307,323L304,327L303,327L303,322L300,320L296,321L286,319L283,319L281,321L277,321L273,319L267,317L260,316L253,316L250,318L250,313L249,310L248,305L249,302L247,301L247,297L243,295L241,288L236,283L233,274L234,273L233,269L232,268L232,265L228,266L225,263L225,260L223,259L220,259L219,257L216,256L215,252L213,249L214,246L213,243L215,241L219,242L223,232L220,230L223,229L224,225L225,224L230,225L230,228L233,228L232,231L232,236L236,238L239,233L243,229L244,224L243,220L245,216L244,214L246,212L249,211L250,208L248,204L250,201L252,206L254,208L258,205L260,210L263,209L264,202L266,201L267,205L269,207L268,212L269,215L274,218L276,222L279,223L281,224L283,223L284,225L284,222L287,222L291,226L293,225L297,222L300,222Z", "SÃO BRÁS DE ALPORTEL": "M721,314L720,317L718,316L710,316L707,314L705,314L703,311L702,312L699,310L693,308L693,310L690,310L688,313L681,313L681,314L677,315L677,314L671,315L666,311L667,309L664,309L663,307L659,307L659,308L653,307L653,303L650,301L648,295L648,291L647,286L642,286L643,284L642,278L644,276L644,272L642,268L640,268L639,264L636,261L637,257L641,256L643,253L642,248L647,244L653,243L659,240L661,246L660,248L663,250L666,250L668,251L667,245L669,243L668,238L671,236L668,232L668,228L666,226L666,224L669,223L667,222L669,220L675,219L679,216L684,215L688,218L691,212L694,212L695,210L699,212L700,210L708,216L708,217L713,216L715,219L718,216L720,215L725,218L726,216L733,215L736,216L737,215L741,217L741,219L742,220L741,226L738,228L737,230L735,232L735,234L734,238L732,237L730,239L730,243L726,245L725,246L722,246L721,247L719,246L717,247L716,249L717,252L720,253L719,257L717,258L719,261L723,265L722,266L718,267L716,265L710,264L711,267L708,268L710,270L708,275L710,275L712,279L715,280L717,283L715,286L716,286L715,289L717,294L717,297L713,299L713,301L715,302L715,306L717,307L718,309L722,310Z", "SILVES": "M505,156L504,159L506,162L503,166L499,169L499,173L502,174L503,180L508,186L511,191L506,194L504,195L500,194L499,197L497,199L494,205L489,210L489,214L487,216L487,218L485,223L483,223L484,227L482,228L480,234L479,248L478,248L477,256L475,262L473,263L473,266L471,266L471,273L470,276L470,279L469,279L469,287L472,290L474,295L472,298L469,301L466,300L464,301L461,301L458,304L454,303L453,301L448,301L447,302L440,302L434,303L429,315L428,322L423,330L423,333L421,338L421,342L413,337L406,334L398,332L397,330L391,326L388,322L388,318L392,317L392,310L389,302L391,299L389,295L382,297L379,300L373,302L371,302L369,299L367,299L360,302L359,300L355,298L350,296L347,297L346,292L349,290L348,289L344,277L342,275L335,277L331,277L329,277L330,274L327,270L323,265L321,264L316,264L313,262L313,259L310,258L308,254L309,249L308,248L308,245L310,242L308,241L308,235L304,237L301,236L300,233L301,230L303,228L303,225L302,223L304,223L306,220L311,222L313,224L315,223L316,224L314,225L315,226L320,228L323,226L322,222L325,222L329,216L332,214L332,212L334,212L336,210L336,208L333,207L334,202L339,200L341,200L343,197L348,197L349,195L351,194L353,197L357,197L358,196L357,192L359,192L358,188L359,187L353,180L354,178L358,177L357,173L362,173L364,168L361,167L360,164L361,162L363,161L364,158L368,156L365,150L367,149L368,145L365,140L363,140L356,135L351,132L348,132L350,130L350,125L353,122L354,125L356,123L363,125L367,120L368,117L367,111L366,108L366,105L369,106L370,104L369,101L371,98L376,98L376,95L380,95L380,93L383,94L384,92L388,94L389,91L392,94L397,93L399,92L400,89L401,90L406,88L405,92L410,91L414,94L415,92L418,88L420,91L421,95L425,93L428,84L429,84L431,86L431,88L433,89L438,89L438,87L442,88L442,90L448,90L452,95L451,100L453,104L457,105L460,107L453,111L454,116L453,118L454,122L456,121L458,124L460,124L461,122L463,122L469,124L471,129L474,130L475,132L478,134L480,137L483,136L486,140L493,146L497,146L499,147L497,149L500,153Z", "TAVIRA": "M833,195L837,195L842,197L843,201L844,201L847,203L847,207L849,207L853,210L854,209L856,212L857,213L859,216L862,218L867,216L868,217L868,220L870,228L869,235L868,242L869,251L869,261L868,263L869,268L867,271L867,276L866,278L869,286L868,295L869,297L867,301L870,302L867,302L851,312L842,320L842,322L839,325L829,334L823,338L813,345L803,351L787,361L779,367L774,361L770,358L767,353L764,347L763,343L761,338L760,333L759,332L760,326L759,321L756,313L757,311L752,311L747,313L743,310L739,313L736,312L728,314L726,315L725,313L723,314L721,314L722,310L718,309L717,307L715,306L715,302L713,301L713,299L717,297L717,294L715,289L716,286L715,286L717,283L715,280L712,279L710,275L708,275L710,270L708,268L711,267L710,264L716,265L718,267L722,266L723,265L719,261L717,258L719,257L720,253L717,252L716,249L717,247L719,246L721,247L722,246L725,246L726,245L730,243L730,239L732,237L734,238L735,234L735,232L737,230L738,228L741,226L742,220L741,219L741,217L737,215L736,216L733,215L726,216L725,218L720,215L718,216L715,219L713,216L708,217L708,216L700,210L699,212L695,210L694,212L691,212L688,218L684,215L679,216L677,211L675,211L674,207L678,204L682,204L683,199L685,198L678,191L677,189L675,189L672,188L672,185L671,183L667,180L667,177L666,173L668,172L669,170L672,169L673,162L673,159L677,155L677,151L675,149L675,145L680,143L684,135L686,132L687,128L686,126L686,124L688,122L689,124L689,126L693,124L701,128L705,127L709,127L711,129L717,131L722,130L724,131L728,129L730,130L732,128L738,125L739,124L744,125L746,128L748,127L750,129L753,128L755,131L755,134L760,137L759,140L761,142L761,145L763,147L761,149L765,153L766,157L768,158L769,164L775,165L776,168L775,173L777,177L775,184L778,186L784,187L789,186L793,187L798,190L803,191L801,193L803,198L805,199L806,203L808,204L810,202L814,200L814,199L818,200L819,199L824,204L825,202L829,201Z", "VILA DO BISPO": "M160,354L156,355L153,356L152,359L149,360L145,358L138,357L135,358L128,359L123,361L120,361L111,366L110,370L107,373L105,375L101,372L99,374L97,372L95,374L93,373L92,375L88,374L87,379L82,384L81,388L78,388L76,389L73,389L68,392L66,398L70,397L68,401L66,404L64,402L59,402L56,405L57,410L54,410L54,406L56,403L55,399L53,398L48,389L47,389L47,387L45,386L43,387L40,386L35,385L35,389L33,392L31,387L30,390L28,387L33,381L31,381L35,377L38,373L37,371L35,369L36,369L38,364L44,357L44,355L46,355L49,351L48,347L47,345L48,344L49,341L50,339L51,336L53,335L53,334L56,333L58,329L61,327L65,322L66,316L69,312L70,307L73,305L74,301L73,298L75,298L77,295L77,292L79,291L81,291L83,293L84,292L88,294L89,295L91,293L93,296L95,295L96,291L103,291L105,290L107,291L110,289L113,285L117,284L116,287L114,288L113,292L117,296L120,295L124,300L130,302L134,301L134,306L137,312L140,312L143,312L144,309L146,310L146,316L152,320L155,325L156,325L157,330L155,331L157,333L159,334L156,335L155,339L158,351Z", "VILA REAL DE SANTO ANTÓNIO": "M961,251L958,249L956,249L955,251L957,255L955,259L951,259L950,257L947,256L944,256L943,259L943,262L941,265L938,265L934,267L931,266L930,265L928,266L927,269L926,273L929,277L937,276L942,276L959,278L967,280L969,286L973,283L969,277L965,271L963,256ZM907,283L898,287L887,294L878,298L870,302L867,301L869,297L868,295L869,286L866,278L867,276L867,271L869,268L868,263L869,261L869,251L868,242L869,235L870,228L868,220L870,221L873,220L876,221L876,219L878,217L883,217L885,216L886,217L888,216L890,216L889,218L890,223L888,229L889,231L889,236L889,241L890,244L890,246L891,255L894,263L898,265L899,268L901,269L904,272L903,274L907,280Z"}, "outline": "M128,359L123,361L120,361L111,366L110,370L107,373L105,375L101,372L99,374L97,372L95,374L93,373L92,375L88,374L87,379L82,384L81,388L78,388L76,389L73,389L68,392L66,398L70,397L68,401L66,404L64,402L59,402L56,405L57,410L54,410L54,406L56,403L55,399L53,398L48,389L47,389L47,387L45,386L43,387L40,386L35,385L35,389L33,392L31,387L30,390L28,387L33,381L31,381L35,377L38,373L37,371L35,369L36,369L38,364L44,357L44,355L46,355L49,351L48,347L47,345L48,344L49,341L50,339L51,336L53,335L53,334L56,333L58,329L61,327L65,322L66,316L69,312L70,307L73,305L74,301L73,298L75,298L77,295L77,292L79,291L79,288L81,287L83,283L83,280L80,277L79,277L80,273L78,271L79,268L79,265L75,262L79,259L83,259L88,254L91,248L93,245L97,237L97,236L103,224L106,217L109,207L108,202L105,197L106,194L107,192L105,188L100,189L99,188L102,185L100,178L102,178L102,177L100,173L100,169L103,169L108,161L111,155L115,152L116,148L117,149L119,147L118,144L119,143L121,142L125,132L126,128L128,128L130,123L136,111L136,109L138,106L141,100L141,89L143,84L148,80L148,82L152,86L153,85L157,86L159,85L163,85L165,86L168,87L168,89L170,90L174,88L175,90L174,91L174,94L175,95L177,93L178,94L175,97L175,100L179,100L181,101L182,104L182,109L184,115L187,113L190,114L190,111L193,113L195,112L196,114L200,112L201,114L204,114L205,112L211,115L213,111L214,112L215,114L217,112L218,110L219,112L221,111L222,113L225,111L228,113L228,115L231,121L231,123L233,123L236,124L234,127L236,127L237,130L240,130L241,128L243,122L246,120L248,114L251,111L257,110L261,112L263,110L269,110L272,110L277,106L279,103L283,106L298,117L300,120L302,120L310,126L312,126L313,128L315,127L315,124L317,123L320,124L325,123L330,125L333,124L335,126L339,128L344,130L348,132L350,130L350,125L353,122L354,125L356,123L363,125L367,120L368,117L367,111L366,108L366,105L369,106L370,104L369,101L371,98L376,98L376,95L380,95L380,93L383,94L384,92L388,94L389,91L392,94L397,93L399,92L400,89L401,90L406,88L405,92L410,91L414,94L415,92L418,88L420,91L421,95L425,93L428,84L429,84L431,86L431,88L433,89L438,89L438,87L442,88L442,90L448,90L452,95L451,100L453,104L457,105L460,107L453,111L454,116L453,118L454,122L456,121L458,124L460,124L461,122L463,122L469,124L471,129L474,130L475,132L478,134L480,137L483,136L486,140L493,146L497,146L499,147L497,149L500,153L505,156L508,155L510,156L513,157L515,159L516,159L523,162L525,161L528,163L534,162L537,163L539,164L543,163L549,165L552,165L553,167L559,165L563,167L567,165L571,167L571,169L577,172L580,168L582,168L587,162L589,161L586,160L590,159L591,157L594,157L593,155L596,155L593,152L597,150L599,150L598,148L599,146L603,148L606,145L605,144L607,142L608,143L611,142L612,140L612,143L614,144L616,139L620,141L621,139L620,137L618,136L619,134L616,136L615,135L616,133L614,130L612,131L613,128L615,127L616,124L613,124L613,121L615,118L615,115L623,116L626,114L626,112L624,108L628,108L629,110L632,111L636,106L638,105L641,106L642,110L650,105L651,107L650,110L657,108L659,103L662,104L661,107L666,105L669,105L668,109L671,108L672,104L673,103L673,99L675,99L680,101L681,100L679,96L679,93L677,95L676,93L678,90L679,87L682,88L688,89L690,84L694,83L695,86L697,86L700,85L699,80L702,76L708,77L710,76L714,77L718,73L718,68L721,67L719,72L721,74L727,71L727,69L732,66L735,63L736,60L740,62L746,58L747,56L749,54L752,53L754,54L755,52L753,51L753,48L756,48L756,50L760,53L764,51L765,49L767,48L765,47L767,45L769,46L772,45L773,41L776,41L776,44L779,44L781,41L782,41L784,37L787,39L791,39L793,37L804,37L806,34L810,37L814,34L817,38L820,37L819,40L821,40L822,42L823,42L826,38L830,39L832,42L837,44L838,46L842,42L841,38L843,39L844,37L850,37L853,35L854,31L852,29L857,26L860,28L862,25L864,18L865,17L871,19L871,22L875,21L876,20L878,21L881,19L882,23L884,23L884,20L888,21L891,21L894,19L895,17L896,19L899,17L900,19L901,18L903,21L908,22L912,21L915,24L914,29L915,33L918,39L921,41L925,42L928,44L930,48L927,53L927,59L929,65L934,71L935,74L933,81L933,85L934,90L936,93L941,97L940,100L933,101L931,103L932,106L938,110L941,112L944,118L947,133L947,140L946,145L942,150L942,154L945,162L945,168L944,173L945,180L948,187L948,192L950,196L956,203L955,207L950,215L949,219L950,224L957,230L961,239L962,243L961,251L963,256L965,271L969,277L973,283L969,286L967,280L959,278L942,276L937,276L929,277L909,282L907,283L898,287L887,294L878,298L870,302L867,302L851,312L842,320L842,322L839,325L829,334L823,338L813,345L803,351L787,361L779,367L771,373L764,378L752,386L745,391L739,396L735,398L736,400L729,406L729,406L725,410L721,412L708,419L695,427L691,434L686,435L679,435L674,434L662,430L656,429L647,424L646,422L641,420L636,417L625,407L616,400L594,385L582,375L569,366L559,360L550,356L541,353L515,344L510,341L507,341L500,343L496,342L488,343L487,345L481,345L478,347L473,344L466,344L463,346L463,348L457,350L454,350L447,354L442,353L437,354L436,352L433,352L421,342L413,337L406,334L398,332L393,334L393,335L390,335L385,337L382,341L379,340L378,341L370,342L369,343L367,343L363,344L360,344L356,343L354,344L350,342L348,340L341,339L335,336L334,335L329,333L324,333L324,332L319,333L311,329L309,330L309,326L304,327L303,327L303,322L300,320L296,321L286,319L283,319L281,321L277,321L273,319L267,317L260,316L253,316L250,318L250,317L238,319L232,322L227,325L222,330L221,332L221,335L222,336L221,340L221,342L222,344L221,348L219,346L211,344L202,344L196,345L190,343L186,343L180,346L176,350L175,350L170,352L169,352L164,353L160,354L156,355L153,356L152,359L149,360L145,358L138,357L135,358Z", "neigh": "M951,277L929,277L938,276ZM969,277L965,271L961,239L958,230L949,222L950,215L956,204L949,194L944,177L946,165L942,152L947,140L945,118L939,110L931,105L932,102L940,100L942,97L934,90L935,73L928,61L927,54L930,47L926,42L918,39L914,31L914,21L902,20L902,9L896,0L1000,0L1000,277ZM675,99L671,108L669,105L661,107L659,103L657,108L650,110L650,105L642,110L641,106L636,106L632,111L624,108L626,112L623,116L615,115L613,128L616,136L614,144L612,140L603,148L599,146L593,152L594,157L591,157L587,162L577,172L567,165L553,167L543,163L528,163L523,162L508,155L505,156L493,146L471,129L469,124L463,122L458,124L454,122L453,111L459,106L453,104L451,100L452,95L448,90L442,90L438,87L433,89L428,84L425,93L421,95L418,88L414,94L405,92L406,88L400,89L397,93L393,92L388,94L384,92L376,95L376,98L371,98L369,106L366,105L368,117L363,125L356,123L350,125L348,132L325,123L317,123L313,128L283,106L279,103L269,110L261,112L257,110L251,111L246,120L243,122L241,128L237,130L236,124L231,121L225,111L222,113L218,110L211,115L200,112L196,114L190,111L184,115L181,101L175,100L174,94L174,88L170,90L163,85L152,86L145,78L147,65L145,57L149,51L148,37L149,31L154,20L152,17L154,14L150,2L150,0L401,0L403,0L411,0L461,0L665,0L896,0L901,10L901,18L899,17L888,21L881,19L878,21L871,22L871,19L865,17L862,25L852,29L854,31L850,37L844,37L838,46L826,38L823,42L819,40L814,34L810,37L806,34L804,37L793,37L787,39L784,37L779,44L773,41L772,45L767,45L767,48L760,53L753,48L754,54L752,53L746,58L740,62L736,60L732,66L721,74L721,67L718,68L718,73L714,77L702,76L699,80L700,85L694,83L688,89L679,87L676,93L681,100Z", "lab": {"ALBUFEIRA": [478.5, 308.9], "ALCOUTIM": [820.0, 97.4], "ALJEZUR": [144.1, 187.1], "CASTRO MARIM": [900.0, 190.7], "FARO": [664.1, 366.4], "LAGOA": [348.3, 314.5], "LAGOS": [186.4, 294.5], "LOULÉ": [588.0, 241.6], "MONCHIQUE": [267.3, 173.9], "OLHÃO": [727.7, 361.4], "PORTIMÃO": [272.0, 265.7], "SÃO BRÁS DE ALPORTEL": [687.2, 263.1], "SILVES": [411.9, 208.2], "TAVIRA": [773.4, 241.1], "VILA DO BISPO": [94.3, 342.2], "VILA REAL DE SANTO ANTÓNIO": [899.0, 263.1]}, "clubs": {"CVLAGOS": [221.6, 330.7], "CNPORTIMÃO": [303.7, 314.1], "ICMPORTIMÃO": [300, 262], "VELASOLIDARIA": [256, 280], "CIMAV": [545.9, 353.7], "CAPABLEPLANET": [574, 312], "MYCALBUFEIRA": [459.4, 347.4], "GCNFARO": [653.4, 397.8], "GNOLHÃO": [710.4, 389.5], "CNFUZETA": [765.5, 366.8], "CNTAVIRA": [824.0, 315.4], "ANGUADIANA": [959.9, 262.2]}};
/* Mapa do Algarve (concelhos CAOP, EPSG:3763 simplificado) — exemplo */
const MUN_NAME={'ALBUFEIRA':'Albufeira','ALCOUTIM':'Alcoutim','ALJEZUR':'Aljezur','CASTRO MARIM':'Castro Marim','FARO':'Faro','LAGOA':'Lagoa','LAGOS':'Lagos','LOULÉ':'Loulé','MONCHIQUE':'Monchique','OLHÃO':'Olhão','PORTIMÃO':'Portimão','SÃO BRÁS DE ALPORTEL':'São Brás|de Alportel','SILVES':'Silves','TAVIRA':'Tavira','VILA DO BISPO':'Vila do|Bispo','VILA REAL DE SANTO ANTÓNIO':'V. R. de|St.º António'};
const MUN_LAB={'FARO':[668,352],'OLHÃO':[735,345],'LAGOA':[378,302],'VILA REAL DE SANTO ANTÓNIO':[905,232],'VILA DO BISPO':[116,322],'PORTIMÃO':[275,226],'LAGOS':[182,282],'ALBUFEIRA':[470,302]};
const SIGLA={CNFUZETA:'CNF'};
/* logótipos usados no mapa enquanto o clube não tiver logótipo carregado no servidor */
const LOGO_BASE={CAPABLEPLANET:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACgCAIAAAAErfB6AAAvMUlEQVR42u1dd3hUVdo/7c6k994LAQKB0DvSRBER7F0UG4iurrrSreu6FhQQcF3XtYPlU9aOFAGRTmghJJBGeu997r3nnO+Pd+YyBEQkFZzz8PAACZmZ+ztvf9/fiwPG3I4c59I9xPEIHAA7jgNgx3EA7DgOgB3HAbDjOAB2HAfADoAdxwGw4zgAdhwHwI7jANhxHAA7jgNgB8CO4wDYcRwAO44DYMfpzMMuljdKCcEY65zDX+NjwkcO6D1hWP9h/Xt6urnaf6cQQkqEEJJIIoQk/OVsB2P8W1+SUlJCqmobdh1K+yXp6M5DaTmFpfAlhVEhJBccIXyudywlwtj6++8cCe+FEqpzfvOUsa8+OUthTCJJCd2fkv7YP/99sqD0wp4b7uZNdxhjgjEXAv4aFuh35ZhBV40d0ic23NfLAyGk6TpGCGMMOAoppJASnj3GGCOCCTxhQgjAbzx/iaSUUkrrJcAIYYLtUScYU0oRQsXlVUdOnPzhl/07DhwrKq9CCGGMKCGcC3lO2M7257N9TIQYo5rOr7t85IqFsykhGCNCiKpqZrPpnS9+enrlx5cawPbQEoInDOt//eRRE4b1B1yllKqmw5eklBKeM8Zmk9Lq56iaxrlACAkhARgAmxCsMHamEKuahhEWQsD9gHtj/Nji8qqf9xz5auPOXYfTrDqQEm7TGWeRYCRtCErb76gV2BgjhSmqpl07aeTKxbMVxoQQhBBN102K8u2WPfNef7+6ruGSApgSAtB6uLpMmzDstqnjhibEARgWVTNwEkJSShR2ytCUV9XmFpXll5QXlVeVVtSUVdVUVNdV1dZbVM2i6hJJSgglxGxSXF2cvN3dvDxcfTzdgv19o0IDgv28I0MDvD3cjZ/WYlGllCD6cABpLsTOg6kffv3z+l+TuBAYY4KRkKdbg/NSztYronNx7aSRq5bMYZTqnDNKAd1Nuw498OybzS3qhctJdwPYgNbTzeXmqy67e/rEuKhQeKacc8BYCMkoAeWp6zy/pDw1Ky/pWObhtOzc4rKK6jq4BH/0uLk4+Xl7RoUGDOgVM7BPbHxMeFigL7yKRdWEEJQSAA6kHyG0+3Dah9/8/P0v+zVNJwRjdMqaICltcotP19KnqWv4vNddPnL103MJxpwLiSTnwsls2rDjwNy/v9XQ1AI34KIH2HhAGOObrhzzyO3TekWHAbQIIfiSlMKkWGXoeHbBhh0Hdh5KS8nMrTldgxGCCSYgUNKqFZG9eBmihZHV6AopxOn2NMDHq1/PyDGD+lw+ckB0WJDCmJRS03UAGO4ZCPTeI8ff/nz9j78mIYQYpVwIKeUZyvmsskt1zq+dNHLV4jnwMxFCqqY7O5nX/5o094W3mlosxo2/uAE2Psawfj0X3H/T6EF9QG4IIWAIGSWARHpO4abdh77bui8lI0fTwamWjDIDTsNp+uNW/xTexsVCCDmZTUMT4q4YPWjKmEERwQHg2YGbDa/DGEUIfbNlz9L316XnFCqMYoxVTTMcZOvlOt2pBnRnTBzxr2cfBtmllKiabjYpP+04MOf5Vc0tahvR7Q4AS4IJxpgL4enm8uSs62dOn+TsZNJ1LpEEJ8sQ2d2H0z7+duu2fck19Y3GM8IY6ZxfEKC/jzclBCFkqMcAH6/JowbeMmXM8MTeALNVZLnAGFFKq2vrV3/6w7tfbWhuUZ2dTBZVE0LaeVutNfOMSSNWL5lLMJISUUp0zhXG1v+aNPu5VRZVazu6XQ8wJYRQomn6+KEJL/zlrl7RYRC3YIyMp6Zp+g/b93/49c92jisVQggprArw1KPDqEP8eWusZSA9cXjiXdMnTh41QGEMpBljLKWEu7g3+cQLb61NOpZpUhSJpKbppwwFxhgjRqmm8+kThq9++qFWPvOGHQfmPL+67Zq5ywGWCGHQUWaTsuD+mx686UrGmEXVIMDXdQ7m7acdB/712Q97jpwwAieIdFFrQDHqLC9BSKu7PHF44sO3Xz1mUF8IrgxLbzYpNXUNr7237t2vNhCCIVwWUsBFVBRF0/QZE0esXDzHpDDQzIDuz3uO3P/0inZEtyslWGFU03lkSMCrf7t3/NB+FlVDUiqKwjlnjGKMD6dlL31/3abdh0DQEUK/nzzqRMUDMCuMTp8w/K8zZ/SMCoPQnBBsOPnrNu1auOyDmvpGRWEgxybFpGraNeOH/evZRygh4JmDZt6y58j9z7zZ2NwCP6Hd3qprRL/O95YZY5rOJw5PfPeFRxN7RVssqqIojFEhhcJYbX3j6x/8b/7r75/IKcAYE4KFEEIIjHE3ARgkWGGUC5Galf+/zbt1XR8YH+tkNuk6p4RIJDnnCXFRV44elJSSUVxexRgFc3P1uKGrn55rUpgQnNri3a37kmc/u6qhqbl90e0CgMFH5VzMnD5x1dMPeXu6W1TVZFKssQ0hm3cffujvq3/4Zb/OhU1QEJKo+6Brl/SWUiJKSLNF3XEwdceBYwk9IkMD/YSQGGGEka7zQF+vq8cNzS4oTc8pFEJMnzD8X8/MNZtMnAt7dB98ZmVdY1O7o9vZANuMqHzszukv/OVOKZHOOWTYFUZVTXv53S8XLfuwvKqWEiIREkY02f3QtZdmjDGjtKC0ct3m3YzSoQlxjFHOOVhfN1fnq8cNyy8pDw/2e+f5RxVGwe7qnJsUZdu+o/c/vaK+qZkS0u7odqoNNvIYL/317vtuuKLFotqCHGE2KSdOFsx//f3dR45jjDFGto8quy2uZzPMWCIkhJw+Yfjzj9wREuALoY6QwqQomq5DYkTXueFVbd2XPPvZlbUNHSK7nSrBkFoSUi6b/8Dd105qsagKoxgjLoTZpGzbf/TexcuPnyxQFCZOS+leNOjaUpOYKSwtK//nPYcH9I4OD/bXdK4wxrkgGDNmjZghuN+y58jsZ1d1kGbuVIAZpVDKfX3e/XdcM8GiamaTAjAqjH387ZZHXny7rqFJUZimaehiPhIhIYTCaEV13Tdb9sSGB/eJjdB03VryshWIFca27ku+/+kVDU0tHaSZOxVgyqiu8+cfuePe66/QdA5GSCKpMLb0/XXPrV4jpKSE6Fy/6KT2t5wvSohF1dbvOBDg4zkwvoem6ZBzFVIqjB3LzL3liVeaLWqHym4nAUwJ0Tl//O5r/zrzWouqKYwKISAN+fTKT1at+U5RGJIQ414K6BqeF8EYSfTTjoMers7DE3sLKbH1A2IXJ3NOYWlqVr7Rp3CxAgwZmdumjnvxsZmqplFKKCFcSEbpgmUfvL9uE0izrQXjEkHXvoeDUvrz3iPOZtOIxN6aziET52Q2TR41MOlYRm5RGSEdi3EHAgzojhnU962n54KfRQnRuVAYXbLi4/f/t8mkKFxw0dF3uEsxRhgRTLbtPxrk5zWoTw9V0xklmq6bTabLhiT8uH1/TX1jh2LcUQBjjIWUft4ea197ysfLXXChMAborvj42xWffGM2Kbqu2woGl+wBx4pg8ktSSkKPyF7RYVwIgommcy931/49o77ftk/TOzAF2yEAQyyLMX7n+UcH9I5RNc2kKOBefbVx54JlHzBGuc6FFJeS3T0HxgRjTdf3JJ+4ZvxQT3dX+OBCosiQAG8Pt407D1FCpLx44mBw/efeOm3W9ZMtqsYYheBh16G0Oc+vEkIiif4k6Bo+l8JobX1jdkHp9AkjpJQKY1DJHtA7NjOvKC07n1EqwNPEuFsDrChM53xQnx7LFtwPTRaEEEpIcUX1PYuWVVTXUYJtPvOfBWBbHxnNzCuKDgvs3yta5xwaQgjBw/r1/OGXfTX1jZQS2c0nGzDGggtXZ6dXnpzl5uIspaSE6jrXuXjqtf/mFpWZFEXn3OYz/1nQRbYeIELwsg+/Lq+qpYQaleAgP+9nHroNYwyxcrcGGDznh2+/un/PqOYWC6UEkpErP/l28+7DJkVRVRX9WY+UkmCSXVDyzZY9hGBo8lAYUzXtmgnDZ0wcoemcEtJ9ASYE65z3jgl74MYpmq5DO7HZpCSlZKz45FtGqa7r6M99oPT03rpNNfUN0HhklFAX3H+jt6cbFxK3qxS3v4qed++NHm4unAvwDJuaWxav+KjFoiKMhBB/Mq18ppbmGKHsgpIte5IhkhRCSClVTYsOC3rolqnWFFg3BJhgLIQcO7jvFaMHWVSNUmuZ7D9fbjh8PJsSouu8Q1vjLpKDCSFSyh+37zewJJhA3DHr+sk9o0KFlIzS7ifBGCmMPj7zWmu2WUqFscy84tVrvzfszZ8e3VPt1r8eTC0ur4KxCUoJpVQI4eHqMvfWq1sNy3QLgOECThoxYNTAeIuqEkIwJhjj5R99XdvQhJFRM/mzo2t1tQiuqWs4cCzTft4C2hyumTAssVe0pmvGoEO3ABjqfQ/fPs1IYymM7jh4bN2mXe3YAXrJHIIJQmh/SjqMzBgzzTrX3VycH7x5ipSovfJapF3EV0o5cXji0IQ4LgSU91VNW/bh1w5oz3HSsguEkAA2QggTrDDGOb9q7JDeMWEg6F0PMMYYOltvnzbeNsUlFcb2Jp/Yffg4JcQuaeU4p3XdVlTXNTQ3w1wTJPswxhIhV2en26eOg8G4rgcYxocSekROHN6fC0GwdXjr3S832sTXYXfPtGgCAK6rb7JVnLChvaWUUy8bGuDjCZmvLgYYWBBmTBrpZDYZxjg5PWd7UgrG2FZRcJwzKRtQfWNTs8ViP+AKySJV08OD/SePGtQuQkzamnkW0tPNZcqYwdZZW4QRQl9v3t3UYiEd349yESOMsaZz2/jraQeU9nWXjzw9vOwKgCFOHzkgPjosEPhvCMHVtfX/27zLIb6/l7BEXAj7uX1pOwRjKeWQvnH94qKEaKurRdoYHSGErhg9ECpfgOjGXYeKyquMoWfHOav4SokYo/alhfqm5uKySshO61w4O5kmDE9su5YmbXuX0svddeLwARAsUWsSLgkaOhxAnluInUyKSTmVkqxvaF63eTfktkBqrxw9EObb2lJ+IG3Uz8P69wr29xZCSiQxxvklFfuOpksphUN+zzlRjhDycndzc3Gxh3z9jgM1dQ0gHlLKfnFR0WFBXWaD4VqNGhCPELL1rKN9R09U1dZ3XIfRpeJDY4SQj6ebl7urvYpOycjNzCuGv+pcKAobNyTBGI/ubIC5EM5OpkHxMfb+85a9yQ78zlOCw4L8nJ1MBjljXlF5i0Xdtv8oBE6gpYckxBlxc2cDLKUM8PHq0yNSwtQVRvWNzdYEOnKI7+9nsvrFRVkZFaVECGXmFyGEdh5MBUcaBKZvbISHq0tbxlva5EXHRYa4uzrrXBBCMMYnThYUl1e1YqRqx1sPH9r6C6P27Xzo3EwWwhiPHBBvzANIKY+m5yKEcovLisqq4KNJKaPCAsOD/bosTBoYH2tjf5IIocMnsi2qxihtFwNMCGaUQobWdtMRDIRLu4uPMaa2RO7FEyPJHhHB/XpGGkxsYIARQmVVtanZeaAFIavfr2dUlwHcJzYC2RWUjmXktguugJYQUucwuCSBXdLfxzMkwDfQ18vP28PH093V2QlelwsB32b8X9S9eZERQuOG9HN1dtI5h1xvdn7JyYISRqmm6UdP5NgKiKc0Oep8vmgXJ3OPiGDjVlpULS274II9AmBL5oILIRGSlJAeUaEJcZE9woNjwoOiQgP9vDzc3VwAUSGlFKK8uq68qragtCI1Ky81Kz8tK7+sqgYGghSFwd3ohuIL09/TJgwzuoypwn7cnqRzrigMcXQip9DK2iclQiimbZHShQMcFuTn6e5ixEv1jc15xWUXYIAxxpQSXefQC57QM3LC8MQrRg2MDPH38/Y8x3/08nCLiwyxuvScl1bWJKfnbNhxYPuBYwUlFfakEagblfoxF2LkgN4j+veCz4soaWxq2bjzIEII+L8ycgtbLKrZpACTXkSwv6uzU2NzS2cDHBrg6+nmquscE4wQyi8pr/vjXBPAOKTr3Mlsumb8sBsmjxozqK+iMMDMYlHladTs1pZSQwnbbjqihIQE+IYE+E4ZM7iium7jrkNrvt+alJKBkOw+0owxlkgySufeejXGmHMBDsTuI2mZeUWEWO9iQUlFRXVteHAAYwwh5ObqHOTnnZVf3NkA+3q5O5lNLRZVIQwhdLKg1Na3Lf8Q37fC6A2TRz58+7T4mHCEkKbrFosKHQ7AwowwpoRAjaV1LM45FwJjJBHwwEqEkJ+3x+1Xj7vpitGbdh/+9xc/Akted+gcgs87cWS/cUMTVE0zKQy03Zrvt8GjA+tW39RcWdMQHhwghZRYurs4Bfv7dAHAQX7etoqhoIQUllX+UaY4UFYL7r9phI3b01o8sXZ1naJjVzWtorrBompcCM6FSVEoJa7OZndXF2rXYarpOkZY1zm0Hky9bMjE4f2/+OnXZR9+XVReZUf022Xiqyhs/n03GkEBIfhQWtaWvcnYjtxWCFlUXjUgPgaySa4uzn7eHl1gg+FVCbGOGJVX1aI/QmLo4mR+9K7pj945nRICRI8EE4Sk4MJsNiGEmppb0rILDh/PPpqRU1haWVZVU1vfqOlc17miMCeTycfTLcDXKzY8eGB8TGKvmPAgPyDpBtITRqmqaYTgmTMmTRox4JmVn3z/yz5KiDzF0dQF6wkWP3hD/17RFouKCZZICoFWrfm+xXKKNhhsXFFZpTVfJLHxqDsbYB9PD5shFAjRmvqG85RdTecxYUFvLp49NKGnpuu6zq2WG1sJ85NSMn7Yvn/jzoO5RWVnLYnDyS8pRwhtQocQQu6uzsP69Rw3tN+VowdFhQYihICjilKialqQn9d/X3zsvXWbXnhrbbNFhRvWyaGRzvllQxJm3zxV03VKqZCCErJ59+Eftu83rK+NFQBV1dZDpEQIRQj5erp3AcDeHq72TaC19U3nXlRjGMKJwxOXLXggyM/bigHBQgqDW/bdLzfsO5puLGagBCOEJbKuSIFlKkY6F/J5Qsr6xuaf9xz5ec+RNz/59qqxQ2Zdd3nfHpHADgruqK5q914/OSok4JF//Kuypp4xqncWxoBu7+iwFQsftL4uRgpjDU0tz7+1FqaVTivhSNnQ1GKsCEKIeri7dEGiw1hEAm+vxaKea0mRlIrCuBAzJo545/lHgvy8VU2jhHDOMUYmRdlz5PitT75y98I3fj1wTNc5o5QSLIXkXEBwbGXJt23CEUIKcSrFAeTdjJKK6rqPv90ydc5zz65aU1FdZzYp8EImhTW3WCaOSPzijYWRIQGg5zuNyT7Y3/s/L/wlJMAXXldIgTFe+v5X6TmFjNIzn1lTiwUhBHk8hJC5DW/1wgF2djKDDBFCOOfqb08OYoyYwjRNBypOd1cXVdOAGs1sNrWo2jMrP7n5iZe37kuGpKOQkMOS1gT0efQOSGntgIFklkXV3v78x2lzn//+l30mRSGEwJqL5hZLQlzkR/98IjosUNN04FJEHckAx4UIDfT94B+P94wK40IoCtN0blKUTbsP/fuL9ZQQIfiZUtHQ1GyMIiKETKwrADbZ4hZIK4rfDkIYY7rOJwzrt2rJQ1IiTdchg+NkNqXnFN78+D///cV6VdPhcbTR0QWxhrnbnMLS+5asWLLio7rGJgNjVdN6x4R/tXzxkIQ4nXOCYehatr9XRbDOeUKPyE9fmzcgPhbSGkC7mpVf/OQr7wJ3VCuHz2DjtV8koihK1w+f/RYoBGNN03tGha5cPMdsUsCaci7MZtOWvUeue/TFpGOZoC2Nymi71ON0XQeC/aRjmS0tqrRNiFBCNF0PDfT9dOm8m6eM5ULANB9uV7UMRuTqcUM/f2MBMOvA9WWUllbW3LtkeWllDaXkTKmwXm58yuFq9afOc7JUm5MipWSMnjURAfrVzdlp5eI5/j5eFlWlhOqCO5lNxuoJhVFN09u9tsgoUzVtSELcey8+FuDrpescmARBc1pUzd3FeeXiOeOGJoC1JhhTSngb9nsYhP9cCC9317/de/0DN04xmA25EJSQ8qra+59ecTy7gJ3ztZTTdXJb4roLBxi8KqtYUHo2R0AypmiavujBWwb0jrGoKsFE59zJbNq6L3n2c6vAmeqIiAXEdGB87Psv/tXfx9NiURmjUH2zbevBOhcIyRuvGDMwPvatT3/4cuNO+EStFjOcZ4xrmwuVZpNyzfjhj955jbFgBHQ1o7S4vHr2cyv3HU1XGNV1fo6fblKYta8Dlr21gaP1wgEGV94IxiGjZO/xU0I1TZ80IvGu6RPAq5JIOplNxzJz5zy3StV0SnA7quVW26YG9+3xwUuPB/h4abpuMinAz3w4Lau2oWnc0H7GHjWLRY0ND3593v23TR235vtt32zZ09jcAirR6IQ6a4OK0TbKhQBJdHYyXTl68H3XTx7WvxdcI0aJlIgLpDCalpU/9+9vpWblKQrj50QXIeTiZLY3fG1ZbXfhABv1Dfj8Rlhsz3Tn7uq8ePYtJkXhQsATqalrmPvCWzX1jYwBZQfuiF0fA+JjDHSNPYAnThbMfn51SUX1Px6beec1E8DZJpSomiaFHJIQNyQhbu6tUzfsOrRlz5EjJ7KNYPQcRIUARkJc5Pih/aaMHdy3R6SxXRF4G00Kwxh/t3Xv4hUflVbWKIzqmi5/P8fgdtZH3akAG9upQJUF+/vYx8HgMd42dVzfHpFgegUSCmPPv7UWiL81VUPtHaOAwh/QO+aTl//m7+MJ6AJzfkpG7qzFy/KKyzHGT7767u7DaU8/dFuQn7c1HKNY1TQpUVxUaFxU6EO3Ts3OK07Nzk86lnEyv7SgtKK+sVnTdSiNEELcXJwiggKiQgMS4iL794qODQuC9Cr8ECgbQPamurb+zTXfvfXpD1Cl1lTNyNX81qwXQsjn9NRVZU1dFwBcWlFt79n7+3gZ7w/K2t6ebvfdcAVwBwGZ0qZdhz5bvx1ucUegq3Oe2Cv641eetEdXYezEyYK7F71RUFKhMKpzQTD+cuPO/SkZf71rxs1TxkI9UecCE6xqmuCCMgpIz5g4AmpW1XUNjc0WLgSjxKwonu6uMGxnFLUgvQztOEBOwjn/4Zf9L7/7f7DsTkpkQ/d3wjyEUKCfl+G4SSlLKmu6AGAoH2FkHZAK9PUybAaI701XjokKDdR0HWFEMG5qsbzy7pdCSEJOW1bWjuj2i4v86OUnz9TM9yxaZkOX2yJLll9S/vgr//ly0865t04dP7Q/iKDFohJKhJCwxwnZSDf9vD39vE+9nK5z+AZCiJASY4QwlkIyhSqMIIR2Hkx9+4v1UMa3USafL8MQxjjY9mIYYVXVYMq0swEuqahuaGp2NpvAyYoI8odgAMTXxcl8/eWjbPNUyGxSPl//69GMHEpIu5tee9kN9PW218wZuYV3LXg9t6gMihyG8YRtsJSQnQdTdx5MHZHY+45p48cP7Rfg62VUHoWARZdIImnhqrR3IW2WCMZljRCxsqZu75ET73+9efeR48bCWdvr4vPsx/N0dwV7BxJc29AEvaqdDnB5dV1Dk5uLM2Ttw4P9/Lw9SitrQHyH9+/Vv1c05wIjzBhtarH858ufbPoct3sqv3/PqI9ePg1dhbGM3MI75i0FdM+s9hvNXxLJPUeO7zlyPDIkYNyQhLGD+44aGH/ubqFWp6qm7tDxk1v3Htm2PyUjt9BoHYTA6Q+F71KiiCA/cLKAa6e6riGvuLwLAC6uqKquawgJ8AXfysPVJSI4oNRmLa4aO5gSonJNSqQQ/POeI8ezCwjG7cvoAFj27RHx0ct/C/LzttfMmblFdy9c9lvootNJjQDm3KKyj77d8tG3W3y93Pv2iISWv5BA3wAfTzcXZ5PCTAoTQmqc19U3VdXVF5RUZOYVH03PSc3KK7F5JNA1/EehtQu9ZHRYkLOTmXMuhECUllfXQu2hswFublGz80v69oiEjdWKwnpFh+5PSRdSuDo7jR7Yx1AyCKGvN+822j/aS4Jtdjfqk1fPQDev+K4Fr2cXlJxnp45RbIcUR2VN/faklO1JKci2GdzJbDIxBnVcIURjk6WxucX+J0N3lZCi7ZF9fGw4KH+wA8ezC7qmqxIhdCwr75oJwzGCWW/aB96ZkAPjY8KD/TnnkHUrKCnfnpRi6znC7aiZE+Ii7dEFu5ueUzBz4RsnC0r/aB8WKO1ThObImp9qaGo5a0xs698WErLfbYMWMgcIoV5RYTZbJhFCR06c7DKAU2yd7uB9JPaK8XRzqW1oio8Jh0IsfHXPkRN1jU2MkvYa+Qcs+8SGf/xKa9kFn/kC0G2V8beuE7d9tFYxHchWu3fxSSm9Pd3iY8LAFWSUqJqWnluIumqyIT2nsKa+gTGKERZCJMRFgvsHCR3jQexJPt6OROaAbkJc5KdL54f4+9jL7vHs/HsWLTt/zXzeYFv7C4xf8rwz1X905LBnREhUaCAsQKeU5haW5RSUdhnARWWVqZm2QRohncwmmFay3kFb0j8ztxi100iaoZnXvPqUvWaGbMY9i9sZXdTpQ8NjBveFpD1kPFKz82vqGynpigl/iCwPHc82iNoQQuOGJphNCrjWQBhTUV1XUFppEHq0vUEiPib8o38+Ya+ZFcYyc4varplRF48cSkbJmEGnOad7jrRV+bW14P/L/hQpJaMUxi4Se8f0igp1cTYbEltWWVNWVdP2HW4gu317RKx97anQQD97zZyVX3xRy66RkoyNCO7TI0JKiRGmhFgs6o6DqcZIS2cDLKTEGB9KzcotKgOtous8PMh/6mVDoJwCCLdYVIuqtZGTBZDrExu+5tV5IQG+9po5PafwrvmvZ+QWXdSsp9CZOnZwgpe7m6brEklCyKHj2Vl5xYZ33QUT/pSQusYmuGWwOFVh9JarLnM2mzjnoFggSG/LzD9o5t4xYWtefSrYv3Wu6t4ly7Pyiy92Tlvo2Jo+fpjR44YQ2rz7MPSBdDHb7IadB2FnjJCScx4S4GtSFOPOQSb2giUYsIyPCf9s6YJWsnviZMGsxcsvdtk1zG1i75jE3jGcc4ywSWH1jU3b9h1tI0FHWwHWOccY7zyYmpFbSCkxKi3txdEBdjc+Jnzt0nmtZDc95xJB1zjXTRrpZDbpUHdCKPlEzrGs3LZvFyZtx6CxueW7bftspVBpdBIZeb4LsyKgmeMiQz955W8Q7yqMAbpZ+cWzFl8KmtlgvQvw8Zo2fihYPSA8+WbrnnaZoSLtwoz7v8276hqawFoYq64BZW8Pd8ZoqwGN85TdnlGhny19KizIzz4iOllQct+SFZl5xZeG7AIz5c1TxoQE+KqaDp+9qLxqw46D7cJXRNpl2/XJgtJt+49SG/2K/dtydTF7u7v9oeZeQK53TNjnr88PC/K318y5RWX3LFoGm/4uAXQh+vDycLvt6nHAMQKEgd9t3VtSUd0u299Je20S+fDrnxFCjJ4a6gWlHeDjFezv/btzaWdo5pBPXvlbSICvqmmGZs4rLrt74RvHTxaAfKNLghFNCHnTlWN6RIRoug6rTJpbLJ98t7W96MZIe63k23U4dXtSCgTsRu5N03Uns6lnVOh5OtKGZv789QXhQf6wlxYwzi0qm7V4eVp2/iXjVYH1DfLzmnPzFOhcE1JSSr/Zsic9p7DtqaH2lGCCiRDy31+shwqSgSWkYAb37XGuwcPTNXPPqNDPls4PDfSF6hD8nldcfse8pSkZuZeGZjbqx1LK26aOAzMkkaSEVtbUrVzzncK62WIsmKnatu/o7sPHoQvaPkE9emC8i5P53AIMyPWICF7z6lOhgVbNDF5VfnH5zAWvZ+QWXjKaGXwrnfO4yNA5t0zVdQ4SQgjeuPNgVn6xlO1GQ9Cew2c658s//sbKimJbbS6EjAoNHBAfcw7yckAuLjLk06XzIoL9AV34vaCk4q4Fr19Kmtk+ufG3Wdd5ebhBJEIJqalvXLX2exiFRQaRRzcBGMZvdh8+/tXGnfZCrGmaSVGu/O0VE4BcXGToZ0vnRwQHGPGuSVHyisvunL/0kvGZkd0ObU3nV48bes2E4RaLCn2ojNHPfvwlM6/Y6sdIiZA0bF232D4KY/iwABnGcmBmSdf5tPFD/b09xBnRMKAbExb08ctPQLxr+MyFpRUQEV1KmtnqWwnp7+O5+MGbrYoOIbNJKSytePOT7wjBViYDhBAmtg4n3D0AFpISkl1Q8vbnP1JKuQ0VnfOwIP87pk2ATE0rdGPDg9e+9lR0WJCqaUCNA7Pbd85feiwz79LbjMco0Tl/7uHbYyNCgJIA/v251Wsra+pgb9Jp29Gl7C4SDDVEQvB76zYlpWSYzSYhBXBba7o+c8bEEH8fIyAG5HpEBH/+xvzosCB7zZxbVHb3wjdSs/IvRXSppvNZ102+8YoxMMUKfYk//LLv2617IZ9jE9l26k50jejX7ipI1fTkEydvuGK0ojCMMCFY07mPlwelZPPuw5QQII2KDgtc++q8yJAAiHeNbIahmS89dHXORyT2enPRbEIw2FqFscqaunuXrGhsbpGnxZK26Z62jQq0P8BSIkZpSWV1U4tl8siBXAhKKeyB6hMTsetwWmFppZQyJizo09fmgWaGiAi8qrsXLkvNugQ1M5BhhQb6fvjSE37eHpCcxwhTSh775ztJKRkQcZw2nYpxt1vxbuS2FEbfW7fxu617FcZUTaeUYIxcnJ1eeWIWozQyJODzNxa00sz5JeUzF7yRmpV3ifnMto4c5GQ2rVg4OzIkQOcCbC1j9N0vfwLl3Pojn4au7EYSbN8juONg2uUjBwT6eQOEOufB/j69okPvnnF5XGSIvc9cVFZ5z8Jlx6zo8tP6j/HFvYIJW/e44+ULHrhq7BBo3hBSMEr3Jp947KV3gAjmd3cddi+AoROvoanlQGrWjAnDDYoMTdPjY8KBFcWoERWVVd698A2YPTztIhtFx4sZXVh5ALQCXAiYllYYLSqrvHfx8rKqWqjKdNAb6CiADYas4rKqvOLyayeNhOQc8J9JiYBEiDFWVFY5c8HrR8+eZ5Z2pkhedJtqwY2SEr3wlzsfuGkK8FhIJKFdfNaS5cnpOR1tjzoQYCmRlEJRWGpWXm1D06gB8ZQSGJKnlHAuKCUZuUUPPPPm0Yzcs3tV0t4aXXzoQmLgH4/NfOCmKaCZoQJICPnLS//euPMgzKR37NtAHbsgyGqMf9i2r7ahEegkYewVKtv7jqYnp+ecylFbd6vYQvuLVkVDrZ5RumzBA/fdcAVQoMHICyVkyZsff7VxZwdRSHWqilYUpml6dFjgF8sWhgf5g9RybiUr5JwPjI8ND/Lbuu8otG0IacdPKaWUAsPOrYvK2wJt5O3ptnrxQ9ddPgrYyaFApDD6yn+/XL32e6Dk7Iw303EAA7oh/j5rXn0qLjJE1zljlHPBGOVCCGHdoZvYO2ZoQtyuw2k19Y0Ks9u5BDsaYU+DdREY7v5qmVGqc9EnNuLDl54YPagP1GC4EBJJhdGX3/2/ZR9+bVIUG33uRQuwFd0A30+Xzu8dEwYCCujWNTSZGIMOAIyRpvOY8OBp44adyCnIzi8xCGdP+aBW96q7o6swihHWOb9m/LD//v3RiJAAW0Rk5U986Z0vln/0DdROOm2xQIcAzCjVdR4a6Pvpa0/1jgm3qKoR75ZV1ty5YGl2fvGkEQOM0VudC29Pt2njhkqE9qdkwAahUxfcjge828ZCEPI5mU2LZ9/y7NzbXF2crXdaCEYpIWThsg/e/vxHW0tT50UE7Q8wWCDQzPGxEZBn5lwojBWXV9+7ZPmBY5n7UzLyS8rHDurr4mTWdKsSMynKZUMSEntFnzhZAJQXp62p7ZYY25gbpJByWL+eq55+aMbEkaqmw/ocXecKY2VVNY+8+K8vftpBCZGnspEXJ8AGup8unR8fG25RVaOKUFhaec+iNw6lZTNKMcZHM3L3Jp8YNSDez9tT03RiW1IXFxly3eWjCMGpWXktqgbEy7Kd0jrtXvhDCAkhPd1cHp8545+P3xMVGghFT4SthYTk9JxZi5ftPnzc2kQnO/umtifAgG5YkN9aq2bWTIoCbMwFJeX3PbPiyPGTIKxCSoXR/JKKH7cn9YwMiYsKFUJC54qmc1cXp7GDEyYM619WVZuZVwTVC4wxOk234S7sdTUKYgih6yePenPR7Gnjh8Pov8IYF5JRQgn5+ufdc//+Vl5xOdzytpeGuhJgQC7Y39tOMzPwIYvKKmctXn7k+En7bAYkAeoamr7atFPX+aiBfUwKa7ao0BHAuQgO8Lnu8pH9e0aVVFTnFZdD+YUSA2bcJdAqjEqEgMVh4vDEV56Y9fDt0/y8PVRNUxjsDuCKwiyqtuTNj//+9mdNLRbFSrvaNZk4HDDm9vaS3SA/70+XzusTG2FRNdh1Annme5esOJSWddZcFSR3hJCjB/V54ZE7E+IiuRAtLarJxCAwYoyqmrb+1wMffL1516E0+//VATwZ52KEhskrePWJwxNnXX/5ZUMSFMY0nVuXJHIOazR2Hkx9bvWa5PQchVEhpB012MUJsNXuBvh+8sqTfXtE2qNbWlk9a/HyA8cyz1HfJQRTSjVN93J3nXPLVQ/derWT2dTY1KIoFOrECCHg9ty2/+j/bdj5069JzcDcja1uuOiQTVcShrJhcg6uko+n+9TLhtwwefSogfEIoRaLCohCTM8oralrWPHxN/9dtwmY7DszHOoogA3ZXfvaU6fQ1XRFYRXVdfcsWrY/Jf18qvdGt8rA+Nj5990wYXgisi23gjgKtu8ghDJyCtfvOLBh58HDadlGIteOsurCxNrGmCSt+zRgkQ+yLRAakhA3ZfTg6y4f6e/jiRCy1ksIgVZDRilC6KtNO9/44H+ZecXw127SKNgmgG3oeq19bX7fHhEWi2o2m0B2y6tq71uyfO/R9PPvzQATq3OBMb520ohH75wOC6hhIyGkvUCaEULNLZaM3KIte5M37T6UnV8Cq8JarU8AMy2l1fi1Qh6+A74GKqBV7jDIzysuMmTi8MSxgxPiY8MN2IClH9q8AeOdB1NXrf1uy95kuA2whLG7BHIXDHBrzWxRTSYFFj+VVdbc/8ybe5NPXEDnjWGVXZzMMyaOuO+Gyf16RgPRL7YpZQFuKqUAW2ZuUXJGztETJ49l5afnFFbU1F3YVjOzSfHz9ugVFZbYKyqxV3TfuMiI4ABkawwVQljLJBIZ0O47mv7OF+t/2L5fCKkoTArZ3Tp82yTBgb5ea1+blxBn1cyQbS6vqr1n8bKklAy7HsELyR7A/zUpyvQJw++YNh7MHkLIOv6EsbHywthRwjmva2gqKK3IzCsuLq8uKK2oqK6rqWtoaGqxaJpF1WGNDaWEUepkVjzdXF2czRHB/sF+3qGBftFhgWGBfu6uLkZ1C94DtmXFoYsBepK2J6V8/O2Wn349ADQasOVDyu63c/yCAY4JC/rPC48mxEXa7zSpqK69Z9Gy/SkZbe+awxgzaiV5VhQWGxZ0+7TxMyaOgLW2us6FFFJIGH8CpAnG9ttmkd2CGJ0LTdOsbjClGCGTwpxtuy/Qmau15KmfDA4UfLWwtHLDzoPrNu1KOpYhbU51d+4gu3CA17z61OUjB8AyctgBWVlTd8+iZfuOpl+w7J7DFsCfQ/x9xg3tN2Xs4DGD+ri5OBsyLYV1RKAVZTfMR1FKzpxOllICEbsUklhXxrQemTREubq2YdfhtG+37t1x8FhFdR14hQhJnXf35sALB7hPbMTKRbMTekY1t1icncwdhK59JArtPvAvYUF+owfETxoxoG9cZI+IYPtvhgXRrZyp32ocs3+JM9dRZeQWHjqe/WvSsT1HjheUVhgOv5Ci+7hRHWiDI4L933vxr/16RhWWVjz0wlt7k090BLpn3bRs/Iu3p1t0aNCg+NiBfWKiQgIDfb18PN1dXZx+F84zv6G2vrGusam0oiYtO/9AamZKek5ecXltQ5NdhrIrd4h3NsBQ8Y0JC1r99EOv/verrfuSO3Px8un7xk6d0EDf8CD/0EDfsEC/QF8vf2+PAF8vd1dnE2MuzmZgERFCaDpvaGqprmuobWgsr6otKqvKLSrLL6koKKkoq6ppZSBs9NwXE67tnKp0nG57iOMROAB2HAfAjuMA2HEcADuOA2DHcQDsOA6AHQA7jgNgx3EA7DgOgB3HAbDjOAB2HAfADoAdxwGw4zgAdhwHwI7Tmef/AX98MSDkCB8EAAAAAElFTkSuQmCC','ICMPORTIMÃO':'data:image/jpeg;base64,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',VELASOLIDARIA:'data:image/jpeg;base64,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',CNFUZETA:'data:image/jpeg;base64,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'};
const CLUB_NAME={CNFUZETA:'Clube Naval da Fuzeta','ICMPORTIMÃO':'Iate Clube Marina de Portimão',VELASOLIDARIA:'Vela Solidária',MYCALBUFEIRA:'MYCA · Albufeira',CIMAV:'CIMAV · Vilamoura',CAPABLEPLANET:'Capable Planet · Vilamoura'};
function drawAlgarveMap(box,S,M){
  if(!box) return;
  const px=box.clientWidth||1000, k=px/M.W, narrow=px<620, F='Barlow Semi Condensed,Barlow,sans-serif';
  const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const logos=Object.assign({},LOGO_BASE,S.logos||{});
  const status=st=>{const b=stageStatus(st); return b==='b-conf'?'conf':b==='b-prov'?'prov':'none';};
  const mun=Object.entries(M.mun).map(([n,d])=>`<path d="${d}"/>`).join('');
  const labs=narrow?'':Object.entries(M.lab).map(([n,p])=>{const q=MUN_LAB[n]||p, L=MUN_NAME[n].split('|');
    return `<text x="${q[0]}" y="${q[1]-(L.length-1)*7}" text-anchor="middle">${L.map((t,i)=>`<tspan x="${q[0]}" dy="${i?14:0}">${e(t)}</tspan>`).join('')}</text>`;}).join('');
  /* cruzeiros: sem nomes no mapa; cada clube organizador (o 2.º não conta) leva o número de todas as suas etapas; o nome aparece ao passar o rato */
  const cru=MOD==='cru', doClube={}; (S.stages||[]).filter(s=>!s.prova).forEach((s,i)=>{ if(s.club)(doClube[s.club]=doClube[s.club]||[]).push({s,i}); });
  const stageOf={}; Object.keys(doClube).forEach(c=>stageOf[c]=doClube[c][0]); let nums='', tips='', tipCss='';
  const R=Math.min(30,Math.max(24,13/k)), r2=Math.min(24,Math.max(20,11/k)), fs=Math.max(15,11/k);
  let marks='';
  Object.entries(M.clubs).forEach(([club,[x,y]],j)=>{
    const st=stageOf[club], logo=logos[club];
    const pin=`<circle cx="${x}" cy="${y}" r="${st?4.5:3.5}" fill="#f4c20d" stroke="#062f48" stroke-width="1.5"/>`;
        const img=logo?`<image href="${logo}" x="${x-(st?R:r2)}" y="${y-(st?R:r2)}" width="${2*(st?R:r2)}" height="${2*(st?R:r2)}" clip-path="url(#mc${j})" preserveAspectRatio="xMidYMid slice"/>`
      :`<text x="${x}" y="${y+4}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="${(st?R:r2)*.6}" fill="#0a4a6e">${e(SIGLA[club]||club.slice(0,3))}</text>`;
    const cx=x, cy=y, r=st?R:r2;
    let badge='', label='';
    if(st){ const s=st.s, t=status(s), fill=t==='conf'?'#ffffff':t==='prov'?'#f4c20d':'#0a4a6e', tf=fill==='#0a4a6e'?'#fff':'#0a4a6e', br=r*.42, bx=cx+r*.74, by=cy-r*.74;
      badge=`<circle cx="${bx}" cy="${by}" r="${br}" fill="${fill}" stroke="#fff" stroke-width="1.5"/><text x="${bx}" y="${by+br*.42}" text-anchor="middle" font-size="${br*1.2}" font-weight="700" fill="${tf}" font-family="${F}">${st.i+1}</text>`;
      const ex=cx>900, rt=false; if(cru){ badge=''; const L=doClube[club]; L.forEach((o,k)=>{ const f=status(o.s), cor=f==='conf'?'#ffffff':f==='prov'?'#f4c20d':'#0a4a6e', nx=bx+(k-(L.length-1)/2)*br*2.1-(L.length-1)*br*.4;
        nums+=`<a href="#etapas" data-gostage="${o.s.id}" class="mapstage c${j}" aria-label="${e(o.s.name)}: ver classificações"><circle cx="${nx}" cy="${by}" r="${br}" fill="${cor}" stroke="#fff" stroke-width="1.5"/><text x="${nx}" y="${by+br*.42}" text-anchor="middle" font-size="${br*1.2}" font-weight="700" fill="${cor==='#0a4a6e'?'#fff':'#0a4a6e'}" font-family="${F}">${o.i+1}</text></a>`; }); }
      else if(!narrow) label=`<text x="${rt?cx+r+5:ex?cx+r:cx}" y="${rt?cy+fs*.35:cy+r+fs+2}" text-anchor="${rt?'start':ex?'end':'middle'}" stroke="#062f48" stroke-width="4" stroke-linejoin="round" paint-order="stroke" fill="#fff" font-family="${F}" font-weight="700" font-size="${fs}">${e(s.short||s.name)}</text>`; }
    const body=`      <clipPath id="mc${j}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${r+2.2}" fill="#062f48" fill-opacity=".55"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>
      ${img}
      <circle class="ring" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-width="${st?2.5:2}"/>${badge}${label}`;
    if(st&&cru){ tipCss+=`svg:has(.c${j}:hover) .t${j},svg:has(.c${j}:focus-visible) .t${j}{visibility:visible}`;
      tips+=`<g class="tip t${j}" data-x="${cx}" data-y="${cy}" data-r="${r}"><rect rx="8" fill="#fff" stroke="#8c1d2c" stroke-width="1.5"/><text text-anchor="middle" fill="#0c1f2e" font-family="${F}" font-weight="700" font-size="${fs}">${doClube[club].map((o,k)=>`<tspan x="0" dy="${k?fs*1.25:0}">${o.i+1}. ${e(o.s.name)}</tspan>`).join('')}</text></g>`; }
    marks+=st?`<a href="#etapas" data-gostage="${st.s.id}" class="mapstage c${j}"${cru?` aria-label="${e(st.s.name)}: ver classificações">`:`><title>${e(st.s.name)}: ver classificações</title>`}${body}</a>`
             :`<g opacity=".85"><title>${e((S.clubs||[]).find(z=>z.code===club)?.name||CLUB_NAME[club]||club)}</title>${body}</g>`;
  });
  /* etapas sem clube atribuído */
  (S.stages||[]).filter(s=>!s.prova).forEach((s,i)=>{ if(s.club&&M.clubs[s.club]) return; const cx=505, cy=425, r=R*.8;
    marks+=`<a href="#etapas" data-gostage="${s.id}" class="mapstage"><title>${e(s.name)}: clube a atribuir</title>
      <circle class="ring" cx="${cx}" cy="${cy}" r="${r}" fill="rgba(255,255,255,.08)" stroke="#fff" stroke-width="1.8" stroke-dasharray="4 4"/>
      <text x="${cx}" y="${cy+fs*.35}" text-anchor="middle" fill="#fff" font-weight="700" font-size="${fs*1.1}" font-family="${F}">${i+1}</text>
      ${narrow||cru?'':`<text x="${cx}" y="${cy+r+fs+2}" text-anchor="middle" fill="#fff" font-family="${F}" font-weight="700" font-size="${fs}">${e(s.short||s.name)}</text>`}</a>`; });
  const km=M.kmPx*10, sx=M.W-30-km, sy=M.H-22;
  box.innerHTML=`<svg viewBox="0 0 ${M.W} ${M.H}" role="img" aria-label="Mapa do Algarve com os clubes e as etapas do campeonato">
   <defs><linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d6a96"/><stop offset="1" stop-color="#062f48"/></linearGradient></defs>
   <rect width="${M.W}" height="${M.H}" fill="url(#seaG)"/>
   <path d="${M.neigh}" fill="#ffffff" fill-opacity=".10" stroke="#ffffff" stroke-opacity=".18" stroke-width=".8"/>
   <g fill="#f1f5f8" stroke="#b7c7d3" stroke-width=".9" stroke-linejoin="round">${mun}</g>
   <path d="${M.outline}" fill="none" stroke="#062f48" stroke-width="2.4" stroke-linejoin="round"/>
   <g fill="#5a6b78" font-family="${F}" font-size="14" font-weight="600" letter-spacing=".2">${labs}</g>
   ${narrow?'':`<text x="640" y="206" fill="#0a4a6e" font-family="${F}" font-size="27" font-weight="700" text-anchor="middle">Algarve</text>`}
   <text x="22" y="${M.H-18}" fill="rgba(255,255,255,.55)" font-size="15" font-style="italic" font-family="Barlow,sans-serif">Oceano Atlântico</text>
   ${narrow?'':`<g transform="translate(${M.W-34},40)" fill="#fff"><path d="M0,-22 L9,8 L0,2 L-9,8 Z" fill-opacity=".9"/><text y="26" text-anchor="middle" font-family="${F}" font-weight="700" font-size="14">N</text></g>
   <g stroke="#fff" stroke-width="2" fill="#fff" font-family="${F}" font-size="12"><line x1="${sx}" y1="${sy}" x2="${sx+km}" y2="${sy}"/><line x1="${sx}" y1="${sy-5}" x2="${sx}" y2="${sy+1}"/><line x1="${sx+km}" y1="${sy-5}" x2="${sx+km}" y2="${sy+1}"/><text x="${sx}" y="${sy-8}" stroke="none" text-anchor="middle">0</text><text x="${sx+km}" y="${sy-8}" stroke="none" text-anchor="middle">10 km</text></g>`}
   ${marks}${nums}${tips?`<style>.tip{visibility:hidden;pointer-events:none}${tipCss}</style>${tips}`:''}</svg>`;
  /* caixas com os nomes: medidas depois de desenhadas, por cima do clube e sem sair do mapa */
  box.querySelectorAll('.tip').forEach(g=>{ const t=g.querySelector('text'), b=t.getBBox(), w=b.width+22, h=b.height+12, d=g.dataset;
    const x=Math.min(M.W-w-6,Math.max(6,+d.x-w/2)); let y=+d.y-(+d.r)*1.5-h-4; if(y<6) y=+d.y+(+d.r)+8;
    const q=g.querySelector('rect'); q.setAttribute('x',x); q.setAttribute('y',y); q.setAttribute('width',w); q.setAttribute('height',h);
    t.setAttribute('transform',`translate(${x+w/2},${y+6-b.y})`); });
}
function drawCoast(){ drawAlgarveMap(document.getElementById('coast'),S,MAP); }
const coastRO = new ResizeObserver(()=>drawCoast());
const fmtAt = iso => { try{ return new Date(iso).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}); }catch(e){ return String(iso||''); } };
const fmtAt2 = iso => { try{ const d=new Date(iso), h=hojeISO(), k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'), ont=new Date(Date.now()-864e5), ko=ont.getFullYear()+'-'+String(ont.getMonth()+1).padStart(2,'0')+'-'+String(ont.getDate()).padStart(2,'0'), hr=d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}); return (k===h?'Hoje':k===ko?'Ontem':d.toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric'}))+' '+hr; }catch(e){ return fmtAt(iso); } };
/* «Lido/novo»: guardado só neste dispositivo (sem login). Novo = publicado depois da última vez que abriu o quadro da etapa (máx. 24 h). */
const LIDO={};
function lidoRef(stId){ const k=stId||'geral'; if(LIDO[k]==null){ let g=0; try{ g=+localStorage.getItem('ca_lido_'+k)||0; }catch(e){} LIDO[k]=Math.max(g,Date.now()-864e5); } return LIDO[k]; }
function lidoMarca(stId){ try{ localStorage.setItem('ca_lido_'+(stId||'geral'),String(Date.now())); }catch(e){} }
const ehNovo = n => new Date(n.at||0).getTime()>lidoRef(n.stage);
const sortedNotices = f => (S.notices||[]).filter(f).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
/* ---------- Partilhar no WhatsApp (abre o WhatsApp com o texto escrito; quem envia escolhe o grupo) ---------- */
const podeWa = stId => { const st=stId&&stage(stId); return isAdmin() || !!(st&&(orgDe(st)||isJuizDe(st))); };
function waLink(stId, linhas, destino, rotulo){ const st=stId&&stage(stId), base=location.href.split('#')[0];
  const url=base+(st?'#'+destino+'-'+st.id:'');
  const txt=['*Campeonato do Algarve'+(st?' · '+st.name:'')+'*',...linhas.filter(Boolean),'Ver: '+url].join('\n');
  return `<a class="wabtn" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">${rotulo||'Enviar para o WhatsApp'}</a>`; }
function waAviso(n){ const t=String(n.text||''); return waLink(n.stage,[n.title, t.length>800?t.slice(0,800)+'…':t, okUrl(n.url)?'Documento: '+n.url:''],'quadro'); }
function noticeList(list, withStage){ return list.length?`<ul class="notices">${list.map(n=>`<li${ehNovo(n)?' class="nt-novo"':''}><div class="nt-meta">${ehNovo(n)?'<span class="nt-tag">NOVO</span> ':''}${esc(fmtAt2(n.at))}${withStage?' · '+esc(n.stage?((stage(n.stage)||{}).name||''):'Geral'):''}</div><b>${esc(n.title)}</b>${n.text?`<p>${esc(n.text).replace(/\n/g,'<br>')}</p>`:''}${okUrl(n.url)?/^nd/.test(n.id)?`<button class="sm" data-act="pedpdfpub" data-id="${esc(n.id.slice(2))}">Descarregar a decisão em PDF ⬇</button>`:`<a href="${esc(n.url)}" target="_blank" rel="noopener">Abrir documento ↗</a>`:''}${podeWa(n.stage)?`<div>${waAviso(n)}</div>`:''}</li>`).join('')}</ul>`:'<p class="mute">Ainda não há avisos.</p>'; }
function noticeBand(){ const l=sortedNotices(()=>true).slice(0,5); if(!l.length) return '';
  return `<section class="band"><div class="wrap"><h2>Quadro de avisos</h2>${noticeList(l,true)}</div></section>`; }
function secNotices(){ const l=sortedNotices(()=>true);
  const stOpt=`<option value="">Campeonato (geral)</option>`+S.stages.map(st=>`<option value="${st.id}">${esc(nomeEtapa(st))}</option>`).join('');
  return `<div class="card" style="margin-top:18px"><h2>Quadro de avisos</h2><p class="note">Os avisos aparecem logo na página pública, com a data e a hora em que são publicados.</p>
   <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><select id="nStage">${stOpt}</select><input id="nTitle" placeholder="Título (ex.: Aviso 1 – Alteração às Instruções de Regata)" style="min-width:18em"></div>
   <label class="f" style="margin-top:8px">Texto (opcional)<textarea id="nText" rows="3" style="width:100%"></textarea></label>
   <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><input id="nUrl" placeholder="Link de documento (opcional, https://...)" style="min-width:18em"><button class="pri" data-act="addnotice">Publicar aviso</button></div>
   ${l.length?`<div class="scroll" style="margin-top:12px"><table><thead><tr><th>Data</th><th>Etapa</th><th>Título</th><th></th></tr></thead><tbody>${l.map(n=>`<tr><td>${esc(fmtAt(n.at))}</td><td>${esc(n.stage?((stage(n.stage)||{}).name||''):'Geral')}</td><td>${esc(n.title)}</td><td><button class="sm ghost" data-act="rmnotice" data-id="${esc(n.id)}">Apagar</button> ${waAviso(n)}</td></tr>`).join('')}</tbody></table></div>`:''}</div>`; }
function gasFootLink(){ return CAP.gas&&V.role!=='public'?` · Sessão: ${esc(CAP.me||'')} · <button type="button" class="linkbtn" data-act="gassair">Sair</button><span class="pdfst">${V.pdfStatus?' · '+esc(V.pdfStatus):''}</span>`:''; }
function loginBox(){ return ''; }
function viewLogin(){
  if(V.atlNova) return viewCriarConta();
  if(V.trNova) return viewTreinReg();
  if(V.rec) return viewRecuperar();
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1><div class="card" style="max-width:440px;margin-top:14px"><h2>Entrar</h2><p class="note">Acesso da ARVS, dos clubes, dos treinadores, dos oficiais e dos atletas.</p>${V.loginMsg?`<div class="msg err">${esc(V.loginMsg)}</div>`:''}${V.loginOk&&!V.loginMsg?`<div class="msg ok">${esc(V.loginOk)}</div>`:''}
   <label class="f" style="margin-top:8px">Utilizador<input id="gasUser" autocomplete="username" autocapitalize="off"></label>
   <label class="f" style="margin-top:8px">Palavra-passe<input id="gasPass" type="password" autocomplete="current-password"></label>
   <div class="row" style="margin-top:12px;align-items:flex-start"><span style="display:flex;flex-direction:column;gap:10px;min-width:9em"><button class="pri" type="button" data-act="gasentrar">Entrar</button><button class="pri" type="button" data-act="atlnova">Criar conta</button></span><span style="margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:4px"><button type="button" class="linkbtn" data-act="recinicio">Esqueci-me da palavra-passe</button><button type="button" class="linkbtn" data-act="recuinicio">Esqueci-me do utilizador</button></span></div>
   <p class="note" style="margin-top:16px"><b>Ainda não tem conta?</b> Carregue em «Criar conta» e use a sua licença desportiva e os seus dados pessoais.</p><p class="note">Treinador ou oficial? Crie primeiro a sua conta e, depois de entrar, peça o acesso em «Dados da conta».</p>${MOD==='cru'?'<p class="note">Navega em cruzeiros e não tem licença desportiva? Carregue em «Criar conta» e escolha «Atleta Cruzeiro».</p>':''}<p class="note">Clubes: peçam a conta à ARVS.</p></div></div></section>`; }
/* Esqueci-me da palavra-passe: código de 6 algarismos enviado para o e-mail registado (válido 30 minutos) */
function viewRecuperar(){ const R=V.rec, msg=R.msg?`<div class="msg ${R.msg[0]}">${esc(R.msg[1])}</div>`:'';
  const cab=`<section class="band"><div class="wrap"><h1>A minha conta</h1><div class="card" style="max-width:440px;margin-top:14px"><h2>${R.modo==='user'?'Nome de utilizador':'Nova palavra-passe'}</h2>`, fim='</div></div></section>';
  if(R.modo==='user'&&R.passo===2) return cab+`<div class="msg ok">Pedido enviado.</div><p class="note">Se houver uma conta com <b>${esc(R.q)}</b> e com e-mail registado, enviámos o nome de utilizador para o e-mail dessa conta. Veja também a pasta de spam ou de lixo. Se não receber nada, fale com a ARVS.</p><p class="note">Depois entre com esse utilizador. Se também não se lembra da palavra-passe, carregue em «Esqueci-me da palavra-passe».</p>
   <div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="recvoltar">Entrar</button><button type="button" data-act="recinicio">Esqueci-me da palavra-passe</button></div>`+fim;
  if(R.modo==='user') return cab+`<p class="note">Escreva a sua licença desportiva ou o e-mail registado na sua conta. Enviamos o seu nome de utilizador para o e-mail registado.</p>${msg}
   <label class="f" style="margin-top:8px">Licença desportiva ou e-mail<input id="recuQ" autocomplete="email" autocapitalize="off" maxlength="80" value="${esc(R.q||'')}"></label>
   <div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="recuenviar">Enviar</button><button class="ghost" type="button" data-act="recvoltar">Voltar</button></div>`+fim;
  if(R.passo==='feito') return cab+`<div class="msg ok">Palavra-passe definida. Já pode entrar com a nova palavra-passe.</div><div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="recvoltar">Entrar</button></div>`+fim;
  if(R.passo===2) return cab+`<p class="note">Se o utilizador <b>${esc(R.user)}</b> existir e tiver e-mail registado, enviámos para esse e-mail um código de 6 algarismos, válido durante 30 minutos. Veja também a pasta de spam ou de lixo. Se não tiver e-mail registado, fale com a ARVS.</p>${msg}
   <label class="f" style="margin-top:8px">Código recebido<input id="recCod" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>
   <label class="f" style="margin-top:8px">Nova palavra-passe (mínimo 6)<input id="recNova" type="password" autocomplete="new-password"></label>
   <label class="f" style="margin-top:8px">Repita a nova palavra-passe<input id="recNova2" type="password" autocomplete="new-password"></label>
   <div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="recdef">Definir palavra-passe</button><button type="button" data-act="recpedir">Pedir outro código</button><button class="ghost" type="button" data-act="recvoltar">Voltar</button></div>`+fim;
  return cab+`<p class="note">Escreva o seu nome de utilizador. Enviamos um código para o e-mail registado na sua conta, para definir uma nova palavra-passe.</p>${msg}
   <label class="f" style="margin-top:8px">Utilizador<input id="recUser" autocomplete="username" autocapitalize="off" value="${esc(R.user||'')}"></label>
   <div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="recpedir">Enviar código</button><button class="ghost" type="button" data-act="recvoltar">Voltar</button></div>
   <p class="note" style="margin-top:14px">Não se lembra do utilizador? <button type="button" class="linkbtn" data-act="recuinicio">Esqueci-me do utilizador</button></p>`+fim; }
/* Dados da conta: igual para todos (botão junto a «Terminar sessão»). Atleta: contactos, palavra-passe e pedidos de treinador/oficial.
   Clube, treinador, oficial e ARVS: e-mail para recuperar a palavra-passe e mudar a palavra-passe. */
const CU={d:null,busy:false};
function viewMinhaConta(){
  const corpo=isAthlete()?secAtlConta(minhasEnts())+cardGestor():secContaU()+cardJuntarLd()+cardInscreverStaff()+cardGestor();
  const voltar=m=>`<div class="row" style="margin:${m}"><button type="button" class="pri" data-act="minhavoltar">← Voltar</button></div>`;
  return `<section class="band"><div class="wrap">${voltar('0 0 12px')}<h1>Dados da conta</h1><p class="note" style="margin-bottom:14px">${esc(CAP.me||'')}</p>
   ${isAthlete()&&V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}${corpo}</div></section>`; }
function secContaU(){
  if(!CU.d&&!CU.busy){ CU.busy=true; gasCall('contaU',CAP.code||'').then(t=>{ CU.d=JSON.parse(t); }).catch(e=>{ CU.d={ok:false,code:String(e&&e.message||e)}; }).finally(()=>{ CU.busy=false; render(); }); }
  const c=CU.d; if(!c) return '<p class="mute">A carregar a conta…</p>';
  if(!c.ok) return `<div class="msg err">Não foi possível ler a conta (${esc(c.code)}).</div>`;
  return `<div class="card" style="max-width:560px"><h2>Conta e contactos</h2><div class="grid2"><div class="fld"><span>Utilizador</span><div>${esc(c.user)}</div></div><div class="fld"><span>Nome</span><div>${esc(c.nome||'')}</div></div></div>
   ${c.email?'':'<div class="msg warn" style="margin-top:8px">Ainda não tem e-mail registado: sem ele não consegue recuperar a palavra-passe.</div>'}
   <label class="f" style="margin-top:8px;max-width:26em">E-mail * (para recuperar a palavra-passe)<input id="cuEmail" type="email" autocomplete="email" value="${esc(c.email||'')}"></label>
   <label class="f" style="margin-top:8px;max-width:26em">Telemóvel (opcional; não aparece ao público)<input id="cuTel" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" value="${esc(c.tel||'')}"></label>
   <label class="f" style="margin-top:8px;max-width:26em">Palavra-passe atual * (para confirmar qualquer alteração)<input id="cuAtual" type="password" autocomplete="current-password"></label>
   <h3 style="margin-top:14px">Mudar a palavra-passe <span class="mute" style="font-weight:400">(opcional)</span></h3>
   <label class="f" style="margin-top:4px;max-width:26em">Nova palavra-passe (mínimo 6)<input id="cuNova" type="password" autocomplete="new-password"></label>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="contaugrav">Gravar</button></div><div id="cuMsg"></div></div>`; }
/* Treinador, oficial ou gestor sem L.D.: junta a sua licença desportiva ao utilizador e passa também a atleta (uma pessoa = um utilizador).
   A L.D. tem de estar numa inscrição; a data de nascimento tem de ser a da inscrição. */
const JLD={msg:null,busy:false};
function cardJuntarLd(){ if(JLD.feito) return '<div class="msg ok" style="max-width:560px;margin-top:14px">Licença adicionada: já é também atleta, com o mesmo utilizador e a mesma palavra-passe.</div>'; if(isAthlete()||!CAP.gas||!CAP.code||String(CAP.ld||'').trim()||['club','admin','chegadas','public'].includes(V.role)) return '';
  return `<div class="card" style="max-width:560px;margin-top:14px"><h2>Adicionar a minha licença desportiva</h2><p class="note">Também é atleta? Indique a sua licença desportiva e a data de nascimento, iguais às da sua inscrição (feita pelo clube). Fica com o mesmo utilizador e a mesma palavra-passe e passa a ter também o separador de atleta.</p>
   <div class="grid2"><label class="f">Licença desportiva *<input id="jldLd" inputmode="numeric" maxlength="12" autocomplete="off"></label><label class="f">Data de nascimento *<input id="jldNasc" type="date" max="${hojeISO()}"></label></div>
   ${JLD.msg?`<div class="msg ${JLD.msg[0]}" style="margin-top:8px">${esc(JLD.msg[1])}</div>`:''}
   <div class="row" style="margin-top:12px"><button class="pri" data-act="jldok" ${JLD.busy?'disabled':''}>${JLD.busy?'A verificar…':'Adicionar a licença'}</button></div></div>`; }
const JLD_ERR={ld:'Licença desportiva inválida.',nascinv:'Indique a data de nascimento.',semins:'Não encontrámos nenhuma inscrição com esta licença. Peça ao seu clube para o inscrever (ou fale com a ARVS).',nasc:'A data de nascimento não é a da inscrição com esta licença. Confirme os dados ou fale com o seu clube.',existe:'Esta licença já está noutro utilizador. Fale com a ARVS.',conta:'Já existe uma conta de atleta com esta licença. Fale com a ARVS para juntar as duas contas.',jatem:'Este utilizador já tem licença desportiva.',bloq:'Demasiadas tentativas. Tente daqui a uma hora.',clube:'As contas de clube não têm licença desportiva.',denied:'A sessão expirou. Entre outra vez.'};
/* «Gestor de cruzeiros»: pedido (Dados da conta), «Gerir como» (várias contas de clube) e separador do clube «Gestores de cruzeiros». */
function gerirComo(){ const L=CAP.gclubes||[]; if(MOD!=='cru'||!CAP.cruAcesso||L.length<2) return '';
  return `<label class="row" style="gap:4px" title="É gestor de cruzeiros de vários clubes: escolha qual está a gerir">Gerir como: <select data-gerircomo="1">${L.map(c=>`<option value="${esc(c)}" ${c===V.club?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`; }
const GP={d:null,busy:false,msg:null};
const GP_ERR={clube:'Escolha um clube válido.',menor:'Só maiores de idade podem ser gestores de cruzeiros.',ja:'Já é gestor(a) de cruzeiros deste clube.',pendente:'Já tem um pedido à espera neste clube.',limite:'Tem demasiados pedidos à espera.',denied:'Esta conta não pode fazer este pedido.',busy:'O servidor está ocupado; tente de novo.'};
function cardGestor(){ if(MOD!=='cru'||!CAP.gas||!CAP.code) return ''; if(!(isAthlete()||V.role==='coach'||V.role==='juiz'||CAP.cruAcesso)) return '';
  if(!GP.d&&!GP.busy){ GP.busy=true; gasCall('gestorMeus',CAP.code||'').then(t=>{ GP.d=JSON.parse(t); }).catch(e=>{ GP.d={ok:false}; }).finally(()=>{ GP.busy=false; render(); }); }
  const d=GP.d, cab='<div class="card" style="max-width:560px;margin-top:14px"><h2>Gestor de cruzeiros</h2>';
  if(!d) return cab+'<p class="note">A carregar…</p></div>'; if(!d.ok) return '';
  const ja=gClubes(d.gestor), ped=(d.pedidos||[]).map(p=>p.clube), livres=orgCodes().filter(c=>!['ARVS','JURI','GESTOR'].includes(c)&&!ja.includes(c)&&!ped.includes(c));
  return cab+`<p class="note">Um gestor de cruzeiros gere, nesta página, as provas de cruzeiro que um clube lhe atribuir. O pedido vai para o clube, que o aceita (e escolhe as provas) ou recusa; recebe um e-mail com a decisão.</p>
   ${ja.length?`<p style="margin-top:6px">É gestor(a) de: ${esc(gResumo(d.gestor))}.${CAP.cruAcesso?'':' Para gerir, termine a sessão e volte a entrar nesta página.'}</p>`:''}
   ${ped.length?`<ul class="log" style="margin-top:6px">${(d.pedidos||[]).map(p=>`<li>Pedido a ${esc(clubName(p.clube))} · à espera do clube · <button type="button" class="linkbtn" data-act="gpcancel" data-c="${esc(p.clube)}">Cancelar o pedido</button></li>`).join('')}</ul>`:''}
   ${!d.pode?'<p class="note" style="margin-top:6px">Só maiores de idade podem ser gestores de cruzeiros.</p>':livres.length?`<div class="row" style="gap:8px;align-items:flex-end;margin-top:10px;flex-wrap:wrap"><label class="f">Clube<select id="gpClube">${livres.map(c=>`<option value="${esc(c)}">${esc(clubName(c))}</option>`).join('')}</select></label><button class="pri" data-act="gppedir" ${GP.busy?'disabled':''}>Pedir para ser gestor de cruzeiros</button></div>`:''}
   ${GP.msg?`<div class="msg ${GP.msg[0]}" style="margin-top:8px">${esc(GP.msg[1])}</div>`:''}</div>`; }
const GS={d:null,busy:false,msg:null};
const GS_ERR={provas:'Escolha provas de cruzeiro deste clube.',menor:'Esta pessoa não é maior de idade.',conta:'A conta desta pessoa já não existe.',nao:'Este pedido ou gestor já não existe (recarregue).',denied:'Só a conta do clube ou a ARVS podem fazer isto.',busy:'O servidor está ocupado; tente de novo.'};
const gsProvas = key => { const r=document.querySelector(`[name="gt_${CSS.escape(key)}"]:checked`); if(!r||r.value==='todas') return 'todas'; return [...document.querySelectorAll(`[data-gp="${CSS.escape(key)}"]:checked`)].map(x=>x.value); };
function secGestores(){
  if(!GS.d&&!GS.busy){ GS.busy=true; gasCall('gestorPedidos',CAP.code||'').then(t=>{ GS.d=JSON.parse(t); }).catch(e=>{ GS.d={ok:false,code:String(e&&e.message||e)}; }).finally(()=>{ GS.busy=false; render(); }); }
  const d=GS.d; let h='';
  if(!d) h='<p class="note">A carregar…</p>';
  else if(!d.ok) h=`<div class="msg err">Não foi possível carregar (${esc(d.code==='denied'?'sem permissão':d.code||'erro')}).</div>`;
  else {
    const et=cl=>(d.etapas||[]).filter(s=>s.club===cl||s.club2===cl);
    const escolha=(key,cl,prov)=>{ const todas=prov==='todas', L=et(cl);
      return `<div style="margin-top:8px"><label class="row" style="gap:6px"><input type="radio" name="gt_${esc(key)}" value="todas" ${todas?'checked':''}> Todas as provas de cruzeiro do clube (também as que forem criadas depois)</label>
       <label class="row" style="gap:6px;margin-top:4px"><input type="radio" name="gt_${esc(key)}" value="lista" ${todas?'':'checked'}> Só estas provas:</label>
       <div style="margin-left:24px">${L.length?L.map(s=>`<label class="row" style="gap:6px"><input type="checkbox" data-gp="${esc(key)}" value="${esc(s.id)}" ${!todas&&(prov||[]).includes(s.id)?'checked':''}> ${esc(s.nome)}${s.data?' · '+esc(s.data):''}</label>`).join(''):'<span class="mute">O clube ainda não tem provas de cruzeiro.</span>'}</div></div>`; };
    const ped=d.pedidos||[], ges=d.gestores||[], quem=x=>`<span class="mute">«${esc(x.k)}» · ${x.a?'conta de atleta':'utilizador'}${isAdmin()?' · '+esc(x.clube):''}</span>`;
    h=`<h3 style="margin-top:14px">Pedidos</h3>${ped.length?ped.map(p=>`<div class="card" style="margin-top:8px"><b>${esc(p.nome)}</b> ${quem(p)} <span class="mute">· ${esc(String(p.em||'').slice(0,10))}</span>${escolha('p_'+p.id,p.clube,'todas')}
       <div class="row" style="margin-top:10px;gap:8px"><button class="pri" data-act="gsaceitar" data-id="${esc(p.id)}">Aceitar</button><button data-act="gsrecusar" data-id="${esc(p.id)}">Recusar</button></div></div>`).join(''):'<p class="note">Não há pedidos à espera.</p>'}
     <h3 style="margin-top:18px">Gestores atuais</h3>${ges.length?ges.map((g,i)=>{ const key='g'+i;
       return `<details class="card" style="margin-top:8px"><summary><b>${esc(g.nome)}</b> ${quem(g)} · ${g.provas==='todas'?'todas as provas':(g.provas||[]).length+' prova(s)'}</summary>${escolha(key,g.clube,g.provas)}
        <div class="row" style="margin-top:10px;gap:8px"><button class="pri" data-act="gsmudar" data-gk="${key}" data-k="${esc(g.k)}" data-a="${g.a?1:0}" data-c="${esc(g.clube)}">Gravar as provas</button><button data-act="gsretirar" data-k="${esc(g.k)}" data-a="${g.a?1:0}" data-c="${esc(g.clube)}">Deixar de ser gestor</button></div></details>`; }).join(''):'<p class="note">Ainda não há gestores de cruzeiros.</p>'}`;
  }
  return `<div class="card"><h2>Gestores de cruzeiros</h2><p class="note">Atletas, treinadores e oficiais maiores de idade podem pedir para ser gestores das provas de cruzeiro do clube. Um gestor entra com o seu nome e gere as provas que o clube lhe atribuir (como a conta do clube); pode alterar os barcos e os rankings do clube, mas não decide pedidos de outros gestores.</p>
   ${GS.msg?`<div class="msg ${GS.msg[0]}" style="margin-top:8px">${esc(GS.msg[1])}</div>`:''}${h}<div class="row" style="margin-top:14px"><button class="sm ghost" data-act="gsrecarregar">Recarregar</button></div></div>`; }
/* Atleta: cria a sua conta. A L.D. e a data de nascimento têm de ser iguais às da inscrição (uma conta por L.D.). */
function viewCriarCru(){ const f=ATL.nova||{}, v=k=>esc(f[k]||'');
  const inp=(k,lab,extra='')=>`<label class="f" style="margin-top:8px">${lab}<input data-an="${k}" value="${v(k)}" ${extra}></label>`;
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1><div class="card" style="max-width:480px;margin-top:14px"><h2>Criar conta de Atleta Cruzeiro</h2>
   <p class="note">Para quem navega em cruzeiros e não tem licença desportiva. Com esta conta regista o seu barco, altera os dados, indica a tripulação e inscreve-se nas etapas. Só para maiores de 18 anos.</p>
   <p class="note">Tem licença desportiva (vela ligeira, treinador ou oficial)? <button type="button" class="linkbtn" data-act="atlcrucom">Crie a conta com a licença</button>: fica a mesma conta para tudo.</p>
   ${ATL.err?`<div class="msg err">${esc(ATL.err)}</div>`:''}
   ${inp('nome','Nome completo * <span class="mute">(primeiro e último)</span>','maxlength="60" autocomplete="name"')}
   ${inp('nasc','Data de nascimento *','type="date" max="'+hojeISO()+'"')}
   ${inp('user','Nome de utilizador * <span class="mute">(3 a 30: letras sem acentos, números, . _ -)</span>','maxlength="30" autocapitalize="off" autocomplete="username"')}
   ${inp('senha','Palavra-passe * <span class="mute">(pelo menos 6 caracteres)</span>','type="password" maxlength="100" autocomplete="new-password"')}
   ${inp('senha2','Repita a palavra-passe *','type="password" maxlength="100" autocomplete="new-password"')}
   ${inp('tel','Telefone','maxlength="30" inputmode="tel"')}
   ${inp('email','Email * <span class="mute">(serve para recuperar a palavra-passe e para a ARVS lhe enviar mensagens)</span>','maxlength="80" type="email" autocomplete="email"')}
   <input data-an="site" value="" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
   <div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="atlcriarcru" ${ATL.busy?'disabled':''}>${ATL.busy?'A criar…':'Criar conta'}</button><button type="button" class="ghost" data-act="atlvoltar">Voltar</button></div></div></div></section>`; }
async function atlCriarCru(){ const f={}; document.querySelectorAll('[data-an]').forEach(i=>f[i.dataset.an]=i.value.trim()); f.user=(f.user||'').toLowerCase();
  ATL.nova={nome:f.nome,nasc:f.nasc,user:f.user,tel:f.tel,email:f.email}; ATL.err='';
  if(!f.nome||!f.nasc||!f.user||!f.senha||!f.email){ ATL.err='Preencha o nome, a data de nascimento, o utilizador, a palavra-passe e o email.'; render(); return; }
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)){ ATL.err='O email não parece válido.'; render(); return; }
  if(f.senha!==f.senha2){ ATL.err='As duas palavras-passe não são iguais.'; render(); return; }
  delete f.senha2; ATL.busy=true; render();
  try{ const r=JSON.parse(await gasCall('criarContaCruzeiro',f));
    if(r.ok){ r.user=f.user; ATL.nova={}; V.atlNova=false; ATL.cruSem=false; gasSessao(r); sesGrav(r); V.sec='meus'; V.msg=['ok','Conta criada com o utilizador «'+f.user+'». Já pode registar o seu barco.']; }
    else ATL.err=({jaconta:'Já existe uma conta com estes dados (ou com este e-mail). Volte atrás e entre com as mesmas credenciais da vela ligeira. Se não se lembra, use «Esqueci-me do utilizador» ou «Esqueci-me da palavra-passe» na página de entrada.',ligeira:'Já está inscrito na vela ligeira: ainda não tem conta, mas não precisa de uma de Atleta Cruzeiro. Carregue em «Crie a conta com a licença» e use a sua licença desportiva: fica a mesma conta para vela ligeira e cruzeiros.',nome2:'Escreva o nome completo (primeiro e último).',menor:'A conta de Atleta Cruzeiro é só para maiores de 18 anos.',limite:'Demasiados pedidos agora. Tente mais tarde ou fale com a ARVS.'})[r.code]||ATL_ERR[r.code]||('Não foi possível criar a conta ('+r.code+').'); }
  catch(e){ ATL.err='Não foi possível criar a conta: '+String(e&&e.message||e); }
  finally{ ATL.busy=false; render(); } }
function viewCriarConta(){ if(MOD==='cru'&&ATL.cruSem!==false) return viewCriarCru(); const f=ATL.nova||{}, v=k=>esc(f[k]||'');
  const inp=(k,lab,extra='')=>`<label class="f" style="margin-top:8px">${lab}<input data-an="${k}" value="${v(k)}" ${extra}></label>`;
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1><div class="card" style="max-width:480px;margin-top:14px"><h2>Criar conta</h2>
   <p class="note">É a conta de todos os que têm licença desportiva: atletas, treinadores e oficiais. Treinadores e oficiais pedem depois o acesso em «Dados da conta».</p>
   <p class="note">Pode criar a conta mesmo antes de se inscrever. A conta fica <b>ativa</b> quando houver uma inscrição sua no Campeonato do Algarve com a mesma licença desportiva e a mesma data de nascimento; até lá vê o mesmo que o público. Se já está inscrito, a data tem de ser igual à da inscrição (se não estiver certa, fale com o seu clube). Cada licença só pode ter uma conta. Com a conta vê os seus dados e resultados, corrige a vela e os contactos, inscreve-se nas etapas e entrega pedidos aos oficiais sem pôr a data de nascimento.</p>
   ${ATL.err?`<div class="msg err">${esc(ATL.err)}</div>`:''}
   ${inp('ld','Licença desportiva *','maxlength="20" inputmode="numeric" autocomplete="off"')}
   ${inp('nasc','Data de nascimento *','type="date" max="'+hojeISO()+'"')}
   ${inp('nome','Nome <span class="mute">(primeiro e último; obrigatório se ainda não estiver inscrito)</span>','maxlength="60" autocomplete="name"')}
   ${inp('user','Nome de utilizador * <span class="mute">(3 a 30: letras sem acentos, números, . _ -)</span>','maxlength="30" autocapitalize="off" autocomplete="username"')}
   ${inp('senha','Palavra-passe * <span class="mute">(pelo menos 6 caracteres)</span>','type="password" maxlength="100" autocomplete="new-password"')}
   ${inp('senha2','Repita a palavra-passe *','type="password" maxlength="100" autocomplete="new-password"')}
   ${inp('tel','Telefone do atleta','maxlength="30" inputmode="tel"')}
   ${inp('email','Email * <span class="mute">(do atleta ou do responsável; serve para a ARVS poder enviar mensagens)</span>','maxlength="80" type="email" autocomplete="email"')}
   <div id="anResp"${eMenor(f.nasc)?'':' hidden'}><h3 style="margin-top:14px">Responsável (pai ou mãe)</h3><p class="note">Para menores de 18 anos. Só o próprio atleta altera estes dados, na sua conta.</p>
   ${inp('respNome','Nome do responsável','maxlength="80"')}${inp('respTel','Telefone do responsável','maxlength="30" inputmode="tel"')}${inp('respEmail','Email do responsável','maxlength="80" type="email"')}</div>
   <input data-an="site" value="" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
   <div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="atlcriar" ${ATL.busy?'disabled':''}>${ATL.busy?'A criar…':'Criar conta'}</button><button type="button" class="ghost" data-act="atlvoltar">Voltar</button></div></div></div></section>`; }
document.addEventListener('input', ev=>{ const t=ev.target; if(t&&t.dataset&&t.dataset.an==='nasc'){ const d=document.getElementById('anResp'); if(d) d.hidden=!eMenor(t.value); } });
const ATL_ERR={resptel:'O telefone do responsável não parece válido.',respemail:'O email do responsável não parece válido.',nome1:'O primeiro nome não pode mudar (pode corrigir os outros nomes). Para outras mudanças, fale com a ARVS.',nascinv:'A data de nascimento não é válida.',nome:'Ainda não está inscrito: escreva o seu nome (primeiro e último).',temconta:'Esta licença desportiva já tem acesso à página (utilizador de clube, treinador ou oficial). Entre com esse utilizador: o separador «Eu, atleta» tem os seus dados. Se não se lembra do utilizador, use «Esqueci-me do utilizador» na página de entrada.',ld:'A licença desportiva deve ter só algarismos (até 12).',nasc:'A data de nascimento não é igual à da inscrição. Confirme a data ou fale com o seu clube.',semnasc:'A sua inscrição ainda não tem a data de nascimento. Peça ao seu clube para a acrescentar e depois crie a conta.',existe:'Já existe uma conta para essa licença desportiva. Se se esqueceu do utilizador ou da palavra-passe, use «Esqueci-me do utilizador» ou «Esqueci-me da palavra-passe» na página de entrada. Se não foi criada por si, fale com a ARVS.',usado:'Esse nome de utilizador já existe. Escolha outro.',user:'O nome de utilizador deve ter 3 a 30 caracteres: letras sem acentos, números, ponto, hífen ou sublinhado.',senha:'A palavra-passe deve ter pelo menos 6 caracteres.',bloq:'Demasiadas tentativas com essa licença. Espere uma hora e tente outra vez.',senhaAtual:'A palavra-passe atual não está certa.',email:'O email é obrigatório e tem de ser válido.',emailclube:'Esse e-mail pertence a uma conta de clube. Use um e-mail pessoal.'};
async function atlCriar(){ const f={}; document.querySelectorAll('[data-an]').forEach(i=>f[i.dataset.an]=i.value.trim()); f.user=(f.user||'').toLowerCase();
  ATL.nova={ld:f.ld,nasc:f.nasc,nome:f.nome,user:f.user,tel:f.tel,email:f.email,respNome:f.respNome,respTel:f.respTel,respEmail:f.respEmail}; ATL.err='';
  if(!f.ld||!f.nasc||!f.user||!f.senha||!f.email){ ATL.err='Preencha a licença, a data de nascimento, o utilizador, a palavra-passe e o email.'; render(); return; }
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)){ ATL.err='O email não parece válido.'; render(); return; }
  if(f.senha!==f.senha2){ ATL.err='As duas palavras-passe não são iguais.'; render(); return; }
  delete f.senha2; ATL.busy=true; render();
  try{ const r=JSON.parse(await gasCall('criarContaAtleta',f));
    if(r.ok){ r.user=f.user; ATL.nova={}; V.atlNova=false; gasSessao(r); sesGrav(r); V.sec='meus'; V.msg=['ok','Conta criada com o utilizador «'+f.user+'».'+(r.estado&&r.estado!=='ok'?'':' Já está ativa.')]; }
    else ATL.err=ATL_ERR[r.code]||('Não foi possível criar a conta ('+r.code+').'); }
  catch(e){ ATL.err='Não foi possível criar a conta: '+String(e&&e.message||e); }
  finally{ ATL.busy=false; render(); } }
async function gasEntrar(user, pass){
  V.loginMsg=''; V.loginOk=''; 
  try{ let gc0=''; try{ gc0=MOD==='cru'?(localStorage.getItem('ca_gc')||''):''; }catch(e){} const r=JSON.parse(await gasCall('entrar', user, pass, MOD, gc0));
    if(r.ok){ r.user=String(user||'').trim().toLowerCase(); gasSessao(r); sesGrav(r); trazerRascunho(); if(r.cruAcesso) V.msg=['ok','Entrou como gestor de cruzeiros de '+(r.clube||'')+'.']; V.sec=r.tipo==='chegadas'?'chegadas':r.tipo==='juiz'?'juri':r.tipo==='treinador'?'slist':r.tipo==='atleta'?'meus':r.clube==='ARVS'?'admin':'chegadas'; render(); return true; }
    V.loginMsg=r.code==='modal'?(r.modal==='cru'&&MOD==='cru'?'Esta conta de gestor de cruzeiros não tem clube atribuído: fale com a ARVS.':r.modal==='lig'?'Esta conta de clube é só de vela ligeira: entre na página da vela ligeira.':'Esta conta de clube é só de cruzeiros: entre na página de cruzeiros.'):r.code==='pendente'?'O seu pedido de acesso ainda aguarda a validação do clube (ou da ARVS).':'Utilizador ou palavra-passe errados.'; render();
  }catch(e){ V.loginMsg='Não foi possível entrar: '+String(e&&e.message||e); render(); }
  return false; }
/* Treinadores: registo, validação pelo clube e mudança de clube */
const TR={clubes:null,lista:null,minha:null,err:'',feito:''};
const TR_ERR={tel:'Telemóvel inválido: use só algarismos e espaços (pode começar por +).',recq:'Escreva a sua licença desportiva (só algarismos) ou o e-mail registado na conta.',user:'O utilizador tem de ter 3 a 30 letras, números, ponto, hífen ou _ (sem espaços).',nome:'Escreva o seu nome completo.',senha:'A palavra-passe tem de ter pelo menos 6 caracteres.',clube:'Escolha o clube.',classes:'Escolha pelo menos uma classe.',existe:'Esse nome de utilizador já existe ou já tem um pedido pendente. Escolha outro.',limite:'Demasiados pedidos agora. Tente mais tarde ou fale com a ARVS.',denied:'Sem permissão ou sessão expirada.',nao:'Já não existe.',idade:'O acesso de treinador a partir da conta de atleta é só para quem tem 18 anos ou mais.',conta:'A sua conta de atleta está bloqueada: a data de nascimento não é igual à da inscrição. Fale com o seu clube.',senhaAtual:'A palavra-passe não está certa.',senhaCurta:'A sua palavra-passe tem mais de 60 caracteres: mude-a primeiro em «Mudar a palavra-passe».',temconta:'Esta licença desportiva já tem um utilizador com acesso. Fale com a ARVS.',area:'Escolha a Comissão de Regatas, a Comissão de Protestos ou as duas.',email:'Escreva um e-mail válido.',expirou:'O código expirou ou já foi usado. Peça outro.',codigo:'O código não está certo.',tentativas:'Demasiadas tentativas. Peça outro código.',senha2:'As duas palavras-passe não são iguais.',emailclube:'Esse e-mail já é usado por outra conta (as contas de clube têm de ter um e-mail só delas, diferente dos e-mails pessoais).'};
const trClsNome = c => (S.classes.find(x=>x.id===c)||{}).name||c;
const trClsBox = (attr,sel,lista) => (lista||clsCampeonato().map(c=>c.id)).map(c=>`<label style="margin-right:14px;white-space:nowrap"><input type="checkbox" ${attr} value="${esc(c)}" ${sel===null||(sel||[]).includes(c)?'checked':''}> ${esc(trClsNome(c))}</label>`).join('');
/* Nos cruzeiros não há classes de treinador: pedidos, validação e classes dos treinadores tratam-se só na página da vela ligeira
   (gravar aqui deixava o treinador só com a classe ORC e tirava-lhe as da vela ligeira). */
const TR_LIG='<div class="card" style="max-width:560px;margin-top:14px"><h2>Treinadores</h2><p class="note">Os acessos de treinador (pedidos, validação e classes) tratam-se na página da vela ligeira: <a href="https://campeonatoalgarve.github.io/velaligeira/#clubes">abrir a página da vela ligeira</a>. A mesma conta funciona nas duas páginas.</p></div>';
function viewTreinReg(){
  if(MOD==='cru') return `<section class="band"><div class="wrap"><h1>A minha conta</h1>${TR_LIG}<div class="row" style="margin-top:12px"><button class="ghost" type="button" data-act="trvoltar">Voltar</button></div></div></section>`;
  if(!TR.clubes&&!TR.busyC){ TR.busyC=true; gasCall('treinClubes').then(t=>{ const r=JSON.parse(t); TR.clubes=r.ok?r.clubes:[]; }).catch(()=>{ TR.clubes=[]; }).finally(()=>{ TR.busyC=false; render(); }); }
  if(TR.feito) return `<section class="band"><div class="wrap"><h1>A minha conta</h1><div class="card" style="max-width:520px;margin-top:14px"><h2>Pedido enviado</h2><p>O pedido foi enviado ao clube <b>${esc(clubName(TR.feito))}</b>. Quando o clube o validar, entra com o utilizador e a palavra-passe que escolheu.</p><div class="row" style="margin-top:12px"><button type="button" data-act="trvoltar">Voltar</button></div></div></div></section>`; 
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1><div class="card" style="max-width:560px;margin-top:14px"><h2>Treinador: pedir acesso</h2><p class="note">Escolha o clube onde treina e as classes de que é responsável. O clube tem de validar o pedido antes de poder entrar. Se mudar de clube, pode pedir novo acesso na sua área.</p>${TR.err?`<div class="msg err">${esc(TR.err)}</div>`:''}
   <label class="f" style="margin-top:8px">Nome completo<input id="trNome" autocomplete="name"></label>
   <label class="f" style="margin-top:8px">E-mail (para recuperar a palavra-passe)<input id="trEmail" type="email" autocomplete="email"></label>
   <label class="f" style="margin-top:8px">Utilizador (a escolher)<input id="trUser" autocomplete="username" autocapitalize="off"></label>
   <label class="f" style="margin-top:8px">Palavra-passe (mínimo 6)<input id="trPass" type="password" autocomplete="new-password"></label>
   <label class="f" style="margin-top:8px">Clube<select id="trClube"><option value="">—</option>${(TR.clubes||[]).map(c=>`<option value="${esc(c)}">${esc(clubName(c))}</option>`).join('')}</select></label>
   <div style="margin-top:8px"><b>Classes que treina</b><div style="margin-top:4px">${trClsBox('data-trc',[])}</div></div>
   <input id="trSite" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
   <div class="row" style="margin-top:12px"><button class="pri" type="button" data-act="trreg">Pedir acesso</button><button class="ghost" type="button" data-act="trvoltar">Voltar</button></div></div></div></section>`; }
function secTreinMeu(){
  if(MOD==='cru') return TR_LIG;
  if(TR.minha===null&&!TR.busyM){ TR.busyM=true; gasCall('treinMinha',CAP.code||'').then(t=>{ const r=JSON.parse(t); TR.minha=r.ok?r:{err:1}; if(r.ok){ V.club=r.clube; CAP.tcls=r.classes; } }).catch(()=>{ TR.minha={err:1}; }).finally(()=>{ TR.busyM=false; render(); }); }
  const m=TR.minha; if(!m||m.err) return `<div class="card"><p class="note">${m?'Não foi possível carregar.':'A carregar…'}</p></div>`;
  const juiz=V.role!=='coach'; const atual=juiz?'<p>Tem acesso de oficial. Se também é treinador, peça aqui para se juntar a um clube: depois de o clube validar, <b>termine a sessão e entre de novo</b> para ver os separadores de treinador. Mantém os acessos de oficial (e de atleta, se os tiver).</p>':m.clube?`<p>Está no clube <b>${esc(clubName(m.clube))}</b>. Classes que treina:</p><div style="margin:6px 0">${trClsBox('data-trk',null,m.classes)}</div><p class="note">Desmarque as classes que deixa de treinar. Para deixar o clube, desmarque todas.</p><div class="row"><button class="ghost" data-act="trsair">Deixar as classes desmarcadas</button></div>`:'<p>De momento não está associado a nenhum clube: não vê atletas nem pode alterar inscrições. Peça para se juntar a um clube aqui em baixo.</p>';
  const pend=m.pend?`<div class="msg warn" style="margin-top:12px">Pedido pendente para o clube <b>${esc(clubName(m.pend.clube))}</b> (${m.pend.classes.map(c=>esc(trClsNome(c))).join(', ')}): aguarda validação. <button class="sm ghost" data-act="trcancel">Cancelar pedido</button></div>`:'';
  return `<div class="card"><h2>O meu clube</h2>${atual}${pend}<h3 style="margin-top:18px">Pedir para se juntar a um clube</h3><p class="note">Serve para mudar de clube ou acrescentar classes. O clube escolhido tem de validar; até lá mantém o acesso atual.</p>
   <label class="f" style="max-width:26em">Clube<select id="trpClube"><option value="">—</option>${(m.clubes||[]).map(c=>`<option value="${esc(c)}">${esc(clubName(c))}</option>`).join('')}</select></label>
   <div style="margin:8px 0"><b>Classes</b><div style="margin-top:4px">${trClsBox('data-trp',[])}</div></div><div class="row"><button class="pri" data-act="trpedir">Pedir acesso</button></div></div>`; }
function secTreins(){
  if(MOD==='cru') return TR_LIG;
  if(TR.lista===null&&!TR.busyL){ TR.busyL=true; gasCall('treinLista',CAP.code||'').then(t=>{ const r=JSON.parse(t); TR.lista=r.ok?r:{err:1}; }).catch(()=>{ TR.lista={err:1}; }).finally(()=>{ TR.busyL=false; render(); }); }
  const L=TR.lista; if(!L||L.err) return `<div class="card"><p class="note">${L?'Não foi possível carregar os treinadores.':'A carregar…'}</p></div>`;
  const arvs=isAdmin();
  const pend=L.pend.length?L.pend.map(p=>`<div class="card" style="margin:8px 0"><p><b>${esc(p.nome)}</b> (${esc(p.user)}) pede acesso${arvs?' ao clube <b>'+esc(clubName(p.clube))+'</b>':''}${p.atleta?' · atleta (L.D. '+esc(p.ld||'')+'): a conta de atleta passa a treinador':p.novo?' · conta nova':' · já é treinador (mudança de clube ou de classes)'}</p><div style="margin:4px 0">${trClsBox('data-trd="'+esc(p.user)+'"',null,p.classes)}</div><div class="row"><button class="pri sm" data-act="trok" data-u="${esc(p.user)}">Validar</button><button class="ghost sm" data-act="trno" data-u="${esc(p.user)}">Rejeitar</button></div></div>`).join(''):'<p class="note">Não há pedidos por validar.</p>';
  const act=L.act.length?L.act.map(a=>`<div class="card" style="margin:8px 0"><p><b>${esc(a.nome)}</b> <span class="mute">(${esc(a.user)})</span>${arvs?' · '+esc(clubName(a.clube)):''}${a.tel?` · <a href="tel:${esc(String(a.tel).replace(/\s/g,''))}">${esc(a.tel)}</a>`:''}</p><div style="margin:4px 0">${trClsBox('data-trx="'+esc(a.user)+'"',a.classes)}</div><div class="row"><button class="pri sm" data-act="trcls" data-u="${esc(a.user)}">Gravar classes</button><button class="ghost sm" data-act="trret" data-u="${esc(a.user)}">Retirar acesso</button></div></div>`).join('')+'<p class="note" style="margin-top:6px">Para mudar as classes de um treinador, marque ou desmarque e carregue em «Gravar classes». Tem de ficar pelo menos uma; para tirar todas, use «Retirar acesso».</p>':'<p class="note">Ainda não há treinadores com acesso.</p>';
  return `<div class="card"><h2>Treinadores</h2><p class="note">Os treinadores pedem acesso ao seu clube na página de entrada. Valide só quem treina mesmo no clube. Pode mudar as classes de um treinador ou retirar-lhe o acesso em qualquer altura (se retirar o acesso, a conta dele fica, sem clube, e pode pedir outro). ${arvs?'A ARVS pode validar, mudar classes e retirar em todos os clubes.':''}</p><h3 style="margin-top:12px">Pedidos por validar</h3>${pend}<h3 style="margin-top:16px">Treinadores com acesso</h3>${act}</div>`; }
/* Sessão guardada no dispositivo (6 h, como no servidor). Em localStorage para o telemóvel não perder a sessão
   quando o navegador descarta o separador (trocar de aplicação, gravar, voltar). */
const SES_H=6*3600*1000;
const SES_CRU='ca_ses_cru'; // sessão com acesso de clube só nos cruzeiros: a página da vela ligeira não a lê
function sesLer(){ if(window.SEM_REDE) return null; /* sem servidor: só consulta, a sessão fica guardada (index.html) */ try{ const o=JSON.parse((MOD==='cru'&&localStorage.getItem(SES_CRU))||localStorage.getItem('ca_ses')||'null'); if(!o) return null;
    if(o.at&&Date.now()-o.at>SES_H){ sesApagar(); return null; } return o.r||o; }catch(e){ return null; } }
function sesGrav(r){ try{ const k=MOD==='cru'&&r&&r.cruAcesso?SES_CRU:'ca_ses'; let at=0; try{ at=(JSON.parse(localStorage.getItem(k)||'{}')||{}).at||0; }catch(e){}
    if(!at||Date.now()-at>SES_H) at=Date.now();
    if(k==='ca_ses') localStorage.removeItem(SES_CRU);
    localStorage.setItem(k,JSON.stringify({at:at,r:r})); }catch(e){} }
function sesApagar(){ try{ localStorage.removeItem('ca_ses'); localStorage.removeItem(SES_CRU); sessionStorage.removeItem('ca_ses'); }catch(e){} }
function gasSessao(r){ try{ BC.list=null; BC.f=null; BC.err=''; BC.esc=null; BP.l=null; DN.m=null; RT.l=null; RT.dec=[]; RT.ab=null; RT.msg=null; }catch(e){} OFPV=null; STF.f=null; STF.ins=null; STF.msg=null; V.vista=''; V.minha=false; TR.minha=null; NASC.m=null; ATL.ins=null; setTimeout(loadNasc,0); CAP.user=r.user||''; CAP.modal=r.modal||''; CAP.gclubes=r.gclubes||[]; CAP.provas=Array.isArray(r.provas)?r.provas:null; CAP.cruAcesso=!!r.cruAcesso; try{ GP.d=null; GP.msg=null; GS.d=null; GS.msg=null; }catch(e){} CAP.code=r.token; CAP.me=r.nome; CAP.etapa=r.etapa||''; CAP.nom=r.nomeacoes||{}; CAP.tcls=r.classes||[]; CAP.ldConta=r.ld||''; CAP.atlEstado=r.estado||''; CAP.ld=(r.tipo==='atleta'&&r.estado&&r.estado!=='ok')?'':(r.ld||''); ATL.conta=null; CONF.c=null; CONF.err=''; setTimeout(loadConf,0); if(r.tipo==='chegadas'){ V.role='chegadas'; V.club=null; V.sec='chegadas'; V.stage=CAP.etapa; } else if(r.tipo==='juiz'){ V.role='juiz'; V.club=null; V.sec='juri'; } else if(r.tipo==='atleta'){ V.role='athlete'; V.club=null; } else if(r.tipo==='treinador'){ V.role='coach'; V.club=r.clube; } else if(r.clube==='ARVS'){ V.role='admin'; V.club='ARVS'; } else { V.role='club'; V.club=r.clube; } }
/* Datas de nascimento completas: só com sessão iniciada (nascimentos.json na pasta privada do Drive).
   O estado público (estado.json) só tem o ano. Chave: licença desportiva; sem licença, 'id:'+id do inscrito. */
const NASC={m:null,busy:false};
const nascKey = e => String(e.ld||'').trim() || 'id:'+e.id;
const nascGrav = e => NASC.m ? (NASC.m[String(e.ld||'').trim()] || NASC.m['id:'+e.id] || '') : '';
const nascOf = e => e&&'_nasc' in e ? e._nasc : nascGrav(e);
const fmtData = d => /^\d{4}-\d{2}-\d{2}$/.test(d||'') ? d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4) : '';
async function loadNasc(){ if(NASC.busy||!CAP.code||V.role==='chegadas') return; NASC.busy=true;
  try{ const r=JSON.parse(await gasCall('nascimentos',CAP.code)); NASC.m=r.ok?(r.nasc||{}):{}; }catch(e){ NASC.m={}; } finally{ NASC.busy=false; render(); } }
async function saveNasc(list){
  try{ const r=JSON.parse(await gasCall('gravarNascimentos',CAP.code||'',list));
    if(r.ok){ const no=r.recusados||[]; NASC.m=NASC.m||{}; list.forEach(x=>{ if(no.includes(x.k)) return; if(x.d) NASC.m[x.k]=x.d; else delete NASC.m[x.k]; });
      V.msg=no.length?['warn','Gravado, mas '+no.length+' data(s) de nascimento não foram aceites (atletas de outro clube).']:['ok','Gravado. A data de nascimento completa só se vê com sessão iniciada; na página pública aparece só o ano.']; }
    else V.msg=['err','As datas de nascimento não foram gravadas ('+r.code+').']; }
  catch(e){ V.msg=['err','As datas de nascimento não foram gravadas: '+String(e&&e.message||e)]; }
  render(); }
function nascCell(e,ed){ const d=nascOf(e), y=birthYear(e.birth)||'';
  if(ed) return `<input class="small" type="date" data-ent="${e.id}" data-f="nasc" data-orig="${esc(d)}" value="${esc(d)}" style="width:9.5em"${NASC.m?'':' disabled title="A carregar…"'}>${!d&&y?`<div class="mute">ano ${y}</div>`:''}`;
  return d?esc(fmtData(d)):esc(y); }
function tabAtletasLeitura(clsId){ const ents=(S.entries[clsId]||[]).slice().sort(bySailClub); if(!ents.length) return '<div class="empty">Sem inscritos.</div>';
  return `<div class="scroll"><table><thead><tr><th>Vela</th><th class="stick">Atleta</th><th>Lic. desp.</th><th>Nascimento</th><th>Clube</th></tr></thead><tbody>${ents.map(e=>`<tr><td>${esc(e.sail)}</td><td class="stick">${esc(e.name)}</td><td>${esc(e.ld||'')}</td><td>${nascCell(e,false)}</td><td>${esc(e.club)}</td></tr>`).join('')}</tbody></table></div>`; }
/* ---------- Pedidos à Comissão de Protestos ----------
   Público: formulário de entrega (sem login) e quadro (audiências e decisão curta, só números de vela).
   Com sessão: júri nomeado (PCP/MCP) e ARVS gerem audiência e decisão; clubes veem os pedidos dos seus atletas.
   Rascunhos das decisões gravam-se sozinhos no servidor (recuperam-se noutro dispositivo). */
const PED_TIPO={protesto:'Protesto',reparacao:'Pedido de reparação',reabertura:'Pedido de reabertura de audiência',outro:'Outro pedido à Comissão de Protestos',revisao:'Pedido de revisão da classificação',pergunta:'Pergunta aos oficiais',penalizacao:'Declaração de penalização (voltas)',desistencia:'Aviso de desistência (RET)',equipamento:'Pedido de substituição de equipamento',tripulante:'Pedido de substituição de tripulante',naosai:'Declaração: não sai para a água'};
/* Tipos novos: só aparecem quando o servidor publicado os aceita (quadroJuri devolve a lista) */
/* Pedidos por etapa: só a partir do 1.º dia de regatas; depois de a etapa estar confirmada só reparação e reabertura (o servidor decide; null = ainda não sabemos) */
const pedEstado=st=>{ const j=confDe(st); if(!j){ if(!CONF.c&&!CONF.err&&!CONF.busy) loadConf(); return null; } return !j.inicio?'antes':j.fim?'fim':'ativa'; };
const pedAceite=k=>!['naosai','tripulante'].includes(k)||((JURI.q&&JURI.q.tipos)||[]).includes(k);
const PED_EST={recebido:'Recebido',agendado:'Audiência marcada',decidido:'Decidido',em_analise:'Em análise',corrigido:'Classificação corrigida',sem_alteracao:'Sem alteração',respondido:'Respondida',registado:'Registada',aprovado:'Aprovado',recusado:'Recusado',retirado:'Retirado',invalido:'Inválido'};
/* Destino dos pedidos: audiências → júri; revisão da classificação → comissão de regatas; perguntas → quem o atleta escolher */
const PED_DEST={cr:'Comissão de regatas',juri:'Comissão de Protestos',ct:'Comissão técnica',org:'Organização (clube organizador)'};
const pedGrupo=t=>t==='pergunta'?'q':t==='revisao'?'r':t==='penalizacao'?'p':t==='equipamento'?'e':t==='desistencia'?'d':t==='naosai'?'n':t==='tripulante'?'s':'a';
/* Aviso de desistência (RET): vai para a comissão de regatas; a CP também vê. O motivo nunca é público. */
const PED_RET={avaria:'Avaria',lesao:'Lesão ou indisposição',infracao:'Infração às regras',outro:'Outro'};
const estTxt=p=>pedGrupo(p.tipo)==='d'&&p.estado==='registado'?'Registado nas classificações':PED_EST[p.estado]||p.estado;
/* Ligação automática: aviso de desistência e pedido à CP sobre o mesmo barco, classe e regata. Só informa. */
const pedVela=v=>String(v||'').toUpperCase().replace(/POR|[\s\-–.]/g,'').replace(/^0+(?=\d)/,'');
function pedCruz(p){ const g=pedGrupo(p.tipo); if(g!=='a'&&g!=='d') return ''; const n=x=>(String(x.race||'').match(/\d+/)||[])[0]; if(!n(p)) return '';
  const velas=x=>[x.de&&typeof x.de==='object'?x.de.sail:x.de,...(x.contra||[]).map(c=>typeof c==='object'?c.sail:c)].map(pedVela).filter(String);
  const todos=new Map(); [...((JURI.q&&JURI.q.pedidos)||[]),...((JURI.full&&JURI.full.pedidos)||[])].forEach(x=>todos.set(x.id,x));
  const L=[...todos.values()].filter(x=>x.id!==p.id&&x.stage===p.stage&&pedGrupo(x.tipo)===(g==='a'?'d':'a')&&!['retirado','invalido'].includes(x.estado)&&familia(p.cls).includes(x.cls)&&n(x)===n(p)&&velas(x).some(v=>velas(p).includes(v)));
  return L.map(x=>`<div class="msg warn">⚠ ${g==='a'?`O barco ${esc(velas(x)[0])} entregou aviso de desistência às <b>${esc(String(x.at).slice(11,16))}</b> (desistência n.º ${x.n}).`:`Há o pedido n.º ${x.n} à Comissão de Protestos (${esc((PED_TIPO[x.tipo]||x.tipo).toLowerCase())}) sobre este barco nesta regata.`}</div>`).join(''); }
/* Substituição de equipamento danificado ou perdido: vai para a comissão de regatas (aprova ou recusa) */
const PED_EQ={casco:'Casco',vela:'Vela',mastro:'Mastro',retranca:'Retranca',leme:'Leme',patilhao:'Patilhão / bolina',outro:'Outro'};
const PED_MOT={danificado:'Danificado',perdido:'Perdido'};
const eqTxt=p=>[PED_EQ[p.equip]||'',PED_MOT[p.motivo]?'('+PED_MOT[p.motivo].toLowerCase()+')':''].filter(String).join(' ');
const PED_PEN={'1':'Uma volta','2':'Duas voltas',ret:'Desistência (RET)',outra:'Outra'};
const PED_COM={cr:'CR',juri:'CP',ct:'Comissão técnica',org:'Organização'};
const pedQuem=p=>p.de&&typeof p.de==='object'?(p.de.sail||p.de.name):(p.de||PED_DEST[p.por]||'');
const pedNum=p=>({d:'Desistência n.º ',q:'Pergunta n.º ',r:'Revisão n.º ',p:'Declaração n.º ',e:'Substituição n.º ',n:'Declaração n.º ',s:'Substituição n.º '}[pedGrupo(p.tipo)]||'N.º ')+p.n;
const PED_EST_GRUPO={d:['recebido','registado','retirado','invalido'],n:['recebido','registado','retirado','invalido'],s:['recebido','aprovado','recusado','retirado','invalido'],q:['recebido','respondido','retirado','invalido'],r:['recebido','em_analise','corrigido','sem_alteracao','retirado','invalido'],p:['recebido','registado','retirado','invalido'],e:['recebido','aprovado','recusado','retirado','invalido'],a:['recebido','agendado','decidido','retirado','invalido']};
const DEC_CURTA=['Improcedente','DSQ','DNE','Penalização em pontos','Reparação concedida','Reparação recusada','Advertência','Outra'];
const JURI={q:null,busy:false,full:null,fbusy:false,form:{},sent:null,sending:false,edit:{},rasc:null,use:{},timers:{},mine:{},cf:null};
const juriStage = id => S.stages.find(s=>s.id===id)||{};
async function loadQuadro(force){ if(JURI.busy||(JURI.q&&!force)) return; JURI.busy=true;
  try{ const r=JSON.parse(await gasCall('quadroJuri')); JURI.q=r.ok?r:{pedidos:[],prazos:{}}; }catch(e){ JURI.q={pedidos:[],prazos:{},err:1}; } finally{ JURI.busy=false; render(); } }
async function loadPedidos(force){ if(JURI.fbusy||(JURI.full&&!force)||!CAP.code) return; JURI.fbusy=true;
  // um pedido de cada vez: dois pedidos simultâneos ao servidor podem ficar pendurados
  try{ const r=JSON.parse(await gasCall('pedidosJuri',CAP.code)); let d={};
    try{ d=JSON.parse(await Promise.race([gasCall('rascunho',CAP.code,'*'), new Promise((_,rej)=>setTimeout(()=>rej(new Error('tempo')),15000))])); }catch(e){}
    JURI.full=r.ok?r:{pedidos:[],prazos:{},err:r.code}; JURI.rasc=(d&&d.ok&&d.r)||{}; }
  catch(e){ JURI.full={pedidos:[],prazos:{},err:String(e&&e.message||e)}; } finally{ JURI.fbusy=false; render(); } }
const fmtDia = d => /^\d{4}-\d{2}-\d{2}/.test(d||'') ? d.slice(8,10)+'/'+d.slice(5,7) : (d||'');
const hojeISO = () => { const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
/* Hora limite para protestos: hora de chegada do último barco da última regata do dia de cada frota + 60 min.
   Um prazo escrito à mão na gestão do júri (para esse dia) substitui o automático em todas as classes. */
const PRAZO_MIN=60;
/* Só o protesto e a reparação por incidente têm hora limite ligada à hora limite para protestos (RRV 60.3(b), 61.2). A reabertura tem prazo próprio (63.7(b)); os restantes pedidos não têm hora limite nas regras. */
const FORA_T=t=>t==='protesto'||t==='reparacao';
const prazoMin=stId=>+((S.stages.find(s=>s.id===stId)||{}).prazoMin)||PRAZO_MIN;
function prazoAuto(stId,clsId,dia){ const rs=S.races.filter(r=>r.stage===stId&&r.cls===clsId&&r.dia===dia); if(!rs.length) return '';
  const u=rs.reduce((a,b)=>b.n>a.n?b:a); if(!/^\d{2}:\d{2}$/.test(u.ult||'')) return '';
  const m=Math.min(+u.ult.slice(0,2)*60+ +u.ult.slice(3)+prazoMin(stId),23*60+59); return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); }
/* Prazo manual: «dia|classe» (só essa classe) passa à frente de «dia» (todas as classes), que passa à frente do automático. */
function prazoDe(prz,stId,clsId,dia){ const pz=(prz||{})[stId]||{}; return pz[dia+'|'+clsId]||pz[dia]||prazoAuto(stId,clsId,dia); }
function prazosHoje(prz,stId){ const dia=hojeISO(), pz=(prz||{})[stId]||{}, man=pz[dia];
  const esp=S.classes.some(c=>pz[dia+'|'+c.id]);
  if(man&&!esp) return [{txt:'todas as classes',h:man,man:true}];
  return S.classes.map(c=>({txt:c.name,h:prazoDe(prz,stId,c.id,dia),man:!!(pz[dia+'|'+c.id]||man)})).filter(x=>x.h); }
function prazosTxt(prz,stId){ const L=prazosHoje(prz,stId); if(!L.length) return '';
  return `<p class="note"><b>Hora limite para protestos hoje:</b> ${L.map(x=>`${esc(x.txt)} até às <b>${esc(x.h)}</b>`).join(' · ')}. <span class="mute">(${L.every(x=>x.man)?'Hora marcada pela organização.':(L.some(x=>x.man)?'Hora marcada pela organização ou, nas outras classes, hora':'Hora')+' de chegada do último barco da última regata do dia + '+prazoMin(stId)+' min.'})</span></p>`; }
/* A audiência tem uma hora fixa ou é «a seguir ao protesto n.º X» (aud.apos) */
const audH=a=>a&&a.apos?'a seguir ao protesto n.º '+a.apos:(a&&a.hora)||'';
/* Para ordenar: uma audiência «a seguir» fica logo depois daquela que refere */
function audOrd(p,L,vistos=new Set()){ const a=p.aud||{}; if(!a.apos) return (a.dia||'9999')+(a.hora||'99');
  vistos.add(p.n); const r=L.find(x=>x.stage===p.stage&&String(x.n)===String(a.apos)); return r&&!vistos.has(r.n)?audOrd(r,L,vistos)+'~'+String(p.n).padStart(4,'0'):(a.dia||'9999')+'99'; }
function audTxt(a){ return a&&(a.hora||a.dia||a.apos)?`${esc(fmtDia(a.dia))} ${esc(audH(a))}${a.local?' · '+esc(a.local):''}`:'a marcar'; }

/* Botão vermelho «Protestar» ao lado dos separadores da etapa: abre o formulário dos pedidos já em «Protesto». Só com contorno antes do 1.º dia; sai quando a etapa é confirmada (já não se aceitam protestos). */
function btnProtestar(st){ const j=confDe(st), D=diasEtapa(st), h=hojeISO(), e=!CAP.gas?'fim':j?pedEstado(st):D.length&&h<D[0]?'antes':D.length&&h>D[D.length-1]&&stageStatus(st)==='b-conf'?'fim':'ativa'; /* sem o estado do servidor, pelas datas */ return e==='fim'?'':`<button class="tab protbt${e==='antes'?' cedo':''}" data-act="protestar">Protestar</button>`; }
/* Separador «Pedidos»: só o prazo e o formulário */
function cardPedidosEtapa(st){
  if(!CAP.gas) return '<div class="empty">Os pedidos aos oficiais estão disponíveis na página publicada.</div>';
  if(!JURI.q){ loadQuadro(); }
  return `<div class="card">${JURI.q?prazosTxt(JURI.q.prazos,st.id):''}<p class="note">O estado de cada pedido (audiência, decisão, resposta) aparece no separador «Quadro Oficial de Avisos».</p>
   ${formPedido(st)}</div>`; }
/* Agenda pública de audiências: marcadas e ainda sem decisão, por dia e hora */
function agendaAud(st,A){
  const ord=p=>audOrd(p,A), velas=p=>(p.por?PED_COM[p.por]||p.por:p.de)+((p.contra||[]).length||p.contraCom?' × '+[...(p.contra||[]),...(p.contraCom?[PED_COM[p.contraCom]]:[])].join(', '):'');
  const L=A.filter(p=>p.aud&&(p.aud.dia||p.aud.hora||p.aud.apos)&&['recebido','agendado'].includes(p.estado)).sort((x,y)=>ord(x).localeCompare(ord(y))||x.n-y.n);
  if(!L.length) return '';
  const hoje=hojeISO(), por={}; L.forEach(p=>{ (por[p.aud.dia||'']=por[p.aud.dia||'']||[]).push(p); });
  const wa=podeWa(st.id)?`<p style="margin:8px 0 0">${waLink(st.id,['Audiências da Comissão de Protestos:',...L.map(p=>'*'+(p.aud.dia?fmtDia(p.aud.dia)+' ':'')+audH(p.aud)+'*'+(p.aud.local?' · '+p.aud.local:'')+' — '+velas(p)+' (pedido n.º '+p.n+')')],'quadro','Enviar agenda para o WhatsApp')}</p>`:'';
  return `<div class="agenda"><h3>Agenda de audiências</h3>${Object.keys(por).sort().map(d=>`<p class="ag-dia">${d===hoje?'Hoje · ':''}${esc(d?fmtDia(d):'Data a confirmar')}</p><ul class="ag-l">${por[d].map(p=>`<li><span class="ag-h"${p.aud.apos?' style="white-space:normal;max-width:9em;font-size:13px"':''}>${esc(audH(p.aud)||'—')}</span><span class="ag-s">${p.aud.local?esc(p.aud.local):'Sala a indicar'}</span><span class="ag-v"><b>${esc(velas(p))}</b><small>${esc(PED_TIPO[p.tipo]||p.tipo)} · ${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''} · n.º ${p.n}</small></span></li>`).join('')}</ul>`).join('')}${wa}</div>`; }
/* Quadro público (separador Etapas) */
function cardJuriPublico(st,modo){
  if(!CAP.gas) return '';
  const tit=`Comissão de Protestos e Comissão de Regatas · ${esc(st.name)}`;
  if(!JURI.q){ loadQuadro(); return `<div class="card"><h2>${tit}</h2><p class="mute">A carregar…</p></div>`; }
  const L=(JURI.q.pedidos||[]).filter(p=>p.stage===st.id).sort((a,b)=>a.n-b.n), A=L.filter(p=>pedGrupo(p.tipo)==='a'), R=L.filter(p=>pedGrupo(p.tipo)==='r'), Q=L.filter(p=>pedGrupo(p.tipo)==='q'), P=L.filter(p=>pedGrupo(p.tipo)==='p'), E=L.filter(p=>pedGrupo(p.tipo)==='e'&&p.estado!=='invalido'), D=L.filter(p=>pedGrupo(p.tipo)==='d'&&p.estado!=='invalido'), N=L.filter(p=>pedGrupo(p.tipo)==='n'&&p.estado!=='invalido'), T=L.filter(p=>pedGrupo(p.tipo)==='s'&&p.estado!=='invalido');
  const rows=A.map(p=>`<tr><td>${p.n}</td><td>${esc(PED_TIPO[p.tipo]||p.tipo)}${p.fora&&FORA_T(p.tipo)?` <span class="badge" title="${p.prazo?'Prazo '+esc(p.prazo)+' · entregue '+esc(String(p.at).slice(11,16)):''}">fora de prazo</span>`:''}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.de||PED_DEST[p.por]||'')}${p.contra.length||p.contraCom?' × '+esc([...p.contra,...(p.contraCom?[PED_COM[p.contraCom]]:[])].join(', ')):''}</td><td>${audTxt(p.aud)}</td><td>${p.dec?`<b>${esc(p.dec)}</b>`:esc(PED_EST[p.estado]||p.estado)}${p.decTxt?`<div style="margin-top:4px"><button class="sm" data-act="pedpdfpub" data-id="${p.id}">Decisão em PDF ⬇</button></div>`:''}</td></tr>`).join('');
  const rRows=R.map(p=>`<tr><td>${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.de)}</td><td>${esc(PED_EST[p.estado]||p.estado)}</td><td>${esc(p.resposta||'')}</td></tr>`).join('');
  return `<div class="card"><h2>${tit}</h2>${JURI.q.err?'<div class="msg warn">Não foi possível carregar os pedidos (o servidor demorou a responder). <button class="sm" data-act="quadroreload">Tentar de novo</button></div>':''}${prazosTxt(JURI.q.prazos,st.id)}
   ${agendaAud(st,A)}
   <h3>Audiências da Comissão de Protestos</h3>
   ${JURI.q.err?'':A.length?`<div class="scroll"><table><thead><tr><th>N.º</th><th>Pedido</th><th>Classe · regata</th><th>Velas</th><th>Audiência</th><th>Decisão</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="mute">Ainda não há pedidos nesta etapa.</p>'}
   ${A.some(p=>p.decTxt)?`<h3 style="margin-top:14px">Decisões publicadas</h3>${A.filter(p=>p.decTxt).map(p=>`<details class="qa"><summary>Pedido n.º ${p.n} · ${esc(p.dec||'')}</summary>${decTxtHtml(p.decTxt)}<button class="sm ghost" data-act="pedpdfpub" data-id="${p.id}">Descarregar a decisão em PDF</button></details>`).join('')}`:''}
   ${otwPublico(st)}
   ${D.length?`<h3 style="margin-top:14px">Desistências (RET)</h3><div class="scroll"><table><thead><tr><th>N.º</th><th>Classe · regata</th><th>Vela</th><th>Entregue</th><th>Estado</th></tr></thead><tbody>${D.map(p=>`<tr><td>${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.de)}</td><td>${esc(fmtDia(p.at))} ${esc(String(p.at).slice(11,16))}</td><td>${esc(estTxt(p))}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${N.length?`<h3 style="margin-top:14px">Não saem para a água</h3><div class="scroll"><table><thead><tr><th>N.º</th><th>Classe</th><th>Vela</th><th>Dia</th><th>Estado</th></tr></thead><tbody>${N.map(p=>`<tr><td>${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}</td><td>${esc(p.de)}</td><td>${esc(fmtDia(p.quando))}</td><td>${esc(estTxt(p))}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${T.length?`<h3 style="margin-top:14px">Substituições de tripulante</h3><div class="scroll"><table><thead><tr><th>N.º</th><th>Classe · regata</th><th>Vela</th><th>Estado</th><th>Resposta</th></tr></thead><tbody>${T.map(p=>`<tr><td>${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.de)}</td><td>${p.estado==='aprovado'?'<b>Aprovado</b>':esc(PED_EST[p.estado]||p.estado)}</td><td>${esc(p.resposta||'')}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${R.length?`<h3 style="margin-top:14px">Revisões da classificação</h3><div class="scroll"><table><thead><tr><th>N.º</th><th>Classe · regata</th><th>Vela</th><th>Estado</th><th>Resposta</th></tr></thead><tbody>${rRows}</tbody></table></div>`:''}
   ${P.length?`<h3 style="margin-top:14px">Penalizações declaradas</h3><div class="scroll"><table><thead><tr><th>N.º</th><th>Classe · regata</th><th>Vela</th><th>Penalização</th><th>Envolvidos</th></tr></thead><tbody>${P.map(p=>`<tr><td>${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.de)}</td><td>${esc(PED_PEN[p.pen]||'')}</td><td>${esc(p.contra.join(', '))}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${E.length?`<h3 style="margin-top:14px">Substituições de equipamento</h3><div class="scroll"><table><thead><tr><th>N.º</th><th>Classe · regata</th><th>Vela</th><th>Equipamento</th><th>Estado</th><th>Resposta</th></tr></thead><tbody>${E.map(p=>`<tr><td>${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.de)}</td><td>${esc(eqTxt(p))}${p.subst?'<div class="mute">por: '+esc(p.subst)+'</div>':''}</td><td>${p.estado==='aprovado'?'<b>Aprovado</b>':esc(PED_EST[p.estado]||p.estado)}</td><td>${esc(p.resposta||'')}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${Q.length?`<h3 style="margin-top:14px">Perguntas e respostas</h3>${Q.map(p=>`<div class="qa"><p><b>Pergunta n.º ${p.n}</b> · para ${esc(PED_DEST[p.dest]||'')}${p.cls?' · '+esc(cls(p.cls)?.name||p.cls):''}</p><p style="white-space:pre-wrap">${esc(p.pergunta||'')}</p><p style="white-space:pre-wrap"><b>Resposta:</b> ${esc(p.resposta||'')}</p></div>`).join('')}`:''}
   ${modo==='quadro'?`<div class="row" style="margin-top:12px"><button class="ghost sm" data-act="quadroreload">Atualizar</button><button class="sm" data-etab="pedidos">Entregar pedido ou pergunta →</button></div></div>`:`<div class="row" style="margin-top:12px"><button class="${V.pedForm?'ghost':'pri'}" data-act="pedform">${V.pedForm?'Fechar formulário':'Entregar pedido ou pergunta'}</button><button class="ghost sm" data-act="quadroreload">Atualizar</button></div>
   ${V.pedForm||JURI.sent?formPedido(st):''}</div>`}`;
}
/* Confirmação bem visível depois de entregar um pedido (substitui o formulário até se pedir outro) */
function confPedido(){ const r=JURI.rec; if(!JURI.sent) return '';
  const linhas=r?[['N.º do pedido',r.n],['Entregue em',r.at],['Tipo',r.tipo],['Etapa',r.etapa],r.cls?['Classe',r.cls]:null,r.vela?['Vela',r.vela]:null].filter(Boolean):[];
  return `<div id="pedConf" tabindex="-1" class="msg ok" role="status" style="margin-top:14px;border-width:2px;padding:18px"><h3 style="margin:0 0 6px">✔ Pedido entregue${r?' · n.º '+esc(r.n):''}</h3><p style="margin:0 0 10px">${esc(JURI.sent)}</p>
   ${linhas.length?`<table style="width:auto;margin:0 0 12px"><tbody>${linhas.map(([k,v])=>`<tr><th style="text-align:left;padding:2px 14px 2px 0">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`:''}
   <div class="row"><button class="pri" data-act="pedoutro">Entregar outro pedido</button><button class="ghost" data-act="pedver">${r&&r.conta?'Ver o estado do pedido':'Ver no Quadro de Avisos'}</button><button class="ghost" data-act="pedcopiar">Copiar comprovativo</button></div><div class="mute" id="pedCopiado" style="margin-top:6px"></div></div>`; }
/* Treinador: os seus atletas na etapa (classes que treina, do seu clube, sem os retirados) e a escolha «Pedido de» */
function trAtletasPed(st){ const ids=classesDe(st).map(c=>c.id), out=[];
  coachCls().filter(c=>ids.includes(c.id)).forEach(c=>{ (S.entries[c.id]||[]).filter(e=>e.club===V.club&&!isOut(st.id,e.id)).sort(bySailClub).forEach(e=>out.push({c,e})); });
  return out; }
const trPorId = x => 'a:'+x.c.id+':'+x.e.id;
function trPorPed(f,TA){ let por=f._por||'';
  if((por==='tr'&&f.tipo!=='pergunta')||(por==='eu'&&!temAtleta())||(por.startsWith('a:')&&!TA.some(x=>trPorId(x)===por))) por=f._por='';
  f._eu=por==='eu'?'1':'0';
  if(f._pset!==por){ const ant=f._pset; f._pset=por; ['cls','sail','ld','nome','nasc','_acls','_emailSet'].forEach(k=>delete f[k]); if(ant!==undefined&&!por) delete f.resp;
    const x=por.startsWith('a:')?TA.find(y=>trPorId(y)===por):null;
    if(x){ f.cls=x.c.id; f.sail=x.e.sail; f.ld=String(x.e.ld||''); f.nome=x.e.name; f.nasc=nascOf(x.e)||''; if(!f.resp) f.resp=CAP.me||''; }
    if(por==='tr') f.resp=CAP.me||''; }
  if((por.startsWith('a:')||por==='tr')&&!f._emailSet){ if(CU.d&&CU.d.ok){ f._emailSet=1; if(!f.email&&CU.d.email) f.email=CU.d.email; if(!f.tel&&CU.d.tel) f.tel=CU.d.tel; }
    else if(!CU.d&&!CU.busy){ CU.busy=true; gasCall('contaU',CAP.code||'').then(t=>{ CU.d=JSON.parse(t); }).catch(e=>{ CU.d={ok:false}; }).finally(()=>{ CU.busy=false; render(); }); } }
  return por; }
/* Barcos protestados / envolvidos: uma linha por barco, com classe (por predefinição a de quem pede) */
const pedLinhas=f=>(f.barcos&&f.barcos.length)?f.barcos:[{sail:'',cls:''}];
/* Lista de inscritos da classe (sem os retirados da etapa), por vela */
const barcosLista=c=>(S.entries[c]||[]).filter(e=>e&&e.sail&&!isOut(V.stage,e.id)).sort((x,y)=>String(x.sail).localeCompare(String(y.sail),'pt',{numeric:true}));
const semAcento=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function barcosOpc(c,b){ if(!c) return '<option value="">escolha primeiro a classe</option>';
  const q=semAcento(b.q).trim(), L=barcosLista(c).filter(e=>e.id===b.ent||!q||semAcento(e.sail+' '+e.name+' '+clubName(e.club)).includes(q));
  return `<option value="">${q&&!L.length?'sem resultados':'— escolha o barco —'}</option>${L.map(e=>`<option value="${esc(e.id)}" ${b.ent===e.id?'selected':''}>${esc(e.sail)} · ${esc(e.name)} · ${esc(clubName(e.club))}</option>`).join('')}<option value="__m" ${b.ent==='__m'?'selected':''}>O barco não está na lista…</option>`; }
function barcosHtml(f,px,C,rot){ const L=pedLinhas(f);
  return `<div class="fld" style="grid-column:1/-1"><span>${rot}</span>${L.map((b,i)=>{ const c=b.cls||f.cls||'', d=`data-${px}b="${i}"`; return `<div class="row" style="margin-bottom:6px;align-items:center"><select ${d} data-k="cls" aria-label="Classe do barco ${i+1}" style="width:auto;flex:0 0 auto">${f.cls?'':'<option value="">Classe</option>'}${C.map(k=>`<option value="${k.id}" ${c===k.id?'selected':''}>${esc(k.name)}</option>`).join('')}</select><input ${d} data-k="q" value="${esc(b.q||'')}" maxlength="40" placeholder="filtrar: vela ou nome" aria-label="Filtrar a lista do barco ${i+1}" style="width:12em;flex:0 0 auto"><select ${d} data-k="ent" aria-label="Barco ${i+1}" style="width:auto;flex:1 1 14em;min-width:0">${barcosOpc(c,b)}</select>${L.length>1?`<button type="button" class="sm ghost" data-act="barco-" data-px="${px}" data-i="${i}" aria-label="Tirar o barco ${i+1}">Tirar</button>`:''}${b.ent==='__m'?`<input ${d} data-k="sail" value="${esc(b.sail||'')}" maxlength="12" placeholder="n.º de vela" aria-label="Vela do barco ${i+1}" style="width:10em;flex:0 0 auto"><span class="note" style="flex:1 1 100%">Se a vela não estiver inscrita nesta classe, esse barco não recebe aviso por e-mail.</span>`:''}</div>`; }).join('')}<div class="row"><button type="button" class="sm ghost" data-act="barco+" data-px="${px}">+ outro barco</button></div></div>`; }
/* Para o servidor: «contra» continua a ser o texto com as velas; «contraCls» leva a classe de cada uma, pela mesma ordem */
function barcosEnvio(f){ const L=(f.barcos||[]).map(b=>{ const cls=b.cls||f.cls||''; let sail=b.sail;
    if(b.ent&&b.ent!=='__m'){ const e=(S.entries[cls]||[]).find(x=>x.id===b.ent); sail=e?e.sail:''; }
    return {sail:String(sail||'').replace(/[\s,;\/+]+/g,''),cls}; }).filter(b=>b.sail); delete f.barcos;
  if(L.length){ f.contra=L.map(b=>b.sail).join(', '); f.contraCls=L.map(b=>b.cls); } else { delete f.contra; delete f.contraCls; } return f; }
/* Protestados a quem o servidor não conseguiu enviar e-mail */
const semContactoTxt=r=>(r.semContacto||[]).length?` Atenção: não foi enviado e-mail ao protestado (vela ${r.semContacto.join(', ')}), porque não há contacto registado. Avise-o por outro meio.`:'';
/* Diagrama do incidente: abre diagrama.html por cima da página; o desenho segue como mais uma fotografia (conta para as 3) */
function diagHtml(){ const d=JURI.diag; return `<div class="fld"><span>Diagrama do incidente (opcional)</span>${d?`<img src="data:image/jpeg;base64,${d.b64}" alt="Diagrama do incidente" style="width:100%;max-width:420px;border-radius:10px;border:1px solid var(--line)">`:''}<div class="row"><button type="button" class="${d?'ghost':''}" data-act="diagabrir">${d?'Alterar o diagrama':JURI.diagR?'Continuar o diagrama':'Desenhar o diagrama'}</button>${d?'<button type="button" class="sm ghost" data-act="diagtirar">Tirar o diagrama</button>':''}</div>${d?'':'<p class="note" style="margin:0">Barcos, boias, vento, corrente e distâncias, com o dedo ou com o rato.</p>'}</div>`; }
/* O resumo escrito entra na descrição uma só vez: ao alterar o diagrama, troca-se o anterior (se ainda lá estiver igual) */
function diagTexto(novo){ const f=JURI.form, ant=JURI.diag&&JURI.diag.txt; let t=String(f.desc||''); if(ant&&t.includes(ant)) t=novo?t.replace(ant,()=>novo):t.replace(ant,'').trim(); else if(novo) t=(t.trim()?t.trim()+'\n\n':'')+novo; f.desc=t.slice(0,4000); }
function diagAbrir(){ if(document.getElementById('diagCx')) return; if(!JURI.diag&&(JURI.anexos||[]).length>=3){ JURI.aerr='Já tem 3 fotografias. Tire uma para poder juntar o diagrama.'; render(); return; }
  const app=document.getElementById('app'), v=((app&&app.src||'').match(/v=([\w.-]+)/)||[])[1]||'', cx=document.createElement('div'), fr=document.createElement('iframe'), f=JURI.form;
  const contra=String(barcosEnvio(Object.assign({},f)).contra||f.contra||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,3);
  cx.id='diagCx'; cx.style.cssText='position:fixed;inset:0;z-index:1000;background:var(--bg);color:var(--ink)';
  cx.innerHTML='<div class="row" style="position:absolute;top:0;left:0;padding:14px;align-items:center"><span>A abrir o diagrama…</span><button type="button" class="sm ghost">Fechar</button></div>';
  let fechado=false; const fecha=()=>{ if(fechado) return; fechado=true; window.removeEventListener('popstate',fecha); document.body.style.overflow=''; cx.remove(); render(); const b=document.querySelector('[data-act="diagabrir"]'); if(b) b.focus(); };
  /* «Voltar» do telemóvel fecha o diagrama em vez de sair do pedido */
  const sai=()=>{ if(!fechado&&history.state&&history.state.diag) history.back(); setTimeout(fecha,0); };
  cx.querySelector('button').onclick=sai;
  fr.title='Diagrama do incidente'; fr.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0';
  fr.diag={ tema:document.documentElement.dataset.theme||'', letras:MOD==='cru', velas:[f.sail||'',...contra], E:JURI.diagR||(JURI.diag&&JURI.diag.E)||null, comTexto:!!(JURI.diag&&JURI.diag.txt),
    rascunho:E=>{ JURI.diagR=JSON.parse(JSON.stringify(E)); }, fecha:sai,
    usa:d=>{ diagTexto(d.txt); JURI.diag=d; JURI.diagR=null; JURI.aerr=''; sai(); } };
  fr.src='diagrama.html'+(v?'?v='+v:''); cx.append(fr); document.body.append(cx); document.body.style.overflow='hidden';
  history.pushState({diag:1},''); window.addEventListener('popstate',fecha); fr.focus(); }
function formPedido(st){ if(JURI.sent&&JURI.rec) return confPedido(); if(isAthlete()&&!minhasEnts().length) return '<div class="msg warn" style="margin-top:14px">A sua conta de atleta ainda não está ativa, por isso não pode entregar pedidos com ela. Veja «A minha conta».</div>';
  const f=JURI.form, v=k=>esc(f[k]||''), TA=isCoach()?trAtletasPed(st):null, por=TA?trPorPed(f,TA):'', PA=por.startsWith('a:')?TA.find(x=>trPorId(x)===por):null;
  const eu=TA?'':temAtleta()?(f._eu||'1'):'', A=(isAthlete()||eu==='1'||por==='eu')?atlPrefill(f):null, C=A||(PA?[PA.c]:classesDe(st)), g=f.tipo?pedGrupo(f.tipo):'', ro=(A||PA)?' readonly':'';
  const semAtl=TA&&!por, euTr=por==='tr', deAtl=TA&&por!=='eu'&&!euTr, pedeNasc=!A&&!euTr&&!(PA&&f.nasc);
  const inp=(k,lab,extra='')=>`<label class="fld"><span>${lab}</span><input data-pf="${k}" value="${v(k)}" ${extra}></label>`;
  const area=(k,lab,rows=3,extra='')=>`<label class="fld"><span>${lab}</span><textarea data-pf="${k}" rows="${rows}" ${extra}>${v(k)}</textarea></label>`;
  const pe=pedEstado(st);
  if(pe==='antes') return `<div class="msg warn" style="margin-top:14px">Ainda não é possível entregar pedidos para a etapa <b>${esc(st.name)}</b>: só se aceitam a partir do 1.º dia de regatas.</div>`;
  const opt=ks=>ks.filter(k=>pedAceite(k)&&(pe!=='fim'||['reparacao','reabertura'].includes(k))).map(k=>`<option value="${k}" ${f.tipo===k?'selected':''}>${PED_TIPO[k]}</option>`).join('');
  const grp=(l,ks)=>opt(ks)?`<optgroup label="${l}">${opt(ks)}</optgroup>`:'';
  return `<div class="pedform" style="margin-top:14px"><h3>${f.tipo==='protesto'?'Protesto':'Pedido aos oficiais'} · ${esc(st.name)}</h3>
   ${pe==='fim'?'<div class="msg warn">Etapa confirmada: só se aceitam pedidos de reparação e de reabertura de audiência.</div>':''}
   ${eu?`<label class="fld" style="max-width:24em"><span>Entrego como</span><select data-pf="_eu"><option value="1" ${eu==='1'?'selected':''}>Eu próprio (atleta, com a minha sessão)</option><option value="0" ${eu==='0'?'selected':''}>Outro atleta (com a data de nascimento dele)</option></select></label>`:''}
   <p class="note"><b>Protesto ou reparação</b> → Comissão de Protestos (com audiência). <b>Erro na sua classificação</b> → «Revisão da classificação», vai para a comissão de regatas. <b>Equipamento danificado ou perdido</b> → «Substituição de equipamento», vai para a comissão de regatas. <b>Dúvida</b> → «Pergunta», escolhe a quem é dirigida. <b>Desistiu de uma regata</b> → «Aviso de desistência». ${pedAceite('naosai')?'<b>Não vai sair para a água</b> → «Declaração: não sai para a água». <b>Mudança de tripulante</b> → «Substituição de tripulante». ':''}Recebe um número. Os nomes e contactos não ficam públicos.</p>
   ${g==='d'?'<div class="msg warn"><b>Este aviso não substitui a comunicação imediata à Comissão de Regatas</b>, na água ou à chegada a terra.</div>':''}
   <div class="grid2">
    <label class="fld"><span>Tipo de pedido *</span><select data-pf="tipo"><option value="">—</option>${grp('Audiência na Comissão de Protestos',['protesto','reparacao','reabertura','outro'])}${grp('Comissão de regatas e organização',['revisao','equipamento','tripulante','pergunta'])}${grp('Declarações',['naosai','desistencia','penalizacao'])}</select></label>
    ${TA?`<label class="fld"><span>Pedido de *</span><select data-pf="_por"><option value="">— escolha —</option>${temAtleta()?`<option value="eu" ${por==='eu'?'selected':''}>Eu próprio, como atleta</option>`:''}${f.tipo==='pergunta'?`<option value="tr" ${por==='tr'?'selected':''}>Eu, treinador, em meu nome</option>`:''}<option value="outro" ${por==='outro'?'selected':''}>Outro atleta (preencher tudo)</option>${TA.length?`<optgroup label="Os meus atletas">${TA.map(x=>`<option value="${esc(trPorId(x))}" ${por===trPorId(x)?'selected':''}>${esc(normSail(x.e.sail))} · ${esc(x.e.name)} (${esc(x.c.name)})</option>`).join('')}</optgroup>`:''}</select></label>`:''}
    ${g==='q'?`<label class="fld"><span>A quem é dirigida *</span><select data-pf="dest"><option value="">—</option>${Object.entries(PED_DEST).map(([k,t])=>`<option value="${k}" ${f.dest===k?'selected':''}>${t}</option>`).join('')}</select></label>`:''}
    <label class="fld"><span>Classe *</span><select data-pf="cls"><option value="">—</option>${C.map(c=>`<option value="${c.id}" ${f.cls===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
    ${f.tipo==='reparacao'?`<label class="fld"><span>A reparação é por ação ou omissão de</span><select data-pf="contraCom"><option value="">Outro barco (ou nenhum)</option>${Object.entries(PED_DEST).map(([k,t])=>`<option value="${k}" ${f.contraCom===k?'selected':''}>${t}</option>`).join('')}</select></label>`:''}
    ${g==='p'?`<label class="fld"><span>Penalização que cumpriu *</span><select data-pf="pen"><option value="">—</option>${Object.entries(PED_PEN).filter(([k])=>k!=='ret').map(([k,t])=>`<option value="${k}" ${f.pen===k?'selected':''}>${t}</option>`).join('')}</select></label>`:''}
    ${g==='d'?`<label class="fld"><span>Motivo * <span class="mute">(não é público)</span></span><select data-pf="motivo"><option value="">—</option>${Object.entries(PED_RET).map(([k,t])=>`<option value="${k}" ${f.motivo===k?'selected':''}>${t}</option>`).join('')}</select></label>`:''}
    ${g==='e'?`<label class="fld"><span>Equipamento a substituir *</span><select data-pf="equip"><option value="">—</option>${Object.entries(PED_EQ).map(([k,t])=>`<option value="${k}" ${f.equip===k?'selected':''}>${t}</option>`).join('')}</select></label>
    <label class="fld"><span>Motivo *</span><select data-pf="motivo"><option value="">—</option>${Object.entries(PED_MOT).map(([k,t])=>`<option value="${k}" ${f.motivo===k?'selected':''}>${t}</option>`).join('')}</select></label>
    ${inp('subst','Equipamento novo (n.º de vela, marca, de quem é…)','maxlength="120"')}`:''}
    ${g==='s'?inp('sai','Tripulante que sai (nome) *','maxlength="80"')+inp('subst','Tripulante que entra (nome e L.D.) *','maxlength="120"'):''}
    ${g==='n'?`<label class="fld"><span>Dia em que não sai *</span><input type="date" data-pf="dia" value="${esc(f.dia||hojeISO())}"></label>`:''}
    ${g==='n'?'':inp('race',g==='r'||g==='p'||g==='d'?'Regata * (ex.: R3)':g==='e'?'Regata em que aconteceu (ex.: R3)':g==='s'?'A partir de que regata (ex.: R3)':'Regata (ex.: R3)','maxlength="20"')}${semAtl||euTr?'':`${inp('sail',deAtl?'Vela do atleta *':'A sua vela *','maxlength="12" inputmode="numeric"'+ro)}
    ${inp('ld',deAtl?'Licença desportiva do atleta':'A sua licença desportiva','maxlength="12" inputmode="numeric"'+ro)}${inp('nome',deAtl?'Nome do atleta *':'O seu nome *','maxlength="80"'+ro)}${pedeNasc?inp('nasc',deAtl?'Data de nascimento do atleta *':'A sua data de nascimento *','type="date" max="'+hojeISO()+'"'):''}`}
    ${g==='d'||g==='n'||semAtl?'':`${euTr?'':inp('resp','Treinador ou encarregado de educação'+(A?'':' *'),'maxlength="80"')}${inp('tel',euTr?'O seu telefone':'Telefone do responsável','maxlength="30" inputmode="tel"')}
    ${inp('email',euTr?'O seu email':'Email do responsável','maxlength="80" type="email"')}`}
    ${g==='r'?inp('pontos','Classificação publicada (lugar ou pontos)','maxlength="40"'):''}
    ${g==='p'?barcosHtml(f,'pf',classesDe(st),'Barcos envolvidos (vela e classe)'):''}
    ${g==='a'||!g?`${barcosHtml(f,'pf',classesDe(st),'Barcos protestados / envolvidos (vela e classe)')}
    ${inp('quando','Quando (hora, perna, marca)','maxlength="200"')}${inp('onde','Onde (local no campo)','maxlength="200"')}
    ${inp('regras','Regras que acha que foram infringidas','maxlength="300" placeholder="ex.: 10, 31"')}${inp('avisou','Como avisou o protestado (grito «Protesto», bandeira…)','maxlength="200"')}`:''}
   </div>
   ${area('desc',g==='d'||g==='n'?'Nota para a comissão de regatas (opcional)':g==='s'?'Motivo da substituição *':g==='q'?'A sua pergunta *':g==='p'?'O que aconteceu (incidente e onde cumpriu a penalização) *':g==='r'?'Qual é o erro? Indique os barcos que chegaram imediatamente à sua frente e atrás *':g==='e'?'O que aconteceu e o que precisa de substituir *':'Descrição do incidente *',g==='q'||g==='d'||g==='n'||g==='s'?3:6,'maxlength="4000"')}
   ${g!=='q'&&g!=='p'&&g!=='e'&&g!=='d'&&g!=='n'&&g!=='s'?inp('testemunhas','Testemunhas (velas ou nomes)','maxlength="300"'):''}
   ${g==='n'?'<p class="note">Entregue logo que saiba que não vai sair. A declaração é dirigida à comissão de regatas.</p>':''}
   ${g==='s'?'<p class="note">A substituição só é permitida depois de a comissão de regatas aprovar por escrito. A resposta aparece no Quadro Oficial de Avisos (sem nomes).</p>':''}
   ${g==='p'?'<p class="note">Para desistir de uma regata use o tipo «Aviso de desistência (RET)».</p>':''}
   ${g==='e'?'<p class="note">Use o equipamento novo só depois de a comissão de regatas aprovar, salvo se as Instruções de Regata disserem outra coisa. Se não houver tempo antes da regata seguinte, entregue o pedido na mesma e avise a comissão de regatas na água ou no secretariado. A resposta aparece no Quadro Oficial de Avisos.</p>':''}
   ${g==='a'||!g?diagHtml():''}
   ${g==='a'||g==='r'||g==='e'||!g?`<label class="fld"><span>Fotografias (opcional, até ${JURI.diag?'2, além do diagrama':'3'}: ${JURI.diag?'':'diagrama em papel, '}folha, danos…)</span><input type="file" accept="image/*" multiple data-pfanexo="1"></label>${(JURI.anexos||[]).length?`<p class="note">${JURI.anexos.length} fotografia(s) pronta(s) para enviar. <button class="sm ghost" data-act="anexoslimpar">Tirar</button></p>`:''}${JURI.abusy?'<p class="note">A preparar as fotografias…</p>':''}${JURI.aerr?`<div class="msg warn">${esc(JURI.aerr)}</div>`:''}`:''}
   <input data-pf="site" value="" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
   ${(()=>{ const pz=f.cls&&(f.tipo==='protesto'||f.tipo==='reparacao')?prazoDe(JURI.q&&JURI.q.prazos,st.id,f.cls,hojeISO()):''; const ag=new Date().toTimeString().slice(0,5);
     return f.tipo==='reabertura'?`<div class="msg ok">Pedido de reabertura: tem de ser entregue até 24 horas depois de a parte ser informada da decisão. No último dia de regatas, até 30 minutos depois de ser informada (ou dentro da hora limite para protestos, se foi informada no dia anterior) — regra 63.7(b).</div>`:pz?`<div class="msg ${ag>pz?'warn':'ok'}">${ag>pz?(f.tipo==='protesto'?`A hora limite para protestos desta classe terminou hoje às <b>${esc(pz)}</b>. Pode entregar na mesma: fica registado com a hora de entrega e a indicação «fora de prazo», e a Comissão de Protestos decide se o aceita.`:`A hora limite para protestos desta classe terminou hoje às <b>${esc(pz)}</b>. Um pedido de reparação por incidente na área de regata pode ainda ser entregue até 2 horas depois do incidente (regra 61.2): a Comissão de Protestos verifica.`):(f.tipo==='protesto'?`Hora limite para protestos desta classe: hoje até às <b>${esc(pz)}</b>.`:`Hora limite para protestos desta classe: hoje até às <b>${esc(pz)}</b>. Para um pedido de reparação por incidente na área de regata, o limite é o mais tardio entre esta hora e 2 horas depois do incidente (regra 61.2).`)}</div>`:''; })()}
   ${semAtl?'<div class="msg warn">Escolha de quem é o pedido: um dos seus atletas (os dados vêm da inscrição), outro atleta'+(f.tipo==='pergunta'?' ou em seu nome':'')+'. Protestos e os outros pedidos são sempre de um barco; só uma pergunta pode ser feita em nome do treinador.</div>':''}
   <p class="note">* obrigatório. ${g==='d'||g==='n'?'':euTr?'Indique o seu telefone ou email. ':'Indique telefone ou email do responsável. '}${euTr?'Pergunta em seu nome, com a sua conta de treinador.':PA?(f.nasc?'Os dados do atleta vêm da inscrição.':'Falta a data de nascimento deste atleta na inscrição: escreva-a para confirmar.'):A?'Entregue com a sua conta de atleta: não precisa da data de nascimento.':'A data de nascimento do atleta serve só para confirmar que é ele (ou o seu responsável) a entregar: é comparada com a inscrição e não fica guardada no pedido.'}</p>
   ${JURI.ferr?`<div class="msg err">${esc(JURI.ferr)}</div>`:''}<div class="row"><button class="pri" data-act="pedenviar" ${JURI.sending||JURI.abusy?'disabled':''}>${JURI.sending?'A entregar…':'Entregar'}</button></div></div>`; }
const PED_ERR={denied:'Sem permissão ou sessão expirada. Saia e entre de novo.',antes:'Ainda não se aceitam pedidos para esta etapa: só a partir do 1.º dia de regatas.',terminada:'A etapa já está confirmada: só se aceitam pedidos de reparação e de reabertura.',conta:'Essa vela não é sua: escolha a sua classe.',etapa:'Etapa inválida.',clsetapa:'Essa classe não entra nesta prova.',classe:'Escolha a classe.',tipo:'Escolha o tipo de pedido.',vela:'A vela não está inscrita nessa classe. Confirme a vela e a classe.',licenca:'A licença não corresponde a essa vela.',campos:'Faltam campos obrigatórios (nome, responsável, telefone ou email, e a descrição com pelo menos 10 caracteres).',limite:'Limite de pedidos do dia atingido. Fale com a Comissão de Protestos no secretariado.',dest:'Escolha a quem é dirigida a pergunta.',regata:'Indique a regata.',pen:'Escolha a penalização que cumpriu.',anexos:'As fotografias são demasiado grandes ou não são imagens.',nasc:'Indique a data de nascimento do atleta.',nascerr:'Os dados não coincidem com a inscrição. Confirme a vela, a classe e a data de nascimento do atleta.',equip:'Escolha o equipamento a substituir e o motivo.',motivo:'Escolha o motivo da desistência.',jaexiste:'Já há um aviso de desistência deste barco para essa regata.',dia:'Indique o dia em que não sai para a água.',tripulante:'Indique o tripulante que sai e o que entra.',jaexisten:'Já há uma declaração deste barco para esse dia.'};
async function enviarPedido(){ const f=barcosEnvio(Object.assign({},JURI.form,{stage:V.stage})); delete f._acls;
  if(isCoach()){ const por=f._por||''; ['_por','_pset','_emailSet'].forEach(k=>delete f[k]); if(por==='tr'){ f.porTreinador=1; f.tok=CAP.code; ['sail','ld','nome','nasc'].forEach(k=>delete f[k]); } else if(!por){ JURI.ferr='Escolha de quem é o pedido.'; render(); return; } } if(isAthlete()||(temAtleta()&&f._eu!=='0')) f.tok=CAP.code; delete f._eu; if(pedGrupo(f.tipo||'')==='n') f.quando=f.dia||hojeISO(); delete f.dia; { const gA=pedGrupo(f.tipo||''), an=[...(gA==='a'&&JURI.diag?[{b64:JURI.diag.b64,mime:'image/jpeg',name:'diagrama.jpg'}]:[]),...(['a','r','e'].includes(gA)?JURI.anexos||[]:[])]; if(an.length) f.anexos=an; } JURI.sending=true; JURI.sent=null; JURI.rec=null; JURI.ferr=null; V.msg=null; render();
  try{ const r=JSON.parse(await gasCall('entregarPedido',f));
    if(r.ok){ const g=pedGrupo(f.tipo); JURI.rec={n:r.n,at:new Date().toLocaleString('pt-PT',{dateStyle:'short',timeStyle:'short'}),tipo:PED_TIPO[f.tipo]||f.tipo||'Pedido',etapa:(S.stages.find(x=>x.id===V.stage)||{}).name||'',vela:f.sail||'',cls:(cls(f.cls)||{}).name||'',conta:!!f.tok}; JURI.form={}; JURI.anexos=[]; JURI.diag=JURI.diagR=null; JURI.aerr=''; V.pedForm=false; JURI.sent=g==='n'?`Declaração entregue: n.º ${r.n}. A comissão de regatas fica informada de que o barco não sai para a água.`:g==='s'?`Pedido de substituição de tripulante entregue: n.º ${r.n}. Só pode substituir depois de a comissão de regatas aprovar; a resposta aparece no Quadro Oficial de Avisos.`:g==='d'?`Aviso de desistência entregue: n.º ${r.n}. Lembre-se de avisar a comissão de regatas. O estado aparece no Quadro Oficial de Avisos.`:g==='e'?`Pedido de substituição de equipamento entregue: n.º ${r.n}. A comissão de regatas vai analisar; a resposta aparece no Quadro Oficial de Avisos.`:g==='p'?`Declaração entregue: n.º ${r.n}. Fica registada para a Comissão de Protestos e a Comissão de Regatas.`:g==='q'?`Pergunta entregue: n.º ${r.n}. A resposta aparece neste quadro se for publicada; se não, a organização contacta o responsável.`:g==='r'?`Pedido de revisão entregue: n.º ${r.n}. A comissão de regatas vai verificar; o estado aparece neste quadro.`:`Pedido entregue: n.º ${r.n}${r.fora?' (fora do prazo; a Comissão de Protestos decide se o aceita)':''}. Guarde este número. A audiência aparece neste quadro.`; JURI.q=null; JURI.full=null;  JURI.sent+=semContactoTxt(r); }
    else JURI.ferr=PED_ERR[r.code]||('Não foi possível entregar ('+r.code+').'); }
  catch(e){ JURI.ferr='Não foi possível entregar: '+String(e&&e.message||e); }
  finally{ JURI.sending=false; render(); if(JURI.rec&&JURI.sent) setTimeout(()=>{ const el=document.getElementById('pedConf'); if(el){ el.scrollIntoView({behavior:'smooth',block:'center'}); el.focus({preventScroll:true}); } },60); } }

/* Gestão (com sessão) */
function pedVal(p,path){ const e=JURI.edit[p.id], dr=JURI.use[p.id]&&JURI.rasc?.['ped:'+p.id]?.dados;
  if(e&&path in e) return e[path]; if(dr&&path in dr) return dr[path];
  return path.split('.').reduce((o,k)=>o?.[k],p)??''; }
/* Cada comissão vê só o seu: CR = PCR/MCR; CP = PCP/MCP (cargo na etapa). ARVS vê tudo. */
const cargoEm = st => (CAP.nom||{})[st.id]||'';
const ehCP = st => /^[PM]CP$/.test(cargoEm(st));
const ehCR = st => /^[PM]CR$/.test(cargoEm(st));
const orgDe = st => V.role==='club'&&ehOrg(st,V.club);
const COMISSAO = st => ehCP(st)?'Comissão de Protestos':ehCR(st)?'Comissão de Regatas':'Comissões';
const PED_TRATADO=['decidido','respondido','corrigido','sem_alteracao','registado','aprovado','recusado','retirado','invalido'];
/* com: 'cr' (comissão de regatas) ou 'cp' (Comissão de Protestos) separa os pedidos por competência; sem com mostra tudo (clubes). */
const comDe=p=>{ const g=pedGrupo(p.tipo); return (g==='d'||g==='n'||g==='s'||g==='r'||g==='e'||(g==='q'&&p.dest!=='juri'))?'cr':'cp'; };
function secJuriGest(stFilt,semTabs,com,clubMode){
  if(!JURI.full){ loadPedidos(); return '<p class="mute">A carregar os pedidos…</p>'; }
  if(JURI.full.err) return `<div class="msg err">Não foi possível ler os pedidos (${esc(JURI.full.err)}).</div>`;
  if(!JURI.q) loadQuadro();
  const sts=S.stages.filter(stFilt); if(!sts.length) return '<div class="empty">Não tem etapas atribuídas.</div>';
  if(!sts.some(s=>s.id===V.stage)) V.stage=sts[0].id;
  const st=juriStage(V.stage);
  /* Vista dos clubes: sub-abas «Para a organização» (só o clube organizador, pode responder), «Comissão de Regatas» e «Comissão de Protestos» (só leitura) */
  const comX=p=>clubMode&&pedGrupo(p.tipo)==='q'&&p.dest==='org'?'org':comDe(p);
  const org=orgDe(st)||isAdmin(), leitura=clubMode&&isAdmin();
  if(clubMode){ const subs0=[...(org?['org']:[]),'cr','cp']; if(!subs0.includes(V.jsub)) V.jsub=subs0[0]; com=V.jsub; }
  const SUBN={org:'Para a organização',cr:'Comissão de Regatas',cp:'Comissão de Protestos'};
  const subHtml=clubMode?`<div class="subtabs" role="group" aria-label="Pedidos">${[...(org?['org']:[]),'cr','cp'].map(k=>{ const nPend=k==='org'?JURI.full.pedidos.filter(p=>p.stage===st.id&&comX(p)==='org'&&!PED_TRATADO.includes(p.estado)).length:0; return `<button class="tab" data-jsub="${k}" aria-pressed="${com===k}">${SUBN[k]}${nPend?` (${nPend})`:''}</button>`; }).join('')}</div>`:'';
  const ORD={d:-2,n:-1,a:0,r:1,e:2,s:2.5,q:3,p:4}, list=JURI.full.pedidos.filter(p=>p.stage===st.id&&(!com||comX(p)===com)).map(p=>leitura&&com!=='org'?{...p,podeDecidir:false}:p).sort((a,b)=>ORD[pedGrupo(a.tipo)]-ORD[pedGrupo(b.tipo)]||a.n-b.n);
  let gAnt=''; const feitos=list.filter(p=>PED_TRATADO.includes(p.estado)), pend=list.filter(p=>!PED_TRATADO.includes(p.estado));
  const cartoes=L=>{ gAnt=''; return L.map(p=>{ const g=pedGrupo(p.tipo), h=g!==gAnt?`<h3 style="margin:18px 0 6px">${{d:'Avisos de desistência (comissão de regatas)',a:'Audiências (Comissão de Protestos)',r:'Revisões da classificação (comissão de regatas)',e:'Substituições de equipamento (comissão de regatas)',s:'Substituições de tripulante (comissão de regatas)',n:'Barcos que não saem para a água (comissão de regatas)',q:'Perguntas aos oficiais',p:'Declarações de penalização'}[g]}</h3>`:''; gAnt=g; return h+cardPedido(p); }).join(''); };
  const pp=(JURI.full.prazos||{})[st.id]||{}, podePrazo=isAdmin()||isJuizDe(st)||orgDe(st), cpOk=!com||com==='cp', crOk=!com||com==='cr';
  return `${semTabs?'':`<div class="tabs" role="group" aria-label="Etapa">${sts.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===st.id}">${esc(s.name)}</button>`).join('')}</div>`}
   ${subHtml}${pend.some(p=>pedGrupo(p.tipo)==='d')?`<h3 style="margin:12px 0 6px;color:#b91c1c">⚠ Desistências por tratar</h3>${pend.filter(p=>pedGrupo(p.tipo)==='d').map(cardPedido).join('')}`:''}
   ${cpOk?(prazosTxt(JURI.full.prazos,st.id)||''):''}
   ${cpOk&&!leitura?cardAlertas(st):''}${semTabs?'':(cpOk&&!leitura?cardOTW(st):'')+(clubMode&&com!=='cp'?'':cardConflitos(st))}
   ${isAdmin()&&crOk&&!leitura?`<p class="note" style="margin:8px 0"><a href="${esc(location.href.split('#')[0])}#tv-${esc(st.id)}" target="_blank" rel="noopener">Abrir o ecrã para a TV do secretariado ↗</a> (audiências, decisões e avisos a passar sozinhos · só com a sessão da ARVS)</p>`:''}
   ${podePedirOficial(st)&&(cpOk||isAdmin())&&!leitura?formOficial(st):''}
   ${JURI.apagOk&&JURI.apagOk.st===st.id?`<div class="msg ok">${esc(JURI.apagOk.txt)}</div>`:''}
   ${!list.length?'<div class="empty">Sem pedidos nesta etapa.</div>':pend.length?cartoes(pend.filter(p=>pedGrupo(p.tipo)!=='d')):'<div class="empty">Nada por tratar.</div>'}
   ${feitos.length?`<div class="row" style="margin:14px 0 6px"><button class="ghost sm" data-act="vertrat" aria-expanded="${!!V.verTrat}">${V.verTrat?'Esconder':'Mostrar'} pedidos já tratados (${feitos.length})</button></div>${V.verTrat?cartoes(feitos):''}`:''}
   <div class="row" style="margin-top:10px"><button class="ghost sm" data-act="pedreload">Atualizar</button></div>${com&&!(clubMode&&com==='org')?'':cardAvisosWa(st)}`; }
/* Aba própria «Hora limite protestos»: edição para ARVS, oficiais da etapa e clube organizador */
function secHoraLimite(stFilt,semTabs){
  if(!JURI.full){ loadPedidos(); return '<p class="mute">A carregar…</p>'; }
  if(JURI.full.err) return `<div class="msg err">Não foi possível ler os dados (${esc(JURI.full.err)}).</div>`;
  if(!JURI.q) loadQuadro();
  const sts=S.stages.filter(stFilt); if(!sts.length) return '<div class="empty">Não tem etapas atribuídas.</div>';
  if(!sts.some(x=>x.id===V.stage)) V.stage=sts[0].id;
  const st=juriStage(V.stage), pp=(JURI.full.prazos||{})[st.id]||{};
  return `${semTabs||sts.length<2?'':`<div class="tabs" role="group" aria-label="Etapa">${sts.map(x=>`<button class="tab" data-stage="${x.id}" aria-pressed="${x.id===st.id}">${esc(x.name)}</button>`).join('')}</div>`}
   <div class="card"><h2>Hora limite para protestos · ${esc(st.name)}</h2>${prazosTxt(JURI.full.prazos,st.id)}<p class="note">Automático: hora de chegada do último barco da última regata do dia de cada classe + ${prazoMin(st.id)} min (preenchida no editor da regata). A hora manual abaixo substitui a automática: pode ser só de uma classe ou de todas ao mesmo tempo («Aplicar a todas»).</p>${Object.keys(pp).length?`<p>${Object.keys(pp).sort().map(k=>`${esc(fmtDia(k.split('|')[0]))}${k.includes('|')?' · '+esc((cls(k.split('|')[1])||{}).name||k.split('|')[1]):''} até às <b>${esc(pp[k])}</b>`).join(' · ')}</p>`:'<p class="mute">Sem hora marcada.</p>'}
   ${formPrazos(st,pp)}</div><div class="row" style="margin-top:10px"><button class="ghost sm" data-act="pedreload">Atualizar</button></div>`; }
function cardAvisosWa(st){ const l=podeWa(st.id)?sortedNotices(n=>n.stage===st.id):[];
  return l.length?`<div class="card noticecard"><h2>Avisos publicados · ${esc(st.name)}</h2>${noticeList(l,false)}</div>`:''; }
const anexosHtml=p=>(p.anexos||[]).length?`<p class="note">Anexos: ${p.anexos.map(x=>`<button class="sm ghost" data-act="docopen" data-id="${esc(x.id)}">📎 ${esc(x.name)}</button>`).join(' ')}</p>`:'';
/* Pedidos feitos pelos oficiais: protesto/reparação pela CR, júri ou comissão técnica; reabertura pelo júri */
const PED_POR={cr:'Comissão de regatas',juri:'Comissão de Protestos',ct:'Comissão técnica'};
function podePedirOficial(st){ return isAdmin()||!!(CAP.nom||{})[st.id]||(V.role==='club'&&ehOrg(st,V.club)); }
function pedPorDe(st){ if(isAdmin()||orgDe(st)) return Object.keys(PED_POR); return ehCP(st)?['juri']:ehCR(st)?['cr']:[]; }
function formOficial(st){ const f=JURI.of||{}, v=k=>esc(f[k]||''), por=pedPorDe(st);
  if(por.length===1) (JURI.of=JURI.of||{}).por=por[0]; else if(f.por&&!por.includes(f.por)) f.por='';
  if(!V.pedOf) return `<div class="row" style="margin:8px 0"><button class="sm" data-act="pedof">+ Pedido da comissão (protesto, reparação ou reabertura)</button></div>`;
  const inp=(k,lab,extra='')=>`<label class="fld"><span>${lab}</span><input data-po="${k}" value="${v(k)}" ${extra}></label>`;
  return `<div class="card"><h3>Pedido da comissão · ${esc(st.name)}</h3><div class="grid2">
   <label class="fld"><span>Feito por *</span><select data-po="por">${por.length>1?'<option value="">—</option>':''}${por.map(k=>`<option value="${k}" ${(JURI.of||{}).por===k?'selected':''}>${PED_POR[k]}</option>`).join('')}</select></label>
   <label class="fld"><span>Tipo *</span><select data-po="tipo"><option value="">—</option>${['protesto','reparacao','reabertura'].map(k=>`<option value="${k}" ${f.tipo===k?'selected':''}>${PED_TIPO[k]}</option>`).join('')}</select></label>
   <label class="fld"><span>Classe *</span><select data-po="cls"><option value="">—</option>${classesDe(st).map(c=>`<option value="${c.id}" ${f.cls===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
   ${inp('race','Regata (ex.: R3)','maxlength="20"')}${barcosHtml(f,'po',classesDe(st),'Barcos protestados / a considerar (vela e classe)')}${inp('regras','Regras','maxlength="300"')}${inp('quando','Quando / onde','maxlength="200"')}</div>
   <label class="fld"><span>Descrição *</span><textarea data-po="desc" rows="4" maxlength="4000">${v('desc')}</textarea></label>
   ${JURI.oferr?`<div class="msg err">${esc(JURI.oferr)}</div>`:''}<div class="row"><button class="pri" data-act="pedofenviar">Registar pedido</button><button class="ghost" data-act="pedof">Cancelar</button></div></div>`; }
async function enviarOficial(){ const f=barcosEnvio(Object.assign({},JURI.of||{},{stage:V.stage})); JURI.oferr=null;
  try{ const r=JSON.parse(await gasCall('pedidoOficial',CAP.code||'',f));
    if(r.ok){ JURI.of={}; V.pedOf=false; JURI.full=null; JURI.q=null; V.msg=['ok',`Pedido registado: n.º ${r.n}.`+(r.aviso?` Publicado no Quadro de avisos: «${r.aviso}» (regra 60.2(d)).`:'')+semContactoTxt(r)]; if(r.aviso) recarregarEstado().then(render).catch(()=>{}); }
    else JURI.oferr=r.code==='denied'?'Sem permissão para registar pedidos desta comissão nesta etapa.':r.code==='campos'?'Preencha «Feito por», tipo, classe e a descrição (pelo menos 10 caracteres).':'Não foi possível registar ('+r.code+').'; }
  catch(e){ JURI.oferr='Não foi possível registar: '+String(e&&e.message||e); } render(); }
/* Apagar de vez um pedido: botão só na conta da ARVS (o servidor, apagarPedido, também recusa a todos os outros) */
const btnApagar = p => { if(!isAdmin()||!p.podeDecidir) return ''; const x=(JURI.apag||{})[p.id];
  return `<div class="row" style="margin-top:12px;justify-content:flex-end">${x&&x!=='busy'?`<span class="bad">${esc(x)}</span>`:''}<button class="sm ghost" style="color:#b91c1c" data-act="pedapagar" data-id="${p.id}" ${x==='busy'?'disabled':''}>${x==='busy'?'A apagar…':'Apagar pedido'}</button></div>`; };
function apagarPed(id){ const p=((JURI.full&&JURI.full.pedidos)||[]).find(x=>x.id===id); if(!p) return;
  askConfirm(`Apagar de vez o pedido n.º ${p.n} (${PED_TIPO[p.tipo]||p.tipo}, vela ${p.de&&p.de.sail||p.de&&p.de.name||'—'})? Saem também os avisos que publicou e é reposto o que tenha mudado nas classificações. Não se pode anular.`,async()=>{
    const st=p.stage; JURI.apag=JURI.apag||{}; JURI.apag[id]='busy'; JURI.apagOk=null; render();
    try{ const r=JSON.parse(await gasCall('apagarPedido',CAP.code||'',id));
      if(r.ok){ delete JURI.apag[id]; await recarregarEstado(); JURI.full=null; JURI.q=null; JURI.apagOk={st,txt:`Pedido n.º ${r.n} apagado.${r.avisos?' Avisos retirados: '+r.avisos+'.':''}${r.reposto?' Classificações repostas.':''}`}; }
      else JURI.apag[id]=r.code==='fn'?'O servidor ainda não tem esta função: falta fazer «Implementar» no Apps Script.':r.code==='denied'?'Só a ARVS pode apagar pedidos.':r.code==='naoexiste'?'Este pedido já não existe: carregue em «Atualizar».':'Não foi possível apagar ('+r.code+').'; }
    catch(e){ JURI.apag[id]='Não foi possível apagar: '+String(e&&e.message||e); }
    render(); }); }
function cardPedidoCR(p){ const ed=p.podeDecidir, g=pedGrupo(p.tipo), c=p.contacto, v=k=>esc(pedVal(p,k));
  const sim=k=>`<select data-ped="${p.id}" data-f="${k}"><option value="">Não</option><option value="1" ${pedVal(p,k)?'selected':''}>Sim</option></select>`;
  if(g==='d') return cardDesist(p);
  return `<div class="card pedcard"><h3>${pedNum(p)} · ${esc(PED_TIPO[p.tipo]||p.tipo)}${g==='q'?' · para '+esc(PED_DEST[p.dest]||p.dest||''):''}${g==='p'?' · '+esc(PED_PEN[p.pen]||''):''}${g==='e'?' · '+esc(eqTxt(p)):''}${g==='n'?' · dia '+esc(fmtDia(p.quando)):''} · ${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}${idvTxt(p)}</h3>
   <p class="note">${esc(p.de.sail)} ${esc(p.de.name)} (${esc(p.de.club)}) · entregue ${esc(fmtDia(p.at))} ${esc(String(p.at).slice(11,16))} · <b>${esc(PED_EST[p.estado]||p.estado)}</b></p>
   <p style="white-space:pre-wrap">${esc(p.desc)}</p>
   ${g==='s'?`<p>Sai: <b>${esc(p.sai||'—')}</b> · Entra: <b>${esc(p.subst||'—')}</b></p>`:''}
   ${g==='r'?`<p class="note">Classificação publicada: ${esc(p.pontos||'—')} · Testemunhas: ${esc(p.testemunhas||'—')}</p>`:''}${g==='e'?`<p class="note">Equipamento: <b>${esc(eqTxt(p))}</b> · Novo: ${esc(p.subst||'—')}</p>`:''}${g==='p'&&p.contra.length?`<p class="note">Barcos envolvidos: ${p.contra.map(x=>esc(x.sail)).join(', ')}</p>`:''}${anexosHtml(p)}
   ${c&&(c.resp||c.tel||c.email)?`<p class="note">Responsável: ${esc(c.resp)} · ${esc(c.tel||'')} ${esc(c.email||'')} · Atleta: ${esc(c.nome)}</p>`:''}
   ${!ed&&p.resposta?`<p style="white-space:pre-wrap"><b>Resposta:</b> ${esc(p.resposta)}</p>`:''}
   ${ed?`<div class="grid2"><label class="fld"><span>Estado</span><select data-ped="${p.id}" data-f="estado">${PED_EST_GRUPO[g].map(k=>`<option value="${k}" ${pedVal(p,'estado')===k?'selected':''}>${PED_EST[k]}</option>`).join('')}</select></label>
     ${g!=='p'?`<label class="fld"><span>${g==='q'?'Publicar a pergunta e a resposta no quadro':'Mostrar a resposta no quadro'}</span>${sim('publicar')}</label>`:''}</div>
     <label class="fld"><span>Resposta</span><textarea data-ped="${p.id}" data-f="resposta" rows="3" maxlength="4000">${v('resposta')}</textarea></label>
     ${g==='p'||g==='r'?aplEditor(p):''}
     ${g==='p'?'<p class="note">Aceite a declaração: acrescente a linha (já vem com a regata, o atleta e RET ou SCP), marque «Registada» e grave. A classificação muda sozinha.</p>':''}
     ${g==='e'?'<p class="note">Marque «Aprovado» ou «Recusado», escreva a resposta (condições, se houver) e escolha se aparece no quadro. A substituição aprovada fica no Quadro Oficial de Avisos com a vela e o equipamento.</p>':''}
     ${g==='n'?'<p class="note">Depois de tomar nota, marque «Registada» e grave. Não altera as classificações.</p>':''}
     ${g==='s'?'<p class="note">Marque «Aprovado» ou «Recusado», escreva a resposta (a aprovação por escrito) e escolha se aparece no quadro. Os nomes dos tripulantes não ficam públicos.</p>':''}
     ${g==='r'?'<p class="note">Erro de código (DNF, OCS, RET…): acrescente a linha, marque «Classificação corrigida» e grave. Erro de ordem de chegada: Chegadas → etapa → classe → «Editar» na regata, e depois marque aqui «Classificação corrigida» (ou «Sem alteração») e escreva a resposta.</p>':''}
     <div class="row"><button class="pri" data-act="pedsave" data-id="${p.id}">Gravar</button></div>`:''}${btnApagar(p)}</div>`; }
function cardDesist(p){ const ed=p.podeDecidir, v=k=>esc(pedVal(p,k)), c=p.contacto, aberto=p.estado==='recebido';
  return `<div class="card pedcard"${aberto?' style="border-left:4px solid #dc2626"':''}><h3>${pedNum(p)} · vela ${esc(p.de.sail)} · ${esc(cls(p.cls)?.name||p.cls)} · ${esc(p.race)}${idvTxt(p)}</h3>
   <p class="note">${esc(p.de.name)} (${esc(p.de.club)}) · entregue ${esc(fmtDia(p.at))} <b>${esc(String(p.at).slice(11,16))}</b> · <b>${esc(estTxt(p))}</b></p>
   ${p.motivo?`<p>Motivo: <b>${esc(PED_RET[p.motivo]||p.motivo)}</b></p>`:''}${p.desc?`<p style="white-space:pre-wrap">${esc(p.desc)}</p>`:''}
   ${c&&(c.tel||c.email||c.resp!==c.nome)?`<p class="note">Responsável: ${esc(c.resp)} · ${esc(c.tel||'')} ${esc(c.email||'')}</p>`:''}${pedCruz(p)}
   ${p.estado==='registado'&&ed?`<p class="note">${p.apl?'RET aplicado nas classificações.':'RET ainda não aplicado: entra quando as chegadas da regata forem inseridas (uma decisão de audiência prevalece).'}</p>`:''}
   ${!ed&&p.resposta?`<p style="white-space:pre-wrap"><b>Resposta:</b> ${esc(p.resposta)}</p>`:''}
   ${ed?`${aberto?`<div class="row" style="margin:8px 0"><button class="pri" data-act="retconf" data-id="${p.id}">Confirmar RET nas classificações</button></div>`:''}
     <details ${aberto?'':'open'}><summary>Estado e resposta</summary><div class="grid2"><label class="fld"><span>Estado</span><select data-ped="${p.id}" data-f="estado">${PED_EST_GRUPO.d.map(k=>`<option value="${k}" ${pedVal(p,'estado')===k?'selected':''}>${estTxt({tipo:p.tipo,estado:k})}</option>`).join('')}</select></label></div>
     <label class="fld"><span>Resposta</span><textarea data-ped="${p.id}" data-f="resposta" rows="2" maxlength="4000">${v('resposta')}</textarea></label>
     <div class="row"><button class="sm" data-act="pedsave" data-id="${p.id}">Gravar</button></div></details>`:''}${btnApagar(p)}</div>`; }
/* Identidade de quem entregou: data de nascimento confirmada no servidor; «sem» = o atleta não tem data na inscrição */
const idvTxt=p=>p.por?'':p.idv==='sem'?' <span class="badge" style="background:#fef3c7;color:#92400e" title="O atleta não tem data de nascimento na inscrição: não foi possível confirmar quem entregou">⚠ identidade não verificada</span>':p.idv==='ok'?' <span class="mute" style="font-size:13px;font-weight:400" title="Data de nascimento confirmada com a inscrição">✓ identidade confirmada</span>':'';
/* Alertas: 3 erros seguidos na data de nascimento ao entregar em nome de um atleta (só os oficiais veem; nunca bloqueia) */
function cardAlertas(st){ const L=((JURI.full&&JURI.full.alertas)||[]).filter(a=>a.stage===st.id); if(!L.length) return '';
  return `<div class="card" style="border-left:4px solid #d97706"><h2>⚠ Data de nascimento errada · ${esc(st.name)}</h2><p class="note">Alguém errou 3 vezes seguidas a data de nascimento ao entregar um pedido em nome destes atletas. Esses pedidos não foram aceites. Pode ser engano do próprio ou alguém a tentar entregar em nome de outro. Só os oficiais veem isto.</p>
   <ul>${L.map(a=>`<li>${esc(a.at)} · ${esc(cls(a.cls)?.name||a.cls)} · vela ${esc(a.sail)} ${esc(a.name||'')}${a.club?' ('+esc(a.club)+')':''} <button class="sm ghost" data-act="alertaok" data-id="${esc(a.id)}">Visto</button></li>`).join('')}</ul></div>`; }
function cardPedido(p){ if(pedGrupo(p.tipo)!=='a') return cardPedidoCR(p); const ed=p.podeDecidir, v=k=>esc(pedVal(p,k));
  const cf=conflitosPed(p);
  const c=p.contacto;
  return `<div class="card pedcard"><h3>${pedNum(p)} · ${esc(PED_TIPO[p.tipo]||p.tipo)} · ${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''} ${p.fora&&FORA_T(p.tipo)?`<span class="badge" style="background:#fee2e2;color:#991b1b">fora de prazo${p.prazo?' (prazo '+esc(p.prazo)+', entregue '+esc(String(p.at).slice(11,16))+')':''}</span>`:''}${idvTxt(p)}</h3>
   <p class="note">${p.por?`<b>${esc(p.de.name)}</b>`:`${esc(p.de.sail)} ${esc(p.de.name)} (${esc(p.de.club)})`}${p.contra.length?' × '+p.contra.map(x=>esc(x.sail)+(x.club?' ('+esc(x.club)+')':'')).join(', '):''}${p.contraCom?' × <b>'+esc(PED_DEST[p.contraCom]||p.contraCom)+'</b>':''} · entregue ${esc(fmtDia(p.at))} ${esc(String(p.at).slice(11,16))} · <b>${esc(PED_EST[p.estado]||p.estado)}</b>${p.aud?.hora||p.aud?.apos?' · audiência '+audTxt(p.aud):''}</p>
   <details><summary>Pedido</summary><p style="white-space:pre-wrap">${esc(p.desc)}</p>
    <p class="note">Quando: ${esc(p.quando||'—')} · Onde: ${esc(p.onde||'—')} · Regras: ${esc(p.regras||'—')} · Aviso: ${esc(p.avisou||'—')} · Testemunhas: ${esc(p.testemunhas||'—')}</p>
    ${c?`<p class="note">Responsável: ${esc(c.resp)} · ${esc(c.tel||'')} ${esc(c.email||'')} · Atleta: ${esc(c.nome)}</p>`:''}${anexosHtml(p)}</details>
   ${!ed&&p.dec&&decEst(p.estado)&&(p.dec.curta||p.dec.texto)?`<details><summary>Decisão</summary><p><b>${esc(p.dec.curta)}</b> ${esc(p.dec.velas||'')} ${esc(p.dec.regatas||'')}</p>${decTxtHtml(p.dec)}</details>`:''}
   ${pedCruz(p)}
   ${cf.length?`<div class="msg warn">Conflito de interesse declarado: ${cf.map(esc).join('; ')}</div>`:''}
   ${p.dec&&(p.dec.curta||p.dec.texto)&&(ed||decEst(p.estado))&&!(JURI.painel||{})[p.id]?`<div class="row" style="margin:6px 0"><button class="sm ghost" data-act="pedpdf" data-id="${p.id}">PDF da decisão</button></div>`:''}
   ${ed?pqAcoes(p):''}${btnApagar(p)}</div>`; }
/* ---------- Ações rápidas nos pedidos à Comissão de Protestos: marcar audiência e decidir ---------- */
const PQ_RES={pen:'Penalizar barco(s)',imp:'Improcedente',repc:'Reparação concedida',repr:'Reparação recusada',adv:'Advertência',inv:'Inválido',outra:'Outra'};
const PQ_LINHAS=m=>m==='pen'||m==='repc'||m==='outra';
const PQ_SALA='Sala de protestos';
const MESES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
/* Dias de regata a partir do texto das datas da etapa («30 e 31 jan», «31 out e 1 nov») */
function diasEtapa(st){ const txt=String(st.dates||'').toLowerCase().replace(/20\d\d/g,' '), y0=stageYear(st), ini=+String(S.season).slice(0,4)||y0, L=[]; let pend=[];
  (txt.match(/\d{1,2}|[a-zç]{3,}/g)||[]).forEach(t=>{ if(/^\d/.test(t)){ pend.push(+t); return; } const m=MESES.indexOf(t.slice(0,3)); if(m<0) return;
    const y=yearIn(st.dates)||(/\//.test(String(S.season))?(m>=8?ini:ini+1):y0);
    pend.forEach(d=>L.push(y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'))); pend=[]; });
  return L; }
/* Predefinição: hoje; se a etapa ainda não começou, o 1.º dia de regatas */
function pqDiaDef(st){ const h=hojeISO(), D=diasEtapa(st); return D.length&&h<D[0]?D[0]:h; }
function pqHoras(dia){ const hm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  if(dia!==hojeISO()) return ['09:00','09:30','10:00'];
  const d=new Date(), m=Math.min(Math.ceil((d.getHours()*60+d.getMinutes()+30)/15)*15,22*60+45); return [hm(m),hm(m+30),hm(m+60)]; }
const pqDiaTxt=d=>d===hojeISO()?'hoje':fmtDia(d);
/* Na Comissão de Protestos pode penalizar-se barcos de qualquer classe em prova na etapa; por predefinição a de quem protesta */
const nomeCls=c=>(cls(c)||{}).name||c;
const clsEtapa=p=>{ const tem=new Set([p.cls,...S.races.filter(r=>r.stage===p.stage).map(r=>r.cls)]); return [...new Set([...S.classes.map(c=>c.id).filter(c=>tem.has(c)),p.cls])]; };
/* Classe de uma linha: a escolhida; numa linha já gravada, a da regata (o servidor não guarda a classe) */
const aplCls=(p,x)=>x.cls||(S.races.find(r=>r.id===x.race)||{}).cls||[...familia(p.cls),...clsEtapa(p)].find(c=>(S.entries[c]||[]).some(e=>e.id===x.e))||p.cls;
const aplEnt=(p,x)=>(S.entries[aplCls(p,x)]||[]).find(e=>e.id===x.e);
/* Barcos das partes (protestados primeiro): na frota de quem protesta; se não estiver lá, nas outras classes em prova */
function pqBarcos(p){ const fam=familia(p.cls), outras=clsEtapa(p).filter(c=>!fam.includes(c));
  const acha=(v,papel)=>{ const em=C=>C.flatMap(c=>(S.entries[c]||[]).filter(e=>pedVela(e.sail)===pedVela(v)).slice(0,1).map(e=>({e,c,papel})));
    const f=em(fam).slice(0,1); if(f.length) return f; const o=em(outras); return o.map(x=>Object.assign(x,{duvida:o.length>1})); };
  const exato=x=>{ const e=x.cls&&(S.entries[x.cls]||[]).find(e=>pedVela(e.sail)===pedVela(x.sail)); return e?[{e,c:x.cls,papel:'protestado'}]:null; };
  const L=(p.contra||[]).flatMap(x=>exato(x)||acha(x.sail,'protestado'));
  if(p.de&&p.de.sail) L.push(...acha(p.de.sail,'quem pede'));
  return L.filter((x,i)=>L.findIndex(y=>y.c===x.c&&y.e.id===x.e.id)===i); }
function pqRegata(p,c){ const n=+(String(p.race||'').match(/\d+/)||[])[0]; if(!n) return '';
  const r=S.races.find(x=>x.stage===p.stage&&x.cls===(c||p.cls)&&+x.n===n); return r?r.id:''; }
const pqNovaLinha=(p,b,code)=>({cls:b.c,race:pqRegata(p,b.c),e:b.e.id,code});
function pqModo(p){ const m=(JURI.modo||{})[p.id]; if(m!==undefined) return m;
  const c=pedVal(p,'dec.curta'); if(!c) return p.estado==='invalido'?'inv':'';
  if(c==='Outra') return aplLista(p).some(x=>['DSQ','DNE','SCP','ZFP','DGM'].includes(x.code))?'pen':'outra';
  if(['DSQ','DNE','Penalização em pontos'].includes(c)) return 'pen';
  return Object.keys(PQ_RES).find(k=>PQ_RES[k]===c)||'outra'; }
/* Resumo público calculado a partir das linhas (várias penalizações diferentes → «Outra», com o código de cada vela) */
function pqResumo(p,modo,L){ const F=L.filter(x=>aplEnt(p,x)), fam=familia(p.cls);
  const vela=x=>{ const c=aplCls(p,x); return aplEnt(p,x).sail+(fam.includes(c)?'':' ('+nomeCls(c)+')'); };
  const cod=x=>x.code==='SCP'?'SCP '+(x.pct||20)+'%':x.code==='RDG'&&x.pts?'RDG '+x.pts:x.code;
  const codes=[...new Set(F.map(x=>x.code))];
  let curta=PQ_RES[modo]||'';
  if(modo==='pen') curta=codes.length===1&&(codes[0]==='DSQ'||codes[0]==='DNE')?codes[0]:codes.length&&codes.every(c=>c==='SCP'||c==='ZFP')?'Penalização em pontos':'Outra';
  const por=new Map(); F.forEach(x=>{ const v=vela(x), a=por.get(v)||[]; if(x.code&&!a.includes(cod(x))) a.push(cod(x)); por.set(v,a); });
  let velas=[...por].map(([v,a])=>v+(a.length?' '+a.join('/'):'')).join(', '); if(velas.length>80) velas=[...por.keys()].join(', ').slice(0,80);
  const regatas=[...new Set(F.map(x=>{ const r=S.races.find(k=>k.id===x.race); return r?'R'+r.n:''; }).filter(Boolean))].sort((a,b)=>a.slice(1)-b.slice(1)).join(', ').slice(0,60);
  return {curta,velas,regatas}; }
/* Valor automático só substitui o campo se o júri não o tiver escrito à mão */
function pqAuto(p){ const modo=pqModo(p), L=PQ_LINHAS(modo)?aplLista(p):[], novo=pqResumo(p,modo,L), ant=pqResumo(p,modo,(p.dec&&p.dec.aplicar)||[]), ed=JURI.edit[p.id]||{};
  const escolhe=k=>{ const chave='dec.'+k, v=pedVal(p,chave); return chave in ed||(v&&v!==(p.dec||{})[k])||(v&&v!==ant[k])?v:novo[k]; };
  return {curta:novo.curta,velas:escolhe('velas'),regatas:escolhe('regatas')}; }
/* Comissão de Protestos: os nomeados para a etapa; sem nomeados, os da última decisão */
function pqJuriDef(p){ const N=pqNomeados(p); if(N.length) return N.map(x=>x.nome).join(', '); const L=JURI.full.pedidos.filter(x=>x.stage===p.stage&&x.id!==p.id&&x.dec&&x.dec.juri); return L.length?L[L.length-1].dec.juri:CAP.me||''; }
const pqChip=(on,act,id,v,txt)=>`<button class="tab" style="min-height:40px;padding:6px 14px" data-act="${act}" data-id="${id}" data-v="${esc(v)}" aria-pressed="${!!on}">${esc(txt)}</button>`;
const pqMsg=id=>{ const m=(JURI.pmsg||{})[id]; return m?`<div class="msg ${m[0]}" role="status">${esc(m[1])}</div>`:''; };
const pqLinha=(t,h)=>`<div style="margin:8px 0"><div class="note" style="margin:0 0 4px">${t}</div><div class="row">${h}</div></div>`;
/* Protestos da etapa a que este pode seguir-se; por predefinição o número anterior */
const pqRefs=p=>JURI.full.pedidos.filter(x=>x.id!==p.id&&x.stage===p.stage&&pedGrupo(x.tipo)==='a'&&!['retirado','invalido'].includes(x.estado)).sort((a,b)=>a.n-b.n);
const pqRefDef=p=>{ const R=pqRefs(p), antes=R.filter(x=>x.n<p.n); return String((antes[antes.length-1]||R[0]||{}).n||''); };
/* Se já houver uma audiência anterior marcada nesse dia, propõe «a seguir»; senão, hora fixa */
const pqModoHora=(p,dia)=>{ const n=pqRefDef(p); return pqRefs(p).some(x=>String(x.n)===n&&x.n<p.n&&x.estado==='agendado'&&x.aud&&x.aud.dia===dia)?'apos':'hora'; };
function pqPainelAud(p){ const a=(JURI.aud||{})[p.id], st=juriStage(p.stage), dias=[...new Set([hojeISO(),...diasEtapa(st)])].filter(d=>d>=hojeISO()).sort().slice(0,4);
  const outro=a.outroDia||!dias.includes(a.dia), outraSala=a.local!==PQ_SALA||a.outraSala, velas=x=>[x.de&&x.de.sail,...(x.contra||[]).map(c=>c.sail)].filter(Boolean).map(pedVela);
  const refs=pqRefs(p), apos=a.modo==='apos'&&refs.length;
  const choques=apos?[]:JURI.full.pedidos.filter(x=>x.id!==p.id&&x.stage===p.stage&&x.estado==='agendado'&&x.aud&&x.aud.dia===a.dia&&x.aud.hora===a.hora).map(x=>`Já há outra audiência marcada para essa hora (pedido n.º ${x.n}${velas(x).some(v=>velas(p).includes(v))?', com um dos mesmos barcos':''}).`);
  return `<div style="border-top:1px solid var(--line);margin-top:10px;padding-top:6px"><h3 style="margin:6px 0">Marcar audiência</h3>
   ${pqLinha('Dia',dias.map(d=>pqChip(!outro&&a.dia===d,'pqdia',p.id,d,d===hojeISO()?'Hoje, '+fmtDia(d):fmtDia(d))).join('')+pqChip(outro,'pqdia',p.id,'','Outro')+(outro?`<input type="date" data-pq="dia" data-id="${p.id}" value="${esc(a.dia)}" aria-label="Outro dia">`:''))}
   ${refs.length?pqLinha('Quando',pqChip(!apos,'pqmodo',p.id,'hora','Hora fixa')+pqChip(apos,'pqmodo',p.id,'apos','A seguir ao protesto n.º…')+(apos?`<select data-pq="apos" data-id="${p.id}" aria-label="Número do protesto">${refs.map(x=>`<option value="${x.n}" ${String(x.n)===a.apos?'selected':''}>n.º ${x.n}${x.aud&&(x.aud.hora||x.aud.apos)?' ('+esc(audH(x.aud))+')':' (por marcar)'}</option>`).join('')}</select>`:'')):''}
   ${apos?'':pqLinha('Hora',pqHoras(a.dia).map(h=>pqChip(a.hora===h,'pqhora',p.id,h,h)).join('')+`<input type="time" data-pq="hora" data-id="${p.id}" value="${esc(a.hora)}" aria-label="Outra hora">`)}
   ${pqLinha('Local',pqChip(!outraSala,'pqsala',p.id,PQ_SALA,PQ_SALA)+pqChip(outraSala,'pqsala',p.id,'','Outro')+(outraSala?`<input data-pq="local" data-id="${p.id}" value="${esc(a.local)}" maxlength="80" placeholder="Local" aria-label="Outro local">`:''))}
   ${choques.map(c=>`<div class="msg warn">⚠ ${esc(c)}</div>`).join('')}
   <div class="row" style="margin-top:10px"><button class="pri" data-act="pqmarcar" data-id="${p.id}">Marcar para ${esc(pqDiaTxt(a.dia))}${apos?', a seguir ao protesto n.º '+esc(a.apos):a.hora?' às '+esc(a.hora):''}</button><button class="ghost" data-act="pqfechar" data-id="${p.id}">Cancelar</button></div>${pqMsg(p.id)}</div>`; }
/* ---------- Campos da decisão (modelo «Decisão do Caso») ---------- */
const pqTem=(p,k)=>k in (JURI.edit[p.id]||{})||!!(JURI.use[p.id]&&k in ((JURI.rasc?.['ped:'+p.id]||{}).dados||{}));
/* Pormenores: por predefinição o texto do pedido; a Comissão pode corrigi-lo sem alterar o pedido */
const pqPorm=p=>pqTem(p,'dec.pormenores')?pedVal(p,'dec.pormenores'):p.dec&&(p.dec.modelo||p.dec.pormenores)?p.dec.pormenores||'':p.desc||'';
const pqPub=p=>pqTem(p,'pub')?pedVal(p,'pub'):decEst(p.estado)&&p.dec&&(p.dec.modelo||p.dec.texto||p.dec.factos)?(p.pub==='completa'?'completa':'resumo'):'completa';
/* Comissão de Protestos nomeada para a etapa (presidente primeiro) */
const pqNomeados=p=>((JURI.full&&JURI.full.cp)||{})[p.stage]||[];
const pqJuriLista=t=>String(t||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
function pqJuriTxt(p){ return pqTem(p,'dec.juri')?pedVal(p,'dec.juri'):(p.dec&&p.dec.juri)||pqJuriDef(p); }
function pqAssina(p){ if(pqTem(p,'dec.assina')) return pedVal(p,'dec.assina'); if(p.dec&&(p.dec.modelo||p.dec.assina)) return p.dec.assina||''; const n=pqNomeados(p).find(x=>x.cargo==='PCP'); return n?n.nome:''; }
const pqJL=p=>{ JURI.jl=JURI.jl||{}; return JURI.jl[p.id]=JURI.jl[p.id]||pqJuriLista(pqJuriTxt(p)); };
const pqJuriPoe=id=>{ (JURI.edit[id]=JURI.edit[id]||{})['dec.juri']=JURI.jl[id].map(x=>x.replace(/[,;\n]+/g,' ').trim()).filter(Boolean).join(', '); rascAgendar(id); };
document.addEventListener('input', ev=>{ const t=ev.target; if(!t.dataset||!t.dataset.pqj) return; const L=(JURI.jl||{})[t.dataset.pqj]; if(!L) return; L[+t.dataset.i]=t.value; pqJuriPoe(t.dataset.pqj); });
function pqJuriHtml(p){ const L=pqJL(p), N=pqNomeados(p).filter(n=>!L.some(x=>decNorm(x)===decNorm(n.nome)));
  return `<div class="fld"><span>Composição da Comissão de Protestos</span><p class="note" style="margin:0 0 6px">${pqNomeados(p).length?'Vem com os nomeados para esta etapa.':'Não há nomeados para esta etapa: escreva os nomes.'} Pode alterar, tirar e acrescentar membros só para este caso.</p>
   ${L.map((x,i)=>`<div class="row" style="margin:4px 0"><input data-pqj="${p.id}" data-i="${i}" value="${esc(x)}" maxlength="80" placeholder="Nome" aria-label="Membro ${i+1}" style="flex:1 1 200px"><button class="sm ghost" data-act="pqjdel" data-id="${p.id}" data-v="${i}" aria-label="Tirar o membro ${i+1}">Tirar</button></div>`).join('')}
   <div class="row" style="margin:6px 0"><button class="sm" data-act="pqjadd" data-id="${p.id}" data-v="">+ Acrescentar membro</button>${N.map(n=>`<button class="sm ghost" data-act="pqjadd" data-id="${p.id}" data-v="${esc(n.nome)}">+ ${esc(n.nome)}</button>`).join('')}</div></div>`; }
/* Nada de nomes nem idades de quem está em prova: procura nomes de inscritos, contactos e idades no texto antes de publicar */
const decNorm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function pqNomes(p,textos){ const orig=textos.join('\n'), t=' '+decNorm(orig)+' ', achou=new Set(), liga=/^(de|da|do|das|dos|e)$/;
  const tk=n=>decNorm(n).split(' ').filter(x=>x.length>1&&!liga.test(x)), sem=' '+tk(orig).join(' ')+' ';
  const partes=n=>String(n||'').split(/\s*[\/&+]\s*|\s+e\s+(?=[A-ZÀ-Ý]\S+\s+[A-ZÀ-Ý])/).filter(Boolean);
  const nomes=[]; clsEtapa(p).forEach(c=>(S.entries[c]||[]).forEach(e=>[p.cls==='cru-orc'?'':e.name,e.crew,e.skipper].forEach(n=>{ if(typeof n==='string') nomes.push(...partes(n)); })));
  nomes.forEach(n=>{ const k=tk(n); if(k.length<2) return; const pares=[k[0]+' '+k[k.length-1],...k.slice(1).map((x,i)=>k[i]+' '+x)]; if(pares.some(x=>sem.includes(' '+x+' '))) achou.add(n.trim()); });
  const c=p.contacto||{}, velas=[p.de&&p.de.sail,...(p.contra||[]).map(x=>x.sail)].filter(Boolean).map(pedVela), meus=[p.cls==='cru-orc'?'':p.de&&p.de.name,c.nome,c.resp];
  clsEtapa(p).forEach(k=>(S.entries[k]||[]).forEach(e=>{ if(velas.includes(pedVela(e.sail))) meus.push(k==='cru-orc'?e.skipper:e.name); }));
  /* das partes basta o primeiro ou o último nome, escrito com maiúscula */
  const mai=new Set((orig.match(/[A-ZÀ-Ý][\wÀ-ÿ]+/g)||[]).map(decNorm)), comum=/^(vela|vento|norte|sul|este|oeste|costa|praia|rio|mar|barco|regata|comissao|protestos)$/;
  if(!p.por) meus.forEach(n=>{ const k=tk(n); [k[0],k[k.length-1]].forEach(x=>{ if(x&&x.length>2&&!comum.test(x)&&mai.has(x)) achou.add(String(n).trim()); }); });
  if(/\b\d{1,2}\s+anos\b/i.test(orig)) achou.add('uma idade («… anos»)'); if(/\S@\S+\.\S/.test(orig)) achou.add('um e-mail'); if(/(^|\D)9\d{2}\s?\d{3}\s?\d{3}(\D|$)/.test(orig)) achou.add('um telemóvel');
  return [...achou].slice(0,6); }
/* Frase da decisão a partir do resultado escolhido, para quando a Comissão não escreve outra */
function pqFrase(p,modo){ const f={imp:p.tipo==='protesto'?'Protesto improcedente.':'Pedido improcedente.',repr:'Reparação recusada.',adv:'Advertência.',inv:p.tipo==='protesto'?'O protesto é inválido.':'O pedido é inválido.'}[modo]; if(f) return f;
  const C={DSQ:'é desclassificada (DSQ)',DNE:'é desclassificada, sem poder descartar o resultado (DNE)',DGM:'é desclassificada por má conduta (DGM)',ZFP:'recebe uma penalização de 20% (ZFP)'};
  return !PQ_LINHAS(modo)?'':aplLista(p).map(x=>{ const e=aplEnt(p,x), r=S.races.find(k=>k.id===x.race); if(!e||!r||!x.code) return '';
    const t=x.code==='SCP'?`recebe uma penalização de ${x.pct||20}% (SCP)`:x.code==='RDG'?`recebe reparação${x.pts?' de '+String(x.pts).replace('.',',')+' pontos':''} (RDG)`:x.code==='RDGa'?'recebe reparação com a média das outras regatas (RDGa)':x.code==='RDGb'?'recebe reparação com a média das regatas anteriores (RDGb)':C[x.code]||x.code;
    return `A vela ${e.sail}${familia(p.cls).includes(aplCls(p,x))?'':' ('+nomeCls(aplCls(p,x))+')'} ${t} na regata ${r.n}.`; }).filter(Boolean).join('\n'); }
function pqPainelDec(p){ const modo=pqModo(p), L=aplLista(p), a=modo?pqAuto(p):null, prot=p.tipo==='protesto';
  const area=(k,lab,val,rows,ph)=>`<label class="fld"><span>${lab}</span><textarea data-ped="${p.id}" data-f="${k}" rows="${rows||3}" maxlength="4000" placeholder="${esc(ph||'')}">${esc(val===undefined?pedVal(p,k):val)}</textarea></label>`;
  const fld=(k,lab,val,max,x)=>`<label class="fld"><span>${lab}</span><input data-ped="${p.id}" data-f="${k}" value="${esc(val)}" maxlength="${max}" ${x||''}></label>`;
  const usados=new Set(L.map(x=>aplCls(p,x)+'|'+x.e)), atalhos=pqBarcos(p).filter(b=>!usados.has(b.c+'|'+b.e.id)), pub=pqPub(p);
  return `<div style="border-top:1px solid var(--line);margin-top:10px;padding-top:6px"><h3 style="margin:6px 0">Decisão do caso n.º ${p.n}</h3>
   <div class="msg warn" style="margin:6px 0">Não escreva nomes nem idades de quem está em prova. Identifique cada um pelo número de vela e pela função, por exemplo «o timoneiro da vela 1111».</div>
   <p class="note">Escreva um ponto por linha: o PDF numera-os sozinho.</p>
   ${area('dec.pormenores',(prot?'Pormenores do protesto':'Pormenores do pedido')+' (vem do pedido; pode corrigir)',pqPorm(p),4)}
   ${area('dec.processuais','Questões processuais',undefined,4,'Representantes e observadores\nObjeções aos membros da Comissão\nValidade\nTestemunhas e outras provas')}
   ${area('dec.factos','Factos apurados',undefined,5)}${area('dec.conclusoes',modo==='inv'?'Conclusão (motivo de ser inválido) *':'Conclusão')}${fld('dec.regras','Regra(s) aplicável(eis)',pedVal(p,'dec.regras'),300,'placeholder="ex.: RRV 10, 14"')}
   <div class="fld"><span>Resultado</span></div><div class="row" role="group" aria-label="Decisão" style="margin:0 0 8px">${Object.entries(PQ_RES).map(([k,t])=>pqChip(modo===k,'pqres',p.id,k,t)).join('')}</div>
   ${PQ_LINHAS(modo)?aplEditor(p,modo,atalhos):''}
   ${area('dec.texto','Decisão',undefined,2,modo?pqFrase(p,modo):'')}${modo&&!String(pedVal(p,'dec.texto')).trim()&&pqFrase(p,modo)?'<p class="note" style="margin:0 0 6px">Se deixar em branco, fica a frase sugerida.</p>':''}
   ${pqJuriHtml(p)}
   <div class="grid2">${fld('dec.assina','Quem assina (nome)',pqAssina(p),80)}${fld('dec.cargo','Cargo de quem assina',pqTem(p,'dec.cargo')?pedVal(p,'dec.cargo'):(p.dec&&p.dec.cargo)||DEC_CARGO,80,'list="pqcargos"')}</div><datalist id="pqcargos"><option value="${DEC_CARGO}"><option value="Membro da Comissão de Protestos"><option value="Presidente do painel"></datalist>
   ${modo?`${a?`<p class="note">No quadro público: <b>${esc(a.curta)}</b>${modo!=='inv'&&a.velas?' · '+esc(a.velas):''}${modo!=='inv'&&a.regatas?' · '+esc(a.regatas):''}</p>`:''}
   <details data-pqmais="${p.id}" ${(JURI.mais||{})[p.id]?'open':''}><summary>Mais campos (velas, regatas, publicação)</summary><div class="grid2">
   ${fld('dec.velas','Velas afetadas (pública)',a?a.velas:pedVal(p,'dec.velas'),80)}${fld('dec.regatas','Regatas afetadas (pública)',a?a.regatas:pedVal(p,'dec.regatas'),60)}
   <label class="fld"><span>Publicar no quadro</span><select data-ped="${p.id}" data-f="pub"><option value="completa" ${pub==='completa'?'selected':''}>Decisão completa e PDF</option><option value="resumo" ${pub!=='completa'?'selected':''}>Só o resumo (sem PDF público)</option></select></label></div></details>`
   :'<p class="note">Escolha um resultado antes de publicar.</p>'}
   <div class="row" style="margin-top:10px"><button class="pri" data-act="pqpublicar" data-id="${p.id}">${decEst(p.estado)?'Gravar correção':'Publicar decisão'}</button><button data-act="pedpdf" data-id="${p.id}">PDF da decisão</button><button class="ghost" data-act="pqfechar" data-id="${p.id}">Guardar rascunho e fechar</button></div>${pqMsg(p.id)}</div>`; }
function pqAcoes(p){ const aberto=(JURI.painel||{})[p.id], bq=p.bloq&&p.bloq.user!==CAP.user?p.bloq:null, b=(act,t,cl='')=>`<button class="${cl}" data-act="${act}" data-id="${p.id}">${t}</button>`;
  const r=JURI.rasc?.['ped:'+p.id];
  if(bq) return `<div class="msg warn">Em edição por <b>${esc(bq.nome)}</b> desde ${esc(bq.desde||'')}. <button class="sm" data-act="pedforcar" data-id="${p.id}">Assumir a edição</button></div>`;
  if(aberto) return aberto==='aud'?pqPainelAud(p):pqPainelDec(p);
  const e=p.estado, bts=e==='recebido'?b('pqaud','Marcar audiência','pri')+b('pqdec','Decidir já')+b('pqret','Retirado','ghost sm')+b('pqinv','Inválido','ghost sm')
    :e==='agendado'?b('pqdec','Abrir decisão','pri')+b('pqaud','Remarcar audiência')+b('pqret','Retirado','ghost sm')+b('pqinv','Inválido','ghost sm')
    :e==='decidido'?b('pqdec','Corrigir decisão','sm'):(e==='invalido'?b('pqdec','Corrigir decisão','sm'):'')+b('pqreab','Voltar a «Recebido»','sm');
  return `${r&&!JURI.use[p.id]&&!JURI.edit[p.id]?`<div class="msg warn">Tem um rascunho de ${esc(r.at)}. <button class="sm" data-act="rascusar" data-id="${p.id}">Recuperar</button> <button class="sm ghost" data-act="rascdel" data-id="${p.id}">Descartar</button></div>`:''}<div class="row" style="margin:10px 0 0">${bts}</div>${pqMsg(p.id)}`; }
async function pqAbrir(id,qual){ if(qual==='dec') await recarregarEstado(); JURI.painel=JURI.painel||{}; JURI.pmsg=JURI.pmsg||{}; delete JURI.pmsg[id];
  await pedBloq(id,'pegar'); if(!JURI.mine[id]) return; const p=JURI.full.pedidos.find(x=>x.id===id);
  if(qual==='aud'){ JURI.aud=JURI.aud||{}; const dia=p.aud?.dia||pqDiaDef(juriStage(p.stage)); JURI.aud[id]={dia,hora:p.aud?.hora||pqHoras(dia)[0],local:p.aud?.local||PQ_SALA,apos:p.aud?.apos||pqRefDef(p),modo:p.aud?.apos?'apos':p.aud?.hora?'hora':pqModoHora(p,dia),fixo:!!(p.aud?.apos||p.aud?.hora)}; }
  if(JURI.jl) delete JURI.jl[id]; JURI.painel[id]=qual; render(); }
async function pqFechar(id){ delete JURI.painel[id]; await rascFlushAll(); await pedBloq(id,'largar'); }
/* Grava e mostra o resultado junto do pedido; só fecha o painel se correu bem */
async function pqGravar(id){ JURI.pmsg=JURI.pmsg||{}; JURI.pmsg[id]=['warn','A gravar…']; render();
  const antes=JURI.full.pedidos.find(x=>x.id===id); await pedGravar(id);
  const ok=V.msg&&V.msg[0]==='ok'; JURI.pmsg[id]=V.msg; V.msg=null;
  if(ok){ delete (JURI.painel||{})[id]; delete (JURI.modo||{})[id]; const p=JURI.full.pedidos.find(x=>x.id===id); if(p&&PED_TRATADO.includes(p.estado)) V.verTrat=true; }   // o cartão fica à vista, com a confirmação
  else if(antes) JURI.mine[id]=true;
  render(); }
async function pqAcao(a,t){ const id=t.dataset.id, v=t.dataset.v, p=JURI.full&&JURI.full.pedidos.find(x=>x.id===id); if(!p) return;
  const ed=()=>JURI.edit[id]=JURI.edit[id]||{}, au=(JURI.aud||{})[id];
  if(a==='pqaud') return pqAbrir(id,'aud'); if(a==='pqdec') return pqAbrir(id,'dec'); if(a==='pqfechar') return pqFechar(id);
  if(a==='pqinv'){ await pqAbrir(id,'dec'); if((JURI.painel||{})[id]==='dec'){ (JURI.modo=JURI.modo||{})[id]='inv'; render(); } return; }
  if(a==='pqjadd'||a==='pqjdel'){ const L=pqJL(p); if(a==='pqjdel') L.splice(+v,1); else L.push(v||''); pqJuriPoe(id); render(); if(a==='pqjadd'&&!v){ const q=document.querySelectorAll(`[data-pqj="${id}"]`); if(q.length) q[q.length-1].focus(); } return; }
  if(a==='pqdia'){ au.outroDia=!v; if(v){ au.dia=v; au.hora=pqHoras(v)[0]; if(!au.fixo) au.modo=pqModoHora(p,v); } return render(); }
  if(a==='pqmodo'){ au.modo=v; au.fixo=true; return render(); }
  if(a==='pqhora'){ au.hora=v; return render(); }
  if(a==='pqsala'){ au.outraSala=!v; au.local=v; return render(); }
  if(a==='pqmarcar'){ const apos=au.modo==='apos'&&pqRefs(p).length?String(au.apos):'';
    if(!au.dia||!(apos||au.hora)){ (JURI.pmsg=JURI.pmsg||{})[id]=['err','Indique o dia e a hora.']; return render(); }
    Object.assign(ed(),{'aud.dia':au.dia,'aud.hora':apos?'':au.hora,'aud.apos':apos,'aud.local':au.local||PQ_SALA,estado:'agendado'}); await pqGravar(id);
    const g=JURI.full.pedidos.find(x=>x.id===id); if(apos&&!(JURI.painel||{})[id]&&g&&!(g.aud||{}).apos){ JURI.pmsg[id]=['err','O servidor ainda não guarda «a seguir ao protesto»: falta implementar a versão nova no Apps Script.']; render(); } return; }
  if(a==='pqres'){ (JURI.modo=JURI.modo||{})[id]=v;
    if(PQ_LINHAS(v)){ let L=aplLista(p).map(x=>Object.assign({},x));
      if(v==='repc') L=L.map(x=>Object.assign(x,{code:x.code&&x.code.startsWith('RDG')?x.code:'RDG'}));
      else if(v==='pen') L=L.map(x=>Object.assign(x,{code:x.code&&x.code.startsWith('RDG')?'DSQ':x.code}));
      if(!L.length){ const b=pqBarcos(p), alvo=v==='repc'?b.find(x=>x.papel==='quem pede'):v==='pen'&&p.tipo==='protesto'?b.find(x=>x.papel==='protestado'):null;
        if(alvo&&!alvo.duvida) L.push(pqNovaLinha(p,alvo,v==='repc'?'RDG':'DSQ')); }
      ed()['dec.aplicar']=L; }
    rascAgendar(id); return render(); }
  if(a==='pqbarco'){ aplSet(id,(L,p)=>{ const b=pqBarcos(p).find(b=>b.c+'|'+b.e.id===v); if(b) L.push(pqNovaLinha(p,b,pqModo(p)==='repc'?'RDG':'DSQ')); }); return render(); }
  if(a==='pqpublicar'){ const modo=pqModo(p), falha=m=>{ (JURI.pmsg=JURI.pmsg||{})[id]=['err',m]; render(); };
    if(!modo) return falha('Escolha uma das opções da decisão (penalizar, improcedente, etc.).');
    const L=PQ_LINHAS(modo)?aplLista(p).filter(x=>x.e||x.race):[];
    if(L.some(x=>!x.e||!x.race)) return falha('Há uma linha sem barco ou sem regata: complete-a ou carregue em «Tirar».');
    if(new Set(L.map(x=>x.e+'|'+x.race)).size<L.length) return falha('O mesmo barco aparece duas vezes na mesma regata.');
    if((modo==='pen'||modo==='repc')&&!L.length) return falha('Acrescente pelo menos um barco.');
    if(L.some(x=>x.code==='RDG'&&!String(x.pts||'').trim())) return falha('Indique os pontos da reparação (RDG).');
    const res=pqAuto(p), inv=modo==='inv', g=k=>pedVal(p,k), corr=decEst(p.estado); if(inv) res.velas=res.regatas='';
    if(!JURI.full.decModelo) return falha('O servidor ainda não guarda os campos novos da decisão: falta implementar a versão nova no Apps Script. O texto fica no rascunho.');
    if(inv&&!String(g('dec.conclusoes')).trim()) return falha('Escreva na conclusão o motivo de o pedido ser inválido.');
    const cg=(pqTem(p,'dec.cargo')?g('dec.cargo'):(p.dec&&p.dec.cargo)||DEC_CARGO).trim()||DEC_CARGO, porm=pqPorm(p), pub=pqPub(p);
    const nm=pqNomes(p,[porm,...['dec.processuais','dec.factos','dec.conclusoes','dec.regras','dec.texto'].map(g),res.velas]);
    const txt=`${nm.length?'ATENÇÃO: o texto parece ter dados pessoais: '+nm.join('; ')+'. Deve cancelar e trocar pelo número de vela. Se não for o caso, pode continuar. ':''}${corr?'Gravar a correção':'Publicar a decisão'} do pedido n.º ${p.n}? ${res.curta}${res.velas?' · '+res.velas:''}${res.regatas?' · '+res.regatas:''}. ${L.length?'As classificações são alteradas.':'Sem alteração nas classificações.'} ${pub==='completa'?'A decisão completa e o PDF ficam públicos no quadro de avisos.':'Só o resumo fica público, sem PDF.'}`;
    askConfirm(txt,()=>{ Object.assign(ed(),{'dec.aplicar':L,'dec.curta':res.curta,'dec.velas':res.velas,'dec.regatas':res.regatas,'dec.juri':pqJuriTxt(p),'dec.pormenores':porm,'dec.assina':String(pqAssina(p)).trim(),'dec.cargo':cg,'dec.texto':String(g('dec.texto')).trim()||pqFrase(p,modo),'dec.modelo':1,pub,estado:inv?'invalido':'decidido'}); return pqGravar(id); }); return; }
  const est={pqret:'retirado',pqreab:'recebido'}[a];
  if(est){ askConfirm(`Passar o pedido n.º ${p.n} a «${PED_EST[est]}»?`,async()=>{ await pedBloq(id,'pegar'); if(!JURI.mine[id]) return; ed().estado=est; return pqGravar(id); }); } }
document.addEventListener('change', ev=>{ const t=ev.target; if(!t.dataset||!t.dataset.pq) return; const a=(JURI.aud||{})[t.dataset.id]; if(!a) return; a[t.dataset.pq]=t.value; render(); });
document.addEventListener('toggle', ev=>{ const t=ev.target; if(t.dataset&&t.dataset.pqmais) (JURI.mais=JURI.mais||{})[t.dataset.pqmais]=t.open; }, true);
const APL_COD={DSQ:'DSQ · desclassificado',DNE:'DNE · desclassificado (não descartável)',DGM:'DGM · desclassificado por má conduta',SCP:'SCP · penalização em % (por defeito 20%)',ZFP:'ZFP · penalização 20%',RDG:'RDG · reparação (pontos fixos)',RDGa:'RDGa · reparação (média de todas as regatas)',RDGb:'RDGb · reparação (média das regatas anteriores)','':'Repor (tirar código)'};
const APL_COD_P={RET:'RET · retirou-se (desistência)',SCP:'SCP · penalização em % (por defeito 20%)','':'Repor (tirar código)'};
const APL_COD_R={DNF:'DNF · não terminou',DNS:'DNS · não largou',OCS:'OCS · largada antecipada',UFD:'UFD · bandeira U',BFD:'BFD · bandeira preta',RET:'RET · retirou-se',DNC:'DNC · não compareceu',SCP:'SCP · penalização em %','':'Repor (tirar código)'};
const aplCodigos=p=>({p:APL_COD_P,r:APL_COD_R}[pedGrupo(p.tipo)]||APL_COD);
const aplChave=p=>pedGrupo(p.tipo)==='a'?'dec.aplicar':'aplicar';
function aplLista(p){ const v=pedVal(p,aplChave(p)); return Array.isArray(v)?v:[]; }
/* Linha nova já preenchida a partir do pedido: regata (n.º em «R1» ou «1»), atleta que entregou e código sugerido */
function aplNova(p){ const g=pedGrupo(p.tipo); if(g==='a'){ return {cls:p.cls,race:pqRegata(p),e:'',code:(JURI.modo||{})[p.id]==='repc'?'RDG':'DSQ'}; }
  const n=+(String(p.race||'').match(/\d+/)||[])[0], fam=familia(p.cls);
  const r=n?S.races.find(x=>x.stage===p.stage&&fam.includes(x.cls)&&+x.n===n&&(S.entries[x.cls]||[]).some(e=>String(e.sail)===String(p.de&&p.de.sail))):null;
  const e=r?(S.entries[r.cls]||[]).find(x=>String(x.sail)===String(p.de.sail)):null;
  return {race:r?r.id:'',e:e?e.id:'',code:g==='p'?(p.pen==='ret'?'RET':'SCP'):g==='r'?'':'DSQ'}; }
function aplEditor(p,modo,atalhos){ const L=aplLista(p), cp=pedGrupo(p.tipo)==='a', fam=cp?clsEtapa(p):familia(p.cls), mix=!cp&&fam.length>1;
  // frotas misturadas (ex.: Optimist Infantil/Juvenil): mostra as regatas e os atletas das classes da mesma frota
  const rs=S.races.filter(r=>r.stage===p.stage&&fam.includes(r.cls)).sort((a,b)=>a.n-b.n||fam.indexOf(a.cls)-fam.indexOf(b.cls));
  const rLab=r=>`R${r.n}${mix?' · '+esc(cls(r.cls)?.name||r.cls):''}`;
  const entsDe=x=>{ const rc=cp?aplCls(p,x):x.race&&(S.races.find(r=>r.id===x.race)||{}).cls; return (rc?[rc]:fam).flatMap(c=>S.entries[c]||[]).slice().sort((a,b)=>(sailNum(a.sail)-sailNum(b.sail))||String(a.sail).localeCompare(String(b.sail))); };
  const row=(x,i)=>{ const ents=entsDe(x), c=cp?aplCls(p,x):'', rsx=cp?rs.filter(r=>r.cls===c):rs; return `<div class="row" style="margin:4px 0">
    ${cp?`<select data-apl="${p.id}" data-i="${i}" data-k="cls" aria-label="Classe">${fam.map(k=>`<option value="${k}" ${k===c?'selected':''}>${esc(nomeCls(k))}</option>`).join('')}</select>`:''}
    <select data-apl="${p.id}" data-i="${i}" data-k="race" aria-label="Regata"><option value="">${rsx.length?'Regata':'Sem regatas nesta classe'}</option>${rsx.map(r=>`<option value="${r.id}" ${x.race===r.id?'selected':''}>${rLab(r)}</option>`).join('')}</select>
    <select data-apl="${p.id}" data-i="${i}" data-k="e" aria-label="Atleta"><option value="">Atleta</option>${ents.map(e=>`<option value="${e.id}" ${x.e===e.id?'selected':''}>${esc(e.sail)} ${esc(e.name)}</option>`).join('')}</select>
    <select data-apl="${p.id}" data-i="${i}" data-k="code" aria-label="Código">${Object.entries(aplCodigos(p)).map(([k,t])=>`<option value="${k}" ${(x.code??'DSQ')===k?'selected':''}>${t}</option>`).join('')}</select>
    ${x.code==='RDG'?`<input class="small" data-apl="${p.id}" data-i="${i}" data-k="pts" value="${esc(x.pts||'')}" inputmode="decimal" placeholder="pontos">`:''}
    ${x.code==='SCP'?`<input class="small" style="width:4.5em" data-apl="${p.id}" data-i="${i}" data-k="pct" value="${esc(x.pct||20)}" inputmode="decimal" aria-label="Penalização em %"> %`:''}
    <button class="sm ghost" data-act="apldel" data-id="${p.id}" data-i="${i}">Tirar</button></div>`; };
  const ap=(p.aplicado||[]).length;
  if(modo) return `<div class="card" style="margin:10px 0;background:var(--soft)"><h3 style="margin-top:0">${modo==='repc'?'Barcos com reparação':'Barcos penalizados'}</h3>
   ${rs.length?'':'<div class="msg warn">Ainda não há regatas nesta etapa: não é possível alterar classificações.</div>'}
   ${L.map((x,i)=>`<div style="border-bottom:1px solid var(--line);padding-bottom:6px;margin-bottom:6px">${row(x,i)}</div>`).join('')}
   <div class="row" style="margin-top:8px">${atalhos.map(b=>`<button class="sm" data-act="pqbarco" data-id="${p.id}" data-v="${b.c}|${b.e.id}">+ ${esc(b.e.sail)}${b.c===p.cls?'':' · '+esc(nomeCls(b.c))} (${b.papel})</button>`).join('')}<button class="sm" data-act="apladd" data-id="${p.id}">+ Outro barco</button></div>
   ${ap?`<p class="note" style="margin-top:8px">Já aplicado às classificações: ${ap} linha(s).</p>`:''}</div>`;
  return `<div class="card" style="margin:10px 0;background:var(--soft)"><h3 style="margin-top:0">Alterar as classificações</h3>
   <p class="note">Aplica-se quando o estado é «${{p:'Registada',r:'Classificação corrigida'}[pedGrupo(p.tipo)]||'Decidido'}» e carrega em «Gravar». Se mudar ${pedGrupo(p.tipo)==='a'?'a decisão':'o estado ou as linhas'}, a alteração anterior é desfeita. ${mix?'Frota misturada: pode escolher regatas e atletas de '+fam.map(c=>esc(cls(c)?.name||c)).join(' e ')+'. ':''}${rs.length?'':'Ainda não há regatas desta classe nesta etapa.'}</p>
   ${L.map(row).join('')}<button class="sm" data-act="apladd" data-id="${p.id}">+ Acrescentar linha</button>
   ${ap?`<p class="note" style="margin-top:8px">Já aplicado às classificações: ${ap} linha(s).</p>`:''}</div>`; }
function aplSet(id,fn){ const p=JURI.full.pedidos.find(x=>x.id===id); const L=aplLista(p).map(x=>Object.assign({},x)); fn(L,p); (JURI.edit[id]=JURI.edit[id]||{})[aplChave(p)]=L; rascAgendar(id); }
document.addEventListener('change', ev=>{ const t=ev.target; if(!t.dataset||!t.dataset.apl) return; aplSet(t.dataset.apl,L=>{ const x=L[+t.dataset.i]; if(!x) return; x[t.dataset.k]=t.value;
  if(t.dataset.k==='cls'){ x.race=pqRegata(JURI.full.pedidos.find(p=>p.id===t.dataset.apl),t.value); x.e=''; }
  if(t.dataset.k==='race'&&x.e){ const rc=(S.races.find(r=>r.id===x.race)||{}).cls; if(rc&&!(S.entries[rc]||[]).some(e=>e.id===x.e)) x.e=''; } }); if(['code','race','cls','e'].includes(t.dataset.k)) render(); });
function pedCampos(id){ const e=Object.assign({},(JURI.use[id]&&JURI.rasc?.['ped:'+id]?.dados)||{},JURI.edit[id]||{}), p=JURI.full.pedidos.find(x=>x.id===id), g=k=>k in e?e[k]:pedVal(p,k);
  const ap=g('dec.aplicar'); if(pedGrupo(p.tipo)!=='a'){ const o={estado:g('estado'),resposta:g('resposta'),publicar:!!g('publicar')}; if(!['q','e','d','n','s'].includes(pedGrupo(p.tipo))){ const ar=g('aplicar'); o.aplicar=Array.isArray(ar)?ar:[]; } return o; } return {aplicar:Array.isArray(ap)?ap:[],pub:g('pub')==='completa'?'completa':'resumo',aud:{dia:g('aud.dia'),hora:g('aud.hora'),local:g('aud.local'),apos:g('aud.apos')},estado:g('estado'),dec:{curta:g('dec.curta'),velas:g('dec.velas'),regatas:g('dec.regatas'),juri:g('dec.juri'),factos:g('dec.factos'),conclusoes:g('dec.conclusoes'),texto:g('dec.texto'),pormenores:g('dec.pormenores'),processuais:g('dec.processuais'),regras:g('dec.regras'),assina:g('dec.assina'),cargo:g('dec.cargo'),modelo:g('dec.modelo')?1:0}}; }
function rascAgendar(id){ clearTimeout(JURI.timers[id]); JURI.timers[id]=setTimeout(()=>rascGravar(id),4000); }
async function rascGravar(id){ clearTimeout(JURI.timers[id]); delete JURI.timers[id]; const d=Object.assign({},(JURI.use[id]&&JURI.rasc?.['ped:'+id]?.dados)||{},JURI.edit[id]||{});
  if(!CAP.code||!Object.keys(d).length) return; try{ await gasCall('rascunho',CAP.code,'ped:'+id,d); JURI.rasc=JURI.rasc||{}; JURI.rasc['ped:'+id]={at:nowTxt(),dados:d}; JURI.use[id]=true; }catch(e){} }
async function rascFlushAll(){ for(const id of Object.keys(JURI.timers)) await rascGravar(id); }
async function pedGravar(id){ V.msg=['warn','A gravar…']; render();
  try{ const r=JSON.parse(await gasCall('gravarPedido',CAP.code||'',id,pedCampos(id)));
    if(r.ok){ clearTimeout(JURI.timers[id]); delete JURI.timers[id]; delete JURI.edit[id]; delete JURI.use[id]; delete JURI.mine[id]; try{ await gasCall('rascunho',CAP.code,'ped:'+id,null); }catch(e){} if(JURI.rasc) delete JURI.rasc['ped:'+id];
      const i=JURI.full.pedidos.findIndex(x=>x.id===id); JURI.full.pedidos[i]=Object.assign(r.pedido,{podeDecidir:true}); JURI.q=null; V.msg=['ok','Pedido gravado.'+(r.aviso?' Aviso publicado no Quadro de avisos: «'+r.aviso+'».':'')+(r.aplicado?' Classificações alteradas: '+r.aplicado:'')]; if(r.aplicado||r.aviso) await recarregarEstado(); }
    else if(r.code==='ocupado'){ delete JURI.mine[id]; const p=JURI.full.pedidos.find(x=>x.id===id); if(p) p.bloq={user:'?',nome:r.nome,desde:r.desde}; V.msg=['err',`Não gravado: ${r.nome} está a editar este pedido desde ${r.desde}. O seu texto ficou no rascunho.`]; }
    else V.msg=['err',r.code==='denied'?'Sem permissão para tratar este pedido (audiências: PCP/MCP da etapa; revisões: comissão de regatas e clube organizador; ARVS em tudo).':r.code==='fechada'?'A etapa está confirmada: só a ARVS pode mudar a classificação com este pedido.':'Não foi possível gravar ('+r.code+').']; }
  catch(e){ V.msg=['err','Não foi possível gravar: '+String(e&&e.message||e)]; } render(); }
/* Troca o estado pelo do servidor. Se há alterações por gravar nesta página, junta-as em vez de as apagar (se a época mudou, valem os dados novos). */
const temPend=()=>{ if(DIRTY||Object.keys(PEND).length||nascPend().length) return true; try{ const b=JSON.parse(BASE_TXT||'{}'), m=meuEstado(); return ['entries','present'].some(k=>JSON.stringify(m[k]||{})!==JSON.stringify(b[k]||{})); }catch(e){ return false; } };
function trocarEstado(t){ const H=S.history, R=JSON.parse(t), rem=JSON.stringify(R); let N=R; readEntryInputs();
  if(CAP.code&&(MOD==='cru'?(R.seasonCru||R.season):R.season)===S.season&&temPend()){ N=merge3(JSON.parse(BASE_TXT||'{}'),meuEstado(),R); numLivres(N.races,R.races); ['cartazes','fotos'].forEach(k=>{ if(R[k]) N[k]=R[k]; else delete N[k]; }); N.rev=R.rev; if(R.history) N.history=R.history; }
  else { PEND={}; ANTES={}; }
  Object.keys(S).forEach(k=>delete S[k]); BASE_TXT=rem; Object.assign(S,N); if(H&&!N.history) S.history=H; OUTRA=partirMod(S); }
/* Espera pelas gravações em curso e, se outra começar enquanto os dados vêm, pede-os de novo (podiam já estar desatualizados). dentro = chamado pela própria gravação. */
async function recarregarEstado(dentro){ try{ let t='', n; do{ while(SAV&&!dentro) await new Promise(ok=>setTimeout(ok,120)); n=SAVN; t=await pedirAPI('publico',true); }while(!dentro&&n!==SAVN); trocarEstado(t); }catch(e){} }
/* ---------- Júri: bloqueio de edição, decisão em PDF, conflitos de interesse ---------- */
// Bloqueio: «Editar» pede o pedido ao servidor (10 min, renovado enquanto a página está aberta); os outros juízes veem quem está a editar.
async function pedBloq(id,acao){ try{ const r=JSON.parse(await gasCall('bloqueioPed',CAP.code||'',id,acao));
    const p=JURI.full&&JURI.full.pedidos.find(x=>x.id===id);
    if(r.ok){ if(acao==='largar') delete JURI.mine[id]; else { JURI.mine[id]=true; if(p) p.bloq=null; } }
    else if(r.code==='fn'){ if(acao!=='largar') JURI.mine[id]=true; else delete JURI.mine[id]; }   // servidor ainda sem bloqueio: deixa editar
    else if(r.code==='ocupado'){ delete JURI.mine[id]; if(p) p.bloq={user:'?',nome:r.nome,desde:r.desde}; V.msg=['warn',`${r.nome} está a editar este pedido desde ${r.desde}.`]; }
    else V.msg=['err','Não foi possível reservar o pedido ('+r.code+').']; }
  catch(e){ V.msg=['err','Não foi possível reservar o pedido: '+String(e&&e.message||e)]; } render(); }
setInterval(()=>{ if(!CAP.code) return; Object.keys(JURI.mine).forEach(id=>{ gasCall('bloqueioPed',CAP.code,id,'pegar').catch(()=>{}); }); }, 240000);

// Conflitos de interesse declarados pelos juízes que tocam nas partes deste pedido (vela).
function conflitosPed(p){ const C=((JURI.full&&JURI.full.conf)||{})[p.stage]||{}, velas=[p.de&&p.de.sail,...(p.contra||[]).map(x=>x.sail)].filter(Boolean).map(String);
  return Object.values(C).filter(d=>!d.nenhum).map(d=>{ const v=(d.velas||[]).filter(x=>velas.includes(String(x)));
    return v.length?`${d.nome} (${d.cargo}) — ${v.map(x=>'vela '+x).join(', ')}`:''; }).filter(Boolean); }
function cardConflitos(st){ const C=((JURI.full&&JURI.full.conf)||{})[st.id]||{}, eu=C[CAP.user], pode=isAdmin()||isJuizDe(st), L=Object.entries(C);
  if(!(pode||orgDe(st))) return '';
  if(!JURI.cf||JURI.cf.stage!==st.id) JURI.cf={stage:st.id,nenhum:eu?!!eu.nenhum:false,velas:eu?(eu.velas||[]).join(', '):'',texto:eu?eu.texto||'':''};
  const f=JURI.cf, linha=d=>d.nenhum?'Sem conflitos de interesse':[(d.velas||[]).length?'velas '+d.velas.join(', '):'',d.texto].filter(Boolean).map(esc).join(' · ');
  return `<div class="card"><h2>Conflitos de interesse · ${esc(st.name)}</h2>
   <p class="note">Cada membro da Comissão de Regatas e da Comissão de Protestos declara se tem ligação a algum atleta (familiar, treinador…). Os pedidos que tocam nessas velas ficam assinalados. Não é público.</p>
   ${L.length?`<div class="scroll"><table><thead><tr><th>Nome</th><th>Cargo</th><th>Declaração</th><th>Data</th></tr></thead><tbody>${L.map(([u,d])=>`<tr><td>${esc(d.nome)}</td><td>${esc(d.cargo)}</td><td>${linha(d)}</td><td>${esc(d.at)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">Ainda ninguém declarou.</p>'}
   ${pode?`<details ${eu?'':'open'} style="margin-top:8px"><summary>${eu?'Alterar a minha declaração':'Fazer a minha declaração'}</summary>
    <label class="fld" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-cf="nenhum" ${f.nenhum?'checked':''} style="width:auto"> <span>Não tenho conflitos de interesse nesta etapa</span></label>
    ${f.nenhum?'':`<div class="grid2"><label class="fld"><span>Velas (atletas) com que tenho ligação</span><input data-cf="velas" value="${esc(f.velas)}" maxlength="120" placeholder="ex.: 2805, 2731"></label>
    <label class="fld"><span>Explicação (opcional)</span><input data-cf="texto" value="${esc(f.texto)}" maxlength="300" placeholder="ex.: pai da vela 2805"></label></div>`}
    <div class="row"><button class="pri sm" data-act="cfgravar" data-stage="${st.id}">Gravar declaração</button>${eu?`<button class="sm ghost" data-act="cfapagar" data-stage="${st.id}">Apagar a minha declaração</button>`:''}</div></details>`:''}</div>`; }
async function cfGravar(stId,apagar){ const f=JURI.cf||{}, d=apagar?{apagar:true}:{nenhum:!!f.nenhum,velas:f.nenhum?'':f.velas,texto:f.nenhum?'':f.texto};
  try{ const r=JSON.parse(await gasCall('gravarConflito',CAP.code||'',stId,d));
    if(r.ok){ JURI.full.conf=JURI.full.conf||{}; JURI.full.conf[stId]=r.conf; JURI.cf=null; V.msg=['ok',apagar?'Declaração apagada.':'Declaração de conflitos gravada.']; }
    else V.msg=['err',r.code==='campos'?'Marque «Não tenho conflitos» ou indique velas ou explicação.':r.code==='denied'?'Só as comissões desta etapa (e a ARVS) fazem esta declaração.':r.code==='fn'?'O servidor ainda não tem esta função (falta a nova implementação do Apps Script).':'Não foi possível gravar ('+r.code+').']; }
  catch(e){ V.msg=['err','Não foi possível gravar: '+String(e&&e.message||e)]; } render(); }
document.addEventListener('change', ev=>{ const t=ev.target; if(!t.dataset) return;
  if(t.dataset.cf==='nenhum'){ JURI.cf.nenhum=t.checked; render(); } });

// Decisão completa, pela ordem do modelo
const decTxtHtml=d=>[['Pormenores',d.modelo?d.pormenores:''],['Questões processuais',d.processuais,1],['Factos apurados',d.factos,1],[d.modelo?'Conclusão':'Conclusões e regras aplicáveis',d.conclusoes,1],['Regra(s) aplicável(eis)',d.regras],['Decisão',d.texto,1],['Comissão de Protestos',d.juri],['Assinatura',d.modelo?[d.assina,d.cargo].filter(Boolean).join(', '):'']].filter(x=>x[1]).map(([t,x,l])=>{ const I=l?decItens(x):[]; return `<p style="margin:6px 0 2px"><b>${t}</b></p>${I.length>1?`<ol style="margin:0 0 6px;padding-left:22px">${I.map(y=>`<li>${esc(y)}</li>`).join('')}</ol>`:`<p style="white-space:pre-wrap;margin:0 0 6px">${esc(x)}</p>`}`; }).join('');
/* ---------- Decisão do caso em PDF ----------
   Mesma disposição da «Case Decision» do Mundial da Juventude de 2026, em português, com os logótipos da ARVS e do clube organizador.
   As pessoas em prova identificam-se só pelo número de vela. Feito no navegador, a partir da decisão gravada: uma correção muda logo o PDF. */
const DEC_CARGO='Presidente da Comissão de Protestos';
const DEC_MES=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'], DEC_DIA=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];
const decData=iso=>{ const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(iso||'')); return m?`${+m[3]} ${DEC_MES[m[2]-1]} ${m[1]}`:''; };
const decItens=t=>String(t||'').split(/\n+/).map(x=>x.replace(/^\s*\d+\s*[.)]\s+/,'').trim()).filter(Boolean);
/* As letras do PDF só têm os caracteres do português e da Europa ocidental */
const decLimpa=t=>String(t==null?'':t).replace(/[\u00a0\u2000-\u200a\u202f\t]/g,' ').replace(/[\u200b-\u200f\ufeff\ufe0f]/g,'').replace(/[\u2010-\u2012\u2212]/g,'-').replace(/\u2192/g,'->').replace(/\u2264/g,'<=').replace(/\u2265/g,'>=').replace(/[^\n\x20-\x7e\u00a1-\u00ff\u20ac\u2013\u2014\u2018-\u201a\u201c-\u201e\u2020-\u2022\u2026\u0152\u0153\u0160\u0161\u0178\u017d\u017e]/g,'');
function decPdf(doc,o0,arvs,clube){
  const o={}; Object.keys(o0).forEach(k=>o[k]=typeof o0[k]==='string'?decLimpa(o0[k]):o0[k]);
  const X0=7.7,X1=202.3,XM=120,FIM=274,CIMA=56; let y=61, y0=61, fim=-1;
  const T=(t,x,yy,s,b,al)=>{ doc.setFont('helvetica',b?'bold':'normal'); doc.setFontSize(s); doc.text(String(t),x,yy,al?{align:al}:undefined); };
  const L=(a,b,c,d,w)=>{ doc.setLineWidth(w||.3); doc.line(a,b,c,d); };
  const lados=()=>{ if(y>y0){ L(X0,y0,X0,y); L(X1,y0,X1,y); } };
  const nova=()=>{ const sec=y===fim; if(!sec) y=FIM; lados(); doc.addPage(); y=y0=CIMA; if(sec) L(X0,y,X1,y,.4); };
  const cabe=h=>{ if(y+h>FIM) nova(); };
  const linhas=(t,w,s,b)=>{ doc.setFont('helvetica',b?'bold':'normal'); doc.setFontSize(s); return doc.splitTextToSize(String(t),w); };
  const risca=()=>{ L(X0,y,X1,y,.4); fim=y; };
  T('CASO N.º '+o.n+(o.tipo?' · '+o.tipo:''),105,59.4,9,1,'center');
  risca();
  const par=(a,b,c,d)=>{ T(a,X0+1,y+4,9,1); const l1=doc.getTextWidth(a), A=linhas(b||'-',XM-X0-l1-4,9); T(c,XM+1,y+4,9,1); const r1=doc.getTextWidth(c), B=linhas(d||'-',X1-XM-r1-4,9), h=Math.max(A.length,B.length)*3.9+2.5;
    A.forEach((t,i)=>T(t,X0+2+l1,y+4+i*3.9,9)); B.forEach((t,i)=>T(t,XM+2+r1,y+4+i*3.9,9)); L(XM,y,XM,y+h); y+=h; risca(); };
  par('Classe:',o.classe,'Regata:',o.regata); par(o.prot?'Parte que protesta:':'Parte que pede:',o.parte,o.prot?'Protestado:':'Parte visada:',o.visada);
  if(o.pormenores!=null){ const t=o.prot?'Pormenores do protesto:':'Pormenores do pedido:'; T(t,X0+1,y+4,9,1); const w=doc.getTextWidth(t)+2, W=X1-X0-3; let prim=true; y+=4;
    const P=o.pormenores.split(/\n+/).filter(x=>x.trim());
    P.forEach((par,k)=>{ if(k) y+=3.6; let lin=''; const sai=()=>{ if(y>FIM-1.5){ y-=.01; nova(); y+=4; } T(lin,prim?X0+1+w:X0+1,y,9); prim=false; y+=3.9; lin=''; };
      par.trim().split(/\s+/).forEach(p=>{ linhas(p,W-w,9).forEach(q=>{ doc.setFont('helvetica','normal'); doc.setFontSize(9); const j=lin?lin+' '+q:q; if(lin&&doc.getTextWidth(j)>(prim?W-w:W)){ sai(); lin=q; } else lin=j; }); }); if(lin) sai(); });
    if(!P.length) y+=3.9; y-=1.6; risca(); }
  const lista=(tit,txt)=>{ const I=decItens(txt); cabe(20); T(tit,X0+1,y+4,9,1); y+=I.length?14:7;
    I.forEach((x,i)=>{ const P=linhas(x,X1-X0-17,9.5), h=P.length*4.9; if(h<150) cabe(h); if(y===CIMA) y+=4.5; T((i+1)+'.',X0+11.5,y,9.5,0,'right'); P.forEach(t=>{ if(y>FIM-1.5){ nova(); y+=4.5; } T(t,X0+14.3,y,9.5); y+=4.9; }); }); y-=.9; risca(); };
  if(o.processuais!=null) lista('Questões processuais:',o.processuais);
  lista('Factos apurados:',o.factos);
  const bloco=(tit,txt,s,fecha)=>{ const I=decItens(txt), P=I.flatMap((x,i)=>linhas((I.length>1?(i+1)+'. ':'')+x,X1-X0-8,s)); cabe(Math.min(9+P.length*4.7,60)); T(tit,X0+1,y+4,9,1); y+=9.3; P.forEach(t=>{ if(y>FIM-1.5){ nova(); y+=4.5; } T(t,X0+4,y,s); y+=4.7; }); if(fecha){ y-=.6; risca(); } };
  bloco(o.regras!=null?'Conclusão:':'Conclusão e regras aplicáveis:',o.conclusoes,10,1);
  if(o.regras!=null) bloco('Regra(s) aplicável(eis):',o.regras,9,1);
  cabe(58); bloco('Decisão:',o.decisao,10.5); bloco('Comissão de Protestos:',o.juri,9); y+=4; risca();
  cabe(24.5); T('Assinatura:',X0+1,y+8.5,9,1); L(X0+20,y+8.8,X0+92,y+8.8,.25); T(o.emitida?`Decisão emitida: ${decData(o.emitida)}    Hora: ${o.emitida.slice(11,16)}`:'Decisão emitida: ____________    Hora: ______',X0+97,y+8.5,9);
  if(o.corrigida) T(`Corrigida: ${decData(o.corrigida)}    Hora: ${o.corrigida.slice(11,16)}`,X0+97,y+13.5,9);
  { const cg=o.cargo||DEC_CARGO, pr=o.assina?o.assina+',  ':''; let s=7; doc.setFont('helvetica','normal'); for(;s>5;s-=.5){ doc.setFontSize(s); if(doc.getTextWidth(pr+cg)<=74) break; }
    T(pr,X0+20,y+13,s); const px=X0+20+doc.getTextWidth(pr); T(cg,px,y+13,s); L(px,y+13.6,px+doc.getTextWidth(cg),y+13.6,.15); }
  y+=24.5; risca(); lados();
  if(y>263) doc.addPage();
  L(X0,266,X1,266); L(X0,274,X1,274); L(X0,266,X0,274); L(X1,266,X1,274); T('Legenda:',X0+1,269.2,7,1); T('N.º',X0+1,272.8,7,1); T('Número',X0+10,272.8,7);
  const n=doc.getNumberOfPages(), img=(g,x,yy,W,H,al)=>{ if(!g) return; const k=Math.min(W/g.w,H/g.h), w=g.w*k, h=g.h*k; try{ doc.addImage(g.url,'PNG',al==='r'?x-w:x,yy+(H-h)/2,w,h,undefined,'FAST'); }catch(e){} };
  for(let i=1;i<=n;i++){ doc.setPage(i); img(arvs,X0,7.5,34,25); img(clube,X1,7.5,34,25,'r');
    let yt=11; [o.camp,o.etapa].forEach(t=>linhas(t,118,9.5,1).slice(0,2).forEach(x=>{ T(x,105,yt,9.5,1,'center'); yt+=5; })); if(o.marca) T(o.marca,105,yt+3,9,1,'center');
    L(X0,34.7,X1,34.7,.25); T('Decisão do Caso',105,40.3,11.5,1,'center'); T('Em '+o.em,105,50,9,0,'center');
    L(X0,277.3,X1,277.3,.25); T('Caso n.º '+o.n,X0,279.6,6); T('Relatório criado em '+o.em,105,279.6,6,0,'center'); T(`Página ${i}/${n}`,X1,279.6,6,0,'right'); img(arvs,clube?102:112,281.3,20,10,'r'); if(clube){ L(105,282,105,291,.15); img(clube,108,281.3,20,10); } }
  return doc; }
const decEst=e=>e==='decidido'||e==='invalido';
async function pedPdf(o){ const st=juriStage(o.stage), c=cls(o.cls), d=new Date(), dd=n=>String(n).padStart(2,'0');
  const op=Object.assign({},o,{camp:st.prova?st.name:`${NOME_CAMP} ${S.season||''}`, etapa:[st.prova?'':st.name,st.club?clubName(st.club):''].filter(Boolean).join(' · '),
    em:`${DEC_DIA[d.getDay()]} ${dd(d.getDate())} ${DEC_MES[d.getMonth()]} ${d.getFullYear()} às ${dd(d.getHours())}:${dd(d.getMinutes())}`, classe:c?.name||o.cls, regata:o.race, prot:o.tipo==='protesto', tipo:o.tipo==='protesto'?'':PED_TIPO[o.tipo]||''});
  try{ const JP=await pdfLib(), [arvs,clube]=await Promise.all([irLogoPng('https://campeonatoalgarve.github.io/velaligeira/logo-arvs.png'),irLogoPng(st.club&&Object.assign({},LOGO_BASE,S.logos||{})[st.club])]);
    const doc=decPdf(new JP({unit:'mm',format:'a4'}),op,arvs,clube); doc.setProperties({title:`Decisão do caso n.º ${o.n} · ${st.name||''}`});
    doc.save(`Decisao caso ${o.n} ${String(st.name||'').normalize('NFD').replace(/[^\w -]/g,'').trim()}${o.marca?' rascunho':''}.pdf`); }
  catch(e){ V.msg=['err','Não foi possível criar o PDF. Verifique a ligação à internet e tente de novo.']; render(); } }
const decVela=v=>v?'Vela '+v:'';
/* PDF da Comissão: com o que está escrito no ecrã. Sem publicar, ou com alterações por gravar, sai marcado «RASCUNHO». */
function pedPdfGest(id){ const p=JURI.full.pedidos.find(x=>x.id===id); if(!p) return; const g=k=>pedVal(p,k), d=p.dec||{}, aberto=(JURI.painel||{})[id]==='dec', novo=aberto||!!d.modelo, a=aberto&&pqModo(p)?pqAuto(p):{curta:g('dec.curta'),velas:g('dec.velas'),regatas:g('dec.regatas')};
  const pub=decEst(p.estado)&&!Object.keys(JURI.edit[id]||{}).length&&!JURI.use[id];
  pedPdf({stage:p.stage,n:p.n,tipo:p.tipo,cls:p.cls,race:p.race,parte:p.por?PED_POR[p.por]||p.de.name:decVela(p.de.sail),visada:[...(p.contra||[]).map(x=>decVela(x.sail)),...(p.contraCom?[PED_DEST[p.contraCom]]:[])].join(', '),
    pormenores:novo?pqPorm(p):null,processuais:novo?g('dec.processuais'):null,factos:g('dec.factos'),conclusoes:g('dec.conclusoes'),regras:novo?g('dec.regras'):null,
    decisao:g('dec.texto')||(aberto&&pqFrase(p,pqModo(p)))||[a.curta,a.velas,a.regatas].filter(Boolean).join(' · '),juri:aberto?pqJuriTxt(p):g('dec.juri'),assina:aberto?pqAssina(p):g('dec.assina'),cargo:g('dec.cargo'),emitida:pub?d.emitida||'':'',corrigida:pub?d.corrigida||'':'',marca:pub?'':'RASCUNHO, não publicado'}); }
async function quadroPronto(){ for(let i=0;i<120&&(JURI.busy||!JURI.q);i++){ if(!JURI.busy&&!JURI.q) loadQuadro(); await new Promise(r=>setTimeout(r,500)); } return JURI.q; }
async function pedPdfPub(id){ let q=JURI.q; if(!q||q.err||!(q.pedidos||[]).some(x=>x.id===id&&x.decTxt)){ V.msg=null; if(!JURI.busy) JURI.q=null; q=await quadroPronto(); }
  const p=(q&&q.pedidos||[]).find(x=>x.id===id); if(!p||!p.decTxt){ V.msg=['err',q&&!q.err?'Esta decisão já não está publicada.':'Não foi possível ler a decisão. Tente de novo dentro de momentos.']; render(); return; }
  const d=p.decTxt, m=!!d.modelo; return pedPdf({stage:p.stage,n:p.n,tipo:p.tipo,cls:p.cls,race:p.race,parte:p.por?PED_POR[p.por]:decVela(p.de),visada:[...(p.contra||[]).map(decVela),...(p.contraCom?[PED_DEST[p.contraCom]]:[])].join(', '),
    pormenores:m?d.pormenores||'':null,processuais:m?d.processuais||'':null,factos:d.factos,conclusoes:d.conclusoes,regras:m?d.regras||'':null,decisao:d.texto||p.dec,juri:d.juri,assina:d.assina,cargo:d.cargo,emitida:d.emitida||'',corrigida:d.corrigida||''}); }
/* Página aberta pela ligação do e-mail ou do aviso (#decisao-<etapa>-<pedido>) */
function cardDecisao(st){ if(!V.decId) return ''; const cab=t=>`<div class="card" style="border-left:4px solid #0b5c8a"><h2>${t}</h2>`, fecha='<button class="ghost sm" data-act="decfechar">Fechar</button>';
  if(!JURI.q){ loadQuadro(); return cab('Decisão da Comissão de Protestos')+'<p class="mute">A carregar…</p></div>'; }
  const p=(JURI.q.pedidos||[]).find(x=>x.id===V.decId&&x.stage===st.id);
  if(!p||!p.decTxt) return cab('Decisão da Comissão de Protestos')+(JURI.q.err?'<div class="msg warn">Não foi possível carregar a decisão. <button class="sm" data-act="quadroreload">Tentar de novo</button></div>':'<p>Esta decisão já não está publicada.</p>')+fecha+'</div>';
  return cab(`Decisão do caso n.º ${p.n}`)+`<p class="note">${esc(PED_TIPO[p.tipo]||p.tipo)} · ${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''} · <b>${esc(p.dec||'')}</b></p><div class="row" style="margin:8px 0 12px"><button class="pri" data-act="pedpdfpub" data-id="${p.id}">Descarregar a decisão em PDF</button>${fecha}</div>${decTxtHtml(p.decTxt)}</div>`; }


/* ---------- Penalizações na água (Apêndice P) ----------
   Os juízes da etapa registam cada penalização dada na água; a página conta sozinha 1.ª, 2.ª, 3.ª… por vela na etapa. */
const otwKey=x=>(x.dia||'')+' '+(x.hora||'99:99')+' '+(x.at||'');
function otwOrd(list,x){ const v=normSail(x.sail); return list.filter(y=>y.stage===x.stage&&normSail(y.sail)===v&&otwKey(y)<=otwKey(x)).length; }
const ordTxt=n=>n+'.ª';
/* Cumpriu / não cumpriu → código sugerido (a comissão pode mudar) */
const OTW_CUMP={'':'Por confirmar',sim:'Cumpriu',nao:'Não cumpriu'}, OTW_COD={'':'Sem alteração',RET:'RET · retirou-se',DSQ:'DSQ · desclassificado',DNE:'DNE · não descartável'};
const otwSugere=(n,c)=>!c?'':c==='sim'?(n>=2?'RET':''):(n>=2?'DNE':'DSQ');
const otwOpts=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}" ${(v||'')===k?'selected':''}>${t}</option>`).join('');
/* Já está na classificação? (a regata pode ainda não ter sido inserida) */
function otwFeito(x){ const n=+(String(x.race).match(/\d+/)||[])[0], v=normSail(x.sail);
  return S.races.some(r=>r.stage===x.stage&&+r.n===n&&(r.results||[]).some(l=>l.code===x.code&&(S.entries[r.cls]||[]).some(e=>e.id===l.e&&normSail(e.sail)===v))); }
const otwEstadoTxt=x=>x.code?(otwFeito(x)?'<div class="note">nas classificações</div>':'<div class="note">pendente: aplica-se quando a regata for inserida</div>'):'';
function otwNOrd(f){ const L=((JURI.full&&JURI.full.otw)||[]), v=normSail(f.sail||''); return v?L.filter(y=>y.stage===V.stage&&normSail(y.sail)===v).length+1:1; }
function otwTabela(list,todos,comApagar){ const L=list.slice().sort((a,b)=>otwKey(b).localeCompare(otwKey(a)));
  return `<div class="scroll"><table><thead><tr><th>Dia</th><th>Hora</th><th>Classe · regata</th><th>Vela</th><th>Regra</th><th>Penalização</th><th>Cumpriu</th><th>Classificação</th>${comApagar?'<th></th>':''}</tr></thead><tbody>${L.map(x=>{ const n=otwOrd(todos,x);
    return `<tr><td>${esc(fmtDia(x.dia))}</td><td>${esc(x.hora||'')}</td><td>${esc(cls(x.cls)?.name||x.cls||'')}${x.race?' · '+esc(x.race):''}</td><td><b>${esc(x.sail)}</b></td><td>${esc(x.regra||'42')}</td><td><b${n>=2?' style="color:#b91c1c"':''}>${ordTxt(n)}</b>${x.obs?`<div class="note">${esc(x.obs)}</div>`:''}</td>${comApagar
      ?`<td><select data-otwr="${esc(x.id)}" data-k="cumpriu" aria-label="Cumpriu">${otwOpts(OTW_CUMP,x.cumpriu)}</select></td><td><select data-otwr="${esc(x.id)}" data-k="code" aria-label="Código na classificação">${otwOpts(OTW_COD,x.code)}</select>${otwEstadoTxt(x)}</td>`
      :`<td>${x.cumpriu?OTW_CUMP[x.cumpriu]:'—'}</td><td>${x.code?esc(x.code):'—'}${otwEstadoTxt(x)}</td>`}${comApagar?`<td><button class="sm ghost" data-act="otwdel" data-id="${esc(x.id)}">Apagar</button></td>`:''}</tr>`; }).join('')}</tbody></table></div>`; }
function otwPublico(st){ const todos=(JURI.q&&JURI.q.otw)||[], L=todos.filter(x=>x.stage===st.id); if(!L.length) return '';
  return `<h3 style="margin-top:14px">Penalizações na água (Apêndice P)</h3><p class="note">Penalizações dadas pelos juízes na água. A coluna «Penalização» conta, por vela, as penalizações nesta etapa.</p>${otwTabela(L,todos,false)}`; }
function cardOTW(st){ if(!(isAdmin()||ehCP(st))) return ''; const todos=(JURI.full&&JURI.full.otw)||[], L=todos.filter(x=>x.stage===st.id), f=JURI.otwf||{}, v=k=>esc(f[k]||'');
  const hoje=L.filter(x=>x.dia===hojeISO());
  return `<div class="card"><h2>Penalizações na água (Apêndice P) · ${esc(st.name)}</h2><p class="note">Registe cada penalização dada na água. Fica logo no quadro público e no ecrã da TV, com a contagem por vela (1.ª, 2.ª, 3.ª…) nesta etapa.</p>
   <div class="grid2"><label class="fld"><span>Dia</span><input type="date" data-otw="dia" value="${esc(f.dia||hojeISO())}"></label>
    <label class="fld"><span>Classe *</span><select data-otw="cls"><option value="">—</option>${classesDe(st).map(c=>`<option value="${c.id}" ${f.cls===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="fld"><span>Regata * (ex.: R3)</span><input data-otw="race" value="${v('race')}" maxlength="20"></label>
    <label class="fld"><span>Vela *</span><input data-otw="sail" value="${v('sail')}" maxlength="12" inputmode="numeric"></label>
    <label class="fld"><span>Hora</span><input type="time" data-otw="hora" value="${v('hora')}"></label>
    <label class="fld"><span>Regra</span><input data-otw="regra" value="${esc(f.regra||'42')}" maxlength="40"></label></div>
   <div class="grid2"><label class="fld"><span>Cumpriu a penalização?</span><select data-otw="cumpriu">${otwOpts(OTW_CUMP,f.cumpriu)}</select></label>
    <label class="fld"><span>Nas classificações</span><select data-otw="code">${otwOpts(OTW_COD,f.code!==undefined?f.code:otwSugere(otwNOrd(f),f.cumpriu))}</select></label></div>
   <p class="note">Sugestão: 1.ª não cumprida → DSQ. 2.ª ou seguinte: retirou-se → RET; não se retirou → DNE.</p>
   <label class="fld"><span>Observações (opcional)</span><input data-otw="obs" value="${v('obs')}" maxlength="200" placeholder="ex.: bombar; penalização não cumprida"></label>
   <div class="row"><button class="pri" data-act="otwadd">Registar penalização</button>${JURI.otwerr?`<span class="bad">${esc(JURI.otwerr)}</span>`:''}</div>
   ${L.length?`<h3 style="margin-top:14px">Registadas nesta etapa (${L.length}${hoje.length?', '+hoje.length+' hoje':''})</h3>${otwTabela(L,todos,true)}`:'<p class="mute" style="margin-top:10px">Ainda não há penalizações registadas nesta etapa.</p>'}</div>`; }
async function otwMudar(id,k,val){ const L=(JURI.full&&JURI.full.otw)||[], x=L.find(y=>y.id===id); if(!x) return;
  const f={id,cumpriu:x.cumpriu||'',code:x.code||''}; f[k]=val; if(k==='cumpriu') f.code=otwSugere(otwOrd(L,x),val);
  V.msg=['warn','A gravar…']; render();
  try{ const r=JSON.parse(await gasCall('gravarOTW',CAP.code||'',x.stage,f));
    if(r.ok){ JURI.full.otw=r.otw; JURI.q=null; if(r.aplicado) await recarregarEstado(); V.msg=['ok','Penalização gravada.'+(r.aplicado?' Classificações alteradas.':'')]; }
    else V.msg=['err','Não gravado ('+r.code+').']; }
  catch(e){ V.msg=['err','Não gravado: '+String(e&&e.message||e)]; } render(); }
document.addEventListener('change',ev=>{ const t=ev.target; if(t.dataset&&t.dataset.otwr) otwMudar(t.dataset.otwr,t.dataset.k,t.value); });
async function otwGravar(){ const f=Object.assign({dia:hojeISO(),regra:'42'},JURI.otwf||{}); JURI.otwerr=null;
  if(!f.cls||!String(f.race||'').trim()||!String(f.sail||'').trim()){ JURI.otwerr='Preencha classe, regata e vela.'; render(); return; }
  if(f.code===undefined) f.code=otwSugere(otwNOrd(f),f.cumpriu);
  try{ const r=JSON.parse(await gasCall('gravarOTW',CAP.code||'',V.stage,f));
    if(r.ok){ JURI.full.otw=r.otw; JURI.q=null; JURI.otwf={dia:f.dia,cls:f.cls,race:f.race,regra:f.regra}; V.msg=['ok',`Penalização registada: vela ${r.item.sail}, ${ordTxt(otwOrd(r.otw,r.item))} nesta etapa.`+(r.item.code?(r.aplicado?` ${r.item.code} aplicado nas classificações.`:` ${r.item.code} fica pendente até a regata ser inserida.`):'')]; if(r.aplicado) await recarregarEstado(); }
    else JURI.otwerr=r.code==='vela'?'Essa vela não está inscrita em nenhuma classe.':r.code==='denied'?'Só a Comissão de Protestos desta etapa (ou a ARVS) pode registar.':'Não gravado ('+r.code+').'; }
  catch(e){ JURI.otwerr='Não gravado: '+String(e&&e.message||e); } render(); }


/* ---------- Documentos oficiais da etapa (IR, aditamentos, AR) ----------
   PDF carregado na página; o servidor guarda-o no Drive do campeonato com ligação pública e regista-o em S.docs.
   Ficam afixados no topo do Quadro de avisos da etapa (e no separador Documentos). Publicam: clube organizador, juízes nomeados e ARVS. */
const DOC_OF=['Anúncio de Regata','Instruções de Regata','Aditamento','Outro'];
const podeDocEtapa=st=>!!CAP.code&&(isAdmin()||(V.role==='club'&&ehOrg(st,V.club))||isJuizDe(st));
function docsEtapa(st){ return (S.docs||[]).filter(d=>d.stage===st.id&&okUrl(d.url)&&(d.fileId||DOC_OF.includes(d.type)))
  .sort((a,b)=>DOC_OF.indexOf(a.type)-DOC_OF.indexOf(b.type)||(a.n||0)-(b.n||0)||String(a.at||'').localeCompare(String(b.at||''))); }
function quandoTxt(iso){ if(!iso) return ''; const d=new Date(iso); return isNaN(d)?'':d.toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); }
function cardDocsEtapa(st){ const L=docsEtapa(st), pode=podeDocEtapa(st), f=JURI.docf||{}, semIR=MOD!=='cru'&&!isAdmin()&&!isJuizDe(st), reservado=t=>semIR&&(t==='Instruções de Regata'||t==='Aditamento'), TIPOS=DOC_OF.filter(t=>!reservado(t));
  if(!L.length&&!pode) return '';
  const novo=d=>d.at&&(Date.now()-new Date(d.at).getTime())<864e5;
  const temIR=L.some(d=>d.type==='Instruções de Regata');
  return `<div class="docsof"><h3 style="margin:0 0 6px">📌 Documentos oficiais da etapa</h3>
   ${L.length?`<ul class="docs">${L.map(d=>`<li class="doc docln"><a href="${esc(d.url)}" target="_blank" rel="noopener"><span class="dt">${esc(d.type)}${d.n?' n.º '+d.n:''}</span><b>${esc(d.title)}</b><span class="note" style="margin:0">${d.at?'publicado '+esc(quandoTxt(d.at)):''}${d.v>1?' · versão '+d.v:''}</span>${novo(d)?'<span class="badge b-prov">novo</span>':''}<span class="go">Abrir PDF ↗</span></a>${docLgHtml(d)}
     ${podeWa(st.id)||(pode&&d.fileId)?`<div class="docbt">${pode&&d.fileId&&!reservado(d.type)?`<label class="btn sm ghost" style="cursor:pointer">Substituir PDF<input type="file" accept="application/pdf" data-docrep="${esc(d.id)}" style="display:none"></label><button class="sm ghost" data-act="docofdel" data-id="${esc(d.id)}">Apagar</button>`:''}${podeWa(st.id)?waLink(st.id,[d.type+(d.n?' n.º '+d.n:'')+': '+d.title,'Documento: '+d.url,...docLg(d).map(([n,u])=>n+': '+u)],'quadro','WhatsApp'):''}</div>`:''}</li>`).join('')}</ul>`:'<p class="mute" style="margin:0">Ainda não foram publicadas as Instruções de Regata.</p>'}
   ${pode?`<details style="margin-top:8px"${JURI.docbusy?' open':''}><summary>Publicar documento (PDF)</summary>
     <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><select data-docf="type">${TIPOS.map(t=>`<option ${((f.type||(temIR?'Aditamento':'Instruções de Regata'))===t)?'selected':''}>${t}</option>`).join('')}</select>
      <input data-docf="title" value="${esc(f.title||'')}" placeholder="Título (opcional)" style="min-width:14em">
      <label class="btn pri" style="cursor:pointer">${JURI.docbusy?'A carregar…':'Escolher PDF e publicar'}<input type="file" accept="application/pdf" data-docnew="1" style="display:none" ${JURI.docbusy?'disabled':''}></label></div>
     <p class="note">Até 15 MB. Fica público logo que é carregado, com a data e a hora. Os aditamentos são numerados sozinhos. ${semIR?'As Instruções de Regata e os aditamentos preparam-se no separador «Instruções de Regata» e são aprovados pela ARVS ou pelo PCR.':temIR?'Para corrigir as IR use «Substituir PDF».':''}</p></details>`:''}</div>`; }
async function docOfEnviar(st,file,meta){
  if(!file) return; if(!/pdf$/i.test(file.type)&&!/\.pdf$/i.test(file.name)){ V.msg=['err','Escolha um ficheiro PDF.']; render(); return; }
  if(file.size>15*1048576){ V.msg=['err','O PDF tem mais de 15 MB.']; render(); return; }
  JURI.docbusy=true; V.msg=['warn','A carregar '+file.name+'…']; render();
  try{ const b64=u8b64(new Uint8Array(await file.arrayBuffer()));
    const r=JSON.parse(await gasCall('publicarDocEtapa',CAP.code||'',st.id,meta,b64));
    if(r.ok){ JURI.docf={}; await recarregarEstado(); V.msg=['ok',`Publicado: ${r.doc.type}${r.doc.n?' n.º '+r.doc.n:''} · ${r.doc.title}.`]; }
    else V.msg=['err',r.code==='denied'?'Só o clube organizador, os juízes nomeados para esta etapa e a ARVS podem publicar.':r.code==='aprovacao'?'As Instruções de Regata e os aditamentos publicam-se no separador «Instruções de Regata», com aprovação da ARVS ou do PCR.':'Não publicado ('+r.code+').']; }
  catch(e){ V.msg=['err','Não publicado: '+String(e&&e.message||e)]; }
  JURI.docbusy=false; render(); }

/* ---------- Fotos de cada prova ----------
   S.fotos[etapa]={url,at,by}: link do álbum. Só muda por gravarFotos (ARVS e clube organizador). Botão no topo da etapa, no cartão da página inicial e, fechada a época, no Histórico. */
const FOTOS={busy:false,ok:'',err:'',txt:null,st:''};
const fotosDe=st=>{ const f=st&&(S.fotos||{})[st.id]; return f&&okUrl(f.url)?f:null; };
const fotosLk=(url,nome,cl,txt)=>okUrl(url)?`<a class="${cl}" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Fotos de ${esc(nome)} (abre noutra página)">📷 ${txt} ↗</a>`:'';
const fotosBt=(st,cl,txt)=>{ const f=fotosDe(st); return f?fotosLk(f.url,st.name,cl,txt):''; };
function cardFotos(st){ if(!podeCartaz(st)) return ''; if(FOTOS.st!==st.id) Object.assign(FOTOS,{ok:'',err:'',txt:null,st:st.id}); const f=fotosDe(st);
  return `<div class="card fotosed"><h2>Fotos da prova · ${esc(st.name)}</h2><p class="note" style="margin-top:0">Cole o link do álbum (Google Fotos, Facebook, Flickr…). Aparece como botão «Fotos da prova» no topo da página da etapa e no cartão da página inicial. Confirme antes que o álbum está partilhado com qualquer pessoa que tenha o link.</p>
   <div class="row" style="gap:8px;flex-wrap:wrap"><input id="fotosUrl" type="url" inputmode="url" aria-label="Link do álbum de fotos" value="${esc(FOTOS.txt!=null?FOTOS.txt:f?f.url:'')}" placeholder="https://…" style="flex:1 1 18em;min-width:0"><button class="pri" data-act="fotosgr" ${FOTOS.busy?'disabled':''}>${FOTOS.busy?'A gravar…':'Gravar link'}</button>${f?`<button class="ghost" data-act="fotosdel" ${FOTOS.busy?'disabled':''}>Retirar</button>`:''}</div>
   ${f?`<p class="note">Gravado ${esc(quandoTxt(f.at))}${f.by?' por '+esc(f.by):''}. ${fotosLk(f.url,st.name,'pdflink','Experimentar o link')}</p>`:''}
   ${FOTOS.err?`<div class="msg err">${esc(FOTOS.err)}</div>`:FOTOS.ok?`<div class="msg ok">${esc(FOTOS.ok)}</div>`:''}</div>`; }
const FOTOS_ERR={denied:'só a ARVS e o clube organizador podem mudar este link.',fn:'o servidor ainda não tem esta função: falta fazer «Implementar» no Apps Script.',link:'o link tem de começar por https:// e não pode ter espaços.',etapa:'esta etapa já não existe.'};
async function fotosGravar(st,url){ if(!st||FOTOS.busy) return; url=url.trim(); FOTOS.ok=FOTOS.err=''; FOTOS.txt=url||null;
  if(url&&!/^[a-z]+:/i.test(url)&&/^[^\s\/]+\.[^\s]+$/.test(url)) FOTOS.txt=url='https://'+url; url=url.replace(/^http:/i,'https:');
  FOTOS.busy=true; render();
  try{ const r=JSON.parse(await gasCall('gravarFotos',CAP.code||'',st.id,url)); if(r.ok){ await recarregarEstado(); FOTOS.txt=null; FOTOS.ok=url?'Link gravado. O botão já aparece na etapa.':'Link retirado.'; } else FOTOS.err='Não gravado: '+(FOTOS_ERR[r.code]||r.code); }
  catch(e){ FOTOS.err='Não gravado: '+String(e&&e.message||e); } FOTOS.busy=false; render(); }

/* ---------- Cartaz de cada prova ----------
   Imagem ou PDF escolhido na página: reduz-se aqui (1600 píxeis e uma miniatura); a grande fica no Drive e a miniatura vem com os dados. Publicam: ARVS e clube organizador. */
const CARTAZ={busy:false,ok:'',err:''};
const cartazDe=st=>st&&(S.cartazes||{})[st.id];
const podeCartaz=st=>!!CAP.code&&(isAdmin()||(V.role==='club'&&ehOrg(st,V.club)));
const cartazBt=(st,cl)=>{ const c=cartazDe(st); return c&&/^data:image\/jpeg;base64,/.test(c.mini||'')?`<button type="button" class="cartaz${cl||''}" data-act="cartazver" data-id="${esc(st.id)}" aria-label="Ver o cartaz de ${esc(st.name)} em grande"><img src="${esc(c.mini)}" alt=""></button>`:''; };
function cartazAbrir(st){ const c=cartazDe(st); if(!c||document.getElementById('cartazCx')) return; const id=encodeURIComponent(c.id), foco=document.activeElement, cx=document.createElement('div');
  cx.id='cartazCx'; cx.className='cartazcx'; cx.setAttribute('role','dialog'); cx.setAttribute('aria-modal','true'); cx.setAttribute('aria-label','Cartaz de '+st.name);
  cx.innerHTML=`<div class="cb"><a class="btn" href="https://drive.google.com/uc?export=download&id=${id}" target="_blank" rel="noopener">Descarregar</a><button type="button" class="pri">Fechar ✕</button></div><img alt="Cartaz de ${esc(st.name)}" src="${esc(c.mini)}">`;
  let fechado=false; const im=cx.querySelector('img'), fecha=()=>{ if(fechado) return; fechado=true; window.removeEventListener('popstate',fecha); document.removeEventListener('keydown',tecla,true); document.body.style.overflow=''; cx.remove(); const b=foco&&foco.isConnected?foco:document.querySelector(`[data-act="cartazver"][data-id="${st.id}"]`); if(b) b.focus({preventScroll:true}); };
  /* «Voltar» do telemóvel fecha o cartaz em vez de sair da página */
  const sai=()=>{ if(!fechado&&history.state&&history.state.cartaz) history.back(); setTimeout(fecha,0); };
  const tecla=ev=>{ if(ev.key==='Escape'){ ev.preventDefault(); ev.stopPropagation(); sai(); } else if(ev.key==='Tab'){ const F=[...cx.querySelectorAll('a,button')]; ev.preventDefault(); F[(F.indexOf(document.activeElement)+(ev.shiftKey?F.length-1:1))%F.length].focus(); } };
  cx.addEventListener('click',ev=>{ if(!ev.target.closest('a,img')) sai(); }); document.addEventListener('keydown',tecla,true); window.addEventListener('popstate',fecha);
  document.body.append(cx); document.body.style.overflow='hidden'; history.pushState({cartaz:1},''); cx.querySelector('button').focus({preventScroll:true});
  /* mostra já a miniatura e troca pela grande quando chegar; se o 1.º endereço do Drive falhar, tenta o 2.º */
  const U=[`https://lh3.googleusercontent.com/d/${id}=w1600`,`https://drive.google.com/thumbnail?id=${id}&sz=w1600`], tenta=i=>{ if(i>=U.length||fechado) return; const g=new Image(); g.onload=()=>{ im.src=g.src; im.dataset.grande='1'; }; g.onerror=()=>tenta(i+1); g.src=U[i]; }; tenta(0); }
function cardCartaz(st){ if(!podeCartaz(st)) return ''; const c=cartazDe(st);
  return `<div class="card cartazed"><h2>Cartaz da prova · ${esc(st.name)}</h2><div class="cartazln">${cartazBt(st,' fl')}<div><p class="note" style="margin-top:0">${c?`Publicado ${esc(quandoTxt(c.at))}${c.by?' por '+esc(c.by):''}. `:''}Aparece na página inicial, no cartão desta prova, e no topo da página da etapa. Quem carregar nele vê-o em grande. Imagem (JPG ou PNG) ou PDF, até 20 MB; do PDF usa-se a 1.ª página.</p>
   <div class="row"><label class="btn pri" style="cursor:pointer">${CARTAZ.busy?'A publicar…':c?'Trocar o cartaz':'Escolher o cartaz e publicar'}<input type="file" accept="image/*,application/pdf" data-cartaz="1" style="display:none" ${CARTAZ.busy?'disabled':''}></label>${c?`<button class="ghost" data-act="cartazdel" ${CARTAZ.busy?'disabled':''}>Apagar cartaz</button>`:''}</div>
   ${CARTAZ.err?`<div class="msg err">${esc(CARTAZ.err)}</div>`:CARTAZ.ok?`<div class="msg ok">${esc(CARTAZ.ok)}</div>`:''}</div></div></div>`; }
async function cartazLer(file){ const b=new Uint8Array(await file.arrayBuffer());
  if(String.fromCharCode(...b.slice(0,5))==='%PDF-'){
    if(!window.pdfjsLib) await loadScript(['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js']);
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pg=await (await pdfjsLib.getDocument({data:b}).promise).getPage(1), v0=pg.getViewport({scale:1}), v=pg.getViewport({scale:1600/Math.max(v0.width,v0.height)}), c=document.createElement('canvas'); c.width=Math.round(v.width); c.height=Math.round(v.height);
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise; return c; }
  const u=URL.createObjectURL(file); try{ const im=new Image(); im.src=u; await im.decode(); return im; } finally{ setTimeout(()=>URL.revokeObjectURL(u),2000); } }
/* Reduz em metades, para a miniatura não ficar serrilhada; fundo branco para os PNG transparentes */
function cartazReduz(o,lado,q){ let w=o.naturalWidth||o.width, h=o.naturalHeight||o.height, s=o; const k=Math.min(1,lado/Math.max(w,h)), W=Math.max(1,Math.round(w*k)), H=Math.max(1,Math.round(h*k));
  for(;;){ const nw=Math.max(W,Math.round(w/2)), nh=Math.max(H,Math.round(h/2)), c=document.createElement('canvas'); c.width=nw; c.height=nh; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,nw,nh); x.imageSmoothingQuality='high'; x.drawImage(s,0,0,nw,nh); s=c; w=nw; h=nh; if(nw===W&&nh===H) return c.toDataURL('image/jpeg',q); } }
const CARTAZ_ERR={denied:'Só a ARVS e o clube organizador podem mudar o cartaz.',fn:'O servidor ainda não tem esta função: falta fazer «Implementar» no Apps Script.',tamanho:'A imagem é demasiado grande.',naoimagem:'O ficheiro não é uma imagem.',etapa:'Esta etapa já não existe.'};
async function cartazEnviar(st,file){ if(!file||CARTAZ.busy) return; CARTAZ.ok=CARTAZ.err='';
  if(file.size>20*1048576){ CARTAZ.err='O ficheiro tem mais de 20 MB.'; render(); return; }
  CARTAZ.busy=true; render();
  try{ let o; try{ o=await cartazLer(file); }catch(e){ throw new Error('não foi possível abrir este ficheiro. Use JPG, PNG ou PDF.'); }
    const g=cartazReduz(o,1600,.86), m=cartazReduz(o,360,.7), r=JSON.parse(await gasCall('publicarCartaz',CAP.code||'',st.id,g.split(',')[1],m));
    if(r.ok){ await recarregarEstado(); CARTAZ.ok='Cartaz publicado. Já aparece na página inicial.'; } else CARTAZ.err='Não publicado: '+(CARTAZ_ERR[r.code]||r.code); }
  catch(e){ CARTAZ.err='Não publicado: '+String(e&&e.message||e); }
  CARTAZ.busy=false; render(); }
function cartazApagar(st){ askConfirm(`Apagar o cartaz de ${st.name}? Deixa de aparecer na página (o ficheiro vai para o lixo do Drive).`,async()=>{ CARTAZ.ok=CARTAZ.err=''; CARTAZ.busy=true; render();
  try{ const r=JSON.parse(await gasCall('apagarCartaz',CAP.code||'',st.id)); if(r.ok){ await recarregarEstado(); CARTAZ.ok='Cartaz apagado.'; } else CARTAZ.err='Não apagado: '+(CARTAZ_ERR[r.code]||r.code); }catch(e){ CARTAZ.err='Não apagado: '+String(e&&e.message||e); } CARTAZ.busy=false; render(); }); }

/* ---------- Sinais em terra (painel «Sinais da CR» no topo da etapa) ----------
   Lista S.sinais = [{id,stage,at,cod,text,by,fim,cls}] (cls = ids das classes; sem cls = todas). Içar = publicar; arriar = marcar o fim. Publicam: ARVS, clube organizador e membros nomeados da CR (PCR/MCR). */
const SIN_PRE=[['Delta','Sair para a água.'],['AP','Regatas adiadas. Aguardar em terra.'],['AP sobre nº','Regatas adiadas por 1 hora. Aguardar em terra.'],['AP sobre H','Regatas adiadas. Novos sinais em terra em breve.'],['AP sobre A','Regatas adiadas. Não há mais regatas hoje.'],
  ['N','Regatas anuladas.'],['N sobre H','Regatas anuladas. Novos sinais em terra em breve.'],['N sobre A','Regatas anuladas. Não há mais regatas hoje.'],
  ['L','Há um aviso novo no Quadro Oficial de Avisos.'],['Y','Uso obrigatório de colete salva-vidas (regra 40).'],['Outro','']];

/* Bandeiras do Código Internacional de Sinais desenhadas em SVG (A, D, H, L, N, Y e o galhardete de resposta AP). */
let SIN_ID=0;
const COR={r:'#d52b1e',b:'#0a3a8c',y:'#fbee3b',k:'#111',w:'#fff'};

const NUMF={'0':'<path fill="#ffd100" d="M0,0L157.5,17.5V162.5L0,180Z"/><path fill="#c8102e" d="M157.5,17.5L315,35V145L157.5,162.5Z"/><path fill="#ffd100" d="M315,35L540,60V120L315,145Z"/>',
 '1':'<path fill="#f5f5f5" d="M0,0L540,60V120L0,180Z"/><circle fill="#c8102e" cx="135" cy="90" r="45"/>',
 '2':'<path fill="#005eb8" d="M0,0L540,60V120L0,180Z"/><circle fill="#f5f5f5" cx="135" cy="90" r="45"/>',
 '3':'<path fill="#c8102e" d="M0,0L157.5,17.5V162.5L0,180Z"/><path fill="#f5f5f5" d="M157.5,17.5L315,35V145L157.5,162.5Z"/><path fill="#005eb8" d="M315,35L540,60V120L315,145Z"/>',
 '4':'<path fill="#f5f5f5" d="M198,22V158L162,162V18ZM0,72H540V108H0Z"/><path fill="#c8102e" d="M0,0V72H162V18ZM198,22V72H540V60ZM198,158V108H540V120ZM0,180V108H162V162Z"/>',
 '5':'<path fill="#ffd100" d="M0,0L225,25V155L0,180Z"/><path fill="#005eb8" d="M225,25L540,60V120L225,155Z"/>',
 '6':'<path fill="#2d2926" d="M0,0V90H540V60Z"/><path fill="#f5f5f5" d="M0,180V90H540V120Z"/>',
 '7':'<path fill="#ffd100" d="M0,0V90H540V60Z"/><path fill="#c8102e" d="M0,180V90H540V120Z"/>',
 '8':'<path fill="#c8102e" d="M198,22V158L162,162V18ZM0,72H540V108H0Z"/><path fill="#f5f5f5" d="M0,0V72H162V18ZM198,22V72H540V60ZM198,158V108H540V120ZM0,180V108H162V162Z"/>',
 '9':'<path fill="#f5f5f5" d="M0,0V90H225V25Z"/><path fill="#2d2926" d="M225,25V90H540V60Z"/><path fill="#ffd100" d="M225,155V90H540V120Z"/><path fill="#c8102e" d="M0,180V90H225V155Z"/>'};
function bandeiraSvg(l,h){ const W=44,H=32,id='sf'+(++SIN_ID); l=String(l||'').toUpperCase(); let c='', w=W, hh=H;
  if(NUMF[l]) return `<svg class="sinfl" viewBox="0 0 540 180" height="${Math.round(h*.8)}" width="${Math.round(h*.8*3)}" role="img" aria-label="Galhardete ${esc(l)}">${NUMF[l]}<path d="M0,0L540,60V120L0,180Z" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="4"/></svg>`;
  if(l==='AP'){ w=64; hh=28; const t=w/5; c=`<clipPath id="${id}"><polygon points="0,0 ${w},${hh*.36} ${w},${hh*.64} 0,${hh}"/></clipPath><g clip-path="url(#${id})"><rect width="${w}" height="${hh}" fill="${COR.w}"/>${[0,2,4].map(i=>`<rect x="${i*t}" width="${t}" height="${hh}" fill="${COR.r}"/>`).join('')}</g>`; }
  else if(l==='A'){ c=`<clipPath id="${id}"><polygon points="0,0 ${W},0 ${W-11},${H/2} ${W},${H} 0,${H}"/></clipPath><g clip-path="url(#${id})"><rect width="${W/2}" height="${H}" fill="${COR.w}"/><rect x="${W/2}" width="${W/2}" height="${H}" fill="${COR.b}"/></g>`; }
  else if(l==='H'){ c=`<rect width="${W/2}" height="${H}" fill="${COR.w}"/><rect x="${W/2}" width="${W/2}" height="${H}" fill="${COR.r}"/>`; }
  else if(l==='D'){ c=`<rect width="${W}" height="${H}" fill="${COR.y}"/><rect y="${H/4}" width="${W}" height="${H/2}" fill="${COR.b}"/>`; }
  else if(l==='L'){ c=`<rect width="${W}" height="${H}" fill="${COR.k}"/><rect width="${W/2}" height="${H/2}" fill="${COR.y}"/><rect x="${W/2}" y="${H/2}" width="${W/2}" height="${H/2}" fill="${COR.y}"/>`; }
  else if(l==='N'){ const cw=W/4, ch=H/4; c=`<rect width="${W}" height="${H}" fill="${COR.w}"/>`+[0,1,2,3].map(i=>[0,1,2,3].filter(j=>(i+j)%2===0).map(j=>`<rect x="${j*cw}" y="${i*ch}" width="${cw}" height="${ch}" fill="${COR.b}"/>`).join('')).join(''); }
  else if(l==='Y'){ w=32; const t=w*.2, per=w*.4; c=`<clipPath id="${id}"><rect width="${w}" height="${H}"/></clipPath><g clip-path="url(#${id})"><rect width="${w}" height="${H}" fill="${COR.y}"/>${[0,1,2,3,4,5].map(k=>{ const a=w*.2+k*per; return `<polygon points="${a},0 ${a+t},0 ${a+t-H},${H} ${a-H},${H}" fill="${COR.r}"/>`; }).join('')}</g>`; }
  else return '';
  return `<svg class="sinfl" viewBox="0 0 ${w} ${hh}" height="${h}" width="${Math.round(h*w/hh)}" role="img" aria-label="Bandeira ${esc(l)}">${c}${l==='AP'?`<polygon points="0,0 ${w},${hh*.36} ${w},${hh*.64} 0,${hh}" fill="none" stroke="rgba(0,0,0,.4)"/>`:l==='A'?`<polygon points="0,0 ${W},0 ${W-11},${H/2} ${W},${H} 0,${H}" fill="none" stroke="rgba(0,0,0,.4)"/>`:`<rect x=".5" y=".5" width="${w-1}" height="${hh-1}" fill="none" stroke="rgba(0,0,0,.35)"/>`}</svg>`; }
// "AP sobre H" → duas bandeiras, a primeira por cima; "Delta" → D; "Outro" → nada
function sinFlagArr(cod,h){ const L={DELTA:'D'}; return String(cod||'').split(/\s+sobre\s+/i).map(x=>{ x=x.trim().toUpperCase(); return L[x]||x; }).map(x=>bandeiraSvg(x,h)).filter(Boolean); }
function sinBandeiras(cod,h){ const sv=sinFlagArr(cod,h||34); return sv.length?`<span class="sinfls">${sv.join('')}</span>`:''; }

/* Sinais por classe. AP, N e Delta substituem-se uns aos outros dentro da mesma classe; L, Y e «Outro» somam-se. */
const sinCls=(st,x)=>{ const L=classesDe(st).map(c=>c.id), k=(x&&x.cls)||[]; return k.length?L.filter(id=>k.includes(id)):L; };
const sinNomes=ids=>ids.map(id=>(cls(id)||{}).name||id).join(', ');
const sinPara=(st,x)=>(x.cls||[]).length?sinNomes(x.cls):'Todas as classes';
const sinDeEstado=cod=>/^(Delta|AP|N)(\s|$)/.test(String(cod||''));
// sinais içados que o novo sinal (para as classes «alvo») vem substituir
const sinChoques=(st,cod,alvo)=>sinDeEstado(cod)?sinDaEtapa(st).filter(x=>!x.fim&&!x.anul&&sinDeEstado(x.cod)).map(x=>({x,com:sinCls(st,x).filter(id=>alvo.includes(id))})).filter(o=>o.com.length):[];

/* Imagem dos sinais ativos (para partilhar no WhatsApp: o texto da ligação não leva imagens) */
function sinQuebra(t,n){ const out=[]; let l=''; String(t||'').split(/\s+/).forEach(w=>{ if((l+' '+w).trim().length>n){ if(l) out.push(l); l=w; } else l=(l+' '+w).trim(); }); if(l) out.push(l); return out; }
function sinSvgImagem(st,at){ const W=720, fh=64; let y=96, corpo='';
  at.forEach(x=>{ const fl=sinFlagArr(x.cod,fh); let fy=y;
    fl.forEach(f=>{ const m=f.match(/^<svg[^>]*?height="(\d+)"[^>]*?width="(\d+)"/), hh=m?+m[1]:fh, ww=m?+m[2]:fh; corpo+=`<svg x="36" y="${fy}" width="${ww}" height="${hh}">${f}</svg>`; fy+=hh+8; });
    const altF=Math.max(fy-y,fh), pl=(x.cls||[]).length?sinQuebra('Para: '+sinNomes(x.cls),34):['Todas as classes'], tl=sinQuebra(x.text,30), tx=230, py=y+68+tl.length*34+6, hy=py+pl.length*30;
    corpo+=`<text x="${tx}" y="${y+30}" font-family="Arial,Helvetica,sans-serif" font-size="32" font-weight="700" fill="#0b3d5c">${esc(x.cod)}</text>`+tl.map((l,i)=>`<text x="${tx}" y="${y+68+i*34}" font-family="Arial,Helvetica,sans-serif" font-size="27" fill="#111">${esc(l)}</text>`).join('')+pl.map((l,i)=>`<text x="${tx}" y="${py+i*30}" font-family="Arial,Helvetica,sans-serif" font-size="24" font-weight="700" fill="#b4540a">${esc(l)}</text>`).join('')+`<text x="${tx}" y="${hy}" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="#666">Içado às ${esc(sinHora(x.at))}</text>`;
    y+=Math.max(altF,68+tl.length*34+30+pl.length*30)+26; corpo+=`<line x1="36" x2="${W-36}" y1="${y-14}" y2="${y-14}" stroke="#e5c9a0"/>`; });
  const H=y+50;
  return {W,H,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff7ec"/><rect x="3" y="3" width="${W-6}" height="${H-6}" rx="18" fill="none" stroke="#d9822b" stroke-width="6"/><text x="36" y="58" font-family="Arial,Helvetica,sans-serif" font-size="30" font-weight="700" fill="#0b3d5c">Sinais em terra · ${esc(st.name)}</text>${corpo}<text x="36" y="${H-24}" font-family="Arial,Helvetica,sans-serif" font-size="20" fill="#666">Campeonato do Algarve · ARVS · ${esc(new Date().toLocaleDateString('pt-PT'))}</text></svg>`}; }
async function sinImagemBlob(st,at){ const {W,H,svg}=sinSvgImagem(st,at); const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try{ const im=new Image(); await new Promise((ok,ko)=>{ im.onload=ok; im.onerror=ko; im.src=u; }); const c=document.createElement('canvas'); c.width=W*2; c.height=H*2; const g=c.getContext('2d'); g.scale(2,2); g.drawImage(im,0,0,W,H); return await new Promise(r=>c.toBlob(r,'image/png')); } finally{ URL.revokeObjectURL(u); } }
async function sinPartilharImagem(st){ const at=sinDaEtapa(st,true).filter(x=>!x.fim); if(!at.length) return;
  const txt='Sinais em terra · '+st.name+'\n'+location.href.split('#')[0]+'#sinais-'+st.id;
  try{ const blob=await sinImagemBlob(st,at.slice().reverse()), f=new File([blob],'sinais-'+st.id+'.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){ try{ await navigator.clipboard.writeText(txt); V.msg=['ok','Mensagem com a ligação copiada: se o WhatsApp não a trouxer, cole-a na legenda da imagem.']; render(); }catch(e){} await navigator.share({files:[f],text:txt}); return; }
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=f.name; document.body.append(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },60000); V.msg=['ok','Imagem descarregada. Junte-a à mensagem no WhatsApp.']; render(); }
  catch(e){ if(e&&e.name==='AbortError') return; V.msg=['err','Não foi possível criar a imagem: '+String(e&&e.message||e)]; render(); } }
const podeSinal=st=>!!CAP.code&&!!st&&(isAdmin()||orgDe(st)||ehCR(st));
const sinDaEtapa=(st,gest)=>(S.sinais||[]).filter(x=>x.stage===st.id&&(!x.anul||(gest&&podeSinal(st)))).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
const sinHoje=x=>new Date(x.at).toDateString()===new Date().toDateString();
const sinHora=iso=>{ try{ return new Date(iso).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } };
function cardSinais(st,gest){ const L=sinDaEtapa(st,gest), at=L.filter(x=>!x.fim), pode=!!gest&&podeSinal(st), hist=L.filter(x=>x.fim&&sinHoje(x)), f=SIN.f||{};
  const cod0=f.cod||SIN_PRE[0][0], isN=cod0==='AP sobre nº', nh=f.n||'1', codEf=isN?'AP sobre '+nh:cod0, txtDef=isN?`Regatas adiadas por ${nh} ${nh==='1'?'hora':'horas'}. Aguardar em terra.`:((SIN_PRE.find(x=>x[0]===cod0)||[])[1]||'');
  if(!at.length&&!hist.length&&!pode) return '';
  return `<div class="sinais${at.length?' ativo':''}"><h2>🚩 Sinais da CR</h2>
   ${at.length?at.map(x=>`<div class="sin"><div class="sin-fl">${sinBandeiras(x.cod,34)}<span class="sin-cod">${esc(x.cod)}</span></div><div><b>${esc(x.text||'')}</b><div class="sin-para">${esc(sinPara(st,x))}</div><div class="note" style="margin:2px 0 0">Içado às ${esc(sinHora(x.at))}${x.by?' · '+esc(x.by):''}</div></div>${pode?`<div class="sin-bt"><button class="sm ghost" data-act="sinarriar" data-id="${esc(x.id)}">Arriar</button><button class="sm ghost" data-act="sinanular" data-id="${esc(x.id)}" title="Foi engano: remove o sinal para o público">Cancelar</button></div>`:''}</div>`).join(''):'<p class="mute" style="margin:4px 0">Sem sinais em terra neste momento.</p>'}
   ${hist.length?`<details style="margin-top:6px"><summary>Histórico de hoje (${hist.length})</summary><ul class="sinhis">${hist.map(x=>`<li${x.anul?' class="sin-anul"':''}>${sinBandeiras(x.cod,16)} <b>${esc(x.cod)}</b> ${esc(x.text||'')} <span class="mute">· ${esc(sinPara(st,x))} · ${x.anul?'anulado às '+esc(sinHora(x.anul))+' (engano)':'das '+esc(sinHora(x.at))+' às '+esc(sinHora(x.fim))}</span></li>`).join('')}</ul></details>`:''}
   ${pode&&at.length?`<p style="margin:8px 0 0"><button class="sm sinwa" data-act="sinimg">Partilhar imagem no WhatsApp</button></p>`:''}
   ${pode&&etapaConfirmada(st.id)?'<p class="note" style="margin-top:8px">Etapa confirmada: já não se içam sinais. '+(isAdmin()?'Para içar de novo, reabra a etapa em «Chegadas».':'Só a ARVS a pode reabrir.')+'</p>':''}
   ${pode&&!etapaConfirmada(st.id)?`<details style="margin-top:8px"${SIN.busy||SIN.open?' open':''}><summary>Içar um sinal</summary>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><span class="sin-prev">${sinBandeiras(codEf,30)}</span><select data-sinf="cod">${SIN_PRE.map(([c])=>`<option ${((f.cod||SIN_PRE[0][0])===c)?'selected':''}>${esc(c)}</option>`).join('')}</select>
     ${isN?`<select data-sinf="n" aria-label="Horas de adiamento">${[1,2,3,4,5,6,7,8,9].map(k=>`<option value="${k}" ${String(nh)===String(k)?'selected':''}>${k} h</option>`).join('')}</select>`:''}<input data-sinf="text" value="${esc(f.text!==undefined?f.text:txtDef)}" placeholder="Mensagem curta" maxlength="160" style="min-width:18em;flex:1">
     ${SIN.q?'':`<button class="pri" data-act="sinicar" ${SIN.busy?'disabled':''}>${SIN.busy?'A gravar…':'Içar'}</button>`}</div>
    ${formSinCls(st)}${perguntaSin(st)}
    <p class="note">Aparece logo na página da etapa, com a hora. Se o sinal tiver valor formal (alteração às IR, por exemplo), publique também no Quadro de avisos.</p></details>`:''}</div>`; }
const SIN={f:{},busy:false,q:null};
function formSinCls(st){ const L=classesDe(st), sel=(SIN.f||{}).cls||[]; if(L.length<2) return '';
  const chip=(v,nome,on)=>`<button type="button" class="chip" data-act="sincls" data-id="${esc(v)}" aria-pressed="${on}">${esc(nome)}</button>`;
  return `<div class="row sin-cls" role="group" aria-label="Classes a que o sinal se aplica"><span>Para:</span>${chip('','Todas as classes',!sel.length)}${L.map(c=>chip(c.id,c.name,sel.includes(c.id))).join('')}</div>`; }
function perguntaSin(st){ const q=SIN.q; if(!q||q.stage!==st.id) return '';
  const oque=sinChoques(st,q.cod,q.alvo).map(o=>`o ${o.x.cod} para ${sinNomes(o.com)}`).join(' e ');
  return `<div class="msg warn sin-q" role="alert"><b>Arriar ${esc(oque)}?</b><div class="row" style="margin-top:8px"><button class="pri" data-act="sinsim">Sim, arriar e içar ${esc(q.cod)}</button><button class="sm ghost" data-act="sinnao">Não, içar e manter os dois</button><button class="sm ghost" data-act="sincancela">Voltar atrás</button></div></div>`; }
async function sinIcar(st,q,tirar){ SIN.f={}; SIN.q=null; SIN.open=false; await sinCall('publicarSinal',st.id,q.cod,q.tx,q.cls,tirar); }
function secSinais(semTabs){ const ok=S.stages.filter(podeSinal); if(!ok.length) return '<div class="empty">Não tem etapas em que possa içar sinais.</div>';
  if(!ok.some(s=>s.id===V.stage)) V.stage=ok[0].id; const st=stage(V.stage);
  return `${ok.length>1&&!semTabs?stageSelect(podeSinal):''}<p class="note" style="margin:8px 0">Os sinais içados aparecem logo na página da etapa, para todos, com a bandeira e a hora.</p>${cardSinais(st,true)}<p><a href="#sinais-${esc(st.id)}">Ver como o público vê ↗</a></p>`; }
async function sinCall(fn,...a){ SIN.busy=true; render(); try{ const r=JSON.parse(await gasCall(fn,CAP.code||'',...a)); if(r.ok){ await recarregarEstado(); } else V.msg=['err',r.code==='fechada'?'A etapa está confirmada: já não aceita sinais.':r.code==='limite'?'Demasiados sinais em pouco tempo. Aguarde uns minutos.':r.code==='denied'?'Só a ARVS, o clube organizador e a Comissão de Regatas da etapa podem içar sinais.':'Não gravado ('+r.code+').']; }
  catch(e){ V.msg=['err','Não gravado: '+String(e&&e.message||e)]; } SIN.busy=false; render(); }
// Quem está na página da etapa vê os sinais a mudar sem recarregar (a cada 45 s, só com o separador visível)
setInterval(()=>{ if(document.hidden||!(V.route==='etapas'||(V.route==='clubes'&&/(^|_)sinais$/.test(V.sec||'')))||SIN.busy||SAV) return; const a=document.activeElement; if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; recarregarEstado().then(()=>render()).catch(()=>{}); },45000);

/* ---------- Ecrã para a TV do secretariado (#tv-<etapa>) ---------- */
// Passa sozinho: audiências, decisões, penalizações declaradas e avisos da etapa. Atualiza os dados de minuto a minuto.
const TV={i:0,tick:null,dados:null,at:null};
function tvArrancar(){ if(TV.tick) return; TV.i=0; clearInterval(TV.ler);
  TV.tick=setInterval(()=>{ if(V.route!=='tv'){ clearInterval(TV.tick); TV.tick=null; return; } TV.i++; render(); }, 12000);
  const ler=async()=>{ if(V.route!=='tv') return; try{ await recarregarEstado(); }catch(e){} JURI.q=null; await loadQuadro(true); TV.at=new Date(); render(); };
  ler(); TV.ler=setInterval(()=>{ if(V.route!=='tv'){ clearInterval(TV.ler); return; } ler(); }, 60000); }
function viewTV(){
  // Por agora só com a sessão da ARVS (o ecrã abre num separador novo a partir da gestão, com a mesma sessão).
  if(!(CAP.code&&isAdmin())) return `<div class="tvw"><h1>Ecrã para TV</h1><p class="tvvazio">Disponível só com a sessão da ARVS. Inicie sessão em «A minha conta» e abra o ecrã a partir da gestão da Comissão de Protestos da etapa.</p><p><a class="tvbtn" href="#inicio">Voltar à página</a></p></div>`;
  const st=S.stages.find(s=>s.id===V.tvStage);
  if(!st) return `<div class="tvw"><h1>Ecrã para TV</h1><p>Escolha a etapa:</p><p>${S.stages.map(s=>`<a class="tvbtn" href="#tv-${esc(s.id)}">${esc(s.name)}</a>`).join(' ')}</p></div>`;
  tvArrancar();
  const L=((JURI.q&&JURI.q.pedidos)||[]).filter(p=>p.stage===st.id), A=L.filter(p=>pedGrupo(p.tipo)==='a');
  const ord=p=>audOrd(p,(JURI.q&&JURI.q.pedidos)||[]), velas=p=>esc(p.por?PED_COM[p.por]||p.por:p.de)+((p.contra||[]).length||p.contraCom?' × '+esc([...(p.contra||[]),...(p.contraCom?[PED_COM[p.contraCom]]:[])].join(', ')):'');
  const aud=A.filter(p=>p.estado==='recebido'||p.estado==='agendado').sort((a,b)=>ord(a).localeCompare(ord(b))||a.n-b.n);
  const dec=A.filter(p=>['decidido','retirado','invalido'].includes(p.estado)).sort((a,b)=>b.n-a.n);
  const pen=L.filter(p=>pedGrupo(p.tipo)==='p'&&p.estado!=='invalido').sort((a,b)=>b.n-a.n);
  const avs=sortedNotices(n=>n.stage===st.id).slice(0,4);
  const tab=(cab,rows)=>`<table class="tvt"><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  const POR=8, pag=(tit,arr,fn,cab)=>{ const n=Math.max(1,Math.ceil(arr.length/POR)); return [...Array(n)].map((_,k)=>({tit:tit+(n>1?` (${k+1}/${n})`:''),html:arr.length?tab(cab,arr.slice(k*POR,k*POR+POR).map(fn)):'<p class="tvvazio">Nada por agora.</p>'})); };
  const slides=[
    ...pag('Audiências da Comissão de Protestos',aud,p=>`<tr><td class="tvn">${p.n}</td><td>${esc(PED_TIPO[p.tipo]||p.tipo)}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${velas(p)}</td><td class="tvh">${p.aud&&(p.aud.hora||p.aud.apos)?`${p.aud.dia===hojeISO()?'Hoje':esc(fmtDia(p.aud.dia))} ${esc(audH(p.aud))}`:'a marcar'}${p.aud&&p.aud.local?`<div class="tvl">${esc(p.aud.local)}</div>`:''}</td></tr>`,['N.º','Pedido','Classe · regata','Velas','Audiência']),
    ...pag('Decisões da Comissão de Protestos',dec,p=>`<tr><td class="tvn">${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${velas(p)}</td><td><b>${esc(p.dec||PED_EST[p.estado]||p.estado)}</b></td></tr>`,['N.º','Classe · regata','Velas','Decisão'])];
  const otwT=((JURI.q&&JURI.q.otw)||[]), otwL=otwT.filter(x=>x.stage===st.id).sort((a,b)=>otwKey(b).localeCompare(otwKey(a)));
  if(otwL.length) slides.push(...pag('Penalizações na água (Apêndice P)',otwL,x=>{ const n=otwOrd(otwT,x); return `<tr><td>${x.dia===hojeISO()?'Hoje':esc(fmtDia(x.dia))} ${esc(x.hora||'')}</td><td>${esc(cls(x.cls)?.name||x.cls||'')}${x.race?' · '+esc(x.race):''}</td><td class="tvn">${esc(x.sail)}</td><td>${esc(x.regra||'42')}</td><td class="tvh"${n>=2?' style="color:#f87171"':''}>${ordTxt(n)}</td></tr>`; },['Quando','Classe · regata','Vela','Regra','Penalização']));
  { const sa=sinDaEtapa(st).filter(x=>!x.fim); if(sa.length) slides.unshift({tit:'Sinais em terra',html:sa.map(x=>`<div class="tvav"><div class="tvl">Içado às ${esc(sinHora(x.at))} · ${esc(sinPara(st,x))}</div>${sinBandeiras(x.cod,110)}<div><b style="font-size:1.6em">${esc(x.cod)}</b> · ${esc(x.text||'')}</div></div>`).join('')}); }
  if(pen.length) slides.push(...pag('Penalizações declaradas',pen,p=>`<tr><td class="tvn">${p.n}</td><td>${esc(cls(p.cls)?.name||p.cls)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.de)}</td><td>${esc(PED_PEN[p.pen]||'')}</td></tr>`,['N.º','Classe · regata','Vela','Penalização']));
  if(avs.length) slides.push({tit:'Quadro de avisos',html:avs.map(n=>`<div class="tvav"><div class="tvl">${esc(new Date(n.at).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}))}</div><b>${esc(n.title)}</b>${n.text?`<div style="white-space:pre-wrap">${esc(n.text)}</div>`:''}</div>`).join('')});
  const s=slides[TV.i%slides.length], prz=prazosHoje(JURI.q&&JURI.q.prazos,st.id), prazo=prz.length?prz.map(x=>(prz.length>1||x.txt!=='todas as classes'?x.txt+' ':'')+x.h).join(' · '):'';
  return `<div class="tvw"><div class="tvtop"><div><div class="tvl">${NOME_CAMP} ${esc(S.season)} · ${esc(st.name)}</div><h1>${s.tit}</h1></div>
   <div class="tvclock">${new Date().toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}${prazo?`<div class="tvl">Hora limite para protestos: ${esc(prazo)}</div>`:''}</div></div>
   ${JURI.q?s.html:'<p class="tvvazio">A carregar…</p>'}
   <div class="tvfoot">${slides.map((_,k)=>`<span class="${k===TV.i%slides.length?'on':''}"></span>`).join('')}<span class="tvl" style="margin-left:auto">${TV.at?'Atualizado às '+TV.at.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}):''}</span></div></div>`; }
const TV_CSS=`body.tv{background:#06192a;color:#e6eff5;overflow:hidden}.tvw{box-sizing:border-box;min-height:100vh;padding:3vh 4vw;display:flex;flex-direction:column;font-size:2.4vh}
 .tvtop{display:flex;justify-content:space-between;align-items:flex-start;gap:2vw;margin-bottom:2vh}.tvw h1{font-size:6vh;margin:.5vh 0;line-height:1.1}.tvl{color:#9fb3c2;font-size:2.2vh}
 .tvclock{font-size:6vh;font-weight:700;text-align:right}.tvt{width:100%;border-collapse:collapse;font-size:3.1vh}.tvt th{background:#0b2437;color:#9fb3c2;text-align:left;padding:1vh 1vw;font-size:2.3vh;position:static}
 .tvt td{padding:1.3vh 1vw;border-bottom:1px solid #1d3a50;vertical-align:top}.tvn{font-weight:700;color:#f4c20d;width:5vw}.tvh{font-weight:700;white-space:nowrap}
 .tvav{background:#0b2437;border-radius:1vh;padding:1.6vh 1.6vw;margin-bottom:1.6vh;font-size:3vh}.tvvazio{font-size:3.4vh;color:#9fb3c2;margin-top:6vh}
 .tvfoot{margin-top:auto;display:flex;gap:.8vw;align-items:center;padding-top:2vh}.tvfoot span:not(.tvl){width:1.4vh;height:1.4vh;border-radius:50%;background:#1d3a50}.tvfoot span.on{background:#f4c20d}
 .tvbtn{display:inline-block;margin:.6vh;padding:1.4vh 2vw;border-radius:1vh;background:#0b2437;color:#e6eff5;text-decoration:none;font-size:3vh}`;
/* Prazo manual por classe, com «Todas as classes» na 1.ª linha e o botão «Aplicar a todas». */
function formPrazos(st,pp){ const dia=V.przDia||hojeISO(), CL=classesDe(st);
  const hr=(id,val)=>`<input type="time" data-prz="${esc(id)}" value="${esc(val||'')}">`;
  return `<div class="prazos-ed" style="margin-top:10px"><div class="row"><label class="fld"><span>Dia</span><input type="date" id="przDia" value="${esc(dia)}"></label><button class="sm ghost" type="button" data-act="przver">Ver este dia</button></div>
   <div class="scroll"><table><thead><tr><th>Classe</th><th>Hora limite (manual)</th><th>Automático</th></tr></thead><tbody>
   <tr><td><b>Todas as classes</b></td><td>${hr('*',pp[dia])} <button class="sm" type="button" data-act="przaplicar">Aplicar a todas</button></td><td class="mute">—</td></tr>
   ${CL.map(c=>`<tr><td>${esc(c.name)}</td><td>${hr(c.id,pp[dia+'|'+c.id])}</td><td class="mute">${esc(prazoAuto(st.id,c.id,dia)||'sem hora do último barco')}</td></tr>`).join('')}
   </tbody></table></div>
   <div class="row" style="margin-top:8px"><button class="sm" type="button" data-act="przsave">Gravar prazos</button><span class="mute">Hora vazia = usa o automático.</span></div></div>`; }
async function prazoGravar(){ const dia=($('#przDia')||{}).value||'', hora=(document.querySelector('[data-prz="*"]')||{}).value||''; const mapa={};
  document.querySelectorAll('[data-prz]').forEach(x=>{ if(x.dataset.prz!=='*') mapa[x.dataset.prz]=x.value||''; });
  try{ const r=JSON.parse(await gasCall('gravarPrazo',CAP.code||'',V.stage,dia,hora,mapa)); if(r.ok){ V.przDia=dia; JURI.full.prazos=r.prazos; JURI.q=null; V.msg=['ok','Prazos gravados.']; } else V.msg=['err','Prazo não gravado ('+r.code+').']; }
  catch(e){ V.msg=['err','Prazo não gravado: '+String(e&&e.message||e)]; } render(); }
document.addEventListener('input', ev=>{ const t=ev.target;
  if(t.dataset&&(t.dataset.pfb||t.dataset.pob)){ const of_=!!t.dataset.pob, f=of_?(JURI.of=JURI.of||{}):JURI.form, i=+(of_?t.dataset.pob:t.dataset.pfb);
    f.barcos=pedLinhas(f).map(b=>({...b})); const x=f.barcos[i], k=t.dataset.k; if(x[k]===t.value) return; x[k]=t.value;
    if(k==='q'){ const sel=t.parentElement.querySelector('[data-k="ent"]'); if(sel) sel.innerHTML=barcosOpc(x.cls||f.cls||'',x); return; }
    if(k==='cls'){ x.q=''; if(x.ent!=='__m'){ x.ent=''; x.sail=''; } render(); }
    if(k==='ent'){ const e=(S.entries[x.cls||f.cls]||[]).find(e=>e.id===t.value); x.sail=e?e.sail:''; render(); }
    return; }
  if(t.dataset&&t.dataset.pf){ JURI.form[t.dataset.pf]=t.value; if(t.dataset.pf==='_eu'){ ['cls','sail','ld','nome','_acls'].forEach(k=>delete JURI.form[k]); }
    if(t.dataset.pf==='tipo'||t.dataset.pf==='cls'||t.dataset.pf==='_eu'||t.dataset.pf==='_por') render(); return; }
  if(t.dataset&&t.dataset.ed&&V.editor){ V.editor[t.dataset.ed]=t.value; return; }
  if(t.dataset&&t.dataset.sinf){ SIN.f=SIN.f||{}; if(t.dataset.sinf==='cod'){ SIN.f={cod:t.value,cls:(SIN.f||{}).cls}; SIN.q=null; SIN.open=true; render(); } else if(t.dataset.sinf==='n'){ SIN.f={cod:'AP sobre nº',n:t.value,cls:(SIN.f||{}).cls}; SIN.q=null; SIN.open=true; render(); } else SIN.f.text=t.value; return; }
  if(t.dataset&&t.dataset.docf){ JURI.docf=JURI.docf||{}; JURI.docf[t.dataset.docf]=t.value; return; }
  if(t.dataset&&t.dataset.otw){ JURI.otwf=JURI.otwf||{}; const k=t.dataset.otw; JURI.otwf[k]=t.value; if(k==='cumpriu'||k==='sail'){ delete JURI.otwf.code; const c=document.querySelector('[data-otw="code"]'); if(c) c.value=otwSugere(otwNOrd(JURI.otwf),JURI.otwf.cumpriu); } return; }
  if(t.dataset&&t.dataset.po){ JURI.of=JURI.of||{}; JURI.of[t.dataset.po]=t.value; if(t.dataset.po==='cls') render(); return; }
  if(t.dataset&&(t.dataset.cf==='velas'||t.dataset.cf==='texto')){ JURI.cf[t.dataset.cf]=t.value; return; }
  if(t.dataset&&t.dataset.ped){ const id=t.dataset.ped; (JURI.edit[id]=JURI.edit[id]||{})[t.dataset.f]=t.value; rascAgendar(id); } });
function cartaoEtapa(s){ const ct=cartazBt(s); return `<div class="stagecx${ct?' tem':''}">${ct}<a class="stage" href="#etapas" data-gostage="${s.id}"><b>${pontua(s)?nEtapa(s)+'. ':''}${esc(s.name)}</b>
   <div class="meta">${esc(orgTxt(s)||'Clube a definir')}</div><div class="meta">${esc(s.dates||'Datas a definir')}</div>
   <div class="row" style="margin-top:6px"><span class="badge ${stageStatus(s)}">${esc(stageStatusTxt(s))}</span>${s.prova?'<span class="badge b-par">Fora do ranking</span>':s.par?'<span class="badge b-par">PAR Optimist</span>':''}</div><span class="go">${S.races.some(r=>r.stage===s.id)?'Ver classificações →':'Ver etapa →'}</span></a>${fotosBt(s,'fotoslk','Fotos')}</div>`; }
function viewInicio(){
  return `<section class="hero band"><div class="wrap"><h1>${NOME_CAMP} ${esc(S.season)}</h1>
   <p>${etapas().length===7?'Sete':etapas().length} etapas, de Lagos a Vila Real de Santo António. Classificações publicadas no fim de cada regata, primeiro como provisórias e confirmadas no fim do dia.</p>
   <div class="coast" id="coast"></div></div></section>${noticeBand()}
  <section class="band"><div class="wrap"><h2>Calendário</h2><div class="stages">${S.stages.filter(s=>!s.prova).map(cartaoEtapa).join('')}</div>${S.stages.some(s=>s.prova)?`<h3 style="margin:22px 0 0">Provas fora do ranking</h3><div class="stages" style="margin-top:10px">${S.stages.filter(s=>s.prova).map(cartaoEtapa).join('')}</div>`:''}</div></section>`;
}
function descTxt(list,un='regatas'){ const f=list.findIndex(x=>x>0); if(f<0) return 'sem descartes';
  return `1 descarte a partir de ${f+1} ${un}`; }
/* O ranking conta regatas na vela ligeira e provas nos cruzeiros */
const UN_RK = MOD==='cru'?'provas':'regatas';
function clsTabs(cur, attr='data-cls', list=clsCampeonato()){ return `<div class="tabs" role="group" aria-label="Classe">${list.map(c=>`<button class="tab" ${attr}="${c.id}" aria-pressed="${c.id===cur}">${esc(c.name)}</button>`).join('')}</div>`; }
function catChips(clsId){ if(cruDe(clsId)) return CRU.chips(V.cat,V.route==='ranking'); const c=cls(clsId); if(!c?.cats?.length) return ''; return `<div class="tabs" role="group" aria-label="Categoria"><button class="chip" data-cat="" aria-pressed="${!V.cat}">Geral</button>${c.cats.map(k=>`<button class="chip" data-cat="${k}" aria-pressed="${V.cat===k}">${k}</button>`).join('')}</div>`; }
/* Categorias por idade: contam os anos que o atleta faz no ano em que a etapa se realiza.
   No ranking conta o ano da etapa mais recente. Sem ano de nascimento, usa as categorias marcadas à mão. */
const AGE_CATS={SUB11:{max:10},SUB16:{max:15},JUNIOR:{max:18},MASTER:{min:40}};
/* JUNIOR: idade máxima por classe (a ARVS muda-a em «Classes e escalões»); sem valor gravado: ILCA 6 até aos 19, as outras até aos 18 */
const junMax = c => { const v=c&&c.junMax; if(v!=null&&v!=='') return +v||18; return /ilca\s*6/i.test(String(c&&c.name||''))?19:18; };
const yearIn = t => { const m=String(t||'').match(/(20\d\d)/); return m?+m[1]:null; };
function stageYear(st){ if(!st) return null; const i=S.stages.indexOf(st);
  for(let k=i;k>=0;k--){ const y=yearIn(S.stages[k].dates); if(y) return y; }
  for(let k=i+1;k<S.stages.length;k++){ const y=yearIn(S.stages[k].dates); if(y) return y; }
  return +String(S.season).slice(0,4)||new Date().getFullYear(); }
function entCats(clsId,e,year){ const c=e.cats||[], by=birthYear(e.birth); if(!by||!year) return c;
  const age=year-by, out=c.filter(k=>!AGE_CATS[k]);
  (cls(clsId)?.cats||[]).forEach(k=>{ const r=k==='JUNIOR'?{max:junMax(cls(clsId))}:AGE_CATS[k]; if(r&&(r.max==null||age<=r.max)&&(r.min==null||age>=r.min)) out.push(k); });
  return out; }
/* Idade por classe (inscrição): idade = ano da etapa − ano de nascimento. A ARVS define a idade máxima em «Classes e escalões»;
   sem valor gravado: Optimist Infantil 12, Optimist Juvenil 15 (0 = sem limite). Igual no servidor (idadeOk_ / idadeNovas_).
   Inscreve-se quem ainda cabe na classe numa etapa deste ano ou seguinte; nas etapas em que já passou da idade fica «fora de idade». */
const idadeMax = c => { if(!c) return 0; if(c.idadeMax!=null&&c.idadeMax!=='') return +c.idadeMax||0; const n=String(c.name||''); return /optimist.*infantil/i.test(n)?12:/optimist.*juvenil/i.test(n)?15:0; };
const anoMinIdade = () => { const h=new Date().getFullYear(), A=S.stages.map(st=>stageYear(st)).filter(a=>a>=h); return A.length?Math.min(...A):h; };
const idadeOk = (c,nasc) => { const m=idadeMax(c), a=birthYear(nasc); return !m||!a||anoMinIdade()-a<=m; };
const foraIdadeSt = (st,clsId,e) => { const m=idadeMax(cls(clsId)), a=birthYear(e&&e.birth); return !!(st&&m&&a&&stageYear(st)-a>m); };
let IDX=null, IDXsrc=null;
function entIdx(eid){ if(IDXsrc!==S.entries||!IDX||!IDX[eid]){ IDX={}; IDXsrc=S.entries; Object.keys(S.entries||{}).forEach(c=>(S.entries[c]||[]).forEach(e=>{ if(e&&e.id) IDX[e.id]=[c,e]; })); } return IDX[eid]; }
const foraIdade = (stId,eid) => { const x=entIdx(eid); return !!x&&foraIdadeSt(stage(stId),x[0],x[1]); };
const foraDesde = (clsId,e) => { const c=cls(clsId); return c?stagesDaCls(c).find(st=>foraIdadeSt(st,clsId,e))||null:null; };
function idadeAviso(clsId,e){ const st=foraDesde(clsId,e); if(!st) return ''; const c=cls(clsId), primeira=stagesDaCls(c)[0]===st;
  return `<div><span class="badge" style="background:#fef3c7;color:#92400e" title="${esc(c.name)}: até aos ${idadeMax(c)} anos, contados no ano da etapa">⚠ ${primeira?'idade acima do limite da classe':'fora de idade a partir de '+esc(nomeCurto(st.name))+': inscrever na classe seguinte'}</span></div>`; }
const limitesTxt = () => clsCampeonato().filter(c=>idadeMax(c)).map(c=>`${c.name}: até aos ${idadeMax(c)} anos`).join('; ');
/* Inscritos novos (ou com o ano de nascimento mudado) que não cabem na classe: os nomes, para não gravar */
function idadeNovas(antes,novo){ const A={}, out=[], cl={}; [...(antes.classes||[]),...(novo.classes||[])].forEach(c=>{ if(c&&c.id) cl[c.id]=c; });
  Object.keys(antes.entries||{}).forEach(c=>(antes.entries[c]||[]).forEach(e=>{ if(e&&e.id) A[c+'|'+e.id]=e; }));
  Object.keys(novo.entries||{}).forEach(c=>(novo.entries[c]||[]).forEach(e=>{ if(!e||!e.id) return; const a=A[c+'|'+e.id]; if(a&&String(a.birth||'')===String(e.birth||'')) return;
    if(!idadeOk(cl[c],e.birth)) out.push(e.name||e.sail||e.id); }));
  return out; }
const idadeMsg = n => `Não foi gravado: pela idade, ${n.slice(0,5).join(', ')}${n.length>5?' e outros':''} não ${n.length>1?'podem':'pode'} ficar nessa classe (${limitesTxt()}, contados no ano da etapa). Mude a classe ou corrija o ano de nascimento.`;
const tableYear = T => stageYear(stage(T.races[T.races.length-1]?.stage));
const refYear = () => { const done=S.stages.filter(st=>S.races.some(r=>r.stage===st.id)); return stageYear(done[done.length-1]||S.stages[0])||new Date().getFullYear(); };
function resultTable(clsId, T, labelFn){
  if(cruDe(clsId)) return CRU.tabela(T,labelFn);
  let rows=T.rows; const ent=id=>entryById(clsId,id), yr=tableYear(T), ecats=id=>entCats(clsId,ent(id),yr), one=T.races.every(r=>r.stage===T.races[0]?.stage)?T.races[0]?.stage:null;
  if(V.cat) rows=rows.filter(r=>ecats(r.id).includes(V.cat));
  if(!rows.length) return '<div class="empty">Ninguém nesta categoria.</div>';
  const heads=T.races.map(r=>`<th class="n" title="${esc(stage(r.stage)?.name)}${r.prova?'':' · regata '+r.n}${r.status!=='confirmada'?' · provisória':''}">${esc(labelFn(r))}${r.status!=='confirmada'?'*':''}</th>`).join('');
  return `<div class="scroll"><table><thead><tr><th class="n">${V.cat?'Cat.':'Pos.'}</th>${V.cat?'<th class="n">Geral</th>':''}<th class="stick">Atleta</th><th>Vela</th><th>Clube</th><th>Cat.</th>${heads}<th class="n">Total</th><th class="n">Líq.</th></tr></thead><tbody>
   ${rows.map((r,i)=>{ const e=ent(r.id); return `<tr class="${r.rank<=3&&!V.cat?'top3':''}"><td class="n pos">${V.cat?i+1:r.rank}</td>${V.cat?`<td class="n">${r.rank}</td>`:''}<td class="stick big">${esc(e.name)}</td><td>${esc(sailAt(e,one))}</td><td>${esc(e.club)}</td><td>${esc(ecats(r.id).join(' · '))}</td>
     ${r.pts.map((p,k)=>`<td class="r ${r.disc[k]?'d':''}">${r.disc[k]?'('+fmt(p)+')':fmt(p)}${r.codes[k]?`<span class="c">${esc(r.codes[k])}</span>`:''}</td>`).join('')}<td class="n">${fmt(r.total)}</td><td class="n big">${fmt(r.nett)}</td></tr>`; }).join('')}
   </tbody></table></div>`;
}


/* ---------- Exportar para o Sailwave (.blw) — só com sessão ----------
   O cabeçalho (configuração do Sailwave, códigos, colunas) vem de sailwave-modelo.blw, copiado dos ficheiros 2025/26.
   Atletas, regatas e resultados saem da página, já pontuados; o Sailwave recalcula ao abrir e deve dar o mesmo. */
let SW_MODELO=null;
function swModelo(){ if(!SW_MODELO) SW_MODELO=fetch('sailwave-modelo.blw',{cache:'no-store'}).then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.text(); }).catch(e=>{ SW_MODELO=null; throw e; }); return SW_MODELO; }
const swq=v=>'"'+String(v==null?'':v).replace(/"/g,"'").replace(/[\r\n]+/g,' ')+'"', swl=(k,v,c='',r='')=>[k,v,c,r].map(swq).join(',');
const swn=x=>x==null?'0':String(Math.round(x*10)/10);
/* Quem pode descarregar: a ARVS tudo (etapas e ranking); cada clube só as etapas que organiza. */
const podeBlw=o=>!!CAP.code&&(isAdmin()||(!!o.stage&&V.role==='club'&&ehOrg(stage(o.stage),V.club)));
function blwBtn(o){ if(MOD==='cru'||!podeBlw(o)) return ''; return `<button class="sm ghost" data-act="blw" data-bcls="${esc(o.cls)}" data-bstage="${esc(o.stage||'')}" data-bpar="${o.par?1:''}" type="button" title="Ficheiro para abrir no Sailwave">Sailwave (.blw)</button>`; }
async function blwTexto(clsId,stId,par){
  const T=stId?etapaTable(clsId,stId):rankingTable(clsId,par); if(!T) return null;
  const c=cls(clsId), st=stId?stage(stId):null, si=st?nEtapa(st):0, yr=tableYear(T), prov=T.races.some(r=>r.status!=='confirmada');
  const ent=id=>entryById(clsId,id), lbl=r=>stId?'R'+r.n:raceLabel(r);
  const ev=stId?(pontua(st)?`CAMPEONATO DO ALGARVE ${S.season} · ETAPA ${si} · ${st.name.toUpperCase()}`:`${st.name.toUpperCase()} · ${S.season}`):`${par?'RANKING PAR':'RANKING'} CAMPEONATO DO ALGARVE ${S.season}`;
  const tit=(prov?'CLASSIFICAÇÕES PROVISÓRIAS':'CLASSIFICAÇÕES')+(stId?'':` APÓS ${new Set(T.races.map(r=>r.stage)).size} ETAPAS`);
  // lugares de chegada (como o motor: por ordem, empates com a mesma posição; SCP/ZFP contam o lugar)
  const ids=new Set(T.rows.map(r=>r.id)), chegada=T.races.map(r=>{ const m={}; chegadas(r.results,x=>ids.has(x.e)).forEach(({x,lugar})=>{ if(!(x.e in m)) m[x.e]=lugar; }); return m; });
  // SCP/ZFP: passam como penalização fixa em pontos (código SCP2_4 = +2,4 pontos), já calculada pela página com os barcos da etapa;
  // no ranking o Sailwave usaria os atletas de todas as etapas e daria outro número.
  const pens=new Map();
  const comps=[], res=[];
  T.rows.forEach((t,i)=>{ const e=ent(t.id), cid=String(i+1), cats=entCats(clsId,e,yr);
    comps.push(swl('comptotal',swn(t.total),cid), swl('compnett',swn(t.nett),cid), swl('comprank',t.rank,cid), swl('compsailno',sailAt(e,stId),cid));
    if(String(e.ld||'').trim()) comps.push(swl('compaltsailno',String(e.ld).trim(),cid));
    comps.push(swl('compclub',e.club,cid)); if(cats.length) comps.push(swl('compdivision',cats.join(' / '),cid));
    comps.push(swl('compexclude','0',cid), swl('compalias','0',cid), swl('compmedicalflag','0',cid), swl('comphelmname',e.name,cid), swl('comphigh','0',cid));
    T.races.forEach((r,k)=>{ const rid=String(k+1), p=t.pts[k], cd=t.codes[k]||'', rp=T.rows.filter(o=>o.pts[k]<p-1e-9).length+1, ch=chegada[k][t.id];
      let code=cd; if((cd==='SCP'||cd==='ZFP')&&ch){ const pen=Math.max(0,Math.round((p-ch)*10)/10); code=cd+String(pen).replace('.','_'); pens.set(code,pen); }
      if(code) res.push(swl('rcod',code,cid,rid));
      res.push(swl('rpts',swn(p),cid,rid), swl('rpos',rp,cid,rid), swl('rdisc',t.disc[k]?'1':'0',cid,rid));
      if(ch&&(!cd||cd==='SCP'||cd==='ZFP')) res.push(swl('rrecpos',ch,cid,rid));
      res.push(swl('rrestyp',cd?'3':'1',cid,rid), swl('srat','0',cid,rid), swl('rrset','0',cid,rid)); }); });
  const races=[]; T.races.forEach((r,k)=>{ const rid=String(k+1); races.push(swl('racerank',k+1,'',rid), swl('racesailed','1','',rid), swl('racename',lbl(r),'',rid), swl('racestart','||Place|Start 1|||0||0|0||||1','',rid)); });
  const subs={serevent:ev, servenue:c.name, sertitle:tit, scrdiscardlist:(stId?S.rules.etapa:S.rules.ranking).join(',')};
  const head=[]; (await swModelo()).split(/\r?\n/).forEach(l=>{ if(!l.trim()) return; const m=l.match(/^"([^"]*)","([^"]*)","([^"]*)","([^"]*)"$/);
    if(m&&m[1] in subs) head.push(swl(m[1],subs[m[1]],m[3],m[4])); else head.push(l);
    if(m&&m[1]==='scrcode'&&/^DPI1\|/.test(m[2])) [...pens.keys()].sort().forEach(cd=>{ const n=pens.get(cd), z=/^ZFP/.test(cd);
      head.push(swl('scrcode',m[2].replace(/^DPI1\|[^|]*\|[^|]*\|/,`${cd}|Fixed penalty|${n}|`).replace(/\|[^|]*$/,`|${z?'20% penalty under rule 30.2':'Scoring penalty under rule 44.3'} (+${n} pontos)`),m[3],m[4])); }); });
  const nome=(stId?`${nomeEtapa(st)} ${c.name}`.replace(' · ',' '):`${par?'Ranking PAR':'Ranking'} ${S.season} ${c.name}`).replace(/[\\/:*?"<>|]+/g,'-')+'.blw';
  return {nome, txt:[...head,...comps,...races,...res].join('\r\n')+'\r\n'}; }
/* Histórico → Sailwave: os pontos de cada regata ficam fixos (como foram publicados); códigos passam a «pontos à mão». */
async function blwHistTexto(hi,cid){
  const H=S.history&&S.history[hi], c=H&&H.classes.find(x=>x.id===cid); if(!c) return null;
  const parse=v=>{ if(Array.isArray(v)) return {p:parseFloat(String(v[0]).replace(',','.'))||0,code:v[1]||'',d:!!v[2]}; v=String(v||'').trim(); const d=v[0]==='('; const t=d?v.slice(1,-1):v, i=t.indexOf(' '); const p=parseFloat((i<0?t:t.slice(0,i)).replace(',','.'))||0; return {p,code:i<0?'':t.slice(i+1).trim(),d}; };
  const kDisc=(()=>{ const m={}; c.rows.forEach(r=>{ const k=r.r.filter(v=>String(v).startsWith('(')).length; m[k]=(m[k]||0)+1; }); return +Object.keys(m).sort((a,b)=>m[b]-m[a])[0]||0; })();
  const M=c.races.length, codes=new Set(), comps=[], res=[];
  c.rows.forEach((t,i)=>{ const cid2=String(i+1), [helm,crew]=String(t.name).split(' / ');
    comps.push(swl('comptotal',t.total,cid2), swl('compnett',t.nett,cid2), swl('comprank',t.rank,cid2), swl('compsailno',t.sail,cid2), swl('compclub',t.club,cid2));
    if((t.cats||[]).length) comps.push(swl('compdivision',t.cats.join(' / '),cid2));
    comps.push(swl('compexclude','0',cid2), swl('compalias','0',cid2), swl('compmedicalflag','0',cid2), swl('comphelmname',helm,cid2));
    if(crew) comps.push(swl('compcrewname',crew,cid2));
    comps.push(swl('comphigh','0',cid2));
    t.r.forEach((v,k)=>{ const rid=String(k+1), x=parse(v), rp=c.rows.filter(o=>parse(o.r[k]).p<x.p-1e-9).length+1;
      if(x.code){ codes.add(x.code); res.push(swl('rcod',x.code,cid2,rid)); }
      res.push(swl('rpts',swn(x.p),cid2,rid), swl('rpos',rp,cid2,rid), swl('rdisc',x.d?'1':'0',cid2,rid));
      if(!x.code) res.push(swl('rrecpos',Math.round(x.p),cid2,rid));
      res.push(swl('rrestyp',x.code?'3':'1',cid2,rid), swl('srat','0',cid2,rid), swl('rrset','1',cid2,rid)); }); });
  const races=[]; c.races.forEach((r,k)=>{ const rid=String(k+1); races.push(swl('racerank',k+1,'',rid), swl('racesailed','1','',rid), swl('racename',r,'',rid), swl('racestart','||Place|Start 1|||0||0|0||||1','',rid)); });
  const subs={serevent:`CAMPEONATO DO ALGARVE ${H.season} · RANKING FINAL`, servenue:c.name, sertitle:'CLASSIFICAÇÃO FINAL (HISTÓRICO)', scrdiscardlist:[...Array(M)].map((_,i)=>i===M-1?kDisc:0).join(',')};
  const head=[], vistos=new Set(); (await swModelo()).split(/\r?\n/).forEach(l=>{ if(!l.trim()) return; const m=l.match(/^"([^"]*)","([^"]*)","([^"]*)","([^"]*)"$/);
    if(m&&m[1] in subs){ head.push(swl(m[1],subs[m[1]],m[3],m[4])); return; }
    if(m&&m[1]==='scrcode'){ const cd=m[2].split('|')[0]; if(codes.has(cd)){ vistos.add(cd); head.push(swl('scrcode',m[2].replace(/^([^|]*)\|[^|]*\|[^|]*\|/,'$1|Set points by hand||'),m[3],m[4])); return; } }
    head.push(l); });
  [...codes].filter(cd=>!vistos.has(cd)).forEach(cd=>head.push(swl('scrcode',`${cd}|Set points by hand||Yes|Yes|||spare|spare|spare|spare|Yes|Yes|Yes|8||${cd}`,'8','')));
  return {nome:`Histórico ${H.season} ${c.name}`.replace(/[\\/:*?"<>|]+/g,'-')+'.blw', txt:[...head,...comps,...races,...res].join('\r\n')+'\r\n'}; }
function blwDescarregar(f){ if(!f) return; const txt=f.txt, b=new Uint8Array(txt.length);
  for(let i=0;i<txt.length;i++){ const ch=txt.charCodeAt(i); b[i]=ch<256?ch:63; }
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([b],{type:'application/octet-stream'})); a.download=f.nome; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },2000); }
async function exportBlw(clsId,stId,par){
  const f=await blwTexto(clsId,stId,par); if(!f) return; const txt=f.txt, nome=f.nome, b=new Uint8Array(txt.length);
  for(let i=0;i<txt.length;i++){ const ch=txt.charCodeAt(i); b[i]=ch<256?ch:63; }   // o Sailwave lê ISO-8859-1
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([b],{type:'application/octet-stream'})); a.download=nome; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },2000); }

/* ---------- PDF ---------- */
function pdfBtn(meta){ V.pdf=meta; if(CAP.downloads) return `<button class="sm pdfbtn" data-act="pdf" type="button">Descarregar PDF</button>`;
  const id=(S.pdfFiles||{})[pdfName(meta.file)];
  if(id&&/^[\w-]+$/.test(id)) return `<a class="pdflink" href="https://drive.google.com/file/d/${id}/view" target="_blank" rel="noopener">Abrir PDF ↗</a>`;
  return /^https:\/\//.test(S.pdfLink||'')?`<a class="pdflink" href="${esc(S.pdfLink)}" target="_blank" rel="noopener">PDF das classificações ↗</a>`:''; }
let PDFJS=null;
function loadScript(urls){ return new Promise((res,rej)=>{ let i=0; const next=()=>{ if(i>=urls.length) return rej(new Error('load')); const sc=document.createElement('script'); sc.src=urls[i++]; sc.onload=()=>res(); sc.onerror=()=>{ sc.remove(); next(); }; document.head.appendChild(sc); }; next(); }); }
function pdfLib(){ if(!PDFJS) PDFJS=(async()=>{
    if(!window.jspdf?.jsPDF) await loadScript(['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js']);
    if(!window.jspdf.jsPDF.API.autoTable) await loadScript(['https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js','https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js']);
    return window.jspdf.jsPDF; })().catch(e=>{ PDFJS=null; throw e; });
  return PDFJS; }
const cellTxt = (c,sep=' ') => [...c.childNodes].map(n=>n.textContent.trim()).filter(Boolean).join(sep);
const pdfName = t => t.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'')+'.pdf';
function tableData(table){
  const hc=[...table.tHead.rows[0].cells], head=hc.map(c=>cellTxt(c)), num=hc.map(c=>c.classList.contains('n'));
  const wide=head.length>11; return {head,num,body:[...table.tBodies[0].rows].map(r=>[...r.cells].map(c=>cellTxt(c,wide?'\n':' ')))};
}
function htmlTable(html){ const t=document.createElement('template'); t.innerHTML=html; return t.content.querySelector('table'); }
function buildPdf(jsPDF,M,{head,num,body}){
  const nc=head.length, wide=nc>11, nameIdx=head.findIndex(h=>h==='Atleta'||h==='Embarcação');
  const FIX={'Pos.':8,'Vela':16,'Clube':24,'Cat.':13,'Total':12,'Líq.':12,'Skipper':30,'Pontos':12,'Líquido':12};
  const fixed=head.reduce((a,h,i)=>a+(i===nameIdx?40:(FIX[h]||0)),0), nr=head.filter((h,i)=>i!==nameIdx&&!FIX[h]).length;
  const big=wide&&nr&&(297-24-fixed)/nr<6.5;
  const doc=new jsPDF({orientation:wide?'landscape':'portrait',unit:'mm',format:big?'a3':'a4'});
  const W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight();
  const rw=nr?Math.min(14,(W-24-fixed)/nr):0;
  try{ doc.addImage(S.logo,'PNG',12,8,24,14); }catch(e){}
  let lw=0; if(M.logo){ try{ const ip=doc.getImageProperties(M.logo), h=15, w=Math.min(26,h*ip.width/ip.height), hh=w<h*ip.width/ip.height?w*ip.height/ip.width:h; doc.addImage(M.logo,ip.fileType||'PNG',W-12-w,8+(15-hh)/2,w,hh); lw=w+4; }catch(e){ lw=0; } }
  doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(10,74,110); doc.text(`Campeonato do Algarve ${M.season||S.season}`,40,12.5);
  doc.setFontSize(11.5); doc.setTextColor(12,31,46); { let fs=11.5; while(fs>8&&doc.getTextWidth(M.title)>W-52-lw){ fs-=.5; doc.setFontSize(fs); } } doc.text(M.title,40,18.5); doc.setFontSize(11.5);
  doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(90,107,120); doc.text(doc.splitTextToSize(M.sub,W-52-lw),40,23.5);
  doc.autoTable({head:[head],body,startY:31,margin:{left:12,right:12,bottom:14},theme:'grid',
    styles:{font:'helvetica',fontSize:big?6.5:nc>24?6:nc>16?6.5:wide?7.2:8.5,cellPadding:wide?.8:1.3,lineColor:[217,226,232],lineWidth:.15,textColor:[12,31,46],overflow:'linebreak',valign:'middle'},
    headStyles:{fillColor:[10,74,110],textColor:255,fontStyle:'bold'},
    alternateRowStyles:{fillColor:[241,245,248]},
    columnStyles:Object.fromEntries(head.map((h,i)=>[i,{halign:num[i]?'right':'left',cellWidth:!wide?(i===nameIdx?'auto':'wrap'):i===nameIdx?'auto':(FIX[h]||rw)}])),
    didParseCell:d=>{ if(d.section==='head'&&num[d.column.index]) d.cell.styles.halign='right';
      if(d.section!=='body') return; const t=String(d.cell.raw||'');
      if(d.column.index===nameIdx||d.column.index===nc-1) d.cell.styles.fontStyle='bold';
      if(t.startsWith('(')) d.cell.styles.textColor=[140,150,160]; }});
  const n=doc.internal.getNumberOfPages(), when=new Date().toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  for(let i=1;i<=n;i++){ doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(90,107,120);
    doc.text(`Associação Regional de Vela do Sul · Campeonato do Algarve ${M.season||S.season} · gerado em ${when}`,12,H-7); doc.text(`Página ${i} de ${n}`,W-12,H-7,{align:'right'}); }
  return doc;
}
function btnDone(btn,label){ return t=>{ btn.textContent=t; setTimeout(()=>{ btn.textContent=label; btn.disabled=false; },3000); }; }
async function makePdf(btn){
  const M=V.pdf, table=document.querySelector('main table'); if(!M||!table||!CAP.downloads) return;
  const label=btn.textContent, done=btnDone(btn,label); btn.disabled=true; btn.textContent='A preparar…';
  let doc; try{ doc=buildPdf(await pdfLib(),M,tableData(table)); }catch(e){ console.log('pdf',e); return done('Sem ligação. Tente de novo.'); }
  try{ await CAP.downloads.save({filename:pdfName(M.file),data:doc.output('blob')}); done('Descarregado'); }
  catch(e){ done(e?.code==='declined'?label:'Não foi possível descarregar'); }
}
/* zip sem compressão (PDF já vem comprimido) */
const CRCT=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
function crc32(b){ let c=~0; for(let i=0;i<b.length;i++) c=CRCT[(c^b[i])&255]^(c>>>8); return (~c)>>>0; }
function zipStore(files){
  const enc=new TextEncoder(), parts=[], central=[]; let off=0;
  for(const f of files){ const nm=enc.encode(f.name), crc=crc32(f.data), sz=f.data.length;
    const h=new DataView(new ArrayBuffer(30)); h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(12,0x21,true); h.setUint32(14,crc,true); h.setUint32(18,sz,true); h.setUint32(22,sz,true); h.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(h.buffer),nm,f.data);
    const c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(14,0x21,true); c.setUint32(16,crc,true); c.setUint32(20,sz,true); c.setUint32(24,sz,true); c.setUint16(28,nm.length,true); c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),nm); off+=30+nm.length+sz; }
  const cs=central.reduce((a,b)=>a+b.length,0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
  return new Blob([...parts,...central,new Uint8Array(e.buffer)]);
}
/* PDFs públicos: gerados por quem edita, guardados como ficheiros da página */
function fnv(str){ let h=0x811c9dc5; for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,0x01000193); } return (h>>>0).toString(16); }
/* Etapa confirmada: só a ARVS a reabre, ou muda, apaga e acrescenta regatas (o servidor também recusa às outras contas) */
const TRANCADA='A etapa está confirmada: só a ARVS a pode reabrir ou mudar regatas.';
const etapaTrancada=st=>!!st&&!isAdmin()&&etapaConfirmada(st.id);
/* Último dia da prova (AAAA-MM-DD), ou '' se as datas não se perceberem */
function etapaFim(st){ const [a,b]=irDatasDaEtapa(st); if(!b) return a||''; if(b>=a) return b; const [y,m,dd]=b.split('-').map(Number); return `${m===12?y+1:y}-${String(m===12?1:m+1).padStart(2,'0')}-${String(dd).padStart(2,'0')}`; }
function confirmaTxt(st){ const f=etapaFim(st), n=((JURI.q&&JURI.q.pedidos)||[]).filter(x=>x.stage===st.id&&['recebido','agendado'].includes(x.estado)).length;
  return (f&&f>hojeISO()?`ATENÇÃO: a prova só acaba a ${irDM(f)}. Se ainda faltam regatas, não confirme já. `:'')+(n?`Há ${n===1?'1 pedido':n+' pedidos'} por decidir. `:'')+`Confirmar a etapa ${st.name}? Depois disto, só a ARVS a pode reabrir, ou mudar, apagar e acrescentar regatas.`; }
const etapaConfirmada=id=>{ const rs=S.races.filter(r=>r.stage===id); return rs.length>0&&rs.every(r=>r.status==='confirmada'); };
function pdfJobs(){
  const keep={route:V.route,rk:V.rk,stage:V.stage,cls:V.cls,cat:V.cat,hseason:V.hseason,hcls:V.hcls,hcat:V.hcat,pdf:V.pdf,etab:V.etab,etabStage:V.etabStage,etabPedido:V.etabPedido,dl:CAP.downloads}, jobs=[];
  const grab=fn=>{ V.pdf=null; const html=fn(); const tb=V.pdf&&htmlTable(html); if(tb&&V.pdf) jobs.push({M:V.pdf,data:tableData(tb)}); };
  CAP.downloads=CAP.downloads||{};
  try{
    for(const c of S.classes) for(const k of ['',...(c.cats||[])]){ V.cls=c.id; V.cat=k;
      // PDFs só de etapas confirmadas (todas as regatas «Confirmada»); com regatas provisórias não se gera nada
      for(const st of S.stages) if(S.races.some(r=>r.stage===st.id&&r.cls===c.id)&&etapaConfirmada(st.id)){ V.stage=st.id; V.etab='class'; V.etabStage=st.id; grab(viewEtapas); }   // a tabela só existe no separador «Classificações»
      const rk=S.races.filter(r=>r.cls===c.id&&pontua(stage(r.stage)));
      if(rk.length&&rk.every(r=>r.status==='confirmada')){ V.rk='ca'; grab(viewRanking); if(hasPar(c.id)&&S.races.some(r=>r.cls===c.id&&parStages().includes(r.stage))){ V.rk='par'; grab(viewRanking); } V.rk='ca'; } }
    V.cat='';
    V.hcat=''; (S.history||[]).forEach((H,hi)=>{ V.hseason=hi; [...H.classes,...(H.orc||[])].forEach(x=>{ V.hcls=x.id; grab(viewHistorico); }); });
  } finally { CAP.downloads=keep.dl; Object.assign(V,{route:keep.route,rk:keep.rk,stage:keep.stage,cls:keep.cls,cat:keep.cat,hseason:keep.hseason,hcls:keep.hcls,hcat:keep.hcat,pdf:keep.pdf,etab:keep.etab,etabStage:keep.etabStage,etabPedido:keep.etabPedido}); }
  jobs.forEach(j=>j.sig=fnv(JSON.stringify([j.M.title,j.M.sub,j.data.head,j.data.body])));
  return jobs;
}
function pdfPath(M){ const season=S.season.replace('/','-'), [t,a,b]=M.key.split(':');
  if(t==='et'){ const st=stage(a); return `${season}/${pontua(st)?'Etapa '+nEtapa(st):'Prova'} - ${st.name}/${pdfName(M.file)}`; }
  if(t==='rk') return `${season}/Ranking/${pdfName(M.file)}`;
  if(t==='rkpar') return `${season}/Ranking PAR/${pdfName(M.file)}`;
  return `${a.replace('/','-')}/${pdfName(M.file)}`; }
if(window.__CA_EXPORT) window.__caExport=async()=>{ await loadHistorico(); const jsPDF=await pdfLib(); return pdfJobs().map(j=>{ const u=new Uint8Array(buildPdf(jsPDF,j.M,j.data).output('arraybuffer')); let b=''; for(let i=0;i<u.length;i+=8192) b+=String.fromCharCode(...u.subarray(i,i+8192)); return {path:pdfPath(j.M),sig:j.sig,b64:btoa(b)}; }); };
/* PDFs no Drive: quem tem sessão gera no navegador e o Apps Script guarda na pasta pública (só os que mudaram) */
function u8b64(u){ let b=''; for(let i=0;i<u.length;i+=8192) b+=String.fromCharCode(...u.subarray(i,i+8192)); return btoa(b); }
let pdfTimer=null, pdfBusy=false, pdfAgain=false;
function pdfStatus(t){ V.pdfStatus=t; document.querySelectorAll('.pdfst').forEach(el=>el.textContent=t?' · '+t:''); }
function agendarPdfs(){ if(!CAP.gas||!CAP.code||V.role==='chegadas'||(V.role==='coach'&&!S.stages.some(ehCR))) return; clearTimeout(pdfTimer); pdfTimer=setTimeout(()=>publicarPdfsDrive(),4000); }
async function publicarPdfsDrive(){
  if(!CAP.gas||!CAP.code) return; if(pdfBusy){ pdfAgain=true; return; } pdfBusy=true; pdfStatus('A atualizar os PDFs no Drive…');
  try{
    try{ await loadHistorico(); }catch(e){}
    const r=JSON.parse(await gasCall('pdfsAssinaturas',CAP.code)); if(!r.ok) throw new Error(r.code);
    const jobs=pdfJobs().map(j=>Object.assign(j,{path:pdfPath(j.M)})).filter(j=>r.sigs[j.path]!==j.sig);
    if(!jobs.length){ pdfStatus('Os PDFs no Drive já estão atualizados.'); return; }
    const jsPDF=await pdfLib(); let n=0, err=[];
    for(let i=0;i<jobs.length;i+=6){
      const lote=jobs.slice(i,i+6).map(j=>({path:j.path,sig:j.sig,b64:u8b64(new Uint8Array(buildPdf(jsPDF,j.M,j.data).output('arraybuffer')))}));
      const q=JSON.parse(await gasCall('publicarPdfs',lote,CAP.code)); if(!q.ok) throw new Error(q.code);
      n+=q.feitos; err=err.concat(q.erros||[]); pdfStatus(`A atualizar os PDFs no Drive… ${n} de ${jobs.length}`); }
    pdfStatus(err.length?`PDFs atualizados: ${n}. Falharam ${err.length}.`:`PDFs no Drive atualizados (${n}).`); if(err.length) console.log('pdfs',err);
  }catch(e){ pdfStatus('Não foi possível atualizar os PDFs no Drive ('+String(e&&e.message||e)+').'); }
  finally{ pdfBusy=false; if(pdfAgain){ pdfAgain=false; agendarPdfs(); } }
}
async function exportZip(btn){
  const st=stage($('#pdfStage').value), withRk=$('#pdfRank').checked; if(!st||!CAP.downloads) return;
  const label=btn.textContent, done=btnDone(btn,label); btn.disabled=true; btn.textContent='A gerar PDFs…';
  const keep={cls:V.cls,cat:V.cat}, files=[];
  try{
    const jsPDF=await pdfLib();
    for(const c of S.classes){
      const cats=['',...(c.cats||[])]; V.cls=c.id;
      const T=etapaTable(c.id,st.id);
      if(T) for(const k of cats){ V.cat=k; const tb=htmlTable(resultTable(c.id,T,r=>'R'+r.n)); if(!tb) continue;
        const M={title:`${nomeEtapa(st)} · ${c.name}${k?' · '+k:''}`,sub:`${orgTxt(st)||'Clube a definir'} · ${st.dates||'datas a definir'} · Classificação ${stageStatusTxt(st).toLowerCase()} · ${T.races.length} regatas · ${T.discards} descarte(s)`,file:`${pontua(st)?'Etapa '+nEtapa(st)+' ':''}${st.name} ${c.name} ${k}`};
        files.push({name:pdfName(M.file),data:new Uint8Array(buildPdf(jsPDF,M,tableData(tb)).output('arraybuffer'))}); }
      const R=withRk&&pontua(st)&&rankingTable(c.id);
      if(R) for(const k of cats){ V.cat=k; const tb=htmlTable(resultTable(c.id,R,raceLabel)); if(!tb) continue;
        const prov=R.races.some(r=>r.status!=='confirmada');
        const M={title:`Ranking ${S.season} · ${c.name}${k?' · '+k:''}`,sub:`${R.races.length} ${UN_RK} · ${R.discards} descarte(s)${prov?' · * regata provisória, sujeita a protestos':''}`,file:`Ranking ${S.season} ${c.name} ${k}`};
        files.push({name:pdfName(M.file),data:new Uint8Array(buildPdf(jsPDF,M,tableData(tb)).output('arraybuffer'))}); }
    }
  }catch(e){ console.log('zip',e); Object.assign(V,keep); return done('Erro ao gerar. Tente de novo.'); }
  Object.assign(V,keep);
  if(!files.length) return done('Sem resultados nesta etapa');
  try{ await CAP.downloads.save({filename:pdfName(`PDFs ${st.name} ${S.season}`).replace(/\.pdf$/,'.zip'),data:zipStore(files)}); done(`${files.length} PDFs descarregados`); }
  catch(e){ done(e?.code==='declined'?label:'Não foi possível descarregar'); }
}
function viewRanking(){
  usaCls(clsCampeonato()); if(!hasPar(V.cls)) V.rk='ca';
  const cru=cruDe(V.cls); if(cru){ V.cat=cru.grupo(V.cat); if(V.cat==='cert'||V.cat==='open') V.cat=''; }
  const par=V.rk==='par', T=rankingTable(V.cls,par,V.cat); const c=cls(V.cls); V.pdf=null;
  const uns=cru?'barcos':'atletas', catN=cru?(V.cat?cru.nome(V.cat):''):V.cat;
  const prov=T&&T.races.some(r=>r.status!=='confirmada');
  const pn=etapas().filter(st=>st.par).map(st=>st.name), lbl=par?'Ranking PAR':'Ranking';
  const rkTabs=hasPar(V.cls)?`<div class="tabs" role="group" aria-label="Tipo de ranking"><button class="chip" data-rk="ca" aria-pressed="${!par}">Campeonato do Algarve</button><button class="chip" data-rk="par" aria-pressed="${par}">Ranking PAR (Provas de Apuramento Regional)</button></div>`:'';
  const parNote=par?`<p class="note">Conta só as etapas que são PAR Optimist: ${pn.length?esc(pn.join(', ')):'ainda nenhuma definida'}.</p>`:'';
  return `<section class="band"><div class="wrap"><h1>${lbl} ${esc(S.season)}</h1>${clsTabs(V.cls)}${rkTabs}${parNote}${catChips(V.cls)}
   ${T?`<div class="notebar"><p class="note">${esc(c.name)} · ${T.races.length} ${UN_RK} · ${T.rows.length} ${uns} · ${T.discards} descarte(s).${prov?' * Regata provisória, sujeita a protestos.':''}</p>${pdfBtn({title:`${lbl} ${S.season} · ${c.name}${catN?' · '+catN:''}`,sub:`${T.races.length} ${UN_RK} · ${T.rows.length} ${uns} · ${T.discards} descarte(s)${prov?' · * regata provisória, sujeita a protestos':''}`,file:`${lbl} ${S.season} ${c.name} ${catN}`,key:`${par?'rkpar':'rk'}:${c.id}:${V.cat}`})}${blwBtn({cls:V.cls,par})}</div>${resultTable(V.cls,T,raceLabel)}`:`<div class="empty">${par?'Ainda não há regatas em etapas PAR nesta época.':cru&&V.cat&&rankingTable(V.cls)?`Ainda não há provas em que o grupo «${esc(catN)}» se tenha formado.`:'Ainda não há regatas desta classe nesta época.'}</div>`}
   <p class="note" style="margin-top:16px">Pontuação pelo Apêndice A das Regras de Regata à Vela. Etapa: ${descTxt(S.rules.etapa)}. Ranking: ${descTxt(S.rules.ranking,UN_RK)}${MOD==='cru'?' (cada prova vale um resultado). Os barcos ORC Open não pontuam no ranking. Cada subgrupo conta só as provas em que teve 4 ou mais barcos':''}.</p></div></section>`;
}
/* ---------- Inscritos por etapa: todos os inscritos da época (e os novos), menos os retirados pelos treinadores ---------- */
const stageStarted = st => S.races.some(r=>r.stage===st.id);
/* Etapa que já passou: mais de 2 dias depois do último dia de regatas (o mesmo prazo do servidor). Anulada, de teste ou por confirmar, não prende as seguintes. */
function etapaPassou(st){ const D=diasEtapa(st).sort(), u=D[D.length-1]; if(!u) return false; const d=new Date(u+'T12:00'); d.setDate(d.getDate()+2); return hojeISO()>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function nextStage(){ const L=etapas(), i=L.findIndex(st=>!stageStarted(st)&&!etapaPassou(st)); if(i<0) return null;
  const prev=L.slice(0,i).filter(stageStarted); const last=prev[prev.length-1];
  if(last&&!etapaPassou(last)&&!S.races.filter(r=>r.stage===last.id).every(r=>r.status==='confirmada')) return null; return L[i]; }
/* Inscrições abertas: a etapa seguinte do campeonato e as provas fora do ranking ainda por começar. */
const abertas = () => [nextStage(), ...S.stages.filter(st=>st.prova&&!stageStarted(st)&&!etapaPassou(st))].filter(Boolean);
const slStage = () => { const L=abertas(); return L.find(x=>x.id===V.slStage)||L[0]||null; };
const isOut = (stId,eid) => !!((S.out||{})[stId]||{})[eid] || foraIdade(stId,eid);
const stageList = (stId,clsId) => (S.entries[clsId]||[]).filter(e=>!isOut(stId,e.id));
const sailAt = (e,stId) => (stId&&e.sailHist&&e.sailHist[stId])||e.sail;
const sailNum = x => { const m=String(x||'').match(/\d+/); return m?+m[0]:Infinity; };
const bySailClub = (a,b) => String(a.club).localeCompare(String(b.club))||(sailNum(a.sail)-sailNum(b.sail))||String(a.sail).localeCompare(String(b.sail))||String(a.name).localeCompare(String(b.name));
function listaInscritos(st,clsId){
  if(cruDe(clsId)) return CRU.lista(st.id,V.cat);
  const nx=nextStage(); if(!st.prova&&(!nx||nx.id!==st.id)){ const L0=etapas(), i=L0.indexOf(st), p=L0[i-1];
    return `<div class="empty">${p&&!stageStarted(p)?'A lista de inscritos desta etapa abre quando terminar a etapa anterior.':'A lista de inscritos abre quando a etapa anterior estiver confirmada.'}</div>`; }
  const yr=stageYear(st); let L=stageList(st.id,clsId).slice().sort(bySailClub);
  if(V.cat) L=L.filter(e=>entCats(clsId,e,yr).includes(V.cat));
  if(!L.length) return '<div class="empty">Ainda não há inscritos nesta classe.</div>';
  return `<div class="notebar"><p class="note"><b>Lista de inscritos</b> · ${L.length} atleta(s). Os treinadores podem corrigir em «A minha conta», em "Inscritos na etapa", até começar a primeira regata.</p></div>
   <div class="scroll"><table><thead><tr><th class="n">#</th><th>Vela</th><th class="stick">Atleta</th><th>Clube</th><th>Cat.</th></tr></thead><tbody>${L.map((e,i)=>`<tr><td class="n">${i+1}</td><td>${esc(e.sail)}</td><td class="stick big">${esc(e.name)}</td><td>${esc(e.club)}</td><td>${esc(entCats(clsId,e,yr).join(' · '))}</td></tr>`).join('')}</tbody></table></div>`;
}
const canStageList = st => isAdmin() || (V.role==='club' && (ehOrg(st,V.club) || !stageStarted(st)));
/* Confirmação das inscrições: o servidor diz se a janela de cada etapa está aberta (abre 7 dias antes do 1.º dia, fecha 1 h antes do 1.º sinal de advertência;
   a organização pode abrir/fechar à mão). Depois do fecho só a organização e a ARVS alteram. Sem resposta do servidor, vale a regra antiga (até à 1.ª regata). */
const CONF={c:null,busy:false,err:'',t:0};
function loadConf(){ if(CONF.busy||!CAP.gas||!CAP.code) return; CONF.busy=true; CONF.err='';
  gasCall('confEstado',CAP.code||'').then(t=>{ const r=JSON.parse(t); if(r.ok){ CONF.c=r.c; } else CONF.err='x'; }).catch(()=>{ CONF.err='x'; }).finally(()=>{ CONF.busy=false; CONF.t=Date.now(); render(); }); }
const confDe = st => (CONF.c&&CONF.c[st.id])||null;
const confAberta = st => { const j=confDe(st); return j?!!j.aberta:!stageStarted(st); };
/* Velas congeladas: do fecho até a etapa terminar. Não vale para a ARVS nem para o clube organizador dessa etapa. */
const velaGelada = () => !isAdmin() && !!CONF.c && S.stages.some(st=>CONF.c[st.id]&&CONF.c[st.id].gelada&&!orgDe(st));
const confFmt = x => x?`${x.slice(8,10)}/${x.slice(5,7)} às ${x.slice(11,16)}`:'';
const canOutEntry = (st,e) => isAdmin() || (V.role==='club' && (ehOrg(st,V.club) || (e.club===V.club && confAberta(st)))) || (isCoach() && e.club===V.club && (CAP.tcls||[]).includes(V.cls) && confAberta(st));
/* Treinador: um clube e as classes que treina (escolhidos pela ARVS em Utilizadores). Inscreve/retira os seus atletas nas etapas,
   vê os dados deles e os pedidos que os envolvem. Não tem os poderes do clube (chegadas, presenças, gestão da etapa). */
const isCoach = () => V.role==='coach';
const coachCls = () => clsCampeonato().filter(c=>(CAP.tcls||[]).includes(c.id));
function secInscEtapa(semTabs,semGravar){
  const st=slStage(), ab=abertas(), tbE=semTabs?'':slTabs(ab,st);
  if(!st) return '<div class="empty">Não há nenhuma etapa com inscrições abertas. A etapa seguinte abre quando a anterior estiver confirmada.</div>';
  const cs=isCoach()?coachCls().filter(c=>classesDe(st).includes(c)):null; if(cs&&!cs.length) return tbE+'<div class="empty">Não tem classes atribuídas nesta etapa. Fale com a ARVS.</div>';
  const CL=usaCls(cs||classesDe(st)); if(!CL.length) return tbE+'<div class="empty">Esta prova ainda não tem classes.</div>';
  const c=cls(V.cls), ents=S.entries[V.cls].slice().sort(bySailClub), yr=stageYear(st);
  const mine=e=>isAdmin()||e.club===V.club||(!cs&&ehOrg(st,V.club));
  const rows=ents.filter(mine), n=stageList(st.id,V.cls).length;
  return `${tbE}${clsTabs(V.cls,'data-cls',CL)}<div class="card"><h2>Inscritos na etapa · ${esc(st.name)}</h2>
   <p class="note">Estão inscritos todos os atletas da época nesta classe (${n} de ${ents.length}). Retire quem não vai a esta etapa e corrija o número de vela, se mudou de barco. A correção da vela vale desta etapa em diante. ${cs?(!confAberta(st)?'A confirmação desta etapa está fechada: já não pode alterar.':'Só altera os atletas do seu clube nas classes que treina, enquanto a confirmação estiver aberta.')+' Se um atleta mudou de barco, corrija aqui a vela: vale desta etapa em diante (as etapas já feitas ficam com a vela antiga). Para acrescentar um atleta novo, fale com o clube.':`Para acrescentar um atleta novo use o separador Inscritos. ${isAdmin()?'Pode alterar todos os clubes.':ehOrg(st,V.club)?'É o clube organizador: pode retirar qualquer atleta desta etapa e corrigir a vela de qualquer atleta (vale desta etapa em diante).':'Só altera os atletas do seu clube.'}`}</p>
   <div class="scroll"><table><thead><tr><th>Participa</th><th>Vela</th><th class="stick">Atleta</th><th>Clube</th><th>Cat.</th></tr></thead><tbody>
   ${rows.map(e=>{ const fi=foraIdade(st.id,e.id), ed=!fi&&canOutEntry(st,e), eds=ed&&canSail(st,e)&&!velaGelada(); return `<tr${isOut(st.id,e.id)?' class="mute"':''}><td><input type="checkbox" data-sl="${e.id}" data-f="in" ${isOut(st.id,e.id)?'':'checked'} ${ed?'':'disabled'} aria-label="participa">${fi?' <span class="mute" title="Passou da idade desta classe no ano desta etapa">fora de idade</span>':''}</td>
     <td>${eds?`<input class="sail" data-sl="${e.id}" data-f="sail" value="${esc(e.sail)}">`:esc(e.sail)}</td><td class="stick">${esc(e.name)}</td><td>${esc(e.club)}</td><td>${esc(entCats(V.cls,e,yr).join(' · '))}</td></tr>`; }).join('')}
   </tbody></table></div>
   ${semGravar?'':'<div class="row" style="margin-top:12px"><button class="pri" data-act="saveslist">Gravar inscritos na etapa</button></div><div class="nearmsg" data-near="slist"></div>'}</div>`;
}
/* Confirmação das inscrições (clubes, treinadores, ARVS): estado da janela, «Confirmo», painel da organização e a lista de inscritos da etapa */
const confClsDe=st=>{ const L=classesDe(st); return (isCoach()?coachCls().filter(c=>L.some(x=>x.id===c.id)):L.filter(c=>(S.entries[c.id]||[]).some(e=>e.club===V.club))).map(c=>c.id); };
const confDeCl=(j,k,c)=>(j&&j.okc&&j.okc[k]&&j.okc[k][c])||(j&&j.ok&&j.ok[k])||null;
function secConfirma(){
  const st=slStage(), ab=abertas();
  if(!st) return '<div class="empty">Não há nenhuma etapa com inscrições abertas. A etapa seguinte abre quando a anterior estiver confirmada.</div>';
  if(!CONF.c&&!CONF.err&&!CONF.busy) loadConf();
  const j=confDe(st), gere=isAdmin()||orgDe(st), pode=(V.role==='club'||isCoach())&&confClsDe(st).length>0, meuC=confClsDe(st);
  let est, fimC='';
  if(!j) est=CONF.err?'<div class="msg warn">Não foi possível ler o estado da confirmação. <button class="sm" data-act="confrel">Tentar de novo</button></div>':'<p class="mute">A carregar…</p>';
  else {
    const txt=j.man==='abre'?'<b>Aberta</b> pela organização.':j.man==='fecha'?'<b>Fechada</b> pela organização.'
      :j.auto?(j.aberta?`<b>Aberta</b> até ${confFmt(j.fecha)}.`:(CONF.c&&j.abre&&new Date().toISOString().slice(0,16)<j.abre?`<b>Ainda não abriu.</b> Abre a ${confFmt(j.abre)} e fecha a ${confFmt(j.fecha)}.`:`<b>Fechada</b> desde ${confFmt(j.fecha)}.`))
      :(j.aberta?'<b>Aberta</b> até começar a 1.ª regata (ainda não há Instruções de Regata publicadas com o programa).':'<b>Fechada</b>: a etapa já começou.');
    const clubes=[...new Set(classesDe(st).flatMap(c=>(S.entries[c.id]||[]).map(e=>e.club)))].filter(Boolean).sort((a,b)=>clubName(a).localeCompare(clubName(b),'pt'));
    const clsDoClube=k=>classesDe(st).filter(c=>(S.entries[c.id]||[]).some(e=>e.club===k)).map(c=>c.id);
    const nAtl=(k,c)=>Object.keys((((j&&j.atl)||{})[k]||{})[c]||{}).length;
    const estClube=k=>clsDoClube(k).map(c=>({c,o:confDeCl(j,k,c),a:nAtl(k,c)}));
    const nOk=clubes.filter(k=>estClube(k).every(x=>x.o)).length;
    est=`<div class="card"><h2>Confirmação das inscrições · ${esc(st.name)}</h2>
     <p>${txt}</p>
     <p class="note">Estão inscritos todos os atletas da época. Até ao fecho, o clube, o treinador e o atleta maior de idade podem corrigir o número de vela (vale desta etapa em diante) ou retirar quem não vai participar. Se não houver nada a alterar, está tudo correto. O fecho é 1 hora antes do sinal de advertência da 1.ª regata.${j.gelada&&!gere?' Neste momento as velas estão congeladas: só a organização as altera.':''}</p>
     ${gere?`<h3 style="margin:14px 0 6px">Estado por clube · ${nOk} de ${clubes.length} com todas as classes confirmadas</h3><div class="scroll"><table><thead><tr><th>Clube</th><th>Classes</th></tr></thead><tbody>${clubes.map(k=>`<tr><td>${esc(clubName(k))}</td><td>${estClube(k).map(x=>{ const at=x.a?` <span class="mute">(${x.a} atleta${x.a>1?'s':''})</span>`:''; return x.o?`<div>✓ ${esc(cls(x.c).name)}${at} · ${esc(confFmt(x.o.at))} · ${esc(x.o.by||'')}</div>`:`<div class="mute">${esc(cls(x.c).name)}${at} · sem confirmação do clube</div>`; }).join('')}</td></tr>`).join('')}</tbody></table></div>
      <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="sm ${j.man==='abre'?'pri':'ghost'}" data-act="confabre">Abrir agora</button><button class="sm ${j.man==='fecha'?'pri':'ghost'}" data-act="confecha">Fechar agora</button>${j.man?'<button class="sm ghost" data-act="confauto">Voltar ao horário automático</button>':''}<button class="sm ghost" data-act="confrel">Atualizar</button></div>`:''}</div>`;
  }
  if(j&&pode) fimC=`<div class="card"><h2>Confirmar</h2><p class="note">Confira a lista de cada classe (separadores acima). Se não houver nada a alterar, confirme. Se alterou alguma coisa, ao confirmar fica tudo gravado.</p>
    <div style="margin:6px 0">${meuC.map(c=>{ const o=confDeCl(j,V.club,c); return `<div>${o?'✓':'○'} <b>${esc(cls(c).name)}</b> · ${o?`confirmado a ${esc(confFmt(o.at))} por ${esc(o.by||'')}`:'por confirmar'}</div>`; }).join('')}</div>
    <div class="row" style="margin:8px 0;align-items:center;gap:10px"><button class="pri" data-act="confok" ${j.aberta?'':'disabled'}>Confirmo ${meuC.length>1?'as minhas '+meuC.length+' classes':'a '+esc(cls(meuC[0]).name)}</button></div><div class="nearmsg" data-near="conf"></div></div>`;
  return slTabs(ab,st)+est+secInscEtapa(true,!!fimC&&!(gere&&j&&!j.aberta))+fimC;
}
function slTabs(L,st){ return L.length>1?`<div class="tabs" role="group" aria-label="Etapa ou prova">${L.map(x=>`<button class="chip" data-slst="${x.id}" aria-pressed="${x.id===st.id}">${esc(x.name)}</button>`).join('')}</div>`:''; }
function readStageList(){ const st=slStage(); if(!st) return; S.out=S.out||{}; const o=S.out[st.id]=S.out[st.id]||{};
  document.querySelectorAll('[data-sl]').forEach(i=>{ if(i.disabled) return; const e=S.entries[V.cls].find(x=>x.id===i.dataset.sl); if(!e) return;
    if(i.dataset.f==='in'){ if(i.checked) delete o[e.id]; else o[e.id]=true; }
    else if(i.dataset.f==='sail') mudaVela(e,i.value.trim()); });
  if(!Object.keys(o).length) delete S.out[st.id]; }
function viewEtapas(){
  if(!stage(V.stage)) V.stage=(S.stages[0]||{}).id;
  if(!stage(V.stage)) return '<section class="band"><div class="wrap"><h1>Etapas</h1><div class="empty">Ainda não há etapas nesta época.</div></div></section>';
  const st=stage(V.stage), CL=usaCls(classesDe(st)); const cru=cruDe(V.cls); if(cru) V.cat=cru.grupo(V.cat);
  const T=etapaTable(V.cls,V.stage,V.cat); V.pdf=null; const c=cls(V.cls);
  const uns=cru?'barcos':'atletas', catN=cru?(V.cat?cru.nome(V.cat):''):V.cat;
  const lg=st.club&&Object.assign({},LOGO_BASE,S.logos||{})[st.club];
  const logoBox=lg?`<figure class="stagelogo"><img src="${lg}" alt="Logótipo ${esc(clubName(st.club))}" width="112" height="112"><figcaption>${esc(clubName(st.club))}</figcaption></figure>`:'';
  return `<section class="band"><div class="wrap"><div class="stagehead"><div class="sh-main"><h1>Etapas</h1>
   <div class="tabs" role="group" aria-label="Etapa">${S.stages.filter(pontua).map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${nEtapa(s)}. ${esc(s.name)}</button>`).join('')}</div>
   ${S.stages.some(s=>s.prova)?`<div class="tabs" role="group" aria-label="Provas fora do ranking" style="margin-top:-4px"><span class="mute" style="align-self:center;font-size:13px">Fora do ranking:</span>${S.stages.filter(s=>s.prova).map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)}</button>`).join('')}</div>`:''}
   <p class="note">${esc(orgTxt(st))} · ${esc(st.dates||'datas a definir')} ${st.prova?'· não pontua para o ranking':st.par?'· conta como PAR (Optimist Infantil e Juvenil)':''} · <span class="badge ${stageStatus(st)}">${esc(stageStatusTxt(st))}</span></p>${fotosDe(st)?`<p style="margin:8px 0 14px">${fotosBt(st,'btn fotosbt','Fotos da prova')}</p>`:''}</div>${cartazBt(st)||logoBox?`<div class="sh-lado">${cartazBt(st,' fl')}${logoBox}</div>`:''}</div>${patSiteHtml(st)}
   ${cardSinais(st)}${podeSinal(st)?`<p style="margin:-6px 0 10px"><button class="sm ghost" data-act="sinir">Gerir sinais (içar, arriar, cancelar) →</button></p>`:''}
   ${(()=>{ if(V.etabStage!==st.id){ V.etabStage=st.id; V.etab=V.etabPedido||etabInicial(st); V.etabPedido=null; } const nv=novosQuadro(st);
     return `<div class="tabs etabs" role="tablist" aria-label="Secções da etapa">${[['class','Classificações'],['quadro','Quadro Oficial de Avisos'+(nv&&V.etab!=='quadro'?` · ${nv} novo${nv>1?'s':''}`:'')],['pedidos','Pedidos']].map(([k,n])=>`<button class="tab" role="tab" data-etab="${k}" aria-pressed="${V.etab===k}">${n}</button>`).join('')}${btnProtestar(st)}</div>`; })()}
   ${V.etab==='quadro'?`${(()=>{ setTimeout(()=>lidoMarca(st.id),0); return ''; })()}${cardDecisao(st)}<div class="card noticecard"><h2>Quadro Oficial de Avisos · ${esc(st.name)}</h2>${cardDocsEtapa(st)}<h3 style="margin-top:4px">Avisos</h3>${noticeList(sortedNotices(n=>n.stage===st.id||!n.stage),false)}</div>${cardJuriPublico(st,'quadro')}`
    :V.etab==='pedidos'?cardPedidosEtapa(st)
    :`${clsTabs(V.cls,'data-cls',CL)}${catChips(V.cls)}${T&&podeWa(st.id)?`<p>${waLink(st.id,['Classificações ('+stageStatusTxt(st).toLowerCase()+') disponíveis.'],'resultados','Enviar classificações para o WhatsApp')}</p>`:''}${T?`<div class="notebar"><p class="note">${T.races.length} regatas · ${T.rows.length} ${uns} · ${T.discards} descarte(s).</p>${pdfBtn({logo:lg||'',title:`${nomeEtapa(st)} · ${c.name}${catN?' · '+catN:''}`,sub:`${orgTxt(st)||'Clube a definir'} · ${st.dates||'datas a definir'} · Classificação ${stageStatusTxt(st).toLowerCase()} · ${T.races.length} regatas · ${T.rows.length} ${uns} · ${T.discards} descarte(s)`,file:`${pontua(st)?'Etapa '+nEtapa(st)+' ':''}${st.name} ${c.name} ${catN}`,key:`et:${st.id}:${c.id}:${V.cat}`})}${blwBtn({cls:V.cls,stage:st.id})}</div>${resultTable(V.cls,T,r=>'R'+r.n)}${temposRegatas(V.cls,T)}`:!stageStarted(st)?listaInscritos(st,V.cls):`<div class="empty">${esc((cru&&cru.semGrupo(st.id,V.cat))||st.note||'Sem resultados desta classe nesta etapa.')}</div>`}`}</div></section>`;
}
/* Separadores da etapa: abre no «Quadro Oficial de Avisos» quando há novidades de hoje (dia de prova), senão nas classificações. */
function novosQuadro(st){ const lim=lidoRef(st.id), rec=x=>{ const t=new Date(x||0).getTime(); return t>lim; };
  return sortedNotices(n=>n.stage===st.id).filter(n=>rec(n.at)).length+docsEtapa(st).filter(d=>rec(d.at)).length; }
function etabInicial(st){ const hoje=hojeISO(); return (novosQuadro(st)||prazosHoje(JURI.q&&JURI.q.prazos,st.id).length||S.races.some(r=>r.stage===st.id&&r.dia===hoje))?'quadro':'class'; }
function viewHistorico(){
  if(!S.history){
    if(!HIST.err) loadHistorico().then(()=>{ if(V.route==='historico') render(); },()=>{ if(V.route==='historico') render(); });
    return `<section class="band"><div class="wrap"><h1>Histórico</h1><div class="empty">${HIST.err?'Não foi possível carregar o histórico. <button type="button" class="linkbtn" data-act="histretry">Tentar de novo</button>':'A carregar o histórico…'}</div></div></section>`; }
  const H=S.history[V.hseason]; if(!H) return '<section class="band"><div class="wrap"><div class="empty">Sem histórico.</div></div></section>';
  const tabs=[...H.classes.map(c=>({id:c.id,name:c.name})),...(H.orc||[]).map(o=>({id:o.id,name:o.name}))];
  if(!V.hcls||!tabs.some(t=>t.id===V.hcls)) V.hcls=tabs[0].id;
  let body='';
  const hc=H.classes.find(c=>c.id===V.hcls), ho=(H.orc||[]).find(o=>o.id===V.hcls); V.pdf=null;
  /* Categorias da classe nessa época (ex.: Feminino, Sub 11, Master): chips como no ranking atual; a ordem segue a da classe atual */
  const hcats=hc?(()=>{ const u=[...new Set(hc.rows.flatMap(r=>r.cats||[]))].filter(Boolean), ord=(cls(hc.id)||{}).cats||[]; return u.sort((a,b)=>{ const x=ord.indexOf(a), y=ord.indexOf(b); return (x<0?99:x)-(y<0?99:y)||String(a).localeCompare(String(b),'pt'); }); })():[];
  if(V.hcat&&!hcats.includes(V.hcat)) V.hcat='';
  const hrows=hc?(V.hcat?hc.rows.filter(r=>(r.cats||[]).includes(V.hcat)):hc.rows):[];
  const hchips=hcats.length?`<div class="tabs" role="group" aria-label="Categoria"><button class="chip" data-hcat="" aria-pressed="${!V.hcat}">Geral</button>${hcats.map(k=>`<button class="chip" data-hcat="${esc(k)}" aria-pressed="${V.hcat===k}">${esc(k)}</button>`).join('')}</div>`:'';
  const hname=(hc||ho)?.name||'', hb=x=>`<div class="notebar">${x}${pdfBtn({season:H.season,title:`Ranking final · ${hname}${V.hcat?' · '+V.hcat:''}`,sub:x.replace(/<[^>]+>/g,''),file:`Ranking final ${H.season} ${hname}${V.hcat?' '+V.hcat:''}`,key:`h:${H.season}:${V.hcls}${V.hcat?':'+V.hcat:''}`})}${hc&&hc.unit!=='provas'&&isAdmin()&&CAP.code?`<button class="sm ghost" data-act="blwh" data-bh="${V.hseason}" data-bhc="${esc(hc.id)}" type="button" title="Ficheiro para abrir no Sailwave">Sailwave (.blw)</button>`:''}</div>`;
  if(hc) body=`${hb(`<p class="note">${hrows.length} atletas${V.hcat?' ('+esc(V.hcat)+')':''} · ${hc.races.length} ${hc.unit||'regatas'} · classificação final${hc.unit?'':' (Sailwave)'}.</p>`)}<div class="scroll"><table><thead><tr><th class="n">${V.hcat?'Cat.':'Pos.'}</th>${V.hcat?'<th class="n">Geral</th>':''}<th class="stick">Atleta</th><th>Vela</th><th>Clube</th><th>Cat.</th>${hc.races.map(r=>`<th class="n">${esc(r)}</th>`).join('')}<th class="n">Total</th><th class="n">Líq.</th></tr></thead><tbody>
    ${hrows.map((r,i)=>`<tr class="${(V.hcat?i+1:r.rank)<=3?'top3':''}"><td class="n pos">${V.hcat?i+1:r.rank}</td>${V.hcat?`<td class="n">${r.rank}</td>`:''}<td class="stick big">${esc(r.name)}</td><td>${esc(r.sail)}</td><td>${esc(r.club)}</td><td>${esc(r.cats.join(' · '))}</td>${r.r.map(x=>{ if(typeof x==='string'){ const d=x[0]==='(', t=d?x.slice(1,-1):x, i=t.indexOf(' '); x=[i<0?t:t.slice(0,i), i<0?'':t.slice(i+1), d]; } return `<td class="r ${x[2]?'d':''}">${x[2]?'('+esc(x[0])+')':esc(x[0])}${x[1]?`<span class="c">${esc(x[1])}</span>`:''}</td>`; }).join('')}<td class="n">${esc(r.total)}</td><td class="n big">${esc(r.nett)}</td></tr>`).join('')}</tbody></table></div>`;
  if(ho) body=`${hb(`<p class="note">${ho.rows.length} embarcações · ${ho.provas.length} provas · ${esc(ho.name)}.</p>`)}<div class="scroll"><table><thead><tr><th class="n">Pos.</th><th class="stick">Embarcação</th><th>Clube</th><th>Skipper</th>${ho.provas.map(p=>`<th class="n">${esc(p)}</th>`).join('')}<th class="n">Total</th><th class="n">Líq.</th></tr></thead><tbody>
    ${ho.rows.map((r,i)=>`<tr class="${i<3?'top3':''}"><td class="n pos">${i+1}</td><td class="stick big">${esc(r.boat)}</td><td>${esc(r.club)}</td><td>${esc(r.skipper)}</td>${r.cells.map(c=>`<td class="r ${c.disc?'d':''}">${c.disc?'('+fmt(c.v)+')':fmt(c.v)}${(c.code||(c.dnc?'DNC':''))?`<span class="c">${esc(c.code||'DNC')}</span>`:''}</td>`).join('')}<td class="n">${fmt(r.total)}</td><td class="n big">${fmt(r.nett)}</td></tr>`).join('')}</tbody></table></div>`;
  return `<section class="band"><div class="wrap"><h1>Histórico</h1>
   <div class="tabs" role="group" aria-label="Época">${S.history.map((h,i)=>`<button class="tab" data-hseason="${i}" aria-pressed="${i===V.hseason}">${esc(h.season)}</button>`).join('')}</div>
   <div class="tabs" role="group" aria-label="Classe">${tabs.map(t=>`<button class="tab" data-hcls="${t.id}" aria-pressed="${t.id===V.hcls}">${esc(t.name)}</button>`).join('')}</div>${H.fotos?`<div class="row" style="gap:8px;flex-wrap:wrap;margin:0 0 12px">${Object.entries(H.fotos).map(([n,u])=>fotosLk(u,n,'btn fotosbt','Fotos · '+esc(n))).join('')}</div>`:''}${hchips}${body}</div></section>`;
}

/* ---------- área reservada ---------- */
const isAdmin = () => V.role==='admin';
const canStage = st => isAdmin() || (V.role==='club' && ehOrg(st,V.club));
const isChegadas = () => V.role==='chegadas';
const canRes = st => canStage(st) || ehCR(st) || (isChegadas() && st.id===CAP.etapa); // chegadas: ARVS, clube organizador e Comissão de Regatas da etapa
const canSail = (st,e) => canEntry(e) || (V.role==='club' && ehOrg(st,V.club));
const listaPropriaMinha = () => { const c=cls(V.cls); return V.role==='club' && !!c && !!c.prova && ehOrg(stage(c.prova),V.club); };
const canEntry = e => isAdmin() || listaPropriaMinha() || (V.role==='club' && e.club===V.club) || (isCoach() && e.club===V.club && (CAP.tcls||[]).includes(V.cls));
/* Abas em duas linhas pela ordem de uso: «Preparar a etapa» e «Dia da prova». rows=[[titulo,[[chave,texto],...]],...]; extra=abas soltas à direita */
function tabRows(rows,sec,extra){ const btn=([k,t])=>`<button class="tab" data-sec="${k}" aria-pressed="${k===sec}">${t}</button>`;
  rows=rows.filter(r=>r[1].length);
  return `<div class="tabrows" role="group" aria-label="Secção">${rows.map(([n,l],i)=>`<div class="tabrow"><span class="tabrow-n">${esc(n)}</span><div class="tabs">${l.map(btn).join('')}${i===rows.length-1&&extra&&extra.length?extra.map(x=>`<span class="tabeu">${btn(x)}</span>`).join(''):''}</div></div>`).join('')}</div>`; }
function viewClubes(){
  if(V.role==='public') return CAP.gas?viewLogin():viewInicio();
  if(V.role==='pending'||V.role==='editor') return viewPedido();
  if(V.minha&&CAP.code&&!isChegadas()) return viewMinhaConta();
  if(isChegadas()) return viewChegadas();
  { const P=papeis(); if(P.length>1){ if(!P.some(([k])=>k===V.vista)) V.vista=V.role==='coach'?'treinador':'oficial';
    if(V.vista==='atleta'&&!/^eu/.test(V.sec||'')) V.sec='eu';
    const h=V.vista==='atleta'?viewAtleta():V.vista==='treinador'?(V.role==='coach'?viewTreinador():viewTreinReq()):viewJuri();
    return h.replace('<div class="wrap">','<div class="wrap">'+rolBar(P)); } }
  if(temAtleta()&&/^eu/.test(V.sec||'')) return viewAtleta();
  if(V.role==='juiz') return viewJuri();
  if(isCoach()) return viewTreinador();
  if(isAthlete()) return viewAtleta();
  const nreg=regsVisible().length;
  /* «Inscrições por verificar» (Google Forms, já fechados): o separador só aparece se ainda houver alguma pendente */
  const _reg=nreg?[['online',`Inscrições por verificar (${nreg})`]]:[]; if(V.sec==='online'&&!nreg) V.sec='inscritos';
  const tabs=[['chegadas','Chegadas'],['presencas','Presenças'],['slist','Inscritos na etapa'],['inscritos','Inscritos'],..._reg];
  if(temAnteriores()) tabs.splice(3,0,['anteriores','Inscrição rápida']);
  if(CAP.gas) tabs.push(['docsp','Documentos das etapas'],['juri','Comissões e pedidos']);
  if(CAP.gas&&!isAdmin()&&S.stages.some(podeSinal)) tabs.splice(1,0,['sinais','Sinais em terra']);
  if(!isAdmin()&&MOD==='cru'&&temAdrTab()) tabs.push(['adr','Anúncio de Regata']); if(!isAdmin()&&temIRtab()) tabs.push(['ir','Instruções de Regata']);
  if(!isAdmin()&&temAvctab()) tabs.push(['avc','Avisos aos concorrentes']);
  if(isAdmin()){ tabs.push(['admin','Administração']); if(CAP.gas) tabs.push(['users','Utilizadores']); }
  if(temAtleta()) tabs.push(['eu',EU_TXT()]);
  const myStages=S.stages.filter(canRes);
  if(!myStages.some(s=>s.id===V.stage) && myStages.length && ['chegadas'].includes(V.sec)) V.stage=myStages[0].id;
  const _pr=[..._reg]; if(temAnteriores()) _pr.push(['anteriores','Inscrição rápida']); _pr.push(['inscritos','Inscritos']); if(CAP.gas) _pr.push(['conf','Confirmação de inscrições']);
  if(MOD==='cru'&&temAdrTab()) _pr.push(['adr','Anúncio de Regata']); if(temIRtab()) _pr.push(['ir','Instruções de Regata']); if(CAP.gas) _pr.push(['docsp','Documentos das etapas']); 
  const _dp=[]; if(CAP.gas&&S.stages.some(podeSinal)) _dp.push(['sinais','Sinais em terra']); _dp.push(['chegadas','Chegadas']); if(CAP.gas&&(isAdmin()||S.stages.some(orgDe))) _dp.push(['hlim','Hora limite protestos']);
  if(temAvctab()) _dp.push(['avc','Avisos aos concorrentes']); if(CAP.gas) _dp.push(['juri','Comissões e pedidos']);
  const rowsClube=[...(CAP.gas?[['O meu clube',[...(MOD==='cru'?[]:[['treins',isAdmin()?'Treinadores':'Treinadores do meu clube']]),...(MOD==='cru'&&!CAP.cruAcesso?[['cgest','Gestores de cruzeiros']]:[]),['cpat','Patrocinadores'],['catletas',MOD==='cru'?'Embarcações':'Atletas'],...(isAdmin()?[]:[['rankings',RK_CLUBES?'Rankings e provas':'Provas do clube']])]]]:[]),['Preparar a etapa',_pr],['Dia da prova',_dp]];
  /* ARVS: grupos por competência, cada um com os mesmos separadores (linhas, nomes e ordem) da conta que faz essa função:
     Clubes = conta de clube; Comissão de Regatas e Comissão de Protestos = conta de oficial; Administração = só ARVS */
  let grupos=null, subtabs='', linhas=null, comSt=null, com='';
  if(isAdmin()){
    const g=CAP.gas;
    if(V.sec==='cr_av') V.sec='adm_avisos';
    const rowsAdm=[['Administração',[['admin','Acessos'],['adm_rk','Rankings'],['adm_cal','Calendário e regras'],['adm_cls','Classes e escalões'],['adm_docs','Links, documentos e PDFs'],['adm_avisos','Quadro de avisos'],...(g?[['users','Utilizadores'],['adm_epoca','Fechar época']]:[])]]];
    grupos=[['clubes','Clubes','inscritos',rowsClube],['cr','Comissão de Regatas',g?'cr_ped':'cr_chegadas',linhasCom('cr_',true,false,true)],
      ...(g?[['cp','Comissão de Protestos','cp_ped',linhasCom('cp_',false,true,true)]]:[]),['adm','Administração','admin',rowsAdm]];
    if(temAtleta()) grupos.push(['eu',EU_TXT(),'eu',[[EU_TXT(),[['eu',EU_TXT()]]]]]);
    const temK=([,,,r])=>r.some(([,l])=>l.some(([k])=>k===V.sec));
    if(!grupos.some(temK)) V.sec='admin';
    const ga=grupos.find(temK);
    if(ga[0]==='adm') subtabs=`<div class="subtabs" role="group" aria-label="${esc(ga[1])}">${rowsAdm[0][1].map(([k,x])=>`<button class="tab" data-sec="${k}" aria-pressed="${V.sec===k}">${x}</button>`).join('')}</div>`;
    else if(ga[0]!=='eu') linhas=ga[3];
    if(ga[0]==='cr'||ga[0]==='cp'){ com=ga[0];
      if(!V.jIni||!stage(V.stage)){ const nx=nextStage()||S.stages[0]; if(nx) V.stage=nx.id; V.jIni=true; }
      comSt=S.stages.find(x=>x.id===V.stage)||S.stages[0]; }
  }
  if(V.sec==='presencas') V.sec='inscritos'; if(V.sec==='slist') V.sec='conf'; /* «Presenças» retirada; «Inscritos na etapa» passou a «Confirmação de inscrições» */
  let body='';
  if(com) body=comSt?corpoCom(comSt,V.sec.slice(3),com):'<div class="empty">Ainda não há etapas.</div>'; else if(V.sec==='treins'&&CAP.gas) body=secTreins(); else if(V.sec==='catletas'&&CAP.gas) body=MOD==='cru'?secBarcosClube():secAtletasClube(); else if(V.sec==='cgest'&&CAP.gas&&MOD==='cru'&&!CAP.cruAcesso) body=secGestores(); else if(V.sec==='cpat'&&temPatTab()) body=secPatrocinadores(); else if(V.sec==='hlim'&&CAP.gas) body=secHoraLimite(isAdmin()?()=>true:orgDe,false); else if(V.sec==='adm_avisos') body=secNotices(); else if(V.sec==='adm_cal') body=secAdmin('cal'); else if(V.sec==='adm_cls'&&isAdmin()) body=secClasses(); else if(V.sec==='adm_docs') body=secAdmin('docs'); else if(V.sec==='adm_rk'&&isAdmin()) body=secRankings(); else if(V.sec==='rankings'&&V.role==='club') body=secRankings(); else if(V.sec==='adm_epoca'&&isAdmin()) body=secEpoca(); else if(V.sec==='anteriores') body=secAnteriores();
  else if(V.sec==='avc'&&temAvctab()) body=secAvc(); else if(V.sec==='adr'&&temAdrTab()) body=secAdR(); else if(V.sec==='ir'&&temIRtab()) body=MOD==='cru'?secIdR():secIR(); else if(V.sec==='sinais') body=secSinais(); else if(V.sec==='chegadas') body=secChegadas(); else if(V.sec==='presencas') body=secPresencas(); else if(V.sec==='inscritos') body=secInscritos(); else if(V.sec==='conf') body=secConfirma(); else if(V.sec==='online') body=secOnline(); else if(V.sec==='docsp') body=secDocsDaEtapa(canDocs); else if(V.sec==='juri') body=cardNomeacoes(true)+secJuriGest(()=>true,false,undefined,true); else if(V.sec==='users'&&isAdmin()) body=secOficPend()+secUsers(); else body=secAdmin('acessos');
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1><p class="note" style="margin-bottom:14px">${isAdmin()?'Administração ARVS':'Clube: '+esc(clubName(V.club))}${fotoOn()?'':' · leitura de fotografias indisponível nesta vista'}</p>
   ${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}${com?'':draftBanner()}
   ${grupos?`<div class="tabs" role="group" aria-label="Grupo">${grupos.map(([,n,def,r])=>`<button class="tab" data-sec="${def}" aria-pressed="${r.some(([,l])=>l.some(([k])=>k===V.sec))}">${n}</button>`).join('')}</div>${subtabs}${comSt&&S.stages.length>1?stageSelect(()=>true):''}${linhas?tabRows(linhas,V.sec):''}`:tabRows(rowsClube,V.sec,temAtleta()?[['eu',EU_TXT()]]:[])}${body}</div></section>`;
}
/* Separadores de uma comissão (CR e/ou CP). A conta de oficial usa-os sem prefixo; a ARVS com «cr_» ou «cp_».
   Assim a ARVS vê sempre os mesmos separadores que a comissão. */
function linhasCom(px,cr,cp,ir){ const g=CAP.gas, ofic=!px;
  const k={conf:'j_conf',insc:'j_insc',ir:'j_ir',adr:'j_adr',docs:'j_docs',sinais:'sinais',chegadas:'chegadas',hlim:'j_hlim',ped:'juri',agua:'j_agua',avc:'j_avc'};
  const t=(n,l)=>[ofic?k[n]:px+n,l], so=(c,...x)=>c?x:[];
  return [['Preparar a etapa',[...so(g,t('conf','Conflitos de interesse')),t('insc','Inscritos'),...so(g&&ir&&MOD==='cru',t('adr','Anúncio de Regata')),...so(g&&ir,t('ir','Instruções de Regata')),...so(g,t('docs','Documentos'))]],
    ['Dia da prova',[...so(cr,t('sinais','Sinais em terra'),t('chegadas','Chegadas')),...so(g,t('hlim','Hora limite protestos'),t('ped','Pedidos')),...so(g&&cp,t('agua','Na água')),...so(g,t('avc','Avisos aos concorrentes'))]]]; }
/* Conteúdo de cada separador de comissão, igual para oficiais e ARVS. com ('cr'/'cp') só é usado pela ARVS, que recebe todos os pedidos. */
function corpoCom(st,n,com){
  const so=s=>s.id===st.id;
  if(n==='agua'||n==='conf') return !JURI.full?(loadPedidos(),'<p class="mute">A carregar…</p>'):JURI.full.err?`<div class="msg err">Não foi possível ler os dados (${esc(JURI.full.err)}).</div>`:(n==='agua'?cardOTW(st):cardConflitos(st))+'<div class="row" style="margin-top:10px"><button class="ghost sm" data-act="pedreload">Atualizar</button></div>';
  if(n==='hlim') return secHoraLimite(so,true);
  if(n==='chegadas') return draftBanner()+secChegadas(true);
  if(n==='sinais') return secSinais(!!com);
  if(n==='adr') return secAdR(so);
  if(n==='ir') return MOD==='cru'?secIdR(so):secIR(so);
  if(n==='avc') return secAvc(so);
  if(n==='docs') return secDocsDaEtapa(so,true);
  if(n==='insc') return `<div class="card"><h2>Atletas inscritos</h2><p class="note">Só para consulta. A data de nascimento completa só se vê com sessão iniciada.</p>${clsTabs(V.cls,'data-cls',usaCls(classesDe(st)))}${tabAtletasLeitura(V.cls)}</div>`;
  return secJuriGest(so,true,com)+(com&&JURI.full&&!JURI.full.err?cardAvisosWa(juriStage(st.id)):''); }
/* Uma conta pode ter vários papéis (oficial, treinador, atleta): a barra «Vista» escolhe qual se mostra, cada um com as suas opções */
const papeis = () => { const P=[]; if(V.role==='juiz'||(V.role==='coach'&&Object.keys(CAP.nom||{}).length>0)) P.push(['oficial','Oficial']); if(V.role==='coach'||V.role==='juiz') P.push(['treinador','Treinador']); if(temAtleta()) P.push(['atleta',MOD==='cru'?'Atleta Cruzeiro':'Atleta']); return P; };
const rolBar = P => `<div class="tabs" role="group" aria-label="Vista" style="margin-bottom:12px"><span class="mute" style="align-self:center;margin-right:8px;font-weight:700">Vista:</span>${P.map(([k,l])=>`<button class="tab" data-vista="${k}" aria-pressed="${k===V.vista}">${l}</button>`).join('')}</div>`;
function viewTreinReq(){ return `<section class="band"><div class="wrap"><h1>Treinador</h1><p class="note" style="margin-bottom:14px">${esc(CAP.me||'')}</p>${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}${secTreinMeu()}</div></section>`; }
function viewTreinador(){
  if(MOD==='cru') return `<section class="band"><div class="wrap"><h1>A minha conta</h1>${TR_LIG}<p class="note" style="margin-top:10px">A inscrição de barcos nos cruzeiros está em preparação.</p></div></section>`;
  const cs=coachCls(), temNom=Object.keys(CAP.nom||{}).length>0;
  const tabs=[['slist','Confirmação de inscrições'],['atletas','Os meus atletas'],['juri','Pedidos e comissões'],['meu','O meu clube']];
  if(temAnteriores()) tabs.splice(2,0,['anteriores','Inscrição rápida']);
  if(!tabs.some(([k])=>k===V.sec)) V.sec='slist';
  let body='';
  if(V.sec==='slist') body=secConfirma(); else if(V.sec==='chegadas') body=draftBanner()+secChegadas(); else if(V.sec==='sinais') body=secSinais(); else if(V.sec==='meu') body=secTreinMeu(); else if(V.sec==='atletas') body=secAtletasTr(); else if(V.sec==='anteriores') body=secAnteriores(); else if(V.sec==='docsp') body=secDocsDaEtapa(isJuizDe);
  else body=`<p class="note" style="margin-bottom:10px">Aqui aparecem os pedidos (protestos, reparações, revisões, perguntas, declarações, substituições de equipamento) que envolvem os atletas do ${esc(clubName(V.club))} nas classes que treina, com o estado, as audiências e as decisões. O contacto aparece quando o pedido foi entregue por um atleta seu. Para entregar um pedido de um atleta seu (os dados vêm da inscrição) ou uma pergunta em seu nome, use «Entregar pedido ou pergunta» na página da etapa, separador «Pedidos».</p>`+secJuriGest(()=>true);
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1><p class="note" style="margin-bottom:14px">Treinador · ${esc(CAP.me||'')} · ${esc(clubName(V.club))} · ${cs.length?cs.map(c=>esc(c.name)).join(', '):'sem classes atribuídas'}</p>
   ${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}
   <div class="tabs" role="group" aria-label="Secção">${tabs.map(([k,t])=>`<button class="tab" data-sec="${k}" aria-pressed="${V.sec===k}">${t}</button>`).join('')}</div>${body}</div></section>`;
}
/* Os atletas do treinador: vê os dados, a data de nascimento e o que se passou em cada etapa; só corrige o número de vela.
   O resto (nome, L.D., nascimento, categorias, acrescentar/retirar atletas) é com o clube. */
function secAtletasTr(){
  const cs=coachCls(); if(!cs.length) return '<div class="empty">Ainda não tem classes atribuídas. Fale com a ARVS.</div>';
  if(!cs.some(c=>c.id===V.cls)) V.cls=cs[0].id;
  const ents=(S.entries[V.cls]||[]).filter(e=>e.club===V.club).sort(bySailClub), ry=refYear(), comRes={}, N=CAP.gas?trNovos(V.cls):[];
  const SC=stagesDaCls(cls(V.cls)); SC.forEach(st=>{ comRes[st.id]=entriesWithResult(racesOf(V.cls,st.id)); });
  const est=(st,e)=>{ if((S.present[st.id]||{})[e.id]||comRes[st.id].has(e.id)) return '<b title="Esteve presente">P</b>';
    if(foraIdade(st.id,e.id)) return '<span class="mute" title="Fora de idade para esta classe nesta etapa">F</span>'; if(isOut(st.id,e.id)) return '<span class="mute" title="Retirado desta etapa">R</span>';
    return stageStarted(st)?'<span class="mute" title="Não esteve">–</span>':'<span title="Inscrito">I</span>'; };
  const velas=e=>{ const h=e.sailHist||{}, L=S.stages.filter(st=>h[st.id]&&h[st.id]!==e.sail); return L.length?`<div class="mute" style="font-size:.85em">${L.map(st=>esc(nomeCurto(st.name))+': '+esc(h[st.id])).join(' · ')}</div>`:''; };
  return `${clsTabs(V.cls,'data-cls',cs)}<p class="note">${ents.length} atleta(s) do ${esc(clubName(V.club))} nesta classe. Se um atleta mudou de barco, corrija aqui o número de vela: a nova vela vale da próxima etapa em diante (as etapas já feitas ficam com a vela antiga, que aparece por baixo). ${CAP.gas?'Para acrescentar um atleta que nunca foi inscrito, carregue em «+ Novo atleta», preencha a linha e carregue em «Gravar inscritos»: fica inscrito pelo clube para toda a época e depois só o clube ou a ARVS corrigem o nome, a L.D. e a data de nascimento. Para corrigir outros dados ou retirar atletas, fale com o clube.':'Para corrigir outros dados ou acrescentar/retirar atletas, fale com o clube.'} Em cada etapa: <b>P</b> presente · <b>I</b> inscrito · <b>R</b> retirado · <b>F</b> fora de idade · <b>–</b> não esteve.</p>
   ${ents.length||N.length?`<div class="scroll"><table><thead><tr><th>Vela</th><th class="stick">Atleta</th><th title="Licença desportiva">L.D.</th><th>Nascimento</th><th>Cat.</th>${SC.map(st=>`<th title="${esc(st.name)}" style="text-align:center">${esc(nomeCurto(st.name))}</th>`).join('')}</tr></thead><tbody>${ents.map(e=>`<tr><td><input class="sail" data-ent="${e.id}" data-f="sail" value="${esc(e.sail)}">${velas(e)}</td><td class="stick">${esc(e.name)}</td><td>${esc(e.ld||'')}</td><td>${nascCell(e,false)}</td><td>${esc(entCats(V.cls,e,ry).join(' · '))}</td>${SC.map(st=>`<td style="text-align:center">${est(st,e)}</td>`).join('')}</tr>`).join('')}${N.map(x=>trLinhaNova(x,SC)).join('')}</tbody></table></div>
   `:'<div class="empty">Sem atletas do seu clube nesta classe.</div>'}
   <div class="row" style="margin-top:12px">${CAP.gas?'<button data-act="trnovo">+ Novo atleta</button>':''}${ents.length||N.length?'<button class="pri" data-act="savetr">Gravar inscritos</button>':''}</div>`;
}
/* Treinador: atleta que nunca foi inscrito, numa linha nova da tabela (como o «+ Novo atleta» do clube, sem «Retirar»).
   Fica inscrito pelo clube do treinador para toda a época; depois só o clube e a ARVS corrigem nome, L.D. e nascimento ou retiram
   (o servidor, treinInscreverNovo, também recusa ao treinador). */
const trNovos = cid => { V.trNovos=V.trNovos||{}; return V.trNovos[cid]=V.trNovos[cid]||[]; };
function trLinhaNova(x,SC){ const temFem=(cls(V.cls).cats||[]).includes('FEM'), a=f=>`data-trnk="${x.k}" data-trnf="${f}"`;
  return `<tr><td><input class="sail" ${a('sail')} value="${esc(x.sail)}"></td><td class="stick"><input ${a('name')} value="${esc(x.name)}" style="width:16em"></td><td><input class="small" ${a('ld')} value="${esc(x.ld)}" inputmode="numeric"></td>
   <td><input class="small" type="date" ${a('nasc')} value="${esc(x.nasc)}" style="width:9.5em"></td><td>${temFem?`<label class="row" style="gap:4px;display:inline-flex"><input type="checkbox" ${a('fem')} ${x.fem?'checked':''}>FEM</label>`:''}</td>${SC.map(()=>'<td></td>').join('')}</tr>`; }
const TRN_ERR={nome:'escreva o nome completo do atleta (nome e apelido).',ld:'escreva a licença desportiva.',nasc:'escreva uma data de nascimento válida.',vela:'escreva o número de vela.',classe:'só pode inscrever nas classes que treina.',
  ja:'este atleta já está inscrito nesta época (procure-o nas outras classes ou fale com o clube).',anterior:'este atleta já esteve inscrito numa época anterior: inscreva-o no separador «Inscrição rápida».',
  conta:'a data de nascimento não confere com a da conta que o atleta criou na página. Confirme a data ou fale com o clube.',idade:'pela idade, não pode inscrever-se nesta classe.',
  clube:'a sua conta de treinador ainda não tem clube validado.',busy:'o servidor está ocupado, tente daqui a pouco.',denied:'a sessão terminou: entre outra vez.',fn:'o servidor ainda não tem esta função: falta fazer «Implementar» no Apps Script.'};
async function trGravar(){
  const c=cls(V.cls), N=trNovos(V.cls), ents=S.entries[V.cls];
  const vazia=x=>(!x.name.trim()||x.name.trim().toUpperCase()==='NOVO ATLETA')&&!x.ld.trim()&&!x.sail.trim()&&!x.nasc;
  N.splice(0,N.length,...N.filter(x=>!vazia(x)));
  let mud=false;
  document.querySelectorAll('[data-ent][data-f="sail"]').forEach(i=>{ const e=ents.find(x=>x.id===i.dataset.ent), v=i.value.trim(); if(e&&v&&v!==e.sail){ mudaVela(e,v); mud=true; } });
  if(!N.length){ await save(`${c.name}: números de vela corrigidos pelo treinador (${CAP.me||''})`); return; }
  const nomeDe=x=>x.name.trim().replace(/\s+/g,' ').toUpperCase();
  for(const x of N){ const nome=nomeDe(x);
    const falta=nome==='NOVO ATLETA'||nome.split(' ').length<2?'nome':!ldN(x.ld)?'ld':!/^\d{4}-\d{2}-\d{2}$/.test(x.nasc)?'nasc':!x.sail.trim()?'vela':!idadeOk(c,x.nasc)?'idade':'';
    if(falta){ V.msg=['err',`${nome&&nome!=='NOVO ATLETA'?nome:'Linha nova'}: ${TRN_ERR[falta]} Nada foi gravado.`]; render(); return; } }
  if(mud&&!(await save(`${c.name}: números de vela corrigidos pelo treinador (${CAP.me||''})`))) return;
  const feitos=[], erros=[];
  for(const x of N.slice()){ const nome=nomeDe(x);
    V.msg=['warn',`A inscrever ${nome}…`]; render();
    try{ const r=JSON.parse(await gasCall('treinInscreverNovo',CAP.code||'',{nome,ld:x.ld.trim(),nasc:x.nasc,fem:!!x.fem&&(c.cats||[]).includes('FEM'),cls:V.cls,sail:x.sail.trim()}));
      if(!r.ok){ erros.push(`${nome}: ${TRN_ERR[r.code]||'não foi possível inscrever ('+r.code+').'}`); if(r.code==='denied'||r.code==='fn') break; continue; }
      feitos.push(nome); N.splice(N.indexOf(x),1); }
    catch(e){ erros.push(`${nome}: sem resposta do servidor. Atualize a página e veja se ficou inscrito.`); break; } }
  const erro=erros.join(' ');
  if(feitos.length){ await recarregarEstado(); NASC.m=null; }
  const ok=feitos.length?`${feitos.join(', ')} ${feitos.length>1?'ficaram inscritos':'ficou inscrito'} pelo ${clubName(V.club)} para toda a época.`:'';
  V.msg=erro?['err',(ok?ok+' ':'')+erro]:['ok',ok]; render(); }
/* Mudança de vela: as etapas já começadas ficam com a vela antiga (sailHist), a nova vale daí em diante. */
function mudaVela(e,v){ if(!v||v===e.sail) return; e.sailHist=e.sailHist||{}; S.stages.filter(x=>stageStarted(x)&&!e.sailHist[x.id]).forEach(x=>e.sailHist[x.id]=e.sail); e.sail=v; }
/* ---------- Atleta: conta própria ----------
   Cada atleta cria a sua conta (L.D. + data de nascimento iguais às da inscrição; uma conta por L.D.). Vê os seus dados e resultados;
   corrige a vela, a grafia do nome (o 1.º nome fica) e os contactos; inscreve-se/retira-se da etapa seguinte até começar a 1.ª regata;
   vê os pedidos que o envolvem e entrega pedidos sem pôr a data de nascimento. A L.D. e a data de nascimento não se alteram aqui. */
const isAthlete = () => V.role==='athlete';
/* Utilizadores da tabela (clube, treinador, oficial) com L.D. são também atletas: separador «Eu, atleta» com os seus dados, mesmo login. */
const temAtleta = () => MOD==='cru' ? (!isAthlete() && V.role!=='public' && V.role!=='chegadas' && !!CAP.code) : (!isAthlete() && V.role!=='public' && !!String(CAP.ld||'').trim() && minhasEnts().length>0);
const EU_TXT = () => MOD==='cru'?'Os meus barcos':'Eu, atleta';
const velaN = v => String(v||'').toUpperCase().replace(/POR|[\s\-–.]/g,'').replace(/^0+(?=\d)/,'');
const ATL={conta:null,busy:false,nova:{},err:'',ins:null};
const ldN = v => String(v==null?'':v).replace(/\D/g,'').replace(/^0+(?=\d)/,'');
const minhasEnts = () => { const ld=ldN(CAP.ld), out=[]; if(!ld) return out;
  S.classes.forEach(c=>(S.entries[c.id]||[]).forEach(e=>{ if(ldN(e.ld)===ld) out.push({c,e}); })); return out; };
const primeiroNome = n => norm(String(n||'').trim().split(/\s+/)[0]);
/* Nome mostrado na sessão (topo e rodapé): o da inscrição, ou o da conta enquanto não há inscrição; guardado também na sessão do navegador */
function nomeSessao(nm){ if(!nm||nm===CAP.me) return; CAP.me=nm; { const x=sesLer()||{}; x.nome=nm; sesGrav(x); } }
async function loadConta(){ if(ATL.busy||!CAP.code) return; ATL.busy=true;
  try{ const r=JSON.parse(await gasCall('minhaConta',CAP.code)); ATL.conta=r.ok?r:{err:r.code}; if(r.ok) nomeSessao(((minhasEnts()[0]||{}).e||{}).name||r.nome); }
  catch(e){ ATL.conta={err:String(e&&e.message||e)}; } finally{ ATL.busy=false; render(); } }
/* Formulário de pedido com a conta: só as suas classes; vela, L.D. e nome vêm da inscrição; contactos da conta. */
function atlPrefill(f){ const M=minhasEnts(), cs=[...new Map(M.map(x=>[x.c.id,x.c])).values()];
  if(!cs.some(c=>c.id===f.cls)) f.cls=cs.length===1?cs[0].id:'';
  const m=M.find(x=>x.c.id===f.cls); if(m&&f._acls!==f.cls){ f._acls=f.cls; f.sail=m.e.sail; f.ld=CAP.ld; f.nome=m.e.name; }
  if(ATL.conta){ if(!f.tel&&ATL.conta.tel) f.tel=ATL.conta.tel; if(!f.email&&ATL.conta.email) f.email=ATL.conta.email; } else loadConta();
  return cs; }
function atlEst(st,c,e){ if((S.present[st.id]||{})[e.id]||entriesWithResult(racesOf(c.id,st.id)).has(e.id)) return '<b title="Esteve presente">P</b>';
  if(foraIdade(st.id,e.id)) return '<span class="mute" title="Fora de idade para esta classe nesta etapa">F</span>'; if(isOut(st.id,e.id)) return '<span class="mute" title="Retirado desta etapa">R</span>';
  return stageStarted(st)?'<span class="mute" title="Não esteve">–</span>':'<span title="Inscrito">I</span>'; }
/* Conta de atleta por ativar (sem inscrição, inscrição sem data ou data diferente): só «Conta e contactos», como o público no resto */
const ATL_EST={ok:'Ativa',semins:'À espera da inscrição',semdata:'Inscrição sem data de nascimento',diferente:'⚠ Data de nascimento diferente: bloqueada'};
/* Sem inscrição na época aberta: o atleta inscreve-se com os dados que já conhecemos (nome, L.D. e data fixos) */
function cardInscreverMe(){ if(MOD==='cru') return '<p class="note">A inscrição de barcos está em preparação.</p>'; const a=ATL.conta; if(!a){ loadConta(); return '<p class="mute">A carregar os seus dados…</p>'; }
  const f=a.ficha; if(!f) return '';
  if(!f.pode) return `<div class="msg warn">${f.motivo==='data'?'A data de nascimento da sua conta não é igual à que temos para esta licença desportiva: fale com o seu clube.':'Ainda não temos a sua data de nascimento confirmada, por isso a inscrição tem de ser feita pelo seu clube.'}</div>`;
  const CL=clsCampeonato().filter(c=>idadeOk(c,f.nasc)), x=ATL.ins||(ATL.ins={cls:CL.some(c=>c.id===f.cls)?f.cls:'', club:f.club||'', sail:f.sail||'', fem:false});
  const opt=(L,cur)=>'<option value="">escolher</option>'+L.map(([v,t])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`).join('');
  return `<div class="card" style="max-width:560px"><h2>Inscrever-me · época ${esc(S.season)}</h2><p class="note">${f.ant?'Já temos os seus dados de épocas anteriores: confirme a classe, o clube e o número de vela.':'Os seus dados vêm da conta: escolha a classe e o clube e escreva o número de vela.'}</p>
   <div class="grid2"><div class="fld"><span>Nome</span><div>${esc(f.nome)}</div></div><div class="fld"><span>Licença desportiva</span><div>${esc(f.ld)}</div></div>
    <div class="fld"><span>Data de nascimento</span><div>${esc(fmtData(f.nasc))}</div></div><span></span>
    <label class="fld"><span>Classe</span><select data-ins="cls">${opt(CL.map(c=>[c.id,c.name]),x.cls)}</select></label>
    <label class="fld"><span>Clube</span><select data-ins="club">${opt(S.clubs.filter(k=>k.code!=='ARVS').map(k=>[k.code,clubName(k.code)]),x.club)}</select></label>
    <label class="fld"><span>Número de vela</span><input class="sail" data-ins="sail" value="${esc(x.sail)}" maxlength="20"></label>
    ${f.ant?'':`<label class="fld"><span>Classificação feminina</span><div><input type="checkbox" data-ins="fem" ${x.fem?'checked':''}> sou atleta feminina</div></label>`}</div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="atlinscrever">Inscrever-me</button></div></div>`; }
function lerIns(){ const x=ATL.ins; if(x) document.querySelectorAll('[data-ins]').forEach(i=>x[i.dataset.ins]=i.type==='checkbox'?i.checked:i.value.trim()); }
const INS_ERR={nasc:'Escreva a sua data de nascimento (não pode ser no futuro).',semld:'A sua conta não tem licença desportiva: fale com a ARVS.',idade:'Pela sua idade não pode inscrever-se nessa classe. Escolha outra classe.',ja:'Já está inscrito nesta época. Saia e entre outra vez.',dados:'Os seus dados não conferem: a inscrição tem de ser feita pelo seu clube.',classe:'Escolha a classe.',clube:'Escolha o clube.',vela:'Escreva o número de vela.',busy:'O servidor está ocupado, tente daqui a pouco.',denied:'A sessão terminou: entre outra vez.'};
/* Treinador ou oficial (conta sem acesso de atleta, com L.D.): inscrever-se como atleta na época, em «Dados da conta» */
const STF={f:null,busy:false,ins:null,msg:null};
function cardInscreverStaff(){ if(MOD==='cru'||isAthlete()||!CAP.gas||!CAP.code||V.role==='chegadas'||temAtleta()) return '';
  if(!STF.f&&!STF.busy){ STF.busy=true; gasCall('fichaStaff',CAP.code).then(t=>{ const r=JSON.parse(t); STF.f=r.ok?r:{err:1}; }).catch(()=>{ STF.f={err:1}; }).finally(()=>{ STF.busy=false; render(); }); }
  const r=STF.f; if(!r||r.err||r.semld||!r.ficha||r.ficha.ja) return '';
  const f=r.ficha, CL=clsCampeonato().filter(c=>!f.nasc||idadeOk(c,f.nasc)), x=STF.ins||(STF.ins={cls:CL.some(c=>c.id===f.cls)?f.cls:'',club:f.club||'',sail:f.sail||'',fem:false,nasc:''});
  const opt=(L,cur)=>'<option value="">escolher</option>'+L.map(([v,t])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`).join('');
  return `<div class="card" style="max-width:560px;margin-top:14px"><h2>Inscrever-me como atleta · época ${esc(S.season)}</h2><p class="note">Se vai fazer etapas como atleta, inscreva-se aqui: fica inscrito na época, na classe e no clube que escolher. Depois aparece o separador «Eu, atleta», onde confirma a inscrição em cada etapa.${f.ant?' Já temos os seus dados de épocas anteriores: confirme a classe, o clube e o número de vela.':''}</p>
   ${STF.msg?`<div class="msg ${STF.msg[0]}">${esc(STF.msg[1])}</div>`:''}
   <div class="grid2"><div class="fld"><span>Nome</span><div>${esc(f.nome)}</div></div><div class="fld"><span>Licença desportiva</span><div>${esc(f.ld)}</div></div>
    ${f.nasc?`<div class="fld"><span>Data de nascimento</span><div>${esc(fmtData(f.nasc))}</div></div><span></span>`:`<label class="fld"><span>Data de nascimento *</span><input type="date" data-sti="nasc" value="${esc(x.nasc)}" max="${hojeISO()}"></label><span></span>`}
    <label class="fld"><span>Classe *</span><select data-sti="cls">${opt(CL.map(c=>[c.id,c.name]),x.cls)}</select></label>
    <label class="fld"><span>Clube *</span><select data-sti="club">${opt(S.clubs.filter(k=>k.code!=='ARVS').map(k=>[k.code,clubName(k.code)]),x.club)}</select></label>
    <label class="fld"><span>Número de vela *</span><input class="sail" data-sti="sail" value="${esc(x.sail)}" maxlength="20"></label>
    ${f.ant?'':`<label class="fld"><span>Classificação feminina</span><div><input type="checkbox" data-sti="fem" ${x.fem?'checked':''}> sou atleta feminina</div></label>`}</div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="stfinscrever">Inscrever-me</button></div></div>`; }
async function stfInscrever(){ const x=STF.ins, f=STF.f&&STF.f.ficha; if(!x||!f) return;
  document.querySelectorAll('[data-sti]').forEach(i=>x[i.dataset.sti]=i.type==='checkbox'?i.checked:i.value.trim());
  const falta=!f.nasc&&!x.nasc?'nasc':!x.cls?'classe':!x.club?'clube':!x.sail?'vela':''; if(falta){ STF.msg=['err',INS_ERR[falta]]; render(); return; }
  STF.msg=['warn','A inscrever…']; render();
  try{ const r=JSON.parse(await gasCall('inscreverStaff',CAP.code||'',{cls:x.cls,club:x.club,sail:x.sail,fem:!!x.fem,nasc:f.nasc?'':x.nasc}));
    if(!r.ok){ STF.msg=['err',INS_ERR[r.code]||'Não foi possível inscrever ('+r.code+').']; render(); return; }
    await recarregarEstado();
    if(!CAP.ld){ CAP.ld=f.ld; const sv=sesLer(); if(sv){ sv.ld=f.ld; sesGrav(sv); } }
    STF.f=null; STF.ins=null; STF.msg=null; NASC.m=null; setTimeout(loadNasc,0);
    V.minha=false; V.vista='atleta'; V.sec='eu'; V.msg=['ok','Ficou inscrito na época '+S.season+' como atleta. Aqui, em «Eu, atleta», confirma a inscrição em cada etapa.']; render();
  }catch(e){ STF.msg=['err','Sem resposta do servidor. Atualize a página e confirme se ficou inscrito.']; render(); } }
async function atlInscrever(){ lerIns(); const x=ATL.ins; if(!x) return;
  const falta=!x.cls?'classe':!x.club?'clube':!x.sail?'vela':''; if(falta){ V.msg=['err',INS_ERR[falta]]; render(); return; }
  V.msg=['warn','A inscrever…']; render();
  try{ const r=JSON.parse(await gasCall('inscreverMe',CAP.code||'',x));
    if(!r.ok){ V.msg=['err',INS_ERR[r.code]||'Não foi possível inscrever ('+r.code+').']; render(); return; }
    await recarregarEstado();
    CAP.atlEstado='ok'; CAP.ld=CAP.ldConta; ATL.conta=null; ATL.ins=null; NASC.m=null; setTimeout(loadNasc,0);
    { const x=sesLer()||{}; x.estado='ok'; sesGrav(x); }
    V.sec='meus'; V.msg=['ok','Ficou inscrito na época '+S.season+'.']; render();
  }catch(e){ V.msg=['err','Sem resposta do servidor. Atualize a página e confirme se ficou inscrito.']; render(); } }
function viewAtletaPendente(){ const e=CAP.atlEstado&&CAP.atlEstado!=='ok'?CAP.atlEstado:'semins', ld=esc(CAP.ldConta||'');
  const txt=e==='semins'?`A sua conta está criada, mas ainda não está ativa: não há nenhuma inscrição com a licença desportiva ${ld} nesta época. Pode inscrever-se aqui em baixo, ou pedir ao seu clube que o inscreva (neste caso a conta fica ativa sozinha, em até 5 minutos; depois saia e entre outra vez).`
    :e==='semdata'?'A sua inscrição ainda não tem a data de nascimento, por isso não conseguimos confirmar que é o atleta. Peça ao seu clube para a acrescentar; a conta fica ativa a seguir (pode demorar até 5 minutos; depois saia e entre outra vez).'
    :'A data de nascimento da sua conta não é igual à da sua inscrição, por isso a conta está bloqueada. Se a inscrição estiver errada, fale com o seu clube; se a conta foi criada com a data errada, peça à ARVS para a apagar e crie-a de novo.';
  V.sec='conta';
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1><p class="note" style="margin-bottom:14px">Atleta · ${esc(CAP.me||'')} · L.D. ${ld} · <b>conta ${e==='diferente'?'bloqueada':'por ativar'}</b></p>
   ${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}<div class="msg ${e==='diferente'?'err':'warn'}">${txt} Até lá vê o mesmo que o público: não pode ver os seus dados privados, inscrever-se nas etapas nem entregar pedidos com a conta.</div>${e==='semins'?cardInscreverMe():''}
   <div class="tabs" role="group" aria-label="Secção"><button class="tab" data-sec="conta" aria-pressed="true">Conta e contactos</button></div>${secAtlConta([])}</div></section>`; }
/* ---------- Os meus barcos (cruzeiros): a conta cria e gere os seus barcos e a tripulação ----------
   O barco (dados públicos) vai para a base de barcos; o dono e a tripulação (datas de nascimento, contactos, camisolas) ficam só no servidor, em ficheiro privado.
   O dono altera dados e tripulação, nunca o rating: se houver certificado ORC do barco, o rating aparece logo; senão fica «pendente» (ORC Open). */
const BC={busy:false,list:null,etapas:[],err:'',edit:null,f:null};
const BC_ERROS={existe:'Já existe um barco com este nome ou com este número de vela na lista. Se é o seu, fale com a ARVS para o associar à sua conta; não crie outro.',comres:'Este barco já tem resultados: o nome e o número de vela já não se mudam aqui. Se estão errados, fale com a ARVS.',clube:'O clube do barco só a ARVS o muda. Fale com a ARVS.',denied:'Sem permissão.',nome:'Escreva o nome do barco.',emuso:'Este barco está inscrito numa etapa que já tem regatas: fale com a organização.',fechada:'Esta etapa já tem regatas: a inscrição é feita pela organização.',etapa:'Etapa inválida.',busy:'O servidor está ocupado. Tente outra vez.',erro:'Pedido inválido.'};
const BC_CAM=['','XS','S','M','L','XL','XXL','XXXL'];
async function bcCarregar(){ if(BC.busy||!CAP.code) return; BC.busy=true; BC.err='';
  try{ const r=JSON.parse(await gasCall('barcosMeus',CAP.code)); if(r.ok){ BC.list=r.barcos; BC.etapas=r.etapas; BC.clubes=r.clubes; BC.pend=r.pend||[]; } else { BC.list=[]; BC.err=BC_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').'); } }
  catch(e){ BC.list=[]; BC.err=e instanceof SyntaxError?'O servidor ainda não tem esta função: é preciso atualizá-lo (Código.gs) e implementar de novo.':'Não foi possível falar com o servidor.'; }
  BC.busy=false; render(); }
function bcNovoF(b){ return b?{id:b.e.id,club0:b.e.club||'',name:b.e.name||'',sail:b.e.sail||'',marca:b.e.marca||'',modelo:b.e.modelo||'',skipper:b.e.skipper||'',club:b.e.club||'',anoC:b.e.anoC||'',cdl:String(b.e.cdl||'').replace('.',','),crew:(b.crew||[]).map(c=>Object.assign({},c))}:{name:'',sail:'',marca:'',modelo:'',skipper:CAP.me||'',club:bcMeuClube(),anoC:'',cdl:'',crew:[]}; }
function bcMeuClube(){ try{ const c=(V.club&&V.club!=='ARVS')?V.club:((minhasEnts()[0]||{e:{}}).e.club||''); return (S.clubs||[]).some(x=>x.code===c)?c:''; }catch(e){ return ''; } }
function bcLer(){ const F=BC.f; if(!F) return;
  document.querySelectorAll('[data-bc]').forEach(i=>{ F[i.dataset.bc]=i.value; });
  document.querySelectorAll('[data-bcc]').forEach(i=>{ const [k,f]=i.dataset.bcc.split('|'); if(F.crew[+k]) F.crew[+k][f]=i.value; }); }
function bcRating(e){ if(e.src==='orc'&&e.fonte) return (e.fonte.t==='proprio'||e.fonte.t==='antigo')?`Certificado ORC ${esc(e.fonte.pais||'')} ${esc(String(e.fonte.data||'').slice(0,4)||e.fonte.ano||'')}${e.fonte.est?' (estimado)':''}`:e.fonte.t==='equiv'?`Equivalente a ${esc(e.fonte.eq||e.fonte.classe||'')}`:`Pelo modelo ${esc(e.fonte.nome||'')}`; if(e.src==='manual') return 'Rating manual'; return '<span class="badge b-prov">rating pendente</span>'; }
function bcForm(){ const F=BC.f, inp=(k,t,x)=>`<label class="fld"><span>${t}</span><input data-bc="${k}" value="${esc(F[k]||'')}" ${x||''}></label>`;
  const CL=(BC.clubes||S.clubs||[]);
  return `<div class="card"><h2>${F.id?'Alterar o barco':'Novo barco'}</h2>
   <div class="grid2">${inp('name','Nome do barco *','maxlength="60"')}${inp('sail','Número de vela <span class="mute">(facultativo)</span>','maxlength="20"')}${inp('marca','Marca','maxlength="40"')}${inp('modelo','Modelo','maxlength="40"')}${inp('skipper','Skipper','maxlength="60"')}
    <label class="fld"><span>Clube</span><select data-bc="club"><option value="">sem clube</option>${CL.map(k=>`<option value="${esc(k.code)}" ${k.code===F.club?'selected':''}>${esc(k.code)}</option>`).join('')}</select></label>
    ${inp('anoC','Ano de construção','inputmode="numeric" maxlength="4"')}${inp('cdl','CDL <span class="mute">(comprimento, se souber)</span>','inputmode="decimal" maxlength="7"')}</div>
   <p class="note">O rating não se escreve aqui: se houver certificado ORC deste barco para o ano, com o mesmo nome, aparece logo (se houver vários barcos com esse nome, escolhe o seu); senão fica «pendente» até a organização o definir.</p>
   <h3 style="margin-top:14px">Tripulação</h3><p class="note">Estes dados são privados: só o dono do barco e a ARVS os veem.</p>
   ${F.crew.length?`<div class="scroll"><table><thead><tr><th>Nome</th><th>Data de nascimento</th><th>L.D. <span class="mute">(se tiver)</span></th><th>Contacto</th><th>Camisola</th><th>Função</th><th></th></tr></thead><tbody>${F.crew.map((c,i)=>`<tr>
     <td><input data-bcc="${i}|nome" value="${esc(c.nome||'')}" maxlength="60" style="width:11em"></td><td><input type="date" data-bcc="${i}|nasc" value="${esc(c.nasc||'')}" max="${hojeISO()}"></td>
     <td><input data-bcc="${i}|ld" value="${esc(c.ld||'')}" maxlength="12" inputmode="numeric" style="width:6em"></td><td><input data-bcc="${i}|contacto" value="${esc(c.contacto||'')}" maxlength="80" style="width:11em"></td>
     <td><select data-bcc="${i}|camisola">${BC_CAM.map(x=>`<option value="${x}" ${x===(c.camisola||'')?'selected':''}>${x||'—'}</option>`).join('')}</select></td><td><input data-bcc="${i}|funcao" value="${esc(c.funcao||'')}" maxlength="30" style="width:8em"></td>
     <td><button class="ghost" data-act="bccrewdel" data-i="${i}" aria-label="retirar tripulante">Retirar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">Ainda sem tripulantes.</p>'}
   <div class="row" style="margin-top:8px"><button data-act="bccrewadd">+ Tripulante</button></div>
   ${BC.err?`<div class="msg err">${esc(BC.err)}</div>`:''}
   <div class="row" style="margin-top:12px"><button class="pri" data-act="bcsave" ${BC.busy?'disabled':''}>${BC.busy?'A gravar…':'Gravar o barco'}</button><button class="ghost" data-act="bccancel">Cancelar</button></div></div>`; }
function bcCard(b){ const e=b.e, ent=(BC.etapas||[]).map(st=>{ const on=!!b.pres[st.id]; return `<div class="row" style="align-items:center;gap:8px;margin:4px 0"><span style="min-width:12em">${esc(st.name)} <span class="mute">${esc(st.dates||'')}</span></span>${on?'<span class="badge">inscrito</span>':'<span class="badge b-prov">não inscrito</span>'}<button class="${on?'ghost':'pri'}" data-act="bcet" data-id="${esc(e.id)}" data-st="${esc(st.id)}" data-on="${on?0:1}" ${st.aberta?'':'disabled title="Esta etapa já tem regatas: a inscrição é feita pela organização."'}>${on?'Retirar da etapa':'Inscrever na etapa'}</button></div>`; }).join('');
  const rt=e.tot?` · ToT ${esc(String(e.tot).replace('.',','))}${e.tod?' · ToD '+esc(String(e.tod).replace('.',',')):''}`:'';
  return `<div class="card"><h2>${esc(e.name)} <span class="mute" style="font-weight:400;font-size:.7em">${esc([e.sail,e.marca,e.modelo].filter(Boolean).join(' · '))}</span></h2>
   <p class="note">${esc(e.skipper?'Skipper: '+e.skipper+' · ':'')}${e.club?esc(clubName(e.club)):'Sem clube'}${e.anoC?' · '+esc(String(e.anoC)):''}${e.cdl?' · CDL '+esc(String(e.cdl).replace('.',',')):''}</p>
   <p>${bcRating(e)}${rt}</p><p class="note">Tripulação: ${b.crew.length?esc(b.crew.map(c=>c.nome).join(', ')):'ainda sem tripulantes'}.</p>
   <h3>Etapas</h3>${ent||'<p class="mute">Ainda não há etapas de cruzeiros.</p>'}
   <div class="row" style="margin-top:8px"><button data-act="bcedit" data-id="${esc(e.id)}">Alterar dados e tripulação</button>${!e.src&&!e.tot&&!e.tod?`<button class="ghost" data-act="bccert" data-id="${esc(e.id)}" data-vela="" title="Procura o certificado ORC do ano com o nome do barco">Procurar certificado ORC</button>`:''}<button class="ghost" data-act="bcdel" data-id="${esc(e.id)}">Deixar de ter este barco</button></div></div>`; }
function viewBarcosCru(){ if(BC.list===null&&!BC.busy) bcCarregar();
  const A=isAthlete(), back=A?`<button class="tab" data-sec="meus" aria-pressed="${V.sec!=='conta'}">Os meus barcos</button><button class="tab" data-sec="conta" aria-pressed="${V.sec==='conta'}">Dados da conta</button>`:papeis().length<2?`<button class="tab" data-sec="${V.role==='juiz'?'juri':isCoach()?'slist':'chegadas'}">← ${V.role==='juiz'?'Comissões':'A minha conta'}</button>`:'';
  if(A&&V.sec==='conta') return `<section class="band"><div class="wrap"><h1>A minha conta</h1><p class="note" style="margin-bottom:14px">${esc(CAP.me||'')}${CAP.ld?' · L.D. '+esc(CAP.ld):''}</p>${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}<div class="tabs" role="group" aria-label="Secção">${back}</div>${secAtlConta([])}</div></section>`;
  const escTxt=!BC.f&&BC.esc?`<div class="card" style="border-color:var(--warn,#c80)"><h3>Qual é o certificado ORC de ${esc(BC.esc.name)}?</h3><p class="note">Há ${BC.esc.lista.length} barcos com este nome nos certificados ORC do ano. Escolha o seu; o rating fica logo atribuído. Se nenhum for o seu, o rating fica «pendente» até a organização o definir.</p>
   <div class="scroll"><table><thead><tr><th>Barco</th><th>Vela</th><th>Modelo</th><th>País</th><th>Certificado</th><th>ToT</th><th></th></tr></thead><tbody>${BC.esc.lista.map(x=>`<tr><td><b>${esc(x.nome)}</b></td><td>${esc(x.vela||'—')}</td><td>${esc(x.classe||'')}</td><td>${esc(x.pais||'')}</td><td>${esc(x.data||'')}</td><td>${esc(String(x.tot).replace('.',','))}</td><td><button class="sm pri" data-act="bccert" data-id="${esc(BC.esc.id)}" data-vela="${esc(x.vela||'?')}">É este</button></td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:8px"><button class="ghost" data-act="bcesc0">Nenhum destes</button></div></div>`:'';
  const pendTxt=!BC.f&&(BC.pend||[]).length?`<div class="msg warn">À espera de confirmação da ARVS (ou do clube do barco): ${esc(BC.pend.join(', '))}.</div>`:'';
  const corpo=escTxt+pendTxt+(BC.f?bcForm():BC.list===null?'<p class="mute">A carregar os seus barcos…</p>':(BC.list.map(bcCard).join('')||'<div class="empty">Ainda não tem barcos. Carregue em «Novo barco» para criar o primeiro.</div>')+(BC.err?`<div class="msg err">${esc(BC.err)}</div>`:''));
  return `<section class="band"><div class="wrap"><h1>${A?'A minha conta':'Os meus barcos'}</h1><p class="note" style="margin-bottom:14px">${esc(CAP.me||'')}${CAP.ld?' · L.D. '+esc(CAP.ld):''}</p>
   ${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}
   ${back?`<div class="tabs" role="group" aria-label="Secção">${back}</div>`:''}
   <div class="row" style="margin-bottom:12px"><h2 style="margin:0;flex:1">Os meus barcos</h2>${BC.f?'':'<button class="pri" data-act="bcnovo">Novo barco</button>'}</div>${corpo}</div></section>`; }
async function bcGravar(){ bcLer(); const F=BC.f; if(!F) return; if(String(F.name||'').trim().length<2){ BC.err='Escreva o nome do barco.'; render(); return; }
  BC.busy=true; BC.err=''; render();
  try{ const r=JSON.parse(await gasCall('barcoGravar',CAP.code,JSON.stringify(F)));
    if(r.ok){ BC.f=null; BC.list=null; BC.esc=r.escolher&&r.escolher.length&&r.b?{id:r.b.e.id,name:r.b.e.name,lista:r.escolher}:null; V.msg=['ok',(r.novo?'Barco criado':'Barco gravado')+(r.auto?', com o rating do certificado ORC.':BC.esc?'. Há '+BC.esc.lista.length+' barcos com este nome no ORC: escolha o seu.':r.novo?'. O rating fica «pendente».':'.')]; if(!DIRTY) await recarregarEstado(); }
    else if(r.code==='semdono'&&r.barco){ BC.busy=false; const b=r.barco, desc=[b.name,b.sail,[b.marca,b.modelo].filter(Boolean).join(' '),b.club?clubName(b.club):''].filter(Boolean).join(' · ');
      askConfirm('Já existe na lista o barco «'+desc+'», sem conta associada. É o seu? Se sim, passa a estar na sua conta e pode alterar os dados e a tripulação.',()=>bcAssociar(b.id)); render(); return; }
    else BC.err=BC_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').'); }
  catch(e){ BC.err='Não foi possível gravar: '+String(e&&e.message||e); }
  BC.busy=false; if(BC.list===null) bcCarregar(); else render(); }
async function bcAssociar(id){ BC.busy=true; BC.err=''; render();
  try{ const r=JSON.parse(await gasCall('barcoAssociar',CAP.code,id));
    if(r.ok&&r.pend){ BC.f=null; BC.list=null; V.msg=['ok','Pedido enviado. A ARVS (ou o clube do barco) tem de confirmar que o barco é seu; recebe um e-mail com a resposta.']; }
    else if(r.ok){ BC.f=null; BC.list=null; V.msg=['ok','O barco ficou associado à sua conta. Já pode alterar os dados e indicar a tripulação.']; if(!DIRTY) await recarregarEstado(); }
    else BC.err=r.code==='tem'?'Entretanto este barco já foi associado a outra conta. Fale com a ARVS.':(BC_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').')); }
  catch(e){ BC.err='Não foi possível associar o barco: '+String(e&&e.message||e); }
  BC.busy=false; if(BC.list===null) bcCarregar(); else render(); }
function viewAtleta(){
  if(MOD==='cru') return viewBarcosCru();
  if(isAthlete()&&((CAP.atlEstado&&CAP.atlEstado!=='ok')||!minhasEnts().length)) return viewAtletaPendente();
  if(isAthlete()){ const m0=minhasEnts()[0]; if(m0) nomeSessao(m0.e.name); }
  const M=minhasEnts(), A=isAthlete(), K=A?{meus:'meus',etapas:'etapas',juri:'juri'}:{meus:'eu',etapas:'eu-etapas',juri:'eu-juri'};
  const tabs=[[K.meus,'Os meus dados'],[K.etapas,'Confirmação da inscrição'],[K.juri,'Os meus pedidos']];
  if(!A&&papeis().length<2) tabs.unshift([V.role==='juiz'?'juri':isCoach()?'slist':'chegadas','← '+(V.role==='juiz'?'Comissões':'A minha conta')]);
  if(!tabs.some(([k])=>k===V.sec)) V.sec=K.meus;
  let body='';
  if(V.sec==='conta') body=secAtlConta(M);
  else if(!M.length) body=`<div class="empty">Não encontrámos nenhuma inscrição com a sua licença desportiva (${esc(CAP.ld||'')}). Fale com o seu clube.</div>`;
  else if(V.sec===K.etapas) body=secAtlEtapas(M); else if(V.sec===K.juri) body=secAtlPedidos(); else body=secAtlDados(M);
  return `<section class="band"><div class="wrap"><h1>${A?'A minha conta':'Eu, atleta'}</h1><p class="note" style="margin-bottom:14px">Atleta · ${esc(M.length?M[0].e.name:(CAP.me||''))} · L.D. ${esc(CAP.ld||'')}${M.length?' · '+esc(clubName(M[0].e.club)):''}</p>
   ${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}
   <div class="tabs" role="group" aria-label="Secção">${tabs.map(([k,t])=>`<button class="tab" data-sec="${k}" aria-pressed="${V.sec===k}">${t}</button>`).join('')}</div>${body}</div></section>`;
}
/* Os meus dados: por classe, a inscrição (vela e nome corrigíveis), o que se passou em cada etapa e o ranking */
function secAtlDados(M){ const ry=refYear();
  const lugar=(T,e)=>{ const r=T&&T.rows.find(x=>x.id===e.id); return r?`<b>${r.rank}.º</b> <span class="mute">de ${T.rows.length} · ${esc(String(Math.round(r.nett*10)/10))} pts</span>`:''; };
  const velas=e=>{ const h=e.sailHist||{}, L=S.stages.filter(st=>h[st.id]&&h[st.id]!==e.sail); return L.length?`<div class="mute" style="font-size:.85em">antes: ${L.map(st=>esc(nomeCurto(st.name))+' '+esc(h[st.id])).join(' · ')}</div>`:''; };
  return M.map(({c,e})=>{ const RK=rankingTable(c.id), PAR=hasPar(c.id)&&etapas().some(st=>st.par)?rankingTable(c.id,true):null;
    return `<div class="card"><h2>${esc(clsNome(c))}</h2>
     <div class="grid2">
      <label class="fld"><span>Vela</span><input class="sail" data-atl="${c.id}|${e.id}" data-f="sail" value="${esc(e.sail)}" maxlength="20"${velaGelada()?' disabled title="Velas congeladas: a etapa está a decorrer. Fale com a organização."':''}>${velas(e)}</label>
      <label class="fld"><span>Nome</span><input data-atl="${c.id}|${e.id}" data-f="name" value="${esc(e.name)}" maxlength="60"${e.ant?' disabled title="Só a ARVS corrige o nome"':''}></label>
      <div class="fld"><span>Licença desportiva</span><div>${esc(e.ld||'')}</div></div>
      <div class="fld"><span>Data de nascimento</span><div>${nascCell(e,false)||'<span class="mute">—</span>'}</div></div>
      <div class="fld"><span>Clube</span><div>${esc(clubName(e.club))}</div></div>
      <div class="fld"><span>Categorias</span><div>${esc(entCats(c.id,e,ry).join(' · ')||'—')}</div></div>
     </div>
     <div class="scroll" style="margin-top:10px"><table><thead><tr><th>Etapa</th><th>Situação</th><th>Vela</th><th>Classificação na etapa</th></tr></thead><tbody>
     ${stagesDaCls(c).map(st=>`<tr><td>${esc(st.name)}</td><td style="text-align:center">${atlEst(st,c,e)}</td><td>${esc(sailAt(e,st.id))}</td><td>${lugar(etapaTable(c.id,st.id),e)||'<span class="mute">—</span>'}</td></tr>`).join('')}
     </tbody></table></div>
     ${c.prova?'':`<p class="note" style="margin-top:8px"><b>Ranking ${esc(c.name)}:</b> ${lugar(RK,e)||'<span class="mute">sem resultados</span>'}${PAR?` · <b>PAR:</b> ${lugar(PAR,e)||'<span class="mute">sem resultados</span>'}`:''}</p>`}</div>`; }).join('')
   +`<p class="note">Situação em cada etapa: <b>P</b> presente · <b>I</b> inscrito · <b>R</b> retirado · <b>F</b> fora de idade · <b>–</b> não esteve. Se mudou de barco, corrija a vela: a nova vale da próxima etapa em diante (as etapas já feitas ficam com a vela antiga). No nome pode corrigir a grafia (acentos, nomes do meio, apelidos), mas o primeiro nome fica. A licença desportiva e a data de nascimento não se alteram aqui: se estiverem erradas, fale com o seu clube.</p>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="atlsave">Gravar</button></div>`; }
/* Inscrição: só a etapa seguinte (a que tem inscrições abertas) e só até começar a 1.ª regata */
function secAtlEtapas(M){ const nx=nextStage(), ab=abertas(), aberta=ab.find(st=>confAberta(st))||null;
  if(!aberta) return '<div class="empty">Não há nenhuma etapa aberta para confirmar a inscrição. A etapa seguinte abre quando a anterior estiver confirmada.</div>';
  return `<div class="card"><h2>Confirmação da inscrição · ${esc(aberta.name)}</h2>
   <p class="note">A inscrição vale para a época toda: está inscrito em todas as etapas, a não ser que se retire. Em cada etapa confirma se participa e se o número de vela se mantém. A etapa <b>${esc(aberta.name)}</b> está aberta: confirme abaixo.</p>
   <div class="grid2" style="margin:10px 0">${M.map(({c,e})=>`<label class="fld"><span>Vela · ${esc(clsNome(c))}</span><input class="sail" data-atl="${c.id}|${e.id}" data-f="sail" value="${esc(e.sail)}" maxlength="20"${velaGelada()?' disabled title="Velas congeladas: a etapa está a decorrer. Fale com a organização."':''}></label>`).join('')}</div>
   <p class="note">Se mudou de barco, corrija aqui a vela: vale desta etapa em diante (as etapas já feitas ficam com a vela antiga). Se não mudou, deixe como está.</p>
   <div class="scroll"><table><thead><tr><th>Etapa</th>${M.map(({c})=>`<th style="text-align:center">${esc(clsNome(c))}</th>`).join('')}</tr></thead><tbody>
   ${S.stages.filter(st=>M.some(({c})=>classesDe(st).includes(c))).map(st=>`<tr${aberta&&st.id===aberta.id?' style="background:#f3f6fb"':''}><td>${esc(st.name)}</td>${M.map(({c,e})=>`<td style="text-align:center">${!classesDe(st).includes(c)?'<span class="mute">—</span>':ab.includes(st)&&confAberta(st)&&!foraIdade(st.id,e.id)?`<label><input type="checkbox" data-atlin="${st.id}|${e.id}" ${isOut(st.id,e.id)?'':'checked'}> participo</label>`:atlEst(st,c,e)}</td>`).join('')}</tr>`).join('')}
   </tbody></table></div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="atlslist">Confirmo a inscrição</button></div><div class="nearmsg" data-near="atl"></div></div>`; }
function secAtlPedidos(){ const L=S.stages.filter(st=>stageStarted(st)).slice(-1).concat(nextStage()?[nextStage()]:[]).filter((x,i,a)=>x&&a.indexOf(x)===i);
  return `<p class="note" style="margin-bottom:10px">Aqui aparecem os pedidos (protestos, reparações, revisões, perguntas, declarações, substituições de equipamento) entregues por si ou que o envolvem, com o estado, as audiências e as decisões. Para entregar um pedido use o formulário da página da etapa: com a sessão iniciada já vem com os seus dados e não pede a data de nascimento.</p>
   ${L.length?`<div class="row" style="margin-bottom:12px">${L.map(st=>`<a class="btnlink" href="#pedidos-${esc(st.id)}">Entregar pedido · ${esc(st.name)}</a>`).join('')}</div>`:''}${isAthlete()?secJuriGest(()=>true):secMeusPedidos(minhasEnts())}`; }
/* Utilizador com L.D.: só os pedidos em que é atleta (entregues por ele ou contra a sua vela), sem os do seu perfil (clube, oficial…) */
function secMeusPedidos(M){ if(!JURI.full){ loadPedidos(); return '<p class="mute">A carregar os pedidos…</p>'; }
  if(JURI.full.err) return `<div class="msg err">Não foi possível ler os pedidos (${esc(JURI.full.err)}).</div>`;
  const vel=new Set(), cl=new Set(); M.forEach(({e})=>{ cl.add(e.club); vel.add(velaN(e.sail)); Object.values(e.sailHist||{}).forEach(x=>vel.add(velaN(x))); });
  const meu=p=>(p.de&&(ldN(p.de.ld)===ldN(CAP.ld)||(cl.has(p.de.club)&&vel.has(velaN(p.de.sail)))))||(p.contra||[]).some(c=>cl.has(c.club)&&vel.has(velaN(c.sail)));
  const L=(JURI.full.pedidos||[]).filter(meu), stN=id=>(S.stages.find(x=>x.id===id)||{}).name||id;
  if(!L.length) return '<div class="empty">Não há pedidos que o envolvam como atleta.</div>';
  return `<div class="scroll"><table><thead><tr><th>Etapa</th><th>N.º</th><th>Pedido</th><th>De</th><th>Contra</th><th>Estado</th></tr></thead><tbody>${L.map(p=>`<tr><td>${esc(stN(p.stage))}</td><td>${esc(p.n)}</td><td>${esc(PED_TIPO[p.tipo]||p.tipo)}${p.race?' · '+esc(p.race):''}</td><td>${esc(p.por?'Comissão':(p.de&&p.de.sail)||'')}</td><td>${esc((p.contra||[]).map(c=>c.sail).join(', '))}</td><td>${esc(estTxt(p))}${p.aud&&p.aud.dia?' · audiência '+esc(p.aud.dia)+' '+esc(audH(p.aud)):''}</td></tr>`).join('')}</tbody></table></div><div class="row" style="margin-top:10px"><button class="ghost sm" data-act="pedreload">Atualizar</button></div>`; }
/* Conta: utilizador, contactos e palavra-passe. A L.D. e a data de nascimento só se veem. */
function secAtlConta(M){ const a=ATL.conta; if(!a){ loadConta(); return '<p class="mute">A carregar a conta…</p>'; }
  if(a.err) return `<div class="msg err">Não foi possível ler a conta (${esc(a.err)}).</div>`;
  const nasc=(M.length?nascOf(M[0].e):'')||a.nasc||'', pend=!!(CAP.atlEstado&&CAP.atlEstado!=='ok');
  const cruCard=a.cru?cardCruLd():'';
  return `<div class="card" style="max-width:560px"><h2>Conta e contactos</h2>
   <input type="text" name="username" autocomplete="username" value="${esc(a.user)}" readonly tabindex="-1" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
   <div class="grid2"><div class="fld"><span>Utilizador</span><div>${esc(a.user)}</div></div>${pend?`<label class="fld"><span>Nome <span class="mute">(o primeiro nome fica)</span></span><input data-ac="nome" value="${esc(a.nome||CAP.me||'')}" maxlength="60" autocomplete="off"></label><span></span>`:''}<div class="fld"><span>Licença desportiva</span><div>${a.cru?'<span class="mute">Sem licença</span>':esc(a.ld)}</div></div><div class="fld"><span>Estado da conta</span><div>${a.cru?'Atleta Cruzeiro':esc(ATL_EST[a.estado||CAP.atlEstado||'ok'])}</div></div>
    <div class="fld"><span>Data de nascimento</span><div>${nasc?esc(fmtData(nasc)):'<span class="mute">—</span>'}</div></div><div class="fld"><span>Conta criada em</span><div>${esc(a.em||'')}</div></div>
    <label class="fld"><span>Telefone do atleta</span><input data-ac="tel" value="${esc(a.tel)}" maxlength="30" inputmode="tel" autocomplete="off"></label>
    <label class="fld"><span>Email * (para recuperar a palavra-passe)</span><input data-ac="email" value="${esc(a.email)}" maxlength="80" type="email" autocomplete="off"></label></div>
   ${'respNome' in a&&eMenor(a.nasc||nasc)?`<h3 style="margin-top:14px">Responsável (pai ou mãe)</h3><div class="grid2"><label class="fld"><span>Nome do responsável</span><input data-ac="respNome" value="${esc(a.respNome)}" maxlength="80" autocomplete="off"></label><span></span>
    <label class="fld"><span>Telefone do responsável</span><input data-ac="respTel" value="${esc(a.respTel)}" maxlength="30" inputmode="tel" autocomplete="off"></label>
    <label class="fld"><span>Email do responsável</span><input data-ac="respEmail" value="${esc(a.respEmail)}" maxlength="80" type="email" autocomplete="off"></label></div>`:''}
   <p class="note">Os contactos são vistos pelo seu clube, pela ARVS e pelos oficiais quando entrega um pedido (vêm já preenchidos no formulário). O clube não os pode alterar. A licença desportiva e a data de nascimento não se alteram aqui: se estiverem erradas, fale com o seu clube.</p>
   <h3 style="margin-top:14px">Mudar a palavra-passe <span class="mute" style="font-weight:400">(opcional)</span></h3>
   <div class="grid2"><label class="fld"><span>Palavra-passe atual</span><input data-ac="senhaAtual" type="password" maxlength="100" autocomplete="off" readonly onfocus="this.removeAttribute('readonly')"></label><span></span>
    <label class="fld"><span>Nova palavra-passe</span><input data-ac="senhaNova" type="password" maxlength="100" autocomplete="new-password"></label>
    <label class="fld"><span>Repita a nova</span><input data-ac="senhaNova2" type="password" maxlength="100" autocomplete="new-password"></label></div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="atlconta">Gravar</button></div></div>`+cruCard+cardAtlTreinador(a)+cardAtlOficial(a); }
/* Atleta com 18 anos ou mais que começa a treinar: pede acesso de treinador com esta conta. Quando o clube valida, a conta passa a treinador (mesmo utilizador e palavra-passe) e mantém o «Eu, atleta». */
function cardAtlTreinador(a){
  if(MOD==='cru'||(a&&a.cru)) return '';
  if(!a||(a.estado||CAP.atlEstado||'ok')==='diferente') return '';
  const p=a.trPend, near='<div class="nearmsg" data-near="atltr"></div>';
  if(p) return `<div class="card" style="max-width:560px;margin-top:14px"><h2>Acesso de treinador</h2><p>Pedido enviado ao clube <b>${esc(clubName(p.clube))}</b> (${(p.classes||[]).map(c=>esc(trClsNome(c))).join(', ')})${p.at?', em '+esc(fmtData(String(p.at).slice(0,10))):''}. Falta o clube validar.</p>
   <p class="note">Quando o clube validar, esta conta passa a ser de treinador: entra com o mesmo utilizador e a mesma palavra-passe e continua a ver os seus dados de atleta no separador «Eu, atleta».</p>
   <div class="row" style="margin-top:12px"><button class="ghost" data-act="atltrcanc">Cancelar o pedido</button></div>${near}</div>`;
  if(!a.maior) return '';
  if(!TR.clubes&&!TR.busyC){ TR.busyC=true; gasCall('treinClubes').then(t=>{ const r=JSON.parse(t); TR.clubes=r.ok?r.clubes:[]; }).catch(()=>{ TR.clubes=[]; }).finally(()=>{ TR.busyC=false; render(); }); }
  return `<div class="card" style="max-width:560px;margin-top:14px"><h2>É treinador?</h2>
   <p class="note">Se começou a treinar num clube, pode pedir acesso de treinador com esta conta. O clube tem de validar o pedido. Depois disso, a conta passa a ser de treinador (mesmo utilizador e palavra-passe) e continua a ter os seus dados de atleta no separador «Eu, atleta».</p>
   <label class="f" style="margin-top:8px;max-width:26em">Clube onde treina<select id="atrClube"><option value="">—</option>${(TR.clubes||[]).map(c=>`<option value="${esc(c)}">${esc(clubName(c))}</option>`).join('')}</select></label>
   <div style="margin-top:8px"><b>Classes que treina</b><div style="margin-top:4px">${trClsBox('data-atrc',[])}</div></div>
   <label class="f" style="margin-top:8px;max-width:26em">Palavra-passe atual (para confirmar)<input id="atrPass" type="password" maxlength="100" autocomplete="off" readonly onfocus="this.removeAttribute('readonly')"></label>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="atltrped">Pedir acesso de treinador</button></div>${near}</div>`; }
/* Atleta Cruzeiro: junta a licença desportiva à mesma conta. */
function cardCruLd(){ return `<div class="card" style="max-width:560px;margin-top:14px"><h2>Tem licença desportiva?</h2>
   <p class="note">Se tem (ou vier a ter) licença desportiva, junte-a a esta conta: continua a ser a mesma conta e os mesmos barcos. A data de nascimento da conta tem de ser igual à da inscrição, se já estiver inscrito na vela ligeira.</p>
   <label class="f" style="margin-top:8px;max-width:20em">Licença desportiva<input id="cruLd" maxlength="20" inputmode="numeric" autocomplete="off"></label>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="atlcruld">Juntar a licença</button></div><div class="nearmsg" data-near="cruld"></div></div>`; }
async function atlCruLd(){ const ld=((document.getElementById('cruLd')||{}).value||'').trim(); if(!ld){ V.msg=['err','Escreva a licença desportiva.']; render(); return; }
  try{ const r=JSON.parse(await gasCall('contaCruzeiroLd',CAP.code||'',{ld}));
    if(r.ok){ r.user=CAP.user||''; ATL.conta=null; gasSessao(r); sesGrav(r); V.msg=['ok','Licença adicionada à conta.']; }
    else V.msg=['err',({ld:'A licença desportiva deve ter só algarismos (até 12).',nasc:'A data de nascimento da conta não é igual à da inscrição com essa licença. Fale com o seu clube ou com a ARVS.',existe:'Já existe uma conta para essa licença desportiva.',temconta:'Essa licença já tem acesso à página como clube, treinador ou oficial. Entre com esse utilizador.',bloq:'Demasiadas tentativas. Espere uma hora.',jatem:'Esta conta já tem licença.'})[r.code]||('Não foi possível juntar a licença ('+r.code+').')]; }
  catch(e){ V.msg=['err','Não foi possível juntar a licença: '+String(e&&e.message||e)]; }
  render(); }
/* Atleta com 18 anos ou mais pede acesso de oficial (CR e/ou CP); só a ARVS valida. Pode coexistir com o pedido de treinador. */
const ofArea = p => [p.cr?'Comissão de Regatas':'',p.cp?'Comissão de Protestos':''].filter(Boolean).join(' e ');
function cardAtlOficial(a){
  if(a&&a.cru) return '';
  if(!a||(a.estado||CAP.atlEstado||'ok')==='diferente') return '';
  const p=a.ofPend, near='<div class="nearmsg" data-near="atlof"></div>';
  if(p) return `<div class="card" style="max-width:560px;margin-top:14px"><h2>Acesso de oficial</h2><p>Pedido enviado à ARVS: <b>${esc(ofArea(p))}</b>${p.at?', em '+esc(fmtData(String(p.at).slice(0,10))):''}. Falta a ARVS validar.</p>
   <p class="note">Quando a ARVS validar, entra com o mesmo utilizador e a mesma palavra-passe e continua a ver os seus dados de atleta no separador «Eu, atleta». Os cargos em cada etapa são atribuídos pela ARVS.</p>
   <div class="row" style="margin-top:12px"><button class="ghost" data-act="atlofcanc">Cancelar o pedido</button></div>${near}</div>`;
  if(!a.maior) return '';
  return `<div class="card" style="max-width:560px;margin-top:14px"><h2>É oficial?</h2>
   <p class="note">Se faz parte da Comissão de Regatas ou da Comissão de Protestos, pode pedir acesso de oficial com esta conta. A ARVS tem de validar o pedido e é ela que atribui os cargos em cada etapa. Pode pedir também acesso de treinador ao mesmo tempo.</p>
   <div style="margin-top:8px"><b>Comissão</b><div style="margin-top:4px"><label style="margin-right:14px;white-space:nowrap"><input type="checkbox" id="aofCR"> Comissão de Regatas</label><label style="white-space:nowrap"><input type="checkbox" id="aofCP"> Comissão de Protestos</label></div></div>
   <label class="f" style="margin-top:8px;max-width:26em">Palavra-passe atual (para confirmar)<input id="aofPass" type="password" maxlength="100" autocomplete="off" readonly onfocus="this.removeAttribute('readonly')"></label>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="atlofped">Pedir acesso de oficial</button></div>${near}</div>`; }
/* ARVS: pedidos de oficial por validar (no separador Utilizadores) */
const OFP={lista:null,busy:false};
function secOficPend(){
  if(OFP.lista===null&&!OFP.busy){ OFP.busy=true; gasCall('ofLista',CAP.code||'').then(t=>{ const r=JSON.parse(t); OFP.lista=r.ok?r.pend:{err:r.code}; }).catch(e=>{ OFP.lista={err:String(e&&e.message||e)}; }).finally(()=>{ OFP.busy=false; render(); }); }
  const L=OFP.lista;
  const corpo=!L?'<p class="mute">A carregar…</p>':L.err?`<div class="msg err">Não foi possível ler os pedidos (${esc(L.err)}).</div>`:L.length?L.map(p=>`<div class="card" style="margin:8px 0"><p><b>${esc(p.nome)}</b> (${esc(p.user)}) · L.D. ${esc(p.ld)} · pede acesso de oficial: <b>${esc(ofArea(p))}</b>${p.at?' · '+esc(fmtData(String(p.at).slice(0,10))):''}</p><div class="row"><button class="pri sm" data-act="ofok" data-u="${esc(p.user)}">Validar</button><button class="ghost sm" data-act="ofno" data-u="${esc(p.user)}">Rejeitar</button></div></div>`).join(''):'<p class="note">Não há pedidos por validar.</p>';
  return `<div class="card"><h2>Pedidos de oficial</h2><p class="note">Atletas com 18 anos ou mais podem pedir acesso de oficial. Ao validar, a conta de atleta passa a utilizador «Oficial», com a mesma L.D., o mesmo utilizador e a mesma palavra-passe, ainda sem cargos: atribua-os por etapa na lista abaixo. Se a pessoa já tiver sido validada como treinador, continua treinador e recebe os cargos na mesma lista.</p>${corpo}<div class="nearmsg" data-near="ofp"></div></div>`; }
async function atlGravarConta(){ const f={}; document.querySelectorAll('[data-ac]').forEach(i=>f[i.dataset.ac]=i.value.trim());
  if(f.senhaNova&&f.senhaNova!==f.senhaNova2){ V.msg=['err','As duas palavras-passe novas não são iguais.']; render(); return; }
  if(f.senhaNova&&f.senhaNova.length<6){ V.msg=['err',ATL_ERR.senha]; render(); return; }
  if(!f.email){ V.msg=['err','O email é obrigatório.']; render(); return; }
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)){ V.msg=['err','O email não parece válido.']; render(); return; }
  if(!f.senhaNova) delete f.senhaAtual;
  if('nome' in f){ f.nome=f.nome.replace(/\s+/g,' ').toUpperCase(); if(!f.nome||f.nome===(ATL.conta.nome||'')) delete f.nome; }
  delete f.senhaNova2; V.msg=['warn','A gravar…']; render();
  try{ const r=JSON.parse(await gasCall('gravarConta',CAP.code,f));
    if(r.ok){ ATL.conta=Object.assign({},ATL.conta,{tel:f.tel,email:f.email},f.nome?{nome:f.nome}:{},'respNome' in f?{respNome:f.respNome,respTel:f.respTel,respEmail:f.respEmail}:{});
      if(f.nome) nomeSessao(f.nome);
      if(r.token){ CAP.code=r.token; { const x=sesLer()||{}; x.token=r.token; sesGrav(x); } }
      DIRTY=false; V.msg=['ok',r.token?'Gravado. A palavra-passe foi mudada (as sessões noutros dispositivos terminaram).':'Gravado.']; }
    else V.msg=['err',ATL_ERR[r.code]||(r.code==='denied'?'A sessão expirou. Saia e entre outra vez.':'Não foi possível gravar ('+r.code+').')]; }
  catch(e){ ATL.conta=null; V.msg=['warn',e&&e.code==='tempo'?'O servidor não respondeu a tempo, mas pode ter gravado: os dados abaixo foram lidos outra vez do servidor. Confirme-os.':'Não foi possível gravar: '+String(e&&e.message||e)]; }
  render(); }
/* Grava vela e nome (o nome só se o 1.º nome ficar igual; o servidor confirma) */
async function atlGravarDados(){ const mud=[];
  for(const i of document.querySelectorAll('[data-atl]')){ const [cid,eid]=i.dataset.atl.split('|'), e=(S.entries[cid]||[]).find(x=>x.id===eid);
    if(!e||ldN(e.ld)!==ldN(CAP.ld)) continue;
    if(i.dataset.f==='sail'){ if(i.disabled) continue; const v=i.value.trim(); if(v&&v!==e.sail){ mudaVela(e,v); mud.push('vela'); } }
    else if(i.dataset.f==='name'){ const v=i.value.replace(/\s+/g,' ').trim().toUpperCase(); if(!v||v===e.name) continue;
      const min=Math.min(2,String(e.name||'').trim().split(/\s+/).length);
      if(primeiroNome(v)!==primeiroNome(e.name)||v.split(' ').length<min){ V.msg=['err',`O primeiro nome tem de continuar a ser «${String(e.name).split(/\s+/)[0]}» (pode corrigir a grafia, os nomes do meio e os apelidos). Para outras mudanças, fale com o seu clube.`]; render(); return; }
      e.name=v; mud.push('nome'); } }
  if(!mud.length){ V.msg=['ok','Não há alterações para gravar.']; render(); return; }
  const nm=(minhasEnts()[0]||{}).e; await save(`${nm?nm.name:CAP.me}: ${[...new Set(mud)].join(' e ')} corrigido${mud.length>1?'s':''} pelo atleta`); }
async function atlGravarInscricao(){ const L=abertas().filter(st=>confAberta(st)); S.out=S.out||{}; let n=0; const nomes=[], mud=[];
  for(const i of document.querySelectorAll('[data-atl][data-f="sail"]')){ if(i.disabled) continue;
    const [cid,eid]=i.dataset.atl.split('|'), e=(S.entries[cid]||[]).find(x=>x.id===eid);
    if(!e||ldN(e.ld)!==ldN(CAP.ld)) continue;
    const v=i.value.trim(); if(v&&v!==e.sail){ mudaVela(e,v); mud.push(cls(cid)?cls(cid).name:cid); } }
  L.forEach(st=>{ const o=S.out[st.id]=S.out[st.id]||{}, n0=n;
    document.querySelectorAll('[data-atlin]').forEach(i=>{ const [sid,eid]=i.dataset.atlin.split('|'); if(sid!==st.id) return;
      if(!minhasEnts().some(x=>x.e.id===eid)) return;
      if(i.checked&&o[eid]){ delete o[eid]; n++; } else if(!i.checked&&!o[eid]){ o[eid]=true; n++; } });
    if(!Object.keys(o).length) delete S.out[st.id]; if(n>n0) nomes.push(st.name); });
  const st0=L[0]||null;
  if(!n&&!mud.length){ if(st0) await atlConfirmar(st0); else { V.msg=['ok','Não há alterações para gravar.']; render(); } return; }
  const nm=(minhasEnts()[0]||{}).e, q=[]; if(n) q.push(`inscrição atualizada (${nomes.join(', ')})`); if(mud.length) q.push(`vela corrigida (${[...new Set(mud)].join(', ')})`);
  const okS=await save(`${nm?nm.name:CAP.me}: ${q.join(' e ')} pelo atleta`);
  if(okS!==false&&st0) await atlConfirmar(st0); }
/* Regista no servidor que o atleta confirmou a sua inscrição nesta etapa (a organização vê quantos já confirmaram) */
async function atlConfirmar(st){ if(!CAP.gas){ V.msg=['ok','Inscrição confirmada.']; render(); return; }
  V.msg=['warn','A confirmar…']; render();
  try{ const r=JSON.parse(await gasCall('confAtleta',CAP.code||'',st.id));
    if(r.ok){ CONF.c=r.c; V.msg=['ok','Inscrição confirmada. Obrigado.']; }
    else V.msg=['warn',r.code==='fechada'?'Gravado, mas a confirmação desta etapa já fechou.':'Gravado, mas não foi possível registar a confirmação.']; }
  catch(e){ V.msg=['warn','Gravado, mas não foi possível registar a confirmação: '+String(e&&e.message||e)]; }
  render(); }
function viewPedido(){
  const p=S.pending?.[CAP.me];
  return `<section class="band"><div class="wrap"><h1>A minha conta</h1>${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}
   ${p?`<div class="msg warn">Pedido de acesso enviado para ${esc(clubName(p.club))}. A ARVS vai aprovar.</div>`:`<div class="card"><h2>Pedir acesso</h2><p>Escolha o clube que representa. A ARVS aprova o pedido e passa a poder gerir inscrições, presenças e chegadas.</p>
   <div class="row"><select id="reqClub">${S.clubs.filter(c=>c.code!=='ARVS').map(c=>`<option value="${c.code}">${esc(c.name)}</option>`).join('')}</select><button class="pri" data-act="request">Pedir acesso</button></div></div>`}</div></section>`;
}
function stageSelect(filterFn){ const list=S.stages.filter(filterFn); if(!list.length) return '<div class="empty">Não tem etapas atribuídas.</div>';
  return `<div class="tabs" role="group" aria-label="Etapa">${list.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)}</button>`).join('')}</div>`; }
/* Utilizador «Chegadas»: só insere/altera as regatas da sua etapa (o servidor impõe o mesmo). */
function viewChegadas(){ V.stage=CAP.etapa; const st=stage(CAP.etapa);
  return `<section class="band"><div class="wrap"><h1>Chegadas</h1><p class="note" style="margin-bottom:14px">${esc(CAP.me||'')} · ${esc(st?st.name:'etapa não encontrada')}. As regatas gravadas ficam logo públicas como provisórias; quem confirma é a Comissão de Regatas.</p>
   ${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}${st?draftBanner()+secChegadas(true):''}</div></section>`; }
/* Criar e retirar utilizadores «Chegadas»: ARVS e clube organizador; o PCR vê e retira. */
const CHG={lista:null,busy:false};
const podeCriarChg = st => !!CAP.gas&&!!CAP.code&&(isAdmin()||(V.role==='club'&&ehOrg(st,V.club)));
const podeVerChg = st => !!CAP.code&&(podeCriarChg(st)||(CAP.nom||{})[st.id]==='PCR');
async function loadChg(){ if(CHG.busy) return; CHG.busy=true;
  try{ const r=JSON.parse(await gasCall('listarChegadas',CAP.code||'')); CHG.lista=r.ok?(r.lista||[]):[]; CHG.erro=!r.ok; }catch(e){ CHG.lista=[]; CHG.erro=true; } finally{ CHG.busy=false; render(); } }
function cardChegadas(st){ if(!podeVerChg(st)) return ''; if(CHG.lista===null){ loadChg(); return '<p class="mute">A carregar utilizadores de chegadas…</p>'; }
  const L=CHG.lista.filter(u=>u.etapa===st.id);
  return `<div class="card" style="margin-top:18px"><h3 style="margin-top:0">Utilizadores «Chegadas» · ${esc(st.name)}</h3><p class="note">Voluntário que só insere, corrige e fotografa as chegadas desta etapa. Não confirma nem apaga regatas.</p>
   ${CHG.erro?'<div class="msg err">Não foi possível ler a lista.</div>':''}
   ${L.length?`<div class="scroll"><table><thead><tr><th>Nome</th><th>Utilizador</th><th>Criado por</th><th></th></tr></thead><tbody>${L.map(u=>`<tr><td>${esc(u.nome)}</td><td>${esc(u.user)}</td><td>${esc(u.por||'')}</td><td><button class="sm ghost" data-act="chgdel" data-id="${esc(u.user)}">Retirar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">Ainda não há.</p>'}
   ${podeCriarChg(st)?`<div class="grid2"><label class="fld"><span>Nome da pessoa</span><input id="chgNome" maxlength="60"></label><label class="fld"><span>Utilizador (sem espaços nem acentos)</span><input id="chgUser" maxlength="30" autocapitalize="off" autocomplete="off"></label><label class="fld"><span>Palavra-passe (6 ou mais)</span><input id="chgPass" type="password" autocomplete="new-password"></label></div><button class="pri" type="button" data-act="chgnovo">Criar utilizador</button>`:''}</div>`; }
async function chgCriar(){ const val=id=>((document.getElementById(id)||{}).value||'');
  const d={nome:val('chgNome').trim(),user:val('chgUser').trim().toLowerCase(),senha:val('chgPass'),etapa:V.stage};
  if(!d.nome||!/^[a-z0-9._-]{3,30}$/.test(d.user)||d.senha.length<6){ V.msg=['err','Preencha o nome, um utilizador com 3 a 30 letras sem acentos ou números, e uma palavra-passe com 6 ou mais caracteres.']; render(); return; }
  try{ const r=JSON.parse(await gasCall('criarChegadas',d,CAP.code||''));
    V.msg=r.ok?['ok',`Utilizador «${d.user}» criado. Entregue-lhe o nome de utilizador e a palavra-passe.`]:['err',r.code==='existe'?'Esse nome de utilizador já existe.':r.code==='denied'?'Só a ARVS e o clube organizador podem criar. Se a sessão expirou, entre outra vez.':'Não foi possível criar ('+r.code+').'];
    if(r.ok) CHG.lista=null; }catch(e){ V.msg=['err','Não foi possível criar: '+String(e&&e.message||e)]; } render(); }
function chgApagar(user){ askConfirm(`Retirar o utilizador «${user}»? Deixa de poder entrar.`, async()=>{
  try{ const r=JSON.parse(await gasCall('apagarChegadas',user,CAP.code||'')); V.msg=r.ok?['ok','Utilizador retirado.']:['err','Não foi possível retirar ('+r.code+').']; CHG.lista=null; }catch(e){ V.msg=['err','Não foi possível retirar.']; } render(); }); }
function secChegadas(semTabs){
  const st=stage(V.stage); if(!canRes(st)) return stageSelect(canRes);
  if(V.editor) return raceEditor();
  const CL=usaCls(classesDe(st)); if(!CL.length) return (semTabs?'':stageSelect(canRes))+'<div class="empty">Esta prova ainda não tem classes (Administração → Calendário e regras).</div>';
  const rs=racesOf(V.cls,V.stage);
  const conf=S.races.filter(r=>r.stage===st.id); const allConf=conf.length&&conf.every(r=>r.status==='confirmada'), tr=etapaTrancada(st);
  return `${semTabs?'':stageSelect(canRes)}${clsTabs(V.cls,'data-cls',CL)}
   ${tr?`<div class="msg ok" style="margin:6px 0 14px">${TRANCADA}</div>`:`<div class="row" style="margin:6px 0 14px"><button class="pri" data-act="newrace">+ Nova regata ${esc(cls(V.cls).name)} (R${rs.length+1})</button></div>`}
   ${rs.length?`<div class="scroll"><table><thead><tr><th>Regata</th><th>Estado</th><th class="n">Linhas</th><th>Publicada</th><th></th></tr></thead><tbody>${rs.map(r=>`<tr><td><b>R${r.n}</b> · ${esc(raceLabel(r))}</td><td><span class="badge ${r.status==='confirmada'?'b-conf':'b-prov'}">${r.status==='confirmada'?'Confirmada':'Provisória'}</span></td><td class="n">${r.results.length}</td><td>${esc(r.at||'')}</td><td>${tr||(isChegadas()&&r.status==='confirmada')?'':`<button class="sm" data-act="editrace" data-id="${r.id}">Editar</button>`} ${isChegadas()||tr?'':`<button class="sm ghost" data-act="delrace" data-id="${r.id}">Apagar</button>`}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Ainda não há regatas desta classe nesta etapa.</div>'}
   ${isChegadas()?'':`${conf.length&&podeWa(st.id)?`<p style="margin-top:10px">${waLink(st.id,['Classificações ('+stageStatusTxt(st).toLowerCase()+') disponíveis.'],'resultados','Enviar classificações para o WhatsApp')}</p>`:''}
   <div class="card" style="margin-top:18px"><h3 style="margin-top:0">Fim da etapa</h3><p>Depois do último dia, com os protestos e as correções tratados, confirme a etapa. As classificações passam de provisórias a confirmadas.${isAdmin()||allConf?'':' <b>Depois de confirmar, só a ARVS a pode reabrir.</b> Num fim de semana com dois dias, não confirme no primeiro.'}</p>
   ${conf.length?(allConf?(tr?'<p class="note">Etapa confirmada. Para a reabrir, fale com a ARVS.</p>':`<button data-act="unconfirm">Reabrir etapa</button>`):`<button class="warn" data-act="confirm">Confirmar todas as regatas de ${esc(st.name)} (${conf.length})</button>`):'<p class="mute">Sem regatas para confirmar.</p>'}</div>${cardChegadas(st)}`}`;
}
/* ---------- Tempo corrigido (só cruzeiros): ToD e ToT «all purpose» do certificado ORC do ano ----------
   Prova: tm={m:'tod'|'tot'|'' (vazio = por ordem de chegada, como antes), d: distância em milhas, l: hora de largada (comum)}.
   Linha: ch = hora de chegada, pn = penalização em segundos, rt = {tod,tot} do rating USADO (fica gravado na prova: se o rating do barco mudar,
   a prova já publicada não muda sozinha).
   ToD: TC = (chegada − largada) − ToD × distância + pn   ·   ToT: TC = (chegada − largada) × ToT + pn   ·   ToT = 600 / ToD.
   Barco sem rating (pendente): não entra na classificação da prova. */
const hmsPar = s => { const m=String(s==null?'':s).trim().replace(/h/i,':').match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/); if(!m||+m[1]>23||+m[2]>59||+(m[3]||0)>59) return null; return +m[1]*3600+ +m[2]*60+ +(m[3]||0); };
const hmsTxt = s => { if(s==null||!isFinite(s)) return ''; const n=Math.round(Math.abs(s)), h=Math.floor(n/3600), m=Math.floor(n%3600/60), x=n%60; return (s<0?'−':'')+h+':'+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0'); };
function ratingDaLinha(E,l){ const q=l.rt&&!l.rtA?l.rt:null, e=ratNoDia(entryById(E.cls,l.e),E.dia||diasEtapa(stage(E.stage)||{})[0]||''); let tod=numRat(q&&q.tod!=null?q.tod:e.tod), tot=numRat(q&&q.tot!=null?q.tot:e.tot); /* rtA: rating posto agora pelo cálculo (acompanha o dia da regata); sem rtA: o gravado, não muda */
  if(tod==null&&tot!=null) tod=600/tot; if(tot==null&&tod!=null) tot=600/tod; return {tod,tot}; }
function calcTempos(E){
  const T=E.tm; if(MOD!=='cru'||!T||!T.m) return;
  const L0=hmsPar(T.l), D=numRat(T.d), ok=L0!=null&&(T.m==='tot'||D!=null);
  E.lines.forEach(l=>{ delete l.tr; delete l.tc; l.pend=false; l.semt=false;
    if(!l.e) return;
    const r=ratingDaLinha(E,l), R=T.m==='tod'?r.tod:r.tot;
    if(R==null){ l.pend=true; return; }
    if(!l.rt||l.rtA){ l.rtA=true; l.rt={tod:Math.round(r.tod*10)/10,tot:Math.round(r.tot*10000)/10000}; }
    if(!chegou(l)) return;
    const dm=String(l.ch||'').trim().match(/^\+(\d)\s*(.*)$/), dias=dm?+dm[1]:0, C=hmsPar(dm?dm[2]:l.ch); if(!ok||C==null){ l.semt=true; return; }
    let tr=C-L0+dias*86400; if(!dias&&tr<0) tr+=86400;   /* «+1 06:12:00» = no dia seguinte (provas de mais de 24 h) */
    const pn=Math.max(0,parseFloat(String(l.pn||'').replace(',','.'))||0), rt=numRat(T.m==='tod'?l.rt.tod:l.rt.tot)||R;
    l.tr=tr; l.tc=(T.m==='tod'?tr-rt*D:tr*rt)+pn; });
  const tem=E.lines.filter(l=>l.tc!=null).sort((a,b)=>a.tc-b.tc);
  const resto=E.lines.filter(l=>l.tc==null&&!l.pend&&chegou(l)), cod=E.lines.filter(l=>!chegou(l)&&!l.pend), pend=E.lines.filter(l=>l.pend);
  tem.forEach((l,i)=>{ l.tie=i>0&&Math.round(l.tc)===Math.round(tem[i-1].tc); });
  resto.forEach(l=>{ l.tie=false; });
  E.lines=[...tem,...resto,...cod,...pend]; }
function raceEditor(){
  const E=V.editor, c=cls(E.cls), ents=S.entries[E.cls];
  calcTempos(E); const TM=MOD==='cru'&&E.tm&&E.tm.m?E.tm:null, t1=TM&&E.lines.find(l=>l.tc!=null);
  const used=new Set(E.lines.map(l=>l.e).filter(Boolean));
  const semRat=TM?ents.filter(e=>!used.has(e.id)&&(S.present[E.stage]||{})[e.id]&&ratingDaLinha(E,{e:e.id}).tod==null):[];
  const missing=ents.filter(e=>!used.has(e.id) && !semRat.includes(e) && ((S.present[E.stage]||{})[e.id] || entriesWithResult(racesOf(E.cls,E.stage)).has(e.id)));
  const LG=new Map(chegadas(E.lines,l=>!l.pend).map(c=>[c.x,c.lugar]));
  const opt=(l)=>{ const m=ents.filter(e=>normSail(e.sail)===normSail(l.sail)); const list=m.length?m:ents;
    return `<select data-line="${l.k}" data-f="e" aria-label="Atleta"><option value="">${m.length?'— escolher —':'Vela não inscrita — escolher atleta'}</option>${list.map(e=>`<option value="${e.id}" ${e.id===l.e?'selected':''}>${esc(e.sail)} · ${esc(e.name)} (${esc(e.club)})</option>`).join('')}</select>`; };
  return `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(c.name)} · ${esc(stage(E.stage).name)} · R${E.n}</h2><button class="ghost" data-act="closeeditor">Fechar sem gravar</button></div>
   <div class="row" style="margin:12px 0 4px;gap:14px;flex-wrap:wrap"><label class="fld" style="margin:0"><span>Dia da regata</span><input type="date" data-ed="dia" value="${esc(E.dia||'')}"></label>
     <label class="fld" style="margin:0"><span>Hora de chegada do último barco</span><input type="time" data-ed="ult" value="${esc(E.ult||'')}"></label>
     <span class="note" style="max-width:34em">A hora limite para protestos desta classe é a hora do último barco da <b>última regata do dia</b> + ${prazoMin(E.stage)} min. Se a hora vier escrita na folha, a leitura da fotografia preenche-a.${E.ultLida?` <b>Lida na folha: ${esc(E.ultLida)}</b> — confirme.`:''}</span></div>
   ${MOD==='cru'?`<div class="card" style="margin:10px 0"><h3 style="margin-top:0">Tempo corrigido</h3><div class="row" style="gap:14px;flex-wrap:wrap;align-items:flex-end">
     <label class="fld" style="margin:0"><span>Método</span><select data-tm="m"><option value="" ${!(E.tm&&E.tm.m)?'selected':''}>Só ordem de chegada</option><option value="tod" ${E.tm&&E.tm.m==='tod'?'selected':''}>Tempo sobre distância (ToD)</option><option value="tot" ${E.tm&&E.tm.m==='tot'?'selected':''}>Tempo sobre tempo (ToT)</option></select></label>
     ${TM?`<label class="fld" style="margin:0"><span>Distância (milhas)${TM.m==='tot'?' · só ToD':''}</span><input data-tm="d" value="${esc(TM.d||'')}" inputmode="decimal" style="width:6em"></label>
     <label class="fld" style="margin:0"><span>Hora de largada (hh:mm:ss)</span><input data-tm="l" value="${esc(TM.l||'')}" placeholder="12:00:00" inputmode="numeric" style="width:8em"></label>`:''}</div>
     ${TM?`<p class="note" style="margin-bottom:0">${TM.m==='tod'?'TC = tempo real − ToD × distância + penalização.':'TC = tempo real × ToT + penalização.'} Rating do certificado do ano, all purpose; fica guardado nesta prova. Os barcos ficam ordenados pelo tempo corrigido. Barcos sem rating (pendentes) não entram.${hmsPar(TM.l)==null?' <b>Falta a hora de largada.</b>':''}${TM.m==='tod'&&numRat(TM.d)==null?' <b>Falta a distância.</b>':''}</p>`:'<p class="note" style="margin-bottom:0">Sem método, a classificação segue a ordem de chegada escrita abaixo.</p>'}</div>`:''}
   ${fotoOn()?`<div class="row" style="margin:14px 0"><label class="btn" for="photoCam">Tirar fotografia</label><input id="photoCam" type="file" accept="image/*" capture="environment" style="display:none"><label class="btn" for="photoIn">Escolher da galeria</label><input id="photoIn" type="file" accept="image/*" style="display:none">
     <label class="row mute" style="gap:6px"><input type="checkbox" id="careful" ${E.careful?'checked':''}> leitura cuidadosa (mais lenta)</label></div>`:'<p class="mute">A leitura automática de fotografias não está disponível aqui; escreva as velas à mão.</p>'}
   ${E.photoUrl?`<p><img class="photo" src="${esc(E.photoUrl)}" alt="Folha de chegadas"></p>`:''}
   ${E.reading?`<div class="msg warn pulse">A ler a folha… ${esc(E.reading)}</div>`:''}
   ${E.notes?`<div class="msg warn">Notas da leitura: ${esc(E.notes)}</div>`:''}
   ${E.sugestao?(()=>{ const g=E.sugestao, nm=esc(cls(g.cls).name); return `<div class="msg warn">Esta folha parece ser de <b>${nm}</b>: ${g.n} das ${g.total} velas lidas estão inscritas nessa classe, e não em ${esc(c.name)}. ${g.publicada?`Esta regata já está publicada em ${esc(c.name)}: feche sem gravar e abra uma regata nova de ${nm}.`:`<button class="pri sm" data-act="mudarfrota">Mudar para ${nm} R${racesOf(g.cls,E.stage).length+1}</button> <button class="sm ghost" data-act="ignorarfrota">Manter em ${esc(c.name)}</button>`}</div>`; })():''}
   ${E.mista?`<div class="msg ok">Folha mista: estes barcos vieram da mesma folha de ${esc(E.mista)}. Os lugares abaixo já são só desta classe.</div>`:''}
   ${E.outras?.length?`<div class="msg warn">Esta folha tem também ${E.outras.map(o=>`<b>${o.lines.length} barco(s) de ${esc(cls(o.cls).name)}</b> (velas ${o.lines.map(l=>esc(l.sail)+(l.code?' '+l.code:'')).join(', ')})`).join(' e ')}. Foram separados desta lista; ${E.lines.length?'depois de publicar esta regata abre-se':'ao carregar em «Publicar provisória» abre-se'} a regata ${E.outras.map(o=>esc(cls(o.cls).name)+' R'+(racesOf(o.cls,E.stage).length+1)).join(' e ')} com esses barcos, pela mesma ordem, para conferir e publicar. <button class="sm ghost" data-act="naoseparar">Não criar (ignorar esses barcos)</button></div>`:''}
   <div class="scroll"><table><thead><tr><th class="n">Lugar</th><th>Vela</th><th>Atleta</th><th>Código</th>${TM?'<th>Chegada</th><th class="n" title="Penalização em segundos">Pen. (s)</th><th class="n">Tempo real</th><th class="n">T. corrigido</th><th class="n">Dif. 1.º</th>':''}${isAdmin()&&!TM?'<th>Empate</th>':''}<th></th></tr></thead><tbody>
   ${E.lines.map((l,i)=>{ const fin=chegou(l)&&!l.pend; const ok=!!l.e;
     const tmc=TM?(l.pend?`<td colspan="5"><span class="bad">Rating pendente: não entra na classificação desta prova.</span></td>`
       :`<td>${!chegou(l)?'':`<input class="small" style="width:7em" data-line="${l.k}" data-f="ch" value="${esc(l.ch||'')}" placeholder="hh:mm:ss" title="Se chegar no dia seguinte e a prova durar mais de 24 h, escreva +1 antes da hora (ex.: +1 06:12:00)" inputmode="numeric" aria-label="Hora de chegada">`}</td>
       <td class="n">${!chegou(l)?'':`<input class="small" style="width:4.5em" data-line="${l.k}" data-f="pn" value="${esc(l.pn||'')}" inputmode="decimal" aria-label="Penalização em segundos">`}</td>
       <td class="n">${l.tr!=null?hmsTxt(l.tr):''}</td><td class="n">${l.tc!=null?hmsTxt(l.tc):(fin&&!l.code?'<span class="mute">falta hora</span>':'')}</td><td class="n">${l.tc!=null&&t1?hmsTxt(l.tc-t1.tc):''}</td>`):'';
     return `<tr><td class="n">${fin?LG.get(l):'—'}</td><td><input class="sail" data-line="${l.k}" data-f="sail" value="${esc(l.sail)}" inputmode="numeric" aria-label="Vela">${l.doubt?' <span class="bad" title="leitura duvidosa">?</span>':''}</td>
       <td>${opt(l)}${!ok?' <span class="bad">!</span>':''}${l.nota?`<div class="note">${esc(l.nota)}</div>`:''}</td>
       <td><select data-line="${l.k}" data-f="code" aria-label="Código" ${cpFixo(l)?'disabled title="Decisão da Comissão de Protestos: só a ARVS a pode mudar"':''}><option value="">chegou</option>${CODES.map(k=>`<option ${l.code===k?'selected':''}>${k}</option>`).join('')}</select>${l.code==='SCP'?` <input class="small" style="width:4.5em" ${cpFixo(l)?'disabled':''} data-line="${l.k}" data-f="pct" value="${esc(l.pct||20)}" inputmode="decimal" aria-label="Penalização em %" title="Penalização em % dos barcos inscritos (regra 44.3), decidida pela Comissão de Protestos"> %`:''}</td>
       ${tmc}${isAdmin()&&!TM?`<td><input type="checkbox" data-line="${l.k}" data-f="tie" ${l.tie?'checked':''} ${i&&fin?'':'disabled'} aria-label="empatado com o anterior" title="Empate na linha de chegada (regra A7)"></td>`:''}
       <td>${TM?'':`<button class="sm ghost" data-act="up" data-k="${l.k}" aria-label="subir">↑</button><button class="sm ghost" data-act="down" data-k="${l.k}" aria-label="descer">↓</button>`}<button class="sm ghost" data-act="rmline" ${cpFixo(l)?'disabled title="Decisão da Comissão de Protestos"':''} data-k="${l.k}" aria-label="apagar">✕</button></td></tr>`; }).join('')}
   </tbody></table></div>
   <div class="row" style="margin-top:10px"><input class="sail" id="addSail" placeholder="vela" inputmode="numeric"><button data-act="addline">+ Acrescentar chegada</button></div>
   ${isAdmin()?`<details style="margin-top:10px"${E.colar?' open':''}><summary>Colar lista de velas (ARVS)</summary><p class="note">Velas pela ordem de chegada, separadas por espaços, vírgulas ou linhas. Um código (DNF, OCS…) a seguir à vela aplica-se a essa vela. Velas de ${esc(familia(E.cls).map(id=>cls(id).name).join(' / '))} são separadas pela classe em que estão inscritas.</p>
     <textarea id="listaVelas" rows="3" style="width:100%" placeholder="2805, 3120, 2977, 3301 DNF">${esc(E.colar||'')}</textarea><div class="row" style="margin-top:6px"><button data-act="colarlista">Preencher a partir da lista</button></div></details>`:''}
   ${semRat.length?`<div class="msg warn">Sem rating (pendente), não entram nesta prova: ${semRat.map(e=>esc((e.sail?e.sail+' ':'')+e.name)).join(', ')}. Entram quando a ARVS ou a organização definir o rating.</div>`:''}
   ${missing.length?`<h3>Inscritos sem resultado nesta regata (contam DNF)</h3><div class="row">${missing.map(e=>`<span class="card" style="padding:6px 10px">${esc(e.sail)} ${esc(e.name)} <button class="sm" data-act="addcode" data-e="${e.id}" data-code="DNS">DNS</button><button class="sm" data-act="addcode" data-e="${e.id}" data-code="DNF">DNF</button><button class="sm" data-act="addcode" data-e="${e.id}" data-code="">chegou</button></span>`).join('')}</div>`:''}
   ${(()=>{ const others=ents.filter(e=>!used.has(e.id)&&!missing.includes(e)); return others.length?`<details style="margin-top:10px"><summary>Outros inscritos da classe (${others.length})</summary><div class="row" style="margin-top:8px">${others.map(e=>`<span class="card" style="padding:6px 10px">${esc(e.sail)} ${esc(e.name)} <button class="sm" data-act="addcode" data-e="${e.id}" data-code="">chegou</button><button class="sm" data-act="addcode" data-e="${e.id}" data-code="DNF">DNF</button></span>`).join('')}</div></details>`:''; })()}
   <div class="row" style="margin-top:18px"><button class="pri" data-act="saverace">Publicar provisória</button><span class="note">A página pública atualiza logo. Pode corrigir depois.</span></div></div>`;
}
function secPresencas(){
  const st=stage(V.stage), CL=usaCls(classesDe(st)); const pres=S.present[st.id]||{};
  if(!CL.length) return stageSelect(()=>true)+'<div class="empty">Esta prova ainda não tem classes.</div>';
  const ents=S.entries[V.cls].filter(e=>!isOut(st.id,e.id)||pres[e.id]).sort(bySailClub);
  const can=e=>canStage(st)||canEntry(e);
  return `${stageSelect(()=>true)}${clsTabs(V.cls,'data-cls',CL)}<p class="note">Marque quem está inscrito nesta etapa. Quem não estiver marcado e não tiver resultados não conta na classificação da etapa.</p>
   ${canStage(st)?`<div class="row" style="margin-bottom:8px"><button class="sm" data-act="presall">Marcar todos</button><button class="sm ghost" data-act="presnone">Desmarcar todos</button></div>`:''}
   <div class="scroll"><table><thead><tr><th>Presente</th><th class="stick">Atleta</th><th>Vela</th><th>Clube</th><th>Cat.</th></tr></thead><tbody>
   ${ents.map(e=>`<tr><td><input type="checkbox" data-pres="${e.id}" ${pres[e.id]?'checked':''} ${can(e)?'':'disabled'} aria-label="presente"></td><td class="stick">${esc(e.name)}</td><td>${esc(e.sail)}</td><td>${esc(e.club)}</td><td>${esc(entCats(V.cls,e,stageYear(st)).join(' · '))}</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="savepres">Gravar presenças</button></div>`;
}
function catsHtml(c,e,ed,ry){ const auto=!!birthYear(e.birth), now=entCats(c.id,e,ry); if(!c.cats.length) return ''; return `<div class="catsel" style="grid-template-columns:repeat(${Math.ceil(c.cats.length/2)},max-content)">`+c.cats.map(k=>{ const byAge=auto&&AGE_CATS[k]; return `<label${byAge?` title="Calculada pelo ano de nascimento em cada etapa"`:''}><input type="checkbox" data-ent="${e.id}" data-f="cat" data-cat="${k}" ${(byAge?now:(e.cats||[])).includes(k)?'checked':''} ${ed&&!byAge?'':'disabled'}>${k}${byAge?'*':''}</label>`; }).join('')+'</div>'; }
/* Ao escrever a data de nascimento, as categorias por idade ficam logo marcadas (só naquela linha; nada se grava aqui) */
document.addEventListener('input',ev=>{ const t=ev.target; if(!t||!t.dataset||t.dataset.f!=='nasc'||!t.dataset.ent||!t.closest('[data-insc]')) return;
  const c=cls(V.cls), e=(S.entries[V.cls]||[]).find(x=>x.id===t.dataset.ent), q=t.closest('tr').querySelector('[data-catsde]'), y=birthYear(t.value); if(!c||!e||!q||(t.value&&!(y>1900))) return;
  q.querySelectorAll('[data-f="cat"]').forEach(i=>{ if(mexido(i)) lerEnt(i); }); q.innerHTML=catsHtml(c,Object.assign({},e,{birth:t.value?y:t.dataset.orig?undefined:e.birth}),true,refYear()); });
function secInscritos(){
  if(CRU) return secInscritosCru();
  if(!cls(V.cls)) usaCls(clsCampeonato());
  const c=cls(V.cls), ents=S.entries[V.cls].slice().sort(bySailClub), ry=refYear();
  const proprias=S.stages.filter(st=>st.prova&&classesDe(st).some(k=>k.prova)).map(st=>`<p class="note" style="margin:8px 0 2px"><b>${esc(st.name)}</b> · lista própria</p>${clsTabs(V.cls,'data-cls',classesDe(st).filter(k=>k.prova))}`).join('');
  return `${clsTabs(V.cls)}${proprias}${pendTxt()}<p class="note">${ents.length} inscritos. ${isAdmin()?'Pode alterar todos.':'Pode alterar os atletas do seu clube.'} Com o ano de nascimento preenchido, as categorias por idade (${Object.keys(AGE_CATS).join(', ')}) são calculadas sozinhas em cada etapa, pelos anos que o atleta faz no ano da etapa (marcadas com *; aqui mostradas para ${ry}). A data de nascimento completa só se vê com sessão iniciada; na página pública aparece só o ano.</p>
   <div class="scroll" data-insc><table><thead><tr><th>Vela</th><th class="stick">Atleta</th><th>Lic. desp.</th><th>Nascimento</th><th>Clube</th><th>Categorias</th><th></th></tr></thead><tbody>
   ${ents.map(e=>{ const ed=canEntry(e), fx=!!e.ant&&!isAdmin(); return `<tr><td>${ed&&!velaGelada()?`<input class="sail" data-ent="${e.id}" data-f="sail" value="${esc(e.sail)}">`:esc(e.sail)}</td>
     <td class="stick">${ed&&!fx?`<input data-ent="${e.id}" data-f="name" value="${esc(e.name)}" style="width:16em">`:esc(e.name)}${idadeAviso(V.cls,e)}</td>
     <td>${ed&&!(fx&&e.ld)?`<input class="small" data-ent="${e.id}" data-f="ld" value="${esc(e.ld)}">`:esc(e.ld)}</td>
     <td>${nascCell(e,ed&&!(fx&&nascOf(e)))}</td>
     <td>${isAdmin()||listaPropriaMinha()?`<select data-ent="${e.id}" data-f="club">${S.clubs.map(k=>`<option value="${k.code}" ${k.code===e.club?'selected':''}>${esc(k.code)}</option>`).join('')}</select>`:esc(e.club)}</td>
     <td data-catsde="${e.id}">${catsHtml(c,e,ed,ry)}</td>
     <td>${ed&&isAdmin()?`<button class="sm ghost" data-act="delent" data-id="${e.id}">Retirar</button>`:''}</td></tr>`; }).join('')}
   </tbody></table></div>
   <div class="row" style="margin-top:12px"><button data-act="addent">+ Novo atleta</button><button class="pri" data-act="saveents">Gravar inscritos</button></div>`;
}

/* ---------- Cruzeiros: barcos e inscrição por etapa (só nesta página) ----------
   Os barcos são S.entries['cru-orc']: {id,sail,name,modelo,club,anoC,cdl,sb,open,tot,tod,src}. open = sem certificado ORC válido («ORC Open»);
   tot/tod = rating (ToT e ToD); src='manual' quando o valor foi inserido à mão (só a ARVS e o clube organizador). A inscrição na etapa é S.present[etapa][barco]. */
const ratingPode = () => isAdmin() || (V.role==='club' && S.stages.some(st=>!st.prova&&ehOrg(st,V.club)));
const numRat = v => { const x=parseFloat(String(v==null?'':v).replace(',','.')); return isFinite(x)&&x>0?x:null; };
const fRat = v => { const x=numRat(v); return x==null?'':String(x).replace('.',','); };
const normCru = x => String(x==null?'':x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
function importarCru(txt,pres){
  const L=S.entries[CLS_ORC]=S.entries[CLS_ORC]||[], st=stage(V.stage), avisos=[]; let n=0, ig=0;
  const clube=v=>{ const k=normCru(v); if(!k) return ''; const c=S.clubs.find(c=>normCru(c.code)===k||normCru(c.name)===k); if(!c) avisos.push('clube «'+v+'» desconhecido'); return c?c.code:''; };
  String(txt||'').split(/\r?\n/).forEach(lin=>{ if(!lin.trim()) return; const c=lin.split('\t').map(x=>x.trim());
    if(/^vela$/i.test(c[0])&&/^barco$/i.test(c[1]||'')) return;
    const [sail,name,marca,modelo,skipper,cl,ano,cdl]=c; if(!name) return;
    const club=clube(cl), dup=L.find(e=>normCru(e.name)===normCru(name)&&(!club||!e.club||e.club===club));
    if(dup){ ig++; if(pres&&st){ S.present[st.id]=S.present[st.id]||{}; S.present[st.id][dup.id]=true; } return; }
    const e={id:CLS_ORC+'-n'+uid(),sail:sail||'',name:name.toUpperCase(),club,open:true,sb:false};
    if(marca) e.marca=marca; if(modelo) e.modelo=modelo; if(skipper) e.skipper=skipper;
    const y=parseInt(ano,10); if(y>0) e.anoC=y; const d=numRat(cdl); if(d!=null) e.cdl=String(d);
    L.push(e); n++; if(pres&&st){ S.present[st.id]=S.present[st.id]||{}; S.present[st.id][e.id]=true; } });
  return `${n} barco(s) importado(s)${ig?`, ${ig} já existia(m)`:''}.${avisos.length?' Atenção: '+[...new Set(avisos)].join('; ')+'.':''} Carregue em «Gravar inscritos» para guardar.`;
}
/* ---------- Propor ratings (ficheiros ORC no Drive, lidos pelo servidor) ----------
   O servidor só devolve as linhas dos barcos pedidos. Nada muda até o utilizador aceitar e gravar. */
const PROP_ERROS={ denied:'Sem permissão (só a ARVS e o clube organizador).', semPasta:'O servidor não encontra a pasta «ORC» no Drive.', semFicheiros:'A pasta «ORC» não tem os ficheiros POR, ESP e MUNDO do ano (por exemplo POR2026.json).', erro:'Pedido inválido.' };
async function propRatPedir(){
  V.msg=null;
  const st=stage(V.stage), pres=st?(S.present[st.id]||{}):{}, todos=(S.entries[CLS_ORC]||[]).filter(e=>pres[e.id]);
  const alvo=todos.filter(e=>!e.src&&!e.tot&&!e.tod), manuais=todos.length-alvo.length;
  if(!alvo.length){ V.propRat={err:todos.length?'Os barcos desta etapa já têm rating atribuído. Para procurar outro, retire primeiro o rating ao barco («Limpar rating»).':'Marque primeiro os barcos «Na etapa».'}; render(); return; }
  V.propRat={busy:true}; render();
  try{
    const r=JSON.parse(await gasCall('propRatings',CAP.code||'',JSON.stringify(alvo.map(e=>({id:e.id,name:e.name,sail:e.sail||'',marca:e.marca||'',modelo:e.modelo||''})))));
    if(!r.ok){ V.propRat={err:PROP_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').')}; render(); return; }
    const ok={}; r.prop.forEach(p=>{ ok[p.id]=!!(p.sel&&p.tipo==='proprio'&&!p.avisos.length); });
    V.propRat={prop:r.prop,fontes:r.fontes,ano:r.ano,ok,manuais};
  }catch(e){ V.propRat={err:e instanceof SyntaxError?'O servidor ainda não tem esta função: é preciso atualizá-lo (Código.gs) e implementar de novo.':'Não foi possível pedir ao servidor: '+String(e&&e.message||e)}; }
  render();
}
function propRatLerMarcas(){ const P=V.propRat; if(!P||!P.ok) return; document.querySelectorAll('[data-prop]').forEach(i=>{ P.ok[i.dataset.prop]=i.checked; }); }
function propRatAplicar(soId){
  const P=V.propRat; if(!P||!P.prop) return; propRatLerMarcas(); readEntryInputs(); lerPresCru(); let n=0, cdl=0, sb=0;
  P.prop.forEach(p=>{ if(!p.sel||(soId?p.id!==soId:!P.ok[p.id])) return; const e=(S.entries[CLS_ORC]||[]).find(x=>x.id===p.id); if(!e||e.src) return; const c=p.sel;
    e.tot=String(c.tot); e.tod=String(c.tod); e.src='orc';
    e.fonte={t:p.tipo,passo:p.passo||c.passo||'',pais:c.pais,ref:c.ref,data:c.data,nome:c.nome,classe:c.classe,ano:c.ano,est:c.est?1:0}; if(p.tipo==='equiv') e.fonte.eq=String(p.eqq||'').slice(0,60);
    /* Sportboat pela divisão ORC do certificado (div «S»), próprio ou de onde vem o rating; o clube pode depois marcar/desmarcar */
    if(c.div){ e.sb=String(c.div).toUpperCase()==='S'; e.fonte.div=String(c.div).toUpperCase(); if(e.sb) sb++; }
    if(p.tipo==='proprio'){ e.open=false; if(c.cdl&&String(e.cdl||'')!==String(c.cdl)){ e.cdl=String(c.cdl); cdl++; } if(!e.anoC&&c.constr>1800) e.anoC=Math.round(c.constr); }
    n++; });
  if(soId){ /* um só barco: tira-o da lista e deixa o painel aberto nos restantes */
    const p=P.prop.find(x=>x.id===soId); if(p&&n){ const c=p.sel; p.feito=`ToT ${String(c.tot).replace('.',',')} · ToD ${String(c.tod).replace('.',',')}${cdl?' · CDL atualizado':''}${sb?' · marcado como Sportboat':''}.`; }
    V.msg=null; V.anc=null; render(); return; }
  V.propRat=null; V.msg=n?['warn',`${n} rating(s) aplicado(s)${cdl?` (CDL atualizado em ${cdl} barco(s) com certificado próprio)`:''}${sb?`; ${sb} marcado(s) como Sportboat pela divisão ORC do certificado`:''}. Carregue em «Gravar inscritos» para guardar.`]:null; render();
}
async function propRatEquiv(id){
  const P=V.propRat; if(!P||!P.prop) return; V.msg=null; propRatLerMarcas(); readEntryInputs(); lerPresCru();
  const inp=document.querySelector('[data-eqq="'+id+'"]'), q=String(inp&&inp.value||'').trim(), p=P.prop.find(x=>x.id===id); if(!p) return;
  P.eqmsg=P.eqmsg||{};
  if(q.length<3){ P.eqmsg[id]='Escreva o modelo (por exemplo «Beneteau First 36.7»).'; render(); return; }
  P.eqmsg[id]='A procurar…'; render();
  try{
    const r=JSON.parse(await gasCall('propModelo',CAP.code||'',q));
    if(!r.ok){ P.eqmsg[id]=PROP_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').'); }
    else if(!r.cand.length){ P.eqmsg[id]='Sem certificados de «'+q+'» nos ficheiros.'; }
    else{ p.eq=r.cand; p.eqq=q; p.eqaprox=!!r.aprox; p.eqi=0; p.sel=r.cand[0]; p.tipo='equiv'; p.passo=r.cand[0].passo; p.avisos=[]; P.ok[id]=true; delete P.eqmsg[id]; }
  }catch(e){ P.eqmsg[id]=e instanceof SyntaxError?'O servidor ainda não tem esta função: é preciso atualizá-lo (Código.gs) e implementar de novo.':'Não foi possível pedir ao servidor.'; }
  render();
}
document.addEventListener('change', ev=>{ const t=ev.target; if(!t||!t.dataset||!t.dataset.eqsel) return; const P=V.propRat, p=P&&P.prop&&P.prop.find(x=>x.id===t.dataset.eqsel); if(!p||!p.eq) return;
  V.msg=null; propRatLerMarcas(); readEntryInputs(); lerPresCru(); p.eqi=+t.value; p.sel=p.eq[p.eqi]; p.passo=p.sel.passo; render(); });
/* ---------- Mensagem aos donos dos barcos (e-mail pelo servidor; ARVS e clube organizador) ---------- */
const MD_ERROS={ denied:'Sem permissão (só a ARVS e o clube organizador).', vazio:'Escreva o assunto e a mensagem.', muitos:'Demasiados destinatários de uma vez (máximo 80). Envie por partes.', erro:'Pedido inválido.' };
function msgDonosPanel(){
  const M=V.msgDonos; if(!M) return '';
  const st=stage(V.stage), pres=st?(S.present[st.id]||{}):{}, n=(S.entries[CLS_ORC]||[]).filter(e=>pres[e.id]).length;
  let res='';
  if(M.err) res=`<p class="note" style="color:#b42318">${esc(M.err)}</p>`;
  else if(M.res){ const r=M.res; res=`<p class="note"><b>${r.enviados}</b> e-mail(s) enviado(s)${r.falhas?`, <b>${r.falhas}</b> falharam`:''}. `+(r.semDono.length?`Sem conta associada (não recebem): ${esc(r.semDono.join(', '))}. `:'')+(r.semEmail.length?`Sem e-mail da conta ou tripulação: ${esc(r.semEmail.join(', '))}.`:'')+'</p>'; }
  return `<div class="card" style="margin-top:12px"><h3>Mensagem aos donos dos barcos</h3>
   <p class="note">Segue por e-mail para a conta do dono de cada barco inscrito nesta etapa (${n} barco(s)) e, em cópia, para os tripulantes com e-mail no contacto. Barcos sem conta associada não recebem.</p>
   <label class="fld"><span>Assunto</span><input data-md="assunto" maxlength="120" value="${esc(M.assunto||'')}"></label>
   <label class="fld"><span>Mensagem</span><textarea data-md="texto" rows="5" maxlength="4000">${esc(M.texto||'')}</textarea></label>
   <label><input type="checkbox" data-md="soPend" ${M.soPend?'checked':''}> Só os barcos com rating pendente</label>
   ${res}
   <div class="row" style="margin-top:8px"><button class="pri" data-act="mdonosok" ${M.busy?'disabled':''}>${M.busy?'A enviar…':'Enviar'}</button><button class="ghost" data-act="mdonos0">Fechar</button></div></div>`;
}
document.addEventListener('input', ev=>{ const t=ev.target; if(t&&t.dataset&&t.dataset.md&&V.msgDonos){ V.msgDonos[t.dataset.md]=t.type==='checkbox'?t.checked:t.value; } });
document.addEventListener('change', ev=>{ const t=ev.target; if(t&&t.dataset&&t.dataset.md==='soPend'&&V.msgDonos){ V.msgDonos.soPend=t.checked; } });
async function msgDonosEnviar(){
  const M=V.msgDonos, st=stage(V.stage); if(!M||!st||M.busy) return;
  if(!(M.assunto||'').trim()||(M.texto||'').trim().length<3){ M.err=MD_ERROS.vazio; render(); return; }
  askConfirm('Enviar esta mensagem por e-mail aos donos dos barcos inscritos nesta etapa?',async()=>{
    M.busy=true; M.err=''; M.res=null; render();
    try{
      const r=JSON.parse(await gasCall('mensagemBarcos',CAP.code,st.id,JSON.stringify({assunto:M.assunto,texto:M.texto,soPend:!!M.soPend})));
      if(r.ok) M.res=r; else M.err=MD_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').');
    }catch(e){ M.err=e instanceof SyntaxError?'O servidor ainda não tem esta função: é preciso atualizá-lo (Código.gs) e implementar de novo.':'Não foi possível enviar: '+String(e&&e.message||e); }
    M.busy=false; render();
  });
}
function propRatPanel(){
  const P=V.propRat; if(!P) return '';
  const cab='<div class="card" style="margin-top:12px"><h3>Propor ratings</h3>', fim='<div class="row" style="margin-top:8px"><button class="ghost" data-act="proprat0">Fechar</button></div></div>';
  if(P.busy) return cab+'<p class="note">A ler os ficheiros ORC…</p></div>';
  if(P.err) return cab+`<div class="msg warn">${esc(P.err)}</div>`+fim;
  const ents=S.entries[CLS_ORC]||[], nome=id=>{ const e=ents.find(x=>x.id===id); return e?e.name:'?'; };
  const dest={POR:'Portugal',ESP:'Espanha',outra:'outra zona'};
  const lin=P.prop.map(p=>{ if(p.feito) return `<tr><td><b>${esc(nome(p.id))}</b></td><td colspan="6"><span class="badge b-conf">Aplicado</span> ${esc(p.feito)} <span class="mute">Falta «Gravar inscritos».</span></td></tr>`;
    const c=p.sel, av=p.avisos.length?`<div class="mute pw">⚠ ${p.avisos.map(esc).join('; ')}</div>`:'';
    const eqc=`<td><input type="text" data-eqq="${esc(p.id)}" value="${esc(p.eqq||'')}" placeholder="ex.: Beneteau First 36.7" aria-label="modelo equivalente de ${esc(nome(p.id))}"><button class="ghost" data-act="propeq" data-id="${esc(p.id)}">Procurar</button>${P.eqmsg&&P.eqmsg[p.id]?`<div class="mute pw">${esc(P.eqmsg[p.id])}</div>`:''}</td>`;
    if(!c) return `<tr><td><b>${esc(nome(p.id))}</b></td><td colspan="4"><span class="mute">Nada encontrado nos ficheiros. Pode procurar um modelo equivalente (à direita) ou procurar no Sailor Services e inserir o rating à mão.</span>${av}</td><td></td>${eqc}</tr>`;
    const sel=p.tipo==='equiv'&&p.eq?`<select data-eqsel="${esc(p.id)}" aria-label="certificado equivalente">${p.eq.map((x,i)=>`<option value="${i}" ${i===p.eqi?'selected':''}>${esc(dest[x.passo]||'')}${x.ano?' '+x.ano+(x.est?' est.':''):''}: ${esc(x.nome)} (${esc(x.classe)}) · ToT ${esc(String(x.tot).replace('.',','))}</option>`).join('')}</select>${p.eqaprox?'<div class="mute pw">⚠ sem modelo exatamente igual; são modelos de nome parecido</div>':''}`:'';
    const lista=p.tipo!=='equiv'&&p.cand&&p.cand.length>1?`<details class="mute pw"><summary>${p.n>p.cand.length?`${p.cand.length} de ${p.n}`:p.cand.length} certificados encontrados (barco · modelo · ToT)</summary>${p.cand.map(x=>`<div>${esc(x.nome)} · <b>${esc(x.classe)}</b> · ${esc(x.pais)}${x.ano?' '+x.ano:''}${x.est?' est.':''} · ToT ${esc(String(x.tot).replace('.',','))}</div>`).join('')}</details>`:'';
    const anoT=x=>x&&x.ano?`${x.ano}${x.est?', estimado':''}`:'', nT=p.n>1?` — ${p.n} certificados, ToT de ${esc(String(p.min).replace('.',','))} a ${esc(String(p.max).replace('.',','))}; vale o mais penalizante`:'';
    const tipo=p.tipo==='proprio'?'Certificado próprio'+nT:p.tipo==='antigo'?`Mesmo barco, certificado de ${anoT(c)}${nT}`:p.tipo==='parecido'?`Modelo parecido «${esc(c.classe)}», ${dest[p.passo]||''}, ${anoT(c)}${nT}`:p.tipo==='equiv'?`Equivalente a «${esc(p.eqq)}», ${dest[p.passo]||''}${p.eq.length>1?` (do mais penalizante, ${p.eq.length} certificados)`:''}`:`Mesmo modelo, ${dest[p.passo]||''}, ${anoT(c)}${nT}`;
    return `<tr><td><b>${esc(nome(p.id))}</b></td><td><div>${tipo}</div><div class="pc">${esc(c.nome)} <span class="mute">${esc(c.classe)} · ${esc(c.pais)} · ${esc(c.tipo)} · ${esc(c.data)}${String(c.div||'').toUpperCase()==='S'?' · Sportboat':''}</span></div>${sel}${lista}${av}</td><td>${esc(c.cdl==null?'':String(c.cdl).replace('.',','))}</td><td>${esc(String(c.tod).replace('.',','))}</td><td>${esc(String(c.tot).replace('.',','))}</td><td><button class="sm pri" data-act="propratum" data-id="${esc(p.id)}" aria-label="Aplicar a ${esc(nome(p.id))}">Aplicar</button></td>${eqc}</tr>`; }).join('');
  const fx=P.fontes.map(f=>`${esc(f.ficheiro)} (${f.n} certificados, ${esc(f.modif)})`).join('; ');
  return cab+`<p class="note">Ordem: 1.º certificado próprio do ano em curso; depois, ano a ano do mais recente ao mais antigo, o mesmo barco e o mesmo modelo (Portugal, Espanha, mundo). Entre barcos iguais vale o certificado mais penalizante (ToT mais alto), exceto se um deles for o próprio barco. Nos anos anteriores o ToD/ToT é estimado a partir do certificado desse ano. Só propõe: carregue em «Aplicar» na linha de cada barco e, no fim, em «Gravar inscritos». Confirme bem as propostas que não são do certificado próprio. Os certificados próprios passam o barco a «Certificado» e atualizam o CDL; o rating pelo modelo (ou por «Modelo equivalente», que pode escrever em qualquer linha) mantém o «ORC Open». Ficheiros: ${fx}.${P.manuais?` ${P.manuais} barco(s) já com rating atribuído não entram (para procurar outro, use «Limpar rating» nesse barco).`:''}</p>
   <div class="scroll"><table class="prtab"><thead><tr><th>Barco</th><th>Proposta e certificado</th><th>CDL</th><th>ToD</th><th>ToT</th><th>Aplicar</th><th>Modelo equivalente</th></tr></thead><tbody>${lin}</tbody></table></div>
   <div class="row" style="margin-top:8px"><button class="ghost" data-act="proprat0">Fechar</button></div></div>`;
}
/* Verificar certificados: compara os barcos com certificado presentes na etapa com os ficheiros ORC do Drive
   (mesma função do servidor que o «Propor ratings»). Só mostra diferenças; cada uma aplica-se à mão. */
function vcFim(st){ const d=st?diasEtapa(st):[]; return d.length?d[d.length-1]:''; }
function vcPode(st){ if(!st) return false; if(isAdmin()) return true; const f=vcFim(st), hoje=new Date().toISOString().slice(0,10); return !f||f>=hoje; }
async function vcPedir(){
  V.msg=null; V.propRat=null;
  const st=stage(V.stage), pres=st?(S.present[st.id]||{}):{}, alvo=(S.entries[CLS_ORC]||[]).filter(e=>pres[e.id]&&!e.open);
  if(!alvo.length){ V.verCert={err:'Não há barcos com certificado inscritos nesta etapa.'}; render(); return; }
  { const m=inscMud(); if(DIRTY||m.ins.size||m.ret.size||CRU_NOVOS.size){ V.verCert={err:'Há alterações por gravar: carregue primeiro em «Gravar inscritos» e depois verifique os certificados.'}; render(); return; } }
  V.verCert={busy:true}; render();
  try{
    const r=JSON.parse(await gasCall('propRatings',CAP.code||'',JSON.stringify(alvo.map(e=>({id:e.id,name:e.name,sail:e.sail||'',marca:e.marca||'',modelo:e.modelo||''})))));
    if(!r.ok){ V.verCert={err:PROP_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').')}; render(); return; }
    const f4=x=>{ const n=numRat(x); return n?Math.round(n*10000)/10000:null; }, f1=x=>{ const n=numRat(x); return n?Math.round(n*10)/10:null; }, vir=x=>String(x).replace('.',',');
    const lst=[]; let iguais=0;
    alvo.forEach(e=>{ const p=r.prop.find(x=>x.id===e.id);
      if(!p||!p.sel||p.tipo!=='proprio'){ lst.push({id:e.id,falta:true}); return; }
      const c=(p.cand||[]).filter(q=>q.data&&normCru(q.vela)===normCru(p.sel.vela)).reduce((a,q)=>q.data>(a.data||'')?q:a,p.sel), dif=[]; /* do mesmo barco, o certificado mais recente */
      const muda=!ratIgual(e,c)||(numRat(c.cdl)&&Math.round((numRat(e.cdl)||0)*100)!==Math.round(numRat(c.cdl)*100));
      const porque=p.aprox||(p.velas||1)>1?(p.avisos||[]).join('; ')||'confirme se é o mesmo barco':e.src==='manual'?'o rating foi posto à mão':e.fonte&&e.fonte.data>(c.data||'')?'o certificado do barco é mais recente do que o dos ficheiros':!c.data?'o certificado não tem data de emissão':'';
      if(f4(e.tot)!==f4(c.tot)) dif.push(`ToT ${e.tot?vir(fRat(e.tot)):'—'} → ${vir(c.tot)}`);
      if(f1(e.tod)!==f1(c.tod)) dif.push(`ToD ${e.tod?vir(fRat(e.tod)):'—'} → ${vir(c.tod)}`);
      if(numRat(c.cdl)&&Math.round((numRat(e.cdl)||0)*100)!==Math.round(numRat(c.cdl)*100)) dif.push(`CDL ${e.cdl?vir(e.cdl):'—'} → ${vir(c.cdl)}`);
      if(c.div){ const sb=String(c.div).toUpperCase()==='S'; if(!!e.sb!==sb) dif.push(sb?'o certificado é Sportboat e o barco não está marcado':'o certificado não é Sportboat e o barco está marcado'); }
      if(!dif.length){ iguais++; return; }
      const ant=e.fonte&&e.fonte.data&&c.data&&e.fonte.data!==c.data?`certificado de ${esc(c.data)} (antes ${esc(e.fonte.data)})`:c.data?`certificado de ${esc(c.data)}`:'';
      lst.push({id:e.id,sel:c,dif,ant,auto:!!muda&&!porque,porque:muda?porque:''}); });
    V.verCert={lst,iguais,ano:r.ano,fontes:r.fontes}; await vcAuto();
  }catch(e){ V.verCert={err:'Não foi possível pedir ao servidor: '+String(e&&e.message||e)}; }
  render();
}
function vcAplicar(id){
  const P=V.verCert; if(!P||!P.lst) return; readEntryInputs(); lerPresCru();
  const x=P.lst.find(q=>q.id===id), e=(S.entries[CLS_ORC]||[]).find(q=>q.id===id); if(!x||!x.sel||!e) return; const c=x.sel;
  ratPor(e,ratDoCert(c));
  x.feito=true; DIRTY=true; V.msg=null; V.anc=null; render();
}
/* Certificados novos do próprio barco: aplica e grava logo. Valem do dia da emissão em diante */
async function vcAuto(){ const P=V.verCert, L=P.lst.filter(x=>x.auto); if(!L.length) return;
  const antesE=JSON.stringify(S.entries[CLS_ORC]), antesR=S.races.slice(), tx=[];
  L.forEach(x=>{ const e=S.entries[CLS_ORC].find(q=>q.id===x.id), a={tot:e.tot,tod:e.tod}; ratPor(e,ratDoCert(x.sel)); x.nr=0;
    if(!ratIgual(a,e)) ratPorAcertar(e).forEach(r=>{ if(r.status==='confirmada'||!canStage(stage(r.stage))){ x.fica=(x.fica||0)+1; return; } const g=ratEfeitos(e.id,e,[r])[0].l[0]; if(g.manual){ x.fica=(x.fica||0)+1; return; } S.races[S.races.indexOf(r)]=g.n; x.nr++; });
    x.feito=true; tx.push(`${e.name} ${ratTxt(a)} → ${ratTxt(e)}`); });
  if(await save('Certificados ORC atualizados: '+tx.join('; '))===false){ S.entries[CLS_ORC]=JSON.parse(antesE); S.races=antesR; V.verCert={err:'Os certificados não foram atualizados e nada mudou. '+((V.msg||[])[1]||'')}; V.msg=null; return; }
  P.auto=L.length; V.verCert=P; V.msg=null; }
function vcPanel(){
  const P=V.verCert; if(!P) return '';
  const cab='<div class="card" style="margin-top:12px"><h3>Verificar certificados válidos</h3>', fim='<div class="row" style="margin-top:8px"><button class="ghost" data-act="vercert0">Fechar</button></div></div>';
  if(P.busy) return cab+'<p class="note">A comparar com os ficheiros ORC…</p></div>';
  if(P.err) return cab+`<div class="msg warn">${esc(P.err)}</div>`+fim;
  const ents=S.entries[CLS_ORC]||[], nome=id=>{ const e=ents.find(q=>q.id===id); return e?e.name+(e.sail?' · '+e.sail:''):'?'; };
  const fx=(P.fontes||[]).map(f=>`${esc(f.ficheiro)} (${esc(f.modif)})`).join('; ');
  const lin=P.lst.map(x=>{
    if(x.falta) return `<tr><td><b>${esc(nome(x.id))}</b></td><td colspan="2"><span class="mute">⚠ Não encontrei o certificado deste barco nos ficheiros ORC de ${esc(String(P.ano||''))}. Pode ter caducado, ou estar com outro número de vela ou nome. Confirme no ORC Sailor Services; se já não tiver certificado, desmarque «Certificado» (ARVS).</span></td></tr>`;
    if(x.feito) return `<tr><td><b>${esc(nome(x.id))}</b></td><td colspan="2"><span class="badge b-conf">${x.auto?'Atualizado':'Aplicado'}</span> ${esc(x.dif.join(' · '))}. ${x.auto?`Certificado de ${esc(fmtData(x.sel.data))}: vale desse dia em diante.${x.nr?` ${x.nr} regata(s) recalculada(s).`:''}${x.fica?` <span class="mute">${x.fica} regata(s) depois da emissão ${isAdmin()?'por decidir em «Mudanças de rating»':'ficam para a ARVS'}.</span>`:''}`:'<span class="mute">Falta «Gravar inscritos».</span>'}</td></tr>`;
    return `<tr><td><b>${esc(nome(x.id))}</b></td><td>${x.dif.map(d=>`<div>${esc(d)}</div>`).join('')}${x.ant?`<div class="mute pw">${x.ant}</div>`:''}</td><td>${x.porque?`<div class="mute pw">Não atualizei: ${esc(x.porque)}.</div>`:''}<button class="sm pri" data-act="vercertum" data-id="${esc(x.id)}">Aplicar</button></td></tr>`; }).join('');
  const res=`${P.iguais} barco(s) em dia${P.lst.length?`; ${P.lst.length} com diferenças ou por confirmar`:''}.`;
  return cab+`<p class="note">${res} Compara o ToT, o ToD, o CDL e a divisão Sportboat dos barcos com certificado inscritos nesta etapa com os ficheiros ORC (${fx||'Drive'}). Os certificados novos são atualizados e gravados logo, e valem a partir do dia da emissão. Os casos com dúvidas ficam com o botão «Aplicar»; depois carregue em «Gravar inscritos». As regatas anteriores à emissão não mudam.</p>
   ${P.lst.length?`<div class="scroll"><table class="prtab"><thead><tr><th>Barco</th><th>Diferenças</th><th>Aplicar</th></tr></thead><tbody>${lin}</tbody></table></div>`:''}`+fim;
}
/* ---------- Atualizar os ficheiros ORC do Drive (só ARVS) ----------
   A ORC não aceita pedidos do servidor: a pessoa descarrega os ficheiros no navegador e escolhe-os aqui.
   A página converte para o formato do Drive e agrupa por ano da emissão e zona; o servidor (ratOrc) diz o que muda e só depois grava. */
const OF={on:false,busy:'',err:'',g:null,lidos:[]};
const OF_ERROS={ denied:'Sem permissão (só a ARVS).', semPasta:'O servidor não encontra a pasta «ORC» no Drive.', invalido:'há demasiados barcos com dados em falta ou estranhos. Nada foi gravado.', fichDrive:'o ficheiro que está no Drive não se consegue ler. Nada foi gravado.', conflito:'o ficheiro do Drive mudou entretanto. Escolha os ficheiros outra vez.', busy:'o servidor está ocupado. Tente daqui a um minuto.', grande:'o ficheiro fica demasiado grande para o Drive.', fn:'o servidor ainda não tem esta função: é preciso implementar o Código.gs.', erro:'pedido inválido.' };
const ofUrl=p=>'https://data.orc.org/public/WPub.dll?action=DownRMS&CountryId='+p+'&ext=json';
function ofRender(){ readEntryInputs(); lerPresCru(); render(); }
function ofLinha(b){ const t=x=>x==null?null:String(x).trim(), n=x=>typeof x==='number'&&isFinite(x)?x:null, tri=(p,l)=>['Low','Medium','High'].map(k=>n(b[p+'_'+l+'_'+k]));
  return { nat:t(b.NatAuth), sail:t(b.SailNo), sailkey:String(b.SailNo||'').toUpperCase().replace(/[^A-Z0-9]/g,''), name:t(b.YachtName), type:t(b.Class), builder:t(b.Builder), designer:t(b.Designer), year:n(b.Age_Year), club:t(b.Club), fam:t(b.Family), div:t(b.Division), issued:t(b.IssueDate), ref:t(b.RefNo),
    loa:n(b.LOA), beam:n(b.MB), draft:n(b.Draft), dspl:n(b.Dspl_Sailing), crew:n(b.CrewWT), main:n(b.Area_Main), jib:n(b.Area_Jib), sym:n(b.Area_Sym), asym:n(b.Area_Asym), gph:n(b.GPH), osn:n(b.OSN), aphd:n(b.APHD), apht:n(b.APHT),
    tmf_off:n(b.TMF_Offshore), tmf_in:n(b.TMF_Inshore), ilcwa:n(b.ILCWA), tn_off:tri('TN','Offshore'), tnd_off:tri('TND','Offshore'), tn_in:tri('TN','Inshore'), tnd_in:tri('TND','Inshore'), cdl:n(b.CDL), ctype:t(b.C_Type) }; }
function ofConverte(txt){ let d; try{ d=JSON.parse(String(txt).replace(/^\uFEFF/,'')); }catch(e){ return {err:'não é um ficheiro JSON (pode ter ficado incompleto ao descarregar)'}; }
  const l=d&&Array.isArray(d.rms)?d.rms:null; if(!l) return {err:'não é um ficheiro de certificados da ORC'}; if(!l.length) return {err:'não traz nenhum barco'};
  if(!l.some(b=>b&&b.APHD&&b.IssueDate)) return {err:'não traz os ratings (APHD e APHT)'};
  return {l:l.filter(b=>b&&typeof b==='object').map(ofLinha)}; }
function ofAgrupa(linhas){ const g={}, ref=new Set(); linhas.forEach(r=>{ if(r.ref){ if(ref.has(r.ref)) return; ref.add(r.ref); } const a=+String(r.issued||'').slice(0,4); if(!(a>=2026)) return; const z=r.nat==='POR'||r.nat==='ESP'?r.nat:'MUNDO', k=a+z; (g[k]=g[k]||{ano:a,zona:z,l:[]}).l.push(r); });
  const o=['POR','ESP','MUNDO']; return Object.values(g).sort((a,b)=>b.ano-a.ano||o.indexOf(a.zona)-o.indexOf(b.zona)); }
const ofErro=r=>r.code==='poucos'?`o ficheiro traz só ${r.vem} barcos de ${r.pais} e no Drive há ${r.ha}. Parece incompleto; não foi aceite.`:OF_ERROS[r.code]||('erro do servidor ('+(r.msg||r.code||'?')+').');
async function ofPede(x,gravar){ try{ return JSON.parse(await gasCall('ratOrc',CAP.code||'',x.ano,x.zona,JSON.stringify(x.l),gravar?1:0,x.r?x.r.marca:0)); }
  catch(e){ return {ok:false,code:'rede',msg:e&&e.code==='tempo'?'demorou demasiado a responder; escolha os ficheiros outra vez para ver como ficou':String(e&&e.message||e)}; } }
async function ofFicheiros(fs){ if(OF.busy||!fs.length) return; OF.err=''; OF.g=null; OF.lidos=[]; OF.busy='A ler os ficheiros…'; ofRender(); let todas=[];
  for(const f of fs){ let r; try{ r=ofConverte(await f.text()); }catch(e){ r={err:'não se conseguiu ler'}; } OF.lidos.push({nome:f.name,n:r.l?r.l.length:0,err:r.err||''}); if(r.l) todas=todas.concat(r.l); }
  const g=ofAgrupa(todas); if(!g.length){ OF.busy=''; OF.err=todas.length?'Estes ficheiros não têm certificados de 2026 ou posteriores.':''; ofRender(); return; }
  for(const x of g){ OF.busy=`A comparar ${x.zona} ${x.ano} com o Drive…`; ofRender(); x.r=await ofPede(x,false); x.on=!!(x.r.ok&&(x.r.novos||x.r.mudou)&&!x.r.anoNovo); }
  OF.g=g; OF.busy=''; ofRender(); }
async function ofGravar(){ if(OF.busy||!OF.g) return; const l=OF.g.filter(x=>x.on&&x.r.ok&&!x.feito); if(!l.length) return;
  for(const x of l){ OF.busy=`A gravar ${x.zona} ${x.ano} no Drive…`; ofRender(); const r=await ofPede(x,true); if(r.ok) x.feito=true; else { x.r=r; x.on=false; } }
  OF.busy=''; V.propRat=null; V.verCert=null; ofRender(); }
function ofPanel(){ if(!OF.on||!isAdmin()) return '';
  const cab='<div class="card" style="margin-top:12px"><h3>Atualizar ficheiros ORC</h3>', fim='<button class="ghost" data-act="orcf0">Fechar</button>';
  if(OF.busy) return cab+`<p class="note" role="status">${esc(OF.busy)}</p></div>`;
  const lk=(p,t)=>`<a href="${esc(ofUrl(p))}" target="_blank" rel="noopener noreferrer">${t}</a>`, nomes=(t,l,n)=>l&&l.length?`<details class="mute pw"><summary>${t}</summary>${l.map(q=>`<div>${esc(q)}</div>`).join('')}${n>l.length?`<div>… e mais ${n-l.length}</div>`:''}</details>`:'';
  const lin=(OF.g||[]).map((x,i)=>{ const r=x.r, t=`<b>${x.zona==='POR'?'Portugal':x.zona==='ESP'?'Espanha':'Outros países'} ${x.ano}</b>`;
    if(!r.ok) return `<tr><td></td><td>${t}</td><td colspan="3">⚠ Não gravado: ${esc(ofErro(r))}</td></tr>`;
    const ha=r.novos||r.mudou, est=x.feito?'<span class="badge b-conf">Gravado</span>':!ha?'Em dia':'';
    return `<tr><td>${x.feito||!ha?'':`<input type="checkbox" data-orcg="${i}" ${x.on?'checked':''} aria-label="Gravar ${esc(x.zona+' '+x.ano)}">`}</td><td>${t} ${est}<div class="mute pw">${r.fica} certificados no total${r.mantidos?`; ${r.mantidos} já não vêm na lista e mantêm-se`:''}${r.antigos?`; ${r.antigos} no Drive são mais recentes e ficam`:''}${r.maus?`; ${r.maus} sem dados completos, ignorados`:''}</div>
      ${r.anoNovo&&!x.feito?`<div class="msg warn">Ano novo: ao gravar, ${x.ano} passa a ser o ano em curso. Os barcos que só têm certificado de ${r.anoAtual} passam a aparecer como «antigo». Marque só quando quiser mudar de ano.</div>`:''}</td><td>${r.novos}${nomes('ver',r.nNovos,r.novos)}</td><td>${r.mudou}${nomes('ver',r.nMudou,r.mudou)}</td><td>${r.iguais}</td></tr>`; }).join('');
  const porG=(OF.g||[]).some(x=>x.r.ok&&!x.feito&&(x.r.novos||x.r.mudou)), feitos=(OF.g||[]).some(x=>x.feito);
  return cab+`<p class="note"><b>1.</b> Descarregue as listas no site da ORC: ${lk('POR','Portugal')} · ${lk('ESP','Espanha')}. Se abrir uma página com texto em vez de descarregar, guarde-a com Ctrl+S. <b>2.</b> Escolha aqui os ficheiros, um ou vários. Também aceita os de outros países. Vê primeiro o que muda; nada é gravado sem confirmar.</p>
   <label class="fld" data-orcdrop="1" style="border:2px dashed var(--line,#c5ced8);border-radius:10px;padding:14px"><span>Ficheiros da ORC (.json): escolha ou arraste para aqui</span><input type="file" data-orcfich="1" accept=".json,application/json" multiple></label>
   ${OF.err?`<div class="msg warn">${esc(OF.err)}</div>`:''}${OF.lidos.filter(f=>f.err).map(f=>`<div class="msg warn"><b>${esc(f.nome)}</b> ${esc(f.err)}.</div>`).join('')}
   ${lin?`<div class="scroll"><table><thead><tr><th>Gravar</th><th>Lista</th><th>Novos</th><th>Atualizados</th><th>Iguais</th></tr></thead><tbody>${lin}</tbody></table></div>`:''}
   ${feitos?'<div class="msg ok">Ficheiros atualizados no Drive. Os ratings dos barcos ainda não mudaram: em cada etapa use «Verificar certificados válidos».</div>':''}
   <div class="row" style="margin-top:8px">${porG?`<button class="pri" data-act="orcfok" ${OF.g.some(x=>x.on&&!x.feito)?'':'disabled'}>Gravar no Drive</button>`:''}${fim}</div></div>`; }
document.addEventListener('change', ev=>{ const t=ev.target; if(!t||!t.dataset) return;
  if(t.dataset.orcfich) ofFicheiros([...t.files]);
  else if(t.dataset.orcg&&OF.g){ OF.g[+t.dataset.orcg].on=t.checked; ofRender(); } });
['dragover','drop'].forEach(k=>document.addEventListener(k, ev=>{ const z=ev.target&&ev.target.closest&&ev.target.closest('[data-orcdrop]'); if(!z) return; ev.preventDefault(); if(k==='drop') ofFicheiros([...ev.dataTransfer.files]); }));
/* Pedidos de associação de barcos sem dono: a ARVS e a conta do clube do barco aceitam ou recusam. */
const BP={l:null,busy:false};
function bpCarregar(){ if(BP.busy||!CAP.code) return; BP.busy=true; gasCall('barPedidos',CAP.code).then(t=>{ const r=JSON.parse(t); BP.l=r.ok?(r.lista||[]):[]; }).catch(()=>{ BP.l=[]; }).finally(()=>{ BP.busy=false; render(); }); }
function cardPedBarcos(){ if(!CAP.code||!(isAdmin()||V.role==='club')) return ''; if(BP.l===null){ bpCarregar(); return ''; } if(!BP.l.length) return '';
  return `<div class="card" style="margin-bottom:12px"><h3>Pedidos de associação de barcos</h3><p class="note">Estas pessoas dizem que o barco é seu. Ao aceitar, o barco passa para a conta delas: podem alterar os dados, a tripulação e as inscrições (nunca o rating).</p>
   <div class="scroll"><table><thead><tr><th>Barco</th><th>Vela</th><th>Clube</th><th>Pedido por</th><th>Quando</th><th></th></tr></thead><tbody>${BP.l.map(b=>b.pedidos.map(x=>`<tr><td><b>${esc(b.name)}</b></td><td>${esc(b.sail)}</td><td>${esc(b.club||'—')}</td><td>${esc(x.nome)}</td><td>${esc(x.em||'')}</td>
     <td style="white-space:nowrap">${b.dono?'<span class="mute">já tem dono</span>':`<button class="sm pri" data-act="bpok" data-id="${esc(b.id)}" data-k="${esc(x.k)}">Aceitar</button>`} <button class="sm ghost" data-act="bpno" data-id="${esc(b.id)}" data-k="${esc(x.k)}">Recusar</button></td></tr>`).join('')).join('')}</tbody></table></div></div>`; }
/* ---------- Mudança de rating (fase 3) ----------
   Barco com certificado: um certificado novo atualiza-se sozinho em «Verificar certificados válidos» e vale a partir do dia da emissão. As regatas anteriores nunca mudam;
   as corridas desse dia em diante que tenham usado o antigo recalculam-se (as confirmadas e as de outros clubes ficam para a ARVS). e.ratAnt = ratings anteriores, para regatas antigas lançadas mais tarde.
   Barco sem certificado (ORC Open): o clube muda logo; se já correu, a ARVS decide: 'epoca' (também nas etapas já corridas que escolher), 'diante' ou 'nao' (repõe).
   Cada regata guarda o rating usado (rt). As decisões ficam no servidor (ratings_pedidos.json, privado). */
const RT={l:null,dec:[],busy:false,ab:null,msg:null};
const RT_ERR={denied:'Sem permissão, ou a sessão expirou.',nao:'O barco já não existe.',busy:'O servidor está ocupado. Tente outra vez.',fn:'O servidor ainda não tem esta função: falta fazer «Implementar» no Apps Script.'};
const rtErro=c=>RT_ERR[c]||('Não foi possível ('+(c||'?')+').');
function rtCarregar(){ if(RT.busy||!CAP.code) return; RT.busy=true; gasCall('ratLista',CAP.code).then(t=>{ const x=JSON.parse(t); RT.dec=x.ok?(x.dec||[]):[]; }).catch(()=>{}).finally(()=>{ RT.l=1; RT.busy=false; render(); }); }
/* Dia da regata (o que está no editor; sem ele, o 1.º dia da etapa) e dia a partir do qual vale o certificado do barco ('' = sem certificado próprio) */
const diaRegata=r=>r.dia||diasEtapa(stage(r.stage)||{})[0]||'';
const certDesde=e=>e&&!e.open&&e.src==='orc'&&e.fonte&&e.fonte.t==='proprio'&&/^\d{4}-\d\d-\d\d$/.test(e.fonte.data||'')?e.fonte.data:'';
/* Rating do barco num dia: antes da emissão do certificado atual vale o anterior, se o houver */
function ratNoDia(e,dia){ if(!dia||!certDesde(e)) return e; const L=(e.ratAnt||[]).filter(x=>x&&x.ate&&dia<x.ate).sort((a,b)=>a.ate<b.ate?-1:1); return L.length?{...e,tot:L[0].tot,tod:L[0].tod}:e; }
const r1=v=>{ const x=numRat(v); return x==null?null:Math.round(x*10)/10; }, r4=v=>{ const x=numRat(v); return x==null?null:Math.round(x*10000)/10000; };
const ratTxt=x=>`ToT ${r4(x&&x.tot)==null?'—':fRat(r4(x.tot))} · ToD ${r1(x&&x.tod)==null?'—':fRat(r1(x.tod))}`;
const ratIgual=(a,b)=>r4(a&&a.tot)===r4(b&&b.tot)&&r1(a&&a.tod)===r1(b&&b.tod);
/* Regatas calculadas por tempo corrigido em que o barco entrou */
const ratRegatas=id=>S.races.filter(r=>r.cls===CLS_ORC&&r.tm&&r.tm.m&&(r.results||[]).some(x=>x.e===id)).sort((a,b)=>stageOrder(a.stage)-stageOrder(b.stage)||a.n-b.n);
/* A mesma regata com outro rating para um barco (os outros ficam com o que tinham). novo=null: recalcula sem mudar nada */
function ratRecalc(r,id,novo){
  const ed=V.editor; openEditor(r); const E=V.editor; V.editor=ed;
  if(novo) E.lines.forEach(l=>{ if(l.e===id) l.rt={tod:r1(novo.tod),tot:r4(novo.tot)}; });
  return Object.assign({},r,{results:editorToRace(E).results}); }
const ratLugares=r=>{ const m={}; chegadas(r.results).forEach(({x,lugar})=>{ m[x.e]=lugar; }); return m; };
/* Efeito do rating novo em cada etapa já corrida. manual = a ordem gravada não é a do cálculo (alterada à mão): não se mexe */
function ratEfeitos(id,novo,R){
  const G=new Map(); R.forEach(r=>{ const a=ratLugares(r), base=ratRecalc(r,id,null), o=x=>JSON.stringify(x.results.map(y=>[y.e,!!y.tie,y.code||'']));
    const manual=o(base)!==o(r), n=manual?r:ratRecalc(r,id,novo), b=ratLugares(n), g=G.get(r.stage)||{st:stage(r.stage),l:[]};
    g.l.push({r,n,manual,de:a[id],para:b[id],outros:Object.keys(b).filter(k=>k!==id&&a[k]!==b[k]).length}); G.set(r.stage,g); });
  return [...G.values()].map(g=>Object.assign(g,{conf:g.l.some(x=>x.r.status==='confirmada')})); }
const ratDoCert=c=>({tot:String(c.tot),tod:String(c.tod),src:'orc',open:false,cdl:c.cdl!=null&&c.cdl!==''?String(c.cdl):undefined,sb:c.div?String(c.div).toUpperCase()==='S':undefined,
  fonte:{t:'proprio',passo:c.passo||'',pais:c.pais,ref:c.ref,data:c.data,nome:c.nome,classe:c.classe,ano:c.ano,est:c.est?1:0,...(c.div?{div:String(c.div).toUpperCase()}:{})}});
function ratPor(e,n){
  const d=n.fonte&&n.fonte.t==='proprio'&&n.fonte.data; if(d&&numRat(e.tot)!=null&&numRat(e.tod)!=null&&!ratIgual(e,n)) e.ratAnt=(e.ratAnt||[]).filter(x=>x.ate<d).concat({tot:String(e.tot),tod:String(e.tod),ate:d}).slice(-10);
  e.tot=String(n.tot); e.tod=String(n.tod); if(n.src) e.src=n.src; if(typeof n.open==='boolean') e.open=n.open; if(n.fonte) e.fonte=JSON.parse(JSON.stringify(n.fonte)); else delete e.fonte;
  if(typeof n.sb==='boolean') e.sb=n.sb; if(n.cdl) e.cdl=String(n.cdl); }
/* Regatas em que o rating atual devia ter sido usado e não foi: com certificado, só as do dia da emissão em diante */
const ratPorAcertar=e=>{ const d=certDesde(e); return ratRegatas(e.id).filter(r=>{ const x=r.results.find(y=>y.e===e.id); return x.rt&&!ratIgual(x.rt,e)&&(!d||(diaRegata(r)&&diaRegata(r)>=d)); }); };
/* Barcos cujo rating atual é diferente do usado em regatas já corridas e sobre os quais a ARVS ainda não decidiu */
function ratMudados(){ const B=(()=>{ try{ return JSON.parse(BASE_TXT).entries[CLS_ORC]||[]; }catch(e){ return []; } })();
  return B.map(g=>{ if(r4(g.tot)==null||r1(g.tod)==null) return null; const R=ratPorAcertar(g);
    if(!R.length||RT.dec.some(d=>d.id===g.id&&d.dec!=='nao'&&ratIgual(d,g))) return null; return {e:g,novo:g,desde:certDesde(g),de:R[R.length-1].results.find(y=>y.e===g.id).rt,R}; }).filter(Boolean); }
function cardRatings(){
  if(!CAP.gas||!CAP.code||!isAdmin()) return ''; if(RT.l===null){ rtCarregar(); return ''; }
  const ents=S.entries[CLS_ORC]||[], nome=id=>{ const e=ents.find(q=>q.id===id); return e?e.name+(e.sail?' · '+e.sail:''):'?'; }, M=ratMudados().filter(m=>ents.some(e=>e.id===m.e.id)), A=RT.ab;
  const msg=RT.msg?`<div class="msg ${RT.msg[0]}" role="status">${esc(RT.msg[1])}</div>`:'';
  if(!M.length&&!A) return msg?`<div class="card" style="margin-bottom:12px"><h3>Mudanças de rating</h3>${msg}</div>`:'';
  return `<div class="card" style="margin-bottom:12px"><h3>Mudanças de rating</h3><p class="note">O rating destes barcos mudou e há regatas já corridas com o antigo. Essas regatas ficam como estão até decidir.</p>${msg}
   ${M.length?`<div class="scroll"><table><thead><tr><th>Barco</th><th>Usado nas regatas</th><th>Rating atual</th><th>Regatas</th><th></th></tr></thead><tbody>
   ${M.map(m=>`<tr><td><b>${esc(nome(m.e.id))}</b></td><td>${ratTxt(m.de)}</td><td>${ratTxt(m.novo)}<div class="mute pw">${m.desde?`certificado válido desde ${esc(fmtData(m.desde))}`:'sem certificado: mudado na lista'}</div></td><td>${m.R.length}${m.desde?' depois da emissão':''}</td><td><button class="sm pri" data-act="rtabre" data-id="${esc(m.e.id)}">Decidir</button></td></tr>`).join('')}</tbody></table></div>`:''}
   ${A?ratDecisao(A,nome):''}</div>`; }
function ratDecisao(A,nome){
  const G=ratEfeitos(A.id,A.novo,A.R()), op=(v,t,n)=>`<label class="row" style="gap:8px;align-items:flex-start;margin-top:8px"><input type="radio" name="rtdec" data-rtd="${v}" ${A.dec===v?'checked':''}><span><b>${t}</b><br><span class="mute">${n}</span></span></label>`;
  const ef=x=>x.manual?'a ordem foi alterada à mão: não se recalcula':x.de==null&&x.para==null?'sem tempo: não muda':(x.de===x.para?`fica em ${x.para}.º`:`${x.de}.º → <b>${x.para}.º</b>`)+(x.outros?`; mudam mais ${x.outros} barco(s)`:'');
  return `<div class="card" id="rtdec" style="margin-top:12px"><h3>${esc(nome(A.id))}: ${ratTxt(A.de)} → ${ratTxt(A.novo)}</h3>
   ${op('epoca',A.desde?'Recalcular com o certificado novo':'Aplicar também às regatas já corridas',A.desde?`Só as regatas de ${esc(fmtData(A.desde))} em diante, nas etapas que escolher. As anteriores não mudam.`:'Nas etapas que escolher.')}
   ${A.dec==='epoca'?`<div style="margin:8px 0 0 28px">${G.map(g=>`<label class="row" style="gap:8px;align-items:flex-start;margin-top:6px"><input type="checkbox" data-rte="${esc(g.st.id)}" ${A.et[g.st.id]?'checked':''} ${g.l.every(x=>x.manual)?'disabled':''}><span><b>${esc(g.st.name)}</b> ${g.conf?'<span class="badge b-conf">confirmada</span>':'<span class="badge b-prov">provisória</span>'}<br><span class="mute">${g.l.map(x=>`R${x.r.n}: ${ef(x)}`).join(' · ')}</span></span></label>`).join('')}<p class="note">As etapas confirmadas só mudam se as assinalar; continuam confirmadas.</p></div>`:''}
   ${op('diante','Deixar as regatas como estão','O rating atual vale só nas próximas regatas.')}
   ${A.desde?'':op('nao','Não aceitar: repor o rating antigo','O barco volta ao rating usado na última regata.')}
   <div class="row" style="margin-top:12px"><button class="pri" data-act="rtok" ${A.dec&&!RT.gr?'':'disabled'}>${RT.gr?'A gravar…':'Gravar decisão'}</button><button class="ghost" data-act="rtfecha">Cancelar</button></div></div>`; }
function ratAbrir(id){ const m=ratMudados().find(x=>x.e.id===id); if(!m) return; const ids=m.R.map(r=>r.id), R=()=>S.races.filter(r=>ids.includes(r.id));
  const A={id,novo:m.novo,de:m.de,desde:m.desde,R,dec:'',et:{}}; ratEfeitos(id,A.novo,R()).forEach(g=>{ A.et[g.st.id]=!g.conf&&!g.l.every(x=>x.manual); }); RT.ab=A; RT.msg=null; render(); const d=document.getElementById('rtdec'); if(d) d.scrollIntoView({block:'nearest'}); }
async function ratGravar(){
  const A=RT.ab, e=A&&(S.entries[CLS_ORC]||[]).find(q=>q.id===A.id); if(!A||!A.dec||!e||RT.gr) return;
  const m=inscMud(); if(DIRTY||m.ins.size||m.ret.size||CRU_NOVOS.size){ RT.msg=['err','Há alterações por gravar em Inscritos: carregue primeiro em «Gravar inscritos» e depois decida.']; render(); return; }
  RT.gr=true; const antesE=JSON.stringify(e), antesR=S.races.slice(), etapas=[]; let mudou=false, nr=0;
  if(A.dec==='epoca') ratEfeitos(A.id,A.novo,A.R()).forEach(g=>{ if(!A.et[g.st.id]) return; let k=0; g.l.forEach(x=>{ if(x.manual) return; S.races[S.races.indexOf(x.r)]=x.n; k++; }); if(k){ etapas.push(g.st.id); nr+=k; mudou=true; } });
  if(A.dec==='nao'){ e.tot=String(r4(A.de.tot)); e.tod=String(r1(A.de.tod)); e.src='manual'; delete e.fonte; mudou=true; }
  const tx=A.dec==='nao'?'não aceite, reposto o antigo':A.dec==='epoca'?`${nr} regata(s) recalculada(s)`:'regatas já corridas sem alteração';
  if(mudou){ const ok=await save(`Rating de ${e.name}: ${ratTxt(A.de)} → ${ratTxt(A.novo)}, ${tx} (ARVS)`); if(ok===false){ const x=(S.entries[CLS_ORC]||[]).find(q=>q.id===A.id); if(x){ Object.keys(x).forEach(k=>delete x[k]); Object.assign(x,JSON.parse(antesE)); } S.races=antesR; RT.gr=false; RT.msg=['err','A decisão não foi gravada e nada mudou. '+((V.msg||[])[1]||'')]; render(); return; } }
  try{ const x=JSON.parse(await gasCall('ratDecidir',CAP.code||'',JSON.stringify({id:A.id,dec:A.dec,tot:A.novo.tot,tod:A.novo.tod,de:{tot:A.de.tot,tod:A.de.tod},etapas})));
    RT.msg=x.ok?['ok',`${e.name}: ${tx}.`]:['warn',`${e.name}: ${tx}, mas a decisão não ficou registada na lista. ${rtErro(x.code)}`]; }
  catch(q){ RT.msg=['warn',`${e.name}: ${tx}, mas a decisão não ficou registada na lista: ${String(q&&q.message||q)}`]; }
  RT.gr=false; RT.ab=null; RT.l=null; V.verCert=null; V.msg=null; render(); }
document.addEventListener('change',ev=>{ const t=ev.target; if(!RT.ab||!t||!t.dataset||!(t.dataset.rtd||t.dataset.rte)) return; readEntryInputs(); lerPresCru(); if(t.dataset.rtd) RT.ab.dec=t.dataset.rtd; else RT.ab.et[t.dataset.rte]=t.checked; render(); });
/* A ARVS vê a que conta está associado cada barco (barDonos). */
const DN={m:null,busy:false};
function donoTxt(id){ if(DN.m===null){ if(!DN.busy&&CAP.code){ DN.busy=true; gasCall('barDonos',CAP.code).then(t=>{ const r=JSON.parse(t); DN.m=r.ok?(r.donos||{}):{err:1}; }).catch(()=>{ DN.m={err:1}; }).finally(()=>{ DN.busy=false; render(); }); } return '<span class="mute">…</span>'; }
  if(DN.m.err) return '<span class="mute" title="O servidor ainda não tem esta função (falta implementar)">?</span>';
  const d=DN.m[id]; return d?`${esc(d.nome)}<div class="mute" style="font-size:12px">${d.atleta?'atleta':'utilizador'} ${esc(d.user)}</div>`:'<span class="mute">sem conta</span>'; }
/* Barcos acrescentados em «Inscritos» pelo organizador (ainda por gravar): ficam editáveis nessa linha até gravar */
const CRU_NOVOS=new Set();
/* «Pago»: privado, só a ARVS e o clube organizador da prova. Grava-se logo ao marcar, sem precisar de «Gravar». */
const PG={st:'',m:null,err:'',busy:false};
const vePago = st => !!CAP.gas&&!!CAP.code&&!!st&&canStage(st);
function pagoLer(st){ if(PG.tok!==CAP.code){ PG.tok=CAP.code; PG.st=''; } if(PG.st===st.id&&(PG.m||PG.err||PG.busy)) return; PG.st=st.id; PG.m=null; PG.err=''; PG.busy=true; const id=st.id;
  gasCall('pagosEtapa',CAP.code||'',id).then(t=>{ const r=JSON.parse(t); if(PG.st!==id) return; if(r.ok) PG.m=r.pagos||{}; else PG.err=r.code||'x'; }).catch(()=>{ if(PG.st===id) PG.err='x'; }).finally(()=>{ if(PG.st===id) PG.busy=false; render(); }); }
const pagoTxt = st => { const P=S.present[st.id]||{}, L=(S.entries[CLS_ORC]||[]).filter(e=>P[e.id]); return `${L.filter(e=>(PG.m||{})[e.id]).length} de ${L.length} inscritos com pagamento`; };
const pagoQd = p => p?(confFmt(p.at)+(p.by?' · '+p.by:'')):'';
function pagoTd(e,ins){ const p=(PG.m||{})[e.id]; return `<td style="white-space:nowrap">${PG.m?(ins||p?`<input type="checkbox" data-pago="${e.id}" ${p?'checked':''} aria-label="${esc(e.name)}: pago"> <span class="mute" data-pagoq style="font-size:12px">${esc(pagoQd(p))}</span>${!ins&&p?'<div class="bad" style="font-size:12px">pago, mas não inscrito</div>':''}`:'<span class="mute">—</span>'):'<span class="mute">…</span>'}</td>`; }
document.addEventListener('change',async ev=>{ const t=ev.target; if(!t||!t.dataset||!t.dataset.pago) return; const id=t.dataset.pago, on=t.checked, st=stage(PG.st), q=t.parentNode.querySelector('[data-pagoq]'); if(!st) return; t.disabled=true; if(q) q.textContent='A gravar…';
  let erro=''; try{ const r=JSON.parse(await gasCall('gravarPago',CAP.code||'',st.id,id,on)); if(r.ok){ PG.m=PG.m||{}; if(on) PG.m[id]=r.pago; else delete PG.m[id]; } else erro=r.code==='denied'?'sem permissão, ou a sessão expirou':r.code==='fn'?'falta fazer «Implementar» no Apps Script':r.code; }catch(e){ erro='sem ligação'; }
  const cx=document.querySelector(`[data-pago="${CSS.escape(id)}"]`), qq=cx&&cx.parentNode.querySelector('[data-pagoq]'); if(cx){ cx.disabled=false; cx.checked=!!(PG.m||{})[id]; } if(qq) qq.textContent=erro?'Não gravado: '+erro:pagoQd((PG.m||{})[id]); const c=document.getElementById('pagoConta'); if(c) c.textContent=pagoTxt(st); });
function secInscritosCru(){
  usaCls(clsCampeonato()); const ents=(S.entries[CLS_ORC]||[]).slice().sort((a,b)=>(CRU_NOVOS.has(b.id)-CRU_NOVOS.has(a.id))||bySailClub(a,b)), gel=false;
  const st=stage(V.stage)||S.stages.filter(s=>!s.prova)[0], pres=st?(S.present[st.id]||{}):{};
  /* rating: a ARVS em todos; o clube organizador desta prova nos barcos inscritos nela, de qualquer clube (regra do servidor) */
  const pr=isAdmin()||(!!st&&canStage(st)), podeRat=e=>isAdmin()||(pr&&!!pres[e.id]);
  if(st&&V.stage!==st.id) V.stage=st.id;
  const pg=vePago(st); if(pg) pagoLer(st);
  const jaCorre=!!st&&racesOf(CLS_ORC,st.id).length>0, podeInsc=e=>!!st&&!etapaTrancada(st)&&(canStage(st)||(canEntry(e)&&!jaCorre&&!CAP.provas));
  const origem=e=>e.src==='manual'?'Manual':e.src==='orc'&&e.fonte?((e.fonte.t==='proprio'||e.fonte.t==='antigo')?`ORC ${esc(e.fonte.pais||'')} ${esc(String(e.fonte.data||'').slice(0,4)||e.fonte.ano||'')}${e.fonte.est?' est.':''}`:e.fonte.t==='equiv'?`Equivalente ${esc(e.fonte.eq||e.fonte.classe||'')} (${esc(e.fonte.pais||'')})`:`Modelo ${esc(e.fonte.nome||'')} (${esc(e.fonte.pais||'')}${e.fonte.ano?' '+esc(String(e.fonte.ano))+(e.fonte.est?' est.':''):''})`):e.open?'ORC Open':'Certificado';
  return `${cardPedBarcos()}${cardRatings()}${st?stageSelect(()=>true):''}${pendTxt()}<p class="note">${ents.length} barco(s) na base. Os dados dos barcos (vela, nome, modelo, timoneiro, ano, CDL, Sportboat) alteram-se em O meu clube → <b>Embarcações</b>; aqui trata-se do que é da prova. ${st&&(isAdmin()||canStage(st))?'Como organizador, pode acrescentar aqui o barco de quem lhe pede a inscrição, mesmo de outro clube («+ Novo barco»): preencha a linha e grave; fica logo inscrito nesta prova.':''} A coluna «Na etapa» marca os barcos inscritos em <b>${st?esc(st.name):'—'}</b>: ficam inscritos em todas as regatas da etapa. Sem certificado ORC válido o barco é «ORC Open»; o rating (ToT e ToD) vale para toda a época. ${pr?(isAdmin()?'Pode inserir o rating à mão; um valor manual sobrepõe-se sempre ao do sistema.':'Como organizador desta prova, pode atribuir o rating (ToT e ToD) aos barcos ORC Open inscritos nela, de qualquer clube: marque primeiro «Na etapa». Nos barcos com certificado válido vale o do certificado e não se altera aqui. Um valor manual sobrepõe-se sempre ao do sistema.'):'O rating só é alterado pela ARVS e pelo clube organizador da prova.'} A vela é facultativa (nem todos os barcos a têm). A marca e o modelo (por exemplo Elan e 333) servem para procurar certificados de barcos iguais. O ano de construção serve para os Clássicos (30 ou mais anos) e o CDL para os grupos CDL.</p>
   ${pg?`<p class="note"><b id="pagoConta">${PG.m?pagoTxt(st):''}</b>${PG.err?' <span class="bad">Não foi possível ler os pagamentos'+(PG.err==='fn'?': falta fazer «Implementar» no Apps Script':'')+'.</span>':''} «Pago» é só para controlo: grava-se logo ao marcar, com a data e quem marcou, e só o clube organizador e a ARVS o veem.</p>`:''}
   <div class="scroll" data-insc><table><thead><tr><th><span style="display:inline-flex;align-items:baseline;gap:6px;white-space:nowrap">${(()=>{ const ok=ents.filter(podeInsc); return ok.length?`<input type="checkbox" data-presall="1" style="margin:0;padding:0;min-height:0;width:16px;height:16px;flex:none;align-self:center" ${ok.every(e=>pres[e.id])?'checked':''} aria-label="Inscrever ou retirar todos" title="Marcar ou desmarcar todos">`:''; })()}<span>Na etapa</span></span></th>${pg?'<th title="Só o clube organizador e a ARVS veem">Pago</th>':''}<th title="Facultativo">Vela</th><th class="stick">Barco</th><th>Marca</th><th>Modelo</th><th>Timoneiro</th><th>Clube</th><th>Ano</th><th>CDL</th><th title="Cumpre os requisitos ORC Sportboat">Sportboat</th><th title="Com certificado ORC válido">Certificado</th><th>ToT</th><th>ToD</th><th>Origem</th>${isAdmin()?'<th title="Conta a que o barco está associado («Os meus barcos»): só a ARVS vê">Conta</th>':''}<th></th></tr></thead><tbody>
   ${ents.map(e=>{ const er=podeRat(e)&&(isAdmin()||!!e.open), nv=CRU_NOVOS.has(e.id), v=(f,w)=>nv?`<input style="width:${w||'8em'}" data-ent="${e.id}" data-f="${f}" value="${esc(e[f]==null?'':e[f])}" aria-label="${f}">`:esc(e[f]||''); /* com certificado válido o rating é o do certificado: só a ARVS o corrige */
     const rt=(f)=>er?`<input class="small" data-ent="${e.id}" data-f="${f}" data-orig="${esc(fRat(e[f]))}" value="${esc(fRat(e[f]))}" inputmode="decimal">`:esc(fRat(e[f]))||'<span class="mute">—</span>';
     return `<tr><td><input type="checkbox" data-pres="${e.id}" ${pres[e.id]?'checked':''} ${podeInsc(e)?'':`disabled title="${canEntry(e)&&jaCorre?'Esta prova já tem regatas: só o clube organizador altera as inscrições':'Só o clube do barco, o clube organizador ou a ARVS'}"`} aria-label="inscrito na etapa"></td>${pg?pagoTd(e,!!pres[e.id]):''}
     <td>${v('sail','5em')}</td><td class="stick">${nv?v('name','12em'):`<b>${v('name')}</b>`}</td><td>${v('marca')}</td><td>${v('modelo')}</td><td>${v('skipper','11em')}</td>
     <td>${nv?`<select data-ent="${e.id}" data-f="club" aria-label="Clube do barco"><option value="" ${e.club?'':'selected'}>— sem clube —</option>${S.clubs.filter(k=>k.code!=='ARVS').map(k=>`<option value="${k.code}" ${k.code===e.club?'selected':''}>${esc(k.code)}</option>`).join('')}</select>`:esc(e.club||'—')}</td>
     <td>${v('anoC','4.5em')}</td><td>${nv?v('cdl','4.5em'):esc(String(e.cdl==null?'':e.cdl).replace('.',','))}</td>
     <td><input type="checkbox" data-ent="${e.id}" data-f="sb" ${e.sb?'checked':''} ${nv||podeRat(e)?'':'disabled'} aria-label="Sportboat" title="${nv||podeRat(e)?'Marcar ou desmarcar Sportboat':'Só o organizador desta etapa ou a ARVS'}"></td>
     <td><input type="checkbox" data-ent="${e.id}" data-f="cert" ${e.open?'':'checked'} ${isAdmin()?'':'disabled'} aria-label="com certificado" title="${isAdmin()?'Com certificado ORC válido':'Vem dos ficheiros ORC; só a ARVS altera'}"></td>
     <td>${rt('tot')}</td><td>${rt('tod')}</td><td>${origem(e)}</td>${isAdmin()?`<td>${donoTxt(e.id)}</td>`:''}
     <td>${nv?`<button class="sm ghost" data-act="delnovo" data-id="${e.id}" aria-label="Tirar este barco novo">✕</button>`:''}${er&&(e.src==='manual'||e.src==='orc')?`<button class="sm ghost" data-act="ratsis" data-id="${e.id}" title="Apaga o rating deste barco">${e.src==='orc'?'Limpar rating':'Limpar manual'}</button>`:''}</td></tr>`; }).join('')}
   </tbody></table></div>
   <div class="row" style="margin-top:12px">${st&&(isAdmin()||canStage(st))?`<button data-act="addentins" title="Para quem pede ao clube organizador para se inscrever, de qualquer clube">+ Novo barco</button>`:''}${pr&&CAP.gas&&CAP.code?'<button data-act="proprat" title="Propõe o rating a partir dos ficheiros ORC guardados no Drive">Propor ratings</button>':''}${pr&&CAP.gas&&CAP.code&&vcPode(st)?'<button data-act="vercert" title="Compara os barcos com certificado com os ficheiros ORC do Drive">Verificar certificados válidos</button>':''}${isAdmin()&&CAP.gas&&CAP.code?'<button data-act="orcf" title="Atualiza as listas de certificados no Drive com os ficheiros descarregados da ORC">Atualizar ficheiros ORC</button>':''}<button class="pri" data-act="saveents">Gravar inscritos</button></div>
   ${pr&&CAP.gas&&CAP.code?'<div class="row" style="margin-top:8px"><button class="ghost" data-act="mdonos" title="Escreve uma mensagem por e-mail aos donos (e tripulações) dos barcos inscritos nesta etapa">Enviar mensagem aos donos</button></div>':''}
   ${ofPanel()}${propRatPanel()}${vcPanel()}${msgDonosPanel()}
   ${''?`<div class="card" style="margin-top:12px"><h3>Importar lista de barcos</h3><p class="note">Cole linhas com colunas separadas por tabulação (copiadas do Excel), por esta ordem: <b>Vela, Barco, Marca, Modelo, Timoneiro, Clube, Ano, CDL</b>. A vela, a marca, o modelo, o timoneiro, o clube, o ano e o CDL podem ficar vazios. Os barcos entram como «ORC Open» e sem rating. Barcos com o mesmo nome (e clube) que já existem são ignorados. Depois carregue em «Gravar inscritos».</p><textarea id="impCruTxt" rows="8" style="width:100%"></textarea><label class="row" style="gap:6px;margin-top:6px"><input type="checkbox" id="impCruPres"> Inscrever também em ${st?esc(st.name):'—'}</label><div class="row" style="margin-top:8px"><button class="pri" data-act="impcrurun">Importar</button><button class="ghost" data-act="impcru">Fechar</button></div></div>`:''}`;
}

/* ---------- Atletas do clube (ficha permanente: a ARVS vê todos) ----------
   Os dados são os mesmos dos «Inscritos» (S.entries). Os contactos vêm do servidor, são só de leitura
   (só o próprio atleta os muda, na sua conta) e nunca entram nos dados públicos. */
let CA={tk:null,c:null,err:'',busy:false};
async function loadContactos(){ if(CA.busy) return; CA.busy=true; const tk=CAP.code; let c=null, err='';
  try{ const r=JSON.parse(await gasCall('atletasContactos',tk||'')); if(r.ok) c=r.c||{}; else err=r.code||'erro'; }catch(e){ err=String(e&&e.message||e); }
  CA={tk,c,err,busy:false}; render(); }
const eMenor = nasc => { const d=isoBirth(nasc), h=hojeISO(); return !!d && String(+h.slice(0,4)-18)+h.slice(4) < String(d); };
function caLinhas(){
  const meu=x=>isAdmin()||x.club===V.club, M=new Map();
  const chave=x=>ldN(x.ld)||'n:'+norm(x.name)+'|'+(birthYear(x.birth)||'');
  clsCampeonato().forEach(c=>(S.entries[c.id]||[]).forEach(e=>{ if(!meu(e)) return; const k=chave(e);
    const r=M.get(k)||{k,name:e.name,ld:e.ld,birth:e.birth,club:e.club,ins:[],ant:null}; r.ins.push({c,e}); if(!r.birth) r.birth=e.birth; M.set(k,r); }));
  Object.values(S.anteriores||{}).forEach(a=>{ const k=chave(a), r=M.get(k); if(r){ r.ant=a; return; }
    if(meu(a)&&!antInscrito(a).length) M.set(k,{k,name:a.name,ld:a.ld,birth:a.birth,club:a.club,ins:[],ant:a}); });
  return [...M.values()].sort((a,b)=>String(a.club).localeCompare(String(b.club))||String(a.name).localeCompare(String(b.name),'pt'));
}
function caContactos(r){
  const falta=t=>`<span class="mute">${t}</span>`;
  if(!CA.c) return {conta:falta(CA.err?'—':'…'),tel:'',email:'',resp:'',};
  const x=ldN(r.ld)?CA.c[ldN(r.ld)]:null;
  if(!x) return {conta:'<span class="badge b-prov">sem conta</span>',tel:falta('—'),email:falta('—'),resp:falta('—')};
  if(x.bloq) return {conta:'<span class="badge b-prov" title="A data de nascimento da conta não é igual à da inscrição. Fale com a ARVS.">conta por confirmar</span>',tel:falta('—'),email:falta('—'),resp:falta('—')};
  const tel=v=>v?`<a href="tel:${esc(String(v).replace(/\s/g,''))}">${esc(v)}</a>`:'', mail=v=>v?`<a href="mailto:${esc(encodeURIComponent(v).replace(/%40/g,'@'))}">${esc(v)}</a>`:'';
  const resp=[esc(x.respNome||''),tel(x.respTel),mail(x.respEmail)].filter(Boolean).join('<br>');
  return {conta:'<span class="badge">com conta</span>',tel:tel(x.tel)||'<span class="badge b-prov">em falta</span>',email:mail(x.email)||'<span class="badge b-prov">em falta</span>',
    resp:resp||(x.menor?'<span class="badge b-prov">em falta</span>':falta('—'))};
}
function secAtletasClube(){
  if(CA.tk!==CAP.code&&!CA.busy) { CA={tk:null,c:null,err:'',busy:false}; loadContactos(); }
  if(!CONF.c&&!CONF.err&&!CONF.busy) loadConf();
  const filtro=V.caf||'todos', clube=isAdmin()?(V.cacl||''):'', todos=caLinhas().filter(r=>!clube||r.club===clube);
  const n={todos:todos.length, ins:todos.filter(r=>r.ins.length).length}; n.nao=n.todos-n.ins;
  const L=todos.filter(r=>filtro==='todos'||(filtro==='ins'?r.ins.length:!r.ins.length)), gel=velaGelada(), q=norm(V.caq||'');
  const linha=r=>{ const c=caContactos(r), livres=MOD==='cru'?[]:clsCampeonato().filter(k=>!r.ins.some(x=>x.c.id===k.id)&&idadeOk(k,r.birth));
    const velas=r.ins.map(({c:k,e})=>`<div class="row" style="gap:6px;flex-wrap:nowrap;margin-bottom:4px"><span style="min-width:6em">${esc(k.name)}</span>${gel?esc(e.sail):`<input class="sail" style="width:5.5em" data-cav="${k.id}|${e.id}" value="${esc(e.sail)}" maxlength="20" aria-label="Vela ${esc(k.name)} de ${esc(r.name)}">`}</div>`).join('');
    const nova=livres.length?`<div class="row" style="gap:6px;flex-wrap:nowrap"><select data-cacls="${esc(r.k)}" aria-label="Classe para inscrever ${esc(r.name)}"><option value="">${r.ins.length?'+ outra classe':'classe'}</option>${livres.map(k=>`<option value="${k.id}" ${!r.ins.length&&r.ant&&r.ant.cls===k.id?'selected':''}>${esc(k.name)}</option>`).join('')}</select>${r.ins.length?'':`<input class="sail" style="width:5.5em" data-casail="${esc(r.k)}" value="${esc(r.ant?r.ant.sail:'')}" placeholder="vela" maxlength="20" aria-label="Vela de ${esc(r.name)}">`}<button type="button" class="sm ghost" data-act="cains" data-k="${esc(r.k)}">Inscrever</button></div>`:'';
    const nq=norm(r.name+' '+(r.ld||'')+' '+r.ins.map(x=>x.e.sail).join(' ')+' '+(r.ins.length||!r.ant?'':r.ant.sail));
    return `<tr data-caq="${esc(nq)}"${q&&!nq.includes(q)?' hidden':''}><td class="stick"><b>${esc(r.name)}</b><div class="mute" style="font-size:.85em">L.D. ${esc(r.ld||'em falta')} · ${birthYear(r.birth)||'ano em falta'}${isAdmin()?' · '+esc(r.club):''}</div></td>
     <td>${r.ins.length?'<span class="badge">inscrito</span>':'<span class="badge b-prov">não inscrito</span>'}</td><td>${velas}${nova}</td><td>${c.conta}</td><td>${[c.tel,c.email].filter(Boolean).join('<br>')}</td><td>${c.resp}</td></tr>`; };
  const chips=[['todos','Todos'],['ins','Inscritos'],['nao','Não inscritos']].map(([k,t])=>`<button type="button" class="chip" data-act="caf" data-v="${k}" aria-pressed="${filtro===k}">${t} (${n[k]})</button>`).join('');
  const sel=isAdmin()?`<label class="f">Clube<select id="caClube"><option value="">todos</option>${S.clubs.map(k=>`<option value="${k.code}" ${k.code===clube?'selected':''}>${esc(k.code)}</option>`).join('')}</select></label>`:'';
  const aviso=CA.err?`<div class="msg warn">Não foi possível ler os contactos (${esc(CA.err)}). <button type="button" class="linkbtn" data-act="careler">Tentar outra vez</button></div>`:'';
  return `<div class="card"><h2>Atletas${isAdmin()?'':' do clube'}</h2><p class="note">Todos os atletas, inscritos ou não em ${esc(S.season)}. O que mudar aqui muda também em «Inscritos». O nome, a licença e a data de nascimento só se veem. O telefone, o e-mail e os dados do responsável (nos menores) são preenchidos pelo próprio atleta, na conta dele.${gel?' <b>As velas estão congeladas: a etapa está a decorrer.</b>':''}</p>
   <div class="row" style="align-items:flex-end;margin-bottom:8px"><label class="f">Procurar<input id="caq" type="search" value="${esc(V.caq||'')}" placeholder="nome, L.D. ou vela" autocomplete="off"></label>${sel}</div>
   <div class="tabs" role="group" aria-label="Filtro">${chips}</div>${aviso}
   ${L.length?`<div class="scroll"><table><thead><tr><th class="stick">Atleta</th><th>Época</th><th>Classe · vela</th><th>Conta</th><th>Telefone · e-mail</th><th>Responsável</th></tr></thead><tbody>${L.map(linha).join('')}</tbody></table></div>
   ${L.some(r=>r.ins.length)&&!gel?'<div class="row" style="margin-top:12px"><button type="button" class="pri" data-act="cavsave">Gravar velas</button></div>':''}`:'<div class="empty">Sem atletas.</div>'}</div>`;
}
/* Cruzeiros: embarcações inscritas pelo clube (não há atletas com L.D. nem contactos de atleta, como na vela ligeira) */
function secBarcosClube(){
  if(!CONF.c&&!CONF.err&&!CONF.busy) loadConf();
  usaCls(clsCampeonato());
  const clube=isAdmin()?(V.cacl||''):'', gel=velaGelada(), q=norm(V.caq||''), cid=CLS_ORC;
  const L=(S.entries[cid]||[]).filter(e=>(isAdmin()||e.club===V.club)&&(!clube||e.club===clube)).sort((a,b)=>String(a.name).localeCompare(String(b.name),'pt'));
  const sel=isAdmin()?`<label class="f">Clube<select id="caClube"><option value="">todos</option>${S.clubs.map(k=>`<option value="${k.code}" ${k.code===clube?'selected':''}>${esc(k.code)}</option>`).join('')}</select></label>`:'';
  const num=v=>v!=null&&v!==''?esc(String(v).replace('.',',')):'', ano=+String(S.season||'').slice(0,4)||new Date().getFullYear();
  const cdl=e=>{ const v=parseFloat(String(e.cdl==null?'':e.cdl).replace(',','.')); return v>0?v:null; };
  /* subclasses a que o barco pode pertencer (regulamento 7.1.4); o grupo final de cada prova depende de haver 4 barcos */
  const subs=e=>[...(e.sb?['Sportboat']:[]),...(+e.anoC>1800&&ano-+e.anoC>=30?['Clássico']:[]),...(cdl(e)!=null?[cdl(e)<9?'CDL < 9,00':'CDL ≥ 9,00']:[])];
  const linha=e=>{ const ed=canEntry(e), nq=norm([e.name,e.sail,e.marca,e.modelo,e.skipper].join(' '));
    const v=(f,w,extra='')=>ed?`<input style="width:${w}" data-ent="${e.id}" data-f="${f}" value="${esc(e[f]==null?'':e[f])}" ${extra} aria-label="${f} de ${esc(e.name||'')}">`:esc(e[f]==null?'':e[f]);
    return `<tr data-caq="${esc(nq)}"${q&&!nq.includes(q)?' hidden':''}>
     <td>${gel||!ed?esc(e.sail||''):`<input class="sail" style="width:6.5em" data-cav="${cid}|${e.id}" value="${esc(e.sail||'')}" maxlength="20" aria-label="Vela de ${esc(e.name||'')}">`}</td>
     <td class="stick">${v('name','12em')}${isAdmin()?`<div style="margin-top:4px"><select data-ent="${e.id}" data-f="club" aria-label="Clube">${e.club?'':'<option value="" selected>—</option>'}${S.clubs.map(k=>`<option value="${k.code}" ${k.code===e.club?'selected':''}>${esc(k.code)}</option>`).join('')}</select></div>`:''}</td>
     <td>${v('marca','8em')}</td><td>${v('modelo','8em')}</td><td>${v('skipper','11em')}</td><td>${v('anoC','4.5em','inputmode="numeric"')}</td><td>${v('cdl','4.5em','inputmode="decimal"')}</td>
     <td><input type="checkbox" data-ent="${e.id}" data-f="sb" ${e.sb?'checked':''} ${ed?'':'disabled'} aria-label="Sportboat"></td>
     <td>${e.open?'<span class="badge b-prov">Sem certificado (ORC Open)</span>':'<span class="badge b-conf">Válido (ORC)</span>'}</td>
     <td>${num(e.tod)||(e.open?'<span class="mute">pendente</span>':'')}</td><td>${num(e.tot)||(e.open?'<span class="mute">pendente</span>':'')}</td><td>${esc(subs(e).join(' · '))}</td>
     <td>${ed&&isAdmin()?`<button class="sm ghost" data-act="delent" data-id="${e.id}">Retirar</button>`:''}</td></tr>`; };
  return `<div class="card"><h2>Embarcações${isAdmin()?'':' do clube'}</h2>${pendTxt()}<p class="note">Os barcos ${isAdmin()?'dos clubes':'do clube'} em ${esc(S.season)}. É aqui que se alteram os dados de cada barco (vela, nome, marca, modelo, timoneiro, ano de construção, CDL, Sportboat); a inscrição em cada prova e o rating tratam-se em Preparar a etapa → «Inscritos». A vela é facultativa. A marca e o modelo (ex.: Elan e 333) servem para procurar certificados de barcos iguais; o ano de construção, para os Clássicos (30 ou mais anos); o CDL, para os grupos CDL. ToD e ToT são os «All Purpose» do certificado (ou o rating atribuído, nos ORC Open). As subclasses são aquelas a que o barco pode pertencer: em cada prova, Sportboat e Clássicos só se formam com 4 barcos; senão o barco conta no grupo do CDL.${gel?' <b>As velas estão congeladas: a etapa está a decorrer.</b>':''}</p>
   <div class="row" style="align-items:flex-end;margin-bottom:8px"><label class="f">Procurar<input id="caq" type="search" value="${esc(V.caq||'')}" placeholder="barco, vela, modelo ou timoneiro" autocomplete="off"></label>${sel}</div>
   ${L.length?`<div class="scroll" data-insc><table><thead><tr><th>Vela</th><th class="stick">Barco</th><th>Marca</th><th>Modelo</th><th>Timoneiro</th><th>Ano</th><th>CDL</th><th title="Cumpre os requisitos ORC Sportboat">Sportboat</th><th>Certificado</th><th>ToD (s/MN)</th><th>ToT</th><th>Subclasses</th><th></th></tr></thead><tbody>${L.map(linha).join('')}</tbody></table></div>`:'<div class="empty">Sem embarcações.</div>'}
   <div class="row" style="margin-top:12px"><button data-act="addent">+ Novo barco</button><button data-act="impcru">Importar lista</button><button type="button" class="pri" data-act="saveents">Gravar</button></div>
   ${V.impCru?`<div class="card" style="margin-top:12px"><h3>Importar lista de barcos</h3><p class="note">Cole linhas com colunas separadas por tabulação (copiadas do Excel), por esta ordem: <b>Vela, Barco, Marca, Modelo, Timoneiro, Clube, Ano, CDL</b>. A vela, a marca, o modelo, o timoneiro, o clube, o ano e o CDL podem ficar vazios. Os barcos entram como «ORC Open» e sem rating. Barcos com o mesmo nome (e clube) que já existem são ignorados. Depois carregue em «Gravar».</p><textarea id="impCruTxt" rows="8" style="width:100%"></textarea><div class="row" style="margin-top:8px"><button class="pri" data-act="impcrurun">Importar</button><button class="ghost" data-act="impcru">Fechar</button></div></div>`:''}</div>`;
}
/* Passa para S.entries as velas alteradas (as etapas já feitas ficam com a vela antiga) */
function caLerVelas(){ let n=0; document.querySelectorAll('[data-cav]').forEach(i=>{ const [cid,eid]=i.dataset.cav.split('|'), e=(S.entries[cid]||[]).find(x=>x.id===eid), v=i.value.trim();
    if(e&&v&&v!==e.sail&&(isAdmin()||e.club===V.club)){ mudaVela(e,v); n++; } }); return n; }
async function caGravar(){ if(!caLerVelas()&&!temPend()){ V.msg=['ok','Não há alterações para gravar.']; render(); return; }
  const ok=await save(`${isAdmin()?'ARVS':clubName(V.club)}: velas atualizadas`); if(ok!==false) DIRTY=false; }
async function caInscrever(k){
  const r=caLinhas().find(x=>x.k===k); if(!r) return;
  const sel=document.querySelector(`[data-cacls="${CSS.escape(k)}"]`), inp=document.querySelector(`[data-casail="${CSS.escape(k)}"]`);
  const cid=sel?sel.value:'', c=cid&&cls(cid), base=r.ins[0]&&r.ins[0].e;
  const sail=(inp?inp.value:base?base.sail:'').trim();
  if(!c){ V.msg=['err','Escolha a classe.']; render(); return; }
  if(!sail){ V.msg=['err','Escreva o número de vela.']; render(); return; }
  const velas=caLerVelas()||temPend();
  if(r.ant&&(isAdmin()||r.ant.club===V.club)){
    if(velas&&await save(`${isAdmin()?'ARVS':clubName(V.club)}: velas atualizadas`)===false) return;
    DIRTY=false; await antEnviar([{k:r.ant.k, cls:cid, sail}]); return; }
  if(!base) return;
  const e={id:cid+'-n'+uid(),sail,name:base.name,ld:base.ld,club:base.club,cats:(c.cats||[]).includes('FEM')?(base.cats||[]).filter(x=>x==='FEM'):[]};
  if(base.birth) e.birth=base.birth; if(base.ant){ e.ant=base.ant; if(base.antk) e.antk=base.antk; }
  (S.entries[cid]=S.entries[cid]||[]).push(e);
  const ok=await save(`${c.name}: ${base.name} inscrito também nesta classe`); if(ok!==false){ DIRTY=false; V.msg=['ok',`${base.name} inscrito em ${c.name}.`]; render(); }
}
document.addEventListener('input', ev=>{ const t=ev.target; if(!t) return;
  if(t.id==='caq'){ V.caq=t.value; const q=norm(t.value); document.querySelectorAll('tr[data-caq]').forEach(tr=>tr.hidden=!!q&&!tr.dataset.caq.includes(q)); }
  else if(t.dataset&&t.dataset.cav) DIRTY=true; });
document.addEventListener('change', ev=>{ if(ev.target&&ev.target.id==='caClube'){ V.cacl=ev.target.value; V.msg=null; render(); } });

/* ---------- Fechar a época (só ARVS) ----------
   O histórico é calculado aqui (o motor de pontuação está na página); o servidor faz as cópias de segurança,
   guarda o histórico, abre a época nova (mesmas etapas e clubes, sem inscritos) e guarda a lista de atletas. */
function histTabela(id,nome,clsId,T,labelFn){ const yr=tableYear(T), one=T.races.every(r=>r.stage===T.races[0]?.stage)?T.races[0]?.stage:null;
  return {id, name:nome, races:T.races.map(labelFn), rows:T.rows.map(r=>{ const e=entryById(clsId,r.id);
    return {rank:r.rank, sail:sailAt(e,one)||'', name:e.name, club:e.club||'', cats:entCats(clsId,e,yr), total:fmt(r.total), nett:fmt(r.nett),
      r:r.pts.map((p,k)=>{ const t=fmt(p)+(r.codes[k]?' '+r.codes[k]:''); return r.disc[k]?'('+t+')':t; })}; })}; }
const provasComResultados = () => S.stages.filter(st=>st.prova&&stageStarted(st));
/* O fecho desta página é o da vela ligeira: o que for de cruzeiros («mod:'cru'») fica de fora. */
const daLigeira = x => !!x && x.mod!=='cru';
const rkDoFecho = () => rkLista().filter(r=>daLigeira(r)&&rkClasses(r).length);
const rkPorConfirmar = r => rkEtapas(r).some(st=>S.races.some(x=>x.stage===st.id&&x.status!=='confirmada'));
function histRanking(r,nome,k){ const T=rkTabela(r,nome); if(!T) return null;
  return {id:'rk-'+r.id+'-'+k, name:r.nome+' · '+nome, unit:r.contagem==='prova'?'provas':'regatas', races:T.cols, rows:T.rows.map(x=>(
    {rank:x.rank, sail:x.e.sail||'', name:x.e.name, club:x.e.club||'', cats:x.e.cats||[], total:fmt(x.total), nett:fmt(x.nett),
     r:x.pts.map((p,i)=>{ const t=fmt(p)+(x.codes[i]?' '+x.codes[i]:''); return x.disc[i]?'('+t+')':t; })}))}; }
function historicoDaEpoca(provas, rks=[]){
  const out=[];
  clsCampeonato().forEach(c=>{ const T=rankingTable(c.id); if(T) out.push(histTabela(c.id,c.name,c.id,T,raceLabel));
    const P=hasPar(c.id)?rankingTable(c.id,true):null; if(P) out.push(histTabela(c.id+'-par',c.name+' · PAR',c.id,P,raceLabel)); });
  provasComResultados().filter(st=>provas.includes(st.id)).forEach(st=>classesDe(st).forEach(c=>{ const T=etapaTable(c.id,st.id); if(T) out.push(histTabela(st.id+'-'+c.id,st.name+' · '+c.name,c.id,T,r=>'R'+r.n)); }));
  rkDoFecho().filter(r=>rks.includes(r.id)).forEach(r=>rkClasses(r).forEach((nome,k)=>{ const T=histRanking(r,nome,k); if(T) out.push(T); }));
  return {season:S.season, classes:out}; }
const epocaSeguinte = s => { const a=+String(s).slice(0,4); return a?`${a+1}/${String((a+2)%100).padStart(2,'0')}`:''; };
const porConfirmar = () => S.races.filter(r=>pontua(stage(r.stage))&&daLigeira(stage(r.stage))&&r.status!=='confirmada');
function fechoForm(){ if(!V.fecho||V.fecho.season!==S.season) V.fecho={season:S.season, nova:epocaSeguinte(S.season), provas:{}, rks:{}, et:{}}; return V.fecho; }
function secEpoca(){
  if(MOD!=='lig') return '<div class="card" style="margin-top:18px"><h2>Fechar a época</h2><p class="note">O fecho da época dos cruzeiros ainda está em preparação.</p></div>';
  const F=fechoForm(), pc=porConfirmar(), H=historicoDaEpoca([]), semRegatas=etapas().filter(st=>daLigeira(st)&&!stageStarted(st));
  const nomes=[...new Set(pc.map(r=>`${stage(r.stage).name} · ${cls(r.cls)?.name} R${r.n}`))];
  const bloqueio=!CAP.gas?'Só disponível com sessão iniciada na página.':pc.length?`Há ${pc.length} regata(s) do campeonato por confirmar: ${nomes.slice(0,8).join('; ')}${nomes.length>8?'…':''}.`:!H.classes.length?'Ainda não há resultados nesta época.':'';
  const provas=provasComResultados().filter(daLigeira), rks=rkDoFecho();
  return `<div class="card"><h2>Fechar a época ${esc(S.season)}</h2>
   <p class="note">Ao fechar: o ranking do Campeonato (e o PAR) e o que marcar abaixo passam para o Histórico e abre a época nova sem inscritos, regatas, avisos, sinais, documentos das etapas nem pedidos ao júri. Clubes, utilizadores, regras de descarte e documentos gerais mantêm-se. Antes de mexer, é guardada uma cópia de segurança no Drive. <b>Não há botão para voltar atrás.</b></p>
   ${bloqueio?`<div class="msg warn">${esc(bloqueio)}</div>`:''}
   ${semRegatas.length&&!bloqueio?`<div class="msg warn">Atenção: ${semRegatas.length} etapa(s) sem regatas (${esc(semRegatas.map(s=>s.name).join(', '))}).</div>`:''}
   <h3>Vai para o Histórico</h3><p class="note">${H.classes.length?H.classes.map(c=>`${esc(c.name)} (${c.rows.length})`).join(' · '):'Nada por agora.'}</p>
   ${rks.length?`<p class="note">Rankings: marque os que também ficam no Histórico.</p>${rks.map(r=>`<label class="row" style="gap:6px"><input type="checkbox" data-frk="${esc(r.id)}" ${F.rks[r.id]!==false?'checked':''}> ${esc(r.nome)}${rkPorConfirmar(r)?' <span class="mute">(tem regatas por confirmar)</span>':''}</label>`).join('')}`:''}
   ${provas.length?`<p class="note">Provas fora do ranking: marque as que também ficam no Histórico.</p>${provas.map(st=>`<label class="row" style="gap:6px"><input type="checkbox" data-fprova="${st.id}" ${F.provas[st.id]?'checked':''}> ${esc(st.name)}</label>`).join('')}`:''}
   <h3>Época nova</h3><label class="f">Época<input id="fNova" value="${esc(F.nova)}" style="width:8em"></label>
   <p class="note">Marque as etapas que se mantêm e escreva as datas (pode deixar em branco e preencher depois, em «Calendário e regras», onde também acrescenta etapas novas).</p>
   <div class="scroll"><table><thead><tr><th>Manter</th><th>Etapa</th><th>Clube</th><th>Datas</th></tr></thead><tbody>
   ${etapas().filter(daLigeira).map(st=>{ const x=F.et[st.id]||{on:true,dates:''}; return `<tr><td><input type="checkbox" data-fet="${st.id}" ${x.on?'checked':''} aria-label="manter"></td><td>${esc(st.name)}${st.par?' <span class="mute">PAR</span>':''}</td><td>${esc(st.club||'a definir')}</td><td><input data-fdat="${st.id}" value="${esc(x.dates)}" placeholder="ex.: 30 e 31 jan 2028" style="width:14em"></td></tr>`; }).join('')}</tbody></table></div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="fecharepoca" ${bloqueio?'disabled':''}>Fechar a época ${esc(S.season)}</button></div></div>${cardReabrir()}`;
}
/* Por precaução: desfazer o último fecho, a partir das cópias que o servidor guardou. */
const feitoNaEpoca = () => `${clsCampeonato().reduce((n,c)=>n+(S.entries[c.id]||[]).length,0)} inscrição(ões) e ${S.races.length} regata(s)`;
function cardReabrir(){ if(!S.fechada||!CAP.gas) return '';
  return `<div class="card" style="margin-top:18px"><h2>Reabrir a época ${esc(S.fechada)}</h2><p class="note">Só para corrigir um engano no fecho. Volta tudo ao que estava antes de fechar (regatas, inscritos, calendário, avisos, pedidos ao júri, contas de «Chegadas») e a época ${esc(S.fechada)} sai do Histórico. <b>Perde-se o que foi feito na época ${esc(S.season)}</b> (agora: ${feitoNaEpoca()}); fica uma cópia no Drive.</p>
   <div class="row" style="margin-top:8px"><button class="ghost" data-act="reabrirepoca">Reabrir a época ${esc(S.fechada)}</button></div></div>`; }
async function pedirReabrir(){
  if(MOD!=='lig') return;
  const erro=m=>{ V.msg=['err',m]; render(); };
  await recarregarEstado(); render(); if(!S.fechada) return;
  askConfirm(`Reabrir a época ${S.fechada}? Perde-se o que foi feito na época ${S.season}: ${feitoNaEpoca()}.`, async ()=>{
    V.msg=['warn','A reabrir… não feche a página.']; render();
    try{
      const r=JSON.parse(await gasCall('reabrirEpoca',CAP.code||'',S.rev||0,MOD));
      if(!r.ok) return erro(FECHO_ERR[r.code]||'Não foi possível reabrir ('+r.code+').');
      delete S.history; HIST.p=null; IR.m={}; await recarregarEstado();
      V.fecho=null; V.ant=null; V.slStage=null; V.stage=(S.stages[0]||{}).id; V.hseason=0; V.hcls=null;
      V.msg=['ok',`A época ${r.season} está outra vez aberta.`]; render();
    }catch(e){ erro('Sem resposta do servidor. Atualize a página e veja em que época está.'); }
  });
}
function readFecho(){ const F=fechoForm(), n=document.getElementById('fNova'); if(n) F.nova=n.value.trim();
  document.querySelectorAll('[data-fprova]').forEach(i=>F.provas[i.dataset.fprova]=i.checked);
  document.querySelectorAll('[data-frk]').forEach(i=>F.rks[i.dataset.frk]=i.checked);
  document.querySelectorAll('[data-fet]').forEach(i=>{ const d=document.querySelector(`[data-fdat="${i.dataset.fet}"]`); F.et[i.dataset.fet]={on:i.checked, dates:d?d.value.trim():''}; });
  return F; }
const FECHO_ERR={denied:'A sessão expirou ou não tem permissão. Saia e entre outra vez.',busy:'O servidor está ocupado. Tente outra vez.',conflict:'Alguém gravou alterações entretanto. Confirme os dados e carregue outra vez.',epoca:'Escreva a época nova no formato 2027/28 (posterior à atual).',provisorias:'Há regatas por confirmar.',etapas:'Marque pelo menos uma etapa.',semcopia:'Não há cópia do último fecho para repor.',fn:'O servidor ainda não tem esta função: falta fazer «Implementar» no Apps Script.'};
async function pedirFecho(){
  if(MOD!=='lig') return;
  const F=readFecho(), et=etapas().filter(st=>daLigeira(st)&&F.et[st.id]?.on);
  const erro=m=>{ V.msg=['err',m]; render(); };
  if(!/^20\d\d\/\d\d$/.test(F.nova)||F.nova<=S.season) return erro(FECHO_ERR.epoca);
  if(!et.length) return erro(FECHO_ERR.etapas);
  askConfirm(`Fechar a época ${S.season} e abrir a época ${F.nova} com ${et.length} etapa(s)? Não há botão para voltar atrás.`, async ()=>{
    V.msg=['warn','A fechar a época… não feche a página.']; render();
    try{
      await recarregarEstado();
      const d={rev:S.rev||0, mod:MOD, nova:F.nova, historico:historicoDaEpoca(Object.keys(F.provas).filter(k=>F.provas[k]), rkDoFecho().filter(r=>F.rks[r.id]!==false).map(r=>r.id)), etapas:et.map(st=>({de:st.id, dates:F.et[st.id].dates}))};
      const r=JSON.parse(await gasCall('fecharEpoca',CAP.code||'',d));
      if(!r.ok) return erro(FECHO_ERR[r.code]||'Não foi possível fechar a época ('+r.code+').');
      delete S.history; HIST.p=null; IR.m={}; await recarregarEstado();
      V.fecho=null; V.ant=null; V.slStage=null; V.stage=(S.stages[0]||{}).id; V.hseason=0; V.hcls=null;
      V.msg=['ok',`Época ${d.nova} aberta. O ranking de ${d.historico.season} está no Histórico.`]; render();
    }catch(e){ erro('Sem resposta do servidor. Atualize a página e veja em que época está antes de tentar outra vez.'); }
  });
}

/* ---------- Inscrição rápida: atletas de épocas anteriores ---------- */
const antClasses = () => isCoach()?coachCls():clsCampeonato();
const temAnteriores = () => CAP.gas&&Object.keys(S.anteriores||{}).length>0;
const antInscrito = a => clsCampeonato().filter(c=>(S.entries[c.id]||[]).some(e=>e.antk===a.k||e.id===a.id||(a.ld&&ldN(e.ld)===ldN(a.ld))));
function secAnteriores(){
  if(CRU) return CRU.emPreparacao;
  const CL=antClasses(); if(!CL.length) return '<div class="empty">Ainda não tem classes atribuídas. Fale com a ARVS.</div>';
  const A=V.ant||(V.ant={sel:{},clube:''});
  const todos=Object.values(S.anteriores||{}).filter(a=>isAdmin()?(!A.clube||a.club===A.clube):a.club===V.club).sort((a,b)=>String(a.club).localeCompare(String(b.club))||String(a.name).localeCompare(String(b.name),'pt'));
  const linha=a=>{ const ja=antInscrito(a), x=A.sel[a.k]||{}, cid=x.cls!==undefined?x.cls:(CL.some(c=>c.id===a.cls)?a.cls:''), sail=x.sail!==undefined?x.sail:a.sail;
    return `<tr${ja.length?' class="mute"':''}><td><input type="checkbox" data-ant="${esc(a.k)}" ${x.on?'checked':''} aria-label="inscrever"></td><td class="stick">${esc(a.name)}${ja.length?`<div style="font-size:.85em">✓ inscrito: ${esc(ja.map(c=>c.name).join(', '))}</div>`:''}</td><td>${esc(a.ld||'')}</td><td>${esc(birthYear(a.birth)||'')}</td>${isAdmin()?`<td>${esc(a.club)}</td>`:''}
     <td><select data-antcls="${esc(a.k)}"><option value="">escolher</option>${CL.map(c=>`<option value="${c.id}" ${c.id===cid?'selected':''}>${esc(c.name)}</option>`).join('')}</select></td><td><input class="sail" data-antsail="${esc(a.k)}" value="${esc(sail)}"></td></tr>`; };
  const filtro=isAdmin()?`<label class="f">Clube<select id="antClube"><option value="">todos</option>${S.clubs.map(k=>`<option value="${k.code}" ${k.code===A.clube?'selected':''}>${esc(k.code)}</option>`).join('')}</select></label>`:'';
  const lista=todos.length?`<div class="scroll"><table><thead><tr><th>Inscrever</th><th class="stick">Atleta</th><th>Lic. desp.</th><th>Ano</th>${isAdmin()?'<th>Clube</th>':''}<th>Classe</th><th>Vela</th></tr></thead><tbody>${todos.map(linha).join('')}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button class="pri" data-act="antinscrever">Inscrever os marcados</button></div>`:'<div class="empty">Sem atletas de épocas anteriores.</div>';
  const transf=isAdmin()?'':`<div class="card" style="margin-top:18px"><h2>Atleta que veio de outro clube</h2><p class="note">Escreva a licença desportiva e a data de nascimento. Se conferirem, o atleta fica inscrito pelo ${esc(clubName(V.club))}.</p>
    <div class="row"><label class="f">Lic. desportiva<input id="trLd" class="small"></label><label class="f">Data de nascimento<input id="trNasc" type="date"></label>
    <label class="f">Classe<select id="trCls">${CL.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><label class="f">Vela<input id="trSail" class="sail" placeholder="a anterior"></label></div>
    <div class="row" style="margin-top:8px"><button data-act="anttransf">Inscrever</button></div></div>`;
  return `<div class="card"><h2>Inscrever atletas de épocas anteriores · ${esc(S.season)}</h2><p class="note">Marque quem continua, confirme a classe e o número de vela e carregue em «Inscrever os marcados». O nome, a licença e a data de nascimento vêm da época anterior e só a ARVS os corrige. ${isCoach()?'Só pode inscrever nas classes que treina. Um atleta que nunca foi inscrito acrescenta-se em «Os meus atletas», com «+ Novo atleta».':'Um atleta novo acrescenta-se no separador Inscritos.'}</p>${filtro}${lista}</div>${transf}`;
}
function readAnt(){ const A=V.ant; if(!A) return;
  document.querySelectorAll('[data-ant]').forEach(i=>{ const k=i.dataset.ant, c=document.querySelector(`[data-antcls="${CSS.escape(k)}"]`), v=document.querySelector(`[data-antsail="${CSS.escape(k)}"]`); A.sel[k]={on:i.checked, cls:c.value, sail:v.value.trim()}; }); }
async function antEnviar(lista){
  V.msg=['warn','A inscrever…']; render();
  try{
    const r=JSON.parse(await gasCall('inscreverAnteriores',CAP.code||'',lista));
    if(!r.ok){ V.msg=['err',FECHO_ERR[r.code]||'Não foi possível inscrever ('+r.code+').']; render(); return false; }
    await recarregarEstado();
    const no=r.recusados||[];
    if(V.ant) lista.forEach(x=>{ if(!no.some(n=>n.k===x.k)) delete V.ant.sel[x.k]; });
    V.msg=[no.length?'warn':'ok',`${r.feitos} atleta(s) inscrito(s).${no.length?' Não aceites: '+no.map(n=>n.nome+' ('+n.motivo+')').join('; ')+'.':''}`]; render(); return !no.length;
  }catch(e){ V.msg=['err','Sem resposta do servidor. Atualize a página e confirme quem ficou inscrito.']; render(); return false; } }
async function antAccao(a){
  if(a==='antinscrever'){ readAnt(); const L=Object.entries(V.ant.sel).filter(([,x])=>x.on).map(([k,x])=>({k, cls:x.cls, sail:x.sail}));
    if(!L.length){ V.msg=['err','Marque pelo menos um atleta.']; render(); return; }
    await antEnviar(L); return; }
  readAnt(); const g=id=>(document.getElementById(id)?.value||'').trim(), k=ldN(g('trLd')), nasc=g('trNasc');
  if(!k||!nasc){ V.msg=['err','Escreva a licença desportiva e a data de nascimento.']; render(); return; }
  await antEnviar([{k, nasc, cls:g('trCls'), sail:g('trSail')||undefined}]); }
document.addEventListener('input', ev=>{ if(ev.target&&ev.target.dataset&&ev.target.dataset.ins) lerIns(); });
['input','change'].forEach(t=>document.addEventListener(t, ev=>{ const i=ev.target; if(!i||!i.dataset||!i.dataset.trnk) return;
  Object.values(V.trNovos||{}).forEach(L=>L.forEach(x=>{ if(x.k===i.dataset.trnk) x[i.dataset.trnf]=i.type==='checkbox'?i.checked:i.value; })); }));
document.addEventListener('change', ev=>{ if(ev.target&&ev.target.dataset&&ev.target.dataset.ins) lerIns(); });
document.addEventListener('change', ev=>{ const t=ev.target; if(t&&t.id==='antClube'&&V.ant){ readAnt(); V.ant.clube=t.value; V.msg=null; render(); }
  else if(t&&t.dataset&&(t.dataset.antcls||t.dataset.antsail)){ const k=t.dataset.antcls||t.dataset.antsail, c=document.querySelector(`[data-ant="${CSS.escape(k)}"]`); if(c) c.checked=true; } });

/* ---------- Inscrições online (Wix Forms) ---------- */
const WIXDOCS=['https://dev.wix.com/docs/api-reference/crm/forms/skills/read-forms-and-submissions','https://dev.wix.com/docs/api-reference/crm/forms/form-submissions/query-submissions-by-namespace'];
const regsVisible = () => (MOD==='cru'?[]:(S.regs||[])).filter(r=>r.status==='pend' && (isAdmin() || (V.role==='club' && r.club===V.club)));
const norm = t => String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function clubCode(name){ const n=norm(name); const c=S.clubs.find(k=>norm(k.name)===n||norm(k.code)===n); return c?c.code:''; }
function clsId(name){ const n=norm(name); if(!n) return '';
  const c=clsCampeonato().find(k=>norm(k.name)===n||norm(k.id)===n); if(c) return c.id;
  if(/inf/.test(n)) return 'oinf'; if(/juv/.test(n)) return 'ojuv'; if(/(ilca|laser)?4/.test(n)&&/4/.test(n)) return 'ilca4'; if(/6/.test(n)) return 'ilca6'; if(/pico/.test(n)) return 'pico'; return ''; }
function birthYear(d){ const m=String(d||'').match(/(\d{4})/); return m?+m[1]:null; }
function isoBirth(d){ d=String(d||'').trim(); let m=d.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return d.slice(0,10); m=d.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:d; }
/* Classes e escalões (só a ARVS): categorias de cada classe (FEM e escalões por idade) e idade máxima para a inscrição */
const CAT_TXT={FEM:'Feminino',SUB11:'até aos 10 anos',SUB16:'até aos 15 anos',JUNIOR:'até à idade da coluna «JUNIOR até»',MASTER:'40 anos ou mais'};
function secClasses(){ if(MOD==='cru') return '<div class="card"><h2>Classes</h2><p class="note">Há uma classe, ORC. Os subgrupos (Sportboat, Clássicos, CDL &lt; 9,00 e CDL ≥ 9,00) são calculados em cada prova a partir dos dados de cada barco: não é preciso configurar nada.</p></div>'; const L=clsCampeonato(), base=['FEM',...Object.keys(AGE_CATS)], opc=[...base,...new Set(L.flatMap(c=>c.cats||[]).filter(k=>!base.includes(k)))];
  return `<div class="card"><h2>Classes e escalões</h2><p class="note">Marque as categorias de cada classe: aparecem como filtro nas classificações. FEM vem do género; ${Object.keys(AGE_CATS).map(k=>`${k} (${CAT_TXT[k]})`).join(', ')} são calculadas pelos anos que o atleta faz no ano de cada etapa. A idade dos JUNIOR é de cada classe (coluna «JUNIOR até»: ILCA 4 até aos 18, ILCA 6 até aos 19).</p>
   <p class="note"><b>Idade máxima</b>: só se inscreve na classe quem não passa dessa idade no ano da etapa (vazio = sem limite). Vale para todos (atleta, clube, treinador e ARVS). Quem já está inscrito e passa da idade a meio da época fica «fora de idade» nas etapas desse ano e o clube inscreve-o na classe seguinte; os resultados das etapas anteriores ficam. Quem tem idade para uma classe pode sempre inscrever-se numa classe de idade superior.</p>
   <div class="scroll"><table><thead><tr><th>Classe</th>${opc.map(k=>`<th title="${esc(CAT_TXT[k]||'')}" style="text-align:center">${esc(k)}</th>`).join('')}<th>JUNIOR até</th><th>Idade máxima</th></tr></thead><tbody>
   ${L.map(c=>`<tr><td>${esc(c.name)}</td>${opc.map(k=>`<td style="text-align:center"><input type="checkbox" data-ccls="${esc(c.id)}" data-ccat="${esc(k)}" ${(c.cats||[]).includes(k)?'checked':''} aria-label="${esc(c.name+' · '+k)}"></td>`).join('')}<td><input class="small" type="number" min="1" max="99" inputmode="numeric" style="width:5em" data-cjun="${esc(c.id)}" value="${junMax(c)}" aria-label="${esc(c.name)}: JUNIOR até aos"></td><td><input class="small" type="number" min="0" max="99" inputmode="numeric" style="width:7.5em" data-cmax="${esc(c.id)}" value="${idadeMax(c)||''}" placeholder="sem limite" aria-label="${esc(c.name)}: idade máxima"></td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="clsgravar">Gravar</button></div></div>`; }
function regCats(r){ const c=cls(r.cls); if(!c) return []; const out=[];
  if(r.gender==='F'&&c.cats.includes('FEM')) out.push('FEM');
  return entCats(r.cls,{cats:out,birth:r.birth},refYear()); }
function regFromValues(sub, kind){
  const v=sub.v||{}, pick=re=>{ const k=Object.keys(v).find(k=>re.test(k)); return k?v[k]:''; };
  const base={at:sub.at, kind, email:pick(/^email_/), phone:pick(/^phone_/), status:'pend'};
  if(kind==='ind'){ const g=pick(/^genero_/);
    const r=Object.assign(base,{sid:sub.id, name:String(pick(/^nome_atleta_/)).trim().toUpperCase(), birth:isoBirth(pick(/^data_nascimento_/)), gender:/^f/i.test(g)?'F':/^m/i.test(g)?'M':'',
      ld:String(pick(/^licenca_/)).trim(), sail:String(pick(/^n_vela_/)).trim(), clubTxt:pick(/^clube_/), cls:clsId(pick(/^classe_/)), clsTxt:pick(/^classe_/)});
    r.club=clubCode(r.clubTxt); r.cats=regCats(r); return [r]; }
  const club=pick(/^clube_/), resp=String(pick(/^responsavel_/)).trim();
  return String(pick(/^atletas_/)).split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map((l,i)=>{ const p=l.split(/\s*[;\t]\s*/);
    const r=Object.assign({},base,{sid:sub.id+'#'+i, resp, line:l, name:(p[0]||'').toUpperCase(), ld:p[1]||'', birth:isoBirth(p[2]||''), cls:clsId(p[3]||''), clsTxt:p[3]||'', sail:p[4]||'',
      gender:/^f/i.test(p[5]||'')?'F':/^m/i.test(p[5]||'')?'M':'', clubTxt:club, club:clubCode(club)});
    r.cats=regCats(r); return r; }); }
function regDup(r){ return r.cls && r.ld ? (S.entries[r.cls]||[]).find(e=>String(e.ld).trim()===String(r.ld).trim()) : null; }
function regProblems(r){ const p=[]; if(!r.name) p.push('sem nome'); if(!r.cls) p.push('classe por escolher'); if(!r.club) p.push('clube por escolher'); if(!r.sail) p.push('sem n.º de vela'); if(r.cls&&r.birth&&!idadeOk(cls(r.cls),r.birth)) p.push('idade acima do limite da classe'); return p; }
function payloadOf(res){ let p=res&&res.payload; if(typeof p==='string'){ try{ p=JSON.parse(p); }catch(e){} }
  if(p&&!Array.isArray(p)&&Array.isArray(p.result)) p=p.result; if(p&&!Array.isArray(p)&&typeof p.result==='string'){ try{ p=JSON.parse(p.result); }catch(e){} }
  if(!Array.isArray(p)&&res&&Array.isArray(res.content)){ for(const b of res.content){ if(b.type==='text'){ const m=b.text.match(/\[[\s\S]*\]/); if(m){ try{ p=JSON.parse(m[0]); break; }catch(e){} } } } }
  return Array.isArray(p)?p:null; }
async function wixFetch(){
  const w=S.wix||{}; if(!CAP.mcp){ V.msg=['err','A ligação ao Wix não está disponível nesta vista.']; render(); return; }
  V.busy='wix'; V.msg=['ok','A ler as inscrições no Wix…']; render();
  const ids=[w.indForm,w.teamForm].filter(Boolean);
  const code=`async () => {
  const ids = ${JSON.stringify(ids)};
  const out = [];
  let cursor = null;
  for (let p = 0; p < 20; p++) {
    const first = { query: { filter: { namespace: "wix.form_app.form", formId: { $in: ids } }, sort: [{ fieldName: "createdDate", order: "ASC" }], cursorPaging: { limit: 100 } } };
    const next = { query: { cursorPaging: { limit: 100, cursor: cursor } } };
    const r = await wix.request({ method: "POST", url: "https://www.wixapis.com/form-submission-service/v4/submissions/namespace/query", body: cursor ? next : first });
    for (const s of (r.data.submissions || [])) out.push({ id: s.id, formId: s.formId, at: s.createdDate, status: s.status, v: s.submissions });
    if (!r.data.metadata || !r.data.metadata.hasNext) break;
    cursor = r.data.metadata.cursors.next;
  }
  return out;
}`;
  try{
    const res=await CAP.mcp.callTool('Wix','ExecuteWixAPI',{siteId:w.siteId, reason:'Ler as inscrições do Campeonato do Algarve recebidas nos formulários Wix, para a lista de inscritos da página.', sourceDocUrls:WIXDOCS, hasMutations:false, code});
    const subs=payloadOf(res); if(!subs) throw {code:'parse', message:'Resposta do Wix inesperada'};
    const seen=new Set([...(S.wixSeen||[]), ...(S.regs||[]).map(r=>r.sid.split('#')[0])]);
    const fresh=subs.filter(x=>!seen.has(x.id));
    const add=[]; fresh.forEach(x=>add.push(...regFromValues(x, x.formId===w.teamForm?'team':'ind')));
    S.regs=(S.regs||[]).concat(add); S.wixSeen=[...seen, ...fresh.map(x=>x.id)]; w.fetchedAt=new Date().toISOString(); S.wix=w; V.busy=null;
    V.msg=['ok', fresh.length?`${add.length} atleta(s) novo(s) em ${fresh.length} inscrição(ões) do Wix.`:'Não há inscrições novas no Wix.'];
    await save(fresh.length?`Inscrições online: ${add.length} atleta(s) recebido(s)`:null);
  }catch(e){ V.busy=null; const c=e&&e.code;
    const txt = c==='server_not_connected'||c==='selection_required' ? 'O Wix não está ligado à sua conta Claude. Ligue-o em Definições → Conectores e volte a tentar.'
      : c==='needs_reauth' ? 'A ligação ao Wix expirou. Volte a ligar o Wix em Definições → Conectores.'
      : c==='not_in_manifest'||c==='approval_required'||c==='consent_required' ? 'É preciso autorizar esta página a usar o Wix. Carregue de novo no botão e escolha Permitir.'
      : c==='server_unavailable'||c==='upstream_error' ? 'O Wix não respondeu. Tente daqui a um minuto.'
      : c==='tool_error' ? 'O Wix recusou o pedido: '+String(e.message||'').slice(0,200)
      : 'Não foi possível ler o Wix ('+(c||'erro')+').';
    V.msg=['err',txt]; render(); } }
function readRegInputs(){ document.querySelectorAll('[data-reg]').forEach(i=>{ const r=(S.regs||[]).find(x=>x.sid===i.dataset.reg); if(!r||i.disabled) return;
  const f=i.dataset.f, val=i.value.trim(); if(f==='name') r.name=val.toUpperCase(); else r[f]=val; if(f==='cls'||f==='gender'||f==='birth') r.cats=regCats(r); }); }
function acceptReg(r){
  const d=regDup(r);
  if(d){ d.sail=r.sail||d.sail; if(isAdmin()) d.club=r.club||d.club; r.status='ok'; r.entry=d.id; r.note='já inscrito: dados atualizados'; return; }
  const e={id:r.cls+'-w'+uid(), sail:r.sail, name:r.name, ld:r.ld, club:r.club, cats:r.cats||[]}; if(r.antk){ e.ant=true; e.antk=r.antk; } if(birthYear(r.birth)) e.birth=birthYear(r.birth); if(r.gender) e.gender=r.gender;
  S.entries[r.cls].push(e); r.status='ok'; r.entry=e.id; }
function secOnline(){
  const w=S.wix||{}, list=regsVisible(), done=(S.regs||[]).filter(r=>r.status!=='pend'&&(isAdmin()||r.club===V.club)).slice(-30).reverse();
  const kindTxt=r=>r.kind==='team'?`Equipa · ${esc(r.resp||'')}`:'Individual';
  const gi=(S.gforms||{}).importedAt;
  const head = `<p class="note">${isAdmin()?'':'Atletas do seu clube. '}As inscrições feitas nos boletins online (Google Forms) entram sozinhas na lista de inscritos nos dias de prova (ao fim do dia) ou quando a ARVS pede a atualização. Aqui só ficam as que têm dados em falta: corrija e aceite.${gi?' Última importação: '+esc(new Date(gi).toLocaleString('pt-PT'))+'.':''}</p>`;
  const opt=(arr,cur,ph)=>`<option value="">${ph}</option>`+arr.map(([v,t])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`).join('');
  const rows=list.map(r=>{ const pr=regProblems(r), d=regDup(r);
    return `<tr><td>${esc(new Date(r.at).toLocaleDateString('pt-PT'))}<div class="mute">${kindTxt(r)}</div></td>
     <td class="stick"><input data-reg="${esc(r.sid)}" data-f="name" value="${esc(r.name)}" style="width:15em">${r.line?`<div class="mute" title="linha original">${esc(r.line)}</div>`:''}</td>
     <td><input class="sail" data-reg="${esc(r.sid)}" data-f="sail" value="${esc(r.sail)}"></td>
     <td><input class="small" data-reg="${esc(r.sid)}" data-f="ld" value="${esc(r.ld)}"></td>
     <td><input class="small" type="date" data-reg="${esc(r.sid)}" data-f="birth" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(r.birth||'')?r.birth:'')}" style="width:9.5em">${r.birth&&!/^\d{4}-\d{2}-\d{2}$/.test(r.birth)?`<div class="mute">${esc(r.birth)}</div>`:''}</td>
     <td><select data-reg="${esc(r.sid)}" data-f="gender">${opt([['F','F'],['M','M']],r.gender,'—')}</select></td>
     <td>${isAdmin()?`<select data-reg="${esc(r.sid)}" data-f="club">${opt(S.clubs.filter(k=>k.code!=='ARVS').map(k=>[k.code,k.code]),r.club,'— clube —')}</select>`:esc(r.club)}${r.club?'':`<div class="mute">${esc(r.clubTxt||'')}</div>`}</td>
     <td><select data-reg="${esc(r.sid)}" data-f="cls">${opt(clsCampeonato().map(c=>[c.id,c.name]),r.cls,'— classe —')}</select>${r.cls?'':`<div class="mute">${esc(r.clsTxt||'')}</div>`}</td>
     <td>${esc((r.cats||[]).join(' · '))}</td>
     <td>${pr.length?`<span class="badge b-prov">${esc(pr.join(', '))}</span>`:''}${r.conferir?'<span class="badge b-prov">confirmar: a data de nascimento não confere com a desta L.D.</span>':''}${d?`<span class="badge">já inscrito (vela ${esc(d.sail)})</span>`:''}<div class="mute">${esc(r.email||'')} ${esc(r.phone||'')}</div></td>
     <td><button class="sm pri" data-act="regok" data-id="${esc(r.sid)}">Aceitar</button><button class="sm ghost" data-act="regno" data-id="${esc(r.sid)}">Recusar</button></td></tr>`; }).join('');
  return `${head}${list.length?`<div class="scroll"><table><thead><tr><th>Recebida</th><th class="stick">Atleta</th><th>Vela</th><th>Lic. desp.</th><th>Nascimento</th><th>Género</th><th>Clube</th><th>Classe</th><th>Cat.</th><th>Notas</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button class="pri" data-act="regall">Aceitar todas as que estão completas</button></div>
    <p class="note">Ao aceitar, o atleta entra na lista de inscritos da classe (FEM pelo género; SUB11, SUB16, JUNIOR e MASTER pelo ano de nascimento, em cada etapa; só nas classes que as têm). Se a licença desportiva já estiver inscrita na classe, só atualiza a vela.</p>`
    :'<div class="empty">Sem inscrições por aceitar.</div>'}
   ${done.length?`<details style="margin-top:14px"><summary>Já tratadas (${done.length})</summary><ul class="log">${done.map(r=>`<li><b>${r.status==='ok'?'Aceite':'Recusada'}</b> · ${esc(r.name)} · ${esc(cls(r.cls)?.name||'')} · ${esc(r.club)}${r.note?' · '+esc(r.note):''}</li>`).join('')}</ul></details>`:''}`;
}

const DOCTYPES=['Regulamento','Anúncio de Regata','Calendário','Nomeação','Instruções de Regata','Aditamento','Comunicado','Resultados oficiais','Outro'];
const okUrl = u => /^https:\/\//.test(u||'');
function docItem(d){ return `<li class="doc${docLg(d).length?' docln':''}"><a href="${okUrl(d.url)?esc(d.url):'#'}" target="_blank" rel="noopener"><span class="dt">${esc(d.type||'Documento')}</span><b>${esc(d.title)}</b><span class="go">Abrir ↗</span></a>${docLgHtml(d)}</li>`; }
function viewDocumentos(){
  const docs=(S.docs||[]).filter(d=>okUrl(d.url));
  const groups=[{id:'',name:'Campeonato do Algarve '+S.season}].concat(S.stages.map(st=>({id:st.id,name:nomeEtapa(st),sub:st.dates})));
  const body=groups.map(g=>{ const ds=docs.filter(d=>(d.stage||'')===g.id); if(!ds.length) return '';
    ds.sort((a,b)=>DOCTYPES.indexOf(a.type)-DOCTYPES.indexOf(b.type));
    return `<div class="card docgroup"><h2>${esc(g.name)}</h2>${g.sub?`<p class="note">${esc(g.sub)}</p>`:''}<ul class="docs">${ds.map(docItem).join('')}</ul></div>`; }).join('');
  return `<section class="band"><div class="wrap"><h1>Documentos técnicos</h1><p class="note">Regulamento do campeonato, anúncios e instruções de regata de cada etapa, aditamentos e comunicados.</p>
   ${body||'<div class="empty">Os documentos técnicos da época vão ser publicados aqui.</div>'}</div></section>`;
}
function secDocs(){
  const docs=S.docs||[];
  const stOpt=sel=>`<option value="">Campeonato (geral)</option>`+S.stages.map(st=>`<option value="${st.id}" ${sel===st.id?'selected':''}>${esc(nomeEtapa(st))}</option>`).join('');
  return `<div class="card" style="margin-top:18px"><h2>Documentos técnicos</h2><p class="note">Cola o link de partilha do documento (por exemplo do OneDrive: botão direito → Partilhar → "Qualquer pessoa com a ligação pode ver" → Copiar ligação).</p>
   ${docs.length?`<div class="scroll"><table><thead><tr><th>Tipo</th><th>Título</th><th>Etapa</th><th>Link</th><th></th></tr></thead><tbody>${docs.map(d=>`<tr><td>${esc(d.type)}</td><td>${esc(d.title)}</td><td>${esc(d.stage?(stage(d.stage)||{}).name||'':'Geral')}</td><td>${okUrl(d.url)?`<a href="${esc(d.url)}" target="_blank" rel="noopener">abrir ↗</a>`:'—'}</td><td><button class="sm ghost" data-act="rmdoc" data-id="${esc(d.id)}">Apagar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">Ainda não há documentos.</p>'}
   <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><select id="dType">${DOCTYPES.map(t=>`<option>${t}</option>`).join('')}</select><input id="dTitle" placeholder="Título (ex.: Anúncio de Regata – Olhão)" style="min-width:16em"><select id="dStage">${stOpt('')}</select><input id="dUrl" placeholder="https://1drv.ms/..." style="min-width:16em"><button class="pri" data-act="adddoc">Adicionar documento</button></div></div>`;
}
function secAdmin(part){
  const pend=Object.entries(S.pending||{}), users=Object.entries(S.users||{});
  const nm=id=>CAP.names[id]||'Utilizador';
  const cAcessos=`<div class="card"><h2>Pedidos de acesso</h2>${pend.length?pend.map(([id,p])=>`<div class="row" style="margin:6px 0"><b>${esc(nm(id))}</b> → ${esc(clubName(p.club))} <button class="sm pri" data-act="approve" data-id="${id}">Aprovar</button><button class="sm ghost" data-act="reject" data-id="${id}">Recusar</button></div>`).join(''):'<p class="mute">Sem pedidos.</p>'}
   <h3>Utilizadores dos clubes</h3>${users.length?users.map(([id,u])=>`<div class="row" style="margin:6px 0">${esc(nm(id))} · ${esc(clubName(u.club))} <button class="sm ghost" data-act="rmuser" data-id="${id}">Retirar acesso</button></div>`).join(''):'<p class="mute">Ainda nenhum. Partilhe a página como Editor com cada clube; ao abrirem, pedem acesso aqui.</p>'}</div>`;
  const cRegras=`<div class="card"><h2>Regras de descarte</h2><label class="f">Etapa (lista Sailwave)<input id="rEt" value="${esc(S.rules.etapa.join(','))}"></label><label class="f" style="margin-top:8px">${MOD==='cru'?'Ranking (conta por prova)':'Ranking'}<input id="rRk" value="${esc(S.rules.ranking.join(','))}"></label></div>`;
  const cPdfs=`<div class="card" style="margin-top:18px"><h2>PDFs públicos</h2><p class="note">Os PDF das classificações ficam na pasta pública do Google Drive. Sempre que alguém com sessão grava alterações, os PDFs que mudaram são atualizados automaticamente (mantêm o mesmo link). Na página, qualquer pessoa pode também descarregar o PDF de cada classificação.</p>${CAP.gas?`<div class="row" style="margin-top:8px"><button data-act="pdfdrive">Atualizar PDFs no Drive agora</button><span class="note pdfst">${V.pdfStatus?' · '+esc(V.pdfStatus):''}</span></div>`:''}
   <label class="f" style="margin-top:8px">Link da pasta partilhada (Google Drive)<input id="pdfLink" value="${esc(S.pdfLink||'')}" placeholder="https://drive.google.com/drive/folders/..."></label>
   <div class="row" style="margin-top:8px"><button class="pri" data-act="savepdflink">Gravar link</button>${CAP.downloads?`<select id="pdfStage">${S.stages.filter(x=>S.races.some(r=>r.stage===x.id)).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select><label class="row" style="gap:6px"><input type="checkbox" id="pdfRank" checked> com ranking</label><button data-act="pdfzip">Descarregar .zip da etapa</button>`:''}</div></div>`;
  const cCal=`<div class="card" style="margin-top:18px"><h2>Calendário</h2><div class="scroll"><table><thead><tr><th>#</th><th>Etapa / prova</th><th>Código</th><th>Clube organizador</th><th>Datas</th><th>PAR</th><th>Nota pública</th><th></th></tr></thead><tbody>
   ${S.stages.map(s=>`<tr><td>${pontua(s)?nEtapa(s):'—'}</td><td><input data-stg="${s.id}" data-f="name" value="${esc(s.name)}" style="width:10em">${s.prova?`<div class="mute" style="font-size:.85em">Fora do ranking · ${esc(classesDe(s).map(c=>c.name).join(', ')||'sem classes')}</div>`:''}</td><td><input class="small" data-stg="${s.id}" data-f="code" value="${esc(s.code)}" style="width:4em"></td>
     <td><select data-stg="${s.id}" data-f="club"><option value="">a definir</option>${orgCodes().map(c=>`<option value="${c}" ${c===s.club?'selected':''}>${esc(c)}</option>`).join('')}</select><br><select data-stg="${s.id}" data-f="club2" aria-label="2.º clube organizador" style="margin-top:4px"><option value="">sem 2.º clube</option>${orgCodes().map(c=>`<option value="${c}" ${c===s.club2?'selected':''}>${esc(c)}</option>`).join('')}</select></td>
     <td><input data-stg="${s.id}" data-f="dates" value="${esc(s.dates)}" placeholder="ex.: 30 e 31 jan" style="width:10em"></td><td>${s.prova?'—':`<input type="checkbox" data-stg="${s.id}" data-f="par" ${s.par?'checked':''}>`}</td>
     <td><input data-stg="${s.id}" data-f="note" value="${esc(s.note||'')}" style="width:14em"></td>
     <td style="white-space:nowrap">${s.prova?`<button class="sm ghost" data-act="provacls" data-id="${s.id}">Classes</button> `:''}${temDados(s)?'':`<button class="sm ghost" data-act="delstage" data-id="${s.id}">Apagar</button>`}</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:12px"><button class="pri" data-act="saveadmin">Gravar calendário e regras</button></div></div>${cardNova()}`;
  if(part==='cal') return `<div class="grid2">${cRegras}</div>${cCal}`;
  if(part==='docs') return `${secDocs()}${cPdfs}`;
  return cAcessos;
}

/* ---------- nova etapa / prova (ARVS) ---------- */
const CLASSES_PROVA=['Optimist','420','29er','ILCA 7','Techno 293','iQFOiL','Hansa 303'];
/* Com regatas, documentos ou avisos, a etapa já não se pode apagar. */
const temDados = st => stageStarted(st)||(S.docs||[]).some(d=>d.stage===st.id)||(S.notices||[]).some(n=>n.stage===st.id)||(S.sinais||[]).some(x=>x.stage===st.id);
const novaVazia = () => ({name:'',code:'',club:'',club2:'',dates:'',rank:'sim',pos:'',classes:[],sel:'',lista:'epoca',outra:'',edit:''});
function cardNova(){ const N=V.nova||(V.nova=novaVazia()), ed=N.edit?stage(N.edit):null; if(N.edit&&!ed) V.nova=novaVazia();
  const prova=!!ed||N.rank==='nao', daEpoca=clsCampeonato().some(c=>c.id===N.sel);
  const inp=(f,lab,ph='')=>`<label class="f">${lab}<input data-nv="${f}" value="${esc(N[f])}" placeholder="${ph}"></label>`;
  const opt=(v,t,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`;
  const classes=`<h3 style="margin-top:14px">Classes da prova</h3>
    ${N.classes.length?`<ul class="log">${N.classes.map((k,i)=>`<li><b>${esc(k.name)}</b> · ${k.epoca?'inscritos da época':'lista de inscritos própria'} <button class="sm ghost" data-act="nvrm" data-i="${i}">Retirar</button></li>`).join('')}</ul>`:'<p class="mute">Ainda nenhuma. Acrescente uma a uma.</p>'}
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="f">Classe<select data-nv="sel">${opt('','— escolher —',N.sel)}<optgroup label="Do campeonato">${clsCampeonato().map(c=>opt(c.id,c.name,N.sel)).join('')}</optgroup><optgroup label="Outras (monotipia)">${CLASSES_PROVA.map(n=>opt('n:'+n,n,N.sel)).join('')}${opt('outra','Outra classe…',N.sel)}</optgroup></select></label>
    ${N.sel==='outra'?inp('outra','Nome da classe'):''}
    ${daEpoca?`<label class="f">Inscritos<select data-nv="lista">${opt('epoca','Os da época',N.lista)}${opt('nova','Lista nova',N.lista)}</select></label>`:''}
    <button data-act="nvadd">+ Acrescentar classe</button></div>`;
  if(ed) return `<div class="card" style="margin-top:18px"><h2>Classes · ${esc(ed.name)}</h2>${classes}<div class="row" style="margin-top:14px"><button class="pri" data-act="nvsave">Gravar classes</button><button class="ghost" data-act="nvcancel">Cancelar</button></div></div>`;
  return `<div class="card" style="margin-top:18px"><h2>Nova etapa ou prova</h2><div class="grid2">
    <label class="f">Pontua para o ranking da época?<select data-nv="rank">${opt('sim','Sim · etapa do campeonato',N.rank)}${opt('nao','Não · prova à parte',N.rank)}</select></label>
    ${inp('name','Nome',prova?'ex.: Regional de Escolas de Vela':'ex.: Alvor')}
    <label class="f">Clube organizador<select data-nv="club">${opt('','a definir',N.club)}${orgCodes().map(c=>opt(c,c,N.club)).join('')}</select></label>
    <label class="f">2.º clube organizador (opcional)<select data-nv="club2">${opt('','— nenhum —',N.club2)}${orgCodes().map(c=>opt(c,c,N.club2)).join('')}</select></label>
    ${inp('dates','Datas','ex.: 12 e 13 jun 2027')}
    ${inp('code','Código curto (nas colunas das regatas)','ex.: REV')}
    <label class="f">Posição no calendário<select data-nv="pos">${opt('','No fim',N.pos)}${S.stages.map(st=>opt(st.id,'Antes de '+st.name,N.pos)).join('')}</select></label></div>
    ${prova?(MOD==='cru'?'<p class="note" style="margin-top:10px">Classe ORC, com os barcos e os subgrupos do Campeonato.</p>':classes):'<p class="note" style="margin-top:10px">Usa as classes e os inscritos do campeonato.</p>'}
    <div class="row" style="margin-top:14px"><button class="pri" data-act="nvsave">Criar ${prova?'prova':'etapa'}</button></div></div>`; }
function readNova(){ const N=V.nova||(V.nova=novaVazia()); document.querySelectorAll('[data-nv]').forEach(i=>N[i.dataset.nv]=i.value); return N; }
function readCal(){ document.querySelectorAll('[data-stg]').forEach(i=>{ const s=stage(i.dataset.stg); if(s) s[i.dataset.f]=i.type==='checkbox'?i.checked:i.value.trim(); });
  const pl=v=>v.split(',').map(x=>parseInt(x,10)).filter(x=>!isNaN(x)), et=pl(($('#rEt')||{}).value||''), rk=pl(($('#rRk')||{}).value||''); if(et.length) S.rules.etapa=et; if(rk.length) S.rules.ranking=rk; }
function nvAcrescenta(N){ const ep=clsCampeonato().find(c=>c.id===N.sel);
  const name=ep?ep.name:N.sel==='outra'?N.outra.trim():N.sel.replace(/^n:/,'');
  if(!name) return 'Escolha a classe (ou escreva o nome).';
  if(N.classes.some(k=>k.name.toLowerCase()===name.toLowerCase())) return 'Essa classe já está na lista.';
  N.classes.push({name,epoca:!!ep&&N.lista==='epoca',base:ep?ep.id:'',id:''}); N.sel=''; N.outra=''; N.lista='epoca'; return ''; }
/* Passa as classes escolhidas para a prova; as de lista própria são criadas, as retiradas (sem regatas) desaparecem. */
function nvAplica(st,N){ const ids=N.classes.map(k=>{ if(k.epoca) return k.base; if(k.id) return k.id;
    const id='pc'+uid(), base=k.base&&cls(k.base); S.classes.push({id,name:k.name,cats:base?[...(base.cats||[])]:['FEM'],prova:st.id}); S.entries[id]=[]; return id; });
  S.classes.filter(c=>c.prova===st.id&&!ids.includes(c.id)).forEach(c=>{ S.classes.splice(S.classes.indexOf(c),1); delete S.entries[c.id]; });
  st.classes=ids; }
async function nvAccao(a,t){
  if(a==='provacls'){ readCal(); const st=stage(t.dataset.id); V.nova=Object.assign(novaVazia(),{edit:st.id,classes:classesDe(st).map(c=>({name:c.name,epoca:!c.prova,base:c.prova?'':c.id,id:c.prova?c.id:''}))}); V.msg=null; render(); return; }
  if(a==='delstage'){ const st=stage(t.dataset.id); if(!st||temDados(st)) return; readCal();
    const n=S.classes.filter(c=>c.prova===st.id).reduce((x,c)=>x+(S.entries[c.id]||[]).length,0);
    askConfirm(`Apagar «${st.name}» do calendário?${n?` A lista própria com ${n} inscrito(s) também é apagada.`:''}`, async()=>{
      nvAplica(st,{classes:[]}); S.stages.splice(S.stages.indexOf(st),1); delete (S.present||{})[st.id]; delete (S.out||{})[st.id];
      if(V.stage===st.id) V.stage=(S.stages[0]||{}).id; V.nova=novaVazia(); await save(`${st.name}: retirada do calendário`); }); return; }
  if(a==='nvcancel'){ V.nova=novaVazia(); V.msg=null; render(); return; }
  readCal(); const N=readNova(), erro=m=>{ V.msg=['err',m]; render(); };
  if(a==='nvrm'){ const k=N.classes[+t.dataset.i]; if(N.edit&&k&&S.races.some(r=>r.stage===N.edit&&r.cls===(k.epoca?k.base:k.id))) return erro('Essa classe já tem regatas nesta prova.'); N.classes.splice(+t.dataset.i,1); V.msg=null; render(); return; }
  if(a==='nvadd'){ const m=nvAcrescenta(N); if(m) return erro(m); V.msg=null; render(); return; }
  if(N.edit){ const st=stage(N.edit); if(!N.classes.length) return erro('A prova precisa de pelo menos uma classe.'); nvAplica(st,N); V.nova=novaVazia(); await save(`${st.name}: classes atualizadas`); return; }
  const name=N.name.trim(), prova=N.rank==='nao';
  if(!name) return erro('Escreva o nome da etapa ou prova.');
  if(S.stages.some(x=>x.name.toLowerCase()===name.toLowerCase())) return erro('Já existe uma etapa ou prova com esse nome.');
  if(MOD==='cru'&&prova) N.classes=[{name:'ORC',epoca:true,base:CLS_ORC,id:''}];
  if(prova&&!N.classes.length) return erro('Acrescente pelo menos uma classe (botão «+ Acrescentar classe»).');
  const st={id:(prova?'pv':'et')+uid(),name,code:(N.code.trim()||name.normalize('NFD').replace(/[^A-Za-z]/g,'').slice(0,3)).toUpperCase(),club:N.club,dates:N.dates.trim(),par:false,note:''};
  if(N.club2&&N.club2!==N.club) st.club2=N.club2;
  if(prova){ st.prova=true; nvAplica(st,N); }
  const i=S.stages.findIndex(x=>x.id===N.pos); S.stages.splice(i<0?S.stages.length:i,0,st); V.nova=novaVazia();
  await save(`${name}: ${prova?'prova':'etapa'} criada no calendário`); }
document.addEventListener('change', ev=>{ const t=ev.target; if(t&&t.dataset&&(t.dataset.nv==='sel'||t.dataset.nv==='rank')){ readCal(); readNova(); V.msg=null; render(); } });

/* ---------- Rankings, gestores e provas dos clubes (fase 1) ----------
   S.rankings = [{id,nome,gestores,desde,ate,contagem,de1,de2}]; st.rks = {idRanking:'ok'|'pend'|'nao'}.
   O Campeonato do Algarve e o PAR não estão nesta lista: continuam como sempre. As operações são validadas no servidor (função «rankings»). */
/* Na vela ligeira os clubes só criam provas: os rankings ficam na administração da ARVS.
   Passar a true para os clubes verem e gerirem os seus rankings (cruzeiros). */
const RK_CLUBES = MOD==='cru';
const rkLista = () => S.rankings||[];
const rkGere = r => isAdmin() || (V.role==='club' && (r.gestores||[]).includes(V.club));
const rkEtapas = r => S.stages.filter(st=>st.rks&&st.rks[r.id]==='ok');
/* Lista de descartes ao estilo Sailwave: «0,0,0,1» = com 4 ou mais regatas, 1 descarte. Devolve [] se vazia, null se inválida. */
const rkListaPar = txt => { const s=String(txt==null?'':txt).trim(); if(!s) return []; const p=s.split(/[\s,;]+/).filter(Boolean);
  if(p.length>100||p.some(x=>!/^\d{1,2}$/.test(x))) return null; const a=p.map(Number);
  for(let i=0;i<a.length;i++) if(a[i]>i||(i&&a[i]<a[i-1])) return null; return a; };
const rkListaTxt = r => Array.isArray(r.lista)&&r.lista.length?r.lista.join(','):(r.de1?Array.from({length:Math.max(r.de1,r.de2||0)},(_,i)=>(i+1>=r.de1?1:0)+(r.de2&&i+1>=r.de2?1:0)).join(','):'');
const rkDescartes = r => Array.isArray(r.lista)&&r.lista.length?r.lista:Array.from({length:100},(_,i)=>(r.de1&&i+1>=r.de1?1:0)+(r.de2&&i+1>=r.de2?1:0));
const rkChave = e => MOD==='cru' ? 'id:'+e.id : (ldN(e.ld) || 'n:'+norm(e.name)); /* cruzeiros: o barco */
/* Classificação de um ranking numa classe (junta as classes com o mesmo nome; o atleta é reconhecido pela L.D. ou, sem ela, pelo nome) */
function rkTabela(r, nome){
  const etapasR=rkEtapas(r), quem={}, partes=[];
  etapasR.forEach(st=>classesDe(st).filter(c=>c.name===nome).forEach(c=>{
    const rs=racesOf(c.id,st.id); if(!rs.length) return;
    const k=id=>{ const e=(S.entries[c.id]||[]).find(x=>x.id===id); if(!e) return null; const ch=rkChave(e); quem[ch]=e; return ch; };
    partes.push({st,c,rs:rs.map(x=>({stage:x.stage,status:x.status,results:(x.results||[]).map(y=>Object.assign({},y,{e:k(y.e)})).filter(y=>y.e)})),k}); }));
  if(!partes.length) return null;
  let races, cols, T;
  if(r.contagem==='prova'){ /* cada prova vale um resultado: o lugar na classificação da prova */
    races=partes.map(p=>{ const t=etapaTable(p.c.id,p.st.id), com=entriesWithResult(p.rs); let ant=null; /* só pontua quem tem pelo menos 1 resultado que não seja DNC */
      return {stage:p.st.id,results:(t?t.rows:[]).filter(row=>com.has(p.k(row.id))).map(row=>{ const tie=ant===row.rank; ant=row.rank; return {e:p.k(row.id),tie}; }).filter(y=>y.e)}; });
    cols=partes.map(p=>p.st.code||p.st.name);
    T=scoreSeries([...entriesWithResult(races)], races, rkDescartes(r)); }
  else {
    races=partes.flatMap(p=>p.rs); const n={};
    cols=races.map(x=>{ n[x.stage]=(n[x.stage]||0)+1; return (stage(x.stage).code||'')+String(n[x.stage]).padStart(2,'0'); });
    T=scoreSeries([...entriesWithResult(races)], races, rkDescartes(r), true); }
  return {cols, rows:T.rows.map(x=>({...x,e:quem[x.id]})), discards:T.discards};
}
const rkClasses = r => [...new Set(rkEtapas(r).flatMap(st=>classesDe(st).filter(c=>racesOf(c.id,st.id).length).map(c=>c.name)))];
function rkTabelaHtml(r){
  const L=rkClasses(r); if(!L.length) return '<p class="mute">Ainda sem resultados.</p>';
  V.rkCls=V.rkCls||{}; const nome=L.includes(V.rkCls[r.id])?V.rkCls[r.id]:L[0], T=rkTabela(r,nome);
  const tabs=`<div class="tabs" role="group" aria-label="Classe">${L.map(n=>`<button class="tab" data-act="rkcls" data-id="${esc(r.id)}" data-n="${esc(n)}" aria-pressed="${n===nome}">${esc(n)}</button>`).join('')}</div>`;
  return `${tabs}<p class="note">${T.cols.length} ${r.contagem==='prova'?'prova(s)':'regata(s)'} · ${T.rows.length} atletas · ${T.discards} descarte(s).</p>
   <div class="scroll"><table><thead><tr><th class="n">Pos.</th><th class="stick">Atleta</th><th>Vela</th><th>Clube</th>${T.cols.map(c=>`<th class="n">${esc(c)}</th>`).join('')}<th class="n">Total</th><th class="n">Líq.</th></tr></thead><tbody>
   ${T.rows.map(x=>`<tr><td class="n pos">${x.rank}</td><td class="stick big">${esc(x.e.name)}</td><td>${esc(x.e.sail)}</td><td>${esc(x.e.club)}</td>${x.pts.map((p,i)=>`<td class="r ${x.disc[i]?'d':''}">${x.disc[i]?'('+fmt(p)+')':fmt(p)}${x.codes[i]?`<span class="c">${esc(x.codes[i])}</span>`:''}</td>`).join('')}<td class="n">${fmt(x.total)}</td><td class="n big">${fmt(x.nett)}</td></tr>`).join('')}</tbody></table></div>`;
}
const rkPeriodo = r => r.desde||r.ate ? `${r.desde?'de '+r.desde.split('-').reverse().join('/'):''} ${r.ate?'até '+r.ate.split('-').reverse().join('/'):''}`.trim() : 'período por definir';
const rkRegrasTxt = r => `Apêndice A · conta por ${r.contagem==='prova'?'prova':'regata'} · ${Array.isArray(r.lista)&&r.lista.length?`descartes ${r.lista.join(',')} (por nº de ${r.contagem==='prova'?'provas':'regatas'})`:r.de1?`1 descarte a partir de ${r.de1}${r.de2?`, 2 a partir de ${r.de2}`:''}`:'sem descartes'}`;
const rkForm = r => { const g=(r&&r.gestores)||[], p=r?r.id:'novo';
  return `<div class="grid2"><label class="f">Nome<input id="rkn_${p}" value="${esc(r?r.nome:'')}" placeholder="ex.: Troféu da Baía"></label>
   <label class="f">De<input type="date" id="rkd_${p}" value="${esc(r?r.desde:'')}"></label><label class="f">Até<input type="date" id="rka_${p}" value="${esc(r?r.ate:'')}"></label></div>
   <p class="note" style="margin:8px 0 2px">Clube(s) gestor(es):</p><div class="row" style="gap:10px;flex-wrap:wrap">${orgCodes().filter(c=>c!=='ARVS').map(c=>`<label class="row" style="gap:4px"><input type="checkbox" data-rkg="${p}" value="${esc(c)}" ${g.includes(c)?'checked':''}> ${esc(c)}</label>`).join('')}</div>`; };
function rkCard(r){
  const gere=rkGere(r), pend=S.stages.filter(st=>st.rks&&st.rks[r.id]==='pend'), ok=rkEtapas(r);
  const linha=(st,extra)=>`<li><b>${esc(st.name)}</b> · ${esc(orgTxt(st)||'clube a definir')} · ${esc(st.dates||'datas a definir')} ${extra}</li>`;
  const btn=(st,sim,t)=>`<button class="sm ghost" data-act="rkdec" data-id="${esc(r.id)}" data-st="${esc(st.id)}" data-sim="${sim?1:''}">${t}</button>`;
  return `<div class="card" style="margin-top:14px"><h2>${esc(r.nome)}</h2>
   <p class="note">Gestor: ${esc((r.gestores||[]).map(clubName).join(' e ')||'ARVS')} · ${esc(rkPeriodo(r))} · ${esc(rkRegrasTxt(r))}</p>
   ${pend.length&&gere?`<h3>À espera da sua decisão</h3><ul class="log">${pend.map(st=>linha(st,btn(st,true,'Aceitar')+' '+btn(st,false,'Rejeitar'))).join('')}</ul><p class="note">Enquanto está pendente não conta.</p>`:pend.length?`<p class="note">À espera do gestor: ${esc(pend.map(s=>s.name).join(', '))}.</p>`:''}
   <h3>Etapas que contam</h3>${ok.length?`<ul class="log">${ok.map(st=>linha(st,gere?btn(st,false,'Retirar'):'')).join('')}</ul>`:'<p class="mute">Ainda nenhuma.</p>'}
   <h3>Classificação</h3>${rkTabelaHtml(r)}
   ${gere?`<h3 style="margin-top:14px">Regras (clube gestor)</h3><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
     <label class="f">Conta por<select id="rkc_${r.id}"><option value="regata" ${r.contagem!=='prova'?'selected':''}>Regata</option><option value="prova" ${r.contagem==='prova'?'selected':''}>Prova</option></select></label>
     <label class="f">Descartes (lista por nº de ${r.contagem==='prova'?'provas':'regatas'})<input id="rk1_${r.id}" value="${esc(rkListaTxt(r))}" placeholder="0,0,0,1" style="width:14em" title="Um número por regata ou prova: 0,0,0,1 = 1 descarte com 4 ou mais. O último valor repete-se. Vazio = sem descartes."></label>
     <button data-act="rkregras" data-id="${esc(r.id)}">Gravar regras</button></div>`:''}
   ${isAdmin()?`<details style="margin-top:14px"><summary>Alterar nome, período ou gestores (ARVS)</summary>${rkForm(r)}<div class="row" style="margin-top:10px"><button data-act="rkeditar" data-id="${esc(r.id)}">Gravar</button><button class="ghost" data-act="rkapagar" data-id="${esc(r.id)}">Apagar ranking</button></div></details>`:''}</div>`;
}
/* Cada etapa indica os seus rankings (ARVS: todas; clube: as que organiza) */
function rkEtapasCard(){
  const L=rkLista(), minhas=S.stages.filter(st=>isAdmin()||ehOrg(st,V.club));
  if(!L.length||!minhas.length) return '';
  const est={ok:'conta',pend:'à espera do gestor',nao:'rejeitada'};
  return `<div class="card" style="margin-top:14px"><h2>Rankings de cada etapa</h2><p class="note">Marque os rankings para os quais a etapa conta. Se não gere o ranking, fica um pedido para o clube gestor aceitar.</p>
   <div class="scroll"><table><thead><tr><th class="stick">Etapa / prova</th>${L.map(r=>`<th>${esc(r.nome)}</th>`).join('')}</tr></thead><tbody>
   ${minhas.map(st=>`<tr><td class="stick">${esc(st.name)}</td>${L.map(r=>{ const e=(st.rks||{})[r.id]; return `<td><label class="row" style="gap:4px"><input type="checkbox" data-rkinc="${esc(r.id)}" data-st="${esc(st.id)}" ${e==='ok'||e==='pend'?'checked':''}> <span class="mute">${est[e]||''}</span></label></td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}
/* Provas criadas pelo clube (nunca etapas do campeonato) */
function rkProvaCard(){
  if(isAdmin()) return '';
  const N=V.rkp||(V.rkp=novaVazia()), minhas=S.stages.filter(st=>st.prova&&ehOrg(st,V.club)); /* o 2.º clube altera; só o criador apaga */
  const soAlt=!!CAP.provas&&!N.edit; /* gestor só de algumas provas: altera as suas, não cria novas (o servidor também recusa) */
  if(soAlt&&!minhas.length) return '';
  const inp=(f,lab,ph='')=>`<label class="f">${lab}<input data-rkp="${f}" value="${esc(N[f]||'')}" placeholder="${ph}"></label>`;
  const opt=(v,t,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`;
  const daEpoca=clsCampeonato().some(c=>c.id===N.sel);
  return `<div class="card" style="margin-top:14px"><h2>${N.edit?'Alterar prova':soAlt?'As suas provas':'Nova prova do clube'}</h2>
   ${minhas.length?`<ul class="log">${minhas.map(st=>`<li><b>${esc(st.name)}</b> · ${esc(st.dates||'datas a definir')} · ${esc(orgTxt(st))} <button class="sm ghost" data-act="rkped" data-st="${esc(st.id)}">Alterar</button>${temDados(st)||st.criador!==V.club?'':` <button class="sm ghost" data-act="rkpdel" data-st="${esc(st.id)}">Apagar</button>`}</li>`).join('')}</ul>`:''}
   ${soAlt?'</div>':`<div class="grid2">${inp('name','Nome','ex.: Travessia da Baía')}${inp('dates','Datas','ex.: 25 e 26 set 2027')}${inp('code','Código curto','ex.: TRV')}
   ${N.edit&&stage(N.edit).criador!==V.club?'':`<label class="f">2.º clube organizador (opcional)<select data-rkp="club2">${opt('','— nenhum —',N.club2)}${orgCodes().filter(c=>c!==V.club&&c!=='ARVS').map(c=>opt(c,c,N.club2)).join('')}</select></label>`}</div>
   ${MOD==='cru'?'<p class="note" style="margin-top:10px">Classe ORC: os barcos inscritos e os subgrupos (Sportboat, Clássicos, CDL) são calculados como no Campeonato.</p>':`<h3>Classes</h3>${N.classes.length?`<ul class="log">${N.classes.map((k,i)=>`<li><b>${esc(k.name)}</b> · ${k.epoca?'inscritos da época':'lista de inscritos própria'} <button class="sm ghost" data-act="rkprm" data-i="${i}">Retirar</button></li>`).join('')}</ul>`:'<p class="mute">Ainda nenhuma. Acrescente uma a uma.</p>'}
   <div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="f">Classe<select data-rkp="sel">${opt('','— escolher —',N.sel)}<optgroup label="Do campeonato">${clsCampeonato().map(c=>opt(c.id,c.name,N.sel)).join('')}</optgroup><optgroup label="Outras (monotipia)">${CLASSES_PROVA.map(n=>opt('n:'+n,n,N.sel)).join('')}${opt('outra','Outra classe…',N.sel)}</optgroup></select></label>
   ${N.sel==='outra'?inp('outra','Nome da classe'):''}${daEpoca?`<label class="f">Inscritos<select data-rkp="lista">${opt('epoca','Os da época',N.lista)}${opt('nova','Lista nova',N.lista)}</select></label>`:''}
   <button data-act="rkpadd">+ Acrescentar classe</button></div>`}
   <div class="row" style="margin-top:14px"><button class="pri" data-act="rkpgravar">${N.edit?'Gravar prova':'Criar prova'}</button>${N.edit?'<button class="ghost" data-act="rkpcancel">Cancelar</button>':''}</div></div>`}`;
}
function secRankings(){
  const L=rkLista();
  if(!isAdmin()&&!RK_CLUBES) return rkProvaCard()+ofProvasCard();
  return `${isAdmin()?`<div class="card"><h2>Novo ranking</h2>${rkForm(null)}<div class="row" style="margin-top:12px"><button class="pri" data-act="rkcriar">Criar ranking</button></div></div>`:''}
   ${rkProvaCard()}${ofProvasCard()}${rkEtapasCard()}${L.length?L.map(rkCard).join(''):`<p class="mute" style="margin-top:14px">Ainda não há rankings. ${isAdmin()?'':'Peça à ARVS para criar o do seu troféu.'}</p>`}
   <p class="note" style="margin-top:14px">${MOD==='cru'?'O Campeonato do Algarve de Cruzeiros continua a ser gerido pela ARVS.':'O Campeonato do Algarve e o PAR Optimist continuam como até aqui.'}</p>`;
}
/* Oficiais das provas fora do campeonato: nomeia o clube organizador (nas etapas do campeonato só a ARVS, em «Utilizadores»).
   A lista de contas de oficial vem do servidor (só o nome; sem utilizador nem contactos). */
let OFPV=null, ofpLoading=false;
async function loadOfp(){ if(ofpLoading) return; ofpLoading=true; const tk=CAP.code;
  try{ const r=JSON.parse(await gasCall('oficiaisProva',tk)); if(tk===CAP.code) OFPV=r.ok?{contas:r.contas}:{err:r.code}; }
  catch(e){ if(tk===CAP.code) OFPV={err:String(e&&e.message||e)}; } finally{ ofpLoading=false; render(); } }
function ofProvasCard(){
  if(isAdmin()||!CAP.gas||!CAP.code) return '';
  const provas=S.stages.filter(st=>st.prova&&ehOrg(st,V.club)); if(!provas.length) return '';
  const card=c=>`<div class="card" style="margin-top:14px"><h2>Oficiais das provas</h2>${c}</div>`;
  if(OFPV===null){ loadOfp(); return card('<p class="mute">A carregar…</p>'); }
  if(OFPV.err) return card(`<div class="msg err">${esc(RK_ERR[OFPV.err]||'Não foi possível ler os oficiais ('+OFPV.err+').')}</div><button class="ghost sm" data-act="rkofreload">Tentar outra vez</button>`);
  const ordem=Object.keys(CARGOS);
  return card(`<p class="note">Nas provas fora do campeonato é o clube organizador que nomeia os oficiais. Só aparecem as contas de oficial já validadas pela ARVS. O nomeado vê a prova da próxima vez que entrar.</p>
   ${!OFPV.contas.length?'<p class="mute">Ainda não há contas de oficial.</p>':''}${provas.map(st=>{
    const nom=OFPV.contas.filter(c=>c.noms[st.id]).sort((a,b)=>ordem.indexOf(a.noms[st.id])-ordem.indexOf(b.noms[st.id]));
    return `<h3>${esc(st.name)} <span class="mute">· ${esc(st.dates||'datas a definir')}</span></h3>
     ${nom.length?`<ul class="log">${nom.map(c=>`<li><b>${esc(c.nome)}</b> · ${esc(CARGOS[c.noms[st.id]]||c.noms[st.id])} <button class="sm ghost" data-act="rkofrm" data-st="${esc(st.id)}" data-id="${esc(c.id)}">Retirar</button></li>`).join('')}</ul>`:'<p class="mute">Ainda sem oficiais nomeados.</p>'}
     ${OFPV.contas.length?`<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="f">Oficial<select id="ofp_u_${esc(st.id)}"><option value="">— escolher —</option>${OFPV.contas.map(c=>`<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select></label>
     <label class="f">Cargo<select id="ofp_c_${esc(st.id)}"><option value="">— escolher —</option>${ordem.map(k=>`<option value="${k}">${esc(CARGOS[k])}</option>`).join('')}</select></label>
     <button data-act="rkofadd" data-st="${esc(st.id)}">Nomear</button></div>`:''}`; }).join('')}`);
}
async function ofNomear(stId,id,cargo){
  V.msg=['warn','A gravar…']; render();
  try{ const r=JSON.parse(await gasCall('nomearOficial',CAP.code,{stage:stId,id,cargo}));
    if(!r.ok) V.msg=['err',RK_ERR[r.code]||'Não foi possível gravar ('+r.code+').'];
    else { OFPV={contas:r.contas}; V.msg=['ok',cargo?'Oficial nomeado.':'Nomeação retirada.']; }
  }catch(e){ V.msg=['err','Não foi possível gravar: '+String(e&&e.message||e)]; }
  render();
}
const RK_ERR={conta:'Essa conta de oficial já não existe. Recarregue a página.',cargo:'Escolha o oficial e o cargo.',denied:'Não tem permissão para esta alteração (ou a sessão expirou).',busy:'O servidor está ocupado. Tente outra vez.',nome:'Escreva o nome.',repetido:'Já existe um com esse nome.',
  descartes:'Lista de descartes inválida: números separados por vírgulas, sem diminuir e sem passar o nº de regatas anterior (ex.: 0,0,0,1).',classes:'Acrescente pelo menos uma classe (botão «+ Acrescentar classe»).',regatas:'Já há regatas ou documentos: não é possível.',fn:'O servidor ainda não foi atualizado (falta «Implementar» a versão nova).'};
async function rkEnviar(d,ok){
  /* Cruzeiros: o servidor marca o que se cria com mod:'cru'; as provas usam sempre a classe ORC (barcos e subgrupos do campeonato). */
  if(MOD==='cru'){ d=Object.assign({},d,{mod:'cru'}); if(d.op==='prova') d.classes=[{name:'ORC',epoca:true,base:CLS_ORC}]; }
  if(!CAP.gas||!CAP.code){ V.msg=['err','Só disponível com sessão iniciada na página.']; render(); return false; }
  V.msg=['warn','A gravar…']; render();
  try{ const r=JSON.parse(await gasCall('rankings',CAP.code,d));
    if(!r.ok){ V.msg=['err',RK_ERR[r.code]||'Não foi possível gravar ('+r.code+').']; render(); return false; }
    await recarregarEstado(); V.msg=['ok',ok||'Gravado.']; render(); return true;
  }catch(e){ V.msg=['err','Não foi possível gravar: '+String(e&&e.message||e)]; render(); return false; }
}
const rkVal = id => (($('#'+CSS.escape(id))||{}).value||'').trim();
function rkProvaLer(){ const N=V.rkp||(V.rkp=novaVazia()); document.querySelectorAll('[data-rkp]').forEach(i=>N[i.dataset.rkp]=i.value); return N; }
async function rkAccao(a,t){
  const id=t.dataset.id;
  if(a==='rkcls'){ V.rkCls=V.rkCls||{}; V.rkCls[id]=t.dataset.n; render(); return; }
  if(a==='rkcriar'||a==='rkeditar'){ const p=a==='rkcriar'?'novo':id;
    await rkEnviar({op:a==='rkcriar'?'criar':'editar',id,nome:rkVal('rkn_'+p),desde:rkVal('rkd_'+p),ate:rkVal('rka_'+p),gestores:[...document.querySelectorAll('[data-rkg="'+p+'"]:checked')].map(x=>x.value)}); return; }
  if(a==='rkapagar'){ const r=rkLista().find(x=>x.id===id); if(!r) return; askConfirm(`Apagar o ranking «${r.nome}»? As etapas e os resultados ficam.`,()=>rkEnviar({op:'apagar',id},'Ranking apagado.')); return; }
  if(a==='rkregras'){ const L=rkListaPar(rkVal('rk1_'+id)); if(L===null){ V.msg=['err',RK_ERR.descartes]; render(); return; }
    const d1=L.findIndex(x=>x>=1)+1, d2=L.findIndex(x=>x>=2)+1; /* de1/de2 seguem juntos para um servidor ainda sem a lista (só 2 descartes) */
    await rkEnviar({op:'regras',id,contagem:rkVal('rkc_'+id),lista:L.join(','),de1:d1>0?d1:0,de2:d2>0?d2:0},'Regras gravadas.'); return; }
  if(a==='rkdec'){ await rkEnviar({op:'decidir',id,stage:t.dataset.st,sim:!!t.dataset.sim}); return; }
  if(a==='rkofreload'){ OFPV=null; render(); return; }
  if(a==='rkofadd'){ const u=rkVal('ofp_u_'+t.dataset.st), c=rkVal('ofp_c_'+t.dataset.st); if(!u||!c){ V.msg=['err',RK_ERR.cargo]; render(); return; } await ofNomear(t.dataset.st,u,c); return; }
  if(a==='rkofrm'){ await ofNomear(t.dataset.st,t.dataset.id,''); return; }
  if(a==='rkpcancel'){ V.rkp=novaVazia(); V.msg=null; render(); return; }
  if(a==='rkped'){ const st=stage(t.dataset.st); V.rkp=Object.assign(novaVazia(),{edit:st.id,name:st.name,dates:st.dates||'',code:st.code||'',club2:st.club2||'',classes:classesDe(st).map(c=>({name:c.name,epoca:!c.prova,base:c.prova?'':c.id,id:c.prova?c.id:''}))}); V.msg=null; render(); return; }
  if(a==='rkpdel'){ const st=stage(t.dataset.st); askConfirm(`Apagar a prova «${st.name}»? A lista própria de inscritos também é apagada.`,()=>rkEnviar({op:'apagarProva',stage:st.id},'Prova apagada.')); return; }
  const N=rkProvaLer();
  if(a==='rkprm'){ N.classes.splice(+t.dataset.i,1); V.msg=null; render(); return; }
  if(a==='rkpadd'){ const m=nvAcrescenta(N); V.msg=m?['err',m]:null; render(); return; }
  if(a==='rkpgravar'){ if(await rkEnviar({op:'prova',stage:N.edit,name:N.name,dates:N.dates,code:N.code,club2:N.club2,classes:N.classes},N.edit?'Prova gravada.':'Prova criada.')){ V.rkp=novaVazia(); render(); } }
}
document.addEventListener('change', ev=>{ const t=ev.target; if(!t||!t.dataset) return;
  if(t.dataset.rkp==='sel'){ rkProvaLer(); V.msg=null; render(); return; }
  if(t.dataset.rkinc) rkEnviar({op:'incluir',id:t.dataset.rkinc,stage:t.dataset.st,on:t.checked}); });

/* ---------- rascunho (sobrevive ao recarregamento) ---------- */
function stash(obj){ try{ sessionStorage.setItem(SK('ca_draft'), JSON.stringify(obj)); }catch(e){} }
function readDraft(){ try{ return JSON.parse(sessionStorage.getItem(SK('ca_draft'))||'null'); }catch(e){ return null; } }
function clearDraft(){ try{ sessionStorage.removeItem(SK('ca_draft')); }catch(e){} }
/* Trabalho por gravar ao terminar a sessão.
   - Regata a meio (rascunho): pode ficar guardada neste dispositivo, só para o mesmo utilizador; volta quando ele entrar outra vez.
   - Alterações em tabelas (inscritos, presenças, utilizadores…): avisa para gravar antes de sair. */
let DIRTY=false, LEAVING=false;
document.addEventListener('input', ev=>{ if(ev.target&&ev.target.id==='usrq'){ V.usrQ=ev.target.value; usrFiltra(); } });
document.addEventListener('change', ev=>{ if(ev.target&&ev.target.id==='usrclube'){ readUsers(); V.usrClube=ev.target.value; render(); } });
document.addEventListener('input', ev=>{ const t=ev.target; if(CAP.code&&t.closest&&t.closest('#root')&&(t.dataset.ent||t.dataset.pres||t.dataset.reg||t.dataset.usr||t.dataset.atl||t.dataset.atlin)) DIRTY=true; });
window.addEventListener('beforeunload', ev=>{ if(!LEAVING&&CAP.code&&(DIRTY||V.editor?.lines?.length)){ ev.preventDefault(); ev.returnValue=''; } });
function draftPendente(){ const d=readDraft(); if(!d||!d.race) return null; const r=S.races.find(x=>x.id===d.race.id); return r&&r.at===d.race.at?null:d; }
const rascKey = () => CAP.user?SK('ca_rasc_'+CAP.user):'';
function guardarRascunho(){ const d=draftPendente(), k=rascKey(); if(!d||!k) return; try{ d.savedAt=nowTxt(); localStorage.setItem(k,JSON.stringify(d)); }catch(e){} }
function trazerRascunho(){ const k=rascKey(); if(!k) return; try{ const t=localStorage.getItem(k); if(t){ sessionStorage.setItem(SK('ca_draft'),t); localStorage.removeItem(k); } }catch(e){} }
async function terminarSessao(){ try{ await rascFlushAll(); }catch(e){} const tk=CAP.code; if(tk){ try{ await Promise.race([gasCall('sair',tk), new Promise(r=>setTimeout(r,2500))]); }catch(e){} }
  NASC.m=null; CAP.code=''; CAP.me=null; CAP.user=''; V.role='public'; LEAVING=true;
  sesApagar(); try{ [SK('ca_draft'),SK('ca_view')].forEach(k=>sessionStorage.removeItem(k)); }catch(e){}
  history.replaceState(null,'',location.pathname+'#inicio'); location.reload(); }
function avisoSair(){ const d=draftPendente(); if(V.editor) stash({race:editorToRace(V.editor,true)}); const dd=draftPendente();
  const txt=dd?`Há uma regata por gravar (${esc(cls(dd.race.cls)?.name||'')} R${esc(dd.race.n)}). Pode guardá-la como rascunho neste dispositivo: volta a aparecer quando ${esc(CAP.me||'este utilizador')} entrar outra vez. Mais ninguém a vê.`
    :'Tem alterações nesta página que ainda não foram gravadas. Volte e carregue em «Gravar», ou saia sem gravar.';
  const b=dd?'<button class="pri" data-act="sairrasc">Sair e guardar rascunho</button><button data-act="sairmesmo">Sair sem guardar</button>':'<button data-act="sairmesmo">Sair sem gravar</button>';
  const el=document.createElement('div'); el.className='dlg'; el.id='dlg';
  el.innerHTML=`<div class="card" role="dialog" aria-modal="true"><p>${txt}</p><div class="row">${b}<button class="${dd?'':'pri'}" data-act="dlgno">Voltar</button></div></div>`; document.body.append(el); }
function draftBanner(){ if(V.editor) return ''; const d=readDraft(); if(!d||!d.race) return '';
  const r=S.races.find(x=>x.id===d.race.id); if(r&&r.at===d.race.at){ clearDraft(); return ''; }
  return `<div class="msg warn">Há uma regata que não ficou gravada (${esc(cls(d.race.cls)?.name)} R${d.race.n}). <button class="sm" data-act="restore">Recuperar</button> <button class="sm ghost" data-act="dropdraft">Descartar</button></div>`; }

/* ---------- publicação ---------- */
const HEAD = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Campeonato do Algarve</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Semi+Condensed:wght@500;600;700&display=swap" rel="stylesheet">';
function buildDoc(st){
  const css=document.getElementById('css').textContent, app=document.getElementById('app').textContent;
  const json=JSON.stringify(st).replace(/</g,'\\u003c');
  return '<!DOCTYPE html>\n<html lang="pt">\n<head>'+HEAD+'<style id="css">'+css+'</style></head>\n<body><div id="root"></div>\n<script type="application/json" id="state">'+json+'<\/script>\n<script id="app">'+app+'<\/script>\n</body></html>';
}
/* Pedidos ao servidor: um de cada vez (dois pedidos em simultâneo podem ficar pendurados para sempre)
   e cada um com limite de tempo, para um pedido preso não bloquear os seguintes. */
let GAS_FILA=Promise.resolve();
function gasCallT(ms,fn,...args){
  const run=()=>{ const ac=new AbortController(), lim=setTimeout(()=>ac.abort(),ms);
    return fetch(GAS.api,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn,args}),signal:ac.signal})
      .then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.text(); })
      .catch(e=>{ throw e&&e.name==='AbortError'?Object.assign(new Error('tempo'),{code:'tempo'}):e; })
      .finally(()=>clearTimeout(lim)); };
  const p=GAS_FILA.then(run,run); GAS_FILA=p.catch(()=>{}); return p; }
const GAS_LEITURAS=['oficiaisProva','atletasContactos','irLer','irImgLer','adrLer','listarChegadas','minhaConta','listarAtletas','pedidosJuri','nascimentos','quadroJuri','pdfsAssinaturas','listarUtilizadores','docsEtapa'];
/* Sessão expirada (a cache do servidor esquece-a, ou foi publicada nova versão): uma resposta «denied» com sessão aberta é confirmada no servidor e, se a sessão já não existe, termina-se e pede-se novo login */
let SESS_CHK=false;
function gasCall(fn,...args){ const p=gasCall0(fn,...args);
  if(!window.GAS||!GAS.api||['sair','sessaoValida'].includes(fn)) return p;
  return p.then(t=>{ if(typeof t==='string'&&CAP.code&&!SESS_CHK&&t.indexOf('"denied"')>=0&&t.length<200){ SESS_CHK=true; const tk=CAP.code;
      gasCallT(15000,'sessaoValida',tk).then(x=>{ const r=JSON.parse(x); if(r.ok&&r.valida===false&&CAP.code===tk){ sesApagar(); try{ [SK('ca_draft'),SK('ca_view')].forEach(k=>sessionStorage.removeItem(k)); }catch(e){} CAP.code=''; CAP.me=null; CAP.user=''; V.role='public'; alert('A sua sessão expirou. Entre outra vez.'); LEAVING=true; history.replaceState(null,'',location.pathname+'#inicio'); location.reload(); } }).catch(()=>{}).finally(()=>{ SESS_CHK=false; }); }
    return t; }); }
function gasCall0(fn,...args){
  if(window.GAS&&GAS.api){
    const leitura=GAS_LEITURAS.includes(fn)||(fn==='rascunho'&&args.length<3);
    if(!leitura) return gasCallT(fn==='lerFoto'?75000:fn==='guardarEstado'&&MOD==='cru'?150000:fn==='ratOrc'?200000:60000,fn,...args);
    // leituras: 15 s de limite e até 3 tentativas
    const tentar=n=>gasCallT(15000,fn,...args).catch(e=>{ if(e&&e.code==='tempo'&&n<2) return tentar(n+1); throw e; });
    return tentar(0); }
  return new Promise((res,rej)=>{ google.script.run.withSuccessHandler(res).withFailureHandler(rej)[fn](...args); }); }
/* Junção a 3 vias (base = último estado do servidor que esta página conhecia; local = o que esta página tem;
   remoto = o que o servidor tem agora). Junta as alterações de pessoas diferentes; se as duas mexeram
   exatamente na mesma coisa, fica a desta página (a mais recente). */
const mgObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v), mgEq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const mgKey=x=>mgObj(x)?(x.id??x.sid??x.code??(x.at!=null&&x.txt!=null?x.at+'|'+x.txt:undefined)):undefined;
function merge3(b,l,r){
  if(mgEq(l,b)) return r; if(mgEq(r,b)||mgEq(l,r)) return l;
  if(mgObj(l)&&mgObj(r)){ const o={}, bb=mgObj(b)?b:{};
    new Set([...Object.keys(bb),...Object.keys(l),...Object.keys(r)]).forEach(k=>{
      const inB=k in bb, inL=k in l, inR=k in r;
      if(inB&&!inL){ if(inR&&!mgEq(r[k],bb[k])) o[k]=r[k]; return; }   // apagado aqui; se o outro mudou, fica o dele
      if(inB&&!inR){ if(inL&&!mgEq(l[k],bb[k])) o[k]=l[k]; return; }   // apagado no servidor; se eu mudei, fica o meu
      o[k]=!inL?r[k]:!inR?l[k]:merge3(bb[k],l[k],r[k]); });
    return o; }
  const arrs=[b,l,r].every(x=>x==null||Array.isArray(x)), todos=[...(b||[]),...(l||[]),...(r||[])];
  if(arrs&&todos.length&&todos.every(x=>mgKey(x)!==undefined)){   // listas com id (regatas, inscritos, avisos, registo…)
    const M=a=>new Map((a||[]).map(x=>[String(mgKey(x)),x])), B=M(b), L=M(l), R=M(r), out=[], vistos=new Set();
    const um=id=>{ const bx=B.get(id), lx=L.get(id), rx=R.get(id);
      if(bx&&!lx) return rx&&!mgEq(rx,bx)?rx:null; if(bx&&!rx) return lx&&!mgEq(lx,bx)?lx:null;
      return lx&&rx?merge3(bx,lx,rx):(lx||rx); };
    [...(r||[]),...(l||[])].forEach(x=>{ const id=String(mgKey(x)); if(vistos.has(id)) return; vistos.add(id); const v=um(id); if(v) out.push(v); });
    return out; }
  if(arrs&&todos.every(x=>x===null||typeof x!=='object')){   // listas simples: acrescentos e remoções de cada lado
    const S_=a=>new Set((a||[]).map(String)), bs=S_(b), ls=S_(l), rem=new Set([...bs].filter(x=>!ls.has(x)));
    const out=(r||[]).filter(x=>!rem.has(String(x))); (l||[]).forEach(x=>{ if(!bs.has(String(x))&&!out.some(y=>String(y)===String(x))) out.push(x); }); return out; }
  return l; }
const semPrivados=function(k,v){ return k==='_nasc'||k==='nasc'||((k==='history'||k==='cartazes'||k==='fotos')&&this===S)?undefined:v; };
/* Cruzeiros: junta à mensagem «Gravado» quantos avisos de inscrição seguiram por e-mail e que barcos ficaram sem aviso */
function avisosMsg(a,sem){ if(sem&&!(a&&a.sem)&&V.msg){ V.msg=['warn',V.msg[1]+' Atenção: o servidor ainda não tem a opção de gravar sem avisar (falta fazer «Implementar»); os e-mails podem ter seguido.']; }
  if(!a||!V.msg) return; let t=V.msg[1];
  if(a.sem) t+=' Não foram enviados avisos por e-mail.';
  if(a.env) t+=` Avisos por e-mail enviados: ${a.env}.`;
  if(a.nf){ const f=a.falta||[]; t+=` ${a.nf===1?'1 pessoa ficou':a.nf+' pessoas ficaram'} sem aviso (limite diário de e-mails ou erro no envio). Barcos: ${f.slice(0,15).join(', ')}${f.length>15?` e mais ${f.length-15}`:''}.`; }
  else if(a.erro) t+=' Não foi possível enviar os avisos por e-mail aos barcos.';
  V.msg=[a.nf||a.erro?'warn':V.msg[0],t]; }
/* Barcos inscritos ou retirados de etapas que ainda não estão gravados (são esses que dão e-mails) */
function inscMud(){ const r={ins:new Set(),ret:new Set()}; if(MOD!=='cru') return r;
  let B={}; try{ B=JSON.parse(BASE_TXT||'{}').present||{}; }catch(e){}
  const ha=new Set((S.entries[CLS_ORC]||[]).map(e=>e.id));
  S.stages.filter(st=>st.mod==='cru').forEach(st=>{ const a=B[st.id]||{}, d=(S.present||{})[st.id]||{};
    ha.forEach(id=>{ if(d[id]&&!a[id]) r.ins.add(id); else if(a[id]&&!d[id]) r.ret.add(id); }); });
  return r; }
/* Antes de gravar inscrições: 'sim' (grava e avisa), 'sem' (grava sem e-mails) ou 'nao' (cancela) */
function perguntaAvisos(){ const m=inscMud(), nb=n=>n===1?'1 barco':n+' barcos'; if(!m.ins.size&&!m.ret.size) return Promise.resolve('sim');
  const todos=[...new Set([...m.ins,...m.ret])], D=isAdmin()&&DN.m&&!DN.m.err?DN.m:null; /* a ARVS sabe que barcos têm conta */
  const conta=D?todos.filter(id=>D[id]).length:null; if(conta===0) return Promise.resolve('sim');
  const oq=[m.ins.size?`inscrever ${nb(m.ins.size)}`:'',m.ret.size?`retirar ${nb(m.ret.size)}`:''].filter(Boolean).join(' e ');
  const quem=conta===null?'Os donos com conta na página e os tripulantes com e-mail recebem um aviso.':`${conta===1?'1 tem':conta+' têm'} conta na página: o dono e os tripulantes com e-mail recebem um aviso.`;
  return new Promise(ok=>{ closeDlg(); const d=document.createElement('div'); d.className='dlg'; d.id='dlg';
    d.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="Avisos por e-mail"><h3>Avisar por e-mail?</h3><p>${esc(`Vai ${oq}. ${quem}`)}</p><div class="row" style="flex-wrap:wrap"><button class="pri" data-av="sim">Gravar e avisar</button><button data-av="sem">Gravar sem avisar</button><button class="ghost" data-av="nao">Cancelar</button></div></div>`;
    d.addEventListener('click',ev=>{ const b=ev.target.closest('[data-av]'); if(!b) return; ev.stopPropagation(); d.remove(); ok(b.dataset.av); });
    document.body.append(d); d.querySelector('[data-av="sim"]').focus(); }); }
/* Uma gravação de cada vez: a seguinte espera pela anterior. SAV = gravações em curso; SAVN = quantas já começaram. */
let FILA=Promise.resolve(), SAV=0, SAVN=0;
/* Outra conta já gravou uma regata com o mesmo número (a página ainda não o sabia): a nova passa ao número seguinte e avisa */
let AVISO_R='';
function numLivres(L,outras){ const O=outras||[]; (L||[]).forEach(r=>{ if(O.some(x=>x.id===r.id)) return; const n0=r.n, mm=x=>x.id!==r.id&&x.cls===r.cls&&x.stage===r.stage;
  if(!O.some(x=>mm(x)&&x.n===r.n)) return; r.n=Math.max(...O.filter(mm).map(x=>+x.n||0),...L.filter(mm).map(x=>+x.n||0))+1;
  AVISO_R=`Já havia uma R${n0} de ${cls(r.cls).name} gravada por outra conta: esta ficou como R${r.n}. Se for a mesma regata, apague uma das duas.`; }); return L; }
function saveGas(...a){ const p=FILA.then(()=>saveGas1(...a)); FILA=p.catch(()=>{}); return p; }
const meuEstado=()=>{ const m=juntarMod(JSON.parse(JSON.stringify(S))); delete m.history; return m; };
async function saveGas1(semMail){
  { let fi=[]; try{ fi=idadeNovas(JSON.parse(BASE_TXT||'{}'),S); }catch(e){} if(fi.length){ V.msg=['err',idadeMsg(fi)]; render(); return false; } }
  V.msg=['warn','A gravar…']; render();
  try{
    for(let tent=0; tent<4; tent++){
      const envio=()=>JSON.stringify(juntarMod(JSON.parse(JSON.stringify(S,semPrivados)))), txt=envio(), pn=nascPend().map(e=>({id:e.id,k:nascKey(e),d:e._nasc}));
      const r=JSON.parse(await gasCall('guardarEstado', txt, S.rev||0, CAP.code||'', MOD, semMail?1:0));
      if(r.ok){ readEntryInputs(); /* o que mudou enquanto se gravava continua por gravar */ if(envio()===txt){ DIRTY=false; PEND={}; ANTES={}; } nascPend().forEach(e=>{ if(pn.some(x=>x.id===e.id&&x.d===e._nasc)) delete e._nasc; }); S.rev=r.rev; BASE_TXT=JSON.stringify(Object.assign(JSON.parse(txt),{rev:r.rev})); V.msg=['ok','Gravado. Já está visível na página pública.']; if(r.otw){ await recarregarEstado(true); V.msg=r.fechada?['err','Não gravado: '+TRANCADA.charAt(0).toLowerCase()+TRANCADA.slice(1)+' A página voltou a mostrar o que está em vigor.']:r.cp?['warn','Gravado. Os resultados decididos pela Comissão de Protestos ficaram como estavam: só a ARVS os pode mudar.']:['ok','Gravado. As penalizações na água foram aplicadas a esta classificação.']; } if(AVISO_R){ V.msg=['warn',V.msg[1]+' '+AVISO_R]; AVISO_R=''; } avisosMsg(r.avisos,semMail); render(); agendarPdfs(); if(pn.length) await saveNasc(pn.map(({k,d})=>({k,d}))); return true; }
      if(r.code==='busy'){ await new Promise(ok=>setTimeout(ok,1500+tent*1500)); continue; }
      if(r.code==='idade'){ V.msg=['err',idadeMsg(r.nomes||[])]; render(); return false; }
      if(r.code!=='conflict'){ V.msg=['err', r.code==='denied'?'A sessão expirou ou não tem permissão. Saia e entre outra vez.':r.code==='modal'?'Esta conta só pode alterar a outra modalidade: nada foi gravado.':'Não foi possível gravar ('+r.code+').']; render(); return false; }
      // Outra pessoa gravou entretanto: vai buscar o estado atual, junta as duas alterações e grava outra vez.
      V.msg=['warn','Outra pessoa gravou ao mesmo tempo. A juntar as alterações…']; render();
      const remoto=JSON.parse(await pedirAPI('publico',true)); delete remoto.history;
      if((MOD==='cru'?(remoto.seasonCru||remoto.season):remoto.season)!==S.season){ V.msg=['err','A época mudou entretanto: as alterações não foram gravadas. Atualize a página.']; render(); return false; }
      readEntryInputs(); const junto=merge3(JSON.parse(BASE_TXT||'{}'), meuEstado(), remoto); numLivres(junto.races,remoto.races); ['cartazes','fotos'].forEach(k=>{ if(remoto[k]) junto[k]=remoto[k]; else delete junto[k]; });   // o estado de agora, não o que foi enviado: pode ter mudado entretanto
      const H=S.history; Object.keys(S).forEach(k=>delete S[k]); Object.assign(S,junto); if(H) S.history=H; OUTRA=partirMod(S);
      S.rev=remoto.rev; BASE_TXT=JSON.stringify(remoto);
    }
    V.msg=['err','Várias pessoas estão a gravar ao mesmo tempo. Espere uns segundos e carregue outra vez em gravar.']; render(); return false;
  }catch(e){ V.msg=['err','Não foi possível gravar: '+String(e&&e.message||e)]; render(); return false; } }
async function save(logTxt){ SAV++; SAVN++; try{ return await save1(logTxt); } finally{ SAV--; } }
async function save1(logTxt){
  if(CAP.gas){ const av=await perguntaAvisos(); if(av==='nao'){ V.msg=['warn','Nada foi gravado: as alterações continuam nesta página, por gravar.']; render(); return false; }
    if(logTxt){ S.log=(S.log||[]).concat([{at:nowTxt(),txt:logTxt}]).slice(-40); } S.updated=new Date().toISOString(); return saveGas(av==='sem'); }
  if(!CAP.artifact){ V.msg=['err','Gravar não está disponível nesta vista.']; render(); return false; }
  if(logTxt){ S.log=(S.log||[]).concat([{at:nowTxt(),txt:logTxt}]).slice(-40); }
  S.updated=new Date().toISOString();
  try{ sessionStorage.setItem(SK('ca_view'),JSON.stringify({route:V.route,sec:V.sec,cls:V.cls,stage:V.stage})); }catch(e){}
  V.msg=['warn','A gravar…']; render();
  try{ await CAP.artifact.publish(buildDoc(juntarMod(JSON.parse(JSON.stringify(S))))); return true; }
  catch(e){
    if(e?.code==='conflict') V.msg=['warn','Outra pessoa gravou ao mesmo tempo. A página vai recarregar com a versão dela; se a sua alteração não aparecer, repita-a.'];
    else if(e?.code==='not_writer'||e?.code==='not_granted') V.msg=['err','Esta conta só pode ver a página. Peça à ARVS acesso de edição.'];
    else if(e?.code==='rate_limited') V.msg=['err','Gravações demasiado seguidas. Espere um minuto e tente outra vez.'];
    else V.msg=['err','Não foi possível gravar ('+(e?.code||'erro')+'). Tente outra vez.'];
    render(); return false; }
}

/* ---------- leitura da fotografia ---------- */
/* Claude (vista artifact) ou, na página do GitHub, o servidor Apps Script (Gemini) com a sessão iniciada. */
const fotoOn=()=>!!(CAP.sample||(CAP.gas&&window.GAS&&GAS.api&&CAP.code));
/* classes que costumam partir juntas e vir misturadas na mesma folha de chegadas */
const FAMILIAS=[['oinf','ojuv'],['ilca4','ilca6']];
const familia=id=>[id,...(FAMILIAS.find(f=>f.includes(id))||[]).filter(x=>x!==id&&cls(x)&&S.entries[x])];
function clsCorresponde(id,ind){ const n=cls(id).name.toLowerCase();
  if(/inf/.test(ind)) return /inf/.test(n); if(/juv/.test(ind)) return /juv/.test(n);
  const d=ind.match(/\d+/); if(d) return new RegExp('(^|\\D)'+d[0]+'(\\D|$)').test(n);
  return n.includes(ind); }
/* depois de publicar uma regata de folha mista, abre a da classe seguinte com os barcos dela */
function abrirOutra(E){ const [o,...resto]=E.outras;
  V.cls=o.cls; V.editor={id:uid(),stage:E.stage,cls:o.cls,n:racesOf(o.cls,E.stage).length+1,lines:o.lines,careful:E.careful,photo:E.photo,photoUrl:E.photoUrl,outras:resto,mista:cls(E.cls).name,dia:E.dia,ult:E.ult,ultLida:E.ultLida};
  stash({race:editorToRace(V.editor,true)});
  V.msg=['ok',`${E.lines.length?cls(E.cls).name+' gravada. ':''}Agora ${cls(o.cls).name}: ${o.lines.length} barco(s) da mesma folha, pela ordem de chegada. Confira e publique.`]; }
async function fotoB64(file){ /* reduz a fotografia para no máximo 1600 px (JPEG) antes de enviar */
  const url=URL.createObjectURL(file);
  try{ const img=await new Promise((ok,ko)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>ko(Object.assign(new Error('img'),{code:'image_rejected'})); i.src=url; });
    const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)), c=document.createElement('canvas');
    c.width=Math.round(img.naturalWidth*k); c.height=Math.round(img.naturalHeight*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    const d=c.toDataURL('image/jpeg',0.85); return {b64:d.slice(d.indexOf(',')+1),mime:'image/jpeg'};
  } finally { URL.revokeObjectURL(url); } }
/* cada tentativa tem limite de tempo; se falhar ou demorar, tenta outra vez com o modelo normal (rápido) */
function comLimite(p,ms){ return Promise.race([p,new Promise((_,ko)=>setTimeout(()=>ko(Object.assign(new Error('tempo'),{code:'tempo'})),ms))]); }
async function lerFotoServidor(file,prompt,careful){
  const f=await fotoB64(file), E=V.editor;
  const tentar=async(cuid,ms)=>{ const r=JSON.parse(await comLimite(window.GAS&&GAS.api?gasCallT(ms,'lerFoto',CAP.code||'',f.b64,f.mime,prompt,!!cuid):gasCall('lerFoto',CAP.code||'',f.b64,f.mime,prompt,!!cuid),ms+1000));
    if(!r.ok) throw Object.assign(new Error(r.code),{code:r.code}); return r.out; };
  try{ return await tentar(careful,careful?50000:35000); }
  catch(e){ if(e?.code==='denied'||e?.code==='sem_chave'||e?.code==='chave_invalida') throw e;
    if(E){ E.reading='a primeira tentativa '+(e?.code==='tempo'?'demorou demasiado':'falhou')+'; a tentar outra vez'; render(); }
    return await tentar(false,25000); } }
/* Folhas com só os últimos dígitos (ex.: «4567» para a vela 214567): se não há vela igual, procura inscritas cujo número termina nesses dígitos */
function velaFim(e){ return (normSail(e.sail).match(/\d+$/)||[''])[0]; }
function achaVelas(ids,sail){ const n=normSail(sail);
  const ex=ids.map(id=>({id,m:(S.entries[id]||[]).filter(e=>normSail(e.sail)===n)})).filter(h=>h.m.length);
  if(ex.length||!/^\d{3,6}$/.test(n)) return {hits:ex,fim:false};
  return {hits:ids.map(id=>({id,m:(S.entries[id]||[]).filter(e=>{ const f=velaFim(e); return f.length>n.length&&f.endsWith(n); })})).filter(h=>h.m.length),fim:true}; }
/* distribui as linhas lidas (foto ou lista colada) pelas classes da família, pelo número de vela inscrito */
function separarLinhas(E,lista){
  const fam=familia(E.cls).filter(id=>classesDe(E.stage).some(c=>c.id===id)), usadas=new Set(), todas=lista.map(x=>{ const sail=String(x.vela??'').trim();
      let code=String(x.codigo||'').trim(); code=CODES.find(k=>k.toUpperCase()===code.toUpperCase())||'';
      let nota=String(x.nota||'').slice(0,140);
      /* classe de cada barco pelo número de vela inscrito; se a vela existir em mais de uma classe, usa a indicação da folha */
      const ach=achaVelas(fam,sail), hits=ach.hits;
      let h=hits.length===1?hits[0]:null;
      /* vela inscrita em duas classes: usa a indicação da folha; senão a 1.ª vez vai para a classe aberta e uma 2.ª vez para a outra. Sem aviso. */
      if(hits.length>1){ const ind=String(x.classe||'').toLowerCase().trim(), quais=ind?hits.filter(z=>clsCorresponde(z.id,ind)):[];
        const livres=hits.filter(z=>!usadas.has(z.id+'|'+normSail(sail)));
        h=quais.length===1?quais[0]:(livres.find(z=>z.id===E.cls)||livres[0]||hits.find(z=>z.id===E.cls)||hits[0]); }
      if(h) usadas.add(h.id+'|'+normSail(sail));
      const m=h?h.m:[];
      const compl=ach.fim&&m.length===1; if(compl) nota=(nota?nota+' · ':'')+'completada: a folha tinha só «'+sail+'»';
      return {cls:h?h.id:E.cls,k:uid(),sail:compl?m[0].sail:sail,e:m.length===1?m[0].id:'',code,doubt:!!x.duvida||m.length!==1,nota,tie:false}; });
    /* o mesmo número duas vezes na folha: marca as duas com ? para conferir */
    const vezes={}; todas.forEach(l=>{ const n=normSail(l.sail); if(n) vezes[n]=(vezes[n]||0)+1; });
    todas.forEach(l=>{ if(vezes[normSail(l.sail)]>1){ l.doubt=true; l.nota=(l.nota?l.nota+' · ':'')+'vela repetida na folha'; } });
    E.lines=todas.filter(l=>l.cls===E.cls).map(({cls,...l})=>l);
    E.outras=fam.filter(id=>id!==E.cls).map(id=>({cls:id,lines:todas.filter(l=>l.cls===id).map(({cls,...l})=>l)})).filter(o=>o.lines.length);
  /* a folha é de outra frota? conta quantas velas lidas estão inscritas em cada classe */
  E.bruto=lista; E.sugestao=null;
  const conta=id=>lista.filter(x=>achaVelas([id],String(x.vela??'')).hits.length).length;
  const naFam=todas.filter(l=>l.e).length, melhor=classesDe(E.stage).filter(c=>!fam.includes(c.id)).map(c=>({cls:c.id,n:conta(c.id)})).sort((a,b)=>b.n-a.n)[0];
  if(melhor&&melhor.n>naFam&&melhor.n>=Math.max(2,Math.ceil(lista.length*0.4))) E.sugestao={...melhor,total:lista.length,publicada:S.races.some(r=>r.id===E.id)};
  return todas; }
function lerListaColada(txt){ const out=[];
  String(txt||'').split(/[\s,;]+/).forEach(t0=>{ const t=t0.toUpperCase().replace(/[^A-Z0-9:\-]/g,''); if(!t||/:$/.test(t)) return; /* «ILCA 4:» e títulos são ignorados */
    const c=CODES.find(k=>k.toUpperCase()===t); if(c){ if(out.length&&!out[out.length-1].codigo) out[out.length-1].codigo=c; return; }
    if(/^[A-Z]{0,3}-?\d+$/.test(t)) out.push({vela:t.replace(/^POR-?/,''),codigo:''}); });
  return out; }
async function readPhoto(file){
  const E=V.editor; if(!E) return;
  E.reading='a enviar a fotografia'; render();
  try{ if(CAP.assets){ const a=await CAP.assets.upload(file); E.photo=a.id; E.photoUrl=a.url; } else { E.photoUrl=URL.createObjectURL(file); } }catch(e){ E.photoUrl=URL.createObjectURL(file); }
  E.reading='a ler as velas na fotografia (pode levar até um minuto)'; render();
  const c=cls(E.cls), fam=familia(E.cls).filter(id=>classesDe(E.stage).some(k=>k.id===id)), multi=fam.length>1, nomes=fam.map(id=>cls(id).name).join(' e ');
  const list=fam.map(id=>(multi?`[${cls(id).name}]\n`:'')+S.entries[id].map(e=>e.sail+' '+e.name).join('\n')).join('\n');
  const prompt=`Estás a ajudar o secretariado de uma regata de vela ligeira (Campeonato do Algarve). A imagem é uma folha de chegadas escrita à mão pela Comissão de Regata. Classe: ${multi?nomes+' (podem vir misturadas na mesma folha)':c.name}. Regata: ${E.n} da etapa de ${stage(E.stage).name}.
Lê os números de vela pela ordem de chegada (de cima para baixo, e coluna a coluna se houver várias). Ao lado de alguns números pode haver códigos: DNF, DNS, OCS, UFD, BFD, RET, DSQ, DNC. Barcos com código podem estar no fim da lista.
${multi?`Estas classes partem muitas vezes juntas e a folha pode ter barcos de ${nomes} misturados, mesmo que o cabeçalho só diga uma delas. Lê TODOS os barcos da folha, pela ordem em que estão, seja qual for a classe: a separação por classe é feita depois pelos números de vela. Se a folha indicar a classe de algum barco (coluna, cabeçalho, sigla como INF/JUV ou 4/6), escreve-a em "classe"; senão deixa "classe" vazio.
Se a folha tiver várias regatas, lê só a regata indicada, se a conseguires distinguir; caso contrário lê tudo e explica em "notas".`:`Se a folha tiver várias classes ou regatas, lê só a da classe e regata indicadas, se as conseguires distinguir; caso contrário lê tudo e explica em "notas".`}
Números de vela inscritos (usa-os só para desfazer dúvidas de leitura, nunca para acrescentar barcos que não estão na folha):
${list}
Atenção: em classes com números de vela compridos (por exemplo ILCA) a folha costuma ter só os últimos 4 dígitos. Nesse caso escreve em "vela" exatamente os dígitos que estão na folha (não acrescentes dígitos); a associação ao barco inscrito é feita depois.
Se um número não estiver na lista, ou se a leitura for incerta, escreve-o como o lês e marca "duvida": true. Não inventes linhas.
Se a folha tiver escrita a hora de chegada do último barco (por exemplo «último 15:42», «fim 15h42», ou a hora ao lado da última chegada), escreve-a em "ultimo" no formato HH:MM (24 horas); se houver horas para várias classes, usa a da classe ${c.name}; se não houver, deixa "ultimo" vazio. Não inventes horas.
Responde só com JSON neste formato: {"linhas":[{"vela":"2805","codigo":"",${multi?'"classe":"",':''}"duvida":false,"nota":""}],"ultimo":"","notas":""}`;
  try{
    const out=CAP.sample ? await CAP.sample.json(prompt,{images:[file],modelTier:E.careful?'complex':'default'}) : await lerFotoServidor(file,prompt,E.careful);
    const lines=Array.isArray(out?.linhas)?out.linhas:[];
    const todas=separarLinhas(E,lines);
    E.notes=String(out?.notas||'').slice(0,300); E.reading=null;
    { const um=String(out?.ultimo||'').trim().replace(/h/i,':').match(/^(\d{1,2})[:.](\d{2})$/); if(um&&+um[1]<24&&+um[2]<60){ const hh=um[1].padStart(2,'0')+':'+um[2]; E.ultLida=hh; if(!E.ult) E.ult=hh; } }
    const sep=E.outras.map(o=>`${o.lines.length} de ${cls(o.cls).name}`).join(', ');
    if(!todas.length) V.msg=['warn','A leitura não encontrou velas. Escreva-as à mão ou tente outra fotografia.'];
    else V.msg=['ok',`Lidas ${todas.length} linhas${sep?` (${E.lines.length} de ${c.name}, ${sep})`:''}. Confira as marcadas com ? ou ! antes de publicar.`];
  }catch(e){ E.reading=null;
    const t={not_granted:'A leitura com o Claude não foi autorizada nesta conta.',rate_limited:'Limite de utilização do Claude atingido. Escreva as velas à mão ou tente mais tarde.',image_rejected:'A fotografia não foi aceite. Tente outra (JPEG ou PNG).',invalid_json:'A leitura falhou. Tente outra vez ou use a leitura cuidadosa.',sem_chave:'A leitura automática ainda não está configurada no servidor. Escreva as velas à mão.',chave_invalida:'O servidor não conseguiu usar o serviço de leitura (chave recusada). Escreva as velas à mão.',denied:'A sessão expirou. Saia e entre outra vez.',ocupado:'O serviço de leitura está sobrecarregado neste momento. Tente daqui a um minuto ou escreva as velas à mão.',tempo:'A leitura demorou mais de um minuto e foi cancelada. Tente outra vez ou escreva as velas à mão.'};
    V.msg=['err',t[e?.code]||'A leitura falhou ('+(e?.code||'erro')+'). Tente outra vez.']; }
  stash({race:editorToRace(E,true)}); render();
}
function editorToRace(E,draft){ calcTempos(E); const TM=MOD==='cru'&&E.tm&&E.tm.m?E.tm:null;
  const r={id:E.id,stage:E.stage,cls:E.cls,n:E.n,photo:E.photo||null,dia:E.dia||'',ult:/^\d{2}:\d{2}$/.test(E.ult||'')?E.ult:'',status:'provisoria',by:CAP.me||null,at:draft?'draft':nowTxt(),
  results:E.lines.filter(l=>l.e&&!l.pend).map(l=>{ const o={e:l.e,sail:l.sail}; if(l.code) o.code=l.code; if(l.tie) o.tie=true; if(l.pts&&l.code==='RDG') o.pts=l.pts; if(l.code==='SCP'&&l.pct&&+l.pct!==20) o.pct=+l.pct; if(l.jury) o.jury=l.jury; if(l.cp) o.cp=1;
    if(TM){ if(l.ch) o.ch=String(l.ch).trim(); if(parseFloat(String(l.pn||'').replace(',','.'))>0) o.pn=parseFloat(String(l.pn).replace(',','.')); if(l.rt) o.rt={tod:l.rt.tod,tot:l.rt.tot}; if(l.tc!=null){ o.tr=Math.round(l.tr); o.tc=Math.round(l.tc*10)/10; } }
    return o; })};
  if(TM) r.tm={m:TM.m,d:String(TM.d||'').trim(),l:String(TM.l||'').trim()};
  return r; }
/* Resultado posto por uma decisão da Comissão de Protestos: para o clube e as contas «Chegadas» só de leitura (o servidor também não deixa) */
const cpFixo=l=>!!l.cp&&(V.role==='club'||isChegadas());
function openEditor(r){ const lines=r.results.map(x=>({k:uid(),sail:x.sail||entryById(r.cls,x.e).sail,e:x.e,code:x.code||'',tie:!!x.tie,doubt:false,pts:x.pts,pct:x.pct,jury:x.jury,cp:x.cp,ch:x.ch||'',pn:x.pn||'',rt:x.rt?{tod:x.rt.tod,tot:x.rt.tot}:undefined}));
  V.editor={id:r.id,stage:r.stage,cls:r.cls,n:r.n,photo:r.photo,photoUrl:r.photo?'/_blob/'+r.photo:null,lines,careful:false,dia:r.dia||'',ult:r.ult||'',tm:r.tm?{m:r.tm.m||'',d:r.tm.d||'',l:r.tm.l||''}:{m:'',d:'',l:''}}; }

/* ---------- Júri, documentos das etapas e utilizadores (servidor Google) ---------- */
const CARGOS={PCR:'Presidente da Comissão de Regatas',MCR:'Membro da Comissão de Regatas',PCP:'Presidente da Comissão de Protestos',MCP:'Membro da Comissão de Protestos'};
const isJuizDe = st => !!(CAP.nom||{})[st.id]; // oficial ou clube com cargo acumulado nessa etapa
const canDocs = st => canStage(st) || isJuizDe(st);
/* As minhas nomeações: oficiais e utilizadores de clube com cargos acumulados (soSeTiver: só aparece se houver) */
function cardNomeacoes(soSeTiver){ const nom=CAP.nom||{}, mine=S.stages.filter(st=>nom[st.id]); if(soSeTiver&&!mine.length) return '';
  return `<div class="card"><h2>As minhas nomeações ${esc(S.season)}</h2>${mine.length?`<div class="scroll"><table><thead><tr><th>Etapa</th><th>Datas</th><th>Clube organizador</th><th>Cargo</th></tr></thead><tbody>${mine.map(st=>`<tr><td><b>${esc(st.name)}</b></td><td>${esc(st.dates||'a definir')}</td><td>${esc(clubName(st.club)||'a definir')}</td><td>${esc(CARGOS[nom[st.id]]||nom[st.id])}</td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">Não tem nomeações nesta época.</p>'}</div>`; }
function viewJuri(){
  const mine=S.stages.filter(isJuizDe);
  if(mine.length&&(!V.jIni||!mine.some(s=>s.id===V.stage))){ const nx=nextStage(); V.stage=(nx&&mine.some(s=>s.id===nx.id)?nx:mine[0]).id; V.jIni=true; }
  const st=mine.find(s=>s.id===V.stage), cp=!!st&&ehCP(st), cr=!!st&&ehCR(st);
  const rowsJ=st?[['Preparar a etapa',[['j_nom','As minhas nomeações'],...linhasCom('',cr,cp,podeEditarIR(st))[0][1]]],linhasCom('',cr,cp,false)[1]]:[];
  const tabs=rowsJ.flatMap(r=>r[1]); if(temAtleta()) tabs.push(['eu',EU_TXT()]); 
  const sec=tabs.some(([k])=>k===V.sec)?V.sec:'juri';
  let body='';
  if(!st) body=cardNomeacoes();
  else if(sec==='j_nom') body=cardNomeacoes();
  else body=corpoCom(st,sec==='juri'?'ped':sec.replace(/^j_/,''));
  return `<section class="band"><div class="wrap"><h1>${st?COMISSAO(st):'Comissões'}</h1><p class="note" style="margin-bottom:14px">${esc(CAP.me||'')}${st?' · '+esc(CARGOS[cargoEm(st)]||cargoEm(st)):''}</p>
   ${V.msg?`<div class="msg ${V.msg[0]}">${esc(V.msg[1])}</div>`:''}
   ${mine.length>1?`<div class="tabs" role="group" aria-label="Etapa">${mine.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)} · ${esc(cargoEm(s))}</button>`).join('')}</div>`:st?`<h2>${esc(st.name)}</h2>`:''}
   ${tabs.length?tabRows(rowsJ,sec,temAtleta()?[['eu',EU_TXT()]]:[]):''}${body}</div></section>`;
}
const fmtSize = b => b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
function secDocsDaEtapa(filt,semTabs){
  const list=S.stages.filter(filt); if(!list.length) return '<div class="empty">Não tem etapas atribuídas.</div>';
  if(!list.some(s=>s.id===V.stage)) V.stage=list[0].id;
  const st=stage(V.stage);
  return `${semTabs?'':`<div class="tabs" role="group" aria-label="Etapa">${list.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)}</button>`).join('')}</div>`}
   ${cardCartaz(st)}${cardFotos(st)}<div class="card"><h2>Documentos da etapa · ${esc(st.name)}</h2>${cardDocsEtapa(st)||'<p class="mute">Ainda não há documentos nesta etapa.</p>'}</div>`;
}
async function docOpen(id,btn){
  const st=stage(V.stage), w=window.open('','_blank'); const label=btn.textContent; btn.disabled=true; btn.textContent='A abrir…';
  try{ const r=JSON.parse(await gasCall('abrirDoc',st.id,id,CAP.code||'')); if(!r.ok) throw new Error(r.code);
    const bin=atob(r.b64), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([u8],{type:r.mime||'application/octet-stream'}));
    if(w&&/^(application\/pdf|image\/|text\/)/.test(r.mime||'')) w.location=url;
    else { if(w) w.close(); const a=document.createElement('a'); a.href=url; a.download=r.name||'documento'; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(()=>URL.revokeObjectURL(url),120000); }
  catch(e){ if(w) w.close(); V.msg=['err','Não foi possível abrir o documento ('+String(e&&e.message||e)+').']; render(); }
  finally{ btn.disabled=false; btn.textContent=label; } }
/* Utilizadores: só a ARVS vê e altera (lidos do servidor, nunca ficam nos dados públicos) */
let USERS=null, USERS_V=null, usersLoading=false;
async function loadUsers(){ if(usersLoading) return; usersLoading=true;
  try{ const r=JSON.parse(await gasCall('listarUtilizadores',CAP.code||'',MOD));
    USERS_V=r.ok?(r.v||null):null; USERS_CEGA=!!r.semSenhas; USERS=r.ok?Object.keys(r.users).sort().map(k=>Object.assign({user:k},r.users[k],{_k0:k,_s0:String(r.users[k].senha||''),_e0:String(r.users[k].email||'')})):{err:r.code}; }
  catch(e){ USERS={err:String(e&&e.message||e)}; } finally{ usersLoading=false; render(); } }
const genPass = () => { const a='abcdefghjkmnpqrstuvwxyz', n='23456789'; let p=''; for(let i=0;i<4;i++) p+=a[Math.floor(Math.random()*a.length)]; p+='-'; for(let i=0;i<4;i++) p+=n[Math.floor(Math.random()*n.length)]; return p; };
const userTipo = u => u.tipo||(u.clube==='ARVS'?'arvs':'clube');
/* Acessos de cada pessoa (escolha múltipla): ARVS (tudo), Clube (gestão de um clube) e Oficial (cargo em cada etapa:
   PCR, MCR, PCP ou MCP — é o cargo da etapa que dá os acessos nessa etapa). Uma pessoa pode ser Oficial e Clube ao mesmo tempo
   (ex.: gestor do clube que é também PCR). Treinador: um clube e as classes que treina (não acumula com Clube, que já tem mais;
   pode acumular com Oficial). Atleta: cria a sua própria conta (L.D. + data de nascimento); na aba «Atletas» a ARVS vê e apaga contas.
   No servidor: ARVS → tipo «arvs»; com Clube → tipo «clube»; com Treinador → tipo «treinador» (+ classes);
   só Oficial → tipo «juiz». Clube e Treinador podem ter cargos de oficial em algumas etapas. */
/* Nos cruzeiros não há treinadores (a coluna e a aba não aparecem; o acesso de treinador fica como está ao gravar) e há o «Gestor de cruzeiros»:
   uma pessoa (treinador, oficial, conta só de gestor ou atleta maior de idade) que gere as provas de cruzeiro de um clube, como a conta desse clube. */
const USR_ACESSO=[['arvs','ARVS'],['clube','Clube'],['oficial','Oficial (CR ou CP)'],['treinador','Treinador'],['gestor','Gestor de cruzeiros'],['atleta','Atleta',1]].filter(([k])=>MOD==='cru'?k!=='treinador':k!=='gestor');

const userAcs = u => { if(!u.acs){ const t=userTipo(u); u.acs={arvs:t==='arvs',clube:t==='clube',treinador:t==='treinador',oficial:t==='juiz'||!!u.oficial||Object.keys(u.nomeacoes||{}).length>0,gestor:t==='gestor'||!!(u.gestor||u.cru)}; } return u.acs; };
/* Nome curto da etapa para caber numa linha (ex.: «Vila Real de Santo António» → «VRSto António») */
const nomeCurto = n => String(n||'').replace(/^Vila Real de Santo António$/i,'VRSto António');
const clube1 = () => (S.clubs.find(c=>c.code!=='ARVS')||{}).code||'';
/* Abas da lista de utilizadores: quem tem vários acessos aparece em todas as abas desses acessos (é a mesma pessoa, o mesmo registo).
   Quem perde o acesso da aba enquanto se edita fica visível (u._fica) até mudar de aba ou gravar. */
const USR_ABAS=[['todos','Todos'],['arvs','ARVS'],['clube','Clubes'],['oficial','Oficiais'],['treinador','Treinadores'],['gestor','Gestores de cruzeiros'],['atleta','Atletas']].filter(([k])=>MOD==='cru'?k!=='treinador':k!=='gestor');
const usrNaAba = (u,tab) => tab==='todos' || !!userAcs(u)[tab] || u._fica===tab;
const usrTexto = u => norm([u.nome,u.user,u.ld,u.clube,(S.clubs.find(c=>c.code===u.clube)||{}).name].join(' '));
const usrVisivel = (u,tab) => usrNaAba(u,tab) && (!V.usrClube || u.clube===V.usrClube || u._fica) && (!V.usrQ || u._fica || usrTexto(u).includes(norm(V.usrQ)));
function usrFiltra(){ const q=norm(V.usrQ||''); document.querySelectorAll('tr[data-usrrow]').forEach(tr=>{ const u=USERS[+tr.dataset.usrrow]; if(!u) return;
  const ok=!q||u._fica||usrTexto(u).includes(q); tr.hidden=!ok; const sub=tr.nextElementSibling; if(sub&&sub.classList.contains('usrsub')) sub.hidden=!ok; }); }
/* Contas de atleta (criadas pelos próprios atletas): a ARVS vê-as e pode apagá-las (o atleta volta a criar a conta). Sem palavras-passe. */
let ATLS=null, atlsLoading=false;
async function loadAtls(){ if(atlsLoading) return; atlsLoading=true;
  try{ const r=JSON.parse(await gasCall('listarAtletas',CAP.code||'')); ATLS=r.ok?(r.atletas||[]).sort((a,b)=>String(a.nome).localeCompare(String(b.nome))):{err:r.code}; }
  catch(e){ ATLS={err:String(e&&e.message||e)}; } finally{ atlsLoading=false; render(); } }
function cardUsrAtletas(){
  const doLD=ld=>{ const out=[]; S.classes.forEach(c=>(S.entries[c.id]||[]).forEach(e=>{ if(ldN(e.ld)===ldN(ld)) out.push({c,e}); })); return out; };
  const corpo=ATLS===null||atlsLoading&&!Array.isArray(ATLS)?'<p class="mute">A carregar as contas de atleta…</p>':ATLS.err?`<div class="msg err">Não foi possível ler as contas de atleta (${esc(ATLS.err)}).</div>`:!ATLS.length?'<div class="empty">Ainda nenhum atleta criou conta.</div>'
    :`<div class="scroll usrscroll"><table class="usrtab"><thead><tr><th>Nome</th><th title="Licença desportiva">L.D.</th><th>Utilizador</th><th>Estado</th><th>Classes · vela</th><th>Clube</th><th>Contactos</th><th>Criada em</th>${MOD==='cru'?'<th title="Gere as provas de cruzeiro do clube escolhido (só maiores de idade)">Gestor de cruzeiros</th>':''}<th></th></tr></thead><tbody>${ATLS.map(a=>{ const M=doLD(a.ld);
      return `<tr><td>${esc(M.length?M[0].e.name:a.nome)}</td><td>${esc(a.ld)}</td><td>${esc(a.user)}</td><td>${a.estado==='diferente'?`<b style="color:#b42318">${esc(ATL_EST[a.estado])}</b>`:esc(ATL_EST[a.estado]||'')}</td><td>${M.length?M.map(x=>esc(x.c.name)+' · '+esc(x.e.sail)).join('<br>'):'<span class="badge" title="Nenhum inscrito tem esta L.D. (a inscrição mudou?)">sem inscrição</span>'}</td><td>${esc(M.length?M[0].e.club:'')}</td><td>${esc([a.tel,a.email].filter(Boolean).join(' · '))}${a.respNome||a.respTel||a.respEmail?`<div class="mute">Resp.: ${esc([a.respNome,a.respTel,a.respEmail].filter(Boolean).join(' · '))}</div>`:''}</td><td>${esc(a.em)}</td>${MOD==='cru'?`<td>${a.maior?`<select class="usrsel" data-atlg="${esc(a.user)}" aria-label="Gestor de cruzeiros"><option value="">—</option>${S.clubs.filter(c=>c.code!=='ARVS').map(c=>`<option value="${esc(c.code)}" ${c.code===gPrim(a.gestor)?'selected':''}>${esc(c.code)}</option>`).join('')}</select>${gSoTodas(a.gestor)?'':'<br><span class="mute">'+esc(gResumo(a.gestor))+'</span>'}`:'<span class="mute" title="Só maiores de idade">menor de idade</span>'}</td>`:''}<td><button class="sm ghost" data-act="atldel" data-u="${esc(a.user)}" title="Apagar a conta">✕</button></td></tr>`; }).join('')}</tbody></table></div>`;
  return `<div class="card"><h2>Utilizadores e palavras-passe</h2><p class="note">Quem tem L.D. na tabela de utilizadores é também atleta (ver abaixo). Os outros atletas criam a sua própria conta em «A minha conta» (botão «Criar conta»), com a licença desportiva e a data de nascimento, que têm de ser iguais às da inscrição. Uma conta por licença. A palavra-passe só o atleta a conhece (nem a ARVS a vê). Se um atleta se esquecer da palavra-passe, ou se a conta foi criada por outra pessoa, apague a conta: ele cria uma nova. A licença e a data de nascimento corrigem-se na inscrição (clube ou ARVS), não na conta.</p>
   <div class="tabs" role="group" aria-label="Utilizadores por acesso" style="margin-bottom:8px">${USR_ABAS.map(([k,l])=>`<button class="tab" data-usrtab="${k}" aria-pressed="${k==='atleta'}">${l} (${k==='todos'?USERS.length:k==='atleta'?(Array.isArray(ATLS)?ATLS.length+USERS.filter(u=>String(u.ld||'').trim()).length:'…'):USERS.filter(u=>usrNaAba(u,k)).length})</button>`).join('')}</div>
   ${Array.isArray(ATLS)&&ATLS.some(a=>a.estado==='diferente')?'<div class="msg err">Há contas de atleta com a data de nascimento diferente da inscrição (bloqueadas). Confirme com o clube qual está certa; se a conta estiver errada, apague-a.</div>':''}
   <h3 style="margin-top:4px">Contas de atleta</h3>${corpo}${usrComLD(doLD)}<div class="row" style="margin-top:12px"><button class="ghost" data-act="atlreload">Recarregar</button></div></div>`; }
/* Utilizadores da tabela com L.D.: são também atletas (entram com o seu utilizador; separador «Eu, atleta») */
function usrComLD(doLD){ const L=USERS.filter(u=>String(u.ld||'').trim()); if(!L.length) return '';
  const TIPO={arvs:'ARVS',clube:'Clube',treinador:'Treinador',juiz:'Oficial',gestor:'Gestor de cruzeiros'};
  return `<h3 style="margin-top:16px">Utilizadores com L.D. (também atletas)</h3><p class="note">Entram com o seu utilizador de ARVS, clube, treinador ou oficial e têm o separador «Eu, atleta» com os seus dados. Não precisam (nem podem criar) conta de atleta com a mesma L.D.</p>
   <div class="scroll usrscroll"><table class="usrtab"><thead><tr><th>Nome</th><th>L.D.</th><th>Utilizador</th><th>Acesso</th><th>Classes · vela</th></tr></thead><tbody>${L.map(u=>{ const M=doLD(u.ld); return `<tr><td>${esc(u.nome)}</td><td>${esc(u.ld)}</td><td>${esc(u.user)}</td><td>${esc(TIPO[userTipo(u)]||userTipo(u))}${userTipo(u)!=='juiz'&&Object.keys(u.nomeacoes||{}).length?' + Oficial':''}</td><td>${M.length?M.map(x=>esc(x.c.name)+' · '+esc(x.e.sail)).join('<br>'):'<span class="mute">não inscrito</span>'}</td></tr>`; }).join('')}</tbody></table></div>`; }
function secUsers(){
  if(USERS===null){ loadUsers(); return '<p class="mute">A carregar utilizadores…</p>'; }
  if(USERS.err) return `<div class="msg err">Não foi possível ler os utilizadores (${esc(USERS.err)}).</div>`;
  const tab=USR_ABAS.some(([k])=>k===V.usrTab)?V.usrTab:'todos';
  if(ATLS===null) loadAtls();
  if(tab==='atleta') return cardUsrAtletas();
  const row=(u,i)=>{ const A=userAcs(u);
    if(!usrVisivel(u,tab)) return '';
    const tambem=tab==='todos'?'':USR_ACESSO.filter(([k,,f])=>!f&&k!==tab&&A[k]).map(([,l])=>l.replace(/ \(.*\)/,''));
    const gcx=()=>A.arvs||A.clube?`<td class="rad"><span class="mute" title="${A.arvs?'A ARVS já tem tudo':'Uma conta de clube já é o clube'}">—</span></td>`:`<td class="rad"><input type="checkbox" data-usr="${i}" data-f="ac" value="gestor" ${A.gestor?'checked':''} title="Gestor de cruzeiros: gere as provas de cruzeiro do clube escolhido, como a conta desse clube (só nesta página)" aria-label="Gestor de cruzeiros">${A.gestor?`<br><select class="usrsel" data-usr="${i}" data-f="gestor" style="margin-top:4px" title="Clube">${orgCodes().filter(c=>c!=='ARVS'&&c!=='JURI'&&c!=='GESTOR').map(c=>`<option value="${c}" ${c===gPrim(u.gestor||u.cru)?'selected':''}>${esc(c)}</option>`).join('')}</select>${gSoTodas(u.gestor||u.cru)?'':`<br><span class="mute" title="As provas mudam-se em O meu clube → Gestores de cruzeiros. Escolher outro clube aqui substitui tudo.">${esc(gResumo(u.gestor||u.cru))}</span>`}`:''}</td>`;
    const cx=([k,l,futuro])=>k==='gestor'?gcx():`<td class="rad"><input type="checkbox" data-usr="${i}" data-f="ac" value="${k}" ${(k==='atleta'?!!String(u.ld||'').trim():A[k])?'checked':''} ${futuro?'disabled title="Fica marcado quando tem L.D.: é também atleta (separador «Eu, atleta»). Os outros atletas criam a sua conta em «A minha conta»."':`title="${esc(l)}"`} aria-label="${esc(l)}">${(k==='clube'&&A.clube)||(k==='treinador'&&A.treinador)?`<br><select class="usrsel" data-usr="${i}" data-f="clube" style="margin-top:4px">${u.livre&&!u.clube?'<option value="" selected>— sem clube —</option>':''}${orgCodes().filter(c=>c!=='ARVS').map(c=>`<option value="${c}" ${c===u.clube?'selected':''}>${esc(c)}</option>`).join('')}</select>${k==='clube'&&A.clube&&!A.arvs?`<br><select class="usrsel" data-usr="${i}" data-f="modal" style="margin-top:4px" title="Modalidades que esta conta de clube pode alterar"><option value="" ${!u.modal?'selected':''}>Ligeira + cruzeiros</option><option value="lig" ${u.modal==='lig'?'selected':''}>Só vela ligeira</option><option value="cru" ${u.modal==='cru'?'selected':''}>Só cruzeiros</option></select>`:''}`:''}</td>`;
    const nomSel=st=>{ const v=(u.nomeacoes||{})[st.id]||'';
      return `<label class="usrnom" title="${esc(st.name)}"><span>${esc(nomeCurto(st.name))}</span><select class="usrsel" data-usr="${i}" data-f="nom" data-st="${st.id}"><option value="">—</option>${Object.keys(CARGOS).map(k=>`<option value="${k}" ${v===k?'selected':''} title="${esc(CARGOS[k])}">${k}</option>`).join('')}</select></label>`; };
    return `<tr data-usrrow="${i}"><td><input data-usr="${i}" data-f="nome" value="${esc(u.nome)}" style="width:12em" placeholder="Nome">${MOD==='cru'&&A.treinador?`<div class="mute" style="font-size:12px;margin-top:2px">treinador na vela ligeira${u.clube?' ('+esc(u.clube)+')':''}</div>`:''}${tambem.length?`<div class="mute" style="font-size:12px;margin-top:2px">também ${esc(tambem.join(' + '))}</div>`:''}</td>
     <td>${A.clube&&!A.arvs?'<input value="" style="width:5.5em" disabled placeholder="—" title="As contas de clube não têm L.D.">':`<input data-usr="${i}" data-f="ld" value="${esc(u.ld||'')}" style="width:5.5em" inputmode="numeric" placeholder="L.D." title="Licença desportiva">`}</td>
     <td><input data-usr="${i}" data-f="user" value="${esc(u.user)}" style="width:8.5em" autocomplete="off">${usrSenha(u,i)}</td>
     <td><input data-usr="${i}" data-f="email" type="email" value="${esc(u.email||'')}" style="width:12em" placeholder="obrigatório em contas novas" title="E-mail para recuperar a palavra-passe">${u.tel?`<div class="mute" style="font-size:12px;margin-top:2px" title="Telemóvel (só a própria pessoa o muda, em «Dados da conta»)">${esc(u.tel)}</div>`:''}</td>
     ${USR_ACESSO.map(cx).join('')}
     <td><button class="sm ghost" data-act="usrdel" data-i="${i}" title="Retirar utilizador">✕</button></td></tr>
     ${((A.oficial&&(tab==='todos'||tab==='oficial'))||(MOD!=='cru'&&A.treinador&&(tab==='todos'||tab==='treinador')))&&!A.arvs&&(A.oficial||MOD!=='cru')?`<tr class="usrsub"><td colspan="${5+USR_ACESSO.length}">${MOD!=='cru'&&A.treinador&&(tab==='todos'||tab==='treinador')?`<div class="usrnoms"><span class="mute">Classes que treina: <b>${esc((u.classes||[]).map(id=>{ const c=S.classes.find(x=>x.id===id); return c?c.name:id; }).join(', ')||'—')}</b>. Mudam-se só na página da vela ligeira; aqui ficam como estão.</span></div>`:''}${A.oficial&&(tab==='todos'||tab==='oficial')?`<div class="usrnoms"><span class="mute">Cargo de oficial<br>em cada etapa:</span>${S.stages.map(nomSel).join('')}</div>`:''}</td></tr>`:''}`; };
  return `<div class="card"><h2>Utilizadores e palavras-passe</h2><p class="note">Só a ARVS vê esta lista.${USERS_CEGA?' As palavras-passe estão cifradas: ninguém as vê, nem a ARVS. Quem se esquecer da sua usa «Esqueci-me da palavra-passe» ou pede uma nova à ARVS (botão «Nova palavra-passe»). <b>Uma palavra-passe nova só aparece até gravar: copie-a antes, para a entregar.</b>':''} Cada linha é uma pessoa; marque os acessos que ela tem (pode ter mais do que um: por exemplo, o gestor de um clube que também é PCR fica com «Clube» e «Oficial»). «ARVS» já inclui tudo. O oficial tem um cargo por etapa e é esse cargo que lhe dá os acessos nessa etapa (pode ser PCR numa etapa e MCP noutra). Cargos: ${Object.entries(CARGOS).map(([k,v])=>`<b>${k}</b> ${esc(v)}`).join(' · ')}. ${MOD==='cru'?'O <b>Gestor de cruzeiros</b> gere todas as provas de cruzeiro do clube escolhido, como a conta desse clube, mas entra com o seu nome (só nesta página; na vela ligeira a conta fica igual). Pode ser um oficial, um treinador ou uma conta só de gestor; os atletas maiores de idade nomeiam-se na aba Atletas. Os treinadores são só da vela ligeira: o acesso e as classes de treinador tratam-se lá (aqui ficam como estão).':'O treinador tem um clube e as classes que treina: inscreve e retira os atletas do seu clube nessas classes, vê os dados deles e os pedidos que os envolvem (não acumula com «Clube», que já tem tudo isso).'} Ao mudar a palavra-passe ou retirar um utilizador, a sessão dele termina na ação seguinte.</p>
   <div class="tabs" role="group" aria-label="Utilizadores por acesso" style="margin-bottom:8px">${USR_ABAS.map(([k,l])=>`<button class="tab" data-usrtab="${k}" aria-pressed="${tab===k}">${l} (${k==='todos'?USERS.length:k==='atleta'?(Array.isArray(ATLS)?ATLS.length+USERS.filter(u=>String(u.ld||'').trim()).length:'…'):USERS.filter(u=>usrNaAba(u,k)).length})</button>`).join('')}</div>
   <div class="row" style="margin-bottom:10px;gap:8px"><input id="usrq" type="search" value="${esc(V.usrQ||'')}" placeholder="Procurar nome, utilizador, L.D. ou clube" style="flex:1;min-width:14em;max-width:28em">${tab==='arvs'?'':`<select id="usrclube" title="Mostrar só um clube"><option value="">Todos os clubes</option>${S.clubs.filter(c=>c.code!=='ARVS').map(c=>`<option value="${c.code}" ${V.usrClube===c.code?'selected':''}>${esc(c.code)}</option>`).join('')}</select>`}</div>
   <div class="scroll usrscroll"><table class="usrtab"><thead><tr><th>Nome</th><th title="Licença desportiva">L.D.</th><th>Utilizador</th><th>E-mail</th>${USR_ACESSO.map(([k,l,futuro])=>`<th class="rad"${futuro?' title="Os atletas criam a sua conta em «A minha conta» (ver a aba Atletas)"':''}>${esc(l).replace(' (','<br>(')}${futuro?'<br><span class="mute" style="font-weight:400">conta própria</span>':''}</th>`).join('')}<th></th></tr></thead><tbody>${USERS.map(row).join('')}</tbody></table></div>
   <div class="row" style="margin-top:12px"><button data-act="usradd"${tab==='atleta'?' disabled':''}>+ ${({clube:'Novo clube',oficial:'Novo oficial',treinador:'Novo treinador',gestor:'Novo gestor de cruzeiros',arvs:'Novo utilizador ARVS'})[tab]||'Novo utilizador'}</button><button class="pri" data-act="usrsave">Gravar utilizadores</button><button class="ghost" data-act="usrreload">Recarregar</button></div></div>`;
}
/* As palavras-passe estão cifradas: não há nada para mostrar. A ARVS só pode dar uma nova, que aparece aqui até gravar. */
function usrSenha(u,i){ const nova=usrNova(u);
  if(!nova&&!(USERS_CEGA&&u.senha)) return `<div class="usrnp"><button class="sm ghost" data-act="usrgen" data-i="${i}" title="Dar uma palavra-passe nova a esta pessoa (a antiga deixa de servir quando gravar)">Nova palavra-passe</button></div>`;
  return `<div class="usrpp"><span>Palavra-passe nova: copie-a antes de gravar</span><div style="display:flex;gap:4px;align-items:center"><input data-usr="${i}" data-f="senha" type="text" value="${esc(u.senha)}" style="width:8.5em" autocomplete="off" data-lpignore="true" aria-label="Palavra-passe nova">${nova?(u.senha?'':`<button class="sm ghost" data-act="usrgen" data-i="${i}">Gerar</button>`):`<button class="sm ghost" data-act="usrgenx" data-i="${i}" title="Desistir: fica a palavra-passe que a pessoa já tem">✕</button>`}</div></div>`; }
/* Palavra-passe gerada: mostra-a logo (a ARVS tem de a entregar); as outras ficam escondidas */
function usrRevela(i){ setTimeout(()=>{ const c=document.querySelector(`input[data-usr="${i}"][data-f="senha"]`); if(c&&c.type==='password') c.parentElement.querySelector('.olho')?.click(); },30); }
function readUsers(){ if(!Array.isArray(USERS)) return;
  document.querySelectorAll('[data-usr][data-f="cls"]').forEach(i=>{ const u=USERS[+i.dataset.usr]; if(u) u.classes=[]; });
  document.querySelectorAll('[data-usr]').forEach(i=>{ const u=USERS[+i.dataset.usr]; if(!u) return; const f=i.dataset.f, v=i.value.trim();
  if(f==='ac'){ if(!i.disabled) userAcs(u)[v]=i.checked; }
  else if(f==='cls'){ if(i.checked&&!u.classes.includes(v)) u.classes.push(v); }
  else if(f==='nom'){ u.nomeacoes=u.nomeacoes||{}; if(v) u.nomeacoes[i.dataset.st]=v; else delete u.nomeacoes[i.dataset.st]; }
  else u[f]=v; }); }
/* Uma caixa mudou: ARVS exclui as outras (já tem tudo); Clube sem clube escolhido fica com o primeiro da lista. */
function usrAcMudou(t){ readUsers(); const u=USERS[+t.dataset.usr]; if(!u) return; const A=userAcs(u);
  if(V.usrTab&&V.usrTab!=='todos') u._fica=V.usrTab;
  if(t.value==='arvs'&&t.checked){ A.clube=false; A.oficial=false; A.treinador=false; A.gestor=false; }
  else if(t.checked){ A.arvs=false; if(t.value==='clube'){ A.treinador=false; A.gestor=false; } if(t.value==='treinador') A.clube=false; if(t.value==='gestor'){ A.clube=false; u.gestor=u.gestor||u.cru||clube1(); } }
  if((A.clube||A.treinador)&&(!u.clube||u.clube==='ARVS'||u.clube==='JURI'||u.clube==='GESTOR')) u.clube=clube1(); render(); }
let USERS_CEGA=false;   // o servidor não envia as palavras-passe: uma caixa vazia mantém a que a pessoa tem
const usrNova=u=>!('_s0' in u);
async function saveUsers(){
  readUsers(); const map={}, seen={}, ldDe={};
  for(const u of USERS){ const k=String(u.user||'').trim().toLowerCase(); if(!k){ V.msg=['err','Há um utilizador sem nome de utilizador.']; return render(); }
    if(seen[k]){ V.msg=['err','O utilizador "'+k+'" está repetido.']; return render(); } seen[k]=1;
    if(!(USERS_CEGA&&!usrNova(u)&&!u.senha)&&String(u.senha||'').length<4){ V.msg=['err','A palavra-passe de "'+k+'" tem de ter pelo menos 4 caracteres.']; return render(); }
    const A=userAcs(u); if(!A.arvs&&!A.clube&&!A.oficial&&!A.treinador&&!A.gestor){ V.msg=['err','Marque pelo menos um acesso para "'+k+'".']; return render(); }
    const tc=(u.classes||[]).filter(String); // as classes dos treinadores (vela ligeira) não se editam nesta página: ficam como vieram do servidor
    const livre=!A.arvs&&!A.clube&&A.treinador&&!!u.livre&&!u.clube&&!tc.length;
    if(!A.arvs&&!A.clube&&A.treinador&&!tc.length&&!livre){ V.msg=['err','"'+k+'" é treinador sem classes: as classes dos treinadores (vela ligeira) definem-se na página da vela ligeira, não aqui.']; return render(); }
    const t=A.arvs?'arvs':A.clube?'clube':A.treinador?'treinador':A.oficial?'juiz':'gestor', o={senha:u.senha,nome:u.nome||k,tipo:t,clube:t==='arvs'?'ARVS':t==='juiz'?'JURI':t==='gestor'?'GESTOR':(u.clube&&u.clube!=='ARVS'&&u.clube!=='JURI'?u.clube:livre?'':clube1())}; if(livre) o.livre=true;
    o.email=String(u.email||'').trim().toLowerCase().replace(/^mailto:\s*/,''); if(o.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)){ V.msg=['err','O e-mail de "'+k+'" não é válido.']; return render(); }
    if(!('_s0' in u)&&!o.email){ V.msg=['err','Indique o e-mail de "'+k+'": é obrigatório nas contas novas (serve para recuperar a palavra-passe).']; return render(); }
    if('_s0' in u){ o._s0=u._s0; o._e0=u._e0; o._k0=u._k0; }
    o.ld=t==='clube'?'':String(u.ld||'').trim(); const ldk=ldN(o.ld);
    if(ldk){ if(ldDe[ldk]){ V.msg=['err',`A L.D. ${o.ld} está em «${ldDe[ldk]}» e em «${k}». Cada pessoa tem uma só L.D. e um só utilizador (com os acessos que precisar): junte as duas linhas numa só.`]; return render(); } ldDe[ldk]=k;
      const ac=Array.isArray(ATLS)&&ATLS.find(x=>ldN(x.ld)===ldk); if(ac){ V.msg=['err',`A L.D. ${o.ld} («${k}») já tem conta de atleta (utilizador «${ac.user}»). Uma pessoa só pode ter um utilizador: apague primeiro essa conta na aba Atletas.`]; return render(); } }
    if(t!=='arvs') o.nomeacoes=A.oficial?(u.nomeacoes||{}):{}; if(A.oficial&&t!=='arvs'&&t!=='juiz') o.oficial=true; if(t==='treinador') o.classes=tc; if(t==='treinador'||t==='juiz'||t==='gestor') o.gestor=A.gestor?(u.gestor||u.cru||''):''; if(t==='clube'&&(u.modal==='lig'||u.modal==='cru')) o.modal=u.modal; map[k]=o; }
  V.msg=['warn','A gravar utilizadores…']; render();
  try{ const r=JSON.parse(await gasCall('gravarUtilizadores',map,CAP.code||'',USERS_V,MOD));
    V.msg=r.ok?['ok','Utilizadores gravados.']:['err',r.code==='mudou'?'A lista de utilizadores foi alterada entretanto (por exemplo, um treinador ou oficial validado). Nada foi gravado: carregue em «Recarregar» e repita as alterações.':r.code==='lockout'?'Tem de ficar pelo menos um utilizador ARVS (e o seu).':r.code==='ldrepetida'?`A L.D. ${r.ld} está repetida: cada pessoa tem um só utilizador.`:r.code==='ldconta'?`A L.D. ${r.ld} já tem conta de atleta: apague-a primeiro na aba Atletas.`:r.code==='senhanova'?`«${r.user}» é uma conta nova e não tem palavra-passe. Nada foi gravado: carregue em «Nova palavra-passe».`:r.code==='emailnovo'?`Indique o e-mail de «${r.user}»: é obrigatório nas contas novas.`:r.code==='email'?`O e-mail de «${r.user}» não é válido.`:r.code==='emailclube'?`O e-mail da conta de clube «${r.user}» também está numa conta pessoal (atleta, treinador ou oficial). As contas de clube têm de ter um e-mail só delas.`:r.code==='ldclube'?`«${r.user}» tem licença desportiva (é atleta): não pode passar a conta de clube, perdia a licença. Para gerir as provas de cruzeiro de um clube use «Gestor de cruzeiros».`:r.code==='gestorclube'?`Escolha o clube de «${r.user}» como gestor de cruzeiros.`:r.code==='gestormenor'?`«${r.user}» é menor de idade (pela data de nascimento da inscrição): não pode ser gestor de cruzeiros.`:'Não foi possível gravar ('+r.code+').'];
    if(r.ok){ USERS=null; DIRTY=false; } }
  catch(e){ V.msg=['err','Não foi possível gravar: '+String(e&&e.message||e)]; }
  render(); }
/* ---------- eventos ---------- */
function lineOf(k){ return V.editor.lines.find(l=>l.k===k); }
document.addEventListener('click', async ev=>{
  const t=ev.target.closest('button,[data-gocls],[data-gostage]'); if(!t) return; V.anc=null;
  if(t.dataset.vista){ V.vista=t.dataset.vista; V.msg=null; V.sec=V.vista==='atleta'?'eu':V.vista==='treinador'?(V.role==='coach'?'slist':'meu'):'juri'; render(); return; }
  if(t.dataset.slst){ V.slStage=t.dataset.slst; V.msg=null; render(); return; }
  if(t.dataset.gocls){ V.cls=t.dataset.gocls; return; }
  if(t.dataset.gostage){ V.stage=t.dataset.gostage; if(location.hash==='#etapas'){ ev.preventDefault(); render(); } return; }
  if(t.dataset.cls){ V.cls=t.dataset.cls; V.cat=''; render(); return; }
  if(t.dataset.usrtab){ readUsers(); V.usrTab=t.dataset.usrtab; if(Array.isArray(USERS)) USERS.forEach(u=>delete u._fica); render(); return; }
  if(t.dataset.cat!==undefined&&t.classList.contains('chip')){ V.cat=t.dataset.cat; render(); return; }
  if(t.dataset.rk){ V.rk=t.dataset.rk; render(); return; }
  if(t.dataset.stage){ V.stage=t.dataset.stage; { const m=(location.hash||'').match(/^#(quadro|pedidos|resultados|sinais|decisao)-/); V.decId=null; if(m) history.replaceState(null,'',location.pathname+location.search+'#'+(m[1]==='decisao'?'quadro':m[1])+'-'+V.stage); } render(); return; }
  if(t.dataset.etab){ if(V.etab==='quadro'&&t.dataset.etab!=='quadro') delete LIDO[V.stage]; V.etab=t.dataset.etab; V.etabStage=V.stage; if(V.etab==='pedidos'){ JURI.sent=null; JURI.rec=null; } const id=V.stage; history.replaceState(null,'',location.pathname+location.search+'#'+({class:'resultados',quadro:'quadro',pedidos:'pedidos'}[V.etab])+'-'+id); render(); return; }
  if(t.dataset.hseason){ V.hseason=+t.dataset.hseason; V.hcls=null; V.hcat=''; render(); return; }
  if(t.dataset.hcls){ V.hcls=t.dataset.hcls; V.hcat=''; render(); return; }
  if(t.dataset.hcat!==undefined&&t.classList.contains('chip')){ V.hcat=t.dataset.hcat; render(); return; }
  if(t.dataset.jsub){ V.jsub=t.dataset.jsub; render(); return; }
  if(t.dataset.sec){ V.sec=t.dataset.sec; V.msg=null; V.editor=null; render(); return; }
  const a=t.dataset.act; if(!a) return; const E=V.editor;
  { const L=[...document.querySelectorAll('[data-act="'+a+'"]')]; V.anc={a,i:L.indexOf(t)}; V.near=V.near&&/^(conf|slist)/.test(V.near)&&(a==='confok'||a==='saveslist')?V.near:null;
    clearTimeout(window._procT); window._procT=setTimeout(()=>{ if(t.isConnected&&!t.disabled&&!t.nextElementSibling?.classList?.contains('procmsg')&&!/^(avc|cartazver)/.test(a)){ const sp=document.createElement('span'); sp.className='note procmsg'; sp.style.margin='0 0 0 8px'; sp.textContent='A processar…'; t.after(sp); } },500); }
  if(a.startsWith('avc')){ avcClick(a,t); return; }
  if(a.startsWith('lg')&&['lgtraduzir','lgprever','lgso'].includes(a)){ lgClick(a,t); return; }
  if(a.startsWith('adr')){ adrClick(a,t); return; }
  if(a.startsWith('pat')){ patClick(a,t); return; }
  if(a.startsWith('ir')){ irClick(a,t); return; }
  if(a.startsWith('idr')){ idrClick(a,t); return; }
  if(a==='histretry'){ HIST.err=false; render(); return; }
  if(a==='pdf'){ makePdf(t); return; }
  if(a==='pdfzip'){ exportZip(t); return; }
  if(a==='adddoc'){ const u=$('#dUrl').value.trim(), ti=$('#dTitle').value.trim(); if(!ti||!okUrl(u)){ V.msg=['err','Indica o título e um link que comece por https://']; render(); return; }
    S.docs=S.docs||[]; S.docs.push({id:'d'+Date.now().toString(36),type:$('#dType').value,title:ti,stage:$('#dStage').value,url:u}); await save('Documento publicado: '+ti); return; }
  if(a==='chgnovo'){ await chgCriar(); return; }
  if(a==='sincls'){ const st=stage(V.stage); if(!st) return; const id=t.dataset.id, L=classesDe(st).map(c=>c.id); let k=(SIN.f||{}).cls||[];
    k=!id?[]:k.includes(id)?k.filter(x=>x!==id):[...k,id]; if(k.length===L.length) k=[];
    const tx=(document.querySelector('[data-sinf="text"]')||{}).value; SIN.f={...SIN.f,cls:k}; if(tx!==undefined) SIN.f.text=tx; SIN.q=null; SIN.open=true; render(); return; }
  if(a==='sinicar'){ const st=stage(V.stage); if(!st) return; let cod=(document.querySelector('[data-sinf="cod"]')||{}).value||SIN_PRE[0][0]; if(cod==='AP sobre nº') cod='AP sobre '+((document.querySelector('[data-sinf="n"]')||{}).value||'1'); const tx=((document.querySelector('[data-sinf="text"]')||{}).value||'').trim(); if(!tx){ V.msg=['err','Escreva uma mensagem curta.']; render(); return; }
    const k=(SIN.f||{}).cls||[], q={stage:st.id,cod,tx,cls:k,alvo:sinCls(st,{cls:k})}; V.msg=null;
    if(sinChoques(st,cod,q.alvo).length){ SIN.q=q; SIN.f={...SIN.f,text:tx}; SIN.open=true; render(); return; }
    await sinIcar(st,q,[]); return; }
  if(a==='sinsim'||a==='sinnao'){ const st=stage(V.stage), q=SIN.q; if(!st||!q||q.stage!==st.id) return; await sinIcar(st,q,a==='sinsim'?sinChoques(st,q.cod,q.alvo).map(o=>o.x.id):[]); return; }
  if(a==='sincancela'){ SIN.q=null; render(); return; }
  if(a==='sinir'){ V.sec=isAdmin()?'cr_sinais':'sinais'; V.msg=null; V.editor=null; location.hash='#clubes'; return; }
  if(a==='sinimg'){ const st=stage(V.stage); if(st) await sinPartilharImagem(st); return; }
  if(a==='sinanular'){ const st=stage(V.stage); if(!st) return; const id=t.dataset.id; askConfirm('Cancelar este sinal? Use só se foi engano: deixa de aparecer ao público.',async()=>{ await sinCall('anularSinal',st.id,id); }); return; }
  if(a==='sinarriar'){ const st=stage(V.stage); if(!st) return; await sinCall('arriarSinal',st.id,t.dataset.id); return; }
  if(a==='chgdel'){ chgApagar(t.dataset.id); return; }
  if(a==='gasentrar'){ const u=($('#gasUser')||{}).value||'', pw=($('#gasPass')||{}).value||''; if(u.trim()&&pw) await gasEntrar(u.trim(),pw); return; }
  if(a==='pdfdrive'){ publicarPdfsDrive(); return; }
  if(a==='confrel'){ CONF.c=null; CONF.err=''; render(); return; }
  if(a==='confok'){ const st=slStage(); if(!st) return; V.near='conf'; readStageList();
    const okS=await save(`Confirmação das inscrições · ${st.name} (${CAP.me||V.club||''})`); if(okS===false) return;
    V.msg=['warn','A confirmar…']; render();
    try{ const r=JSON.parse(await gasCall('confOk',CAP.code||'',st.id,confClsDe(st))); if(r.ok){ CONF.c=r.c; V.msg=['ok','Confirmado. Obrigado.']; } else V.msg=['err',r.code==='fechada'?'A confirmação já fechou.':r.code==='semclasses'?'Não tem classes para confirmar nesta etapa.':'Não foi possível confirmar.']; }
    catch(e){ V.msg=['err','Não foi possível confirmar: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='confabre'||a==='confecha'||a==='confauto'){ const st=slStage(); if(!st) return; V.near=null;
    try{ const r=JSON.parse(await gasCall('confManual',CAP.code||'',st.id,a==='confabre'?'abre':a==='confecha'?'fecha':'')); if(r.ok){ CONF.c=r.c; V.msg=['ok',a==='confabre'?'Confirmação aberta.':a==='confecha'?'Confirmação fechada.':'Voltou ao horário automático.']; } else V.msg=['err','Não foi possível alterar ('+(r.code||'erro')+').']; }
    catch(e){ V.msg=['err','Não foi possível alterar: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='saveslist'){ V.near='slist'; readStageList(); const st=slStage(); await save(`Inscritos na etapa ${st?st.name:''} · ${cls(V.cls).name} (${CAP.me||V.club||''})`); return; }
  if(a==='docopen'){ docOpen(t.dataset.id,t); return; }
  if(a==='usradd'){ readUsers(); const tb=V.usrTab||'todos', ac=['arvs','clube','treinador','gestor'].includes(tb)?tb:'oficial';
    USERS.push({user:'',senha:genPass(),nome:'',tipo:ac==='gestor'?'gestor':'juiz',gestor:ac==='gestor'?clube1():'',clube:ac==='arvs'?'ARVS':ac==='oficial'?'JURI':ac==='gestor'?'GESTOR':clube1(),nomeacoes:{},classes:[],acs:{[ac]:true},_fica:tb}); render();
    const r=[...document.querySelectorAll('tr[data-usrrow]')].pop(); if(r){ r.scrollIntoView({block:'nearest'}); r.querySelector('input')?.focus(); } usrRevela(USERS.length-1); return; }
  if(a==='usrdel'){ readUsers(); USERS.splice(+t.dataset.i,1); render(); return; }
  if(a==='usrgenx'){ readUsers(); USERS[+t.dataset.i].senha=''; render(); return; }
  if(a==='usrgen'){ readUsers(); USERS[+t.dataset.i].senha=genPass(); render(); usrRevela(+t.dataset.i); return; }
  if(a==='usrsave'){ saveUsers(); return; }
  if(a==='usrreload'){ USERS=null; V.msg=null; render(); return; }
  if(a==='recinicio'){ V.rec={passo:1,user:(($('#gasUser')||{}).value||'').trim()}; render(); return; }
  if(a==='recvoltar'){ V.rec=null; render(); return; }
  if(a==='recuinicio'){ V.rec={modo:'user',passo:1,q:''}; render(); return; }
  if(a==='recuenviar'){ const R=V.rec; if(!R) return; R.q=(($('#recuQ')||{}).value||'').trim(); if(!R.q){ R.msg=['err',TR_ERR.recq]; render(); return; }
    R.msg=['warn','A enviar…']; render();
    try{ const r=JSON.parse(await gasCall('recUtilizador',R.q)); if(r.ok){ R.passo=2; R.msg=null; } else R.msg=['err',TR_ERR[r.code]||('Não foi possível ('+r.code+').')]; }
    catch(e){ R.msg=['err','Não foi possível enviar: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='recpedir'){ const R=V.rec; if(!R) return; const deNovo=!$('#recUser'); if($('#recUser')) R.user=($('#recUser').value||'').trim().toLowerCase(); if(!R.user){ R.msg=['err','Escreva o seu nome de utilizador.']; render(); return; }
    R.msg=['warn','A enviar…']; render();
    try{ const r=JSON.parse(await gasCall('recPedir',R.user)); if(r.ok){ R.passo=2; R.msg=deNovo?['ok','Pedido enviado. Se o utilizador tiver e-mail registado, recebe um código novo (o anterior deixa de valer).']:null; } else R.msg=['err',TR_ERR[r.code]||('Não foi possível ('+r.code+').')]; }
    catch(e){ R.msg=['err','Não foi possível enviar: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='recdef'){ const R=V.rec; if(!R) return; const cod=(($('#recCod')||{}).value||'').replace(/\D/g,''), n1=($('#recNova')||{}).value||'', n2=($('#recNova2')||{}).value||'';
    if(cod.length!==6){ R.msg=['err','Escreva o código de 6 algarismos que recebeu.']; render(); return; } if(n1.length<6){ R.msg=['err',TR_ERR.senha]; render(); return; } if(n1!==n2){ R.msg=['err',TR_ERR.senha2]; render(); return; }
    R.msg=['warn','A definir…']; render();
    try{ const r=JSON.parse(await gasCall('recDefinir',R.user,cod,n1)); if(r.ok){ R.passo='feito'; R.msg=null; } else R.msg=['err',TR_ERR[r.code]||('Não foi possível ('+r.code+').')]; }
    catch(e){ R.msg=['err','Não foi possível: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='contau'){ V.msg=null; CU.d=null; if(isAthlete()) ATL.conta=null; if(V.route!=='clubes'){ V.minhaPend=true; location.hash='#clubes'; return; } V.minha=true; render(); window.scrollTo(0,0); return; }
  if(a==='minhavoltar'){ V.minha=false; V.msg=null; render(); window.scrollTo(0,0); return; }
  if(a==='gppedir'||a==='gpcancel'){ const cl=a==='gppedir'?(($('#gpClube')||{}).value||''):t.dataset.c; GP.busy=true; GP.msg=null; render();
    try{ const r=JSON.parse(await gasCall(a==='gppedir'?'gestorPedir':'gestorCancelar',CAP.code||'',cl)); GP.msg=r.ok?['ok',a==='gppedir'?'Pedido enviado a '+clubName(cl)+'. Recebe um e-mail quando o clube decidir.':'Pedido cancelado.']:['err',GP_ERR[r.code]||('Não foi possível ('+r.code+').')]; GP.d=null; }
    catch(e){ GP.msg=['err','Sem ligação ao servidor: '+String(e&&e.message||e)]; } GP.busy=false; render(); return; }
  if(a==='gsrecarregar'){ GS.d=null; GS.msg=null; render(); return; }
  if(a==='gsaceitar'||a==='gsrecusar'||a==='gsmudar'||a==='gsretirar'){ let r;
    try{ if(a==='gsaceitar'||a==='gsrecusar'){ const id=t.dataset.id, pv=a==='gsaceitar'?gsProvas('p_'+id):null; if(Array.isArray(pv)&&!pv.length){ GS.msg=['err','Escolha pelo menos uma prova, ou «Todas as provas».']; render(); return; }
        r=JSON.parse(await gasCall('gestorDecidir',CAP.code||'',id,a==='gsaceitar',pv)); if(r.ok) GS.msg=['ok',a==='gsaceitar'?'Pedido aceite.':'Pedido recusado.']; }
      else { const pv=a==='gsmudar'?gsProvas(t.dataset.gk):null; if(Array.isArray(pv)&&!pv.length){ GS.msg=['err','Escolha pelo menos uma prova, ou use «Deixar de ser gestor».']; render(); return; }
        r=JSON.parse(await gasCall('gestorAlterar',CAP.code||'',t.dataset.k,Number(t.dataset.a)||0,t.dataset.c,pv)); if(r.ok) GS.msg=['ok',a==='gsmudar'?'Provas gravadas.':'Deixou de ser gestor.']; }
      if(!r.ok) GS.msg=['err',GS_ERR[r.code]||('Não foi possível ('+r.code+').')]; GS.d=null; }
    catch(e){ GS.msg=['err','Sem ligação ao servidor: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='jldok'){ const ld=(($('#jldLd')||{}).value||'').trim(), nasc=(($('#jldNasc')||{}).value||'').trim(); if(!ld||!nasc){ JLD.msg=['err','Indique a licença e a data de nascimento.']; render(); return; }
    JLD.busy=true; JLD.msg=null; render();
    try{ const r=JSON.parse(await gasCall('contaJuntarLd',CAP.code||'',{ld,nasc})); if(r.ok){ CAP.ld=r.ld; { const x=sesLer()||{}; x.ld=r.ld; sesGrav(x); } try{ STF.f=null; NASC.m=null; }catch(e){} JLD.msg=null; JLD.feito=true; if(!DIRTY) await recarregarEstado(); } else JLD.msg=['err',JLD_ERR[r.code]||('Não foi possível ('+r.code+').')]; }
    catch(e){ JLD.msg=['err','Não foi possível: '+String(e&&e.message||e)]; }
    JLD.busy=false; render(); return; }
  if(a==='contaugrav'){ const em=(($('#cuEmail')||{}).value||'').trim(), tel=(($('#cuTel')||{}).value||'').trim(), nova=($('#cuNova')||{}).value||'', atual=($('#cuAtual')||{}).value||'', box=$('#cuMsg'), msg=(c,x)=>{ if(box) box.innerHTML=`<div class="msg ${c}" style="margin-top:8px">${esc(x)}</div>`; };
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ msg('err',TR_ERR.email); return; } if(tel&&!/^\+?[\d\s]{6,20}$/.test(tel)){ msg('err',TR_ERR.tel); return; } if(nova&&nova.length<6){ msg('err',TR_ERR.senha); return; } if(!atual){ msg('err','Escreva a sua palavra-passe atual.'); return; }
    msg('warn','A gravar…');
    try{ const r=JSON.parse(await gasCall('gravarContaU',CAP.code||'',{email:em,tel,senhaNova:nova,senhaAtual:atual}));
      if(!r.ok){ msg('err',TR_ERR[r.code]||('Não foi possível gravar ('+r.code+').')); return; }
      if(nova){ V.minha=false; await terminarSessao(); V.loginMsg=''; V.loginOk='Palavra-passe mudada. Entre de novo com a nova palavra-passe.'; render(); return; }
      if(CU.d){ CU.d.email=em.toLowerCase(); CU.d.tel=tel; } USERS=null; TR.lista=null; msg('ok','Gravado.'); }
    catch(e){ msg('err','Não foi possível gravar: '+String(e&&e.message||e)); } return; }
  if(a==='gassair'){ if(V.editor?.lines?.length||draftPendente()||DIRTY){ avisoSair(); return; } await terminarSessao(); return; }
  if(a==='sairrasc'){ closeDlg(); guardarRascunho(); await terminarSessao(); return; }
  if(a==='protestar'){ if(V.etab==='quadro') delete LIDO[V.stage]; V.etab='pedidos'; V.etabStage=V.stage; V.decId=null; JURI.sent=null; JURI.rec=null; JURI.ferr=null; JURI.form.tipo='protesto'; history.replaceState(null,'',location.pathname+location.search+'#pedidos-'+V.stage); render(); document.querySelector('.pedform')?.scrollIntoView({behavior:'smooth',block:'start'}); return; }
  if(a==='pedform'){ V.pedForm=!V.pedForm; JURI.sent=null; JURI.rec=null; JURI.ferr=null; render(); return; }
  if(a==='pedof'){ V.pedOf=!V.pedOf; JURI.oferr=null; render(); return; }
  if(a==='barco+'||a==='barco-'){ const f=t.dataset.px==='po'?(JURI.of=JURI.of||{}):JURI.form; f.barcos=pedLinhas(f).map(b=>({...b}));
    if(a==='barco+') f.barcos.push({sail:'',cls:''}); else f.barcos.splice(+t.dataset.i,1); render(); return; }
  if(a==='pedofenviar'){ await enviarOficial(); return; }
  if(a==='cartazver'){ cartazAbrir(stage(t.dataset.id)); return; }
  if(a==='fotosgr'){ const v=$('#fotosUrl').value; if(!v.trim()){ FOTOS.ok=''; FOTOS.err='Cole primeiro o link.'; render(); return; } await fotosGravar(stage(V.stage),v); return; }
  if(a==='fotosdel'){ const st=stage(V.stage); askConfirm(`Retirar o link das fotos de ${st.name}?`,()=>fotosGravar(st,'')); return; }
  if(a==='cartazdel'){ cartazApagar(stage(V.stage)); return; }
  if(a==='diagabrir'){ diagAbrir(); return; }
  if(a==='diagtirar'){ diagTexto(''); JURI.diag=JURI.diagR=null; JURI.aerr=''; render(); return; }
  if(a==='anexoslimpar'){ JURI.anexos=[]; JURI.aerr=''; render(); return; }
  if(a==='quadroreload'){ JURI.q=null; render(); return; }
  if(a.startsWith('pq')){ await pqAcao(a,t); return; }
  if(a==='pedforcar'){ const id=t.dataset.id, p=JURI.full.pedidos.find(x=>x.id===id); askConfirm(`Assumir a edição? ${p&&p.bloq?p.bloq.nome:'Outro juiz'} está a editar este pedido; o que ainda não gravou fica só no rascunho dele.`,()=>pedBloq(id,'forcar')); return; }
  if(a==='vertrat'){ V.verTrat=!V.verTrat; render(); return; }
  if(a==='pedpdf'){ pedPdfGest(t.dataset.id); return; }
  if(a==='pedpdfpub'){ t.disabled=true; pedPdfPub(t.dataset.id).finally(()=>{ t.disabled=false; }); return; }
  if(a==='decfechar'){ V.decId=null; history.replaceState(null,'',location.pathname+location.search+'#quadro-'+V.stage); render(); return; }
  if(a==='cfgravar'){ await cfGravar(t.dataset.stage,false); return; }
  if(a==='cfapagar'){ await cfGravar(t.dataset.stage,true); return; }
  if(a==='pedenviar'){ await enviarPedido(); return; }
  if(a==='pedoutro'){ JURI.sent=null; JURI.rec=null; JURI.ferr=null; V.pedForm=true; render(); return; }
  if(a==='pedver'){ const conta=JURI.rec&&JURI.rec.conta; JURI.sent=null; JURI.rec=null; if(conta){ V.sec=isAthlete()?'juri':'eu-juri'; location.hash='#clubes'; render(); } else { V.etab='quadro'; V.pedForm=false; render(); } return; }
  if(a==='pedcopiar'){ const r=JURI.rec||{}, txt=`Pedido n.º ${r.n} entregue em ${r.at}. ${r.tipo}${r.etapa?' · '+r.etapa:''}${r.cls?' · '+r.cls:''}${r.vela?' · vela '+r.vela:''}. ${NOME_CAMP}.`; let ok=false; try{ await navigator.clipboard.writeText(txt); ok=true; }catch(e){} const el=document.getElementById('pedCopiado'); if(el) el.textContent=ok?'Comprovativo copiado.':txt; return; }
  if(a==='pedreload'){ await rascFlushAll(); await recarregarEstado(); JURI.full=null; render(); return; }
  if(a==='retconf'){ const id=t.dataset.id; (JURI.edit[id]=JURI.edit[id]||{}).estado='registado'; await pedGravar(id); return; }
  if(a==='pedsave'){ await pedGravar(t.dataset.id); return; }
  if(a==='pedapagar'){ apagarPed(t.dataset.id); return; }
  if(a==='przsave'){ await prazoGravar(); return; }
  if(a==='przver'){ V.przDia=($('#przDia')||{}).value||hojeISO(); render(); return; }
  if(a==='przaplicar'){ const v=(document.querySelector('[data-prz="*"]')||{}).value||''; document.querySelectorAll('[data-prz]').forEach(x=>{ if(x.dataset.prz!=='*') x.value=v; }); return; }
  if(a==='apladd'){ aplSet(t.dataset.id,(L,p)=>L.push(aplNova(p))); render(); return; }
  if(a==='apldel'){ aplSet(t.dataset.id,L=>L.splice(+t.dataset.i,1)); render(); return; }
  if(a==='rascusar'){ JURI.use[t.dataset.id]=true; render(); return; }
  if(a==='blwh'){ try{ blwDescarregar(await blwHistTexto(+t.dataset.bh,t.dataset.bhc)); }catch(e){ V.msg=['err','Não foi possível criar o ficheiro Sailwave: '+String(e&&e.message||e)]; render(); } return; }
  if(a==='blw'){ if(!podeBlw({stage:t.dataset.bstage||null})) return; try{ await exportBlw(t.dataset.bcls,t.dataset.bstage||null,!!t.dataset.bpar); }catch(e){ V.msg=['err','Não foi possível criar o ficheiro Sailwave: '+String(e&&e.message||e)]; render(); } return; }
  if(a==='docofdel'){ const id=t.dataset.id; askConfirm('Apagar este documento? Deixa de aparecer na página (o ficheiro vai para o lixo do Drive).',async()=>{ try{ const r=JSON.parse(await gasCall('apagarDocEtapa',CAP.code||'',id)); if(r.ok){ await recarregarEstado(); V.msg=['ok','Documento apagado.']; } else V.msg=['err','Não apagado ('+r.code+').']; }catch(e){ V.msg=['err','Não apagado: '+String(e&&e.message||e)]; } render(); }); return; }
  if(a==='otwadd'){ await otwGravar(); return; }
  if(a==='otwdel'){ const id=t.dataset.id; askConfirm('Apagar esta penalização na água?',async()=>{ try{ const r=JSON.parse(await gasCall('apagarOTW',CAP.code||'',id)); if(r.ok){ JURI.full.otw=r.otw; JURI.q=null; V.msg=['ok','Penalização apagada.']; if(r.aplicado) await recarregarEstado(); } else V.msg=['err','Não apagada ('+r.code+').']; }catch(e){ V.msg=['err','Não apagada: '+String(e&&e.message||e)]; } render(); }); return; }
  if(a==='alertaok'){ const id=t.dataset.id; try{ const r=JSON.parse(await gasCall('arquivarAlerta',CAP.code||'',id)); if(r.ok){ if(JURI.full) JURI.full.alertas=(JURI.full.alertas||[]).filter(x=>x.id!==id); } else V.msg=['err','Não foi possível arquivar o alerta ('+r.code+').']; }catch(e){ V.msg=['err','Não foi possível arquivar o alerta: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='rascdel'){ const id=t.dataset.id; try{ await gasCall('rascunho',CAP.code,'ped:'+id,null); }catch(e){} if(JURI.rasc) delete JURI.rasc['ped:'+id]; render(); return; }
  if(a==='sairmesmo'){ closeDlg(); await terminarSessao(); return; }
  if(a==='addnotice'){ const ti=$('#nTitle').value.trim(), tx=$('#nText').value.trim(), u=$('#nUrl').value.trim();
    if(!ti){ V.msg=['err','Escreva o título do aviso.']; render(); return; } if(u&&!okUrl(u)){ V.msg=['err','O link tem de começar por https://']; render(); return; }
    S.notices=S.notices||[]; S.notices.push({id:'n'+Date.now().toString(36),at:new Date().toISOString(),stage:$('#nStage').value,title:ti,text:tx,url:u}); await save('Aviso publicado: '+ti); return; }
  if(a==='rmnotice'){ S.notices=(S.notices||[]).filter(n=>n.id!==t.dataset.id); await save(); return; }
  if(a==='rmdoc'){ S.docs=(S.docs||[]).filter(d=>d.id!==t.dataset.id); await save(); return; }
  if(a==='wixfetch'){ await wixFetch(); return; }
  if(a==='regok'||a==='regno'||a==='regall'){ readRegInputs();
    const vis=regsVisible(), pick=a==='regall'?vis.filter(r=>!regProblems(r).length&&!r.conferir):vis.filter(r=>r.sid===t.dataset.id);
    if(!pick.length){ V.msg=['err','Não há inscrições completas para aceitar. Escolha a classe e o clube em falta.']; render(); return; }
    if(a!=='regno'){ const bad=pick.filter(r=>regProblems(r).length); if(bad.length){ V.msg=['err',`${bad[0].name||'Inscrição'}: ${regProblems(bad[0]).join(', ')}.`]; render(); return; }
      if(!isAdmin()&&pick.some(r=>r.club!==V.club)){ V.msg=['err','Só pode aceitar atletas do seu clube.']; render(); return; }
      pick.forEach(acceptReg); V.msg=['ok',`${pick.length} atleta(s) aceite(s).`]; await save(`Inscrições online: ${pick.length} atleta(s) inscrito(s)`); return; }
    askConfirm(`Recusar a inscrição de ${pick[0].name||'este atleta'}?`, async()=>{ pick.forEach(r=>r.status='rej'); await save(); }); return; }
  if(a==='clsgravar'&&isAdmin()){ clsCampeonato().forEach(c=>{ c.cats=[...document.querySelectorAll(`[data-ccls="${CSS.escape(c.id)}"]`)].filter(i=>i.checked).map(i=>i.dataset.ccat);
      const v=String(document.querySelector(`[data-cmax="${CSS.escape(c.id)}"]`)?.value||'').trim(); c.idadeMax=v===''?0:Math.max(0,Math.min(99,parseInt(v,10)||0));
      const j=parseInt(document.querySelector(`[data-cjun="${CSS.escape(c.id)}"]`)?.value,10); c.junMax=j>0&&j<100?j:junMax(Object.assign({},c,{junMax:null})); });
    await save('Classes e escalões: categorias e idade máxima'); return; }
  if(a==='savepdflink'){ const v=$('#pdfLink').value.trim(); if(v&&!/^https:\/\//.test(v)){ V.msg=['err','O link tem de começar por https://']; render(); return; } S.pdfLink=v; await save(); return; }
  if(a==='request'){ const club=$('#reqClub').value; S.pending=S.pending||{}; S.pending[CAP.me]={club,at:nowTxt()}; await save(); return; }
  if(['newrace','editrace','delrace','unconfirm'].includes(a)&&etapaTrancada(stage(V.stage))||a==='saverace'&&etapaTrancada(stage(V.editor&&V.editor.stage))){ V.msg=['err',TRANCADA]; render(); return; }
  if(a==='newrace'){ const n=racesOf(V.cls,V.stage).length+1; V.editor={id:uid(),stage:V.stage,cls:V.cls,n,lines:[],careful:false,dia:hojeISO(),ult:'',tm:{m:MOD==='cru'?'tod':'',d:'',l:''}}; V.msg=null; render(); return; }
  if(a==='closeeditor'){ V.editor=null; V.msg=null; clearDraft(); render(); return; }
  if(a==='editrace'){ openEditor(S.races.find(r=>r.id===t.dataset.id)); V.msg=null; render(); return; }
  if(a==='delrace'){ const r=S.races.find(x=>x.id===t.dataset.id); if((r.results||[]).some(cpFixo)){ V.msg=['err',`A regata R${r.n} tem uma decisão da Comissão de Protestos: só a ARVS a pode apagar.`]; render(); return; } askConfirm(`Apagar a regata R${r.n} de ${cls(r.cls).name}?`, async()=>{ S.races=S.races.filter(x=>x.id!==r.id); renumber(r.cls,r.stage); await save(`${cls(r.cls).name} · ${stage(r.stage).name} · regata R${r.n} apagada`); }); return; }
  if(a==='up'||a==='down'){ const L=E.lines, i=L.findIndex(l=>l.k===t.dataset.k), j=a==='up'?i-1:i+1; if(j>=0&&j<L.length){ [L[i],L[j]]=[L[j],L[i]]; } stash({race:editorToRace(E,true)}); render(); return; }
  if(a==='rmline'){ soltaEmpate(E,E.lines.find(l=>l.k===t.dataset.k)); E.lines=E.lines.filter(l=>l.k!==t.dataset.k); render(); return; }
  if(a==='addline'){ const sail=$('#addSail').value.trim(); if(!sail) return; $('#addSail').value=''; const m=S.entries[E.cls].filter(e=>normSail(e.sail)===normSail(sail));
    const fins=E.lines.filter(chegou).length; E.lines.splice(fins,0,{k:uid(),sail,e:m.length===1?m[0].id:'',code:'',tie:false,doubt:m.length!==1}); render(); $('#addSail')?.focus(); return; }
  if(a==='addcode'){ const e=entryById(E.cls,t.dataset.e); const l={k:uid(),sail:e.sail,e:e.id,code:t.dataset.code,tie:false};
    if(l.code) E.lines.push(l); else { const fins=E.lines.filter(chegou).length; E.lines.splice(fins,0,l); } render(); return; }
  if(a==='colarlista'){ if(!isAdmin()) return; const txt=$('#listaVelas').value, l=lerListaColada(txt);
    if(!l.length){ V.msg=['err','Não encontrei números de vela na lista.']; render(); return; }
    const fazer=()=>{ E.colar=''; { const lv=$('#listaVelas'); if(lv) lv.value=''; } const todas=separarLinhas(E,l); E.notes='';
      const sep=E.outras.map(o=>`${o.lines.length} de ${cls(o.cls).name}`).join(', ');
      V.msg=['ok',`Preenchidas ${todas.length} linhas${sep?` (${E.lines.length} de ${cls(E.cls).name}, ${sep})`:''}. Confira as marcadas com ! antes de publicar.`];
      stash({race:editorToRace(E,true)}); render(); };
    E.colar=txt; if(E.lines.length) askConfirm(`Substituir as ${E.lines.length} linha(s) que já estão na tabela pela lista colada?`, fazer); else fazer(); return; }
  if(a==='mudarfrota'&&E?.sugestao&&!E.sugestao.publicada){ const novo=E.sugestao.cls; E.cls=novo; V.cls=novo; E.n=racesOf(novo,E.stage).length+1; E.notes='';
    const todas=separarLinhas(E,E.bruto||[]); V.msg=['ok',`Mudado para ${cls(novo).name} R${E.n}: ${todas.length} linhas. Confira as marcadas com ? ou ! antes de publicar.`];
    stash({race:editorToRace(E,true)}); render(); return; }
  if(a==='ignorarfrota'){ E.sugestao=null; render(); return; }
  if(a==='naoseparar'){ E.outras=[]; V.msg=null; render(); return; }
  if(a==='saverace'){
    if(!E.lines.length&&E.outras?.length){ abrirOutra(E); render(); return; }
    const bad=E.lines.filter(l=>!l.e); const dup=E.lines.map(l=>l.e).filter((x,i,arr)=>x&&arr.indexOf(x)!==i);
    if(dup.length){ V.msg=['err','Há um atleta repetido na lista. Corrija antes de publicar.']; render(); return; }
    const go=async()=>{ const r=editorToRace(E,false); const i=S.races.findIndex(x=>x.id===r.id); if(i<0) numLivres([r],S.races);
      if(i>=0){ r.status=S.races[i].status==='confirmada'?'provisoria':r.status; S.races[i]=r; } else S.races.push(r);
      stash({race:r}); V.editor=null; const ok=await save(`${cls(r.cls).name} · ${stage(r.stage).name} · regata R${r.n} publicada (provisória)`);
      if(ok&&E.outras?.length){ abrirOutra(E); render(); } };
    const duv=E.lines.filter(l=>l.e&&l.doubt).length;
    const go2=()=> duv ? askConfirm(`${duv} linha(s) com leitura duvidosa (marcadas com ?). Já as conferiu com a folha? Publicar?`, go) : go();
    if(bad.length) askConfirm(`${bad.length} linha(s) sem atleta (vela não inscrita) não vão contar. Publicar assim?`, go2); else await go2(); return; }
  if(a==='confirm'||a==='unconfirm'){ const st=stage(V.stage), go=async()=>{ S.races.forEach(r=>{ if(r.stage===st.id) r.status=a==='confirm'?'confirmada':'provisoria'; });
    await save(`${st.name}: classificações ${a==='confirm'?'confirmadas':'reabertas'}`); };
    if(a==='confirm'&&!isAdmin()) askConfirm(confirmaTxt(st),go); else await go(); return; }
  if(a==='presall'||a==='presnone'){ document.querySelectorAll('[data-pres]').forEach(i=>{ if(!i.disabled) i.checked=a==='presall'; }); return; }
  if(a==='savepres'){ const st=stage(V.stage); S.present[st.id]=S.present[st.id]||{}; document.querySelectorAll('[data-pres]').forEach(i=>{ if(!i.disabled){ if(i.checked) S.present[st.id][i.dataset.pres]=true; else delete S.present[st.id][i.dataset.pres]; } });
    await save(`${st.name} · ${cls(V.cls).name}: presenças atualizadas`); return; }
  if(a==='delnovo'&&CRU){ caLerVelas(); readEntryInputs(); lerPresCru(); const id=t.dataset.id; if(!CRU_NOVOS.has(id)) return; S.entries[CLS_ORC]=S.entries[CLS_ORC].filter(e=>e.id!==id); Object.values(S.present).forEach(p=>delete p[id]); CRU_NOVOS.delete(id); render(); return; }
  if(a==='addentins'&&CRU){ caLerVelas(); readEntryInputs(); lerPresCru(); const st=stage(V.stage); if(!st||!(isAdmin()||canStage(st))) return; const id=CLS_ORC+'-n'+uid();
    S.entries[CLS_ORC].push({id,sail:'',name:'NOVO BARCO',club:'',open:true,sb:false}); CRU_NOVOS.add(id); (S.present[st.id]=S.present[st.id]||{})[id]=true; DIRTY=true; render(); return; }
  if(a==='addent'&&CRU){ caLerVelas(); readEntryInputs(); lerPresCru(); PEND[V.cls]=1; DIRTY=true; S.entries[V.cls].push({id:V.cls+'-n'+uid(),sail:'',name:'NOVO BARCO',club:isAdmin()?'':V.club,open:true,sb:false}); render(); return; }
  if(a==='addent'){ readEntryInputs(); PEND[V.cls]=1; DIRTY=true; S.entries[V.cls].push({id:V.cls+'-n'+uid(),sail:'',name:'NOVO ATLETA',ld:'',club:isAdmin()?'':V.club,cats:[]}); render(); return; }
  if(a==='delent'){ if(MOD==='cru'&&!isAdmin()){ V.msg=['err','Só a ARVS retira barcos da lista de inscritos. Para tirar um barco de uma etapa, desmarque «Na etapa».']; render(); return; } readEntryInputs(); const cid=V.cls, e=entryById(cid,t.dataset.id); const used=S.races.some(r=>r.results.some(x=>x.e===e.id));
    if(used){ V.msg=['err',`${e.name} já tem resultados e não pode ser retirado. Fale com a ARVS.`]; render(); return; }
    askConfirm(`Retirar ${e.name} dos inscritos?`, async()=>{ S.entries[cid]=S.entries[cid].filter(x=>x.id!==e.id); await save(`${cls(cid).name}: inscrito retirado`); }); return; }
  if(MOD==='cru'&&['trreg','trok','trno','trret','trcls','trpedir','atltrped'].includes(a)){ V.msg=['err','Os acessos de treinador tratam-se na página da vela ligeira.']; render(); return; }
  if(a==='trnova'){ V.trNova=true; TR.err=''; TR.feito=''; render(); return; }
  if(a==='trvoltar'){ V.trNova=false; TR.feito=''; TR.err=''; render(); return; }
  if(a==='trreg'){ const g=id=>(($(id)||{}).value||'').trim(), cl=[...document.querySelectorAll('[data-trc]:checked')].map(x=>x.value), clube=g('#trClube');
    TR.err=''; try{ const r=JSON.parse(await gasCall('registarTreinador',{nome:g('#trNome'),email:g('#trEmail'),user:g('#trUser'),senha:($('#trPass')||{}).value||'',clube,classes:cl,site:g('#trSite')})); if(r.ok) TR.feito=clube; else TR.err=TR_ERR[r.code]||('Não foi possível enviar ('+r.code+').'); }catch(e){ TR.err='Não foi possível enviar: '+String(e&&e.message||e); } render(); return; }
  if(a==='trok'||a==='trno'||a==='trret'){ const u=t.dataset.u, cl=[...document.querySelectorAll('[data-trd="'+u+'"]:checked')].map(x=>x.value);
    const fazer=async()=>{ try{ const r=JSON.parse(await gasCall(a==='trret'?'treinRetirar':'treinDecidir',CAP.code||'',u,...(a==='trret'?[]:[a==='trok',cl]))); V.msg=r.ok?['ok',a==='trok'?'Treinador validado.':a==='trno'?'Pedido rejeitado.':'Acesso retirado.']:['err',TR_ERR[r.code]||('Não foi possível ('+r.code+').')]; }catch(e){ V.msg=['err',String(e&&e.message||e)]; } TR.lista=null; USERS=null; render(); };
    if(a==='trok'&&!cl.length){ V.msg=['err','Marque pelo menos uma classe.']; render(); return; }
    if(a==='trok') await fazer(); else askConfirm(a==='trno'?'Rejeitar este pedido de acesso?':'Retirar o acesso a este treinador? A conta fica, sem clube.',fazer); return; }
  if(a==='trcls'){ const u=t.dataset.u, cl=[...document.querySelectorAll('[data-trx="'+u+'"]:checked')].map(x=>x.value);
    if(!cl.length){ V.msg=['err','Marque pelo menos uma classe. Para tirar todas, use «Retirar acesso».']; render(); return; }
    try{ const r=JSON.parse(await gasCall('treinClasses',CAP.code||'',u,cl)); V.msg=r.ok?['ok','Classes gravadas.']:['err',TR_ERR[r.code]||('Não foi possível ('+r.code+').')]; }catch(e){ V.msg=['err',String(e&&e.message||e)]; } TR.lista=null; USERS=null; render(); return; }
  if(a==='trsair'){ const keep=[...document.querySelectorAll('[data-trk]:checked')].map(x=>x.value);
    askConfirm(keep.length?'Deixar as classes desmarcadas?':'Deixar o clube? Fica sem acesso aos atletas até outro clube validar o seu pedido.',async()=>{ try{ const r=JSON.parse(await gasCall('treinSair',CAP.code||'',keep)); V.msg=r.ok?['ok','Feito.']:['err',TR_ERR[r.code]||'Não foi possível.']; }catch(e){ V.msg=['err',String(e&&e.message||e)]; } TR.minha=null; render(); }); return; }
  if(a==='trcancel'){ try{ await gasCall('treinCancelar',CAP.code||''); V.msg=['ok','Pedido cancelado.']; }catch(e){ V.msg=['err',String(e&&e.message||e)]; } TR.minha=null; render(); return; }
  if(a==='trpedir'){ const clube=(($('#trpClube')||{}).value||''), cl=[...document.querySelectorAll('[data-trp]:checked')].map(x=>x.value);
    try{ const r=JSON.parse(await gasCall('treinPedir',CAP.code||'',clube,cl)); V.msg=r.ok?['ok','Pedido enviado. Fica pendente até o clube validar.']:['err',TR_ERR[r.code]||('Não foi possível ('+r.code+').')]; }catch(e){ V.msg=['err',String(e&&e.message||e)]; } TR.minha=null; render(); return; }
  if(a==='atlnova'){ V.atlNova=true; ATL.err=''; render(); return; }
  if(a==='atlvoltar'){ V.atlNova=false; ATL.err=''; render(); return; }
  if(a==='atlcriar'){ await atlCriar(); return; }
  if(a==='atlcriarcru'){ await atlCriarCru(); return; }
  if(a==='atlcrucom'){ ATL.cruSem=false; ATL.err=''; render(); return; }
  if(a==='atlcruld'){ await atlCruLd(); return; }
  if(a==='atlsave'&&(isAthlete()||temAtleta())){ await atlGravarDados(); return; }
  if(a==='atlslist'&&(isAthlete()||temAtleta())){ V.near='atl'; await atlGravarInscricao(); return; }
  if(a==='atlconta'&&isAthlete()){ await atlGravarConta(); return; }
  if(a==='atltrped'&&isAthlete()){ V.near='atltr'; const cl=[...document.querySelectorAll('[data-atrc]:checked')].map(x=>x.value), clube=(($('#atrClube')||{}).value||''), senha=(($('#atrPass')||{}).value||'');
    if(!clube){ V.msg=['err',TR_ERR.clube]; render(); return; } if(!cl.length){ V.msg=['err',TR_ERR.classes]; render(); return; } if(!senha){ V.msg=['err','Escreva a sua palavra-passe atual.']; render(); return; }
    V.msg=['warn','A enviar…']; render();
    try{ const r=JSON.parse(await gasCall('treinPedirAtleta',CAP.code||'',{clube,classes:cl,senha})); if(r.ok){ if(ATL.conta) ATL.conta.trPend={clube,classes:cl,at:new Date().toISOString()}; V.msg=['ok','Pedido enviado ao clube '+clubName(clube)+'.']; } else V.msg=['err',TR_ERR[r.code]||('Não foi possível enviar ('+r.code+').')]; }
    catch(e){ V.msg=['err','Não foi possível enviar: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='atlofped'&&isAthlete()){ V.near='atlof'; const cr=!!($('#aofCR')||{}).checked, cp=!!($('#aofCP')||{}).checked, senha=(($('#aofPass')||{}).value||'');
    if(!cr&&!cp){ V.msg=['err',TR_ERR.area]; render(); return; } if(!senha){ V.msg=['err','Escreva a sua palavra-passe atual.']; render(); return; }
    V.msg=['warn','A enviar…']; render();
    try{ const r=JSON.parse(await gasCall('ofPedirAtleta',CAP.code||'',{cr,cp,senha})); if(r.ok){ if(ATL.conta) ATL.conta.ofPend={cr,cp,at:new Date().toISOString()}; V.msg=['ok','Pedido enviado à ARVS.']; } else V.msg=['err',TR_ERR[r.code]||('Não foi possível enviar ('+r.code+').')]; }
    catch(e){ V.msg=['err','Não foi possível enviar: '+String(e&&e.message||e)]; } render(); return; }
  if(a==='atlofcanc'&&isAthlete()){ askConfirm('Cancelar o pedido de acesso de oficial?',async()=>{ V.near='atlof'; V.msg=['warn','A cancelar…']; render();
    try{ const r=JSON.parse(await gasCall('ofCancelar',CAP.code||'')); if(r.ok){ if(ATL.conta) ATL.conta.ofPend=null; V.msg=['ok','Pedido cancelado.']; } else V.msg=['err',TR_ERR[r.code]||('Não foi possível cancelar ('+r.code+').')]; }
    catch(e){ V.msg=['err','Não foi possível cancelar: '+String(e&&e.message||e)]; } render(); }); return; }
  if((a==='ofok'||a==='ofno')&&isAdmin()){ const u=t.dataset.u; const fazer=async()=>{ V.near='ofp'; V.msg=['warn',a==='ofok'?'A validar…':'A rejeitar…']; render();
    try{ const r=JSON.parse(await gasCall('ofDecidir',CAP.code||'',u,a==='ofok')); V.msg=r.ok?['ok',a==='ofok'?'Oficial validado. Atribua-lhe os cargos por etapa na lista de utilizadores.':'Pedido rejeitado.']:['err',TR_ERR[r.code]||('Não foi possível ('+r.code+').')]; }
    catch(e){ V.msg=['err',String(e&&e.message||e)]; } OFP.lista=null; USERS=null; render(); };
    if(a==='ofok') await fazer(); else askConfirm('Rejeitar este pedido de acesso de oficial?',fazer); return; }
  if(a==='atltrcanc'&&isAthlete()){ askConfirm('Cancelar o pedido de acesso de treinador?',async()=>{ V.near='atltr'; V.msg=['warn','A cancelar…']; render();
    try{ const r=JSON.parse(await gasCall('treinCancelar',CAP.code||'')); if(r.ok){ if(ATL.conta) ATL.conta.trPend=null; V.msg=['ok','Pedido cancelado.']; } else V.msg=['err',TR_ERR[r.code]||('Não foi possível cancelar ('+r.code+').')]; }
    catch(e){ V.msg=['err','Não foi possível cancelar: '+String(e&&e.message||e)]; } render(); }); return; }
  if(a==='atlinscrever'&&isAthlete()){ await atlInscrever(); return; }
  if(a==='stfinscrever'&&!isAthlete()){ await stfInscrever(); return; }
  if(a==='atlreload'){ ATLS=null; V.msg=null; render(); return; }
  if(a==='atldel'){ const u=t.dataset.u; askConfirm(`Apagar a conta de atleta «${u}»? A sessão dele termina e ele pode voltar a criar a conta (com a licença e a data de nascimento).`, async()=>{
    try{ const r=JSON.parse(await gasCall('apagarContaAtleta',CAP.code||'',u)); V.msg=r.ok?['ok','Conta «'+u+'» apagada.']:['err','Não foi possível apagar ('+r.code+').']; }catch(e){ V.msg=['err','Não foi possível apagar: '+String(e&&e.message||e)]; }
    ATLS=null; render(); }); return; }
  if(a==='savetr'){ await trGravar(); return; }
  if(a==='trnovo'){ if(isCoach()&&CAP.gas){ trNovos(V.cls).push({k:uid(),sail:'',name:'NOVO ATLETA',ld:'',nasc:'',fem:false}); V.msg=null; render(); } return; }
  if(a==='caf'){ V.caf=t.dataset.v; V.msg=null; render(); return; }
  if(a==='careler'){ CA={tk:null,c:null,err:'',busy:false}; render(); return; }
  if(a==='cavsave'){ await caGravar(); return; }
  if(a==='cains'){ await caInscrever(t.dataset.k); return; }
  if(a==='impcru'){ readEntryInputs(); lerPresCru(); V.impCru=!V.impCru; render(); return; }
  if(a==='impcrurun'){ readEntryInputs(); lerPresCru(); const tx=document.getElementById('impCruTxt').value, pe=document.getElementById('impCruPres'), pr=!!(pe&&pe.checked); V.impCru=false; V.msg=['warn',importarCru(tx,pr)]; render(); return; }
  if(a==='ratsis'){ readEntryInputs(); lerPresCru(); const e=entryById(V.cls,t.dataset.id); if(e){ if(e.fonte&&e.fonte.t==='proprio') e.open=true; delete e.tot; delete e.tod; delete e.src; delete e.fonte; } render(); return; }
  if(a==='proprat'){ readEntryInputs(); lerPresCru(); V.verCert=null; await propRatPedir(); return; }
  if(a==='bcnovo'){ V.msg=null; BC.err=''; BC.f=bcNovoF(null); render(); return; }
  if(a==='bcedit'){ V.msg=null; BC.err=''; const b=(BC.list||[]).find(x=>x.e.id===t.dataset.id); if(b){ BC.f=bcNovoF(b); render(); } return; }
  if(a==='bccancel'){ BC.f=null; BC.err=''; render(); return; }
  if(a==='bccrewadd'){ bcLer(); BC.f.crew.push({nome:'',nasc:'',ld:'',contacto:'',camisola:'',funcao:''}); render(); return; }
  if(a==='bccrewdel'){ bcLer(); BC.f.crew.splice(+t.dataset.i,1); render(); return; }
  if(a==='bcsave'){ await bcGravar(); return; }
  if(a==='bcet'){ V.msg=null; BC.err=''; try{ const r=JSON.parse(await gasCall('barcoEtapa',CAP.code,t.dataset.id,t.dataset.st,t.dataset.on==='1')); if(r.ok){ BC.list=null; if(!DIRTY) await recarregarEstado(); } else BC.err=BC_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').'); }catch(e){ BC.err='Não foi possível falar com o servidor.'; } if(BC.list===null) bcCarregar(); else render(); return; }
  if(a==='bcesc0'){ BC.esc=null; V.msg=['ok','O rating fica «pendente» até a organização o definir.']; render(); return; }
  if(a==='bccert'){ const id=t.dataset.id, vela=t.dataset.vela||''; V.msg=null; BC.err=''; BC.busy=true; render();
    try{ const r=JSON.parse(await gasCall('barcoCert',CAP.code||'',id,vela));
      if(r.ok&&r.auto){ BC.esc=null; BC.list=null; V.msg=['ok','Rating atribuído pelo certificado ORC.']; if(!DIRTY) await recarregarEstado(); }
      else if(r.ok&&r.escolher){ const b=(BC.list||[]).find(x=>x.e.id===id); BC.esc={id,name:b?b.e.name:(BC.esc&&BC.esc.name)||'',lista:r.escolher}; }
      else V.msg=['err',r.code==='semcert'?'Não há certificado ORC do ano com o nome deste barco. O rating fica «pendente» até a organização o definir.':r.code==='temrating'?'Este barco já tem rating.':r.code==='denied'?'Sem permissão.':'Não foi possível ('+r.code+').']; }
    catch(e){ V.msg=['err','Não foi possível: '+String(e&&e.message||e)]; }
    BC.busy=false; if(BC.list===null) bcCarregar(); else render(); return; }
  if(a==='bpok'||a==='bpno'){ const sim=a==='bpok', id=t.dataset.id, k=t.dataset.k;
    const fazer=async()=>{ try{ const r=JSON.parse(await gasCall('barDecidir',CAP.code||'',id,k,sim)); V.msg=r.ok?['ok',sim?'O barco ficou associado à conta de quem o pediu.':'Pedido recusado. A pessoa recebe um e-mail.']:['err',r.code==='tem'?'Este barco já tem dono.':r.code==='denied'?'Sem permissão para decidir este pedido.':r.code==='pedido'?'Este pedido já não existe.':'Não foi possível ('+r.code+').']; }catch(e){ V.msg=['err',String(e&&e.message||e)]; }
      BP.l=null; if(sim&&!DIRTY) await recarregarEstado(); render(); };
    if(sim) askConfirm('Associar o barco à conta de quem o pediu? Essa pessoa passa a poder alterar os dados, a tripulação e as inscrições do barco.',fazer); else fazer(); return; }
  if(a==='bcdel'){ askConfirm('Deixar de ter este barco na sua conta? O barco continua na lista de inscritos e nas etapas, mas deixa de estar ligado a si e a tripulação que indicou é apagada. Pode voltar a associá-lo mais tarde.',async()=>{ V.msg=null; BC.err=''; try{ const r=JSON.parse(await gasCall('barcoApagar',CAP.code,t.dataset.id)); if(r.ok){ BC.list=null; V.msg=['ok','O barco deixou de estar na sua conta (continua na lista de inscritos).']; if(!DIRTY) await recarregarEstado(); } else BC.err=BC_ERROS[r.code]||('Erro do servidor ('+(r.code||'?')+').'); }catch(e){ BC.err='Não foi possível falar com o servidor.'; } if(BC.list===null) bcCarregar(); else render(); }); return; }
  if(a==='propeq'){ await propRatEquiv(t.dataset.id); return; }
  if(a==='proprat0'){ V.propRat=null; render(); return; }
  if(a==='vercert'){ readEntryInputs(); lerPresCru(); await vcPedir(); return; }
  if(a==='orcf'){ OF.on=true; OF.err=''; OF.g=null; OF.lidos=[]; ofRender(); return; }
  if(a==='orcf0'){ OF.on=false; OF.g=null; ofRender(); return; }
  if(a==='orcfok'){ await ofGravar(); return; }
  if(a==='vercert0'){ V.verCert=null; render(); return; }
  if(a==='vercertum'){ vcAplicar(t.dataset.id); return; }
  if(a==='rtabre'){ readEntryInputs(); lerPresCru(); ratAbrir(t.dataset.id); return; }
  if(a==='rtfecha'){ readEntryInputs(); lerPresCru(); RT.ab=null; render(); return; }
  if(a==='rtok'){ readEntryInputs(); lerPresCru(); await ratGravar(); return; }
  if(a==='mdonos'){ V.msgDonos=V.msgDonos||{assunto:'',texto:'',soPend:false}; render(); return; }
  if(a==='mdonos0'){ V.msgDonos=null; render(); return; }
  if(a==='mdonosok'){ await msgDonosEnviar(); return; }
  if(a==='propratok'){ propRatAplicar(); return; }
  if(a==='propratum'){ propRatAplicar(t.dataset.id); return; }
  if(a==='saveents'&&CRU){ caLerVelas(); readEntryInputs(true); lerPresCru(); const L=S.entries[V.cls], mau=L.find(e=>!e.name||e.name==='NOVO BARCO'||['tot','tod'].some(f=>e[f]&&numRat(e[f])==null));
    if(mau){ V.msg=['err',`Barco «${mau.name||mau.sail||'sem nome'}»: preencha o nome do barco (a vela é facultativa) e use números no rating (ex.: 1,0090 e 594,7).`]; render(); return; }
    const rep=L.find((e,i)=>String(e.sail||'').trim()&&L.some((o,j)=>j<i&&String(o.sail).trim().toUpperCase()===String(e.sail).trim().toUpperCase()&&o.club===e.club));
    if(rep){ V.msg=['err',`A vela ${rep.sail} está repetida no clube ${rep.club}.`]; render(); return; }
    const okG=await save('Cruzeiros: barcos e inscrições atualizados'); if(okG!==false) CRU_NOVOS.clear(); render(); return; }
  if(a==='saveents'){ readEntryInputs(true); await save(`${[...new Set([V.cls,...Object.keys(PEND)])].map(c=>(cls(c)||{}).name).filter(Boolean).join(', ')}: inscritos atualizados`); return; }
  if(a==='approve'){ const p=S.pending[t.dataset.id]; S.users=S.users||{}; S.users[t.dataset.id]={club:p.club}; delete S.pending[t.dataset.id]; await save(); return; }
  if(a==='reject'){ delete S.pending[t.dataset.id]; await save(); return; }
  if(a==='rmuser'){ delete S.users[t.dataset.id]; await save(); return; }
  if(a==='fecharepoca'){ if(isAdmin()) await pedirFecho(); return; }
  if(a==='reabrirepoca'){ if(isAdmin()) await pedirReabrir(); return; }
  if(a==='antinscrever'||a==='anttransf'){ await antAccao(a); return; }
  if(a==='saveadmin'){ readCal(); await save('Calendário atualizado'); return; }
  if(/^rk(cls|criar|editar|apagar|regras|dec|ped|pdel|pcancel|prm|padd|pgravar|ofreload|ofadd|ofrm)$/.test(a)){ await rkAccao(a,t); return; }
  if(['provacls','delstage','nvadd','nvrm','nvsave','nvcancel'].includes(a)){ if(isAdmin()) await nvAccao(a,t); return; }
  if(a==='restore'){ const d=readDraft(); if(d?.race){ openEditor(d.race); V.sec=isAdmin()?'cr_chegadas':'chegadas'; V.stage=d.race.stage; V.cls=d.race.cls; } render(); return; }
  if(a==='dropdraft'){ clearDraft(); render(); return; }
  if(a==='dlgok'){ const f=V.pendingConfirm; V.pendingConfirm=null; closeDlg(); if(f) await f(); return; }
  if(a==='dlgno'){ V.pendingConfirm=null; closeDlg(); return; }
});
document.addEventListener('change', ev=>{
  const t=ev.target;
  if((t.id==='photoIn'||t.id==='photoCam')&&t.files?.[0]){ readPhoto(t.files[0]); return; }
  if(t.dataset&&t.dataset.cartaz&&t.files?.[0]){ cartazEnviar(stage(V.stage),t.files[0]); return; }
  if(t.dataset&&t.dataset.docnew&&t.files?.[0]){ const st=stage(V.stage); const f=JURI.docf||{}; docOfEnviar(st,t.files[0],{type:f.type||(MOD!=='cru'&&!isAdmin()&&!isJuizDe(st)?'Anúncio de Regata':docsEtapa(st).some(d=>d.type==='Instruções de Regata')?'Aditamento':'Instruções de Regata'),title:f.title||''}); return; }
  if(t.dataset&&t.dataset.docrep&&t.files?.[0]){ docOfEnviar(stage(V.stage),t.files[0],{replaceId:t.dataset.docrep}); return; }
  if(t.dataset.usr&&t.dataset.f==='ac'){ usrAcMudou(t); return; }
  if(t.dataset&&t.dataset.gerircomo!==undefined){ const cl=t.value; if(cl===V.club) return;
    if(DIRTY){ V.msg=['err','Grave ou descarte as alterações antes de mudar de clube.']; t.value=V.club; render(); return; }
    (async()=>{ try{ const r=JSON.parse(await gasCall('gestorClube',CAP.code||'',cl)); if(r.ok){ r.user=CAP.user; gasSessao(r); sesGrav(r); try{ localStorage.setItem('ca_gc',cl); }catch(e){} V.msg=['ok','A gerir como '+clubName(cl)+'.']; V.sec='chegadas'; }
      else V.msg=['err',r.code==='clube'?'Já não é gestor de cruzeiros de '+cl+'.':'Não foi possível mudar de clube ('+r.code+').']; }
      catch(e){ V.msg=['err','Sem ligação ao servidor: '+String(e&&e.message||e)]; } render(); })(); return; }
  if(t.dataset&&t.dataset.atlg!==undefined){ const user=t.dataset.atlg, cl=t.value; (async()=>{ try{ const r=JSON.parse(await gasCall('atletaGestor',CAP.code||'',user,cl)); V.msg=r.ok?['ok',cl?'«'+user+'» passa a gestor de cruzeiros de '+cl+'.':'«'+user+'» deixou de ser gestor de cruzeiros.']:['err',r.code==='menor'?'Só maiores de idade podem ser gestores de cruzeiros.':r.code==='denied'?'Sem permissão.':'Não foi possível ('+r.code+').']; }catch(e){ V.msg=['err',String(e&&e.message||e)]; } ATLS=null; render(); })(); return; }
  if(t.id==='careful'&&V.editor){ V.editor.careful=t.checked; return; }
  if(t.dataset.tm&&V.editor){ V.editor.tm=V.editor.tm||{m:'',d:'',l:''}; V.editor.tm[t.dataset.tm]=t.value.trim(); stash({race:editorToRace(V.editor,true)}); render(); return; }
  if(t.dataset.line&&V.editor){ const l=lineOf(t.dataset.line); if(!l) return;
    if(t.dataset.f==='sail'){ l.sail=t.value.trim(); const m=S.entries[V.editor.cls].filter(e=>normSail(e.sail)===normSail(l.sail)); l.e=m.length===1?m[0].id:''; l.doubt=m.length!==1; }
    else if(t.dataset.f==='e'){ l.e=t.value; l.doubt=false; }
    else if(t.dataset.f==='code'){ if(cpFixo(l)) return; l.code=t.value; delete l.jury; delete l.cp; if(!chegou(l)){ soltaEmpate(V.editor,l); l.tie=false; V.editor.lines=V.editor.lines.filter(x=>x!==l).concat([l]); } }
    else if(t.dataset.f==='tie'){ l.tie=t.checked; }
    else if(t.dataset.f==='ch'){ l.ch=t.value.trim(); }
    else if(t.dataset.f==='pn'){ l.pn=t.value.trim(); }
    else if(t.dataset.f==='pct'){ const v=parseFloat(t.value.replace(',','.')); l.pct=v>0&&v<=100?v:20; }
    stash({race:editorToRace(V.editor,true)}); render(); }
});
document.addEventListener('change',ev=>{ const t=ev.target; if(MOD==='cru'&&t&&t.dataset&&t.dataset.presall&&V.sec==='inscritos'){ document.querySelectorAll('[data-pres]').forEach(i=>{ if(!i.disabled) i.checked=t.checked; }); readEntryInputs(); lerPresCru(); DIRTY=true; render(); return; }
  if(MOD==='cru'&&t&&t.dataset&&t.dataset.pres&&V.sec==='inscritos'){ readEntryInputs(); lerPresCru(); DIRTY=true; render(); } });
function lerPresCru(){ const st=stage(V.stage); if(!st) return; S.present[st.id]=S.present[st.id]||{}; document.querySelectorAll('[data-pres]').forEach(i=>{ if(!i.disabled){ if(i.checked) S.present[st.id][i.dataset.pres]=true; else delete S.present[st.id][i.dataset.pres]; } }); }
/* «Inscritos» e «Embarcações»: cada campo passa para S logo que muda, para não se perder ao mudar de separador, de classe ou ao acrescentar linhas.
   PEND = classes com alterações por gravar. A data completa fica em e._nasc, que nunca vai para os dados públicos (semPrivados). */
let PEND={}, ANTES={};
function lerEnt(i,final){ const c=V.cls, e=(S.entries[c]||[]).find(x=>x.id===i.dataset.ent), f=i.dataset.f; if(!e||i.disabled) return; const antes=JSON.stringify(e);
  const O=ANTES[e.id]=ANTES[e.id]||{birth:e.birth,tot:e.tot,tod:e.tod,src:e.src};
  if(CRU){
    if(f==='cert') { if(!!e.open===i.checked) e.open=!i.checked; } else if(f==='sb') { if(!!e.sb!==i.checked) e.sb=i.checked; }
    else if(f==='tot'||f==='tod'){ const v=i.value.trim().replace(',','.');
      if(!final&&v&&numRat(v)==null) return;   /* por acabar de escrever: só conta (e dá erro) em «Gravar inscritos» */
      if(v===fRat(O[f]).replace(',','.')){ if(O[f]==null) delete e[f]; else e[f]=O[f]; if(e.tot===O.tot&&e.tod===O.tod){ if(O.src==null) delete e.src; else e.src=O.src; } }
      else if(v){ e[f]=v; e.src='manual'; } else delete e[f]; }
    else if(f==='anoC'){ const y=parseInt(i.value,10); if(y>0) e.anoC=y; else delete e.anoC; }
    else { const v=i.value.trim(); if(v||e[f]!=null) e[f]=v; if(!v&&f!=='sail'&&f!=='name') delete e[f]; } }
  else if(f==='cat'){ const on=(e.cats||[]).includes(i.dataset.cat); if(on!==i.checked) e.cats=i.checked?[...(e.cats||[]),i.dataset.cat]:e.cats.filter(k=>k!==i.dataset.cat); }
  else if(f==='nasc'){ const d=i.value, y=birthYear(d); if((d&&!(y>1900))||d===nascOf(e)) return;
    if(d===nascGrav(e)){ delete e._nasc; if(O.birth) e.birth=O.birth; else if(d) e.birth=y; else delete e.birth; } else { e._nasc=d; if(d) e.birth=y; else delete e.birth; } }
  else { const v=f==='name'?i.value.trim().toUpperCase():i.value.trim(); if(v===String(e[f]??'')) return;
    if(f==='ld'&&!('_nasc' in e)&&nascGrav(e)) e._nasc=nascGrav(e);   /* as datas estão guardadas pela licença: ao corrigi-la, a data vai atrás */
    e[f]=v; if(f==='ld'&&'_nasc' in e&&e._nasc===nascGrav(e)) delete e._nasc; }
  if(JSON.stringify(e)!==antes){ PEND[c]=1; DIRTY=true; } }
/* Só o que a pessoa mudou desde o último desenho (o resto do ecrã pode estar atrasado em relação a S) */
const mexido=i=>i.type==='checkbox'?i.checked!==i.defaultChecked:i.tagName==='SELECT'?[...i.options].some(o=>o.defaultSelected)&&!i.options[i.selectedIndex]?.defaultSelected:i.value!==i.defaultValue;
function readEntryInputs(final){ document.querySelectorAll('[data-insc] [data-ent]').forEach(i=>{ if(mexido(i)) lerEnt(i,final===true); }); }
document.addEventListener('change',ev=>{ const t=ev.target; if(!t||!t.dataset||!t.closest) return; if(t.dataset.ent&&t.closest('[data-insc]')) lerEnt(t); else if(t.dataset.cav&&caLerVelas()){ PEND[t.dataset.cav.split('|')[0]]=1; DIRTY=true; } });
/* No iPhone, no iPad e no Safari, tocar num botão não tira o cursor da caixa e o «change» não chega a acontecer: lê-se antes de qualquer toque ter efeito */
document.addEventListener('click',()=>{ if(!document.querySelector('[data-insc],[data-cav]')) return; readEntryInputs(); if(caLerVelas()){ PEND[CRU?CLS_ORC:V.cls]=1; DIRTY=true; } },true);
const nascPend=()=>Object.values(S.entries||{}).flatMap(L=>(L||[]).filter(e=>e&&'_nasc' in e));
const pendTxt=()=>{ const L=Object.keys(PEND).filter(c=>cls(c)).map(c=>cls(c).name); return L.length?`<div class="msg warn">Tem alterações por gravar${CRU?'':' em '+esc(L.join(', '))}. Carregue em «Gravar${CRU?'':' inscritos'}» para as guardar${L.length>1?' todas':''}.</div>`:''; };
/* Ao tirar uma linha do meio da folha, a seguinte não passa a empatar com a que ficava antes */
function soltaEmpate(E,l){ const i=E.lines.indexOf(l), s=E.lines[i+1]; if(i>=0&&s&&s.tie&&!l.tie) s.tie=false; }
function renumber(clsId,stageId){ racesOf(clsId,stageId).forEach((r,i)=>r.n=i+1); }
function askConfirm(txt,fn){ V.pendingConfirm=fn; const d=document.createElement('div'); d.className='dlg'; d.id='dlg';
  d.innerHTML=`<div class="card" role="dialog" aria-modal="true"><p>${esc(txt)}</p><div class="row"><button class="pri" data-act="dlgok">Sim</button><button data-act="dlgno">Cancelar</button></div></div>`; document.body.append(d); }
function closeDlg(){ $('#dlg')?.remove(); }

/* ---------- Instruções de Regata por etapa (editor) ----------
   Parte 1 e Anexo B (percursos) vêm fixos de ir-modelo.pdf (tirados do Word da ARVS). O clube preenche só a Parte 2.
   Circuito: rascunho → submetido → aprovado e publicado (ARVS ou PCR da etapa) ou devolvido com o motivo.
   Depois de publicadas, as alterações saem como aditamentos numerados, pelo mesmo circuito.
   Rascunhos e mapa ficam no servidor (privados); só o PDF aprovado e o aviso são públicos. */
const IR={m:{}, pdf:null};
/* IR: ARVS, clube organizador e PCR preparam tudo; os restantes nomeados (CR/CP) só aditamentos às IR já publicadas */
const gereIR=st=>!!CAP.code&&!!st&&(isAdmin()||orgDe(st)||cargoEm(st)==='PCR');
const podeEditarIR=st=>gereIR(st)||(!!CAP.code&&!!st&&!!cargoEm(st)&&S.docs.some(d=>d.stage===st.id&&d.type==='Instruções de Regata'));
/* quadrado a assinalar no aditamento, conforme quem o cria */
const irPapel=st=>isAdmin()?'AO':/CR$/.test(cargoEm(st))?'CR':/CP$/.test(cargoEm(st))?'CP':'AO';
const podeAprovarIR=st=>!!CAP.code&&!!st&&(isAdmin()||cargoEm(st)==='PCR');
const podeAviso=st=>!!CAP.code&&!!st&&(isAdmin()||orgDe(st)||!!cargoEm(st));
const temAvctab=()=>!!CAP.gas&&S.stages.some(podeAviso);
const temIRtab=()=>!!CAP.gas&&S.stages.some(podeEditarIR);
const irCopia=o=>JSON.parse(JSON.stringify(o));
const IR_MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const IR_URL='https://campeonatoalgarve.github.io/velaligeira/';
const irDM=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d.slice(8)+'/'+d.slice(5,7):'(data a definir)';
const irHoraTxt=h=>/^\d{2}:\d{2}$/.test(h||'')?(h.endsWith(':00')?h.slice(0,2)+' horas':h.replace(':','h')):(h||'(hora a definir)');
function irDatasTxt(a,b){ const p=d=>/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||''), x=p(a), y=p(b);
  const um=m=>`**${+m[3]} de ${IR_MESES[+m[2]-1]} de ${m[1]}**`;
  if(!x) return 'em **(datas a definir)**';
  if(!y||a===b) return 'no dia '+um(x);
  if(x[1]===y[1]&&x[2]===y[2]) return `entre os dias **${+x[3]}** e **${+y[3]} de ${IR_MESES[+y[2]-1]} de ${y[1]}**`;
  return `entre os dias ${um(x)} e ${um(y)}`; }
function irDatasDaEtapa(st){ const t=String(st.dates||'').toLowerCase(), ano=(t.match(/20\d\d/)||[])[0]||String(stageYear(st)||'');
  const mi=IR_MESES.findIndex(m=>t.includes(m.slice(0,3))), n=(t.replace(/20\d\d/g,'').match(/\d{1,2}/g)||[]);
  const mn=mi>=0?mi+1:0, iso=d=>mn&&ano&&d?`${ano}-${String(mn).padStart(2,'0')}-${String(d).padStart(2,'0')}`:'';
  return [iso(n[0]),iso(n[1])]; }
/* Valores iniciais: os do Word das IR de Lagos; nas outras etapas ficam por preencher o que é próprio de Lagos. */
function irDefeito(st){
  const lagos=/lagos/i.test(st.name), clube=st.club?clubName(st.club):'', sede='na sede do '+(clube||'Clube'), [d1,d2]=irDatasDaEtapa(st);
  return {clube, apoios:lagos?'do Município de Lagos, Centro Náutico Sopromar, Marina de Lagos e MultiServiços':'',
    campo:lagos?'Baía de Lagos':'', localidade:st.name, dia1:d1, dia2:d2,
    quadro:`O quadro oficial de avisos é o da página do campeonato (${IR_URL}). Os avisos aos concorrentes serão aí publicados e partilhados no grupo WhatsApp criado para a prova.`,
    mastro:'no mastro de sinais localizado na sede do Clube', minSR:'45', minD:'45',
    programa:[{dia:'1',hora:'13:00',classes:'Todas as Classes',oque:'Sinal de Advertência para 1ª Regata do dia'},{dia:'2',hora:'12:00',classes:'Todas as Classes',oque:'Sinal de Advertência para 1ª Regata do dia'}],
    dia2Depois:false, reuniao:'Será realizada uma reunião de treinadores no 1º dia de regatas 2 horas antes do Sinal de Advertência para a 1ª Regata do dia',
    regatas:[{classes:'Todas as classes',n:'5'}], ultimaAdv:'15:30', minProtesto:'60',
    bandeiras:[{c:'Optimist Infantil',b:'Bandeira da Classe Optimist com fundo Amarelo'},{c:'Optimist Juvenil',b:'Bandeira da classe Optimist com fundo Branco'},{c:'Laser Pico / Solo / Bic Techno',b:'Bandeira Q do C.I.S.'},{c:'ILCA 4 / Laser 4.7',b:'Bandeira da classe Laser com fundo Amarelo'},{c:'ILCA 6 / Laser Radial',b:'Bandeira da classe Laser com Fundo Branco'}],
    balizas:[{b:'Largada',f:'Cónica',c:'Vermelha'},{b:'Rondagem',f:'Cónica',c:'Amarela'},{b:'Chegada',f:'Esférica com Bandeira Azul',c:'Vermelha'},{b:'Nova Baliza',f:'Esférica',c:'Rosa'}],
    bandLargada:'Laranja', bandChegada:'azul',
    tempos:[{c:'Optimist',lim:'60',b1:'20',alvo:'35'},{c:'Restantes Classes',lim:'60',b1:'15',alvo:'35'}],
    secretaria:lagos?'na sede do Clube de Vela de Lagos':sede, sala:lagos?'na sede do Clube de Vela de Lagos':sede,
    barcos:'Galhardete do clube', premios:'tal como definido no Anúncio de Regatas', extra:'', mapa:lagos?'lagos':''};
}
/* Texto da Parte 2: serve a pré-visualização, o PDF e a lista de alterações dos aditamentos. **entre asteriscos** = negrito. */
const IR_CAP={2:'AVISOS AOS CONCORRENTES',4:'SINAIS FEITOS EM TERRA',5:'PROGRAMA DE REGATAS',6:'BANDEIRAS DE CLASSE',9:'BALIZAS',10:'LARGADA',12:'CHEGADA',14:'TEMPOS LIMITE E TEMPOS ALVO',15:'PROTESTOS E PEDIDOS DE REPARAÇÃO',16:'PONTUAÇÃO',21:'BARCOS OFICIAIS',25:'PRÉMIOS'};
const irB=v=>{ const t=String(v==null?'':v).replace(/\*\*/g,'').trim(); return '**'+(t||'(por preencher)')+'**'; };
const irFim=t=>String(t||'').trim().replace(/\.+$/,'');
function irSecoes(d,st){
  const P=text=>({t:'p',text}), T=(head,rows)=>({t:'tab',head,rows}), L=[];
  const add=(num,...blocos)=>L.push({num,blocos});
  add('pre',P(`A **Federação Portuguesa de Vela** e a **Associação Regional de Vela Sul** estabelecem estas Instruções de Regata para o **Campeonato do Algarve ${S.season} – Etapa ${st.name}**, organizada pelo(a) ${String(d.clube||'(clube)').trim()}${irFim(d.apoios)?' **com o apoio '+irFim(d.apoios)+'**':''}, que será disputada ${irDatasTxt(d.dia1,d.dia2)}, no campo de regatas ${irB(d.campo)}, ${String(d.localidade||st.name).trim()}.`));
  add('2.1',P(String(d.quadro||'').trim()));
  add('4.1',P(`Os sinais feitos em terra serão expostos ${irB(irFim(d.mastro))}.`));
  add('4.2',P(`Quando a bandeira SR é exposta em terra “1 minuto” é substituído por “não inferior a ${irB(d.minSR+' minutos')}” no sinal de regata SR.`));
  add('4.3',P(`A bandeira “D” com um sinal sonoro significa: “O sinal de advertência será feito dentro de não menos de ${irB(d.minD+' minutos')} depois da bandeira “D” ter sido exposta. Pede-se aos concorrentes que permaneçam em terra até ser efetuado este sinal.”`));
  const prog=(d.programa||[]).map(r=>{ const data=r.dia==='2'?d.dia2:d.dia1; return [irDM(data)+(r.dia==='2'&&d.dia2Depois?' – hora a anunciar no final do 1.º dia':' às '+irHoraTxt(r.hora)),r.classes,r.oque]; });
  add('5.1',P('Programa:'),T(['Data e hora','Classe(s)','Acontecimento'],prog),
    ...(d.dia2Depois?[P('A hora do sinal de advertência para a 1.ª regata do 2.º dia será publicada no Quadro Oficial de Avisos no final do 1.º dia.')]:[]),
    ...(irFim(d.reuniao)?[P(irB('*'+irFim(d.reuniao)+'.'))]:[]));
  add('5.2',P('Número de regatas:'),T(['Classe(s)','Total de regatas previstas'],(d.regatas||[]).map(r=>[r.classes,r.n])));
  add('5.4',P(`No último dia de prova, nenhum sinal de advertência será exposto depois das ${irB(String(d.ultimaAdv||'').replace(':','h'))}.`));
  add('6.1',P('As bandeiras de classe serão:'),T(['Classe(s)','Bandeira da Classe'],(d.bandeiras||[]).map(r=>[r.c,r.b])));
  add('9.1',P('As balizas serão:'),T(['Balizas','Forma','Cor'],(d.balizas||[]).map(r=>[r.b,r.f,r.c])));
  add('10.1',P(`A linha de largada será estabelecida entre ${irB(`um mastro identificado por uma bandeira ${d.bandLargada}, colocado no barco de sinais da comissão de regatas e a baliza de largada`)}.`));
  add('10.4',P(`De modo a alertar os concorrentes que uma sequência de largada irá iniciar-se brevemente, ${irB(`será exposta a bandeira ${String(d.bandLargada||'').toLowerCase()}, com um sinal sonoro, pelo menos 5 minutos antes do sinal de advertência`)}.`));
  add('10.5',P('**Serão utilizados os seguintes procedimentos de largada (altera a RRV 26), com a sequência:**'),T(['Minutos antes do sinal de Largada','Sinal Visual','Sinal Sonoro','Significado'],
    [['3','Bandeira da Classe','Um','Sinal de advertência'],['2','P, I, Z, Z com I, U ou Bandeira Negra','Um','Sinal de preparação'],['1','Bandeira de preparação recolhida','Um longo','Um minuto'],['0','Bandeira da classe recolhida','Um','Sinal de Largada']]));
  add('12.1',P(`A linha de chegada será estabelecida entre ${irB(`um mastro identificado por uma bandeira ${d.bandChegada}, colocado num barco da comissão de regatas e a baliza de chegada`)}.`));
  add('14.1',P('Os tempos limite e os tempos alvo são os seguintes:'),T(['Classe','Tempo limite (min)','Tempo limite Baliza 1 (min)','Tempo Alvo Regata (min)'],(d.tempos||[]).map(r=>[r.c,r.lim,r.b1,r.alvo])));
  add('15.2',P(`Os protestos, os pedidos de reparação ou de reabertura e todos os restantes pedidos e declarações às comissões são apresentados através da página do campeonato (${IR_URL}), dentro do tempo limite apropriado. Em caso de falha informática ou de outro motivo válido, podem ser entregues na secretaria da regata, localizada ${irFim(d.secretaria)||'(por preencher)'}, onde também podem ser obtidos os boletins de protesto.`));
  add('15.3',P(`O tempo limite para protestar será de ${irB((d.minProtesto==null?'60':d.minProtesto)+' minutos')} após o último barco dessa classe ter chegado na última regata do dia ou após a Comissão de Regatas assinale que não se realizarão mais regatas no dia, o que for mais tarde. A indicação da hora limite para protestar será afixada no quadro de avisos.`));
  add('15.4',P(`As notificações serão afixadas não mais tarde que 30 minutos após o tempo limite para protestar, para informar os concorrentes sobre as audiências nas quais eles são uma parte ou para as quais foram indicados como testemunha e do horário das mesmas. As audiências terão lugar na sala de protestos situada ${irFim(d.sala)||'(por preencher)'}.`));
  add('16.1',P('Para constituir uma série, é necessário completar **1** regata.'));
  add('21.1',P(`Os barcos oficiais serão identificados com ${irB(irFim(d.barcos))}.`));
  add('25.1',P(`Os prémios serão atribuídos ${irB(irFim(d.premios))}.`));
  if(String(d.extra||'').trim()) add('extra',...String(d.extra).trim().split(/\n+/).map(P));
  return L;
}
const irNomeSec=n=>n==='pre'?'Preâmbulo':n==='extra'?'Instruções adicionais':'Instrução '+n;
/* Diferenças entre o que está em vigor e o que se vai aprovar */
function irAlteracoes(antes,depois,st){
  const A=new Map(irSecoes(antes,st).map(s=>[s.num,s])), B=irSecoes(depois,st), out=[];
  B.forEach(s=>{ const a=A.get(s.num); if(!a||JSON.stringify(a.blocos)!==JSON.stringify(s.blocos)) out.push({num:s.num,blocos:s.blocos,antes:a?a.blocos:null,novo:!a}); A.delete(s.num); });
  A.forEach(s=>out.push({num:s.num,fora:true}));
  return out;
}
const irMinOk=x=>{ const n=Number(String(x).trim()); return Number.isInteger(n)&&n>0&&n<=600; };
function irFalta(d){
  const f=[], v=x=>!String(x||'').trim();
  [['clube','nome do clube organizador'],['campo','campo de regatas'],['dia1','data do 1.º dia'],['quadro','quadro de avisos'],['mastro','local dos sinais em terra'],['minSR','minutos da bandeira SR'],['minD','minutos da bandeira D'],['ultimaAdv','hora limite do último dia'],['secretaria','local da secretaria'],['sala','sala de protestos'],['barcos','barcos oficiais'],['premios','prémios']].forEach(([k,n])=>{ if(v(d[k])) f.push(n); });
  if(!irMinOk(d.minProtesto==null?'60':d.minProtesto)) f.push('tempo limite para protestar (minutos)');
  if(!(d.programa||[]).length) f.push('programa');
  else if(d.programa.some(r=>!(r.dia==='2'&&d.dia2Depois)&&v(r.hora))) f.push('horas do programa');
  if((d.programa||[]).some(r=>r.dia==='2')&&v(d.dia2)) f.push('data do 2.º dia');
  [['regatas','número de regatas'],['bandeiras','bandeiras de classe'],['balizas','balizas'],['tempos','tempos limite']].forEach(([k,n])=>{ if(!(d[k]||[]).length||d[k].some(r=>Object.values(r).some(v))) f.push(n); });
  if(!d.mapa) f.push('mapa da área de regata');
  return f;
}

/* ---- servidor ---- */
function irEstado(stId){ return IR.m[stId]||(IR.m[stId]={lido:false,busy:'',rec:null,dados:null,mapaB64:null,novoMapa:false,dirty:false,err:''}); }
/* Dados da época anterior que passam para a nova: tudo menos as datas e o texto extra daquele ano. */
function irHerdado(dados){ const d=irCopia(dados||{}); delete d.dia1; delete d.dia2; delete d.extra; return d; }
async function irLer(st){
  const E=irEstado(st.id); if(E.busy) return; E.busy='ler';
  try{ const r=JSON.parse(await gasCall('irLer',CAP.code||'',st.id));
    if(!r.ok) E.err=r.code==='fn'?'O servidor ainda não tem o editor das Instruções de Regata (falta implementar a versão nova no Apps Script).':r.code==='denied'?'Sem permissão para esta etapa, ou a sessão expirou.':'Não foi possível ler ('+r.code+').';
    else { E.rec=r.ir||null; E.dados=Object.assign(irDefeito(st),r.ir?irCopia(r.ir.dados):r.base?irHerdado(r.base.dados):{}); E.mapaB64=r.mapa||null; E.base=!r.ir&&r.base?r.base.epoca:''; E.novoMapa=!!(E.base&&E.mapaB64&&E.dados.mapa==='imagem'); E.dirty=false; E.err=''; }
  }catch(e){ E.err='Não foi possível ler: '+String(e&&e.message||e); }
  E.lido=true; E.busy=''; render();
}
const IR_ERROS={denied:'Sem permissão, ou a sessão expirou.',ver:'Outra pessoa alterou estas IR entretanto. Carregue em «Recarregar».',estado:'O estado destas IR mudou entretanto. Carregue em «Recarregar».',mapa:'O mapa é demasiado grande.',tamanho:'O PDF é demasiado grande.',numero:'Foi publicado outro aditamento entretanto. Carregue em «Recarregar».',semalteracoes:'Não há alterações em relação às IR em vigor.',hora:'Indique a hora.'};
async function irPedir(st,fn,args,okTxt){
  const E=irEstado(st.id); E.busy=fn; V.msg=['warn','A gravar…']; render();
  let r; try{ r=JSON.parse(await gasCall(fn,CAP.code||'',st.id,...args)); }catch(e){ r={ok:false,code:'erro',msg:String(e&&e.message||e)}; }
  E.busy='';
  if(r.ok) V.msg=okTxt?['ok',okTxt]:null; else V.msg=['err',IR_ERROS[r.code]||'Não foi possível ('+(r.msg||r.code)+').'];
  render(); return r;
}
async function irGravar(st,silencio){
  const E=irEstado(st.id);
  const r=await irPedir(st,'irGravar',[E.dados,E.rec?E.rec.ver:0,E.novoMapa?E.mapaB64:null],silencio?'':'Rascunho guardado. Ainda não está público.');
  if(r.ok){ E.rec=r.ir; E.dados=irCopia(r.ir.dados); E.novoMapa=false; E.dirty=false; render(); }
  return r.ok;
}
async function irSubmeter(st){
  const E=irEstado(st.id), falta=irFalta(E.dados);
  if(falta.length){ V.msg=['err','Falta preencher: '+falta.join(', ')+'.']; render(); return; }
  if(E.rec&&E.rec.pub&&!irAlteracoes(E.rec.pub.dados,E.dados,st).length&&E.rec.pub.dados.mapa===E.dados.mapa&&!E.novoMapa&&E.rec.mapaId===E.rec.pub.mapaId){ V.msg=['err',IR_ERROS.semalteracoes]; render(); return; }
  if((E.dirty||!E.rec)&&!await irGravar(st,true)) return;
  if(E.rec&&E.rec.pub){ askConfirm(`Publicar o Aditamento n.º ${irProxAdit(st)} da etapa ${st.name}? Fica logo público, sem aprovação.`,()=>irAprovar(st,true)); return; }
  const r=await irPedir(st,'irSubmeter',[E.rec.ver],'Submetido. Aguarda aprovação da ARVS ou do Presidente da Comissão de Regatas.');
  if(r.ok){ E.rec=r.ir; render(); }
}
const irMapaMudou=E=>!!(E.rec&&E.rec.pub)&&(E.rec.mapaId!==E.rec.pub.mapaId||E.dados.mapa!==E.rec.pub.dados.mapa||E.novoMapa);
const irProxAdit=st=>(S.docs||[]).filter(d=>d.stage===st.id&&d.type==='Aditamento').reduce((m,d)=>Math.max(m,+d.n||0),0)+1;
function irResumo(alt,mapa){ const n=alt.filter(a=>/^\d/.test(a.num)).map(a=>a.num), p=[];
  if(alt.some(a=>a.num==='pre')) p.push('o preâmbulo');
  if(n.length) p.push((n.length>1?'as instruções ':'a instrução ')+n.join(', '));
  if(alt.some(a=>a.num==='extra')) p.push('as instruções adicionais');
  if(mapa) p.push('o Anexo A (campos de regata)');
  return p.length?'Altera '+p.join(', ').replace(/, ([^,]*)$/,' e $1')+'.':''; }
async function irAprovar(st,direto){
  const E=irEstado(st.id); if(!E.rec||(!direto&&E.rec.estado!=='submetido')) return;
  V.msg=['warn','A criar o PDF…']; E.busy='pdf'; render();
  try{
    await recarregarEstado();
    const adit=!!E.rec.pub, n=adit?irProxAdit(st):0, alt=adit?irAlteracoes(E.rec.pub.dados,E.rec.dados,st):[], mm=irMapaMudou(E);
    const bytes=await irPdf(st,E,{aditamento:n,alteracoes:alt,mapaMudou:mm,aprovado:`${CAP.me||''} (${isAdmin()?'ARVS':'Presidente da Comissão de Regatas'})`,assina:CAP.me||'',cargo:isAdmin()?'ARVS':CARGOS[cargoEm(st)]||'Clube organizador',papel:direto?irPapel(st):(E.rec.sub||{}).papel});
    E.busy='';
    const r=await irPedir(st,'irPublicar',[E.rec.ver,u8b64(bytes),n,adit?irResumo(alt,mm):''],adit?`${direto?'Publicado':'Aprovado'}: Aditamento n.º ${n} publicado nos documentos e no quadro de avisos.`:'Aprovadas: Instruções de Regata publicadas nos documentos e no quadro de avisos.');
    if(r.ok){ E.rec=r.ir; E.dados=irCopia(r.ir.dados); await recarregarEstado(); render(); }
  }catch(e){ E.busy=''; V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; render(); }
}
/* hora do 2.º dia: sai logo como aditamento numerado (instrução 5.1), sem aprovação */
async function irPublicarHora(st,h){
  const E=irEstado(st.id), d=E.rec.pub.dados;
  V.msg=['warn','A criar o PDF…']; E.busy='pdf'; render();
  try{
    await recarregarEstado();
    const n=irProxAdit(st), dia2=(d.programa||[]).filter(r=>r.dia==='2'), adv=dia2.filter(r=>/advert/i.test(r.oque));
    const rows=(adv.length?adv:dia2.length?dia2.slice(0,1):[{classes:'Todas as Classes',oque:'Sinal de Advertência para 1ª Regata do dia'}]).map(r=>[irDM(d.dia2)+' às '+irHoraTxt(h),r.classes,r.oque]);
    const bytes=await irPdf(st,E,{aditamento:n,alteracoes:[{num:'5.1',blocos:[{t:'t',head:['','',''],rows,solta:true}],antes:null}],assina:CAP.me||'',cargo:isAdmin()?'ARVS':CARGOS[cargoEm(st)]||'Clube organizador',papel:irPapel(st)});
    E.busy='';
    const r=await irPedir(st,'irHora',[h,u8b64(bytes),n],`Publicado o Aditamento n.º ${n} nos documentos e no quadro de avisos.`);
    if(r.ok){ E.rec=r.ir; await recarregarEstado(); render(); }
  }catch(e){ E.busy=''; V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; render(); }
}
async function irPrever(st){
  /* se o navegador descarrega os PDF em vez de os mostrar, não abrir separador (ficava em branco) */
  const E=irEstado(st.id), w=navigator.pdfViewerEnabled===false?null:window.open('','_blank'); V.msg=['warn','A criar a pré-visualização…']; render();
  try{ const adit=!!(E.rec&&E.rec.pub);
    const bytes=await irPdf(st,E,{aditamento:adit?irProxAdit(st):0,alteracoes:adit?irAlteracoes(E.rec.pub.dados,E.dados,st):[],mapaMudou:irMapaMudou(E),papel:E.rec&&E.rec.estado==='submetido'?(E.rec.sub||{}).papel:irPapel(st),previa:true});
    const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    if(w) w.location=url; else { const a=document.createElement('a'); a.href=url; a.download='IR_previsualizacao.pdf'; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(()=>URL.revokeObjectURL(url),600000); V.msg=w?null:['ok','Pré-visualização descarregada: IR_previsualizacao.pdf.']; }
  catch(e){ if(w) w.close(); V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; }
  render();
}

/* ---- PDF ---- */
const irWin=s=>String(s==null?'':s).replace(/[‑‒]/g,'-').replace(/[^\n\x20-\x7e\xa0-\xff–—‘’“”•…€]/g,'');
function irLibs(){ if(!IR.pdf) IR.pdf=(async()=>{
    const jsPDF=await pdfLib();
    if(!window.PDFLib) await loadScript(['https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js','https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js']);
    if(MOD==='cru') return {jsPDF};
    const f=async n=>{ const r=await fetch(n,{cache:'no-cache'}); if(!r.ok) throw new Error(n+' '+r.status); return new Uint8Array(await r.arrayBuffer()); };
    const [modelo,cab,rod,mapaLagos]=await Promise.all(['ir-modelo.pdf','ir-cabecalho.jpg','ir-rodape.jpg','ir-mapa-lagos.jpg'].map(f));
    return {jsPDF,modelo,cab,rod,mapaLagos}; })().catch(e=>{ IR.pdf=null; throw e; });
  return IR.pdf; }
/* parágrafo com negritos (**…**), com mudança de página; devolve o novo y (mm) */
function irPara(doc,ctx,text,x,w,size,center){
  doc.setFontSize(size); const lh=size*0.43;
  const palavras=[]; irWin(text).split('**').forEach((seg,i)=>seg.split(/(\s+)/).forEach(p=>{ if(!p) return; if(/^\s+$/.test(p)) palavras.push({sp:true}); else if(/https?:/.test(p)) p.split(/(?<=\/)(?!\/)/).forEach((q,j)=>{ if(j) palavras.push({br:true}); palavras.push({p:q,b:i%2===1}); }); else palavras.push({p,b:i%2===1}); }));
  const larg=o=>{ doc.setFont('helvetica',o.b?'bold':'normal'); return doc.getTextWidth(o.p); };
  doc.setFont('helvetica','normal'); const esp=doc.getTextWidth(' ');
  const linhas=[]; let l=[], lw=0, sp=false, br=false; /* br: um endereço pode mudar de linha depois de uma barra */
  palavras.forEach(o=>{ if(o.sp){ sp=true; return; } if(o.br){ br=true; return; }
    let ow=larg(o); const add=(l.length&&sp?esp:0)+ow;
    if(l.length&&(sp||br)&&lw+add>w){ linhas.push({l,lw}); l=[]; lw=0; }
    const gap=l.length&&sp?esp:0;
    if(ow>w){ doc.setFont('helvetica',o.b?'bold':'normal'); doc.splitTextToSize(o.p,w).forEach(t=>{ if(l.length){ linhas.push({l,lw}); } const q={p:t,b:o.b,g:0}; l=[q]; lw=larg(q); }); }
    else { l.push({p:o.p,b:o.b,g:gap}); lw+=gap+ow; }
    sp=false; br=false; });
  if(l.length) linhas.push({l,lw});
  linhas.forEach((ln,i)=>{ ctx.cabe(lh); let cx=center?x+(w-ln.lw)/2:x; const n=ln.l.filter(o=>o.g).length, extra=!center&&n&&i<linhas.length-1?(w-ln.lw)/n:0; ln.l.forEach(o=>{ cx+=o.g?o.g+extra:0; doc.setFont('helvetica',o.b?'bold':'normal'); doc.setFontSize(size); doc.text(o.p,cx,ctx.y); cx+=doc.getTextWidth(o.p); }); ctx.y+=lh; });
}
function irTabela(doc,ctx,b,x,w){
  doc.autoTable({head:[b.head.map(irWin)],body:b.rows.map(r=>r.map(irWin)),startY:ctx.y-2,margin:{left:x,right:210-x-w,top:20,bottom:43},theme:'grid',
    styles:{font:'helvetica',fontSize:8.5,cellPadding:1.1,halign:'center',valign:'middle',textColor:[0,0,0],lineColor:[0,0,0],lineWidth:.15},
    headStyles:{fillColor:[255,255,255],textColor:[0,0,0],fontStyle:'bold'}, rowPageBreak:'avoid'});
  ctx.y=doc.lastAutoTable.finalY+4.5;
}
function irCaixa(doc,ctx,linhas,size){
  const h=linhas.length*size*0.5+3; ctx.cabe(h); doc.setFillColor(191,191,191); doc.setDrawColor(0); doc.setLineWidth(.2); doc.rect(15,ctx.y-4,180,h,'FD');
  doc.setFont('helvetica','bold'); doc.setFontSize(size); doc.setTextColor(0); linhas.forEach((t,i)=>doc.text(irWin(t),105,ctx.y+0.5+i*size*0.5,{align:'center'})); ctx.y+=h+3;
}
async function irPdf(st,E,op){
  const lib=await irLibs(), d=(op.previa?E.dados:E.rec.dados), {PDFDocument,StandardFonts,rgb,degrees}=window.PDFLib;
  if(op.aditamento) return irAviso(lib,st,E,d,op);
  const doc=new lib.jsPDF({unit:'mm',format:'a4'});
  const ctx={y:20, cabe(h){ if(this.y+h>254){ doc.addPage(); this.y=20; } }};
  const cabecalho=()=>{ doc.addImage(lib.cab,'JPEG',14,10,182,182*357/2150); ctx.y=50; };
  const mapa=()=>{ const img=d.mapa==='lagos'&&!E.novoMapa?lib.mapaLagos:E.mapaB64?'data:image/jpeg;base64,'+E.mapaB64:null; if(!img) return;
    doc.addPage(); ctx.y=20; irCaixa(doc,ctx,['ANEXO A','CAMPOS DE REGATA'],13);
    const ip=doc.getImageProperties(img); let w=180, h=w*ip.height/ip.width; if(h>252-ctx.y){ h=252-ctx.y; w=h*ip.width/ip.height; }
    doc.addImage(img,'JPEG',105-w/2,ctx.y,w,h); };
  cabecalho();
  const bloco=(b,x,w)=>{ if(b.t==='p'){ irPara(doc,ctx,b.text,x,w,10); ctx.y+=1.6; } else irTabela(doc,ctx,b,x,w); };
  {
    irPara(doc,ctx,'**Parte 2**',15,180,14,true); ctx.y+=.8; irPara(doc,ctx,`**Campeonato do Algarve ${S.season} – Etapa ${st.name}**`,15,180,13,true); ctx.y+=3;
    irCaixa(doc,ctx,['A Parte 2 contém todos os elementos específicos da prova e completa ou altera o conteúdo da Parte 1'],9);
    let cap=0;
    irSecoes(d,st).forEach(s=>{ if(s.num==='pre') return; const g=parseInt(s.num,10)||28;
      if(g!==cap){ cap=g; ctx.y+=2; ctx.cabe(16); irPara(doc,ctx,`**${g}. ${IR_CAP[g]||'INSTRUÇÕES ADICIONAIS'}**`,15,180,10); ctx.y+=1; }
      ctx.cabe(s.blocos.length>1?22:10);
      if(s.num!=='extra'){ doc.setFont('helvetica','bold'); doc.setFontSize(10); doc.text(s.num+'.',18,ctx.y); }
      s.blocos.forEach(b=>bloco(b,29,166)); });
  }
  ctx.y+=8; ctx.cabe(12); const quando=new Date().toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  irPara(doc,ctx,'**A Comissão de Regatas**',15,180,10); if(op.aprovado) irPara(doc,ctx,`Aprovado por ${op.aprovado} em ${quando}.`,15,180,9);
  mapa();
  const nParte2=doc.internal.getNumberOfPages();

  const modelo=await PDFDocument.load(lib.modelo), meio=await PDFDocument.load(doc.output('arraybuffer')), out=await PDFDocument.create();
  const F=await out.embedFont(StandardFonts.Helvetica), FB=await out.embedFont(StandardFonts.HelveticaBold);
  const junta=async(src,idx)=>{ (await out.copyPages(src,idx)).forEach(p=>out.addPage(p)); };
  await junta(modelo,[0,1,2,3]);
  await junta(meio,meio.getPageIndices());
  await junta(modelo,[4]);
  await patPaginaIR(out,st,F,FB,rgb);
  const pags=out.getPages(), dir=(p,t,y,f,s)=>p.drawText(irWin(t),{x:553-f.widthOfTextAtSize(irWin(t),s),y,size:s,font:f,color:rgb(0,0,0)});
  const rod=await out.embedJpg(lib.rod);
  pags.forEach((p,i)=>{ p.drawImage(rod,{x:42.8,y:29,width:54*399/387,height:54});
    const doMeio=i>=4&&i<4+nParte2;
    if(doMeio) dir(p,'CONSELHO DE ARBITRAGEM REGIONAL – ASSOCIAÇÃO REGIONAL DE VELA DO SUL',67,F,8);
    dir(p,`PROVA DO CAMPEONATO DO ALGARVE ${S.season}`,55,FB,8); dir(p,`Página ${i+1} de ${pags.length}`,44,F,7);
    if(op.previa) p.drawText('PRÉ-VISUALIZAÇÃO – NÃO APROVADO',{x:105,y:210,size:28,font:FB,color:rgb(.8,.1,.1),opacity:.22,rotate:degrees(45)}); });
  pags[0].drawImage(await out.embedJpg(lib.cab),{x:39.7,y:842-48-516*357/2150,width:516,height:516*357/2150});
  irPreambulo(pags[0],irSecoes(d,st)[0].blocos[0].text,F,FB,rgb);
  return out.save();
}
/* Logótipo do clube em PNG (o jsPDF não aceita todos os formatos) */
function irLogoPng(src){ return new Promise(ok=>{ if(!src) return ok(null); const im=new Image(); im.crossOrigin='anonymous';
  im.onload=()=>{ try{ const c=document.createElement('canvas'), k=Math.min(1,600/Math.max(im.width,im.height)); c.width=Math.round(im.width*k)||300; c.height=Math.round(im.height*k)||300; c.getContext('2d').drawImage(im,0,0,c.width,c.height); ok({url:c.toDataURL('image/png'),w:c.width,h:c.height}); }catch(e){ ok(null); } };
  im.onerror=()=>ok(null); im.src=src; }); }
/* Do que mudou numa instrução, só as linhas e frases novas (se desapareceu alguma linha de um quadro, vai o quadro inteiro). */
function irSoNovo(a){
  const velhos=a.antes||[], tabs=velhos.filter(b=>b.t==='tab'), frases=new Set(velhos.filter(b=>b.t==='p').map(b=>b.text)); let k=0; const out=[];
  (a.blocos||[]).forEach(b=>{ if(b.t==='p'){ if(!frases.has(b.text)) out.push(b); return; }
    const v=tabs[k++], tinha=new Set((v?v.rows:[]).map(r=>JSON.stringify(r))), novas=b.rows.filter(r=>!tinha.has(JSON.stringify(r)));
    if(v&&b.rows.length<v.rows.length) out.push(b); else if(novas.length) out.push({t:'tab',head:b.head,rows:novas,solta:true}); });
  return out.length?out:(a.blocos||[]);
}
/* Aditamento no formato de «Aviso aos Concorrentes» */
async function irAviso(lib,st,E,d,op){
  const doc=new lib.jsPDF({unit:'mm',format:'a4'}), logo=await irLogoPng(st.club&&Object.assign({},LOGO_BASE,S.logos||{})[st.club]), arvs=await irLogoPng('https://campeonatoalgarve.github.io/velaligeira/logo-arvs.png');
  const B=(t,x,y,size,al,estilo='bold')=>{ doc.setFont('helvetica',estilo); doc.setFontSize(size); doc.text(irWin(t),x,y,al?{align:al}:undefined); };
  doc.setDrawColor(0); doc.setTextColor(0); doc.setLineWidth(.25);
  const poe=(l,cx,cy,maxW,maxH)=>{ if(!l) return; const k=Math.min(maxW/l.w,maxH/l.h), w=l.w*k, h=l.h*k; doc.addImage(l.url,'PNG',cx-w/2,cy-h/2,w,h); };
  poe(arvs,37,42,46,30); poe(logo,177,42,32,32);
  { const nm=doc.setFont('helvetica','bold').setFontSize(19).splitTextToSize(irWin(st.name),88).slice(0,2); if(nm.length<2) B('Campeonato do Algarve',109,40,19,'center'); nm.forEach((x,i)=>B(x,109,nm.length<2?52:40+i*10,19,'center')); }
  const marca={CP:1,CR:2}[op.papel]||0; ['Autoridade Organizadora','Comissão de Protestos','Comissão de Regatas'].forEach((n,i)=>{ const y=73+i*5.5; doc.rect(28,y,7.5,5.5); if(i===marca) B('x',31.75,y+3.9,11,'center'); B(n,37.5,y+4,11); });
  B('AVISO AOS',129,83,24,'center'); B('CONCORRENTES',129,98,24,'center');
  doc.setFillColor(68,114,196); doc.rect(171,73,27,26,'F'); doc.setTextColor(255); B(String(op.aditamento),184.5,91,40,'center','normal'); doc.setTextColor(0);
  B('Assunto:',25,120,11); doc.rect(45,115.2,127,6.4); B(op.livre?op.livre.assunto:'Alteração das Instruções de Regata',47,119.9,11);
  const ctx={y:130, cabe(h){ if(this.y+h>272){ doc.addPage(); this.y=22; } }};
  const bloco=b=>{ if(b.t==='p'){ irPara(doc,ctx,b.text,36,160,11); ctx.y+=2; return; }
    if(!b.solta||(b.head||[]).some(h=>String(h||'').trim())){ irTabela(doc,ctx,b,36,160); return; } /* linhas alteradas de uma tabela com cabeçalho levam sempre o cabeçalho */
    doc.autoTable({body:b.rows.map(r=>r.map(irWin)),startY:ctx.y-4,margin:{left:36,right:14,top:22,bottom:25},theme:'plain',styles:{font:'helvetica',fontSize:11,cellPadding:{top:1,bottom:1,left:0,right:3},textColor:[0,0,0]},rowPageBreak:'avoid'}); ctx.y=doc.lastAutoTable.finalY+5; };
  if(op.livre){ String(op.livre.texto||'').split(/\n+/).filter(t=>t.trim()).forEach(t=>{ irPara(doc,ctx,t.trim(),36,160,11); ctx.y+=3; }); }
  else { B('Parte 2',36,ctx.y,11); ctx.y+=8; } let cap='';
  op.alteracoes.forEach(a=>{ const g=a.num==='pre'?'Preâmbulo':a.num==='extra'?'Instruções adicionais':`${parseInt(a.num,10)}. ${IR_CAP[parseInt(a.num,10)]||''}`;
    ctx.cabe(30); if(g!==cap){ cap=g; irPara(doc,ctx,`**${g}**`,36,160,11); ctx.y+=3; }
    if(/^\d/.test(a.num)){ irPara(doc,ctx,`**${a.num}${a.num==='5.1'?' Programa':''}**${a.fora?' – eliminada.':''}`,36,160,11); ctx.y+=3; } else if(a.fora){ irPara(doc,ctx,'Eliminadas.',36,160,11); ctx.y+=3; }
    if(!a.fora) irSoNovo(a).filter(b=>!(b.t==='p'&&b.text==='Programa:')).forEach(bloco); ctx.y+=2; });
  if(op.mapaMudou){ ctx.cabe(20); irPara(doc,ctx,'**Anexo A – Campos de regata**',36,160,11); ctx.y+=3; irPara(doc,ctx,'O mapa é substituído pelo que segue em anexo.',36,160,11); }
  ctx.y+=14; ctx.cabe(16); const agora=new Date();
  if(op.assina){ B(op.assina,36,ctx.y,11,null,'normal'); ctx.y+=6; if(op.cargo){ B(op.cargo,36,ctx.y,11,null,'normal'); ctx.y+=6; } B(agora.toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric'})+' às '+agora.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}),36,ctx.y,11,null,'normal'); }
  const img=op.mapaMudou&&(d.mapa==='lagos'&&!E.novoMapa?lib.mapaLagos:E.mapaB64?'data:image/jpeg;base64,'+E.mapaB64:null);
  if(img){ doc.addPage(); const ctx2={y:20,cabe(){}}; irCaixa(doc,ctx2,['ANEXO A','CAMPOS DE REGATA'],13);
    const ip=doc.getImageProperties(img); let w=180, h=w*ip.height/ip.width; if(h>265-ctx2.y){ h=265-ctx2.y; w=h*ip.width/ip.height; }
    doc.addImage(img,'JPEG',105-w/2,ctx2.y,w,h); }
  (op.livre?op.livre.imgs||[]:[]).forEach(u=>{ doc.addPage(); const ip=doc.getImageProperties(u); let w=180, h=w*ip.height/ip.width; if(h>262){ h=262; w=h*ip.width/ip.height; } doc.addImage(u,'JPEG',105-w/2,15,w,h); });
  const PI=await patPdfLogos(st), faixa=!!(PI&&PI.onde&&PI.onde.ir&&PI.logos.length);
  const n=doc.internal.getNumberOfPages();
  for(let i=1;i<=n;i++){ doc.setPage(i); doc.setTextColor(0); if(faixa) patFaixa(doc,PI.logos,274,10); if(n>1) B(`Página ${i} de ${n}`,196,287,8,'right','normal');
    if(op.previa){ doc.saveGraphicsState(); doc.setGState(new doc.GState({opacity:.22})); doc.setTextColor(204,26,26); doc.setFont('helvetica','bold'); doc.setFontSize(28); doc.text('PRÉ-VISUALIZAÇÃO – NÃO APROVADO',38,222,{angle:45}); doc.restoreGraphicsState(); } }
  return new Uint8Array(doc.output('arraybuffer'));
}
/* Preâmbulo na 1.ª página (justificado, a acabar logo acima de «Parte 1») */
function irPreambulo(pag,text,F,FB,rgb){
  const x0=43, W=510; let size=10.5, linhas;
  for(;;){ const pal=[]; irWin(text).split('**').forEach((seg,i)=>{ seg.split(/(\s+)/).forEach(p=>{ if(!p) return; if(/^\s+$/.test(p)) pal.push(null); else pal.push({p,f:i%2?FB:F}); }); });
    const esp=F.widthOfTextAtSize(' ',size); linhas=[]; let palavra=[], l=[], lw=0;
    const fecha=()=>{ if(!palavra.length) return; const w=palavra.reduce((a,o)=>a+o.f.widthOfTextAtSize(o.p,size),0); if(l.length&&lw+esp+w>W){ linhas.push({l,lw}); l=[]; lw=0; } lw+=(l.length?esp:0)+w; l.push({s:palavra,w}); palavra=[]; };
    pal.forEach(o=>{ if(o) palavra.push(o); else fecha(); }); fecha(); if(l.length) linhas.push({l,lw});
    if(linhas.length<=6||size<=8) break; size-=.5; }
  const lh=size*1.25; let y=842-248+(linhas.length-1)*lh;
  linhas.forEach((ln,i)=>{ const esp=F.widthOfTextAtSize(' ',size), extra=i<linhas.length-1&&ln.l.length>1?(W-ln.lw)/(ln.l.length-1):0; let x=x0;
    ln.l.forEach(g=>{ g.s.forEach(o=>{ pag.drawText(o.p,{x,y,size,font:o.f,color:rgb(0,0,0)}); x+=o.f.widthOfTextAtSize(o.p,size); }); x+=esp+extra; }); y-=lh; });
}

/* ---- Avisos aos concorrentes (texto, imagens e PDF; sem aprovação) ---- */
const AVC={m:{}};
const avcEstado=id=>AVC.m[id]||(AVC.m[id]={assunto:'',texto:'',imgs:[],pdfs:[],busy:false});
function avcImagem(file){ return new Promise((ok,no)=>{ const fr=new FileReader(); fr.onerror=()=>no(new Error('Não foi possível ler a imagem.')); fr.onload=()=>{ const im=new Image(); im.onerror=()=>no(new Error('Imagem inválida.')); im.onload=()=>{ const k=Math.min(1,1800/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height); ok(c.toDataURL('image/jpeg',.82)); }; im.src=fr.result; }; fr.readAsDataURL(file); }); }
function avcPdfFicheiro(file){ return new Promise((ok,no)=>{ const fr=new FileReader(); fr.onerror=()=>no(new Error('Não foi possível ler o PDF.')); fr.onload=()=>ok({nome:file.name,b64:String(fr.result).split(',')[1]||''}); fr.readAsDataURL(file); }); }
function secAvc(filt){
  const list=S.stages.filter(s=>podeAviso(s)&&(!filt||filt(s)));
  if(!list.length) return '<div class="empty">Não tem etapas para publicar avisos.</div>';
  if(!list.some(s=>s.id===V.stage)){ const nx=nextStage(); V.stage=(nx&&list.some(s=>s.id===nx.id)?nx:list[0]).id; }
  const st=stage(V.stage), e=avcEstado(st.id), dis=e.busy?'disabled':'';
  const tabs=list.length>1&&!filt?`<div class="tabs" role="group" aria-label="Etapa">${list.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)}</button>`).join('')}</div>`:'';
  const E=MOD==='cru'?idrEstado(st.id):irEstado(st.id); if(!E.lido&&!E.err){ MOD==='cru'?idrLer(st):irLer(st); return tabs+'<p class="mute">A carregar…</p>'; }
  const pub=!E.err&&E.rec&&E.rec.pub, opts=[...(pub&&pub.dados.dia2Depois&&gereIR(st)?[['hora','Hora do 2.º dia de regatas']]:[]),...(!E.err&&(gereIR(st)||pub)?[['ir','Alteração às Instruções de Regata']]:[]),['outro','Outro assunto']];
  const tipo=opts.some(o=>o[0]===e.tipo)?e.tipo:'outro';
  const sel=`<h2 style="margin:4px 0 10px">Avisos aos concorrentes · ${esc(st.name)}</h2><div class="card" style="margin-bottom:14px"><label class="fld" style="margin:0"><span>Assunto do aviso · ${esc(st.name)}</span><select data-avc="tipo" ${dis}>${opts.map(([k,n])=>`<option value="${k}" ${k===tipo?'selected':''}>${n}</option>`).join('')}</select></label></div>`;
  if(tipo==='hora') return tabs+sel+irHoraCard(st,E);
  if(tipo==='ir') return tabs+sel+(MOD==='cru'?secIdR:secIR)(s=>s.id===st.id);
  return tabs+sel+`<div class="card">
    <p class="note">Para qualquer assunto que não seja a hora do 2.º dia nem uma alteração aos campos das Instruções de Regata: informações da Comissão de Protestos, ajustes ao programa, notas com imagem, etc. É publicado <b>logo</b>, sem aprovação, nos documentos e no Quadro Oficial de Avisos, como <b>n.º ${irProxAdit(st)}</b> (a mesma numeração dos aditamentos).</p>
    <label class="fld"><span>Assunto (título do aviso)</span><input data-avc="assunto" maxlength="80" value="${esc(e.assunto)}" placeholder="ex.: Alteração ao programa" ${dis}></label>
    <label class="fld"><span>Texto (uma linha em branco separa parágrafos; **negrito** com asteriscos duplos)</span><textarea data-avc="texto" rows="8" ${dis}>${esc(e.texto)}</textarea></label>
    <div class="grid2"><div><span class="note">Imagens (JPG ou PNG; seguem em páginas a seguir ao aviso)</span><br><input type="file" accept="image/*" multiple data-avcimg="1" ${dis}>
      ${e.imgs.map((u,i)=>`<div class="row" style="gap:8px;margin-top:6px"><img src="${u}" alt="" style="height:48px;border:1px solid #ccc"><button class="sm ghost" data-act="avcdel" data-k="imgs" data-i="${i}" aria-label="Remover imagem" ${dis}>✕</button></div>`).join('')}</div>
    <div><span class="note">PDF anexo (junta-se ao aviso)</span><br><input type="file" accept="application/pdf" multiple data-avcpdf="1" ${dis}>
      ${e.pdfs.map((f,i)=>`<div class="row" style="gap:8px;margin-top:6px"><span>${esc(f.nome)}</span><button class="sm ghost" data-act="avcdel" data-k="pdfs" data-i="${i}" aria-label="Remover PDF" ${dis}>✕</button></div>`).join('')}</div></div>
    <div class="row" style="margin-top:12px"><button data-act="avcprever" ${dis}>Pré-visualizar PDF</button><button class="pri" data-act="avcpub" ${dis}>Publicar aviso</button></div></div>`;
}
async function avcPdf(st,e,previa){
  const lib=await irLibs(), {PDFDocument}=window.PDFLib, n=irProxAdit(st);
  const base=await irAviso(lib,st,{},{},{aditamento:n,alteracoes:[],livre:{assunto:e.assunto.trim(),texto:e.texto,imgs:e.imgs},assina:previa?'':CAP.me||'',cargo:isAdmin()?'ARVS':CARGOS[cargoEm(st)]||'Clube organizador',papel:irPapel(st),previa});
  if(!e.pdfs.length) return base;
  const out=await PDFDocument.load(base);
  for(const f of e.pdfs){ let src; try{ src=await PDFDocument.load(Uint8Array.from(atob(f.b64),c=>c.charCodeAt(0))); }catch(x){ throw new Error('O PDF «'+f.nome+'» não pôde ser lido (protegido ou danificado).'); }
    (await out.copyPages(src,src.getPageIndices())).forEach(pg=>out.addPage(pg)); }
  return await out.save();
}
function avcValida(e){ if(!e.assunto.trim()) return 'Indique o assunto.'; if(!e.texto.trim()&&!e.imgs.length&&!e.pdfs.length) return 'Escreva o texto ou junte uma imagem ou um PDF.'; return ''; }
async function avcClick(a,t){
  const st=stage(V.stage); if(!st) return; const e=avcEstado(st.id);
  if(a==='avcdel'){ e[t.dataset.k].splice(+t.dataset.i,1); render(); return; }
  const erro=avcValida(e); if(erro){ V.msg=['err',erro]; render(); return; }
  if(a==='avcprever'){ const w=navigator.pdfViewerEnabled===false?null:window.open('','_blank'); V.msg=['warn','A criar a pré-visualização…']; render();
    try{ const bytes=await avcPdf(st,e,true), url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      if(w) w.location=url; else { const l=document.createElement('a'); l.href=url; l.download='Aviso_previsualizacao.pdf'; document.body.appendChild(l); l.click(); l.remove(); }
      setTimeout(()=>URL.revokeObjectURL(url),600000); V.msg=null; }
    catch(x){ if(w) w.close(); V.msg=['err','Não foi possível criar o PDF: '+String(x&&x.message||x)]; }
    render(); return; }
  if(a==='avcpub'){ askConfirm(`Publicar o Aviso n.º ${irProxAdit(st)} da etapa ${st.name}? Fica logo público, sem aprovação.`,async()=>{
    V.msg=['warn','A criar o PDF…']; e.busy=true; render();
    try{ await recarregarEstado(); const n=irProxAdit(st), bytes=await avcPdf(st,e,false);
      let r; try{ r=JSON.parse(await gasCall('irAvisoPub',CAP.code||'',st.id,u8b64(bytes),n,e.assunto.trim(),e.texto.replace(/\s+/g,' ').trim().slice(0,300))); }catch(x){ r={ok:false,code:'erro',msg:String(x&&x.message||x)}; }
      e.busy=false;
      if(r.ok){ delete AVC.m[st.id]; await recarregarEstado(); V.msg=['ok',`Publicado o Aviso n.º ${n} nos documentos e no quadro de avisos.`]; }
      else V.msg=['err',IR_ERROS[r.code]||'Não foi possível ('+(r.msg||r.code)+').']; }
    catch(x){ e.busy=false; V.msg=['err','Não foi possível criar o PDF: '+String(x&&x.message||x)]; }
    render(); }); }
}
document.addEventListener('input',ev=>{ const t=ev.target; if(t.dataset&&t.dataset.avc&&V.stage) avcEstado(V.stage)[t.dataset.avc]=t.value; });
document.addEventListener('change',async ev=>{ const t=ev.target; if(t.dataset&&t.dataset.avc==='tipo'&&V.stage){ V.msg=null; render(); return; } if(!t.dataset||!(t.dataset.avcimg||t.dataset.avcpdf)||!V.stage) return; const e=avcEstado(V.stage);
  try{ for(const f of [...t.files]){ if(t.dataset.avcimg) e.imgs.push(await avcImagem(f)); else { if(f.size>8e6) throw new Error('O PDF «'+f.name+'» é demasiado grande (máx. 8 MB).'); e.pdfs.push(await avcPdfFicheiro(f)); } } V.msg=null; }
  catch(x){ V.msg=['err',String(x&&x.message||x)]; }
  render(); });

/* ---- ecrã ---- */
const irRico=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
const irBlocoHtml=b=>b.t==='p'?`<p style="margin:4px 0">${irRico(b.text)}</p>`:`<div class="scroll" style="margin:4px 0"><table><thead><tr>${b.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r=>`<tr>${r.map(c=>`<td style="white-space:normal">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const IR_EST={rascunho:['b-prov','Rascunho'],submetido:['b-prov','Submetido – aguarda aprovação'],devolvido:['b-prov','Devolvido ao clube'],publicado:['b-conf','Publicadas']};
function irHoraCard(st,E){ const rec=E.rec, pub=rec&&rec.pub; return pub&&pub.dados.dia2Depois&&gereIR(st)?`<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">Hora do 2.º dia (${esc(irDM(pub.dados.dia2))})</h3>
    <p class="note">As IR em vigor dizem que a hora é anunciada no final do 1.º dia. Este botão publica o <b>aditamento em PDF</b> nos documentos e no Quadro Oficial de Avisos da etapa (não precisa de aprovação).${rec.hora2?` Última hora publicada: <b>${esc(rec.hora2.hora)}</b>, ${esc(quandoTxt(rec.hora2.at))}.`:''}</p>
    <div class="row"><input type="time" id="irHora2" aria-label="Hora do sinal de advertência no 2.º dia" value="${esc(E.hora2||'')}" data-irhora="1"><button class="pri" data-act="irhora2" ${E.busy?'disabled':''}>Publicar aditamento</button></div></div>`:''; }
function secIR(filt){
  const list=S.stages.filter(s=>podeEditarIR(s)&&(!filt||filt(s)));
  if(!list.length) return '<div class="empty">Não tem etapas para preparar Instruções de Regata.</div>';
  if(!list.some(s=>s.id===V.stage)){ const nx=nextStage(); V.stage=(nx&&list.some(s=>s.id===nx.id)?nx:list[0]).id; }
  const st=stage(V.stage), E=irEstado(st.id);
  const tabs=list.length>1&&!filt?`<div class="tabs" role="group" aria-label="Etapa">${list.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)}</button>`).join('')}</div>`:'';
  if(!E.lido){ irLer(st); return tabs+'<p class="mute">A carregar as Instruções de Regata…</p>'; }
  if(E.err) return tabs+`<div class="msg err">${esc(E.err)}</div><button class="sm" data-act="irrecarregar">Recarregar</button>`;
  if(!gereIR(st)&&!(E.rec&&E.rec.pub)) return tabs+'<div class="empty">Pode preparar aditamentos depois de as Instruções de Regata desta etapa serem publicadas pelo editor.</div>';
  const rec=E.rec, d=E.dados, estado=rec?rec.estado:'', fechado=estado==='submetido', pub=rec&&rec.pub, dis=fechado||E.busy?'disabled':'';
  const inp=(k,label,extra='')=>`<label class="fld"><span>${label}</span><input data-ir="${k}" value="${esc(d[k]||'')}" ${extra} ${dis}></label>`;
  const area=(k,label,rows,ph='')=>`<label class="fld"><span>${label}</span><textarea data-ir="${k}" rows="${rows}" placeholder="${esc(ph)}" ${dis}>${esc(d[k]||'')}</textarea></label>`;
  const tab=(k,cols,novo)=>`<div class="scroll"><table><thead><tr>${cols.map(c=>`<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${(d[k]||[]).map((r,i)=>`<tr>${cols.map(([f,n,tipo])=>`<td>${tipo==='dia'?`<select data-ir="${k}.${i}.${f}" data-irre="1" ${dis}><option value="1" ${r[f]==='1'?'selected':''}>1.º dia</option><option value="2" ${r[f]==='2'?'selected':''}>2.º dia</option></select>`:`<input data-ir="${k}.${i}.${f}" value="${esc(r[f]||'')}" aria-label="${esc(n)}" ${tipo==='hora'?'type="time"':''} style="width:${tipo==='num'?'5em':tipo==='hora'?'7em':'100%'};min-width:${tipo?'0':'11em'}" ${dis||(tipo==='hora'&&r.dia==='2'&&d.dia2Depois?'disabled':'')}>`}</td>`).join('')}<td><button class="sm ghost" data-act="irdel" data-k="${k}" data-i="${i}" aria-label="Remover linha" ${dis}>✕</button></td></tr>`).join('')}</tbody></table></div><button class="sm ghost" data-act="iradd" data-k="${k}" data-novo="${esc(JSON.stringify(novo))}" ${dis}>+ Linha</button>`;
  const alt=pub?irAlteracoes(pub.dados,d,st):[], mm=irMapaMudou(E), nAd=irProxAdit(st);
  const imgMapa=d.mapa==='lagos'&&!E.novoMapa?'ir-mapa-lagos.jpg':E.mapaB64?'data:image/jpeg;base64,'+E.mapaB64:'';
  const aprova=podeAprovarIR(st);

  const estadoCard=`<div class="card" style="margin-bottom:14px"><h2 style="margin-bottom:6px">Instruções de Regata · ${esc(st.name)}</h2>
    <p style="margin:0"><span class="badge ${(IR_EST[estado]||['b-none'])[0]}">${(IR_EST[estado]||['',E.base?'Por submeter (dados da época anterior)':'Por preencher (valores do modelo)'])[1]}</span>${pub?` <span class="note">IR em vigor desde ${esc(quandoTxt(pub.at))}${(rec.ads||[]).length?` · ${rec.ads.length} aditamento(s)`:''}</span>`:''}</p>
    ${!rec&&E.base?`<div class="msg warn">Já vem preenchido com o que o clube gravou na época <b>${esc(E.base)}</b>. Confirme as datas e reveja tudo antes de submeter.</div>`:''}
    ${estado==='devolvido'?`<div class="msg warn"><b>Motivo da devolução:</b> ${esc(rec.motivo||'')}</div>`:''}
    ${pub&&estado!=='submetido'?`<p class="note">As Instruções de Regata já estão publicadas. O que alterar aqui sai como <b>Aditamento n.º ${nAd}</b>, publicado logo, sem aprovação. Atenção à instrução 3.1: afixar pelo menos 2 horas antes da 1.ª largada do dia (programa: até às 20:00 da véspera).</p>`:''}
    ${rec&&(rec.hist||[]).length?`<details><summary>Histórico</summary><ul class="log">${rec.hist.slice().reverse().map(h=>`<li>${esc(h.at)} · ${esc(h.by)} · ${esc(h.txt)}</li>`).join('')}</ul></details>`:''}</div>`;
  const form=`<div class="card" style="margin-bottom:14px"><p class="note" style="margin-top:0">A Parte 1 e os percursos (Anexo B) são fixos. Preencha só a Parte 2; já vem preenchida com os valores habituais.</p>
    <h3>Prova, datas e apoios</h3><div class="grid2"><div>${inp('clube','Clube organizador')}${inp('campo','Campo de regatas','placeholder="ex.: Baía de Lagos"')}${inp('localidade','Localidade')}</div><div>${inp('dia1','1.º dia','type="date"')}${inp('dia2','2.º dia (vazio se for só um dia)','type="date"')}${inp('apoios','Apoios (completa «com o apoio …»)','placeholder="ex.: do Município de … e da Marina de …"')}</div></div>
    <h3>Locais</h3><div class="grid2"><div>${inp('mastro','4.1 Sinais em terra expostos…')}${inp('secretaria','15.2 Secretaria da regata, localizada…')}</div><div>${inp('sala','15.4 Sala de protestos, situada…')}</div></div>
    ${area('quadro','2.1 Quadro oficial de avisos',2)}
    <h3>Programa (5)</h3>${tab('programa',[['dia','Dia','dia'],['hora','Hora','hora'],['classes','Classe(s)'],['oque','Acontecimento']],{dia:'1',hora:'',classes:'Todas as Classes',oque:'Sinal de Advertência para 1ª Regata do dia'})}
    <label style="display:flex;gap:8px;align-items:center;margin:10px 0"><input type="checkbox" data-ir="dia2Depois" data-irre="1" ${d.dia2Depois?'checked':''} ${dis} style="width:20px;height:20px;min-height:0">A hora do 2.º dia é anunciada no final do 1.º dia</label>
    ${area('reuniao','Reunião de treinadores (vazio para não aparecer)',2)}
    <h3>Número de regatas (5.2)</h3>${tab('regatas',[['classes','Classe(s)'],['n','Regatas','num']],{classes:'',n:''})}
    <div class="grid2">${inp('ultimaAdv','5.4 No último dia, sem sinal de advertência depois das','type="time"')}<div class="grid2">${inp('minSR','4.2 SR: minutos','inputmode="numeric"')}${inp('minD','4.3 Bandeira D: minutos','inputmode="numeric"')}</div></div>
    <h3>Bandeiras (6.1, 10.1 e 12.1)</h3>${tab('bandeiras',[['c','Classe(s)'],['b','Bandeira da classe']],{c:'',b:''})}
    <div class="grid2">${inp('bandLargada','Cor da bandeira da linha de largada')}${inp('bandChegada','Cor da bandeira da linha de chegada')}</div>
    <h3>Balizas (9.1)</h3>${tab('balizas',[['b','Baliza'],['f','Forma'],['c','Cor']],{b:'',f:'',c:''})}
    <h3>Tempos limite e tempos alvo (14.1)</h3>${tab('tempos',[['c','Classe'],['lim','Limite (min)','num'],['b1','Baliza 1 (min)','num'],['alvo','Alvo (min)','num']],{c:'',lim:'',b1:'',alvo:''})}
    <h3>Protestos (15.3)</h3><div class="grid2">${inp('minProtesto','Tempo limite para protestar (minutos)','inputmode="numeric"')}</div>
    <h3>Barcos oficiais e prémios</h3>${inp('barcos','21.1 Barcos oficiais identificados com…')}${inp('premios','25.1 Os prémios serão atribuídos…')}
    ${area('extra','Instruções adicionais (opcional, um parágrafo por linha)',3)}
    <h3>Mapa da área de regata (Anexo A)</h3>
    ${imgMapa?`<img class="photo" src="${imgMapa}" alt="Mapa da área de regata">`:'<p class="mute">Ainda sem mapa.</p>'}
    ${fechado?'':`<div class="row"><label class="btn" style="cursor:pointer">${imgMapa?'Trocar a imagem':'Escolher a imagem'}<input type="file" accept="image/*" data-irmapa="1" style="display:none"></label><button type="button" data-act="irmapacriar">Criar no mapa</button></div>`}</div>`;
  const altBox=(pub&&(alt.length||mm))?`<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">Alterações em relação ao que está em vigor</h3>${alt.map(a=>`<p style="margin:8px 0 2px"><b>${irNomeSec(a.num)}</b>${a.fora?' – eliminada':''}</p>${(a.blocos||[]).map(irBlocoHtml).join('')}`).join('')}${mm?'<p><b>Anexo A</b> – mapa novo</p>':''}</div>`:'';
  const acoes=`<div class="card"><div class="row"><button data-act="irprever" ${E.busy?'disabled':''}>Pré-visualizar PDF</button>
    ${!fechado?`<button data-act="irgravar" ${E.busy?'disabled':''}>Guardar rascunho</button><button class="pri" data-act="irsubmeter" ${E.busy?'disabled':''}>${pub?'Publicar aditamento':'Submeter para aprovação'}</button>`:`<button class="ghost" data-act="irretirar" ${E.busy?'disabled':''}>Retirar o pedido (voltar a editar)</button>`}
    ${pub&&!fechado&&(alt.length||mm||estado!=='publicado')?'<button class="ghost" data-act="irdescartar">Descartar alterações</button>':''}
    <button class="ghost" data-act="irrecarregar">Repor a versão gravada</button></div>
    ${fechado&&aprova?`<hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><h3 style="margin-top:0">Aprovação</h3><p class="note">Confira a pré-visualização. Ao aprovar, o PDF é criado e fica logo público nos documentos e no quadro de avisos da etapa.</p>
      <div class="row"><button class="pri" data-act="iraprovar" ${E.busy?'disabled':''}>Aprovar e publicar</button></div>
      <label class="fld" style="margin-top:12px"><span>Motivo (obrigatório para devolver)</span><textarea data-irmotivo="1" rows="2">${esc(E.motivo||'')}</textarea></label><button class="warn" data-act="irdevolver" ${E.busy?'disabled':''}>Devolver ao clube</button>`:''}
    ${fechado&&!aprova?'<p class="note">Aguarda a aprovação da ARVS ou do Presidente da Comissão de Regatas da etapa.</p>':''}</div>`;
  return tabs+estadoCard+(gereIR(st)?patCartao(st):'')+(fechado?`<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">${pub?'Alteração submetida':'Parte 2 submetida'}</h3>${pub?'<p class="note">Ver as alterações abaixo.</p>':irSecoes(d,st).map(s=>`<p style="margin:8px 0 2px"><b>${irNomeSec(s.num)}</b></p>${s.blocos.map(irBlocoHtml).join('')}`).join('')+(imgMapa?`<p><b>Anexo A</b></p><img class="photo" src="${imgMapa}" alt="Mapa da área de regata">`:'')}</div>`:form)+altBox+acoes;
}
function irClick(a,t){
  const st=stage(V.stage); if(!st) return; const E=irEstado(st.id);
  if(a==='irrecarregar'){ const go=()=>{ delete IR.m[st.id]; V.msg=null; render(); }; if(E.dirty) askConfirm('Há alterações por guardar. Repor a versão gravada e perdê-las?',go); else go(); return; }
  if(!E.lido||!E.dados) return;
  if(a==='iradd'){ (E.dados[t.dataset.k]=E.dados[t.dataset.k]||[]).push(JSON.parse(t.dataset.novo)); E.dirty=true; render(); return; }
  if(a==='irdel'){ E.dados[t.dataset.k].splice(+t.dataset.i,1); E.dirty=true; render(); return; }
  if(a==='irgravar'){ irGravar(st); return; }
  if(a==='irsubmeter'){ irSubmeter(st); return; }
  if(a==='irprever'){ irPrever(st); return; }
  if(a==='irmapacriar'){ if(!(E.rec&&E.rec.estado==='submetido')) irMapaAbrir(st); return; }
  if(a==='iraprovar'){ askConfirm(E.rec.pub?`Aprovar e publicar o Aditamento n.º ${irProxAdit(st)} da etapa ${st.name}? Fica logo público.`:`Aprovar e publicar as Instruções de Regata da etapa ${st.name}? Ficam logo públicas.`+(docsEtapa(st).some(x=>x.type==='Instruções de Regata')?' Substituem o PDF das IR que já está publicado.':''),()=>irAprovar(st)); return; }
  if(a==='irdevolver'){ const m=(E.motivo||'').trim(); if(!m){ V.msg=['err','Escreva o motivo da devolução.']; render(); return; }
    irPedir(st,'irDevolver',[E.rec.ver,m],'Devolvido ao clube, com o motivo.').then(r=>{ if(r.ok){ E.rec=r.ir; E.motivo=''; render(); } }); return; }
  if(a==='irretirar'){ irPedir(st,'irRetirar',[E.rec.ver],'Pedido retirado. Pode voltar a editar.').then(r=>{ if(r.ok){ E.rec=r.ir; render(); } }); return; }
  if(a==='irdescartar'){ askConfirm('Descartar as alterações e voltar ao que está em vigor?',async()=>{ const r=await irPedir(st,'irDescartar',[],'Alterações descartadas.'); if(r.ok){ delete IR.m[st.id]; render(); } }); return; }
  if(a==='irhora2'){ const h=E.hora2||''; if(!/^\d{2}:\d{2}$/.test(h)){ V.msg=['err','Indique a hora.']; render(); return; }
    askConfirm(`Publicar o Aditamento n.º ${irProxAdit(st)}: 2.º dia, sinal de advertência da 1.ª regata às ${h}? Fica logo público.`,()=>irPublicarHora(st,h)); return; }
}
function irValor(t){
  const E=IR.m[V.stage]; if(!E) return false;
  if(t.dataset.irmotivo){ E.motivo=t.value; return false; }
  if(t.dataset.irhora){ E.hora2=t.value; return false; }
  const k=t.dataset.ir; if(!k||!E.dados) return false;
  const p=k.split('.'), v=t.type==='checkbox'?t.checked:t.value;
  if(p.length===3) E.dados[p[0]][+p[1]][p[2]]=v; else E.dados[p[0]]=v;
  E.dirty=true; return !!t.dataset.irre;
}
document.addEventListener('input',ev=>{ if(ev.target.dataset) irValor(ev.target); });
document.addEventListener('change',async ev=>{ const t=ev.target; if(!t.dataset) return;
  if(t.dataset.irmapa){ const E=IR.m[V.stage], f=t.files&&t.files[0]; if(!E||!f) return;
    try{ const r=await fotoB64(f); E.mapaB64=r.b64; E.novoMapa=true; E.dados.mapa='imagem'; E.dirty=true; }catch(e){ V.msg=['err','Não foi possível ler a imagem. Use JPG ou PNG.']; }
    render(); return; }
  if(t.dataset.ir&&irValor(t)) render(); });
window.addEventListener('beforeunload',ev=>{ if(Object.values(IR.m).some(E=>E.dirty)){ ev.preventDefault(); ev.returnValue=''; } });

/* ---------- Anúncio e Instruções de Regata também em inglês e em espanhol (só cruzeiros) ----------
   O português é sempre a base e o texto que vale. TT`…` marca o texto que sai nos documentos: em português fica como está; noutra língua
   vai buscar a tradução a idiomas.js, que só se descarrega quando faz falta. O que o clube escreve é traduzido pelo Google, no servidor,
   e revisto no cartão «Inglês e espanhol»; fica em dados.trad[língua][texto português]. Se o português mudar, pede-se tradução nova. */
let DL='pt';
const LGN={en:['inglês','English'],es:['espanhol','Español']}, LGS=['en','es'], LG={mod:null,busy:''};
function TT(s,...v){ if(DL==='pt') return s.reduce((a,x,i)=>a+v[i-1]+x); const k=s.join('{}'), t=window.IDIOMAS&&window.IDIOMAS.texto(DL,k);
  if(t==null) throw new Error('falta a tradução de «'+k.slice(0,80)+'»'); let i=0; return t.replace(/\{(\d?)\}/g,(_,n)=>v[n?+n-1:i++]); }
const lgCom=(l,f)=>{ const a=DL; DL=l; try{ return f(); } finally{ DL=a; } };
const lgCarrega=()=>window.IDIOMAS?Promise.resolve():LG.mod||(LG.mod=loadScript(['idiomas.js?v='+(window.APP_VERSAO||'')]).catch(()=>{ LG.mod=null; throw new Error('não foi possível carregar as traduções'); }));
const lgLista=L=>L.map(l=>LGN[l][0]).join(' e ');
/* Campos escritos pelo clube: u = um texto; m = um texto por linha; n = nomes, que ficam em português se não se disser outra coisa */
const LG_CAMPOS={adr:{u:['osrAlt','regul','altClasse','gruposTxt','inscForma','taxa','taxaInclui','taxaAtraso','confLocal','confDocs','irQuando','selagem','area','metodoTxt','descartes','coef','prologoNome','fundear','seguroMin','recorde'],m:['social','amarras','premios','extra','anexos'],n:['nome','coorg','apoios'],nm:['contactos'],dec:['compMin','milhas']},
  idr:{u:['altAntes','altProg','sinaisTerra','bandeiraCR','linhaLargada','linhaChegada','ocsPen','salaAud','barcos','selagem','area','metodoTxt','descartes','coef','prologoNome','seguroMin'],m:['social','premios','extra'],n:['nome','coorg'],nm:['contactos'],dec:[]}};
/* Copia os dados e passa cada texto por f(texto, é nome?) */
function lgAnda(k,d,f){ const o=irCopia(d), C=LG_CAMPOS[k], um=(x,c,n)=>{ if(adrT(x[c])) x[c]=f(adrT(x[c]),n); }, mu=(x,c,n)=>{ x[c]=String(x[c]||'').split('\n').map(t=>adrT(t)?f(adrT(t),n):t).join('\n'); };
  if(k==='adr'&&o.grupos!=='proprios') delete o.gruposTxt; if(o.metodo!=='texto') delete o.metodoTxt; if(!adrT(o.prologo)) delete o.prologoNome;
  C.n.forEach(c=>um(o,c,1)); C.u.forEach(c=>um(o,c)); C.m.forEach(c=>mu(o,c)); C.nm.forEach(c=>mu(o,c,1)); (o.programa||[]).forEach(x=>um(x,'oque'));
  if(k==='idr'){ (o.bandeiras||[]).forEach(x=>{ um(x,'c'); um(x,'b'); }); (o.balizas||[]).forEach(x=>{ x.dm=/desmarque/i.test(x.b); if(adrT(x.f)||adrT(x.c)) ['b','f','c'].forEach(c=>um(x,c)); });
    (o.regatas||[]).forEach(x=>{ ['nome','largada','chegada'].forEach(c=>um(x,c)); mu(x,'percurso'); mu(x,'notas'); }); (o.anexos||[]).forEach(x=>{ um(x,'titulo'); mu(x,'texto'); }); }
  return o; }
const lgDe=(l,t,trad)=>{ const x=((trad||{})[l]||{})[t]; return x||window.IDIOMAS.frase(l,t); };
/* Dados na outra língua; um texto ainda sem tradução fica em português (só acontece na pré-visualização) */
function lgDados(k,d,l){ const o=lgAnda(k,d,t=>lgDe(l,t,d.trad)||t); if(l==='en'){ LG_CAMPOS[k].dec.forEach(c=>o[c]=String(o[c]||'').replace(/(\d),(\d)/g,'$1.$2')); (o.regatas||[]).forEach(r=>r.dist=String(r.dist||'').replace(/(\d),(\d)/g,'$1.$2')); } return o; }
/* Textos que o clube tem de conferir: [{t, nome}] sem repetidos */
function lgTextos(k,...ds){ const M=new Map(); ds.filter(Boolean).forEach(d=>lgAnda(k,d,(t,n)=>{ if(!M.has(t)&&LGS.some(l=>window.IDIOMAS.frase(l,t)==null)) M.set(t,{t,nome:!!n}); return t; })); return [...M.values()]; }
const lgE=(k,st)=>k==='adr'?adrEstado(st.id):idrEstado(st.id), lgOn=d=>LGS.filter(l=>d&&d[l]);
const lgDoc=(k,st)=>docsEtapa(st).find(x=>x.type===(k==='adr'?'Anúncio de Regata':'Instruções de Regata'));
/* O que há além das línguas e das traduções é diferente? */
function lgMudou(a,b){ const f=d=>{ const o={}; Object.keys(d||{}).filter(k=>!['en','es','trad','traducoes'].includes(k)).sort().forEach(k=>o[k]=d[k]); return JSON.stringify(o); }; return f(a)!==f(b); }
/* As versões publicadas nas outras línguas são as escolhidas e com estas traduções? */
function lgPend(k,st){ const E=lgE(k,st), p=E.rec&&E.rec.pub, doc=lgDoc(k,st); if(!p||!doc) return false; const tem=doc.trad||{};
  return LGS.some(l=>!!E.dados[l]!==!!tem[l]||(E.dados[l]&&window.IDIOMAS&&JSON.stringify(lgDados(k,Object.assign({},p.dados,{trad:E.dados.trad}),l))!==JSON.stringify(lgDados(k,p.dados,l)))); }
/* Traduz o que falta. Devolve quantos textos traduziu; os que falharem ficam por preencher */
async function lgTraduz(k,st){ const E=lgE(k,st), L=lgOn(E.dados); if(!L.length) return 0; await lgCarrega(); let n=0, duv=0, erro='';
  const T=lgTextos(k,E.dados,E.rec&&E.rec.pub&&E.rec.pub.dados).filter(x=>!x.nome).map(x=>x.t), falta=L.map(l=>[l,T.filter(t=>!lgDe(l,t,E.dados.trad))]).filter(x=>x[1].length); if(!falta.length) return 0;
  LG.busy=st.id; V.msg=['warn','A traduzir o que está escrito em português…']; render();
  /* Cada texto é preparado em idiomas.js (termos de regata) e só entra se a tradução não perder nenhum termo nem número; senão fica por preencher, com a proposta à vista */
  const I=window.IDIOMAS, D=LG.duv=LG.duv||{}; for(const [l,ts] of falta){ const P=ts.map(t=>I.plano(l,t)), pede=[...new Set(P.flatMap(x=>x.envia))], tem={}; let parou=false;
    for(let i=0;i<pede.length&&!parou;i+=40){ const lote=pede.slice(i,i+40); let r; try{ r=JSON.parse(await gasCall('adrTraduzir',CAP.code||'',st.id,lote,l)); }catch(e){ r={ok:false,code:String(e&&e.message||e)}; }
      if(!r.ok){ erro=r.code==='fn'?'o servidor ainda não tem o tradutor (falta implementar a versão nova no Apps Script)':r.code==='denied'?'a sessão expirou':r.code; parou=true; continue; }
      lote.forEach((x,k)=>tem[x]=r.t[k]||''); if(r.erro) erro=r.erro; }
    const m=E.dados.trad=E.dados.trad||{}, x=m[l]=m[l]||{}; ts.forEach((t,k)=>{ const y=P[k].monta(P[k].envia.map(z=>tem[z]||'')), q=I.duvida(l,t,y); if(!q){ x[t]=y; n++; delete D[l+t]; } else if(y){ D[l+t]=[y,q]; duv++; } }); }
  LG.busy=''; if(n) E.dirty=true; V.msg=erro?['err','Nem tudo foi traduzido: '+erro+'. Pode escrever as traduções à mão.']:duv?['warn',`${duv===1?'Uma tradução automática não é de confiança':duv+' traduções automáticas não são de confiança'} nos termos de regata. Escreva-as à mão no cartão «Inglês e espanhol»: estão marcadas.`]:null; render(); return n; }
const lgFalta=(k,st)=>{ const E=lgE(k,st); return lgOn(E.dados).filter(l=>lgTextos(k,E.dados,E.rec&&E.rec.pub&&E.rec.pub.dados).some(x=>!x.nome&&!lgDe(l,x.t,E.dados.trad))); };
/* Antes de publicar: se traduziu agora, para, para alguém conferir */
async function lgPronto(k,st){ const E=lgE(k,st); if(!lgOn(E.dados).length) return true;
  let n; try{ n=await lgTraduz(k,st); }catch(e){ V.msg=['err','Não publicado: '+String(e&&e.message||e)+'.']; render(); return false; }
  const f=lgFalta(k,st); if(f.length){ const w=V.msg&&V.msg[0]!=='ok'?' '+V.msg[1]:''; V.msg=['err','Ainda não foi publicado: faltam traduções em '+lgLista(f)+'.'+(w||' Veja o cartão «Inglês e espanhol».')]; render(); return false; }
  if(n){ V.msg=['warn','Ainda não foi publicado. Os textos acabaram de ser traduzidos: confira-os no cartão «Inglês e espanhol» e carregue outra vez em «Publicar».']; render(); const c=document.getElementById('lgCartao'); if(c) c.scrollIntoView({block:'start'}); return false; }
  return true; }
/* PDF numa língua. op.mud (aditamento) vem do português; aqui só se troca pelo texto traduzido */
async function lgPdf(k,st,d,op,l){ await lgCarrega(); const o=lgDados(k,d,l), x=Object.assign({},op,{lang:l}); if(k==='adr') return adrPdf(st,o,x);
  if(op.mud) x.mud=lgCom(l,()=>idrMudLg(op.mud,o)); return idrPdf(st,o,x); }
function idrMudLg(m,o){ const M=new Map(), n=new Set(m.anx.map(x=>x.n)), tit={}; idrSecoes(o).forEach(s=>{ let q=''; tit[s.num]=s.num+'. '+s.tit; s.blocos.forEach(x=>{ const r=x.t==='p'&&/^(\d+\.\d+) /.exec(x.text); if(r) q=r[1]; else if(!q) q=s.num; if(!M.has(q)) M.set(q,[]); M.get(q).push(x); }); });
  return {ha:m.ha,foraA:m.foraA,anx:idrAnexos(o).filter(x=>n.has(x.n)),inst:m.inst.map(x=>x.n==='cab'?idrCab(o):Object.assign({},x,{tit:tit[x.n.split('.')[0]]||x.tit},x.fora?{}:{bl:M.get(x.n)||[]}))}; }
/* Publica as outras línguas do que está em vigor. adit: {n,mud} se acabou de sair um aditamento */
async function lgPublicar(k,st,adit){ const E=lgE(k,st), p=E.rec&&E.rec.pub, L=lgOn(E.dados); if(!p) return {ok:false,msg:'nada publicado'};
  try{ await lgCarrega(); V.msg=['warn',L.length?'A criar os PDF em '+lgLista(L)+'…':'A retirar as outras línguas…']; E.busy='pdf'; render();
    const d=Object.assign({},irCopia(p.dados),{en:!!E.dados.en,es:!!E.dados.es,trad:irCopia(E.dados.trad||{})}), doc=lgDoc(k,st), tem=(doc&&doc.trad)||{}, nA=(E.rec.ads||[]).map(x=>x.n), jobs=[];
    if(!doc) throw new Error('o documento em português já não está na página');
    if(adit){ const a=docsEtapa(st).find(x=>x.type==='Aditamento'&&x.n===adit.n); if(!a) throw new Error('não se encontra o aditamento'); jobs.push([a,L,{adit:adit.n,mud:adit.mud}]); const f=L.filter(l=>!tem[l]); if(f.length) jobs.push([doc,f,{inclui:nA}]); }
    else jobs.push([doc,L,k==='adr'?{versao:p.v||1}:{inclui:nA}]);
    for(const [dc,ls,op] of jobs){ const fich={}; for(const l of ls) fich[l]=u8b64(await lgPdf(k,st,d,op,l));
      const r=JSON.parse(await gasCall('adrLinguas',CAP.code||'',st.id,{tipo:k,doc:dc.id,ver:E.rec.ver,en:d.en,es:d.es,trad:d.trad},fich));
      if(!r.ok) throw new Error(r.code==='fn'?'o servidor ainda não aceita outras línguas (falta implementar a versão nova no Apps Script)':r.code==='ver'?'outra pessoa mexeu neste documento entretanto':r.code==='tamanho'?'os PDF são demasiado grandes; use imagens mais pequenas':r.code==='denied'?'sem permissão, ou a sessão expirou':r.msg||r.code);
      E.rec=r.adr||r.ir; }
    E.dirty=lgMudou(E.rec.dados,E.dados)||JSON.stringify(E.dados.trad||{})!==JSON.stringify(E.rec.dados.trad||{}); await recarregarEstado(); E.busy=''; render(); return {ok:true,L};
  }catch(e){ E.busy=''; render(); return {ok:false,msg:String(e&&e.message||e)}; } }
/* Junta ao recado da publicação em português o que aconteceu às outras línguas */
async function lgDepois(k,st,adit){ if(!lgOn(lgE(k,st).dados).length) return; const oq=k==='adr'?'Anúncio de Regata publicado':adit?`Aditamento n.º ${adit.n} publicado`:'Instruções de Regata publicadas', r=await lgPublicar(k,st,adit);
  V.msg=r.ok?['ok',`${oq} em português${r.L.length>1?', inglês e espanhol':' e em '+lgLista(r.L)}, nos documentos e no quadro de avisos.`]:['err',`${oq} em português. Falhou o resto: ${r.msg}. Carregue em «Publicar só as outras línguas», no cartão «Inglês e espanhol».`]; render(); }
function lgSo(k,st){ const E=lgE(k,st), L=lgOn(E.dados), sai=LGS.filter(l=>!E.dados[l]&&((lgDoc(k,st)||{}).trad||{})[l]);
  askConfirm((L.length?`Publicar em ${lgLista(L)} ${k==='adr'?'o Anúncio de Regata':'as Instruções de Regata'} em vigor de ${st.name}? A versão portuguesa não muda.`:`${st.name}: deixar só a versão em português?`)+(sai.length?` Retira da página ${sai.length>1?'as versões':'a versão'} em ${lgLista(sai)}.`:'')+(k==='idr'&&lgMudou((E.rec.pub||{}).dados,E.dados)?' As alterações que ainda não publicou não entram.':''),async()=>{
    const r=await lgPublicar(k,st); V.msg=r.ok?['ok',L.length?'Publicado em '+lgLista(L)+', ao lado da versão portuguesa.':'Ficou só a versão em português.']:['err','Não publicado: '+r.msg+'.']; render(); }); }
async function lgPrever(k,st,l){ const E=lgE(k,st), w=navigator.pdfViewerEnabled===false?null:window.open('','_blank');
  try{ await lgTraduz(k,st); V.msg=['warn','A criar a pré-visualização…']; render(); const p=k==='idr'&&E.rec&&E.rec.pub, m=p?idrMud(p.dados,E.dados):null, op=k==='adr'?{previa:true}:{adit:m&&m.ha?irProxAdit(st):0,mud:m&&m.ha?m:null,previa:true};
    const url=URL.createObjectURL(new Blob([await lgPdf(k,st,E.dados,op,l)],{type:'application/pdf'})), nome=(k==='adr'?'AdR':'IR')+'_previsualizacao_'+l+'.pdf';
    if(w) w.location=url; else { const a=document.createElement('a'); a.href=url; a.download=nome; document.body.appendChild(a); a.click(); a.remove(); } setTimeout(()=>URL.revokeObjectURL(url),600000); V.msg=w?null:['ok','Pré-visualização descarregada: '+nome+'.']; }
  catch(e){ LG.busy=''; if(w) w.close(); V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; } render(); }
/* Ligações para as outras línguas, ao lado de cada documento */
const docLg=d=>LGS.filter(l=>d.trad&&d.trad[l]&&okUrl(d.trad[l].url)).map(l=>[LGN[l][1],d.trad[l].url,l]);
const docLgHtml=d=>{ const L=docLg(d); return L.length?`<div class="docbt" style="flex-wrap:wrap">${L.map(([n,u,l])=>`<a class="btn sm ghost" style="display:inline-flex;padding:0 12px" lang="${l}" href="${esc(u)}" target="_blank" rel="noopener">${n} (PDF) ↗</a>`).join('')}</div>`:''; };
function lgCartao(k,st,dis){ const E=lgE(k,st), d=E.dados, L=lgOn(d), pub=E.rec&&E.rec.pub, doc=lgDoc(k,st), oc=dis||LG.busy===st.id?'disabled':'';
  if(L.length&&!window.IDIOMAS) lgCarrega().then(render).catch(()=>{ V.msg=['err','Não foi possível carregar as traduções. Recarregue a página.']; render(); });
  const chk=l=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" data-lgon="${l}" data-lgk="${k}" ${d[l]?'checked':''} ${oc} style="width:20px;height:20px;min-height:0">${LGN[l][0].replace(/^./,c=>c.toUpperCase())}</label>`;
  let corpo=''; if(L.length&&window.IDIOMAS){ const T=lgTextos(k,d,pub&&pub.dados), falta=T.filter(x=>!x.nome&&L.some(l=>!lgDe(l,x.t,d.trad))).length;
    const linha=x=>`<div style="border-top:1px solid var(--line);padding:8px 0"><p style="margin:0 0 4px;white-space:pre-wrap;overflow-wrap:anywhere">${esc(x.t)}</p><div class="${L.length>1?'grid2':''}">${L.map(l=>{ const v=((d.trad||{})[l]||{})[x.t]||'', p=lgDe(l,x.t,null); return `<label class="fld" style="margin:0"><span>${LGN[l][1]}</span><textarea rows="${Math.min(4,Math.ceil(x.t.length/45)||1)}" lang="${l}" data-lgt="${esc(x.t)}" data-lgl="${l}" data-lgk="${k}" placeholder="${esc(p||(x.nome?'igual ao português':'por traduzir'))}" ${oc}>${esc(v)}</textarea>${!v&&(LG.duv||{})[l+x.t]?`<small style="color:#9a3412;overflow-wrap:anywhere">Escreva à mão: o tradutor ${esc(LG.duv[l+x.t][1])}. Propôs «${esc(LG.duv[l+x.t][0])}».</small>`:''}</label>`; }).join('')}</div></div>`;
    const tx=T.filter(x=>!x.nome), nm=T.filter(x=>x.nome);
    corpo=`${tx.length?`<h4 style="margin:12px 0 4px">O que escreveu, para conferir (${tx.length})</h4><p class="note">A tradução é automática: confira e corrija o que for preciso. Se o tradutor falhar um termo de regata, a página avisa e pede que escreva à mão. Se mudar o texto português, essa parte é traduzida outra vez.</p>
      ${falta?`<p style="margin:0 0 8px"><button class="sm" data-act="lgtraduzir" data-k="${k}" ${oc}>Traduzir ${falta===1?'o texto que falta':'os '+falta+' textos que faltam'}</button></p>`:''}${tx.map(linha).join('')}`:'<p class="note">Não há textos seus para traduzir: tudo o que escreveu já tem tradução feita.</p>'}
      ${nm.length?`<details style="margin-top:8px"><summary>Nomes e contactos (ficam em português, se não escrever nada)</summary>${nm.map(linha).join('')}</details>`:''}`; }
  const tem=(doc&&doc.trad)||{}, est=LGS.filter(l=>tem[l]).map(l=>`${LGN[l][0]}, desde ${esc(quandoTxt(tem[l].at))}`).join('; ');
  return `<div class="card" id="lgCartao" style="margin-bottom:14px"><h3 style="margin-top:0">Inglês e espanhol</h3><p class="note">O português é sempre publicado e é o texto que vale em caso de conflito. Escolha em que outras línguas quer publicar também. Fazem-se sempre a partir do português.</p>
    <div class="row" style="gap:22px">${LGS.map(chk).join('')}</div>${est?`<p class="note">Já publicado: ${est}.</p>`:''}${corpo}
    ${L.length||est?`<div class="row" style="margin-top:12px">${L.map(l=>`<button data-act="lgprever" data-k="${k}" data-l="${l}" ${oc}>Pré-visualizar em ${LGN[l][0]}</button>`).join('')}${pub&&doc&&lgPend(k,st)?`<button class="pri" data-act="lgso" data-k="${k}" ${oc}>${L.length?'Publicar só as outras línguas':'Retirar as outras línguas'}</button>`:''}</div>`:''}</div>`; }
function lgClick(a,t){ const st=stage(V.stage), k=t.dataset.k; if(!st||!lgE(k,st).dados) return;
  if(a==='lgtraduzir'){ lgTraduz(k,st).then(n=>{ if(n&&!V.msg){ V.msg=['ok',`${n===1?'1 texto traduzido':n+' textos traduzidos'}. Confira antes de publicar.`]; render(); } }).catch(e=>{ LG.busy=''; V.msg=['err',String(e&&e.message||e)]; render(); }); return; }
  if(a==='lgprever'){ lgPrever(k,st,t.dataset.l); return; }
  if(a==='lgso'){ lgPronto(k,st).then(ok=>{ if(ok) lgSo(k,st); }); return; } }
document.addEventListener('input',ev=>{ const t=ev.target, D=t.dataset; if(!D||!D.lgt) return; const st=stage(V.stage), E=st&&lgE(D.lgk,st); if(!E||!E.dados) return; const m=E.dados.trad=E.dados.trad||{}, x=m[D.lgl]=m[D.lgl]||{}; if(adrT(t.value)) x[D.lgt]=adrT(t.value); else delete x[D.lgt]; E.dirty=true; });
document.addEventListener('change',ev=>{ const t=ev.target, D=t.dataset; if(!D) return; if(!D.lgon) return; const st=stage(V.stage), E=st&&lgE(D.lgk,st); if(!E||!E.dados) return; E.dados[D.lgon]=t.checked; E.dirty=true; render(); });

/* ---------- Anúncio de Regata por prova (só cruzeiros, editor) ----------
   Modelo padrão comum a todas as regatas de cruzeiro (RRV 2025-2028, Apêndice J1, e regras ORC). O texto fixo e a
   numeração são sempre iguais; o clube preenche os campos e escolhe as cláusulas opcionais.
   Quem o prepara publica logo, sem aprovação: ARVS, clube organizador (também o gestor de cruzeiros do clube) e PCR.
   Uma alteração depois de publicado substitui o PDF e sai como versão nova. */
const ADR={m:{}};
const gereADR=st=>MOD==='cru'&&!!CAP.code&&!!st&&(isAdmin()||orgDe(st)||cargoEm(st)==='PCR');
const temAdrTab=()=>MOD==='cru'&&!!CAP.gas&&S.stages.some(gereADR);
const ADR_URL='https://campeonatoalgarve.github.io/velacruzeiro/';
const ADR_EST={rascunho:['b-prov','Rascunho'],submetido:['b-prov','Submetido – aguarda aprovação'],devolvido:['b-prov','Devolvido ao clube'],publicado:['b-conf','Publicado']};
const DL_MESES={en:['January','February','March','April','May','June','July','August','September','October','November','December'],es:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']};
/* [ano, mês, dia] por extenso; com = que partes: 3 = tudo, 2 = dia e mês */
const dlData=(m,com=3)=>{ const M=(DL_MESES[DL]||IR_MESES)[+m[2]-1], de=DL==='en'?' ':' de '; return +m[3]+de+M+(com>2?de+m[1]:''); };
const adrDataTxt=d=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||''); return m?dlData(m):TT`(data a definir)`; };
function adrDatas(a,b){ const p=d=>/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||''), x=p(a), y=p(b);
  const a_=DL==='en'?' to ':' a ';
  if(!x) return TT`(datas a definir)`; if(!y||a===b) return adrDataTxt(a);
  if(x[1]===y[1]&&x[2]===y[2]) return +x[3]+a_+dlData(y);
  if(x[1]===y[1]) return dlData(x,2)+a_+dlData(y);
  return adrDataTxt(a)+a_+adrDataTxt(b); }
const adrRankings=st=>Object.keys(st.rks||{}).filter(k=>st.rks[k]==='ok').map(k=>(rkLista().find(r=>r.id===k)||{}).nome).filter(Boolean);
/* Campos que são do clube e não da regata: num AdR novo vêm do último que o clube que está a editar gravou (qualquer prova) */
const ADR_DO_CLUBE=['apoios','quadro','vhf','whatsapp','compMin','certHoras','grupos','gruposTxt','minGrupo','inscForma','inscHora','taxa','taxaInclui','taxaAtraso','confLocal','confIni','confFim','confDocs','licPub','estrangeiros','juntar','penal','scp','motor','metodo','metodoTxt','minRegatas','descartes','tracking','fundear','amarras','premios','premiosOpen','seguroMin','contactos','anexos','trad'];
/* Clube que está a editar: o próprio clube se for organizador; para a ARVS ou o PCR, o clube organizador da prova */
const adrClubeEd=st=>orgDe(st)?V.club:st.club;
/* Valores iniciais do modelo (os habituais nas regatas da região), com os dados do clube que está a editar */
function adrDefeito(st){
  const [d1,d2]=irDatasDaEtapa(st), rk=adrRankings(st), camp=!st.prova||rk.some(n=>/campeonato/i.test(n));
  const ce=adrClubeEd(st), outro=ce===st.club2?st.club:st.club2, cl=ce?clubName(ce):'', cl2=outro?clubName(outro):'', sede=cl?'na sede do '+cl:'';
  return {nome:st.name, local:st.name, dia1:d1, dia2:d2, clube:cl, coorg:cl2, apoios:'', rankings:rk.join('; ')||(camp?`Campeonato do Algarve de Cruzeiros ${S.season||''}`.trim():''),
    rfev:false, osrEd:'2026-2027', osrCat:'4', osrAlt:'', regul:camp?`Regulamento do Campeonato do Algarve de Cruzeiros ${S.season||''}`.trim():'', prazo903:'24', altClasse:'', en:false, es:false, trad:{},
    quadro:ADR_URL, vhf:'72', whatsapp:true,
    compMin:'6,00', certHoras:'48', grupos:'reg', gruposTxt:'', minGrupo:'4',
    inscForma:`na página do campeonato (${ADR_URL})`, inscData:'', inscHora:'18:00', taxa:'', taxaInclui:'', taxaAtraso:'',
    confLocal:sede, confData:d1, confIni:'', confFim:'', confDocs:'', estrangeiros:false, licPub:true,
    programa:[{data:d1,hora:'',oque:'Confirmação das inscrições'},{data:d1,hora:'',oque:'Reunião de timoneiros'},{data:d1,hora:'',oque:'1.º sinal de advertência – todas as classes'}],
    nRegatas:'1', porDia:'', ultimaHora:'', juntar:true, social:'',
    irQuando:'', selagem:'', area:'', meteo:false, meteoHora:'23:59', percurso:'costeiro', milhas:'',
    penal:'2', scp:'', motor:true,
    metodo:'tod', metodoTxt:'', minRegatas:'1', descartes:'', coef:'', prologo:'', prologoNome:'', recorde:'',
    tracking:'', amarras:'', fundear:'', premios:'3 primeiros da classificação geral ORC\n3 primeiros de cada grupo ORC constituído', premiosOpen:true, seguroMin:'',
    contactos:[cl,cl2].filter(Boolean).join('\n'), anexos:'', extra:''};
}
const adrT=v=>String(v==null?'':v).trim();
const adrFim=v=>adrT(v).replace(/[.;]+$/,'');
const adrB=v=>'**'+(adrFim(v)||TT`(por preencher)`)+'**';
const adrHora=h=>/^\d{2}:\d{2}$/.test(h||'')?(DL==='pt'?h.replace(':','h'):h):adrT(h)||TT`(hora a definir)`;
const adrLinhas=v=>adrT(v).split(/\n+/).map(adrFim).filter(Boolean);
const adrMetodo=m=>m==='tot'?TT`Tempo sobre Tempo (ToT) «All Purpose»`:TT`Tempo sobre Distância (ToD) «All Purpose»`;
/* Texto do AdR: serve a pré-visualização e o PDF. Devolve [{num,tit,blocos}] com blocos {t:'p'|'tab'|'li'}. */
function adrSecoes(d,st){
  const P=text=>({t:'p',text}), LI=items=>({t:'li',items}), T=(head,rows)=>({t:'tab',head,rows}), L=[];
  const sec=(num,tit,...b)=>L.push({num,tit,blocos:b.flat().filter(Boolean)});
  const so=(c,x)=>c?x:null, osr=adrT(d.osrCat);
  sec('1',TT`ORGANIZAÇÃO`,
    P(TT`1.1 A Autoridade Organizadora (AO) é o ${adrB(d.clube)}${adrFim(d.coorg)?TT`, em conjunto com ${adrB(d.coorg)}`:''}, com o apoio da Federação Portuguesa de Vela (FPV) e da Associação Regional de Vela do Sul (ARVS).`),
    so(adrFim(d.apoios),P(TT`1.2 A prova conta com o apoio de ${adrB(d.apoios)}.`)));
  const regras=[TT`as prescrições da FPV`+(d.rfev?TT`; em águas espanholas aplicam-se as prescrições da Real Federación Española de Vela (RFEV), segundo a RRV 88.1`:''),
    TT`os Regulamentos Desportivos da FPV`,
    TT`as regras dos Sistemas de Rating ORC (ORC Rating Systems) e do IMS em vigor, as ORC Sportboat Class Rules e as regras das classes participantes, exceto quando alteradas por este AdR ou pelas Instruções de Regata (IR)`,
    TT`as Offshore Special Regulations (OSR) da World Sailing ${adrT(d.osrEd)||TT`em vigor`}, Categoria **${osr||TT`(por preencher)`}**${adrFim(d.osrAlt)?TT`, com as seguintes alterações: ${adrFim(d.osrAlt)}`:''}`,
    ...(adrFim(d.regul)?[TT`o ${adrFim(d.regul)}`]:[]), TT`este Anúncio de Regata (AdR) e as IR, bem como as suas alterações`];
  let n=3; const r=[P(TT`2.1 A prova será disputada de acordo com as regras, tal como definidas nas Regras de Regata à Vela (RRV) 2025-2028 da World Sailing.`),P(TT`2.2 Aplicam-se também:`),LI(regras),
    P(TT`2.3 Entre o pôr e o nascer do sol oficiais, a Parte 2 das RRV é substituída pelas regras de rumo do Regulamento Internacional para Evitar Abalroamentos no Mar (RIEAM).`),
    P(TT`2.4 Em caso de conflito entre o AdR e as IR, prevalecem as IR. Isto altera a RRV 63.5(c).`),
    P(TT`2.5 A RRV 90.3(e) aplica-se.${adrT(d.prazo903)&&adrT(d.prazo903)!=='24'?TT` O prazo de 24 horas é alterado para **${adrT(d.prazo903)} horas**.`:''}`)];
  r.push(P(TT`2.6 Se este AdR for publicado também noutras línguas, em caso de conflito prevalece a versão portuguesa.`)); n=7; if(adrFim(d.altClasse)) r.push(P(TT`2.${n++} Ao abrigo da RRV 87, as regras de classe são alteradas: ${adrFim(d.altClasse)}.`));
  sec('2',TT`REGRAS`,r);
  sec('3',TT`COMUNICAÇÃO`,P(TT`3.1 O Quadro Oficial de Avisos (QOA) é online, em ${adrFim(d.quadro)||ADR_URL}.`),
    P(TT`3.2 Na água, a Comissão de Regatas (CR) poderá transmitir informações por VHF, no canal **${adrT(d.vhf)||TT`(por preencher)`}**. [DP] Todos os barcos manterão escuta permanente nesse canal enquanto em regata.`),
    P(TT`3.3 [DP] Enquanto em regata, um barco não efetuará transmissões de voz ou dados nem receberá comunicações que não estejam disponíveis para todos os barcos, exceto em emergência ou quando usar equipamento exigido pelas regras. Esta restrição aplica-se também a telemóveis.`),
    so(d.whatsapp,P(TT`3.4 Será criado um grupo WhatsApp com os participantes para informações de apoio. Este grupo não substitui o QOA.`)));
  const grupos=d.grupos==='proprios'?TT`os grupos seguintes: ${adrB(d.gruposTxt)}`:TT`os grupos do ${adrFim(d.regul)||TT`Regulamento do Campeonato do Algarve de Cruzeiros`} (Sportboat, Clássicos, CDL inferior a 9,00 e CDL igual ou superior a 9,00)`;
  sec('4',TT`ELEGIBILIDADE E CLASSES`,P(TT`4.1 A prova é aberta a barcos de cruzeiro à vela, cabinados, com comprimento fora a fora mínimo de **${adrT(d.compMin)||'6,00'} m**, nas classes:`),
    LI([TT`**ORC** – barcos com certificado ORC International ou ORC Club válido para o ano da prova, emitido pela ORC pelo menos ${adrT(d.certHoras)||'48'} horas antes do primeiro sinal de advertência. É considerado o último certificado emitido`,
      TT`**ORC Open** – barcos sem certificado ORC válido, a quem a AO atribui um rating de barco equivalente, segundo o Regulamento do Campeonato do Algarve de Cruzeiros. Esse rating não pode ser fundamento de protesto nem de pedido de reparação. Isto altera a RRV 60`]),
    P(TT`4.2 A classificação ORC geral inclui todos os barcos. Dela são extraídos ${grupos}.`),
    P(TT`4.3 Cada grupo só é constituído com pelo menos **${adrT(d.minGrupo)||'4'}** barcos. Os barcos de um grupo não constituído passam para o grupo mais adequado. A constituição final dos grupos é publicada no QOA antes do primeiro sinal de advertência.`),
    P(TT`4.4 Um barco que pretenda usar o rating ORC com alguma alteração (por exemplo, sem balão ou com tripulação reduzida) deverá ter um certificado emitido com essa alteração. Não são aceites pedidos de «Special Scoring».`),
    P(TT`4.5 A AO pode transferir para ORC Open um barco que não apresente certificado ORC válido no prazo de inscrição.`));
  const ins=[P(TT`5.1 As inscrições fazem-se ${adrFim(d.inscForma)||TT`(por preencher)`}, até às ${adrB(adrHora(d.inscHora))} de ${adrB(adrDataTxt(d.inscData))}.`),
    P(TT`5.2 Taxa de inscrição: ${adrB(d.taxa)}.${adrFim(d.taxaInclui)?TT` A taxa inclui ${adrFim(d.taxaInclui)}.`:''}${adrFim(d.taxaAtraso)?TT` Inscrições depois da data limite: ${adrFim(d.taxaAtraso)}.`:''}`),
    P(TT`5.3 A inscrição só fica válida depois do pagamento da taxa. Ao inscrever o barco, o proprietário ou o seu representante aceita submeter-se às regras (RRV 4).`),
    P(TT`5.4 A inscrição será confirmada ${adrFim(d.confLocal)?adrB(d.confLocal):TT`(local por preencher)`}, no dia ${adrB(adrDataTxt(d.confData))}${adrT(d.confIni)?TT`, das ${adrB(adrHora(d.confIni))}`:''}${adrT(d.confFim)?TT` às ${adrB(adrHora(d.confFim))}`:''}, com apresentação de: certificado ORC (exceto ORC Open), apólice de seguro válida, licenças desportivas FPV ou da federação do país${d.licPub?TT`, licença de publicidade, quando aplicável`:''}${adrFim(d.confDocs)?', '+adrFim(d.confDocs):''}.`)];
  if(d.estrangeiros) ins.push(P(TT`5.5 Os velejadores estrangeiros apresentam a licença emitida pela sua federação nacional.`));
  sec('5',TT`INSCRIÇÃO`,ins);
  sec('6',TT`PUBLICIDADE`,P(TT`6.1 Os barcos podem ser obrigados a exibir publicidade escolhida e fornecida pela AO, segundo o Regulamento 20 da World Sailing (Código de Publicidade).`),
    so(d.licPub,P(TT`6.2 Os barcos com publicidade própria apresentam a respetiva licença da federação nacional.`)));
  const prog=(d.programa||[]).filter(x=>adrT(x.oque)).map(x=>[/^\d{4}-\d{2}-\d{2}$/.test(x.data||'')?irDM(x.data):TT`(data)`,adrHora(x.hora),adrT(x.oque)]);
  let k=4; const pr=[P(TT`7.1 Programa desportivo (hora local):`),T([TT`Data`,TT`Hora`,TT`Acontecimento`],prog),
    P(TT`7.2 Estão previstas **${adrT(d.nRegatas)||TT`(por preencher)`}** regata(s).${adrT(d.porDia)?TT` No máximo, ${adrT(d.porDia)} regata(s) por dia.`:''}`),
    P(TT`7.3 No último dia de regatas não haverá sinal de advertência depois das ${adrB(adrHora(d.ultimaHora))}.`)];
  if(d.juntar) pr.push(P(TT`7.${k++} Consoante o número de barcos, a CR pode juntar classes ou grupos numa só largada.`));
  if(adrLinhas(d.social).length) pr.push(P(TT`7.${k++} Programa social:`),LI(adrLinhas(d.social)));
  sec('7',TT`PROGRAMA`,pr);
  sec('8',TT`INSTRUÇÕES DE REGATA`,P(TT`As IR estarão disponíveis no QOA ${adrFim(d.irQuando)?TT`a partir de ${adrB(d.irQuando)}`:TT`antes da reunião de timoneiros`}. Não haverá versões impressas.`));
  sec('9',TT`INSPEÇÃO DE EQUIPAMENTO`,P(TT`9.1 [DP] Na água ou em terra, a CR ou a Comissão Técnica pode inspecionar qualquer barco, que se deve dirigir de imediato à área indicada. Estará sempre presente um tripulante.`),
    so(adrFim(d.selagem),P(TT`9.2 [DP] Os motores dos barcos ORC serão selados ${adrB(d.selagem)}.`)));
  sec('10',TT`LOCAL E ÁREA DE REGATA`,P(TT`10.1 A prova realiza-se em ${adrB(d.local)}. ${adrFim(d.area)?TT`A área de regata é ${adrFim(d.area)}.`:''}`.trim()),
    so(d.meteo,P(TT`10.2 Se as condições não o permitirem, uma regata costeira ou offshore pode ser convertida em regata inshore, sendo a decisão publicada no QOA até às ${adrHora(d.meteoHora)} do dia anterior.`)));
  const tp={bv:TT`barlavento-sotavento`,costeiro:TT`costeiro`,offshore:TT`offshore`,misto:TT`barlavento-sotavento e costeiros`}[d.percurso]||adrFim(d.percurso)||TT`(por preencher)`;
  sec('11',TT`PERCURSOS`,P(TT`Os percursos serão do tipo ${adrB(tp)}${adrT(d.milhas)?TT`, com cerca de **${adrT(d.milhas)} milhas**`:''}. O percurso de cada regata é indicado nas IR.`));
  const pe=[P(d.penal==='1'?TT`12.1 A RRV 44.1 é alterada: a penalização de Duas Voltas é substituída pela penalização de Uma Volta.`:TT`12.1 Aplica-se a penalização de Duas Voltas (RRV 44.1).`)];
  k=2; if(adrT(d.scp)) pe.push(P(TT`12.${k++} Pode ser usada a Penalização de Pontuação da RRV 44.3, de **${adrT(d.scp)} %**.`));
  if(d.motor) pe.push(P(TT`12.${k++} [DP] O motor só pode ser usado para socorrer uma pessoa ao mar, prestar assistência ou em emergência grave, e para carregar baterias ou acionar bombas sempre em ponto morto. Qualquer uso em regata é registado no livro de bordo e na declaração de chegada.`));
  sec('12',TT`SISTEMA DE PENALIZAÇÃO`,pe);
  const met=d.metodo==='texto'?adrB(d.metodoTxt):'**'+adrMetodo(d.metodo)+'**';
  k=5; const po=[P(TT`13.1 Aplica-se o Sistema de Pontuação Baixa do Apêndice A das RRV.`),
    P(TT`13.2 Tempo corrigido de cada regata: ${met}. A CR pode alterar o método antes do sinal de advertência, avisando todos os barcos.`),
    P(TT`13.3 São necessárias **${adrT(d.minRegatas)||'1'}** regata(s) completada(s) para validar a prova.`),
    P(adrFim(d.descartes)?TT`13.4 Descartes: ${adrFim(d.descartes)}.`:TT`13.4 Não há descartes: a pontuação de cada barco é o total das suas pontuações.`)];
  if(adrFim(d.coef)) po.push(P(TT`13.${k++} Coeficientes: ${adrFim(d.coef)}.`));
  if(adrT(d.prologo)) po.push(P(TT`13.${k++} A falta de participação no prólogo, ou uma pontuação DNC, DNF, RET, DSQ ou DNE no prólogo, penaliza em **${adrT(d.prologo)} %** o tempo corrigido da ${adrFim(d.prologoNome)||TT`regata principal`}.`));
  if(adrFim(d.recorde)) po.push(P(TT`13.${k++} O recorde da prova é o menor tempo real. Recorde atual: ${adrFim(d.recorde)}.`));
  sec('13',TT`PONTUAÇÃO E CLASSIFICAÇÃO`,po);
  sec('14',TT`EMBARCAÇÕES DE APOIO`,P(TT`[DP] As embarcações de apoio mantêm-se fora das áreas onde os barcos estão em regata. A sua amarração é da responsabilidade de cada participante.`));
  k=2; const se=[P(TT`15.1 [DP] Cada barco deverá ter a bordo um rádio VHF operacional e cumprir o equipamento da categoria OSR referida em 2.2.`)];
  if(adrFim(d.tracking)) se.push(P(TT`15.${k++} [DP] É obrigatório o sistema de seguimento ${adrB(d.tracking)}, através de um telemóvel com a localização ligada e bateria suficiente para toda a prova.`));
  se.push(P(TT`15.${k++} Um barco que se retire deverá informar a CR o mais depressa possível.`));
  sec('15',TT`SEGURANÇA`,se);
  const am=adrLinhas(d.amarras);
  if(am.length||adrFim(d.fundear)) sec('16',TT`AMARRAÇÕES`,...(am.length?[P(TT`16.1 Amarrações para os barcos inscritos dentro do prazo:`),LI(am)]:[]),so(adrFim(d.fundear),P(TT`16.${am.length?2:1} Os barcos devem ter equipamento próprio para fundear em ${adrFim(d.fundear)}.`)));
  else sec('16',TT`AMARRAÇÕES`,P(TT`Não há amarrações asseguradas pela AO.`));
  const pm=adrLinhas(d.premios).concat(d.premiosOpen?[TT`3 primeiros da classificação ORC Open`]:[]);
  sec('17',TT`PRÉMIOS`,P(TT`17.1 Serão atribuídos prémios a:`),LI(pm.length?pm:[TT`(por preencher)`]),P(TT`17.2 As penalizações são aplicadas antes da atribuição de qualquer prémio.`));
  sec('18',TT`DECLARAÇÃO DE RISCO`,P(TT`A RRV 3 estabelece: «A responsabilidade da decisão de um barco de participar numa regata ou de continuar em regata é exclusivamente sua.» Ao participar, cada concorrente aceita que a vela é uma atividade com riscos inerentes, incluindo danos materiais, lesões ou morte. A AO, as comissões e os oficiais não aceitam qualquer responsabilidade por danos materiais, lesões pessoais ou morte, ocorridos antes, durante ou depois da prova.`));
  sec('19',TT`SEGURO`,P(TT`Cada barco deverá estar coberto por uma apólice de seguro válida de responsabilidade civil contra terceiros, nos montantes mínimos legais${adrT(d.seguroMin)?TT` e de pelo menos **${adrT(d.seguroMin)}**`:''}, e de acidentes pessoais para os seus tripulantes.`));
  sec('20',TT`DIREITOS DE IMAGEM E PROTEÇÃO DE DADOS`,P(TT`20.1 Ao participar, os concorrentes autorizam gratuitamente a AO e os seus patrocinadores a usar e divulgar imagens, sons e vídeos captados durante a prova.`),
    P(TT`20.2 Os dados pessoais recolhidos na inscrição são tratados pela AO e pela ARVS só para a organização da prova e das classificações, segundo o Regulamento Geral sobre a Proteção de Dados (RGPD).`));
  sec('21',TT`CÓDIGO DE ÉTICA`,P(TT`Os participantes, acompanhantes, treinadores, dirigentes, árbitros e todos os envolvidos cumprem o Código de Ética da FPV.`));
  sec('22',TT`INFORMAÇÕES E CONTACTOS`,...(adrLinhas(d.contactos).length?adrLinhas(d.contactos).map(P):[P(TT`(por preencher)`)]),
    ...adrLinhas(d.extra).map(P), so(adrLinhas(d.anexos).length,P(TT`Anexos: ${adrLinhas(d.anexos).join('; ')}.`)));
  return L;
}
const ADR_FALTA=[['nome','nome da regata'],['local','local'],['dia1','data de início'],['clube','clube organizador'],['osrCat','categoria OSR'],['vhf','canal VHF'],['inscData','data limite das inscrições'],['taxa','taxa de inscrição'],['confLocal','local da confirmação das inscrições'],['nRegatas','número de regatas'],['ultimaHora','hora limite do último dia'],['contactos','contactos']];
function adrFalta(d){ const f=ADR_FALTA.filter(([k])=>!adrT(d[k])).map(x=>x[1]);
  if(!(d.programa||[]).some(x=>adrT(x.oque)&&adrT(x.hora))) f.push('programa (com horas)');
  if(d.grupos==='proprios'&&!adrT(d.gruposTxt)) f.push('grupos próprios');
  if(d.metodo==='texto'&&!adrT(d.metodoTxt)) f.push('método de tempo corrigido');
  if(!adrLinhas(d.premios).length) f.push('prémios');
  return f; }
/* Lista curta das secções que mudaram em relação à versão em vigor (vai no aviso do quadro) */
function adrResumo(antes,depois,st){ const A=new Map(adrSecoes(antes,st).map(s=>[s.num,JSON.stringify(s.blocos)])), mud=adrSecoes(depois,st).filter(s=>A.get(s.num)!==JSON.stringify(s.blocos)).map(s=>s.num);
  return mud.length?(mud.length>1?'Alteradas as secções ':'Alterada a secção ')+mud.join(', ').replace(/, ([^,]*)$/,' e $1')+'.':''; }

/* ---- servidor ---- */
function adrEstado(stId){ return ADR.m[stId]||(ADR.m[stId]={lido:false,busy:'',rec:null,dados:null,dirty:false,err:'',aprova:false}); }
async function adrLer(st){
  const E=adrEstado(st.id); if(E.busy) return; E.busy='ler';
  try{ const r=JSON.parse(await gasCall('adrLer',CAP.code||'',st.id));
    if(!r.ok) E.err=r.code==='fn'?'O servidor ainda não tem o editor do Anúncio de Regata (falta implementar a versão nova no Apps Script).':r.code==='denied'?'Sem permissão para esta prova, ou a sessão expirou.':'Não foi possível ler ('+r.code+').';
    else { const base=!r.adr&&r.base?irCopia(r.base.dados):null; if(base){ ['dia1','dia2','inscData','confData','extra'].forEach(k=>delete base[k]); (base.programa||[]).forEach(x=>x.data=''); }
      const doCl={}; if(r.clube&&r.clube.dados) ADR_DO_CLUBE.forEach(k=>{ if(r.clube.dados[k]!=null&&r.clube.dados[k]!=='') doCl[k]=irCopia(r.clube.dados[k]); });
      E.rec=r.adr||null; E.aprova=r.aprova!==false; E.dados=Object.assign(adrDefeito(st),r.adr?irCopia(r.adr.dados):Object.assign(doCl,base||{})); if(E.dados.traducoes&&r.adr&&r.adr.dados.en===undefined) E.dados.en=E.dados.es=true; delete E.dados.traducoes; E.base=base?r.base.epoca:''; E.dirty=false; E.err=''; }
  }catch(e){ E.err='Não foi possível ler: '+String(e&&e.message||e); }
  E.lido=true; E.busy=''; render();
}
const ADR_ERROS={denied:'Sem permissão, ou a sessão expirou.',ver:'Outra pessoa alterou este Anúncio de Regata entretanto. Carregue em «Repor a versão gravada».',estado:'O estado deste Anúncio de Regata mudou entretanto. Carregue em «Repor a versão gravada».',grande:'O texto é demasiado grande.',tamanho:'O PDF é demasiado grande.',motivo:'Escreva o motivo da devolução.'};
async function adrPedir(st,fn,args,okTxt){
  const E=adrEstado(st.id); E.busy=fn; V.msg=['warn','A gravar…']; render();
  let r; try{ r=JSON.parse(await gasCall(fn,CAP.code||'',st.id,...args)); }catch(e){ r={ok:false,code:'erro',msg:String(e&&e.message||e)}; }
  E.busy=''; V.msg=r.ok?(okTxt?['ok',okTxt]:null):['err',ADR_ERROS[r.code]||'Não foi possível ('+(r.msg||r.code)+').'];
  if(r.ok&&r.adr) E.rec=r.adr;
  render(); return r;
}
async function adrGravar(st,silencio){
  const E=adrEstado(st.id);
  const r=await adrPedir(st,'adrGravar',[E.dados,E.rec?E.rec.ver:0],silencio?'':'Rascunho guardado. Ainda não está público.');
  if(r.ok){ E.dados=irCopia(r.adr.dados); E.dirty=false; render(); }
  return r.ok;
}
async function adrSubmeter(st){
  const E=adrEstado(st.id), falta=adrFalta(E.dados);
  if(falta.length){ V.msg=['err','Falta preencher: '+falta.join(', ')+'.']; render(); return; }
  if(E.rec&&E.rec.pub&&!lgMudou(E.rec.pub.dados,E.dados)){ if(lgOn(E.dados).length&&!await lgPronto('adr',st)) return; if(lgPend('adr',st)) lgSo('adr',st); else { V.msg=['err','Não há alterações em relação ao Anúncio de Regata em vigor.']; render(); } return; }
  if(!await lgPronto('adr',st)) return;
  if((E.dirty||!E.rec)&&!await adrGravar(st,true)) return;
  if(E.aprova){ askConfirm(`Publicar ${E.rec.pub?'a alteração ao':'o'} Anúncio de Regata de ${st.name}? Fica logo público nos documentos e no quadro de avisos${lgOn(E.dados).length?', em português'+(lgOn(E.dados).length>1?', inglês e espanhol':' e em '+lgLista(lgOn(E.dados))):''}.`,()=>adrPublicar(st)); return; }
  await adrPedir(st,'adrSubmeter',[E.rec.ver],'Submetido. Aguarda aprovação da ARVS ou do Presidente da Comissão de Regatas.');
}
async function adrPublicar(st){
  const E=adrEstado(st.id); if(!E.rec) return;
  V.msg=['warn','A criar o PDF…']; E.busy='pdf'; render();
  try{
    const v=((docsEtapa(st).find(x=>x.type==='Anúncio de Regata')||{}).v||0)+1, res=E.rec.pub?adrResumo(E.rec.pub.dados,E.rec.dados,st):'';
    const bytes=await adrPdf(st,E.rec.dados,{versao:E.rec.pub?v:0});
    E.busy='';
    const r=await adrPedir(st,'adrPublicar',[E.rec.ver,u8b64(bytes),res],E.rec.pub?'Publicada a nova versão do Anúncio de Regata nos documentos e no quadro de avisos.':'Anúncio de Regata publicado nos documentos e no quadro de avisos.');
    if(r.ok){ E.dados=Object.assign(adrDefeito(st),irCopia(r.adr.dados)); await recarregarEstado(); render(); await lgDepois('adr',st); }
  }catch(e){ E.busy=''; V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; render(); }
}
async function adrPrever(st){
  const E=adrEstado(st.id), w=navigator.pdfViewerEnabled===false?null:window.open('','_blank'); V.msg=['warn','A criar a pré-visualização…']; render();
  try{ const bytes=await adrPdf(st,E.dados,{previa:true}), url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    if(w) w.location=url; else { const a=document.createElement('a'); a.href=url; a.download='AdR_previsualizacao.pdf'; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(()=>URL.revokeObjectURL(url),600000); V.msg=w?null:['ok','Pré-visualização descarregada: AdR_previsualizacao.pdf.']; }
  catch(e){ if(w) w.close(); V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; }
  render();
}

const dlHoje=ag=>DL==='pt'?ag.toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric'}):dlData([0,ag.getFullYear(),ag.getMonth()+1,ag.getDate()]);
/* ---- PDF (jsPDF, como o aviso aos concorrentes das IR) ---- */
async function adrPdf(st,d,op){
  const jsPDF=await pdfLib(), doc=new jsPDF({unit:'mm',format:'a4'});
  const [logo,arvs]=await Promise.all([irLogoPng(st.club&&Object.assign({},LOGO_BASE,S.logos||{})[st.club]),irLogoPng('https://campeonatoalgarve.github.io/velaligeira/logo-arvs.png')]);
  const PL=await patPdfLogos(st), rod=!!(PL.onde&&PL.onde.rodape&&PL.logos.length), lim=rod?258:275;
  DL=op.lang||'pt'; try{ /* daqui para baixo não há esperas: a língua vale até ao fim */
  const ctx={y:20, cabe(h){ if(this.y+h>lim){ doc.addPage(); this.y=20; } }};
  const poe=(l,cx,cy,maxW,maxH)=>{ if(!l) return; const k=Math.min(maxW/l.w,maxH/l.h), w=l.w*k, h=l.h*k; doc.addImage(l.url,'PNG',cx-w/2,cy-h/2,w,h); };
  doc.setTextColor(0); poe(arvs,32,28,40,24); poe(logo,178,28,28,28);
  ctx.y=24; irPara(doc,ctx,`**${adrFim(d.nome)||st.name}**`,52,106,15,true); ctx.y+=1;
  irPara(doc,ctx,`${adrFim(d.local)} · ${adrDatas(d.dia1,d.dia2)}`,52,106,10,true); ctx.y=Math.max(ctx.y+4,46);
  irCaixa(doc,ctx,[TT`ANÚNCIO DE REGATA`+(op.versao>1?TT` · VERSÃO ${op.versao}`:'')],13);
  if(adrFim(d.rankings)){ irPara(doc,ctx,TT`Prova pontuável para: **${adrFim(d.rankings)}**.`,15,180,10,true); ctx.y+=3; }
  irPara(doc,ctx,TT`As notações [DP] significam que a penalização por infringir essa regra pode ser inferior à desclassificação, a critério da Comissão de Protestos.`,15,180,8.5); ctx.y+=3; if(op.lang){ irPara(doc,ctx,TT`Tradução do texto português. Em caso de conflito, prevalece a versão portuguesa.`,15,180,8.5); ctx.y+=3; }
  const sg=t=>String(t).replace(/≥/g,'>=').replace(/≤/g,'<='); /* o tipo de letra do PDF não tem ≥ nem ≤ */
  adrSecoes(JSON.parse(sg(JSON.stringify(d))),st).forEach(s=>{ ctx.y+=1.5; ctx.cabe(18); irPara(doc,ctx,`**${s.num}. ${s.tit}**`,15,180,10.5); ctx.y+=1.2;
    s.blocos.forEach(b=>{ if(b.t==='p'){ irPara(doc,ctx,b.text,20,175,10); ctx.y+=1.6; }
      else if(b.t==='li') b.items.forEach((it,i)=>{ ctx.cabe(5); doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.text(s.num==='2'||s.num==='4'?`${i+1})`:'•',22,ctx.y); irPara(doc,ctx,it+(s.num==='2'&&i<b.items.length-1?';':s.num==='2'||s.num==='4'?'.':''),28,167,10); ctx.y+=1; });
      else irTabela(doc,ctx,b,20,175); }); });
  ctx.y+=8; ctx.cabe(14); const ag=new Date();
  irPara(doc,ctx,`**${TT`A Autoridade Organizadora`}** – ${adrFim(d.clube)}`,15,180,10); irPara(doc,ctx,dlHoje(ag),15,180,10);
  if(PL.onde&&PL.onde.ultima&&PL.logos.length){ ctx.y+=8; ctx.cabe(40); irPara(doc,ctx,TT`**Patrocinadores**`,15,180,10.5,true); ctx.y+=2; const por=6, linhas=[]; for(let i=0;i<PL.logos.length;i+=por) linhas.push(PL.logos.slice(i,i+por)); linhas.forEach(l=>{ ctx.cabe(24); patFaixa(doc,l,ctx.y,18); ctx.y+=24; }); }
  const n=doc.internal.getNumberOfPages();
  for(let i=1;i<=n;i++){ doc.setPage(i); doc.setTextColor(90); doc.setFont('helvetica','normal'); doc.setFontSize(7.5);
    if(rod){ doc.setDrawColor(200); doc.setLineWidth(.2); doc.line(15,269,195,269); patFaixa(doc,PL.logos,271,12); }
    doc.text(irWin(`${adrFim(d.nome)||st.name} · ${TT`Anúncio de Regata`}${op.versao>1?TT` (versão ${op.versao})`:''}`),15,289); doc.text(TT`Página ${i} de ${n}`,195,289,{align:'right'}); doc.setTextColor(0);
    if(op.previa){ doc.saveGraphicsState(); doc.setGState(new doc.GState({opacity:.22})); doc.setTextColor(204,26,26); doc.setFont('helvetica','bold'); doc.setFontSize(28); doc.text(TT`PRÉ-VISUALIZAÇÃO – NÃO APROVADO`,38,222,{angle:45}); doc.restoreGraphicsState(); } }
  return new Uint8Array(doc.output('arraybuffer')); } finally{ DL='pt'; }
}

/* ---- formulário ---- */
/* Resumo de cada regra do ponto 2 (e da 4.1), para quem preenche: o que é e quando muda alguma coisa */
const ADR_REGRAS_AJUDA=`<details style="margin:0 0 10px"><summary>O que diz cada regra do ponto 2</summary><ul class="note" style="margin:6px 0 0 18px">
  <li><b>RRV 2025-2028</b> – as Regras de Regata à Vela da World Sailing em vigor até ao fim de 2028.</li>
  <li><b>Prescrições da FPV</b> – alterações e acrescentos que a federação portuguesa faz às RRV. Se a regata passar por águas espanholas, aplicam-se lá as da RFEV (RRV 88.1).</li>
  <li><b>Regulamentos Desportivos da FPV</b> – licenças, seguros e outras regras da federação para as provas em Portugal.</li>
  <li><b>ORC Rating Systems e IMS</b> – as regras do sistema de rating ORC e da medição dos barcos (certificados, tripulação, velas).</li>
  <li><b>RRV 87</b> – permite ao AdR alterar regras de classe, por exemplo limitar velas ou o peso da tripulação. Só se preenche se for preciso.</li>
  <li><b>Offshore Special Regulations (OSR)</b> – o equipamento de segurança obrigatório a bordo. Categoria 3: regatas costeiras em mar aberto, mais longe da costa ou de noite; Categoria 4: regatas curtas junto à costa, de dia; Categoria 5: regatas inshore em águas abrigadas.</li>
  <li><b>RIEAM</b> – o regulamento para evitar abalroamentos no mar. Do pôr ao nascer do sol substitui a Parte 2 das RRV (regras de rumo entre barcos).</li>
  <li><b>RRV 63.5(c)</b> – se o AdR e as IR se contradisserem, a Comissão de Protestos aplicaria a regra que achar mais justa. O AdR troca isso por uma regra simples: prevalecem as IR.</li>
  <li><b>RRV 90.3(e)</b> – fecha as classificações: depois de passarem 24 horas sobre o fim do prazo de protestos da última regata, a última decisão da Comissão de Protestos ou a publicação dos resultados, já não se pode pedir que as classificações sejam alteradas (exceto por decisões das RRV 6, 69 ou 71). O AdR pode mudar as 24 horas.</li>
  <li><b>RRV 60 (no ponto 4.1)</b> – o rating atribuído aos barcos ORC Open não pode ser motivo de protesto nem de pedido de reparação.</li></ul></details>`;
const adrBlocoHtml=b=>b.t==='li'?`<ul style="margin:4px 0 4px 18px">${b.items.map(x=>`<li>${irRico(x)}</li>`).join('')}</ul>`:irBlocoHtml(b);
function secAdR(filt){
  const list=S.stages.filter(s=>gereADR(s)&&(!filt||filt(s)));
  if(!list.length) return '<div class="empty">Não tem provas para preparar o Anúncio de Regata.</div>';
  if(!list.some(s=>s.id===V.stage)){ const nx=nextStage(); V.stage=(nx&&list.some(s=>s.id===nx.id)?nx:list[0]).id; }
  const st=stage(V.stage), E=adrEstado(st.id);
  const tabs=list.length>1&&!filt?`<div class="tabs" role="group" aria-label="Prova">${list.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)}</button>`).join('')}</div>`:'';
  if(!E.lido){ adrLer(st); return tabs+'<p class="mute">A carregar o Anúncio de Regata…</p>'; }
  if(E.err) return tabs+`<div class="msg err">${esc(E.err)}</div><button class="sm" data-act="adrrecarregar">Recarregar</button>`;
  const rec=E.rec, d=E.dados, estado=rec?rec.estado:'', fechado=estado==='submetido', pub=rec&&rec.pub, dis=fechado||E.busy?'disabled':'';
  const inp=(k,label,extra='')=>`<label class="fld"><span>${label}</span><input data-adr="${k}" value="${esc(d[k]==null?'':d[k])}" ${extra} ${dis}></label>`;
  const area=(k,label,rows,ph='')=>`<label class="fld"><span>${label}</span><textarea data-adr="${k}" rows="${rows}" placeholder="${esc(ph)}" ${dis}>${esc(d[k]||'')}</textarea></label>`;
  const chk=(k,label)=>`<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" data-adr="${k}" data-adrre="1" ${d[k]?'checked':''} ${dis} style="width:20px;height:20px;min-height:0">${label}</label>`;
  const sel=(k,label,ops)=>`<label class="fld"><span>${label}</span><select data-adr="${k}" data-adrre="1" ${dis}>${ops.map(([v,t])=>`<option value="${v}" ${String(d[k])===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
  const prog=`<div class="scroll"><table><thead><tr><th>Data</th><th>Hora</th><th>Acontecimento</th><th></th></tr></thead><tbody>${(d.programa||[]).map((r,i)=>`<tr><td><input type="date" data-adr="programa.${i}.data" value="${esc(r.data||'')}" aria-label="Data" style="width:10em" ${dis}></td><td><input type="time" data-adr="programa.${i}.hora" value="${esc(r.hora||'')}" aria-label="Hora" style="width:7em" ${dis}></td><td><input data-adr="programa.${i}.oque" value="${esc(r.oque||'')}" aria-label="Acontecimento" style="min-width:14em;width:100%" ${dis}></td><td><button class="sm ghost" data-act="adrdel" data-i="${i}" aria-label="Remover linha" ${dis}>✕</button></td></tr>`).join('')}</tbody></table></div><button class="sm ghost" data-act="adradd" ${dis}>+ Linha</button>`;
  const estadoCard=`<div class="card" style="margin-bottom:14px"><h2 style="margin-bottom:6px">Anúncio de Regata · ${esc(st.name)}</h2>
    <p style="margin:0"><span class="badge ${(ADR_EST[estado]||['b-none'])[0]}">${(ADR_EST[estado]||['',E.base?'Por submeter (dados da edição anterior)':'Por preencher (valores do modelo)'])[1]}</span>${pub?` <span class="note">Em vigor desde ${esc(quandoTxt(pub.at))}${pub.v>1?' · versão '+pub.v:''}</span>`:''}</p>
    ${!rec&&E.base?`<div class="msg warn">Já vem preenchido com o Anúncio de Regata da época <b>${esc(E.base)}</b>. Preencha as datas e reveja tudo antes de submeter.</div>`:''}
    ${estado==='devolvido'?`<div class="msg warn"><b>Motivo da devolução:</b> ${esc(rec.motivo||'')}</div>`:''}
    ${pub&&!fechado?`<p class="note">O Anúncio de Regata já está publicado. Uma alteração ${E.aprova?'publicada aqui':'aprovada'} substitui o PDF e sai como nova versão, com aviso no quadro de avisos.</p>`:''}
    <p class="note" style="margin-bottom:0">O texto fixo e a numeração são iguais em todas as regatas (RRV 2025-2028 e regras ORC). Preencha só os campos; já vêm com os valores habituais.${E.aprova?'':' Depois de submeter, a ARVS ou o Presidente da Comissão de Regatas aprova e publica.'}</p>
    ${rec&&(rec.hist||[]).length?`<details><summary>Histórico</summary><ul class="log">${rec.hist.slice().reverse().map(h=>`<li>${esc(h.at)} · ${esc(h.by)} · ${esc(h.txt)}</li>`).join('')}</ul></details>`:''}</div>`;
  const form=`<div class="card" style="margin-bottom:14px">
    <h3 style="margin-top:0">Prova e organização (cabeçalho e 1)</h3><div class="grid2"><div>${inp('nome','Nome da regata')}${inp('local','Local(is)','placeholder="ex.: Lagos – Palos de la Frontera"')}${inp('clube','Clube organizador')}${inp('coorg','Co-organizadores (opcional)')}</div>
    <div>${inp('dia1','Data de início','type="date"')}${inp('dia2','Data de fim (vazio se for só um dia)','type="date"')}${inp('apoios','1.2 Apoios (opcional)','placeholder="ex.: Câmara Municipal de …, Marina de …"')}${inp('rankings','Pontua para (opcional)','placeholder="ex.: Campeonato do Algarve de Cruzeiros 2026/27"')}</div></div>
    <h3>Regras (2)</h3>${ADR_REGRAS_AJUDA}<div class="grid2"><div>${sel('osrCat','Categoria OSR',[['3','3 – costeira / offshore'],['4','4 – costeira junto à costa'],['5','5 – inshore']])}${inp('osrEd','Edição das OSR')}${inp('prazo903','Prazo da RRV 90.3(e), em horas','inputmode="numeric"')}</div>
    <div>${inp('regul','Regulamento do ranking (vazio se não pontuar)')}${inp('osrAlt','Alterações às OSR (opcional)')}${inp('altClasse','Alterações às regras ORC, RRV 87 (opcional)')}</div></div>
    ${chk('rfev','A regata passa por águas espanholas (prescrições da RFEV)')}
    <h3>Comunicação (3)</h3><div class="grid2">${inp('quadro','Quadro Oficial de Avisos')}${inp('vhf','Canal VHF','inputmode="numeric"')}</div>${chk('whatsapp','Grupo WhatsApp com os participantes')}
    <h3>Elegibilidade e classes (4)</h3><div class="grid2"><div>${inp('compMin','Comprimento mínimo (m)')}${inp('certHoras','Antecedência mínima do certificado (horas)','inputmode="numeric"')}</div>
    <div>${sel('grupos','Grupos ORC',[['reg','Grupos ORC do Campeonato do Algarve'],['proprios','Grupos próprios']])}${d.grupos==='proprios'?inp('gruposTxt','Grupos próprios e limites','placeholder="ex.: Grupo A CDL ≥ 10,00; Grupo B CDL < 10,00; Sportboat"'):''}${inp('minGrupo','Mínimo de barcos por grupo','inputmode="numeric"')}</div></div>
    <h3>Inscrição (5)</h3><div class="grid2"><div>${inp('inscForma','Onde se inscrevem (completa «As inscrições fazem-se …»)')}${inp('inscData','Data limite','type="date"')}${inp('inscHora','Hora limite','type="time"')}${inp('taxa','Taxa de inscrição','placeholder="ex.: 40 € por tripulante; 30 € até 15 anos"')}</div>
    <div>${inp('taxaInclui','A taxa inclui (opcional)','placeholder="ex.: os atos sociais e as ofertas da regata"')}${inp('taxaAtraso','Depois da data limite (opcional)','placeholder="ex.: taxa adicional de 80 € por barco"')}${inp('confLocal','Confirmação: local (completa «será confirmada …»)','placeholder="ex.: no secretariado da Marina de Lagos"')}<div class="grid2">${inp('confData','Confirmação: dia','type="date"')}<div class="grid2">${inp('confIni','Das','type="time"')}${inp('confFim','Às','type="time"')}</div></div></div></div>
    ${inp('confDocs','Outros documentos a apresentar (opcional)','placeholder="ex.: livrete da embarcação"')}${chk('licPub','Pedir licença de publicidade, quando aplicável')}${chk('estrangeiros','Esperam-se velejadores estrangeiros')}
    <h3>Programa (7)</h3>${prog}<div class="grid2">${inp('nRegatas','Número de regatas previstas','inputmode="numeric"')}${inp('porDia','Máximo de regatas por dia (opcional)','inputmode="numeric"')}</div>
    <div class="grid2">${inp('ultimaHora','Último dia: sem sinal de advertência depois das','type="time"')}<div></div></div>${chk('juntar','A CR pode juntar classes ou grupos numa largada')}
    ${area('social','Programa social (opcional, um acontecimento por linha)',3,'ex.: 10/07 21h00 – Jantar de apresentação das tripulações')}
    <h3>Instruções de Regata, inspeção, local e percursos (8 a 11)</h3><div class="grid2"><div>${inp('irQuando','IR disponíveis a partir de (opcional)','placeholder="ex.: 22 de julho, às 18h00"')}${inp('selagem','Selagem dos motores ORC (opcional)','placeholder="ex.: após a chegada à Marina de Lagos"')}${inp('area','Área de regata (opcional)','placeholder="ex.: ao largo da costa entre Lagos e Mazagón"')}</div>
    <div>${sel('percurso','Tipo de percurso',[['costeiro','Costeiro'],['bv','Barlavento-sotavento'],['offshore','Offshore'],['misto','Barlavento-sotavento e costeiros']])}${inp('milhas','Distância aproximada em milhas (opcional)','inputmode="decimal"')}</div></div>
    ${chk('meteo','Com mau tempo, uma costeira pode passar a inshore')}${d.meteo?`<div class="grid2">${inp('meteoHora','Decisão publicada até às (dia anterior)','type="time"')}<div></div></div>`:''}
    <h3>Penalizações (12)</h3><div class="grid2">${sel('penal','Penalização',[['2','Duas Voltas (RRV 44.1)'],['1','Uma Volta (altera a RRV 44.1)']])}${inp('scp','Penalização de Pontuação, % (vazio se não houver)','inputmode="numeric"')}</div>${chk('motor','Regras de uso do motor (pessoa ao mar, baterias, bombas)')}
    <h3>Pontuação (13)</h3><div class="grid2"><div>${sel('metodo','Tempo corrigido',[['tod','Tempo sobre Distância (ToD) All Purpose'],['tot','Tempo sobre Tempo (ToT) All Purpose'],['texto','Outro (escrever)']])}${d.metodo==='texto'?inp('metodoTxt','Método','placeholder="ex.: ToT no prólogo e ToD na regata costeira"'):''}${inp('minRegatas','Regatas para validar a prova','inputmode="numeric"')}</div>
    <div>${inp('descartes','Descartes (vazio = sem descartes)','placeholder="ex.: com 4 regatas, exclui-se a pior pontuação"')}${inp('coef','Coeficientes (opcional)')}</div></div>
    <div class="grid2">${inp('prologo','Penalização por faltar ao prólogo, % (opcional)','inputmode="numeric"')}${inp('prologoNome','Regata penalizada (opcional)','placeholder="ex.: regata costeira"')}</div>${inp('recorde','Recorde da prova (opcional)','placeholder="ex.: 09:38:34, ALKEVIR II (Melges 24), 2018"')}
    <h3>Segurança, amarrações, prémios e seguro (15 a 19)</h3><div class="grid2"><div>${inp('tracking','Sistema de seguimento obrigatório (opcional)','placeholder="ex.: www.estela.co"')}${inp('fundear','Fundear com equipamento próprio em (opcional)','placeholder="ex.: Faro e Tavira"')}${inp('seguroMin','Seguro mínimo além do legal (opcional)','placeholder="ex.: 1 500 000 €"')}</div>
    <div>${area('amarras','Amarrações (opcional, uma por linha)',3,'ex.: Marina de Lagos – grátis nas noites de 9 e 10 de julho')}</div></div>
    ${area('premios','17.1 Prémios (um por linha)',3)}${chk('premiosOpen','Prémios também para os 3 primeiros ORC Open')}
    <h3>Contactos e anexos (22)</h3>${area('contactos','Contactos (uma linha por clube)',3,'ex.: Clube de Vela de Lagos – Cais da Solaria, 8600 Lagos · 282 762 256 · clubevelalagos@gmail.com')}
    ${area('extra','Informações adicionais (opcional, um parágrafo por linha)',2)}${area('anexos','Anexos (opcional, um por linha)',2,'ex.: Anexo 1 – Área de regata')}</div>`;
  const leitura=`<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">${pub?'Alteração submetida':'Anúncio de Regata submetido'}</h3>${adrSecoes(d,st).map(s=>`<p style="margin:8px 0 2px"><b>${s.num}. ${esc(s.tit)}</b></p>${s.blocos.map(adrBlocoHtml).join('')}`).join('')}</div>`;
  const acoes=`<div class="card"><div class="row"><button data-act="adrprever" ${E.busy?'disabled':''}>Pré-visualizar PDF</button>
    ${!fechado?`<button data-act="adrgravar" ${E.busy?'disabled':''}>Guardar rascunho</button><button class="pri" data-act="adrsubmeter" ${E.busy?'disabled':''}>${E.aprova?(pub?'Publicar a alteração':'Publicar'):'Submeter para aprovação'}</button>`:`<button class="ghost" data-act="adrretirar" ${E.busy?'disabled':''}>Retirar o pedido (voltar a editar)</button>`}
    ${pub&&!fechado&&estado!=='publicado'?'<button class="ghost" data-act="adrdescartar">Descartar alterações</button>':''}
    <button class="ghost" data-act="adrrecarregar">Repor a versão gravada</button></div>
    ${fechado&&E.aprova?`<hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><h3 style="margin-top:0">Aprovação</h3><p class="note">Confira a pré-visualização. Ao aprovar, o PDF é criado e fica logo público nos documentos e no quadro de avisos da prova.</p>
      <div class="row"><button class="pri" data-act="adraprovar" ${E.busy?'disabled':''}>Aprovar e publicar</button></div>
      <label class="fld" style="margin-top:12px"><span>Motivo (obrigatório para devolver)</span><textarea data-adrmotivo="1" rows="2">${esc(E.motivo||'')}</textarea></label><button class="warn" data-act="adrdevolver" ${E.busy?'disabled':''}>Devolver ao clube</button>`:''}
    ${fechado&&!E.aprova?'<p class="note">Aguarda a aprovação da ARVS ou do Presidente da Comissão de Regatas da prova.</p>':''}</div>`;
  return tabs+estadoCard+(fechado?leitura:form)+patCartao(st)+lgCartao('adr',st,dis)+acoes;
}
function adrClick(a,t){
  const st=stage(V.stage); if(!st) return; const E=adrEstado(st.id);
  if(a==='adrrecarregar'){ const go=()=>{ delete ADR.m[st.id]; V.msg=null; render(); }; if(E.dirty) askConfirm('Há alterações por guardar. Repor a versão gravada e perdê-las?',go); else go(); return; }
  if(!E.lido||!E.dados) return;
  if(a==='adradd'){ (E.dados.programa=E.dados.programa||[]).push({data:E.dados.dia1||'',hora:'',oque:''}); E.dirty=true; render(); return; }
  if(a==='adrdel'){ E.dados.programa.splice(+t.dataset.i,1); E.dirty=true; render(); return; }
  if(a==='adrgravar'){ adrGravar(st); return; }
  if(a==='adrsubmeter'){ adrSubmeter(st); return; }
  if(a==='adrprever'){ adrPrever(st); return; }
  if(a==='adraprovar'){ askConfirm(`Aprovar e publicar o Anúncio de Regata de ${st.name}? Fica logo público.`+(docsEtapa(st).some(x=>x.type==='Anúncio de Regata')?' Substitui o PDF do Anúncio de Regata que já está publicado.':''),()=>adrPublicar(st)); return; }
  if(a==='adrdevolver'){ const m=(E.motivo||'').trim(); if(!m){ V.msg=['err','Escreva o motivo da devolução.']; render(); return; }
    adrPedir(st,'adrDevolver',[E.rec.ver,m],'Devolvido ao clube, com o motivo.').then(r=>{ if(r.ok){ E.motivo=''; render(); } }); return; }
  if(a==='adrretirar'){ adrPedir(st,'adrRetirar',[E.rec.ver],'Pedido retirado. Pode voltar a editar.'); return; }
  if(a==='adrdescartar'){ askConfirm('Descartar as alterações e voltar ao Anúncio de Regata em vigor?',async()=>{ const r=await adrPedir(st,'adrDescartar',[],'Alterações descartadas.'); if(r.ok){ delete ADR.m[st.id]; render(); } }); return; }
}
function adrValor(t){
  const E=ADR.m[V.stage]; if(!E) return false;
  if(t.dataset.adrmotivo){ E.motivo=t.value; return false; }
  const k=t.dataset.adr; if(!k||!E.dados) return false;
  const p=k.split('.'), v=t.type==='checkbox'?t.checked:t.value;
  if(p.length===3) E.dados[p[0]][+p[1]][p[2]]=v; else E.dados[p[0]]=v;
  E.dirty=true; return !!t.dataset.adrre;
}
document.addEventListener('input',ev=>{ if(ev.target.dataset&&(ev.target.dataset.adr||ev.target.dataset.adrmotivo)) adrValor(ev.target); });
document.addEventListener('change',ev=>{ const t=ev.target; if(t.dataset&&t.dataset.adr&&adrValor(t)) render(); });
window.addEventListener('beforeunload',ev=>{ if(Object.values(ADR.m).some(E=>E.dirty)){ ev.preventDefault(); ev.returnValue=''; } });

/* ---------- Instruções de Regata por prova (só cruzeiros, editor) ----------
   Modelo comum feito a partir das IR da Volta ao Algarve, do Troféu Ria Formosa e da Regata dos Portos dos Descobrimentos, com as
   regras das RRV 2025-2028. Texto fixo e numeração iguais em todas as provas; os dados vêm do Anúncio de Regata da prova.
   Cada regata ou etapa tem um anexo (percurso, linhas, tempo limite e mapa). Publicam logo, sem aprovação: ARVS, clube organizador e PCR.
   Depois de publicadas, cada alteração sai como aditamento numerado (os outros nomeados também podem publicar aditamentos). */
const IDR={m:{}};
const temIdrTab=()=>MOD==='cru'&&temIRtab();
/* Campos iguais aos do Anúncio de Regata: chave → nome para mostrar */
const IDR_DO_ADR={nome:'nome',local:'local',dia1:'data de início',dia2:'data de fim',clube:'clube',coorg:'co-organizadores',rankings:'rankings',osrCat:'categoria OSR',rfev:'águas espanholas',quadro:'quadro de avisos',vhf:'canal VHF',whatsapp:'WhatsApp',
  programa:'programa',nRegatas:'número de regatas',ultimaHora:'hora limite do último dia',social:'programa social',area:'área de regata',penal:'penalização',scp:'penalização de pontuação',metodo:'tempo corrigido',metodoTxt:'tempo corrigido',minRegatas:'regatas para validar',
  descartes:'descartes',coef:'coeficientes',prologo:'penalização do prólogo',prologoNome:'penalização do prólogo',tracking:'seguimento',selagem:'selagem dos motores',premios:'prémios',premiosOpen:'prémios ORC Open',seguroMin:'seguro mínimo',contactos:'contactos'};
/* Campos do clube e não da prova: numas IR novas vêm das últimas que o clube gravou */
const IDR_DO_CLUBE=['altAntes','altProg','oral','sinaisTerra','minSR','bandeiras','desmarque','encurtar','balizas','bandeiraCR','linhaLargada','linhaChegada','minDNS','ocsPen','milha','minProtesto','salaAud','telefone','custos','navegacao','motor','barcos'];
const idrRegVazia=(n,p)=>({nome:'Regata '+n,data:p&&p.data||'',hora:p&&p.hora||'',percurso:'',dist:'',largada:'',chegada:'',limTipo:'dur',lim:'',limData:'',notas:'',mapa:''});
function idrDefeito(st,adr){
  const a=Object.assign(adrDefeito(st),adr||{}), d={}; Object.keys(IDR_DO_ADR).forEach(k=>d[k]=irCopia(a[k]==null?'':a[k]));
  const adv=(a.programa||[]).filter(x=>/advert|largada/i.test(x.oque||'')), n=Math.max(1,Math.min(12,parseInt(a.nRegatas,10)||1));
  return Object.assign(d,{en:!!a.en,es:!!a.es,trad:irCopia(a.trad||{}), altAntes:'2 horas',altProg:'às 20h00 do dia anterior',oral:true, sinaisTerra:'',minSR:'30',
    bandeiras:[{c:'ORC e ORC Open',b:'Bandeira «Q»'}], desmarque:true, encurtar:true,
    balizas:[{b:'Largada',f:'',c:''},{b:'Desmarque',f:'',c:''},{b:'Percurso',f:'',c:''},{b:'Chegada',f:'',c:''}], bandeiraCR:'branca com as letras «CR»',
    linhaLargada:'o mastro com a bandeira da CR, no barco da CR, e a baliza de largada', linhaChegada:'o mastro com a bandeira azul, no barco da CR, e a baliza de chegada', minDNS:'10', ocsPen:'', milha:true,
    minProtesto:String(prazoMin(st.id)||60), salaAud:'', telefone:'', custos:false, navegacao:true, motor:true, barcos:'com uma bandeira branca com as letras «CR»', extra:'',
    regatas:Array.from({length:n},(_,i)=>idrRegVazia(i+1,adv[i]||adv[0])), anexos:[]}); }
/* Lista única dos anexos: primeiro um por regata, depois os outros */
const idrAnexos=d=>(d.regatas||[]).map(r=>({r,tit:adrT(r.nome)||TT`Regata`})).concat((d.anexos||[]).map(x=>({x,tit:adrT(x.titulo)||TT`(sem título)`}))).map((o,i)=>Object.assign(o,{n:i+1}));
/* aceita 6:30, 06:30, 6h30, 6h e 6 */
const idrDurOk=h=>{ const m=/^(\d{1,2})\s*(?:[:hH.]\s*([0-5]\d)?)?$/.exec(adrT(h)); return m&&(+m[1]||+m[2])?m:null; };
const idrDur=h=>{ const m=idrDurOk(h); return m?`${+m[1]}h${m[2]||'00'}`:TT`(por preencher)`; };
const idrLimTxt=r=>r.limTipo==='hora'?TT`até às ${adrB(adrT(r.lim)?adrHora(r.lim):'')} de ${adrDataTxt(r.limData||r.data)}`:TT`**${idrDur(r.lim)}** depois do sinal de largada, em tempo real`;
/* Texto: serve a pré-visualização, o PDF e as diferenças. Mesmo formato do Anúncio: [{num,tit,blocos}] */
function idrSecoes(d){
  const P=text=>({t:'p',text}), LI=items=>({t:'li',items}), T=(head,rows)=>({t:'tab',head,rows}), L=[], so=(c,x)=>c?x:null;
  /* os números são postos aqui: as cláusulas opcionais ficam no fim de cada ponto, para não mexerem com os números das outras */
  const sec=(tit,...b)=>{ const num=String(L.length+1); let k=0; L.push({num,tit,blocos:b.flat().filter(Boolean).map(x=>x.t==='p'&&!x.livre?{t:'p',text:`${num}.${++k} ${x.text}`}:x)}); };
  const A=idrAnexos(d), nr=(d.regatas||[]).length, vhf=adrT(d.vhf)||TT`(por preencher)`, q=adrFim(d.quadro)||ADR_URL, tel=adrFim(d.telefone), faixa=nr===2?TT`Anexos 1 e 2`:nr>2?TT`Anexos 1 a ${nr}`:TT`Anexo 1`;
  sec(TT`ORGANIZAÇÃO E REGRAS`,
    P(TT`A Autoridade Organizadora (AO) é o ${adrB(d.clube)}${adrFim(d.coorg)?TT`, em conjunto com ${adrB(d.coorg)}`:''}, com o apoio da Federação Portuguesa de Vela (FPV) e da Associação Regional de Vela do Sul (ARVS).`),
    P(TT`A prova é disputada de acordo com as regras, tal como definidas nas Regras de Regata à Vela (RRV) 2025-2028, e com as indicadas no ponto 2 do Anúncio de Regata (AdR), incluindo as Offshore Special Regulations (OSR), Categoria **${adrT(d.osrCat)||TT`(por preencher)`}**.`),
    P(TT`Entre o pôr e o nascer do sol oficiais, a Parte 2 das RRV é substituída pelas regras de rumo do Regulamento Internacional para Evitar Abalroamentos no Mar (RIEAM).`),
    P(TT`Em caso de conflito entre o AdR e estas Instruções de Regata (IR), prevalecem as IR. Isto altera a RRV 63.5(c).`),
    P(TT`Se estas IR forem publicadas também noutras línguas, em caso de conflito prevalece a versão portuguesa.`),
    so(d.rfev,P(TT`Em águas espanholas aplicam-se também as prescrições da Real Federación Española de Vela (RFEV), segundo a RRV 88.1.`)));
  sec(TT`CLASSES E GRUPOS`,P(TT`As classes são ORC e ORC Open. Os grupos são os indicados no AdR.`),P(TT`A constituição final dos grupos é publicada no Quadro Oficial de Avisos (QOA) antes do primeiro sinal de advertência.`));
  sec(TT`AVISOS AOS CONCORRENTES`,P(TT`Os avisos aos concorrentes são publicados no QOA, que é online, em ${q}.`),so(d.whatsapp,P(TT`O grupo WhatsApp da prova serve só de apoio e não substitui o QOA.`)));
  sec(TT`ALTERAÇÕES ÀS INSTRUÇÕES DE REGATA`,P(TT`Qualquer alteração às IR é publicada no QOA pelo menos ${adrB(d.altAntes)} antes do primeiro sinal de advertência do dia em que entra em vigor. As alterações ao programa são publicadas até ${adrB(d.altProg)}.`),
    so(d.oral,P(TT`Na água, a Comissão de Regatas (CR) pode alterar as IR oralmente, por VHF, no canal **${vhf}**, comunicando a alteração a todos os barcos antes do sinal de advertência (RRV 90.2(c)).`)));
  sec(TT`COMUNICAÇÕES E SINAIS EM TERRA`,P(TT`A CR comunica com os barcos por VHF, no canal **${vhf}**. [DP] Todos os barcos têm um rádio VHF a funcionar e mantêm escuta permanente nesse canal enquanto em regata.`),
    P(TT`[DP] Exceto em emergência, um barco em regata não faz nem recebe comunicações de voz ou dados que não estejam disponíveis para todos os barcos. Esta restrição aplica-se também a telemóveis.`),
    P(TT`A CR pode dar por VHF a contagem da largada e os números de vela dos barcos em infração. A falta, o atraso ou a má receção de uma comunicação por VHF não é fundamento para reparação. Isto altera a RRV 61.4(b).`),
    P(adrFim(d.sinaisTerra)?TT`Os sinais em terra são expostos ${adrB(d.sinaisTerra)}. Com a bandeira SR em terra, «1 minuto» é substituído por «não menos de ${adrT(d.minSR)||'30'} minutos» no sinal de regata SR.`:TT`Não são feitos sinais em terra. Um diferimento em terra é publicado no QOA.`));
  const prog=(d.programa||[]).filter(x=>adrT(x.oque)).map(x=>[/^\d{4}-\d{2}-\d{2}$/.test(x.data||'')?irDM(x.data):TT`(data)`,adrHora(x.hora),adrT(x.oque)]);
  sec(TT`PROGRAMA`,P(TT`Programa desportivo (hora local):`),T([TT`Data`,TT`Hora`,TT`Acontecimento`],prog),P(TT`Estão previstas **${adrT(d.nRegatas)||TT`(por preencher)`}** regata(s).`),
    P(TT`No último dia de regatas não haverá sinal de advertência depois das ${adrB(adrT(d.ultimaHora)?adrHora(d.ultimaHora):'')}.`),
    ...(adrLinhas(d.social).length?[P(TT`Programa social:`),LI(adrLinhas(d.social))]:[]));
  sec(TT`BANDEIRAS DE CLASSE`,P(TT`As bandeiras de classe, usadas como sinal de advertência, são:`),T([TT`Classe(s)`,TT`Bandeira`],(d.bandeiras||[]).map(r=>[adrT(r.c),adrT(r.b)])));
  sec(TT`ÁREA DE REGATA E PERCURSOS`,P(TT`A área de regata é ${adrFim(d.area)?adrB(d.area):TT`a indicada nos anexos`}.`),
    P(TT`O percurso de cada regata, a ordem e o lado de passagem das balizas, as linhas de largada e de chegada e o tempo limite estão ${nr>1?'nos':'no'} ${faixa}.`),
    P(d.encurtar?TT`O percurso pode ser encurtado em qualquer baliza de rondagem ou linha que os barcos tenham de cruzar (RRV 32.2).`:TT`Os percursos não são encurtados. Isto altera a RRV 32.`),
    so(d.desmarque,P(TT`Pode haver uma baliza de desmarque depois da largada. Antes ou com o sinal de advertência, o barco da CR exibe uma bandeira vermelha se essa baliza for deixada por bombordo, ou verde se for deixada por estibordo. Sem nenhuma destas bandeiras, não há baliza de desmarque.`)),
    ...A.filter(o=>o.x).map(o=>P(TT`O Anexo ${o.n} (${o.tit}) faz parte destas IR.`)));
  const bal=(d.balizas||[]).filter(r=>adrT(r.b)&&(adrT(r.f)||adrT(r.c))&&(d.desmarque||!(r.dm==null?/desmarque/i.test(r.b):r.dm)));
  sec(TT`BALIZAS`,...(bal.length?[P(TT`As balizas são:`),T([TT`Baliza`,TT`Forma`,TT`Cor`],bal.map(r=>[adrT(r.b),adrT(r.f),adrT(r.c)]))]:[P(TT`As balizas são as indicadas nos anexos.`)]),P(TT`As boias de navegação, os farolins e as outras marcas fixas usadas como balizas são os indicados nos anexos.`));
  sec(TT`LARGADA`,P(TT`As regatas largam segundo a RRV 26, com estes sinais:`),T([TT`Minutos antes da largada`,TT`Sinal visual`,TT`Sinal sonoro`,TT`Significado`],[['5',TT`Bandeira da classe`,TT`Um`,TT`Sinal de advertência`],['4',TT`P, I, Z, Z com I, U ou bandeira negra`,TT`Um`,TT`Sinal de preparação`],['1',TT`Bandeira de preparação arriada`,TT`Um longo`,TT`Um minuto`],['0',TT`Bandeira da classe arriada`,TT`Um`,TT`Sinal de largada`]]),
    P(TT`Salvo indicação diferente no anexo da regata, a linha de largada é entre ${adrB(d.linhaLargada)}. A bandeira da CR é ${adrFim(d.bandeiraCR)||TT`(por preencher)`}.`),
    P(TT`[DP] Os barcos cujo sinal de advertência ainda não foi feito mantêm-se afastados da área de largada e dos barcos que estão a largar.`),
    P(TT`Um barco que não largue nos **${adrT(d.minDNS)||'10'} minutos** a seguir ao seu sinal de largada é pontuado DNS sem audiência. Isto altera as RRV A5.1 e A5.2.`),
    P(TT`As chamadas individuais e gerais são feitas segundo a RRV 29.`),
    so(adrFim(d.ocsPen),P(TT`Um barco que esteja do lado do percurso da linha no sinal de largada e não regresse para largar, mas complete o percurso, recebe sem audiência, em vez da pontuação OCS, esta penalização: ${adrB(d.ocsPen)}. Isto altera as RRV 29.1, A5.1 e A5.2.`)));
  sec(TT`CHEGADA`,P(TT`Salvo indicação diferente no anexo da regata, a linha de chegada é entre ${adrB(d.linhaChegada)}.`),
    so(d.milha,P(TT`[NP][DP] Cada barco avisa a CR por VHF, no canal **${vhf}**, quando estiver a cerca de 1 milha da linha de chegada, e indica o nome e o número de vela ao cruzá-la.`)));
  sec(TT`SISTEMA DE PENALIZAÇÃO`,P(d.penal==='1'?TT`A RRV 44.1 é alterada: a penalização de Duas Voltas é substituída pela penalização de Uma Volta.`:TT`Aplica-se a penalização de Duas Voltas (RRV 44.1).`),
    P(TT`A penalização por infringir uma regra assinalada com [DP] é decidida pela Comissão de Protestos (CP) e pode ser inferior à desclassificação (RRV 64). A abreviatura é DPI.`),
    so(adrT(d.scp),P(TT`Pode ser usada a Penalização de Pontuação da RRV 44.3, de **${adrT(d.scp)} %**.`)));
  sec(TT`TEMPO LIMITE`,P(TT`O tempo limite de cada regata está no seu anexo. Um barco que não chegue dentro do tempo limite é pontuado DNF sem audiência. Isto altera as RRV 35, A5.1 e A5.2.`));
  sec(TT`PROTESTOS E PEDIDOS DE REPARAÇÃO`,P(TT`Um barco que pretenda protestar avisa a CR logo que cruze a linha de chegada, indicando o número de vela do barco protestado. Se não chegar, avisa-a na primeira oportunidade razoável. Isto altera a RRV 60.2.`),
    P(TT`Os protestos e os pedidos de reparação ou de reabertura são entregues na página do campeonato (${ADR_URL}), dentro do tempo limite. Em caso de falha informática, podem ser entregues por escrito à CR.`),
    P(TT`O tempo limite para protestar é de **${adrT(d.minProtesto)||'60'} minutos** depois da chegada do último barco na última regata do dia, ou depois de a CR assinalar que não há mais regatas nesse dia, o que for mais tarde. A hora limite é publicada no QOA.`),
    P(TT`As audiências são marcadas no QOA, até 30 minutos depois do tempo limite para protestar, com a hora e o local${adrFim(d.salaAud)?TT`. Em princípio, realizam-se ${adrB(d.salaAud)}`:''}.`),
    P(TT`Os protestos da CR e da CP são publicados no QOA dentro do tempo limite para protestar, para informar os barcos (RRV 60.2).`),
    P(TT`No último dia de regatas, um pedido de reparação baseado numa decisão da CP e um pedido de reabertura são entregues até 30 minutos depois de a decisão ser publicada ou comunicada. Isto altera as RRV 61.2 e 63.7(b).`),
    P(TT`A infração a uma regra assinalada com [NP] não é fundamento para protesto por um barco. Isto altera a RRV 60.1.`));
  const met=d.metodo==='texto'?adrB(d.metodoTxt):'**'+adrMetodo(d.metodo)+'**';
  sec(TT`PONTUAÇÃO`,P(TT`Aplica-se o Sistema de Pontuação Baixa do Apêndice A das RRV.`),P(TT`Tempo corrigido de cada regata: ${met}. A CR pode alterar o método antes do sinal de advertência, avisando todos os barcos.`),
    P(TT`É necessário completar **${adrT(d.minRegatas)||'1'}** regata(s) para validar a prova.`),P(adrFim(d.descartes)?TT`Descartes: ${adrFim(d.descartes)}.`:TT`Não há descartes: a pontuação de cada barco é o total das suas pontuações. Isto altera a RRV A2.1.`),
    so(adrFim(d.coef),P(TT`Coeficientes: ${adrFim(d.coef)}.`)),so(adrT(d.prologo),P(TT`A falta de participação no prólogo, ou uma pontuação DNC, DNF, RET, DSQ ou DNE no prólogo, penaliza em **${adrT(d.prologo)} %** o tempo corrigido da ${adrFim(d.prologoNome)||TT`regata principal`}.`)));
  sec(TT`SEGURANÇA`,P(TT`[DP] Um barco que se retire avisa a CR logo que possível, por VHF, no canal **${vhf}**${tel?TT`, ou pelo telefone **${tel}**`:''}.`),
    P(TT`Se a CR exibir a bandeira V com um sinal sonoro, todos os barcos ficam à escuta no canal da CR para receber instruções de busca e salvamento (RRV 37).`),
    P(TT`[DP] Cada barco leva a bordo e a funcionar o equipamento da categoria OSR indicada em 1.2.`),
    so(d.navegacao,P(TT`Cada barco consulta, antes de sair, os avisos à navegação do Instituto Hidrográfico (www.hidrografico.pt) e os avisos da Autoridade Marítima Nacional (www.amn.pt).`)),
    so(d.custos,P(TT`Se, por um barco não cumprir a instrução 16.1, for iniciada uma operação de busca e salvamento, os custos são da responsabilidade desse barco.`)),
    so(adrFim(d.tracking),P(TT`[DP] É obrigatório o sistema de seguimento ${adrB(d.tracking)}. Cada barco mantém-no ligado, com bateria suficiente, desde antes da largada até à chegada (RRV 56).`)),
    so(d.motor,P(TT`[DP] O motor só pode ser usado para socorrer uma pessoa ao mar, prestar assistência ou em emergência grave, e para carregar baterias ou acionar bombas sempre em ponto morto. Qualquer uso em regata é comunicado à CR à chegada.`)));
  sec(TT`SUBSTITUIÇÃO DE TRIPULANTES OU EQUIPAMENTO`,P(TT`[DP] A substituição de tripulantes só é permitida com a aprovação prévia da CR, por escrito.`),P(TT`[DP] A substituição de equipamento danificado ou perdido só é permitida com a aprovação da CR. O pedido é feito na primeira oportunidade razoável.`));
  sec(TT`INSPEÇÃO E SELAGEM`,P(TT`[DP] Um barco ou equipamento pode ser inspecionado a qualquer momento, na água ou em terra, para verificar as regras de classe, as OSR e estas IR.`),
    ...(adrFim(d.selagem)?[P(TT`[DP] Os motores dos barcos ORC são selados ${adrB(d.selagem)}. O selo é retirado por um membro da CR depois da chegada.`),P(TT`[DP] Um barco que quebre o selo do motor comunica-o à CR logo que possível, com a hora e o motivo.`)]:[]));
  sec(TT`BARCOS OFICIAIS`,P(TT`Os barcos oficiais são identificados ${adrB(d.barcos)}.`));
  sec(TT`LIXO`,P(TT`Não se deita lixo à água (RRV 47). O lixo pode ser entregue nos barcos oficiais ou em terra.`));
  const pm=adrLinhas(d.premios).concat(d.premiosOpen?[TT`3 primeiros da classificação ORC Open`]:[]);
  sec(TT`PRÉMIOS`,P(TT`Serão atribuídos prémios a:`),LI(pm.length?pm:[TT`(por preencher)`]));
  sec(TT`DECLARAÇÃO DE RISCO`,P(TT`A RRV 3 estabelece: «A responsabilidade da decisão de um barco de participar numa regata ou de continuar em regata é exclusivamente sua.» Ao participar, cada concorrente aceita que a vela é uma atividade com riscos inerentes. A AO, as comissões e os oficiais não aceitam qualquer responsabilidade por danos materiais, lesões pessoais ou morte, ocorridos antes, durante ou depois da prova.`));
  sec(TT`SEGURO`,P(TT`Cada barco está coberto por uma apólice de seguro válida de responsabilidade civil contra terceiros, nos montantes mínimos legais${adrT(d.seguroMin)?TT` e de pelo menos **${adrT(d.seguroMin)}**`:''}, e de acidentes pessoais para os seus tripulantes.`));
  sec(TT`CONTACTOS`,...(adrLinhas(d.contactos).length?adrLinhas(d.contactos):[TT`(por preencher)`]).map(x=>({t:'p',text:x,livre:1})));
  if(adrLinhas(d.extra).length) sec(TT`INSTRUÇÕES ADICIONAIS`,...adrLinhas(d.extra).map(P));
  return L;
}
/* Linhas de um anexo: [rótulo, texto] */
function idrAnexoLin(o){ if(o.x) return adrT(o.x.texto).split(/\n+/).filter(t=>t.trim()).map(t=>['',t.trim()]); const r=o.r, L=[];
  L.push([TT`Sinal de advertência`,TT`${adrB(adrDataTxt(r.data))}, às ${adrB(adrT(r.hora)?adrHora(r.hora):'')}`]);
  adrT(r.percurso).split(/\n+/).map(t=>t.trim()).filter(Boolean).forEach((t,i)=>L.push([i?'':TT`Percurso`,t])); if(!adrT(r.percurso)) L.push([TT`Percurso`,r.mapa?TT`ver o mapa`:TT`(por preencher)`]);
  if(adrT(r.dist)) L.push([TT`Distância aproximada`,TT`${adrT(r.dist)} milhas`]);
  L.push([TT`Linha de largada`,adrT(r.largada)||TT`a da instrução 10.2`],[TT`Linha de chegada`,adrT(r.chegada)||TT`a da instrução 11.1`],[TT`Tempo limite`,idrLimTxt(r)]);
  adrLinhas(r.notas).forEach((t,i)=>L.push([i?'':TT`Notas`,t+'.'])); return L; }
const idrAnexoTit=o=>o.x?o.tit:o.tit+(o.r.data?' · '+irDM(o.r.data):'');
const idrMau=v=>!adrT(v);
function idrFalta(d){ const f=[['nome','nome da prova'],['local','local'],['dia1','data de início'],['clube','clube organizador'],['quadro','quadro de avisos'],['vhf','canal VHF'],['altAntes','antecedência das alterações'],['altProg','prazo das alterações ao programa'],['nRegatas','número de regatas'],['ultimaHora','hora limite do último dia'],['linhaLargada','linha de largada'],['linhaChegada','linha de chegada'],['barcos','barcos oficiais'],['contactos','contactos']].filter(([k])=>idrMau(d[k])).map(x=>x[1]);
  if(!irMinOk(d.minProtesto)) f.push('tempo limite para protestar (minutos)'); if(!irMinOk(d.minDNS)) f.push('minutos para DNS');
  const pr=(d.programa||[]).filter(x=>adrT(x.oque)); if(!pr.length||pr.some(x=>idrMau(x.hora)||idrMau(x.data))) f.push('programa (datas e horas)');
  if(!(d.bandeiras||[]).length||d.bandeiras.some(r=>idrMau(r.c)||idrMau(r.b))) f.push('bandeiras de classe');
  if((d.balizas||[]).some(r=>(adrT(r.f)||adrT(r.c))&&(idrMau(r.b)||idrMau(r.f)||idrMau(r.c)))) f.push('balizas (baliza, forma e cor)');
  if(d.metodo==='texto'&&idrMau(d.metodoTxt)) f.push('método de tempo corrigido'); if(!adrLinhas(d.premios).length&&!d.premiosOpen) f.push('prémios');
  if(!(d.regatas||[]).length) f.push('pelo menos uma regata');
  (d.regatas||[]).forEach((r,i)=>{ const z=[]; if(idrMau(r.nome)) z.push('nome'); if(idrMau(r.data)) z.push('dia'); if(idrMau(r.hora)) z.push('hora'); if(idrMau(r.percurso)&&!r.mapa) z.push('percurso ou mapa'); if(r.limTipo==='hora'?idrMau(r.lim):!idrDurOk(r.lim)) z.push('tempo limite, ex.: 6h30'); if(z.length) f.push(`Anexo ${i+1} (${z.join(', ')})`); });
  (d.anexos||[]).forEach((x,i)=>{ if(idrMau(x.titulo)||(idrMau(x.texto)&&!x.mapa)) f.push(`Anexo ${(d.regatas||[]).length+i+1} (título e texto ou imagem)`); });
  return f; }
/* Avisos que não impedem publicar: horas ou datas que não batem certo dentro das próprias IR */
function idrAvisos(d){ const w=[], n=parseInt(d.nRegatas,10), f=d.dia2||d.dia1;
  if(n&&(d.regatas||[]).length!==n) w.push(`O ponto 6.2 diz ${n} regata(s) e há ${(d.regatas||[]).length} anexo(s) de regata.`);
  (d.regatas||[]).forEach((r,i)=>{ if(r.data&&d.dia1&&(r.data<d.dia1||r.data>f)) w.push(`O dia do Anexo ${i+1} está fora das datas da prova.`);
    const p=(d.programa||[]).filter(x=>x.data===r.data&&/advert/i.test(x.oque||'')&&x.hora); if(r.hora&&p.length&&!p.some(x=>x.hora<=r.hora)) w.push(`O Anexo ${i+1} tem o sinal de advertência às ${adrHora(r.hora)}, antes do que está no programa desse dia (${adrHora(p[0].hora)}).`); });
  return w; }
const idrCab=b=>({n:'cab',tit:TT`Cabeçalho`,bl:[{t:'p',text:`${adrB(b.nome)}, ${adrFim(b.local)}, ${adrDatas(b.dia1,b.dia2)}.${adrFim(b.rankings)?TT` Prova pontuável para: ${adrFim(b.rankings)}.`:''}`}]});
/* Diferenças entre o que está em vigor e o que se vai publicar */
function idrMud(a,b){ const J=JSON.stringify, mapa=d=>{ const M=new Map(); idrSecoes(d).forEach(s=>{ let n=''; s.blocos.forEach(x=>{ const m=x.t==='p'&&/^(\d+\.\d+) /.exec(x.text); if(m) n=m[1]; else if(!n) n=s.num; if(!M.has(n)) M.set(n,{s,bl:[]}); M.get(n).bl.push(x); }); }); return M; };
  const A=mapa(a), B=mapa(b), inst=[]; B.forEach((v,n)=>{ if(!A.has(n)||J(A.get(n).bl)!==J(v.bl)) inst.push({n,tit:v.s.num+'. '+v.s.tit,bl:v.bl}); }); A.forEach((v,n)=>{ if(!B.has(n)) inst.push({n,tit:v.s.num+'. '+v.s.tit,fora:true}); });
  const oN=n=>{ const p=n.split('.'); return +p[0]*100+(+p[1]||0); }; inst.sort((x,y)=>oN(x.n)-oN(y.n));
  const X=idrAnexos(a), Y=idrAnexos(b), anx=Y.filter((o,i)=>!X[i]||J([X[i].tit,X[i].r||X[i].x])!==J([o.tit,o.r||o.x])), foraA=X.slice(Y.length).map(o=>o.n);
  if((a.nome||'')!==(b.nome||'')||(a.local||'')!==(b.local||'')||a.dia1!==b.dia1||a.dia2!==b.dia2||(a.rankings||'')!==(b.rankings||'')) inst.unshift(idrCab(b));
  return {inst,anx,foraA,ha:inst.length+anx.length+foraA.length>0}; }
function idrMudTxt(m){ const e=L=>L.join(', ').replace(/, ([^,]*)$/,' e $1'), n=m.inst.filter(x=>x.n!=='cab').map(x=>x.n), x=m.anx.map(o=>o.n), p=[];
  if(m.inst.some(i=>i.n==='cab')) p.push('o cabeçalho'); if(n.length) p.push((n.length>1?'as instruções ':'a instrução ')+e(n)); if(x.length) p.push((x.length>1?'os Anexos ':'o Anexo ')+e(x)); if(m.foraA.length) p.push('retira '+(m.foraA.length>1?'os Anexos ':'o Anexo ')+e(m.foraA)); return p.length?'Altera '+p.join('; ')+'.':''; }

/* ---- servidor ---- */
function idrEstado(id){ return IDR.m[id]||(IDR.m[id]={lido:false,busy:'',rec:null,dados:null,dirty:false,err:'',imgs:{},adr:null,base:''}); }
const idrImgIds=d=>[...(d.regatas||[]),...(d.anexos||[])].map(x=>x.mapa).filter(Boolean);
async function idrLer(st){
  const E=idrEstado(st.id); if(E.busy) return; E.busy='ler';
  try{ const r=JSON.parse(await gasCall('irLer',CAP.code||'',st.id));
    if(!r.ok) E.err=r.code==='denied'?'Sem permissão para esta prova, ou a sessão expirou.':'Não foi possível ler ('+r.code+').';
    else if(r.adr===undefined) E.err='O servidor ainda não tem o editor das Instruções de Regata dos cruzeiros (falta implementar a versão nova no Apps Script).';
    else { E.rec=r.ir||null; E.adr=r.adr; E.base=''; const def=idrDefeito(st,r.adr);
      const junta=t=>LGS.forEach(l=>{ if((t||{})[l]) def.trad[l]=Object.assign(def.trad[l]||{},irCopia(t[l])); }); /* as traduções já feitas no Anúncio e nas IR do clube servem outra vez */
      if(r.ir){ junta(r.ir.dados.trad); const tr=def.trad; E.dados=Object.assign(def,irCopia(r.ir.dados),{trad:tr}); }
      else { if(r.clube) junta(r.clube.dados.trad); if(r.base) junta(r.base.dados.trad); const da=r.base?r.base.dados:r.clube&&r.clube.dados; if(da) IDR_DO_CLUBE.forEach(k=>{ if(da[k]!=null&&da[k]!=='') def[k]=irCopia(da[k]); });
        /* edição anterior da mesma prova: os percursos e os anexos também, sem as datas e as horas */
        if(r.base){ E.base=r.base.epoca; const v=irCopia(r.base.dados); if((v.regatas||[]).length) def.regatas=v.regatas.map((x,i)=>Object.assign(idrRegVazia(i+1),x,{data:(def.regatas[i]||{}).data||'',hora:(def.regatas[i]||{}).hora||'',limData:''})); def.anexos=v.anexos||[]; }
        E.dados=def; }
      E.dirty=false; E.err=''; }
  }catch(e){ E.err='Não foi possível ler: '+String(e&&e.message||e); }
  E.lido=true; E.busy=''; render(); if(E.dados) idrImgs(st,E.dados).catch(()=>{});
}
/* Vai buscar as imagens que faltam; se alguma falhar, não se faz o PDF sem ela */
async function idrImgs(st,...ds){ const E=idrEstado(st.id), ids=[...new Set(ds.flatMap(idrImgIds))].filter(id=>!E.imgs[id]); if(!ids.length) return;
  let falhou=0; await Promise.all(ids.map(async id=>{ try{ const r=JSON.parse(await gasCall('irImgLer',CAP.code||'',st.id,id)); if(r.ok) E.imgs[id]='data:image/jpeg;base64,'+r.b64; else falhou++; }catch(e){ falhou++; } }));
  render(); if(falhou) throw new Error('não foi possível ler '+(falhou>1?falhou+' imagens':'uma imagem')+' dos anexos. Tente outra vez, ou escolha a imagem de novo.'); }
const IDR_ERROS={denied:'Sem permissão, ou a sessão expirou.',ver:'Outra pessoa alterou estas Instruções de Regata entretanto. Carregue em «Repor a versão gravada».',estado:'O estado destas Instruções de Regata mudou entretanto. Carregue em «Repor a versão gravada».',grande:'O texto é demasiado grande.',tamanho:'O PDF é demasiado grande. Use imagens mais pequenas.',mapa:'A imagem do anexo não serve ou é demasiado grande.',numero:'Foi publicado outro aditamento ou aviso entretanto. Tente outra vez.'};
async function idrPedir(st,fn,args,okTxt){
  const E=idrEstado(st.id); E.busy=fn; V.msg=['warn','A gravar…']; render();
  let r; try{ r=JSON.parse(await gasCall(fn,CAP.code||'',st.id,...args)); }catch(e){ r={ok:false,code:'erro',msg:String(e&&e.message||e)}; }
  E.busy=''; V.msg=r.ok?(okTxt?['ok',okTxt]:null):['err',IDR_ERROS[r.code]||'Não foi possível ('+(r.msg||r.code)+').'];
  if(r.ok&&r.ir) E.rec=r.ir; render(); return r;
}
async function idrGravar(st,silencio){
  const E=idrEstado(st.id);
  for(const o of [...(E.dados.regatas||[]),...(E.dados.anexos||[])]) if(/^novo-/.test(o.mapa||'')){ const u=E.imgs[o.mapa], r=await idrPedir(st,'irImg',[String(u||'').split(',')[1]||''],''); if(!r.ok) return false; E.imgs[r.id]=u; delete E.imgs[o.mapa]; o.mapa=r.id; }
  const env=JSON.stringify(E.dados), r=await idrPedir(st,'irGravar',[JSON.parse(env),E.rec?E.rec.ver:0,null],silencio?'':'Rascunho guardado. Ainda não está público.');
  if(r.ok){ E.dirty=JSON.stringify(E.dados)!==env; render(); } /* o que se escreveu enquanto gravava continua no ecrã */
  return r.ok;
}
async function idrPublicar(st){
  const E=idrEstado(st.id), falta=idrFalta(E.dados), pub=E.rec&&E.rec.pub;
  if(falta.length){ V.msg=['err','Falta preencher: '+falta.join('; ')+'.']; render(); return; }
  if(pub&&!idrMud(pub.dados,E.dados).ha){ if(lgOn(E.dados).length&&!await lgPronto('idr',st)) return; if(lgPend('idr',st)){ lgSo('idr',st); return; } V.msg=['err','Não há alterações em relação às Instruções de Regata em vigor.']; render(); return; }
  if(!await lgPronto('idr',st)) return;
  const w=idrAvisos(E.dados), ja=!pub&&docsEtapa(st).some(x=>x.type==='Instruções de Regata');
  askConfirm((w.length?'ATENÇÃO: '+w.join(' ')+'\n\n':'')+(pub?`Publicar o Aditamento n.º ${irProxAdit(st)} às Instruções de Regata de ${st.name}?`:`Publicar as Instruções de Regata de ${st.name}?`)+` Fica logo público nos documentos e no quadro de avisos${lgOn(E.dados).length?', em português'+(lgOn(E.dados).length>1?', inglês e espanhol':' e em '+lgLista(lgOn(E.dados))):''}.`+(ja?' Substitui o PDF das Instruções de Regata que já está publicado.':''),async()=>{
    if((E.dirty||!E.rec)&&!await idrGravar(st,true)) return;
    if(E.dirty){ V.msg=['err','Houve alterações enquanto gravava. Confira e publique outra vez.']; render(); return; }
    V.msg=['warn','A criar o PDF…']; E.busy='pdf'; render();
    try{ await recarregarEstado(); const p=E.rec.pub, n=p?irProxAdit(st):0, m=p?idrMud(p.dados,E.rec.dados):null, bytes=await idrPdf(st,E.rec.dados,{adit:n,mud:m}); E.busy='';
      const r=await idrPedir(st,'irPublicar',[E.rec.ver,u8b64(bytes),n,m?idrMudTxt(m):''],p?`Publicado: Aditamento n.º ${n}, nos documentos e no quadro de avisos.`:'Instruções de Regata publicadas nos documentos e no quadro de avisos.');
      if(r.ok){ await recarregarEstado(); render(); await lgDepois('idr',st,n?{n,mud:m}:null); }
    }catch(e){ E.busy=''; V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; render(); } });
}
async function idrPrever(st){
  const E=idrEstado(st.id), p=E.rec&&E.rec.pub, m=p?idrMud(p.dados,E.dados):null, w=navigator.pdfViewerEnabled===false?null:window.open('','_blank'); V.msg=['warn','A criar a pré-visualização…']; render();
  try{ const bytes=await idrPdf(st,E.dados,{adit:m&&m.ha?irProxAdit(st):0,mud:m&&m.ha?m:null,previa:true}), url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    if(w) w.location=url; else { const a=document.createElement('a'); a.href=url; a.download='IR_previsualizacao.pdf'; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(()=>URL.revokeObjectURL(url),600000); V.msg=w?null:['ok','Pré-visualização descarregada: IR_previsualizacao.pdf.']; }
  catch(e){ if(w) w.close(); V.msg=['err','Não foi possível criar o PDF: '+String(e&&e.message||e)]; }
  render();
}

/* ---- PDF: aspeto igual ao do Anúncio de Regata ---- */
async function idrPdf(st,d0,op){
  const d=JSON.parse(JSON.stringify(d0).replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/′/g,"'").replace(/″/g,"''").replace(/→/g,'–').replace(/−/g,'-')), E=idrEstado(st.id), jsPDF=await pdfLib(), doc=new jsPDF({unit:'mm',format:'a4'}), M=op.mud, A=lgCom(op.lang||'pt',()=>idrAnexos(d)), usa=M?A.filter(o=>M.anx.some(x=>x.n===o.n)):A;
  await idrImgs(st,{regatas:usa.map(o=>o.r||o.x)});
  const [logo,arvs]=await Promise.all([irLogoPng(st.club&&Object.assign({},LOGO_BASE,S.logos||{})[st.club]),irLogoPng('https://campeonatoalgarve.github.io/velaligeira/logo-arvs.png')]);
  const PL=await patPdfLogos(st), rod=!!(PL.onde&&PL.onde.ir&&PL.logos.length), lim=rod?258:275, ctx={y:20, cabe(h){ if(this.y+h>lim){ doc.addPage(); this.y=20; } }};
  DL=op.lang||'pt'; try{
  const poe=(l,cx,cy,maxW,maxH)=>{ if(!l) return; const k=Math.min(maxW/l.w,maxH/l.h), w=l.w*k, h=l.h*k; doc.addImage(l.url,'PNG',cx-w/2,cy-h/2,w,h); };
  doc.setTextColor(0); poe(arvs,32,28,40,24); poe(logo,178,28,28,28);
  ctx.y=24; irPara(doc,ctx,`**${adrFim(d.nome)||st.name}**`,52,106,15,true); ctx.y+=1; irPara(doc,ctx,`${adrFim(d.local)} · ${adrDatas(d.dia1,d.dia2)}`,52,106,10,true); ctx.y=Math.max(ctx.y+4,46);
  irCaixa(doc,ctx,M?[TT`AVISO AOS CONCORRENTES N.º ${op.adit}`,TT`ADITAMENTO ÀS INSTRUÇÕES DE REGATA`]:[TT`INSTRUÇÕES DE REGATA`],13); if(op.lang){ irPara(doc,ctx,TT`Tradução do texto português. Em caso de conflito, prevalece a versão portuguesa.`,15,180,8.5,true); ctx.y+=3; }
  if(!M&&(op.inclui||[]).length){ irPara(doc,ctx,op.inclui.length>1?TT`Este texto já inclui os Aditamentos n.º ${op.inclui.join(', ')}.`:TT`Este texto já inclui o Aditamento n.º ${op.inclui[0]}.`,15,180,10,true); ctx.y+=3; }
  const bloco=(b,num)=>{ if(b.t==='p'){ irPara(doc,ctx,b.text,20,175,10); ctx.y+=1.6; } else if(b.t==='li') b.items.forEach(it=>{ ctx.cabe(5); doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.text('•',24,ctx.y); irPara(doc,ctx,it,29,166,10); ctx.y+=1; }); else irTabela(doc,ctx,b,20,175); };
  /* o título não fica sozinho no fundo da página, nem a frase de uma tabela sem a tabela */
  const poeB=L=>L.forEach((b,i)=>{ if(L[i+1]&&L[i+1].t==='tab') ctx.cabe(Math.min(60,14+7*(L[i+1].rows.length+1))); bloco(b); });
  if(M){ irPara(doc,ctx,TT`As Instruções de Regata são alteradas como se segue. O texto de cada instrução substitui o anterior.`,15,180,10); ctx.y+=3; let cap='';
    M.inst.forEach(x=>{ ctx.cabe(18); if(x.tit!==cap){ cap=x.tit; ctx.y+=1.5; irPara(doc,ctx,`**${x.tit}**`,15,180,10.5); ctx.y+=1.2; } if(x.fora){ irPara(doc,ctx,TT`${x.n} – eliminada.`,20,175,10); ctx.y+=1.6; } else poeB(x.bl); });
    if(M.anx.length||M.foraA.length){ ctx.cabe(18); ctx.y+=1.5; irPara(doc,ctx,TT`**Anexos**`,15,180,10.5); ctx.y+=1.2; M.anx.forEach(o=>{ irPara(doc,ctx,TT`O Anexo ${o.n} (${o.tit}) é o que segue neste documento.`,20,175,10); ctx.y+=1.6; }); M.foraA.forEach(n=>{ irPara(doc,ctx,TT`O Anexo ${n} é eliminado.`,20,175,10); ctx.y+=1.6; }); } }
  else { if(adrFim(d.rankings)){ irPara(doc,ctx,TT`Prova pontuável para: **${adrFim(d.rankings)}**.`,15,180,10,true); ctx.y+=3; }
    irPara(doc,ctx,TT`[DP]: a penalização por infringir essa regra pode ser inferior à desclassificação, a critério da Comissão de Protestos. [NP]: a infração a essa regra não é fundamento para protesto por um barco.`,15,180,8.5); ctx.y+=3;
    idrSecoes(d).forEach(s=>{ const ta=s.blocos.findIndex(b=>b.t==='tab'); ctx.y+=1.5; ctx.cabe(ta===1?Math.min(70,22+7*(s.blocos[1].rows.length+1)):18); irPara(doc,ctx,`**${s.num}. ${s.tit}**`,15,180,10.5); ctx.y+=1.2; poeB(s.blocos); }); }
  ctx.y+=8; ctx.cabe(14); const ag=new Date(), pp=M?irPapel(st):'AO'; irPara(doc,ctx,`**${pp==='CR'?TT`A Comissão de Regatas`:pp==='CP'?TT`A Comissão de Protestos`:TT`A Autoridade Organizadora`}**${pp==='AO'?' – '+adrFim(d.clube):''}`,15,180,10);
  irPara(doc,ctx,M?TT`${dlHoje(ag)} às ${ag.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}`:dlHoje(ag),15,180,10);
  usa.forEach(o=>{ doc.addPage(); ctx.y=20; irCaixa(doc,ctx,[TT`ANEXO ${o.n}`,idrAnexoTit(o).toUpperCase()].concat([]),12);
    idrAnexoLin(o).forEach(([r,t])=>{ ctx.cabe(6); if(r){ doc.setFont('helvetica','bold'); doc.setFontSize(10); doc.text(irWin(r),15,ctx.y); } irPara(doc,ctx,t,o.x?15:58,o.x?180:137,10); ctx.y+=o.x?2.2:1.8; });
    const img=E.imgs[(o.r||o.x).mapa]; if(img){ const ip=doc.getImageProperties(img), alt=lim-3; ctx.y+=2; if(alt-ctx.y<Math.min(95,180*ip.height/ip.width)){ doc.addPage(); ctx.y=16; } let w=180, h=w*ip.height/ip.width; if(h>alt-ctx.y){ h=alt-ctx.y; w=h*ip.width/ip.height; } doc.addImage(img,'JPEG',105-w/2,ctx.y,w,h); ctx.y+=h; } });
  const n=doc.internal.getNumberOfPages(), pe=`${adrFim(d.nome)||st.name} · ${M?TT`Aditamento n.º ${op.adit} às Instruções de Regata`:TT`Instruções de Regata`}`;
  for(let i=1;i<=n;i++){ doc.setPage(i); doc.setTextColor(90); doc.setFont('helvetica','normal'); doc.setFontSize(7.5); if(rod){ doc.setDrawColor(200); doc.setLineWidth(.2); doc.line(15,269,195,269); patFaixa(doc,PL.logos,271,12); }
    doc.text(irWin(pe),15,289); doc.text(TT`Página ${i} de ${n}`,195,289,{align:'right'}); doc.setTextColor(0);
    if(op.previa){ doc.saveGraphicsState(); doc.setGState(new doc.GState({opacity:.22})); doc.setTextColor(204,26,26); doc.setFont('helvetica','bold'); doc.setFontSize(28); doc.text(TT`PRÉ-VISUALIZAÇÃO – NÃO PUBLICADO`,38,222,{angle:45}); doc.restoreGraphicsState(); } }
  return new Uint8Array(doc.output('arraybuffer')); } finally{ DL='pt'; }
}

/* ---- formulário ---- */
/* Campos em que o rascunho e o Anúncio de Regata não dizem o mesmo */
const idrDifAdr=E=>E.adr?[...new Set(Object.keys(IDR_DO_ADR).filter(k=>E.adr[k]!=null&&JSON.stringify(E.adr[k])!==JSON.stringify(E.dados[k])).map(k=>IDR_DO_ADR[k]))]:[];
function secIdR(filt){
  const list=S.stages.filter(s=>podeEditarIR(s)&&(!filt||filt(s)));
  if(!list.length) return '<div class="empty">Não tem provas para preparar Instruções de Regata.</div>';
  if(!list.some(s=>s.id===V.stage)){ const nx=nextStage(); V.stage=(nx&&list.some(s=>s.id===nx.id)?nx:list[0]).id; }
  const st=stage(V.stage), E=idrEstado(st.id), tabs=list.length>1&&!filt?`<div class="tabs" role="group" aria-label="Prova">${list.map(s=>`<button class="tab" data-stage="${s.id}" aria-pressed="${s.id===V.stage}">${esc(s.name)}</button>`).join('')}</div>`:'';
  if(!E.lido){ idrLer(st); return tabs+'<p class="mute">A carregar as Instruções de Regata…</p>'; }
  if(E.err) return tabs+`<div class="msg err">${esc(E.err)}</div><button class="sm" data-act="idrrecarregar">Recarregar</button>`;
  const rec=E.rec, d=E.dados, pub=rec&&rec.pub, dis=E.busy?'disabled':'', gere=gereIR(st), nAd=irProxAdit(st);
  if(!gere&&!pub) return tabs+'<div class="empty">Pode preparar aditamentos depois de as Instruções de Regata desta prova serem publicadas pelo editor.</div>';
  const cam=(p,v,label,extra='')=>`<label class="fld"><span>${label}</span><input data-idr="${p}" value="${esc(v==null?'':v)}" ${extra} ${dis}></label>`, inp=(k,label,extra='')=>cam(k,d[k],label,extra);
  const are=(p,v,label,rows,ph='')=>`<label class="fld"><span>${label}</span><textarea data-idr="${p}" rows="${rows}" placeholder="${esc(ph)}" ${dis}>${esc(v||'')}</textarea></label>`, area=(k,label,rows,ph)=>are(k,d[k],label,rows,ph);
  const chk=(k,label)=>`<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" data-idr="${k}" data-idrre="1" ${d[k]?'checked':''} ${dis} style="width:20px;height:20px;min-height:0">${label}</label>`;
  const sel=(p,v,label,ops)=>`<label class="fld"><span>${label}</span><select data-idr="${p}" data-idrre="1" ${dis}>${ops.map(([k,t])=>`<option value="${k}" ${String(v)===k?'selected':''}>${t}</option>`).join('')}</select></label>`;
  const tab=(k,cols)=>`<div class="scroll"><table><thead><tr>${cols.map(c=>`<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${(d[k]||[]).map((r,i)=>`<tr>${cols.map(c=>`<td><input ${c[2]?`type="${c[2]}"`:''} data-idr="${k}.${i}.${c[0]}" value="${esc(r[c[0]]||'')}" aria-label="${c[1]}" placeholder="${esc(c[4]||'')}" style="${c[3]||'min-width:10em;width:100%'}" ${dis}></td>`).join('')}<td><button class="sm ghost" data-act="idrdel" data-k="${k}" data-i="${i}" aria-label="Remover linha" ${dis}>✕</button></td></tr>`).join('')}</tbody></table></div><button class="sm ghost" data-act="idradd" data-k="${k}" ${dis}>+ Linha</button>`;
  const img=(p,v)=>`<div class="fld"><span>Mapa ou desenho (JPG, PNG ou PDF; do PDF usa-se a 1.ª página)</span><div class="row" style="gap:10px;align-items:center;flex-wrap:wrap">${v?(E.imgs[v]?`<img src="${E.imgs[v]}" alt="Mapa do anexo" style="max-height:110px;max-width:100%;border:1px solid var(--line)">`:'<span class="mute">A carregar a imagem…</span>'):''}<label class="btn sm" style="cursor:pointer">${v?'Trocar':'Escolher'}<input type="file" accept="image/*,application/pdf" data-idrimg="${p}" style="display:none" ${dis}></label>${v?`<button class="sm ghost" data-act="idrimgdel" data-k="${p}" ${dis}>Retirar</button>`:''}</div></div>`;
  const nr=(d.regatas||[]).length, regs=(d.regatas||[]).map((r,i)=>{ const p='regatas.'+i+'.'; return `<div class="card" style="margin:0 0 12px;background:transparent"><div class="row" style="justify-content:space-between;gap:8px"><h4 style="margin:0">Anexo ${i+1} · ${esc(adrT(r.nome)||'Regata')}</h4><button class="sm ghost" data-act="idrdel" data-k="regatas" data-i="${i}" ${dis}>Retirar</button></div>
    <div class="grid2"><div>${cam(p+'nome',r.nome,'Nome da regata ou etapa','placeholder="ex.: 1.ª etapa: Tavira – Faro"')}<div class="grid2">${cam(p+'data',r.data,'Dia','type="date"')}${cam(p+'hora',r.hora,'Sinal de advertência','type="time"')}</div>${cam(p+'dist',r.dist,'Distância em milhas (opcional)','inputmode="decimal"')}</div>
    <div>${are(p+'percurso',r.percurso,'Percurso: balizas pela ordem e lado por que são deixadas (uma linha por percurso)',4,'ex.: ORC: Largada – 1 (bombordo) – 2 (bombordo) – 1 – Chegada\nORC Open: Largada – 1 (bombordo) – Chegada')}</div></div>
    <div class="grid2">${are(p+'largada',r.largada,'Linha de largada (vazio = a do ponto 10)',2,'ex.: em frente à praia dos Pescadores, entre o barco da CR e a baliza de largada')}${are(p+'chegada',r.chegada,'Linha de chegada e sentido (vazio = a do ponto 11)',2,'ex.: entre o farolim do molhe oeste e a baliza esférica vermelha, no sentido este-oeste')}</div>
    <div class="grid2">${sel(p+'limTipo',r.limTipo,'Tempo limite',[['dur','Duração a contar da largada'],['hora','Até uma hora certa']])}${r.limTipo==='hora'?`<div class="grid2">${cam(p+'lim',r.lim,'Até às','type="time"')}${cam(p+'limData',r.limData,'Do dia (vazio = o da regata)','type="date"')}</div>`:cam(p+'lim',r.lim,'Duração','placeholder="ex.: 6h30"')}</div>
    ${are(p+'notas',r.notas,'Notas (opcional, uma por linha)',2,'ex.: É proibido navegar na zona interdita do Anexo 5')}${img(p+'mapa',r.mapa)}</div>`; }).join('');
  const anx=(d.anexos||[]).map((x,i)=>{ const p='anexos.'+i+'.'; return `<div class="card" style="margin:0 0 12px;background:transparent"><div class="row" style="justify-content:space-between;gap:8px"><h4 style="margin:0">Anexo ${nr+i+1} · ${esc(adrT(x.titulo)||'(sem título)')}</h4><button class="sm ghost" data-act="idrdel" data-k="anexos" data-i="${i}" ${dis}>Retirar</button></div>
    ${cam(p+'titulo',x.titulo,'Título','placeholder="ex.: Zona interdita da Pedra do Valado"')}${are(p+'texto',x.texto,'Texto (um parágrafo por linha)',4,'ex.: É proibido navegar dentro do polígono com estas coordenadas:')}${img(p+'mapa',x.mapa)}</div>`; }).join('');
  const dif=idrDifAdr(E), m=pub?idrMud(pub.dados,d):null, adrPub=docsEtapa(st).some(x=>x.type==='Anúncio de Regata');
  const cab=`<div class="card" style="margin-bottom:14px"><h2 style="margin-bottom:6px">Instruções de Regata · ${esc(st.name)}</h2>
    <p style="margin:0"><span class="badge ${pub?(m.ha?'b-prov':'b-conf'):'b-prov'}">${pub?(m.ha?'Publicadas, com alterações por publicar':'Publicadas'):rec?'Rascunho':E.base?'Por preencher (dados da edição anterior)':'Por preencher'}</span>${pub?` <span class="note">Em vigor desde ${esc(quandoTxt(pub.at))}${(rec.ads||[]).length?' · '+rec.ads.length+' aditamento(s)':''}</span>`:''}</p>
    ${!rec&&E.base?`<div class="msg warn">Os percursos e os anexos vêm da edição de <b>${esc(E.base)}</b>, sem datas nem horas. Reveja tudo antes de publicar.</div>`:''}
    <p class="note">${E.adr?'Os dados da prova, o programa, a pontuação e os prémios vêm do Anúncio de Regata.':'<b>Esta prova ainda não tem Anúncio de Regata feito no editor.</b> Se o fizer primeiro, estes campos aparecem já preenchidos.'} O texto fixo e a numeração são iguais em todas as provas (RRV 2025-2028). Cada regata ou etapa tem o seu anexo, com o percurso, as linhas, o tempo limite e o mapa.</p>
    ${dif.length&&rec?`<div class="msg warn">Diferente do Anúncio de Regata${adrPub?'':' (ainda por publicar)'}: ${esc(dif.join(', '))}. Se houver conflito, prevalecem as Instruções de Regata. <button class="sm" data-act="idrdoadr" ${dis}>Trazer os dados do Anúncio</button></div>`:''}
    ${pub?`<p class="note" style="margin-bottom:0">O que alterar aqui sai como <b>Aditamento n.º ${nAd}</b>, só com o que mudou, e fica logo público. ${m.ha?'<b>'+esc(idrMudTxt(m))+'</b>':''}</p>`:'<p class="note" style="margin-bottom:0">«Publicar» cria o PDF e põe-no logo nos documentos e no quadro de avisos. Não precisa de aprovação.</p>'}
    ${rec&&(rec.hist||[]).length?`<details><summary>Histórico</summary><ul class="log">${rec.hist.slice().reverse().map(h=>`<li>${esc(h.at)} · ${esc(h.by)} · ${esc(h.txt)}</li>`).join('')}</ul></details>`:''}</div>`;
  const form=`<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">Regatas ou etapas (um anexo para cada uma)</h3><p class="note">Escreva aqui o que muda de regata para regata.</p>${regs}<button class="sm" data-act="idradd" data-k="regatas" ${dis}>+ Regata ou etapa</button>
    <h3>Outros anexos (opcional)</h3><p class="note">Por exemplo: área de regata, zona interdita, fundeadouro.</p>${anx}<button class="sm" data-act="idradd" data-k="anexos" ${dis}>+ Anexo</button></div>
   <div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">Avisos, alterações e comunicações (3 a 5)</h3><div class="grid2"><div>${inp('altAntes','4.1 Alterações: antecedência mínima')}${inp('altProg','4.1 Alterações ao programa, até','placeholder="ex.: às 20h00 do dia anterior"')}</div><div>${inp('vhf','Canal VHF','inputmode="numeric"')}${inp('sinaisTerra','5.4 Sinais em terra (vazio se não houver)','placeholder="ex.: no mastro do clube"')}${adrFim(d.sinaisTerra)?inp('minSR','Minutos da bandeira SR','inputmode="numeric"'):''}</div></div>${chk('oral','A CR pode alterar as IR na água, por VHF, antes do sinal de advertência')}
    <h3>Programa (6)</h3>${tab('programa',[['data','Data','date','width:10em'],['hora','Hora','time','width:7em'],['oque','Acontecimento','','min-width:14em;width:100%']])}<div class="grid2">${inp('nRegatas','Número de regatas previstas','inputmode="numeric"')}${inp('ultimaHora','Último dia: sem sinal de advertência depois das','type="time"')}</div>${area('social','Programa social (opcional, um por linha)',2,'')}
    <h3>Bandeiras, área e balizas (7 a 9)</h3>${tab('bandeiras',[['c','Classe(s)'],['b','Bandeira']])}<div style="height:10px"></div>${inp('area','8.1 Área de regata (vazio = a dos anexos)')}${chk('encurtar','O percurso pode ser encurtado')}${chk('desmarque','Pode haver baliza de desmarque (bandeira vermelha ou verde)')}
    <p class="note" style="margin-bottom:4px">Balizas: preencha a forma e a cor das que usar. As linhas sem forma nem cor não aparecem.</p>${tab('balizas',[['b','Baliza'],['f','Forma','','','ex.: piramidal'],['c','Cor','','','ex.: vermelha']])}
    <h3>Largada e chegada (10 e 11)</h3><div class="grid2"><div>${area('linhaLargada','Linha de largada: «é entre …»',2)}${area('linhaChegada','Linha de chegada: «é entre …»',2)}</div><div>${inp('bandeiraCR','Bandeira do barco da CR')}${inp('minDNS','DNS depois de quantos minutos','inputmode="numeric"')}${inp('ocsPen','Penalização em vez de OCS (opcional)','placeholder="ex.: 15 % no tempo real"')}</div></div>${chk('milha','Os barcos avisam por VHF a 1 milha da chegada')}
    <h3>Protestos (14)</h3><div class="grid2">${inp('minProtesto','Tempo limite para protestar (minutos)','inputmode="numeric"')}${inp('salaAud','Local das audiências (opcional)','placeholder="ex.: na sede do clube"')}</div>
    <h3>Segurança e barcos oficiais (16 a 19)</h3><div class="grid2"><div>${inp('telefone','Telefone da CR para desistências (opcional)','inputmode="tel"')}${inp('tracking','Sistema de seguimento obrigatório (opcional)','placeholder="ex.: www.estela.co"')}</div><div>${inp('barcos','Barcos oficiais identificados')}${inp('selagem','Selagem dos motores ORC (opcional)','placeholder="ex.: antes da largada, na Marina de Lagos"')}</div></div>${chk('navegacao','Lembrar os avisos à navegação (Instituto Hidrográfico e AMN)')}${chk('motor','Regras de uso do motor')}${chk('custos','Quem se retira sem avisar paga os custos da busca e salvamento')}
    <details ${rec&&!idrFalta(d).some(x=>/nome|local|data|contactos|prémios|método|quadro|clube/.test(x))?'':'open'}><summary><b>Dados que vêm do Anúncio de Regata</b></summary><div class="grid2" style="margin-top:8px"><div>${inp('nome','Nome da prova')}${inp('local','Local(is)')}${inp('clube','Clube organizador')}${inp('coorg','Co-organizadores (opcional)')}${inp('rankings','Pontua para (opcional)')}</div><div>${inp('dia1','Data de início','type="date"')}${inp('dia2','Data de fim (vazio se for só um dia)','type="date"')}${sel('osrCat',d.osrCat,'Categoria OSR',[['3','3 – costeira / offshore'],['4','4 – costeira junto à costa'],['5','5 – inshore']])}${inp('quadro','Quadro Oficial de Avisos')}</div></div>
      ${chk('rfev','A regata passa por águas espanholas')}${chk('whatsapp','Grupo WhatsApp com os participantes')}
      <div class="grid2"><div>${sel('penal',d.penal,'Penalização',[['2','Duas Voltas (RRV 44.1)'],['1','Uma Volta (altera a RRV 44.1)']])}${inp('scp','Penalização de Pontuação, % (vazio se não houver)','inputmode="numeric"')}${sel('metodo',d.metodo,'Tempo corrigido',[['tod','Tempo sobre Distância (ToD) All Purpose'],['tot','Tempo sobre Tempo (ToT) All Purpose'],['texto','Outro (escrever)']])}${d.metodo==='texto'?inp('metodoTxt','Método'):''}</div><div>${inp('minRegatas','Regatas para validar a prova','inputmode="numeric"')}${inp('descartes','Descartes (vazio = sem descartes)')}${inp('coef','Coeficientes (opcional)')}</div></div>
      <div class="grid2">${inp('prologo','Penalização por faltar ao prólogo, % (opcional)','inputmode="numeric"')}${inp('prologoNome','Regata penalizada (opcional)')}</div>
      ${area('premios','Prémios (um por linha)',3)}${chk('premiosOpen','Prémios também para os 3 primeiros ORC Open')}${inp('seguroMin','Seguro mínimo além do legal (opcional)')}${area('contactos','Contactos (uma linha por clube)',2)}</details>
    <h3>Instruções adicionais (opcional)</h3>${area('extra','Um parágrafo por linha',2)}</div>`;
  const ver=`<details class="card" style="margin-bottom:14px"><summary><b>Ver o texto completo</b></summary>${idrSecoes(d).map(s=>`<p style="margin:8px 0 2px"><b>${s.num}. ${esc(s.tit)}</b></p>${s.blocos.map(adrBlocoHtml).join('')}`).join('')}</details>`;
  const acoes=`<div class="card"><div class="row"><button data-act="idrprever" ${dis}>Pré-visualizar PDF</button><button data-act="idrgravar" ${dis}>Guardar rascunho</button><button class="pri" data-act="idrpublicar" ${dis}>${pub?'Publicar Aditamento n.º '+nAd:'Publicar'}</button>
    ${pub&&m.ha&&gere?`<button class="ghost" data-act="idrdescartar" ${dis}>Descartar alterações</button>`:''}<button class="ghost" data-act="idrrecarregar" ${dis}>Repor a versão gravada</button></div></div>`;
  return tabs+cab+form+ver+(gere?patCartao(st):'')+lgCartao('idr',st,dis)+acoes;
}
function idrClick(a,t){
  const st=stage(V.stage); if(!st) return; const E=idrEstado(st.id);
  if(a==='idrrecarregar'){ const go=()=>{ delete IDR.m[st.id]; V.msg=null; render(); }; if(E.dirty) askConfirm('Há alterações por guardar. Repor a versão gravada e perdê-las?',go); else go(); return; }
  if(!E.lido||!E.dados) return; const d=E.dados, k=t.dataset.k, mexe=()=>{ E.dirty=true; render(); };
  if(a==='idradd'){ const L=d[k]=d[k]||[]; if(k==='regatas'){ const u=L[L.length-1]; if(L.length>=12) return; L.push(Object.assign(idrRegVazia(L.length+1),u?{data:u.data,limTipo:u.limTipo}:{})); } else if(k==='anexos'){ if(L.length>=12) return; L.push({titulo:'',texto:'',mapa:''}); } else L.push(k==='programa'?{data:d.dia1||'',hora:'',oque:''}:k==='bandeiras'?{c:'',b:''}:{b:'',f:'',c:''}); mexe(); return; }
  if(a==='idrdel'){ const i=+t.dataset.i, o=d[k][i], go=()=>{ d[k].splice(i,1); mexe(); }; if((k==='regatas'||k==='anexos')&&(o.mapa||adrT(o.percurso)||adrT(o.texto))) askConfirm(`Retirar «${adrT(o.nome||o.titulo)||'este anexo'}» e tudo o que lá está?`,go); else go(); return; }
  if(a==='idrimgdel'){ const p=k.split('.'); d[p[0]][+p[1]].mapa=''; mexe(); return; }
  if(a==='idrdoadr'){ askConfirm('Trazer do Anúncio de Regata os dados comuns (nome, datas, programa, pontuação, prémios, contactos…)? Substitui o que está nesses campos. Os anexos não mudam.',()=>{ Object.keys(IDR_DO_ADR).forEach(x=>{ if(E.adr[x]!=null) d[x]=irCopia(E.adr[x]); }); mexe(); }); return; }
  if(a==='idrgravar'){ idrGravar(st); return; }
  if(a==='idrprever'){ idrPrever(st); return; }
  if(a==='idrpublicar'){ idrPublicar(st); return; }
  if(a==='idrdescartar'){ askConfirm('Descartar as alterações e voltar às Instruções de Regata em vigor?',async()=>{ if(E.rec.estado!=='publicado'){ const r=await idrPedir(st,'irDescartar',[],''); if(!r.ok) return; } delete IDR.m[st.id]; V.msg=['ok','Alterações descartadas.']; render(); }); return; }
}
function idrValor(t){ const E=IDR.m[V.stage], k=t.dataset.idr; if(!E||!E.dados) return false; const p=k.split('.'), v=t.type==='checkbox'?t.checked:t.value;
  if(p.length===3){ const o=(E.dados[p[0]]||[])[+p[1]]; if(!o) return false; o[p[2]]=v; if(p[2]==='limTipo') o.lim=''; } else E.dados[p[0]]=v; E.dirty=true; return !!t.dataset.idrre; }
async function idrImagem(t){ const st=stage(V.stage), E=IDR.m[V.stage], p=t.dataset.idrimg.split('.'), f=t.files&&t.files[0], o=E&&E.dados&&(E.dados[p[0]]||[])[+p[1]]; if(!f||!o||!st) return;
  if(f.size>20*1048576){ V.msg=['err','O ficheiro tem mais de 20 MB.']; render(); return; }
  V.msg=['warn','A preparar a imagem…']; render();
  try{ const u=cartazReduz(await cartazLer(f),1700,.84), id='novo-'+Date.now()+Math.random().toString(36).slice(2,6); E.imgs[id]=u; o.mapa=id; E.dirty=true; V.msg=null; }catch(e){ V.msg=['err','Não foi possível abrir este ficheiro. Use JPG, PNG ou PDF.']; }
  render(); }
document.addEventListener('input',ev=>{ const t=ev.target; if(t.dataset&&t.dataset.idr) idrValor(t); });
document.addEventListener('change',ev=>{ const t=ev.target; if(!t.dataset) return; if(t.dataset.idrimg){ idrImagem(t); return; } if(t.dataset.idr&&idrValor(t)) render(); });
window.addEventListener('beforeunload',ev=>{ if(Object.values(IDR.m).some(E=>E.dirty)){ ev.preventDefault(); ev.returnValue=''; } });

/* ---------- Patrocinadores (vela ligeira e cruzeiros) ----------
   Cada clube tem a sua biblioteca de logótipos (separador «Patrocinadores» em O meu clube), a mesma nas duas modalidades.
   Em cada prova, quem a gere escolhe quais entram e onde. Cruzeiros (no editor do AdR): rodapé de cada página do AdR, última
   página do AdR, página da prova no site, IR e avisos. Vela ligeira (no editor das IR): página da etapa no site; nas IR uma
   página «Patrocinadores» no fim (o modelo das IR não tem espaço no rodapé) e rodapé dos aditamentos e avisos.
   Os logótipos guardam-se reduzidos (até 400 px) no servidor; patProva é pública. */
const PAT={lib:{}, prova:{}, ed:{}, busy:'', clube:''};
const PAT_ONDE=MOD==='cru'?[['rodape','Rodapé de cada página do Anúncio de Regata'],['ultima','Última página do Anúncio de Regata'],['site','Página da prova no site'],['ir','Instruções de Regata, aditamentos e avisos aos concorrentes (rodapé)']]
  :[['site','Página da etapa no site'],['ir','Instruções de Regata (página no fim), aditamentos e avisos aos concorrentes (rodapé)']];
const patClubeEd=st=>orgDe(st)?V.club:st.club; /* clube que está a editar (para a ARVS ou o PCR, o organizador) */
const temPatTab=()=>!!CAP.gas&&!!CAP.code&&(isAdmin()||V.role==='club');
const PAT_ERROS={denied:'Sem permissão, ou a sessão expirou.',nome:'Escreva o nome do patrocinador.',img:'A imagem não serve: use PNG ou JPG.',muitos:'O clube já tem 60 patrocinadores. Apague algum antes de juntar outro.',id:'Este patrocinador já não existe. Recarregue a página.',fn:'O servidor ainda não tem os patrocinadores (falta implementar a versão nova no Apps Script).'};
async function patCall(fn,...a){ let r; try{ r=JSON.parse(await gasCall(fn,...a)); }catch(e){ r={ok:false,code:'erro',msg:String(e&&e.message||e)}; } return r; }
const patErro=r=>PAT_ERROS[r.code]||'Não foi possível ('+(r.msg||r.code)+').';
async function patLib(cl,forcar){ if(!cl) return []; if(PAT.lib[cl]&&!forcar) return PAT.lib[cl].L||[]; if(PAT.lib[cl]&&PAT.lib[cl].p) return PAT.lib[cl].p;
  const p=(async()=>{ const r=await patCall('patLer',CAP.code||'',cl); PAT.lib[cl]=r.ok?{L:r.lib||[]}:{L:[],err:patErro(r)}; render(); return PAT.lib[cl].L; })(); PAT.lib[cl]={L:(PAT.lib[cl]||{}).L||[],p}; return p; }
/* Escolha publicada de uma prova (pública), com os logótipos */
async function patDaProva(stId){ if(PAT.prova[stId]&&!PAT.prova[stId].p) return PAT.prova[stId];
  if(PAT.prova[stId]&&PAT.prova[stId].p) return PAT.prova[stId].p;
  const p=(async()=>{ const r=await patCall('patProva',stId); PAT.prova[stId]=r.ok?{ids:r.ids||[],onde:r.onde||{},logos:r.logos||[]}:{ids:[],onde:{},logos:[]}; render(); return PAT.prova[stId]; })();
  PAT.prova[stId]={p}; return p; }
/* Logótipo reduzido em data URL (PNG se a imagem tiver transparência possível, senão JPEG) */
function patImagem(file){ return new Promise((ok,no)=>{ const u=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{ try{ const k=Math.min(1,400/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(im.width*k)); c.height=Math.max(1,Math.round(im.height*k));
      const g=c.getContext('2d'), png=/png|gif|svg|webp/i.test(file.type); if(!png){ g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); } g.drawImage(im,0,0,c.width,c.height);
      let d=c.toDataURL(png?'image/png':'image/jpeg',.88); if(d.length>400000) d=c.toDataURL('image/jpeg',.8); URL.revokeObjectURL(u); d.length>400000?no(new Error('grande')):ok(d); }catch(e){ no(e); } };
  im.onerror=()=>{ URL.revokeObjectURL(u); no(new Error('img')); }; im.src=u; }); }

/* Separador «Patrocinadores» (biblioteca do clube) */
function secPatrocinadores(){
  const arvs=isAdmin(), clubes=S.clubs.filter(k=>k.code!=='ARVS');
  if(!PAT.clube) PAT.clube=arvs?((clubes[0]||{}).code||''):V.club;
  const cl=PAT.clube, B=PAT.lib[cl]; if(!B) patLib(cl);
  const L=(B&&B.L)||[], n=PAT.novo||{};
  return `<div class="card"><h2>Patrocinadores${arvs?'':' do clube'}</h2>
   <p class="note">Os logótipos ficam guardados no clube. Em cada prova, no Anúncio de Regata, escolhe quais entram e onde aparecem.</p>
   ${arvs?`<label class="fld" style="max-width:24em"><span>Clube</span><select data-patclube="1">${clubes.map(k=>`<option value="${esc(k.code)}" ${k.code===cl?'selected':''}>${esc(clubName(k.code))}</option>`).join('')}</select></label>`:''}
   ${B&&B.err?`<div class="msg err">${esc(B.err)}</div>`:''}
   ${!B||B.p?'<p class="mute">A carregar…</p>':L.length?`<div class="patgrid" style="display:flex;flex-wrap:wrap;gap:12px;margin:10px 0">${L.map(p=>`<div class="card" style="width:170px;padding:10px;margin:0;text-align:center"><div style="height:70px;display:flex;align-items:center;justify-content:center;background:#fff"><img src="${esc(p.img)}" alt="${esc(p.nome)}" style="max-width:150px;max-height:66px"></div>
      <input data-patnome="${esc(p.id)}" value="${esc(p.nome)}" aria-label="Nome do patrocinador" style="width:100%;margin:6px 0"><div class="row" style="justify-content:center;gap:6px"><button class="sm" data-act="patrenomear" data-id="${esc(p.id)}" ${PAT.busy?'disabled':''}>Gravar nome</button><button class="sm ghost" data-act="patapagar" data-id="${esc(p.id)}" ${PAT.busy?'disabled':''} aria-label="Apagar ${esc(p.nome)}">✕</button></div></div>`).join('')}</div>`:'<p class="mute">Ainda não há patrocinadores.</p>'}
   <h3>Juntar patrocinador</h3><div class="grid2"><label class="fld"><span>Nome</span><input data-patnovo="nome" value="${esc(n.nome||'')}" placeholder="ex.: Marina de Lagos"></label>
   <div><label class="btn" style="cursor:pointer;margin-top:22px">${n.img?'Trocar o logótipo':'Escolher o logótipo (PNG ou JPG)'}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-patficheiro="1" style="display:none"></label>${n.img?` <img src="${n.img}" alt="Pré-visualização do logótipo" style="max-height:48px;vertical-align:middle;margin-left:8px;background:#fff">`:''}</div></div>
   <div class="row"><button class="pri" data-act="patjuntar" ${PAT.busy?'disabled':''}>Juntar</button></div></div>`;
}
/* Cartão de escolha dentro do editor do Anúncio de Regata */
function patCartao(st){
  const cl=patClubeEd(st), B=PAT.lib[cl]; if(!B) patLib(cl);
  let E=PAT.ed[st.id]; if(!E){ const P=PAT.prova[st.id]; if(!P) { patDaProva(st.id); return '<div class="card" style="margin-bottom:14px"><p class="mute">A carregar os patrocinadores…</p></div>'; } if(P.p) return '<div class="card" style="margin-bottom:14px"><p class="mute">A carregar os patrocinadores…</p></div>';
    E=PAT.ed[st.id]={ids:P.ids.slice(),onde:Object.assign({rodape:MOD==='cru',ultima:false,site:true,ir:true},P.onde&&Object.keys(P.onde).length?P.onde:{}),dirty:false}; }
  const L=(B&&B.L)||[];
  return `<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">Patrocinadores desta prova</h3>
   ${!B||B.p?'<p class="mute">A carregar…</p>':L.length?`<p class="note">Escolha os patrocinadores do clube que entram nesta prova (${esc(st.name)}).</p><div style="display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 10px">${L.map(p=>`<label style="display:flex;flex-direction:column;align-items:center;gap:4px;width:130px;border:1px solid var(--line);border-radius:8px;padding:8px;cursor:pointer"><span style="height:50px;display:flex;align-items:center;background:#fff"><img src="${esc(p.img)}" alt="" style="max-width:110px;max-height:48px"></span><span style="font-size:13px;text-align:center"><input type="checkbox" data-patsel="${esc(p.id)}" ${E.ids.includes(p.id)?'checked':''} style="width:18px;height:18px;min-height:0;vertical-align:middle"> ${esc(p.nome)}</span></label>`).join('')}</div>`
     :`<p class="mute">O clube ainda não tem patrocinadores. Junte-os em O meu clube → Patrocinadores.</p>`}
   <p style="margin:6px 0 4px"><b>Onde aparecem</b></p>${PAT_ONDE.map(([k,t])=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" data-patonde="${k}" ${E.onde[k]?'checked':''} style="width:20px;height:20px;min-height:0">${t}</label>`).join('')}
   <div class="row"><button data-act="patselgravar" ${PAT.busy||!E.dirty?'disabled':''}>Guardar os patrocinadores</button>${E.dirty?'<span class="note">Por guardar. Na pré-visualização já aparecem.</span>':''}</div></div>`;
}
/* Logótipos a usar nos PDF de uma prova: os escolhidos no editor (se abertos) ou os publicados */
async function patPdfLogos(st){
  const P=await patDaProva(st.id), E=PAT.ed[st.id];
  if(!E) return P;
  const L=(PAT.lib[patClubeEd(st)]||{}).L||[], todos=Object.fromEntries(L.concat(P.logos||[]).map(p=>[p.id,p]));
  return {onde:E.onde, logos:E.ids.map(id=>todos[id]).filter(Boolean)};
}
/* Faixa de logótipos centrada entre x0 e x1, com altura h (mm); devolve false se não houver logótipos */
function patFaixa(doc,logos,y,h,x0=15,x1=195){
  if(!logos||!logos.length) return false;
  const gap=4, ims=logos.map(p=>{ try{ const ip=doc.getImageProperties(p.img); return {p,r:ip.width/ip.height}; }catch(e){ return null; } }).filter(Boolean);
  if(!ims.length) return false;
  let hh=h, tot=ims.reduce((s,o)=>s+o.r*hh,0)+gap*(ims.length-1); const larg=x1-x0;
  if(tot>larg){ hh=hh*(larg-gap*(ims.length-1))/(tot-gap*(ims.length-1)); tot=larg; }
  let x=x0+(larg-tot)/2; ims.forEach(o=>{ const w=o.r*hh; doc.addImage(o.p.img,/^data:image\/png/.test(o.p.img)?'PNG':'JPEG',x,y+(h-hh)/2,w,hh); x+=w+gap; });
  return true;
}
/* Página «Patrocinadores» no fim das IR (pdf-lib, em pontos) */
async function patPaginaIR(out,st,F,FB,rgb){
  const P=await patPdfLogos(st); if(!(P.onde&&P.onde.ir&&(P.logos||[]).length)) return;
  const ims=[]; for(const p of P.logos.slice(0,18)){ try{ const b=Uint8Array.from(atob(p.img.split(',')[1]),c=>c.charCodeAt(0)); ims.push(/^data:image\/png/.test(p.img)?await out.embedPng(b):await out.embedJpg(b)); }catch(e){} }
  if(!ims.length) return;
  const pg=out.addPage([595.28,841.89]), t='PATROCINADORES'; pg.drawText(t,{x:297.6-FB.widthOfTextAtSize(t,14)/2,y:760,size:14,font:FB,color:rgb(0,0,0)});
  const W=515, cols=3, cw=W/cols, ch=95; ims.forEach((im,i)=>{ const c=i%cols, r=Math.floor(i/cols), k=Math.min((cw-24)/im.width,(ch-20)/im.height), w=im.width*k, h=im.height*k;
    pg.drawImage(im,{x:40+c*cw+(cw-w)/2,y:720-(r+1)*ch+(ch-h)/2,width:w,height:h}); });
}
/* Faixa no site (página da prova) */
function patSiteHtml(st){
  const P=PAT.prova[st.id]; if(!P){ patDaProva(st.id); return ''; } if(P.p||!P.onde||!P.onde.site||!(P.logos||[]).length) return '';
  return `<div class="card" style="margin:0 0 14px;padding:10px 14px"><p class="note" style="margin:0 0 6px">Patrocinadores</p><div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:center">${P.logos.map(p=>`<img src="${esc(p.img)}" alt="${esc(p.nome)}" title="${esc(p.nome)}" style="max-height:56px;max-width:160px">`).join('')}</div></div>`;
}
async function patClick(a,t){
  if(a==='patjuntar'){ const n=PAT.novo||{}; if(!String(n.nome||'').trim()){ V.msg=['err',PAT_ERROS.nome]; render(); return; } if(!n.img){ V.msg=['err','Escolha o logótipo.']; render(); return; }
    PAT.busy='1'; V.msg=['warn','A gravar…']; render(); const r=await patCall('patGravar',CAP.code||'',PAT.clube,{nome:n.nome.trim(),img:n.img}); PAT.busy='';
    if(r.ok){ PAT.lib[PAT.clube]={L:r.lib}; PAT.novo={}; V.msg=['ok','Patrocinador juntado.']; } else V.msg=['err',patErro(r)]; render(); return; }
  if(a==='patrenomear'){ const i=document.querySelector(`[data-patnome="${CSS.escape(t.dataset.id)}"]`), nome=i?i.value.trim():''; if(!nome){ V.msg=['err',PAT_ERROS.nome]; render(); return; }
    PAT.busy='1'; render(); const r=await patCall('patGravar',CAP.code||'',PAT.clube,{id:t.dataset.id,nome}); PAT.busy='';
    if(r.ok){ PAT.lib[PAT.clube]={L:r.lib}; V.msg=['ok','Nome gravado.']; } else V.msg=['err',patErro(r)]; render(); return; }
  if(a==='patapagar'){ askConfirm('Apagar este patrocinador da biblioteca do clube? Deixa de aparecer nas provas onde estava escolhido.',async()=>{ PAT.busy='1'; render(); const r=await patCall('patApagar',CAP.code||'',PAT.clube,t.dataset.id); PAT.busy='';
      if(r.ok){ PAT.lib[PAT.clube]={L:r.lib}; PAT.prova={}; V.msg=['ok','Patrocinador apagado.']; } else V.msg=['err',patErro(r)]; render(); }); return; }
  if(a==='patselgravar'){ const st=stage(V.stage), E=st&&PAT.ed[st.id]; if(!E) return;
    PAT.busy='1'; V.msg=['warn','A gravar…']; render(); const r=await patCall('patSel',CAP.code||'',st.id,E.ids,E.onde); PAT.busy='';
    if(r.ok){ E.dirty=false; delete PAT.prova[st.id]; V.msg=['ok','Patrocinadores desta prova guardados.']; } else V.msg=['err',patErro(r)]; render(); return; }
}
document.addEventListener('change',async ev=>{ const t=ev.target; if(!t.dataset) return;
  if(t.dataset.patclube){ PAT.clube=t.value; render(); return; }
  if(t.dataset.patficheiro&&t.files&&t.files[0]){ try{ PAT.novo=Object.assign(PAT.novo||{},{img:await patImagem(t.files[0])}); }catch(e){ V.msg=['err',PAT_ERROS.img]; } render(); return; }
  const st=stage(V.stage), E=st&&PAT.ed[st.id];
  if(E&&t.dataset.patsel){ E.ids=E.ids.filter(x=>x!==t.dataset.patsel); if(t.checked) E.ids.push(t.dataset.patsel); E.dirty=true; render(); return; }
  if(E&&t.dataset.patonde){ E.onde[t.dataset.patonde]=t.checked; E.dirty=true; render(); return; }
});
document.addEventListener('input',ev=>{ const t=ev.target; if(t.dataset&&t.dataset.patnovo){ PAT.novo=Object.assign(PAT.novo||{},{[t.dataset.patnovo]:t.value}); } });

/* ---- mapa do campo de regatas (Anexo A) feito na página: OpenStreetMap + circunferência ---- */
const IRM_C=[[/lagos/i,37.095,-8.650],[/portim/i,37.100,-8.530],[/albufeira/i,37.070,-8.255],[/vilamoura|quarteira/i,37.060,-8.115],[/faro/i,36.975,-7.915],[/olh/i,37.005,-7.830],[/fu[sz]eta/i,37.035,-7.740],[/tavira/i,37.105,-7.605],[/guadiana|santo ant|vrsa|vila real/i,37.165,-7.385]];
const IRM_N=1200, IRM_K=1.5, IRM_MN=1852, IRM_R=0.8*IRM_MN; /* raios em metros por dentro, em milhas náuticas no ecrã */
/* raios que o cursor percorre: de 0,05 em 0,05 até 0,3 MN e depois de 0,1 em 0,1 até 2 MN */
const IRM_RAIOS=[.1,.15,.2,.25,.3,.4,.5,.6,.7,.8,.9,1,1.1,1.2,1.3,1.4,1.5,1.6,1.7,1.8,1.9,2];
const irmPos=r=>IRM_RAIOS.reduce((m,v,i)=>Math.abs(v-r/IRM_MN)<Math.abs(IRM_RAIOS[m]-r/IRM_MN)?i:m,0);
const irmX=(lon,z)=>(lon+180)/360*256*2**z, irmY=(lat,z)=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*256*2**z;
const irmLon=(x,z)=>x/(256*2**z)*360-180, irmLat=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/(256*2**z))))*180/Math.PI;
function irMapaAbrir(st){
  const E=irEstado(st.id), g=E.dados.campoMapa, def=IRM_C.find(c=>c[0].test(st.name))||[null,37.05,-8.0];
  const M={z:g?g.z:13, lat:g?g.vlat:def[1], lon:g?g.vlon:def[2], campos:g&&g.campos&&g.campos.length?g.campos.map(c=>Object.assign({},c)):[{r:IRM_R}], sel:0, tiles:new Map()};
  const el=document.createElement('div'); el.className='dlg';
  el.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="Mapa do campo de regatas" style="max-width:640px;max-height:96vh;overflow:auto">
    <p style="margin:0 0 8px"><b>Campo de regatas</b> · arraste para mover o mapa e toque no sítio onde fica o centro do campo. Pode marcar até três (A, B e C).</p>
    <div class="row" data-m="campos" role="group" aria-label="Campo a marcar" style="margin-bottom:8px"></div>
    <canvas width="${IRM_N}" height="${IRM_N}" style="width:100%;max-width:60vh;display:block;margin:0 auto;touch-action:none;cursor:crosshair;background:#aad3df"></canvas>
    <div class="row" style="margin:8px 0;align-items:center"><button type="button" data-m="mais" aria-label="Aproximar">＋</button><button type="button" data-m="menos" aria-label="Afastar">－</button>
      <label style="display:flex;gap:8px;align-items:center;flex:1">Raio <input type="range" min="0" max="${IRM_RAIOS.length-1}" step="1" value="${irmPos(IRM_R)}" style="flex:1"> <b data-m="raio" style="min-width:5em"></b></label></div>
    <p class="note" data-m="aviso" role="status"></p>
    <div class="row"><button type="button" class="pri" data-m="usar">Usar este mapa</button><button type="button" data-m="fechar">Cancelar</button></div></div>`;
  document.body.appendChild(el);
  const cv=el.querySelector('canvas'), x=cv.getContext('2d'), q=s=>el.querySelector(`[data-m=${s}]`), aviso=t=>{ q('aviso').textContent=t||''; };
  const tile=(base,z,tx,ty)=>{ const u=`${base}/${z}/${tx}/${ty}.png`; let t=M.tiles.get(u);
    if(!t){ t=new Image(); t.crossOrigin='anonymous'; t.onload=()=>{ t.ok=true; desenha(); }; t.onerror=()=>{ t.falhou=true; desenha(); }; t.src=u; M.tiles.set(u,t); } return t; };
  /* posição no mapa -> ponto da imagem */
  const ponto=(lat,lon)=>[IRM_N/2+(irmX(lon,M.z)-irmX(M.lon,M.z))*IRM_K, IRM_N/2+(irmY(lat,M.z)-irmY(M.lat,M.z))*IRM_K];
  const texto=(t,px,py,size,al)=>{ x.font=`bold ${size}px Arial,sans-serif`; x.textAlign=al||'center'; x.lineJoin='round'; x.lineWidth=size/4; x.strokeStyle='#fff'; x.strokeText(t,px,py); x.fillStyle='#000'; x.fillText(t,px,py); };
  let falta=0, falhas=0, mar=false;
  function desenha(){
    if(!el.isConnected) return;
    x.fillStyle='#aad3df'; x.fillRect(0,0,IRM_N,IRM_N); falta=0; falhas=0; mar=false;
    const lado=256*IRM_K, x0=irmX(M.lon,M.z)-IRM_N/2/IRM_K, y0=irmY(M.lat,M.z)-IRM_N/2/IRM_K, max=2**M.z;
    for(const [base,principal] of [['https://tile.openstreetmap.org',true],['https://tiles.openseamap.org/seamark',false]])
      for(let tx=Math.floor(x0/256);tx*256<x0+IRM_N/IRM_K;tx++) for(let ty=Math.floor(y0/256);ty*256<y0+IRM_N/IRM_K;ty++){
        if(ty<0||ty>=max) continue; const t=tile(base,M.z,((tx%max)+max)%max,ty);
        if(t.ok){ x.drawImage(t,(tx*256-x0)*IRM_K,(ty*256-y0)*IRM_K,lado+.5,lado+.5); if(!principal) mar=true; }
        else if(principal){ if(t.falhou) falhas++; else falta++; } }
    M.campos.forEach((c,i)=>{ if(c.lat==null) return;
      const [cx,cy]=ponto(c.lat,c.lon), rp=c.r/(156543.03392*Math.cos(c.lat*Math.PI/180)/2**M.z)*IRM_K;
      x.save(); x.beginPath(); x.arc(cx,cy,rp,0,2*Math.PI); x.fillStyle='rgba(255,230,0,.35)'; x.fill(); x.clip();
      x.strokeStyle='rgba(20,60,140,.55)'; x.lineWidth=3; for(let d=-2*rp;d<2*rp;d+=22){ x.beginPath(); x.moveTo(cx+d-rp,cy+rp); x.lineTo(cx+d+rp,cy-rp); x.stroke(); } x.restore();
      x.beginPath(); x.arc(cx,cy,rp,0,2*Math.PI); x.strokeStyle='#c00'; x.lineWidth=5; x.stroke();
      texto(M.campos.length>1?'CAMPO '+'ABC'[i]:'ÁREA DE REGATA',cx,Math.max(40,cy-rp-16),34); });
    /* norte, escala e origem do mapa */
    x.fillStyle='#000'; x.beginPath(); x.moveTo(IRM_N-60,30); x.lineTo(IRM_N-38,92); x.lineTo(IRM_N-60,78); x.lineTo(IRM_N-82,92); x.closePath(); x.fill(); texto('N',IRM_N-60,130,32);
    const mpp=156543.03392*Math.cos(M.lat*Math.PI/180)/2**M.z/IRM_K, mn=[2,1,.5,.25,.1,.05].find(v=>v*IRM_MN/mpp<=300)||.05, w=mn*IRM_MN/mpp;
    x.fillStyle='#000'; x.fillRect(30,IRM_N-40,w,8); x.fillRect(30,IRM_N-52,4,20); x.fillRect(26+w,IRM_N-52,4,20); texto(String(mn).replace('.',',')+' MN',30+w/2,IRM_N-58,26);
    texto('© OpenStreetMap'+(mar?' · OpenSeaMap':''),IRM_N-14,IRM_N-14,22,'right');
    q('raio').textContent=String(+(M.campos[M.sel].r/IRM_MN).toFixed(2)).replace('.',',')+' MN';
    aviso(falhas?'Parte do mapa não carregou. Verifique a ligação à internet e aproxime ou afaste para tentar de novo.':'');
  }
  const zoom=d=>{ const z=Math.max(10,Math.min(16,M.z+d)); if(z===M.z) return; M.z=z; for(const [u,t] of M.tiles) if(t.falhou) M.tiles.delete(u); desenha(); };
  /* botões dos campos A, B e C */
  function botoes(){
    const g=q('campos'); g.innerHTML=M.campos.map((c,i)=>`<button type="button" class="${i===M.sel?'pri':''}" aria-pressed="${i===M.sel}" data-c="${i}">Campo ${'ABC'[i]}</button>`).join('')
      +(M.campos.length<3?'<button type="button" data-c="mais">+ campo</button>':'')+(M.campos.length>1?`<button type="button" data-c="menos">Remover ${'ABC'[M.sel]}</button>`:'');
    g.querySelectorAll('button').forEach(b=>b.onclick=()=>{ const k=b.dataset.c;
      if(k==='mais'){ M.campos.push({r:M.campos[M.sel].r}); M.sel=M.campos.length-1; }
      else if(k==='menos'){ M.campos.splice(M.sel,1); M.sel=Math.max(0,M.sel-1); }
      else M.sel=+k;
      el.querySelector('input').value=irmPos(M.campos[M.sel].r); botoes(); desenha(); });
  }
  let p=null;
  cv.addEventListener('pointerdown',ev=>{ p={x:ev.clientX,y:ev.clientY,mx:irmX(M.lon,M.z),my:irmY(M.lat,M.z),moveu:false}; cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener('pointermove',ev=>{ if(!p) return; const dx=ev.clientX-p.x, dy=ev.clientY-p.y; if(Math.hypot(dx,dy)>6) p.moveu=true; if(!p.moveu) return;
    const k=IRM_N/cv.getBoundingClientRect().width/IRM_K; M.lon=irmLon(p.mx-dx*k,M.z); M.lat=irmLat(p.my-dy*k,M.z); desenha(); });
  cv.addEventListener('pointerup',ev=>{ if(p&&!p.moveu){ const b=cv.getBoundingClientRect(), k=IRM_N/b.width/IRM_K;
      Object.assign(M.campos[M.sel],{lat:irmLat(irmY(M.lat,M.z)+((ev.clientY-b.top)-b.height/2)*k,M.z), lon:irmLon(irmX(M.lon,M.z)+((ev.clientX-b.left)-b.width/2)*k,M.z)}); desenha(); } p=null; });
  cv.addEventListener('pointercancel',()=>{ p=null; });
  cv.addEventListener('wheel',ev=>{ ev.preventDefault(); zoom(ev.deltaY<0?1:-1); },{passive:false});
  el.querySelector('input').addEventListener('input',ev=>{ M.campos[M.sel].r=IRM_RAIOS[+ev.target.value]*IRM_MN; desenha(); });
  const fechar=()=>{ el.remove(); removeEventListener('hashchange',fechar); removeEventListener('keydown',tecla); };
  const tecla=ev=>{ if(ev.key==='Escape') fechar(); };
  addEventListener('hashchange',fechar); addEventListener('keydown',tecla);
  el.querySelector('input').value=irmPos(M.campos[M.sel].r); botoes();
  q('mais').onclick=()=>zoom(1); q('menos').onclick=()=>zoom(-1); q('fechar').onclick=fechar;
  q('usar').onclick=()=>{ const vazio=M.campos.findIndex(c=>c.lat==null);
    if(vazio>=0){ aviso(M.campos.length>1?`Falta marcar no mapa o centro do Campo ${'ABC'[vazio]} (ou remova-o).`:'Toque primeiro no mapa para marcar o centro do campo de regatas.'); return; }
    desenha(); if(falta){ aviso('O mapa ainda está a carregar. Aguarde um momento e carregue de novo.'); return; }
    if(falhas) return;
    let b64; try{ b64=cv.toDataURL('image/jpeg',.85).split(',')[1]; }catch(e){ aviso('Não foi possível criar a imagem neste navegador.'); return; }
    E.mapaB64=b64; E.novoMapa=true; E.dados.mapa='imagem'; E.dados.campoMapa={campos:M.campos,z:M.z,vlat:M.lat,vlon:M.lon}; E.dirty=true; fechar(); render(); };
  desenha();
}

/* ---------- arranque ---------- */
/* Folha de chegadas: a página pode redesenhar-se por trás (acabou de gravar a regata anterior, chegaram dados do servidor).
   O número de vela ou a hora a meio, a lista colada e o cursor ficam onde estavam. */
/* O mesmo nas outras caixas de texto: o cursor fica onde estava, e o que se escreveu e ainda não passou para os dados mantém-se.
   Se a pessoa não mexeu na caixa, fica o valor novo que tiver chegado. */
function guardaCaixa(){ const a=document.activeElement; if(!a||!a.closest||!a.closest('#root')||!(a.tagName==='TEXTAREA'||(a.tagName==='INPUT'&&/^(text|search|tel|email|url|number|password|date|time)$/.test(a.type)))) return ()=>{};
  const q=a.id?'#'+CSS.escape(a.id):[...a.attributes].filter(x=>/^data-/.test(x.name)&&x.name!=='data-orig').map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join(''); if(!q||document.querySelectorAll(q).length!==1) return ()=>{};
  const v=a.value, mud=v!==a.defaultValue, tipo=a.type, rota=V.route; let pos=null; try{ if(a.selectionStart!=null) pos=[a.selectionStart,a.selectionEnd]; }catch(e){}
  return ()=>{ const L=V.route===rota?document.querySelectorAll('#root '+q):[], x=L[0], b=document.activeElement; if(L.length!==1||x.type!==tipo||x.disabled||(b&&b!==document.body)) return;
    const so=v===v.trim()&&x.value.toLowerCase()===v.toLowerCase(); /* a página só acertou as maiúsculas */ if(mud&&!so&&x.value!==v&&!x.readOnly) x.value=v; x.focus({preventScroll:true}); if(pos) try{ x.setSelectionRange(...pos); }catch(e){} }; }
function guardaFolha(){ const ed=V.editor; if(!ed||V.route!=='clubes') return guardaCaixa();
  const sel=x=>x.id==='addSail'||x.id==='listaVelas'?'#'+x.id:x.dataset.ed?`[data-ed="${x.dataset.ed}"]`:x.dataset.tm?`[data-tm="${x.dataset.tm}"]`:x.dataset.line?`[data-line="${x.dataset.line}"][data-f="${x.dataset.f}"]`:'';
  const a=document.activeElement, foco=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)?sel(a):'', L=['addSail','listaVelas'].map(i=>document.getElementById(i)).filter(x=>x&&x.value).map(x=>['#'+x.id,x.value]);
  if(foco&&a.tagName==='INPUT'&&a.type!=='checkbox'&&(a.dataset.line||a.dataset.tm)) L.push([foco,a.value]);
  let pos=null; try{ if(foco&&a.selectionStart!=null) pos=[a.selectionStart,a.selectionEnd]; }catch(e){}
  return ()=>{ if(V.editor!==ed) return; L.forEach(([q,v])=>{ const x=document.querySelector(q); if(x&&x.value!==v) x.value=v; });
    if(foco){ const x=document.querySelector(foco), b=document.activeElement; if(x&&(!b||b===document.body)){ x.focus({preventScroll:true}); if(pos) try{ x.setSelectionRange(...pos); }catch(e){} } } }; }
function render(){
  const volta=guardaFolha(), r=V.route; document.body.classList.toggle('tv',r==='tv');
  if(r==='tv'){ if(!document.getElementById('tvcss')){ const c=document.createElement('style'); c.id='tvcss'; c.textContent=TV_CSS; document.head.append(c); } $('#root').innerHTML=viewTV(); return; } const v=r==='ranking'?viewRanking():r==='etapas'?viewEtapas():r==='historico'?viewHistorico():r==='documentos'?viewDocumentos():r==='clubes'?viewClubes():viewInicio();
  $('#root').innerHTML=header()+loginBox()+'<main>'+v+'</main>'+`<footer class="band"><div class="wrap">Associação Regional de Vela do Sul · Campeonato do Algarve ${esc(S.season)}. ${S.updated?'Atualizado: '+esc(new Date(S.updated).toLocaleString('pt-PT')):''}${gasFootLink()}${window.APPM?APPM.rodape():''}</div></footer>`;
  if(V.msg){ let sl=V.near?document.querySelector('.nearmsg[data-near="'+V.near+'"]'):null, ref=null;
    if(!sl&&V.anc){ const b=document.querySelectorAll('[data-act="'+V.anc.a+'"]')[V.anc.i]; if(b&&b.closest('main')){ ref=b.closest('.row')||b; } }
    if(sl||ref){ document.querySelectorAll('main .msg,main .nearmsg2').forEach(m=>{ if((!sl||!sl.contains(m))&&m.textContent===V.msg[1]) m.remove(); });
      const h='<div class="msg '+V.msg[0]+'" role="status">'+esc(V.msg[1])+'</div>';
      if(sl) sl.innerHTML=h; else { const d=document.createElement('div'); d.className='nearmsg2'; d.innerHTML=h; ref.after(d); } } }
  volta();
  const cz=document.getElementById('coast'); if(cz){ coastRO.disconnect(); coastRO.observe(cz); drawCoast(); }
  try{ sessionStorage.setItem(SK('ca_pos'),JSON.stringify({stage:V.stage,cls:V.cls,cat:V.cat,etab:V.etab,etabStage:V.etabStage,sec:V.sec,rk:V.rk,hseason:V.hseason,hcls:V.hcls})); }catch(e){}
}
function route(){ V.minha=!!V.minhaPend; V.minhaPend=false; const h=(location.hash||'#inicio').slice(1); if(h==='tv'||h.startsWith('tv-')){ V.route='tv'; V.tvStage=h.slice(3); TV.i=0; render(); return; }
  const md=h.match(/^decisao-(.+)-(p[0-9a-z]+)$/); V.decId=null; if(md&&S.stages.some(s=>s.id===md[1])){ V.route='etapas'; V.stage=V.etabStage=md[1]; V.etab='quadro'; V.decId=md[2]; render(); window.scrollTo(0,0); return; }
  const m=h.match(/^(quadro|pedidos|resultados|sinais)-(.+)$/);
  if(m&&S.stages.some(s=>s.id===m[2])){ V.route='etapas'; V.stage=m[2]; V.etab={quadro:'quadro',pedidos:'pedidos',resultados:'class',sinais:'class'}[m[1]]; V.etabStage=m[2]; render(); window.scrollTo(0,0); return; }
  V.route=['inicio','ranking','etapas','historico','documentos','clubes'].includes(h)?h:'inicio'; render(); window.scrollTo(0,0); }
window.addEventListener('hashchange', route);
if(MOD==='cru'&&window.CRUZEIROS) CRU=window.CRUZEIROS({S,esc,fmt,stage,stageYear,etapas,racesOf,entriesWithResult,scoreSeries});
let POS=null, CA_POS=null; try{ CA_POS=sessionStorage.getItem(SK('ca_pos')); }catch(e){}
route();
/* Atualizar a página (F5) mantém a etapa, o separador e a classe em que estava (só neste separador do navegador) */
try{ const p=JSON.parse(CA_POS||'null'), h=(location.hash||'').slice(1);
  if(p&&!sessionStorage.getItem(SK('ca_view'))){ const espec=/^(quadro|pedidos|resultados|sinais|decisao)-/.test(h);
    if(!espec&&p.stage&&S.stages.some(s=>s.id===p.stage)){ V.stage=p.stage; if(p.etab&&p.etabStage===p.stage){ V.etab=p.etab; V.etabStage=p.etabStage; } }
    if(p.cls&&S.classes.some(c=>c.id===p.cls)) V.cls=p.cls;
    if(typeof p.cat==='string') V.cat=p.cat;
    if(p.sec) V.sec=p.sec; if(p.stage) V.jIni=true; POS=p; if(p.rk) V.rk=p.rk; if(p.hseason!=null) V.hseason=p.hseason; if(p.hcls) V.hcls=p.hcls;
    render(); } }catch(e){}
try{ const sv=JSON.parse(sessionStorage.getItem(SK('ca_view'))||'null'); if(sv){ sessionStorage.removeItem(SK('ca_view')); Object.assign(V,{sec:sv.sec,cls:sv.cls,stage:sv.stage}); V.backTo=sv.route; } }catch(e){}
/* Arranque com a cópia guardada no navegador (index.html): quando chegam os dados do servidor, troca-os e volta a desenhar.
   Se a pessoa estiver a escrever numa caixa, espera que saia dela para não perder o que escreveu. */
if(window.DADOS_FRESCOS){ window.DADOS_FRESCOS.then(t=>{ const aplicar=()=>{ const a=document.activeElement; if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)){ setTimeout(aplicar,1000); return; }
    if(SAVN){ recarregarEstado().then(()=>render()); return; }
    try{ trocarEstado(t); render(); }catch(e){} };
  aplicar(); }).catch(()=>{}); }
/* App instalada (app-movel.js): voltar a desenhar quando o botão «Instalar» muda; ao voltar à app, sem sessão, ir buscar os dados. Nunca com a pessoa a escrever. */
const appLivre=()=>{ const a=document.activeElement; return !(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)); };
window.APP_LIGA={ desenha:()=>{ if(V.route==='inicio'&&appLivre()) render(); },
  volta:()=>{ const pode=()=>!CAP.code&&!V.pedForm&&['inicio','etapas','ranking','documentos'].includes(V.route)&&!(V.route==='etapas'&&V.etab==='pedidos')&&appLivre();
    if(pode()) recarregarEstado().then(()=>{ if(pode()) render(); }); } };
if(window.GAS){ CAP.gas=true;
  CAP.downloads={save:async({filename,data})=>{ const u=URL.createObjectURL(data); const a=document.createElement('a'); a.href=u; a.download=filename; a.target='_blank'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(u); a.remove(); },60000); }};
  // Chegadas à mão: «Enter» na caixa da vela faz o mesmo que «+ Acrescentar chegada».
  document.addEventListener('keydown',ev=>{ if(ev.key==='Enter'&&ev.target&&ev.target.id==='addSail'){ ev.preventDefault(); document.querySelector('[data-act="addline"]')?.click(); } });
  document.addEventListener('keydown',ev=>{ if(ev.key==='Enter'&&ev.target&&(ev.target.id==='gasPass'||ev.target.id==='gasUser')){ ev.preventDefault(); const u=($('#gasUser')||{}).value||'', pw=($('#gasPass')||{}).value||''; if(u.trim()&&pw) gasEntrar(u.trim(),pw); } });
  try{ const r0=sesLer(); if(r0&&r0.token&&!(r0.modal&&r0.modal!==MOD)){ gasSessao(r0); if(POS){ if(POS.sec) V.sec=POS.sec; if(POS.stage&&S.stages.some(s=>s.id===POS.stage)&&!/^(quadro|pedidos|resultados|sinais|decisao)-/.test((location.hash||'').slice(1))){ V.stage=POS.stage; V.jIni=true; } } } }catch(e){}
  render();
}
(async()=>{ try{ if(!window.claude?.use) return; const d=await claude.use('downloads');
  if(d){ CAP.downloads=d; if(['ranking','etapas','historico'].includes(V.route)||(V.route==='clubes'&&V.sec==='admin')) render(); } }catch(e){} })();
(async()=>{
  try{
    if(!window.claude?.use) return;
    const user=await claude.use('user'); if(!user) return;
    CAP.user=user;
    const canEdit=await user.canEdit().catch(()=>false); if(!canEdit) return;
    CAP.me=await user.id().catch(()=>null);
    const owner=await user.isOwner().catch(()=>false); const u0=S.users?.[CAP.me];
    CAP.artifact=await claude.use('artifact'); CAP.assets=await claude.use('assets'); CAP.sample=await claude.use('sample');
    if(owner||u0?.admin){ try{ CAP.mcp=await claude.use('mcp'); }catch(e){ CAP.mcp=null; } }
    if(CAP.sample){ const lim=await CAP.sample.limits().catch(()=>null); if(!lim?.images) CAP.sample=null; }
    const u=S.users?.[CAP.me];
    if(owner||u?.admin){ V.role='admin'; V.club='ARVS'; }
    else if(u){ V.role='club'; V.club=u.club; }
    else V.role=S.pending?.[CAP.me]?'pending':'editor';
    if(V.role==='admin'){ const ids=[...Object.keys(S.pending||{}),...Object.keys(S.users||{})];
      if(ids.length){ const ps=await user.profiles(ids).catch(()=>({})); ids.forEach(id=>CAP.names[id]=ps?.[id]?.name||''); } }
    if(V.backTo==='clubes'||readDraft()?.race) V.route='clubes';
    render();
  }catch(e){ console.log('capabilities', e); }
})();

/* Fotografias anexas ao pedido (público): reduzidas a 1600 px antes de enviar; até 3 */
/* (dentro do bloco: fora dele não se vê JURI nem fotoB64, e as fotografias perdiam-se) */
document.addEventListener('change', async ev=>{ const t=ev.target; if(!t.dataset||!t.dataset.pfanexo) return;
  JURI.anexos=JURI.anexos||[]; const L=[...(t.files||[])], livres=Math.max(0,3-JURI.anexos.length-(JURI.diag?1:0)), fs=L.slice(0,livres), mau=[]; if(!L.length) return;
  JURI.aerr=''; JURI.abusy=true; render();
  for(const x of fs){ try{ const r=await fotoB64(x); JURI.anexos.push({b64:r.b64,mime:r.mime,name:(x.name||'foto').replace(/\.[^.]+$/,'')+'.jpg'}); }catch(e){ mau.push(x.name||'fotografia'); } }
  JURI.abusy=false; JURI.aerr=[mau.length?`Não foi possível ler: ${mau.join(', ')}. Use uma fotografia em JPG ou PNG.`:'', L.length>livres?(JURI.diag?'Só podem seguir 2 fotografias além do diagrama':'Só podem seguir 3 fotografias')+': as restantes não foram juntas.':''].filter(Boolean).join(' '); render(); });
}

/* «Olhinho» nos campos de palavra-passe (início de sessão, registo, conta): carregar mostra ou esconde. */
(function(){ let t=0;
  function olhos(){ t=0; document.querySelectorAll('input[type=password]:not([data-olho])').forEach(i=>{ i.dataset.olho='1'; if(!i.parentNode) return;
    const w=document.createElement('span'); w.className='olho-w'; i.parentNode.insertBefore(w,i); w.appendChild(i);
    const b=document.createElement('button'); b.type='button'; b.className='olho'; b.setAttribute('aria-label','Mostrar palavra-passe'); b.title='Mostrar palavra-passe'; b.setAttribute('aria-pressed','false'); const AB='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg>', FE='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9c2.5 4.5 6 6.5 10 6.5S19.5 13.5 22 9"/><path d="M12 15.5V19M6 14l-2 3M18 14l2 3"/></svg>'; b.innerHTML=FE;
    b.addEventListener('click',e=>{ e.preventDefault(); e.stopPropagation(); const ver=i.type==='password'; i.type=ver?'text':'password'; b.setAttribute('aria-pressed',String(ver)); b.setAttribute('aria-label',ver?'Esconder palavra-passe':'Mostrar palavra-passe'); b.title=b.getAttribute('aria-label'); b.classList.toggle('on',ver); b.innerHTML=ver?AB:FE; });
    w.appendChild(b); }); }
  new MutationObserver(()=>{ if(!t) t=setTimeout(olhos,0); }).observe(document.body,{childList:true,subtree:true}); olhos();
})();
