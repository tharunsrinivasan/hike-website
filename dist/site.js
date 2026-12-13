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

const stories = {
  hike: {
    title: 'HIKE Field Notes',
    url: '/work-hike/',
    label: 'Studio identity · In-house',
    image: 'assets/ridgeline-1024.webp',
    alt: 'A rugged alpine summit in black and white',
    paragraphs: [
      'We built HIKE’s studio identity around high-contrast alpine photography, plainspoken typography and orange accents.',
      'The composition pairs broad fields of quiet space with a few bold elements. It gives the work room to take over as visitors move through the site.'
    ]
  },
  homepage: {
    title: 'What should your homepage do first?',
    url: '/insight-homepage/',
    label: 'Web strategy',
    paragraphs: [
      'Start with the question a new visitor needs answered before they can take the next step. For a service business, that’s often whether you solve the kind of problem they have.',
      'Give them a clear opening statement, a relevant example and a way to go deeper. Ask someone unfamiliar with your business to read the page and tell you what they would do next. Their answer can reveal where the page needs work.'
    ]
  },
  identity: {
    title: 'Designing an identity your team can use',
    url: '/insight-identity/',
    label: 'Brand identity',
    paragraphs: [
      'Try your new identity on a few things your team makes every week. A pitch slide, an email header and a social post will show where the typography, color palette and layout rules need more guidance.',
      'Give the team editable templates for those formats and explain which parts they can adapt. A system is easier to adopt when people can see how it behaves in their own work.'
    ]
  },
  launch: {
    title: 'Give your launch one clear message',
    url: '/insight-launch/',
    label: 'Marketing & growth',
    paragraphs: [
      'A launch gets easier to plan when the team agrees on what people should remember. Write down who it is for and what they should be able to do next.',
      'Carry the same central idea across your website, social channels and campaign. Adapt the examples and call to action to each place, then review the journey from the first post to the landing page.'
    ]
  }
};

const storyDialog = document.querySelector('#story');
if (storyDialog && typeof storyDialog.showModal === 'function') {
  const storyImage = document.querySelector('#story-image');
  const storyBody = document.querySelector('#story-body');
  const fullStory = document.querySelector('#story-full');
  document.querySelectorAll('[data-story]').forEach((trigger) => {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const story = stories[trigger.dataset.story];
      if (!story) return;
      document.querySelector('#story-label').textContent = story.label;
      document.querySelector('#story-title').textContent = story.title;
      storyImage.hidden = !story.image;
      if (story.image) {
        storyImage.src = story.image;
        storyImage.alt = story.alt;
      }
      storyBody.replaceChildren(...story.paragraphs.map((text) => {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        return paragraph;
      }));
      fullStory.href = story.url;
      storyDialog.showModal();
      storyDialog.scrollTop = 0;
    });
  });
}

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
      if (Object.values(data).some((value) => !value)) {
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
        if (!response.ok) throw new Error('Delivery failed');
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
      } catch {
        formStatus.textContent = 'We couldn’t send your enquiry. Your details are still here. Please try again.';
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
        projectForm.removeAttribute('aria-busy');
        submit.disabled = false;
      }
    });
  }
}
