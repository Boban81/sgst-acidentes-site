"use strict";
/* =====================================================================
   SGST Acidentes · camada desktop (v2.0)
   ---------------------------------------------------------------------
   Este arquivo NÃO guarda dados, NÃO calcula custos e NÃO sincroniza.
   Ele só monta a interface de computador por cima do núcleo do app
   (js/sgst-core.js, idêntico ao app original) e chama as funções dele:
   go, setTab, render, upsert, sendOccPDF, exportBackup, Cloud…
   Banco (IndexedDB "sgts-acidentes"), campos, cálculos e Firebase
   continuam exatamente como no original.
   ===================================================================== */
(function(){
  const DK_VERSION = '2.0.0';
  const LOGO = 'assets/logo-sgst-acidentes.svg';
  const MQ = window.matchMedia('(min-width:1024px)');
  const isDesk = () => MQ.matches;
  const root = document.documentElement;
  const qs = (s, el=document) => el.querySelector(s);
  const qsa = (s, el=document) => [...el.querySelectorAll(s)];
  const LS = {
    get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : v; }catch(e){ return d; } },
    set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  };
  const typing = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  const absDays = o => Number(o.accidentDetails?.absenceDays) || 0;   // mesma regra do dashboard original
  const typeName = t => t==='ACIDENTE' ? 'Acidente' : t==='INCIDENTE' ? 'Incidente' : 'Ocorrência';
  const SEARCH_SVG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const typeBadge = t => `<span class="dk-type ${t==='ACIDENTE' ? 't-acc' : t==='INCIDENTE' ? 't-inc' : ''}">${typeName(t)}</span>`;

  /* ---------- menu lateral (só módulos que existem no app) ---------- */
  const NAV = [
    {g:'Visão geral', items:[
      {k:'home',    l:'Início',                ic:'home'},
      {k:'dash',    l:'Dashboard',             ic:'chart', sc:'2'},
    ]},
    {g:'Gestão de ocorrências', items:[
      {k:'occs',    l:'Ocorrências',           ic:'alert', sc:'3', count:true},
      {k:'new',     l:'Registrar ocorrência',  ic:'plus',  sc:'N'},
      {k:'costSet', l:'Custos dos acidentes',  ic:'dollar', sc:'4'},
    ]},
    {g:'Cadastros e dados', items:[
      {k:'places',  l:'Unidades e setores',    ic:'pin', sc:'5'},
      {k:'csvImp',  l:'Importar planilha',     ic:'clipboard'},
    ]},
    {g:'Sistema', items:[
      {k:'cloud',   l:'Sincronização',         ic:'refresh'},
      {k:'more',    l:'Configurações e backup', ic:'grid', sc:'6'},
    ]},
  ];
  const NAV_FLAT = NAV.flatMap(g => g.items.map(x => ({...x, g:g.g})));
  NAV_FLAT[0].sc = '1';
  const navOf = r => ({home:'home', dash:'dash', occs:'occs', occ:'occs', occForm: r.id ? 'occs' : 'new', costSet:'costSet', costOcc:'costSet', places:'places', csvImp:'csvImp', cloud:'cloud', more:'more'})[r.v] || 'home';

  function navTo(k){
    closePops();
    if(!S){ toast('Escolha uma das opções da tela de boas-vindas para começar.'); return; }
    if(k === 'new'){ if(cur().v === 'occForm' && !cur().id) return; go('occForm', {}); return; }
    if(k === 'csvImp') CSVIMP = null;
    setTab(k);
  }

  function buildSidebar(){
    const nav = qs('#dkNav');
    nav.innerHTML = NAV.map(g => `<div class="dk-grp"><p class="dk-grp-t">${esc(g.g)}</p>${g.items.map(x =>
      `<button type="button" class="dk-item" data-dk="${x.k}" title="${esc(x.l)}${x.sc ? ' (tecla ' + x.sc + ')' : ''}">${icon(x.ic)}<span class="dk-lbl">${esc(x.l)}</span>${x.count ? '<span class="dk-count" data-dkcount hidden></span>' : ''}</button>`).join('')}</div>`).join('');
    nav.addEventListener('click', e => { const b = e.target.closest('[data-dk]'); if(b) navTo(b.dataset.dk); });
    qs('#dkPresent').innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg><span class="dk-lbl">Modo apresentação</span>`;
    qs('#dkPresent').onclick = () => { if(!S) return; closePops(); openPres({}); };
    qs('#dkCollapse').onclick = toggleSide;
    qs('#dkUser').onclick = () => navTo('more');
    if(LS.get('sgstac-side', '') === 'min') root.classList.add('dk-min');
    syncCollapseLabel();
  }
  function toggleSide(){
    root.classList.toggle('dk-min');
    LS.set('sgstac-side', root.classList.contains('dk-min') ? 'min' : '');
    syncCollapseLabel();
  }
  function syncCollapseLabel(){
    const b = qs('#dkCollapse'), min = root.classList.contains('dk-min');
    const l = min ? 'Expandir menu' : 'Recolher menu';
    b.setAttribute('aria-label', l); b.title = l + ' (tecla [)'; b.setAttribute('aria-expanded', String(!min));
  }

  /* ---------- quem está usando ---------- */
  function who(){
    const name = trim(P.name), email = (Cloud.user && Cloud.user.email) || '';
    const label = name || (email ? email.split('@')[0] : 'Usuário');
    const ini = label.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(s => s[0].toUpperCase()).join('') || 'U';
    const sub = email || (P.firebaseConfig ? 'Não conectado à nuvem' : 'Dados só neste computador');
    return {label, ini, sub, email};
  }

  /* ---------- notificações: só pendências reais ---------- */
  function notifItems(){
    const out = [];
    if(!S) return out;
    const {crit, warn} = sitItems();
    crit.forEach(x => out.push({k:'crit', t:x.t, go:() => { stack = [{v:x.v, ...x.p}]; render(true); }}));
    warn.forEach(x => out.push({k:'warn', t:x.t, go:() => { stack = [{v:x.v, ...x.p}]; render(true); }}));
    Object.entries(DRAFTS || {}).forEach(([k, d]) => {
      const o = d.o || {}, w = trim(o.personInvolved);
      out.push({k:'info', t:(k === 'new' ? 'Registro não terminado' : `Edição não salva · Nº ${occNum(byId('occurrences', k)) || ''}`) + (w ? ' · ' + w : ''), sub:'Rascunho de ' + fmtDateTime(d.savedAt),
        go:() => { stack = [{v:'occs'}]; go('occForm', k === 'new' ? {} : {id:k}); }});
    });
    if(P.firebaseConfig){
      if(Cloud.status === 'erro') out.push({k:'crit', t:'Problema na sincronização', sub:Cloud.msg || '', go:() => navTo('cloud')});
      else if(Cloud.ready && !Cloud.user) out.push({k:'warn', t:'Entre na conta para sincronizar', go:() => navTo('cloud')});
      const pend = Object.keys(SY.dirty || {}).length;
      if(pend && Cloud.status !== 'erro') out.push({k:'info', t:`${pend} alteraç${pend === 1 ? 'ão aguardando' : 'ões aguardando'} envio`, sub: Cloud.status === 'offline' ? 'Sem internet: envio automático quando a conexão voltar' : 'Envio automático em andamento', go:() => navTo('cloud')});
    }
    return out;
  }
  function drawNotif(){
    const list = notifItems(), pop = qs('#dkNotif'), badge = qs('#dkBell .dk-badge');
    const n = list.filter(x => x.k !== 'info').length + list.filter(x => x.k === 'info' && !/aguardando envio/.test(x.t)).length;
    badge.hidden = !n; badge.textContent = n > 9 ? '9+' : String(n);
    qs('#dkBell').setAttribute('aria-label', n ? `Notificações: ${n}` : 'Notificações');
    pop.innerHTML = `<div class="dk-pop-h"><b>Notificações</b><span class="muted small">${list.length ? list.length + ' item' + (list.length > 1 ? 's' : '') : ''}</span></div>` +
      (list.length ? `<div class="dk-pop-list">${list.map((x,i) => `<button type="button" class="dk-nitem n-${x.k}" data-ni="${i}"><i aria-hidden="true"></i><span><b>${esc(x.t)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>${icon('chevron','chev')}</button>`).join('')}</div>`
        : `<div class="dk-pop-empty">${icon('check-circle')}<b>Tudo em dia</b><span>Nenhuma pendência nas ocorrências, custos ou sincronização.</span></div>`);
    qsa('[data-ni]', pop).forEach(b => b.onclick = () => { closePops(); list[+b.dataset.ni].go(); });
  }

  /* ---------- pesquisa rápida ---------- */
  let QR = [], QI = -1;
  function searchRun(q){
    const n = normTxt(q), out = [];
    if(!n || !S) return out;
    NAV_FLAT.filter(x => normTxt(x.l).includes(n)).slice(0,3).forEach(x => out.push({kind:'mod', t:x.l, sub:x.g, ic:x.ic, go:() => navTo(x.k)}));
    const occ = [...(S.occurrences||[])].sort((a,b) => ((b.eventDate||'')+(b.eventTime||'')).localeCompare((a.eventDate||'')+(a.eventTime||'')));
    occ.filter(o => normTxt([occNum(o), o.personInvolved, o.description, o.exactLocation, nameOf('workSectors', o.workSectorId), nameOf('units', o.unitId), o.eventType, o.status, fmtDate(o.eventDate)].join(' ')).includes(n))
      .slice(0, 7).forEach(o => out.push({kind:'occ', t:`${occNum(o) ? 'Nº ' + occNum(o) : typeName(o.eventType)} · ${o.personInvolved || 'Sem pessoa informada'}`, sub:`${typeName(o.eventType)} · ${fmtDate(o.eventDate)} · ${nameOf('workSectors', o.workSectorId) || o.exactLocation || 'Sem setor'}`, ic: o.eventType === 'ACIDENTE' ? 'cross' : 'alert', acc: o.eventType === 'ACIDENTE',
        go:() => { stack = [{v:'occs', f:'all'}]; go('occ', {id:o.id}); }}));
    out.push({kind:'all', t:`Ver todas as ocorrências com “${trim(q)}”`, sub:'Abre a lista filtrada', ic:'file', go:() => { stack = [{v:'occs', f:'all', q:trim(q), pg:1}]; render(true); }});
    return out;
  }
  function drawSearch(){
    const inp = qs('#dkQ'), pop = qs('#dkQres');
    QR = searchRun(inp.value); QI = QR.length ? 0 : -1;
    if(!trim(inp.value) || !S){ pop.hidden = true; inp.setAttribute('aria-expanded','false'); return; }
    pop.innerHTML = QR.map((x,i) => `<button type="button" role="option" id="dkqr${i}" class="dk-qitem${x.acc ? ' acc' : ''}" data-qi="${i}" aria-selected="${i===QI}">${icon(x.ic)}<span><b>${esc(x.t)}</b><small>${esc(x.sub)}</small></span>${x.kind === 'mod' ? '<em>Módulo</em>' : ''}</button>`).join('');
    pop.hidden = false; inp.setAttribute('aria-expanded','true'); inp.setAttribute('aria-activedescendant', QI >= 0 ? 'dkqr' + QI : '');
    qsa('[data-qi]', pop).forEach(b => b.onmousedown = ev => { ev.preventDefault(); pickSearch(+b.dataset.qi); });
  }
  function markSearch(){
    qsa('[data-qi]', qs('#dkQres')).forEach((b,i) => { b.setAttribute('aria-selected', String(i===QI)); if(i===QI) b.scrollIntoView({block:'nearest'}); });
    qs('#dkQ').setAttribute('aria-activedescendant', QI >= 0 ? 'dkqr' + QI : '');
  }
  function pickSearch(i){ const x = QR[i]; if(!x) return; const inp = qs('#dkQ'); inp.value = ''; qs('#dkQres').hidden = true; inp.blur(); x.go(); }
  function bindSearch(){
    const inp = qs('#dkQ');
    inp.addEventListener('input', drawSearch);
    inp.addEventListener('focus', () => { if(trim(inp.value)) drawSearch(); });
    inp.addEventListener('blur', () => setTimeout(() => { qs('#dkQres').hidden = true; inp.setAttribute('aria-expanded','false'); }, 120));
    inp.addEventListener('keydown', ev => {
      if(ev.key === 'ArrowDown'){ ev.preventDefault(); if(QR.length){ QI = (QI + 1) % QR.length; markSearch(); } }
      else if(ev.key === 'ArrowUp'){ ev.preventDefault(); if(QR.length){ QI = (QI - 1 + QR.length) % QR.length; markSearch(); } }
      else if(ev.key === 'Enter'){ ev.preventDefault(); if(QI >= 0) pickSearch(QI); }
      else if(ev.key === 'Escape'){ inp.value = ''; qs('#dkQres').hidden = true; inp.blur(); }
    });
  }

  /* ---------- menus suspensos ---------- */
  function closePops(except){
    [['#dkNotif','#dkBell'], ['#dkProfMenu','#dkProfile']].forEach(([p, b]) => { if(p === except) return; qs(p).hidden = true; qs(b).setAttribute('aria-expanded','false'); });
  }
  function togglePop(p, b, draw){
    const el = qs(p), open = el.hidden;
    closePops(p);
    if(open && draw) draw();
    el.hidden = !open; qs(b).setAttribute('aria-expanded', String(open));
    if(open){ const f = el.querySelector('button'); f && f.focus({preventScroll:true}); }
  }
  function drawProfile(){
    const w = who(), pop = qs('#dkProfMenu');
    pop.innerHTML = `<div class="dk-pop-h dk-me"><span class="dk-av">${esc(w.ini)}</span><span><b>${esc(w.label)}</b><small>${esc(w.sub)}</small></span></div>
      <div class="dk-pop-list">
        <button type="button" data-pm="more">${icon('edit')}<span>Seu nome e configurações</span></button>
        <button type="button" data-pm="cloud">${icon('refresh')}<span>Conta e sincronização</span></button>
        <button type="button" data-pm="backup">${icon('paperclip')}<span>Exportar backup agora</span></button>
        <button type="button" data-pm="theme">${icon('sparkles')}<span>${Theme.get() === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}</span></button>
        <button type="button" data-pm="keys">${icon('grid')}<span>Atalhos de teclado</span><kbd>?</kbd></button>
      </div>
      <p class="dk-pop-foot">SGST Acidentes · núcleo ${esc(VERSION)} · desktop ${DK_VERSION}</p>`;
    qsa('[data-pm]', pop).forEach(b => b.onclick = () => {
      const a = b.dataset.pm; closePops();
      if(a === 'more' || a === 'cloud') navTo(a);
      else if(a === 'backup'){ if(S) exportBackup(); }
      else if(a === 'theme') Theme.toggle();
      else if(a === 'keys') showKeys();
    });
  }

  /* ---------- atalhos ---------- */
  function showKeys(){
    let d = qs('#dkKeys');
    if(!d){
      d = document.createElement('dialog'); d.id = 'dkKeys'; d.className = 'dk-dialog'; d.setAttribute('aria-labelledby','dkKeysT');
      const K = [['Ctrl + K  ou  /','Pesquisa rápida'],['N','Registrar ocorrência'],['1 a 6','Início, Dashboard, Ocorrências, Custos, Unidades e setores, Configurações'],['Ctrl + S','Salvar o formulário aberto'],['[','Recolher ou expandir o menu'],['Esc','Fechar menus e a pesquisa'],['?','Mostrar esta lista'],['← → (no modo apresentação)','Trocar de slide; P liga o automático']];
      d.innerHTML = `<h2 id="dkKeysT" class="dk-h3">Atalhos de teclado</h2><table class="dk-keys">${K.map(([k,l]) => `<tr><td>${k.split('  ou  ').map(x => x.split(' + ').map(y => `<kbd>${esc(y)}</kbd>`).join(' + ')).join(' <span class="muted">ou</span> ')}</td><td>${esc(l)}</td></tr>`).join('')}</table><p class="small muted">As teclas de uma letra só funcionam fora dos campos de texto.</p><form method="dialog" class="actions" style="justify-content:flex-end"><button class="btn primary">Fechar</button></form>`;
      document.body.appendChild(d);
    }
    if(!d.open) d.showModal();
  }
  document.addEventListener('keydown', ev => {
    if(PRES) return;
    const k = ev.key, mod = ev.ctrlKey || ev.metaKey;
    if(mod && (k === 'k' || k === 'K')){ ev.preventDefault(); const q = qs('#dkQ'); if(isDesk() && q){ q.focus(); q.select(); } else navTo('occs'); return; }
    if(mod && (k === 's' || k === 'S')){ const f = qs('#view form#f'); if(f){ ev.preventDefault(); f.requestSubmit ? f.requestSubmit() : qs('[type=submit]', f).click(); } return; }
    if(k === 'Escape'){ closePops(); return; }
    if(mod || ev.altKey || typing(ev.target) || qs('dialog[open]')) return;
    if(k === '/' && isDesk()){ ev.preventDefault(); qs('#dkQ').focus(); return; }
    if(k === '?'){ ev.preventDefault(); showKeys(); return; }
    if(k === '[' && isDesk()){ ev.preventDefault(); toggleSide(); return; }
    if(!S) return;
    const it = NAV_FLAT.find(x => x.sc && x.sc.toLowerCase() === k.toLowerCase());
    if(it){ ev.preventDefault(); navTo(it.k); }
  });
  document.addEventListener('click', ev => {
    if(!ev.target.closest('#dkNotif,#dkBell,#dkProfMenu,#dkProfile')) closePops();
  });

  /* ---------- cabeçalho, menu e dados do usuário: atualiza a cada tela ---------- */
  function refreshChrome(){
    root.classList.toggle('dk-nodata', !S);
    const r = S ? cur() : {v:'welcome'}, k = S ? navOf(r) : '';
    qsa('#dkNav [data-dk]').forEach(b => { const on = b.dataset.dk === k; b.classList.toggle('on', on); if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    const open = S ? (S.occurrences||[]).filter(isOpenOcc).length : 0;
    qsa('[data-dkcount]').forEach(c => { c.hidden = !open; c.textContent = open; c.title = `${open} em aberto`; });
    const it = NAV_FLAT.find(x => x.k === k), crumb = qs('#dkCrumb');
    crumb.innerHTML = it ? `<span>${esc(it.g)}</span>${it.l !== qs('#title').textContent ? `<span>${esc(it.l)}</span>` : ''}` : '';
    const org = qs('#dkOrg');
    if(S){
      const co = trim(S.company?.tradeName || S.company?.name), un = S.units || [];
      org.innerHTML = `${icon('badge')}<span><b>${esc(co || 'Empresa')}</b><small>${esc(un.length === 1 ? un[0].name : un.length ? un.length + ' unidades' : 'Nenhuma unidade cadastrada')}</small></span>`;
      org.title = 'Unidades e setores'; org.hidden = false;
    } else org.hidden = true;
    const w = who();
    qs('#dkUser').innerHTML = `<span class="dk-av">${esc(w.ini)}</span><span class="dk-lbl dk-u"><b>${esc(w.label)}</b><small>${esc(w.sub)}</small></span>`;
    qs('#dkUser').title = `${w.label} · ${w.sub}`;
    qs('#dkProfile').innerHTML = `<span class="dk-av">${esc(w.ini)}</span>`;
    qs('#dkProfile').setAttribute('aria-label', `Perfil: ${w.label}`);
    drawNotif();
    if(!qs('#dkProfMenu').hidden) drawProfile();
  }

  /* =====================================================================
     TELAS NO COMPUTADOR
     ===================================================================== */
  const ENH = {};

  /* ---------- faixa de indicadores (só dados registrados) ---------- */
  function kpiStrip(){
    const occ = S.occurrences || [], y = today().slice(0,4), d = diasSemAcidente();
    const open = occ.filter(isOpenOcc).length;
    const accY = occ.filter(o => o.eventType === 'ACIDENTE' && occDay(o).startsWith(y));
    const incY = occ.filter(o => o.eventType === 'INCIDENTE' && occDay(o).startsWith(y)).length;
    const lost = accY.reduce((s,o) => s + absDays(o), 0);
    return `<div class="kpis dk-kpis">
      ${kpiBox(d === null ? '—' : nf(d), 'Dias sem acidente', d === null ? 'nenhum acidente registrado' : 'desde o último acidente', 'info', 'shield')}
      ${kpiBox(nf(open), 'Ocorrências em aberto', 'análise ou investigação pendente', open ? 'warn' : 'ok', 'clock')}
      ${kpiBox(nf(accY.length), 'Acidentes em ' + y, 'registrados no ano', accY.length ? 'venc' : 'ok', 'cross')}
      ${kpiBox(nf(incY), 'Incidentes em ' + y, 'registrados no ano', incY ? 'warn' : 'ok', 'alert')}
      ${kpiBox(nf(lost), 'Dias de afastamento', 'acidentes de ' + y, lost ? 'venc' : 'ok', 'calendar')}
    </div>`;
  }

  /* ---------- OCORRÊNCIAS: tabela profissional ---------- */
  const COLS = [
    {k:'num',    l:'Nº',               cls:'c-num'},
    {k:'type',   l:'Tipo'},
    {k:'date',   l:'Data e hora'},
    {k:'person', l:'Pessoa envolvida'},
    {k:'sector', l:'Setor'},
    {k:'place',  l:'Local exato',      cls:'c-place'},
    {k:'days',   l:'Dias afast.',      cls:'c-r'},
    {k:'status', l:'Status'},
  ];
  const numKey = o => { const m = occNum(o).match(OCC_NUM_RE); return m ? (+m[2])*1e6 + (+m[1]) : -1; };
  const SORT = {
    num:o => numKey(o), type:o => o.eventType || '', date:o => (o.eventDate||'') + (o.eventTime||''), person:o => normTxt(o.personInvolved),
    sector:o => normTxt(nameOf('workSectors', o.workSectorId)), place:o => normTxt(o.exactLocation), days:o => absDays(o), status:o => o.status || ''
  };
  function occFiltered(r){
    const f = r.f || 'open', n = normTxt(r.q || '');
    let os = [...(S.occurrences||[])];
    if(f === 'open') os = os.filter(isOpenOcc);
    if(f === 'done') os = os.filter(o => !isOpenOcc(o));
    if(f === 'ACIDENTE' || f === 'INCIDENTE') os = os.filter(o => o.eventType === f);
    if(r.ws) os = os.filter(o => o.workSectorId === r.ws);
    if(r.yr) os = os.filter(o => occDay(o).startsWith(r.yr));
    if(n) os = os.filter(o => normTxt([occNum(o), o.personInvolved, o.description, o.exactLocation, o.eventType, o.status, nameOf('workSectors', o.workSectorId), nameOf('units', o.unitId), fmtDate(o.eventDate), o.accidentDetails?.role].join(' ')).includes(n));
    const key = SORT[r.sort || 'date'] || SORT.date, dir = (r.dir || 'desc') === 'asc' ? 1 : -1;
    os.sort((a,b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * dir || SORT.date(b).localeCompare(SORT.date(a)); });
    return os;
  }
  function occRow(o){
    const a = o.accidentDetails || {}, d = absDays(o);
    return `<tr data-occ="${esc(o.id)}" tabindex="0" class="${o.eventType === 'ACIDENTE' ? 'r-acc' : o.eventType === 'INCIDENTE' ? 'r-inc' : ''}" aria-label="${esc(occLabel(o))}, ${esc(o.personInvolved || 'sem pessoa')}, ${esc(fmtDate(o.eventDate))}">
      <td class="c-num"><b>${esc(occNum(o) || '—')}</b></td>
      <td>${typeBadge(o.eventType)}</td>
      <td class="c-nw">${fmtDate(o.eventDate)}${o.eventTime ? `<small>${esc(o.eventTime)}</small>` : ''}</td>
      <td class="c-person"><b>${esc(o.personInvolved || '—')}</b>${a.role ? `<small>${esc(a.role)}</small>` : ''}</td>
      <td>${esc(nameOf('workSectors', o.workSectorId) || '—')}</td>
      <td class="c-place" title="${esc(o.description || '')}">${esc(o.exactLocation || '—')}</td>
      <td class="c-r">${o.eventType === 'ACIDENTE' ? (d ? `<b>${d}</b>` : '0') : '<span class="muted">—</span>'}</td>
      <td>${occStatusChip(o.status)}</td>
      <td class="c-act"><span class="dk-acts">
        <button type="button" class="dk-ib" data-ra="view" title="Abrir ocorrência" aria-label="Abrir">${icon('chevron')}</button>
        <button type="button" class="dk-ib" data-ra="edit" title="Editar / investigar" aria-label="Editar">${icon('edit')}</button>
        <button type="button" class="dk-ib" data-ra="pdf" title="Gerar e enviar PDF" aria-label="PDF">${icon('file')}</button>
      </span></td></tr>`;
  }
  function drawOccTable(r){
    const box = qs('#dkTbl'); if(!box) return;
    const os = occFiltered(r), ps = +(r.ps || LS.get('sgstac-ps', '25')) || 25, pages = Math.max(1, Math.ceil(os.length / ps));
    r.pg = Math.min(Math.max(1, r.pg || 1), pages);
    const from = (r.pg - 1) * ps, slice = os.slice(from, from + ps), sk = r.sort || 'date', dir = r.dir || 'desc';
    const anyFilter = (r.f && r.f !== 'all') || r.q || r.ws || r.yr;
    qs('#dkCount').textContent = `${nf(os.length)} ocorrência${os.length === 1 ? '' : 's'}`;
    if(!os.length){
      box.innerHTML = `<div class="dk-empty">${icon('file')}<b>${(S.occurrences||[]).length ? 'Nenhuma ocorrência com esses filtros' : 'Nenhuma ocorrência registrada ainda'}</b><span>${(S.occurrences||[]).length ? 'Mude a situação, o setor, o ano ou a pesquisa.' : 'Registre o primeiro acidente ou incidente, ou importe a planilha do ano.'}</span>
        <div class="actions">${anyFilter && (S.occurrences||[]).length ? '<button type="button" class="btn" id="dkClear">Limpar filtros</button>' : ''}<button type="button" class="btn primary" data-dknew>${icon('plus')} Registrar ocorrência</button></div></div>`;
    } else {
      box.innerHTML = `<div class="dk-tscroll"><table class="dk-table"><caption class="sr-only">Ocorrências: clique numa linha para abrir. Clique no título de uma coluna para ordenar.</caption>
        <thead><tr>${COLS.map(c => `<th scope="col" class="${c.cls || ''}" aria-sort="${sk === c.k ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${c.k}">${esc(c.l)}<span class="dk-sort" aria-hidden="true">${sk === c.k ? (dir === 'asc' ? '▲' : '▼') : '↕'}</span></button></th>`).join('')}<th scope="col" class="c-act"><span class="sr-only">Ações</span></th></tr></thead>
        <tbody>${slice.map(occRow).join('')}</tbody></table></div>
        <div class="dk-pager"><span class="muted small">Mostrando ${nf(from + 1)}–${nf(from + slice.length)} de ${nf(os.length)}</span>
          <label class="small muted dk-ps">Linhas por página <select id="dkPs">${[25,50,100].map(n => `<option ${n === ps ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <span class="dk-pg"><button type="button" class="dk-ib" data-pg="${r.pg - 1}" ${r.pg <= 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button><span class="small">Página <b>${r.pg}</b> de ${pages}</span><button type="button" class="dk-ib" data-pg="${r.pg + 1}" ${r.pg >= pages ? 'disabled' : ''} aria-label="Próxima página">›</button></span></div>`;
    }
    qsa('[data-sort]', box).forEach(b => b.onclick = () => {
      const k = b.dataset.sort;
      if((r.sort || 'date') === k) r.dir = (r.dir || 'desc') === 'asc' ? 'desc' : 'asc';
      else { r.sort = k; r.dir = ['date','num','days'].includes(k) ? 'desc' : 'asc'; }
      drawOccTable(r); const nb = qs(`[data-sort="${k}"]`, box); nb && nb.focus();
    });
    qsa('[data-pg]', box).forEach(b => b.onclick = () => { r.pg = +b.dataset.pg; drawOccTable(r); qs('#view').scrollTop = 0; });
    const pss = qs('#dkPs', box); if(pss) pss.onchange = () => { r.ps = +pss.value; LS.set('sgstac-ps', pss.value); r.pg = 1; drawOccTable(r); };
    const cl = qs('#dkClear', box); if(cl) cl.onclick = () => { Object.assign(r, {f:'all', q:'', ws:'', yr:'', pg:1}); render(); };
    qsa('[data-dknew]', box).forEach(b => b.onclick = () => go('occForm', {}));
    qsa('tr[data-occ]', box).forEach(tr => {
      const open = () => go('occ', {id:tr.dataset.occ});
      tr.onclick = ev => { if(ev.target.closest('[data-ra]')) return; open(); };
      tr.onkeydown = ev => { if(ev.key === 'Enter' && ev.target === tr){ ev.preventDefault(); open(); } };
    });
    qsa('[data-ra]', box).forEach(b => b.onclick = ev => {
      ev.stopPropagation();
      const id = b.closest('tr').dataset.occ, o = byId('occurrences', id), a = b.dataset.ra;
      if(a === 'view') go('occ', {id});
      else if(a === 'edit') go('occForm', {id});
      else if(a === 'pdf' && o) sendOccPDF(o, b);
    });
  }
  const csvCell = v => { const s = Array.isArray(v) ? v.join(', ') : String(v ?? ''); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function exportOccCSV(r){
    const os = occFiltered(r);
    if(!os.length) return toast('Nada para exportar com esses filtros.');
    const H = ['Nº','Tipo','Status','Data','Hora','Dia da semana','Unidade','Setor','Local exato','Pessoa envolvida','Função','Houve lesão','Partes do corpo','Natureza da lesão','Dias de afastamento','Causa raiz','Descrição'];
    const rows = os.map(o => { const a = o.accidentDetails || {}; return [occNum(o), typeName(o.eventType), o.status, fmtDate(o.eventDate), o.eventTime, a.weekDay || weekDayOf(o.eventDate), nameOf('units', o.unitId), nameOf('workSectors', o.workSectorId), o.exactLocation, o.personInvolved, a.role, o.hadInjury, a.bodyParts || [], a.injuryNature || [], o.eventType === 'ACIDENTE' ? absDays(o) : '', a.rootCause, o.description]; });
    const csv = '﻿' + [H, ...rows].map(l => l.map(csvCell).join(';')).join('\r\n');
    shareFile(`SGST_Acidentes_ocorrencias_${today()}.csv`, csv, 'text/csv;charset=utf-8');
    toast(`${os.length} ocorrência${os.length === 1 ? '' : 's'} exportada${os.length === 1 ? '' : 's'} (planilha .csv)`);
  }
  function occsDesk(r){
    if(!r.f) r.f = 'open';
    const F = [['open','Em aberto'],['all','Todas'],['ACIDENTE','Acidentes'],['INCIDENTE','Incidentes'],['done','Concluídas']];
    const years = [...new Set((S.occurrences||[]).map(o => occDay(o).slice(0,4)).filter(y => /^\d{4}$/.test(y)))].sort().reverse();
    const ws = [...(S.workSectors||[])].sort((a,b) => String(a.name).localeCompare(String(b.name), 'pt-BR'));
    return { title:'Ocorrências', html:`
      ${draftsBannerHTML()}
      ${kpiStrip()}
      <section class="dk-card dk-tablecard" aria-label="Lista de ocorrências">
        <div class="dk-toolbar">
          <div class="filters" role="group" aria-label="Situação">${F.map(([k,l]) => `<button type="button" data-f="${k}" aria-pressed="${r.f === k}">${l}</button>`).join('')}</div>
          <div class="dk-tools">
            <label class="dk-search-in">${SEARCH_SVG}<span class="sr-only">Pesquisar na lista</span><input type="search" id="dkTq" placeholder="Pesquisar Nº, pessoa, local, descrição…" value="${esc(r.q || '')}" autocomplete="off"></label>
            ${ws.length ? `<select id="dkWs" aria-label="Setor"><option value="">Todos os setores</option>${ws.map(w => `<option value="${esc(w.id)}" ${w.id === r.ws ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select>` : ''}
            ${years.length ? `<select id="dkYr" aria-label="Ano"><option value="">Todos os anos</option>${years.map(y => `<option ${y === r.yr ? 'selected' : ''}>${y}</option>`).join('')}</select>` : ''}
          </div>
        </div>
        <div class="dk-tbar2"><span class="dk-tcount" id="dkCount" aria-live="polite"></span><span class="grow"></span>
          <button type="button" class="btn" id="dkExport" title="Baixar a lista filtrada como planilha (.csv, abre no Excel)">${icon('paperclip')} Exportar planilha</button>
          <button type="button" class="btn primary" id="newocc">${icon('plus')} Registrar ocorrência</button></div>
        <div id="dkTbl"></div>
      </section>`,
      after(){
        bindDraftsBanner();
        qsa('[data-f]').forEach(b => b.onclick = () => { r.f = b.dataset.f; r.pg = 1; qsa('[data-f]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); drawOccTable(r); });
        const q = qs('#dkTq'); let t = null;
        q.oninput = () => { clearTimeout(t); t = setTimeout(() => { r.q = q.value; r.pg = 1; drawOccTable(r); }, 120); };
        const w = qs('#dkWs'); if(w) w.onchange = () => { r.ws = w.value; r.pg = 1; drawOccTable(r); };
        const y = qs('#dkYr'); if(y) y.onchange = () => { r.yr = y.value; r.pg = 1; drawOccTable(r); };
        qs('#dkExport').onclick = () => exportOccCSV(r);
        qs('#newocc').onclick = () => go('occForm', {});
        drawOccTable(r);
      }};
  }
  const coreOccs = VIEWS.occs;
  VIEWS.occs = r => isDesk() ? occsDesk(r) : coreOccs(r);

  /* ---------- INÍCIO: painel executivo ---------- */
  ENH.home = () => {
    const w = qs('#view .wrap'); if(qs('.dk-home', w)) return;
    const drafts = qsa(':scope > .draftbar', w), reg = qs('#newocc', w), sit = qs('.sit', w), cz = qs('#czhome', w), dl = qs('#dashgo', w), mods = qs('.mods', w), ver = qsa(':scope > p.small', w).pop();
    const now = new Date(), fn = trim(P.name).split(/\s+/)[0];
    const co = trim(S.company?.tradeName || S.company?.name);
    const recent = [...(S.occurrences||[])].sort((a,b) => ((b.eventDate||'')+(b.eventTime||'')).localeCompare((a.eventDate||'')+(a.eventTime||''))).slice(0, 6);
    const box = document.createElement('div'); box.className = 'dk-home';
    box.innerHTML = `
      <div class="dk-hero"><div class="grow"><p class="dk-eyebrow">${esc(now.toLocaleDateString('pt-BR', {weekday:'long', day:'numeric', month:'long', year:'numeric'}))}</p>
        <h2 class="dk-h">${fn ? 'Olá, ' + esc(fn) : 'Visão geral da segurança'}</h2><p class="muted dk-lead">${esc(co ? co + ' · ' : '')}acidentes, incidentes, investigações e custos</p></div>
        <div class="dk-hero-act"><button type="button" class="btn" id="dkPres2"><svg class="ic" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg> Apresentar</button></div></div>
      ${kpiStrip()}
      <div class="dk-hgrid"><div class="dk-hmain"></div><div class="dk-hside"></div></div>`;
    const main = qs('.dk-hmain', box), side = qs('.dk-hside', box);
    if(drafts.length){ const dw = document.createElement('div'); dw.className = 'dk-drafts'; drafts.forEach(d => dw.appendChild(d)); box.prepend(dw); }
    if(reg){ reg.classList.remove('full'); qs('.dk-hero-act', box).appendChild(reg); }
    if(sit) main.appendChild(sit.parentElement && sit.parentElement !== w ? sit.parentElement : sit);
    const rc = document.createElement('section'); rc.className = 'dk-card';
    rc.innerHTML = `<header class="dk-card-h"><div><h3>Últimas ocorrências</h3><p class="lead">As mais recentes pela data do evento</p></div><button type="button" class="btn" id="dkAll">Ver todas</button></header>
      ${recent.length ? `<div class="dk-tscroll"><table class="dk-table dk-compact"><thead><tr><th>Nº</th><th>Tipo</th><th>Data</th><th>Pessoa envolvida</th><th>Setor</th><th>Status</th></tr></thead><tbody>${recent.map(o => `<tr data-occ="${esc(o.id)}" tabindex="0" class="${o.eventType === 'ACIDENTE' ? 'r-acc' : 'r-inc'}"><td class="c-num"><b>${esc(occNum(o) || '—')}</b></td><td>${typeBadge(o.eventType)}</td><td class="c-nw">${fmtDate(o.eventDate)}</td><td><b>${esc(o.personInvolved || '—')}</b></td><td>${esc(nameOf('workSectors', o.workSectorId) || '—')}</td><td>${occStatusChip(o.status)}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="dk-empty">${icon('file')}<b>Nenhuma ocorrência registrada</b><span>Os registros aparecem aqui assim que forem salvos ou importados.</span></div>`}`;
    main.appendChild(rc);
    if(mods) main.appendChild(mods);
    if(cz) side.appendChild(cz);
    if(dl) side.appendChild(dl);
    w.innerHTML = ''; w.appendChild(box); if(ver) w.appendChild(ver);
    qs('#dkPres2').onclick = () => openPres({});
    qs('#dkAll').onclick = () => { stack = [{v:'occs', f:'all'}]; render(true); };
    qsa('tr[data-occ]', rc).forEach(tr => { const op = () => { stack = [{v:'occs', f:'all'}]; go('occ', {id:tr.dataset.occ}); }; tr.onclick = op; tr.onkeydown = e => { if(e.key === 'Enter') op(); }; });
  };

  /* ---------- DETALHE DA OCORRÊNCIA: conteúdo + painel lateral ---------- */
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  function occHistory(o){
    const num = occNum(o), re = num ? new RegExp('Nº ' + reEsc(num) + '(?!\\d)') : null;
    return (S.history||[]).filter(h => { const n = String(h.notes || ''); return n.includes(o.id) || (re && re.test(n)); }).sort((a,b) => String(b.date).localeCompare(String(a.date)));
  }
  ENH.occ = r => {
    const o = byId('occurrences', r.id), w = qs('#view .wrap');
    if(!o || !w || qs('.dk-detail', w)) return;
    const a = o.accidentDetails || {};
    const actions = qs(':scope > .actions', w), st = qs('#qs', w)?.closest('.field');
    const sent = qsa(':scope > p.small', w).find(p => /Último envio/.test(p.textContent));
    const del = qs('#del', w)?.parentElement;
    const grid = document.createElement('div'); grid.className = 'dk-detail';
    const main = document.createElement('div'); main.className = 'dk-dmain';
    const side = document.createElement('aside'); side.className = 'dk-dside'; side.setAttribute('aria-label', 'Resumo e ações');
    [...w.childNodes].forEach(n => { if(n !== actions && n !== st && n !== sent && n !== del) main.appendChild(n); });
    const hist = occHistory(o);
    const R = [['Nº', occNum(o) || '—'], ['Tipo', null], ['Data e hora', `${fmtDate(o.eventDate)}${o.eventTime ? ' às ' + o.eventTime : ''}${(a.weekDay || weekDayOf(o.eventDate)) ? ' · ' + (a.weekDay || weekDayOf(o.eventDate)) : ''}`],
      ['Unidade', nameOf('units', o.unitId)], ['Setor', nameOf('workSectors', o.workSectorId)], ['Local exato', o.exactLocation], ['Pessoa envolvida', o.personInvolved], ['Função', a.role],
      ['Dias de afastamento', o.eventType === 'ACIDENTE' ? String(absDays(o)) : ''], ['Fotos', (o.media||[]).length ? String(o.media.length) : ''], ['Registrada em', o.createdAt ? fmtDateTime(o.createdAt) : ''], ['Última alteração', o.updatedAt ? fmtDateTime(o.updatedAt) : ''], ['Importada de', o.importedFrom]];
    side.innerHTML = `
      <section class="dk-card dk-sum"><h3 class="dk-h3">Resumo</h3><dl class="dk-dl">${R.filter(([,v]) => v === null || trim(v)).map(([l,v]) => `<dt>${esc(l)}</dt><dd>${v === null ? typeBadge(o.eventType) : esc(v)}</dd>`).join('')}</dl></section>
      <section class="dk-card" id="dkSideAct"><h3 class="dk-h3">Ações</h3></section>
      <section class="dk-card dk-hist"><h3 class="dk-h3">Histórico de alterações</h3>${hist.length ? `<ol class="dk-tl">${hist.slice(0, 12).map(h => `<li><b>${esc(h.event || '')}</b><small>${esc(fmtDateTime(h.date))}${h.responsible ? ' · ' + esc(h.responsible) : ''}</small>${h.notes && !/^Nº /.test(h.notes) ? `<span>${esc(String(h.notes).replace(o.id + ' · ', ''))}</span>` : ''}</li>`).join('')}</ol>${hist.length > 12 ? `<p class="small muted">+ ${hist.length - 12} registro(s) mais antigo(s)</p>` : ''}` : '<p class="small muted" style="margin:0">Nenhuma alteração registrada no histórico para esta ocorrência.</p>'}</section>`;
    const act = qs('#dkSideAct', side);
    if(st) act.appendChild(st);
    if(actions){ actions.classList.add('dk-vact'); act.appendChild(actions); }
    if(sent) act.appendChild(sent);
    if(del){ const dz = document.createElement('section'); dz.className = 'dk-card dk-danger'; dz.innerHTML = '<h3 class="dk-h3">Excluir</h3><p class="small muted" style="margin:0 0 10px">A exclusão pede confirmação e também é enviada para a nuvem.</p>'; del.style.marginTop = '0'; dz.appendChild(del); side.appendChild(dz); }
    grid.append(main, side); w.appendChild(grid);
  };

  /* ---------- FORMULÁRIO DA OCORRÊNCIA: índice lateral, validação e barra fixa ---------- */
  function fieldStats(sec){
    const names = new Map();
    qsa('input,select,textarea', sec).forEach(el => {
      if(!el.name || el.type === 'file' || el.type === 'hidden' || el.dataset.addfor !== undefined) return;
      if(el.closest('.hidden')) return;
      const g = names.get(el.name) || {filled:false};
      if(el.type === 'checkbox' || el.type === 'radio'){ if(el.checked) g.filled = true; }
      else if(trim(el.value)) g.filled = true;
      names.set(el.name, g);
    });
    const tot = names.size, fill = [...names.values()].filter(x => x.filled).length;
    return {tot, fill};
  }
  ENH.occForm = r => {
    const w = qs('#view .wrap'), f = qs('#f', w);
    if(!f || qs('.dk-flayout', w)) return;
    const secs = qsa(':scope > fieldset, :scope > details.sec', f);
    const lay = document.createElement('div'); lay.className = 'dk-flayout';
    const idx = document.createElement('aside'); idx.className = 'dk-findex'; idx.setAttribute('aria-label', 'Seções do formulário');
    const main = document.createElement('div'); main.className = 'dk-fmain';
    [...w.childNodes].forEach(n => main.appendChild(n));
    secs.forEach((s,i) => { s.id = s.id || 'dksec' + i; s.classList.add('dk-sec-f'); });
    const label = s => trim((s.tagName === 'FIELDSET' ? qs('legend', s) : qs('summary', s))?.textContent || '');
    const firstInv = secs.findIndex(s => s.tagName === 'DETAILS');
    idx.innerHTML = `<div class="dk-card"><p class="dk-grp-t">Registro</p>${secs.map((s,i) => (i === firstInv ? '<p class="dk-grp-t" style="margin-top:12px">Investigação</p>' : '') + `<button type="button" class="dk-fi" data-fi="${s.id}"><span class="dk-dot" aria-hidden="true"></span><span class="grow">${esc(label(s))}</span><small data-fc="${s.id}"></small></button>`).join('')}
      <div class="dk-fi-tools"><button type="button" class="btn" id="dkOpenAll">Abrir todas</button><button type="button" class="btn" id="dkCloseAll">Recolher</button></div>
      <p class="small muted dk-fi-note"><span class="dk-req">*</span> obrigatório · <kbd>Ctrl</kbd>+<kbd>S</kbd> salva</p></div>`;
    lay.append(idx, main); w.appendChild(lay);
    const counts = () => secs.forEach(s => { const {tot, fill} = fieldStats(s), c = qs(`[data-fc="${s.id}"]`, idx); if(!c) return; c.textContent = tot ? `${fill}/${tot}` : ''; c.closest('.dk-fi').classList.toggle('done', tot > 0 && fill === tot); c.closest('.dk-fi').classList.toggle('some', fill > 0); });
    counts();
    let ct = null; f.addEventListener('input', () => { clearTimeout(ct); ct = setTimeout(counts, 250); }); f.addEventListener('change', () => { clearTimeout(ct); ct = setTimeout(counts, 250); });
    qsa('[data-fi]', idx).forEach(b => b.onclick = () => {
      const s = document.getElementById(b.dataset.fi); if(!s) return;
      if(s.tagName === 'DETAILS') s.open = true;
      s.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block:'start'});
      const el = qs('input:not([type=hidden]):not([type=checkbox]),select,textarea', s.tagName === 'DETAILS' ? qs('.in', s) : s); el && setTimeout(() => el.focus({preventScroll:true}), 350);
    });
    qs('#dkOpenAll', idx).onclick = () => secs.forEach(s => { if(s.tagName === 'DETAILS') s.open = true; });
    qs('#dkCloseAll', idx).onclick = () => secs.forEach(s => { if(s.tagName === 'DETAILS') s.open = false; });
    if('IntersectionObserver' in window){
      const io = new IntersectionObserver(ents => { ents.forEach(e => { if(e.isIntersecting){ qsa('.dk-fi', idx).forEach(b => b.classList.toggle('on', b.dataset.fi === e.target.id)); } }); }, {root:qs('#view'), rootMargin:'-10% 0px -75% 0px'});
      secs.forEach(s => io.observe(s));
    }
    /* validação em tempo real dos campos obrigatórios */
    qsa('[required]', f).forEach(el => {
      const fd = el.closest('.field'); if(!fd) return; fd.classList.add('dk-reqf');
      const check = () => { const bad = !el.validity.valid;   /* validity não dispara o evento "invalid" (evita repetição) */ fd.classList.toggle('dk-bad', bad); let m = qs('.dk-ferr', fd); if(bad && !m){ m = document.createElement('small'); m.className = 'dk-ferr'; m.setAttribute('role','alert'); fd.appendChild(m); } if(m) m.textContent = bad ? (el.validity.valueMissing ? 'Preencha este campo para salvar.' : el.validationMessage) : ''; if(!bad && m) m.remove(); };
      el.addEventListener('blur', check); el.addEventListener('input', () => { if(fd.classList.contains('dk-bad')) check(); });
      el.addEventListener('invalid', () => { check(); }, false);
    });
    /* barra de ações fixa: Cancelar + Salvar sempre no mesmo lugar */
    const bar = qs('.sticky-save', f);
    if(bar){
      bar.classList.add('dk-savebar');
      const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.id = 'dkCancel'; c.textContent = 'Cancelar';
      const sub = qs('[type=submit]', bar); bar.insertBefore(c, sub); sub.classList.remove('full');
      const dkey = draftKeyOf(r);
      c.onclick = () => {
        if(stack.length > 1) goBack(); else setTab('occs');
        setTimeout(() => { if(DRAFTS[dkey]) toast('Não salvo. O que você preencheu ficou como rascunho neste aparelho.'); }, 350);
      };
    }
  };

  /* ---------- CUSTOS ---------- */
  ENH.costSet = () => {
    const w = qs('#view .wrap'); if(qs('.dk-2col', w)) return;
    const kids = [...w.children], h = kids.find(x => x.tagName === 'H2');
    const g = document.createElement('div'); g.className = 'dk-2col';
    const L = document.createElement('div'), Rr = document.createElement('div'); L.className = 'dk-col-l'; Rr.className = 'dk-col-r';
    kids.forEach(k => { (h && kids.indexOf(k) >= kids.indexOf(h) ? Rr : L).appendChild(k); });
    g.append(L, Rr); w.appendChild(g);
  };
  ENH.costOcc = () => { const f = qs('#view form#f'); if(f) f.classList.add('dk-cost2'); };

  /* ---------- telas de configuração: seções em cartões ---------- */
  function groupSections(){
    const w = qs('#view .wrap'); if(!w || qs('.dk-secgrid', w)) return;
    const grid = document.createElement('div'); grid.className = 'dk-secgrid'; let cur = null; const foot = [];
    [...w.children].forEach(el => {
      if(el.tagName === 'P' && el.style.textAlign === 'center'){ foot.push(el); return; }
      if(el.tagName === 'H2' || !cur){ cur = document.createElement('section'); cur.className = 'dk-secc'; grid.appendChild(cur); }
      cur.appendChild(el);
    });
    w.appendChild(grid); foot.forEach(p => w.appendChild(p));
  }
  ENH.more = groupSections;
  ENH.cloud = groupSections;

  /* ---------- trocar de tela (desktop ⇄ celular) sem perder o que foi digitado ---------- */
  MQ.addEventListener ? MQ.addEventListener('change', onMQ) : MQ.addListener(onMQ);
  function onMQ(){
    root.classList.toggle('dk', isDesk());
    closePops();
    if(!S) return;
    if(['occForm','costSet','costOcc','places','cloud','csvImp'].includes(cur().v)){ if(isDesk()) applyEnh(); return; }
    const y = qs('#view').scrollTop; render(); qs('#view').scrollTop = y;
  }

  function applyEnh(){ if(!S || !isDesk()) return; const r = cur(); qs('#view').dataset.view = r.v; const fn = ENH[r.v]; if(fn) fn(r); }

  /* =====================================================================
     LIGAÇÃO COM O NÚCLEO (sem mudar o comportamento dele)
     ===================================================================== */
  const coreRender = render;
  render = function(scrollTop){
    try{ coreRender(scrollTop); }
    catch(e){
      console.error('[SGST] erro ao montar a tela', e);
      const v = qs('#view');
      v.innerHTML = `<div class="wrap"><div class="dk-empty dk-errbox" role="alert">${icon('x-circle')}<b>Não foi possível abrir esta tela</b><span>${esc(e && e.message || e)}</span><span class="small">Seus dados não foram alterados.</span><div class="actions"><button type="button" class="btn primary" id="dkErrHome">Voltar ao início</button></div></div></div>`;
      qs('#dkErrHome').onclick = () => { stack = [{v:'home'}]; render(true); };
    }
    try{ if(S) qs('#view').dataset.view = cur().v; applyEnh(); }catch(e){ console.error('[SGST desktop]', e); }
    try{ refreshChrome(); }catch(e){ console.error('[SGST desktop]', e); }
  };
  const coreSync = updateSyncChip;
  updateSyncChip = function(){ coreSync(); try{ refreshChrome(); }catch(e){} };
  const coreDrawPres = drawPres;
  drawPres = function(){
    coreDrawPres();
    const im = PRES && PRES.el.querySelector('.cover img');
    if(im){ im.src = LOGO; im.alt = 'SG SST Acidentes'; im.classList.add('dk-cover-logo'); }
  };
  const coreWelcome = VIEWS.welcome;
  VIEWS.welcome = () => {
    const x = coreWelcome();
    x.title = 'SGST Acidentes';
    x.html = x.html.replace(/<div class="owlbadge">[\s\S]*?<\/div>/, `<div class="dk-wbadge"><img src="${LOGO}" alt="SG SST Acidentes" width="88" height="88"></div>`);
    const af = x.after; x.after = () => { af && af(); root.classList.add('dk-nodata'); try{ refreshChrome(); }catch(e){} };
    return x;
  };
  /* tema: mesmo mecanismo e mesma chave do original; só a cor da barra do navegador segue a marca SG SST */
  const coreApply = Theme.apply.bind(Theme);
  Theme.apply = t => { coreApply(t); const m = qs('meta[name=theme-color]'); if(m) m.setAttribute('content', t === 'dark' ? '#050f27' : '#071533'); if(!qs('#dkProfMenu').hidden) drawProfile(); };
  Theme.apply(Theme.get());

  /* identidade SG SST no lugar da coruja nas telas (a coruja continua nos PDFs) */
  const hl = qs('#hdrlogo'); if(hl){ hl.src = LOGO; hl.alt = 'SG SST Acidentes'; }

  /* visualizar fotos em tamanho grande (clique na miniatura); setas trocam a foto, Esc fecha */
  function openPhoto(img){
    const list = [...img.closest('.photos').querySelectorAll('img')];
    let i = list.indexOf(img);
    let d = qs('#dkPhoto');
    if(!d){
      d = document.createElement('dialog'); d.id = 'dkPhoto'; d.className = 'dk-photo'; d.setAttribute('aria-label', 'Foto da ocorrência');
      d.innerHTML = `<figure><img alt=""><figcaption></figcaption></figure><button type="button" class="dk-ph-x" aria-label="Fechar">×</button><button type="button" class="dk-ph-p" aria-label="Foto anterior">‹</button><button type="button" class="dk-ph-n" aria-label="Próxima foto">›</button>`;
      document.body.appendChild(d);
      d.addEventListener('click', e => { if(e.target === d) d.close(); });
      qs('.dk-ph-x', d).onclick = () => d.close();
    }
    const show = () => { const im = list[i]; qs('img', d).src = im.src; qs('img', d).alt = im.alt; qs('figcaption', d).textContent = `${im.alt || 'Foto'} · ${i + 1} de ${list.length}`; qs('.dk-ph-p', d).hidden = qs('.dk-ph-n', d).hidden = list.length < 2; };
    qs('.dk-ph-p', d).onclick = () => { i = (i - 1 + list.length) % list.length; show(); };
    qs('.dk-ph-n', d).onclick = () => { i = (i + 1) % list.length; show(); };
    d.onkeydown = e => { if(e.key === 'ArrowLeft') qs('.dk-ph-p', d).click(); if(e.key === 'ArrowRight') qs('.dk-ph-n', d).click(); };
    show(); if(!d.open) d.showModal();
  }
  document.addEventListener('click', e => { const im = e.target.closest('#view .photos img'); if(im){ e.preventDefault(); openPhoto(im); } });

  /* avisos: um de cada vez (o novo substitui o anterior em vez de empilhar) */
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if(n.classList && n.classList.contains('toast')) qsa('body > .toast').forEach(t => { if(t !== n) t.remove(); }); })))
    .observe(document.body, {childList:true});

  /* apresentação em tela cheia: no computador, o Esc do navegador sai da tela cheia; aí a apresentação também fecha
     (no original era preciso apertar Esc duas vezes) */
  document.addEventListener('fullscreenchange', () => { if(!document.fullscreenElement && PRES && isDesk()) closePres(); });

  /* no computador (mouse), o PDF é baixado direto em vez de abrir a janela "Compartilhar" do Windows;
     no celular e no tablet continua o compartilhamento do original */
  if(navigator.canShare){
    const cs = navigator.canShare.bind(navigator);
    try{ navigator.canShare = d => (isDesk() && matchMedia('(pointer:fine)').matches && d && d.files) ? false : cs(d); }catch(e){}
  }

  /* erros inesperados: avisa sem travar a tela */
  let lastErr = 0;
  window.addEventListener('unhandledrejection', ev => { console.error('[SGST]', ev.reason); if(Date.now() - lastErr > 8000){ lastErr = Date.now(); toast('Algo não saiu como esperado. Se repetir, recarregue a página (seus dados estão guardados).'); } });

  /* início */
  root.classList.toggle('dk', isDesk());
  buildSidebar();
  bindSearch();
  qs('#dkBell').onclick = ev => { ev.stopPropagation(); togglePop('#dkNotif', '#dkBell', drawNotif); };
  qs('#dkProfile').onclick = ev => { ev.stopPropagation(); togglePop('#dkProfMenu', '#dkProfile', drawProfile); };
  qs('#dkOrg').onclick = () => navTo('places');
  refreshChrome();

  /* Se a internet estiver lenta, o núcleo pode desenhar a primeira tela antes deste arquivo terminar de chegar.
     Nesse caso, redesenha a tela atual já com a interface desktop (o rascunho aberto é preservado pelo próprio núcleo). */
  if(S){ const v = qs('#view'), y = v.scrollTop; render(); v.scrollTop = y; }
  else if(qs('#view .welcome')){ const w = VIEWS.welcome(); qs('#title').textContent = w.title; qs('#view').innerHTML = `<div class="wrap">${w.html}</div>`; w.after(); }

  /* site: guarda os arquivos para abrir sem internet (os dados já ficam no IndexedDB) */
  if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('[SGST] service worker', e)));
  }
})();
