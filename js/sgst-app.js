
"use strict";
const VERSION = '1.6.0';
const APP_NAME = 'SGST - Acidentes';
const FIREBASE_VER = '10.12.2';

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nowISO = () => new Date().toISOString();
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
const genId = p => `${p}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,'0')}`;
function addMonths(iso, m){
  if(!/^\d{4}-\d{2}-\d{2}/.test(iso||'')) return '';
  const [y,mo,d] = iso.slice(0,10).split('-').map(Number);
  const first = new Date(Date.UTC(y, mo-1+m, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth()+1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0,10);
}
function daysUntil(iso){
  if(!iso) return null;
  const a = new Date(today()+'T00:00:00Z'), b = new Date(iso.slice(0,10)+'T00:00:00Z');
  return Math.round((b-a)/86400000);
}
const fmtDate = iso => { if(!iso) return '—'; const s = String(iso).slice(0,10).split('-'); return s.length===3 ? `${s[2]}/${s[1]}/${s[0]}` : iso; };
const fmtDateTime = iso => { if(!iso) return '—'; const d = new Date(iso); if(isNaN(d)) return iso; return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}); };
const WEEKDAYS = ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
const weekDayOf = iso => { const d = new Date((iso||'')+'T12:00:00'); return isNaN(d) ? '' : WEEKDAYS[d.getDay()]; };
const trim = s => String(s ?? '').trim();
function toast(msg){ const t = document.createElement('div'); t.className='toast'; t.setAttribute('role','status');
  const m = String(msg), err = /^(Não |Sem |Precisa |Limite )|incorret/i.test(m), ok = !err && !/já |não /i.test(m) && /(salv[oa]s?|registrad[oa]s?|excluíd[oa]|importad[oa]s?|exportad[oa]s?|baixado|gerado|alterad[oa]|trocada|sincronizado|reativado|atualizado|copiado)\b/i.test(m);
  if(err || ok){ t.classList.add(err ? 't-err' : 't-ok'); t.innerHTML = icon(err ? 'circle-x' : 'circle-check') + '<span></span>'; t.lastChild.textContent = m; } else t.textContent = m;
  document.body.appendChild(t); setTimeout(()=>t.remove(), 2600); }
const TYPE_CODE = t => { t = String(t||''); if(/CO2|CO₂/i.test(t)) return 'CO₂'; if(/água|agua|H2O/i.test(t)) return 'H₂O'; if(/espuma/i.test(t)) return 'ESP'; if(/\bK\b|classe k/i.test(t)) return 'K'; if(/BC/.test(t) && !/ABC/.test(t)) return 'BC'; if(/ABC|pó|po /i.test(t)) return 'ABC'; return ''; };
const occIcon = t => t==='INCIDENTE'
  ? `<span class="occico occb occb-inc" role="img" aria-label="Incidente">${icon('triangle-alert')}</span>`
  : t==='ACIDENTE' ? `<span class="occico occb occb-acc" role="img" aria-label="Acidente">${icon('siren')}</span>`
  : `<span class="occico occb" role="img" aria-label="Ocorrência">${icon('file-text')}</span>`;

/* ---------- ícones: biblioteca única SG SST (Lucide, licença ISC). Funcionam offline. ---------- */
const IC = {"house":"<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />","chart-column":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /><path d=\"M18 17V9\" /><path d=\"M13 17V5\" /><path d=\"M8 17v-3\" />","triangle-alert":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /><path d=\"M12 9v4\" /><path d=\"M12 17h.01\" />","siren":"<path d=\"M7 18v-6a5 5 0 1 1 10 0v6\" /><path d=\"M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z\" /><path d=\"M21 12h1\" /><path d=\"M18.5 4.5 18 5\" /><path d=\"M2 12h1\" /><path d=\"M12 2v1\" /><path d=\"m4.929 4.929.707.707\" /><path d=\"M12 12v6\" />","file-text":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /><path d=\"M10 9H8\" /><path d=\"M16 13H8\" /><path d=\"M16 17H8\" />","file-down":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /><path d=\"M12 18v-6\" /><path d=\"m9 15 3 3 3-3\" />","file-up":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /><path d=\"M12 12v6\" /><path d=\"m15 15-3-3-3 3\" />","plus":"<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />","circle-dollar-sign":"<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8\" /><path d=\"M12 18V6\" />","building-2":"<path d=\"M10 12h4\" /><path d=\"M10 8h4\" /><path d=\"M14 21v-3a2 2 0 0 0-4 0v3\" /><path d=\"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2\" /><path d=\"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16\" />","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /><path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /><circle cx=\"9\" cy=\"7\" r=\"4\" />","refresh-cw":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /><path d=\"M21 3v5h-5\" /><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /><path d=\"M8 16H3v5\" />","settings":"<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /><circle cx=\"12\" cy=\"12\" r=\"3\" />","keyboard":"<path d=\"M10 8h.01\" /><path d=\"M12 12h.01\" /><path d=\"M14 8h.01\" /><path d=\"M16 12h.01\" /><path d=\"M18 8h.01\" /><path d=\"M6 8h.01\" /><path d=\"M7 16h10\" /><path d=\"M8 12h.01\" /><rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\" />","circle-user-round":"<path d=\"M17.925 20.056a6 6 0 0 0-11.851.001\" /><circle cx=\"12\" cy=\"11\" r=\"4\" /><circle cx=\"12\" cy=\"12\" r=\"10\" />","hard-drive-download":"<path d=\"M10 18h.01\" /><path d=\"M12 2v8\" /><path d=\"m15 7-3 3-3-3\" /><path d=\"M6 18h.01\" /><rect x=\"2\" y=\"14\" width=\"20\" height=\"8\" rx=\"2\" />","hard-drive-upload":"<path d=\"M10 18h.01\" /><path d=\"M12 2v8\" /><rect x=\"2\" y=\"14\" width=\"20\" height=\"8\" rx=\"2\" /><path d=\"M6 18h.01\" /><path d=\"m15 5-3-3-3 3\" />","sheet":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\" /><line x1=\"3\" x2=\"21\" y1=\"9\" y2=\"9\" /><line x1=\"3\" x2=\"21\" y1=\"15\" y2=\"15\" /><line x1=\"9\" x2=\"9\" y1=\"9\" y2=\"21\" /><line x1=\"15\" x2=\"15\" y1=\"9\" y2=\"21\" />","file-chart-column":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /><path d=\"M8 18v-1\" /><path d=\"M12 18v-6\" /><path d=\"M16 18v-3\" />","moon":"<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\" /><path d=\"M12 2v2\" /><path d=\"M12 20v2\" /><path d=\"m4.93 4.93 1.41 1.41\" /><path d=\"m17.66 17.66 1.41 1.41\" /><path d=\"M2 12h2\" /><path d=\"M20 12h2\" /><path d=\"m6.34 17.66-1.41 1.41\" /><path d=\"m19.07 4.93-1.41 1.41\" />","log-out":"<path d=\"m16 17 5-5-5-5\" /><path d=\"M21 12H9\" /><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />","circle-x":"<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"m15 9-6 6\" /><path d=\"m9 9 6 6\" />","circle-check":"<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"m16 9-5.5 5.5L8 12\" />","info":"<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 16v-4\" /><path d=\"M12 8h.01\" />","minus":"<path d=\"M5 12h14\" />","clock":"<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 6v6l4 2\" />","calendar-days":"<path d=\"M8 2v3\" /><path d=\"M16 2v3\" /><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /><path d=\"M3 9h18\" /><path d=\"M8 13h.01\" /><path d=\"M12 13h.01\" /><path d=\"M16 13h.01\" /><path d=\"M8 17h.01\" /><path d=\"M12 17h.01\" /><path d=\"M16 17h.01\" />","shield":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" />","shield-check":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /><path d=\"m9 12 2 2 4-4\" />","lock":"<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /><path d=\"M7 11V7a5 5 0 0 1 10 0v4\" />","chevron-left":"<path d=\"m15 18-6-6 6-6\" />","chevron-right":"<path d=\"m9 18 6-6-6-6\" />","chevron-up":"<path d=\"m18 15-6-6-6 6\" />","chevron-down":"<path d=\"m6 9 6 6 6-6\" />","chevrons-up-down":"<path d=\"m7 15 5 5 5-5\" /><path d=\"m7 9 5-5 5 5\" />","chevrons-left":"<path d=\"m11 17-5-5 5-5\" /><path d=\"m18 17-5-5 5-5\" />","pencil":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /><path d=\"m15 5 4 4\" />","trash-2":"<path d=\"M10 11v6\" /><path d=\"M14 11v6\" /><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" /><path d=\"M3 6h18\" /><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />","share-2":"<circle cx=\"18\" cy=\"5\" r=\"3\" /><circle cx=\"6\" cy=\"12\" r=\"3\" /><circle cx=\"18\" cy=\"19\" r=\"3\" /><line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\" /><line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\" />","image-plus":"<path d=\"M16 5h6\" /><path d=\"M19 2v6\" /><path d=\"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5\" /><path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\" /><circle cx=\"9\" cy=\"9\" r=\"2\" />","check":"<path d=\"M20 6 9 17l-5-5\" />","play":"<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" />","presentation":"<path d=\"M2 3h20\" /><path d=\"M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3\" /><path d=\"m7 21 5-5 5 5\" />","x":"<path d=\"M18 6 6 18\" /><path d=\"m6 6 12 12\" />","search":"<path d=\"m21 21-4.34-4.34\" /><circle cx=\"11\" cy=\"11\" r=\"8\" />","bell":"<path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /><path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />","ellipsis":"<circle cx=\"12\" cy=\"12\" r=\"1\" /><circle cx=\"19\" cy=\"12\" r=\"1\" /><circle cx=\"5\" cy=\"12\" r=\"1\" />","inbox":"<polyline points=\"22 12 16 12 14 15 10 15 8 12 2 12\" /><path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\" />","search-x":"<path d=\"m13.5 8.5-5 5\" /><path d=\"m8.5 8.5 5 5\" /><circle cx=\"11\" cy=\"11\" r=\"8\" /><path d=\"m21 21-4.3-4.3\" />","key-round":"<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /><circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />","copy":"<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" /><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />","file-exclamation-point":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M12 9v4\" /><path d=\"M12 17h.01\" />"};
function icon(n, cls=''){ return `<svg class="ic${cls ? ' '+cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${IC[n]||''}</svg>`; }

/* ---------- armazenamento local (IndexedDB, com reserva em localStorage) ---------- */
const DB = {
  db:null,
  open(){ return new Promise(res => {
    try{
      const r = indexedDB.open('sgts-acidentes', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => res();
    }catch(e){ res(); }
  });},
  get(k){ return new Promise(res => {
    if(!this.db){ try{ const v = localStorage.getItem('sgtsac:'+k); res(v ? JSON.parse(v) : undefined); }catch(e){ res(undefined); } return; }
    const q = this.db.transaction('kv').objectStore('kv').get(k);
    q.onsuccess = () => res(q.result); q.onerror = () => res(undefined);
  });},
  set(k,v){ return new Promise(res => {
    if(!this.db){ try{ localStorage.setItem('sgtsac:'+k, JSON.stringify(v)); }catch(e){ toast('Não foi possível salvar no aparelho: espaço cheio.'); } res(); return; }
    const t = this.db.transaction('kv','readwrite'); t.objectStore('kv').put(v,k);
    t.oncomplete = () => res(); t.onerror = () => { toast('Erro ao salvar no aparelho.'); res(); };
  });}
};

/* ---------- estado ---------- */
const ARRAY_DEFAULTS_ALL = ['clients','units','sectors','workSectors','locations','extinguishers','inspections','collaborators','safetyInspections','riskReports','nonConformities','pgrRisks','pgrPrograms','pgrActions','sesmtProfiles','sesmtProfessionals','sesmtTasks','sesmtCritical','sesmtAsos','trainings','epiItems','epiDeliveries','occurrences','machines','checklists','fleetVehicles','fleetDrivers','fleetInspections','industrialAssets','industrialEvents','cipaCalculations','cipaCalendars','cipaMembers','sstDocuments','pppRecords','history','riskRecords'];
/* SGST - Acidentes: só as coleções da parte de acidentes. O resto (extintores, checklists, riscos…) fica no SGST - Documentos. */
const SYNC_COLS = ['occurrences','units','sectors','workSectors','locations','collaborators','clients','history'];   // lê e grava
const READ_COLS = ['riskRecords','fleetVehicles'];                                                                    // só lê (Cruz/placar e veículo no formulário)
const SYNC_META = ['company','costSettings'];
const ARRAY_DEFAULTS = [...SYNC_COLS, ...READ_COLS];
/* riscos: este app só precisa do tipo, data e setor (sem fotos); nunca envia de volta */
const slimRisk = x => ({id:x.id, type:x.type, date:x.date, workSectorId:x.workSectorId, status:x.status, createdAt:x.createdAt, updatedAt:x.updatedAt});
function canRead(k){ const [col,id] = splitKey(k); return col==='$meta' ? SYNC_META.includes(id) : (SYNC_COLS.includes(col) || READ_COLS.includes(col)); }
function canWrite(k){ const [col,id] = splitKey(k); return col==='$meta' ? SYNC_META.includes(id) : SYNC_COLS.includes(col); }
function onlyMine(d){ const o = {schemaVersion:d.schemaVersion||14}; SYNC_META.forEach(k => { if(d[k]!=null) o[k] = d[k]; }); ARRAY_DEFAULTS.forEach(k => { if(Array.isArray(d[k])) o[k] = k==='riskRecords' ? d[k].map(slimRisk) : d[k]; }); return o; }
let S = null;                                  // dados (mesmo formato do backup, schemaVersion 14)
let SY = { dirty:{}, tomb:{}, metaTs:{}, uid:null };  // controle de sincronização
let P = { name:'', firebaseConfig:null };       // preferências deste aparelho
function emptyState(){
  const s = { schemaVersion:14, updatedAt:nowISO(), company:{name:'',tradeName:'',cnpj:'',responsible:'',phone:'',email:'',address:'',city:'',state:'',establishment:'',mainCnae:'',activity:'',riskGrade:'',employees:'',shifts:''} };
  ARRAY_DEFAULTS.forEach(k => s[k] = []);
  s.clients = [{id:'CLI-1', name:'Minha empresa'}];
  return s;
}
function normalize(s){
  Object.keys(s).forEach(k => { if(Array.isArray(s[k]) && !ARRAY_DEFAULTS.includes(k)) delete s[k]; });
  ARRAY_DEFAULTS.forEach(k => { if(!Array.isArray(s[k])) s[k] = []; });
  Object.keys(s).forEach(k => { if(Array.isArray(s[k])) s[k].forEach(x => { if(x && typeof x==='object' && !x.id) x.id = genId(k.slice(0,3).toUpperCase()); }); });
  if(!s.clients.length) s.clients = [{id:'CLI-1', name:s.company?.tradeName || 'Minha empresa'}];
  return s;
}
let saveTimer = null;
function scheduleSave(){ clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }
async function saveNow(){ if(!S) return; S.updatedAt = nowISO(); await DB.set('state', S); await DB.set('sync', SY); }
const savePrefs = () => DB.set('prefs', P);

const keyOf = (col,id) => col+'~'+id;
const splitKey = k => { const i = k.indexOf('~'); return [k.slice(0,i), k.slice(i+1)]; };
function markDirty(k){ SY.dirty[k] = (SY.dirty[k]||0) + 1; scheduleSave(); Cloud.scheduleFlush(); }
function upsert(col, item){
  item.updatedAt = nowISO(); if(!item.createdAt) item.createdAt = item.updatedAt;
  const arr = S[col] || (S[col] = []);
  const i = arr.findIndex(x => x.id === item.id);
  if(i >= 0) arr[i] = item; else arr.unshift(item);
  delete SY.tomb[keyOf(col,item.id)];
  markDirty(keyOf(col, item.id));
  return item;
}
function removeItem(col, id){
  S[col] = (S[col]||[]).filter(x => x.id !== id);
  SY.tomb[keyOf(col,id)] = nowISO();
  markDirty(keyOf(col,id));
}
function setMeta(key, val){ S[key] = val; SY.metaTs[key] = nowISO(); markDirty(keyOf('$meta',key)); }
function logHist(event, notes='', extId=''){ upsert('history', {id:genId('HIS'), date:nowISO(), extId, event, responsible:P.name||'', notes}); }
function allLocalKeys(){
  const ks = [];
  Object.keys(S).forEach(k => {
    if(k === 'updatedAt') return;
    if(Array.isArray(S[k])) S[k].forEach(x => x && x.id && ks.push(keyOf(k,x.id)));
    else ks.push(keyOf('$meta',k));
  });
  Object.keys(SY.tomb).forEach(k => ks.push(k));
  return [...new Set(ks)].filter(canWrite);
}

/* ---------- consultas ---------- */
const byId = (col, id) => (S[col]||[]).find(x => x.id === id);
const nameOf = (col, id) => byId(col,id)?.name || '';
function placePath(o){ return [nameOf('units',o.unitId), nameOf('sectors',o.sectorId), nameOf('locations',o.locationId)].filter(Boolean).join(' › ') || 'Local não informado'; }
const monthKey = () => today().slice(0,7);
function lastInspection(extId){ return (S.inspections||[]).filter(i => i.extId===extId).sort((a,b)=> (b.date+b.createdAt).localeCompare(a.date+a.createdAt))[0]; }
function inspectedThisMonth(extId){ return (S.inspections||[]).some(i => i.extId===extId && (i.date||'').startsWith(monthKey())); }
function extStatus(e){
  if(e.rechargeStatus === 'EM_RECARGA') return {k:'rec', label:'Em recarga'};
  const dr = daysUntil(e.nextRecharge), dh = daysUntil(e.nextHydro);
  if(dr !== null && dr < 0) return {k:'venc', label:'Recarga vencida'};
  if(dh !== null && dh < 0) return {k:'venc', label:'Hidrostático vencido'};
  if(dr !== null && dr <= 30) return {k:'warn', label: dr===0 ? 'Recarga vence hoje' : `Recarga em ${dr} dia${dr>1?'s':''}`};
  if(dh !== null && dh <= 60) return {k:'warn', label:`Hidrostático em ${dh} dias`};
  if(!e.nextRecharge) return {k:'warn', label:'Sem data de recarga'};
  return {k:'ok', label:'Em dia'};
}
function gaugeHTML(e){
  const st = extStatus(e);
  let pct = 0, label = 'Sem data de recarga';
  if(e.rechargeStatus==='EM_RECARGA'){ pct = 100; label = 'Enviado '+fmtDate(e.rechargeSentAt); }
  else if(e.nextRecharge){
    const total = e.lastRecharge ? (daysUntil(e.nextRecharge)-daysUntil(e.lastRecharge)) : 365;
    const left = daysUntil(e.nextRecharge);
    pct = Math.max(0, Math.min(100, Math.round(left/(total||365)*100)));
    if(left < 0) pct = 100;
    label = 'Recarga até '+fmtDate(e.nextRecharge);
  }
  return `<div class="gauge s-${st.k}"><div class="bar"><i style="width:${pct}%"></i></div><small>${esc(label)}</small></div>`;
}
const sortAsset = (a,b) => (parseInt(a.asset,10)||9e9) - (parseInt(b.asset,10)||9e9) || String(a.asset).localeCompare(String(b.asset));
function isOpenOcc(o){ return !/CONCLU|ENCERR/i.test(o.status||''); }
function lastAccidentWithLeave(){
  return (S.occurrences||[]).filter(o => o.eventType==='ACIDENTE').map(o=>o.eventDate).filter(Boolean).sort().pop();
}

/* ---------- tema claro / escuro ---------- */
const Theme = {
  KEY:'sgstac-theme',
  saved(){ try{ const t = localStorage.getItem(this.KEY); return (t==='light'||t==='dark') ? t : null; }catch(e){ return null; } },
  system(){ return (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'; },
  get(){ return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; },
  apply(t){
    document.documentElement.setAttribute('data-theme', t);
    const m = document.querySelector('meta[name=theme-color]'); if(m) m.setAttribute('content', t==='dark' ? '#02064a' : '#02085c');
    const b = document.getElementById('themebtn');
    if(b){ const l = t==='dark' ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'; b.setAttribute('aria-label', l); b.title = l; }
  },
  toggle(){ const t = this.get()==='dark' ? 'light' : 'dark'; try{ localStorage.setItem(this.KEY, t); }catch(e){} this.apply(t); toast(t==='dark' ? 'Modo escuro' : 'Modo claro'); },
  init(){
    this.apply(this.saved() || this.system());
    document.getElementById('themebtn').addEventListener('click', () => this.toggle());
    /* enquanto o usuário não escolher, acompanha o tema do aparelho */
    if(window.matchMedia){ const mq = matchMedia('(prefers-color-scheme: dark)'); const f = () => { if(!this.saved()) this.apply(this.system()); }; mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener && mq.addListener(f); }
  }
};
Theme.init();

/* ---------- rascunho automático do registro de ocorrência ----------
   Tudo o que é digitado no formulário é guardado no aparelho (IndexedDB) enquanto a pessoa preenche.
   Se o app fechar, a tela apagar, o Android encerrar o app ao abrir a câmera, ou a pessoa sair sem querer,
   o formulário volta preenchido. O rascunho só é apagado quando a ocorrência é salva (ou quando a pessoa descarta). */
let DRAFTS = {};            // { 'new' | id da ocorrência : { o, savedAt, open } }
let DRAFT_FLUSH = null;     // grava o rascunho do formulário aberto agora (null se não houver formulário aberto)
const draftKeyOf = r => r.id || 'new';
function draftsPersist(){ return DB.set('formDrafts', DRAFTS); }
function draftPut(key, o, open){ DRAFTS[key] = { o: JSON.parse(JSON.stringify(o)), savedAt: nowISO(), open: !!open }; return draftsPersist(); }
function draftDrop(key){ if(DRAFTS[key]){ delete DRAFTS[key]; draftsPersist(); } }
async function draftsLoad(){
  const d = await DB.get('formDrafts');
  DRAFTS = (d && typeof d === 'object') ? d : {};
  /* limpa rascunhos que já viraram ocorrência salva, ou de ocorrências que não existem mais */
  let ch = false;
  Object.keys(DRAFTS).forEach(k => {
    const x = DRAFTS[k];
    if(!x || !x.o){ delete DRAFTS[k]; ch = true; return; }
    if(k === 'new' && x.o.id && byId('occurrences', x.o.id)){ delete DRAFTS[k]; ch = true; return; }
    if(k !== 'new' && !byId('occurrences', k)){ delete DRAFTS[k]; ch = true; }
  });
  if(ch) draftsPersist();
}
function draftsBannerHTML(){
  return Object.entries(DRAFTS).sort((a,b) => (b[1].savedAt||'').localeCompare(a[1].savedAt||'')).map(([k,x]) => {
    const o = x.o || {}, who = trim(o.personInvolved), what = `${o.eventType==='INCIDENTE'?'Incidente':'Acidente'}${who ? ' · '+who : ''}`;
    const txt = k === 'new'
      ? `<b>Registro não terminado</b><br><span class="small">${esc(what)} · salvo em ${esc(fmtDateTime(x.savedAt))}</span>`
      : `<b>Edição não salva da ocorrência Nº ${esc(occNum(byId('occurrences', k)) || '')}</b><br><span class="small">${esc(what)} · salvo em ${esc(fmtDateTime(x.savedAt))}</span>`;
    return `<div class="draftbar" role="status"><span class="grow">${txt}</span><button class="btn primary" type="button" data-draftgo="${esc(k)}">Continuar</button><button class="btn" type="button" data-draftdel="${esc(k)}">Descartar</button></div>`;
  }).join('');
}
function bindDraftsBanner(){
  document.querySelectorAll('[data-draftgo]').forEach(b => b.onclick = () => { const k = b.dataset.draftgo; go('occForm', k === 'new' ? {} : {id:k}); });
  document.querySelectorAll('[data-draftdel]').forEach(b => b.onclick = () => {
    if(!confirmDo('Descartar o que foi preenchido e não foi salvo? Isso não pode ser desfeito.')) return;
    draftDrop(b.dataset.draftdel); render(); toast('Rascunho descartado');
  });
}

/* ---------- pendências (dashboard e início) ----------
   Só conta o que já existe: ocorrências em aberto (isOpenOcc) e acidentes sem custo lançado (costEntered).
   Nenhuma regra nova: acidente em aberto = ação necessária; incidente em aberto ou custo faltando = atenção. */
function sitItems(){
  const occ = S.occurrences||[], pl = (n,a,b) => n===1 ? a : b;
  const accOpen = occ.filter(o => o.eventType==='ACIDENTE' && isOpenOcc(o)), incOpen = occ.filter(o => o.eventType!=='ACIDENTE' && isOpenOcc(o));
  const noCost = occ.filter(o => o.eventType==='ACIDENTE' && !costEntered(o));
  const crit = [], warn = [];
  if(accOpen.length) crit.push({t:`${accOpen.length} ${pl(accOpen.length,'acidente com investigação em aberto','acidentes com investigação em aberto')}`, v:'occs', p:{f:'open'}});
  if(incOpen.length) warn.push({t:`${incOpen.length} ${pl(incOpen.length,'incidente em análise','incidentes em análise')}`, v:'occs', p:{f:'open'}});
  if(noCost.length) warn.push({t:`${noCost.length} ${pl(noCost.length,'acidente sem custo lançado','acidentes sem custo lançado')}`, v:'costSet', p:{}});
  return {crit, warn};
}
let SIT_GO = [];
function sitHTML(compact){
  const {crit, warn} = sitItems(), lvl = crit.length ? 'crit' : warn.length ? 'warn' : 'ok';
  const head = {crit:'Ação necessária', warn:'Pede atenção', ok:'Tudo em dia'}[lvl];
  const cnt = lvl==='ok' ? 'Nenhuma ocorrência em aberto e todos os custos lançados.' : [crit.length ? `${crit.length} crítico${crit.length>1?'s':''}` : '', warn.length ? `${warn.length} de atenção` : ''].filter(Boolean).join(' · ');
  const items = [...crit.map(x => ({...x, k:'crit'})), ...warn.map(x => ({...x, k:'warn'}))]; SIT_GO = items;
  return `<section class="sit sit-${lvl}${compact ? ' compact' : ''}" aria-label="Pendências">
    <div class="sit-hd"><span class="sit-ic">${icon(lvl==='crit' ? 'circle-x' : lvl==='warn' ? 'triangle-alert' : 'circle-check')}</span><div class="grow"><b>${head}</b><small>${esc(cnt)}</small></div></div>
    ${items.length ? `<div class="sit-list">${items.map((x,i) => `<button class="sit-row s-${x.k}" data-sgo="${i}"><i></i><span>${esc(x.t)}</span>${icon('chevron-right','chev')}</button>`).join('')}</div>` : ''}
  </section>`;
}
function bindSit(){ document.querySelectorAll('[data-sgo]').forEach(b => b.onclick = () => { const x = SIT_GO[+b.dataset.sgo]; if(!x) return; if(['occs','costSet'].includes(x.v)){ stack = [{v:x.v, ...x.p}]; render(true); } else go(x.v, {...x.p}); }); }
const KPI_IC = {ok:'circle-check', warn:'triangle-alert', venc:'circle-x', info:'info', n:'minus'};
const kpiBox = (v, l, sub, k='n', ic) => `<div class="kpi k-${k}">${icon(ic || KPI_IC[k], 'kic')}<b>${v}</b><span>${esc(l)}</span><small>${esc(sub)}</small></div>`;

/* ---------- navegação ---------- */
let stack = [{v:'home'}];
let formDirty = false;
const cur = () => stack[stack.length-1];
function go(v, p={}){ stack.push({v, ...p}); history.pushState({n:stack.length}, ''); render(true); }
function goBack(){ if(stack.length > 1){ history.back(); } }
function replaceTop(v, p={}){ stack[stack.length-1] = {v, ...p}; render(true); }
window.addEventListener('popstate', () => {
  if(PRES){ closePres(true); return; }
  if(stack.length > 1){ stack.pop(); render(true); }
  else if(cur().v !== 'home'){ stack = [{v:'home'}]; render(true); }
});
function setTab(t){ stack = [{v:t}]; render(true); }
document.getElementById('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if(b) setTab(b.dataset.tab); });
document.getElementById('backbtn').addEventListener('click', goBack);
document.getElementById('sync').addEventListener('click', () => { stack = [{v:'more'}]; render(true); });

const TAB_OF = {home:'home', occs:'occs', occ:'occs', occForm:'occs', dash:'dash', costSet:'costSet', costOcc:'costSet', more:'more', places:'more', cloud:'more', csvImp:'more'};
const VIEWS = {};
function render(scrollTop){
  stopScanner();
  if(DRAFT_FLUSH){ const fl = DRAFT_FLUSH; DRAFT_FLUSH = null; try{ fl(false); }catch(e){} }
  if(!S){ return; }
  const r = cur(); const fn = VIEWS[r.v] || VIEWS.home;
  const out = fn(r);
  $('#title').textContent = out.title;
  { const sub = out.sub !== undefined ? out.sub : (S.company?.tradeName || S.company?.name || ''); const st = $('#subtitle'); if(st){ st.textContent = sub && sub !== out.title ? sub : ''; st.classList.toggle('hidden', !st.textContent); } }
  $('#backbtn').classList.toggle('hidden', stack.length <= 1);
  $('#view').innerHTML = `<div class="wrap${out.wide ? ' wide' : ''}">${out.html}</div>`;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab===TAB_OF[r.v] ? 'page' : 'false'));
  formDirty = false;
  out.after && out.after();
  if(scrollTop) $('#view').scrollTop = 0;
}
function softRender(){ if(PRES) drawPres(); if(['costSet','costOcc','occForm','places','cloud','csvImp'].includes(cur().v)) return; const y = $('#view').scrollTop; render(); $('#view').scrollTop = y; }
const confirmDo = msg => window.confirm(msg);

/* ---------- formulários: helpers ---------- */
function fld(label, inner, cls=''){ return `<div class="field ${cls}"><label class="lbl">${esc(label)}</label>${inner}</div>`; }
function inp(name, val, type='text', extra=''){ return `<input type="${type}" name="${name}" value="${esc(val)}" ${extra}>`; }
function sel(name, val, opts, blank=true){
  const list = [...opts]; if(val && !list.some(o => (o.v ?? o) === val)) list.push(val);
  return `<select name="${name}">${blank?'<option value="">—</option>':''}${list.map(o => { const v = o.v ?? o, l = o.l ?? o; return `<option value="${esc(v)}" ${v===val?'selected':''}>${esc(l)}</option>`; }).join('')}</select>`;
}
const ta = (name, val) => `<textarea name="${name}">${esc(val)}</textarea>`;
const YN = ['SIM','NÃO'];
function tagsHTML(name, values, defaults){
  values = Array.isArray(values) ? values : (values ? [values] : []);
  const strip = s => String(s).replace(/^[A-Z]\d+\s*·\s*/,'').toLowerCase();
  const all = [];
  [...values, ...defaults].forEach(v => { if(!all.some(a => a===v || strip(a)===strip(v))) all.push(v); });
  return `<div class="tags" data-tags="${name}">${all.map(v => `<label><input type="checkbox" name="${name}" value="${esc(v)}" ${values.includes(v)?'checked':''}><span>${esc(v)}</span></label>`).join('')}</div>
  <div class="addtag"><input type="text" placeholder="Outro…" data-addfor="${name}" aria-label="Adicionar outra opção"><button type="button" class="btn" data-addtag="${name}">Adicionar</button></div>`;
}
function bindTagAdders(root){
  root.querySelectorAll('[data-addtag]').forEach(b => b.addEventListener('click', () => {
    const name = b.dataset.addtag, input = root.querySelector(`[data-addfor="${name}"]`), v = trim(input.value);
    if(!v) return;
    const box = root.querySelector(`[data-tags="${name}"]`);
    const l = document.createElement('label'); l.innerHTML = `<input type="checkbox" name="${esc(name)}" value="${esc(v)}" checked><span>${esc(v)}</span>`;
    box.appendChild(l); input.value = '';
  }));
}
function locationOptions(unitId){ return (S.sectors||[]).filter(s => !unitId || s.unitId===unitId).map(s => ({v:s.id, l:s.name})); }
function shareText(title, text){
  const C = window.Capacitor;
  if(C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Share){ return C.Plugins.Share.share({title, text, dialogTitle:title}).catch(()=>{}); }
  if(navigator.share){ return navigator.share({title, text}).catch(()=>{}); }
  if(navigator.clipboard){ navigator.clipboard.writeText(text).then(()=>toast('Texto copiado. Cole onde quiser enviar.')); }
}

/* ================= VIEWS ================= */

VIEWS.welcome = () => ({ title:APP_NAME, html:`
  <div class="welcome stack">
    <div class="owlbadge"><img src="${OWL_PNG}" alt="Tempermax"></div>
    <h2>Bem-vindo ao SGST - Acidentes</h2>
    <p class="muted">Entre com a <b>mesma conta</b> que você usa no SGST - Documentos. As ocorrências, os setores e os custos já registrados aparecem aqui.</p>
    <button class="btn primary full" data-act="join">Entrar com a conta do SGST - Documentos</button>
    <p class="small muted" style="margin-top:14px">Primeira vez? Importe o backup (.json) da versão anterior ou comece do zero.</p>
    <button class="btn full" data-act="import"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 18h.01" /><path d="M12 2v8" /><rect x="2" y="14" width="20" height="8" rx="2" /><path d="M6 18h.01" /><path d="m15 5-3-3-3 3" /></svg> Importar backup</button>
    <button class="btn full" data-act="fresh">Começar sem dados</button>
    <p class="small muted">Versão ${VERSION}</p>
  </div>`,
  after(){
    $('[data-act=import]').onclick = () => $('#importfile').click();
    /* entrar num aparelho novo: começa vazio sem enviar nada; os dados da nuvem chegam ao entrar na conta */
    $('[data-act=join]').onclick = () => { S = emptyState(); saveNow(); if(Cloud.user) Cloud.start(); stack = [{v:'home'}, {v:'cloud'}]; history.pushState({n:2}, ''); render(true); };
    $('[data-act=fresh]').onclick = () => { S = emptyState(); saveNow(); if(Cloud.user) Cloud.start(); stack=[{v:'home'}]; render(true); };
  }
});

VIEWS.home = () => {
  const occ = S.occurrences||[], open = occ.filter(isOpenOcc).length, y = today().slice(0,4);
  const accY = occ.filter(o => o.eventType==='ACIDENTE' && occDay(o).startsWith(y)).length, incY = occ.filter(o => o.eventType==='INCIDENTE' && occDay(o).startsWith(y)).length;
  const occSub = `${open} ocorrência${open===1?'':'s'} em aberto · ${accY} acidente${accY===1?'':'s'} e ${incY} incidente${incY===1?'':'s'} em ${y}`;
  const nc = occ.filter(o => o.eventType==='ACIDENTE' && !costEntered(o)).length;
  const costSub = nc ? `${nc} acidente${nc===1?'':'s'} sem custo lançado` : 'Custos lançados e encargos';
  const lv = (c, w) => c ? '<span class="modst s-crit">Ação necessária</span>' : w ? '<span class="modst s-warn">Atenção</span>' : '<span class="modst s-ok">Em dia</span>';
  const si = sitItems();
  return { title:'Início', html:`
    ${draftsBannerHTML()}
    <button class="btn primary full regbig" id="newocc">${icon('plus')} Registrar acidente ou incidente</button>
    ${si.crit.length || si.warn.length ? `<div style="margin-top:12px">${sitHTML(true)}</div>` : ''}
    <section class="dpanel czhome" id="czhome" style="margin-top:12px"><div class="row" style="align-items:flex-start"><div class="grow"><h3>Cruz da Segurança</h3><p class="lead">${esc(ymLabel(today().slice(0,7)))} · ${(() => { const d = diasSemAcidente(); return d===null ? 'nenhum acidente registrado' : `<b>${d}</b> dia${d===1?'':'s'} sem acidente`; })()}</p></div></div>${cruzHTML(today().slice(0,7), '')}</section>
    <button class="dashlink" id="dashgo">${icon('chart-column')}<span><b>Dashboard</b><small>Indicadores, Cruz da Segurança e modo apresentação</small></span>${icon('chevron-right','dl-arrow')}</button>
    <div class="mods" style="margin-top:12px">
      <button class="mod occ" data-mod="occs"><span class="mico">${icon('file-exclamation-point')}</span><span class="grow"><h3>Ocorrências ${lv(si.crit.length, (S.occurrences||[]).some(isOpenOcc))}</h3><p>Acidentes e incidentes, investigação e PDF</p><p>${esc(occSub)}</p></span></button>
      <button class="mod ext" data-mod="costSet"><span class="mico">${icon('circle-dollar-sign')}</span><span class="grow"><h3>Custos dos acidentes ${lv(0, si.warn.some(x => x.v==='costSet'))}</h3><p>Afastamento, salário e custo operacional, por mês e por funcionário</p><p>${esc(costSub)}</p></span></button>
    </div>
    <p class="small muted" style="text-align:center;margin-top:22px">${APP_NAME} ${VERSION}</p>
  `, after(){
    document.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => setTab(b.dataset.mod));
    bindDraftsBanner();
    bindSit();
    $('#newocc').onclick = () => go('occForm', {});
    $('#dashgo').onclick = () => setTab('dash');
    $('#czhome').onclick = () => setTab('dash');
  }};
};

async function shareFile(name, content, mime, isDataUrl){
  const C = window.Capacitor;
  try{
    if(C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Filesystem){
      const opts = {path:name, directory:'CACHE', data: isDataUrl ? content.split(',')[1] : content};
      if(!isDataUrl) opts.encoding = 'utf8';
      const w = await C.Plugins.Filesystem.writeFile(opts);
      if(C.Plugins.Share) await C.Plugins.Share.share({title:name, url:w.uri, dialogTitle:'Salvar ou enviar'});
      else toast('Arquivo salvo no aparelho');
      return;
    }
    const blob = isDataUrl ? await (await fetch(content)).blob() : new Blob([content], {type:mime});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }catch(e){ if(!/cancel/i.test(e.message||'')) toast('Não foi possível gerar o arquivo: '+(e.message||e)); }
}
const scan = {stream:null, timer:null, decoder:null, lastTxt:'', ignoreTxt:'', ignoreUntil:0};
function stopScanner(){
  if(scan.timer){ clearTimeout(scan.timer); scan.timer = null; }
  if(scan.stream){ scan.stream.getTracks().forEach(t => t.stop()); scan.stream = null; }
}
/* ---------- ocorrências ---------- */
const OCC_STATUS = ['ANÁLISE PRELIMINAR','EM INVESTIGAÇÃO','CONCLUÍDA'];
const occStatusChip = s => `<span class="chip ${/CONCLU|ENCERR/i.test(s)?'c-ok':/INVESTIG/i.test(s)?'c-rec':'c-warn'}">${esc(s||'Sem status')}</span>`;
const BODY = ['Cabeça','Olhos','Face','Pescoço','Ombros','Braços','Cotovelos','Antebraços','Punhos','Mãos','Dedos','Tórax','Abdômen','Costas','Pernas','Joelhos','Pés / tornozelos','Múltiplas partes'];
const NATURE = ['Ferida corte','Contusão','Escoriação','Entorse','Fratura','Luxação','Queimadura','Corpo estranho','Amputação','Lesão muscular'];
const PPE_LIST = ['Capacete','Óculos de segurança','Protetor auricular','Mangote de kevlar','Luvas anticorte','Botina de segurança'];
const CLASS_CODES = {ACA:'Acidente com afastamento', ASA:'Acidente sem afastamento'};
const codeFull = v => CLASS_CODES[v] ? `${v} (${CLASS_CODES[v]})` : v;
const ISH = [
  ['metodo','Método','procedimento, PT, sequência da tarefa',['Procedimento inexistente','Procedimento não seguido','Sem análise de risco / PT','Sequência da tarefa inadequada','Pressa / pressão por produção']],
  ['maquina','Máquina','equipamento, proteções (NR-12), ferramentas',['Proteção ausente ou removida','Dispositivo de segurança inoperante','Falta de manutenção','Ferramenta inadequada ou danificada','Falha do equipamento']],
  ['maoobra','Mão de obra','pessoa, comportamento, treinamento',['Falta de treinamento','Não usava EPI','Ato inseguro','Desatenção / distração','Fadiga','Excesso de confiança']],
  ['material','Material','peças, vidro, produtos manuseados',['Aresta cortante','Material quebrado / trincado','Material pesado ou mal acondicionado','Produto químico','Embalagem inadequada']],
  ['ambiente','Meio ambiente','piso, iluminação, ruído, calor, organização',['Piso escorregadio / irregular','Iluminação deficiente','Ruído / calor','Desorganização / falta de 5S','Falta de sinalização','Espaço restrito']],
  ['medida','Medida','inspeções, controles, supervisão',['Inspeção não realizada','Checklist não aplicado','Falha na supervisão','Risco não previsto no PGR','Controle inexistente']],
];
const ishOf = a => a.ishikawa || {};
const ishAny = a => ISH.some(([k]) => (ishOf(a)[k]||[]).length) || !!trim(a.rootCause);
const LEGACY_WHYS = ['actWhy1','actWhy2','actWhy3','actWhy4','actWhy5'];
const AD = [
  ['Colaborador', [['registration','Matrícula'],['role','Função'],['origin','Vínculo','sel',['CLT','Terceiro','Temporário','Estagiário','Aprendiz']],['employer','Empregador / área'],['contractingArea','Área contratante'],['age','Idade','num'],['birthDate','Nascimento','date'],['admissionDate','Admissão','date'],['companyYears','Anos na empresa','num'],['companyMonths','Meses na empresa','num'],['roleYears','Anos na função','num'],['roleMonths','Meses na função','num'],['contactPhone','Telefone de contato']]],
  ['Circunstâncias', [['occurrenceNumber','Nº da ocorrência (automático)'],['accidentKind','Tipo de acidente','sel',['Típico','Trajeto','Doença ocupacional']],['death','Resultou em óbito?','sel',['NÃO','SIM']],['shift','Turno','sel',['Manhã','Tarde','Noite','Administrativo']],['weekDay','Dia da semana','sel',WEEKDAYS],['hoursWorked','Horas trabalhadas'],['areaIdentification','Área'],['reportedBy','Comunicado por'],['shiftSupervisor','Supervisor do turno'],['supervisorPresent','Supervisor presente?','yn'],['workingAlone','Trabalhava sozinho?','yn'],['overtime','Fazia hora extra?','yn'],['overdueVacation','Férias vencidas?','yn'],['repeatAccident','Já se acidentou antes?','yn']]],
  ['Condições de trabalho', [['worePpe','Usava EPI?','yn'],['ppeUsed','EPIs que estava usando (deixe sem marcar os que não usava)','ppe'],['adequatePpe','EPI adequado à tarefa?','yn'],['preventiveTraining','Recebeu treinamento preventivo?','yn'],['taskInstructions','Tinha instruções da tarefa?','yn'],['toolsCondition','Ferramentas em boas condições?','yn'],['riskAnalysis','Havia análise de risco da tarefa?','yn'],['equipmentDamage','Houve dano a equipamento?','yn'],['damagedEquipment','Qual equipamento foi danificado?']]],
  ['Lesão e afastamento', [['bodyParts','Partes do corpo atingidas','tags',BODY],['bodySide','Lado do corpo','sel',['Direito','Esquerdo','Ambos','Não se aplica']],['injuryNature','Natureza da lesão','tags',NATURE],['injuryAgent','Agente causador'],['classCode','Código de classificação','tags',Object.keys(CLASS_CODES).map(codeFull)],['absenceDays','Dias de afastamento','num'],['treatmentDays','Dias de tratamento','num'],['potential','Potencial de gravidade','sel',['Baixa','Média','Alta']]]],
  ['Atendimento médico', [['medicalPlaceType','Local do atendimento','sel',['UPA','Hospital','Pronto-socorro','UBS / Posto de saúde','Clínica','Ambulatório da empresa','Outro']],['medicalPlaceName','Nome do local'],['doctorName','Médico(a)'],['doctorCrm','CRM'],['medicalDate','Data do atendimento','date'],['medicalOpinion','Parecer médico','area']]],
  ['Entrevista e campo', [['interviewFacts','Relato da entrevista','area'],['interviewConditions','Condições relatadas','area'],['interviewFactors','Fatores identificados na entrevista','tags',['Ato inseguro','Condição insegura','Imperícia','Negligência','Imprudência','Fator pessoal']],['fieldFactors','Fatores observados em campo','tags',['Padrões de trabalho incompletos','Condições de alto risco','Falta de manutenção','Layout inadequado','Falta de sinalização','Falta de proteção']],['witness1Name','Testemunha'],['witness1Role','Função da testemunha'],['witness1Company','Empresa da testemunha']]],
  ['Ações corretivas', [['correctiveActions','Ações corretivas','area'],['investigator2Date','Data da revisão da investigação','date']]],
];
function adRows(a, fs, skip=[]){
  const out = [];
  fs.forEach(([k,l,tp]) => {
    if(skip.includes(k)) return;
    const v = a[k];
    if(k === 'ppeUsed'){
      const used = [].concat(v||[]);
      if(!used.length && !a.worePpe) return;
      out.push(['EPIs em uso', used.length ? used.join(', ') : 'Nenhum']);
      const no = PPE_LIST.filter(p => !used.includes(p)); if(no.length) out.push(['EPIs sem uso', no.join(', ')]);
      return;
    }
    if(Array.isArray(v) ? !v.length : !trim(v)) return;
    const txt = k==='classCode' ? [].concat(v).map(codeFull).join(', ') : tp==='date' ? fmtDate(v) : Array.isArray(v) ? v.join(', ') : v;
    out.push([l.replace(' (automático)',''), txt]);
  });
  return out;
}
const AD_LABEL = Object.fromEntries(AD.flatMap(([,fs]) => fs.map(([k,l]) => [k,l])));

/* ---------- numeração automática: 001/2026 ---------- */
const OCC_NUM_RE = /^(\d{1,6})\/(\d{4})$/;
const occNum = o => trim(o?.accidentDetails?.occurrenceNumber || '');
function nextOccNumber(year){
  let max = 0;
  (S.occurrences||[]).forEach(x => { const m = occNum(x).match(OCC_NUM_RE); if(m && m[2]===String(year)) max = Math.max(max, parseInt(m[1],10)); });
  return String(max+1).padStart(3,'0') + '/' + year;
}
function occYear(o){ const y = String(o.eventDate || o.createdAt || today()).slice(0,4); return /^\d{4}$/.test(y) ? y : today().slice(0,4); }
function ensureOccNumbers(){
  if(!S) return 0;
  const sem = (S.occurrences||[]).filter(o => !occNum(o))
    .sort((a,b) => ((a.eventDate||'')+(a.eventTime||'')+(a.createdAt||'')).localeCompare((b.eventDate||'')+(b.eventTime||'')+(b.createdAt||'')));
  sem.forEach(o => { (o.accidentDetails = o.accidentDetails || {}).occurrenceNumber = nextOccNumber(occYear(o)); upsert('occurrences', o); });
  return sem.length;
}
const occLabel = o => `${o.eventType==='INCIDENTE'?'Incidente':o.eventType==='ACIDENTE'?'Acidente':'Ocorrência'}${occNum(o)?' Nº '+occNum(o):''}`;

function occCard(o){
  return `<button class="card occ-${esc(o.eventType||'')}" data-occ="${o.id}">${occIcon(o.eventType)}<div class="grow">
    <div class="row occhd"><span class="title grow">${occNum(o)?`Nº ${esc(occNum(o))}`:esc(occLabel(o))}</span>${occStatusChip(o.status)}</div>
    <div class="occmeta"><b class="t-${o.eventType==='ACIDENTE'?'acc':'inc'}">${o.eventType==='ACIDENTE'?'Acidente':o.eventType==='INCIDENTE'?'Incidente':'Ocorrência'}</b> · ${fmtDate(o.eventDate)}${o.eventTime?' '+esc(o.eventTime):''} · ${esc(nameOf('workSectors',o.workSectorId)||o.exactLocation||'')}</div>
    <div class="sub">${esc(o.personInvolved||'Sem pessoa informada')}${o.description ? ' — ' + esc((o.description||'').slice(0,140)) : ''}</div></div>${icon('chevron-right','chev')}</button>`;
}
VIEWS.occs = (r) => {
  const f = r.f || 'open', q = (r.q||'').toLowerCase();
  let os = [...(S.occurrences||[])].sort((a,b)=>((b.eventDate||'')+(b.eventTime||'')).localeCompare((a.eventDate||'')+(a.eventTime||'')));
  if(f==='open') os = os.filter(isOpenOcc);
  if(f==='done') os = os.filter(o=>!isOpenOcc(o));
  if(f==='ACIDENTE'||f==='INCIDENTE') os = os.filter(o=>o.eventType===f);
  if(q) os = os.filter(o => [occNum(o),o.personInvolved,o.description,o.exactLocation,o.eventType,o.status].join(' ').toLowerCase().includes(q));
  const F = [['open','Em aberto'],['all','Todas'],['ACIDENTE','Acidentes'],['INCIDENTE','Incidentes'],['done','Concluídas']];
  const last = lastAccidentWithLeave();
  const dias = last ? Math.max(0, -daysUntil(last)) : null;
  const open = (S.occurrences||[]).filter(isOpenOcc).length;
  return { title:'Ocorrências', html:`
    ${draftsBannerHTML()}
    <div class="board" style="margin-bottom:14px">
      <div class="num" style="${dias!==null && dias<30 ? 'background:var(--yellow);color:#1a1c1e':''}"><b>${dias===null?'—':dias}</b><span>${dias===1?'dia':'dias'}</span></div>
      <div class="txt"><strong>${dias===null ? 'Nenhum acidente registrado' : 'sem acidentes'}</strong>
        <span class="muted small">${last ? 'Último acidente em '+fmtDate(last) : 'Registre ocorrências para acompanhar'}</span>
        <span class="small" style="margin-top:4px">${open} ocorrência${open===1?'':'s'} em aberto</span></div>
    </div>
    <input class="search" type="search" placeholder="Buscar por pessoa, local ou descrição" value="${esc(r.q||'')}" id="q" aria-label="Buscar ocorrência">
    <div class="filters">${F.map(([k,l])=>`<button data-f="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div>
    <div class="row" style="margin-bottom:10px"><span class="muted small grow">${os.length} ocorrência${os.length===1?'':'s'}</span><button class="btn primary" id="newocc">${icon('plus')} Registrar ocorrência</button></div>
    <div class="list">${os.map(occCard).join('') || '<div class="empty e-nf">Nenhuma ocorrência neste filtro.</div>'}</div>
  `, after(){
    const qi = $('#q'); qi.oninput = () => { r.q = qi.value; const pos=qi.selectionStart; render(); const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos); };
    document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { r.f = b.dataset.f; render(); });
    bindDraftsBanner();
    $('#newocc').onclick = () => go('occForm', {});
    document.querySelectorAll('[data-occ]').forEach(b => b.onclick = () => go('occ', {id:b.dataset.occ}));
  }};
};

function mediaHTML(media, removable){
  if(!media || !media.length) return '';
  return `<div class="photos">${media.map((m,ix) => {
    const ok = /^data:image\//.test(m.url||'');
    return `<figure>${ok ? `<img src="${m.url}" alt="${esc(m.name||'Foto')}">` : `<span>${esc(m.name||'Anexo')}<br>(arquivo da versão anterior)</span>`}${removable?`<button type="button" data-rmmedia="${ix}" aria-label="Remover foto">×</button>`:''}</figure>`;
  }).join('')}</div>`;
}
function occSummaryText(o){
  const a = o.accidentDetails||{};
  const local = [nameOf('units',o.unitId), nameOf('workSectors',o.workSectorId), o.exactLocation].filter(Boolean).join(' › ');
  const L = [`*${(S.company?.tradeName||S.company?.name||APP_NAME).toUpperCase()}*`, `*${occLabel(o).toUpperCase()}*`, '',
    `📅 ${fmtDate(o.eventDate)}${o.eventTime?' às '+o.eventTime:''}`, `📍 ${local||'Local não informado'}`, `👤 ${o.personInvolved||'Não informado'}${a.role?' ('+a.role+')':''}`, `Status: ${o.status||'—'}`, '',
    `*O que aconteceu:*`, o.description||'—'];
  if(o.hadInjury) L.push('', `*Lesão:* ${o.hadInjury}${o.injuryDescription?' · '+o.injuryDescription:''}`);
  if(o.medicalCare==='SIM' || a.medicalPlaceType || a.medicalPlaceName) L.push(`*Atendimento médico:* ${[a.medicalPlaceType, a.medicalPlaceName].filter(Boolean).join(' · ') || 'sim'}${o.medicalCareDetails?' · '+o.medicalCareDetails:''}`);
  if(a.absenceDays) L.push(`*Dias de afastamento:* ${a.absenceDays}`);
  if(ishAny(a)){ L.push('', '*Espinha de peixe (Ishikawa):*'); ISH.forEach(([k,l]) => { const c = ishOf(a)[k]||[]; if(c.length) L.push(`• ${l}: ${c.join('; ')}`); }); if(a.rootCause) L.push(`*Causa raiz:* ${a.rootCause}`); }
  else { const whys = LEGACY_WHYS.map(k=>a[k]).filter(Boolean); if(whys.length){ L.push('', '*5 porquês:*'); whys.forEach((w,i)=>L.push(`${i+1}. ${w}`)); } }
  if(a.correctiveActions) L.push('', '*Ações corretivas:*', a.correctiveActions);
  L.push('', '_Relatório completo em PDF anexo._');
  return L.join('\n');
}

/* ---------- PDF completo da ocorrência ---------- */
async function getPDFLib(){
  if(window.PDFLib) return window.PDFLib;
  const src = document.getElementById('pdflib-src'); if(!src) throw new Error('biblioteca de PDF ausente');
  const sc = document.createElement('script'); sc.textContent = src.textContent; document.head.appendChild(sc);
  if(!window.PDFLib) throw new Error('biblioteca de PDF não carregou');
  return window.PDFLib;
}
/* identidade visual dos PDFs: cores e coruja da Tempermax */
const PDF_OWL_B64 = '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';   /* coruja oficial da Tempermax, fundo transparente */
const OWL_PNG = 'data:image/png;base64,'+PDF_OWL_B64;
try{ document.getElementById('hdrlogo').src = OWL_PNG; }catch(e){}
async function pdfOwl(doc){ try{ return await doc.embedPng(Uint8Array.from(atob(PDF_OWL_B64), ch => ch.charCodeAt(0))); }catch(e){ return null; } }
function pdfOwlHeader(pg, owl, H, M, rgb){
  if(!owl) return 0;
  const h = 72, w = h*owl.width/owl.height;
  pg.drawImage(owl, {x:M, y:H-88, width:w, height:h});
  return w + 18;
}
const WINANSI_X = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const pdfSafe = t => String(t ?? '').normalize('NFC').replace(/\r/g,'').replace(/\t/g,'  ').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, ch => WINANSI_X.includes(ch) ? ch : '');
async function occPDF(o){
  const {PDFDocument, StandardFonts, rgb} = await getPDFLib();
  const a = o.accidentDetails || {};
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Relatório de ocorrência ${occNum(o)}`)); doc.setCreator(APP_NAME+' '+VERSION); doc.setProducer(APP_NAME);
  const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 40, CW = W - 2*M;
  const INK = rgb(.1,.11,.12), MUT = rgb(.38,.4,.43), LINE = rgb(.82,.83,.85), YEL = rgb(1,.165,.047), DARK = rgb(.008,.031,.36), AMB = rgb(.95,.72,.02), PALE = rgb(1,.84,.82);
  const company = S.company?.tradeName || S.company?.name || '';
  let pg, y;
  const wrap = (txt, font, size, maxW) => {
    const out = [];
    pdfSafe(txt).split('\n').forEach(par => {
      const words = par.split(/ +/); let line = '';
      words.forEach(w => {
        const t = line ? line+' '+w : w;
        if(font.widthOfTextAtSize(t, size) <= maxW){ line = t; return; }
        if(line) out.push(line);
        line = w;
        while(font.widthOfTextAtSize(line, size) > maxW){ let k = line.length-1; while(k>1 && font.widthOfTextAtSize(line.slice(0,k), size) > maxW) k--; out.push(line.slice(0,k)); line = line.slice(k); }
      });
      out.push(line);
    });
    return out;
  };
  const newPage = () => {
    pg = doc.addPage([W,H]); y = H - M;
    pg.drawRectangle({x:0, y:H-6, width:W, height:6, color:YEL});
    if(doc.getPageCount() > 1){
      pg.drawText(pdfSafe(`${occLabel(o)}${company?' · '+company:''}`), {x:M, y:H-28, size:8.5, font:F, color:MUT});
      y = H - 46;
    }
  };
  const need = h => { if(y - h < M + 24) newPage(); };
  const section = t => {
    need(40); y -= 10;
    pg.drawRectangle({x:M, y:y-17, width:CW, height:20, color:DARK});
    pg.drawRectangle({x:M, y:y-17, width:5, height:20, color:YEL});
    pg.drawText(pdfSafe(t.toUpperCase()), {x:M+12, y:y-11.5, size:10, font:FB, color:rgb(1,1,1)});
    y -= 26;
  };
  const LW = 150;
  const row = (label, val) => {
    const v = Array.isArray(val) ? val.join(', ') : val;
    if(!trim(v)) return;
    const lines = wrap(v, F, 10, CW - LW - 8), lab = wrap(label, FB, 8.5, LW - 6);
    const h = Math.max(lines.length*13, lab.length*11) + 7;
    need(h);
    lab.forEach((l,i) => pg.drawText(l, {x:M+4, y:y-10-i*11, size:8.5, font:FB, color:MUT}));
    lines.forEach((l,i) => pg.drawText(l, {x:M+LW, y:y-10-i*13, size:10, font:F, color:INK}));
    y -= h;
    pg.drawLine({start:{x:M, y:y+3}, end:{x:M+CW, y:y+3}, thickness:.5, color:LINE});
  };
  const para = txt => {
    wrap(txt||'—', F, 10.5, CW - 8).forEach(l => { need(15); pg.drawText(l, {x:M+4, y:y-11, size:10.5, font:F, color:INK}); y -= 14.5; });
    y -= 4;
  };

  // ----- espinha de peixe (Ishikawa) -----
  function drawFish(){
    if(!ishAny(a)) return;
    section('Espinha de peixe (Ishikawa)');
    const ish = ishOf(a), headW = 92, sx1 = M + CW - headW, colW = (sx1 - M)/3, LH = 9.5, MAXL = 12;
    const linesOf = ([k,l]) => { const out = []; (ish[k]||[]).forEach(c => { const isRoot = a.rootCause === `${l}: ${c}`; wrap('• '+c, isRoot?FB:F, 7.5, colW-24).forEach((t,i) => out.push({t: i ? '  '+t : t, r:isRoot})); }); if(out.length > MAXL){ out.length = MAXL; out[MAXL-1] = {t:'…', r:false}; } return out.length ? out : [{t:'—', r:false, m:true}]; };
    const L = ISH.map(linesOf);
    const hTop = Math.max(...L.slice(0,3).map(x => x.length)) * LH + 34, hBot = Math.max(...L.slice(3).map(x => x.length)) * LH + 34;
    need(hTop + hBot + 16);
    const top = y, spY = top - hTop, bot = spY - hBot;
    pg.drawLine({start:{x:M, y:spY}, end:{x:sx1, y:spY}, thickness:2.5, color:DARK});
    pg.drawRectangle({x:sx1, y:spY-20, width:headW, height:40, color:YEL});
    const ht = 'ACIDENTE'; pg.drawText(ht, {x:sx1 + (headW - FB.widthOfTextAtSize(ht, 11))/2, y:spY+1, size:11, font:FB, color:rgb(1,1,1)});
    const nt = pdfSafe(occNum(o) ? 'Nº '+occNum(o) : ''); if(nt) pg.drawText(nt, {x:sx1 + (headW - F.widthOfTextAtSize(nt, 8))/2, y:spY-12, size:8, font:F, color:rgb(1,1,1)});
    ISH.forEach(([k,l], i) => {
      const upper = i < 3, cx = M + (i%3)*colW, lab = pdfSafe(l.toUpperCase());
      const by = upper ? top - 16 : bot;                  // caixa do M
      pg.drawRectangle({x:cx+4, y:by, width:colW-14, height:15, color:DARK});
      pg.drawText(lab, {x:cx+9, y:by+4.5, size:8, font:FB, color:rgb(1,1,1)});
      pg.drawLine({start:{x:cx+colW-10, y: upper ? by : by+15}, end:{x:cx+colW-1, y:spY}, thickness:1.4, color:DARK});
      let ly = upper ? by - 10 : spY - 12;
      L[i].forEach(z => { pg.drawText(z.t, {x:cx+8, y:ly, size:7.5, font: z.r ? FB : F, color: z.r ? YEL : z.m ? MUT : INK}); ly -= LH; });
    });
    y = bot - 8;
    if(a.rootCause) row('Causa raiz', a.rootCause);
  }

  // ----- cabeçalho -----
  newPage();
  pg.drawRectangle({x:0, y:H-96, width:W, height:90, color:DARK});
  const OX = pdfOwlHeader(pg, await pdfOwl(doc), H, M, rgb);
  pg.drawText(pdfSafe(company || APP_NAME), {x:M+OX, y:H-34, size:10, font:F, color:PALE});
  pg.drawText('RELATÓRIO DE OCORRÊNCIA', {x:M+OX, y:H-58, size:19, font:FB, color:rgb(1,1,1)});
  pg.drawText(pdfSafe(`${o.eventType||''}  ·  ${o.status||''}`), {x:M+OX, y:H-80, size:10, font:F, color:rgb(.85,.86,.88)});
  const nTxt = pdfSafe(occNum(o) ? 'Nº '+occNum(o) : '');
  if(nTxt){ const nw = FB.widthOfTextAtSize(nTxt, 20); pg.drawRectangle({x:W-M-nw-20, y:H-72, width:nw+20, height:32, color:YEL}); pg.drawText(nTxt, {x:W-M-nw-10, y:H-62, size:20, font:FB, color:rgb(1,1,1)}); }
  y = H - 112;

  section('Identificação');
  row('Data e hora', `${fmtDate(o.eventDate)}${o.eventTime?' às '+o.eventTime:''}${a.weekDay?' ('+a.weekDay+')':''}`);
  row('Unidade', nameOf('units',o.unitId));
  row('Setor', nameOf('workSectors',o.workSectorId));
  row('Local exato', o.exactLocation);
  row('Pessoa envolvida', o.personInvolved);
  row('Equipamento envolvido', o.equipmentInvolved);
  if(o.fleetVehicleId){ const v = byId('fleetVehicles', o.fleetVehicleId); row('Veículo da frota', v ? `${v.identifier||v.type||''} ${v.plate||''}` : ''); }
  row('Testemunhas', o.witnesses);

  section('Descrição do evento');
  para(o.description);

  section('Lesão e atendimento');
  row('Houve lesão?', o.hadInjury);
  row('Descrição da lesão', o.injuryDescription);
  row('Primeiros socorros', [o.firstAid, o.firstAidDetails].filter(Boolean).join(' · '));
  row('Atendimento médico', [o.medicalCare, o.medicalCareDetails].filter(Boolean).join(' · '));

  AD.forEach(([t, fs]) => {
    if(t === 'Ações corretivas') drawFish();
    const rows = adRows(a, fs, ['occurrenceNumber','weekDay']);
    if(!rows.length) return;
    section(t);
    rows.forEach(([l,v]) => row(l, v));
  });
  { const whys = LEGACY_WHYS.map(k => a[k]).filter(Boolean);
    if(whys.length){ section('Análise dos 5 porquês (registro anterior)'); whys.forEach((w,i) => row(`${i+1}º Por quê?`, w)); if(a.conditionWhy1) row('Por que a condição existia?', a.conditionWhy1); } }

  // ----- fotos -----
  const fotos = (o.media||[]).filter(m => /^data:image\/(jpe?g|png)/i.test(m.url||''));
  if(fotos.length){
    section(`Fotos (${fotos.length})`);
    const gap = 12, cw = (CW - gap)/2, chMax = 230;
    for(let i=0; i<fotos.length; i+=2){
      const imgs = [];
      for(const m of fotos.slice(i,i+2)){
        try{ const bytes = Uint8Array.from(atob(m.url.split(',')[1]), c => c.charCodeAt(0)); imgs.push(/png/i.test(m.url.slice(0,20)) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes)); }catch(e){}
      }
      if(!imgs.length) continue;
      const dims = imgs.map(im => im.scaleToFit(cw, chMax)); const rh = Math.max(...dims.map(d=>d.height));
      need(rh + 10);
      imgs.forEach((im,j) => { const d = dims[j]; pg.drawImage(im, {x:M + j*(cw+gap) + (cw-d.width)/2, y:y-d.height, width:d.width, height:d.height}); });
      y -= rh + 12;
    }
  }

  // ----- assinaturas -----
  need(110); y -= 18;
  pg.drawText('ASSINATURAS', {x:M, y:y, size:9, font:FB, color:MUT}); y -= 58;
  const sw = (CW - 2*20)/3;
  ['Colaborador envolvido','Supervisor / gestor','Técnico de segurança'].forEach((t,i) => {
    const x = M + i*(sw+20);
    pg.drawLine({start:{x, y}, end:{x:x+sw, y}, thickness:.8, color:INK});
    pg.drawText(pdfSafe(t), {x, y:y-12, size:8.5, font:F, color:MUT});
  });

  // ----- rodapé -----
  const pages = doc.getPages(), gen = pdfSafe(`Gerado pelo ${APP_NAME} ${VERSION} em ${new Date().toLocaleString('pt-BR')}`);
  pages.forEach((p,i) => {
    p.drawLine({start:{x:M, y:30}, end:{x:W-M, y:30}, thickness:.5, color:LINE});
    p.drawText(gen, {x:M, y:18, size:7.5, font:F, color:MUT});
    const pt = `Página ${i+1} de ${pages.length}`; p.drawText(pdfSafe(pt), {x:W-M-F.widthOfTextAtSize(pdfSafe(pt),7.5), y:18, size:7.5, font:F, color:MUT});
  });
  return await doc.saveAsBase64();
}
function occFileName(o){
  const n = occNum(o).replace('/','-') || fmtDate(o.eventDate).replace(/\//g,'-');
  const pes = trim(o.personInvolved).split(/\s+/)[0] || '';
  return `Ocorrencia_${n}${pes?'_'+pes:''}.pdf`.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w.\-]/g,'_');
}
/* ---------- compartilhar um PDF (base64) ---------- */
async function sharePdfB64(b64, name, title, text){
  const C = window.Capacitor;
  if(C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Filesystem && C.Plugins.Share){
    const w = await C.Plugins.Filesystem.writeFile({path:name, directory:'CACHE', data:b64});
    await C.Plugins.Share.share({title, text, files:[w.uri], dialogTitle:'Enviar PDF'});
    return;
  }
  const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], {type:'application/pdf'});
  const file = typeof File==='function' ? new File([blob], name, {type:'application/pdf'}) : null;
  if(file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({title, text, files:[file]}); }
  else{ const u = document.createElement('a'); u.href = URL.createObjectURL(blob); u.download = name; document.body.appendChild(u); u.click(); setTimeout(()=>{ URL.revokeObjectURL(u.href); u.remove(); }, 1500); toast('PDF baixado'); }
}

async function sendOccPDF(o, btn){
  const old = btn ? btn.innerHTML : '';
  if(btn){ btn.disabled = true; btn.textContent = 'Gerando PDF…'; }
  try{
    const b64 = await occPDF(o), name = occFileName(o), text = occSummaryText(o), title = occLabel(o);
    const C = window.Capacitor;
    if(C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Filesystem && C.Plugins.Share){
      const w = await C.Plugins.Filesystem.writeFile({path:name, directory:'CACHE', data:b64});
      await C.Plugins.Share.share({title, text, files:[w.uri], dialogTitle:'Enviar ocorrência'});
    }else{
      const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], {type:'application/pdf'});
      const file = typeof File==='function' ? new File([blob], name, {type:'application/pdf'}) : null;
      if(file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({title, text, files:[file]}); }
      else{ const u = document.createElement('a'); u.href = URL.createObjectURL(blob); u.download = name; document.body.appendChild(u); u.click(); setTimeout(()=>{ URL.revokeObjectURL(u.href); u.remove(); }, 1500); toast('PDF baixado'); }
    }
    o.lastSentAt = nowISO(); upsert('occurrences', o);
  }catch(e){ if(!/cancel|abort/i.test(e.message||e.name||'')) toast('Não foi possível gerar o PDF: '+(e.message||e)); }
  finally{ if(btn){ btn.disabled = false; btn.innerHTML = old; } }
}
function ishView(a){
  if(!ishAny(a)) return '';
  const ish = ishOf(a);
  const box = ([k,l]) => { const c = ish[k]||[]; return `<div class="fish-m"><b>${esc(l)}</b>${c.length ? `<ul>${c.map(x => `<li class="${a.rootCause===`${l}: ${x}`?'root':''}">${esc(x)}</li>`).join('')}</ul>` : '<span class="none">—</span>'}</div>`; };
  return `<h2>Espinha de peixe (Ishikawa)</h2>
    <div class="fish"><div class="fish-row">${ISH.slice(0,3).map(box).join('')}</div><div class="fish-spine"><i></i><span>ACIDENTE</span></div><div class="fish-row">${ISH.slice(3).map(box).join('')}</div></div>
    ${a.rootCause ? `<div class="panel" style="border-left:7px solid var(--red);margin-top:10px"><b>Causa raiz:</b> ${esc(a.rootCause)}</div>` : ''}`;
}
VIEWS.occ = (r) => {
  const o = byId('occurrences', r.id);
  if(!o) return {title:'Ocorrência', html:'<div class="empty e-nf">Ocorrência não encontrada.</div>'};
  const a = o.accidentDetails || {};
  const whys = LEGACY_WHYS.map(k=>a[k]).filter(Boolean);
  const secs = AD.map(([t,fs]) => {
    const rows = adRows(a, fs).map(([l,v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('');
    return (t==='Ações corretivas' ? ishView(a) : '') + (rows ? `<h2>${esc(t)}</h2><div class="panel"><dl class="dl">${rows}</dl></div>` : '');
  }).join('');
  const just = r.justSaved;
  return { title: occNum(o) ? 'Nº '+occNum(o) : occLabel(o), html:`
    ${just ? `<div class="panel stack" style="border-left:7px solid var(--ok);margin-bottom:12px"><div><b>${esc(occLabel(o))} registrada.</b></div><div class="small muted">Envie agora o resumo e o PDF completo por WhatsApp ou e-mail.</div><button class="btn primary full" id="sendnow">${icon('share-2')} Enviar agora</button></div>` : ''}
    <div class="panel stack">
      <div class="row">${occIcon(o.eventType)}<span class="title grow">${esc(o.personInvolved||'Pessoa não informada')}</span>${occStatusChip(o.status)}</div>
      <div class="small muted">${fmtDate(o.eventDate)} ${esc(o.eventTime||'')} · ${esc(o.exactLocation||'')} · ${esc(nameOf('workSectors',o.workSectorId)||nameOf('units',o.unitId))}</div>
      <p style="margin:0">${esc(o.description||'Sem descrição.')}</p>
      ${mediaHTML(o.media)}
    </div>
    <div class="actions" style="margin-top:12px">
      <button class="btn primary" id="sendpdf">${icon('share-2')} Enviar PDF + resumo</button>
      <button class="btn" id="edit"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></svg> Editar / investigar</button>
      <button class="btn" id="share"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg> Só o resumo (texto)</button>
    </div>
    ${o.lastSentAt ? `<p class="small muted" style="margin:6px 0 0">Último envio: ${fmtDateTime(o.lastSentAt)}</p>` : ''}
    <div class="field" style="margin-top:12px"><label class="lbl" for="qs">Status</label>${sel('qs', o.status, OCC_STATUS, false).replace('<select','<select id="qs"')}</div>
    <h2>Lesão e atendimento</h2>
    <div class="panel"><dl class="dl">
      <dt>Houve lesão?</dt><dd>${esc(o.hadInjury||'—')}</dd>
      ${o.injuryDescription?`<dt>Lesão</dt><dd>${esc(o.injuryDescription)}</dd>`:''}
      <dt>Primeiros socorros</dt><dd>${esc(o.firstAid||'—')}${o.firstAidDetails?' · '+esc(o.firstAidDetails):''}</dd>
      <dt>Atendimento médico</dt><dd>${esc(o.medicalCare||'—')}${o.medicalCareDetails?' · '+esc(o.medicalCareDetails):''}</dd>
      ${o.equipmentInvolved?`<dt>Equipamento</dt><dd>${esc(o.equipmentInvolved)}</dd>`:''}
      ${o.witnesses?`<dt>Testemunhas</dt><dd>${esc(o.witnesses)}</dd>`:''}
    </dl></div>
    ${whys.length ? `<h2>Análise dos 5 porquês (registro anterior)</h2><div class="panel"><ol class="why">${whys.map(w=>`<li>${esc(w)}</li>`).join('')}</ol>${a.conditionWhy1?`<p class="small"><b>Condição:</b> ${esc(a.conditionWhy1)}</p>`:''}</div>` : ''}
    ${secs}
    <div style="margin-top:22px"><button class="btn danger full" id="del"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg> Excluir ocorrência</button></div>
  `, after(){
    $('#edit').onclick = () => go('occForm', {id:o.id});
    $('#share').onclick = () => shareText(occLabel(o), occSummaryText(o).replace(/\n\n_Relatório completo em PDF anexo._$/, ''));
    $('#sendpdf').onclick = ev => sendOccPDF(o, ev.currentTarget);
    $('#sendnow') && ($('#sendnow').onclick = ev => { r.justSaved = false; sendOccPDF(o, ev.currentTarget); });
    $('#qs').onchange = ev => { o.status = ev.target.value; upsert('occurrences', o); logHist('Ocorrência editada', `${o.id} · status ${o.status}`); toast('Status atualizado'); render(); };
    $('#del').onclick = () => { if(confirmDo('Excluir esta ocorrência? Isso não pode ser desfeito.')){ removeItem('occurrences', o.id); logHist('Exclusão', 'Ocorrência '+fmtDate(o.eventDate)); toast('Ocorrência excluída'); goBack(); } };
  }};
};

async function compressImage(file, max=1100, q=0.62){
  const url = await new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=rej; fr.readAsDataURL(file); });
  const img = await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=url; });
  const k = Math.min(1, max/Math.max(img.width,img.height));
  const c = document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const out = c.toDataURL('image/jpeg', q);
  return {name:file.name||'foto.jpg', type:'image/jpeg', size:Math.round(out.length*0.75), url:out};
}
VIEWS.occForm = (r) => {
  const isNew = !r.id;
  const base = isNew ? {id:genId('OCO'), clientId:S.clients[0]?.id||'CLI-1', eventType:'ACIDENTE', status:'ANÁLISE PRELIMINAR', eventDate:today(), eventTime:new Date().toTimeString().slice(0,5), unitId:S.units[0]?.id||'', workSectorId:'', exactLocation:'', personInvolved:'', description:'', equipmentInvolved:'', fleetVehicleId:'', witnesses:'', hadInjury:'', injuryDescription:'', firstAid:'', firstAidDetails:'', medicalCare:'', medicalCareDetails:'', media:[], documents:[], failedAttachments:[], uploadStatus:'CONCLUÍDO', accidentDetails:{}} : byId('occurrences', r.id);
  const dKey = draftKeyOf(r);
  if(!r.draft){
    const saved = DRAFTS[dKey];
    if(saved && saved.o){ r.draft = JSON.parse(JSON.stringify(saved.o)); r.restoredAt = saved.savedAt; }
    else r.draft = JSON.parse(JSON.stringify(base));
  }
  const o = r.draft; const a = o.accidentDetails || (o.accidentDetails = {});
  const ws = (S.workSectors||[]).filter(w => !o.unitId || w.unitId===o.unitId).map(w=>({v:w.id,l:w.name}));
  const people = (S.collaborators||[]).filter(c=>c.active!==false).map(c=>`<option value="${esc(c.name)}">`).join('');
  const adField = ([k,l,tp,opts]) => {
    const n = 'ad.'+k, v = a[k] ?? '';
    if(k==='classCode') return fld(l, tagsHTML(n, [].concat(a[k]||[]).map(codeFull), opts));
    if(k==='damagedEquipment') return `<div id="dmgeq" class="${a.equipmentDamage==='SIM' || trim(v) ? '' : 'hidden'}">${fld(l, inp(n, v, 'text', 'placeholder="Ex.: mesa de corte, ponte rolante"'))}</div>`;
    if(tp==='ppe') return fld(l, tagsHTML(n, a[k], PPE_LIST));
    if(tp==='tags') return fld(l, tagsHTML(n, a[k], opts));
    if(tp==='sel') return fld(l, sel(n, v, opts));
    if(tp==='yn') return fld(l, sel(n, v, YN));
    if(tp==='area') return fld(l, ta(n, v));
    if(tp==='date') return fld(l, inp(n, v, 'date'));
    if(tp==='num') return fld(l, inp(n, v, 'text', 'inputmode="numeric"'));
    return fld(l, inp(n, v));
  };
  const filled = fs => fs.some(([k]) => { const v=a[k]; return Array.isArray(v)?v.length:trim(v); });
  const ish = ishOf(a);
  const rootOpts = () => ISH.flatMap(([k,l]) => (ish[k]||[]).map(c => `${l}: ${c}`));
  const oldWhys = LEGACY_WHYS.map(k=>a[k]).filter(Boolean);
  const ishForm = `<details class="sec" ${ishAny(a)?'open':''}><summary>Espinha de peixe (Ishikawa)</summary><div class="in" id="ishbox">
    <p class="small muted" style="margin:0 0 10px">Para cada M, marque o que contribuiu para o acidente (ou adicione outra causa). No fim, escolha a <b>causa raiz</b>: a principal, que se for eliminada evita que o acidente se repita.</p>
    ${ISH.map(([k,l,h,sug]) => fld(`${l} · ${h}`, tagsHTML('ish.'+k, ish[k]||[], sug))).join('')}
    <div class="field" style="border-top:2px solid var(--red);padding-top:10px"><label class="lbl" for="ishroot">Causa raiz</label>${sel('ish.root', a.rootCause||'', rootOpts()).replace('<select','<select id="ishroot"')}</div>
    ${oldWhys.length ? `<p class="small muted" style="margin:10px 0 0">Esta ocorrência tem os 5 porquês do registro anterior. Eles continuam guardados e aparecem na tela e no PDF.</p>` : ''}
  </div></details>`;
  return { title: isNew ? 'Registrar ocorrência' : 'Editar ocorrência', html:`
  ${r.restoredAt ? `<div class="draftbar" role="status"><span class="grow"><b>Continuando de onde você parou</b><br><span class="small">O que foi preenchido em ${esc(fmtDateTime(r.restoredAt))} foi recuperado.</span></span><button class="btn" type="button" id="draftdiscard">Descartar e começar de novo</button></div>` : ''}
  <p class="small muted" style="margin:0 0 10px">${isNew ? `Esta ocorrência vai receber o <b>Nº ${esc(nextOccNumber(occYear(o)))}</b> ao salvar.` : (occNum(o) ? `Ocorrência <b>Nº ${esc(occNum(o))}</b>` : '')}</p>
  <form id="f" autocomplete="off">
    <fieldset><legend>O que aconteceu</legend>
      <div class="grid2">${fld('Tipo', sel('eventType', o.eventType, ['ACIDENTE','INCIDENTE'], false))}${fld('Status', sel('status', o.status, OCC_STATUS, false))}</div>
      <div class="grid2">${fld('Data', inp('eventDate', o.eventDate, 'date', 'required'))}${fld('Hora', inp('eventTime', o.eventTime, 'time'))}</div>
      ${fld('Unidade', sel('unitId', o.unitId, (S.units||[]).map(u=>({v:u.id,l:u.name}))))}
      ${fld('Setor', sel('workSectorId', o.workSectorId, ws))}
      ${fld('Local exato', inp('exactLocation', o.exactLocation, 'text', 'placeholder="Ex.: máquina, corredor, área"'))}
      ${fld('Pessoa envolvida', inp('personInvolved', o.personInvolved, 'text', 'list="people"'))}<datalist id="people">${people}</datalist>
      ${fld('Descrição', ta('description', o.description).replace('<textarea','<textarea required'))}
      ${fld('Equipamento envolvido', inp('equipmentInvolved', o.equipmentInvolved))}
      ${(S.fleetVehicles||[]).length ? fld('Veículo da frota envolvido', sel('fleetVehicleId', o.fleetVehicleId, S.fleetVehicles.map(v=>({v:v.id,l:`${v.identifier||v.type||''} ${v.plate||''}`.trim()})))) : ''}
      ${fld('Testemunhas', inp('witnesses', o.witnesses))}
    </fieldset>
    <fieldset><legend>Lesão e atendimento</legend>
      ${fld('Houve lesão?', sel('hadInjury', o.hadInjury, ['SIM','NÃO','NÃO CONFIRMADO']))}
      ${fld('Descrição da lesão', inp('injuryDescription', o.injuryDescription))}
      <div class="grid2">${fld('Primeiros socorros?', sel('firstAid', o.firstAid, ['SIM','NÃO','NÃO INFORMADO']))}${fld('Atendimento médico?', sel('medicalCare', o.medicalCare, ['SIM','NÃO','NÃO INFORMADO']))}</div>
      ${fld('Detalhes dos primeiros socorros', inp('firstAidDetails', o.firstAidDetails))}
      ${fld('Detalhes do atendimento médico', inp('medicalCareDetails', o.medicalCareDetails))}
    </fieldset>
    <fieldset><legend>Fotos</legend>
      <div id="media">${mediaHTML(o.media, true)}</div>
      <label class="btn full" style="margin-top:8px">${icon('image-plus')} Adicionar fotos<input type="file" accept="image/*" multiple id="addphoto" class="hidden"></label>
      <p class="small muted" style="margin:6px 0 0">Até 4 fotos. Elas são reduzidas para caber na sincronização.</p>
    </fieldset>
    <h2>Investigação</h2>
    <p class="small muted" style="margin-top:-4px">Preencha o que souber agora. Dá para completar depois.</p>
    ${AD.map(([t,fs]) => (t==='Ações corretivas' ? ishForm : '') + `<details class="sec" ${filled(fs)?'open':''}><summary>${esc(t)}</summary><div class="in">${fs.map(adField).join('')}</div></details>`).join('')}
    <div class="sticky-save"><button class="btn primary full" type="submit">${isNew?'Registrar ocorrência':'Salvar alterações'}</button><p class="drafthint" id="drafthint" aria-live="polite">${r.restoredAt ? 'Rascunho guardado neste aparelho' : 'O que você preencher fica guardado neste aparelho até salvar'}</p></div>
  </form>`, after(){
    const f = $('#f');
    bindTagAdders(f);
    const collect = () => {
      const fd = new FormData(f);
      ['eventType','status','eventDate','eventTime','unitId','workSectorId','exactLocation','personInvolved','description','equipmentInvolved','fleetVehicleId','witnesses','hadInjury','injuryDescription','firstAid','firstAidDetails','medicalCare','medicalCareDetails'].forEach(k => { if(f.elements[k]) o[k] = fd.get(k) ?? ''; });
      AD.forEach(([,fs]) => fs.forEach(([k,,tp]) => { a[k] = (tp==='tags' || tp==='ppe') ? fd.getAll('ad.'+k) : (fd.get('ad.'+k) ?? ''); }));
      a.ishikawa = Object.fromEntries(ISH.map(([k]) => [k, fd.getAll('ish.'+k)]));
      a.rootCause = fd.get('ish.root') ?? '';
    };
    const dmg = f.elements['ad.equipmentDamage'];
    if(dmg) dmg.onchange = () => $('#dmgeq').classList.toggle('hidden', dmg.value !== 'SIM' && !trim(f.elements['ad.damagedEquipment'].value));
    const refreshRoot = () => {
      const rs = $('#ishroot'), cur = rs.value;
      const opts = ISH.flatMap(([k,l]) => [...f.querySelectorAll(`input[name="ish.${k}"]:checked`)].map(i => `${l}: ${i.value}`));
      rs.innerHTML = '<option value="">—</option>' + opts.map(v => `<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(v)}</option>`).join('');
      if(cur && !opts.includes(cur)) rs.value = '';
    };
    $('#ishbox').addEventListener('change', ev => { if(ev.target.id !== 'ishroot') refreshRoot(); });
    $('#ishbox').addEventListener('click', ev => { if(ev.target.closest('[data-addtag]')) setTimeout(refreshRoot, 0); });
    f.unitId.onchange = () => { f.workSectorId.innerHTML = '<option value="">—</option>'+(S.workSectors||[]).filter(w=>w.unitId===f.unitId.value).map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join(''); };
    f.personInvolved.onchange = () => {
      const c = (S.collaborators||[]).find(x => trim(x.name).toLowerCase()===trim(f.personInvolved.value).toLowerCase());
      if(c){ if(f.elements['ad.role'] && !f.elements['ad.role'].value) f.elements['ad.role'].value = c.role||''; if(f.elements['ad.registration'] && !f.elements['ad.registration'].value) f.elements['ad.registration'].value = c.registration||''; if(c.workSectorId && !f.workSectorId.value){ f.workSectorId.value = c.workSectorId; } }
    };
    const wireMedia = () => document.querySelectorAll('[data-rmmedia]').forEach(b => b.onclick = () => { o.media.splice(+b.dataset.rmmedia,1); $('#media').innerHTML = mediaHTML(o.media,true); wireMedia(); });
    wireMedia();
    /* rascunho automático: grava meio segundo depois de cada alteração */
    let changed = !!r.restoredAt, dTimer = null;
    const hint = t => { const h = $('#drafthint'); if(h) h.textContent = t; };
    const flush = (open) => { clearTimeout(dTimer); if(!changed) return; collect(); draftPut(dKey, o, open); };
    const autosave = () => { changed = true; clearTimeout(dTimer); dTimer = setTimeout(() => { if(DRAFT_FLUSH !== flush) return; collect(); draftPut(dKey, o, true); hint('Rascunho salvo às ' + new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})); }, 500); };
    DRAFT_FLUSH = flush;
    f.addEventListener('input', autosave);
    f.addEventListener('change', autosave);
    f.addEventListener('click', ev => { if(ev.target.closest('[data-addtag],[data-rmmedia]')) setTimeout(autosave, 0); });
    if(r.restoredAt){ draftPut(dKey, o, true); }   // reabre marcado como "em preenchimento"
    const dd = $('#draftdiscard');
    if(dd) dd.onclick = () => {
      if(!confirmDo('Apagar o que foi preenchido e começar de novo?')) return;
      DRAFT_FLUSH = null; clearTimeout(dTimer); draftDrop(dKey);
      replaceTop('occForm', r.id ? {id:r.id} : {}); toast('Rascunho descartado');
    };
    $('#addphoto').onchange = async ev => {
      const files = [...ev.target.files]; o.media = o.media || [];
      for(const file of files){ if(o.media.length >= 4){ toast('Limite de 4 fotos por ocorrência.'); break; } try{ o.media.push(await compressImage(file)); }catch(e){ toast('Não foi possível ler uma das imagens.'); } }
      $('#media').innerHTML = mediaHTML(o.media,true); wireMedia(); ev.target.value='';
      autosave();
    };
    f.onsubmit = ev => {
      ev.preventDefault(); collect();
      if(!a.weekDay) a.weekDay = weekDayOf(o.eventDate);
      const c = (S.collaborators||[]).find(x => trim(x.name).toLowerCase()===trim(o.personInvolved).toLowerCase());
      if(c) a.collaboratorId = c.id;
      if(!trim(a.occurrenceNumber)) a.occurrenceNumber = nextOccNumber(occYear(o));
      const size = JSON.stringify(o).length;
      if(size > 900000){ toast('A ocorrência ficou grande demais para sincronizar. Remova uma foto.'); return; }
      DRAFT_FLUSH = null; clearTimeout(dTimer); draftDrop(dKey);
      upsert('occurrences', o);
      logHist(isNew ? 'Ocorrência registrada' : 'Ocorrência editada', `Nº ${a.occurrenceNumber} · ${o.eventType} · ${o.exactLocation||''}`);
      toast(isNew ? `Ocorrência Nº ${a.occurrenceNumber} registrada` : 'Alterações salvas');
      if(isNew){ stack.pop(); stack.push({v:'occ', id:o.id, justSaved:true}); render(true); } else goBack();
    };
  }};
};


/* =====================================================================
   CADASTROS: unidades, setores, áreas e locais (mesmo estilo do SG-EPI)
   ===================================================================== */
const PLACE_LISTS_ALL = [
  {col:'units',       t:'Unidades / filiais',          ph:'Ex.: Fábrica Matriz',     pre:'UNI', hint:''},
  {col:'workSectors', t:'Setores de trabalho (SST)',   ph:'Ex.: Produção Temperado', pre:'WRK', parent:'units',   pf:'unitId',   hint:'Usados em ocorrências, riscos e colaboradores.'},
  {col:'sectors',     t:'Áreas da planta (extintores)', ph:'Ex.: Expedição',          pre:'SEC', parent:'units',   pf:'unitId',   hint:'Onde ficam os extintores.'},
  {col:'locations',   t:'Locais',                       ph:'Ex.: Corredor do forno',  pre:'LOC', parent:'sectors', pf:'sectorId', hint:'Pontos exatos dentro de cada área da planta.'},
];
const PLACE_LISTS = PLACE_LISTS_ALL.filter(L => ['units','workSectors'].includes(L.col));
function placeUsage(col, id){
  const n = (c, f) => (S[c]||[]).filter(x => x[f] === id).length;
  const parts = [];
  const add = (v, one, many) => { if(v) parts.push(`${v} ${v===1 ? one : many}`); };
  if(col==='units'){ add(n('workSectors','unitId') + n('sectors','unitId'), 'setor/área', 'setores/áreas'); add(n('extinguishers','unitId'), 'extintor', 'extintores'); add(n('occurrences','unitId'), 'ocorrência', 'ocorrências'); }
  if(col==='workSectors'){ add(n('occurrences','workSectorId'), 'ocorrência', 'ocorrências'); add(n('riskRecords','workSectorId'), 'risco', 'riscos'); add(n('collaborators','workSectorId'), 'colaborador', 'colaboradores'); }
  if(col==='sectors'){ add(n('extinguishers','sectorId'), 'extintor', 'extintores'); add(n('locations','sectorId'), 'local', 'locais'); }
  if(col==='locations'){ add(n('extinguishers','locationId'), 'extintor', 'extintores'); }
  return parts;
}
const placeChildren = (col, id) => col==='units' ? (S.workSectors||[]).filter(x => x.unitId===id).length + (S.sectors||[]).filter(x => x.unitId===id).length : col==='sectors' ? (S.locations||[]).filter(x => x.sectorId===id).length : 0;
VIEWS.places = (r) => {
  const row = (L, x) => {
    const ed = r.edit === x.id, use = placeUsage(L.col, x.id), par = L.parent ? nameOf(L.parent, x[L.pf]) : '';
    if(ed) return `<div class="lrow editing"><input type="text" data-in value="${esc(x.name)}" aria-label="Novo nome"><button class="btn primary" data-save="${L.col}">Salvar</button><button class="ib" data-cancel aria-label="Cancelar" title="Cancelar">${icon('x','i22')}</button></div>`;
    return `<div class="lrow"><span class="nm">${esc(x.name)}<span class="ct">${esc([par, use.join(' · ') || 'Sem uso'].filter(Boolean).join(' · '))}</span></span><button class="ib" data-ed="${x.id}" aria-label="Editar ${esc(x.name)}" title="Editar">${icon('pencil','i22')}</button><button class="ib del" data-del="${L.col}|${x.id}" aria-label="Excluir ${esc(x.name)}" title="Excluir">${icon('trash-2','i22')}</button></div>`;
  };
  const sorted = L => [...(S[L.col]||[])].sort((a,b) => (L.parent ? nameOf(L.parent, a[L.pf]).localeCompare(nameOf(L.parent, b[L.pf]), 'pt-BR') : 0) || String(a.name).localeCompare(String(b.name), 'pt-BR'));
  return { title:'Unidades, setores e locais', html:`
    ${PLACE_LISTS.map((L, li) => { const parents = L.parent ? [...(S[L.parent]||[])].sort((a,b) => String(a.name).localeCompare(String(b.name),'pt-BR')) : []; return `
    <section class="lcard">
      <header><h3>${li+1}. ${esc(L.t)}</h3><button class="addbtn" data-add="${L.col}" aria-label="Adicionar em ${esc(L.t)}">+</button></header>
      <div class="lrows">
        ${L.hint ? `<p class="small muted" style="margin:0 4px">${esc(L.hint)}</p>` : ''}
        ${r.add === L.col ? (L.parent && !parents.length ? `<p class="small" style="margin:4px">Cadastre primeiro ${L.parent==='units' ? 'uma unidade' : 'uma área da planta'}.</p>` : `<div class="lrow editing" style="flex-wrap:wrap">${L.parent && parents.length > 1 ? `<select data-par aria-label="${L.parent==='units'?'Unidade':'Área'}" style="flex:1 1 100%;min-height:42px">${parents.map(p => `<option value="${p.id}" ${p.id===r.lastPar?.[L.col]?'selected':''}>${esc(p.name)}</option>`).join('')}</select>` : ''}<input type="text" data-in placeholder="${esc(L.ph)}" aria-label="Nome"><button class="btn primary" data-save="${L.col}">Adicionar</button><button class="ib" data-cancel aria-label="Cancelar" title="Cancelar">${icon('x','i22')}</button></div>`) : ''}
        ${sorted(L).map(x => row(L, x)).join('') || (r.add === L.col ? '' : '<p class="small muted" style="margin:6px 4px">Nenhum item. Toque em + para adicionar.</p>')}
      </div>
    </section>`; }).join('')}
    <p class="small muted">Renomear não mexe nos registros: ocorrências, extintores e riscos continuam ligados ao mesmo item, já com o nome novo. Áreas da planta e locais dos extintores ficam no SGST - Documentos, e é lá que se exclui um cadastro.</p>`,
  after(){
    const Lof = c => PLACE_LISTS.find(x => x.col === c);
    document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { r.add = b.dataset.add; r.edit = null; render(); });
    document.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { r.edit = b.dataset.ed; r.add = null; render(); });
    document.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => { r.edit = null; r.add = null; render(); });
    const i0 = $('[data-in]');
    if(i0){ i0.focus(); i0.onkeydown = ev => { if(ev.key==='Enter'){ ev.preventDefault(); $('[data-save]').click(); } if(ev.key==='Escape'){ r.edit = null; r.add = null; render(); } }; }
    document.querySelectorAll('[data-save]').forEach(b => b.onclick = () => {
      const L = Lof(b.dataset.save), v = trim($('[data-in]').value); if(!v) return toast('Digite o nome.');
      if(r.edit){
        const x = byId(L.col, r.edit);
        if((S[L.col]||[]).some(o => o.id !== x.id && (!L.parent || o[L.pf] === x[L.pf]) && trim(o.name).toLowerCase() === v.toLowerCase())) return toast(`"${v}" já existe.`);
        const old = x.name; x.name = v; upsert(L.col, x); logHist('Cadastro', `${L.t}: "${old}" renomeado para "${v}"`); toast('Nome alterado');
      }else{
        const parents = L.parent ? (S[L.parent]||[]) : [];
        const pid = L.parent ? ($('[data-par]')?.value || parents[0]?.id) : null;
        if(L.parent && !pid) return toast('Cadastre o item de cima primeiro.');
        if((S[L.col]||[]).some(o => (!L.parent || o[L.pf] === pid) && trim(o.name).toLowerCase() === v.toLowerCase())) return toast(`"${v}" já existe.`);
        const item = {id:genId(L.pre), name:v}; if(L.parent) item[L.pf] = pid; if(L.col==='units') item.clientId = S.clients[0]?.id || 'CLI-1';
        upsert(L.col, item); r.lastPar = {...(r.lastPar||{}), [L.col]:pid}; logHist('Cadastro', `${L.t}: ${v}`); toast('Adicionado');
      }
      r.edit = null; r.add = null; render();
    });
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      return toast('Para excluir, use o SGST - Documentos: lá aparecem também os extintores e riscos ligados a este item.');
      const [col, id] = b.dataset.del.split('|'), L = Lof(col), x = byId(col, id), kids = placeChildren(col, id), use = placeUsage(col, id);
      if(kids) return toast(col==='units' ? 'Esta unidade tem setores ou áreas. Exclua ou renomeie esses itens antes.' : 'Esta área tem locais cadastrados. Exclua os locais antes.');
      if(!confirmDo(use.length ? `"${x.name}" está em uso (${use.join(', ')}). Excluir mesmo assim? Esses registros ficam sem esse item.` : `Excluir "${x.name}"?`)) return;
      removeItem(col, id); logHist('Exclusão', `${L.t}: ${x.name}`); toast('Excluído'); render();
    });
  }};
};

/* =====================================================================
   CRUZ DA SEGURANÇA e placar de acidentes
   ===================================================================== */
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const ymLabel = ym => { const [y,m] = ym.split('-').map(Number); return `${MESES[m-1]} de ${y}`; };
const ymAdd = (ym, k) => { let [y,m] = ym.split('-').map(Number); m += k; while(m < 1){ m += 12; y--; } while(m > 12){ m -= 12; y++; } return `${y}-${String(m).padStart(2,'0')}`; };
const occDay = o => String(o.eventDate||'').slice(0,10);
/* acidente: com afastamento (dias perdidos/afastamento ou incapacitante/fatal) · sem afastamento (teve atendimento médico) · primeiros socorros */
function accClass(o){
  if(o.eventType !== 'ACIDENTE') return null;
  const a = o.accidentDetails || {}, cls = [].concat(a.classification||[]).join(' '), code = [].concat(a.classCode||[]).join(' ');
  if(/\bACA\b/.test(code)) return 'com';
  if(/\bASA\b/.test(code)) return 'sem';
  if((Number(a.absenceDays)||0) > 0 || (Number(a.lostDays)||0) > 0 || /Incapacitante(?! *não)|Fatal/i.test(cls.replace('Não incapacitante','')) || /3 a 15|Mais de 15|Permanente/.test(a.incapacity||'')) return 'com';
  if(o.medicalCare === 'SIM' || a.medicalPlaceType) return 'sem';
  return 'ps';
}
/* eventos do período: ocorrências + registros de risco (quase acidente, condição e ato inseguro) */
function safetyEvents(from, to, ws){
  const inWs = x => !ws || x.workSectorId === ws;
  const occ = (S.occurrences||[]).filter(o => inWs(o) && occDay(o) >= from && occDay(o) <= to);
  const rk = (S.riskRecords||[]).filter(x => inWs(x) && String(x.date||'') >= from && String(x.date||'') <= to);
  return {occ, rk};
}
function placar(from, to, ws){
  const {occ, rk} = safetyEvents(from, to, ws);
  const c = {com:0, sem:0, ps:0, quase:0, cond:0, ato:0};
  occ.forEach(o => { const k = accClass(o); if(k) c[k]++; else if(o.eventType === 'INCIDENTE') c.quase++; });
  rk.forEach(x => { if(x.type === 'Quase acidente') c.quase++; else if(x.type === 'Condição insegura') c.cond++; else if(/Ato inseguro/.test(x.type||'')) c.ato++; });
  c.acc = c.com + c.sem + c.ps; c.inc = c.quase + c.cond + c.ato; c.total = c.acc + c.inc;
  return c;
}
function dayStatus(ym, ws){
  const last = new Date(+ym.slice(0,4), +ym.slice(5,7), 0).getDate(), {occ, rk} = safetyEvents(ym+'-01', ym+'-31', ws), M = {};
  for(let d = 1; d <= last; d++){ const iso = `${ym}-${String(d).padStart(2,'0')}`; M[d] = {iso, k: iso > today() ? 'fut' : 'ok', acc:0, inc:0}; }
  occ.forEach(o => { const d = +occDay(o).slice(8,10); if(!M[d]) return; if(o.eventType==='ACIDENTE') M[d].acc++; else M[d].inc++; });
  rk.forEach(x => { if(x.type !== 'Quase acidente') return; const d = +String(x.date).slice(8,10); if(M[d]) M[d].inc++; });
  Object.values(M).forEach(v => { if(v.acc) v.k = 'acc'; else if(v.inc) v.k = 'inc'; });
  return {M, last};
}
const CRUZ_POS = (() => { const P = {}; let d = 1;
  [[4,1],[4,2]].forEach(([c0,row]) => { for(let i=0;i<3;i++) P[d++] = [c0+i, row, 1]; });
  [3,4].forEach(row => { for(let i=0;i<9;i++) P[d++] = [1+i, row, 1]; });
  [5,6].forEach(row => { for(let i=0;i<3;i++) P[d++] = [4+i, row, 1]; });
  P[31] = [4, 7, 3]; return P; })();
function cruzHTML(ym, ws, opts={}){
  const {M, last} = dayStatus(ym, ws), t = today();
  const cells = Object.entries(CRUZ_POS).map(([d, [c, row, span]]) => {
    d = +d; const v = M[d];
    if(!v) return `<div class="cz none" style="grid-column:${c}/span ${span};grid-row:${row}" aria-hidden="true"></div>`;
    const tip = v.k==='fut' ? 'dia futuro' : v.acc ? `${v.acc} acidente${v.acc>1?'s':''}${v.inc?` e ${v.inc} incidente${v.inc>1?'s':''}`:''}` : v.inc ? `${v.inc} incidente${v.inc>1?'s':''}` : 'sem ocorrência';
    return `<div class="cz k-${v.k}${v.iso===t?' today':''}" style="grid-column:${c}/span ${span};grid-row:${row}" title="${d}/${ym.slice(5,7)}: ${tip}"><b>${d}</b>${v.acc+v.inc > 1 ? `<small>${v.acc+v.inc}</small>` : ''}</div>`;
  }).join('');
  const lst = Object.values(M), past = lst.filter(v => v.k !== 'fut');
  const nAcc = lst.filter(v => v.k==='acc').length, nInc = lst.filter(v => v.k==='inc').length, nOk = past.filter(v => v.k==='ok').length;
  return `<div class="cruzwrap">
    ${opts.nav ? `<div class="cznav"><button class="ib" data-cm="-1" aria-label="Mês anterior" title="Mês anterior">${icon('chevron-left','i22')}</button><b>${esc(ymLabel(ym))}</b><button class="ib" data-cm="1" aria-label="Próximo mês" ${ym >= t.slice(0,7) ? 'disabled' : ''} title="Próximo mês">${icon('chevron-right','i22')}</button></div>` : ''}
    <div class="cruz" role="img" aria-label="Cruz da segurança de ${esc(ymLabel(ym))}: ${nOk} dias sem ocorrência, ${nInc} dias com incidente, ${nAcc} dias com acidente">${cells}</div>
    <div class="czleg"><span><i class="k-ok"></i>Sem ocorrência (${nOk})</span><span><i class="k-inc"></i>Incidente (${nInc})</span><span><i class="k-acc"></i>Acidente (${nAcc})</span></div>
  </div>`;
}
function placarHTML(c, cap=true){
  const R = [['com','Com afastamento','p-com'],['sem','Sem afastamento','p-sem'],['ps','Primeiros socorros','p-ps'],['quase','Quase acidente','p-quase'],['cond','Condição insegura','p-cond'],['ato','Ato inseguro','p-ato'],['acc','Total de acidentes','p-tot'],['inc','Total de incidentes','p-tot'],['total','Total geral','p-gt']];
  return `<table class="placar">${cap ? '<caption>Placar de acidentes</caption>' : ''}${R.map(([k,l,cl]) => `<tr class="${cl}"><th scope="row">${l}</th><td>${c[k]}</td></tr>`).join('')}</table>`;
}
function diasSemAcidente(){ const d = (S.occurrences||[]).filter(o => o.eventType==='ACIDENTE').map(occDay).filter(Boolean).sort().pop(); return d ? Math.max(0, -daysUntil(d)) : null; }

/* =====================================================================
   DASHBOARD E MODO APRESENTAÇÃO
   ===================================================================== */
const PERIODS = [['30d','30 dias'],['90d','3 meses'],['12m','12 meses'],['ano','Este ano']];
const nf = n => Number(n||0).toLocaleString('pt-BR');
const pct = (a,b) => b ? Math.round(a*100/b) : 0;
const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const toList = o => Object.entries(o).map(([l, v]) => ({l, v})).sort((a,b) => b.v - a.v || a.l.localeCompare(b.l, 'pt-BR'));
function periodFrom(p){ const d = new Date(today()+'T12:00:00'); if(p==='30d') d.setDate(d.getDate()-29); else if(p==='90d') d.setDate(d.getDate()-89); else if(p==='ano'){ d.setMonth(0); d.setDate(1); } else { d.setDate(1); d.setMonth(d.getMonth()-11); } return isoLocal(d); }
function hbars(list, cls='', max=8, fmt=nf){
  const top = list.filter(x => x.v > 0).slice(0, max); if(!top.length) return '<p class="muted small" style="margin:0">Sem registros no período.</p>';
  const m = Math.max(...top.map(x => x.v), 1);
  return `<div class="hb ${cls}">${top.map(x => `<div class="r"><span class="l" title="${esc(x.l)}">${esc(x.l)}</span><span class="v">${fmt(x.v)}</span><span class="t"><i style="width:${Math.max(1.5, x.v*100/m)}%"></i></span></div>`).join('')}</div>`;
}
function cols2(dd){
  const m = Math.max(...dd.months.map(x => Math.max(x.a, x.i)), 1), now = dd.t.slice(0,7), from = dd.from.slice(0,7);
  return `<div class="cols c2" role="img" aria-label="Acidentes e incidentes por mês: ${esc(dd.months.map(x => `${x.full} ${x.a} acidentes e ${x.i} incidentes`).join(', '))}">${dd.months.map(x => `<div class="c${x.key < from ? ' out' : ''}${x.key===now ? ' now' : ''}" title="${esc(x.full)}: ${x.a} acidente(s), ${x.i} incidente(s)"><div class="bw2"><div class="bw"><em>${x.a||''}</em><i class="ba" style="height:${x.a ? Math.max(2, x.a*100/m) : 0}%"></i></div><div class="bw"><em>${x.i||''}</em><i class="bi" style="height:${x.i ? Math.max(2, x.i*100/m) : 0}%"></i></div></div><span>${esc(x.label)}</span></div>`).join('')}</div>
  <div class="czleg" style="margin-top:8px"><span><i class="k-acc"></i>Acidentes</span><span><i class="k-inc"></i>Incidentes e quase acidentes</span></div>`;
}
const stat = (v, l, k='', txt=false) => `<div class="stat ${k}"><b class="${txt?'txt':''}">${txt ? esc(v) : v}</b><span>${esc(l)}</span></div>`;

function dashData(p, ws, ym){
  const from = periodFrom(p), t = today(), {occ, rk} = safetyEvents(from, t, ws);
  const acc = occ.filter(o => o.eventType==='ACIDENTE'), inc = occ.filter(o => o.eventType==='INCIDENTE');
  const pl = placar(from, t, ws);
  const lostDays = acc.reduce((s,o) => s + (Number(o.accidentDetails?.absenceDays)||0), 0);
  const months = [], base = new Date(t+'T12:00:00'); base.setDate(1);
  for(let k = 11; k >= 0; k--){ const d = new Date(base); d.setMonth(d.getMonth()-k); months.push({key:isoLocal(d).slice(0,7), label:d.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''), full:d.toLocaleDateString('pt-BR',{month:'long', year:'numeric'}), a:0, i:0}); }
  const all = safetyEvents(months[0].key+'-01', t, ws);
  all.occ.forEach(o => { const m = months.find(x => x.key === occDay(o).slice(0,7)); if(m){ if(o.eventType==='ACIDENTE') m.a++; else m.i++; } });
  all.rk.forEach(x => { if(x.type !== 'Quase acidente') return; const m = months.find(y => y.key === String(x.date).slice(0,7)); if(m) m.i++; });
  const bySec = {}, body = {}, causes = {};
  occ.forEach(o => { const n = nameOf('workSectors', o.workSectorId) || 'Sem setor'; bySec[n] = (bySec[n]||0) + 1; });
  acc.forEach(o => { [].concat(o.accidentDetails?.bodyParts||[]).forEach(b => body[b] = (body[b]||0) + 1); [].concat(o.accidentDetails?.interviewFactors||[]).forEach(b => causes[b] = (causes[b]||0) + 1); });
  return {p, ws, ym, from, t, wsName: ws ? nameOf('workSectors', ws) : '', periodName:(PERIODS.find(x=>x[0]===p)||['',''])[1], rangeLabel:`${fmtDate(from)} a ${fmtDate(t)}`,
    dias: diasSemAcidente(), acc:acc.length, inc:inc.length, pl, lostDays, months, bySec:toList(bySec), body:toList(body), causes:toList(causes),
    occOpen:(S.occurrences||[]).filter(o => isOpenOcc(o) && (!ws || o.workSectorId===ws)).length, cost:costData(from, t, ws, months)};
}

function dashSections(dd){
  const S2 = [], st = dd.wsName ? ' · setor '+dd.wsName : '';
  S2.push({id:'kpi', t:'O período em números', sub:`${dd.periodName}: ${dd.rangeLabel}${st}`, body:`<div class="kpis">
    ${kpiBox(dd.dias===null ? '—' : nf(dd.dias), 'Dias sem acidente', dd.dias===null ? 'nenhum acidente registrado' : 'desde o último acidente', 'info', 'shield-check')}
    ${kpiBox(nf(dd.acc), 'Acidentes', `${dd.pl.com} com afastamento`, dd.acc ? 'venc' : 'ok', 'siren')}
    ${kpiBox(nf(dd.pl.quase), 'Incidentes e quase acidentes', 'no período', dd.pl.quase ? 'warn' : 'ok', 'triangle-alert')}
    ${kpiBox(nf(dd.occOpen), 'Ocorrências em aberto', 'análise ou investigação pendente', dd.occOpen ? 'warn' : 'ok', 'clock')}
    ${kpiBox(nf(dd.lostDays), 'Dias de afastamento', 'somados no período', dd.lostDays ? 'venc' : 'ok', 'calendar-days')}
    ${kpiBox(dd.cost.total ? fmtRk(dd.cost.total) : '—', 'Custo dos acidentes', dd.cost.total ? 'estimado no período' : 'nenhum custo lançado', dd.cost.total ? 'info' : 'n', 'circle-dollar-sign')}</div>`});
  S2.push({id:'cruz', span:true, t:'Cruz da Segurança', sub:`${ymLabel(dd.ym)}${st} · cada quadrado é um dia do mês`, body:`<div class="czsplit">${cruzHTML(dd.ym, dd.ws, {nav:true})}${placarHTML(placar(dd.ym+'-01', dd.ym+'-31', dd.ws))}</div>`});
  S2.push({id:'placar', t:'Placar de acidentes', sub:`${dd.periodName}: ${dd.rangeLabel}${st}`, body:placarHTML(dd.pl, false)});
  S2.push({id:'custo', span:true, t:'Custo dos acidentes', sub:`${dd.periodName}: ${dd.rangeLabel}${st} · salário dos dias de afastamento + custo operacional`, body:costSection(dd)});
  S2.push({id:'custofunc', span:true, t:'Custo dos acidentes por funcionário', sub:`Funcionários acidentados no período${st}`, body:costPeopleSection(dd)});
  S2.push({id:'mes', t:'Acidentes e incidentes por mês', sub:'Últimos 12 meses'+st, body:cols2(dd)});
  S2.push({id:'setor', t:'Ocorrências por setor', sub:'Acidentes e incidentes no período', body:hbars(dd.bySec, 'blue')});
  S2.push({id:'corpo', t:'Partes do corpo atingidas', sub:'Acidentes do período', body:hbars(dd.body, 'red', 6) + (dd.causes.length ? `<p class="small muted" style="margin:14px 0 8px">Fatores apontados nas investigações</p>${hbars(dd.causes, 'warn', 5)}` : '')});
  return S2;
}

VIEWS.dash = (r) => {
  const p = r.p || '12m', ws = r.ws || '', ym = r.ym || today().slice(0,7);
  const dd = dashData(p, ws, ym), SS = dashSections(dd);
  const panel = x => `<section class="dpanel dp-${x.id}${x.span ? ' span2' : ''}"><header class="dph"><h3>${esc(x.t)}</h3><p class="lead">${esc(x.sub)}</p></header>${x.body}</section>`;
  return { title:'Dashboard', wide:true, html:`
    <div class="dhead"><div class="grow"><h2>${esc(S.company?.tradeName || S.company?.name || 'Segurança do trabalho')}</h2><div class="small muted">${esc(dd.rangeLabel)}${dd.wsName ? ' · '+esc(dd.wsName) : ''}</div></div>
      <button class="btn presbtn" id="present">${icon('play')} Apresentar</button></div>
    <div class="dbar"><div class="filters" role="group" aria-label="Período">${PERIODS.map(([k,l]) => `<button data-p="${k}" aria-pressed="${p===k}">${l}</button>`).join('')}</div>
      ${(S.workSectors||[]).length ? `<select id="ws" aria-label="Setor"><option value="">Todos os setores</option>${S.workSectors.map(w => `<option value="${w.id}" ${w.id===ws?'selected':''}>${esc(w.name)}</option>`).join('')}</select>` : ''}</div>
    ${sitHTML(false)}
    <h2 class="dsec">Indicadores · ${esc(dd.periodName)}${dd.wsName ? ' · ' + esc(dd.wsName) : ''}</h2>
    ${SS[0].body}
    <div class="dgrid">${SS.slice(1).map(panel).join('')}</div>
    <p class="small muted" style="margin-top:14px">Use <b>Apresentar</b> para a tela cheia: setas do teclado ou deslizar o dedo trocam os slides.</p>`,
    after(){
      document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { r.p = b.dataset.p; render(); });
      $('#ws') && ($('#ws').onchange = ev => { r.ws = ev.target.value; render(); });
      document.querySelectorAll('#view [data-cm]').forEach(b => b.onclick = () => { r.ym = ymAdd(ym, +b.dataset.cm); const y = $('#view').scrollTop; render(); $('#view').scrollTop = y; });
      $('#present').onclick = () => openPres(r);
      bindSit();
    }};
};

/* ---------- modo apresentação ---------- */
let PRES = null;
function presSlides(){
  const r = PRES.r, dd = dashData(r.p || '12m', r.ws || '', r.ym || today().slice(0,7)), SS = dashSections(dd);
  const cover = {cover:true, html:`<div class="cover"><img src="${OWL_PNG}" alt="Coruja da Tempermax"><h1>${esc(S.company?.tradeName || S.company?.name || APP_NAME)}</h1><p class="what">Acidentes e incidentes${dd.wsName ? ' · '+esc(dd.wsName) : ''}</p><p class="per">${esc(dd.periodName)}: ${esc(dd.rangeLabel)}<br>Dados de ${new Date().toLocaleString('pt-BR',{dateStyle:'long', timeStyle:'short'})}</p></div>`};
  return [cover, ...SS];
}
function drawPres(){
  if(!PRES) return;
  const sl = presSlides(); PRES.n = sl.length; PRES.i = Math.max(0, Math.min(PRES.i, sl.length-1));
  const x = sl[PRES.i];
  PRES.el.innerHTML = `<div class="stripe"></div>
    <div class="stage"><div class="slide" ${PRES.anim ? '' : 'style="animation:none"'}>${x.cover ? x.html : `<h2 class="st">${esc(x.t)}</h2><p class="sub">${esc(x.sub)}</p><div class="body">${x.body}</div>`}</div></div>
    <div class="foot">
      <button data-pa="close" aria-label="Fechar apresentação" title="Fechar (Esc)">${icon('x')}</button>
      <button data-pa="prev" aria-label="Slide anterior" ${PRES.i===0?'disabled':''} title="Anterior">${icon('chevron-left')}</button>
      <div class="prog" aria-hidden="true">${sl.map((_,k) => `<i class="${k===PRES.i?'on':k<PRES.i?'done':''}"></i>`).join('')}</div>
      <span class="count" aria-live="polite">${PRES.i+1} / ${sl.length}</span>
      <button data-pa="next" aria-label="Próximo slide" title="Próximo">${icon('chevron-right')}</button>
      <button data-pa="auto" aria-pressed="${!!PRES.timer}" title="Passar sozinho a cada 12 segundos">${icon('play')}<span>Auto</span></button>
    </div>`;
  PRES.anim = false;
  PRES.el.querySelectorAll('[data-pa]').forEach(b => b.onclick = () => { const a = b.dataset.pa; if(a==='close') closePres(); else if(a==='prev') presGo(-1); else if(a==='next') presGo(1); else presAuto(); });
  PRES.el.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { PRES.r.ym = ymAdd(PRES.r.ym || today().slice(0,7), +b.dataset.cm); drawPres(); });
}
function presGo(d){ if(!PRES) return; const n = PRES.n || 1; PRES.i = PRES.timer ? (PRES.i + d + n) % n : Math.max(0, Math.min(n-1, PRES.i + d)); PRES.anim = true; drawPres(); }
function presAuto(){ if(!PRES) return; if(PRES.timer){ clearInterval(PRES.timer); PRES.timer = null; } else PRES.timer = setInterval(() => presGo(1), 12000); drawPres(); }
function presKey(ev){
  if(!PRES) return;
  if(['ArrowRight','PageDown',' ','Enter'].includes(ev.key)){ ev.preventDefault(); presGo(1); }
  else if(['ArrowLeft','PageUp','Backspace'].includes(ev.key)){ ev.preventDefault(); presGo(-1); }
  else if(ev.key==='Home'){ PRES.i = 0; PRES.anim = true; drawPres(); }
  else if(ev.key==='Escape' && !document.fullscreenElement) closePres();
  else if(ev.key==='p' || ev.key==='P') presAuto();
}
function openPres(r){
  if(PRES) return;
  const el = document.createElement('div'); el.className = 'pres'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Apresentação de indicadores de segurança');
  document.body.appendChild(el);
  PRES = {el, r, i:0, n:1, timer:null, anim:true};
  history.pushState({pres:1}, '');
  drawPres();
  document.addEventListener('keydown', presKey);
  let x0 = null, y0 = null;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
  el.addEventListener('touchend', e => { if(x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if(Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)*1.3) presGo(dx < 0 ? 1 : -1); x0 = null; }, {passive:true});
  try{ const de = document.documentElement; if(de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen().then(() => { try{ screen.orientation.lock('landscape').catch(()=>{}); }catch(e){} }).catch(()=>{}); }catch(e){}
}
function closePres(fromPop){
  if(!PRES) return;
  if(!fromPop){ history.back(); return; }
  if(PRES.timer) clearInterval(PRES.timer);
  PRES.el.remove(); PRES = null;
  document.removeEventListener('keydown', presKey);
  try{ screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); }catch(e){}
  try{ if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); }catch(e){}
}

/* =====================================================================
   CUSTO DOS ACIDENTES
   Custo estimado = salário mensal × (1 + encargos) ÷ 30 × dias de afastamento (até 15) + custo operacional adicional
   ===================================================================== */
const fmtR = v => Number(v||0).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
const fmtRk = v => { v = Number(v)||0; if(v >= 10000) return 'R$ '+(v/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil'; return v >= 100 ? v.toLocaleString('pt-BR',{style:'currency', currency:'BRL', maximumFractionDigits:0}) : fmtR(v); };
const COMPANY_DAYS = 15, DAYS_MONTH = 30;
const nfx = v => Number(v).toLocaleString('pt-BR', {maximumFractionDigits:2});
const costCfg = () => S.costSettings || {};
const chargesPct = () => { const v = costCfg().charges; return (v === '' || v == null || !isFinite(Number(v))) ? 80 : Number(v); };
const lostDaysOf = o => Math.max(Number(o.accidentDetails?.absenceDays)||0, Number(o.accidentDetails?.lostDays)||0);
/* custos lançados no modelo antigo (médico, danos, multas...) viram o custo operacional enquanto o acidente não for lançado de novo */
const LEGACY_COST = ['medical','meds','transport','material','healthPlan','legal','other','production'];
const legacyOper = c => LEGACY_COST.reduce((s,k) => s + (Number(c[k])||0), 0);
const blank = v => v === '' || v == null;
const costDaysOf = o => blank(o.costs?.days) ? lostDaysOf(o) : (Number(o.costs.days)||0);
const operOf = o => { const c = o.costs || {}; return blank(c.operational) ? legacyOper(c) : (Number(c.operational)||0); };
const costEntered = o => { const c = o.costs || {}; return Number(c.salary) > 0 || !blank(c.operational) || legacyOper(c) > 0; };
function occCost(o){
  const c = o.costs || {}, salary = Number(c.salary)||0, charges = chargesPct();
  const days = costDaysOf(o), paidDays = Math.min(days, COMPANY_DAYS);
  const salaryFull = salary * (1 + charges/100), dayCost = salaryFull / DAYS_MONTH;
  const daysCost = Math.round(paidDays * dayCost * 100) / 100, oper = operOf(o);
  return {salary, charges, salaryFull, dayCost, days, paidDays, daysCost, oper, total: daysCost + oper};
}
function costLines(o){
  const k = occCost(o), out = [];
  out.push(['Dias de afastamento', k.days ? `${k.days} dia${k.days>1?'s':''}${k.days > COMPANY_DAYS ? ` (a empresa paga ${COMPANY_DAYS}; a partir do 16º o INSS paga)` : ''}` : 'sem afastamento']);
  out.push(['Salário mensal', k.salary ? fmtR(k.salary) : 'não informado']);
  if(k.salary && k.charges) out.push([`Salário com encargos (${nfx(k.charges)}%)`, fmtR(k.salaryFull)]);
  if(k.paidDays && k.salary) out.push(['Custo do afastamento', `${fmtR(k.salaryFull)} ÷ ${DAYS_MONTH} × ${k.paidDays} dia${k.paidDays>1?'s':''} = ${fmtR(k.daysCost)}`]);
  out.push(['Custo operacional adicional', fmtR(k.oper)]);
  return out;
}
const headcount = () => Number(costCfg().headcount) || Number(String(S.company?.employees||'').replace(/\D/g,'')) || (S.collaborators||[]).filter(c => c.active!==false).length || 0;
const COST_RULE = () => `Custo estimado = ${chargesPct() ? `(salário mensal + ${nfx(chargesPct())}% de encargos)` : 'salário mensal'} ÷ ${DAYS_MONTH} × dias de afastamento (até ${COMPANY_DAYS}) + custo operacional adicional`;

VIEWS.costSet = () => {
  const c = costCfg();
  return { title:'Custos dos acidentes', html:`
  <div class="panel stack"><p style="margin:0"><b>Em cada acidente você informa só 3 coisas:</b> os dias de afastamento, o salário mensal do funcionário e o custo operacional adicional gerado pelo acidente (perda de produção, danos materiais, atendimento…). O app calcula o resto.</p>
    <p style="margin:0"><b>${esc(COST_RULE())}</b></p>
    <p class="small muted" style="margin:0">Só os ${COMPANY_DAYS} primeiros dias de afastamento entram, porque a partir do 16º dia quem paga é o INSS. Ex.: salário de R$ 2.000 com 80% de encargos = R$ 3.600; ÷ 30 × 15 dias = R$ 1.800; + R$ 1.000 de custo operacional = <b>R$ 2.800</b>.</p></div>
  <form id="f" class="panel" style="margin-top:12px" autocomplete="off">
    <h3 style="margin:0 0 8px;font-size:16px">Parâmetros</h3>
    ${fld('Encargos trabalhistas sobre o salário (%)', inp('enc', chargesPct(), 'number', 'min="0" step="0.1" inputmode="decimal"'))}
    <p class="small muted" style="margin:-4px 0 12px">FGTS, INSS patronal, férias + 1/3, 13º e outros. Confirme o percentual com o RH. Coloque 0 para calcular só com o salário.</p>
    ${fld('Número de funcionários da empresa', inp('hc', c.headcount||headcount()||'', 'number', 'min="1" step="1" inputmode="numeric"'))}
    <p class="small muted" style="margin:-4px 0 12px">Usado no dashboard para o custo por funcionário (custo total ÷ funcionários).</p>
    <button class="btn primary full" type="submit">Salvar</button>
  </form>
  <h2>Lançar custos por acidente</h2>
  ${costAccList()}`, after(){
    document.querySelectorAll('[data-costocc]').forEach(b => b.onclick = () => go('costOcc', {id:b.dataset.costocc}));
    const f = $('#f');
    f.onsubmit = ev => { ev.preventDefault();
      setMeta('costSettings', {...costCfg(), charges: f.enc.value === '' ? 80 : (parseFloat(f.enc.value)||0), headcount:parseInt(f.hc.value,10)||''});
      logHist('Cadastro', 'Parâmetros de custo dos acidentes'); toast('Salvo'); render(); };
  }};
};

function costAccList(){
  const acc = (S.occurrences||[]).filter(o => o.eventType==='ACIDENTE').sort((a,b) => String(b.eventDate||'').localeCompare(String(a.eventDate||'')));
  if(!acc.length) return '<div class="empty">Nenhum acidente registrado.</div>';
  return `<p class="small muted" style="margin:-4px 0 8px">Os custos ficam só aqui e no dashboard. Eles não aparecem no registro nem no PDF da ocorrência.</p>
  <div class="stack">${acc.map(o => { const k = occCost(o), ok = costEntered(o); return `<button class="panel row" style="width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-costocc="${esc(o.id)}">
    <span class="grow"><b>${esc(occNum(o) ? 'Nº '+occNum(o) : 'Acidente')} · ${esc(o.personInvolved||'Não informado')}</b><br><span class="small muted">${fmtDate(o.eventDate)} · ${esc(nameOf('workSectors',o.workSectorId)||'Sem setor')}${k.days ? ` · ${k.days} dia${k.days>1?'s':''} de afastamento` : ''}</span></span>
    <b style="color:${ok ? 'var(--red)' : 'var(--muted)'}">${ok ? fmtR(k.total) : 'Lançar'}</b></button>`; }).join('')}</div>`;
}
VIEWS.costOcc = (r) => {
  const o = byId('occurrences', r.id);
  if(!o) return {title:'Custos', html:'<div class="empty e-nf">Acidente não encontrado.</div>'};
  return { title: occNum(o) ? 'Custos · Nº '+occNum(o) : 'Custos do acidente', html:`
  <div class="panel stack"><div><b>${esc(o.personInvolved||'Pessoa não informada')}</b></div><div class="small muted">${[fmtDate(o.eventDate), esc(o.exactLocation||''), lostDaysOf(o) ? lostDaysOf(o)+' dias de afastamento no registro' : 'sem dias de afastamento no registro'].filter(Boolean).join(' · ')}</div></div>
  <form id="f" autocomplete="off" style="margin-top:12px">${occCostFieldset(o)}
    <div id="prev">${occCostPanel(o)}</div>
    <button class="btn primary full" type="submit" style="margin-top:12px">Salvar custos</button></form>`, after(){
    const f = $('#f');
    const num = n => { const v = f.elements['cost.'+n].value; return v === '' ? '' : (parseFloat(v)||0); };
    const keep = () => { const days = num('days'); return {days: days === '' ? '' : Math.max(0, Math.round(days)), salary: num('salary'), operational: num('operational')}; };
    f.oninput = () => { $('#prev').innerHTML = occCostPanel({...o, costs:keep()}); };
    f.onsubmit = ev => { ev.preventDefault(); o.costs = keep(); upsert('occurrences', o); logHist('Ocorrência editada', `Nº ${occNum(o)} · custos`); toast('Custos salvos'); goBack(); };
  }};
};

/* bloco do formulário de custos: só 3 campos */
function occCostFieldset(o){
  const c = o.costs || {}, ld = lostDaysOf(o), lo = legacyOper(c);
  const opVal = blank(c.operational) ? (lo || '') : c.operational;
  return `<fieldset><legend>Custos do acidente</legend>
    <p class="small muted" style="margin:0 0 10px">${esc(COST_RULE())}.</p>
    ${fld('1. Dias de afastamento', inp('cost.days', blank(c.days) ? (ld || '') : c.days, 'number', `min="0" step="1" inputmode="numeric" placeholder="0"`))}
    <p class="small muted" style="margin:-4px 0 12px">${ld ? `Veio do registro do acidente (${ld} dias). Altere se precisar.` : 'Deixe 0 ou em branco se não houve afastamento.'} Só os ${COMPANY_DAYS} primeiros dias entram na conta.</p>
    ${fld('2. Salário mensal do funcionário (R$)', inp('cost.salary', c.salary||'', 'number', 'min="0" step="0.01" inputmode="decimal"'))}
    <p class="small muted" style="margin:-4px 0 12px">Salário bruto, sem encargos. Os ${nfx(chargesPct())}% de encargos entram sozinhos (ajuste em Custos › Parâmetros).</p>
    ${fld('3. Custo operacional adicional gerado pelo acidente (R$)', inp('cost.operational', opVal, 'number', 'min="0" step="0.01" inputmode="decimal" placeholder="0"'))}
    <p class="small muted" style="margin:-4px 0 0">Some tudo o que o acidente gerou: perda de produção, danos materiais, atendimento, transporte, horas extras para cobrir…${lo && blank(c.operational) ? ` O valor veio dos custos lançados antes (${fmtR(lo)}).` : ''}</p>
  </fieldset>`;
}
function occCostPanel(o){
  const k = occCost(o);
  return `<h2>Custo estimado</h2><div class="panel"><dl class="dl">${costLines(o).map(([l,v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('')}
    <dt><b>Custo estimado do acidente</b></dt><dd><b style="color:var(--red)">${fmtR(k.total)}</b></dd></dl></div>`;
}

/* dados e seção do dashboard */
function costData(from, to, ws, months){
  const acc = (S.occurrences||[]).filter(o => o.eventType==='ACIDENTE' && (!ws || o.workSectorId===ws));
  const inPer = acc.filter(o => occDay(o) >= from && occDay(o) <= to);
  let total = 0, daysCost = 0, oper = 0, days = 0; const people = {}, bySec = {};
  inPer.forEach(o => { const k = occCost(o); total += k.total; daysCost += k.daysCost; oper += k.oper; days += k.days;
    const n = trim(o.personInvolved) || 'Não informado', p = people[n] = people[n] || {name:n, sector:nameOf('workSectors', o.workSectorId), n:0, days:0, cost:0};
    p.n++; p.days += k.days; p.cost += k.total; const sn = nameOf('workSectors', o.workSectorId) || 'Sem setor'; bySec[sn] = (bySec[sn]||0) + k.total; });
  const mc = months.map(m => ({...m, cost:0})); acc.forEach(o => { const m = mc.find(x => x.key === occDay(o).slice(0,7)); if(m) m.cost += occCost(o).total; });
  const hc = headcount(), noCost = inPer.filter(o => !costEntered(o)).length, noSal = inPer.filter(o => costDaysOf(o) > 0 && !(Number(o.costs?.salary) > 0)).length;
  return {total, daysCost, oper, days, charges:chargesPct(), n:inPer.length, hc, perEmp: hc ? total/hc : 0, perAcc: inPer.length ? total/inPer.length : 0, people:Object.values(people).sort((a,b) => b.cost - a.cost || b.days - a.days), bySec:toList(bySec), months:mc, noCost, noSal};
}
function costCols(c, from, t){
  const m = Math.max(...c.months.map(x => x.cost), 1), now = t.slice(0,7), f = from.slice(0,7);
  return `<div class="cols" role="img" aria-label="Custo dos acidentes por mês: ${esc(c.months.map(x => x.full+' '+fmtR(x.cost)).join(', '))}">${c.months.map(x => `<div class="c${x.key < f ? ' out' : ''}${x.key===now ? ' now' : ''}" title="${esc(x.full)}: ${esc(fmtR(x.cost))}"><div class="bw"><em>${x.cost ? esc(fmtRk(x.cost)) : ''}</em><i class="ba" style="height:${x.cost ? Math.max(2, x.cost*100/m) : 0}%"></i></div><span>${esc(x.label)}</span></div>`).join('')}</div>`;
}
function costSection(dd){
  const c = dd.cost;
  const miss = c.noCost ? `<p class="dnote">${c.noCost} acidente${c.noCost>1?'s':''} do período ainda sem custo lançado (lance em Custos dos acidentes).</p>` : '';
  const sal = c.noSal ? `<p class="dnote">${c.noSal} acidente${c.noSal>1?'s':''} com afastamento sem salário informado: o custo do afastamento desse${c.noSal>1?'s':''} acidente${c.noSal>1?'s':''} fica zerado.</p>` : '';
  return `
    <div class="statrow">${stat(fmtRk(c.total), 'custo estimado dos acidentes no período', c.total ? 'red' : 'ok')}${stat(c.n ? fmtRk(c.perAcc) : '—', 'custo médio por acidente')}${stat(c.hc ? fmtR(c.perEmp) : '—', c.hc ? `por funcionário (${nf(c.hc)} funcionários)` : 'por funcionário: informe o total de funcionários')}</div>
    <div class="statrow">${stat(nf(c.days), 'dias de afastamento', c.days ? 'amber' : 'ok')}${stat(fmtRk(c.daysCost), `salário dos dias de afastamento (até ${COMPANY_DAYS} dias${c.charges ? `, com ${nfx(c.charges)}% de encargos` : ''})`)}${stat(fmtRk(c.oper), 'custos operacionais adicionais')}</div>
    <div class="costwrap"><p class="small muted" style="margin:0 0 6px">Custo por mês (últimos 12 meses)</p>${costCols(c, dd.from, dd.t)}</div>
    ${miss}${sal}`;
}
function costPeopleSection(dd){
  const c = dd.cost;
  return `${c.people.length ? `<div class="tscroll"><table class="t"><tr><th>Funcionário</th><th>Setor</th><th style="text-align:right">Acidentes</th><th style="text-align:right">Dias de afast.</th><th style="text-align:right">Custo</th></tr>${c.people.slice(0,8).map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.sector||'—')}</td><td style="text-align:right">${p.n}</td><td style="text-align:right">${p.days||'—'}</td><td style="text-align:right;font-weight:700">${p.cost ? fmtR(p.cost) : '—'}</td></tr>`).join('')}</table></div>` : '<p class="muted small" style="margin:0">Nenhum acidente no período.</p>'}
    ${c.bySec.some(x => x.v) ? `<p class="small muted" style="margin:16px 0 8px">Custo por setor</p>${hbars(c.bySec, 'red', 5, fmtRk)}` : ''}`;
}

/* =====================================================================
   IMPORTAR PLANILHA DE ACIDENTES (CSV do Excel, separado por ;)
   ===================================================================== */
const normTxt = s => trim(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
const capFirst = s => { s = trim(s).replace(/\s+/g,' '); return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : ''; };
function parseCSV(txt){
  const sep = (txt.split('\n')[0].match(/;/g)||[]).length >= (txt.split('\n')[0].match(/,/g)||[]).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for(let i = 0; i < txt.length; i++){
    const ch = txt[i];
    if(q){ if(ch === '"'){ if(txt[i+1] === '"'){ cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if(ch === '"') q = true;
    else if(ch === sep){ row.push(cell); cell = ''; }
    else if(ch === '\n'){ row.push(cell.replace(/\r$/,'')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if(cell || row.length){ row.push(cell.replace(/\r$/,'')); rows.push(row); }
  return rows;
}
function decodeCSV(buf){ try{ return new TextDecoder('utf-8', {fatal:true}).decode(buf); }catch(e){ return new TextDecoder('windows-1252').decode(buf); } }
const CSV_COLS = {nome:/^nome/, funcao:/^funcao/, setor:/^setor/, data:/^data/, dias:/^dias/, local:/^local/, lesao:/^tipo da lesao|^lesao|^natureza/, parte:/^parte/, ps:/^p\.?s|atendimento/, hora:/^hor/, cid:/^cid/, desc:/^descri/, tipico:/tipico/, trajeto:/trajeto/, classif:/^classifica/, obs:/^observa/};
const NAT_MAP = [[/corte/,'Ferida corte'],[/luxa/,'Luxação'],[/fratura|trinca/,'Fratura'],[/contus|pancada/,'Contusão'],[/entorse|tors/,'Entorse'],[/escoria/,'Escoriação'],[/queimad/,'Queimadura'],[/dor|muscul/,'Lesão muscular']];
const BODY_MAP = [[/diversas|multipl|varias/,'Múltiplas partes'],[/dedo|falange/,'Dedos'],[/\bmao|\bmaos/,'Mãos'],[/pulso|punho/,'Punhos'],[/ombro/,'Ombros'],[/braco/,'Braços'],[/cotovelo/,'Cotovelos'],[/antebraco/,'Antebraços'],[/costas|lombar/,'Costas'],[/pescoco/,'Pescoço'],[/abdom/,'Abdômen'],[/torax|peito/,'Tórax'],[/joelho/,'Joelhos'],[/\bpe\b|\bpes\b|tornozelo/,'Pés / tornozelos'],[/perna|coxa|canela|quadril/,'Pernas'],[/olho/,'Olhos'],[/queixo|supercilio|orelha|rosto|face|boca|nariz/,'Face'],[/cabeca/,'Cabeça']];
function csvToOccs(txt, fileName){
  const rows = parseCSV(txt);
  const hi = rows.findIndex(r => r.some(c => /^nome/.test(normTxt(c))) && r.some(c => /^data/.test(normTxt(c))));
  if(hi < 0) throw new Error('Não encontrei a linha de títulos (com as colunas Nome e Data Acidente).');
  const H = rows[hi].map(normTxt), col = {};
  Object.entries(CSV_COLS).forEach(([k, re]) => { const i = H.findIndex(h => re.test(h)); if(i >= 0 && !Object.values(col).includes(i)) col[k] = i; });
  if(col.nome == null || col.data == null) throw new Error('A planilha precisa das colunas Nome e Data Acidente.');
  const out = [], bad = [];
  rows.slice(hi+1).forEach((r, k) => {
    const g = c => col[c] == null ? '' : trim(r[col[c]]);
    if(!g('nome') && !g('data')) return;
    const m = g('data').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if(!g('nome') || !m){ bad.push(hi + k + 2); return; }
    const date = `${m[3].length===2 ? '20'+m[3] : m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
    const lesao = normTxt(g('lesao')), parte = normTxt(g('parte')), local = normTxt(g('local')), desc = normTxt(g('desc'));
    const dias = g('dias'), ps = g('ps'), psn = normTxt(ps), obs = g('obs'), obsn = normTxt(obs);
    const nature = [...new Set(NAT_MAP.filter(([re]) => re.test(lesao)).map(([,v]) => v))];
    const body = [...new Set(BODY_MAP.filter(([re]) => re.test(parte)).map(([,v]) => v))];
    const trajeto = /x/i.test(g('trajeto')) || (!/x/i.test(g('tipico')) && (/motocicleta|bicicleta|\bmoto\b/.test(desc) || (/^(rua|rodovia|av\b|av\.|avenida|estrada)/.test(local) && !/caminh|empilhadeira|carga|entrega/.test(desc))));
    const a = {
      role: g('funcao'), accidentKind: trajeto ? 'Trajeto' : 'Típico', weekDay: weekDayOf(date),
      bodyParts: body.length ? body : (g('parte') ? [capFirst(g('parte'))] : []),
      bodySide: /esquerd/.test(parte) && /direit/.test(parte) ? 'Ambos' : /esquerd/.test(parte) ? 'Esquerdo' : /direit/.test(parte) ? 'Direito' : '',
      injuryNature: nature.length ? nature : (g('lesao') ? [capFirst(g('lesao'))] : []),
      classCode: /^\d+$/.test(dias) ? [Number(dias) > 0 ? 'ACA' : 'ASA'] : [], absenceDays: /^\d+$/.test(dias) ? dias : '',
      medicalPlaceType: !ps ? '' : /^up[ah]/.test(psn) ? 'UPA' : /hosp|santa casa|^chs/.test(psn) ? 'Hospital' : /^p\.?\s?a\b|pronto/.test(psn) ? 'Pronto-socorro' : 'Clínica',
      medicalPlaceName: ps, medicalDate: ps ? date : '', medicalOpinion: g('cid') ? 'CID: '+g('cid') : '',
      interviewFactors: g('classif') ? [capFirst(g('classif'))] : [],
      worePpe: /nao utiliza|sem (o )?epi|falta de uso de epi/.test(obsn + ' ' + normTxt(g('classif'))) ? 'NÃO' : /utiliza(va)? (todos )?(os )?epi/.test(obsn) ? 'SIM' : '',
      interviewConditions: obs, ishikawa:{}
    };
    out.push({line: hi + k + 2, sector: g('setor'), o: {
      eventType:'ACIDENTE', eventDate: date, eventTime: /^\d{1,2}:\d{2}$/.test(g('hora')) ? g('hora').padStart(5,'0') : '',
      personInvolved: trim(g('nome')).replace(/\s+/g,' '), exactLocation: g('local'), description: g('desc') || 'Importado da planilha (sem descrição)',
      hadInjury:'SIM', injuryDescription: [g('lesao'), g('parte')].filter(Boolean).join(' — '),
      medicalCare: ps ? 'SIM' : 'NÃO INFORMADO', medicalCareDetails: ps ? [ps, g('hora') && 'às '+g('hora')].filter(Boolean).join(' ') : '',
      importedFrom: fileName, accidentDetails: a }});
  });
  return {list: out.sort((x,y) => x.o.eventDate.localeCompare(y.o.eventDate)), bad};
}
const sameOcc = (o, n) => occDay(o) === n.eventDate && normTxt(o.personInvolved) === normTxt(n.personInvolved);
const wsByName = name => (S.workSectors||[]).find(w => normTxt(w.name) === normTxt(name));
let CSVIMP = null;
VIEWS.csvImp = (r) => {
  if(!CSVIMP) return {title:'Importar planilha', html:`
    <div class="panel stack"><p style="margin:0">Importe a planilha de acidentes do ano (arquivo <b>.csv</b> salvo pelo Excel). Cada linha vira uma ocorrência com número, setor, lesão, parte do corpo, atendimento e dias de afastamento.</p>
    <p class="small muted" style="margin:0">Linhas que já existem no app (mesma pessoa e mesma data) são puladas, então pode importar de novo sem duplicar.</p>
    <label class="btn primary full">${icon('file-up')} Escolher arquivo .csv<input type="file" id="csvf" class="hidden"></label></div>`,
    after(){ $('#csvf').onchange = async ev => { const f = ev.target.files[0]; if(!f) return;
      try{ const {list, bad} = csvToOccs(decodeCSV(await f.arrayBuffer()), f.name); if(!list.length) throw new Error('Nenhum acidente encontrado no arquivo.'); CSVIMP = {list, bad, name:f.name, status:'CONCLUÍDA'}; render(true); }
      catch(e){ toast(e.message || 'Não consegui ler o arquivo.'); } }; }};
  const C = CSVIMP, dup = C.list.filter(x => (S.occurrences||[]).some(o => sameOcc(o, x.o))), novos = C.list.filter(x => !dup.includes(x));
  const newWs = [...new Map(novos.filter(x => x.sector && !wsByName(x.sector)).map(x => [normTxt(x.sector), trim(x.sector)])).values()];
  const traj = novos.filter(x => x.o.accidentDetails.accidentKind === 'Trajeto').length;
  return {title:'Importar planilha', html:`
    <div class="panel stack"><div><b>${esc(C.name)}</b></div>
      <div class="statrow">${stat(nf(novos.length), 'acidentes novos', 'ok')}${stat(nf(dup.length), 'já existem (pulados)')}${stat(nf(traj), 'de trajeto')}</div>
      ${C.bad.length ? `<p class="small" style="margin:0;color:var(--red)">Linhas sem nome ou com data inválida, ignoradas: ${C.bad.join(', ')}</p>` : ''}
      ${newWs.length ? `<p class="small muted" style="margin:0">Setores que serão criados: <b>${esc(newWs.join(', '))}</b>. Depois dá para renomear em Mais › Unidades e setores.</p>` : ''}
      ${fld('Status das ocorrências importadas', sel('st', C.status, OCC_STATUS, false).replace('<select','<select id="st"'))}
      <p class="small muted" style="margin:0">Acidentes de trajeto foram identificados pelo local (rua, avenida, rodovia) ou pela descrição (moto, bicicleta). Confira e ajuste em cada ocorrência se precisar.</p>
      <button class="btn primary full" id="go" ${novos.length ? '' : 'disabled'}>Importar ${nf(novos.length)} acidente${novos.length===1?'':'s'}</button>
      <button class="btn full" id="other">Escolher outro arquivo</button></div>
    <h2>Prévia</h2>
    <div class="tscroll"><table class="t"><tr><th>Data</th><th>Nome</th><th>Setor</th><th>Lesão</th><th>Dias</th><th></th></tr>
      ${C.list.map(x => `<tr${dup.includes(x) ? ' style="opacity:.45"' : ''}><td>${fmtDate(x.o.eventDate)}</td><td>${esc(x.o.personInvolved)}</td><td>${esc(x.sector)}</td><td>${esc(x.o.injuryDescription)}</td><td>${esc(x.o.accidentDetails.absenceDays)}</td><td class="small">${dup.includes(x) ? 'já existe' : x.o.accidentDetails.accidentKind==='Trajeto' ? 'trajeto' : ''}</td></tr>`).join('')}</table></div>`,
    after(){
      $('#st').onchange = ev => { C.status = ev.target.value; };
      $('#other').onclick = () => { CSVIMP = null; render(true); };
      $('#go').onclick = () => {
        const unitId = S.units[0]?.id || '';
        novos.forEach(x => {
          let ws = x.sector ? wsByName(x.sector) : null;
          if(x.sector && !ws) ws = upsert('workSectors', {id:genId('WRK'), name:trim(x.sector), unitId});
          const o = {id:genId('OCO'), clientId:S.clients[0]?.id||'CLI-1', unitId, workSectorId: ws?.id || '', status:C.status, media:[], ...x.o};
          const c = (S.collaborators||[]).find(p => normTxt(p.name) === normTxt(o.personInvolved)); if(c) o.accidentDetails.collaboratorId = c.id;
          o.accidentDetails.occurrenceNumber = nextOccNumber(occYear(o));
          upsert('occurrences', o);
        });
        logHist('Importação', `Planilha ${C.name}: ${novos.length} acidentes`);
        toast(`${novos.length} acidentes importados`); CSVIMP = null; setTab('occs');
      };
    }};
};

/* ---------- mais / configurações ---------- */
VIEWS.more = () => {
  const counts = Object.keys(S).filter(k=>Array.isArray(S[k]) && S[k].length).map(k=>[k,S[k].length]);
  const LBL = {clients:'Clientes',units:'Unidades',sectors:'Setores',workSectors:'Setores de trabalho',locations:'Locais',extinguishers:'Extintores',inspections:'Inspeções de extintor',collaborators:'Colaboradores',riskReports:'Relatos de risco (app antigo)',riskRecords:'Riscos e desvios',nonConformities:'Não conformidades',occurrences:'Ocorrências',machines:'Máquinas',checklists:'Checklists e PTs',fleetVehicles:'Veículos',fleetDrivers:'Motoristas',fleetInspections:'Checklists de frota',cipaCalculations:'Dimensionamentos da CIPA',cipaCalendars:'Calendários da CIPA',cipaMembers:'Integrantes da CIPA',sesmtProfiles:'Perfis SESMT',sesmtProfessionals:'Profissionais SESMT',history:'Histórico'};
  const pend = Object.keys(SY.dirty).length;
  return { title:'Mais', html:`
    <h2>Você</h2>
    <div class="panel"><form id="me">${fld('Seu nome (vai nas ocorrências e no histórico)', inp('name', P.name))}<button class="btn" type="submit">Salvar nome</button></form></div>
    <h2>Sincronização na nuvem</h2>
    <div class="panel stack">
      <p style="margin:0">${cloudStatusText()}</p>
      ${pend && P.firebaseConfig ? `<p class="small muted" style="margin:0">${pend} alteraç${pend===1?'ão':'ões'} aguardando envio.</p>`:''}
      <button class="btn full" id="cloud"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></svg> ${Cloud.user ? 'Gerenciar conta e sincronização' : 'Configurar sincronização'}</button>
    </div>
    <h2>Backup</h2>
    <div class="panel stack">
      <p class="small muted" style="margin:0">O backup deste app guarda só as ocorrências, os custos e os cadastros usados nelas. Você também pode importar o backup completo do SGST - Documentos (antigo SGTST Pocket): só a parte de acidentes entra aqui.</p>
      <div class="actions"><button class="btn" id="exp"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 18h.01" /><path d="M12 2v8" /><path d="m15 7-3 3-3-3" /><path d="M6 18h.01" /><rect x="2" y="14" width="20" height="8" rx="2" /></svg> Exportar backup</button><button class="btn" id="imp"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 18h.01" /><path d="M12 2v8" /><rect x="2" y="14" width="20" height="8" rx="2" /><path d="M6 18h.01" /><path d="m15 5-3-3-3 3" /></svg> Importar backup</button></div>
    </div>
    <h2>Cadastros</h2>
    <div class="panel stack"><button class="btn full" id="places"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 12h4" /><path d="M10 8h4" /><path d="M14 21v-3a2 2 0 0 0-4 0v3" /><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" /><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /></svg> Unidades, setores e locais</button><button class="btn full" id="dashm"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></svg> Dashboard e apresentação</button><button class="btn full" id="costm"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" /><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" /><path d="M12 18V6" /></svg> Custos dos acidentes</button><button class="btn full" id="csvm"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M12 12v6" /><path d="m15 15-3-3-3 3" /></svg> Importar planilha de acidentes (.csv)</button></div>
    <h2>Outros módulos</h2>
    <div class="panel"><p class="small muted" style="margin:0">Extintores, checklists e riscos e desvios continuam no <b>SGST - Documentos</b>. Os dois apps usam a mesma conta: o que você registra aqui também aparece lá.</p></div>
    <h2>Dados neste aparelho</h2>
    <div class="panel"><dl class="dl">${counts.map(([k,n])=>`<dt>${esc(LBL[k]||k)}</dt><dd>${n}</dd>`).join('')}</dl>
      </div>
    <p class="small muted" style="text-align:center;margin-top:20px">${APP_NAME} ${VERSION}</p>
  `, after(){
    $('#me').onsubmit = ev => { ev.preventDefault(); P.name = trim(new FormData(ev.target).get('name')); savePrefs(); toast('Nome salvo'); };
    $('#cloud').onclick = () => go('cloud');
    $('#exp').onclick = exportBackup;
    $('#imp').onclick = () => $('#importfile').click();
    $('#places').onclick = () => go('places', {});
    $('#dashm').onclick = () => setTab('dash');
    $('#costm').onclick = () => setTab('costSet');
    $('#csvm').onclick = () => { CSVIMP = null; go('csvImp'); };
  }};
};

/* ---------- backup ---------- */
async function exportBackup(){
  await saveNow();
  const name = `SGST_Acidentes_backup_${today()}.json`;
  await shareFile(name, JSON.stringify(S, null, 2), 'application/json');
}
$('#importfile').addEventListener('change', async ev => {
  const file = ev.target.files[0]; ev.target.value = '';
  if(!file) return;
  let data;
  try{ data = JSON.parse(await file.text()); }catch(e){ toast('Arquivo inválido: não é um backup JSON.'); return; }
  if(!data || typeof data!=='object' || (!data.schemaVersion && !data.extinguishers && !data.occurrences)){ toast('Esse arquivo não parece um backup do SGST - Documentos (antigo SGTST Pocket) nem do SGST - Acidentes.'); return; }
  data = onlyMine(data);
  if(S && S.occurrences.length && !confirmDo(`Importar este backup?\n\nRegistros iguais serão atualizados pela versão mais recente e registros novos serão adicionados. Nada será apagado.`)) return;
  data = normalize(data);
  if(!S){ S = data; setTimeout(() => { if(Cloud.user && Cloud.waiting) Cloud.start(); }, 0); }
  else {
    Object.keys(data).forEach(k => {
      if(k==='updatedAt') return;
      if(Array.isArray(data[k])){
        const arr = S[k] || (S[k]=[]);
        data[k].forEach(it => { const i = arr.findIndex(x=>x.id===it.id); const ts = x => x?.updatedAt||x?.createdAt||'';
          if(i<0) arr.push(it); else if(ts(it) >= ts(arr[i])) arr[i] = it; });
      } else if(S[k]==null || (typeof data[k]==='object' && !Array.isArray(data[k]))) S[k] = (typeof data[k]==='object' && data[k] && typeof S[k]==='object') ? {...S[k], ...data[k]} : data[k];
    });
  }
  const t = nowISO();
  Object.keys(S).forEach(k => { if(!Array.isArray(S[k]) && k!=='updatedAt') SY.metaTs[k] = SY.metaTs[k] || t; });
  ensureOccNumbers();
  allLocalKeys().forEach(k => SY.dirty[k] = (SY.dirty[k]||0)+1);
  await saveNow(); Cloud.scheduleFlush();
  toast(`Backup importado: ${S.occurrences.length} ocorrências`);
  stack = [{v:'home'}]; render(true);
});

/* ================= NUVEM (Firebase) ================= */
function loadScript(src){ return new Promise((res,rej)=>{ if(document.querySelector(`script[src="${src}"]`)) return res(); const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>rej(new Error('falha ao carregar '+src)); document.head.appendChild(s); }); }
function parseFirebaseConfig(txt){
  txt = String(txt||'');
  const m = txt.match(/\{[\s\S]*\}/); if(!m) throw new Error('Não encontrei a configuração. Cole o trecho que começa com { apiKey: … }.');
  let j = m[0].replace(/\/\/.*$/gm,'').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":').replace(/'/g,'"').replace(/,\s*}/g,'}');
  const cfg = JSON.parse(j);
  if(!cfg.apiKey || !cfg.projectId) throw new Error('A configuração precisa ter apiKey e projectId.');
  return cfg;
}
const AUTH_ERR = {'auth/invalid-email':'E-mail inválido.','auth/user-not-found':'Conta não encontrada.','auth/wrong-password':'Senha incorreta.','auth/invalid-credential':'E-mail ou senha incorretos.','auth/email-already-in-use':'Já existe uma conta com esse e-mail. Use "Entrar".','auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.','auth/network-request-failed':'Sem conexão com a internet.','auth/operation-not-allowed':'Ative o login por e-mail e senha no console do Firebase (Authentication › Sign-in method).','auth/too-many-requests':'Muitas tentativas. Aguarde alguns minutos.'};
const authMsg = e => AUTH_ERR[e.code] || e.message || String(e);

const Cloud = {
  ready:false, user:null, status:'off', msg:'', unsub:null, timer:null, flushing:false, lastSync:null,
  async init(){
    if(!P.firebaseConfig){ this.status='off'; updateSyncChip(); return; }
    this.status='sync'; updateSyncChip();
    try{
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VER}/`;
      await loadScript(base+'firebase-app-compat.js');
      await loadScript(base+'firebase-auth-compat.js');
      await loadScript(base+'firebase-firestore-compat.js');
    }catch(e){ this.status='offline'; this.msg='Sem internet para iniciar a sincronização. O app continua funcionando no aparelho.'; updateSyncChip(); setTimeout(()=>this.init(), 30000); return; }
    try{
      if(!firebase.apps.length) firebase.initializeApp(P.firebaseConfig);
      this.auth = firebase.auth(); this.db = firebase.firestore();
      this.ready = true;
      this.auth.onAuthStateChanged(u => { this.user = u; if(u) this.start(); else { this.stop(); this.status='login'; } updateSyncChip(); if(['cloud','more'].includes(cur().v)) render(); else softRender(); });
    }catch(e){ this.status='erro'; this.msg='Configuração do Firebase inválida: '+e.message; updateSyncChip(); }
  },
  items(){ return this.db.collection('workspaces').doc(this.user.uid).collection('items'); },
  start(){
    if(!S){ this.waiting = true; return; }   /* ainda na tela de boas-vindas: começa quando os dados locais existirem */
    this.waiting = false;
    this.stop();
    if(SY.uid !== this.user.uid){ SY.uid = this.user.uid; allLocalKeys().forEach(k => SY.dirty[k] = (SY.dirty[k]||0)+1); }
    this.status='sync'; updateSyncChip();
    let first = true;
    this.unsub = this.items().onSnapshot(snap => {
      let changed = false;
      snap.docChanges().forEach(ch => { if(ch.type!=='removed' && applyRemote(ch.doc.id, ch.doc.data())) changed = true; });
      if(first){ first = false; const remote = new Set(snap.docs.map(d=>d.id)); allLocalKeys().forEach(k => { if(!remote.has(k)) SY.dirty[k] = (SY.dirty[k]||0)+1; }); }
      scheduleSave();
      if(changed) softRender();
      if(!this.flushing){ this.status='ok'; this.lastSync=new Date(); }
      updateSyncChip(); this.flush();
    }, err => { this.status='erro'; this.msg = /permission/i.test(err.message) ? 'O Firebase recusou o acesso. Confira as regras do Firestore (veja o LEIA-ME).' : err.message; updateSyncChip(); });
  },
  stop(){ if(this.unsub){ this.unsub(); this.unsub=null; } },
  scheduleFlush(){ clearTimeout(this.timer); this.timer = setTimeout(()=>this.flush(), 1500); },
  async flush(){
    if(!this.user || this.flushing) return;
    Object.keys(SY.dirty).forEach(k => { if(!canWrite(k)) delete SY.dirty[k]; });
    const keys = Object.keys(SY.dirty); if(!keys.length) return;
    if(!navigator.onLine){ this.status='offline'; updateSyncChip(); return; }
    this.flushing = true; this.status='sync'; updateSyncChip();
    try{
      let batch = this.db.batch(), n = 0, bytes = 0, pending = [];
      const commit = async () => { if(!n) return; await batch.commit(); pending.forEach(([k,v]) => { if(SY.dirty[k]===v) delete SY.dirty[k]; }); batch = this.db.batch(); n=0; bytes=0; pending=[]; };
      for(const k of keys){
        if(!canWrite(k)){ delete SY.dirty[k]; continue; }
        const d = docFor(k); const sz = (d.json||'').length + 200;
        if(n >= 400 || bytes + sz > 5_000_000) await commit();
        batch.set(this.items().doc(k), d); n++; bytes += sz; pending.push([k, SY.dirty[k]]);
      }
      await commit();
      this.status='ok'; this.lastSync=new Date(); this.msg='';
      scheduleSave();
    }catch(e){ this.status='erro'; this.msg = /permission/i.test(e.message) ? 'O Firebase recusou a gravação. Confira as regras do Firestore (veja o LEIA-ME).' : 'Erro ao enviar: '+e.message; }
    finally{ this.flushing=false; updateSyncChip(); if(Object.keys(SY.dirty).length && this.status==='ok') this.scheduleFlush(); }
  }
};
function localTs(k){
  const [col,id] = splitKey(k);
  if(col==='$meta') return S[id]!==undefined ? (SY.metaTs[id]||'') : (SY.tomb[k]||'');
  const it = (S[col]||[]).find(x=>x.id===id);
  return it ? (it.updatedAt||it.createdAt||'') : (SY.tomb[k]||'');
}
function docFor(k){
  const [col,id] = splitKey(k);
  if(col==='$meta'){ if(!SY.metaTs[id]) SY.metaTs[id]=nowISO(); return {col, id, ts:SY.metaTs[id], deleted:S[id]===undefined, json:S[id]===undefined?'':JSON.stringify(S[id])}; }
  const it = (S[col]||[]).find(x=>x.id===id);
  if(it) return {col, id, ts:it.updatedAt||it.createdAt||'', deleted:false, json:JSON.stringify(it)};
  return {col, id, ts:SY.tomb[k]||nowISO(), deleted:true, json:''};
}
function applyRemote(k, d){
  if(!canRead(k)) return false;
  const [col,id] = splitKey(k);
  const lts = localTs(k), rts = d.ts||'';
  const hasLocal = col==='$meta' ? S[id]!==undefined : (S[col]||[]).some(x=>x.id===id);
  if(rts < lts){ if(canWrite(k)) SY.dirty[k] = (SY.dirty[k]||0)+1; return false; }      // local é mais novo: reenviar
  if(rts === lts && (hasLocal || SY.tomb[k])) return false;              // iguais
  delete SY.dirty[k];
  if(d.deleted){
    SY.tomb[k] = rts;
    if(!hasLocal) return false;
    if(col==='$meta') delete S[id]; else S[col] = S[col].filter(x=>x.id!==id);
    return true;
  }
  let data; try{ data = JSON.parse(d.json); }catch(e){ return false; }
  if(col==='riskRecords') data = slimRisk(data);
  delete SY.tomb[k];
  if(col==='$meta'){ S[id] = data; SY.metaTs[id] = rts; return true; }
  const arr = S[col] || (S[col]=[]);
  const i = arr.findIndex(x=>x.id===id);
  if(i>=0) arr[i] = data; else arr.push(data);
  return true;
}
function cloudStatusText(){
  if(!P.firebaseConfig) return 'Os dados estão só neste aparelho. Configure a sincronização para usar em outros aparelhos e ter cópia na nuvem.';
  if(Cloud.status==='login' || (Cloud.ready && !Cloud.user)) return 'Firebase configurado. Entre com sua conta para sincronizar.';
  if(Cloud.status==='erro') return 'Problema na sincronização: '+esc(Cloud.msg);
  if(Cloud.status==='offline') return esc(Cloud.msg || 'Sem internet. As alterações ficam guardadas e serão enviadas quando a conexão voltar.');
  if(Cloud.user) return `Conectado como <b>${esc(Cloud.user.email)}</b>.${Cloud.lastSync?' Última sincronização: '+Cloud.lastSync.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.':''}`;
  return 'Iniciando sincronização…';
}
function updateSyncChip(){
  const b = $('#sync'); if(!b) return;
  let s = Cloud.status, t = 'Local';
  if(!P.firebaseConfig){ s='off'; t='Só no aparelho'; }
  else if(s==='login'){ s='offline'; t='Entrar'; }
  else if(s==='sync') t='Sincronizando';
  else if(s==='ok') t = Object.keys(SY.dirty).length ? 'Pendente' : 'Sincronizado';
  else if(s==='offline') t='Offline';
  else if(s==='erro') t='Erro';
  b.dataset.s = s; b.querySelector('span').textContent = t;
}
window.addEventListener('online', () => { if(Cloud.user){ Cloud.status='ok'; Cloud.flush(); } else if(P.firebaseConfig && !Cloud.ready) Cloud.init(); updateSyncChip(); });
window.addEventListener('offline', () => { if(P.firebaseConfig){ Cloud.status='offline'; Cloud.msg=''; updateSyncChip(); } });

VIEWS.cloud = () => {
  const cfgTxt = P.firebaseConfig ? JSON.stringify(P.firebaseConfig, null, 2) : '';
  return { title:'Sincronização', html:`
    <div class="panel stack"><p style="margin:0">${cloudStatusText()}</p>
      ${Cloud.user ? `<div class="actions"><button class="btn primary" id="now"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></svg> Sincronizar agora</button><button class="btn" id="out"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /></svg> Sair da conta</button></div>` : ''}
    </div>
    ${P.firebaseConfig && Cloud.ready && !Cloud.user ? `
    <h2>Entrar</h2>
    <form id="login" class="panel">
      ${fld('E-mail', inp('email','', 'email','required autocomplete="username"'))}
      ${fld('Senha', inp('password','', 'password','required minlength="6" autocomplete="current-password"'))}
      <div class="actions"><button class="btn primary" type="submit" value="in">Entrar</button><button class="btn" type="button" id="signup">Criar conta</button></div>
      <p class="small muted">Use a mesma conta em todos os aparelhos para ver os mesmos dados.</p>
    </form>` : ''}
    <h2>Projeto Firebase</h2>
    <form id="cfg" class="panel">
      ${fld('Configuração do app web (copie do console do Firebase)', `<textarea name="cfg" style="min-height:150px;font-family:ui-monospace,monospace;font-size:13px" placeholder="{ apiKey: &quot;…&quot;, authDomain: &quot;…&quot;, projectId: &quot;…&quot;, … }">${esc(cfgTxt)}</textarea>`)}
      <div class="actions"><button class="btn primary" type="submit">Salvar configuração</button>${P.firebaseConfig?'<button class="btn danger" type="button" id="clearcfg">Desligar sincronização</button>':''}</div>
      <p class="small muted">No console do Firebase: Configurações do projeto › Seus apps › app da Web › Configuração do SDK. O passo a passo completo está no arquivo LEIA-ME do projeto.</p>
    </form>
  `, after(){
    $('#cfg').onsubmit = ev => {
      ev.preventDefault();
      try{ const cfg = parseFirebaseConfig(new FormData(ev.target).get('cfg')); P.firebaseConfig = cfg; savePrefs(); toast('Configuração salva. Reiniciando…'); setTimeout(()=>location.reload(), 700); }
      catch(e){ toast(e.message); }
    };
    $('#clearcfg') && ($('#clearcfg').onclick = () => { if(confirmDo('Desligar a sincronização neste aparelho? Os dados continuam aqui.')){ P.firebaseConfig = null; savePrefs(); setTimeout(()=>location.reload(), 300); } });
    $('#login') && ($('#login').onsubmit = async ev => {
      ev.preventDefault(); const fd = new FormData(ev.target);
      try{ await Cloud.auth.signInWithEmailAndPassword(trim(fd.get('email')), fd.get('password')); toast('Conectado'); render(); }catch(e){ toast(authMsg(e)); }
    });
    $('#signup') && ($('#signup').onclick = async () => {
      const f = $('#login'); if(!f.reportValidity()) return; const fd = new FormData(f);
      try{ await Cloud.auth.createUserWithEmailAndPassword(trim(fd.get('email')), fd.get('password')); toast('Conta criada e conectada'); render(); }catch(e){ toast(authMsg(e)); }
    });
    $('#now') && ($('#now').onclick = async () => { allLocalKeys().forEach(k=>SY.dirty[k]=(SY.dirty[k]||0)+1); await Cloud.flush(); toast(Cloud.status==='ok'?'Tudo sincronizado':'Não foi possível sincronizar agora'); render(); });
    $('#out') && ($('#out').onclick = async () => { if(confirmDo('Sair da conta? Os dados continuam neste aparelho.')){ await Cloud.auth.signOut(); render(); } });
  }};
};



/* ---------- início ---------- */
(async function boot(){
  await DB.open();
  P = Object.assign(P, await DB.get('prefs') || {});
  /* site: a configuração do Firebase pode vir do arquivo config.js (o mesmo do SGST - Documentos) (assim não precisa colar em cada computador) */
  if(!P.firebaseConfig && window.SGTST_FIREBASE && window.SGTST_FIREBASE.apiKey && window.SGTST_FIREBASE.projectId){ P.firebaseConfig = window.SGTST_FIREBASE; savePrefs(); }
  SY = Object.assign(SY, await DB.get('sync') || {});
  const st = await DB.get('state');
  if(st){
    S = normalize(st); ensureOccNumbers();
    await draftsLoad();
    stack = [{v:'home'}]; render(true);
    /* o app foi fechado com o formulário aberto (ex.: Android encerrou ao abrir a câmera): volta direto para ele */
    const open = Object.entries(DRAFTS).filter(([,x]) => x.open && x.savedAt && (Date.now() - new Date(x.savedAt)) < 24*3600e3).sort((a,b) => b[1].savedAt.localeCompare(a[1].savedAt))[0];
    if(open){ go('occForm', open[0]==='new' ? {} : {id:open[0]}); toast('Continuando o registro de onde parou'); }
  }
  else { S = null; const w = VIEWS.welcome(); $('#title').textContent = w.title; $('#view').innerHTML = `<div class="wrap">${w.html}</div>`; w.after(); }
  updateSyncChip();
  Cloud.init();
  window.addEventListener('pagehide', () => { if(DRAFT_FLUSH) DRAFT_FLUSH(true); });
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState==='hidden'){ if(DRAFT_FLUSH) DRAFT_FLUSH(true); saveNow(); stopScanner(); }
    
  });
})();

;/* ===== módulo: equipe ===== */
"use strict";
/* =====================================================================
   SGST · EQUIPE (login, níveis de acesso e usuários) — v1.0
   ---------------------------------------------------------------------
   Compartilhado entre o site (computador) e o APK (celular).
   Não muda o formato dos registros. Define só:
     - em qual espaço da nuvem o app lê e grava (o da empresa, que é o da
       conta do dono: workspaces/{uid do dono}, onde os dados já estão);
     - quem pode o quê (admin, técnico em segurança, gerente — os códigos gravados na nuvem continuam admin, tecnico e consulta);
     - a tela de login, o cadastro de usuários e "Minha conta".
   Sem Firebase configurado, o app funciona como antes (uso local).
   As regras do Firestore (firestore.rules) garantem as permissões também
   na nuvem.
   ===================================================================== */
(function(){
  const TEAM_VERSION = '1.0.0';
  const ROLES = {
    admin:    {l:'Administrador', d:'Tudo: registrar, editar, excluir, custos e parâmetros, importar backup, sincronização e usuários.'},
    tecnico:  {l:'Técnico em Segurança',       d:'Registra, edita e investiga ocorrências, lança custos, cadastra setores e importa planilha. Não exclui ocorrências, não altera parâmetros de custo e não gerencia usuários.'},
    consulta: {l:'Gerente',       d:'Acompanha sem alterar: vê ocorrências, dashboard e apresentação, gera PDF e exporta para o Power BI. Não altera nada.'},
  };
  const roleLabel = r => (ROLES[r] || {l:'—'}).l;
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg || 'sem resposta da nuvem')), ms))]);

  const Team = window.SGSTTeam = {
    VERSION: TEAM_VERSION, ROLES, roleLabel,
    seq: 0, loggingIn: false, unsubMe: null, flash: '',
    enabled(){ return !!P.firebaseConfig; },
    session(){ return (P.session && P.session.uid) ? P.session : null; },
    gated(){ return this.enabled() && !this.session(); },
    role(){ return this.enabled() ? (this.session()?.role || null) : 'admin'; },
    ws(){ return this.session()?.ws || (Cloud.user && Cloud.user.uid) || null; },
    can(what){
      const r = this.role();
      if(r === 'admin') return true;
      if(r === 'tecnico') return ['write','import'].includes(what);
      return false;
    },
    denied(){ if(Date.now() - (this._dn || 0) > 2500){ this._dn = Date.now(); toast(`Seu nível de acesso (${roleLabel(this.role())}) não permite esta ação.`); } },
  };

  /* ---------- quem é o usuário (cadastro na nuvem) ---------- */
  function norm(u, d){
    const owner = d.workspaceId === u.uid;
    return {ws:d.workspaceId, role: owner ? 'admin' : (ROLES[d.role] ? d.role : 'consulta'), name:d.name || '', active: owner ? true : d.active !== false, owner};
  }
  Team.resolve = async function(u){
    const db = Cloud.db, ref = db.collection('sgstUsers').doc(u.uid);
    const snap = await withTimeout(ref.get(), 15000);
    if(snap.exists) return norm(u, snap.data());
    const email = String(u.email || '').toLowerCase();
    if(email){
      let inv = null;
      try{ inv = await db.collection('sgstInvites').doc(email).get(); }catch(e){ inv = null; }
      if(inv && inv.exists){
        const d = inv.data();
        const doc = {workspaceId:d.workspaceId, role:d.role, name:d.name || '', email, active:true, createdAt:nowISO(), createdBy:d.createdBy || '', via:'convite'};
        await ref.set(doc);
        try{ await db.collection('sgstInvites').doc(email).delete(); }catch(e){}
        return norm(u, doc);
      }
    }
    /* sem cadastro e sem convite: é o dono da própria conta (como sempre foi) e vira administrador */
    const doc = {workspaceId:u.uid, role:'admin', name:trim(P.name) || '', email, active:true, owner:true, createdAt:nowISO()};
    await ref.set(doc);
    return norm(u, doc);
  };

  /* acompanha o próprio cadastro: desativação ou troca de nível valem na hora */
  Team.watchMe = function(uid){
    if(this.unsubMe){ try{ this.unsubMe(); }catch(e){} this.unsubMe = null; }
    try{
      this.unsubMe = Cloud.db.collection('sgstUsers').doc(uid).onSnapshot(d => {
        if(!d.exists || !this.session() || this.session().uid !== uid) return;
        const m = norm({uid}, d.data());
        if(!m.active){ this.forceOut('Seu acesso foi desativado pelo administrador.'); return; }
        const s = this.session();
        if(s.role !== m.role || (m.name && s.name !== m.name)){
          const changed = s.role !== m.role;
          P.session = {...s, role:m.role, name:m.name || s.name}; if(m.name) P.name = m.name; savePrefs();
          applyRole();
          if(changed){ toast(`Seu nível de acesso agora é: ${roleLabel(m.role)}`); stack = [{v:'home'}]; render(true); }
        }
      }, () => {});
    }catch(e){}
  };

  /* apaga a cópia local (os dados continuam na nuvem) */
  Team.wipeLocal = async function(){
    if(DRAFT_FLUSH) DRAFT_FLUSH = null;
    S = null; DRAFTS = {};
    SY = {dirty:{}, tomb:{}, metaTs:{}, uid:null};
    await DB.set('state', undefined);
    await DB.set('sync', SY);
    await DB.set('formDrafts', {});
  };
  const pendingCount = () => Object.keys(SY.dirty || {}).filter(k => { try{ return canWrite(k); }catch(e){ return true; } }).length;

  Team.logout = async function(){
    const pend = pendingCount();
    if(pend){
      if(!confirmDo(`Há ${pend} alteração(ões) que ainda não foram enviadas para a nuvem${navigator.onLine ? '' : ' (sem internet)'}. Se sair agora, elas serão perdidas.\n\nSair mesmo assim?`)) return;
    } else if(!confirmDo('Sair da conta?\n\nOs dados ficam guardados na nuvem e voltam quando você entrar de novo. Este aparelho não guarda uma cópia depois de sair.')) return;
    if(this.unsubMe){ try{ this.unsubMe(); }catch(e){} }
    try{ Cloud.stop(); }catch(e){}
    try{ if(Cloud.auth) await Cloud.auth.signOut(); }catch(e){}
    await this.wipeLocal();
    try{ localStorage.removeItem('sgst-last-email'); }catch(e){}
    P.session = null; P.name = ''; await savePrefs();
    try{ sessionStorage.setItem('sgst-flash', 'Você saiu da conta.'); }catch(e){}
    location.reload();
  };
  Team.forceOut = async function(msg){
    if(this.unsubMe){ try{ this.unsubMe(); }catch(e){} }
    try{ Cloud.stop(); }catch(e){}
    try{ if(Cloud.auth) await Cloud.auth.signOut(); }catch(e){}
    await this.wipeLocal();
    try{ localStorage.removeItem('sgst-last-email'); }catch(e){}
    P.session = null; await savePrefs();
    try{ sessionStorage.setItem('sgst-flash', msg); }catch(e){}
    location.reload();
  };

  Team.login = async function(email, pw){
    if(!Cloud.ready || !Cloud.auth){ loginMsg(navigator.onLine ? 'Conectando à nuvem… tente de novo em alguns segundos.' : 'Sem internet. Para entrar neste aparelho é preciso estar conectado.'); return; }
    this.loggingIn = true; loginBusy(true);
    try{
      if(Cloud.user && Cloud.user.email && Cloud.user.email.toLowerCase() !== trim(email).toLowerCase()){ try{ await Cloud.auth.signOut(); }catch(e){} }
      await Cloud.auth.signInWithEmailAndPassword(trim(email), pw);
      if(Cloud.user && !this.session()) Cloud.start();   /* já estava conectado com a mesma conta */
    }catch(e){ this.loggingIn = false; loginBusy(false); loginMsg(authMsg(e)); }
  };

  /* ---------- ligação com o núcleo ---------- */
  /* 1) espaço de dados: o da empresa */
  Cloud.items = function(){ return this.db.collection('workspaces').doc(Team.ws() || this.user.uid).collection('items'); };

  /* 2) início da sincronização: confere o usuário antes */
  const coreStart = Cloud.start.bind(Cloud);
  Cloud.start = async function(){
    const u = this.user;
    if(!Team.enabled()) return coreStart();
    if(!u){ return; }
    const s = Team.session();
    /* sem sessão aberta neste aparelho e sem login pedido agora: não entra sozinho, exige a senha */
    if(!(s && s.uid === u.uid) && !Team.loggingIn){ try{ await this.auth.signOut(); }catch(e){} return; }
    const seq = ++Team.seq;
    this.status = 'sync'; updateSyncChip();
    let m;
    try{ m = await Team.resolve(u); }
    catch(e){
      if(s && s.uid === u.uid) m = {ws:s.ws, role:s.role, name:s.name, active:true, owner:s.owner};   /* sem conexão: vale o último acesso */
      else {
        Team.loggingIn = false; loginBusy(false);
        const msg = /permission/i.test(e.message || e.code || '') ? 'A nuvem recusou o acesso ao cadastro de usuários. Confira se as regras do Firestore foram atualizadas (veja o LEIA-ME).' : 'Não foi possível verificar o seu acesso: ' + (e.message || e);
        loginMsg(msg); try{ await this.auth.signOut(); }catch(_){} return;
      }
    }
    if(seq !== Team.seq || this.user !== u) return;
    if(!m.active){ Team.loggingIn = false; await Team.forceOut('Seu acesso está desativado. Fale com o administrador.'); return; }
    /* dados de outra empresa/conta neste aparelho: não mistura */
    const localWs = SY.ws || SY.uid || null;
    if(S && localWs && localWs !== m.ws){
      const pend = Object.keys(SY.dirty || {}).length;
      if(pend && !confirmDo(`Este aparelho tem ${pend} alteração(ões) de outra conta que não foram enviadas. Para entrar com esta conta, elas serão descartadas. Continuar?`)){
        Team.loggingIn = false; loginBusy(false); try{ await this.auth.signOut(); }catch(_){} return;
      }
      await Team.wipeLocal();
    }
    const wasGated = Team.gated();
    P.session = {uid:u.uid, email:u.email || '', ws:m.ws, role:m.role, name:m.name || '', owner:!!m.owner, at:nowISO()};
    if(m.name) P.name = m.name;
    await savePrefs();
    SY.ws = m.ws;
    if(!S){ S = emptyState(); await saveNow(); }
    Team.loggingIn = false;
    applyRole();
    Team.watchMe(u.uid);
    coreStart();
    if(wasGated){ stack = [{v:'home'}]; render(true); toast(`Bem-vindo${P.name ? ', ' + P.name.split(/\s+/)[0] : ''} · ${roleLabel(m.role)}`); }
    else softRender();
  };

  /* 3) o que pode ser enviado para a nuvem conforme o nível */
  const coreCanWrite = canWrite;
  canWrite = function(k){
    if(!coreCanWrite(k)) return false;
    if(!Team.enabled()) return true;
    const r = Team.role();
    if(r === 'admin') return true;
    if(r !== 'tecnico') return false;
    const [col, id] = splitKey(k);
    if(col === '$meta') return false;
    if(SY.tomb[k] && !(S && (S[col] || []).some(x => x.id === id))) return false;   /* exclusão: só administrador */
    return true;
  };

  /* 4) bloqueio local das alterações (além da tela e das regras da nuvem) */
  const coreUpsert = upsert, coreRemove = removeItem, coreSetMeta = setMeta;
  upsert = function(col, item){ if(Team.enabled() && !Team.can('write')){ Team.denied(); return item; } return coreUpsert(col, item); };
  removeItem = function(col, id){ if(Team.enabled() && !Team.can('admin')){ Team.denied(); return; } return coreRemove(col, id); };
  setMeta = function(key, val){ if(Team.enabled() && !Team.can('admin')){ Team.denied(); return; } return coreSetMeta(key, val); };

  /* 5) sessão encerrada na nuvem (senha trocada, conta removida…): pede login de novo, sem apagar os dados */
  const coreSyncChip = updateSyncChip;
  updateSyncChip = function(){
    coreSyncChip();
    if(Team.enabled() && Cloud.ready && !Cloud.user && Cloud.status === 'login' && Team.session() && !Team.loggingIn){
      P.session = null; savePrefs(); render(true);
    }
  };

  /* ---------- telas ---------- */
  TAB_OF.users = 'more'; TAB_OF.account = 'more'; TAB_OF.noperm = 'home';
  const allowed = v => {
    if(!Team.enabled()) return !['users','account'].includes(v);
    if(v === 'users') return Team.can('admin');
    if(['occForm','costOcc','csvImp'].includes(v)) return Team.can('write');
    return true;
  };

  function loginStatus(){
    if(Cloud.ready) return '';
    if(!navigator.onLine) return 'Sem internet. Para entrar neste aparelho é preciso estar conectado.';
    return Cloud.status === 'erro' ? (Cloud.msg || 'Erro ao conectar à nuvem.') : 'Conectando à nuvem…';
  }
  function loginMsg(t){ const e = q('#tl-err'); if(e){ e.textContent = t; e.hidden = !t; } else if(t) toast(t); }
  function loginBusy(b){ const g = q('#tl-go'); if(g){ g.disabled = b; g.textContent = b ? 'Entrando…' : 'Entrar'; } }

  VIEWS.login = () => {
    let flash = ''; try{ flash = sessionStorage.getItem('sgst-flash') || ''; sessionStorage.removeItem('sgst-flash'); }catch(e){}
    try{ localStorage.removeItem('sgst-last-email'); }catch(e){}   /* v2.1: o site não lembra mais o e-mail de quem saiu */
    return { title:'Entrar', html:`
    <div class="welcome stack team-login">
      <div class="team-badge" aria-hidden="true">${icon('shield')}</div>
      <h2>SGST Acidentes</h2>
      <p class="muted" style="margin-top:0">Entre com o e-mail e a senha cadastrados pelo administrador.</p>
      ${flash ? `<div class="banner" role="status">${esc(flash)}</div>` : ''}
      <form id="tlogin" class="panel team-form" autocomplete="off">
        <div class="field"><label class="lbl" for="tl-email">E-mail</label><input type="email" id="tl-email" name="email" value="" required autocomplete="off" inputmode="email" readonly></div>
        <div class="field"><label class="lbl" for="tl-pass">Senha</label><div class="team-pass"><input type="password" id="tl-pass" name="password" required minlength="6" autocomplete="new-password" readonly><button type="button" class="btn" id="tl-show" aria-pressed="false">Mostrar</button></div></div>
        <p class="team-err" id="tl-err" role="alert" hidden></p>
        <button class="btn primary full" type="submit" id="tl-go">Entrar</button>
        <button class="btn full" type="button" id="tl-forgot" style="margin-top:8px">Esqueci minha senha</button>
      </form>
      <p class="small muted" id="tl-status" aria-live="polite">${esc(loginStatus())}</p>
      <p class="small muted">Não tem acesso? Peça ao administrador do SGST.</p>
      <p class="small muted">Versão ${VERSION} · equipe ${TEAM_VERSION}</p>
    </div>`,
    after(){
      const f = q('#tlogin');
      q('#tl-show').onclick = ev => { const p = q('#tl-pass'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; ev.currentTarget.textContent = on ? 'Ocultar' : 'Mostrar'; ev.currentTarget.setAttribute('aria-pressed', String(on)); };
      f.onsubmit = ev => {
        ev.preventDefault(); loginMsg('');
        const email = trim(f.email.value), pw = f.password.value;
        if(!email || !f.email.checkValidity()) return loginMsg('Digite um e-mail válido.');
        if(pw.length < 6) return loginMsg('A senha tem pelo menos 6 caracteres.');
        Team.login(email, pw);
      };
      q('#tl-forgot').onclick = async () => {
        const email = trim(f.email.value);
        if(!email || !f.email.checkValidity()){ loginMsg('Digite o seu e-mail acima e toque de novo em "Esqueci minha senha".'); f.email.focus(); return; }
        if(!Cloud.ready){ loginMsg(loginStatus()); return; }
        try{ await Cloud.auth.sendPasswordResetEmail(email); loginMsg(''); toast('Se o e-mail estiver cadastrado, chega uma mensagem para criar uma nova senha (confira o spam).'); }
        catch(e){ loginMsg(authMsg(e)); }
      };
      /* caixas sempre vazias ao abrir: só liberam a digitação no clique (o navegador não preenche sozinho)
         e, se o navegador preencher mesmo assim, são limpas logo depois — a não ser que a pessoa já tenha digitado */
      const typed = new Set();
      [f.email, f.password].forEach(el => {
        el.addEventListener('focus', () => el.removeAttribute('readonly'));
        el.addEventListener('input', ev => { if(ev.isTrusted && ev.inputType) typed.add(el); });
      });
      const wipe = () => [f.email, f.password].forEach(el => { if(!typed.has(el) && el.value) el.value = ''; });
      [0, 150, 600, 1500].forEach(t => setTimeout(wipe, t));
      f.email.focus();
      document.documentElement.classList.add('team-gated');
    }};
  };

  VIEWS.noperm = () => ({ title:'Sem permissão', html:`<div class="dk-empty team-noperm">${icon('lock')}<b>Seu nível de acesso não permite esta tela</b><span>Você entrou como <b>${esc(roleLabel(Team.role()))}</b>. Se precisar, peça ao administrador para mudar o seu nível.</span><div class="actions"><button class="btn primary" id="np-home">Voltar ao início</button></div></div>`,
    after(){ q('#np-home').onclick = () => { stack = [{v:'home'}]; render(true); }; }});

  VIEWS.account = () => {
    const s = Team.session() || {};
    return { title:'Minha conta', html:`
    <div class="panel stack">
      <div class="row"><span class="team-av">${esc(initials(s.name || s.email))}</span><span class="grow"><b>${esc(s.name || 'Sem nome cadastrado')}</b><br><span class="small muted">${esc(s.email || '')}</span></span><span class="chip c-rec">${esc(roleLabel(s.role))}</span></div>
      <p class="small muted" style="margin:0">${esc((ROLES[s.role] || {}).d || '')}</p>
      ${s.owner ? '<p class="small muted" style="margin:0">Você é o <b>dono da conta</b> da empresa: os dados ficam no seu espaço na nuvem.</p>' : ''}
    </div>
    <h2>Trocar senha</h2>
    <form id="tpw" class="panel" autocomplete="off">
      ${fld('Senha atual', '<input type="password" name="cur" required autocomplete="current-password">')}
      <div class="grid2">${fld('Nova senha (mínimo 6)', '<input type="password" name="nw" required minlength="6" autocomplete="new-password">')}${fld('Repita a nova senha', '<input type="password" name="nw2" required minlength="6" autocomplete="new-password">')}</div>
      <p class="team-err" id="tpw-err" role="alert" hidden></p>
      <button class="btn primary" type="submit">Trocar senha</button>
    </form>
    ${Team.can('admin') ? `<h2>Contas da equipe</h2>
    <div class="panel stack"><p class="small muted" style="margin:0">Como administrador, você muda aqui o <b>nível de acesso</b> (cargo), o nome, desativa ou reativa e envia uma <b>nova senha</b> para cada pessoa.</p>
      <div class="actions"><button class="btn" type="button" id="tnewu">Cadastrar novo usuário</button></div></div>
    <div id="tulist" class="stack">${Cloud.user && navigator.onLine ? '<div class="panel muted small">Carregando…</div>' : '<div class="panel muted small">Conecte-se à internet para ver e editar as contas.</div>'}</div>` : ''}
    <h2>Sair</h2>
    <div class="panel stack"><p class="small muted" style="margin:0">Ao sair, este aparelho apaga a cópia local. Os dados continuam na nuvem.</p><button class="btn danger" id="tout"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /></svg> Sair da conta</button></div>`,
    after(){
      q('#tout').onclick = () => Team.logout();
      if(Team.can('admin')){ const nb = q('#tnewu'); if(nb) nb.onclick = () => go('users'); teamList('account'); }
      const f = q('#tpw'), err = t => { const e = q('#tpw-err'); e.textContent = t; e.hidden = !t; };
      f.onsubmit = async ev => {
        ev.preventDefault(); err('');
        if(f.nw.value.length < 6) return err('A nova senha precisa ter pelo menos 6 caracteres.');
        if(f.nw.value !== f.nw2.value) return err('As duas senhas novas não são iguais.');
        if(!Cloud.user) return err('Sem conexão com a nuvem agora. Tente quando estiver online.');
        try{
          const cred = firebase.auth.EmailAuthProvider.credential(Cloud.user.email, f.cur.value);
          await Cloud.user.reauthenticateWithCredential(cred);
          await Cloud.user.updatePassword(f.nw.value);
          f.reset(); toast('Senha trocada');
        }catch(e){ err(authMsg(e)); }
      };
    }};
  };

  /* ---------- usuários (administrador) ---------- */
  const initials = t => String(t || 'U').split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(x => x[0].toUpperCase()).join('') || 'U';
  const genPass = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; const r = new Uint32Array(10); crypto.getRandomValues(r); r.forEach(n => s += a[n % a.length]); return s; };
  Team.listUsers = async function(){
    const ws = this.ws(), db = Cloud.db;
    const [us, inv] = await Promise.all([
      db.collection('sgstUsers').where('workspaceId', '==', ws).get(),
      db.collection('sgstInvites').where('workspaceId', '==', ws).get().catch(() => ({docs:[]})),
    ]);
    return {users: us.docs.map(d => ({uid:d.id, ...d.data()})), invites: inv.docs.map(d => ({email:d.id, ...d.data()}))};
  };
  Team.createUser = async function({name, email, password, role}){
    const ws = this.ws(); email = trim(email).toLowerCase();
    const app2 = firebase.initializeApp(P.firebaseConfig, 'sgst-cadastro-' + Date.now());
    try{
      const cred = await app2.auth().createUserWithEmailAndPassword(email, password);
      await Cloud.db.collection('sgstUsers').doc(cred.user.uid).set({workspaceId:ws, role, name, email, active:true, createdAt:nowISO(), createdBy:this.session().email});
      logHist('Usuário', `Cadastrado: ${name} (${email}) · ${roleLabel(role)}`);
      return {created:true};
    }catch(e){
      if(e && e.code === 'auth/email-already-in-use'){
        await Cloud.db.collection('sgstInvites').doc(email).set({workspaceId:ws, role, name, email, createdAt:nowISO(), createdBy:this.session().email});
        logHist('Usuário', `Convite: ${name} (${email}) · ${roleLabel(role)}`);
        return {invite:true};
      }
      throw e;
    }finally{
      /* fecha a conexão auxiliar em segundo plano (não segura a tela) */
      Promise.resolve().then(() => app2.auth().signOut()).catch(() => {}).then(() => app2.delete()).catch(() => {});
    }
  };
  Team.updateUser = async function(uid, patch){
    await Cloud.db.collection('sgstUsers').doc(uid).update({...patch, updatedAt:nowISO(), updatedBy:this.session().email});
  };

  /* lista da equipe com edição (nível/cargo, nome, ativo, nova senha) — usada em Usuários e em Minha conta */
  async function teamList(view){
        const online = !!Cloud.user && navigator.onLine;
        if(!online) return;
        const loadList = () => teamList(view);
        let data;
        try{ data = await Team.listUsers(); }catch(e){ const box = q('#tulist'); if(box) box.innerHTML = `<div class="panel" style="color:var(--red)">Não foi possível carregar os usuários: ${esc(/permission/i.test(e.message || e.code || '') ? 'a nuvem recusou o acesso (confira as regras do Firestore no LEIA-ME).' : (e.message || e))}</div>`; return; }
        const box = q('#tulist'); if(!box || cur().v !== view) return;   /* a tela pode ter sido redesenhada pela sincronização */
        const me = Team.session().uid;
        const users = data.users.sort((a,b) => (b.workspaceId === b.uid) - (a.workspaceId === a.uid) || String(a.name || a.email).localeCompare(String(b.name || b.email), 'pt-BR'));
        box.innerHTML = users.map(u => {
          const owner = u.uid === u.workspaceId, self = u.uid === me, act = u.active !== false;
          return `<div class="panel team-user${act ? '' : ' off'}" data-uid="${esc(u.uid)}">
            <span class="team-av">${esc(initials(u.name || u.email))}</span>
            <span class="grow team-ui"><b>${esc(u.name || '(sem nome)')}</b>${self ? ' <span class="small muted">(você)</span>' : ''}<br><span class="small muted">${esc(u.email || '')}</span></span>
            ${owner ? '<span class="chip c-rec">Dono da conta · Administrador</span><span class="team-uact"><button class="btn" data-uname>Nome</button></span>' :
              `<select data-urole aria-label="Nível de ${esc(u.name || u.email)}" ${self ? 'disabled title="Você não pode mudar o seu próprio nível"' : ''}>${Object.entries(ROLES).map(([k,x]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${esc(x.l)}</option>`).join('')}</select>
               <span class="chip ${act ? 'c-ok' : 'c-venc'}">${act ? 'Ativo' : 'Desativado'}</span>
               <span class="team-uact"><button class="btn" data-ureset><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" /><circle cx="16.5" cy="7.5" r=".5" fill="currentColor" /></svg> Redefinir senha</button><button class="btn" data-uname>Nome</button>${self ? '' : `<button class="btn ${act ? 'danger' : ''}" data-uactive>${act ? 'Desativar' : 'Reativar'}</button>`}</span>`}
          </div>`;
        }).join('') + data.invites.map(i => `<div class="panel team-user inv"><span class="team-av">${esc(initials(i.name || i.email))}</span><span class="grow team-ui"><b>${esc(i.name || i.email)}</b><br><span class="small muted">${esc(i.email)} · convite pendente (${esc(roleLabel(i.role))})</span></span><span class="chip c-warn">Aguardando primeiro acesso</span></div>`).join('')
          || '<div class="panel muted small">Nenhum usuário cadastrado ainda.</div>';
        box.querySelectorAll('[data-uid]').forEach(row => {
          const uid = row.dataset.uid, u = users.find(x => x.uid === uid);
          const rs = row.querySelector('[data-urole]');
          if(rs) rs.onchange = async () => { try{ await Team.updateUser(uid, {role:rs.value}); logHist('Usuário', `${u.name || u.email}: nível ${roleLabel(rs.value)}`); toast('Nível alterado'); }catch(e){ toast('Não foi possível alterar: ' + (e.message || e)); loadList(); } };
          const ra = row.querySelector('[data-uactive]');
          if(ra) ra.onclick = async () => {
            const on = u.active === false;
            if(!on && !confirmDo(`Desativar ${u.name || u.email}? A pessoa perde o acesso na hora (os registros dela continuam).`)) return;
            try{ await Team.updateUser(uid, {active:on}); logHist('Usuário', `${u.name || u.email}: ${on ? 'reativado' : 'desativado'}`); toast(on ? 'Usuário reativado' : 'Usuário desativado'); loadList(); }catch(e){ toast('Não foi possível alterar: ' + (e.message || e)); }
          };
          const rn = row.querySelector('[data-uname]');
          if(rn) rn.onclick = async () => { const n = prompt('Nome do usuário:', u.name || ''); if(n === null || !trim(n)) return; try{ await Team.updateUser(uid, {name:trim(n)}); toast('Nome alterado'); loadList(); }catch(e){ toast('Não foi possível alterar: ' + (e.message || e)); } };
          const rr = row.querySelector('[data-ureset]');
          if(rr) rr.onclick = async () => { if(!confirmDo(`Enviar para ${u.email} um e-mail para criar uma nova senha?`)) return; try{ await Cloud.auth.sendPasswordResetEmail(u.email); toast('E-mail de nova senha enviado (peça para conferir o spam)'); }catch(e){ toast(authMsg(e)); } };
        });
      }

  VIEWS.users = (r) => {
    const online = !!Cloud.user && navigator.onLine;
    return { title:'Usuários', html:`
    ${online ? '' : '<div class="banner">Para cadastrar e alterar usuários é preciso estar conectado à internet.</div>'}
    <form id="tuform" class="panel team-form" autocomplete="off">
      <h3 class="team-h">Novo usuário</h3>
      <div class="grid2">${fld('Nome', '<input type="text" name="name" required placeholder="Ex.: Maria Souza">')}${fld('E-mail', '<input type="email" name="email" required placeholder="nome@empresa.com.br" autocomplete="off">')}</div>
      <div class="grid2">${fld('Senha inicial (mínimo 6)', '<div class="team-pass"><input type="text" name="password" required minlength="6" autocomplete="off" spellcheck="false"><button type="button" class="btn" id="tugen">Gerar</button></div>')}${fld('Nível de acesso', `<select name="role">${Object.entries(ROLES).map(([k,x]) => `<option value="${k}" ${k === 'tecnico' ? 'selected' : ''}>${esc(x.l)}</option>`).join('')}</select>`)}</div>
      <p class="team-err" id="tu-err" role="alert" hidden></p>
      <p class="small muted" style="margin:0 0 10px">Entregue o e-mail e a senha para a pessoa. Ela pode trocar a senha em <b>Minha conta</b>.</p>
      <button class="btn primary" type="submit" ${online ? '' : 'disabled'}>Criar usuário</button>
    </form>
    <h2>Equipe</h2>
    <div id="tulist" class="stack"><div class="panel muted small">${online ? 'Carregando…' : 'Conecte-se para ver a lista.'}</div></div>
    <h2>Níveis de acesso</h2>
    <div class="panel"><dl class="dl">${Object.values(ROLES).map(x => `<dt><b>${esc(x.l)}</b></dt><dd>${esc(x.d)}</dd>`).join('')}</dl></div>`,
    after(){
      const f = q('#tuform'), err = t => { const e = q('#tu-err'); e.textContent = t; e.hidden = !t; };
      q('#tugen').onclick = () => { f.password.value = genPass(); f.password.select(); };
      f.onsubmit = async ev => {
        ev.preventDefault(); err('');
        const d = {name:trim(f.name.value), email:trim(f.email.value), password:f.password.value, role:f.role.value};
        if(!d.name) return err('Digite o nome.');
        if(!d.email || !f.email.checkValidity()) return err('Digite um e-mail válido.');
        if(d.password.length < 6) return err('A senha inicial precisa ter pelo menos 6 caracteres.');
        const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Criando…';
        try{
          const res = await Team.createUser(d);
          toast(res.invite ? 'Esse e-mail já tinha conta: o acesso foi liberado como convite.' : `Usuário criado: ${d.email}`);
          if(res.invite) alert(`O e-mail ${d.email} já tem uma conta no Firebase (por exemplo, já usa o SGST Documentos).\n\nO acesso foi liberado como convite: a pessoa entra com a senha que ela já usa e passa a ver os dados da empresa como ${roleLabel(d.role)}.`);
          f.reset(); f.role.value = 'tecnico'; loadList();
        }catch(e){ err(authMsg(e)); }
        finally{ b.disabled = false; b.textContent = 'Criar usuário'; }
      };
      const loadList = () => teamList('users');
      loadList();
    }};
  };

  /* ---------- nível de acesso na tela ---------- */
  function applyRole(){
    const h = document.documentElement, on = Team.enabled() && !!Team.session();
    h.classList.toggle('team-on', on);
    ['admin','tecnico','consulta'].forEach(r => h.classList.toggle('role-' + r, on && Team.role() === r));
    h.classList.toggle('team-gated', Team.gated());
  }
  Team.applyRole = applyRole;

  /* painel "Conta e equipe" no topo da tela Mais */
  function moreExtras(){
    if(!Team.session()) return;
    const w = q('#view .wrap'); if(!w || q('.team-acc', w)) return;
    const s = Team.session();
    w.insertAdjacentHTML('afterbegin', `<h2>Conta e equipe</h2><div class="panel stack team-acc">
      <div class="row"><span class="team-av">${esc(initials(s.name || s.email))}</span><span class="grow"><b>${esc(s.name || s.email)}</b><br><span class="small muted">${esc(s.email)} · ${esc(roleLabel(s.role))}</span></span></div>
      <div class="actions"><button class="btn" data-team="account"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17.925 20.056a6 6 0 0 0-11.851.001" /><circle cx="12" cy="11" r="4" /><circle cx="12" cy="12" r="10" /></svg> Minha conta</button>${Team.can('admin') ? '<button class="btn" data-team="users"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" /></svg> Usuários</button>' : ''}<button class="btn danger" data-team="logout"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /></svg> Sair</button></div></div>`);
    w.querySelectorAll('[data-team]').forEach(b => b.onclick = () => { const a = b.dataset.team; if(a === 'logout') Team.logout(); else go(a); });
    /* "Você": o nome vem do cadastro da equipe */
    const me = q('#me'); if(me){ const pn = me.closest('.panel'), h = pn && pn.previousElementSibling; if(pn) pn.style.display = 'none'; if(h && h.tagName === 'H2') h.style.display = 'none'; }
  }

  const coreRender = render;
  render = function(scrollTop){
    applyRole();
    if(Team.gated()){
      if(q('#tlogin')){ const st = q('#tl-status'); if(st) st.textContent = loginStatus(); return; }
      if(DRAFT_FLUSH){ const fl = DRAFT_FLUSH; DRAFT_FLUSH = null; try{ fl(false); }catch(e){} }
      const w = VIEWS.login();
      q('#title').textContent = w.title;
      const st = q('#subtitle'); if(st){ st.textContent = ''; st.classList.add('hidden'); }
      q('#backbtn').classList.add('hidden');
      q('#view').innerHTML = `<div class="wrap">${w.html}</div>`;
      q('#view').dataset.view = 'login';
      qa('#tabs button').forEach(b => b.setAttribute('aria-current', 'false'));
      w.after();
      return;
    }
    if(S && !allowed(cur().v)) stack[stack.length - 1] = {v:'noperm', from:cur().v};
    coreRender(scrollTop);
    if(S){
      q('#view').dataset.view = cur().v;
      const v = cur().v;
      if(v === 'more') moreExtras();
      if(v === 'cloud' && Team.enabled()){
        const out = q('#out'); if(out) out.onclick = () => Team.logout();
        const su = q('#signup'); if(su) su.remove();
      }
    }
  };
  const coreWelcome = VIEWS.welcome;
  VIEWS.welcome = () => Team.gated() ? VIEWS.login() : coreWelcome();
  applyRole();
})();

;/* ===== módulo: power bi ===== */
"use strict";
/* =====================================================================
   SGST · EXPORTAÇÃO PARA O POWER BI — v1.0
   Gera um Excel (.xlsx) com tabelas nomeadas, prontas para o Power BI:
   tOcorrencias, tPartesCorpo, tNaturezaLesao, tIshikawa, tFatores, tEPIs,
   tCustos, tSetores, tUnidades, tRiscos, tParametros.
   Só lê os dados (não grava nada). Os custos usam a mesma regra do app
   (occCost). O arquivo tem sempre o mesmo nome, para o Power BI só
   "Atualizar" depois de substituir o arquivo.
   Compartilhado entre o site e o APK. Sem bibliotecas externas.
   ===================================================================== */
(function(){
  const PBI_VERSION = '1.0.0';
  const FILE_NAME = 'SGST_Acidentes_PowerBI.xlsx';

  /* ---------- gerador de .xlsx (zip sem compressão + XML do Office Open XML) ---------- */
  const enc = new TextEncoder();
  const CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for(let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files){
    const parts = [], central = []; let off = 0;
    const d = new Date(), dt = ((d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate()) & 0xFFFF, tm = (d.getHours() << 11 | d.getMinutes() << 5 | (d.getSeconds() >> 1)) & 0xFFFF;
    files.forEach(f => {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    });
    const cs = central.reduce((s, x) => s + x.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    const all = [...parts, ...central, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
    let p = 0; all.forEach(x => { out.set(x, p); p += x.length; });
    return out;
  }
  const xe = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colName = i => { let s = ''; i++; while(i > 0){ const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const EPOCH = Date.UTC(1899, 11, 30);
  const serial = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/); if(!m) return null; return (Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - EPOCH) / 86400000; };
  const localDT = iso => { if(!iso) return null; const d = new Date(iso); if(isNaN(d)) return null; return serial(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`); };

  /* tipos de coluna: t = texto, n = número, d = data, dt = data e hora, m = moeda */
  function buildXlsx(sheets){
    const sst = [], sstIdx = new Map();
    const si = s => { s = String(s); if(!sstIdx.has(s)){ sstIdx.set(s, sst.length); sst.push(s); } return sstIdx.get(s); };
    const STY = {h:1, t:0, n:0, d:2, dt:3, m:4};
    const files = [];
    sheets.forEach((sh, k) => {
      const n = k + 1, cols = sh.cols, rows = sh.rows, last = colName(cols.length - 1), lastRow = rows.length + 1;
      const widths = cols.map((c, i) => Math.min(60, Math.max(c.h.length + 3, c.w || 10, ...rows.slice(0, 200).map(r => r[i] == null ? 0 : String(r[i]).length * (c.t === 'd' ? 0 : 1) + 2))));
      let x = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:${last}${lastRow}"/><sheetViews><sheetView workbookViewId="0"${k === 0 ? ' tabSelected="1"' : ''}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${widths.map((w, i) => `<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`;
      x += `<row r="1">${cols.map((c, i) => `<c r="${colName(i)}1" t="s" s="1"><v>${si(c.h)}</v></c>`).join('')}</row>`;
      rows.forEach((r, ri) => {
        const rn = ri + 2;
        x += `<row r="${rn}">` + r.map((v, i) => {
          const c = cols[i], ref = colName(i) + rn;
          if(v === null || v === undefined || v === '') return '';
          if(c.t === 'n' || c.t === 'm'){ const num = Number(v); return isFinite(num) ? `<c r="${ref}" s="${STY[c.t]}"><v>${num}</v></c>` : `<c r="${ref}" t="s"><v>${si(v)}</v></c>`; }
          if(c.t === 'd' || c.t === 'dt'){ const sv = typeof v === 'number' ? v : (c.t === 'd' ? serial(v) : localDT(v)); return sv === null ? '' : `<c r="${ref}" s="${STY[c.t]}"><v>${sv}</v></c>`; }
          return `<c r="${ref}" t="s"><v>${si(v)}</v></c>`;
        }).join('') + '</row>';
      });
      x += `</sheetData><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>`;
      files.push({name:`xl/worksheets/sheet${n}.xml`, data:x});
      files.push({name:`xl/worksheets/_rels/sheet${n}.xml.rels`, data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table${n}.xml"/></Relationships>`});
      files.push({name:`xl/tables/table${n}.xml`, data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="${n}" name="${sh.table}" displayName="${sh.table}" ref="A1:${last}${Math.max(lastRow, 2)}" totalsRowShown="0"><autoFilter ref="A1:${last}${Math.max(lastRow, 2)}"/><tableColumns count="${cols.length}">${cols.map((c, i) => `<tableColumn id="${i+1}" name="${xe(c.h)}"/>`).join('')}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`});
    });
    const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>${sheets.map((s, k) => `<Override PartName="/xl/worksheets/sheet${k+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/tables/table${k+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>`).join('')}</Types>`;
    const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, k) => `<sheet name="${xe(s.name)}" sheetId="${k+1}" r:id="rId${k+1}"/>`).join('')}</sheets></workbook>`;
    const wbr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, k) => `<Relationship Id="rId${k+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId${sheets.length+2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/><numFmt numFmtId="166" formatCode="&quot;R$&quot; #,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    const ss = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sst.length}" uniqueCount="${sst.length}">${sst.map(s => `<si><t xml:space="preserve">${xe(s)}</t></si>`).join('')}</sst>`;
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>SGST Acidentes · dados para Power BI</dc:title><dc:creator>SGST Acidentes</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
    const app = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>SGST Acidentes</Application></Properties>`;
    return zip([
      {name:'[Content_Types].xml', data:ct},
      {name:'_rels/.rels', data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`},
      {name:'docProps/core.xml', data:core}, {name:'docProps/app.xml', data:app},
      {name:'xl/workbook.xml', data:wb}, {name:'xl/_rels/workbook.xml.rels', data:wbr},
      {name:'xl/styles.xml', data:styles}, {name:'xl/sharedStrings.xml', data:ss},
      ...files,
    ]);
  }

  /* ---------- tabelas (só dados registrados; mesma regra de custo do app) ---------- */
  const T = s => s == null ? '' : String(s);
  const list = v => [].concat(v || []).map(T).filter(Boolean);
  const tipo = t => t === 'ACIDENTE' ? 'Acidente' : t === 'INCIDENTE' ? 'Incidente' : 'Ocorrência';
  const CLS = {com:'Com afastamento', sem:'Sem afastamento', ps:'Primeiros socorros'};
  const num = v => (v === '' || v == null || !isFinite(Number(v))) ? null : Number(v);
  function tables(withSalary){
    const occ = [...(S.occurrences || [])].sort((a,b) => ((a.eventDate||'')+(a.eventTime||'')).localeCompare((b.eventDate||'')+(b.eventTime||'')));
    const ws = id => nameOf('workSectors', id), un = id => nameOf('units', id);
    const key = o => [o.id, occNum(o)];
    const C = (h, t='t', w) => ({h, t, w});
    const sheets = [];
    sheets.push({name:'Ocorrencias', table:'tOcorrencias', cols:[C('ID',),C('Nº'),C('Ano','n'),C('Mês','n'),C('Tipo'),C('Classificação'),C('Status'),C('Situação'),C('Data','d',12),C('Hora'),C('Dia da semana'),C('Turno'),C('Unidade'),C('Setor'),C('Local exato'),C('Pessoa envolvida'),C('Matrícula'),C('Função'),C('Vínculo'),C('Tipo de acidente'),C('Resultou em óbito'),C('Houve lesão'),C('Lado do corpo'),C('Agente causador'),C('Potencial de gravidade'),C('Dias de afastamento','n'),C('Dias de tratamento','n'),C('Primeiros socorros'),C('Atendimento médico'),C('Local do atendimento'),C('Usava EPI'),C('EPI adequado'),C('Treinamento preventivo'),C('Trabalhava sozinho'),C('Hora extra'),C('Equipamento envolvido'),C('Causa raiz'),C('Ações corretivas'),C('Descrição'),C('Fotos','n'),C('Custo total','m'),C('Registrada em','dt',16),C('Atualizada em','dt',16)],
      rows: occ.map(o => { const a = o.accidentDetails || {}, d = occDay(o), ac = o.eventType === 'ACIDENTE', k = ac ? occCost(o) : null;
        return [o.id, occNum(o), /^\d{4}/.test(d) ? +d.slice(0,4) : null, /^\d{4}-\d{2}/.test(d) ? +d.slice(5,7) : null, tipo(o.eventType), ac ? CLS[accClass(o)] || '' : (o.eventType === 'INCIDENTE' ? 'Incidente' : ''), o.status, isOpenOcc(o) ? 'Em aberto' : 'Concluída', d, o.eventTime, a.weekDay || weekDayOf(d), a.shift, un(o.unitId), ws(o.workSectorId), o.exactLocation, o.personInvolved, a.registration, a.role, a.origin, a.accidentKind, a.death, o.hadInjury, a.bodySide, a.injuryAgent, a.potential, ac ? (num(a.absenceDays) || 0) : null, num(a.treatmentDays), o.firstAid, o.medicalCare, [a.medicalPlaceType, a.medicalPlaceName].filter(Boolean).join(' · '), a.worePpe, a.adequatePpe, a.preventiveTraining, a.workingAlone, a.overtime, o.equipmentInvolved, a.rootCause, a.correctiveActions, o.description, (o.media || []).length, k && costEntered(o) ? Math.round(k.total * 100) / 100 : null, o.createdAt, o.updatedAt]; })});
    const long = (name, table, h, pick) => { const rows = []; occ.forEach(o => pick(o).forEach(v => rows.push([...key(o), occDay(o), tipo(o.eventType), ws(o.workSectorId), ...[].concat(v)]))); sheets.push({name, table, cols:[C('ID'),C('Nº'),C('Data','d',12),C('Tipo'),C('Setor'),...h], rows}); };
    long('Partes do corpo', 'tPartesCorpo', [C('Parte do corpo')], o => list(o.accidentDetails?.bodyParts));
    long('Natureza da lesao', 'tNaturezaLesao', [C('Natureza da lesão')], o => list(o.accidentDetails?.injuryNature));
    long('Ishikawa', 'tIshikawa', [C('Categoria (M)'),C('Causa'),C('É a causa raiz')], o => { const a = o.accidentDetails || {}, ish = a.ishikawa || {}; return ISH.flatMap(([k, l]) => list(ish[k]).map(c => [l, c, a.rootCause === `${l}: ${c}` ? 'Sim' : 'Não'])); });
    long('Fatores', 'tFatores', [C('Origem'),C('Fator')], o => { const a = o.accidentDetails || {}; return [...list(a.interviewFactors).map(f => ['Entrevista', f]), ...list(a.fieldFactors).map(f => ['Campo', f])]; });
    long('EPIs', 'tEPIs', [C('EPI'),C('Estava usando')], o => { const a = o.accidentDetails || {}, used = list(a.ppeUsed); if(!used.length && !a.worePpe) return []; return [...new Set([...PPE_LIST, ...used])].map(p => [p, used.includes(p) ? 'Sim' : 'Não']); });
    const acc = occ.filter(o => o.eventType === 'ACIDENTE');
    sheets.push({name:'Custos', table:'tCustos', cols:[C('ID'),C('Nº'),C('Data','d',12),C('Ano','n'),C('Mês','n'),C('Pessoa envolvida'),C('Setor'),C('Custo lançado'),C('Dias de afastamento','n'),C('Dias pagos pela empresa','n'),...(withSalary ? [C('Salário mensal','m'),C('Salário com encargos','m')] : []),C('Encargos %','n'),C('Custo do afastamento','m'),C('Custo operacional','m'),C('Custo total','m')],
      rows: acc.map(o => { const k = occCost(o), d = occDay(o); return [o.id, occNum(o), d, /^\d{4}/.test(d) ? +d.slice(0,4) : null, /^\d{4}-\d{2}/.test(d) ? +d.slice(5,7) : null, o.personInvolved, ws(o.workSectorId), costEntered(o) ? 'Sim' : 'Não', k.days, k.paidDays, ...(withSalary ? [k.salary || null, k.salary ? Math.round(k.salaryFull * 100) / 100 : null] : []), k.charges, k.daysCost, k.oper, Math.round(k.total * 100) / 100]; })});
    sheets.push({name:'Setores', table:'tSetores', cols:[C('ID'),C('Setor'),C('Unidade')], rows:(S.workSectors || []).map(w => [w.id, w.name, un(w.unitId)])});
    sheets.push({name:'Unidades', table:'tUnidades', cols:[C('ID'),C('Unidade')], rows:(S.units || []).map(u => [u.id, u.name])});
    sheets.push({name:'Riscos e desvios', table:'tRiscos', cols:[C('ID'),C('Tipo'),C('Data','d',12),C('Setor'),C('Status')], rows:(S.riskRecords || []).map(r => [r.id, r.type, String(r.date || '').slice(0,10), ws(r.workSectorId), r.status])});
    const t = new Date();
    sheets.push({name:'Parametros', table:'tParametros', cols:[C('Parâmetro'),C('Valor')], rows:[
      ['Exportado em', t.toLocaleString('pt-BR')], ['Empresa', T(S.company?.tradeName || S.company?.name)], ['Funcionários (para custo por funcionário)', T(headcount() || '')],
      ['Encargos sobre o salário (%)', T(chargesPct())], ['Regra do custo', COST_RULE()], ['Ocorrências exportadas', T(occ.length)], ['Versão', `SGST Acidentes ${VERSION} · Power BI ${PBI_VERSION}`]]});
    return sheets;
  }

  async function exportPBI(btn){
    if(!S) return;
    const old = btn ? btn.innerHTML : '';
    if(btn){ btn.disabled = true; btn.textContent = 'Gerando Excel…'; }
    try{
      const T2 = window.SGSTTeam;
      const withSalary = !T2 || !T2.enabled() || T2.can('write');
      const bytes = buildXlsx(tables(withSalary));
      let b = ''; for(let i = 0; i < bytes.length; i += 0x8000) b += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      await shareFile(FILE_NAME, 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + btoa(b), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', true);
      toast(`Excel para o Power BI gerado (${(S.occurrences || []).length} ocorrências)`);
    }catch(e){ toast('Não foi possível gerar o Excel: ' + (e.message || e)); }
    finally{ if(btn){ btn.disabled = false; btn.innerHTML = old; } }
  }
  window.SGSTPowerBI = {VERSION:PBI_VERSION, FILE_NAME, exportPBI, tables, buildXlsx};

  /* botão na tela Mais (celular e computador) */
  const prevRender = render;
  render = function(scrollTop){
    prevRender(scrollTop);
    if(!S || cur().v !== 'more' || (window.SGSTTeam && SGSTTeam.gated())) return;
    const w = document.querySelector('#view .wrap'); if(!w || w.querySelector('#pbi')) return;
    const anchor = [...w.querySelectorAll('h2')].find(h => /Cadastros/.test(h.textContent));
    const html = `<h2>Power BI</h2><div class="panel stack"><p class="small muted" style="margin:0">Gera o Excel <b>${FILE_NAME}</b> com as tabelas prontas para o Power BI (ocorrências, partes do corpo, natureza da lesão, Ishikawa, fatores, EPIs, custos, setores e riscos). Substitua o arquivo antigo pelo novo e clique em <b>Atualizar</b> no Power BI.</p><button class="btn primary" id="pbi">${icon('file-chart-column')} Exportar para o Power BI (Excel)</button></div>`;
    if(anchor) anchor.insertAdjacentHTML('beforebegin', html); else w.insertAdjacentHTML('beforeend', html);
    document.querySelector('#pbi').onclick = ev => exportPBI(ev.currentTarget);
  };
})();

;/* ===== módulo: desktop ===== */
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
  const SEARCH_SVG = icon('search');
  const typeBadge = t => `<span class="dk-type ${t==='ACIDENTE' ? 't-acc' : t==='INCIDENTE' ? 't-inc' : ''}">${typeName(t)}</span>`;

  /* ---------- menu lateral (só módulos que existem no app) ---------- */
  const NAV = [
    {g:'Visão geral', items:[
      {k:'home',    l:'Início',                ic:'house'},
      {k:'dash',    l:'Dashboard',             ic:'chart-column', sc:'2'},
    ]},
    {g:'Gestão de ocorrências', items:[
      {k:'occs',    l:'Ocorrências',           ic:'file-exclamation-point', sc:'3', count:true},
      {k:'new',     l:'Registrar ocorrência',  ic:'plus',  sc:'N'},
      {k:'costSet', l:'Custos dos acidentes',  ic:'circle-dollar-sign', sc:'4'},
    ]},
    {g:'Cadastros e dados', items:[
      {k:'places',  l:'Unidades e setores',    ic:'building-2', sc:'5'},
      {k:'csvImp',  l:'Importar planilha',     ic:'file-up'},
    ]},
    {g:'Sistema', items:[
      {k:'users',   l:'Usuários',              ic:'users'},
      {k:'cloud',   l:'Sincronização',         ic:'refresh-cw'},
      {k:'more',    l:'Configurações e backup', ic:'settings', sc:'6'},
    ]},
  ];
  const NAV_FLAT = NAV.flatMap(g => g.items.map(x => ({...x, g:g.g})));
  NAV_FLAT[0].sc = '1';
  const navOf = r => ({home:'home', dash:'dash', occs:'occs', occ:'occs', occForm: r.id ? 'occs' : 'new', costSet:'costSet', costOcc:'costSet', places:'places', csvImp:'csvImp', cloud:'cloud', more:'more', users:'users', account:'more'})[r.v] || 'home';
  const TM = () => window.SGSTTeam;
  const gated = () => !!(TM() && TM().gated());
  const navAllowed = k => { const t = TM(); if(!t || !t.enabled()) return k !== 'users'; if(k === 'users') return t.can('admin'); if(k === 'new' || k === 'csvImp') return t.can('write'); return true; };

  function navTo(k){
    closePops();
    if(gated()){ toast('Entre com o seu e-mail e senha primeiro.'); return; }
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
    qs('#dkPresent').innerHTML = `${icon('presentation')}<span class="dk-lbl">Modo apresentação</span>`;
    qs('#dkPresent').onclick = () => { if(!S) return; closePops(); openPres({}); };
    qs('#dkCollapse').onclick = toggleSide;
    qs('#dkUser').onclick = () => navTo(TM() && TM().session() ? 'account' : 'more');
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
    const ts = TM() && TM().session();
    if(ts){ const label = ts.name || ts.email.split('@')[0]; return {label, ini: label.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(s => s[0].toUpperCase()).join('') || 'U', sub: TM().roleLabel(ts.role) + ' · ' + ts.email, email: ts.email}; }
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
      (list.length ? `<div class="dk-pop-list">${list.map((x,i) => `<button type="button" class="dk-nitem n-${x.k}" data-ni="${i}"><i aria-hidden="true"></i><span><b>${esc(x.t)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>${icon('chevron-right','chev')}</button>`).join('')}</div>`
        : `<div class="dk-pop-empty">${icon('circle-check')}<b>Tudo em dia</b><span>Nenhuma pendência nas ocorrências, custos ou sincronização.</span></div>`);
    qsa('[data-ni]', pop).forEach(b => b.onclick = () => { closePops(); list[+b.dataset.ni].go(); });
  }

  /* ---------- pesquisa rápida ---------- */
  let QR = [], QI = -1;
  function searchRun(q){
    const n = normTxt(q), out = [];
    if(!n || !S) return out;
    NAV_FLAT.filter(x => navAllowed(x.k) && normTxt(x.l).includes(n)).slice(0,3).forEach(x => out.push({kind:'mod', t:x.l, sub:x.g, ic:x.ic, go:() => navTo(x.k)}));
    const occ = [...(S.occurrences||[])].sort((a,b) => ((b.eventDate||'')+(b.eventTime||'')).localeCompare((a.eventDate||'')+(a.eventTime||'')));
    occ.filter(o => normTxt([occNum(o), o.personInvolved, o.description, o.exactLocation, nameOf('workSectors', o.workSectorId), nameOf('units', o.unitId), o.eventType, o.status, fmtDate(o.eventDate)].join(' ')).includes(n))
      .slice(0, 7).forEach(o => out.push({kind:'occ', t:`${occNum(o) ? 'Nº ' + occNum(o) : typeName(o.eventType)} · ${o.personInvolved || 'Sem pessoa informada'}`, sub:`${typeName(o.eventType)} · ${fmtDate(o.eventDate)} · ${nameOf('workSectors', o.workSectorId) || o.exactLocation || 'Sem setor'}`, ic: o.eventType === 'ACIDENTE' ? 'cross' : 'alert', acc: o.eventType === 'ACIDENTE',
        go:() => { stack = [{v:'occs', f:'all'}]; go('occ', {id:o.id}); }}));
    out.push({kind:'all', t:`Ver todas as ocorrências com “${trim(q)}”`, sub:'Abre a lista filtrada', ic:'search', go:() => { stack = [{v:'occs', f:'all', q:trim(q), pg:1}]; render(true); }});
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
        ${TM() && TM().session() ? `<button type="button" data-pm="account">${icon('circle-user-round')}<span>Minha conta e senha</span></button>` : `<button type="button" data-pm="more">${icon('settings')}<span>Seu nome e configurações</span></button>`}
        ${TM() && TM().can('admin') && TM().session() ? `<button type="button" data-pm="users">${icon('users')}<span>Usuários da equipe</span></button>` : ''}
        <button type="button" data-pm="cloud">${icon('refresh-cw')}<span>Sincronização</span></button>
        <button type="button" data-pm="backup">${icon('hard-drive-download')}<span>Exportar backup agora</span></button>
        <button type="button" data-pm="theme">${icon(Theme.get() === 'dark' ? 'sun' : 'moon')}<span>${Theme.get() === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}</span></button>
        <button type="button" data-pm="keys">${icon('keyboard')}<span>Atalhos de teclado</span><kbd>?</kbd></button>
        ${TM() && TM().session() ? `<button type="button" data-pm="logout" class="dk-pm-out">${icon('log-out')}<span>Sair da conta</span></button>` : ''}
      </div>
      <p class="dk-pop-foot">SGST Acidentes · núcleo ${esc(VERSION)} · desktop ${DK_VERSION}</p>`;
    qsa('[data-pm]', pop).forEach(b => b.onclick = () => {
      const a = b.dataset.pm; closePops();
      if(a === 'more' || a === 'cloud' || a === 'users' || a === 'account') navTo(a);
      else if(a === 'logout') TM().logout();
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
    root.classList.toggle('dk-nodata', !S || gated());
    const r = S && !gated() ? cur() : {v:'welcome'}, k = S && !gated() ? navOf(r) : '';
    qsa('#dkNav [data-dk]').forEach(b => { b.hidden = !navAllowed(b.dataset.dk); const on = b.dataset.dk === k; b.classList.toggle('on', on); if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    const open = S ? (S.occurrences||[]).filter(isOpenOcc).length : 0;
    qsa('[data-dkcount]').forEach(c => { c.hidden = !open; c.textContent = open; c.title = `${open} em aberto`; });
    const it = NAV_FLAT.find(x => x.k === k), crumb = qs('#dkCrumb');
    crumb.innerHTML = it ? `<span>${esc(it.g)}</span>${it.l !== qs('#title').textContent ? `<span>${esc(it.l)}</span>` : ''}` : '';
    const org = qs('#dkOrg');
    if(S && !gated()){
      const co = trim(S.company?.tradeName || S.company?.name), un = S.units || [];
      org.innerHTML = `${icon('building-2')}<span><b>${esc(co || 'Empresa')}</b><small>${esc(un.length === 1 ? un[0].name : un.length ? un.length + ' unidades' : 'Nenhuma unidade cadastrada')}</small></span>`;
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
      ${kpiBox(d === null ? '—' : nf(d), 'Dias sem acidente', d === null ? 'nenhum acidente registrado' : 'desde o último acidente', 'info', 'shield-check')}
      ${kpiBox(nf(open), 'Ocorrências em aberto', 'análise ou investigação pendente', open ? 'warn' : 'ok', 'clock')}
      ${kpiBox(nf(accY.length), 'Acidentes em ' + y, 'registrados no ano', accY.length ? 'venc' : 'ok', 'siren')}
      ${kpiBox(nf(incY), 'Incidentes em ' + y, 'registrados no ano', incY ? 'warn' : 'ok', 'triangle-alert')}
      ${kpiBox(nf(lost), 'Dias de afastamento', 'acidentes de ' + y, lost ? 'venc' : 'ok', 'calendar-days')}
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
        <button type="button" class="dk-ib" data-ra="view" title="Abrir ocorrência" aria-label="Abrir">${icon('chevron-right')}</button>
        <button type="button" class="dk-ib" data-ra="edit" title="Editar / investigar" aria-label="Editar">${icon('pencil')}</button>
        <button type="button" class="dk-ib" data-ra="pdf" title="Gerar e enviar PDF" aria-label="PDF">${icon('file-down')}</button>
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
      box.innerHTML = `<div class="dk-empty">${icon((S.occurrences||[]).length ? 'search-x' : 'inbox')}<b>${(S.occurrences||[]).length ? 'Nenhuma ocorrência com esses filtros' : 'Nenhuma ocorrência registrada ainda'}</b><span>${(S.occurrences||[]).length ? 'Mude a situação, o setor, o ano ou a pesquisa.' : 'Registre o primeiro acidente ou incidente, ou importe a planilha do ano.'}</span>
        <div class="actions">${anyFilter && (S.occurrences||[]).length ? '<button type="button" class="btn" id="dkClear">Limpar filtros</button>' : ''}<button type="button" class="btn primary" data-dknew>${icon('plus')} Registrar ocorrência</button></div></div>`;
    } else {
      box.innerHTML = `<div class="dk-tscroll"><table class="dk-table"><caption class="sr-only">Ocorrências: clique numa linha para abrir. Clique no título de uma coluna para ordenar.</caption>
        <thead><tr>${COLS.map(c => `<th scope="col" class="${c.cls || ''}" aria-sort="${sk === c.k ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${c.k}">${esc(c.l)}<span class="dk-sort" aria-hidden="true">${icon(sk === c.k ? (dir === 'asc' ? 'chevron-up' : 'chevron-down') : 'chevrons-up-down')}</span></button></th>`).join('')}<th scope="col" class="c-act"><span class="sr-only">Ações</span></th></tr></thead>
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
          <button type="button" class="btn" id="dkExport" title="Baixar a lista filtrada como planilha (.csv, abre no Excel)">${icon('sheet')} Exportar planilha</button>
          ${window.SGSTPowerBI ? `<button type="button" class="btn" id="dkPbi" title="Excel com todas as tabelas para o Power BI">${icon('file-chart-column')} Power BI</button>` : ''}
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
        const pb = qs('#dkPbi'); if(pb) pb.onclick = ev => SGSTPowerBI.exportPBI(ev.currentTarget);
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
        <div class="dk-hero-act"><button type="button" class="btn" id="dkPres2">${icon('play')} Apresentar</button></div></div>
      ${kpiStrip()}
      <div class="dk-hgrid"><div class="dk-hmain"></div><div class="dk-hside"></div></div>`;
    const main = qs('.dk-hmain', box), side = qs('.dk-hside', box);
    if(drafts.length){ const dw = document.createElement('div'); dw.className = 'dk-drafts'; drafts.forEach(d => dw.appendChild(d)); box.prepend(dw); }
    if(reg){ reg.classList.remove('full'); qs('.dk-hero-act', box).appendChild(reg); }
    if(sit) main.appendChild(sit.parentElement && sit.parentElement !== w ? sit.parentElement : sit);
    const rc = document.createElement('section'); rc.className = 'dk-card';
    rc.innerHTML = `<header class="dk-card-h"><div><h3>Últimas ocorrências</h3><p class="lead">As mais recentes pela data do evento</p></div><button type="button" class="btn" id="dkAll">Ver todas</button></header>
      ${recent.length ? `<div class="dk-tscroll"><table class="dk-table dk-compact"><thead><tr><th>Nº</th><th>Tipo</th><th>Data</th><th>Pessoa envolvida</th><th>Setor</th><th>Status</th></tr></thead><tbody>${recent.map(o => `<tr data-occ="${esc(o.id)}" tabindex="0" class="${o.eventType === 'ACIDENTE' ? 'r-acc' : 'r-inc'}"><td class="c-num"><b>${esc(occNum(o) || '—')}</b></td><td>${typeBadge(o.eventType)}</td><td class="c-nw">${fmtDate(o.eventDate)}</td><td><b>${esc(o.personInvolved || '—')}</b></td><td>${esc(nameOf('workSectors', o.workSectorId) || '—')}</td><td>${occStatusChip(o.status)}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="dk-empty">${icon('inbox')}<b>Nenhuma ocorrência registrada</b><span>Os registros aparecem aqui assim que forem salvos ou importados.</span></div>`}`;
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
  ENH.dash = () => {
    const p = qs('#present'); if(!p || !window.SGSTPowerBI || qs('#dkPbi2')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'dkPbi2'; b.title = 'Excel com todas as tabelas para o Power BI';
    b.innerHTML = `${icon('file-chart-column')} Exportar para Power BI`; b.onclick = () => SGSTPowerBI.exportPBI(b);
    p.parentElement.insertBefore(b, p); p.parentElement.classList.add('dk-dhead-act');
  };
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

  function applyEnh(){ if(!S || !isDesk() || gated()) return; const r = cur(); qs('#view').dataset.view = r.v; const fn = ENH[r.v]; if(fn) fn(r); }

  /* =====================================================================
     LIGAÇÃO COM O NÚCLEO (sem mudar o comportamento dele)
     ===================================================================== */
  const coreRender = render;
  render = function(scrollTop){
    try{ coreRender(scrollTop); }
    catch(e){
      console.error('[SGST] erro ao montar a tela', e);
      const v = qs('#view');
      v.innerHTML = `<div class="wrap"><div class="dk-empty dk-errbox" role="alert">${icon('circle-x')}<b>Não foi possível abrir esta tela</b><span>${esc(e && e.message || e)}</span><span class="small">Seus dados não foram alterados.</span><div class="actions"><button type="button" class="btn primary" id="dkErrHome">Voltar ao início</button></div></div></div>`;
      qs('#dkErrHome').onclick = () => { stack = [{v:'home'}]; render(true); };
    }
    try{ if(S && !gated()) qs('#view').dataset.view = cur().v; applyEnh(); }catch(e){ console.error('[SGST desktop]', e); }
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
