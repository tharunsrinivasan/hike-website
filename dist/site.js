const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');
const header = document.querySelector('.header');
const mobileViewport = window.matchMedia('(max-width: 680px)');

function setMenu(open) {
  if (!navigation || !menuToggle) return;
  navigation.hidden = mobileViewport.matches && !open;
  menuToggle.setAttribute('aria-expanded', String(open));
}

if (menuToggle && navigation && header) {
  menuToggle.hidden = false;
  setMenu(false);
  mobileViewport.addEventListener('change', () => setMenu(false));
  menuToggle.addEventListener('click', () => setMenu(navigation.hidden));
  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileViewport.matches && !navigation.hidden) {
      setMenu(false);
      menuToggle.focus();
    }
  });
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.hasAttribute('data-story') || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const id = decodeURIComponent(link.hash.slice(1));
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  event.preventDefault();
  link.closest('dialog[open]')?.close();
  if (link.dataset.service && projectForm) projectForm.elements.service.value = link.dataset.service;
  target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  history.replaceState(null, '', location.pathname + location.search);
});

const initialParams = new URLSearchParams(location.search);
const requestedSection = initialParams.get('section') || (initialParams.get('service') ? 'contact' : '');
if (requestedSection) {
  const targetSection = document.getElementById(requestedSection);
  if (targetSection) {
    requestAnimationFrame(() => {
      targetSection.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      history.replaceState(null, '', location.pathname);
    });
  }
}

const projectForm = document.querySelector('#project-form');
if (projectForm) {
  const { email = '', endpoint = '', whatsapp = '' } = window.HIKE_CONTACT ?? {};
  const formStatus = document.querySelector('#form-status');
  const submit = projectForm.querySelector('button[type="submit"]');
  const formNote = projectForm.querySelector('.enquiry-note');
  const methods = projectForm.querySelector('.contact-methods');
  const emailDetails = projectForm.querySelector('#email-details');
  const emailAction = projectForm.querySelector('#email-action');
  const whatsappAction = projectForm.querySelector('#whatsapp-action');
  const whatsappLink = projectForm.querySelector('#whatsapp-link');
  const preparedEmailLink = projectForm.querySelector('#prepared-email-link');
  const emailInput = projectForm.elements.email;
  const countryCodeInput = projectForm.elements.countryCode;
  const phoneInput = projectForm.elements.phone;
  const nameInput = projectForm.elements.name;
  const businessInput = projectForm.elements.business;
  const requestedService = new URLSearchParams(location.search).get('service');
  const service = projectForm.elements.service;
  const serviceChoices = [...projectForm.querySelectorAll('input[name="service-choice"]')];
  const servicesStep = projectForm.querySelector('#contact-step-services');
  const detailsStep = projectForm.querySelector('#contact-step-details');
  const serviceError = projectForm.querySelector('#service-error');
  const selectedServices = () => serviceChoices.filter((choice) => choice.checked);
  const serviceSummary = () => selectedServices().map((choice) => choice.closest('.service-choice').querySelector('strong').textContent).join(', ');

  if (serviceChoices.some((choice) => choice.value === requestedService)) {
    serviceChoices.find((choice) => choice.value === requestedService).checked = true;
  }
  projectForm.querySelector('#contact-continue').addEventListener('click', () => {
    const selected = selectedServices();
    if (!selected.length) {
      serviceError.textContent = 'Choose at least one division to continue.';
      serviceChoices[0].focus();
      return;
    }
    service.value = selected.map((choice) => choice.value).join(',');
    serviceError.textContent = '';
    servicesStep.hidden = true;
    detailsStep.hidden = false;
    projectForm.elements.name.focus();
  });
  projectForm.querySelector('#contact-back').addEventListener('click', () => {
    detailsStep.hidden = true;
    servicesStep.hidden = false;
    serviceChoices[0].focus();
  });
  serviceChoices.forEach((choice) => choice.addEventListener('change', () => { serviceError.textContent = ''; }));

  submit.disabled = !endpoint;
  whatsappAction.hidden = !/^\d{8,15}$/.test(whatsapp);
  if (email) {
    const address = document.querySelector('.contact-address');
    if (address) {
      address.href = 'mailto:' + email;
      address.textContent = email;
      address.hidden = false;
    }
  }
  formNote.textContent = endpoint
    ? 'Choose WhatsApp to review a prepared message, or send your enquiry to HIKE online.'
    : 'Choose WhatsApp or prepare an email with your answers. Review your message before sending.';

  emailAction.addEventListener('click', () => {
    if (!endpoint) {
      if (!projectForm.reportValidity()) return;
      const serviceName = serviceSummary();
      const answers = [
        'Hi HIKE, I would like to discuss a project.',
        nameInput.value.trim() && 'Name: ' + nameInput.value.trim(),
        businessInput.value.trim() && 'Business: ' + businessInput.value.trim(),
        'Service: ' + serviceName,
        'Project: ' + projectForm.elements.project.value.trim()
      ].filter(Boolean).join('\n');
      const subject = encodeURIComponent('Project enquiry for HIKE');
      preparedEmailLink.href = 'mailto:' + email + '?subject=' + subject + '&body=' + encodeURIComponent(answers);
      preparedEmailLink.hidden = false;
      formStatus.textContent = 'Your email app should open with the message ready. Review it and send it there.';
      preparedEmailLink.click();
      return;
    }
    methods.hidden = true;
    emailDetails.hidden = false;
    nameInput.required = true;
    businessInput.required = true;
    emailInput.required = true;
    phoneInput.required = true;
    emailInput.focus();
    formStatus.textContent = '';
  });
  projectForm.querySelector('#email-back').addEventListener('click', () => {
    emailDetails.hidden = true;
    methods.hidden = false;
    nameInput.required = false;
    businessInput.required = false;
    emailInput.required = false;
    phoneInput.required = false;
    emailAction.focus();
  });
  whatsappAction.addEventListener('click', () => {
    if (!projectForm.reportValidity()) return;
    const serviceName = serviceSummary();
    const answers = [
      'Hi HIKE, I would like to discuss a project.',
      nameInput.value.trim() && 'Name: ' + nameInput.value.trim(),
      businessInput.value.trim() && 'Business: ' + businessInput.value.trim(),
      'Service: ' + serviceName,
      'Project: ' + projectForm.elements.project.value.trim()
    ].filter(Boolean).join('\n');
    const href = 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(answers);
    whatsappLink.href = href;
    whatsappLink.hidden = false;
    window.open(href, '_blank', 'noopener,noreferrer');
    formStatus.textContent = 'Your message is ready in WhatsApp. Review it and tap Send.';
  });

  if (endpoint) {
    const createSubmissionId = () => {
      if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID();
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      return [...bytes].map((b, i) => (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + b.toString(16).padStart(2, '0')).join('');
    };
    let submissionId = createSubmissionId();

    projectForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      const data = Object.fromEntries([...new FormData(projectForm)].map(([key, value]) => [key, value.trim()]));
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(data.email || '')) {
        formStatus.textContent = 'Please enter a valid email address.';
        emailInput.focus();
        return;
      }
      const digits = (data.phone || '').replace(/\D/g, '');
      if (digits.length < 6 || digits.length > 15) {
        formStatus.textContent = 'Please enter a valid phone number.';
        phoneInput.focus();
        return;
      }
      data.phone = `${countryCodeInput ? countryCodeInput.value : ''} ${data.phone}`.trim();
      delete data.countryCode;
      if (!data.name || !data.business || !data.service || !data.project) {
        formStatus.textContent = 'Please complete each field.';
        return;
      }
      submit.disabled = true;
      projectForm.setAttribute('aria-busy', 'true');
      formStatus.textContent = 'Sending your enquiry…';
      const controller = typeof AbortSignal?.timeout === 'function' ? null : new AbortController();
      const timeoutId = controller ? window.setTimeout(() => controller.abort(), 15000) : 0;
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submissionId },
          body: JSON.stringify(data),
          signal: controller ? controller.signal : AbortSignal.timeout(15000)
        });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          const err = new Error(payload.error || 'Delivery failed');
          err.isUserMessage = Boolean(payload.error);
          throw err;
        }
        const receipt = await response.json();
        projectForm.reset();
        service.value = '';
        emailDetails.hidden = true;
        methods.hidden = false;
        detailsStep.hidden = true;
        servicesStep.hidden = false;
        for (const input of [nameInput, businessInput, emailInput, phoneInput]) input.required = false;
        whatsappLink.hidden = true;
        submissionId = createSubmissionId();
        formStatus.textContent = receipt.emailConfigured
          ? 'Thank you. Your enquiry is with HIKE. We’ll reply by email.'
          : 'Thank you. Your enquiry is saved in HIKE’s inbox. Email notifications still need to be configured.';
      } catch (error) {
        formStatus.textContent = error?.isUserMessage
          ? error.message
          : 'We couldn’t send your enquiry. Your details are still here. Please try again.';
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
        projectForm.removeAttribute('aria-busy');
        submit.disabled = false;
      }
    });
  }
}

const serviceList = document.querySelector('.service-list');
const serviceItems = [...document.querySelectorAll('.service-list details[name="division"]')];
if (serviceList && serviceItems.length && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let hoverTimer = 0;
  serviceItems.forEach((detail) => {
    detail.addEventListener('pointerenter', () => {
      window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => {
        if (!detail.open) detail.open = true;
      }, 45);
    });
  });
  serviceList.addEventListener('pointerleave', () => {
    window.clearTimeout(hoverTimer);
    serviceItems.forEach((detail) => { detail.open = false; });
  });
}

const footerCopyText = document.querySelector('.footer-copy p');
if (footerCopyText && location.pathname.replace(/\/(?:index\.html)?$/, '') === '/insights') {
  let clicks = 0;
  let resetTimer = 0;
  footerCopyText.addEventListener('mousedown', (event) => {
    if (event.detail > 1) event.preventDefault();
  });
  footerCopyText.addEventListener('click', async (event) => {
    clicks = event.detail >= 3 ? 3 : clicks + 1;
    window.clearTimeout(resetTimer);
    if (clicks < 3) {
      resetTimer = window.setTimeout(() => { clicks = 0; }, 900);
      return;
    }
    clicks = 0;
    try {
      const endpoint = window.HIKE_CONTACT?.endpoint || '';
      const apiOrigin = endpoint && /^https?:\/\//i.test(endpoint) ? new URL(endpoint).origin : '';
      const response = await fetch(`${apiOrigin}/api/admin/unlock`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: location.pathname })
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data?.url) location.assign(`${apiOrigin}${data.url}`);
    } catch {
      // Ignore if backend is not running.
    }
  });
}
