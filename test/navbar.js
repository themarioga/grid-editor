/**
 * Browser tests for the navbar plugin (spec navbar): the markup it makes and
 * its options, the canvas it is edited on, its pieces and their settings
 * panels, what moves and what does not, and what getHtml gives, opened with
 * Bootstrap's own javascript.
 *
 * Each check names the acceptance criteria it covers. The sidenav is
 * test/sidenav.js; copy and paste is test/clipboard.js; the core's accepts,
 * place and makeLabelEditable are test/containers.js and test/sections.js.
 *
 * Runs against the built files in `dist`, so run `npm run build` first if you
 * changed anything under `src`.
 */

var fs = require('fs');
var path = require('path');

var FIXTURE = '/test/fixtures/grid.html?init=manual';

/** An image that needs no request, so a test that gives a brand one stays free of 404s. */
var LOGO = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E';

var HELPERS = `
    window.LOGO = ${JSON.stringify(LOGO)};
    await new Promise(function(resolve) {
        const script = document.createElement('script');
        script.src = '../../dist/plugins/grideditor.history.js';
        script.onload = resolve;
        document.head.appendChild(script);
    });

    window.handle = null;
    GridEditor.features.zzhandle = function(h) { window.handle = h; return {}; };
    GridEditor.features.zzhandle.always = true;

    window.warnings = [];
    const warn = console.warn;
    console.warn = function() { window.warnings.push(Array.prototype.join.call(arguments, ' ')); warn.apply(console, arguments); };

    window.all = function(selector, root) { return Array.from((root || document).querySelectorAll(selector)); };
    window.one = function(selector, root) { return (root || document).querySelector(selector); };
    window.ge = function() { return window.fixture.editor(); };
    window.grid = function() { return one('#myGrid'); };
    window.column = function(n) { return all('#myGrid > .row > .column')[n || 0]; };
    window.nb = function(n) { return all('#myGrid [data-ge-container="navbar"]')[n || 0]; };
    window.parse = function(html) { const holder = document.createElement('div'); holder.innerHTML = html; return holder; };
    window.exported = function() { return parse(ge().getHtml()); };
    window.wait = function(ms) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); };
    window.until = async function(test, ms) {
        const end = Date.now() + (ms || 3000);
        while (Date.now() < end) { if (test()) { return true; } await wait(25); }
        return !!test();
    };
    window.visible = function(node) { return getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 0; };
    window.kids = function(node, selector) {
        return Array.from(node.children).filter(function(child) { return !selector || child.matches(selector); });
    };
    window.attributes = function(node) {
        return Array.from(node.attributes).map(function(each) { return each.name + '=' + each.value; }).sort().join(' ');
    };

    /** A fresh editor on one column; a navbar in it unless create is false. */
    window.start = function(settings, create, html) {
        if (ge()) { window.fixture.teardown(); }
        window.warnings = [];
        grid().innerHTML = '<div class="row"><div class="column col-12">' + (html || '') + '</div></div>' +
            '<div class="row"><div class="column col-12"></div></div>';
        window.fixture.init(Object.assign({
            plugins: window.fixture.plugins(['navbar', 'sidenav', 'tabs', 'clipboard', 'history']),
            confirm_delete: false,
            history: { delay: 20 },
        }, settings || {}));
        if (!html && create !== false) {
            ge().createContainer('navbar', Object.assign({ appendTo: column() }, create || {}));
        }
    };

    /** The section a gear opens: a piece's is the nav feature's, the navbar's own is the navbar plugin's. */
    window.gear = function(node) {
        one(':scope > .ge-tools-drawer .ge-settings', node).click();
        return one('.ge-settings-body [data-ge-plugin="' + (node.matches('[data-ge-container]') ? 'navbar' : 'nav') + '"]');
    };
    window.option = function(section, name) {
        return one('[data-ge-nav-option="' + name + '"] select, [data-ge-nav-option="' + name + '"] input', section);
    };
    window.change = function(input, value) {
        if (input.type === 'checkbox') { input.checked = value; } else { input.value = value; }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    window.link = function(n) { return all('#myGrid [data-ge-container="navbar"] .ge-nav-link')[n || 0]; };
    window.anchor = function(piece) { return one(':scope > a', piece); };
    window.press = function(selector) {
        const eye = one('.ge-mainControls .gm-preview');
        eye.dispatchEvent(new MouseEvent('mouseenter'));
        eye.click();
        eye.dispatchEvent(new MouseEvent('mouseleave'));
    };
    /** A label renamed where it stands, as a double click, typing and leaving it do. */
    window.rename = function(label, text) {
        label.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        label.textContent = text;
        label.dispatchEvent(new FocusEvent('blur'));
    };
    window.remove = async function(node) {
        one(':scope > .ge-tools-drawer .ge-delete-pane', node).click();
        return until(function() { return !document.body.contains(node); });
    };
    window.pickFrom = function(tool, index) {
        tool.click();
        all('.ge-nav-picker a')[index].click();
    };
    return true;
`;

async function start(t) {
    var page = await t.page(FIXTURE, 'window.fixture');
    await page.eval(HELPERS);
    return page;
}

async function creationTests(t, page) {
    var offered = await page.eval(`
        start({ toolbar_groups: true }, false);
        const inGroup = [];
        all('.ge-toolbar-groups [data-ge-group]').forEach(function(tab) {
            tab.click();
            if (tab.getAttribute('data-ge-group') === 'content') {
                all('.ge-toolbar-start [data-ge-toolbar]').filter(visible).forEach(function(b) {
                    inGroup.push(b.getAttribute('data-ge-container-type'));
                });
            }
        });
        return { navbar: typeof GridEditor.containers.navbar, sidenav: typeof GridEditor.containers.sidenav, content: inGroup };
    `);
    t.check('AC-01 the toolbar offers Navbar and Sidebar in the content group, and both are registered',
        offered.navbar === 'function' && offered.sidenav === 'function' &&
        offered.content.indexOf('navbar') !== -1 && offered.content.indexOf('sidenav') !== -1, offered);

    var made = await page.eval(`
        start();
        const root = exported();
        const nav = one('[data-ge-container="navbar"] > nav', root);
        const wrap = one(':scope > div', nav);
        const area = one(':scope > .navbar-collapse', wrap);
        const toggler = one(':scope > .navbar-toggler', wrap);
        return {
            nav: nav.className,
            wrap: wrap.className,
            brand: one(':scope > .navbar-brand', wrap).outerHTML,
            areaClass: area.className,
            id: area.id,
            target: toggler.getAttribute('data-bs-target'),
            controls: toggler.getAttribute('aria-controls'),
            toggle: toggler.getAttribute('data-bs-toggle'),
            label: toggler.getAttribute('aria-label'),
            list: one(':scope > ul.navbar-nav', area).children.length,
            links: all(':scope > ul.navbar-nav > li.nav-item > a.nav-link:not(.dropdown-toggle)', area).length,
            menu: all('.dropdown-menu > li > a.dropdown-item', area).length,
            toggleRole: one('.dropdown-toggle', area).getAttribute('data-bs-toggle'),
        };
    `);
    t.check('AC-02 the default navbar is Bootstrap\'s: expand-lg, a brand, a collapse whose id the toggler points at, a list with two links and a dropdown with two items',
        made.nav === 'navbar navbar-expand-lg bg-body-tertiary' && made.wrap === 'container-fluid' &&
        made.brand === '<a class="navbar-brand" href="#">Brand</a>' && made.areaClass === 'collapse navbar-collapse' &&
        /^ge-navbar-/.test(made.id) && made.target === '#' + made.id && made.controls === made.id &&
        made.toggle === 'collapse' && made.label === 'Toggle navigation' && made.list === 3 && made.links === 2 &&
        made.menu === 2 && made.toggleRole === 'dropdown', made);

    var full = await page.eval(`
        start({}, { expand: 'md', collapse: 'offcanvas', offcanvas_placement: 'start', bg: 'dark', theme: 'dark', position: 'fixed-top', width: 'fixed' });
        const root = exported();
        const container = one('[data-ge-container="navbar"]', root);
        const nav = one(':scope > nav', container);
        const wrap = one(':scope > div', nav);
        const panel = one(':scope > .offcanvas', wrap);
        return {
            container: container.className,
            nav: nav.className,
            theme: nav.getAttribute('data-bs-theme'),
            wrap: wrap.className,
            panel: panel.className,
            header: !!one(':scope > .offcanvas-header', panel),
            bodyHasList: !!one(':scope > .offcanvas-body > ul.navbar-nav', panel),
            toggle: one(':scope > .navbar-toggler', wrap).getAttribute('data-bs-toggle'),
        };
    `);
    t.check('AC-04 every option written together makes the navbar it names, with the pieces in the offcanvas body',
        full.container === 'fixed-top' && full.nav.split(' ').indexOf('navbar-expand-md') !== -1 &&
        full.nav.split(' ').indexOf('bg-dark') !== -1 && full.theme === 'dark' && full.wrap === 'container' &&
        full.panel === 'offcanvas offcanvas-start' && full.header && full.bodyHasList && full.toggle === 'offcanvas', full);

    var expand = await page.eval(`
        start({}, { expand: false });
        const never = one('[data-ge-container="navbar"] > nav', exported()).className;
        start({}, { expand: true });
        const always = one('[data-ge-container="navbar"] > nav', exported()).className;
        return { never: never, always: always };
    `);
    t.check('AC-05 expand false leaves no navbar-expand class', !/navbar-expand/.test(expand.never), expand);
    t.check('AC-06 expand true makes navbar-expand', expand.always.split(' ').indexOf('navbar-expand') !== -1, expand);

    var invalid = await page.eval(`
        start({}, { expand: 'xs' });
        return { nav: one('[data-ge-container="navbar"] > nav', exported()).className, warnings: warnings.slice() };
    `);
    t.check('AC-07 an expand the navbar does not take warns, naming it, and uses lg',
        /navbar-expand-lg/.test(invalid.nav) && invalid.warnings.some(function(w) { return /expand/.test(w) && /xs/.test(w); }), invalid);

    var priority = await page.eval(`
        start({ navbar: { bg: 'primary', expand: 'sm' } }, { expand: 'xl' });
        const nav = one('[data-ge-container="navbar"] > nav', exported()).className.split(' ');
        return nav;
    `);
    t.check('AC-08 the call wins over the setting, and what the call leaves out comes from the setting',
        priority.indexOf('navbar-expand-xl') !== -1 && priority.indexOf('bg-primary') !== -1 &&
        priority.indexOf('navbar-expand-sm') === -1, priority);

    var literal = await page.eval(`
        start({}, { brand: '<b>x</b>' });
        const brand = one('.navbar-brand', exported());
        return { text: brand.textContent, bold: !!one('b', brand) };
    `);
    t.check('AC-43 the brand is text, never markup', literal.text === '<b>x</b>' && !literal.bold, literal);

    var noBrand = await page.eval(`
        start({}, { brand: false });
        const wrap = one('[data-ge-container="navbar"] > nav > div', exported());
        return { brand: !!one('.navbar-brand', wrap), first: wrap.firstElementChild.className };
    `);
    t.check('AC-55 without a brand the toggler is the first child of the container',
        !noBrand.brand && /navbar-toggler/.test(noBrand.first), noBrand);

    var placement = await page.eval(`
        start({}, { offcanvas_placement: 'start' });
        const before = /offcanvas-start/.test(ge().getHtml());
        const section = gear(nb());
        change(option(section, 'collapse'), 'offcanvas');
        await until(function() { return !!one('#myGrid .offcanvas'); });
        return { before: before, after: one('#myGrid [data-ge-container="navbar"] .offcanvas').className };
    `);
    t.check('AC-99 an offcanvas side with the navbar not folding in one is not kept: going to offcanvas later uses the end',
        !placement.before && /offcanvas-end/.test(placement.after), placement);

    var plain = await page.eval(`
        start({}, { collapse: false });
        const wrap = one('[data-ge-container="navbar"] > nav > div', exported());
        return {
            toggler: !!one('.navbar-toggler', wrap), collapse: !!one('.navbar-collapse, .offcanvas', wrap),
            list: !!one(':scope > ul.navbar-nav', wrap), brandFirst: /navbar-brand/.test(wrap.firstElementChild.className),
        };
    `);
    t.check('AC-119 collapse false has no toggler and no area: the list is a child of the container, after the brand',
        !plain.toggler && !plain.collapse && plain.list && plain.brandFirst, plain);

    var errors = page.errors();
    t.check('the creation tests logged no errors', errors.length === 0, errors.slice(0, 5));
}


async function canvasTests(t, page) {
    var clicks = await page.eval(`
        start();
        const anchors = all('#myGrid [data-ge-container="navbar"] a.nav-link, #myGrid .dropdown-item');
        anchors[0].setAttribute('href', '/contacto');
        anchors[1].setAttribute('href', '#');
        anchors[2].setAttribute('target', '_blank');
        const before = location.href;
        const prevented = [];
        window.addEventListener('click', function(e) {
            if (e.target.closest && e.target.closest('#myGrid [data-ge-container="navbar"]') && e.target.closest('a')) {
                prevented.push(e.defaultPrevented);
            }
        });
        const toggler = one('#myGrid .navbar-toggler');
        toggler.click();
        anchors.forEach(function(a) { if (a.closest('.ge-tools-drawer') === null) { a.click(); } });
        await wait(450);
        return {
            moved: location.href !== before,
            areaShown: one('#myGrid .navbar-collapse').classList.contains('show'),
            menuShown: one('#myGrid .dropdown-menu').classList.contains('show'),
            allPrevented: prevented.length > 0 && prevented.every(Boolean),
            togglers: all('#myGrid [data-bs-toggle]').length,
        };
    `);
    t.check('AC-13 in the canvas no toggle opens and no link goes anywhere, a new tab included',
        !clicks.moved && !clicks.areaShown && !clicks.menuShown && clicks.allPrevented && clicks.togglers === 0, clicks);

    var exportedHtml = await page.eval(`
        start();
        const html = ge().getHtml();
        const classes = all('[class]', parse(html)).map(function(node) { return node.getAttribute('class'); }).join(' ');
        return {
            toggles: (html.match(/data-bs-toggle=/g) || []).length,
            marks: /\\bge-(nav|navbar|sidenav)/.test(classes),
            layout: /data-ge-navbar-layout/.test(html),
        };
    `);
    t.check('AC-15 getHtml has Bootstrap\'s toggles on the toggler and the dropdown, and none of the editor\'s classes',
        exportedHtml.toggles === 2 && !exportedHtml.marks && !exportedHtml.layout, exportedHtml);

    await page.send('Emulation.setDeviceMetricsOverride', { width: 400, height: 800, deviceScaleFactor: 1, mobile: false });
    var narrow = await page.eval(`
        start({}, { expand: 'lg' });
        await wait(50);
        const container = nb();
        const toggler = one('.navbar-toggler', container);
        const area = one('.navbar-collapse', container);
        const brand = one('.navbar-brand', container);
        return {
            toggler: getComputedStyle(toggler).display,
            area: getComputedStyle(area).display,
            below: area.getBoundingClientRect().top >= brand.getBoundingClientRect().bottom - 1,
            direction: getComputedStyle(one('.navbar-nav', area)).flexDirection,
        };
    `);
    t.check('AC-14 with a window that folds it, the canvas shows the toggler and the folding part open, its pieces stacked below the brand',
        narrow.toggler !== 'none' && narrow.area !== 'none' && narrow.below && narrow.direction === 'column', narrow);

    var shown = await page.eval(`
        start({}, { expand: 'md' });
        const root = document.createElement('div');
        root.id = 'published';
        root.innerHTML = ge().getHtml();
        document.body.appendChild(root);
        const toggler = one('.navbar-toggler', root);
        const area = one('.navbar-collapse', root);
        const menu = one('.dropdown-menu', root);
        toggler.click();
        const opened = await until(function() { return area.classList.contains('show'); });
        one('.dropdown-toggle', root).click();
        const menuOpened = await until(function() { return menu.classList.contains('show'); });
        root.remove();
        return { opened: opened, menuOpened: menuOpened };
    `);
    t.check('AC-16 the exported markup folds and opens with Bootstrap\'s javascript: the toggler shows the part that folds, the dropdown its menu',
        shown.opened && shown.menuOpened, shown);

    var narrowView = await page.eval(`
        start({}, { expand: 'md' });
        const toggler = one('#myGrid .navbar-toggler');
        const out = { all: getComputedStyle(toggler).display, exported: /data-ge-navbar-layout/.test(ge().getHtml()) };
        all('[data-ge-view]').forEach(function(b) { if (b.getAttribute('data-ge-view') === 'md') { b.click(); } });
        out.md = getComputedStyle(toggler).display;
        all('[data-ge-view]').forEach(function(b) { if (b.getAttribute('data-ge-view') === 'all') { b.click(); } });
        out.exportedInView = /data-ge-navbar-layout/.test(ge().getHtml());
        return out;
    `);
    await page.send('Emulation.clearDeviceMetricsOverride');
    t.check('AC-54 in the all view the window decides, and getHtml has no layout mark in any view',
        narrowView.all !== 'none' && !narrowView.exported && !narrowView.exportedInView, narrowView);

    var views = await page.eval(`
        start({}, { expand: 'md' });
        const toggler = one('#myGrid .navbar-toggler');
        const list = one('#myGrid .navbar-nav');
        const view = function(key) {
            all('[data-ge-view]').forEach(function(b) { if (b.getAttribute('data-ge-view') === key) { b.click(); } });
            return { toggler: getComputedStyle(toggler).display, direction: getComputedStyle(list).flexDirection };
        };
        return { sm: view('sm'), md: view('md'), lg: view('lg') };
    `);
    t.check('AC-51 a view below the breakpoint shows the toggler and the pieces stacked',
        views.sm.toggler !== 'none' && views.sm.direction === 'column', views);
    t.check('AC-52 the view at the breakpoint shows no toggler and the pieces in a row',
        views.md.toggler === 'none' && views.md.direction === 'row', views);
    t.check('AC-53 a view above the breakpoint is the same as at it',
        views.lg.toggler === 'none' && views.lg.direction === 'row', views);

    var offcanvasViews = await page.eval(`
        start({}, { expand: 'md', collapse: 'offcanvas' });
        const panel = one('#myGrid .offcanvas');
        const header = one(':scope > .offcanvas-header', panel);
        const view = function(key) {
            all('[data-ge-view]').forEach(function(b) { if (b.getAttribute('data-ge-view') === key) { b.click(); } });
            return { position: getComputedStyle(panel).position, header: getComputedStyle(header).display, direction: getComputedStyle(one('.navbar-nav', panel)).flexDirection };
        };
        return { sm: view('sm'), md: view('md') };
    `);
    t.check('AC-117 an offcanvas is a block in place with its header in a view that folds it, and plain content in a view that expands it',
        offcanvasViews.sm.position !== 'fixed' && offcanvasViews.sm.header !== 'none' && offcanvasViews.sm.direction === 'column' &&
        offcanvasViews.md.header === 'none' && offcanvasViews.md.direction === 'row', offcanvasViews);

    var menu = await page.eval(`
        start();
        const toggle = one('#myGrid .dropdown-toggle');
        const menu = one('#myGrid .dropdown-menu');
        const style = getComputedStyle(menu);
        return {
            display: style.display, position: style.position,
            below: menu.getBoundingClientRect().top >= toggle.getBoundingClientRect().bottom - 1,
        };
    `);
    t.check('AC-17 a dropdown\'s menu is shown, static, below its button', menu.display !== 'none' && menu.position === 'static' && menu.below, menu);

    var fold = await page.eval(`
        start();
        const dropdown = one('#myGrid .ge-nav-dropdown');
        const menu = one('.dropdown-menu', dropdown);
        const tool = one(':scope > .ge-tools-drawer .ge-nav-fold', dropdown);
        const seen = [visible(menu)];
        tool.click();
        seen.push(visible(menu));
        const exportedFolded = /ge-nav-folded/.test(ge().getHtml({ keepEditing: true }));
        tool.click();
        seen.push(visible(menu));
        return { seen: seen, exportedFolded: exportedFolded, html: /ge-nav-folded/.test(ge().getHtml()) };
    `);
    t.check('AC-18 the fold tool hides the menu and shows it again, and neither reaches getHtml',
        fold.seen.join() === 'true,false,true' && !fold.exportedFolded && !fold.html, fold);

    var fixed = await page.eval(`
        start({}, { position: 'fixed-top' });
        const container = nb();
        return { position: getComputedStyle(container).position, inColumn: container.parentElement === column() };
    `);
    t.check('AC-40 a navbar that Bootstrap would fix to the window stays in its place in the column',
        fixed.position !== 'fixed' && fixed.inColumn, fixed);

    var preview = await page.eval(`
        start({}, { expand: 'md' });
        const before = ge().getHtml({ keepEditing: true });
        const toggle = one('#myGrid .dropdown-toggle');
        const menu = one('#myGrid .dropdown-menu');
        press();
        const pressed = !grid().classList.contains('ge-editing');
        toggle.click();
        const opened = await until(function() { return menu.classList.contains('show'); });
        press();
        const closed = await until(function() { return !menu.classList.contains('show'); });
        await wait(100);
        return { pressed: pressed, opened: opened, closed: closed, same: ge().getHtml({ keepEditing: true }) === before };
    `);
    t.check('AC-41 with the preview pressed a dropdown opens with Bootstrap, and let go it closes and the markup is as it was',
        preview.pressed && preview.opened && preview.closed && preview.same, preview);

    var previewLinks = await page.eval(`
        start({}, { expand: 'md' });
        const anchors = all('#myGrid .nav-link:not(.dropdown-toggle)');
        anchors[0].setAttribute('href', '/contacto');
        anchors[1].setAttribute('href', '#');
        const before = location.href;
        const menu = one('#myGrid .dropdown-menu');
        press();
        anchors.forEach(function(a) { a.click(); });
        one('#myGrid .dropdown-toggle').click();
        const opened = await until(function() { return menu.classList.contains('show'); });
        const stayed = location.href === before;
        press();
        await until(function() { return !menu.classList.contains('show'); });
        return { stayed: stayed, opened: opened };
    `);
    t.check('AC-109 with the preview pressed a link goes nowhere and a dropdown\'s menu opens',
        previewLinks.stayed && previewLinks.opened, previewLinks);

    var collapsedPreview = await page.eval(`
        start({}, { expand: 'md' });
        all('[data-ge-view]').forEach(function(b) { if (b.getAttribute('data-ge-view') === 'sm') { b.click(); } });
        const toggler = one('#myGrid .navbar-toggler');
        const area = one('#myGrid .navbar-collapse');
        press();
        const visibleToggler = getComputedStyle(toggler).display !== 'none';
        const closedAtFirst = !area.classList.contains('show') && getComputedStyle(area).display === 'none';
        toggler.click();
        const opened = await until(function() { return area.classList.contains('show'); });
        toggler.click();
        const closed = await until(function() { return !area.classList.contains('show') && getComputedStyle(area).display === 'none'; });
        press();
        all('[data-ge-view]').forEach(function(b) { if (b.getAttribute('data-ge-view') === 'all') { b.click(); } });
        return { visibleToggler: visibleToggler, closedAtFirst: closedAtFirst, opened: opened, closed: closed };
    `);
    t.check('AC-118 pressed, in a view that folds the navbar, the toggler shows and hides the part that folds',
        collapsedPreview.visibleToggler && collapsedPreview.closedAtFirst && collapsedPreview.opened && collapsedPreview.closed, collapsedPreview);

    var errors = page.errors();
    t.check('the canvas tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function panelTests(t, page) {
    var link = await page.eval(`
        start();
        const piece = link(0);
        const section = gear(piece);
        change(option(section, 'href'), '/contacto');
        change(option(section, 'active'), true);
        const a = anchor(piece);
        const on = { cls: a.className, current: a.getAttribute('aria-current'), href: a.getAttribute('href'), html: one('.nav-link.active', exported()).outerHTML };
        change(option(section, 'active'), false);
        return { on: on, off: { cls: a.className, current: a.getAttribute('aria-current') } };
    `);
    t.check('AC-19 a link with a URL and Active is an nav-link with active and aria-current',
        link.on.html === '<a class="nav-link active" href="/contacto" aria-current="page">Link</a>' || (link.on.cls === 'nav-link active' && link.on.current === 'page' && link.on.href === '/contacto'), link);
    t.check('AC-20 unchecking Active takes off the class and the attribute', link.off.cls === 'nav-link' && link.off.current === null, link);

    var flags = await page.eval(`
        start();
        const a = anchor(link(0));
        const section = gear(link(0));
        change(option(section, 'disabled'), true);
        change(option(section, 'new_tab'), true);
        const on = { cls: a.className, aria: a.getAttribute('aria-disabled'), target: a.getAttribute('target'), rel: a.getAttribute('rel') };
        change(option(section, 'disabled'), false);
        change(option(section, 'new_tab'), false);
        return { on: on, off: attributes(a) };
    `);
    t.check('AC-26 Disabled and New tab write disabled, aria-disabled, target and rel, and unchecked leave none',
        flags.on.cls === 'nav-link disabled' && flags.on.aria === 'true' && flags.on.target === '_blank' && flags.on.rel === 'noopener' &&
        !/disabled|target|rel=/.test(flags.off), flags);

    var exclusive = await page.eval(`
        start();
        const first = link(0), second = link(1);
        change(option(gear(first), 'active'), true);
        const item = all('#myGrid .ge-nav-menu-item')[0];
        change(option(gear(item), 'active'), true);
        return {
            first: anchor(first).className, item: anchor(item).className, itemCurrent: anchor(item).getAttribute('aria-current'),
            firstCurrent: anchor(first).getAttribute('aria-current'),
        };
    `);
    t.check('AC-49 marking a link Active takes the mark off any other link or menu item of the navbar',
        exclusive.first === 'nav-link' && exclusive.firstCurrent === null && /active/.test(exclusive.item) && exclusive.itemCurrent === 'page', exclusive);

    var hostile = await page.eval(`
        start();
        const section = gear(link(0));
        const scheme = 'java' + 'script:alert(1)';
        change(option(section, 'href'), scheme);
        return { scheme: scheme, href: anchor(link(0)).getAttribute('href'), warnings: warnings.filter(function(w) { return !/history/.test(w); }) };
    `);
    t.check('AC-50 a javascript: href is written as typed, with no warning', hostile.href === hostile.scheme && hostile.warnings.length === 0, hostile);

    var browse = await page.eval(`
        start({ navbar: { browse: function(done, field) { window.told = { property: field.property, value: field.value, tag: field.node.tagName, same: field.node === anchor(link(0)) }; done('/a'); } } });
        const section = gear(link(0));
        one('[data-ge-nav-option="href"] .ge-nav-browse', section).click();
        return { told: window.told, href: anchor(link(0)).getAttribute('href') };
    `);
    t.check('AC-21 Browse tells the host the link, the field and its value, and the answer is the href',
        browse.told.property === 'href' && browse.told.value === '#' && browse.told.same && browse.href === '/a', browse);

    var first = await page.eval(`
        start({ navbar: { browse: function(done) { done('/a'); return Promise.resolve('/b'); } } });
        one('[data-ge-nav-option="href"] .ge-nav-browse', gear(link(0))).click();
        await wait(50);
        return anchor(link(0)).getAttribute('href');
    `);
    t.check('AC-22 of two answers, done and the promise, the first counts', first === '/a', first);

    var notText = await page.eval(`
        start({ navbar: { browse: function(done) { done(42); } } });
        one('[data-ge-nav-option="href"] .ge-nav-browse', gear(link(0))).click();
        return { href: anchor(link(0)).getAttribute('href'), warned: warnings.some(function(w) { return /number/.test(w); }) };
    `);
    t.check('AC-23 an answer that is not text warns and leaves the href', notText.href === '#' && notText.warned, notText);

    var nothing = await page.eval(`
        const results = [];
        for (const answer of [null, '  ']) {
            start({ navbar: { browse: function(done) { done(answer); } } });
            one('[data-ge-nav-option="href"] .ge-nav-browse', gear(link(0))).click();
            results.push([anchor(link(0)).getAttribute('href'), warnings.filter(function(w) { return !/history/.test(w); }).length]);
        }
        return results;
    `);
    t.check('AC-24 null and blank answers leave the href and say nothing', JSON.stringify(nothing) === '[["#",0],["#",0]]', nothing);

    var plainField = await page.eval(`
        start();
        const section = gear(link(0));
        return { url: !!option(section, 'href'), browse: !!one('.ge-nav-browse', section) };
    `);
    t.check('AC-25 without browse the panel has the URL field and no Browse button', plainField.url && !plainField.browse, plainField);

    var trimmed = await page.eval(`
        start({ navbar: { browse: function(done) { done('  /a  '); } } });
        one('[data-ge-nav-option="href"] .ge-nav-browse', gear(link(0))).click();
        return anchor(link(0)).getAttribute('href');
    `);
    t.check('AC-68 the URL a browse gives is trimmed', trimmed === '/a', trimmed);

    var rejected = await page.eval(`
        window.rejections = [];
        window.addEventListener('unhandledrejection', function(e) { window.rejections.push(String(e.reason && e.reason.message)); e.preventDefault(); });
        start({ navbar: { browse: function() { return Promise.reject(new Error('host failed')); } } });
        one('[data-ge-nav-option="href"] .ge-nav-browse', gear(link(0))).click();
        await wait(100);
        return { href: anchor(link(0)).getAttribute('href'), rejections: window.rejections };
    `);
    t.check('AC-69 a rejected promise leaves the href, and the plugin does not catch the error',
        rejected.href === '#' && rejected.rejections.indexOf('host failed') !== -1, rejected);

    var brandBrowse = await page.eval(`
        const told = [];
        start({ navbar: { browse: function(done, field) { told.push({ property: field.property, value: field.value, tag: field.node.tagName }); } } });
        const brand = one('#myGrid .ge-nav-brand');
        const section = gear(brand);
        one('[data-ge-nav-option="image"] .ge-nav-browse', section).click();
        change(option(section, 'image'), window.LOGO);
        one('[data-ge-nav-option="image"] .ge-nav-browse', section).click();
        return told;
    `);
    t.check('AC-70 browsing the brand\'s image tells the host the brand, then the img with its src',
        brandBrowse[0].property === 'src' && brandBrowse[0].value === '' && brandBrowse[0].tag === 'A' &&
        brandBrowse[1].value === LOGO && brandBrowse[1].tag === 'IMG', brandBrowse);

    var english = await page.eval(`
        start({ navbar: { browse: function() {} }, locale: 'en' });
        const section = gear(link(0));
        return one('.ge-nav-browse', section).getAttribute('title');
    `);
    t.check('AC-101 without the inline-style plugin the Browse button is titled in the locale', english === 'Browse…', english);

    var items = await page.eval(`
        start();
        const dropdown = one('#myGrid .ge-nav-dropdown');
        const add = one(':scope > .ge-tools-drawer .ge-nav-add', dropdown);
        pickFrom(add, 1);
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#myGrid .ge-nav-dropdown')), 2);
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#myGrid .ge-nav-dropdown')), 3);
        const menu = one('.dropdown-menu', one('[data-ge-container="navbar"]', exported()));
        return Array.from(menu.children).slice(2).map(function(li) { return li.innerHTML; });
    `);
    t.check('AC-27 a dropdown takes a divider, a header and a text, in Bootstrap\'s markup',
        items.length === 3 && items[0] === '<hr class="dropdown-divider">' && /^<h6 class="dropdown-header">/.test(items[1]) &&
        /^<span class="dropdown-item-text">/.test(items[2]), items);

    var align = await page.eval(`
        start();
        const list = one('#myGrid .ge-nav-list');
        const section = gear(list);
        change(option(section, 'align'), 'end');
        const end = list.className;
        change(option(section, 'align'), 'center');
        return { end: end, center: list.className };
    `);
    t.check('AC-30 a list aligns at the end with ms-auto and centered with mx-auto, never both',
        / ms-auto/.test(align.end) && !/mx-auto/.test(align.end) && /mx-auto/.test(align.center) && !/ms-auto/.test(align.center), align);

    var scroll = await page.eval(`
        start();
        const list = one('#myGrid .ge-nav-list');
        const section = gear(list);
        change(option(section, 'scroll_height'), '200px');
        change(option(section, 'scroll'), true);
        const on = { cls: list.className, style: list.getAttribute('style') };
        change(option(section, 'scroll'), false);
        return { on: on, off: { cls: list.className, style: list.getAttribute('style') } };
    `);
    t.check('AC-31 Scroll with a height writes navbar-nav-scroll and --bs-scroll-height, and unchecked takes both off',
        /navbar-nav-scroll/.test(scroll.on.cls) && /--bs-scroll-height: 200px/.test(scroll.on.style) &&
        !/navbar-nav-scroll/.test(scroll.off.cls) && !/bs-scroll-height/.test(scroll.off.style || ''), scroll);

    var heights = await page.eval(`
        start();
        const list = one('#myGrid .ge-nav-list');
        const section = gear(list);
        change(option(section, 'scroll_height'), '200px');
        change(option(section, 'scroll'), true);
        const field = option(section, 'scroll_height');
        const out = {};
        change(field, 'abc'); out.abc = [field.classList.contains('is-invalid'), list.style.getPropertyValue('--bs-scroll-height')];
        change(field, ''); out.empty = [field.classList.contains('is-invalid'), list.style.getPropertyValue('--bs-scroll-height')];
        change(field, '50vh'); out.valid = [field.classList.contains('is-invalid'), list.style.getPropertyValue('--bs-scroll-height')];
        return out;
    `);
    t.check('AC-67 a scroll height the browser refuses, or none, marks the field and leaves the list; a good one is written',
        heights.abc[0] && heights.abc[1] === '200px' && heights.empty[0] && heights.empty[1] === '200px' &&
        !heights.valid[0] && heights.valid[1] === '50vh', heights);

    var errors = page.errors();
    t.check('the panel tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function pieceTests(t, page) {
    var kinds = await page.eval(`
        start();
        const piece = link(0);
        const a = anchor(piece);
        return {
            li: handle.kindOf(piece), a: handle.kindOf(a),
            drawerIn: piece.querySelector(':scope > .ge-tools-drawer') !== null,
            list: handle.kindOf(one('#myGrid .ge-nav-list')),
            dropdown: handle.kindOf(one('#myGrid .ge-nav-dropdown')),
            item: handle.kindOf(all('#myGrid .ge-nav-menu-item')[0]),
            brand: handle.kindOf(one('#myGrid .ge-nav-brand')),
        };
    `);
    t.check('AC-113 the piece is the li: it has the drawer and the kind, and its a is just a node',
        kinds.li === 'nav-link' && kinds.a === 'node' && kinds.drawerIn && kinds.list === 'nav-list' &&
        kinds.dropdown === 'nav-dropdown' && kinds.item === 'nav-menu-item' && kinds.brand === 'nav-brand', kinds);

    var scoped = await page.eval(`
        start({}, false, '<div data-ge-container="navbar"><nav class="navbar"><div class="container-fluid">' +
            '<div class="collapse navbar-collapse"><div data-ge-nav="zone" class="d-block"><div class="row"><div class="column col-12">' +
            '<div data-ge-container="tabs"><ul class="nav nav-tabs"><li class="nav-item ge-tab"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#zt1">One</button></li></ul>' +
            '<div class="tab-content"><div class="tab-pane active" id="zt1"><div class="row"><div class="column col-12"></div></div></div></div></div>' +
            '<ul class="navbar-nav" id="hostlist"><li class="nav-item"><a class="nav-link" href="#">Host</a></li></ul>' +
            '</div></div></div></div></div></nav></div>');
        const tab = one('#myGrid .ge-tab');
        return {
            tab: handle.kindOf(tab), tabLink: handle.kindOf(one('.nav-link', tab)),
            hostList: handle.kindOf(one('#hostlist')), hostLink: handle.kindOf(one('#hostlist .nav-link')),
        };
    `);
    t.check('AC-86 what is in a free zone is not a piece: a tab is a tab, its a a node, and a host list is a node',
        scoped.tab === 'tab' && scoped.tabLink === 'node' && scoped.hostList === 'node' && scoped.hostLink === 'node', scoped);

    var only = await page.eval(`
        start({ plugins: ['navbar'] });
        const piece = link(0);
        const section = gear(piece);
        return {
            drawer: !!one(':scope > .ge-tools-drawer', piece), kind: handle.kindOf(piece),
            title: one('.ge-settings-title').textContent, fields: !!option(section, 'href'),
        };
    `);
    t.check('AC-87 with plugins naming only navbar the pieces still have drawers, panels and kinds',
        only.drawer && only.kind === 'nav-link' && /Link/.test(only.title) && only.fields, only);

    var brand = await page.eval(`
        start();
        const piece = one('#myGrid .ge-nav-brand');
        const drawer = one(':scope > .ge-tools-drawer', piece);
        gear(piece);
        return { tools: kids(drawer, 'a').map(function(tool) { return tool.className; }), title: one('.ge-settings-title').textContent };
    `);
    // navbar-brand-position D-B4: a navbar's brand is a piece that moves and is deleted
    t.check('AC-88 (rev) the brand\'s drawer has move, gear and delete, and its panel is titled Brand',
        brand.tools.length === 3 && /ge-move/.test(brand.tools[0]) && /ge-settings/.test(brand.tools[1]) &&
        /ge-delete-pane/.test(brand.tools[2]) && /Brand/.test(brand.title), brand);

    var titles = await page.eval(`
        start();
        gear(link(0));
        const linkTitle = one('.ge-settings-title').textContent;
        gear(one('#myGrid .ge-nav-list'));
        return { link: linkTitle, list: one('.ge-settings-title').textContent };
    `);
    t.check('AC-71 a piece\'s panel is titled with its name, not its kind', /Link/.test(titles.link) && !/nav-link/.test(titles.link) &&
        /List/.test(titles.list) && !/nav-list/.test(titles.list), titles);

    var unanswered = await page.eval(`
        GridEditor.features.zzlabel = function() { return { kindOf: function(node) { return node.matches && node.matches('#myGrid .column') ? 'zzkind' : null; }, kindLabel: function() { return null; } }; };
        GridEditor.features.zzlabel.always = true;
        start({}, false);
        gear(column());
        const title = one('.ge-settings-title').textContent;
        delete GridEditor.features.zzlabel;
        return title;
    `);
    t.check('AC-72 a plugin\'s kindLabel that answers null leaves the title the core gave', /zzkind/.test(unanswered), unanswered);

    var deleteTool = await page.eval(`
        start();
        const tool = one(':scope > .ge-tools-drawer .ge-delete-pane', link(0));
        return { title: tool.getAttribute('title'), aria: tool.getAttribute('aria-label') };
    `);
    t.check('AC-100 a piece\'s delete tool is titled Delete, for the tooltip and for a screen reader',
        deleteTool.title === 'Delete' && deleteTool.aria === 'Delete', deleteTool);

    var events = await page.eval(`
        start();
        const log = [];
        ['before-add-nav-link', 'after-add-nav-link', 'before-add', 'after-add', 'before-delete', 'before-move'].forEach(function(name) {
            grid().addEventListener('grideditor:' + name, function(e) {
                log.push(name + ':' + e.detail.kind);
                if (window.cancelAdd && name === 'before-add-nav-link') { e.preventDefault(); }
            });
        });
        const list = one('#myGrid .ge-nav-list');
        window.cancelAdd = true;
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', list), 0);
        const canceled = { links: all('#myGrid .ge-nav-link').length, log: log.slice() };
        window.cancelAdd = false;
        log.length = 0;
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#myGrid .ge-nav-list')), 0);
        return { canceled: canceled, added: log.slice(), links: all('#myGrid .ge-nav-link').length };
    `);
    t.check('AC-73 a canceled before-add-nav-link adds nothing and fires no after; otherwise the specific and generic events fire with the kind',
        events.canceled.links === 2 && events.canceled.log.indexOf('before-add-nav-link:nav-link') !== -1 && events.canceled.log.every(function(name) { return !/^after/.test(name); }) && events.links === 3 &&
        events.added.join() === 'before-add-nav-link:nav-link,before-add:nav-link,after-add-nav-link:nav-link,after-add:nav-link', events);

    var removal = await page.eval(`
        start();
        const kinds = [];
        grid().addEventListener('grideditor:before-delete', function(e) { kinds.push(e.detail.kind); });
        await remove(link(0));
        return kinds;
    `);
    t.check('AC-74 deleting a link says it is a nav-link', removal.join() === 'nav-link', removal);

    var moved = await page.eval(`
        start();
        window.moves = [];
        grid().addEventListener('grideditor:before-move', function(e) { window.moves.push(e.detail.kind); });
        return true;
    `);
    await page.drag('#myGrid .ge-nav-link:nth-of-type(1) > .ge-tools-drawer .ge-move', '#myGrid .ge-nav-link:nth-of-type(2)', { yRatio: 0.9, steps: 16 });
    var movedKinds = await page.eval(`return window.moves;`);
    t.check('AC-74 dragging a link says it is a nav-link', moved && movedKinds.length === 1 && movedKinds[0] === 'nav-link', movedKinds);

    var confirmed = await page.eval(`
        start({ confirm_delete: true });
        one(':scope > .ge-tools-drawer .ge-delete-pane', link(0)).click();
        await until(function() { return !!one('.ge-confirm-message'); });
        return one('.ge-confirm-message').textContent;
    `);
    t.check('AC-37 with confirm_delete deleting a piece asks with the piece\'s question', confirmed === 'Delete this and everything in it?', confirmed);

    var lists = await page.eval(`
        start();
        const container = nb();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', container), 0);
        const second = all('#myGrid .ge-nav-list')[1];
        const first = all('#myGrid .ge-nav-list')[0];
        const asked = await remove(first);
        for (const each of all('.ge-nav-link', second)) { await remove(each); }
        const left = all('[data-ge-container="navbar"] ul.navbar-nav', exported());
        return { asked: asked, count: left.length, empty: left[0] && left[0].children.length };
    `);
    t.check('AC-36 a list can be deleted and another emptied: it is exported as an empty ul', lists.asked && lists.count === 1 && lists.empty === 0, lists);

    var labels = await page.eval(`
        start({}, { collapse: 'offcanvas' });
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#myGrid .ge-nav-dropdown')), 2);
        const results = {};
        const emptied = function(name, label) { rename(label, ''); results[name] = label.textContent; };
        emptied('link', one('.ge-pane-label', link(0)));
        emptied('dropdown', one('.ge-pane-label', one('#myGrid .ge-nav-dropdown')));
        emptied('header', one('.ge-pane-label', all('#myGrid .ge-nav-menu-item')[2]));
        emptied('title', one('#myGrid .offcanvas-title .ge-pane-label'));
        return results;
    `);
    t.check('AC-93 a label emptied in place goes back to its kind\'s text',
        labels.link === 'Link' && labels.dropdown === 'Dropdown' && labels.header === 'Header' && labels.title === 'Menu', labels);

    var apart = await page.eval(`
        start();
        const toggle = one('#myGrid .dropdown-toggle');
        const label = one('.ge-pane-label', toggle);
        rename(label, 'Products');
        toggle.click();
        return { apart: toggle.getAttribute('data-ge-bs-toggle'), live: toggle.getAttribute('data-bs-toggle'), shown: toggle.classList.contains('show'), html: one('.dropdown-toggle', exported()).getAttribute('data-bs-toggle') };
    `);
    t.check('AC-105 renaming a dropdown\'s button leaves its toggle apart while editing, and back in getHtml',
        apart.apart === 'dropdown' && apart.live === null && !apart.shown && apart.html === 'dropdown', apart);

    var title = await page.eval(`
        start({}, { collapse: 'offcanvas' });
        rename(one('#myGrid .offcanvas-title .ge-pane-label'), 'Navigation');
        const panel = one('.offcanvas', one('[data-ge-container="navbar"]', exported()));
        const heading = one('.offcanvas-title', panel);
        return {
            text: heading.textContent, linked: panel.getAttribute('aria-labelledby') === heading.id,
            furniture: /ge-pane-label|contenteditable/.test(panel.outerHTML),
        };
    `);
    t.check('AC-58 the offcanvas title edited in place is what getHtml gives, linked to its panel and clean',
        title.text === 'Navigation' && title.linked && !title.furniture, title);

    var errors = page.errors();
    t.check('the piece tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

var HOST = {
    navbar: function(extra) {
        return '<div data-ge-container="navbar"><nav class="navbar navbar-expand-lg bg-body-tertiary"><div class="container-fluid">' +
            '<a class="navbar-brand" href="#">B</a>' + (extra || '') + '</div></nav></div>';
    },
};

async function structureTests(t, page) {
    var folding = await page.eval(`
        start();
        const container = nb();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', container), 0);
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 1);
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const order = function() { return kids(one('.navbar-collapse, .offcanvas-body', nb())).map(function(node) { return node.tagName + '.' + (node.className.split(' ').filter(function(c) { return !/^ge-/.test(c); })[0] || ''); }).join(); };
        const before = ge().getHtml();
        const start0 = order();
        change(option(gear(nb()), 'collapse'), 'offcanvas');
        await until(function() { return !!one('#myGrid .offcanvas-body'); });
        const inOffcanvas = { order: order(), parent: !!one('#myGrid .offcanvas-body > ul.navbar-nav') };
        change(option(gear(nb()), 'collapse'), 'collapse');
        await until(function() { return !!one('#myGrid .navbar-collapse'); });
        return { start: start0, inOffcanvas: inOffcanvas, back: order(), same: ge().getHtml() === before, lists: all('#myGrid ul.navbar-nav').length };
    `);
    t.check('AC-09 changing how the navbar folds moves the four pieces, in the same order, and back leaves the markup as it was',
        folding.lists === 2 && folding.inOffcanvas.parent && folding.inOffcanvas.order === folding.start && folding.back === folding.start && folding.same, folding);

    var hostForm = await page.eval(`
        start({}, false, ${JSON.stringify(HOST.navbar('<button class="navbar-toggler" type="button" data-bs-target="#hc" aria-controls="hc" aria-expanded="false" aria-label="Toggle navigation" data-bs-toggle="collapse"><span class="navbar-toggler-icon"></span></button><div class="collapse navbar-collapse" id="hc"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="#">L</a></li></ul><form class="d-flex" id="hostform"><input class="form-control"></form><ul class="navbar-nav" id="second"></ul></div>'))});
        const order = function() { return kids(one('.navbar-collapse, .offcanvas-body', nb())).map(function(node) { return node.tagName; }).join(); };
        const before = ge().getHtml();
        const form = one('#hostform');
        const hasDrawer = !!one(':scope > .ge-tools-drawer', form);
        change(option(gear(nb()), 'collapse'), 'offcanvas');
        await until(function() { return !!one('#myGrid .offcanvas-body'); });
        const inOffcanvas = order();
        change(option(gear(nb()), 'collapse'), 'collapse');
        await until(function() { return !!one('#myGrid .navbar-collapse'); });
        return { hasDrawer: hasDrawer, exportedForm: one('#hostform', exported()).outerHTML, inOffcanvas: inOffcanvas, back: order(), same: ge().getHtml() === before };
    `);
    t.check('AC-44 a form the host put in the folding part has no drawer and is exported as it was',
        !hostForm.hasDrawer && hostForm.exportedForm === '<form class="d-flex" id="hostform"><input class="form-control"></form>', hostForm);
    t.check('AC-108 changing how the navbar folds takes everything in the folding part, pieces or not, in the same order, and back is the markup it was',
        hostForm.inOffcanvas === 'UL,FORM,UL' && hostForm.back === 'UL,FORM,UL' && hostForm.same, hostForm);

    var none = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 1);
        change(option(gear(nb()), 'collapse'), 'none');
        await until(function() { return !one('#myGrid .navbar-collapse'); });
        const wrap = one('[data-ge-container="navbar"] > nav > div', exported());
        return { kids: kids(wrap).map(function(node) { return node.tagName; }).join(), toggler: !!one('.navbar-toggler', wrap) };
    `);
    t.check('AC-120 choosing Not collapsed takes off the toggler and the area and leaves the list and the text after the brand, in order',
        none.kids === 'A,UL,SPAN' && !none.toggler, none);

    var hostNoArea = await page.eval(`
        start({}, false, ${JSON.stringify(HOST.navbar('<ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="#">x</a></li></ul>'))});
        const before = ge().getHtml();
        const list = one('#myGrid ul.navbar-nav');
        const section = gear(nb());
        const shown = option(section, 'collapse').value;
        const hasDrawer = !!one(':scope > .ge-tools-drawer', list);
        change(option(section, 'collapse'), 'collapse');
        await until(function() { return !!one('#myGrid .navbar-collapse'); });
        const root = exported();
        const area = one('.navbar-collapse', root);
        const toggler = one('.navbar-toggler', root);
        const folded = {
            listInArea: !!one(':scope > ul.navbar-nav', area), id: area.id, target: toggler.getAttribute('data-bs-target'),
            afterBrand: toggler.previousElementSibling && toggler.previousElementSibling.className === 'navbar-brand',
        };
        change(option(gear(nb()), 'collapse'), 'none');
        await until(function() { return !one('#myGrid .navbar-collapse'); });
        return { shown: shown, hasDrawer: hasDrawer, folded: folded, back: ge().getHtml() === before };
    `);
    t.check('AC-98 a host navbar with nothing that folds shows Not collapsed, its list has a drawer, and Collapse gives it an area and a toggler after the brand',
        hostNoArea.shown === 'none' && hostNoArea.hasDrawer && hostNoArea.folded.listInArea && hostNoArea.folded.target === '#' + hostNoArea.folded.id &&
        hostNoArea.folded.afterBrand, hostNoArea);
    t.check('AC-120 and back to Not collapsed the markup is the host\'s again', hostNoArea.back, hostNoArea);

    var unknown = await page.eval(`
        start({}, false, ${JSON.stringify(HOST.navbar('').replace('bg-body-tertiary', 'bg-indigo'))});
        const before = ge().getHtml();
        const section = gear(nb());
        return { shown: option(section, 'bg').value, same: ge().getHtml() === before, html: /bg-indigo/.test(before) };
    `);
    t.check('AC-45 a background the plugin does not know shows None and leaves the markup until another is chosen',
        unknown.shown === 'none' && unknown.same && unknown.html, unknown);

    var active = await page.eval(`
        start({}, false, ${JSON.stringify(HOST.navbar('<div class="collapse navbar-collapse"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link active" href="#">x</a></li></ul></div>'))});
        const before = ge().getHtml();
        const piece = link(0);
        const section = gear(piece);
        const checked = option(section, 'active').checked;
        change(option(section, 'active'), false);
        return { unchanged: before.indexOf('class="nav-link active"') !== -1, checked: checked, after: anchor(piece).className, current: anchor(piece).getAttribute('aria-current') };
    `);
    t.check('AC-112 a host link that is active without aria-current is left as it is, shows Active, and unchecking clears it',
        active.unchanged && active.checked && active.after === 'nav-link' && active.current === null, active);

    var nested = await page.eval(`
        start({}, false, ${JSON.stringify(HOST.navbar('<div class="collapse navbar-collapse"><div data-ge-nav="zone" class="d-block"><div class="row"><div class="column col-12">' + HOST.navbar('') + '</div></div></div></div>'))});
        return { navbars: all('#myGrid [data-ge-container="navbar"]').length, inZone: all('#myGrid [data-ge-nav="zone"] [data-ge-container="navbar"]').length, kept: all('[data-ge-nav="zone"] [data-ge-container="navbar"]', exported()).length, warnings: warnings.filter(function(w) { return !/history/.test(w); }) };
    `);
    t.check('AC-116 a navbar the host put in a free zone stays there, without a warning, and is exported',
        nested.navbars === 2 && nested.inZone === 1 && nested.kept === 1 && nested.warnings.length === 0, nested);

    var history = await page.eval(`
        start({}, { expand: 'lg' });
        await wait(150);
        change(option(gear(nb()), 'expand'), 'md');
        await wait(150);
        const changed = /navbar-expand-md/.test(ge().getHtml());
        ge().undo();
        return { changed: changed, undone: /navbar-expand-lg/.test(ge().getHtml()) };
    `);
    t.check('AC-42 undoing a change of the navbar\'s expand brings the nav back to its class', history.changed && history.undone, history);

    var source = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', 'grideditor.js'), 'utf8');
    t.check('AC-47 the core names neither the navbar nor the sidenav, and has no ge-nav or nav- of its own',
        !/navbar|sidenav|ge-nav|nav-/.test(source), source.match(/.{0,30}(navbar|sidenav|ge-nav|nav-).{0,30}/g));

    var errors = page.errors();
    t.check('the structure tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function brandTests(t, page) {
    var image = await page.eval(`
        start();
        const brand = one('#myGrid .ge-nav-brand');
        const section = gear(brand);
        change(option(section, 'image'), LOGO);
        change(option(section, 'alt'), 'ACME');
        return one('.navbar-brand', exported()).innerHTML.indexOf('<img src="' + LOGO + '" alt="ACME" height="30">') === 0 ? 'ok' : one('.navbar-brand', exported()).innerHTML;
    `);
    t.check('AC-46 a brand\'s image goes first, with its src, alt and a height of 30', image === 'ok', image);

    var toggle = await page.eval(`
        start({}, { brand: false });
        let section = gear(nb());
        change(option(section, 'brand'), true);
        const wrap = function() { return one('[data-ge-container="navbar"] > nav > div', exported()); };
        const on = { html: one(':scope > .navbar-brand', wrap()).outerHTML, first: wrap().firstElementChild.className };
        const brand = one('#myGrid .ge-nav-brand');
        change(option(gear(brand), 'image'), LOGO);
        change(option(gear(nb()), 'brand'), false);
        return { on: on, off: !one('.navbar-brand', wrap()) && !one('img', wrap()) };
    `);
    t.check('AC-56 the navbar section\'s Brand adds an a.navbar-brand first, and takes it off with its image',
        toggle.on.html === '<a class="navbar-brand" href="#">Brand</a>' && /navbar-brand/.test(toggle.on.first) && toggle.off, toggle);

    var heights = await page.eval(`
        start();
        const brand = one('#myGrid .ge-nav-brand');
        const section = gear(brand);
        change(option(section, 'image'), LOGO);
        const field = option(section, 'image_height');
        const read = function() { return one('img', brand).getAttribute('height'); };
        const out = {};
        for (const [name, value] of [['zero', '0'], ['one', '1'], ['two', '2'], ['negative', '-5'], ['decimal', '1.5'], ['text', 'abc'], ['empty', '']]) {
            change(field, '30');
            change(field, value);
            out[name] = [field.classList.contains('is-invalid'), read()];
        }
        return out;
    `);
    t.check('AC-94 an image height of 0, below the limit, marks the field and leaves the image at 30', heights.zero[0] && heights.zero[1] === '30', heights);
    t.check('AC-95 a height of 1, at the limit, is written', !heights.one[0] && heights.one[1] === '1', heights);
    t.check('AC-96 a height of 2, above the limit, is written', !heights.two[0] && heights.two[1] === '2', heights);
    t.check('AC-97 a negative, a decimal, a text and nothing mark the field and leave the height',
        ['negative', 'decimal', 'text', 'empty'].every(function(name) { return heights[name][0] && heights[name][1] === '30'; }), heights);

    var errors = page.errors();
    t.check('the brand tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function presetTests(t, page) {
    var presets = await page.eval(`
        start({ pane_classes: [{ label: 'Pad', cssClass: 'p-3' }] });
        gear(link(0));
        const linkPanel = one('.ge-settings-body').textContent;
        const tabs = ge().createContainer('tabs', { appendTo: column(1) });
        one(':scope > .ge-tools-drawer .ge-settings', one('.ge-tab', tabs)).click();
        const tabPanel = one('.ge-settings-body').textContent;
        return { link: /Pad/.test(linkPanel), tab: /Pad/.test(tabPanel) };
    `);
    t.check('AC-111 the pane_classes presets are for tabs and accordion items: a navbar piece\'s panel does not offer them',
        !presets.link && presets.tab, presets);

    var snapshot = await page.eval(`
        start({}, { collapse: 'offcanvas' });
        ge().createContainer('sidenav', { appendTo: column(1), responsive: 'lg' });
        one(':scope > .ge-tools-drawer .ge-nav-fold', one('#myGrid .ge-nav-dropdown')).click();
        return ge().getHtml({ keepEditing: true }) === ge().getHtml();
    `);
    t.check('AC-110 reading on a copy gives the markup getHtml gives, with a menu folded, an offcanvas navbar and a responsive sidenav',
        snapshot === true, snapshot);

    var spanish = await page.eval(`
        await new Promise(function(resolve) {
            const script = document.createElement('script');
            script.src = '../../dist/locales/grideditor.es.js';
            script.onload = resolve;
            document.head.appendChild(script);
        });
        start({ locale: 'es' });
        const options = Array.from(one('[data-ge-nav-option="bg"] select', gear(nb())).options).map(function(o) { return o.textContent; });
        ge().createContainer('sidenav', { appendTo: column(1), responsive: 'lg' });
        const root = exported();
        const out = {
            options: options,
            title: one('.offcanvas-title', root).textContent,
            close: one('.btn-close', one('[data-ge-container="sidenav"]', root)).getAttribute('aria-label'),
        };
        ge().setLocale('en');
        return out;
    `);
    t.check('AC-121 in Spanish the backgrounds, the sidenav\'s offcanvas title and its close button are in Spanish',
        spanish.options[0] === 'Ninguno' && spanish.options.indexOf('Oscuro') !== -1 && spanish.title === 'Menú' && spanish.close === 'Cerrar', spanish);

    var errors = page.errors();
    t.check('the preset and locale tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

/** Two navbars, a sidenav, and what they hold named, so a drag can aim at them. */
var DRAG_SETUP = `
    start({ active_target: true });
    ge().createContainer('navbar', { appendTo: column(1) });
    ge().createContainer('sidenav', { appendTo: column(1) });
    const name = function(selector, root, id) { const node = one(selector, root); node.id = id; return node; };
    const navs = all('#myGrid [data-ge-container="navbar"]');
    name('ul.navbar-nav', navs[0], 'listA');
    name('ul.navbar-nav', navs[1], 'listB');
    name('ul.nav', one('#myGrid [data-ge-container="sidenav"]'), 'listS');
    name(':scope > div:not(.ge-tools-drawer)', one('#myGrid [data-ge-container="sidenav"]'), 'panelS');
    return true;
`;

async function dragTests(t, page) {
    // Tall enough that a drag can reach every piece without the page scrolling under it
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 2400, deviceScaleFactor: 1, mobile: false });
    await page.eval(DRAG_SETUP);
    await page.eval(`
        const first = one('#listA > .ge-nav-link');
        anchor(first).setAttribute('href', '/moved');
        one('.ge-pane-label', first).textContent = 'Moved';
        anchor(first).classList.add('active');
        anchor(first).setAttribute('aria-current', 'page');
        first.id = 'moving';
        return true;
    `);
    await page.drag('#moving > .ge-tools-drawer .ge-move', '#listB', { yRatio: 0.9, steps: 16 });
    var betweenNavbars = await page.eval(`
        const moved = one('#moving');
        return { inB: moved.parentElement.id === 'listB', link: moved && anchor(moved).outerHTML };
    `);
    await page.drag('#moving > .ge-tools-drawer .ge-move', '#listS', { yRatio: 0.9, steps: 16 });
    var toSidenav = await page.eval(`
        const moved = one('#moving');
        return { inS: moved.parentElement.id === 'listS', link: anchor(moved).outerHTML };
    `);
    t.check('AC-32 a link dragged to the list of another navbar keeps its text, href and active mark',
        betweenNavbars.inB && /href="\/moved"/.test(betweenNavbars.link) && /active/.test(betweenNavbars.link) && />Moved</.test(betweenNavbars.link), betweenNavbars);
    t.check('AC-32 and dragged on to the list of a sidenav it still does',
        toSidenav.inS && /href="\/moved"/.test(toSidenav.link) && /aria-current="page"/.test(toSidenav.link), toSidenav);

    var before = await page.eval(`
        const row = ge().createRow([12], { appendTo: grid() });
        row.id = 'loose';
        one('.column', row).appendChild(Object.assign(document.createElement('p'), { textContent: 'a row to drag' }));
        return { links: all('#myGrid .ge-nav-link').length, lists: all('#myGrid ul.navbar-nav, #myGrid ul.nav.ge-nav-list').length };
    `);
    // A drag that leaves for a place that will not have it stays in the last list it was in
    await page.drag('#listA > .ge-nav-link .ge-move', '#loose .column', { steps: 16 });
    await page.drag('#loose > .ge-tools-drawer .ge-move', '#listA', { yRatio: 0.9, steps: 16 });
    await page.drag('#listA > .ge-tools-drawer .ge-move', '#listA .dropdown-menu', { yRatio: 0.9, steps: 16 });
    var refused = await page.eval(`
        return {
            links: all('#myGrid .ge-nav-link').length, lists: all('#myGrid ul.navbar-nav, #myGrid ul.nav.ge-nav-list').length,
            linksInLists: all('#myGrid .ge-nav-link').every(function(link) { return link.parentElement.matches('ul.navbar-nav, ul.nav'); }),
            rowInList: !!one('#myGrid ul.navbar-nav .row, #myGrid ul.nav .row'), listInMenu: !!one('.dropdown-menu ul.navbar-nav'),
            linkInColumn: !!one('#loose .ge-nav-link'), looseHolds: !!one('#loose .column p'),
        };
    `);
    t.check('AC-33 a link does not go in a column, a row does not go in a list, and a list does not go in a menu',
        refused.links === before.links && refused.lists === before.lists && refused.linksInLists && !refused.rowInList &&
        !refused.listInMenu && !refused.linkInColumn, { before: before, refused: refused });

    var errors = page.errors();
    t.check('the drag tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function convertTests(t, page) {
    await page.eval(DRAG_SETUP);
    await page.eval(`
        const list = one('#listA');
        list.classList.add('ms-auto', 'navbar-nav-scroll');
        list.style.setProperty('--bs-scroll-height', '200px');
        return true;
    `);
    await page.drag('#listA > .ge-tools-drawer .ge-move', '#panelS', { yRatio: 0.95, steps: 20 });
    var list = await page.eval(`
        const moved = one('#panelS > .ge-nav-list.ge-nav-piece:not(#listS)');
        return moved ? { cls: moved.className.split(' ').filter(function(c) { return !/^ge-/.test(c); }).join(' '), style: moved.getAttribute('style'), links: all(':scope > li', moved).length } : null;
    `);
    t.check('AC-82 a navbar\'s list dropped in a sidenav is a sidenav list with its links: no navbar-nav, no alignment, no scroll',
        list && /(^| )nav( |$)/.test(list.cls) && /nav-pills/.test(list.cls) && /flex-column/.test(list.cls) &&
        !/navbar-nav|ms-auto|mx-auto|scroll/.test(list.cls) && !/bs-scroll-height/.test(list.style || '') && list.links === 3, list);

    await page.eval(DRAG_SETUP);
    await page.eval(`
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#listS')), 1);
        const submenu = one('#myGrid [data-ge-nav="submenu"]');
        submenu.id = 'sub';
        const menu = one('ul.nav', submenu);
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', submenu), 1);
        change(option(gear(all('.ge-nav-menu-item', submenu)[0]), 'active'), true);
        return true;
    `);
    await page.drag('#sub > .ge-tools-drawer .ge-move', '#listA', { yRatio: 0.9, steps: 20 });
    var submenu = await page.eval(`
        const moved = one('#sub');
        const toggle = one(':scope > a', moved);
        const menu = one(':scope > ul', moved);
        return {
            parent: moved.parentElement.id, cls: moved.className.split(' ').filter(function(c) { return !/^ge-/.test(c); }).join(' '),
            submenuAttr: moved.getAttribute('data-ge-nav'), collapse: !!one('.collapse', moved),
            toggle: toggle.getAttribute('data-ge-bs-toggle') || toggle.getAttribute('data-bs-toggle'),
            menu: menu && menu.className, active: !!one('a.dropdown-item.active[aria-current="page"]', moved), divider: !!one('hr.dropdown-divider', moved),
        };
    `);
    t.check('AC-83 a sidenav\'s submenu dropped in a navbar list is a dropdown: its menu, dropdown-item links and divider, no collapse',
        /^list[AB]$/.test(submenu.parent) && /nav-item dropdown/.test(submenu.cls) && submenu.submenuAttr === null && !submenu.collapse &&
        submenu.toggle === 'dropdown' && /dropdown-menu/.test(submenu.menu) && submenu.active && submenu.divider, submenu);

    await page.eval(DRAG_SETUP);
    await page.eval(`
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', one('#listS')), 1);
        const submenu = one('#myGrid [data-ge-nav="submenu"]');
        submenu.id = 'sub';
        const dropdown = one('#listA .ge-nav-dropdown');
        pickFrom(one(':scope > .ge-tools-drawer .ge-nav-add', dropdown), 2);
        const items = all('.ge-nav-menu-item', dropdown);
        items[0].id = 'itemLink';
        items[2].id = 'itemHeader';
        return true;
    `);
    await page.drag('#itemLink > .ge-tools-drawer .ge-move', '#sub ul', { yRatio: 0.9, steps: 20 });
    await page.drag('#itemHeader > .ge-tools-drawer .ge-move', '#sub ul', { yRatio: 0.9, steps: 20 });
    var items = await page.eval(`
        const link = one('#itemLink'), header = one('#itemHeader');
        return {
            linkIn: link.parentElement.parentElement.parentElement.id, link: one(':scope > a', link).outerHTML,
            headerCls: one(':scope > h6', header).className, headerText: one(':scope > h6', header).textContent,
        };
    `);
    t.check('AC-84 a dropdown\'s link and header dropped in a collapsible submenu take the submenu\'s markup, with their text and href',
        items.linkIn === 'sub' && /class="nav-link[ "]/.test(items.link) && /href="#"/.test(items.link) &&
        /text-body-secondary/.test(items.headerCls) && items.headerText === 'Header', items);

    await page.eval(DRAG_SETUP);
    await page.eval(`
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', one('#myGrid [data-ge-container="navbar"]')), 1);
        const text = one('#myGrid .ge-nav-text');
        text.id = 'text1';
        change(option(gear(text), 'align'), 'end');
        return true;
    `);
    await page.drag('#text1 > .ge-tools-drawer .ge-move', '#panelS', { yRatio: 0.95, steps: 20 });
    var inSidenav = await page.eval(`
        const text = one('#panelS > [data-ge-nav="text"]');
        return text ? { cls: text.className.split(' ').filter(function(c) { return !/^ge-/.test(c); }).join(' '), text: one('.ge-pane-label', text).textContent, tag: text.tagName } : null;
    `);
    await page.eval(`one('#panelS > [data-ge-nav="text"]').id = 'text1'; return true;`);
    await page.drag('#text1 > .ge-tools-drawer .ge-move', '#myGrid [data-ge-container="navbar"] .navbar-collapse', { yRatio: 0.9, steps: 20 });
    var backInNavbar = await page.eval(`
        const text = one('#myGrid [data-ge-container="navbar"] .navbar-collapse > .navbar-text');
        return text ? { tag: text.tagName, cls: text.className.split(' ').filter(function(c) { return !/^ge-/.test(c); }).join(' '), text: one('.ge-pane-label', text).textContent } : null;
    `);
    t.check('AC-85 a navbar text dropped in a sidenav is a div.px-3.py-2 without its alignment, and dropped back a span.navbar-text, with the same text',
        inSidenav && inSidenav.tag === 'DIV' && /px-3 py-2/.test(inSidenav.cls) && !/ms-auto/.test(inSidenav.cls) && inSidenav.text === 'Text' &&
        backInNavbar && backInNavbar.tag === 'SPAN' && /navbar-text/.test(backInNavbar.cls) && backInNavbar.text === 'Text', { inSidenav: inSidenav, backInNavbar: backInNavbar });

    var errors = page.errors();
    await page.send('Emulation.clearDeviceMetricsOverride');
    t.check('the conversion tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

/** A navbar with a free zone in it, and below it a column with a navbar and a tabs of its own. */
var ZONE_SETUP = `
    start({ active_target: true });
    pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
    const zone = one('#myGrid [data-ge-nav="zone"]');
    zone.id = 'zone';
    one('#zone .column').id = 'zonecol';
    const below = column(1);
    ge().createContainer('navbar', { appendTo: below });
    const tabs = ge().createContainer('tabs', { appendTo: below });
    tabs.id = 'tabs1';
    all('#myGrid [data-ge-container="navbar"]')[1].id = 'nav2';
    below.closest('.row').id = 'rowBelow';
    return true;
`;

async function zoneTests(t, page) {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 2400, deviceScaleFactor: 1, mobile: false });
    await page.eval(ZONE_SETUP);
    await page.drag('#rowBelow > .ge-tools-drawer .ge-move', '#zonecol', { steps: 20 });
    await page.drag('#nav2 > .ge-tools-drawer .ge-move', '#zonecol', { steps: 20 });
    var refused = await page.eval(`
        return { navbars: all('#zone [data-ge-container="navbar"]').length, total: all('#myGrid [data-ge-container="navbar"]').length };
    `);
    var tabsIn = await page.eval(`
        const made = ge().createContainer('tabs', { appendTo: one('#zonecol') });
        return { made: !!made, inZone: !!one('#zone [data-ge-container="tabs"]') };
    `);
    t.check('AC-34 a free zone does not take, dragged, a navbar or a row holding one',
        refused.navbars === 0 && refused.total === 2, refused);
    t.check('AC-34 but a tabs is taken in a column of the zone', tabsIn.inZone, tabsIn);

    var zoned = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const zone = one('#myGrid [data-ge-nav="zone"]');
        const dragged = ge().createContainer('tabs', { appendTo: zone });
        const row = ge().createRow([12], { appendTo: zone });
        return {
            tabs: dragged, row: !!row && row.parentElement === zone,
            children: kids(zone).filter(function(child) { return !child.matches('.ge-tools-drawer'); }).every(function(child) { return child.matches('.row'); }),
            warned: warnings.filter(function(w) { return /does not take it/.test(w); }).length,
        };
    `);
    t.check('AC-89 a free zone takes rows and nothing else: a tabs put straight in it is refused, a row is not',
        zoned.tabs === null && zoned.row && zoned.children && zoned.warned === 1, zoned);

    var texts = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const zone = one('#myGrid [data-ge-nav="zone"]');
        const text = ge().createText({ appendTo: zone });
        return { text: text, plain: all('[data-ge-nav="zone"]', exported()).length === 1 };
    `);
    t.check('AC-89 and a text put straight in the zone is refused too', texts.text === null && texts.plain, texts);

    var target = await page.eval(`
        start({ active_target: true });
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const zone = one('#myGrid [data-ge-nav="zone"]');
        ge().setActiveTarget(zone);
        one('.ge-add-container[data-ge-container-type="tabs"]').click();
        const rows = all(':scope > .row', zone);
        const row = rows[rows.length - 1];
        return { rows: rows.length, tabs: !!(row && one(':scope > .column > [data-ge-container="tabs"]', row)) };
    `);
    t.check('AC-90 with the zone as the target, a tabs button gives it a row and a column holding the tabs', target.rows === 2 && target.tabs, target);

    var targetNavbar = await page.eval(`
        start({ active_target: true });
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const zone = one('#myGrid [data-ge-nav="zone"]');
        ge().setActiveTarget(zone);
        one('.ge-add-container[data-ge-container-type="navbar"]').click();
        const top = Array.from(grid().children).filter(function(child) { return child.matches('.row'); });
        return {
            navbars: all('#myGrid [data-ge-container="navbar"]').length, inZone: all('#myGrid [data-ge-nav="zone"] [data-ge-container="navbar"]').length,
            after: top[0].contains(zone) && !!one('[data-ge-container="navbar"]', top[1]) && all('[data-ge-container="navbar"]', top[0]).length === 1,
        };
    `);
    t.check('AC-104 with the zone as the target, the Navbar button puts the navbar on the canvas after the block that holds the zone',
        targetNavbar.navbars === 2 && targetNavbar.inZone === 0 && targetNavbar.after, targetNavbar);

    var inColumn = await page.eval(`
        start({ active_target: true });
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const zone = one('#myGrid [data-ge-nav="zone"]');
        ge().setActiveTarget(one('.column', zone));
        one('.ge-add-container[data-ge-container-type="navbar"]').click();
        const top = Array.from(grid().children).filter(function(child) { return child.matches('.row'); });
        return {
            inZone: all('[data-ge-container="navbar"]', zone).length,
            after: top[0].contains(zone) && !!one('[data-ge-container="navbar"]', top[1]),
            zoneRows: all(':scope > .row', zone).length,
        };
    `);
    t.check('AC-77 with a column of the zone as the target, the Navbar button puts the navbar on the canvas after the block that holds the zone, and the zone is as it was',
        inColumn.inZone === 0 && inColumn.after && inColumn.zoneRows === 1, inColumn);

    await page.send('Emulation.clearDeviceMetricsOverride');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 2400, deviceScaleFactor: 1, mobile: false });
    await page.eval(`
        start({ toolbar_drag: true });
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        one('#myGrid [data-ge-nav="zone"] .column').id = 'zonecol2';
        return true;
    `);
    await page.drag('.ge-add-container[data-ge-container-type="sidenav"]', '#zonecol2', { steps: 20 });
    var dragged = await page.eval(`
        const top = Array.from(grid().children).filter(function(child) { return child.matches('.row'); });
        return {
            sidenavs: all('#myGrid [data-ge-container="sidenav"]').length, inZone: all('#myGrid [data-ge-nav="zone"] [data-ge-container="sidenav"]').length,
            after: top[0].contains(one('#zonecol2')) && !!one('[data-ge-container="sidenav"]', top[1]),
        };
    `);
    t.check('AC-78 dragging Sidebar from the toolbar to a column of the zone puts it on the canvas after the block that holds the zone',
        dragged.sidenavs === 1 && dragged.inZone === 0 && dragged.after, dragged);

    var api = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const column0 = one('#myGrid [data-ge-nav="zone"] .column');
        const events = [];
        grid().addEventListener('grideditor:before-add-container', function(e) { events.push(e.detail.kind); });
        const before = column0.innerHTML;
        const made = ge().createContainer('navbar', { appendTo: column0 });
        return { made: made, events: events, same: column0.innerHTML === before, warned: warnings.filter(function(w) { return /navbar/.test(w) && /does not take it/.test(w); }).length };
    `);
    t.check('AC-79 createContainer of a navbar in a column of the zone warns, returns null, fires no add event and leaves the column',
        api.made === null && api.events.length === 0 && api.same && api.warned === 1, api);

    var queued = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const column0 = one('#myGrid [data-ge-nav="zone"] .column');
        const answers = [];
        grid().addEventListener('grideditor:after-add-row', function() {
            answers.push(ge().createContainer('navbar', { appendTo: column0 }));
        });
        const before = column0.innerHTML;
        ge().createRow([12], { appendTo: grid() });
        return { answers: answers, same: column0.innerHTML === before, count: all('#myGrid [data-ge-container="navbar"]').length };
    `);
    t.check('AC-115 a navbar added to the zone from inside an event handler is refused at once, and nothing is added when the operation ends',
        queued.answers.length === 1 && queued.answers[0] === null && queued.same && queued.count === 1, queued);

    var activeRow = await page.eval(`
        start({ active_target: true });
        const piece = link(0);
        ge().setActiveTarget(piece);
        const before = all('#myGrid > .row').length;
        const column0 = column();
        one('.ge-mainControls [data-ge-toolbar="row"]').click();
        const last = kids(column0).filter(function(child) { return !child.matches('.ge-tools-drawer, .ge-resize-handle'); }).pop();
        return { inColumn: last.matches('.row'), navbarFirst: !!kids(column0, '[data-ge-container="navbar"]').length, rows: all('#myGrid > .row').length === before };
    `);
    t.check('AC-92 with a link as the target a row button adds the row at the end of the column that holds the navbar',
        activeRow.inColumn && activeRow.navbarFirst && activeRow.rows, activeRow);

    var plain = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const zone = all('[data-ge-container="navbar"] .navbar-collapse > div', ge().getPlainHtml ? parse(ge().getPlainHtml()) : document.body)[0];
        const html = ge().getPlainHtml();
        const holder = parse(html);
        const found = one('div.d-block', holder);
        return { zone: !!found, row: !!(found && one(':scope > .row', found)), dataAttr: /data-ge-nav/.test(html) };
    `);
    t.check('AC-91 getPlainHtml keeps the free zone as a div.d-block with its row, and none of the editor\'s attributes',
        plain.zone && plain.row && !plain.dataAttr, plain);

    var inTabs = await page.eval(`
        start();
        pickFrom(one(':scope > .ge-container-drawer .ge-nav-add', nb()), 2);
        const zone = one('#myGrid [data-ge-nav="zone"]');
        const inZone = ge().createContainer('tabs', { appendTo: one('.column', zone), tabs: 2 });
        const outside = ge().createContainer('tabs', { appendTo: column(1), tabs: 2 });
        const strip = function(root) { return root.outerHTML.replace(/ id="[^"]*"| data-bs-target="[^"]*"| aria-controls="[^"]*"/g, ''); };
        const exportedTabs = all('[data-ge-container="tabs"]', exported());
        const second = one('.ge-tab:nth-of-type(2) .nav-link', inZone);
        press();
        second.click();
        const changed = await until(function() { return second.classList.contains('active'); });
        press();
        return { same: strip(exportedTabs[0]) === strip(exportedTabs[1]), changed: changed };
    `);
    t.check('AC-102 a tabs in the zone is exported as one in a plain column, and with the preview pressed its tabs change',
        inTabs.same && inTabs.changed, inTabs);

    await page.send('Emulation.clearDeviceMetricsOverride');
    var errors = page.errors();
    t.check('the zone tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

module.exports = {
    HELPERS: HELPERS,
    FIXTURE: FIXTURE,
    name: 'navbar',
    description: 'the navbar plugin: markup, options, canvas, pieces, panels and moves',
    run: async function(t) {
        var page = await start(t);

        await creationTests(t, page);
        await canvasTests(t, page);
        await panelTests(t, page);
        await pieceTests(t, page);
        await structureTests(t, page);
        await brandTests(t, page);
        await presetTests(t, page);
        await dragTests(t, page);
        await convertTests(t, page);
        await zoneTests(t, page);
    },
};

if (require.main === module) {
    require('./run').main(['navbar']);
}
