/**
 * Browser tests for the dropdown plugin (spec dropdown): the markup it makes
 * and its options, the settings panel and what it does to the markup, the
 * split button and the directions, the menu of items and the menu of free
 * content, what is read from saved markup, and what getHtml gives.
 *
 * Each check names the acceptance criteria it covers. Where a dropdown can
 * be dropped, moved, undone and loaded beside the navbar and sidenav is
 * test/dropdownplace.js; copy and paste is test/clipboard.js.
 *
 * Runs against the built files in `dist`, so run `npm run build` first if you
 * changed anything under `src`.
 */

var FIXTURE = '/test/fixtures/grid.html?init=manual';

var HELPERS = `
    window.warnings = [];
    const warn = console.warn;
    console.warn = function() { window.warnings.push(Array.prototype.join.call(arguments, ' ')); warn.apply(console, arguments); };

    window.all = function(selector, root) { return Array.from((root || document).querySelectorAll(selector)); };
    window.one = function(selector, root) { return (root || document).querySelector(selector); };
    window.ge = function() { return window.fixture.editor(); };
    window.grid = function() { return one('#myGrid'); };
    window.column = function() { return one('#myGrid .column'); };
    window.parse = function(html) { const holder = document.createElement('div'); holder.innerHTML = html; return holder; };
    window.exported = function() { return parse(ge().getHtml()); };
    /** The markup as getHtml gives it, read on a copy: the canvas, and a panel open on it, stay as they are. */
    window.snap = function() { return parse(ge().getHtml({ keepEditing: true })); };
    window.wait = function(ms) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); };
    window.kids = function(node, selector) {
        return Array.from(node.children).filter(function(child) { return !selector || child.matches(selector); });
    };
    window.dd = function(root) { return one('[data-ge-container="dropdown"]', root); };
    window.WRAPS = '.dropdown, .dropup, .dropend, .dropstart, .btn-group';
    /** What holds the buttons and the menu, whichever the editor's drawer is. */
    window.wrapper = function(root) { return kids(dd(root), window.WRAPS)[0]; };
    window.menu = function(root) { return one('.dropdown-menu', dd(root)); };
    window.toggle = function(root) { return one('.dropdown-toggle', dd(root)); };
    window.names = function(node) {
        return node.className.split(' ').filter(function(name) { return name && !/^ge-/.test(name); });
    };

    /** A fresh editor on one column; a dropdown in it unless create is false. */
    window.start = function(settings, create) {
        if (ge()) { window.fixture.teardown(); }
        window.warnings = [];
        window.sec = null;
        grid().innerHTML = '<div class="row"><div class="column col-12"></div></div>';
        window.fixture.init(Object.assign({
            plugins: window.fixture.plugins(['dropdown']),
            confirm_delete: false,
        }, settings || {}));
        if (create !== false) {
            return ge().createContainer('dropdown', Object.assign({ appendTo: column() }, create || {}));
        }
        return null;
    };
    /** An editor on markup of its own. */
    window.load = function(html, settings) {
        if (ge()) { window.fixture.teardown(); }
        window.warnings = [];
        window.sec = null;
        grid().innerHTML = html;
        window.fixture.init(Object.assign({ plugins: window.fixture.plugins(['dropdown']), confirm_delete: false }, settings || {}));
    };

    /** The section of a node's settings panel, opened by its gear. */
    window.gear = function(node, plugin) {
        one(':scope > .ge-tools-drawer .ge-settings', node).click();
        return all('.ge-settings-body [data-ge-plugin="' + plugin + '"]').pop();
    };
    window.option = function(section, name) {
        return one('[data-ge-nav-option="' + name + '"] select, [data-ge-nav-option="' + name + '"] input', section);
    };
    window.change = function(input, value) {
        if (input.type === 'checkbox') { input.checked = value; } else { input.value = value; }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    /** Set one field of the dropdown's own section, opening it the first time. */
    window.set = function(name, value) {
        if (!window.sec || !window.sec.isConnected) { window.sec = gear(dd(), 'dropdown'); }
        change(option(window.sec, name), value);
    };
    window.field = function(name) {
        if (!window.sec || !window.sec.isConnected) { window.sec = gear(dd(), 'dropdown'); }
        return option(window.sec, name);
    };
    window.rename = function(label, text) {
        label.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        label.textContent = text;
        label.dispatchEvent(new FocusEvent('blur'));
    };
    window.pickFrom = function(tool, index) {
        tool.click();
        all('.ge-nav-picker a')[index].click();
    };
    /**
     * Do what asks the editor's confirmation, answer it once Bootstrap has it
     * on show - it ignores a hide before - and say what was asked, or null if
     * nothing was.
     */
    window.ask = async function(trigger, ok) {
        const shown = new Promise(function(resolve) { document.addEventListener('shown.bs.modal', resolve, { once: true }); });
        trigger();
        const came = await Promise.race([shown.then(function() { return true; }), wait(2000).then(function() { return false; })]);
        if (!came) { return null; }
        const message = one('.ge-confirm-message').textContent;
        const hidden = new Promise(function(resolve) { document.addEventListener('hidden.bs.modal', resolve, { once: true }); });
        one(ok ? '.ge-confirm .ge-confirm-ok' : '.ge-confirm .ge-confirm-cancel').click();
        await hidden;
        await wait(20);
        return message;
    };
    /** Every editing mark in a piece of markup: what getHtml must never give. */
    window.furniture = function(root) {
        const found = [];
        all('*', root).forEach(function(node) {
            Array.from(node.classList).forEach(function(name) { if (/^ge-/.test(name)) { found.push('class ' + name); } });
            Array.from(node.attributes).forEach(function(attribute) {
                if (/^data-ge-/.test(attribute.name) && attribute.name !== 'data-ge-container') { found.push(attribute.name); }
            });
        });
        return found;
    };
    return true;
`;

async function start(t) {
    var page = await t.page(FIXTURE, 'window.fixture');
    await page.eval(HELPERS);
    return page;
}

async function creationTests(t, page) {
    var toolbar = await page.eval(`
        start({}, false);
        const button = one('.ge-addContainerGroup a[data-ge-container-type="dropdown"]');
        const label = button && button.textContent.trim();
        if (button) { button.click(); }
        return { label: label, made: all('#myGrid [data-ge-container="dropdown"]').length };
    `);
    t.check('AC-01 the toolbar offers a Dropdown button, and it adds one', /Dropdown/.test(toolbar.label || '') && toolbar.made === 1, toolbar);

    var made = await page.eval(`
        start();
        const root = snap();
        const box = dd(root);
        const wrap = wrapper(root);
        const button = kids(wrap, 'button')[0];
        const list = kids(wrap, 'ul')[0];
        return {
            direct: kids(box).length, wrap: names(wrap).join(' '), button: names(button).join(' '),
            type: button.getAttribute('type'), toggle: button.getAttribute('data-bs-toggle'), expanded: button.getAttribute('aria-expanded'),
            text: button.textContent, list: names(list).join(' '),
            items: all(':scope > li > a.dropdown-item', list).map(function(a) { return a.getAttribute('href') + '|' + a.textContent; }).join(),
            children: kids(wrap).length,
        };
    `);
    t.check('AC-06 the default dropdown is Bootstrap\'s: a secondary button that toggles a menu of two actions, under no size, opening down',
        made.direct === 1 && made.wrap === 'dropdown' && made.button === 'btn dropdown-toggle btn-secondary' && made.type === 'button' &&
        made.toggle === 'dropdown' && made.expanded === 'false' && made.text === 'Dropdown' && made.list === 'dropdown-menu' &&
        made.items === '#|Action,#|Action' && made.children === 2, made);

    var content = await page.eval(`
        start({}, { menu: 'content' });
        const root = snap();
        const menu_ = menu(root);
        return {
            tag: menu_.tagName, classes: names(menu_).join(' '), rows: all(':scope > .row', menu_).length,
            columns: all(':scope > .row > .column, :scope > .row > [class*="col-"]', menu_).length,
            lists: all('ul, li', dd(root)).length,
        };
    `);
    t.check('AC-07 a menu of free content is a div.dropdown-menu.p-3 with one empty row, and no list or item',
        content.tag === 'DIV' && content.classes === 'dropdown-menu p-3' && content.rows === 1 && content.columns === 1 && content.lists === 0, content);

    var invalidDirection = await page.eval(`
        start({}, { direction: 'diagonal' });
        return { wrap: names(wrapper(snap())).join(' '), warnings: warnings.filter(function(w) { return /direction/.test(w); }) };
    `);
    t.check('AC-25 a direction the dropdown does not take warns with the message of the plugin, and it opens down',
        invalidDirection.wrap === 'dropdown' && invalidDirection.warnings.length === 1 &&
        /dropdown: "diagonal" is not a direction, which takes \["down","up","end","start"\]: "down" is used/.test(invalidDirection.warnings[0]), invalidDirection);

    var invalidStyle = await page.eval(`
        start({}, { style: 'azul' });
        return { button: names(toggle(snap())).join(' '), warnings: warnings.filter(function(w) { return /style/.test(w); }) };
    `);
    t.check('AC-55 a style the dropdown does not take warns, naming it, and the button is secondary',
        /btn-secondary/.test(invalidStyle.button) && invalidStyle.warnings.length === 1 && /"azul" is not a style/.test(invalidStyle.warnings[0]), invalidStyle);

    var priority = await page.eval(`
        start({ dropdown: { style: 'primary', size: 'lg' } }, { size: 'sm' });
        return names(toggle(snap())).join(' ');
    `);
    t.check('AC-26 the option wins over the setting, and what the option leaves out comes from the setting',
        /btn-primary/.test(priority) && /btn-sm/.test(priority) && !/btn-lg/.test(priority), priority);

    var canvas = await page.eval(`
        start();
        const button = toggle();
        const list = menu();
        const style = getComputedStyle(list);
        return {
            display: style.display, position: style.position,
            below: list.getBoundingClientRect().top >= button.getBoundingClientRect().bottom - 1,
            open: list.classList.contains('show'),
        };
    `);
    t.check('AC-04 on the canvas the menu is open, static and below the button, with no help from Bootstrap\'s javascript',
        canvas.display === 'block' && canvas.position === 'static' && canvas.below && !canvas.open, canvas);

    var clean = await page.eval(`
        const plain = (start(), snap());
        const split = (start({}, { menu: 'content', split: true, direction: 'start', menu_end: true }), snap());
        return {
            plain: furniture(plain), split: furniture(split),
            drawers: all('.ge-tools-drawer', plain).length + all('.ge-tools-drawer', split).length,
            toggles: all('[data-ge-bs-toggle]', plain).length + all('[data-ge-bs-toggle]', split).length,
            bs: toggle(plain).getAttribute('data-bs-toggle'), marker: dd(plain).getAttribute('data-ge-container'),
            html: ge().getHtml().indexOf('ge-nav') === -1,
        };
    `);
    t.check('AC-05 getHtml gives no editing marks, drawers or apart toggles, and keeps the container\'s own attribute and the button\'s toggle, whichever the dropdown',
        clean.plain.length === 0 && clean.split.length === 0 && clean.drawers === 0 && clean.toggles === 0 &&
        clean.bs === 'dropdown' && clean.marker === 'dropdown' && clean.html, clean);

    var errors = page.errors();
    t.check('the creation tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function optionTests(t, page) {
    var directions = await page.eval(`
        const out = {};
        start();
        set('direction', 'up');
        out.up = names(wrapper(snap())).join(' ');
        set('direction', 'down');
        out.down = names(wrapper(snap())).join(' ');
        set('direction', 'end');
        out.end = names(wrapper(snap())).join(' ');
        set('direction', 'start');
        out.start = names(wrapper(snap())).join(' ');
        return out;
    `);
    t.check('AC-08 choosing Up makes the wrapper dropup and no longer dropdown', directions.up === 'dropup', directions);
    t.check('AC-48 choosing Down from Up makes it dropdown and no longer dropup', directions.down === 'dropdown', directions);
    t.check('AC-46 choosing Right makes it dropend and no longer dropdown', directions.end === 'dropend', directions);
    t.check('AC-47 choosing Left makes it dropstart and no longer dropdown', directions.start === 'dropstart', directions);

    var end = await page.eval(`
        start();
        set('menu_end', true);
        const on = names(menu(snap())).join(' ');
        set('menu_end', false);
        const list = menu(snap());
        return { on: on, off: list.getAttribute('class') };
    `);
    t.check('AC-09 checking Menu on the right gives the menu dropdown-menu-end, and unchecking takes it off leaving just dropdown-menu',
        end.on === 'dropdown-menu dropdown-menu-end' && end.off === 'dropdown-menu', end);

    var style = await page.eval(`
        start();
        set('style', 'success');
        const solid = names(toggle(snap())).join(' ');
        set('outline', true);
        return { solid: solid, outlined: names(toggle(snap())).join(' ') };
    `);
    t.check('AC-10 choosing Success makes the button btn-success and no longer btn-secondary',
        /btn-success/.test(style.solid) && !/btn-secondary/.test(style.solid), style);
    t.check('AC-11 checking Outline makes the button btn-outline-success and not btn-success',
        /btn-outline-success/.test(style.outlined) && style.outlined.split(' ').indexOf('btn-success') === -1, style);

    var link = await page.eval(`
        start({}, { style: 'primary', outline: true });
        set('style', 'link');
        const during = { disabled: field('outline').disabled, classes: names(toggle(snap())).join(' ') };
        set('style', 'danger');
        const enabled = !field('outline').disabled;
        set('outline', true);
        return { during: during, enabled: enabled, outlined: names(toggle(snap())).join(' ') };
    `);
    t.check('AC-12 with the Link style Outline is off and the button is btn-link; any other style turns it on again, and it outlines',
        link.during.disabled && /btn-link/.test(link.during.classes) && !/outline/.test(link.during.classes) && link.enabled &&
        /btn-outline-danger/.test(link.outlined), link);

    var sizes = await page.eval(`
        const out = {};
        start();
        set('size', 'sm');
        out.small = names(toggle(snap())).join(' ');
        set('size', 'lg');
        out.large = names(toggle(snap())).join(' ');
        set('size', 'normal');
        out.normal = toggle(snap()).getAttribute('class');
        return out;
    `);
    t.check('AC-13 choosing Small gives the button btn-sm', /btn-sm/.test(sizes.small) && !/btn-lg/.test(sizes.small), sizes);
    t.check('AC-49 choosing Large from Small gives btn-lg and takes btn-sm off', /btn-lg/.test(sizes.large) && !/btn-sm/.test(sizes.large), sizes);
    t.check('AC-50 choosing Normal from Large leaves neither size, and no empty class attribute',
        !/btn-(sm|lg)/.test(sizes.normal) && sizes.normal.length > 0 && sizes.normal.indexOf('btn') === 0, sizes);

    var sized = await page.eval(`
        start({}, { style: 'danger', size: 'sm' });
        const classes = names(toggle(snap())).join(' ');
        return classes;
    `);
    t.check('the options style and size, written together, are both on the button', /btn-danger/.test(sized) && /btn-sm/.test(sized), sized);

    var errors = page.errors();
    t.check('the option tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function splitTests(t, page) {
    var split = await page.eval(`
        start({}, { style: 'primary', size: 'sm' });
        set('split', true);
        const root = snap();
        const wrap = wrapper(root);
        const main = kids(wrap, 'a')[0];
        const caret = kids(wrap, 'button')[0];
        return {
            wrap: names(wrap).join(' '), main: names(main).join(' '), href: main.getAttribute('href'), text: main.textContent,
            order: kids(wrap).map(function(child) { return child.tagName; }).join(),
            caret: names(caret).join(' '), toggle: caret.getAttribute('data-bs-toggle'),
            hidden: one('span.visually-hidden', caret).textContent, caretText: caret.textContent,
            menu: names(kids(wrap, 'ul')[0]).join(' '),
        };
    `);
    t.check('AC-14 Split makes a div.btn-group, without dropdown, with an a.btn that has the button\'s text, a caret that toggles and the menu',
        split.wrap === 'btn-group' && /btn-primary/.test(split.main) && /btn-sm/.test(split.main) && split.href === '#' && split.text === 'Dropdown' &&
        split.order === 'A,BUTTON,UL' && /\bdropdown-toggle\b/.test(split.caret) && /\bdropdown-toggle-split\b/.test(split.caret) && split.toggle === 'dropdown' &&
        split.hidden === 'Toggle Dropdown' && split.caretText === 'Toggle Dropdown' && split.menu === 'dropdown-menu', split);

    var left = await page.eval(`
        start({}, { split: true, direction: 'start' });
        const root = snap();
        const outer = wrapper(root);
        const inner = kids(outer, '.btn-group.dropstart')[0];
        return {
            outer: names(outer).join(' '), order: kids(outer).map(function(child) { return child.tagName + '.' + names(child)[0]; }).join(),
            inner: inner && kids(inner).map(function(child) { return child.tagName; }).join(), caret: !!one(':scope > button.dropdown-toggle-split', inner),
        };
    `);
    t.check('AC-15 a split dropdown opening left is a btn-group of a btn-group.dropstart, with the caret and the menu, and then the action',
        left.outer === 'btn-group' && left.order === 'DIV.btn-group,A.btn' && left.inner === 'BUTTON,UL' && left.caret, left);

    var up = await page.eval(`
        start({}, { split: true });
        set('direction', 'up');
        const wrap = wrapper(snap());
        return { wrap: names(wrap).join(' '), order: kids(wrap).map(function(child) { return child.tagName; }).join() };
    `);
    t.check('AC-51 a split dropdown made to open up is a div.btn-group.dropup, with its buttons in the same order',
        up.wrap === 'btn-group dropup' && up.order === 'A,BUTTON,UL', up);

    var right = await page.eval(`
        start({}, { split: true });
        set('direction', 'end');
        const wrap = wrapper(snap());
        return { wrap: names(wrap).join(' '), order: kids(wrap).map(function(child) { return child.tagName; }).join() };
    `);
    t.check('AC-52 a split dropdown made to open right is a div.btn-group.dropend, with its buttons in the same order',
        right.wrap === 'btn-group dropend' && right.order === 'A,BUTTON,UL', right);

    var back = await page.eval(`
        start({}, { split: true, style: 'success', size: 'lg' });
        rename(one('a.btn .ge-pane-label', dd()), 'Go');
        set('split_href', '/somewhere');
        set('split_new_tab', true);
        set('split', false);
        const wrap = wrapper(snap());
        const button = kids(wrap, 'button')[0];
        return {
            wrap: names(wrap).join(' '), buttons: all('.btn', wrap).length, anchors: all(':scope > a', wrap).length, text: button.textContent,
            classes: names(button).join(' '), target: button.getAttribute('target'), href: button.getAttribute('href'), menu: kids(wrap, 'ul').length,
        };
    `);
    t.check('AC-16 unchecking Split goes back to one toggle with the text, style and size of the action, and the link and the new tab are lost',
        back.wrap === 'dropdown' && back.buttons === 1 && back.anchors === 0 && back.text === 'Go' &&
        /btn-success/.test(back.classes) && /btn-lg/.test(back.classes) && !/split/.test(back.classes) &&
        back.target === null && back.href === null && back.menu === 1, back);

    var link = await page.eval(`
        start({}, { split: true });
        set('split_href', '/somewhere');
        set('split_new_tab', true);
        const on = (function() { const a = one('a.btn', snap()); return [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('rel')]; })();
        set('split_new_tab', false);
        const a = one('a.btn', snap());
        return { on: on, off: [a.getAttribute('target'), a.getAttribute('rel')] };
    `);
    t.check('AC-17 the action of a split dropdown takes a link and a new tab, and loses the tab when it is unchecked',
        link.on.join() === '/somewhere,_blank,noopener' && link.off[0] === null && link.off[1] === null, link);

    var empty = await page.eval(`
        start({}, { split: true });
        set('split_href', '/somewhere');
        set('split_href', '');
        return one('a.btn', snap()).outerHTML;
    `);
    t.check('AC-64 emptying the link of the action leaves href="", as a link of the navbar does', /href=""/.test(empty), empty);

    var errors = page.errors();
    t.check('the split tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function menuTests(t, page) {
    var items = await page.eval(`
        start();
        const tool = one(':scope > .ge-container-drawer .ge-nav-add', dd());
        for (let index = 0; index < 4; index++) { pickFrom(tool, index); }
        const list = kids(wrapper(snap()), 'ul')[0];
        const added = kids(list).slice(2);
        return added.map(function(li) {
            const inner = li.firstElementChild;
            return li.tagName + '>' + inner.tagName + '.' + names(inner).join('.');
        });
    `);
    t.check('AC-02 the container\'s tool adds, after the two actions, a link, a divider, a header and a text with the markup of Bootstrap\'s menu items',
        items.join() === 'LI>A.dropdown-item,LI>HR.dropdown-divider,LI>H6.dropdown-header,LI>SPAN.dropdown-item-text', items);

    var rows = await page.eval(`
        start({}, { menu: 'content' });
        const row = ge().createRow([6, 6], { appendTo: menu() });
        const inside = !!row && !!row.closest('div.dropdown-menu');
        return { inside: inside, rows: all(':scope > .row', menu(snap())).length };
    `);
    t.check('AC-03 a row added to a menu of free content is inside the div.dropdown-menu', rows.inside && rows.rows === 2, rows);

    var hidden = await page.eval(`
        start({}, { menu: 'content' });
        return one(':scope > .ge-container-drawer .ge-nav-add', dd()).style.display;
    `);
    t.check('the add-item tool of a dropdown is not shown while its menu holds free content', hidden === 'none', hidden);

    var emptied = await page.eval(`
        start();
        for (let count = 0; count < 2; count++) {
            one(':scope > .ge-tools-drawer .ge-delete-pane', one('ul.dropdown-menu > li', dd())).click();
            for (let tries = 0; tries < 40 && all('ul.dropdown-menu > li', dd()).length > 1 - count; tries++) { await wait(25); }
        }
        const left = all('ul.dropdown-menu > li', dd()).length;
        const still = !!menu(snap()) && menu(snap()).tagName === 'UL';
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', dd()), 0);
        return { left: left, still: still, after: all('ul.dropdown-menu > li', dd()).length };
    `);
    t.check('AC-22 a menu of items with both its items deleted stays as an empty list, and an item can be added', emptied.left === 0 && emptied.still && emptied.after === 1, emptied);

    var noRows = await page.eval(`
        start({}, { menu: 'content' });
        one(':scope > .ge-tools-drawer .ge-delete-row', one(':scope > .row', menu())).click();
        for (let tries = 0; tries < 60 && all(':scope > .row', menu()).length; tries++) { await wait(25); }
        const left = all('.row', menu(snap())).length;
        const row = ge().createRow([12], { appendTo: menu() });
        return { left: left, menu: menu(snap()).tagName, rows: all('.row', menu(snap())).length, row: !!row };
    `);
    t.check('AC-63 a menu of free content with all its rows deleted stays, with no error, and takes rows again',
        noRows.left === 0 && noRows.menu === 'DIV' && noRows.rows === 1 && noRows.row, noRows);

    var asked = await page.eval(`
        start();
        rename(one('ul.dropdown-menu > li .ge-pane-label', dd()), 'Edit');
        const message = await ask(function() { set('menu', 'content'); }, false);
        const canceled = { list: !!one('ul.dropdown-menu', dd()), text: one('ul.dropdown-menu > li > a.dropdown-item', dd()).textContent, select: field('menu').value };
        return { message: message, canceled: canceled };
    `);
    t.check('AC-18 changing the menu of a dropdown with an item renamed asks first, with the question of the plugin',
        asked.message === 'Change the menu? What it has now is removed.', asked);
    t.check('AC-20 rejecting the question leaves the menu as it was, and the select on Items',
        asked.canceled.list && asked.canceled.text === 'Edit' && asked.canceled.select === 'items', asked);

    var accepted = await page.eval(`
        start();
        rename(one('ul.dropdown-menu > li .ge-pane-label', dd()), 'Edit');
        await ask(function() { set('menu', 'content'); }, true);
        const root = snap();
        const result = { tag: menu(root).tagName, classes: names(menu(root)).join(' '), rows: all(':scope > .row', menu(root)).length, items: all('li', dd(root)).length, select: field('menu').value };
        const back = await ask(function() { set('menu', 'items'); }, true);
        return { content: result, back: { tag: menu(snap()).tagName, items: all('ul > li', dd(snap())).length, asked: back !== null } };
    `);
    t.check('AC-19 accepting the question makes the menu of free content of AC-07, and the items are gone',
        accepted.content.tag === 'DIV' && accepted.content.classes === 'dropdown-menu p-3' && accepted.content.rows === 1 && accepted.content.items === 0 &&
        accepted.content.select === 'content', accepted);
    t.check('going back to Items asks again and gives the menu of two actions', accepted.back.asked && accepted.back.tag === 'UL' && accepted.back.items === 2, accepted);

    var fresh = await page.eval(`
        start();
        const message = await ask(function() { set('menu', 'content'); }, true);
        const root = snap();
        return { asked: message !== null, tag: menu(root).tagName, rows: all(':scope > .row', menu(root)).length, classes: names(menu(root)).join(' ') };
    `);
    t.check('AC-21 a dropdown just made, untouched, asks too, and on accepting the menu is that of AC-07',
        fresh.asked && fresh.tag === 'DIV' && fresh.rows === 1 && fresh.classes === 'dropdown-menu p-3', fresh);

    var folded = await page.eval(`
        start();
        const before = ge().getHtml({ keepEditing: true });
        const tool = one(':scope > .ge-container-drawer .ge-nav-fold', dd());
        tool.click();
        const hiddenNow = getComputedStyle(menu()).display;
        const during = ge().getHtml({ keepEditing: true });
        tool.click();
        return { hidden: hiddenNow, shown: getComputedStyle(menu()).display, same: before === during };
    `);
    t.check('AC-31 the fold tool hides the menu and shows it again, and the markup is the same folded', folded.hidden === 'none' && folded.shown === 'block' && folded.same, folded);

    var errors = page.errors();
    t.check('the menu tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function labelAndLinkTests(t, page) {
    var labels = await page.eval(`
        start();
        const label = function() { return one('.dropdown-toggle .ge-pane-label', dd()); };
        const read = function() { return toggle(snap()).textContent; };
        rename(label(), '');
        const emptied = read();
        rename(label(), '   ');
        const blank = read();
        rename(label(), 'a');
        return { emptied: emptied, blank: blank, typed: read() };
    `);
    t.check('AC-23 the button\'s text emptied goes back to Dropdown', labels.emptied === 'Dropdown', labels);
    t.check('AC-53 the button\'s text of only spaces goes back to Dropdown', labels.blank === 'Dropdown', labels);
    t.check('AC-54 a button\'s text of a letter stays', labels.typed === 'a', labels);

    var literal = await page.eval(`
        start();
        rename(one('.dropdown-toggle .ge-pane-label', dd()), '<b>x</b>');
        const button = toggle(snap());
        return { text: button.textContent, bold: button.querySelectorAll('b').length };
    `);
    t.check('AC-24 html typed in the button is its text, with no node b', literal.text === '<b>x</b>' && literal.bold === 0, literal);

    var active = await page.eval(`
        start();
        const items = all('ul.dropdown-menu > li', dd());
        const open = function(li) {
            one(':scope > .ge-tools-drawer .ge-settings', li).click();
            return all('.ge-settings-body [data-ge-plugin="nav"]').pop();
        };
        change(option(open(items[0]), 'active'), true);
        change(option(open(items[1]), 'active'), true);
        return all('ul.dropdown-menu > li > a', snap()).map(function(a) { return a.classList.contains('active') + ':' + a.getAttribute('aria-current'); });
    `);
    t.check('AC-27 marking a second link Active takes the mark off the first, and only the second has active and aria-current',
        active.join() === 'false:null,true:page', active);

    var href = await page.eval(`
        start();
        const first = one('ul.dropdown-menu > li', dd());
        one(':scope > .ge-tools-drawer .ge-settings', first).click();
        const section = all('.ge-settings-body [data-ge-plugin="nav"]').pop();
        change(option(section, 'href'), 'javascript:void(0)');
        return one('ul.dropdown-menu > li > a', snap()).getAttribute('href');
    `);
    // The href is the page's to clean (D14): what is asserted is that it comes out as it was typed
    // eslint-disable-next-line no-script-url
    t.check('AC-28 an href of javascript:void(0) is written as it is typed', href === 'javascript:void(0)', href);

    var clicks = await page.eval(`
        start({}, { split: true });
        const click = function(node) {
            const e = new MouseEvent('click', { bubbles: true, cancelable: true });
            node.dispatchEvent(e);
            return e.defaultPrevented;
        };
        const before = location.href;
        const item = click(one('ul.dropdown-menu > li a', dd()));
        const main = click(one('a.btn', dd()));
        return { item: item, main: main, same: location.href === before };
    `);
    t.check('AC-29 a click on a link of the menu, or on the action of a split dropdown, goes nowhere', clicks.item && clicks.main && clicks.same, clicks);

    var preview = await page.eval(`
        start();
        const eye = one('.ge-mainControls .gm-preview');
        eye.click();
        const during = { apart: toggle().getAttribute('data-ge-bs-toggle'), live: toggle().getAttribute('data-bs-toggle') };
        toggle().click();
        let opened = false;
        for (let tries = 0; tries < 40 && !opened; tries++) { opened = menu().classList.contains('show'); await wait(25); }
        eye.click();
        let back = false;
        for (let tries = 0; tries < 80 && !back; tries++) { back = toggle().getAttribute('data-ge-bs-toggle') === 'dropdown'; await wait(25); }
        return {
            during: during, opened: opened, back: back, live: toggle().getAttribute('data-bs-toggle'),
            display: getComputedStyle(menu()).display, expanded: toggle().getAttribute('aria-expanded'),
        };
    `);
    t.check('AC-30 with the preview pressed the button opens its menu by Bootstrap, and letting go closes it and puts the toggle apart again',
        preview.during.apart === null && preview.during.live === 'dropdown' && preview.opened && preview.back && preview.live === null &&
        preview.display === 'block' && preview.expanded === 'false', preview);

    var errors = page.errors();
    t.check('the label and link tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function markupTests(t, page) {
    var saved = await page.eval(`
        load('<div class="row"><div class="col-12">' +
            '<div data-ge-container="dropdown"><div class="dropdown"><button class="btn btn-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">One</button><ul class="dropdown-menu"><li><a class="dropdown-item" href="#">A</a></li></ul></div></div>' +
            '<div data-ge-container="dropdown"><div class="dropdown"><button class="btn btn-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">Two</button><div class="dropdown-menu p-3"><div class="row"><div class="col-12"></div></div></div></div></div>' +
            '</div></div>');
        const first = all('#myGrid [data-ge-container="dropdown"]')[0];
        const second = all('#myGrid [data-ge-container="dropdown"]')[1];
        const kind = function(box) {
            const section = gear(box, 'dropdown');
            return option(section, 'menu').value;
        };
        return { first: kind(first), second: kind(second), pieces: all('.ge-nav-piece', first).length, none: all('.ge-nav-piece', second).length };
    `);
    t.check('AC-37 a saved ul.dropdown-menu is a menu of Items and a saved div.dropdown-menu one of Free content, in the panel',
        saved.first === 'items' && saved.second === 'content' && saved.pieces === 1 && saved.none === 0, saved);

    var options = await page.eval(`
        load('<div class="row"><div class="col-12"><div data-ge-container="dropdown"><div class="dropup"><button class="btn btn-outline-danger btn-lg dropdown-toggle" type="button" data-bs-toggle="dropdown">X</button><ul class="dropdown-menu dropdown-menu-end"><li><a class="dropdown-item" href="#">A</a></li></ul></div></div></div></div>');
        set('menu_end', true);
        return {
            style: field('style').value, outline: field('outline').checked, size: field('size').value,
            direction: field('direction').value, end: field('menu_end').checked, split: field('split').checked,
        };
    `);
    t.check('AC-38 a saved dropdown shows, in the panel, its style, outline, size, direction and menu to the right as its classes say',
        options.style === 'danger' && options.outline && options.size === 'lg' && options.direction === 'up' && options.end && !options.split, options);

    var foreign = await page.eval(`
        load('<div class="row"><div class="col-12"><div data-ge-container="dropdown"><div class="dropdown"><button class="btn btn-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">X</button><ul class="dropdown-menu show mi-clase" id="x"><li><a class="dropdown-item" href="#">A</a></li></ul></div></div></div></div>');
        set('menu_end', true);
        set('style', 'primary');
        const list = menu(snap());
        return { classes: names(list).sort().join(' '), id: list.id };
    `);
    t.check('AC-39 what the plugin does not manage - show, an id, a class of the page - stays when a setting changes',
        foreign.classes === 'dropdown-menu dropdown-menu-end mi-clase show' && foreign.id === 'x', foreign);

    var unknown = await page.eval(`
        load('<div class="row"><div class="col-12"><div data-ge-container="dropdown"><div class="dropdown"><button class="btn btn-xl btn-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">X</button><ul class="dropdown-menu"><li><a class="dropdown-item" href="#">A</a></li></ul></div></div></div></div>');
        const shown = field('size').value;
        const kept = names(toggle(snap())).join(' ');
        set('style', 'success');
        const afterStyle = names(toggle(snap())).join(' ');
        set('size', 'sm');
        return { shown: shown, kept: kept, afterStyle: afterStyle, after: names(toggle(snap())).join(' ') };
    `);
    t.check('AC-40 a size Bootstrap does not have is not marked in the panel and stays until one is chosen, which takes it away',
        unknown.shown === '' && /btn-xl/.test(unknown.kept) && /btn-xl/.test(unknown.afterStyle) && /btn-sm/.test(unknown.after) && !/btn-xl/.test(unknown.after), unknown);

    var bare = await page.eval(`
        const markup = '<div class="dropdown"><button class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown">Bare</button><ul class="dropdown-menu"><li><a class="dropdown-item" href="#">B</a></li></ul></div>';
        load('<div class="row"><div class="col-12">' + markup + '</div></div>');
        const node = one('#myGrid .dropdown');
        return {
            furniture: all('.ge-nav-piece, .ge-container-drawer', node).length, plain: ge().getHtml().indexOf(markup) !== -1,
            toggles: all('[data-ge-bs-toggle]', node).length,
        };
    `);
    t.check('AC-65 a Bootstrap dropdown with no data-ge-container is not touched: no drawer, no apart toggle, and the same markup comes out',
        bare.furniture === 0 && bare.toggles === 0 && bare.plain, bare);

    var broken = await page.eval(`
        load('<div class="row"><div class="col-12"><div data-ge-container="dropdown"></div></div></div>');
        const errors = window.errors ? window.errors.length : 0;
        return { html: ge().getHtml(), usable: !!ge().createRow([12], { appendTo: '#myGrid' }) };
    `);
    t.check('AC-66 a dropdown container with no button and no menu loads, and getHtml gives its markup as it was',
        /<div data-ge-container="dropdown"><\/div>/.test(broken.html) && broken.usable, broken);

    var errors = page.errors();
    t.check('the markup tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

module.exports = {
    name: 'dropdown',
    description: 'the dropdown plugin: markup, options, panel, split, menus, saved markup',
    run: async function(t) {
        var page = await start(t);

        await creationTests(t, page);
        await optionTests(t, page);
        await splitTests(t, page);
        await menuTests(t, page);
        await labelAndLinkTests(t, page);
        await markupTests(t, page);
    },
};

if (require.main === module) {
    require('./run').main(['dropdown']);
}
