/* Practical Lab Booking: vanilla JS, demo data kept in LocalStorage */

// ===== Helpers =====
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const t12 = t => { const [h, m] = t.split(':'); return (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'); };
const fmtDate = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const icons = { Computing: '💻', Science: '🔬', Engineering: '⚙️' };
const cls = s => s.toLowerCase().replace(' ', '-');
const empty = m => `<div class="empty">📭<p>${m}</p></div>`;

// ===== Demo data (dates are relative to today so slots are always upcoming) =====
function seed() {
  const me = { name: 'Demo Student', reg: '12345678', email: 'demo@student.edu', dept: 'Computer Science' };
  const b = (id, slot, status, who = me) => ({ id, slot, status, name: who.name, reg: who.reg, email: who.email, dept: who.dept });
  const other = { name: 'Aarav Mehta', reg: '12345679', email: 'aarav@student.edu', dept: 'Physics' };
  return {
    me, students: 240,
    labs: [
      { id: 1, name: 'Computer Programming Lab', cat: 'Computing', no: 'LAB-101', cap: 20, desc: 'Coding stations for C, Java and Python practicals.' },
      { id: 2, name: 'Physics Laboratory', cat: 'Science', no: 'LAB-102', cap: 15, desc: 'Optics, mechanics and electricity experiments.' },
      { id: 3, name: 'Chemistry Laboratory', cat: 'Science', no: 'LAB-103', cap: 20, desc: 'Titration, analysis and safe reaction benches.' },
      { id: 4, name: 'Electronics Laboratory', cat: 'Engineering', no: 'LAB-104', cap: 15, desc: 'Circuit building, oscilloscopes and microcontrollers.' },
      { id: 5, name: 'Computer Networks Lab', cat: 'Computing', no: 'LAB-105', cap: 20, desc: 'Routers, switches and packet analysis practice.' },
      { id: 6, name: 'Mechanical Workshop', cat: 'Engineering', no: 'LAB-106', cap: 12, desc: 'Machining, welding and fabrication tools.' }
    ],
    slots: [
      { id: 1, lab: 1, date: day(1), start: '09:00', end: '10:00', cap: 20, seats: 12 },
      { id: 2, lab: 2, date: day(1), start: '10:00', end: '11:00', cap: 15, seats: 3 },
      { id: 3, lab: 3, date: day(2), start: '11:00', end: '12:00', cap: 20, seats: 0 },
      { id: 4, lab: 4, date: day(2), start: '14:00', end: '15:00', cap: 15, seats: 8 },
      { id: 5, lab: 5, date: day(3), start: '09:00', end: '10:00', cap: 20, seats: 15 },
      { id: 6, lab: 6, date: day(3), start: '15:00', end: '16:00', cap: 12, seats: 2 },
      { id: 7, lab: 1, date: day(4), start: '14:00', end: '15:00', cap: 20, seats: 20 },
      { id: 8, lab: 2, date: day(-3), start: '10:00', end: '11:00', cap: 15, seats: 6 }
    ],
    bookings: [
      b('PLB-1001', 8, 'Completed'), b('PLB-1002', 1, 'Confirmed'),
      b('PLB-1003', 2, 'Confirmed', other), b('PLB-1004', 4, 'Cancelled')
    ]
  };
}

let db;
try { db = JSON.parse(localStorage.getItem('plbs')); } catch (e) { db = null; }
db = db || seed();
const save = () => { try { localStorage.setItem('plbs', JSON.stringify(db)); } catch (e) { /* storage blocked */ } };
const lab = id => db.labs.find(l => l.id === id);
const slot = id => db.slots.find(s => s.id === id);
const upcoming = s => s.date >= day(0);
const resetDemo = () => { localStorage.removeItem('plbs'); db = seed(); render(); toast('Demo data reset.'); };

// ===== Status logic =====
const status = s => s.seats === 0 ? 'Fully Booked' : s.seats <= Math.ceil(s.cap * 0.25) ? 'Almost Full' : 'Available';
const eff = b => b.status === 'Confirmed' && slot(b.slot).date < day(0) ? 'Completed' : b.status; // past sessions count as completed
const mine = () => db.bookings.filter(b => b.reg === db.me.reg);

// ===== Navigation =====
function go(page) {
  $$('.page').forEach(p => p.hidden = p.id !== page);
  $$('.nav nav a').forEach(a => a.classList.toggle('active', a.dataset.go === page));
  scrollTo(0, 0);
  render();
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); go(g.dataset.go); }
});

// ===== Rendering =====
function labCard(l) {
  const n = db.slots.filter(s => s.lab === l.id && upcoming(s) && s.seats > 0).length;
  const st = n ? 'Available' : 'Fully Booked';
  return `<article class="card"><div class="ico">${icons[l.cat]}</div><span class="tag">${l.cat} · ${l.no}</span>
    <h3>${l.name}</h3><p class="muted">${l.desc}</p>
    <div class="row"><span>${n} sessions open</span><span>Max ${l.cap} seats</span></div>
    <div class="row"><span class="badge ${cls(st)}">${st}</span><button class="btn sm" onclick="viewSlots(${l.id})">View Slots</button></div></article>`;
}

function slotCard(s) {
  const l = lab(s.lab), st = status(s);
  const booked = db.bookings.some(b => b.slot === s.id && b.reg === db.me.reg && b.status === 'Confirmed');
  const show = booked ? 'Confirmed' : st;
  return `<article class="card slot"><div class="row" style="margin:0"><h3>${l.name}</h3><span class="badge ${cls(show)}">${show}</span></div>
    <p class="muted">📅 ${fmtDate(s.date)} &nbsp; 🕒 ${t12(s.start)} to ${t12(s.end)}</p>
    <div class="bar"><i style="width:${(s.cap - s.seats) / s.cap * 100}%"></i></div>
    <p class="muted">${s.seats} of ${s.cap} seats left</p>
    <button class="btn sm" ${booked || !s.seats ? 'disabled' : ''} onclick="openBook(${s.id})">${booked ? 'Booked' : s.seats ? 'Book Now' : 'Full'}</button></article>`;
}

function renderSlots() {
  const q = $('#fSearch').value.toLowerCase(), c = $('#fCat').value, d = $('#fDate').value, t = $('#fTime').value, a = $('#fStatus').value;
  const list = db.slots.filter(s => {
    const l = lab(s.lab);
    return upcoming(s) && l.name.toLowerCase().includes(q) && (!c || l.cat === c) && (!d || s.date === d)
      && (!t || (t === 'AM') === (s.start < '12:00')) && (!a || status(s) === a);
  }).sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
  $('#slotGrid').innerHTML = list.map(slotCard).join('') || empty('No slots match your filters. Try clearing one.');
}

function renderLabs() {
  const q = $('#labSearch').value.toLowerCase();
  const list = db.labs.filter(l => l.name.toLowerCase().includes(q));
  $('#labGrid').innerHTML = list.map(labCard).join('') || empty('No laboratory with that name.');
  $('#featured').innerHTML = db.labs.slice(0, 3).map(labCard).join('');
}

function bookingRow(b, admin) {
  const s = slot(b.slot), l = lab(s.lab), st = eff(b);
  const w = st === 'Completed' ? 100 : st === 'Confirmed' ? 50 : 0;
  const canCancel = st === 'Confirmed';
  if (admin) {
    const opts = ['Confirmed', 'Completed', 'Cancelled'].map(o => `<option ${o === b.status ? 'selected' : ''}>${o}</option>`).join('');
    return `<tr><td>${b.id}</td><td>${b.name}</td><td>${l.name}</td><td>${fmtDate(s.date)}</td><td><select onchange="setStatus('${b.id}', this.value)">${opts}</select></td></tr>`;
  }
  return `<tr><td>${b.id}</td><td>${b.name}</td><td>${l.name}</td><td>${fmtDate(s.date)}</td><td>${t12(s.start)} to ${t12(s.end)}</td>
    <td><span class="badge ${cls(st)}">${st}</span></td><td><div class="prog"><i style="width:${w}%"></i></div></td>
    <td>${canCancel ? `<button class="link del" onclick="cancelBooking('${b.id}')">Cancel</button>` : ''}</td></tr>`;
}

function renderDash() {
  const m = mine(), count = st => m.filter(b => eff(b) === st).length;
  const card = (n, label) => `<div class="stat"><b>${n}</b>${label}</div>`;
  $('#welcome').textContent = `Welcome back, ${db.me.name.split(' ')[0]}!`;
  $('#dashStats').innerHTML = card(m.length, 'Total bookings') + card(count('Confirmed'), 'Upcoming sessions') + card(count('Completed'), 'Completed sessions')
    + card(count('Cancelled'), 'Cancelled') + card(db.slots.filter(s => upcoming(s) && s.seats).length, 'Sessions available');
  $('#activity').innerHTML = m.slice(-5).reverse().map(b => `<li>${lab(slot(b.slot).lab).name} on ${fmtDate(slot(b.slot).date)} <span class="badge ${cls(eff(b))}">${eff(b)}</span></li>`).join('') || '<li>No activity yet. Book your first slot!</li>';
  // Simple CSS bar chart: seats taken per lab across upcoming slots
  $('#usage').innerHTML = db.labs.map(l => {
    const ss = db.slots.filter(s => s.lab === l.id && upcoming(s));
    const cap = ss.reduce((a, s) => a + s.cap, 0), used = ss.reduce((a, s) => a + s.cap - s.seats, 0);
    return `<div class="use">${l.name}<div class="bar"><i style="width:${cap ? used / cap * 100 : 0}%"></i></div></div>`;
  }).join('');
}

function renderHome() {
  const st = (n, l) => `<div class="stat"><b>${n}</b>${l}</div>`;
  $('#homeStats').innerHTML = st(db.labs.length, 'Total laboratories') + st(db.slots.filter(s => upcoming(s) && s.seats).length, 'Available sessions')
    + st(db.bookings.filter(b => b.status !== 'Cancelled').length, 'Total bookings') + st(db.students, 'Registered students');
}

function renderAdmin() {
  $('#adLabs').innerHTML = db.labs.map(l => `<tr><td>${l.name}</td><td>${l.cat}</td><td>${l.no}</td><td>${l.cap}</td>
    <td><button class="link" onclick="editLab(${l.id})">Edit</button><button class="link del" onclick="deleteLab(${l.id})">Delete</button></td></tr>`).join('');
  $('#slotForm').slab.innerHTML = db.labs.map(l => `<option value="${l.id}">${l.name}</option>`).join('');
  $('#adSlots').innerHTML = db.slots.map(s => `<tr><td>${lab(s.lab).name}</td><td>${fmtDate(s.date)}</td><td>${t12(s.start)} to ${t12(s.end)}</td><td>${s.seats}</td>
    <td><input type="number" min="1" value="${s.cap}" onchange="setCap(${s.id}, this.value)" aria-label="Capacity"></td></tr>`).join('');
  $('#adBook').innerHTML = db.bookings.map(b => bookingRow(b, true)).join('');
}

function render() {
  $('#meName').textContent = db.me.name.split(' ')[0];
  renderHome(); renderLabs(); renderSlots(); renderDash(); renderAdmin();
  $('#myRows').innerHTML = mine().map(b => bookingRow(b)).join('') || `<tr><td colspan="8">${empty('No bookings yet.')}</td></tr>`;
}

// ===== Search and filters =====
['#labSearch', '#fSearch', '#fCat', '#fDate', '#fTime', '#fStatus'].forEach(id => $(id).addEventListener('input', render));
function viewSlots(id) { $('#fSearch').value = lab(id).name; go('slots'); }

// ===== Toast =====
function toast(msg, type) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'show ' + (type || '');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.className = '', 2800);
}

// ===== Booking form =====
function openBook(id) {
  const s = slot(id), f = $('#bookForm');
  f.slotId.value = id; f.labName.value = lab(s.lab).name; f.bdate.value = fmtDate(s.date); f.btime.value = t12(s.start) + ' to ' + t12(s.end);
  f.sname.value = db.me.name; f.reg.value = db.me.reg; f.email.value = db.me.email; f.dept.value = db.me.dept;
  $('#formErr').textContent = '';
  bookModal.showModal();
}

$('#bookForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = n => f[n].value.trim(), s = slot(+f.slotId.value);
  const fail = m => $('#formErr').textContent = m;
  if (!v('sname') || !v('reg') || !v('email') || !v('dept')) return fail('Please fill in every field.');
  if (!/^\S+@\S+\.\S+$/.test(v('email'))) return fail('Enter a valid email address, like name@college.edu.');
  if (db.bookings.some(b => b.slot === s.id && b.reg === v('reg') && b.status !== 'Cancelled')) return fail('This registration number already has a booking for this slot.');
  if (s.seats < 1) return fail('This slot is fully booked. Pick another one.');
  let id;
  do { id = 'PLB-' + Math.random().toString(36).slice(2, 7).toUpperCase(); } while (db.bookings.some(b => b.id === id));
  if (!db.bookings.some(b => b.reg === v('reg'))) db.students++;
  db.me = { name: v('sname'), reg: v('reg'), email: v('email'), dept: v('dept') };
  db.bookings.push({ id, slot: s.id, status: 'Confirmed', ...db.me });
  s.seats--;
  save(); render();
  bookModal.close();
  $('#refId').textContent = id;
  doneModal.showModal();
});

// ===== Booking status =====
function setStatus(id, next) {
  const b = db.bookings.find(x => x.id === id), s = slot(b.slot);
  const wasActive = b.status !== 'Cancelled', willBeActive = next !== 'Cancelled';
  if (wasActive && !willBeActive) s.seats++;            // cancelling gives the seat back
  if (!wasActive && willBeActive) {
    if (s.seats < 1) { render(); return toast('Slot is full, cannot restore this booking.', 'err'); }
    s.seats--;
  }
  b.status = next; save(); render(); toast('Booking marked ' + next.toLowerCase() + '.');
}
function cancelBooking(id) { if (confirm('Cancel booking ' + id + '?')) setStatus(id, 'Cancelled'); }

// ===== Admin: labs and slots =====
$('#labForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, o = { name: f.lname.value.trim(), cat: f.lcat.value, no: f.lno.value.trim(), cap: +f.lcap.value, desc: f.ldesc.value.trim() };
  if (!o.name || !o.no || o.cap < 1) return toast('Enter a name, lab number and capacity.', 'err');
  if (f.lid.value) Object.assign(lab(+f.lid.value), o); else db.labs.push({ id: Date.now(), ...o });
  f.reset(); f.lid.value = ''; save(); render(); toast('Laboratory saved.');
});

function editLab(id) {
  const l = lab(id), f = $('#labForm');
  f.lid.value = id; f.lname.value = l.name; f.lcat.value = l.cat; f.lno.value = l.no; f.lcap.value = l.cap; f.ldesc.value = l.desc;
  f.scrollIntoView({ behavior: 'smooth' });
}

function deleteLab(id) {
  if (!confirm('Delete this laboratory with its slots and bookings?')) return;
  const ids = db.slots.filter(s => s.lab === id).map(s => s.id);
  db.slots = db.slots.filter(s => s.lab !== id);
  db.bookings = db.bookings.filter(b => !ids.includes(b.slot));
  db.labs = db.labs.filter(l => l.id !== id);
  save(); render(); toast('Laboratory deleted.');
}

$('#slotForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, cap = +f.scap.value;
  if (!f.slab.value || !f.sdate.value || !f.sstart.value || !f.send.value || cap < 1) return toast('Fill in every slot field.', 'err');
  if (f.send.value <= f.sstart.value) return toast('End time must be after start time.', 'err');
  db.slots.push({ id: Date.now(), lab: +f.slab.value, date: f.sdate.value, start: f.sstart.value, end: f.send.value, cap, seats: cap });
  f.reset(); save(); render(); toast('Slot added.');
});

function setCap(id, val) {
  const s = slot(id), cap = +val, booked = s.cap - s.seats;
  if (cap < 1) { render(); return toast('Capacity must be at least 1.', 'err'); }
  s.cap = cap; s.seats = Math.max(0, cap - booked);   // keep existing bookings counted
  save(); render(); toast('Capacity updated.');
}

// ===== Start =====
render();
