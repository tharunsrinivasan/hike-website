const login = document.querySelector('#login');
const inbox = document.querySelector('#inbox');
const statusEl = document.querySelector('#admin-status');
const list = document.querySelector('#enquiries');
const filterButtons = [...document.querySelectorAll('[data-filter]')];

let allEnquiries = [];
let activeFilter = 'all';

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function renderList() {
  const visible = activeFilter === 'all'
    ? allEnquiries
    : allEnquiries.filter((item) => (item.status || 'new') === activeFilter);

  if (!visible.length) {
    list.textContent = allEnquiries.length ? 'No enquiries match this filter.' : 'No enquiries yet.';
    return;
  }

  list.replaceChildren(...visible.map((enquiry) => {
    const item = document.createElement('article');
    item.className = 'detail-block admin-card';

    const meta = document.createElement('div');
    const title = document.createElement('h2');
    title.textContent = enquiry.business;
    const badge = document.createElement('p');
    badge.className = 'eyebrow admin-badge';
    const notifyLabel = enquiry.notification === 'sent'
      ? 'Resend: Sent'
      : enquiry.notification === 'unconfigured'
        ? 'Resend: Not configured'
        : 'Resend: Failed';
    badge.textContent = `${(enquiry.status || 'new').toUpperCase()} · ${notifyLabel}`;
    meta.append(title, badge);

    const body = document.createElement('div');
    const lines = [
      `Submitted: ${formatDate(enquiry.createdAt || enquiry.created)}`,
      `Name: ${enquiry.name}`,
      `Email: ${enquiry.email}`,
      enquiry.phone ? `Phone: ${enquiry.phone}` : '',
      `Service: ${enquiry.service}`,
      enquiry.project
    ].filter(Boolean);
    if (enquiry.notificationError) lines.push(`Notification note: ${enquiry.notificationError}`);
    for (const text of lines) {
      const p = document.createElement('p');
      p.textContent = text;
      body.append(p);
    }

    const controls = document.createElement('div');
    controls.className = 'admin-card-actions';
    const nextStatus = (enquiry.status || 'new') === 'new' ? 'reviewed' : 'new';
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'button button-outline';
    toggleBtn.textContent = nextStatus === 'reviewed' ? 'Mark reviewed' : 'Mark new';
    toggleBtn.addEventListener('click', async () => {
      toggleBtn.disabled = true;
      try {
        const res = await fetch('/api/admin/enquiries/' + encodeURIComponent(enquiry.id), {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus })
        });
        if (res.ok) await refresh();
      } finally {
        toggleBtn.disabled = false;
      }
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'button button-outline';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', async () => {
      deleteBtn.disabled = true;
      try {
        const res = await fetch('/api/admin/enquiries/' + encodeURIComponent(enquiry.id), { method: 'DELETE', credentials: 'include' });
        if (res.ok) await refresh();
      } finally {
        deleteBtn.disabled = false;
      }
    });

    controls.append(toggleBtn, deleteBtn);
    body.append(controls);
    item.append(meta, body);
    return item;
  }));
}

async function refresh() {
  try {
    const response = await fetch('/api/admin/enquiries', { credentials: 'include' });
    if (response.status === 401) {
      login.hidden = false;
      inbox.hidden = true;
      allEnquiries = [];
      list.replaceChildren();
      return;
    }
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Unable to load inbox.');
    }
    const data = await response.json();
    login.hidden = true;
    inbox.hidden = false;
    statusEl.textContent = data.emailConfigured
      ? 'Resend team email notifications are enabled.'
      : 'Enquiries are saved in MongoDB. Set RESEND_API_KEY to enable team email notifications.';
    allEnquiries = Array.isArray(data.enquiries) ? data.enquiries : [];
    renderList();
  } catch (error) {
    statusEl.textContent = error instanceof Error && error.message ? error.message : 'The inbox couldn’t be loaded. Please try again.';
  }
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter || 'all';
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderList();
  });
});

login.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = login.querySelector('button');
  button.disabled = true;
  try {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: login.elements.password.value })
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Sign-in failed.');
    }
    login.reset();
    await refresh();
  } catch (error) {
    statusEl.textContent = error instanceof Error && error.message ? error.message : 'Sign-in failed. Check your password and try again.';
  } finally {
    button.disabled = false;
  }
});

document.querySelector('#refresh').addEventListener('click', refresh);
document.querySelector('#logout').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    if (!response.ok) throw new Error();
    statusEl.textContent = '';
    await refresh();
  } catch {
    statusEl.textContent = 'Sign-out failed. Please try again.';
  }
});

refresh();
