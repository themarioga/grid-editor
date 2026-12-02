/**
 * The feature plugin the navbar and the sidenav share: what the editor
 * asks of a plugin that makes up kinds of its own. It is registered by the
 * first of the two plugins the page loads, and does not depend on the other.
 */
import { GridEditor } from '../grideditor.js';
import * as dom from '../dom.js';
import * as pieces from './pieces.js';
import { createPanels, SECTION_KEYS } from './panels.js';
import { loadedFor, guardLinks } from './canvas.js';

/** Whether a node is, or has in it, a container of one of these types. */
function holds(node, types) {
    var selector = types.map(function(type) { return '[data-ge-container="' + type + '"]'; }).join(', ');

    return dom.is(node, selector) || !!dom.one(node, selector);
}

/** The free content of a dropdown's menu: a region of rows. */
var CONTENT_MENU = '[data-ge-container="dropdown"] div.dropdown-menu';

export function registerNav() {
    if (GridEditor.features.nav) { return; }

    var factory = function(ge) {
        var loaded = loadedFor(ge);
        var panels = createPanels(ge, loaded);
        var guard = guardLinks(ge, loaded);

        return {
            kindOf: function(node) { return pieces.kindOf(node, loaded); },

            // A free zone, and the free content of a dropdown's menu, are lists rows go in, as a section is
            regions: '[data-ge-nav="zone"], ' + CONTENT_MENU,

            /**
             * A zone takes rows and nothing else, and no navbar or sidenav
             * at any depth: not in it, not in a column of it, and not in a
             * row that holds one. The free content of a dropdown's menu takes
             * rows too, and none that holds a dropdown as well: Bootstrap has
             * no menus inside menus.
             */
            accepts: function(region, node) {
                if (pieces.isZone(region) && !dom.is(node, '.row')) { return false; }
                if (region.closest && region.closest('[data-ge-nav="zone"]') && holds(node, pieces.NAV_TYPES)) { return false; }

                if (loaded('dropdown') && region.closest && region.closest(CONTENT_MENU)) {
                    if (dom.is(region, CONTENT_MENU) && !dom.is(node, '.row')) { return false; }
                    if (holds(node, pieces.TYPES)) { return false; }
                }

                return true;
            },

            panelSection: function(node, kind) { return panels.pieceSection(node, kind); },

            kindLabel: function(kind) {
                return SECTION_KEYS[kind] ? ge.t(SECTION_KEYS[kind].labelKey) : null;
            },

            // What moves: the lists, texts and zones of an area, the links and
            // dropdowns of a list, and the items of a menu, each among its own
            onSortable: function(sortable) {
                var holders = [];
                var wraps = [];
                var lists = [];
                var menus = [];

                dom.all(ge.canvas, '[data-ge-container]').forEach(function(container) {
                    if (!loaded(pieces.typeOf(container))) { return; }

                    // A dropdown on its own has only the items of its menu to move
                    if (pieces.typeOf(container) === 'dropdown') {
                        var own = pieces.dropdownMenuOf(container);

                        if (own && !pieces.isContentMenu(own)) { menus.push(own); }

                        return;
                    }

                    var holder = pieces.holderOf(container);
                    if (holder) { holders.push(holder); }

                    // A navbar's brand beside its toggler is dragged from there into the area
                    var wrap = pieces.typeOf(container) === 'navbar' ? pieces.wrapOf(container) : null;
                    if (wrap && holder && wrap !== holder) { wraps.push(wrap); }

                    pieces.piecesOf(container, loaded).forEach(function(each) {
                        if (each.kind === 'nav-list') { lists.push(each.node); }
                        if (each.kind === 'nav-dropdown') { menus.push(pieces.menuOf(each.node)); }
                    });
                });

                // A brand goes only into the area of its own navbar, and nothing goes beside the toggler
                sortable(holders, {
                    draggable: '.ge-nav-list, .ge-nav-text, .ge-nav-zone, .ge-nav-brand:not(.ge-nav-brand-still)',
                    group: 'nav-block',
                    accepts: function(list, item) {
                        if (!dom.is(item, '.navbar-brand')) { return true; }

                        var owner = pieces.ownerOf(item, loaded);

                        return !!owner && pieces.holderOf(owner) === list;
                    },
                });
                sortable(wraps, {
                    draggable: '.ge-nav-brand:not(.ge-nav-brand-still)',
                    group: 'nav-block',
                    accepts: function() { return false; },
                });
                sortable(lists, { draggable: '.ge-nav-link, .ge-nav-dropdown', group: 'nav-item' });
                sortable(menus.filter(Boolean), { draggable: '.ge-nav-menu-item', group: 'nav-menu-item' });
            },

            onInit: function() { guard.start(); },

            onDeinit: function() {
                guard.stop();
                panels.onDeinit();
            },

            // Nothing of the feature's is in the markup
            cleanMarkup: function() {},

            onRefresh: function(scope) { panels.onRefresh(scope); },

            onDestroy: function() { panels.onDestroy(); },
        };
    };

    // The pieces are markup of the plugins' own, whatever `plugins` names
    factory.always = true;
    GridEditor.features.nav = factory;
}
