const login = document.querySelector('#login');
const inbox = document.querySelector('#inbox');
const logoutBtn = document.querySelector('#logout');
const refreshBtn = document.querySelector('#refresh');
const statusEl = document.querySelector('#admin-status');
const list = document.querySelector('#enquiries');
const searchInput = document.querySelector('#admin-search');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const statTotal = document.querySelector('#stat-total');
const statNew = document.querySelector('#stat-new');
const statReviewed = document.querySelector('#stat-reviewed');

const SERVICE_LABELS = {
  'branding-strategy': 'Branding & Strategy',
  'creative-design': 'Creative & Design',
  'digital-web': 'Digital & Web',
  'marketing-growth': 'Marketing & Growth',
  'social-content': 'Social Media & Content',
  multiple: 'Multiple divisions'
};

let allEnquiries = [];
let activeFilter = 'all';
let searchQuery = '';

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function updateStatsAndFilters() {
  const totalCount = allEnquiries.length;
  const newCount = allEnquiries.filter((e) => (e.status || 'new') === 'new').length;
  const reviewedCount = allEnquiries.filter((e) => e.status === 'reviewed').length;
  if (statTotal) statTotal.textContent = String(totalCount);
  if (statNew) statNew.textContent = String(newCount);
  if (statReviewed) statReviewed.textContent = String(reviewedCount);

  const counts = { all: totalCount, new: newCount, reviewed: reviewedCount };
  filterButtons.forEach((btn) => {
    const key = btn.dataset.filter || 'all';
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    btn.textContent = `${label} (${counts[key] ?? 0})`;
  });
}

function renderList() {
  updateStatsAndFilters();

  const q = searchQuery.trim().toLowerCase();
  const visible = allEnquiries.filter((item) => {
    const status = item.status || 'new';
    if (activeFilter !== 'all' && status !== activeFilter) return false;
    if (!q) return true;
    return [item.business, item.name, item.email, item.phone, item.service, item.project]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q));
  });

  if (!visible.length) {
    const empty = el('div', 'admin-empty');
    empty.append(
      el('p', 'admin-empty-title', allEnquiries.length ? 'No matching enquiries' : 'No enquiries yet'),
      el(
        'p',
        'admin-empty-copy',
        allEnquiries.length
          ? 'Try clearing your search or switching status filters.'
          : 'Submissions from your Contact Us form will appear here as soon as visitors send a project enquiry.'
      )
    );
    list.replaceChildren(empty);
    return;
  }

  list.replaceChildren(...visible.map((enquiry) => {
    const status = enquiry.status || 'new';
    const card = el('article', `admin-card ${status === 'new' ? 'is-new' : 'is-reviewed'}`);

    const header = el('div', 'admin-card-head');
    const titleWrap = el('div');
    titleWrap.append(
      el('h2', undefined, enquiry.business),
      el('p', 'admin-card-date', formatDate(enquiry.createdAt || enquiry.created))
    );

    const badges = el('div', 'admin-card-badges');
    const statusBadge = el('span', `admin-pill ${status === 'new' ? 'is-accent' : ''}`, status.toUpperCase());
    const notifyClass = enquiry.notification === 'sent' ? 'is-ok' : enquiry.notification === 'failed' ? 'is-warn' : '';
    const notifyLabel = enquiry.notification === 'sent'
      ? 'Email sent'
      : enquiry.notification === 'unconfigured'
        ? 'Email off'
        : 'Email failed';
    badges.append(statusBadge, el('span', `admin-pill ${notifyClass}`, notifyLabel));
    header.append(titleWrap, badges);

    const metaGrid = el('div', 'admin-meta-grid');
    const addMeta = (label, valueNode) => {
      const cell = el('div', 'admin-meta-item');
      cell.append(el('small', undefined, label), valueNode);
      metaGrid.append(cell);
    };
    addMeta('Contact', el('span', undefined, enquiry.name));
    const emailLink = el('a', 'text-link', enquiry.email);
    emailLink.href = 'mailto:' + enquiry.email;
    addMeta('Email', emailLink);
    if (enquiry.phone) {
      const phoneLink = el('a', 'text-link', enquiry.phone);
      phoneLink.href = 'tel:' + enquiry.phone;
      addMeta('Phone', phoneLink);
    }
    const chipsWrap = el('div', 'admin-service-chips');
    String(enquiry.service || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((slug) => {
        chipsWrap.append(el('span', 'admin-service-chip', SERVICE_LABELS[slug] || slug));
      });
    addMeta('Division', chipsWrap);

    const brief = el('div', 'admin-brief');
    brief.append(el('small', undefined, 'Project brief'), el('p', undefined, enquiry.project));

    if (enquiry.notificationError) {
      brief.append(el('p', 'admin-notify-error', `Notification note: ${enquiry.notificationError}`));
    }

    const controls = el('div', 'admin-card-actions');
    const nextStatus = status === 'new' ? 'reviewed' : 'new';
    const toggleBtn = el('button', 'button button-outline', nextStatus === 'reviewed' ? 'Mark reviewed' : 'Mark new');
    toggleBtn.type = 'button';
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

    const replyLink = el('a', 'button button-outline', 'Reply by email');
    replyLink.href = `mailto:${enquiry.email}?subject=${encodeURIComponent('Re: HIKE project enquiry — ' + enquiry.business)}`;

    let confirmDelete = false;
    const deleteBtn = el('button', 'button button-outline admin-delete-btn', 'Delete');
    deleteBtn.type = 'button';
    deleteBtn.addEventListener('click', async () => {
      if (!confirmDelete) {
        confirmDelete = true;
        deleteBtn.textContent = 'Confirm delete';
        window.setTimeout(() => {
          confirmDelete = false;
          deleteBtn.textContent = 'Delete';
        }, 3000);
        return;
      }
      deleteBtn.disabled = true;
      try {
        const res = await fetch('/api/admin/enquiries/' + encodeURIComponent(enquiry.id), {
          method: 'DELETE',
          credentials: 'include'
        });
        if (res.ok) await refresh();
      } finally {
        deleteBtn.disabled = false;
      }
    });

    controls.append(toggleBtn, replyLink, deleteBtn);
    card.append(header, metaGrid, brief, controls);
    return card;
  }));
}

async function refresh() {
  if (refreshBtn) {
    refreshBtn.disabled = true;
    refreshBtn.textContent = 'Refreshing…';
  }
  try {
    const response = await fetch('/api/admin/enquiries', { credentials: 'include' });
    if (response.status === 401) {
      login.hidden = false;
      inbox.hidden = true;
      if (logoutBtn) logoutBtn.hidden = true;
      statusEl.className = 'admin-status-pill';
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
    if (logoutBtn) logoutBtn.hidden = false;
    statusEl.className = `admin-status-pill ${data.emailConfigured ? 'is-ok' : 'is-warn'}`;
    statusEl.textContent = data.emailConfigured
      ? 'Resend notifications active'
      : 'MongoDB connected · Resend key not set';
    allEnquiries = Array.isArray(data.enquiries) ? data.enquiries : [];
    renderList();
  } catch (error) {
    statusEl.className = 'admin-status-pill is-warn';
    statusEl.textContent = error instanceof Error && error.message ? error.message : 'The inbox couldn’t be loaded. Please try again.';
  } finally {
    if (refreshBtn) {
      refreshBtn.disabled = false;
      refreshBtn.textContent = 'Refresh';
    }
  }
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter || 'all';
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderList();
  });
});

if (searchInput) {
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderList();
  });
}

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
    statusEl.className = 'admin-status-pill is-warn';
    statusEl.textContent = error instanceof Error && error.message ? error.message : 'Sign-in failed. Check your password and try again.';
  } finally {
    button.disabled = false;
  }
});

if (refreshBtn) refreshBtn.addEventListener('click', refresh);
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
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
}

refresh();
