const form = document.getElementById('call-form');
const formMsg = document.getElementById('form-msg');
const list = document.getElementById('call-list');
const emptyState = document.getElementById('empty-state');
const waitingCount = document.getElementById('waiting-count');

function setMessage(text, kind) {
  formMsg.textContent = text;
  formMsg.className = `form-msg ${kind ?? ''}`.trim();
}

async function api(path, options) {
  const res = await fetch(path, options);
  if (!res.ok && res.status !== 204) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.error ?? detail;
    } catch {
      /* ignore non-JSON error bodies */
    }
    throw new Error(detail);
  }
  return res.status === 204 ? null : res.json();
}

function callTemplate(call) {
  const li = document.createElement('li');
  li.className = `call-item ${call.status === 'picked_up' ? 'picked' : ''}`;
  li.dataset.id = call.id;

  const main = document.createElement('div');
  main.className = 'call-main';
  main.innerHTML = `
    <div class="name">${escapeHtml(call.name)}
      <span class="status-pill ${call.status}">${call.status === 'picked_up' ? 'picked up' : 'waiting'}</span>
    </div>
    <div class="phone">${escapeHtml(call.phone)}</div>
    ${call.reason ? `<div class="reason">${escapeHtml(call.reason)}</div>` : ''}`;

  const actions = document.createElement('div');
  actions.className = 'actions';

  if (call.status === 'waiting') {
    const pickup = document.createElement('button');
    pickup.className = 'btn-pickup';
    pickup.textContent = 'Pick up';
    pickup.addEventListener('click', () => pickupCall(call.id));
    actions.appendChild(pickup);
  }

  const remove = document.createElement('button');
  remove.className = 'btn-remove';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => removeCall(call.id));
  actions.appendChild(remove);

  li.appendChild(main);
  li.appendChild(actions);
  return li;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function render(calls) {
  list.innerHTML = '';
  const waiting = calls.filter((c) => c.status === 'waiting').length;
  waitingCount.textContent = `${waiting} waiting`;
  emptyState.style.display = calls.length === 0 ? 'block' : 'none';
  for (const call of calls) list.appendChild(callTemplate(call));
}

async function refresh() {
  try {
    render(await api('/api/calls'));
  } catch (err) {
    setMessage(`Could not load queue: ${err.message}`, 'err');
  }
}

async function pickupCall(id) {
  await api(`/api/calls/${id}/pickup`, { method: 'POST' });
  refresh();
}

async function removeCall(id) {
  await api(`/api/calls/${id}`, { method: 'DELETE' });
  refresh();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  try {
    await api('/api/calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    form.reset();
    setMessage('Callback requested! An agent will pick up shortly.', 'ok');
    refresh();
  } catch (err) {
    setMessage(err.message, 'err');
  }
});

refresh();
