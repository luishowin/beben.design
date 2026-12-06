(() => {
    const filters = document.querySelector('.site-filters');
    const buttons = [...filters.querySelectorAll('[data-work-filter]')];
    const projects = [...document.querySelectorAll('[data-project]')];
    const empty = document.getElementById('work-empty');
    const status = document.getElementById('work-count');

    function select(button) {
        const category = button.dataset.workFilter;
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        let count = 0;
        for (const project of projects) {
            const visible = category === 'all' || project.dataset.project.split(' ').includes(category);
            project.hidden = !visible;
            if (visible) count++;
        }
        empty.hidden = count > 0;
        status.textContent = `${count} ${count === 1 ? 'project' : 'projects'} shown.`;
    }

    buttons.forEach(button => button.addEventListener('click', () => select(button)));
    empty.querySelector('[data-work-reset]').addEventListener('click', () => {
        select(buttons[0]);
        buttons[0].focus();
    });
    filters.hidden = false;
})();
