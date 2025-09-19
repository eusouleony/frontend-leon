/* -------------------------
  Data keys & seed
   ------------------------- */
const LS_TECH = 'lg_tech_v2';
const LS_SERV = 'lg_serv_v2';
const LS_INV  = 'lg_inv_v2';

const seedTechs = [
  { id: 't_naldo', name: 'Naldo', avatar: null },
  { id: 't_vitor', name: 'Vitor', avatar: null },
  { id: 't_lucas', name: 'Lucas', avatar: null }
];

function load(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch(e){ return fallback; }
}
function save(key, value){ localStorage.setItem(key, JSON.stringify(value)); }

/* initialize storage if empty */
if (!load(LS_TECH)) save(LS_TECH, seedTechs);
if (!load(LS_SERV)) save(LS_SERV, {}); // services per techId => array
if (!load(LS_INV))  save(LS_INV, {});  // invests per techId => array

let techs = load(LS_TECH);
let services = load(LS_SERV);
let invests = load(LS_INV);

/* small helpers */
const $ = (sel, root=document)=> root.querySelector(sel);
const $$ = (sel, root=document)=> [...root.querySelectorAll(sel)];
const uid = (p='id') => p + '_' + Math.random().toString(36).slice(2,9);
const fmtBRL = v => Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const todayISO = ()=> new Date().toISOString().slice(0,10);

/* ---------- RENDER TECH GRID ---------- */
const grid = $('#tech-grid');
function renderTechGrid(){
  grid.innerHTML = '';
  techs.forEach(t=>{
    const card = document.createElement('div'); card.className='card';
    // avatar circle
    const avatarWrap = document.createElement('div'); avatarWrap.className='avatar-large';
    if (t.avatar){
      const img = document.createElement('img'); img.src = t.avatar; avatarWrap.appendChild(img);
      // small edit icon (not camera)
      const edit = document.createElement('div'); edit.className='avatar-edit'; edit.title='Alterar foto';
      edit.innerHTML = '✎'; edit.onclick = (e)=>{ e.stopPropagation(); pickAvatar(t.id); };
      avatarWrap.appendChild(edit);
    } else {
      avatarWrap.textContent = (t.name||'?')[0].toUpperCase();
      const cam = document.createElement('div'); cam.className='avatar-overlay'; cam.title='Adicionar foto';
      cam.innerHTML = '📷'; cam.onclick = (e)=>{ e.stopPropagation(); pickAvatar(t.id); };
      avatarWrap.appendChild(cam);
    }
    card.appendChild(avatarWrap);

    // name + role
    const h3 = document.createElement('h3'); h3.textContent = t.name; card.appendChild(h3);
    const role = document.createElement('div'); role.className='role'; role.textContent='Técnico Especializado'; card.appendChild(role);

    // manage services button
    const btn = document.createElement('button'); btn.className='manage'; btn.textContent='⚙️ Gerenciar Serviços';
    btn.onclick = ()=> openServicesModal(t.id);
    card.appendChild(btn);

    // add to grid
    grid.appendChild(card);
  });
}

/* ---------- AVATAR PICK ---------- */
function pickAvatar(techId){
  const input = document.createElement('input'); input.type='file'; input.accept='image/*';
  input.onchange = e=>{
    const f = e.target.files[0]; if(!f) return;
    const reader = new FileReader();
    reader.onload = ()=>{
      techs = techs.map(t => t.id===techId ? {...t, avatar: reader.result} : t);
      save(LS_TECH, techs); renderTechGrid();
    };
    reader.readAsDataURL(f);
  };
  input.click();
}

/* ---------- SERVICES MODAL ---------- */
const modalServ = $('#modal-serv');
const servTitle = $('#serv-panel-title');
const closeServBtn = $('#close-serv');
const overlayServ = $('#overlay-serv');
const btnNewService = $('#btn-new-service');
const btnExportXlsx = $('#btn-export-xlsx');
const serviceFormWrap = $('#service-form');
const servicesListWrap = $('#services-list');

let activeTechId = null; // tech id currently opened in services modal

function openServicesModal(techId){
  activeTechId = techId;
  const tech = techs.find(t=>t.id===techId);
  servTitle.innerHTML = `<div style="display:flex;gap:12px;align-items:center"><div style="width:42px;height:42px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center">${ tech.avatar ? `<img src='${tech.avatar}' style='width:42px;height:42px;border-radius:50%;object-fit:cover'>` : tech.name[0] }</div><div style="font-weight:800;color:#fff">${tech.name}</div></div><div style="font-size:12px;color:var(--muted)">Gerenciar serviços e comissões</div>`;
  modalServ.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  // reset form
  $('#srv-desc').value = '';
  $('#srv-value').value = '';
  $('#srv-date').value = todayISO();
  $('#srv-custom').value = '';
  $('#srv-custom').classList.add('hidden');
  $('#srv-custom-check').checked = false;
  // ensure percent buttons reset to 10%
  $$('#percent-options .pct-btn').forEach(b=>{ b.classList.remove('active'); if(b.dataset.p==='10') b.classList.add('active'); });
  renderServicesList();
}

function closeServicesModal(){
  modalServ.classList.add('hidden');
  document.body.style.overflow = '';
}

closeServBtn.onclick = closeServicesModal;
overlayServ.onclick = closeServicesModal;

/* new service toggle */
btnNewService.onclick = ()=> serviceFormWrap.classList.toggle('hidden');

/* percent buttons */
document.addEventListener('click', (e)=>{
  if (e.target.matches('.pct-btn')) {
    $$('.pct-btn').forEach(b=>b.classList.remove('active'));
    e.target.classList.add('active');
    $('#srv-custom-check').checked = false;
    $('#srv-custom').classList.add('hidden');
  }
});

/* custom percent checkbox */
$('#srv-custom-check').addEventListener('change', (e)=>{
  if (e.target.checked) $('#srv-custom').classList.remove('hidden'); else { $('#srv-custom').classList.add('hidden'); $('#srv-custom').value = ''; }
});
$('#cancel-service').addEventListener('click', ()=> serviceFormWrap.classList.add('hidden'));

/* save service */
$('#save-service').addEventListener('click', ()=>{
  const desc = $('#srv-desc').value.trim();
  const val = Number($('#srv-value').value || 0);
  const date = $('#srv-date').value;
  let perc = Number($$('.pct-btn').find(b=>b.classList.contains('active'))?.dataset?.p || 10);
  if ($('#srv-custom-check').checked){ const p = Number($('#srv-custom').value || 0); if(p>0) perc = p; }
  if (!desc || !val || !date){ alert('Preencha descrição, valor e data'); return; }
  const commValue = Number((val * (perc/100)).toFixed(2));
  const s = { id: uid('s'), description: desc, value: val, date: date, percent: perc, commValue: commValue };
  if (!services[activeTechId]) services[activeTechId] = [];
  services[activeTechId].push(s);
  save(LS_SERV, services);
  renderServicesList();
  serviceFormWrap.classList.add('hidden');
});

/* render services list + summary */
function renderServicesList(){
  const arr = services[activeTechId] || [];
  const totalValor = arr.reduce((s,a)=> s + Number(a.value||0), 0);
  const totalComm = arr.reduce((s,a)=> s + Number(a.commValue||0), 0);
  $('#sum-total-value').textContent = fmtBRL(totalValor);
  $('#sum-total-comm').textContent = fmtBRL(totalComm);
  $('#sum-qty').textContent = `${arr.length} ${arr.length === 1 ? 'serviço' : 'serviços'}`;

  servicesListWrap.innerHTML = '';
  if (arr.length === 0){
    servicesListWrap.innerHTML = `<div style="color:var(--muted);padding:18px;border-radius:10px;background:rgba(0,0,0,0.12)">Nenhum serviço cadastrado.</div>`;
    return;
  }
  arr.forEach(s=>{
    const it = document.createElement('div'); it.className='service-item';
    const left = document.createElement('div'); left.style.flex='1';
    left.innerHTML = `<div style="font-weight:700;color:#e6f3ff">${s.description} <span class="tag">${s.percent}%</span></div><div class="meta" style="margin-top:6px">📅 ${new Date(s.date).toLocaleDateString('pt-BR')} • Valor: ${fmtBRL(s.value)}</div>`;
    const right = document.createElement('div'); right.style.textAlign='right';
    right.innerHTML = `<div class="comm">Comissão: ${fmtBRL(s.commValue)}</div><div style="margin-top:8px"><button class="btn ghost delete-srv" data-id="${s.id}">🗑️</button></div>`;
    it.appendChild(left); it.appendChild(right);
    servicesListWrap.appendChild(it);
  });

  // attach delete handlers
  $$('.delete-srv').forEach(btn => {
    btn.onclick = (e)=>{
      const id = e.target.dataset.id;
      if (!confirm('Excluir este serviço?')) return;
      services[activeTechId] = (services[activeTechId]||[]).filter(x=>x.id!==id);
      save(LS_SERV, services);
      renderServicesList();
    };
  });
}

/* export to XLSX using SheetJS */
btnExportXlsx.addEventListener('click', ()=>{
  const arr = services[activeTechId] || [];
  if (arr.length === 0){ alert('Nenhum serviço para exportar.'); return; }
  const head = ['Descrição','Data','Valor R$','Percentual (%)','Comissão R$'];
  const rows = arr.map(r=>[r.description, new Date(r.date).toLocaleDateString('pt-BR'), r.value, r.percent, r.commValue]);
  const ws = XLSX.utils.aoa_to_sheet([head, ...rows]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Serviços');
  const tech = techs.find(t=>t.id===activeTechId);
  XLSX.writeFile(wb, `${(tech?.name||'tecnico')}_servicos_${new Date().toISOString().slice(0,10)}.xlsx`);
});

/* ---------- INVESTMENTS UI & LOGIC ---------- */
const investWrap = document.getElementById('invest-wrap');
const navServ = $('#nav-servicos');
const navInvest = $('#nav-invest');

/* navigation buttons */
navServ.addEventListener('click', ()=> {
  // ensure services main is visible and investments hidden
  document.getElementById('page-title').textContent = 'Leon - Gerenciamento de Serviços';
  document.getElementById('page-sub').textContent = 'Gerencie seus técnicos e seus serviços';
  document.querySelector('.container').style.display = '';
  investWrap.classList.add('hidden');
  navServ.classList.add('active'); navInvest.classList.remove('active');
});
navInvest.addEventListener('click', ()=> {
  // hide main container and show investments view
  document.querySelector('.container').style.display = 'none';
  investWrap.classList.remove('hidden');
  navInvest.classList.add('active'); navServ.classList.remove('active');
  renderInvestTabs();
  // select first by default
  selectInvestTech(techs[0].id);
});

/* render invest tabs */
function renderInvestTabs(){
  const el = $('#invest-tabs');
  el.innerHTML = '';
  techs.forEach(t=>{
    const b = document.createElement('button'); b.className='tab-btn'; b.textContent = t.name;
    b.onclick = ()=> selectInvestTech(t.id);
    el.appendChild(b);
  });
}

/* invest panel elements */
const investName = $('#invest-name');
const investAvatar = $('#invest-avatar');
const totalInvested = $('#total-invested');
const investList = $('#invest-list');
const investForm = $('#invest-form');
const invValue = $('#inv-value');
const invDate = $('#inv-date');
const invDesc = $('#inv-desc');
const btnAddInvest = $('#btn-add-invest');
const btnCancelInvest = $('#btn-cancel-invest');

let activeInvestTech = null;
let investChart = null;

function selectInvestTech(techId){
  activeInvestTech = techId;
  // set tab active
  $$('#invest-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.textContent === techs.find(t=>t.id===techId).name));
  const t = techs.find(x=>x.id===techId);
  investName.textContent = t.name;
  if (t.avatar) investAvatar.innerHTML = `<img src="${t.avatar}" style="width:56px;height:56px;border-radius:50%;object-fit:cover">`;
  else investAvatar.textContent = t.name[0];
  renderInvestList();
  renderInvestChart();
}

/* add / cancel invest */
btnAddInvest.addEventListener('click', ()=> investForm.classList.toggle('hidden'));
btnCancelInvest.addEventListener('click', ()=> {
  investForm.classList.add('hidden');
  // reset
  invValue.value = ''; invDesc.value = ''; invDate.value = todayISO();
});

$('#save-invest').addEventListener('click', ()=>{
  const val = Number(invValue.value || 0); const date = invDate.value; const desc = invDesc.value.trim();
  if (!val || !date){ alert('Preencha valor e data'); return; }
  if (!invests[activeInvestTech]) invests[activeInvestTech] = [];
  invests[activeInvestTech].push({ id: uid('i'), value: val, date: date, desc: desc });
  save(LS_INV, invests);
  // reset and refresh
  invValue.value = ''; invDate.value = todayISO(); invDesc.value = '';
  investForm.classList.add('hidden');
  renderInvestList(); renderInvestChart();
});

/* render invest list & totals */
function renderInvestList(){
  const arr = invests[activeInvestTech] || [];
  investList.innerHTML = '';
  if (arr.length === 0){ investList.innerHTML = `<div style="color:var(--muted);padding:12px">Nenhum investimento registrado.</div>`; }
  arr.forEach(it=>{
    const row = document.createElement('div'); row.style.display='flex'; row.style.justifyContent='space-between'; row.style.alignItems='center'; row.style.marginBottom='8px'; row.style.padding='10px'; row.style.background='rgba(255,255,255,0.02)'; row.style.borderRadius='8px';
    row.innerHTML = `<div><div style="font-weight:700">${it.desc || 'Sem descrição'}</div><div style="font-size:13px;color:var(--muted)">${new Date(it.date).toLocaleDateString('pt-BR')}</div></div><div style="text-align:right"><div style="font-weight:800;color:var(--accent-2)">${fmtBRL(it.value)}</div><div style="margin-top:6px"><button class='btn ghost delete-inv' data-id='${it.id}'>🗑️</button></div></div>`;
    investList.appendChild(row);
  });
  $$('.delete-inv').forEach(b=> b.onclick = (e)=> {
    const id = e.target.dataset.id; if(!confirm('Excluir investimento?')) return;
    invests[activeInvestTech] = (invests[activeInvestTech]||[]).filter(x=>x.id!==id); save(LS_INV, invests);
    renderInvestList(); renderInvestChart();
  });

  const total = (invests[activeInvestTech]||[]).reduce((s,x)=> s + Number(x.value||0), 0);
  totalInvested.textContent = fmtBRL(total);
}

/* render invest chart aggregated by month */
function renderInvestChart(){
  const arr = invests[activeInvestTech] || [];
  // aggregate month-year
  const map = {};
  arr.forEach(it=>{
    const d = new Date(it.date); const key = `${d.getFullYear()}-${('0'+(d.getMonth()+1)).slice(-2)}`;
    map[key] = (map[key]||0) + Number(it.value||0);
  });
  const keys = Object.keys(map).sort();
  const labels = keys.map(k=> { const [y,m] = k.split('-'); return new Date(Number(y), Number(m)-1,1).toLocaleString('pt-BR',{month:'short', year:'numeric'}); });
  const values = keys.map(k=> map[k]);

  const ctx = document.getElementById('invest-chart').getContext('2d');
  if (investChart) investChart.destroy();
  investChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{ label:'Investimento', data: values, tension:0.35, pointRadius:6, borderWidth:2, borderColor:'#2ecc71', backgroundColor:'rgba(46,204,113,0.12)' }]
    },
    options: {
      plugins:{legend:{display:false}},
      scales:{ y:{ beginAtZero:true, ticks:{ callback: v => 'R$ ' + v } } }
    }
  });
}

/* ---------- initial render ---------- */
renderTechGrid();

/* ensure date inputs default to today */
document.querySelectorAll('input[type="date"]').forEach(inp => inp.value = todayISO());

/* when page loads, nav is Serviços by default (already visible) */
/* clicking a card's 'Gerenciar Serviços' opens modal (handled in render) */

/* expose for debugging */
window._leon = { techs, services, invests, renderTechGrid };
