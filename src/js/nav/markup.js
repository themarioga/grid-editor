/**
 * The markup of the pieces a navbar and a sidenav are made of. Every text
 * goes in as text, never as html.
 */
import * as dom from '../dom.js';

/** The classes an item of a menu has, by what it is: in a dropdown's menu, and in a collapsible submenu. */
export var MENU_CLASSES = {
    link: 'dropdown-item',
    divider: 'dropdown-divider',
    header: 'dropdown-header',
    text: 'dropdown-item-text',
};
export var SUBMENU_CLASSES = {
    link: 'nav-link',
    divider: 'my-1',
    header: 'small text-body-secondary px-3 pt-2 mb-1',
    text: 'd-block small px-3 py-1',
};
export var ITEM_TAGS = { link: 'a', divider: 'hr', header: 'h6', text: 'span' };

/** An item of a menu: `context` is 'menu' for a dropdown's and 'submenu' for a collapsible one's. */
export function menuItem(ge, type, context) {
    var classes = context === 'submenu' ? SUBMENU_CLASSES : MENU_CLASSES;
    var item = dom.element('li', type === 'link' && context === 'submenu' ? { 'class': 'nav-item' } : {});
    var inner = dom.element(ITEM_TAGS[type], { 'class': classes[type] });

    if (type === 'link') {
        inner.setAttribute('href', '#');
        inner.textContent = ge.t('container.nav_menu_link');
    } else if (type === 'header') {
        inner.textContent = ge.t('container.nav_menu_header');
    } else if (type === 'text') {
        inner.textContent = ge.t('container.nav_text');
    }

    item.appendChild(inner);

    return item;
}

/** A link of a list: `li.nav-item > a.nav-link`. */
export function link(ge) {
    var item = dom.element('li', { 'class': 'nav-item' });

    item.appendChild(dom.element('a', { 'class': 'nav-link', href: '#' }, ge.t('container.nav_link')));

    return item;
}

/** A navbar's dropdown, with two items. */
export function dropdown(ge) {
    var item = dom.element('li', { 'class': 'nav-item dropdown' });

    item.appendChild(dom.element('a', {
        'class': 'nav-link dropdown-toggle',
        href: '#',
        role: 'button',
        'data-bs-toggle': 'dropdown',
        'aria-expanded': 'false',
    }, ge.t('container.nav_dropdown')));

    var menu = item.appendChild(dom.element('ul', { 'class': 'dropdown-menu' }));
    menu.appendChild(menuItem(ge, 'link', 'menu'));
    menu.appendChild(menuItem(ge, 'link', 'menu'));

    return item;
}

/** A sidenav's collapsible submenu, with two items. */
export function submenu(ge) {
    var id = ge.containerId('nav');
    var item = dom.element('li', { 'class': 'nav-item', 'data-ge-nav': 'submenu' });

    item.appendChild(dom.element('a', {
        'class': 'nav-link dropdown-toggle',
        href: '#' + id,
        'data-bs-toggle': 'collapse',
        role: 'button',
        'aria-expanded': 'false',
        'aria-controls': id,
    }, ge.t('container.nav_submenu')));

    var menu = item.appendChild(dom.element('div', { 'class': 'collapse', id: id }))
        .appendChild(dom.element('ul', { 'class': 'nav flex-column ms-3' }));
    menu.appendChild(menuItem(ge, 'link', 'submenu'));
    menu.appendChild(menuItem(ge, 'link', 'submenu'));

    return item;
}

/** The class of a list: a navbar's, or a sidenav's with or without pills. */
export function listClass(type, pills) {
    return type === 'sidenav' ? 'nav' + (pills ? ' nav-pills' : '') + ' flex-column' : 'navbar-nav';
}

/** A list with `count` links. */
export function list(ge, type, pills, count) {
    var ul = dom.element('ul', { 'class': listClass(type, pills) });

    for (var i = 0; i < count; i++) { ul.appendChild(link(ge)); }

    return ul;
}

export function text(ge, type) {
    var label = ge.t('container.nav_text');

    return type === 'sidenav'
        ? dom.element('div', { 'class': 'px-3 py-2', 'data-ge-nav': 'text' }, label)
        : dom.element('span', { 'class': 'navbar-text' }, label);
}

/** A free zone: a node that holds rows and columns, as a section does. */
export function zone(ge) {
    var node = dom.element('div', { 'class': 'd-block', 'data-ge-nav': 'zone' });

    node.appendChild(ge.defaultRegion());

    return node;
}
