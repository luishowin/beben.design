(() => {
    const form = document.querySelector('.enquiry-form');
    const packageField = document.getElementById('cf-package');
    if (packageField.value === '') {
        const requested = new URLSearchParams(location.search).get('package');
        if ([...packageField.options].some(option => option.value === requested)) {
            packageField.value = requested;
        }
    }

    form.addEventListener('invalid', event => {
        const field = event.target;
        if (field.validity.valueMissing) field.setCustomValidity('Please complete this field.');
        if (field.type === 'email' && field.validity.typeMismatch) {
            field.setCustomValidity('Please enter a valid email address.');
        }
    }, true);
    form.addEventListener('input', event => event.target.setCustomValidity(''));

    if (typeof fetch !== 'function') return;
    const send = form.querySelector('[type="submit"]');
    const progress = document.getElementById('enquiry-progress');
    const error = document.getElementById('enquiry-error');
    const success = document.getElementById('enquiry-success');

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (send.disabled) return;
        const data = new FormData(form);
        const packageName = packageField.selectedOptions[0].textContent;
        if (packageField.value) data.set('package', packageName);
        error.hidden = true;
        send.disabled = true;
        progress.textContent = 'Sending enquiry…';
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: data
            });
            if (!response.ok) throw new Error('Enquiry could not be sent');
            form.hidden = true;
            success.hidden = false;
            success.focus();
        } catch {
            error.hidden = false;
            error.focus();
        } finally {
            progress.textContent = '';
            send.disabled = false;
        }
    });
})();
