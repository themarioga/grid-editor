/**
 * Browser tests for the sidenav plugin (spec navbar): the markup it makes and
 * its options, its width and the fields of its panel, the offcanvas it
 * becomes below a breakpoint, its brand, the submenus it has in place of
 * dropdowns, and its settings staying apart from the editor's sidebar.
 *
 * Each check names the acceptance criteria it covers. What the sidenav
 * shares with the navbar - the pieces, the drawers, the drags - is
 * test/navbar.js.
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
    window.sn = function() { return one('#myGrid [data-ge-container="sidenav"]'); };
    window.parse = function(html) { const holder = document.createElement('div'); holder.innerHTML = html; return holder; };
    window.exported = function() { return parse(ge().getHtml()); };
    window.wait = function(ms) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); };
    window.kids = function(node, selector) {
        return Array.from(node.children).filter(function(child) { return !selector || child.matches(selector); });
    };
    /** The panel of a sidenav, whatever else its container holds. */
    window.panel = function(root) {
        return kids(one('[data-ge-container="sidenav"]', root), 'div:not(.ge-tools-drawer)')[0];
    };
    window.names = function(node) {
        return node.className.split(' ').filter(function(name) { return !/^ge-/.test(name); }).join(' ');
    };

    /** A fresh editor on one column; a sidenav in it unless create is false. */
    window.start = function(settings, create) {
        if (ge()) { window.fixture.teardown(); }
        window.warnings = [];
        grid().innerHTML = '<div class="row"><div class="column col-12"></div></div>';
        window.fixture.init(Object.assign({
            plugins: window.fixture.plugins(['sidenav', 'navbar']),
            confirm_delete: false,
        }, settings || {}));
        if (create !== false) {
            return ge().createContainer('sidenav', Object.assign({ appendTo: column() }, create || {}));
        }
        return null;
    };

    window.gear = function(node) {
        one(':scope > .ge-tools-drawer .ge-settings', node).click();
        return one('.ge-settings-body [data-ge-plugin="' + (node.matches('[data-ge-container]') ? 'sidenav' : 'nav') + '"]');
    };
    window.option = function(section, name) {
        return one('[data-ge-nav-option="' + name + '"] select, [data-ge-nav-option="' + name + '"] input', section);
    };
    window.change = function(input, value) {
        if (input.type === 'checkbox') { input.checked = value; } else { input.value = value; }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    window.pickFrom = function(tool, index) {
        tool.click();
        all('.ge-nav-picker a')[index].click();
    };
    window.rename = function(label, text) {
        label.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        label.textContent = text;
        label.dispatchEvent(new FocusEvent('blur'));
    };
    return true;
`;

async function start(t) {
    var page = await t.page(FIXTURE, 'window.fixture');
    await page.eval(HELPERS);
    return page;
}

async function creationTests(t, page) {
    var made = await page.eval(`
        start();
        const root = exported();
        const box = one('[data-ge-container="sidenav"]', root);
        const body = panel(root);
        const lists = kids(body, 'ul');
        return {
            direct: kids(box).length, panel: body.className, style: body.getAttribute('style'),
            brand: kids(body, 'a')[0].outerHTML, list: lists[0].className,
            links: all(':scope > li.nav-item > a.nav-link', lists[0]).map(function(a) { return a.getAttribute('href') + a.textContent; }).join(),
        };
    `);
    t.check('AC-03 the default sidenav is the Sidebars example: a 280px panel, a brand and a list of three links',
        made.direct === 1 && made.panel === 'd-flex flex-column flex-shrink-0 p-3 bg-body-tertiary' && /^width: 280px;?$/.test(made.style) &&
        made.brand === '<a class="d-flex align-items-center mb-3 link-body-emphasis text-decoration-none fs-4" href="#" data-ge-nav="brand">Brand</a>' &&
        made.list === 'nav nav-pills flex-column' && made.links === '#Link,#Link,#Link', made);

    var full = await page.eval(`
        start({}, { width: '20rem', style: 'plain', full_height: true, responsive: 'lg', bg: null });
        const root = exported();
        const box = one('[data-ge-container="sidenav"]', root);
        const body = panel(root);
        const button = kids(box, 'button')[0];
        return {
            style: body.getAttribute('style'), classes: body.className.split(' '), id: body.id,
            header: !!one(':scope > .offcanvas-header .btn-close[data-bs-dismiss="offcanvas"]', body),
            plainList: kids(body, 'ul')[0].className, button: button && button.className, target: button && button.getAttribute('data-bs-target'),
            order: kids(box).map(function(child) { return child.tagName; }).join(),
        };
    `);
    t.check('AC-10 every option written together makes the sidenav it names, with its button before the panel and pointing at it',
        /width: 20rem/.test(full.style) && ['vh-100', 'sticky-top', 'overflow-y-auto', 'offcanvas-lg', 'offcanvas-start'].every(function(name) { return full.classes.indexOf(name) !== -1; }) &&
        !full.classes.some(function(name) { return /^bg-/.test(name); }) && full.header && !/nav-pills/.test(full.plainList) &&
        /d-lg-none/.test(full.button) && full.target === '#' + full.id && full.order === 'BUTTON,DIV', full);

    var invalid = await page.eval(`
        start({}, { width: 'ancho' });
        return { style: panel(exported()).getAttribute('style'), warnings: warnings.filter(function(w) { return /width/.test(w); }) };
    `);
    t.check('AC-11 a width the browser refuses warns, naming it, and the panel has 280px',
        /width: 280px/.test(invalid.style) && invalid.warnings.length === 1, invalid);

    var widths = await page.eval(`
        const out = {};
        for (const [name, value] of [['negative', '-1px'], ['zero', '0'], ['one', '1px'], ['empty', ''], ['spaces', '   '], ['number', 300], ['null', null]]) {
            start({}, { width: value });
            out[name] = { style: panel(exported()).getAttribute('style'), warned: warnings.filter(function(w) { return /width/.test(w); }).length };
        }
        return out;
    `);
    t.check('AC-62 a negative width, below the limit, warns and uses 280px', widths.negative.warned === 1 && /280px/.test(widths.negative.style), widths);
    t.check('AC-63 a width of 0, at the limit, is accepted without a warning', widths.zero.warned === 0 && /width: 0px/.test(widths.zero.style), widths);
    t.check('AC-64 a width of 1px, above the limit, is accepted without a warning', widths.one.warned === 0 && /width: 1px/.test(widths.one.style), widths);
    t.check('AC-65 an empty width, a blank one, a number and null each warn and use 280px',
        ['empty', 'spaces', 'number', 'null'].every(function(name) { return widths[name].warned === 1 && /280px/.test(widths[name].style); }), widths);

    var trigger = await page.eval(`
        start({}, { responsive: 'md', trigger_label: 'Índice' });
        const button = kids(sn(), 'button')[0];
        return { text: button.textContent, cls: button.className };
    `);
    t.check('AC-60 trigger_label is the text of the button that opens a responsive sidenav', trigger.text === 'Índice' && /d-md-none/.test(trigger.cls), trigger);

    var later = await page.eval(`
        start({}, { trigger_label: 'Índice' });
        const before = { button: kids(sn(), 'button').length, rastro: /Índice/.test(ge().getHtml()) };
        change(option(gear(sn()), 'responsive'), 'md');
        return { before: before, after: kids(sn(), 'button')[0].textContent.replace(/\\s+/g, '') };
    `);
    t.check('AC-61 a trigger_label with no responsive leaves nothing, and a responsive chosen later has the default text',
        later.before.button === 0 && !later.before.rastro && later.after === 'Menu', later);

    var errors = page.errors();
    t.check('the creation tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function panelTests(t, page) {
    var visible = await page.eval(`
        start({}, { responsive: 'lg' });
        change(option(gear(sn()), 'responsive'), 'never');
        const body = panel(exported());
        return {
            offcanvas: / offcanvas/.test(' ' + body.className), header: !!one('.offcanvas-header', body), buttons: kids(one('[data-ge-container="sidenav"]', exported()), 'button').length,
            brand: !!one(':scope > a[data-ge-nav="brand"]', body), list: !!one(':scope > ul.nav', body), id: body.getAttribute('id'),
        };
    `);
    t.check('AC-12 choosing Always visible takes off the offcanvas classes, the header and the button, and leaves the pieces',
        !visible.offcanvas && !visible.header && visible.buttons === 0 && visible.brand && visible.list, visible);

    var brand = await page.eval(`
        start();
        const section = gear(sn());
        change(option(section, 'brand'), false);
        const without = kids(panel(exported()))[0].tagName;
        change(option(section, 'brand'), true);
        const body = panel(exported());
        return { without: without, with: body.firstElementChild.outerHTML };
    `);
    t.check('AC-57 unchecking Brand leaves the panel starting with its first piece, and checking it brings back the brand first',
        brand.without === 'UL' && /data-ge-nav="brand"/.test(brand.with) && />Brand</.test(brand.with), brand);

    var bottom = await page.eval(`
        start({}, { full_height: true });
        const list = one('#myGrid ul.nav');
        change(option(gear(list), 'bottom'), true);
        return { cls: names(one('ul.nav', panel(exported()))), full: /vh-100/.test(panel(exported()).className) };
    `);
    t.check('AC-48 with full height, a list marked At the bottom has mt-auto', /mt-auto/.test(bottom.cls) && bottom.full, bottom);

    var width = await page.eval(`
        start();
        const section = gear(sn());
        const field = option(section, 'width');
        change(field, 'ancho');
        const bad = { invalid: field.classList.contains('is-invalid'), style: panel(exported()).getAttribute('style') };
        change(field, '16rem');
        return { bad: bad, good: { invalid: field.classList.contains('is-invalid'), style: panel(exported()).getAttribute('style') } };
    `);
    t.check('AC-66 a width the browser refuses marks the field and leaves the panel; a good one is written and clears the mark',
        width.bad.invalid && /280px/.test(width.bad.style) && !width.good.invalid && /width: 16rem/.test(width.good.style), width);

    var open = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#myGrid ul.nav')), 1);
        const submenu = one('#myGrid [data-ge-nav="submenu"]');
        change(option(gear(submenu), 'submenu_open'), true);
        const root = exported();
        const collapse = one('[data-ge-nav="submenu"] .collapse', root);
        return { show: collapse.classList.contains('show'), expanded: one('[data-ge-nav="submenu"] > a', root).getAttribute('aria-expanded') };
    `);
    t.check('AC-29 a submenu open on load has its collapse shown and its toggle expanded', open.show && open.expanded === 'true', open);

    var errors = page.errors();
    t.check('the panel tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function submenuTests(t, page) {
    var types = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#myGrid ul.nav')), 1);
        const submenu = function() { return one('#myGrid [data-ge-nav="submenu"], #myGrid .ge-nav-dropdown'); };
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', submenu()), 1);
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', submenu()), 2);
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', submenu()), 3);
        change(option(gear(all('.ge-nav-menu-item', submenu())[0]), 'active'), true);
        const shape = function() {
            const li = one('li.nav-item:has(> a.dropdown-toggle)', exported());
            return li.outerHTML.replace(/(ge-nav-\\d+-\\w+)/g, 'ID');
        };
        const start0 = shape();
        change(option(gear(submenu()), 'submenu_type'), 'dropdown');
        const dropdownHtml = one('li.nav-item.dropdown', exported());
        const asDropdown = dropdownHtml ? {
            menu: one(':scope > ul.dropdown-menu', dropdownHtml).innerHTML,
            toggle: one(':scope > a', dropdownHtml).getAttribute('data-bs-toggle'), collapse: !!one('.collapse', dropdownHtml), attr: dropdownHtml.getAttribute('data-ge-nav'),
        } : null;
        change(option(gear(submenu()), 'submenu_type'), 'collapse');
        const back = shape();
        const ids = (function() { const li = one('li.nav-item[data-ge-nav="submenu"]', exported()); return [one(':scope > a', li).getAttribute('href'), one(':scope > a', li).getAttribute('aria-controls'), one('.collapse', li).id]; })();
        return { start: start0, asDropdown: asDropdown, back: back, ids: ids };
    `);
    t.check('AC-28 a submenu made a dropdown has the menu\'s markup: dropdown-item links with their active mark, divider, header and text',
        types.asDropdown && types.asDropdown.toggle === 'dropdown' && !types.asDropdown.collapse && types.asDropdown.attr === null &&
        /<a class="dropdown-item active" href="#" aria-current="page">/.test(types.asDropdown.menu) &&
        /dropdown-divider/.test(types.asDropdown.menu) && /dropdown-header/.test(types.asDropdown.menu) && /dropdown-item-text/.test(types.asDropdown.menu), types);
    t.check('AC-28 and made collapsible again it is the submenu it was, with a new id its href and aria-controls follow',
        types.back === types.start && types.ids[0] === '#' + types.ids[2] && types.ids[1] === types.ids[2], types);

    var errors = page.errors();
    t.check('the submenu tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function titleTests(t, page) {
    var edited = await page.eval(`
        start({}, { responsive: 'lg' });
        rename(one('#myGrid .offcanvas-title .ge-pane-label'), 'Navigation');
        rename(one('#myGrid [data-ge-container="sidenav"] > button .ge-pane-label'), 'Open it');
        const root = exported();
        const box = one('[data-ge-container="sidenav"]', root);
        const body = panel(root);
        return {
            title: one('.offcanvas-title', body).textContent, linked: body.getAttribute('aria-labelledby') === one('.offcanvas-title', body).id,
            button: kids(box, 'button')[0].textContent, furniture: /ge-pane-label|contenteditable/.test(box.outerHTML),
        };
    `);
    t.check('AC-59 the offcanvas title and the button\'s text edited in place are what getHtml gives, with no editing marks',
        edited.title === 'Navigation' && edited.linked && edited.button === 'Open it' && !edited.furniture, edited);

    var errors = page.errors();
    t.check('the title tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function settingTests(t, page) {
    var apart = await page.eval(`
        start({ settings_panel: 'sidebar', active_target: true, sidebar: { empty: function() { return { title: 'Page settings', body: Object.assign(document.createElement('p'), { textContent: 'None' }) }; } }, sidenav: { width: '20rem' } }, false);
        const made = ge().createContainer('sidenav', { appendTo: column() });
        ge().setActiveTarget(null);
        return {
            title: one('.ge-settings-sidebar .ge-settings-title').textContent,
            style: panel(exported()).getAttribute('style'),
            sidebarKeys: Object.keys(ge().settings.sidebar),
            sidenavKeys: Object.keys(ge().settings.sidenav),
        };
    `);
    t.check('AC-75 the editor\'s sidebar setting and the plugin\'s sidenav setting do not read or change each other',
        apart.title === 'Page settings' && /width: 20rem/.test(apart.style) && apart.sidebarKeys.indexOf('width') === -1 &&
        apart.sidenavKeys.indexOf('empty') === -1, apart);

    var errors = page.errors();
    t.check('the setting tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

module.exports = {
    name: 'sidenav',
    description: 'the sidenav plugin: markup, options, width, offcanvas, submenus',
    run: async function(t) {
        var page = await start(t);

        await creationTests(t, page);
        await panelTests(t, page);
        await submenuTests(t, page);
        await titleTests(t, page);
        await settingTests(t, page);
    },
};

if (require.main === module) {
    require('./run').main(['sidenav']);
}
