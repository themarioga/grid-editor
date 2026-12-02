/**
 * What a navbar, a sidenav or a dropdown is made of, read from its markup.
 *
 * Nothing here keeps state, and nothing needs the editor: the build puts a
 * copy of src/js/nav/ in each plugin that imports it, so what the two
 * plugins share is only the markup they agree on.
 */
import * as dom from '../dom.js';

/** The containers that hold lists, texts and free zones, and so may not hold one another. */
export var NAV_TYPES = ['navbar', 'sidenav'];

/** Every container whose pieces these modules know. */
export var TYPES = NAV_TYPES.concat(['dropdown']);

/** What a dropdown's button or buttons are in: a plain group, or one of the four directions. */
var DROPDOWN_WRAPS = '.dropdown, .dropup, .dropend, .dropstart, .btn-group';

var WRAPS = '.container, .container-fluid, .container-sm, .container-md, .container-lg, .container-xl, .container-xxl';

/** The kinds of piece, as the events call them. */
export var KINDS = ['nav-list', 'nav-link', 'nav-dropdown', 'nav-menu-item', 'nav-text', 'nav-zone', 'nav-brand'];

export function typeOf(container) {
    return container ? container.getAttribute('data-ge-container') : null;
}

export function isZone(node) {
    return dom.is(node, '[data-ge-nav="zone"]');
}

export function isSubmenu(node) {
    return dom.is(node, 'li[data-ge-nav="submenu"]');
}

/** The `nav` of a navbar. */
export function navOf(container) {
    return dom.child(container, 'nav');
}

/** What holds a navbar's brand: the `.container*`, or the `nav` when it has none. */
export function wrapOf(container) {
    var nav = navOf(container);

    return nav ? (dom.child(nav, WRAPS) || nav) : null;
}

/** The part of a navbar that folds, or the node the pieces are in when nothing folds. */
export function areaOf(container) {
    var wrap = wrapOf(container);
    if (!wrap) { return null; }

    var collapse = dom.child(wrap, '.navbar-collapse');
    if (collapse) { return collapse; }

    var offcanvas = dom.child(wrap, '.offcanvas');
    var body = offcanvas ? dom.child(offcanvas, '.offcanvas-body') : null;

    return body || wrap;
}

/** The `.offcanvas` a navbar folds into, or null. */
export function offcanvasOf(container) {
    var wrap = wrapOf(container);

    return wrap ? dom.child(wrap, '.offcanvas') : null;
}

/** The panel of a sidenav: what is not the editor's drawer or the button that opens it. */
export function panelOf(container) {
    return dom.children(container).filter(function(node) {
        return !dom.hasClass(node, 'ge-tools-drawer') && node.tagName !== 'BUTTON';
    })[0] || null;
}

/** The button that opens a responsive sidenav, or null. */
export function triggerOf(container) {
    return dom.child(container, 'button');
}

/** What holds a dropdown's button or buttons and its menu. */
export function dropdownOf(container) {
    return dom.children(container).filter(function(node) { return dom.is(node, DROPDOWN_WRAPS); })[0] || null;
}

/**
 * Whether a node is the menu of a dropdown that holds rows and columns, not
 * a list of items.
 */
export function isContentMenu(node) {
    return dom.is(node, 'div.dropdown-menu');
}

/** The menu of a dropdown container, whichever it holds, or null. */
export function dropdownMenuOf(container) {
    return dom.all(container, '.dropdown-menu').filter(function(node) { return isOwn(container, node); })[0] || null;
}

/** Where the pieces of a container are: the area of a navbar, the panel of a sidenav, the wrapper of a dropdown. */
export function holderOf(container) {
    var type = typeOf(container);

    if (type === 'dropdown') { return dropdownOf(container); }

    return type === 'sidenav' ? panelOf(container) : areaOf(container);
}

/**
 * The navbar or sidenav a node is a piece of: the nearest container above
 * it, when that is one of these and a plugin the editor has. A free zone,
 * or another container, is a scope of its own: what is in it is not a piece.
 */
export function ownerOf(node, loaded) {
    var holder = node && node.parentElement ? node.parentElement.closest('[data-ge-container], [data-ge-nav="zone"]') : null;

    if (!holder || isZone(holder)) { return null; }

    return loaded(typeOf(holder)) ? holder : null;
}

function isMenu(node) {
    return dom.is(node, '.dropdown-menu');
}

/** The menu of a dropdown or a submenu: what its items are children of. */
export function menuOf(dropdown) {
    if (isSubmenu(dropdown)) { return dom.one(dropdown, ':scope > .collapse > ul'); }

    return dom.child(dropdown, '.dropdown-menu');
}

/** What an item of a menu is, by what it holds. */
export function itemType(item) {
    if (dom.child(item, 'hr')) { return 'divider'; }
    if (dom.child(item, 'h6')) { return 'header'; }
    if (dom.child(item, 'a')) { return 'link'; }

    return 'text';
}

/** The link of a link, a dropdown's toggle, or a menu item that is a link. */
export function anchorOf(piece) {
    return dom.child(piece, 'a');
}

/** What the markup of a node says it is, wherever it is. */
export function kindOf(node, loaded) {
    var container = ownerOf(node, loaded);
    if (!container) { return null; }

    var type = typeOf(container);
    var parent = node.parentElement;
    var holder = holderOf(container);

    // The only pieces of a dropdown are the items of its menu
    if (type === 'dropdown') {
        return dom.is(node, 'li') && dom.is(parent, 'ul.dropdown-menu') ? 'nav-menu-item' : null;
    }

    if (parent === holder || (type === 'navbar' && parent === wrapOf(container) && dom.is(node, '.navbar-brand'))) {
        if (isZone(node)) { return 'nav-zone'; }

        if (type === 'navbar') {
            if (dom.is(node, '.navbar-brand')) { return 'nav-brand'; }
            if (dom.is(node, 'ul.navbar-nav')) { return 'nav-list'; }
            if (dom.is(node, '.navbar-text')) { return 'nav-text'; }

            return null;
        }

        if (dom.is(node, 'a[data-ge-nav="brand"]')) { return 'nav-brand'; }
        if (dom.is(node, 'ul.nav')) { return 'nav-list'; }
        if (dom.is(node, '[data-ge-nav="text"]')) { return 'nav-text'; }

        return null;
    }

    if (!dom.is(node, 'li') || !parent) { return null; }

    if (dom.is(parent, 'ul') && parent.parentElement && kindOf(parent, loaded) === 'nav-list') {
        if (dom.is(node, '.nav-item.dropdown') || (type === 'sidenav' && isSubmenu(node))) { return 'nav-dropdown'; }
        if (dom.is(node, '.nav-item') && dom.child(node, 'a.nav-link')) { return 'nav-link'; }

        return null;
    }

    if (isMenu(parent) && dom.is(parent.parentElement, 'li.nav-item.dropdown') && kindOf(parent.parentElement, loaded) === 'nav-dropdown') {
        return 'nav-menu-item';
    }

    if (type === 'sidenav' && dom.is(parent, 'ul') && dom.is(parent.parentElement, '.collapse') &&
        isSubmenu(parent.parentElement.parentElement) && kindOf(parent.parentElement.parentElement, loaded) === 'nav-dropdown') {
        return 'nav-menu-item';
    }

    return null;
}

/** Every piece of a container, in document order: { node, kind }. */
export function piecesOf(container, loaded) {
    var found = [];

    dom.all(container, '*').forEach(function(node) {
        if (ownerOf(node, loaded) !== container) { return; }

        var kind = kindOf(node, loaded);
        if (kind) { found.push({ node: node, kind: kind }); }
    });

    return found;
}

/**
 * Whether a node is the container's own: not in a free zone of it, not in
 * another container, and not in the free content of a dropdown's menu, which
 * is the page's.
 */
export function isOwn(container, node) {
    var scope = node.parentElement ? node.parentElement.closest('[data-ge-container], [data-ge-nav="zone"]') : null;

    if (scope !== container) { return false; }

    if (typeOf(container) === 'dropdown') {
        var content = node.parentElement.closest('div.dropdown-menu');

        return !content || !container.contains(content);
    }

    return true;
}

/** The nodes of a container's own that Bootstrap's data api acts on. */
export function togglesOf(container) {
    return dom.all(container, '[data-bs-toggle], [data-ge-bs-toggle], [data-bs-dismiss], [data-ge-bs-dismiss]').filter(function(node) {
        return isOwn(container, node);
    });
}

/** What a piece is called in the default text it gets when its label is emptied. */
export function defaultLabelKey(node, kind, container) {
    var type = typeOf(container);

    if (kind === 'nav-link') { return 'container.nav_link'; }
    if (kind === 'nav-dropdown') { return isSubmenu(node) ? 'container.nav_submenu' : 'container.nav_dropdown'; }
    if (kind === 'nav-text') { return 'container.nav_text'; }
    if (kind === 'nav-brand') { return type === 'sidenav' ? 'container.sidenav_brand' : 'container.navbar_brand'; }

    var itemKind = itemType(node);
    if (itemKind === 'header') { return 'container.nav_menu_header'; }
    if (itemKind === 'text') { return 'container.nav_text'; }

    return 'container.nav_menu_link';
}
