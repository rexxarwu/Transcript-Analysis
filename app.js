/* Vanilla JS static app */
const $ = (sel) => document.querySelector(sel);
const stageListEl = $('#stageList');
const transcriptListEl = $('#transcriptList');
const analysisCardEl = $('#analysisCard');
const stageFilterEl = $('#stageFilter');
const searchEl = $('#search');
const resultPillEl = $('#resultPill');
const metaLineEl = $('#metaLine');

let DATA = null;
let selectedStageId = 'all';

function fmtTime(seconds){
  // seconds -> HH:MM:SS
  const s = Math.max(0, Math.floor(seconds));
  const hh = String(Math.floor(s/3600)).padStart(2,'0');
  const mm = String(Math.floor((s%3600)/60)).padStart(2,'0');
  const ss = String(s%60).padStart(2,'0');
  return `${hh}:${mm}:${ss}`;
}

function stageBadge(status){
  const s = (status || '').toLowerCase();
  if (s.includes('met')) return {cls:'good', label:'Met'};
  if (s.includes('partial')) return {cls:'warn', label:'Partial'};
  return {cls:'bad', label:'Not met'};
}

function renderStageList(){
  stageListEl.innerHTML = '';
  const stages = DATA.stages;

  const allBtn = document.createElement('button');
  allBtn.className = 'stageBtn' + (selectedStageId==='all' ? ' active' : '');
  allBtn.innerHTML = `<span>All stages</span><span class="stageMeta">${fmtTime(0)}–${fmtTime(DATA.meta.duration_seconds)}</span>`;
  allBtn.onclick = () => selectStage('all');
  stageListEl.appendChild(allBtn);

  for (const st of stages){
    const btn = document.createElement('button');
    btn.className = 'stageBtn' + (selectedStageId===st.id ? ' active' : '');
    btn.innerHTML = `<span>${st.title}</span><span class="stageMeta">${fmtTime(st.start_s)}–${fmtTime(st.end_s)}</span>`;
    btn.onclick = () => selectStage(st.id);
    stageListEl.appendChild(btn);
  }
}

function renderStageFilter(){
  stageFilterEl.innerHTML = '';
  const optAll = document.createElement('option');
  optAll.value = 'all';
  optAll.textContent = 'Stage: All';
  stageFilterEl.appendChild(optAll);

  for (const st of DATA.stages){
    const opt = document.createElement('option');
    opt.value = st.id;
    opt.textContent = `Stage: ${st.title}`;
    stageFilterEl.appendChild(opt);
  }
  stageFilterEl.value = selectedStageId;
  stageFilterEl.onchange = () => selectStage(stageFilterEl.value);
}

function currentFilter(){
  const q = (searchEl.value || '').trim().toLowerCase();
  const stageId = selectedStageId;
  return { q, stageId };
}

function filteredTranscript(){
  const { q, stageId } = currentFilter();
  return DATA.transcript.filter(line => {
    if (stageId !== 'all' && line.stage !== stageId) return false;
    if (!q) return true;
    return (line.text || '').toLowerCase().includes(q);
  });
}

function renderTranscript(){
  const { q, stageId } = currentFilter();
  const lines = filteredTranscript();

  transcriptListEl.innerHTML = '';
  resultPillEl.textContent = q ? `${lines.length} match${lines.length===1?'':'es'}` : `${lines.length} line${lines.length===1?'':'s'}`;

  const highlightStage = stageId !== 'all' ? stageId : null;

  for (const line of lines){
    const div = document.createElement('div');
    div.className = 'line' + (highlightStage && line.stage === highlightStage ? ' highlight' : '');
    div.setAttribute('role','listitem');
    div.innerHTML = `
      <div class="lineHeader">
        <span>${line.start} → ${line.end}</span>
        <span>${line.stage || '—'}</span>
      </div>
      <div class="lineText"></div>
    `;
    div.querySelector('.lineText').textContent = line.text || '';
    transcriptListEl.appendChild(div);
  }

  // If stage selected, also show dimmed non-matching lines when no search query (helps reviewers scan the stage context)
  if (!q && stageId !== 'all'){
    // add a divider explaining
    const tip = document.createElement('div');
    tip.className = 'muted';
    tip.style.padding = '0 2px 12px 2px';
    tip.style.fontSize = '12px';
    tip.textContent = 'Showing only transcript lines assigned to this stage.';
    transcriptListEl.prepend(tip);
  }
}

function renderAnalysis(){
  if (selectedStageId === 'all'){
    analysisCardEl.innerHTML = `
      <div class="section">
        <div class="sectionTitle">Overview</div>
        <div class="muted">
          Select a stage to see compliance notes, quotes, and sales insights aligned to that portion of the transcript.
        </div>
      </div>
    `;
    return;
  }

  const st = DATA.stages.find(s => s.id === selectedStageId);
  if (!st){
    analysisCardEl.textContent = 'Stage not found.';
    return;
  }

  const checklist = st.analysis.checklist || {};
  const itemsHtml = Object.entries(checklist).map(([k,v]) => {
    const b = stageBadge(v.met);
    return `
      <div class="kvItem">
        <div class="kvTop">
          <div class="kvTitle">${k}</div>
          <div class="badge ${b.cls}">${b.label}</div>
        </div>
        <div class="kvNote">${v.notes || ''}</div>
      </div>
    `;
  }).join('');

  const quotesHtml = (st.quotes || []).map(q => `
    <div class="quote">
      <div class="quoteTime">${q.t}</div>
      <div>${escapeHtml(q.text)}</div>
    </div>
  `).join('');

  analysisCardEl.innerHTML = `
    <div class="section">
      <div class="sectionTitle">Stage</div>
      <div class="badge">${st.title}</div>
      <div class="muted" style="margin-top:8px;">${fmtTime(st.start_s)}–${fmtTime(st.end_s)}</div>
    </div>

    <div class="section">
      <div class="sectionTitle">Summary</div>
      <div>${escapeHtml(st.analysis.summary || '')}</div>
    </div>

    <div class="section">
      <div class="sectionTitle">Compliance checklist</div>
      <div class="kv">${itemsHtml || '<div class="muted">No checklist items.</div>'}</div>
    </div>

    <div class="section">
      <div class="sectionTitle">Sales insights</div>
      <div>${escapeHtml(st.analysis.sales_insights || '')}</div>
    </div>

    <div class="section">
      <div class="sectionTitle">Key quotes</div>
      ${quotesHtml || '<div class="muted">No quotes captured.</div>'}
    </div>
  `;
}

function escapeHtml(str){
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function selectStage(stageId){
  selectedStageId = stageId;
  stageFilterEl.value = stageId;
  renderStageList();
  renderTranscript();
  renderAnalysis();
  // scroll transcript to top for easy review
  transcriptListEl.scrollTo({ top: 0, behavior: 'smooth' });
}

function wireControls(){
  searchEl.addEventListener('input', () => renderTranscript());
  $('#clearBtn').addEventListener('click', () => {
    searchEl.value = '';
    renderTranscript();
  });
}

async function main(){
  const res = await fetch('./data.json', { cache: 'no-store' });
  DATA = await res.json();

  metaLineEl.textContent = `Source: ${DATA.meta.source} • Duration: ${fmtTime(DATA.meta.duration_seconds)} • Generated: ${DATA.meta.generated_at}`;

  renderStageFilter();
  renderStageList();
  renderTranscript();
  renderAnalysis();
  wireControls();
}

main().catch(err => {
  console.error(err);
  metaLineEl.textContent = 'Failed to load data.json';
  analysisCardEl.innerHTML = `<div class="muted">Error: ${String(err)}</div>`;
});
