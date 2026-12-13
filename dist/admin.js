const login = document.querySelector('#login');
const inbox = document.querySelector('#inbox');
const status = document.querySelector('#admin-status');
const list = document.querySelector('#enquiries');
const serviceLabels = {
  'branding-strategy': 'Branding & Strategy',
  'creative-design': 'Creative & Design',
  'digital-web': 'Digital & Web',
  'marketing-growth': 'Marketing & Growth',
  'social-content': 'Social Media & Content',
  'advertising-experiences': 'Advertising & Brand Experiences'
};

async function refresh() {
  try {
    const response = await fetch('/api/admin/enquiries');
    if (response.status === 401) {
      login.hidden = false;
      inbox.hidden = true;
      list.replaceChildren();
      return;
    }
    if (!response.ok) throw new Error();
    const data = await response.json();
    login.hidden = true;
    inbox.hidden = false;
    status.textContent = data.emailConfigured
      ? 'Email notifications are enabled.'
      : 'Enquiries are saved here. Configure SMTP to enable company email notifications.';
    list.replaceChildren(...data.enquiries.map((enquiry) => {
      const item = document.createElement('article');
      item.className = 'detail-block';
      const title = document.createElement('h2');
      title.textContent = enquiry.business;
      const body = document.createElement('div');
      const services = enquiry.service.split(',').map((service) => serviceLabels[service] || service).join(', ');
      for (const text of [enquiry.created + ' UTC', enquiry.name, enquiry.email, enquiry.phone, enquiry.business, services,
        enquiry.project, 'Company email: ' + (enquiry.notification === 'sent' ? 'Sent' : 'Pending')]) {
        const p = document.createElement('p');
        p.textContent = text;
        body.append(p);
      }
      item.append(title, body);
      return item;
    }));
    if (!data.enquiries.length) list.textContent = 'No enquiries yet.';
  } catch {
    status.textContent = 'The inbox couldn’t be loaded. Please try again.';
  }
}
login.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = login.querySelector('button');
  button.disabled = true;
  try {
    const response = await fetch('/api/admin/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: login.elements.password.value }) });
    if (!response.ok) throw new Error();
    login.reset();
    await refresh();
  } catch {
    status.textContent = 'Sign-in failed. Check your password and try again.';
  } finally {
    button.disabled = false;
  }
});
document.querySelector('#refresh').addEventListener('click', refresh);
document.querySelector('#logout').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/admin/logout', { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: '{}' });
    if (!response.ok) throw new Error();
    status.textContent = '';
    await refresh();
  } catch {
    status.textContent = 'Sign-out failed. Please try again.';
  }
});
refresh();
