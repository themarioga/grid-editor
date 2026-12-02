/**
 * Browser tests for where a navbar's brand stands and how a sidebar's brand
 * is aligned (spec navbar-brand-position): the brand as a piece among the
 * area's, its mobile copy and how the two are kept alike, the alignments,
 * and how they all survive a change of folding.
 *
 * Checks are named "BP AC-nn" after that spec's criteria, so they do not read
 * as the navbar spec's own of the same number.
 *
 * Runs against the built files in `dist`.
 */

var navbar = require('./navbar');

var EXTRA = `
    /** A navbar of two lists, L1 and L2, brand first: the default one, with a second list. */
    window.two = function(settings, create) {
        start(settings, create);
        const html = exported();
        const first = one('ul.navbar-nav', html);
        first.id = 'L1';
        first.insertAdjacentHTML('afterend', '<ul class="navbar-nav" id="L2"><li class="nav-item"><a class="nav-link" href="#">Z</a></li></ul>');
        start(settings, false, html.innerHTML);
    };
    window.area = function(root) { return one('.navbar-collapse, .offcanvas-body', root || nb()) ; };
    window.wrapOf = function(root) { return one('nav > div', root || nb()); };
    /** The children of a wrap or area as short names: B brand, Bd/Bm its copies, T toggler, H spacer, A area, L1/L2 lists. */
    window.shape = function(node) {
        return kids(node).filter(function(child) { return !child.matches('.ge-tools-drawer, .ge-resize-handle'); }).map(function(child) {
            if (child.matches('.navbar-brand')) {
                return child.classList.contains('d-none') ? 'Bd' : /d-\\w+-none/.test(child.className) ? 'Bm' : 'B';
            }
            if (child.matches('.navbar-toggler.invisible')) { return 'H'; }
            if (child.matches('.navbar-toggler')) { return 'T'; }
            if (child.matches('.navbar-collapse, .offcanvas')) { return 'A'; }
            if (child.id) { return child.id; }
            return child.tagName.toLowerCase() + '.' + child.className;
        }).join(',');
    };
    window.shapes = function(root) { return { wrap: shape(wrapOf(root)), area: shape(area(root)) }; };
    /** The brand that is a piece: the single one, or the desktop copy of a pair. */
    window.desk = function(root) { return all('.navbar-brand', root || nb()).filter(function(node) { return !/d-\\w+-none/.test(node.className) || node.classList.contains('d-none'); })[0]; };
    window.mob = function(root) { return all('.navbar-brand', root || nb()).filter(function(node) { return /d-\\w+-none/.test(node.className) && !node.classList.contains('d-none'); })[0]; };
    window.mode = function(value) { change(option(brandGear(), 'brand_mobile'), value); };
    window.align = function(value) { change(option(brandGear(), 'align'), value); };
    window.navSet = function(name, value) { change(option(gearOf(nb()), name), value); };
    /** A node's own classes, the editor's left out, in order: the order the classes come in is not what is tested. */
    window.bare = function(node) {
        return node ? node.className.split(/\\s+/).filter(function(name) { return name && !/^ge-/.test(name); }).sort().join(' ') : null;
    };
    window.view = function(key) { all('[data-ge-view]').forEach(function(b) { if (b.getAttribute('data-ge-view') === key) { b.click(); } }); };
    /** A gear clicked twice closes its panel: click again when the first click closed it. */
    window.gearOf = function(node) { return gear(node) || gear(node); };
    window.brandGear = function() { return gearOf(one('.ge-nav-brand:not(.ge-nav-brand-mirror)', nb())); };
    document.documentElement.style.scrollBehavior = 'auto';
    return true;
`;

/** Two class lists alike whatever their order: bare() sorts its own. */
function same(actual, expected) { return actual === expected.split(' ').sort().join(' '); }

var GRIP = '.ge-nav-brand:not(.ge-nav-brand-mirror):not(.ge-nav-brand-still) > .ge-tools-drawer .ge-move';

/** Drag the brand onto a list: before it (a low xRatio) or after it (a high one). */
async function dragBrand(page, list, xRatio, yRatio) {
    await page.drag(GRIP, '#myGrid #' + list, { xRatio: xRatio, yRatio: yRatio || 0.5, steps: 16 });
    await page.eval('return until(function() { return !document.querySelector(".ge-drag-chosen"); });');
}

async function dragTests(t, page) {
    var plain = await page.eval(`
        two();
        const html = exported();
        return { shapes: shapes(html), classes: bare(one('.navbar-brand', html)), count: all('.navbar-brand', html).length };
    `);
    t.check('BP AC-01 a default navbar starts with a single brand without visibility classes, then the toggler',
        plain.shapes.wrap === 'B,T,A' && plain.count === 1 && same(plain.classes, 'navbar-brand'), plain);

    await dragBrand(page, 'L2', 0.1);
    var between = await page.eval(`
        const html = exported();
        return { shapes: shapes(html), desk: bare(desk(html)), mob: bare(mob(html)), canvas: shapes() };
    `);
    t.check('BP AC-02 a brand dragged between two lists stays there for wide screens and gets a copy beside the toggler',
        between.shapes.wrap === 'Bm,T,A' && between.shapes.area === 'L1,Bd,L2' &&
        same(between.desk, 'navbar-brand d-none d-lg-block') && same(between.mob, 'navbar-brand d-lg-none'), between);

    await dragBrand(page, 'L1', 0.1);
    var back = await page.eval(`
        const html = exported();
        return { shapes: shapes(html), classes: bare(one('.navbar-brand', html)), count: all('.navbar-brand', html).length };
    `);
    t.check('BP AC-03 dragged back before the first list, the brand is single again, as a new navbar\'s',
        back.shapes.wrap === 'B,T,A' && back.count === 1 && same(back.classes, 'navbar-brand') && back.shapes.area === 'L1,L2', back);

    await dragBrand(page, 'L2', 0.9);
    var last = await page.eval('return shapes(exported());');
    t.check('BP AC-04 a brand dragged after the last list goes last in the area, with its copy before the toggler',
        last.wrap === 'Bm,T,A' && last.area === 'L1,L2,Bd', last);

    var stray = await page.eval(`
        start();
        const before = shapes(exported());
        window.__before = before;
        return before;
    `);
    await page.drag(GRIP, '#myGrid .navbar-toggler', { xRatio: 0.5, steps: 16 });
    var refused = await page.eval('const now = shapes(exported()); return { before: window.__before, now: now };');
    t.check('BP AC-28 a brand dropped beside the toggler, out of the area, goes back where it was',
        JSON.stringify(refused.before) === JSON.stringify(refused.now), refused);

    await page.eval(`two(); window.__before = shapes(exported()); return true;`);
    await page.drag('#myGrid #L1 > .ge-tools-drawer .ge-move', '#myGrid .navbar-toggler', { xRatio: 0.5, steps: 16 });
    var list = await page.eval('return { before: window.__before, now: shapes(exported()) };');
    t.check('BP AC-29 a list dropped beside the toggler, out of the area, goes back where it was',
        JSON.stringify(list.before) === JSON.stringify(list.now), list);

    // Never expanded, the lists stand one above the other, and a brand
    // coming down from the top of the area goes past what it reaches
    await page.eval(`two({}, { expand: false, brand_mobile: 'collapsed' }); return true;`);
    await dragBrand(page, 'L1', 0.5, 0.9);
    var never = await page.eval(`
        const html = exported();
        return { shapes: shapes(html), count: all('.navbar-brand', html).length };
    `);
    t.check('BP AC-27 with Expand never and Folded the brand moves in the area, a single copy',
        never.shapes.area === 'L1,B,L2' && never.count === 1 && never.shapes.wrap === 'T,A', never);

    var errors = page.errors();
    t.check('the brand drag tests logged no errors', errors.length === 0, errors.slice(0, 5));
}

/** A navbar of two lists with the brand set between them, as AC-02 leaves it, without a drag. */
var BETWEEN = `{
    two();
    const html = exported();
    const brand = one('.navbar-brand', html);
    const mirror = brand.cloneNode(true);
    mirror.classList.add('d-lg-none');
    brand.classList.add('d-none', 'd-lg-block');
    one('#L2', html).before(brand);
    one('.navbar-toggler', html).before(mirror);
    start({}, false, html.innerHTML);
}`;

async function modeTests(t, page) {
    var modes = await page.eval(`
        const out = {};
        for (const value of ['right', 'center', 'collapsed']) {
            ${BETWEEN}
            mode(value);
            const html = exported();
            out[value] = { shapes: shapes(html), count: all('.navbar-brand', html).length, desk: bare(desk(html)) };
        }
        const spacer = one('.navbar-toggler.invisible', (function() { ${BETWEEN} mode('center'); return exported(); })());
        out.spacer = spacer && spacer.outerHTML;
        return out;
    `);
    t.check('BP AC-05 Right puts the mobile copy after the toggler and leaves the desktop one',
        modes.right.shapes.wrap === 'T,Bm,A' && modes.right.shapes.area === 'L1,Bd,L2', modes.right);
    t.check('BP AC-06 Centered puts a hidden toggler-sized spacer before the mobile copy',
        modes.center.shapes.wrap === 'H,Bm,T,A' && /aria-hidden="true"/.test(modes.spacer) && /navbar-toggler-icon/.test(modes.spacer), modes);
    t.check('BP AC-07 Folded leaves a single brand between the lists, with no visibility classes and nothing beside the toggler',
        modes.collapsed.shapes.wrap === 'T,A' && modes.collapsed.shapes.area === 'L1,B,L2' && modes.collapsed.count === 1 &&
        same(modes.collapsed.desk, 'navbar-brand'), modes.collapsed);

    var first = await page.eval(`
        const out = {};
        for (const value of ['center', 'right', 'collapsed']) {
            two();
            mode(value);
            const html = exported();
            out[value] = { shapes: shapes(html), count: all('.navbar-brand', html).length };
        }
        return out;
    `);
    t.check('BP AC-08 a brand at the start, Centered: spacer, brand, toggler, area, one brand',
        first.center.shapes.wrap === 'H,B,T,A' && first.center.count === 1, first.center);
    t.check('BP AC-09 a brand at the start, Right: toggler, brand, area, one brand',
        first.right.shapes.wrap === 'T,B,A' && first.right.count === 1, first.right);
    t.check('BP AC-10 a brand at the start, Folded: the brand is the area\'s first child and the toggler the wrap\'s',
        first.collapsed.shapes.wrap === 'T,A' && first.collapsed.shapes.area === 'B,L1,L2', first.collapsed);

    var back = await page.eval(`
        ${BETWEEN}
        mode('collapsed');
        mode('left');
        const fromFolded = shapes(exported());
        ${BETWEEN}
        mode('center');
        mode('left');
        return { fromFolded: fromFolded, fromCenter: shapes(exported()) };
    `);
    t.check('BP AC-11 from Folded between the lists, Left brings back the pair of AC-02',
        back.fromFolded.wrap === 'Bm,T,A' && back.fromFolded.area === 'L1,Bd,L2', back);
    t.check('BP AC-12 from Centered, Left takes the spacer away',
        back.fromCenter.wrap === 'Bm,T,A' && back.fromCenter.area === 'L1,Bd,L2', back);
}

async function copyTests(t, page) {
    var copies = await page.eval(`
        ${BETWEEN}
        rename(one(':scope > .ge-pane-label', desk()), 'ACME');
        let html = exported();
        const renamed = [desk(html).textContent, mob(html).textContent];
        const section = brandGear();
        change(option(section, 'href'), '/home');
        change(option(section, 'image'), LOGO);
        change(option(brandGear(), 'alt'), 'A');
        change(option(brandGear(), 'image_height'), '40');
        html = exported();
        const img = '<img src="' + LOGO + '" alt="A" height="40">';
        const panel = [desk(html), mob(html)].map(function(node) { return node.innerHTML.indexOf(img) === 0 && node.getAttribute('href') === '/home'; });
        ${BETWEEN}
        rename(one(':scope > .ge-pane-label', mob()), 'X');
        html = exported();
        const fromMobile = [desk(html).textContent, mob(html).textContent];
        return { renamed: renamed, panel: panel, fromMobile: fromMobile };
    `);
    t.check('BP AC-13 the desktop copy renamed in place renames the mobile one', copies.renamed.join() === 'ACME,ACME', copies);
    t.check('BP AC-14 an image, its alt and height and a URL set in the brand\'s panel go to both copies', copies.panel.join() === 'true,true', copies);
    t.check('BP AC-15 the mobile copy renamed in place renames the desktop one', copies.fromMobile.join() === 'X,X', copies);

    var kept = await page.eval(`
        two();
        let html = exported();
        const brand = one('.navbar-brand', html);
        const mirror = brand.cloneNode(true);
        mirror.classList.add('d-lg-none');
        brand.classList.add('d-none', 'd-lg-block', 'fw-bold');
        brand.id = 'logo';
        one('#L2', html).before(brand);
        one('.navbar-toggler', html).before(mirror);
        start({}, false, html.innerHTML);
        rename(one(':scope > .ge-pane-label', desk()), 'New');
        html = exported();
        return { desk: desk(html).id, mob: mob(html).id, bold: mob(html).classList.contains('fw-bold') };
    `);
    t.check('BP AC-16 the mobile copy takes the desktop one\'s classes but not its id', kept.desk === 'logo' && !kept.mob && kept.bold, kept);

    var seen = await page.eval(`
        ${BETWEEN}
        const out = {};
        view('xl');
        out.desktop = [visible(desk()), visible(mob())];
        view('xs');
        out.mobile = [visible(desk()), visible(mob())];
        view('all');
        out.all = [visible(desk()), visible(mob())];
        return out;
    `);
    t.check('BP AC-17 the desktop view shows the desktop copy and not the mobile one', seen.desktop.join() === 'true,false', seen);
    t.check('BP AC-18 the mobile view shows the mobile copy and not the desktop one', seen.mobile.join() === 'false,true', seen);
    t.check('BP AC-19 the all view follows the window: wide, the desktop copy', seen.all.join() === 'true,false', seen);

    var sameNode = await page.eval(`
        ${BETWEEN}
        view('xs');
        const section = gearOf(mob());
        change(option(section, 'href'), '/m');
        view('all');
        const html = exported();
        return [desk(html).getAttribute('href'), mob(html).getAttribute('href')];
    `);
    t.check('BP AC-39 the mobile copy\'s gear opens the same panel, and what it changes goes to both', sameNode.join() === '/m,/m', sameNode);
}

async function foldingTests(t, page) {
    var expand = await page.eval(`
        const out = {};
        ${BETWEEN}
        navSet('expand', 'md');
        let html = exported();
        out.md = { desk: bare(desk(html)), mob: bare(mob(html)), lg: /d-lg-/.test(ge().getHtml()) };
        navSet('expand', 'true');
        html = exported();
        out.always = { shapes: shapes(html), count: all('.navbar-brand', html).length, classes: bare(one('.navbar-brand', html)),
            disabled: option(brandGear(), 'brand_mobile').disabled };
        navSet('expand', 'lg');
        out.back = shapes(exported());
        return out;
    `);
    t.check('BP AC-20 a change of Expand moves the copies\' breakpoint classes along',
        same(expand.md.desk, 'navbar-brand d-none d-md-block') && same(expand.md.mob, 'navbar-brand d-md-none') && !expand.md.lg, expand.md);
    t.check('BP AC-21 Expand always leaves a single brand between the lists, and Brand on mobile disabled',
        expand.always.count === 1 && same(expand.always.classes, 'navbar-brand') && expand.always.disabled &&
        /L1,B,L2/.test(expand.always.shapes.area + ',' + expand.always.shapes.wrap), expand.always);
    t.check('BP AC-22 back to Expand lg, the pair comes back', expand.back.wrap === 'Bm,T,A' && expand.back.area === 'L1,Bd,L2', expand.back);

    var collapse = await page.eval(`
        const out = {};
        ${BETWEEN}
        navSet('collapse', 'none');
        let html = exported();
        out.none = { wrap: shape(wrapOf(html)), count: all('.navbar-brand', html).length, disabled: option(brandGear(), 'brand_mobile').disabled };
        navSet('collapse', 'collapse');
        out.collapse = shapes(exported());
        ${BETWEEN}
        navSet('collapse', 'offcanvas');
        html = exported();
        out.offcanvas = { wrap: shape(wrapOf(html)), body: shape(one('.offcanvas-body', html)) };
        return out;
    `);
    t.check('BP AC-23 no folding: no toggler, the pieces in the wrap with a single brand between the lists, Brand on mobile disabled',
        collapse.none.wrap === 'L1,B,L2' && collapse.none.count === 1 && collapse.none.disabled, collapse.none);
    t.check('BP AC-24 folding again brings the pair back in the new area', collapse.collapse.wrap === 'Bm,T,A' && collapse.collapse.area === 'L1,Bd,L2', collapse.collapse);
    t.check('BP AC-25 with an offcanvas the desktop copy stays between the lists in its body, the mobile one before the toggler',
        collapse.offcanvas.wrap === 'Bm,T,A' && collapse.offcanvas.body === 'L1,Bd,L2', collapse.offcanvas);

    var never = await page.eval(`
        two({ drawer: 'drag_handle' }, { expand: false });
        const brand = desk();
        const tools = kids(one(':scope > .ge-tools-drawer', brand)).map(function(node) { return node.className; }).join(' ');
        return { move: /ge-move/.test(tools), gear: /ge-settings/.test(tools), bin: /ge-delete-pane/.test(tools), still: brand.classList.contains('ge-nav-brand-still') };
    `);
    t.check('BP AC-26 with Expand never and Left the brand has a gear and a bin but does not move',
        !never.move && never.gear && never.bin && never.still, never);
}

async function removalTests(t, page) {
    var off = await page.eval(`
        ${BETWEEN}
        navSet('brand', false);
        const html = exported();
        return { count: all('.navbar-brand', html).length, wrap: shape(wrapOf(html)) };
    `);
    t.check('BP AC-30 unchecking Brand takes off both copies and any spacer', off.count === 0 && off.wrap === 'T,A', off);

    var on = await page.eval(`
        two({ navbar: { brand_mobile: 'right' } });
        navSet('brand', false);
        navSet('brand', true);
        const html = exported();
        return { wrap: shape(wrapOf(html)), count: all('.navbar-brand', html).length };
    `);
    t.check('BP AC-31 checking Brand again puts a single brand where the brand_mobile setting says', on.wrap === 'T,B,A' && on.count === 1, on);

    var bin = await page.eval(`
        ${BETWEEN}
        const gone = await remove(desk());
        const html = exported();
        return { gone: gone, count: all('.navbar-brand', html).length, wrap: shape(wrapOf(html)), box: option(gearOf(nb()), 'brand').checked };
    `);
    t.check('BP AC-32 the brand\'s bin takes off both copies and unchecks Brand', bin.gone && bin.count === 0 && bin.wrap === 'T,A' && !bin.box, bin);

    // A step waits out the drop's animation, as the default delay does: a
    // shorter one would make a step of the moment the lists are still sliding
    await page.eval(`two({ history: { delay: 300 } }); return true;`);
    await dragBrand(page, 'L2', 0.1);
    var undone = await page.eval(`
        const moved = shapes(exported());
        await wait(500);
        ge().undo();
        await wait(50);
        const html = exported();
        return { moved: moved, shapes: shapes(html), count: all('.navbar-brand', html).length };
    `);
    t.check('BP AC-33 one undo takes back a brand\'s drag: a single brand first',
        /Bd/.test(undone.moved.area) && undone.shapes.wrap === 'B,T,A' && undone.count === 1, undone);
}

async function optionTests(t, page) {
    var options = await page.eval(`
        start({}, { brand_mobile: 'center' });
        const center = shape(wrapOf(exported()));
        start({}, { brand_mobile: 'top' });
        const top = { warned: warnings.some(function(text) { return /brand_mobile/.test(text) && /top/.test(text); }), wrap: shape(wrapOf(exported())) };
        start({}, { brand: false, brand_mobile: 'top' });
        const quiet = { warnings: warnings.length, count: all('.navbar-brand', exported()).length };
        return { center: center, top: top, quiet: quiet };
    `);
    t.check('BP AC-34 the brand_mobile option center makes spacer, brand, toggler, area', options.center === 'H,B,T,A', options);
    t.check('BP AC-35 a brand_mobile the navbar does not take is warned about and Left used', options.top.warned && options.top.wrap === 'B,T,A', options.top);
    t.check('BP AC-36 with no brand a wrong brand_mobile is not warned about', options.quiet.warnings === 0 && options.quiet.count === 0, options.quiet);
}

async function hostTests(t, page) {
    var paired = await page.eval(`
        ${BETWEEN}
        const select = option(brandGear(), 'brand_mobile');
        const grips = all('.navbar-brand', nb()).filter(function(node) { return one(':scope > .ge-tools-drawer .ge-move', node); }).length;
        return { mode: select.value, disabled: select.disabled, grips: grips };
    `);
    t.check('BP AC-37 a host\'s pair is read as one brand: Left in its panel and a single piece that moves',
        paired.mode === 'left' && !paired.disabled && paired.grips === 1, paired);

    var loose = await page.eval(`
        two();
        const html = exported();
        const extra = one('.navbar-brand', html).cloneNode(true);
        extra.textContent = 'Other';
        one('#L2', html).before(extra);
        start({}, false, html.innerHTML);
        const brands = all('.navbar-brand', nb());
        rename(one(':scope > .ge-pane-label', brands[0]), 'Changed');
        const out = all('.navbar-brand', exported()).map(function(node) { return node.textContent; });
        return { texts: out, disabled: option(gearOf(brands[1]), 'brand_mobile').disabled };
    `);
    t.check('BP AC-38 two brands that are no pair are left alone: editing one does not touch the other, Brand on mobile disabled',
        loose.texts.join() === 'Changed,Other' && loose.disabled, loose);
}

async function alignTests(t, page) {
    var aligned = await page.eval(`
        const out = {};
        for (const value of ['end', 'center', 'bar']) {
            ${BETWEEN}
            align(value);
            const html = exported();
            out[value] = { desk: bare(desk(html)), mob: bare(mob(html)) };
        }
        two();
        align('center');
        let html = exported();
        out.first = { shapes: shapes(html), desk: bare(desk(html)) };
        align('after');
        html = exported();
        out.after = { shapes: shapes(html), count: all('.navbar-brand', html).length };
        ${BETWEEN}
        align('bar');
        mode('collapsed');
        html = exported();
        out.folded = { brands: all('.navbar-brand', html).map(bare), barOff: one('option[value="bar"]', option(brandGear(), 'align')).disabled };
        ${BETWEEN}
        navSet('collapse', 'none');
        align('bar');
        out.unfolded = all('.navbar-brand', exported()).map(bare);
        ${BETWEEN}
        align('bar');
        view('xs');
        view('xl');
        rename(one(':scope > .ge-pane-label', desk()), 'Kept');
        html = exported();
        out.kept = { desk: bare(desk(html)), mob: bare(mob(html)) };
        return out;
    `);
    t.check('BP AC-48 At the end gives the desktop copy ms-auto and not the mobile one',
        same(aligned.end.desk, 'navbar-brand d-none d-lg-block ms-auto') && same(aligned.end.mob, 'navbar-brand d-lg-none'), aligned.end);
    t.check('BP AC-49 Centered gives the desktop copy mx-auto and no other alignment',
        same(aligned.center.desk, 'navbar-brand d-none d-lg-block mx-auto') && same(aligned.center.mob, 'navbar-brand d-lg-none'), aligned.center);
    t.check('BP AC-50 Bar center gives the desktop copy position-absolute start-50 translate-middle-x, the mobile one none of it',
        same(aligned.bar.desk, 'navbar-brand d-none d-lg-block position-absolute start-50 translate-middle-x') && same(aligned.bar.mob, 'navbar-brand d-lg-none'), aligned.bar);
    t.check('BP AC-51 a brand at the start, Centered, makes a pair: the mobile copy before the toggler and the desktop one first in the area with mx-auto',
        aligned.first.shapes.wrap === 'Bm,T,A' && aligned.first.shapes.area === 'Bd,L1,L2' && /mx-auto/.test(aligned.first.desk), aligned.first);
    t.check('BP AC-52 back to After the previous, the brand is single again', aligned.after.shapes.wrap === 'B,T,A' && aligned.after.count === 1, aligned.after);
    t.check('BP AC-53 Folded turns Bar center into Centered and disables Bar center',
        same(aligned.folded.brands.join('|'), 'navbar-brand mx-auto') && aligned.folded.barOff, aligned.folded);
    t.check('BP AC-54 without folding a single brand takes Bar center',
        same(aligned.unfolded.join('|'), 'navbar-brand position-absolute start-50 translate-middle-x'), aligned.unfolded);
    t.check('BP AC-56 the alignment survives an edit and a change of view, and stays off the mobile copy',
        /position-absolute start-50 translate-middle-x/.test(aligned.kept.desk) && same(aligned.kept.mob, 'navbar-brand d-lg-none'), aligned.kept);

    var hosted = await page.eval(`
        two();
        const html = exported();
        const brand = one('.navbar-brand', html);
        brand.classList.add('ms-auto');
        one('#L2', html).after(brand);
        start({}, false, html.innerHTML);
        const section = brandGear();
        return { align: option(section, 'align').value, mode: option(section, 'brand_mobile').value };
    `);
    t.check('BP AC-55 a host\'s brand with ms-auto in the area reads as At the end and Folded', hosted.align === 'end' && hosted.mode === 'collapsed', hosted);
}

async function sidenavTests(t, page) {
    var side = await page.eval(`
        const sn = function() { return one('#myGrid [data-ge-container="sidenav"]'); };
        const brandOf = function(root) { return one('[data-ge-nav="brand"]', root); };
        const sectionOf = function() { return gearOf(brandOf(sn())); };
        start({ drawer: 'drag_handle' }, false);
        ge().createContainer('sidenav', { appendTo: column() });
        change(option(sectionOf(), 'brand_align'), 'center');
        const centered = brandOf(exported()).className;
        change(option(sectionOf(), 'brand_align'), 'start');
        const left = brandOf(exported()).className;
        const drawer = one(':scope > .ge-tools-drawer', brandOf(sn()));
        const still = { move: !!one('.ge-move', drawer), plain: drawer.classList.contains('ge-nav-still') };
        start({}, false);
        ge().createContainer('sidenav', { appendTo: column(), brand_align: 'center' });
        const option_ = brandOf(exported()).className;
        start({}, false);
        ge().createContainer('sidenav', { appendTo: column(), brand_align: 'middle' });
        const wrong = { warned: warnings.some(function(text) { return /brand_align/.test(text); }), classes: brandOf(exported()).className };
        start({ sidenav: { brand_align: 'center' } }, false);
        ge().createContainer('sidenav', { appendTo: column() });
        const navSection = function() {
            const open = function() { one(':scope > .ge-tools-drawer .ge-settings', sn()).click(); return one('.ge-settings-body [data-ge-plugin="sidenav"]'); };
            return open() || open();
        };
        change(option(navSection(), 'brand'), false);
        change(option(navSection(), 'brand'), true);
        const again = brandOf(exported()).className;
        return { centered: centered, left: left, still: still, option: option_, wrong: wrong, again: again };
    `);
    var base = 'd-flex align-items-center mb-3 link-body-emphasis text-decoration-none fs-4';
    t.check('BP AC-40 a sidebar brand Centered gets justify-content-center besides its classes',
        side.centered.indexOf(base) === 0 && / justify-content-center/.test(side.centered), side);
    t.check('BP AC-41 back to Left, it loses justify-content-center', side.left === base, side);
    t.check('BP AC-42 the brand_align option center makes a centered brand', /justify-content-center/.test(side.option), side);
    t.check('BP AC-43 a brand_align the sidebar does not take is warned about and the brand is not centered',
        side.wrong.warned && !/justify-content-center/.test(side.wrong.classes), side.wrong);
    t.check('BP AC-44 a sidebar brand does not move: no move tool and a plain drawer', !side.still.move && side.still.plain, side.still);
    t.check('BP AC-45 a brand checked back on takes the sidenav.brand_align setting', /justify-content-center/.test(side.again), side);
}

module.exports = {
    name: 'navbarbrand',
    description: 'where a navbar brand stands, its mobile copy, and how a sidebar brand is aligned',
    run: async function(t) {
        var page = await t.page(navbar.FIXTURE, 'window.fixture');
        await page.eval(navbar.HELPERS);
        await page.eval(EXTRA);
        await page.send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 1400, deviceScaleFactor: 1, mobile: false });
        await dragTests(t, page);
        await modeTests(t, page);
        await copyTests(t, page);
        await foldingTests(t, page);
        await removalTests(t, page);
        await optionTests(t, page);
        await hostTests(t, page);
        await alignTests(t, page);
        await page.send('Emulation.clearDeviceMetricsOverride');
        await sidenavTests(t, page);
        var errors = page.errors();
        t.check('the brand position tests logged no errors', errors.length === 0, errors.slice(0, 5));
    },
};

if (require.main === module) {
    require('./run').main(['navbarbrand']);
}
