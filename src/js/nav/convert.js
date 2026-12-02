/**
 * A piece moved from one place to another takes the markup of where it
 * landed, and keeps what the user gave it: its text, href, active mark,
 * disabled mark, new tab and image.
 */
import * as dom from '../dom.js';
import * as pieces from './pieces.js';
import * as markup from './markup.js';

/** A piece of a menu given the markup of the kind of menu it is in. */
export function setItemContext(item, context) {
    var type = pieces.itemType(item);
    var inner = dom.child(item, markup.ITEM_TAGS[type]);
    var from = context === 'submenu' ? markup.MENU_CLASSES : markup.SUBMENU_CLASSES;
    var to = context === 'submenu' ? markup.SUBMENU_CLASSES : markup.MENU_CLASSES;

    if (!inner) { return; }

    // The kind's own classes first, as they are written when it is made new. Those of the
    // place it is going to are not repeated: an item moved between two menus has them already
    var own = String(from[type]).split(' ');
    var target = String(to[type]).split(' ');
    var rest = Array.prototype.filter.call(inner.classList, function(name) {
        return own.indexOf(name) === -1 && target.indexOf(name) === -1;
    });

    inner.className = [to[type]].concat(rest).join(' ');

    if (type === 'link') { dom.toggleClass(item, 'nav-item', context === 'submenu'); }

    dom.dropEmptyClass(item);
}

/** Bootstrap's toggles are apart while editing: a toggle written new goes apart too. */
function apartAgain(ge, node) {
    if (!ge.previewing()) { ge.suspendToggles(node); }
}

function setToggle(a, attributes) {
    ['data-bs-toggle', 'data-ge-bs-toggle', 'aria-controls', 'aria-expanded', 'role'].forEach(function(name) {
        a.removeAttribute(name);
    });
    dom.attr(a, attributes);
}

/** A collapsible submenu made a dropdown. */
export function toDropdown(ge, item) {
    if (!pieces.isSubmenu(item)) { return; }

    var toggle = dom.child(item, 'a');
    var collapse = dom.child(item, '.collapse');
    var menu = collapse ? dom.child(collapse, 'ul') : null;

    item.removeAttribute('data-ge-nav');
    dom.addClass(item, 'dropdown');

    setToggle(toggle, { href: '#', role: 'button', 'data-bs-toggle': 'dropdown', 'aria-expanded': 'false' });

    if (menu) {
        dom.removeClass(menu, 'nav flex-column ms-3');
        dom.addClass(menu, 'dropdown-menu');
        dom.children(menu, 'li').forEach(function(each) { setItemContext(each, 'menu'); });
        item.insertBefore(menu, collapse);
        collapse.remove();
    }

    apartAgain(ge, item);
}

/** A dropdown made a collapsible submenu, with a new id. */
export function toSubmenu(ge, item) {
    if (pieces.isSubmenu(item)) { return; }

    var id = ge.containerId('nav');
    var toggle = dom.child(item, 'a');
    var menu = dom.child(item, '.dropdown-menu');

    item.setAttribute('data-ge-nav', 'submenu');
    dom.removeClass(item, 'dropdown');

    setToggle(toggle, { href: '#' + id, 'data-bs-toggle': 'collapse', role: 'button', 'aria-expanded': 'false', 'aria-controls': id });

    if (menu) {
        var collapse = dom.element('div', { 'class': 'collapse', id: id });

        dom.removeClass(menu, 'dropdown-menu dropdown-menu-end show');
        dom.addClass(menu, 'nav flex-column ms-3');
        menu.removeAttribute('data-bs-popper');
        dom.children(menu, 'li').forEach(function(each) { setItemContext(each, 'submenu'); });
        item.insertBefore(collapse, menu);
        collapse.appendChild(menu);
    }

    apartAgain(ge, item);
}

/** The style of a sidenav's links, read from the lists it has other than `except`: pills unless they say otherwise. */
export function pillsIn(container, except) {
    var lists = dom.children(pieces.panelOf(container), 'ul.nav').filter(function(each) { return each !== except; });

    return !lists.length || dom.hasClass(lists[0], 'nav-pills');
}

/** A list made a sidenav's, or a navbar's. */
function convertList(list, toType, pills) {
    dom.removeClass(list, 'navbar-nav nav nav-pills flex-column');
    dom.addClass(list, markup.listClass(toType, pills));

    if (toType === 'sidenav') {
        dom.removeClass(list, 'navbar-nav-scroll');
        list.style.removeProperty('--bs-scroll-height');
        dom.dropEmptyStyle(list);
    }
}

/** The label a text has, without the editor's drawer. */
function textOf(node) {
    var label = dom.child(node, '.ge-pane-label');
    if (label) { return label.textContent; }

    return Array.prototype.filter.call(node.childNodes, function(each) { return each.nodeType === 3; })
        .map(function(each) { return each.textContent; }).join('');
}

/** A text made the other container's: another element, so it is a new node. */
function convertText(ge, node, toType) {
    var made = markup.text(ge, toType);
    var own = Array.prototype.filter.call(node.classList, function(name) {
        return !/^ge-/.test(name) && ['navbar-text', 'px-3', 'py-2'].indexOf(name) === -1;
    });

    made.textContent = textOf(node);
    dom.addClass(made, own.join(' '));
    node.parentNode.replaceChild(made, node);

    return made;
}

/**
 * Called after a piece was dropped: it is rewritten with the markup of the
 * place it is in now. Gives back the piece, which is a new node only for a
 * text, whose element is another one in the other container.
 */
export function dropped(ge, node, loaded) {
    var parent = node.parentElement;
    var container = pieces.ownerOf(node, loaded);
    if (!parent || !container) { return node; }

    var type = pieces.typeOf(container);

    if (parent === pieces.holderOf(container)) {
        if (dom.is(node, 'ul.navbar-nav, ul.nav')) {
            convertList(node, type, pillsIn(container, node));
        } else if (dom.is(node, '.navbar-text, [data-ge-nav="text"]') &&
            !dom.is(node, type === 'sidenav' ? '[data-ge-nav="text"]' : '.navbar-text')) {
            node = convertText(ge, node, type);
        }

        // What aligns a piece in the one container means nothing in the other
        dom.removeClass(node, type === 'sidenav' ? 'ms-auto mx-auto' : 'mt-auto');
        dom.dropEmptyClass(node);

        return node;
    }

    if (dom.is(parent, 'ul') && pieces.kindOf(parent, loaded) === 'nav-list') {
        if (type === 'navbar' && pieces.isSubmenu(node)) { toDropdown(ge, node); }

        return node;
    }

    if (dom.is(parent, '.dropdown-menu')) {
        setItemContext(node, 'menu');
    } else if (dom.is(parent, 'ul') && dom.is(parent.parentElement, '.collapse')) {
        setItemContext(node, 'submenu');
    }

    return node;
}
