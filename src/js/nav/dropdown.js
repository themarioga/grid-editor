/**
 * The markup of a dropdown that stands on its own, and what the settings
 * panel does to it. Nothing here keeps state: a dropdown is read from its
 * markup, and written back to it.
 *
 * Bootstrap shapes a button group by its direction, so the wrapper of the
 * buttons is rebuilt when the direction or the split changes, around the
 * same nodes: the menu, with what is in it, and the buttons.
 */
import * as dom from '../dom.js';
import * as pieces from './pieces.js';
import * as markup from './markup.js';

export var STYLES = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark', 'link'];
export var DIRECTIONS = ['down', 'up', 'end', 'start'];
export var SIZES = [null, 'sm', 'lg'];
export var MENUS = ['items', 'content'];

var DIRECTION_CLASS = { down: 'dropdown', up: 'dropup', end: 'dropend', start: 'dropstart' };
var WRAP_CLASSES = ['dropdown', 'dropup', 'dropend', 'dropstart', 'btn-group'];
var STYLE_CLASS = new RegExp('^btn-(outline-)?(' + STYLES.join('|') + ')$');

// Bootstrap has no sizes beyond these two, but a page may have its own
var SIZE_CLASS = /^btn-(sm|lg|xs|xl|xxl)$/;

function ownAll(container, selector) {
    return dom.all(container, selector).filter(function(node) { return pieces.isOwn(container, node); });
}

/** The button that opens the menu: the whole button, or the caret of a split one. */
export function toggleOf(container) {
    return ownAll(container, '.dropdown-toggle')[0] || null;
}

/** The action of a split button, or null for one that is not split. */
export function mainOf(container) {
    return ownAll(container, '.btn').filter(function(node) { return !dom.hasClass(node, 'dropdown-toggle'); })[0] || null;
}

function classOf(node, pattern) {
    return Array.prototype.filter.call(node.classList, function(name) { return pattern.test(name); });
}

/** The text of a button, not what is only there for a screen reader. */
function textOf(node) {
    return Array.prototype.filter.call(node.childNodes, function(each) {
        return each.nodeType === 3 || !dom.hasClass(each, 'visually-hidden');
    }).map(function(each) { return each.textContent; }).join('').trim();
}

/**
 * What a dropdown is, from its markup. `style` is null for a button that
 * has none of Bootstrap's, and `size` is undefined for one with a size that
 * is not in the list: the panel shows neither, and neither is touched
 * until another is chosen.
 */
export function read(container) {
    var menu = pieces.dropdownMenuOf(container);
    var toggle = toggleOf(container);
    var main = mainOf(container);
    var split = !!(toggle && dom.hasClass(toggle, 'dropdown-toggle-split'));
    var look = (split && main) || toggle;
    var direction = ownAll(container, '.dropup, .dropend, .dropstart')[0];
    var style = look ? classOf(look, STYLE_CLASS)[0] : null;
    var foreignSize = look ? classOf(look, SIZE_CLASS).filter(function(name) { return name !== 'btn-sm' && name !== 'btn-lg'; }).length : 0;

    return {
        label: look ? textOf(look) : '',
        menu: menu && pieces.isContentMenu(menu) ? 'content' : 'items',
        style: style ? style.replace(/^btn-(outline-)?/, '') : null,
        outline: !!style && /^btn-outline-/.test(style),
        size: !look ? null : foreignSize ? undefined : dom.hasClass(look, 'btn-sm') ? 'sm' : dom.hasClass(look, 'btn-lg') ? 'lg' : null,
        direction: !direction ? 'down' : dom.hasClass(direction, 'dropup') ? 'up' : dom.hasClass(direction, 'dropend') ? 'end' : 'start',
        menu_end: !!menu && dom.hasClass(menu, 'dropdown-menu-end'),
        split: split,
        href: split && main ? main.getAttribute('href') || '' : null,
    };
}

function removeMatching(node, pattern) {
    classOf(node, pattern).forEach(function(name) { node.classList.remove(name); });
}

/** Bootstrap's style on the buttons. A style Bootstrap has no outline for, `link`, is not outlined. */
export function setStyle(container, style, outline) {
    [toggleOf(container), mainOf(container)].filter(Boolean).forEach(function(button) {
        removeMatching(button, STYLE_CLASS);
        dom.addClass(button, 'btn-' + (outline && style !== 'link' ? 'outline-' : '') + style);
    });
}

export function setSize(container, size) {
    [toggleOf(container), mainOf(container)].filter(Boolean).forEach(function(button) {
        removeMatching(button, SIZE_CLASS);
        if (size) { dom.addClass(button, 'btn-' + size); }
        dom.dropEmptyClass(button);
    });
}

export function setMenuEnd(container, on) {
    var menu = pieces.dropdownMenuOf(container);
    if (!menu) { return; }

    dom.toggleClass(menu, 'dropdown-menu-end', on);
    dom.dropEmptyClass(menu);
}

function itemsMenu(ge) {
    var menu = dom.element('ul', { 'class': 'dropdown-menu' });

    menu.appendChild(markup.menuItem(ge, 'link', 'menu'));
    menu.appendChild(markup.menuItem(ge, 'link', 'menu'));

    return menu;
}

/** The padding is for the rows: they have negative margins of their own. */
function contentMenu(ge, withRow) {
    var menu = dom.element('div', { 'class': 'dropdown-menu p-3' });

    if (withRow) { menu.appendChild(ge.defaultRegion()); }

    return menu;
}

/** What the old menu had that the plugin does not manage, on the new one. */
function carryOver(from, to, managed) {
    Array.prototype.forEach.call(from.attributes, function(attribute) {
        if (attribute.name !== 'class' && !to.hasAttribute(attribute.name)) { to.setAttribute(attribute.name, attribute.value); }
    });

    Array.prototype.filter.call(from.classList, function(name) {
        return managed.indexOf(name) === -1 && !/^ge-/.test(name);
    }).forEach(function(name) { dom.addClass(to, name); });
}

/** A menu of the other kind, in place of this one: what it holds is dropped. */
function swapMenu(ge, menu, to) {
    var made = to === 'content' ? contentMenu(ge, false) : itemsMenu(ge);

    carryOver(menu, made, ['dropdown-menu', 'p-3', 'show']);
    menu.parentNode.replaceChild(made, menu);

    return made;
}

function newToggle() {
    return dom.element('button', {
        'class': 'btn dropdown-toggle',
        type: 'button',
        'data-bs-toggle': 'dropdown',
        'aria-expanded': 'false',
    });
}

/** The buttons, and the wrapper Bootstrap's direction and split call for. */
function compose(ge, container, parts, want, was, wrapper) {
    var toggle = parts.toggle;
    var main = parts.main;

    if (want.split) {
        if (!main) {
            main = dom.element('a', { 'class': 'btn', href: '#' });
            Array.prototype.filter.call(toggle.classList, function(name) {
                return name !== 'dropdown-toggle' && name !== 'dropdown-toggle-split';
            }).forEach(function(name) { dom.addClass(main, name); });
            main.textContent = was.label;
        }

        dom.addClass(toggle, 'dropdown-toggle-split');

        if (!dom.child(toggle, '.visually-hidden')) {
            toggle.textContent = '';
            toggle.appendChild(dom.element('span', { 'class': 'visually-hidden' }, ge.t('container.dropdown_toggle')));
        }
    } else {
        dom.removeClass(toggle, 'dropdown-toggle-split');
        dom.dropEmptyClass(toggle);

        if (was.split) { toggle.textContent = was.label; }
    }

    var made;

    if (!want.split) {
        made = dom.element('div', { 'class': DIRECTION_CLASS[want.direction] });
        made.appendChild(toggle);
        made.appendChild(parts.menu);
    } else if (want.direction === 'start') {
        // Bootstrap puts the caret of a split button before its action on the left
        var inner = dom.element('div', { 'class': 'btn-group dropstart' });

        inner.appendChild(toggle);
        inner.appendChild(parts.menu);
        made = dom.element('div', { 'class': 'btn-group' });
        made.appendChild(inner);
        made.appendChild(main);
    } else {
        made = dom.element('div', { 'class': 'btn-group' + (want.direction === 'down' ? '' : ' ' + DIRECTION_CLASS[want.direction]) });
        made.appendChild(main);
        made.appendChild(toggle);
        made.appendChild(parts.menu);
    }

    if (wrapper) {
        carryOver(wrapper, made, WRAP_CLASSES);
        container.replaceChild(made, wrapper);
    } else {
        container.appendChild(made);
    }
}

/**
 * A dropdown made new, from options that are valid: `label`, `menu`,
 * `style`, `outline`, `size`, `direction`, `menu_end` and `split`.
 */
export function create(ge, options) {
    var container = dom.element('div', { 'data-ge-container': 'dropdown' });
    var toggle = newToggle();
    var menu = options.menu === 'content' ? contentMenu(ge, true) : itemsMenu(ge);

    toggle.textContent = options.label;
    container.appendChild(toggle);
    container.appendChild(menu);

    // The buttons and the menu, in their wrapper
    compose(ge, container, { toggle: toggle, main: null, menu: menu },
        { split: options.split, direction: options.direction }, { split: false, label: options.label }, null);

    setStyle(container, options.style, options.outline);
    setSize(container, options.size);
    setMenuEnd(container, options.menu_end);

    return container;
}

/**
 * Change what the wrapper depends on - `direction`, `split` - or the kind of
 * menu, keeping the rest. Gives the menu: a new one when its kind changed.
 */
export function arrange(ge, container, change) {
    var now = read(container);
    var want = Object.assign({}, now, change);
    var parts = { toggle: toggleOf(container), main: mainOf(container), menu: pieces.dropdownMenuOf(container) };

    if (!parts.toggle || !parts.menu) { return parts.menu; }

    if (want.menu !== now.menu) { parts.menu = swapMenu(ge, parts.menu, want.menu); }

    compose(ge, container, parts, want, now, pieces.dropdownOf(container));

    return parts.menu;
}
