// ==================== BASE DE DATOS EN MEMORIA ====================
let db = {
  docentes: [
    { id:1, apellido:'Ramírez',   nombre:'Carlos', legajo:'D-001', materia:'Matemática',  turno:'Mañana',     telefono:'011-2345-6789' },
    { id:2, apellido:'López',     nombre:'Ana',    legajo:'D-002', materia:'Lengua',      turno:'Mañana',     telefono:'011-3456-7890' },
    { id:3, apellido:'Fernández', nombre:'Jorge',  legajo:'D-003', materia:'Historia',    turno:'Tarde',      telefono:'011-4567-8901' },
    { id:4, apellido:'Martínez',  nombre:'Sofía',  legajo:'D-004', materia:'Biología',    turno:'Tarde',      telefono:'011-5678-9012' },
    { id:5, apellido:'González',  nombre:'Pablo',  legajo:'D-005', materia:'Ed. Física',  turno:'Vespertino', telefono:'011-6789-0123' },
  ],
  asistencias: [
    { id:1, docId:1, fecha:hoy(), hora:'07:30', estado:'Presente',  obs:'' },
    { id:2, docId:2, fecha:hoy(), hora:'07:50', estado:'Tardanza',  obs:'15 min tarde' },
  ],
  faltas: [
    { id:1, docId:3, fecha:hoy(), tipo:'Injustificada', motivo:'Sin aviso', cubierta:'No' },
  ],
  licencias: [
    { id:1, docId:4, tipo:'Enfermedad', desde:hace(3), hasta:sumar(4), obs:'Certificado médico', estado:'Activa' },
  ],
  suplencias: [
    { id:1, titular:4, suplente:'Pérez, Laura', desde:hace(3), hasta:sumar(4), motivo:'Licencia médica', estado:'Activa' },
  ],
  nid: { d:6, a:3, f:2, l:2, s:2 }
};

let _turnoFiltro = '';
let _faltaFiltro = '';
let _docFiltro   = '';
let _activeTab   = 'tab-faltas';
let _curPage     = 'home';

// ==================== UTILIDADES ====================
function hoy()    { return new Date().toISOString().split('T')[0]; }
function hace(n)  { const d=new Date(); d.setDate(d.getDate()-n); return d.toISOString().split('T')[0]; }
function sumar(n) { const d=new Date(); d.setDate(d.getDate()+n); return d.toISOString().split('T')[0]; }
function fmt(iso) { if(!iso) return '—'; const [y,m,d]=iso.split('-'); return `${d}/${m}/${y}`; }
function dias(a,b){ return Math.max(0, Math.round((new Date(b)-new Date(a))/86400000)+1); }
function nomDoc(id){ const d=db.docentes.find(x=>x.id===id); return d?`${d.apellido}, ${d.nombre}`:'—'; }
function inDoc(id) { const d=db.docentes.find(x=>x.id===id); return d?(d.apellido[0]+d.nombre[0]):'?'; }
function colorAvatar(id) {
  const cols = ['#4338CA','#0D9488','#059669','#7C3AED','#B91C1C','#1D4ED8','#D97706'];
  return cols[id % cols.length];
}

// Determinar el estado de un docente en una fecha dada
function estadoDocente(docId, fecha) {
  const asist = db.asistencias.find(a => a.docId === docId && a.fecha === fecha);
  if (asist) return { tipo: asist.estado, detalle: asist.obs || asist.hora || '', obj: asist };

  const falta = db.faltas.find(f => f.docId === docId && f.fecha === fecha);
  if (falta) return { tipo: 'Falta', detalle: falta.tipo, obj: falta };

  const lic = db.licencias.find(l =>
    l.docId === docId && l.estado === 'Activa' && l.desde <= fecha && l.hasta >= fecha
  );
  if (lic) return { tipo: 'Licencia', detalle: lic.tipo, obj: lic };

  return { tipo: 'Sin registrar', detalle: 'El docente no cargó su asistencia', obj: null };
}

// ==================== NAVEGACIÓN ====================
const fabMap = {
  home:       null,
  docentes:   'sheet-docente',
  novedades:  null,
  asistencia: 'sheet-asistencia',
  reportes:   null
};
const subtitles = {
  home:       'Gestión de personal',
  docentes:   'Nómina docente',
  novedades:  'Faltas · Licencias · Suplencias',
  asistencia: 'Registro diario',
  reportes:   'Estadísticas'
};

function navTo(page, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  el.classList.add('active');
  document.getElementById('topbar-sub').textContent = subtitles[page];
  _curPage = page;
  const fab = document.getElementById('fab');
  fab.style.display = fabMap[page] ? 'flex' : 'none';
  renderPage(page);
}

function fabAction() {
  const sheet = fabMap[_curPage];
  if (sheet) abrirSheet(sheet);
}

function renderPage(p) {
  if      (p === 'home')       renderHome();
  else if (p === 'docentes')   renderDocentes();
  else if (p === 'novedades')  renderNovedadesTab();
  else if (p === 'asistencia') renderAsistencia();
  else if (p === 'reportes')   renderReportes();
}

// ==================== HOME / DASHBOARD ====================
function renderHome() {
  const h     = hoy();
  const ahora = new Date();
  const DIAS  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  document.getElementById('hero-date').textContent =
    `${DIAS[ahora.getDay()]} ${ahora.getDate()} de ${MESES[ahora.getMonth()]}`;

  const presentes  = db.asistencias.filter(a => a.fecha===h && a.estado==='Presente').length;
  const faltasH    = db.faltas.filter(f => f.fecha===h).length;
  const licAct     = db.licencias.filter(l => l.estado==='Activa').length;
  const sinRegistro = db.docentes.filter(d => estadoDocente(d.id, h).tipo === 'Sin registrar').length;

  document.getElementById('hero-stats').innerHTML = `
    <div class="hero-stat"><div class="hero-stat-val">${presentes}</div><div class="hero-stat-lbl">Presentes</div></div>
    <div class="hero-stat"><div class="hero-stat-val">${faltasH}</div><div class="hero-stat-lbl">Faltas</div></div>
    <div class="hero-stat"><div class="hero-stat-val">${licAct}</div><div class="hero-stat-lbl">Licencias</div></div>
    <div class="hero-stat"><div class="hero-stat-val">${sinRegistro}</div><div class="hero-stat-lbl">Sin registrar</div></div>
  `;

  // ── ALERTAS PROSECRETARIO ──
  let alertas = '';
  const sinCubrir = db.faltas.filter(f => f.fecha===h && f.cubierta==='No');

  if (sinRegistro > 0) {
    alertas += `
      <div class="alert aw">
        <i class="ti ti-alert-triangle"></i>
        <div>
          <b>${sinRegistro} docente${sinRegistro > 1 ? 's' : ''} sin registrar hoy.</b><br>
          <span style="font-size:12.5px">El docente no cargó su asistencia. Como prosecretario podés registrarlo vos.</span>
          <br><button class="alert-btn" onclick="navToAsistencia()">
            <i class="ti ti-clock-plus"></i> Registrar ahora
          </button>
        </div>
      </div>`;
  }
  if (sinCubrir.length > 0) {
    alertas += `
      <div class="alert ae">
        <i class="ti ti-alert-circle"></i>
        <div>
          <b>${sinCubrir.length} hora${sinCubrir.length > 1 ? 's' : ''} sin cubrir hoy.</b><br>
          <span style="font-size:12.5px">Hay faltas sin suplencia asignada.</span>
          <br><button class="alert-btn" onclick="abrirSheet('sheet-suplencia')">
            <i class="ti ti-user-check"></i> Asignar suplencia
          </button>
        </div>
      </div>`;
  }
  if (licAct > 0) {
    alertas += `<div class="alert ai"><i class="ti ti-info-circle"></i><div><b>${licAct} docente${licAct > 1 ? 's' : ''} con licencia activa.</b><br><span style="font-size:12.5px">Revisá las licencias vigentes en la sección Novedades.</span></div></div>`;
  }
  if (alertas === '') {
    alertas = `<div class="alert ag"><i class="ti ti-circle-check"></i><div><b>Todo en orden</b> — Sin novedades pendientes hoy.</div></div>`;
  }
  document.getElementById('alertas').innerHTML = alertas;

  // ── PANEL ESTADO DOCENTES HOY ──
  renderPanelEstadoHoy(h);

  // ── PANEL LICENCIAS HOME ──
  renderLicenciasHome();

  // Badge notificaciones
  const nb = document.getElementById('notif-badge');
  nb.style.display = (sinCubrir.length > 0 || licAct > 0 || sinRegistro > 0) ? 'block' : 'none';
}

function navToAsistencia() {
  const btn = document.querySelector('.nav-tab:nth-child(4)');
  if (btn) navTo('asistencia', btn);
}

function renderPanelEstadoHoy(fecha) {
  const presentes  = [];
  const faltas     = [];
  const licencias  = [];
  const sinInfo    = [];

  db.docentes.forEach(d => {
    const est = estadoDocente(d.id, fecha);
    const entry = { doc: d, est };
    if      (est.tipo === 'Presente' || est.tipo === 'Tardanza') presentes.push(entry);
    else if (est.tipo === 'Falta')     faltas.push(entry);
    else if (est.tipo === 'Licencia')  licencias.push(entry);
    else                               sinInfo.push(entry);
  });

  function cardHTML(entry) {
    const { doc, est } = entry;
    const color = colorAvatar(doc.id);
    let badgeClass = 'bb';
    let tipoLabel  = est.tipo;
    if (est.tipo === 'Presente')      { badgeClass = 'bg'; }
    else if (est.tipo === 'Tardanza') { badgeClass = 'ba'; }
    else if (est.tipo === 'Falta')    { badgeClass = 'br'; }
    else if (est.tipo === 'Licencia') { badgeClass = 'bb'; }
    else                              { badgeClass = 'ba'; tipoLabel = '⚠️ Sin registrar'; }

    const sinInfoBtn = est.tipo === 'Sin registrar'
      ? `<button class="btn-cargar-prosec" onclick="prosecRegistrar(${doc.id})">
           <i class="ti ti-plus"></i> Cargar
         </button>`
      : '';

    return `
      <div class="doc-estado-card card-${est.tipo === 'Presente' || est.tipo === 'Tardanza' ? 'presente' : est.tipo === 'Falta' ? 'falta' : est.tipo === 'Licencia' ? 'licencia' : 'sin-info'}">
        <div class="doc-avatar-sm" style="background:${color}">${doc.apellido[0]}${doc.nombre[0]}</div>
        <div class="doc-card-body">
          <div class="doc-card-name">${doc.apellido}, ${doc.nombre}</div>
          <div class="doc-card-sub">${doc.materia} · ${doc.turno}${est.detalle ? ' · ' + est.detalle : ''}</div>
        </div>
        <div class="doc-card-right">
          <span class="badge ${badgeClass}">${tipoLabel}</span>
          ${sinInfoBtn}
        </div>
      </div>`;
  }

  function seccion(titulo, items, claseSeccion) {
    if (items.length === 0) return '';
    return `
      <div class="estado-seccion ${claseSeccion}">
        <div class="estado-seccion-title">${titulo} (${items.length})</div>
        ${items.map(cardHTML).join('')}
      </div>`;
  }

  const html =
    seccion('Presentes', presentes, 'seccion-presente') +
    seccion('Faltas registradas', faltas, 'seccion-falta') +
    seccion('Con licencia activa', licencias, 'seccion-licencia') +
    seccion('Sin registrar — el docente no cargó', sinInfo, 'seccion-sin-info');

  document.getElementById('panel-estado-hoy').innerHTML =
    html || '<div class="empty"><i class="ti ti-users"></i><p>Sin docentes cargados</p></div>';
}

function renderLicenciasHome() {
  const licActivas = db.licencias.filter(l => l.estado === 'Activa');
  const el = document.getElementById('panel-licencias-home');
  if (!el) return;

  if (licActivas.length === 0) {
    el.innerHTML = '<div class="empty" style="padding:20px"><i class="ti ti-circle-check"></i><p>Sin licencias activas</p></div>';
    return;
  }

  el.innerHTML = licActivas.map(l => {
    const restantes = dias(hoy(), l.hasta);
    return `
      <div class="licencia-item">
        <div class="lic-icon"><i class="ti ti-file-certificate"></i></div>
        <div class="lic-body">
          <div class="lic-name">${nomDoc(l.docId)}</div>
          <div class="lic-sub">${l.tipo} · hasta ${fmt(l.hasta)}</div>
        </div>
        <div>
          <div class="lic-days">${restantes}</div>
          <div class="lic-days-lbl">días rest.</div>
        </div>
      </div>`;
  }).join('');
}

// Prosecretario carga asistencia de un docente sin registrar
function prosecRegistrar(docId) {
  poblarSelects();
  setFechasDefault();
  // Pre-seleccionar el docente
  const sel = document.getElementById('a-doc');
  if (sel) sel.value = docId;
  abrirSheet('sheet-asistencia');
  toast('Prosecretaría: registrando asistencia del docente');
}

// ==================== DOCENTES ====================
function renderDocentes() {
  const lista = db.docentes.filter(d =>
    (_docFiltro === '' || (d.apellido + ' ' + d.nombre + ' ' + d.materia)
      .toLowerCase().includes(_docFiltro.toLowerCase())) &&
    (_turnoFiltro === '' || d.turno === _turnoFiltro)
  );

  if (lista.length === 0) {
    document.getElementById('lista-docentes').innerHTML =
      '<div class="empty"><i class="ti ti-users"></i><p>Sin docentes</p></div>';
    return;
  }

  document.getElementById('lista-docentes').innerHTML = lista.map(d => {
    const est = estadoDocente(d.id, hoy());
    let estadoBadge = '';
    if      (est.tipo === 'Presente')      estadoBadge = '<span class="badge bg">Presente</span>';
    else if (est.tipo === 'Tardanza')      estadoBadge = '<span class="badge ba">Tardanza</span>';
    else if (est.tipo === 'Falta')         estadoBadge = '<span class="badge br">Falta</span>';
    else if (est.tipo === 'Licencia')      estadoBadge = '<span class="badge bb">Licencia</span>';
    else                                   estadoBadge = '<span class="badge ba">Sin registrar</span>';

    return `
      <div class="list-item">
        <div class="item-avatar" style="background:${colorAvatar(d.id)}">${d.apellido[0]}${d.nombre[0]}</div>
        <div class="item-body">
          <div class="item-title">${d.apellido}, ${d.nombre}</div>
          <div class="item-sub">${d.materia} · <span class="tag">${d.turno}</span></div>
        </div>
        <div class="item-right">
          ${estadoBadge}
          <div class="action-btns">
            <button class="abtn abtn-edit" onclick="editDoc(${d.id})" title="Editar"><i class="ti ti-pencil"></i></button>
            <button class="abtn abtn-del"  onclick="delDoc(${d.id})"  title="Eliminar"><i class="ti ti-trash"></i></button>
          </div>
        </div>
      </div>`;
  }).join('');
}

function filtrarDoc(v) { _docFiltro = v; renderDocentes(); }
function filtroTurno(v) {
  _turnoFiltro = v;
  document.querySelectorAll('#chips-turno .chip').forEach(c => {
    c.classList.toggle('active', c.textContent === (v || 'Todos'));
  });
  renderDocentes();
}

function editDoc(id) {
  const d = db.docentes.find(x => x.id === id);
  if (!d) return;
  document.getElementById('sheet-doc-title').textContent = 'Editar docente';
  document.getElementById('d-ap').value    = d.apellido;
  document.getElementById('d-nom').value   = d.nombre;
  document.getElementById('d-leg').value   = d.legajo || '';
  document.getElementById('d-turno').value = d.turno  || 'Mañana';
  document.getElementById('d-mat').value   = d.materia  || '';
  document.getElementById('d-tel').value   = d.telefono || '';
  const s = document.getElementById('sheet-docente');
  s.dataset.editId = id;
  s.classList.add('open');
}

function delDoc(id) {
  if (!confirm('¿Eliminar este docente?')) return;
  db.docentes = db.docentes.filter(x => x.id !== id);
  renderDocentes(); renderHome();
  toast('Docente eliminado');
}

// ==================== NOVEDADES ====================
function switchTab(tabId, el) {
  document.querySelectorAll('.tab-bar .tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  ['tab-faltas','tab-licencias','tab-suplencias'].forEach(id => {
    document.getElementById(id).style.display = id === tabId ? 'block' : 'none';
  });
  _activeTab = tabId;
  if (tabId === 'tab-faltas')    renderFaltas();
  if (tabId === 'tab-licencias') renderLicencias();
  if (tabId === 'tab-suplencias')renderSuplencias();
}

function renderNovedadesTab() {
  renderFaltas();
}

function filtroFalta(v) {
  _faltaFiltro = v;
  document.querySelectorAll('#tab-faltas .chip').forEach(c => {
    c.classList.toggle('active', c.textContent === (v || 'Todas'));
  });
  renderFaltas();
}

function renderFaltas() {
  const lista = db.faltas.filter(f =>
    _faltaFiltro === '' || f.tipo === _faltaFiltro
  ).sort((a,b) => b.fecha.localeCompare(a.fecha));

  document.getElementById('lista-faltas').innerHTML = lista.length === 0
    ? '<div class="empty"><i class="ti ti-calendar-x"></i><p>Sin faltas registradas</p></div>'
    : lista.map(f => `
        <div class="list-item">
          <div class="item-avatar" style="background:${colorAvatar(f.docId)}">${inDoc(f.docId)}</div>
          <div class="item-body">
            <div class="item-title">${nomDoc(f.docId)}</div>
            <div class="item-sub">${fmt(f.fecha)} · ${f.motivo || '—'}</div>
          </div>
          <div class="item-right">
            <span class="badge br">${f.tipo}</span>
            <span class="badge ${f.cubierta==='Sí'?'bg':f.cubierta==='Parcial'?'ba':'br'}">${f.cubierta==='Sí'?'Cubierta':f.cubierta==='Parcial'?'Parcial':'Sin cubrir'}</span>
          </div>
        </div>`).join('');
}

function renderLicencias() {
  const lista = db.licencias.sort((a,b) => b.desde.localeCompare(a.desde));
  document.getElementById('lista-licencias').innerHTML = lista.length === 0
    ? '<div class="empty"><i class="ti ti-file-certificate"></i><p>Sin licencias</p></div>'
    : lista.map(l => {
        const restantes = l.hasta >= hoy() ? dias(hoy(), l.hasta) : 0;
        return `
          <div class="list-item">
            <div class="item-avatar" style="background:${colorAvatar(l.docId)}">${inDoc(l.docId)}</div>
            <div class="item-body">
              <div class="item-title">${nomDoc(l.docId)}</div>
              <div class="item-sub">${l.tipo} · ${fmt(l.desde)} → ${fmt(l.hasta)}</div>
            </div>
            <div class="item-right">
              <span class="badge ${l.estado==='Activa'?'bb':'bg'}">${l.estado}</span>
              ${l.estado==='Activa' ? `<span style="font-size:11px;color:var(--text3)">${restantes}d rest.</span>` : ''}
            </div>
          </div>`;
      }).join('');
}

function renderSuplencias() {
  const lista = db.suplencias.sort((a,b) => b.desde.localeCompare(a.desde));
  document.getElementById('lista-suplencias').innerHTML = lista.length === 0
    ? '<div class="empty"><i class="ti ti-user-check"></i><p>Sin suplencias</p></div>'
    : lista.map(s => `
        <div class="list-item">
          <div class="item-avatar" style="background:${colorAvatar(s.titular)}">${inDoc(s.titular)}</div>
          <div class="item-body">
            <div class="item-title">${nomDoc(s.titular)} <span style="font-weight:500;color:var(--text3)">→</span> ${s.suplente}</div>
            <div class="item-sub">${s.motivo} · ${fmt(s.desde)} → ${fmt(s.hasta||'')}</div>
          </div>
          <span class="badge ${s.estado==='Activa'?'bb':'bg'}">${s.estado}</span>
        </div>`).join('');
}

// ==================== ASISTENCIA ====================
function renderAsistencia() {
  const fecha = document.getElementById('filtro-fecha').value || hoy();
  const lista = db.asistencias.filter(a => a.fecha === fecha)
    .sort((a,b) => a.hora.localeCompare(b.hora));

  // Resumen del día
  const presentes = lista.filter(a => a.estado === 'Presente').length;
  const tardanzas = lista.filter(a => a.estado === 'Tardanza').length;
  const ausentes  = lista.filter(a => a.estado === 'Ausente').length;
  const sinReg    = db.docentes.filter(d => estadoDocente(d.id, fecha).tipo === 'Sin registrar').length;

  const resEl = document.getElementById('asistencia-resumen');
  if (resEl) {
    resEl.innerHTML = `
      <div class="asist-resumen">
        <div class="asist-stat">
          <div class="asist-stat-val" style="color:var(--green)">${presentes}</div>
          <div class="asist-stat-lbl">Presentes</div>
        </div>
        <div class="asist-stat">
          <div class="asist-stat-val" style="color:var(--amber)">${tardanzas}</div>
          <div class="asist-stat-lbl">Tardanzas</div>
        </div>
        <div class="asist-stat">
          <div class="asist-stat-val" style="color:var(--red)">${ausentes + sinReg}</div>
          <div class="asist-stat-lbl">Ausentes</div>
        </div>
      </div>`;
  }

  // Si no hay registros del docente, mostrar quiénes faltan
  const sinRegistrarHoy = db.docentes.filter(d => estadoDocente(d.id, fecha).tipo === 'Sin registrar');
  let sinRegHTML = '';
  if (sinRegistrarHoy.length > 0 && fecha === hoy()) {
    sinRegHTML = `
      <div class="alert aw" style="margin-bottom:12px">
        <i class="ti ti-alert-triangle"></i>
        <div>
          <b>${sinRegistrarHoy.length} docente${sinRegistrarHoy.length > 1 ? 's' : ''} sin registrar:</b><br>
          <span style="font-size:12.5px">${sinRegistrarHoy.map(d => `${d.apellido}, ${d.nombre}`).join(' · ')}</span><br>
          <button class="alert-btn" onclick="abrirSheet('sheet-asistencia')">
            <i class="ti ti-clock-plus"></i> Cargar como Prosecretario
          </button>
        </div>
      </div>`;
  }

  document.getElementById('lista-asistencia').innerHTML = sinRegHTML + (lista.length === 0
    ? '<div class="empty"><i class="ti ti-clock-check"></i><p>Sin registros para esta fecha</p></div>'
    : lista.map(a => `
        <div class="list-item" style="cursor:default">
          <div class="item-avatar" style="background:${colorAvatar(a.docId)}">${inDoc(a.docId)}</div>
          <div class="item-body">
            <div class="item-title">${nomDoc(a.docId)}</div>
            <div class="item-sub">${a.hora} ${a.obs ? '· ' + a.obs : ''}</div>
          </div>
          <span class="badge ${a.estado==='Presente'?'bg':a.estado==='Tardanza'?'ba':'br'}">${a.estado}</span>
        </div>`).join(''));
}

// ==================== REPORTES ====================
function renderReportes() {
  const total    = db.docentes.length;
  const licAct   = db.licencias.filter(l => l.estado === 'Activa').length;
  const totalF   = db.faltas.length;
  const sinCub   = db.faltas.filter(f => f.cubierta === 'No').length;

  document.getElementById('rep-stats').innerHTML = `
    <div class="stat-card"><div class="stat-val">${total}</div><div class="stat-lbl">Docentes</div></div>
    <div class="stat-card"><div class="stat-val">${totalF}</div><div class="stat-lbl">Total faltas</div></div>
    <div class="stat-card"><div class="stat-val">${licAct}</div><div class="stat-lbl">Licencias activas</div></div>
    <div class="stat-card"><div class="stat-val">${sinCub}</div><div class="stat-lbl">Sin cubrir</div></div>
  `;

  // Faltas por docente
  const faltasPorDoc = db.docentes.map(d => ({
    doc: d,
    count: db.faltas.filter(f => f.docId === d.id).length
  })).filter(x => x.count > 0).sort((a,b) => b.count - a.count);

  document.getElementById('rep-faltas').innerHTML = faltasPorDoc.length === 0
    ? '<div class="empty" style="padding:20px"><i class="ti ti-check"></i><p>Sin faltas registradas</p></div>'
    : faltasPorDoc.map(({doc, count}) => `
        <div class="list-item" style="cursor:default">
          <div class="item-avatar" style="background:${colorAvatar(doc.id)}">${doc.apellido[0]}${doc.nombre[0]}</div>
          <div class="item-body">
            <div class="item-title">${doc.apellido}, ${doc.nombre}</div>
            <div class="item-sub">${doc.materia} · ${doc.turno}</div>
          </div>
          <span class="badge ${count>=3?'br':count>=2?'ba':'bgr'}">${count} falta${count>1?'s':''}</span>
        </div>`).join('');

  // Licencias activas
  const licActList = db.licencias.filter(l => l.estado === 'Activa');
  document.getElementById('rep-licencias').innerHTML = licActList.length === 0
    ? '<div class="empty" style="padding:20px"><i class="ti ti-check"></i><p>Sin licencias activas</p></div>'
    : licActList.map(l => {
        const restantes = dias(hoy(), l.hasta);
        return `
          <div class="list-item" style="cursor:default">
            <div class="item-avatar" style="background:${colorAvatar(l.docId)}">${inDoc(l.docId)}</div>
            <div class="item-body">
              <div class="item-title">${nomDoc(l.docId)}</div>
              <div class="item-sub">${l.tipo} · hasta ${fmt(l.hasta)}</div>
            </div>
            <div class="item-right">
              <span class="badge bb">Activa</span>
              <span style="font-size:11px;color:var(--text3)">${restantes}d rest.</span>
            </div>
          </div>`;
      }).join('');
}

// ==================== SHEETS ====================
function abrirSheet(id) {
  poblarSelects();
  setFechasDefault();
  document.getElementById(id).classList.add('open');
}
function cerrarSheet(id) {
  const el = document.getElementById(id);
  el.classList.remove('open');
  delete el.dataset.editId;
  if (id === 'sheet-docente') {
    document.getElementById('sheet-doc-title').textContent = 'Nuevo docente';
    ['d-ap','d-nom','d-leg','d-mat','d-tel'].forEach(fId => {
      const e = document.getElementById(fId); if (e) e.value = '';
    });
  }
}

document.querySelectorAll('.sheet-overlay').forEach(s => {
  s.addEventListener('click', function(e) { if (e.target === this) cerrarSheet(this.id); });
});

function poblarSelects() {
  const opts = db.docentes
    .sort((a,b) => a.apellido.localeCompare(b.apellido))
    .map(d => `<option value="${d.id}">${d.apellido}, ${d.nombre}</option>`).join('');
  ['a-doc','f-doc','l-doc','s-tit'].forEach(id => {
    const el = document.getElementById(id); if (el) el.innerHTML = opts;
  });
}

function setFechasDefault() {
  const h = hoy();
  ['a-fecha','f-fecha','l-desde','l-hasta','s-desde','s-hasta'].forEach(id => {
    const el = document.getElementById(id); if (el && !el.value) el.value = h;
  });
  const horaEl = document.getElementById('a-hora');
  if (horaEl && !horaEl.value) {
    const n = new Date();
    horaEl.value = `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;
  }
}

// ==================== GUARDAR ====================
function guardarDocente() {
  const ap  = document.getElementById('d-ap').value.trim();
  const nom = document.getElementById('d-nom').value.trim();
  if (!ap || !nom) { alert('Apellido y nombre son obligatorios.'); return; }
  const s   = document.getElementById('sheet-docente');
  const eid = s.dataset.editId;
  if (eid) {
    const d = db.docentes.find(x => x.id === parseInt(eid));
    if (d) {
      d.apellido = ap; d.nombre = nom;
      d.legajo   = document.getElementById('d-leg').value;
      d.turno    = document.getElementById('d-turno').value;
      d.materia  = document.getElementById('d-mat').value;
      d.telefono = document.getElementById('d-tel').value;
    }
    toast('Docente actualizado ✓');
  } else {
    db.docentes.push({
      id: db.nid.d++, apellido: ap, nombre: nom,
      legajo:   document.getElementById('d-leg').value || `D-00${db.nid.d}`,
      materia:  document.getElementById('d-mat').value,
      turno:    document.getElementById('d-turno').value,
      telefono: document.getElementById('d-tel').value
    });
    toast('Docente agregado ✓');
  }
  cerrarSheet('sheet-docente');
  renderDocentes(); renderHome();
}

function guardarAsistencia() {
  const docId = parseInt(document.getElementById('a-doc').value);
  const fecha = document.getElementById('a-fecha').value;
  if (!docId || !fecha) { alert('Completá los campos obligatorios.'); return; }
  db.asistencias.push({
    id: db.nid.a++, docId, fecha,
    hora:   document.getElementById('a-hora').value,
    estado: document.getElementById('a-estado').value,
    obs:    document.getElementById('a-obs').value
  });
  cerrarSheet('sheet-asistencia');
  renderAsistencia(); renderHome();
  toast('Asistencia registrada ✓');
}

function guardarFalta() {
  const docId = parseInt(document.getElementById('f-doc').value);
  const fecha = document.getElementById('f-fecha').value;
  if (!docId || !fecha) { alert('Completá los campos obligatorios.'); return; }
  db.faltas.push({
    id: db.nid.f++, docId, fecha,
    tipo:     document.getElementById('f-tipo').value,
    motivo:   document.getElementById('f-mot').value,
    cubierta: document.getElementById('f-cub').value
  });
  cerrarSheet('sheet-falta');
  renderFaltas(); renderHome();
  toast('Falta registrada ✓');
}

function guardarLicencia() {
  const docId = parseInt(document.getElementById('l-doc').value);
  const desde = document.getElementById('l-desde').value;
  const hasta = document.getElementById('l-hasta').value;
  if (!docId || !desde || !hasta) { alert('Completá los campos obligatorios.'); return; }
  db.licencias.push({
    id: db.nid.l++, docId,
    tipo:  document.getElementById('l-tipo').value,
    desde, hasta,
    obs:   document.getElementById('l-obs').value,
    estado:'Activa'
  });
  cerrarSheet('sheet-licencia');
  renderLicencias(); renderHome();
  toast('Licencia registrada ✓');
}

function guardarSuplencia() {
  const titId = parseInt(document.getElementById('s-tit').value);
  const sup   = document.getElementById('s-sup').value.trim();
  const desde = document.getElementById('s-desde').value;
  if (!titId || !sup || !desde) { alert('Completá los campos obligatorios.'); return; }
  db.suplencias.push({
    id: db.nid.s++, titular: titId, suplente: sup, desde,
    hasta:  document.getElementById('s-hasta').value,
    motivo: document.getElementById('s-mot').value,
    estado: 'Activa'
  });
  cerrarSheet('sheet-suplencia');
  renderSuplencias(); renderHome();
  toast('Suplencia asignada ✓');
}

// ==================== NOTIFICACIONES ====================
function showNotifs() {
  const sinCubrir  = db.faltas.filter(f => f.fecha === hoy() && f.cubierta === 'No').length;
  const licAct     = db.licencias.filter(x => x.estado === 'Activa').length;
  const sinRegistro = db.docentes.filter(d => estadoDocente(d.id, hoy()).tipo === 'Sin registrar').length;

  if (sinCubrir === 0 && licAct === 0 && sinRegistro === 0) {
    toast('Sin notificaciones pendientes ✓');
    return;
  }
  let msg = '';
  if (sinRegistro > 0) msg += `⚠️ ${sinRegistro} docente(s) sin registrar hoy\n`;
  if (sinCubrir  > 0) msg += `🚨 ${sinCubrir} hora(s) sin cubrir hoy\n`;
  if (licAct     > 0) msg += `ℹ️ ${licAct} licencia(s) activa(s)`;
  alert(msg.trim());
}

// ==================== TOAST ====================
function toast(msg) {
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}

// ==================== INICIALIZACIÓN ====================
document.getElementById('filtro-fecha').value = hoy();
document.getElementById('fab').style.display  = 'none';
renderHome();
