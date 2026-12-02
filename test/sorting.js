/**
 * Browser tests for the drag mechanics themselves, as opposed to what any one
 * feature does with them.
 *
 * Three rules the editor relies on everywhere, and which belong to the drag
 * toolkit rather than to rows, columns or containers: a region's drawer stays
 * where it is, a list moves only its own children, and a handle that covers a
 * drawer still lets the tools in it be clicked.
 *
 * Runs against the built files in `dist`, so run `npm run build` first if you
 * changed anything under `src`.
 */

var cdp = require('./cdp');

var FIXTURE = '/test/fixtures/grid.html?init=manual';

/** A column holding two nested rows, which are the blocks being dragged. */
var NESTED = `
    if (window.fixture.editor()) { window.fixture.editor().destroy(); }
    document.querySelector('#myGrid').innerHTML = (
        '<div class="row"><div class="column col-12" id="outer">' +
        '<div class="row" id="one"><div class="column col-12" id="inner">' +
        '<div class="ge-content"><p>nested row one, tall enough to aim at</p></div>' +
        '</div></div>' +
        '<div class="row" id="two"><div class="column col-12">' +
        '<div class="ge-content"><p>nested row two, also tall enough</p></div>' +
        '</div></div>' +
        '</div></div>'
    );
`;

var CHILDREN = `
    return Array.from(document.querySelector('#outer').children).map(function(node) {
        return node.id || node.className.split(' ')[0];
    }).join(',');
`;

async function drawerTests(t) {
    var page = await t.page(FIXTURE, `window.fixture`);

    await page.eval(NESTED + 'window.fixture.init(); return true;');
    var before = await page.eval(CHILDREN);

    // Aimed at the drawer itself, and then at the very top edge of the
    // column: both are "above the drawer" as far as the pointer is concerned
    await page.drag('#two > .ge-tools-drawer .ge-move', '#outer > .ge-tools-drawer', { yRatio: 0.1 });
    var ontoDrawer = await page.eval(CHILDREN);

    await page.drag('#two > .ge-tools-drawer .ge-move', '#outer', { yRatio: 0.005, steps: 24 });
    var ontoEdge = await page.eval(CHILDREN);

    t.check('a block dropped on a region’s drawer lands after it, not above it',
        before === 'ge-tools-drawer,one,two,ge-resize-handle' &&
        ontoDrawer.indexOf('ge-tools-drawer,two') === 0 &&
        ontoEdge.indexOf('ge-tools-drawer,two') === 0,
        { before: before, ontoDrawer: ontoDrawer, ontoEdge: ontoEdge });
}

async function ownChildrenTests(t) {
    var page = await t.page(FIXTURE, `window.fixture`);

    await page.eval(NESTED + 'window.fixture.init(); return true;');

    // The canvas sorts rows, and its selector matches every row under it,
    // nested ones included. Which list a drag belongs to is decided by the
    // rule that an item is a direct child of the list that moves it - without
    // it, grabbing a row three levels down would be the canvas's drag.
    var rule = await page.eval(`
        const list = Sortable.get(document.querySelector('#myGrid'));
        const ask = function(node) {
            return list.options.filter.call(list, { target: node }, node, list);
        };
        return {
            selectorMatchesNested: document.querySelector('#one').matches(list.options.draggable),
            nestedRowRefused: ask(document.querySelector('#one')),
            ownRowAccepted: ask(document.querySelector('#myGrid > .row')),
        };
    `);
    t.check('a list moves its own children only, however deep the selector matches',
        rule.selectorMatchesNested && rule.nestedRowRefused === true &&
        rule.ownRowAccepted === false,
        rule);

    // And the drag that follows from it: the nested row reorders inside the
    // column it lives in, which is the list that owns it
    await page.drag('#two > .ge-tools-drawer .ge-move', '#one', { yRatio: 0.15 });
    var reordered = await page.eval(`
        return {
            inColumn: Array.from(document.querySelectorAll('#outer > .row')).map(function(row) { return row.id; }).join(','),
            atCanvasLevel: document.querySelectorAll('#myGrid > .row').length,
        };
    `);
    t.check('so a nested row reorders within its own column',
        reordered.inColumn === 'two,one' && reordered.atCanvasLevel === 1, reordered);
}

async function handleTests(t) {
    var page = await t.page(FIXTURE, `window.fixture`);

    // With the whole drawer as the handle, every tool in it sits under the
    // thing that starts a drag, so a real click has to survive being filtered
    var before = await page.eval(NESTED + `
        window.fixture.init({ drag_handle: 'drawer', confirm_delete: false });
        return {
            rows: document.querySelectorAll('#outer > .row').length,
            tools: Array.from(document.querySelectorAll('#two > .ge-tools-drawer > a')).map(function(tool) {
                return tool.getAttribute('class').split(' ')[0];
            }),
        };
    `);
    await page.click('#two > .ge-tools-drawer .ge-delete-row');
    await cdp.sleep(400);
    var deleted = await page.eval(`return Array.from(document.querySelectorAll('#outer > .row')).map(function(row) { return row.id; });`);
    t.check('a tool inside the handle is still a tool: clicking delete deletes',
        before.rows === 2 && before.tools.indexOf('ge-move') === -1 &&
        deleted.join(',') === 'one',
        { before: before, left: deleted });

    var dragsStill = await page.eval(`
        return { handle: Sortable.get(document.querySelector('#outer')).options.handle };
    `);
    t.check('and the whole drawer is what drags',
        dragsStill.handle === '.ge-tools-drawer', dragsStill);

    var errors = page.errors();
    t.check('the sorting tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

/**
 * The pieces' drawers with the whole drawer as the handle. Without the move
 * tool they were all tools - a navbar link's was a gear and a bin, side by
 * side - and a tool never starts a drag, so there was nowhere to take hold
 * of a tab, an accordion item or a link. Each is now a capsule with a grip at
 * its start, and the grip drags.
 */
async function paneDrawerTests(t) {
    var page = await t.page(FIXTURE, `window.fixture`);

    await page.eval(`
        document.documentElement.style.scrollBehavior = 'auto';
        if (window.fixture.editor()) { window.fixture.editor().destroy(); }
        document.querySelector('#myGrid').innerHTML =
            '<div class="row"><div class="column col-6" id="c1"></div><div class="column col-6" id="c2"></div></div>' +
            '<div class="row"><div class="column col-12" id="c3"></div></div>' +
            '<div class="row"><div class="column col-4" id="c4"></div><div class="column col-8" id="c5"></div></div>';
        window.fixture.init({
            plugins: window.fixture.plugins(['tabs', 'accordion', 'navbar', 'sidenav', 'carousel']),
            drag_handle: 'drawer',
            confirm_delete: false,
        });
        const ge = window.fixture.editor();
        ge.createContainer('tabs', { appendTo: document.querySelector('#c1') }).id = 'tabsT';
        ge.createContainer('accordion', { appendTo: document.querySelector('#c2') }).id = 'accA';
        ge.createContainer('navbar', { appendTo: document.querySelector('#c3') }).id = 'navN';
        ge.createContainer('sidenav', { appendTo: document.querySelector('#c4') }).id = 'sideS';
        ge.createContainer('carousel', { appendTo: document.querySelector('#c5') }).id = 'carC';

        // Each list's pieces named in the order they start in
        const name = function(prefix, nodes) {
            Array.from(nodes).forEach(function(node, i) { node.id = prefix + (i + 1); });
        };
        name('tab', document.querySelectorAll('#tabsT .ge-tab'));
        name('acc', document.querySelectorAll('#accA .ge-accordion-item'));
        name('link', document.querySelectorAll('#navN .ge-nav-list > .ge-nav-link'));
        name('item', document.querySelectorAll('#navN .ge-nav-menu-item'));
        name('side', document.querySelectorAll('#sideS .ge-nav-list > .ge-nav-link'));
        return true;
    `);

    // Where the grip is: inside the drawer, on none of its tools
    var grips = await page.eval(`
        const drawer = function(node) { return node.querySelector(':scope > .ge-tools-drawer'); };
        const grip = function(node) {
            const d = drawer(node);
            d.scrollIntoView({ block: 'center' });
            const r = d.getBoundingClientRect();
            return document.elementFromPoint(r.left + 7, r.top + r.height / 2) === d;
        };
        const plain = function(node) {
            return getComputedStyle(drawer(node), '::before').content === 'none';
        };
        return {
            grips: ['#tab1', '#acc1', '#link1', '#item1', '#side1',
                '#navN .ge-nav-dropdown', '#navN .ge-nav-list'].map(function(selector) {
                return selector + ':' + grip(document.querySelector(selector));
            }),
            brandPlain: plain(document.querySelector('#navN .ge-nav-brand')) &&
                plain(document.querySelector('#sideS .ge-nav-brand')),
            slidePlain: plain(document.querySelector('#carC .ge-carousel-item')),
        };
    `);
    t.check('with drag_handle drawer a piece’s drawer has a grip that is no tool, the brand’s and a slide’s none',
        grips.grips.every(function(each) { return /:true$/.test(each); }) && grips.brandPlain && grips.slidePlain,
        grips);

    // Taken by the grip, the second of each list goes before the first
    var drawer = ' > .ge-tools-drawer';
    var GRIP = { fromDx: 7, xRatio: 0.1, yRatio: 0.15, steps: 20 };
    await page.drag('#tab2' + drawer, '#tab1', GRIP);
    await page.drag('#acc2' + drawer, '#acc1', GRIP);
    await page.drag('#link2' + drawer, '#link1', GRIP);
    await page.drag('#item2' + drawer, '#item1', GRIP);
    await page.drag('#side2' + drawer, '#side1', GRIP);

    var orders = await page.eval(`
        const ids = function(selector) {
            return Array.from(document.querySelectorAll(selector)).map(function(node) { return node.id; }).slice(0, 2).join(',');
        };
        return {
            tabs: ids('#tabsT .ge-tab'),
            accordion: ids('#accA .ge-accordion-item'),
            links: ids('#navN .ge-nav-list > .ge-nav-link'),
            menu: ids('#navN .ge-nav-menu-item'),
            sidenav: ids('#sideS .ge-nav-list > .ge-nav-link'),
        };
    `);
    t.check('and dragged by it, a tab, an accordion item, a navbar link, a menu item and a sidenav link reorder',
        orders.tabs === 'tab2,tab1' && orders.accordion === 'acc2,acc1' && orders.links === 'link2,link1' &&
        orders.menu === 'item2,item1' && orders.sidenav === 'side2,side1',
        orders);

    // The tools in the capsule are still tools
    await page.click('#link1' + drawer + ' .ge-delete-pane');
    await cdp.sleep(300);
    var deleted = await page.eval(`return !document.querySelector('#link1') && !!document.querySelector('#link2');`);
    t.check('and a tool in the capsule is still a tool: its bin deletes the link', deleted);

    var errors = page.errors();
    t.check('the pane drawer tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

async function reinitTests(t) {
    var page = await t.page(FIXTURE, `window.fixture`);

    // Every add runs init() over the whole canvas, and init makes the canvas
    // sortable: a list already made keeps its instance rather than gather one
    // more per change, and a list taken off the canvas loses its own
    var made = await page.eval(NESTED + `
        window.fixture.init({ confirm_delete: false });
        let created = 0;
        const create = Sortable.create;
        Sortable.create = function() { created++; return create.apply(this, arguments); };
        const add = function() {
            const before = created;
            document.querySelector('.ge-addRowGroup a').click();
            return created - before;
        };
        const firstAdd = add();
        const secondAdd = add();
        const thirdAdd = add();
        const removed = document.querySelector('#two');
        removed.querySelector('.ge-delete-row').click();
        await new Promise(function(resolve) { setTimeout(resolve, 600); });
        add();
        Sortable.create = create;
        return {
            firstAdd: firstAdd, secondAdd: secondAdd, thirdAdd: thirdAdd,
            removedGone: !document.body.contains(removed),
            removedKeepsInstance: !!Sortable.get(removed.querySelector('.column')),
            outerKeepsInstance: !!Sortable.get(document.querySelector('#outer')),
        };
    `);
    t.check('an add makes only the new lists sortable, however many adds came before',
        made.firstAdd > 0 && made.secondAdd === made.firstAdd && made.thirdAdd === made.firstAdd, made);
    t.check('a list taken off the canvas loses its instance, the others keep theirs',
        made.removedGone && !made.removedKeepsInstance && made.outerKeepsInstance, made);

    // And the lists that were already there still drag
    await page.drag('#one > .ge-tools-drawer .ge-move', '#outer > .ge-tools-drawer', { yRatio: 0.1 });
    var order = await page.eval(CHILDREN);
    t.check('after several adds a list still drags', order.indexOf('ge-tools-drawer,one') === 0, order);
}

module.exports = {
    name: 'sorting',
    description: 'the drag mechanics every feature relies on',
    run: async function(t) {
        await drawerTests(t);
        await ownChildrenTests(t);
        await handleTests(t);
        await paneDrawerTests(t);
        await reinitTests(t);
    },
};

if (require.main === module) {
    require('./run').main(['sorting']);
}
