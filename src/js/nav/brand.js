/**
 * The brand of a navbar: where it stands among the pieces of the area, what
 * it does while the navbar is folded (its mode), and the copy it has beside
 * the toggler when the two places differ.
 *
 * Nothing of this is kept outside the markup: the mode and the place are read
 * from it each time. The shapes it is written in, with `bp` the navbar's
 * breakpoint:
 *
 *   left       brand, toggler, area          (the brand at the start: one brand)
 *   center     spacer, brand, toggler, area
 *   right      toggler, brand, area
 *   collapsed  toggler, area with the brand in it, wherever it stands
 *
 * A brand that is not first in the area, or that is aligned, and is shown
 * beside the toggler, is there twice: in the area with `d-none d-{bp}-block`,
 * the piece that moves, and beside the toggler with `d-{bp}-none`, its mirror,
 * which the plugin keeps the same.
 */
import * as dom from '../dom.js';
import * as pieces from './pieces.js';

export var MODES = ['left', 'center', 'right', 'collapsed'];
export var ALIGNS = ['after', 'end', 'center', 'bar'];

var ALIGN_CLASSES = { after: '', end: 'ms-auto', center: 'mx-auto', bar: 'position-absolute start-50 translate-middle-x' };
var ALIGN_NAMES = ['ms-auto', 'mx-auto', 'position-absolute', 'start-50', 'translate-middle-x'];
var SHOWN = /^d-(none|(sm|md|lg|xl|xxl)-(none|block))$/;

/** The mode a brand gets when nothing says otherwise: the navbar setting's, or left. */
export function defaultMode(ge) {
    var setting = (ge.settings.navbar || {}).brand_mobile;

    return MODES.indexOf(setting) !== -1 ? setting : 'left';
}

/** What the navbar's classes say of when it expands: a breakpoint, true for always, false for never. */
export function expandOf(container) {
    var nav = pieces.navOf(container);
    var expand = false;

    if (!nav) { return false; }

    Array.prototype.forEach.call(nav.classList, function(name) {
        if (name === 'navbar-expand') { expand = true; }
        if (/^navbar-expand-(sm|md|lg|xl|xxl)$/.test(name)) { expand = name.slice(14); }
    });

    return expand;
}

/** The invisible twin of the toggler a centered brand is balanced with. */
export function isSpacer(node) {
    return dom.is(node, 'span.navbar-toggler.invisible');
}

function spacerOf(wrap) {
    return dom.children(wrap, '.navbar-toggler').filter(isSpacer)[0] || null;
}

function makeSpacer() {
    var spacer = dom.element('span', { 'class': 'navbar-toggler invisible', 'aria-hidden': 'true' });

    spacer.appendChild(dom.element('span', { 'class': 'navbar-toggler-icon' }));

    return spacer;
}

/** The toggler of a navbar, which is not the spacer, or null. */
export function togglerOf(container) {
    var wrap = pieces.wrapOf(container);

    return wrap ? dom.children(wrap, '.navbar-toggler').filter(function(node) { return !isSpacer(node); })[0] || null : null;
}

/** Every `.navbar-brand` of a navbar: those beside the toggler, then those of the area. */
export function all(container) {
    var wrap = pieces.wrapOf(container);
    var area = pieces.areaOf(container);

    if (!wrap) { return []; }

    var found = dom.children(wrap, '.navbar-brand');

    return area && area !== wrap ? found.concat(dom.children(area, '.navbar-brand')) : found;
}

function alignOf(node) {
    if (dom.hasClass(node, 'position-absolute') && dom.hasClass(node, 'start-50')) { return 'bar'; }
    if (dom.hasClass(node, 'mx-auto')) { return 'center'; }

    return dom.hasClass(node, 'ms-auto') ? 'end' : 'after';
}

function setAlign(node, align) {
    dom.removeClass(node, ALIGN_NAMES.join(' '));
    if (ALIGN_CLASSES[align]) { dom.addClass(node, ALIGN_CLASSES[align]); }
    dom.dropEmptyClass(node);
}

function stripShown(node) {
    Array.prototype.filter.call(node.classList, function(name) { return SHOWN.test(name); })
        .forEach(function(name) { node.classList.remove(name); });
    dom.dropEmptyClass(node);
}

function before(node, other) {
    return !!(node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function firstOf(area) {
    return dom.children(area).filter(function(node) { return !dom.hasClass(node, 'ge-tools-drawer'); })[0] || null;
}

/**
 * What the markup says of a navbar's brand: its copies, which of them is the
 * piece (`source`) and which the mirror, its mode - null where the navbar has
 * no folded state - and its alignment. `recognized` is false for markup of
 * the host's with brands this plugin did not write: they are left alone.
 */
export function read(container) {
    var wrap = pieces.wrapOf(container);
    var area = pieces.areaOf(container);
    var brands = all(container);
    var state = {
        brands: brands,
        source: null,
        mirror: null,
        recognized: true,
        mode: null,
        align: 'after',
        bp: expandOf(container),
        toggler: togglerOf(container),
        wrap: wrap,
        area: area,
    };

    if (!brands.length) { return state; }

    if (brands.length === 1) {
        state.source = brands[0];
    } else {
        var bp = state.bp;
        var outside = brands.filter(function(node) { return node.parentElement === wrap; });
        var inside = brands.filter(function(node) { return node.parentElement === area; });

        if (brands.length === 2 && typeof bp === 'string' && area !== wrap && outside.length === 1 && inside.length === 1 &&
            dom.hasClass(outside[0], 'd-' + bp + '-none') &&
            dom.hasClass(inside[0], 'd-none') && dom.hasClass(inside[0], 'd-' + bp + '-block')) {
            state.source = inside[0];
            state.mirror = outside[0];
        } else {
            state.recognized = false;
            return state;
        }
    }

    state.align = alignOf(state.source);
    state.mode = modeOf(state);

    return state;
}

/** Whether the brand of a navbar has a folded state to set: a toggler, an area and a breakpoint or never. */
export function applies(state) {
    return !!state.toggler && state.bp !== true && !!state.area && state.area !== state.wrap;
}

function modeOf(state) {
    if (!applies(state)) { return null; }

    var outside = state.mirror || (state.source.parentElement === state.wrap ? state.source : null);

    if (spacerOf(state.wrap)) { return 'center'; }
    if (outside) { return before(outside, state.toggler) ? 'left' : 'right'; }

    return 'collapsed';
}

/**
 * The part of a brand the page sees, copied from one copy to the other: the
 * attributes of a link, the classes that are not of where it is shown, and
 * what it holds - with the editor's drawer and label left out. `relabel` is
 * given the copy written to, to make its text editable again.
 */
export function copyContent(from, to, relabel) {
    ['href', 'target', 'rel', 'title'].forEach(function(name) {
        if (from.hasAttribute(name)) { to.setAttribute(name, from.getAttribute(name)); } else { to.removeAttribute(name); }
    });

    var managed = function(name) { return /^ge-/.test(name) || SHOWN.test(name) || ALIGN_NAMES.indexOf(name) !== -1; };
    var kept = Array.prototype.filter.call(to.classList, managed);
    var given = Array.prototype.filter.call(from.classList, function(name) { return !managed(name); });

    to.className = given.concat(kept).join(' ');

    dom.children(to).concat(Array.prototype.filter.call(to.childNodes, function(node) { return node.nodeType !== 1; }))
        .filter(function(node) { return !(node.nodeType === 1 && dom.hasClass(node, 'ge-tools-drawer')); })
        .forEach(function(node) { node.remove(); });

    Array.prototype.forEach.call(from.childNodes, function(node) {
        if (node.nodeType === 1 && dom.hasClass(node, 'ge-tools-drawer')) { return; }

        if (node.nodeType === 1 && dom.hasClass(node, 'ge-pane-label')) {
            to.appendChild(document.createTextNode(node.textContent));
            return;
        }

        var copy = node.cloneNode(true);
        if (copy.nodeType === 1) { dom.all(copy, '.ge-pane-label').forEach(function(label) { dom.unwrap(label); }); }
        to.appendChild(copy);
    });

    if (relabel) { relabel(to); }
}

/** The other copy of a brand that has two, or null. */
export function otherOf(container, node) {
    var state = read(container);

    if (!state.mirror) { return null; }
    if (node === state.source) { return state.mirror; }

    return node === state.mirror ? state.source : null;
}

/** The other copy, made the same as `node`. */
export function syncFrom(container, node, relabel) {
    var other = otherOf(container, node);

    if (other) { copyContent(node, other, relabel); }
}

/** The mirror made the same as the piece: what the page gets, whatever was edited last. */
export function syncPair(container) {
    var state = read(container);

    if (state.mirror) { copyContent(state.source, state.mirror); }
}

function makeMirror(source, bp) {
    var mirror = dom.element('a', {});

    copyContent(source, mirror);
    dom.addClass(mirror, 'navbar-brand d-' + bp + '-none');

    return mirror;
}

/**
 * The brand taken back to one copy, in the area where it stands: what the
 * changes of a navbar work on. Gives what it had, to put back with `settle`,
 * or null for a navbar whose brands are the host's own.
 */
export function lift(container, mode) {
    var state = read(container);

    if (!state.recognized) { return null; }

    var kept = { mode: mode !== undefined ? mode : state.mode, align: state.align };
    if (!state.source) { return kept; }

    var spacer = state.wrap ? spacerOf(state.wrap) : null;
    if (spacer) { spacer.remove(); }
    if (state.mirror) { state.mirror.remove(); }

    stripShown(state.source);

    if (state.area && state.source.parentElement !== state.area) {
        state.area.insertBefore(state.source, firstOf(state.area));
    }

    return kept;
}

/**
 * A lifted brand written in the shape its mode, place and alignment call
 * for. A mode of null - the navbar had no folded state - is the default one.
 */
export function settle(ge, container, kept) {
    if (!kept) { return; }

    var state = read(container);
    var source = state.source;
    if (!source || !state.recognized) { return; }

    var align = kept.align || 'after';
    var mode = kept.mode || defaultMode(ge);

    if (!applies(state)) {
        setAlign(source, align);
        return;
    }

    if (mode === 'collapsed') {
        setAlign(source, align === 'bar' ? 'center' : align);
        return;
    }

    var place = function(node) {
        if (mode === 'right') {
            state.wrap.insertBefore(node, state.toggler.nextSibling);
            return;
        }

        state.wrap.insertBefore(node, state.toggler);
        if (mode === 'center') { state.wrap.insertBefore(makeSpacer(), node); }
    };

    // A navbar that never expands shows the brand beside its toggler only
    if (state.bp === false) {
        setAlign(source, 'after');
        place(source);
        return;
    }

    if (firstOf(state.area) === source && align === 'after') {
        setAlign(source, 'after');
        place(source);
        return;
    }

    setAlign(source, align);
    dom.addClass(source, 'd-none d-' + state.bp + '-block');
    place(makeMirror(source, state.bp));
}

/** A mode or an alignment changed: `changes` has either. Gives false for a brand the host wrote. */
export function relayout(ge, container, changes) {
    var state = read(container);
    if (!state.recognized || !state.source) { return false; }

    var kept = lift(container, changes.mode !== undefined ? changes.mode : undefined);

    if (changes.align !== undefined) { kept.align = changes.align; }
    if (kept.mode === 'collapsed' && kept.align === 'bar') { kept.align = 'center'; }

    settle(ge, container, kept);

    return true;
}

/** A new brand: at the start of the area, in the default mode, or `mode`. */
export function add(ge, container, text, mode) {
    var area = pieces.areaOf(container);
    if (!area || all(container).length) { return; }

    var made = dom.element('a', { 'class': 'navbar-brand', href: '#' }, text);

    area.insertBefore(made, firstOf(area));
    settle(ge, container, { mode: mode || null, align: 'after' });
}

/** Every copy of the brand gone, and the spacer with them. */
export function removeAll(container) {
    var wrap = pieces.wrapOf(container);
    var spacer = wrap ? spacerOf(wrap) : null;

    all(container).forEach(function(node) { node.remove(); });
    if (spacer) { spacer.remove(); }
}

/**
 * What a brand is to the editor: the piece that moves; a `mirror`; one that
 * stays where it is but can be deleted (`fixed`: a navbar that never
 * expands); or one that is only set (`still`: a sidenav's, or one of the
 * host's the plugin does not know).
 */
export function roleOf(container, node) {
    if (pieces.typeOf(container) !== 'navbar') { return 'still'; }

    var state = read(container);

    if (!state.recognized) { return node.parentElement === state.area ? 'piece' : 'still'; }
    if (node === state.mirror) { return 'mirror'; }

    if (state.bp === false && applies(state) && state.mode !== 'collapsed') { return 'fixed'; }

    return 'piece';
}

/** Whether a brand is the piece of a pair, the one shown from the breakpoint up. */
export function isPairedSource(container, node) {
    if (pieces.typeOf(container) !== 'navbar') { return false; }

    var state = read(container);

    return !!state.mirror && node === state.source;
}

var remembered = new WeakMap();

/** The mode a navbar's brand had when it was last marked: what a drag of it keeps. */
export function remember(container) {
    var state = read(container);

    remembered.set(container, state.recognized ? state.mode : null);
}

export function rememberedMode(container) {
    return remembered.has(container) ? remembered.get(container) : null;
}
