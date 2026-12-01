const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');
const mobileViewport = window.matchMedia('(max-width: 680px)');

function setMenu(open) {
  navigation.hidden = mobileViewport.matches && !open;
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.hidden = false;
setMenu(false);
mobileViewport.addEventListener('change', () => setMenu(false));
menuToggle.addEventListener('click', () => setMenu(navigation.hidden));
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.querySelector('.header').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileViewport.matches && !navigation.hidden) {
    setMenu(false);
    menuToggle.focus();
  }
});

const stories = {
  hike: {
    title: 'HIKE Field Notes',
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
    label: 'Web strategy',
    paragraphs: [
      'Start with the question a new visitor needs answered before they can take the next step. For a service business, that’s often whether you solve the kind of problem they have.',
      'Give them a clear opening statement, a relevant example and a way to go deeper. Ask someone unfamiliar with your business to read the page and tell you what they would do next. Their answer can reveal where the page needs work.'
    ]
  },
  identity: {
    title: 'Designing an identity your team can use',
    label: 'Brand identity',
    paragraphs: [
      'Try your new identity on a few things your team makes every week. A pitch slide, an email header and a social post will show where the typography, color palette and layout rules need more guidance.',
      'Give the team editable templates for those formats and explain which parts they can adapt. A system is easier to adopt when people can see how it behaves in their own work.'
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
      fullStory.href = trigger.getAttribute('href') || 'pages/work-' + trigger.dataset.story + '.html';
      storyDialog.showModal();
      storyDialog.scrollTop = 0;
    });
  });
}

const projectForm = document.querySelector('#project-form');
if (projectForm) {
  const { email = '', endpoint = '' } = window.HIKE_CONTACT ?? {};
  const formStatus = document.querySelector('#form-status');
  const submit = projectForm.querySelector('button[type="submit"]');
  const formNote = projectForm.querySelector('.enquiry-note');
  const requestedService = new URLSearchParams(location.search).get('service');
  const service = projectForm.elements.service;

  submit.disabled = !endpoint;
  if ([...service.options].some((option) => option.value === requestedService)) service.value = requestedService;
  if (email) {
    const address = document.querySelector('.contact-address');
    address.href = 'mailto:' + email;
    address.textContent = email;
    address.hidden = false;
  }
  submit.textContent = 'Send enquiry';
  formNote.textContent = endpoint
    ? 'We’ll review your enquiry and get back to you by email.'
    : 'Online enquiry submission will be available once the backend is connected.';
  if (endpoint) {
    let submissionId = crypto.randomUUID();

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
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submissionId },
          body: JSON.stringify(data),
          signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) throw new Error('Delivery failed');
        projectForm.reset();
        submissionId = crypto.randomUUID();
        formStatus.textContent = 'Thank you. We’ve received your enquiry and will get back to you by email.';
      } catch {
        formStatus.textContent = 'We couldn’t receive your enquiry. Your details are still here. Please try again.';
      } finally {
        projectForm.removeAttribute('aria-busy');
        submit.disabled = false;
      }
    });
  }
}
