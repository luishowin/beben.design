/* Hero spiral: start the slow turn only after the last ring has drawn. */
(() => {
    const spiral = document.querySelector('.site-spiral');
    const rings = spiral?.querySelectorAll('path');
    if (!rings?.length) return;
    const last = rings[rings.length - 1];
    const turn = () => spiral.classList.add('is-turning');
    last.addEventListener('animationend', turn, { once: true });
    if (getComputedStyle(last).animationName === 'none') turn();
})();

(() => {
    const form = document.querySelector('.enquiry-form');
    if (!form) return;

    const $ = selector => form.querySelector(selector);
    const steps = [...form.querySelectorAll('.enquiry-step')];
    const nameField = $('#cf-name');
    const contactField = $('#cf-contact');
    const messageField = $('#cf-message');
    const chips = [...form.querySelectorAll('.enquiry-chip input')];
    const detect = $('.enquiry-detect');
    const detectDefault = detect.textContent;
    const summary = $('.enquiry-summary');
    const nav = $('.enquiry-nav');
    const back = $('.enquiry-back');
    const next = $('.enquiry-next');
    const keys = $('.enquiry-keys');
    const bars = [...form.querySelectorAll('.enquiry-progress li')];
    const send = $('[type="submit"]');
    const status = document.getElementById('enquiry-progress');
    const error = document.getElementById('enquiry-error');
    const success = document.getElementById('enquiry-success');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

    /* Hidden context from links such as /contact/?package=studio or
       ?service=business-intelligence. Shown as a removable tag on step 3. */
    const PACKAGES = {
        foundation: 'Foundation package',
        studio: 'Studio package',
        signature: 'Signature package',
        support: 'Ongoing support'
    };
    const SERVICES = { 'business-intelligence': 'Business intelligence' };
    const params = new URLSearchParams(location.search);
    const packageInput = form.elements.package;
    const interestInput = form.elements.interest;
    const subjectInput = form.elements._subject;
    const context = $('.enquiry-context');
    const contextLabel = PACKAGES[params.get('package')] || SERVICES[params.get('service')] || '';
    if (PACKAGES[params.get('package')]) packageInput.value = contextLabel;
    if (SERVICES[params.get('service')]) interestInput.value = contextLabel;
    if (contextLabel) {
        context.querySelector('span').textContent = `Interested in: ${contextLabel}`;
        context.hidden = false;
        context.querySelector('button').addEventListener('click', () => {
            packageInput.value = '';
            interestInput.value = '';
            context.hidden = true;
            messageField.focus();
        });
    }

    const firstName = () => nameField.value.trim().split(/\s+/)[0] || '';
    const contactKind = value => {
        const v = value.trim();
        if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'email';
        const digits = v.replace(/\D/g, '');
        if (/^\+?[\d\s().-]+$/.test(v) && digits.length >= 7 && digits.length <= 15) return 'phone';
        return '';
    };

    /* Live hint under the contact field confirms what it understood. */
    contactField.addEventListener('input', () => {
        const kind = contactKind(contactField.value);
        detect.classList.toggle('is-matched', Boolean(kind));
        detect.textContent = kind === 'email' ? '✓ Got it, we’ll reply by email.'
            : kind === 'phone' ? '✓ Got it, we’ll reply on WhatsApp or by phone.'
            : detectDefault;
    });

    const show = (field, message) => {
        const slot = document.getElementById(`${field.id}-error`);
        field.setAttribute('aria-invalid', 'true');
        slot.textContent = message;
        if (!reduceMotion.matches) {
            form.classList.remove('is-shaking');
            void form.offsetWidth;
            form.classList.add('is-shaking');
        }
        field.focus();
    };
    form.addEventListener('animationend', () => form.classList.remove('is-shaking'));
    form.addEventListener('input', event => {
        const field = event.target;
        if (field.getAttribute('aria-invalid') !== 'true') return;
        field.removeAttribute('aria-invalid');
        const slot = document.getElementById(`${field.id}-error`);
        if (slot) slot.textContent = '';
    });
    form.addEventListener('change', event => {
        if (event.target.matches('.enquiry-chip input')) {
            messageField.removeAttribute('aria-invalid');
            document.getElementById('cf-message-error').textContent = '';
        }
    });

    /* Each check returns [field, message] when something is missing. */
    const checks = {
        name: () => nameField.value.trim() ? null : [nameField, 'Just a first name is fine.'],
        contact: () => !contactField.value.trim() ? [contactField, 'We need a way to get back to you.']
            : contactKind(contactField.value) ? null
            : [contactField, 'That doesn\u2019t look like an email or phone number yet.'],
        message: () => messageField.value.trim() || chips.some(chip => chip.checked) ? null
            : [messageField, 'Pick one above or write a line. Anything helps.']
    };
    const problem = index => checks[steps[index].dataset.step]?.() || null;

    /* Without fetch, leave the plain single-page form with native validation. */
    if (typeof fetch !== 'function') return;
    form.noValidate = true;
    let editing = false;

    let current = 0;
    form.classList.add('is-stepped');
    nav.hidden = false;
    $('.enquiry-progress').hidden = false;
    summary.hidden = false;

    const row = (label, value, step) => {
        const wrap = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        const edit = document.createElement('button');
        dt.textContent = label;
        dd.textContent = value;
        edit.type = 'button';
        edit.className = 'enquiry-edit home-link';
        edit.textContent = 'Edit';
        edit.setAttribute('aria-label', `Edit ${label.toLowerCase()}`);
        edit.addEventListener('click', () => { editing = true; go(step); });
        wrap.append(dt, dd, edit);
        return wrap;
    };

    const fillSummary = () => {
        const picked = chips.filter(chip => chip.checked).map(chip => chip.nextElementSibling.textContent);
        const about = [contextLabel && !context.hidden ? contextLabel : '', ...picked].filter(Boolean).join(' · ');
        const message = messageField.value.trim();
        summary.replaceChildren(
            row('Name', nameField.value.trim(), 0),
            row(contactKind(contactField.value) === 'email' ? 'Email' : 'Phone', contactField.value.trim(), 1),
            row('Project', [about, message].filter(Boolean).join('\n'), 2)
        );
    };

    const render = (direction = 0, focus = true) => {
        const step = steps[current];
        const previous = form.querySelector('.enquiry-step.is-current');
        const container = $('.enquiry-steps');
        const from = container.offsetHeight;

        if (step.dataset.step === 'contact') {
            const name = firstName();
            $('[data-greeting]').textContent = name
                ? `Nice to meet you, ${name}. How can we reach you?`
                : 'How can we reach you?';
        }
        if (step.dataset.step === 'review') fillSummary();

        previous?.classList.remove('is-current');
        step.classList.add('is-current');
        bars.forEach((bar, index) => bar.classList.toggle('is-done', index < current || (index === current && step.dataset.step === 'review')));
        bars.forEach((bar, index) => bar.toggleAttribute('aria-current', index === current));
        const onReview = step.dataset.step === 'review';
        nav.hidden = onReview;
        back.hidden = current === 0;
        if (onReview) editing = false;
        next.innerHTML = editing ? 'Back to review <span aria-hidden="true">→</span>'
            : step.dataset.step === 'message' ? 'Review <span aria-hidden="true">→</span>'
            : 'Continue <span aria-hidden="true">→</span>';
        keys.innerHTML = step.dataset.step === 'message'
            ? 'or press <kbd>Ctrl</kbd> + <kbd>Enter</kbd>'
            : 'or press <kbd>Enter</kbd>';

        if (direction && !reduceMotion.matches) {
            const to = container.offsetHeight;
            const ease = 'cubic-bezier(0.23, 1, 0.32, 1)';
            if (from !== to) {
                container.style.overflow = 'clip';
                container.animate({ height: [`${from}px`, `${to}px`] }, { duration: 380, easing: ease })
                    .finished.finally(() => { container.style.overflow = ''; });
            }
            step.animate({
                opacity: [0, 1],
                transform: [`translateX(${direction * 28}px)`, 'translateX(0)']
            }, { duration: 420, easing: ease });
        }

        if (focus) {
            const target = step.querySelector('input:not([type="checkbox"]), textarea') || send;
            target.focus({ preventScroll: true });
            const top = form.getBoundingClientRect().top;
            const chrome = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chrome-height')) || 88;
            if (top < chrome || top > innerHeight * 0.6) {
                form.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
            }
        }
    };

    const go = index => {
        if (index === current || index < 0 || index >= steps.length) return;
        if (index > current) {
            const issue = problem(current);
            if (issue) return show(...issue);
        }
        const direction = index > current ? 1 : -1;
        current = index;
        render(direction);
    };
    const advance = () => go(editing ? steps.length - 1 : current + 1);

    next.addEventListener('click', advance);
    back.addEventListener('click', () => go(current - 1));

    form.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.isComposing) return;
        const field = event.target;
        if (field === messageField) {
            if (event.ctrlKey || event.metaKey) { event.preventDefault(); advance(); }
            return;
        }
        if (field.matches('input:not([type="checkbox"])') && steps[current].dataset.step !== 'review') {
            event.preventDefault();
            advance();
        }
    });

    render(0, false);

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (send.disabled) return;
        const stuck = steps.findIndex((_, index) => problem(index));
        if (stuck !== -1) {
            if (stuck !== current) { current = stuck; render(-1, false); }
            return show(...problem(stuck));
        }

        const data = new FormData(form);
        const reach = contactField.value.trim();
        const kind = contactKind(reach);
        data.delete('contact');
        data.set(kind === 'email' ? 'email' : 'phone', reach);
        if (!data.get('package')) data.delete('package');
        if (!data.get('interest')) data.delete('interest');
        const name = nameField.value.trim();
        const topic = interestInput.value ? `${interestInput.value.toLowerCase()} enquiry` : 'enquiry';
        data.set('_subject', `New ${topic} from ${name} via bebendesign.com`);
        if (subjectInput) subjectInput.value = data.get('_subject');

        error.hidden = true;
        send.disabled = true;
        send.firstChild.textContent = 'Sending… ';
        status.textContent = 'Sending enquiry…';
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: data
            });
            if (!response.ok) throw new Error('Enquiry could not be sent');
            success.querySelector('[data-success-name]').textContent = firstName() ? `, ${firstName()}` : '';
            success.querySelector('[data-success-channel]').textContent = kind === 'email'
                ? `at ${reach}`
                : `on ${reach}`;
            form.hidden = true;
            document.querySelector('#enquiry-title').parentElement
                .querySelectorAll(':scope > .site-note').forEach(note => { note.hidden = true; });
            success.hidden = false;
            success.focus({ preventScroll: true });
            success.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
        } catch {
            error.hidden = false;
            error.focus();
        } finally {
            status.textContent = '';
            send.disabled = false;
            send.firstChild.textContent = 'Send enquiry ';
        }
    });
})();
