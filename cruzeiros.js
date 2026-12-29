/* Só da página dos cruzeiros: classe ORC e subgrupos (regulamento 7.1.3 e 7.1.4).
   O app.js (comum) chama estas funções quando existem. Barco (em S.entries['cru-orc']):
   {id, name (nome do barco), sail (facultativo), marca, modelo, skipper (timoneiro), club, anoC (ano de construção), cdl, sb (cumpre ORC Sportboat), open (sem certificado válido: «ORC Open»)} */
window.CRUZEIROS = function (A) {
  const { S, esc, fmt } = A, CLS = 'cru-orc', MIN = 4;
  const NOMES = { '': 'Geral ORC', sb: 'Sportboat', cla: 'Clássicos', cdlb: 'CDL < 9,00', cdla: 'CDL ≥ 9,00', cert: 'ORC só com certificado', open: 'ORC Open' };
  const SUB = ['sb', 'cla', 'cdlb', 'cdla']; /* subgrupos do regulamento: só se formam com 4 ou mais barcos na prova */
  const grupo = g => (g && NOMES[g] ? g : '');
  const barcos = () => S.entries[CLS] || [];
  const barco = id => barcos().find(e => e.id === id) || { name: '?', sail: '', club: '' };
  const cdlDe = e => { const v = parseFloat(String(e.cdl == null ? '' : e.cdl).replace(',', '.')); return v > 0 ? v : null; };
  const classico = (e, ano) => !!ano && +e.anoC > 1800 && ano - +e.anoC >= 30;

  /* Distribuição dos barcos de uma prova (ids) pelos subgrupos. Sportboat ou Clássico fica só nesse grupo se houver 4;
     senão conta no CDL. Quem cumpre os dois vai primeiro para Sportboat. Devolve {sb:[],cla:[],cdlb:[],cdla:[],de:{id:grupo}}. */
  function distribui(ids, ano) {
    const G = { sb: [], cla: [], cdlb: [], cdla: [], de: {} };
    let resto = ids.slice();
    const tira = (k, f) => { const L = resto.filter(id => f(barco(id))); if (L.length < MIN) return; G[k] = L; resto = resto.filter(id => !L.includes(id)); };
    tira('sb', e => !!e.sb);
    tira('cla', e => classico(e, ano));
    tira('cdlb', e => cdlDe(e) != null && cdlDe(e) < 9);
    tira('cdla', e => cdlDe(e) != null && cdlDe(e) >= 9);
    SUB.forEach(k => G[k].forEach(id => G.de[id] = k));
    return G;
  }
  const membros = (ids, g, ano) => !g ? ids : g === 'cert' ? ids.filter(id => !barco(id).open) : g === 'open' ? ids.filter(id => barco(id).open) : distribui(ids, ano)[g];

  /* Os lugares contam só entre os barcos incluídos: tira os outros das regatas sem estragar os empates. */
  function soEstes(races, ids) {
    const set = new Set(ids);
    return races.map(r => {
      let bloco = 0, ultimo = null;
      const results = [];
      (r.results || []).forEach(x => {
        const chegou = !x.code || x.code === 'SCP' || x.code === 'ZFP';
        if (!x.tie) bloco++; /* também com quem não conta: desclassificado o 1.º de dois empatados, o 2.º não empata com o anterior */
        if (!set.has(x.e)) return;
        if (!chegou) return results.push(x);
        results.push(Object.assign({}, x, { tie: ultimo === bloco })); ultimo = bloco;
      });
      return Object.assign({}, r, { results });
    });
  }

  /* Barcos de uma prova: com pelo menos um resultado que não seja DNC, ou marcados presentes (como na vela ligeira). */
  function daProva(stId) {
    const races = A.racesOf(CLS, stId); if (!races.length) return null;
    const ids = A.entriesWithResult(races), pres = S.present[stId] || {};
    barcos().forEach(e => { if (pres[e.id]) ids.add(e.id); });
    const st = A.stage(stId);
    return { races, ids: barcos().map(e => e.id).filter(id => ids.has(id)), ano: A.stageYear(st) };
  }
  function pontua(P, ids) {
    const races = soEstes(P.races, ids);
    return { races, ...A.scoreSeries(ids, races, S.rules.etapa, true) };
  }

  /* Classificação de uma prova, geral ou de um grupo. null = sem resultados ou grupo não formado. */
  function etapa(stId, g) {
    g = grupo(g);
    const P = daProva(stId); if (!P) return null;
    const L = membros(P.ids, g, P.ano); if (!L.length) return null;
    return Object.assign(pontua(P, L), { grupo: g, de: distribui(P.ids, P.ano).de });
  }

  /* Ranking do Campeonato: um resultado por prova. Os ORC Open contam para formar os grupos, mas não pontuam:
     cada prova é recalculada sem eles. DNC = barcos (com certificado) deste ranking com pelo menos uma prova + 1. */
  function ranking(g) {
    g = grupo(g); if (g === 'open') return null; if (g === 'cert') g = '';
    const races = [];
    A.etapas().forEach(st => {
      const P = daProva(st.id); if (!P) return;
      const L = membros(P.ids, g, P.ano).filter(id => !barco(id).open); if (!L.length) return;
      const T = pontua(P, L), com = A.entriesWithResult(T.races); let ant = null;
      const results = T.rows.filter(x => com.has(x.id)).map(x => { const tie = ant === x.rank; ant = x.rank; return { e: x.id, tie }; });
      if (results.length) races.push({ stage: st.id, cls: CLS, n: 1, prova: true, status: P.races.every(r => r.status === 'confirmada') ? 'confirmada' : 'provisoria', results });
    });
    if (!races.length) return null;
    return Object.assign({ races }, A.scoreSeries([...A.entriesWithResult(races)], races, S.rules.ranking), { grupo: g });
  }

  function chips(cur, noRanking) {
    let c = grupo(cur); if (noRanking && (c === 'cert' || c === 'open')) c = '';
    const L = ['', ...SUB, ...(noRanking ? [] : ['cert', 'open'])];
    return `<div class="tabs" role="group" aria-label="Grupo">${L.map(k => `<button class="chip" data-cat="${k}" aria-pressed="${k === c}">${NOMES[k]}</button>`).join('')}</div>`;
  }

  function tabela(T, labelFn) {
    const mostraGrupo = !!T.de && !SUB.includes(T.grupo);
    const heads = T.races.map(r => `<th class="n" title="${esc((A.stage(r.stage) || {}).name)}${r.prova ? '' : ' · regata ' + r.n}${r.status !== 'confirmada' ? ' · provisória' : ''}">${esc(labelFn(r))}${r.status !== 'confirmada' ? '*' : ''}</th>`).join('');
    return `<div class="scroll"><table><thead><tr><th class="n">Pos.</th><th class="stick">Embarcação</th><th>Vela</th><th>Clube</th><th>Classe</th>${mostraGrupo ? '<th>Grupo</th>' : ''}${heads}<th class="n">Total</th><th class="n">Líq.</th></tr></thead><tbody>
   ${T.rows.map(r => { const e = barco(r.id); return `<tr class="${r.rank <= 3 ? 'top3' : ''}"><td class="n pos">${r.rank}</td><td class="stick big">${esc(e.name)}</td><td>${esc(e.sail)}</td><td>${esc(e.club)}</td><td>${e.open ? 'ORC Open' : 'ORC'}</td>${mostraGrupo ? `<td>${T.de[r.id] ? NOMES[T.de[r.id]] : '—'}</td>` : ''}
     ${r.pts.map((p, k) => `<td class="r ${r.disc[k] ? 'd' : ''}">${r.disc[k] ? '(' + fmt(p) + ')' : fmt(p)}${r.codes[k] ? `<span class="c">${esc(r.codes[k])}</span>` : ''}</td>`).join('')}<td class="n">${fmt(r.total)}</td><td class="n big">${fmt(r.nett)}</td></tr>`; }).join('')}
   </tbody></table></div>`;
  }

  /* Texto quando não há classificação para mostrar numa prova que já tem resultados (grupo não formado ou vazio). */
  function semGrupo(stId, g) {
    g = grupo(g); const P = daProva(stId); if (!P || !g) return '';
    if (!SUB.includes(g)) return `Nesta prova não há barcos em «${NOMES[g]}».`;
    return `Nesta prova o grupo «${NOMES[g]}» não se forma (menos de ${MIN} barcos). Os barcos estão na Geral ORC${g === 'sb' || g === 'cla' ? ' e no grupo do seu CDL, se este se formar' : ''}.`;
  }

  const emPreparacao = '<div class="empty">A inscrição de barcos está em preparação.</div>';
  const rat = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return x > 0 ? String(x).replace('.', ',') : '—'; };
  /* Barcos inscritos numa etapa (S.present) ou, sem etapa, todos os da base. */
  /* Antes de haver resultados: barcos inscritos que cumprem o critério do grupo (o mínimo de 4 só decide se o grupo se forma). */
  const criterio = (e, g, ano) => !g ? true : g === 'cert' ? !e.open : g === 'open' ? !!e.open : g === 'sb' ? !!e.sb : g === 'cla' ? classico(e, ano) : g === 'cdlb' ? (cdlDe(e) != null && cdlDe(e) < 9) : g === 'cdla' ? (cdlDe(e) != null && cdlDe(e) >= 9) : true;
  function lista(stId, g) {
    g = grupo(g); let L = barcos(), nota = '';
    const ano = stId ? A.stageYear(A.stage(stId)) : null;
    if (stId) { const p = S.present[stId] || {}; L = L.filter(e => p[e.id]); }
    const total = L.length; L = L.filter(e => criterio(e, g, ano));
    if (g && total && !L.length) return '<div class="empty">Ainda não há barcos inscritos em «' + NOMES[g] + '».</div>';
    if (SUB.includes(g) && L.length < MIN) nota = `<p class="note">Neste momento há ${L.length} barco(s) inscrito(s) em «${esc(NOMES[g])}». O grupo só se forma com ${MIN} ou mais barcos na prova; senão os barcos ficam só na Geral ORC${g === 'sb' || g === 'cla' ? ' e no grupo do seu CDL, se este se formar' : ''}.</p>`;
    L = L.slice().sort((a, b) => String(a.club).localeCompare(String(b.club)) || String(a.name).localeCompare(String(b.name), 'pt'));
    if (!L.length) return '<div class="empty">Ainda não há barcos inscritos' + (stId ? ' nesta etapa' : '') + '.</div>';
    return nota + `<div class="scroll"><table><thead><tr><th class="n">#</th><th class="stick">Embarcação</th><th>Vela</th><th>Marca</th><th>Modelo</th><th>Timoneiro</th><th>Clube</th><th>Classe</th><th class="n">CDL</th><th class="n">ToT</th><th class="n">ToD</th></tr></thead><tbody>${L.map((e, i) => `<tr><td class="n">${i + 1}</td><td class="stick big">${esc(e.name)}</td><td>${esc(e.sail)}</td><td>${esc(e.marca || '')}</td><td>${esc(e.modelo || '')}</td><td>${esc(e.skipper || '')}</td><td>${esc(e.club)}</td><td>${e.open ? 'ORC Open' : 'ORC'}</td><td class="n">${rat(e.cdl)}</td><td class="n">${rat(e.tot)}</td><td class="n">${rat(e.tod)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  return { CLS, grupo, nome: g => NOMES[grupo(g)], chips, etapa, ranking, tabela, semGrupo, lista, emPreparacao, distribui };
};
