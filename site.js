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
  if (countryCodeInput) {
    const countries = [
      ['IN', '🇮🇳', '+91', 'India'], ['AF', '🇦🇫', '+93', 'Afghanistan'], ['AL', '🇦🇱', '+355', 'Albania'],
      ['DZ', '🇩🇿', '+213', 'Algeria'], ['AD', '🇦🇩', '+376', 'Andorra'], ['AO', '🇦🇴', '+244', 'Angola'],
      ['AG', '🇦🇬', '+1-268', 'Antigua & Barbuda'], ['AR', '🇦🇷', '+54', 'Argentina'], ['AM', '🇦🇲', '+374', 'Armenia'],
      ['AU', '🇦🇺', '+61', 'Australia'], ['AT', '🇦🇹', '+43', 'Austria'], ['AZ', '🇦🇿', '+994', 'Azerbaijan'],
      ['BS', '🇧🇸', '+1-242', 'Bahamas'], ['BH', '🇧🇭', '+973', 'Bahrain'], ['BD', '🇧🇩', '+880', 'Bangladesh'],
      ['BB', '🇧🇧', '+1-246', 'Barbados'], ['BY', '🇧🇾', '+375', 'Belarus'], ['BE', '🇧🇪', '+32', 'Belgium'],
      ['BZ', '🇧🇿', '+501', 'Belize'], ['BJ', '🇧🇯', '+229', 'Benin'], ['BT', '🇧🇹', '+975', 'Bhutan'],
      ['BO', '🇧🇴', '+591', 'Bolivia'], ['BA', '🇧🇦', '+387', 'Bosnia & Herzegovina'], ['BW', '🇧🇼', '+267', 'Botswana'],
      ['BR', '🇧🇷', '+55', 'Brazil'], ['BN', '🇧🇳', '+673', 'Brunei'], ['BG', '🇧🇬', '+359', 'Bulgaria'],
      ['BF', '🇧🇫', '+226', 'Burkina Faso'], ['BI', '🇧🇮', '+257', 'Burundi'], ['KH', '🇰🇭', '+855', 'Cambodia'],
      ['CM', '🇨🇲', '+237', 'Cameroon'], ['CA', '🇨🇦', '+1', 'Canada'], ['CV', '🇨🇻', '+238', 'Cape Verde'],
      ['CF', '🇨🇫', '+236', 'Central African Republic'], ['TD', '🇹🇩', '+235', 'Chad'], ['CL', '🇨🇱', '+56', 'Chile'],
      ['CN', '🇨🇳', '+86', 'China'], ['CO', '🇨🇴', '+57', 'Colombia'], ['KM', '🇰🇲', '+269', 'Comoros'],
      ['CG', '🇨🇬', '+242', 'Congo'], ['CR', '🇨🇷', '+506', 'Costa Rica'], ['HR', '🇭🇷', '+385', 'Croatia'],
      ['CU', '🇨🇺', '+53', 'Cuba'], ['CY', '🇨🇾', '+357', 'Cyprus'], ['CZ', '🇨🇿', '+420', 'Czechia'],
      ['DK', '🇩🇰', '+45', 'Denmark'], ['DJ', '🇩🇯', '+253', 'Djibouti'], ['DM', '🇩🇲', '+1-767', 'Dominica'],
      ['DO', '🇩🇴', '+1-809', 'Dominican Republic'], ['EC', '🇪🇨', '+593', 'Ecuador'], ['EG', '🇪🇬', '+20', 'Egypt'],
      ['SV', '🇸🇻', '+503', 'El Salvador'], ['GQ', '🇬🇶', '+240', 'Equatorial Guinea'], ['ER', '🇪🇷', '+291', 'Eritrea'],
      ['EE', '🇪🇪', '+372', 'Estonia'], ['SZ', '🇸🇿', '+268', 'Eswatini'], ['ET', '🇪🇹', '+251', 'Ethiopia'],
      ['FJ', '🇫🇯', '+679', 'Fiji'], ['FI', '🇫🇮', '+358', 'Finland'], ['FR', '🇫🇷', '+33', 'France'],
      ['GA', '🇬🇦', '+241', 'Gabon'], ['GM', '🇬🇲', '+220', 'Gambia'], ['GE', '🇬🇪', '+995', 'Georgia'],
      ['DE', '🇩🇪', '+49', 'Germany'], ['GH', '🇬🇭', '+233', 'Ghana'], ['GR', '🇬🇷', '+30', 'Greece'],
      ['GD', '🇬🇩', '+1-473', 'Grenada'], ['GT', '🇬🇹', '+502', 'Guatemala'], ['GN', '🇬🇳', '+224', 'Guinea'],
      ['GW', '🇬🇼', '+245', 'Guinea-Bissau'], ['GY', '🇬🇾', '+592', 'Guyana'], ['HT', '🇭🇹', '+509', 'Haiti'],
      ['HN', '🇭🇳', '+504', 'Honduras'], ['HK', '🇭🇰', '+852', 'Hong Kong'], ['HU', '🇭🇺', '+36', 'Hungary'],
      ['IS', '🇮🇸', '+354', 'Iceland'], ['ID', '🇮🇩', '+62', 'Indonesia'], ['IR', '🇮🇷', '+98', 'Iran'],
      ['IQ', '🇮🇶', '+964', 'Iraq'], ['IE', '🇮🇪', '+353', 'Ireland'], ['IL', '🇮🇱', '+972', 'Israel'],
      ['IT', '🇮🇹', '+39', 'Italy'], ['JM', '🇯🇲', '+1-876', 'Jamaica'], ['JP', '🇯🇵', '+81', 'Japan'],
      ['JO', '🇯🇴', '+962', 'Jordan'], ['KZ', '🇰🇿', '+7', 'Kazakhstan'], ['KE', '🇰🇪', '+254', 'Kenya'],
      ['KI', '🇰🇮', '+686', 'Kiribati'], ['KW', '🇰🇼', '+965', 'Kuwait'], ['KG', '🇰🇬', '+996', 'Kyrgyzstan'],
      ['LA', '🇱🇦', '+856', 'Laos'], ['LV', '🇱🇻', '+371', 'Latvia'], ['LB', '🇱🇧', '+961', 'Lebanon'],
      ['LS', '🇱🇸', '+266', 'Lesotho'], ['LR', '🇱🇷', '+231', 'Liberia'], ['LY', '🇱🇾', '+218', 'Libya'],
      ['LI', '🇱🇮', '+423', 'Liechtenstein'], ['LT', '🇱🇹', '+370', 'Lithuania'], ['LU', '🇱🇺', '+352', 'Luxembourg'],
      ['MO', '🇲🇴', '+853', 'Macau'], ['MG', '🇲🇬', '+261', 'Madagascar'], ['MW', '🇲🇼', '+265', 'Malawi'],
      ['MY', '🇲🇾', '+60', 'Malaysia'], ['MV', '🇲🇻', '+960', 'Maldives'], ['ML', '🇲🇱', '+223', 'Mali'],
      ['MT', '🇲🇹', '+356', 'Malta'], ['MH', '🇲🇭', '+692', 'Marshall Islands'], ['MR', '🇲🇷', '+222', 'Mauritania'],
      ['MU', '🇲🇺', '+230', 'Mauritius'], ['MX', '🇲🇽', '+52', 'Mexico'], ['FM', '🇫🇲', '+691', 'Micronesia'],
      ['MD', '🇲🇩', '+373', 'Moldova'], ['MC', '🇲🇨', '+377', 'Monaco'], ['MN', '🇲🇳', '+976', 'Mongolia'],
      ['ME', '🇲🇪', '+382', 'Montenegro'], ['MA', '🇲🇦', '+212', 'Morocco'], ['MZ', '🇲🇿', '+258', 'Mozambique'],
      ['MM', '🇲🇲', '+95', 'Myanmar'], ['NA', '🇳🇦', '+264', 'Namibia'], ['NR', '🇳🇷', '+674', 'Nauru'],
      ['NP', '🇳🇵', '+977', 'Nepal'], ['NL', '🇳🇱', '+31', 'Netherlands'], ['NZ', '🇳🇿', '+64', 'New Zealand'],
      ['NI', '🇳🇮', '+505', 'Nicaragua'], ['NE', '🇳🇪', '+227', 'Niger'], ['NG', '🇳🇬', '+234', 'Nigeria'],
      ['MK', '🇲🇰', '+389', 'North Macedonia'], ['NO', '🇳🇴', '+47', 'Norway'], ['OM', '🇴🇲', '+968', 'Oman'],
      ['PK', '🇵🇰', '+92', 'Pakistan'], ['PW', '🇵🇼', '+680', 'Palau'], ['PS', '🇵🇸', '+970', 'Palestine'],
      ['PA', '🇵🇦', '+507', 'Panama'], ['PG', '🇵🇬', '+675', 'Papua New Guinea'], ['PY', '🇵🇾', '+595', 'Paraguay'],
      ['PE', '🇵🇪', '+51', 'Peru'], ['PH', '🇵🇭', '+63', 'Philippines'], ['PL', '🇵🇱', '+48', 'Poland'],
      ['PT', '🇵🇹', '+351', 'Portugal'], ['QA', '🇶🇦', '+974', 'Qatar'], ['RO', '🇷🇴', '+40', 'Romania'],
      ['RU', '🇷🇺', '+7', 'Russia'], ['RW', '🇷🇼', '+250', 'Rwanda'], ['KN', '🇰🇳', '+1-869', 'Saint Kitts & Nevis'],
      ['LC', '🇱🇨', '+1-758', 'Saint Lucia'], ['VC', '🇻🇨', '+1-784', 'Saint Vincent'], ['WS', '🇼🇸', '+685', 'Samoa'],
      ['SM', '🇸🇲', '+378', 'San Marino'], ['ST', '🇸🇹', '+239', 'São Tomé & Príncipe'], ['SA', '🇸🇦', '+966', 'Saudi Arabia'],
      ['SN', '🇸🇳', '+221', 'Senegal'], ['RS', '🇷🇸', '+381', 'Serbia'], ['SC', '🇸🇨', '+248', 'Seychelles'],
      ['SL', '🇸🇱', '+232', 'Sierra Leone'], ['SG', '🇸🇬', '+65', 'Singapore'], ['SK', '🇸🇰', '+421', 'Slovakia'],
      ['SI', '🇸🇮', '+386', 'Slovenia'], ['SB', '🇸🇧', '+677', 'Solomon Islands'], ['SO', '🇸🇴', '+252', 'Somalia'],
      ['ZA', '🇿🇦', '+27', 'South Africa'], ['KR', '🇰🇷', '+82', 'South Korea'], ['SS', '🇸🇸', '+211', 'South Sudan'],
      ['ES', '🇪🇸', '+34', 'Spain'], ['LK', '🇱🇰', '+94', 'Sri Lanka'], ['SD', '🇸🇩', '+249', 'Sudan'],
      ['SR', '🇸🇷', '+597', 'Suriname'], ['SE', '🇸🇪', '+46', 'Sweden'], ['CH', '🇨🇭', '+41', 'Switzerland'],
      ['SY', '🇸🇾', '+963', 'Syria'], ['TW', '🇹🇼', '+886', 'Taiwan'], ['TJ', '🇹🇯', '+992', 'Tajikistan'],
      ['TZ', '🇹🇿', '+255', 'Tanzania'], ['TH', '🇹🇭', '+66', 'Thailand'], ['TL', '🇹🇱', '+670', 'Timor-Leste'],
      ['TG', '🇹🇬', '+228', 'Togo'], ['TO', '🇹🇴', '+676', 'Tonga'], ['TT', '🇹🇹', '+1-868', 'Trinidad & Tobago'],
      ['TN', '🇹🇳', '+216', 'Tunisia'], ['TR', '🇹🇷', '+90', 'Turkey'], ['TM', '🇹🇲', '+993', 'Turkmenistan'],
      ['TV', '🇹🇻', '+688', 'Tuvalu'], ['UG', '🇺🇬', '+256', 'Uganda'], ['UA', '🇺🇦', '+380', 'Ukraine'],
      ['AE', '🇦🇪', '+971', 'UAE'], ['GB', '🇬🇧', '+44', 'United Kingdom'], ['US', '🇺🇸', '+1', 'United States'],
      ['UY', '🇺🇾', '+598', 'Uruguay'], ['UZ', '🇺🇿', '+998', 'Uzbekistan'], ['VU', '🇻🇺', '+678', 'Vanuatu'],
      ['VE', '🇻🇪', '+58', 'Venezuela'], ['VN', '🇻🇳', '+84', 'Vietnam'], ['YE', '🇾🇪', '+967', 'Yemen'],
      ['ZM', '🇿🇲', '+260', 'Zambia'], ['ZW', '🇿🇼', '+263', 'Zimbabwe']
    ];
    countryCodeInput.replaceChildren(...countries.map(([iso, flag, dial, name]) => {
      const opt = document.createElement('option');
      opt.value = dial;
      opt.textContent = `${flag} ${dial} ${name}`;
      if (iso === 'IN') opt.selected = true;
      return opt;
    }));
  }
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
