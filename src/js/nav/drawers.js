/**
 * The editing furniture of the pieces: their markers, drawers, labels and
 * toggles, and what the drawers do - add a piece, fold a menu - and what a
 * drop does to the piece moved.
 */
import * as dom from '../dom.js';
import * as pieces from './pieces.js';
import * as markup from './markup.js';
import * as convert from './convert.js';
import * as dropdown from './dropdown.js';
import * as brand from './brand.js';

var wired = new WeakSet();
var mirrored = new WeakSet();
var undraggable = new WeakSet();

/** The marks of a piece that are the editor's and not the page's. */
var MARKS = /^ge-nav-/;

/** The text of a node as a label that can be edited in place, or null for a node with no text. */
function labelOf(node) {
    var existing = dom.child(node, '.ge-pane-label');
    if (existing) { return existing; }

    var texts = Array.prototype.filter.call(node.childNodes, function(each) { return each.nodeType === 3; });
    var content = texts.map(function(each) { return each.textContent; }).join('').trim();
    if (!content) { return null; }

    texts.forEach(function(each) { each.remove(); });

    return node.appendChild(dom.element('span', { 'class': 'ge-pane-label' }, content));
}

/**
 * Rename a node's text in place. A text emptied goes back to the default
 * of its kind, which `fallback()` says, as a tab's label does not.
 */
export function editInPlace(ge, node, fallback) {
    var label = labelOf(node);
    if (!label) { return null; }

    ge.makeLabelEditable(label);

    if (!wired.has(label)) {
        wired.add(label);
        label.addEventListener('blur', function() {
            if (label.textContent.trim() === '') { label.textContent = fallback(); }
        });
    }

    return label;
}

/** The text a piece has when it is emptied. */
function fallbackFor(ge, node, kind, container) {
    return function() { return ge.t(pieces.defaultLabelKey(node, kind, container)); };
}

/** The node whose text is the label of a piece, or null for a piece with none. */
function labelTarget(node, kind) {
    if (kind === 'nav-link' || kind === 'nav-dropdown') { return dom.child(node, 'a'); }
    if (kind === 'nav-menu-item') {
        var type = pieces.itemType(node);

        return type === 'divider' ? null : dom.child(node, markup.ITEM_TAGS[type]);
    }

    return kind === 'nav-text' || kind === 'nav-brand' ? node : null;
}

/** The drawer of a brand that cannot be moved or deleted: only the gear. */
function brandDrawer(ge, node) {
    var drawer = dom.element('div', { 'class': 'ge-tools-drawer ge-pane-drawer ge-nav-still' });

    node.insertBefore(drawer, node.firstChild);
    ge.addSettingsTool(drawer, node, []);

    return drawer;
}

/** The drawer of a piece: move, gear and delete, the delete tool named for a piece. */
function pieceDrawer(ge, node, kind, remove) {
    var drawer = ge.createPaneControls(node, kind, [], ge.t('confirm.delete_nav_piece'), remove || function(removed) {
        dom.fadeOut(node, 200, removed);
    }, { presets: [] });

    var del = dom.one(drawer, '.ge-delete-pane');
    if (del) {
        del.setAttribute('title', ge.t('tool.delete_nav_piece'));
        del.setAttribute('aria-label', ge.t('tool.delete_nav_piece'));
    }

    return drawer;
}

/**
 * The furniture of a brand, by what it is to the editor (brand.roleOf): the
 * drawer of a piece, the same without its move tool, or only the gear. A
 * drawer made for another role is made again. Deleting a navbar's brand
 * takes every copy of it.
 */
function markBrand(ge, container, node) {
    var role = brand.roleOf(container, node);

    // A brand is a link, and the browser drags a link of its own accord:
    // its drag would take the pointer from the editor's before it began
    if (!undraggable.has(node)) {
        undraggable.add(node);
        node.addEventListener('dragstart', function(e) { e.preventDefault(); });
    }
    var drawer = dom.child(node, '.ge-tools-drawer');

    dom.toggleClass(node, 'ge-nav-brand-mirror', role === 'mirror');
    dom.toggleClass(node, 'ge-nav-brand-still', role !== 'piece');
    dom.toggleClass(node, 'ge-nav-brand-desk', brand.isPairedSource(container, node));

    if (drawer && drawer.getAttribute('data-ge-nav-role') === role) { return; }
    if (drawer) { drawer.remove(); }

    if (role === 'still' || role === 'mirror') {
        drawer = brandDrawer(ge, node);
    } else {
        drawer = pieceDrawer(ge, node, 'nav-brand', function(removed) {
            dom.fadeOut(node, 200, function() {
                brand.removeAll(container);
                removed();
            });
        });

        if (role === 'fixed') {
            var move = dom.one(drawer, '.ge-move');
            if (move) { move.remove(); }
            dom.addClass(drawer, 'ge-nav-still');
        }
    }

    drawer.setAttribute('data-ge-nav-role', role);
}

/** What a copy of a brand written anew needs: its text editable, and kept the same as the other copy. */
export function relabelBrand(ge, container, fallback) {
    fallback = fallback || function() { return ge.t('container.navbar_brand'); };

    return function(target) {
        var copied = editInPlace(ge, target, fallback);
        if (copied) { mirrorEdits(ge, container, copied, target, fallback); }
    };
}

/** The two copies of a navbar's brand kept the same as either is renamed in place. */
function mirrorEdits(ge, container, label, node, fallback) {
    if (mirrored.has(label)) { return; }
    mirrored.add(label);

    var sync = function() { brand.syncFrom(container, node, relabelBrand(ge, container, fallback)); };

    label.addEventListener('input', sync);
    label.addEventListener('blur', sync);
}

function choice(label, choose, title) {
    return { label: label, title: title || label, choose: choose };
}

/** A tool that offers a choice of what to add, on a click or a hold. */
function pickerTool(ge, drawer, title, choices) {
    var tool = dom.one(drawer, '.ge-nav-add');

    function open() { ge.openPicker(tool, choices(), 'ge-nav-picker'); }

    if (!tool) {
        tool = ge.createTool(drawer, title, 'ge-nav-add', 'bi bi-plus-circle', function(e) {
            if (e) { e.preventDefault(); }
            if (ge.closePicker()) { return; }
            open();
        });
    }

    ge.attachPicker(tool, open);

    return tool;
}

/** Add `node` to `holder` through the add events, as the tool of a drawer does. */
function add(ge, node, kind, holder) {
    return ge.place(node, kind, { appendTo: holder, source: 'tool' });
}

/** What a menu takes: a link, a divider, a header and a text, each made for the kind of menu it is in. */
function itemChoices(ge, holder, context) {
    var addItem = function(itemType) {
        add(ge, markup.menuItem(ge, itemType, context), 'nav-menu-item', holder);
    };

    return [
        choice(ge.t('container.nav_menu_link'), function() { addItem('link'); }),
        choice(ge.t('container.nav_menu_divider'), function() { addItem('divider'); }),
        choice(ge.t('container.nav_menu_header'), function() { addItem('header'); }),
        choice(ge.t('container.nav_text'), function() { addItem('text'); }),
    ];
}

/** The tool of the container's drawer: add a list, a text or a free zone; to a dropdown, an item. */
export function containerTools(ge, drawer, container) {
    var type = pieces.typeOf(container);

    if (type === 'dropdown') {
        var addButton = pickerTool(ge, drawer, ge.t('tool.add_nav_menu_item'), function() {
            var menu = pieces.dropdownMenuOf(container);

            return menu && !pieces.isContentMenu(menu) ? itemChoices(ge, menu, 'menu') : [];
        });

        // The core marks a container before it makes its drawer, so this is where a menu of free content is first known
        var held = pieces.dropdownMenuOf(container);
        if (held && pieces.isContentMenu(held)) { addButton.style.display = 'none'; }

        foldTool(ge, drawer, function() { return pieces.dropdownOf(container); });

        return;
    }

    pickerTool(ge, drawer, ge.t('tool.add_nav_piece'), function() {
        var holder = pieces.holderOf(container);

        return [
            choice(ge.t('container.nav_list_section'), function() {
                add(ge, markup.list(ge, type, convert.pillsIn(container), 1), 'nav-list', holder);
            }, ge.t('tool.add_nav_list')),
            choice(ge.t('container.nav_text'), function() {
                add(ge, markup.text(ge, type), 'nav-text', holder);
            }, ge.t('tool.add_nav_text')),
            choice(ge.t('container.nav_zone'), function() {
                add(ge, markup.zone(ge), 'nav-zone', holder);
            }, ge.t('tool.add_nav_zone')),
        ];
    });
}

/** What the drawer of a piece offers to add into it, or null. */
function addsOf(ge, node, kind, container) {
    var type = pieces.typeOf(container);

    if (kind === 'nav-list') {
        return {
            title: ge.t('tool.add_nav_link'),
            choices: function() {
                return [
                    choice(ge.t('container.nav_link'), function() { add(ge, markup.link(ge), 'nav-link', node); }),
                    choice(ge.t(type === 'sidenav' ? 'container.nav_submenu' : 'container.nav_dropdown'), function() {
                        add(ge, type === 'sidenav' ? markup.submenu(ge) : markup.dropdown(ge), 'nav-dropdown', node);
                    }),
                ];
            },
        };
    }

    if (kind !== 'nav-dropdown') { return null; }

    return {
        title: ge.t('tool.add_nav_menu_item'),
        choices: function() { return itemChoices(ge, pieces.menuOf(node), pieces.isSubmenu(node) ? 'submenu' : 'menu'); },
    };
}

/** Fold a menu away while editing: `node` is the node that folds, or a function that says which when asked. */
function foldTool(ge, drawer, node) {
    var tool = ge.createTool(drawer, ge.t('tool.fold_nav_menu'), 'ge-nav-fold', 'bi bi-chevron-bar-contract', function(e) {
        if (e) { e.preventDefault(); }

        var target = typeof node === 'function' ? node() : node;
        if (!target) { return; }

        var folded = dom.toggleClass(target, 'ge-nav-folded').classList.contains('ge-nav-folded');
        tool.setAttribute('title', folded ? ge.t('tool.unfold_nav_menu') : ge.t('tool.fold_nav_menu'));
    });

    return tool;
}

/**
 * Put the editing furniture on every piece of a container: a marker class,
 * a label that can be edited in place, and a drawer. Safe to run twice.
 */
export function markContainer(ge, container, loaded) {
    var type = pieces.typeOf(container);

    // Nothing of the container's own may reach Bootstrap while editing. A
    // preview has them back, and a getHtml in the middle of one leaves them
    if (!ge.previewing()) {
        pieces.togglesOf(container).forEach(function(node) { ge.suspendToggles(node); });
    }

    pieces.piecesOf(container, loaded).forEach(function(each) {
        var node = each.node;
        var kind = each.kind;

        dom.addClass(node, 'ge-nav-piece ge-' + kind);

        var labeled = labelTarget(node, kind);
        var fallback = fallbackFor(ge, node, kind, container);
        var label = labeled ? editInPlace(ge, labeled, fallback) : null;

        if (kind === 'nav-brand') {
            if (label && type === 'navbar') { mirrorEdits(ge, container, label, node, fallback); }
            markBrand(ge, container, node);
            return;
        }

        if (dom.child(node, '.ge-tools-drawer')) { return; }

        var drawer = pieceDrawer(ge, node, kind);

        var adds = addsOf(ge, node, kind, container);
        if (adds) { pickerTool(ge, drawer, adds.title, adds.choices); }
        if (kind === 'nav-dropdown') { foldTool(ge, drawer, node); }
    });

    if (type === 'navbar') { brand.remember(container); }

    if (type === 'dropdown') {
        var button = dropdown.mainOf(container) || dropdown.toggleOf(container);

        if (button) { editInPlace(ge, button, function() { return ge.t('container.dropdown_label'); }); }

        return;
    }

    // The titles of the offcanvas a container has, and the sidenav's button
    var offcanvas = type === 'navbar' ? pieces.offcanvasOf(container) : pieces.panelOf(container);
    var title = offcanvas ? dom.one(offcanvas, ':scope > .offcanvas-header .offcanvas-title') : null;

    if (title) {
        editInPlace(ge, title, function() {
            return ge.t(type === 'navbar' ? 'container.navbar_offcanvas_title' : 'container.sidenav_offcanvas_title');
        });
    }

    var trigger = type === 'sidenav' ? pieces.triggerOf(container) : null;
    if (trigger) { editInPlace(ge, trigger, function() { return ge.t('container.sidenav_trigger'); }); }
}

/** What markContainer put on a container, off again: on the canvas, or on a copy of it. */
export function unmarkContainer(ge, container) {
    var own = function(node) { return pieces.isOwn(container, node); };

    dom.all(container, '[class*="ge-nav-"]').filter(own).forEach(function(node) {
        Array.prototype.filter.call(node.classList, function(name) { return MARKS.test(name); })
            .forEach(function(name) { node.classList.remove(name); });
        dom.dropEmptyClass(node);
    });

    dom.all(container, '.ge-pane-label').filter(own).forEach(function(label) { ge.unwrapLabels(label.parentElement); });
    pieces.togglesOf(container).forEach(function(node) { ge.resumeToggles(node); });
}

/**
 * A piece was dropped: it takes the markup of where it landed. A text is a
 * new element then, and so is given its furniture again.
 */
export function afterMove(ge, container, node, loaded) {
    if (pieces.ownerOf(node, loaded) !== container) { return; }

    var moved = convert.dropped(ge, node, loaded);

    if (moved !== node) {
        dom.children(moved, '.ge-tools-drawer').forEach(function(drawer) { drawer.remove(); });
    }

    markContainer(ge, container, loaded);
}
