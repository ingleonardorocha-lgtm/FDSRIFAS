// Firebase config (integrated)
const firebaseConfig = {
  apiKey: "AIzaSyAlvYyMNrWzEqgUw5k7iV4KPQpmuRRh3ms",
  authDomain: "fds-sorteo.firebaseapp.com",
  projectId: "fds-sorteo",
  storageBucket: "fds-sorteo.firebasestorage.app",
  messagingSenderId: "240336284711",
  appId: "1:240336284711:web:cd9fc3a1eecfba1b3ef202",
  measurementId: "G-YWLZ4VMNXJ"
};

// Initialize Firebase (compat)
try {
  firebase.initializeApp(firebaseConfig);
} catch(e) {
  console.warn('Firebase init warning:', e);
}
const db = firebase.firestore ? firebase.firestore() : null;
const docRef = db ? db.collection('rifas').doc('active') : null;

let adminMode = false;
let rifa = null;

// helpers
function pad2(n){ return (''+n).padStart(2,'0'); }
function generateNumbers(){ return Array.from({length:100},(_,i)=>({ numero: pad2(i), disponible:true })); }
function toInputDatetime(value){ if(!value) return ''; const d=new Date(value); if(isNaN(d)) return ''; const YYYY=d.getFullYear(),MM=pad2(d.getMonth()+1),DD=pad2(d.getDate()),hh=pad2(d.getHours()),mm=pad2(d.getMinutes()); return `${YYYY}-${MM}-${DD}T${hh}:${mm}`; }
function formatDisplay(value){ if(!value) return 'Sin fecha'; const d=new Date(value); if(isNaN(d)) return value; return d.toLocaleString('es-CO',{year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit'}); }

// UI helpers (modal)
function showAssignModal(numero){
  const modal = document.getElementById('assign-modal');
  const numSpan = document.getElementById('modal-numero');
  const nameInput = document.getElementById('modal-nombre');
  const contactInput = document.getElementById('modal-contacto');
  if(!modal || !numSpan) return;
  numSpan.textContent = numero;
  nameInput.value = '';
  contactInput.value = '';
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
  // focus name input
  setTimeout(()=>nameInput.focus(),50);
}
function hideAssignModal(){ const modal = document.getElementById('assign-modal'); if(!modal) return; modal.classList.add('hidden'); modal.setAttribute('aria-hidden','true'); }

// Firestore realtime subscription (if available)
if(docRef){
  docRef.onSnapshot(doc=>{ rifa = doc.exists ? doc.data() : null; renderAll(); }, err=>{ console.error('Firestore snapshot error:', err); alert('Error conectando a Firestore: '+err.message); });
} else {
  // If Firestore isn't loaded, show basic empty state and log error
  console.error('Firestore no está inicializado. Revisa la conexión de Firebase.');
  rifa = null;
  document.addEventListener('DOMContentLoaded', ()=>{
    renderAll();
  });
}

// Main renderers and logic
function renderAll(){ updateAdminUI(); renderRifa(); renderParticipants(); }

function loginAdmin(){ const pass = (document.getElementById('admin-pass')||{}).value||''; if(pass.trim()==='fds123'){ adminMode=true; renderAll(); } else { alert('Contraseña incorrecta'); } }
function logoutAdmin(){ adminMode=false; renderAll(); }

function updateAdminUI(){ const login = document.getElementById('login-admin'); const sidebar = document.getElementById('sidebar'); if(adminMode){ login.classList.add('hidden'); sidebar.classList.remove('hidden'); loadForm(); } else { login.classList.remove('hidden'); sidebar.classList.add('hidden'); } }

function crearRifa(){ if(!adminMode) return alert('Solo admin'); if(!docRef) return alert('Firestore no configurado'); if(rifa) return alert('Ya existe rifa activa'); const t=document.getElementById('titulo') && document.getElementById('titulo').value.trim(); const d=document.getElementById('descripcion') && document.getElementById('descripcion').value.trim(); const p=document.getElementById('premio') && document.getElementById('premio').value.trim(); const a=document.getElementById('acumulado') && document.getElementById('acumulado').value.trim(); const f=document.getElementById('fechaHora') && document.getElementById('fechaHora').value; if(!t||!d||!p||!f) return alert('Completa campos'); const newR={ titulo:t, descripcion:d, premio:p, acumulado:a, fechaHora:f, numeros: generateNumbers(), ganador:null, nombreGanador:'' }; docRef.set(newR).catch(e=>alert('Error creando rifa: '+e.message)); }

function editarRifa(){ if(!adminMode) return alert('Solo admin'); if(!rifa) return alert('No hay rifa activa'); if(!docRef) return alert('Firestore no configurado'); const t=document.getElementById('titulo') && document.getElementById('titulo').value.trim(); const d=document.getElementById('descripcion') && document.getElementById('descripcion').value.trim(); const p=document.getElementById('premio') && document.getElementById('premio').value.trim(); const a=document.getElementById('acumulado') && document.getElementById('acumulado').value.trim(); const f=document.getElementById('fechaHora') && document.getElementById('fechaHora').value; if(!t||!d||!p||!f) return alert('Completa campos'); docRef.update({ titulo:t, descripcion:d, premio:p, acumulado:a, fechaHora:f }).catch(e=>alert('Error actualizando: '+e.message)); }

function eliminarRifa(){ if(!adminMode) return alert('Solo admin'); if(!rifa) return alert('No hay rifa'); if(!confirm('¿Eliminar rifa?')) return; if(!docRef) return alert('Firestore no configurado'); docRef.delete().catch(e=>alert('Error eliminando: '+e.message)); }

function loadForm(){ if(!rifa) return; const elT=document.getElementById('titulo'); const elD=document.getElementById('descripcion'); const elP=document.getElementById('premio'); const elA=document.getElementById('acumulado'); const elF=document.getElementById('fechaHora'); if(elT) elT.value = rifa.titulo||''; if(elD) elD.value = rifa.descripcion||''; if(elP) elP.value = rifa.premio||''; if(elA) elA.value = rifa.acumulado||''; if(elF) elF.value = toInputDatetime(rifa.fechaHora)||''; }

function renderRifa(){ const container = document.getElementById('rifa-activa'); if(!container) return; if(!rifa){ container.innerHTML = '<div class="rifa"><p>No hay rifa activa.</p></div>'; return; } let nums = '<div class="numeros">'; (rifa.numeros||[]).forEach(n=>{ const cls = n.disponible? 'numero' : 'numero no-disponible'; if(adminMode){ nums += `<div class="${cls}" data-num="${n.numero}">${n.numero}</div>`; } else { nums += `<div class="${cls} numero public" aria-hidden="true">${n.numero}</div>`; } }); nums += '</div>'; const fechaTxt = formatDisplay(rifa.fechaHora); let controls = ''; if(adminMode){ if(rifa.ganador){ controls = `<p class="ganador">🏆 Número ganador: ${rifa.ganador} — <span class="dorado">${rifa.nombreGanador}</span></p>`; } else { controls = `<div class="controls"><input id="ganador-input" placeholder="Número ganador (00-99)" maxlength="2"/><input id="ganador-nombre" placeholder="Nombre del ganador"/><button id="btn-assign-winner">Asignar ganador</button></div>`; } } else { controls = rifa.ganador? `<p class="ganador">🏆 Número ganador: ${rifa.ganador} — <span class="dorado">${rifa.nombreGanador}</span></p>` : ''; } container.innerHTML = `<div class="rifa"><h2>${rifa.titulo}</h2><p>${rifa.descripcion}</p><p><b>🎁 Premio:</b> <span class="dorado">${rifa.premio}</span></p><p><b>💰 Acumulado:</b> ${rifa.acumulado||'-'}</p><p><b>📅 Fecha y hora:</b> ${fechaTxt}</p>${nums}${controls}</div>`; // attach click handlers for numbers (delegation)
  if(adminMode){
    const grid = container.querySelector('.numeros');
    if(grid){
      grid.addEventListener('click', function(ev){
        const el = ev.target.closest('[data-num]');
        if(!el) return;
        const numero = el.getAttribute('data-num');
        onNumeroClick(numero);
      });
    }
    // Bind assign winner button
    const btnAssign = document.getElementById('btn-assign-winner');
    if(btnAssign){ btnAssign.addEventListener('click', ()=>{ asignarGanador(); }); }
  }
}

function onNumeroClick(numero){ if(!adminMode||!rifa) return; const existing = (rifa.numeros||[]).find(n=>n.numero===numero); if(!existing) return; if(!existing.disponible){ // show details or ask to release
    const info = `Número ${numero} ya está ocupado\nCliente: ${existing.clienteNombre||'--'}\nContacto: ${existing.clienteNumero||'--'}\n\n¿Liberar número?`;
    if(confirm(info)){ liberarNumero(numero); }
    return;
  }
  // show modal to assign
  showAssignModal(numero);
}

// assign number after modal save
function assignNumberFromModal(){
  const numero = document.getElementById('modal-numero') && document.getElementById('modal-numero').textContent;
  const nombre = document.getElementById('modal-nombre') && document.getElementById('modal-nombre').value.trim();
  const contacto = document.getElementById('modal-contacto') && document.getElementById('modal-contacto').value.trim();
  if(!numero) return alert('Número inválido'); if(!nombre) return alert('Ingresa el nombre'); if(!contacto) return alert('Ingresa el contacto');
  if(!docRef) return alert('Firestore no configurado');
  const updated = (rifa.numeros||[]).map(n=> n.numero===numero? {...n, disponible:false, clienteNombre:nombre, clienteNumero:contacto} : n);
  docRef.update({ numeros: updated }).then(()=>{ hideAssignModal(); }).catch(e=>alert('Error guardando: '+e.message));
}

function liberarNumero(numero){ if(!adminMode||!rifa) return; if(!docRef) return alert('Firestore no configurado'); const updated = (rifa.numeros||[]).map(n=> n.numero===numero? {...n, disponible:true, clienteNombre:null, clienteNumero:null} : n); docRef.update({ numeros: updated }).catch(e=>alert('Error liberando: '+e.message)); }

function renderParticipants(){ const tbody = document.querySelector('#participants-table tbody'); if(!tbody) return; tbody.innerHTML = ''; if(!rifa) return; const taken = (rifa.numeros||[]).filter(n=>!n.disponible); taken.sort((a,b)=> a.numero.localeCompare(b.numero)); taken.forEach(n=>{ const tr = document.createElement('tr'); const tdNum = document.createElement('td'); tdNum.textContent = n.numero; const tdName = document.createElement('td'); tdName.textContent = n.clienteNombre||''; const tdContact = document.createElement('td'); tdContact.textContent = n.clienteNumero||''; const tdAction = document.createElement('td'); const btn = document.createElement('button'); btn.textContent = 'Liberar'; btn.className = 'action-btn'; btn.addEventListener('click', ()=>{ if(confirm('Liberar número ' + n.numero + '?')) liberarNumero(n.numero); }); tdAction.appendChild(btn); tr.appendChild(tdNum); tr.appendChild(tdName); tr.appendChild(tdContact); tr.appendChild(tdAction); tbody.appendChild(tr); }); }

function asignarGanador(){ if(!adminMode||!rifa) return alert('Solo admin'); const raw = (document.getElementById('ganador-input')||{}).value||''; const nombre = (document.getElementById('ganador-nombre')||{}).value||''; const digits = raw.replace(/\D/g,''); if(!digits){ alert('Ingresa número 00-99'); return; } const num = parseInt(digits,10); if(isNaN(num)||num<0||num>99){ alert('Número inválido'); return; } if(!nombre.trim()){ alert('Ingresa nombre del ganador'); return; } if(!docRef) return alert('Firestore no configurado'); docRef.update({ ganador: pad2(num), nombreGanador: nombre.trim() }).catch(e=>alert('Error asignando ganador: '+e.message)); }

// modal buttons binding after DOM load
document.addEventListener('DOMContentLoaded', ()=>{
  const btnLogin = document.getElementById('btn-login'); if(btnLogin) btnLogin.addEventListener('click', loginAdmin);
  const modalCancel = document.getElementById('modal-cancel'); if(modalCancel) modalCancel.addEventListener('click', ()=>{ hideAssignModal(); });
  const modalSave = document.getElementById('modal-save'); if(modalSave) modalSave.addEventListener('click', assignNumberFromModal);
  // clicking outside modal content closes it
  const modal = document.getElementById('assign-modal');
  if(modal){
    modal.addEventListener('click', (e)=>{ if(e.target === modal) hideAssignModal(); });
  }
});
