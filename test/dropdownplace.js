/**
 * Browser tests for where a dropdown goes and what it lives beside (spec
 * dropdown): what its free content takes and what it does not, the zones and
 * regions that take a dropdown, items dragged between its menu and a navbar's,
 * the dropdown moved, any order of loading the navbar, sidenav and dropdown
 * plugins, and undo and redo with the history plugin.
 *
 * Each check names the acceptance criteria it covers. The markup, the panel
 * and the options are test/dropdown.js.
 *
 * Runs against the built files in `dist`, so run `npm run build` first if you
 * changed anything under `src`.
 */

var FIXTURE = '/test/fixtures/grid.html?init=manual';
var DROPDOWN_FIRST = '/test/fixtures/order-dropdown-first.html';
var NO_DROPDOWN = '/test/fixtures/order-no-dropdown.html';

var HELPERS = `
    window.warnings = [];
    const warn = console.warn;
    console.warn = function() { window.warnings.push(Array.prototype.join.call(arguments, ' ')); warn.apply(console, arguments); };

    window.all = function(selector, root) { return Array.from((root || document).querySelectorAll(selector)); };
    window.one = function(selector, root) { return (root || document).querySelector(selector); };
    window.wait = function(ms) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); };
    window.kids = function(node, selector) {
        return Array.from(node.children).filter(function(child) { return !selector || child.matches(selector); });
    };
    window.grid = function() { return one('#myGrid'); };
    window.parse = function(html) { const holder = document.createElement('div'); holder.innerHTML = html; return holder; };
    window.snap = function() { return parse(ge.getHtml({ keepEditing: true })); };

    /** A pointer on the canvas says which editor the keys are for. */
    window.use = function() { grid().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); };
    window.press = function(letter) {
        const e = new KeyboardEvent('keydown', { key: letter, code: 'Key' + letter.toUpperCase(), ctrlKey: true, bubbles: true, cancelable: true });
        (document.activeElement || document.body).dispatchEvent(e);
        return e.defaultPrevented;
    };
    window.tool = function(node, className) { return one(':scope > .ge-tools-drawer .' + className, node); };
    window.copyAndPasteInto = function(source, target) {
        tool(source, 'ge-copy').click();
        use();
        ge.setActiveTarget(target);
        press('v');
    };
    window.inMenu = function(selector) { return all('div.dropdown-menu ' + selector, grid()).length; };
    window.refusals = function() { return warnings.filter(function(w) { return /does not take it/.test(w); }).length; };

    /**
     * Three rows: a column of free content in a dropdown (#mc), a dropdown
     * (#x) and a navbar (#nav), each in a column of its own to be copied.
     */
    window.start = function(extra) {
        if (window.fixture && window.fixture.editor()) { window.fixture.teardown(); }
        window.warnings = [];
        grid().innerHTML =
            '<div class="row" id="r1"><div class="column col-6" id="c1"></div><div class="column col-6" id="c2"></div></div>' +
            '<div class="row" id="r2"><div class="column col-12" id="c3"></div></div>' +
            '<div class="row" id="r3"><div class="column col-12" id="c4"></div></div>' +
            '<div class="row" id="r4"><div class="column col-12" id="c5" style="min-height: 150px;"></div></div>';
        window.ge = window.fixture.init(Object.assign({
            plugins: window.fixture.plugins(['dropdown', 'navbar', 'sidenav', 'clipboard']), active_target: true, confirm_delete: false,
        }, extra || {}));
        const y = ge.createContainer('dropdown', { appendTo: '#c2', menu: 'content' });
        y.id = 'y';
        one('.column', one('div.dropdown-menu', y)).id = 'mc';
        ge.createContainer('dropdown', { appendTo: '#c3' }).id = 'x';
        ge.createContainer('navbar', { appendTo: '#c4' }).id = 'nav';
        return y;
    };
    return true;
`;

async function start(t) {
    var page = await t.page(FIXTURE, 'window.fixture');
    await page.eval(HELPERS);
    return page;
}

async function refusalTests(t, page) {
    var dropdowns = await page.eval(`
        start();
        const direct = ge.createContainer('dropdown', { appendTo: '#mc' });
        const card = ge.createContainer('card', { appendTo: '#mc' });
        const deep = card ? ge.createContainer('dropdown', { appendTo: one('.card-body .column', card) }) : 'no card';
        copyAndPasteInto(one('#r2'), one('#mc'));
        return {
            direct: direct, refused: refusals(), deep: deep, inMenu: inMenu('[data-ge-container="dropdown"]'),
            total: all('#myGrid [data-ge-container="dropdown"]').length,
        };
    `);
    t.check('AC-32 a dropdown is not taken by the free content of another, nor by a card in it, nor by a row that holds one',
        dropdowns.direct === null && dropdowns.deep === null && dropdowns.refused === 2 && dropdowns.inMenu === 0 && dropdowns.total === 3, dropdowns);

    var navs = await page.eval(`
        start();
        const navbar = ge.createContainer('navbar', { appendTo: '#mc' });
        const sidenav = ge.createContainer('sidenav', { appendTo: '#mc' });
        copyAndPasteInto(one('#r3'), one('#mc'));
        return {
            navbar: navbar, sidenav: sidenav, refused: refusals(), inMenu: inMenu('[data-ge-container]'),
            navbars: all('#myGrid [data-ge-container="navbar"]').length,
        };
    `);
    t.check('AC-33 a navbar, a sidenav and a row that holds one are not taken by the free content of a dropdown',
        navs.navbar === null && navs.sidenav === null && navs.refused === 2 && navs.inMenu === 0 && navs.navbars === 2, navs);

    var toolbar = await page.eval(`
        start();
        const before = all('#myGrid [data-ge-container="dropdown"]').length;
        ge.setActiveTarget(one('#mc'));
        one('.ge-addContainerGroup a[data-ge-container-type="dropdown"]').click();
        return {
            before: before, after: all('#myGrid [data-ge-container="dropdown"]').length, inMenu: inMenu('[data-ge-container="dropdown"]'),
        };
    `);
    t.check('AC-34 the toolbar, with the free content of a dropdown as the target, adds the dropdown outside it, as a drop is refused',
        toolbar.after === toolbar.before + 1 && toolbar.inMenu === 0, toolbar);

    var allowed = await page.eval(`
        start();
        const zonePicker = one(':scope > .ge-container-drawer .ge-nav-add', one('#nav'));
        zonePicker.click();
        all('.ge-nav-picker a')[2].click();
        const zone = one('#nav [data-ge-nav="zone"]');
        const inZone = ge.createContainer('dropdown', { appendTo: one('.column', zone) });
        const card = ge.createContainer('card', { appendTo: '#c1' });
        const inCard = ge.createContainer('dropdown', { appendTo: one('.card-body .column', card) });
        const plain = ge.createContainer('dropdown', { appendTo: '#c1' });
        return {
            zone: !!inZone && !!inZone.closest('[data-ge-nav="zone"]'), card: !!inCard && !!inCard.closest('.card-body'),
            plain: !!plain && plain.parentElement.id === 'c1', refused: refusals(),
        };
    `);
    t.check('AC-35 a dropdown is taken by a free zone of a navbar, by a region of a card and by a column',
        allowed.zone && allowed.card && allowed.plain && allowed.refused === 0, allowed);

    var card = await page.eval(`
        start();
        const made = ge.createContainer('card', { appendTo: '#mc' });
        return { inside: !!made && !!made.closest('div.dropdown-menu'), refused: refusals() };
    `);
    t.check('AC-36 a card with rows in it is taken by the free content of a dropdown', card.inside && card.refused === 0, card);

    var errors = page.errors();
    t.check('the placing tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function dragTests(t, page) {
    // Tall enough that a drag can reach every piece without the page scrolling under it
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 2400, deviceScaleFactor: 1, mobile: false });

    await page.eval(`
        start();
        const standalone = ge.createContainer('dropdown', { appendTo: '#c1' });
        standalone.id = 'dd';
        one('ul.dropdown-menu', standalone).id = 'ddMenu';
        const items = all('ul.dropdown-menu > li', standalone);
        items[0].id = 'itemS';
        one('.ge-pane-label', items[0]).textContent = 'Moved';
        one('a.dropdown-item', items[0]).setAttribute('href', '/moved');
        const navMenu = one('#nav ul.dropdown-menu');
        navMenu.id = 'navMenu';
        all('li', navMenu)[0].id = 'itemN';
        return true;
    `);
    await page.drag('#itemS > .ge-tools-drawer .ge-move', '#navMenu', { yRatio: 0.9, steps: 16 });
    var toNavbar = await page.eval(`
        const moved = one('#itemS');
        return { inNav: moved.parentElement.id === 'navMenu', link: one('a.dropdown-item', moved).outerHTML };
    `);
    t.check('AC-41 an item of a dropdown dragged to the menu of a navbar\'s dropdown keeps its markup, text and href',
        toNavbar.inNav && /class="dropdown-item"/.test(toNavbar.link) && /href="\/moved"/.test(toNavbar.link) && />Moved</.test(toNavbar.link), toNavbar);

    await page.drag('#itemN > .ge-tools-drawer .ge-move', '#ddMenu', { yRatio: 0.9, steps: 16 });
    var toDropdown = await page.eval(`
        const moved = one('#itemN');
        return { inDropdown: moved.parentElement.id === 'ddMenu', link: one('a.dropdown-item', moved).outerHTML };
    `);
    t.check('AC-42 an item of a navbar\'s dropdown dragged to the menu of a dropdown on its own keeps its markup',
        toDropdown.inDropdown && /class="dropdown-item"/.test(toDropdown.link), toDropdown);

    var removed = await page.eval(`
        const before = all('li', one('#ddMenu')).length;
        tool(one('#ddMenu > li'), 'ge-delete-pane').click();
        for (let tries = 0; tries < 40 && all('li', one('#ddMenu')).length === before; tries++) { await wait(25); }
        return { before: before, after: all('li', one('#ddMenu')).length };
    `);
    t.check('AC-43 an item deleted with its drawer goes, and the others stay', removed.after === removed.before - 1, removed);

    await page.eval(`
        const box = one('#dd');
        one('.dropdown-toggle', box).classList.add('btn-lg');
        window.beforeMove = { items: all('ul.dropdown-menu > li', box).length, classes: one('.dropdown-toggle', box).className };
        return true;
    `);
    await page.drag('#dd > .ge-container-drawer .ge-move', '#c5', { yRatio: 0.5, steps: 20 });
    var moved = await page.eval(`
        const box = one('#dd');
        return {
            parent: box.parentElement.id, items: all('ul.dropdown-menu > li', box).length, toggles: all('.dropdown-toggle', box).length,
            classes: one('.dropdown-toggle', box).className, before: window.beforeMove, marked: all('.ge-nav-piece', box).length,
        };
    `);
    t.check('AC-44 a dropdown moved with its drawer, out of the column it was in, keeps its options and its items, and is edited still',
        moved.parent !== 'c1' && moved.items === moved.before.items && moved.toggles === 1 && moved.classes === moved.before.classes && moved.marked === moved.items, moved);

    var errors = page.errors();
    t.check('the drag tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

/** What a page with the three plugins loaded in some order has to do, for each of them. */
var ORDER_CHECKS = `
    const running = GridEditor.get('#myGrid');
    if (running) { running.destroy(); }
    document.querySelector('#myGrid').innerHTML = '<div class="row"><div class="column col-12" id="col"></div></div>';
    window.ge = GridEditor.create('#myGrid', { plugins: ['dropdown', 'navbar', 'sidenav'], confirm_delete: false });
    window.ge.createContainer('navbar', { appendTo: '#col' });
    window.ge.createContainer('sidenav', { appendTo: '#col' });
    window.ge.createContainer('dropdown', { appendTo: '#col' });
    const box = one('#myGrid [data-ge-container="dropdown"]');
    const navbar = one('#myGrid [data-ge-container="navbar"]');
    const sidenav = one('#myGrid [data-ge-container="sidenav"]');
    const kinds = [];
    grid().addEventListener('grideditor:after-add', function(e) { kinds.push(e.detail.kind); });
    const items = all('ul.dropdown-menu > li', box);
    items[0].id = 'first';
    items[1].id = 'second';
    const result = {
        itemPieces: items.filter(function(li) { return li.classList.contains('ge-nav-piece') && !!one(':scope > .ge-tools-drawer', li); }).length,
        navbarPieces: all('.ge-nav-piece', navbar).length > 3, sidenavPieces: all('.ge-nav-piece', sidenav).length > 3,
        buttonText: one('.dropdown-toggle .ge-pane-label', box) ? one('.dropdown-toggle .ge-pane-label', box).textContent : null,
    };
    one(':scope > .ge-container-drawer .ge-nav-add', box).click();
    all('.ge-nav-picker a')[0].click();
    result.kinds = kinds.slice();
    result.items = all('ul.dropdown-menu > li', box).length;
    return result;
`;

async function orderTests(t, page) {
    var navbarFirst = await page.eval(ORDER_CHECKS);
    t.check('AC-56 with the navbar and the sidenav loaded before the dropdown, the three are edited: the items of the dropdown are pieces with a drawer, and adding one says nav-menu-item',
        navbarFirst.itemPieces === 2 && navbarFirst.navbarPieces && navbarFirst.sidenavPieces && navbarFirst.buttonText === 'Dropdown' &&
        navbarFirst.kinds.indexOf('nav-menu-item') !== -1 && navbarFirst.items === 3, navbarFirst);

    await page.drag('#first > .ge-tools-drawer .ge-move', '#second', { yRatio: 0.9, steps: 16 });
    var sorted = await page.eval(`return all('ul.dropdown-menu > li', one('#myGrid [data-ge-container="dropdown"]')).map(function(li) { return li.id; }).join();`);
    t.check('AC-56 and an item of the dropdown is dragged to another place of its menu', /^second,first/.test(sorted), sorted);

    var first = await t.page(DROPDOWN_FIRST, 'window.GridEditor');
    await first.eval(HELPERS);
    await first.send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 2400, deviceScaleFactor: 1, mobile: false });
    var dropdownFirst = await first.eval(ORDER_CHECKS);
    t.check('AC-57 with the dropdown loaded before the navbar and the sidenav, the three are edited, as in AC-56',
        dropdownFirst.itemPieces === 2 && dropdownFirst.navbarPieces && dropdownFirst.sidenavPieces && dropdownFirst.buttonText === 'Dropdown' &&
        dropdownFirst.kinds.indexOf('nav-menu-item') !== -1 && dropdownFirst.items === 3, dropdownFirst);

    await first.drag('#first > .ge-tools-drawer .ge-move', '#second', { yRatio: 0.9, steps: 16 });
    var sortedFirst = await first.eval(`return all('ul.dropdown-menu > li', one('#myGrid [data-ge-container="dropdown"]')).map(function(li) { return li.id; }).join();`);
    t.check('AC-57 and its items are dragged as well', /^second,first/.test(sortedFirst), sortedFirst);

    var without = await t.page(NO_DROPDOWN, 'window.GridEditor');
    await without.eval(HELPERS);
    var absent = await without.eval(`
        document.querySelector('#myGrid').innerHTML = '<div class="row"><div class="column col-12" id="col"></div></div>';
        window.ge = GridEditor.create('#myGrid', { plugins: ['navbar', 'sidenav'], confirm_delete: false });
        const navbar = ge.createContainer('navbar', { appendTo: '#col' });
        const sidenav = ge.createContainer('sidenav', { appendTo: '#col' });
        return {
            registered: Object.keys(GridEditor.containers).join(), button: all('.ge-addContainerGroup a[data-ge-container-type="dropdown"]').length,
            navbar: all('.ge-nav-piece', navbar).length > 3, sidenav: all('.ge-nav-piece', sidenav).length > 3,
            zone: (function() {
                one(':scope > .ge-container-drawer .ge-nav-add', navbar).click();
                all('.ge-nav-picker a')[2].click();
                const zone = one('[data-ge-nav="zone"]', navbar);
                return !!zone && !!ge.createRow([12], { appendTo: zone });
            })(),
        };
    `);
    t.check('AC-58 on a page without the dropdown plugin the toolbar has no Dropdown button, and the navbar and sidenav are edited as in 9.3.0',
        absent.registered.indexOf('dropdown') === -1 && absent.button === 0 && absent.navbar && absent.sidenav && absent.zone, absent);

    var errors = page.errors().concat(first.errors(), without.errors());
    t.check('the loading order tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

/** The history plugin comes in the page when a test asks, as test/history.js does. */
var HISTORY = `
    await new Promise(function(resolve) {
        const script = document.createElement('script');
        script.src = '../../dist/plugins/grideditor.history.js';
        script.onload = resolve;
        document.head.appendChild(script);
    });
    window.begin = async function(create) {
        if (window.fixture.editor()) { window.fixture.teardown(); }
        grid().innerHTML = '<div class="row"><div class="column col-12" id="c1"></div></div>';
        window.ge = window.fixture.init({
            plugins: window.fixture.plugins(['dropdown', 'history']), history: { delay: 50 }, confirm_delete: false,
        });
        ge.createContainer('dropdown', Object.assign({ appendTo: '#c1' }, create || {}));
        await wait(150);
    };
    window.sec = function() {
        one(':scope > .ge-tools-drawer .ge-settings', one('#myGrid [data-ge-container="dropdown"]')).click();
        return all('.ge-settings-body [data-ge-plugin="dropdown"]').pop();
    };
    window.option = function(section, name) {
        return one('[data-ge-nav-option="' + name + '"] select, [data-ge-nav-option="' + name + '"] input', section);
    };
    window.change = function(input, value) {
        if (input.type === 'checkbox') { input.checked = value; } else { input.value = value; }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    window.box = function() { return one('#myGrid [data-ge-container="dropdown"]'); };
    window.shape = function() {
        const root = snap();
        const container = one('[data-ge-container="dropdown"]', root);
        return container.outerHTML;
    };
    return true;
`;

async function undoTests(t, page) {
    await page.eval(HISTORY);

    var menu = await page.eval(`
        await begin();
        const original = shape();
        const section = sec();
        const shown = new Promise(function(resolve) { document.addEventListener('shown.bs.modal', resolve, { once: true }); });
        change(option(section, 'menu'), 'content');
        await shown;
        const hidden = new Promise(function(resolve) { document.addEventListener('hidden.bs.modal', resolve, { once: true }); });
        one('.ge-confirm .ge-confirm-ok').click();
        await hidden;
        await wait(250);
        const changed = shape();
        const undone = ge.undo();
        await wait(100);
        const after = shape();
        const select = option(sec(), 'menu').value;
        const redone = ge.redo();
        await wait(100);
        return { changed: changed !== original, undone: undone, back: after === original, select: select, redone: redone, again: shape() === changed };
    `);
    t.check('AC-59 undoing a change of the menu brings back the menu, with its items, and the select on Items',
        menu.changed && menu.undone && menu.back && menu.select === 'items', menu);
    t.check('AC-60 redoing it brings back the menu of free content', menu.redone && menu.again, menu);

    var split = await page.eval(`
        await begin({ style: 'success', size: 'lg', direction: 'up' });
        const original = shape();
        change(option(sec(), 'split'), true);
        await wait(250);
        const changed = shape();
        ge.undo();
        await wait(100);
        const toggles = all('.btn', box()).length;
        return { changed: changed !== original, back: shape() === original, toggles: toggles, text: one('.dropdown-toggle', box()).textContent };
    `);
    t.check('AC-61 undoing Split gives back a single toggle with the text, style, size, direction and menu it had',
        split.changed && split.back && split.toggles === 1 && split.text === 'Dropdown', split);

    var direction = await page.eval(`
        await begin();
        const original = shape();
        change(option(sec(), 'direction'), 'start');
        await wait(250);
        const changed = shape();
        ge.undo();
        await wait(100);
        return { changed: changed !== original, back: shape() === original, wrap: one('.dropdown', box()) !== null };
    `);
    t.check('AC-62 undoing a change of direction gives back the direction it had, with its markup', direction.changed && direction.back && direction.wrap, direction);

    var errors = page.errors();
    t.check('the undo tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

module.exports = {
    name: 'dropdownplace',
    description: 'the dropdown plugin: what it takes and is taken by, drags, loading order, undo',
    run: async function(t) {
        var page = await start(t);

        await refusalTests(t, page);
        await dragTests(t, page);
        await orderTests(t, page);

        var undoPage = await start(t);
        await undoTests(t, undoPage);
    },
};

if (require.main === module) {
    require('./run').main(['dropdownplace']);
}
