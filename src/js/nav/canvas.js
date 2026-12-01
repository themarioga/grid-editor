/**
 * What a navbar and a sidenav are on the canvas: which plugins the editor
 * has, how a click on a link behaves, what the preview button does to them,
 * and the pieces of a container definition the two plugins share.
 */
import { GridEditor } from '../grideditor.js';
import * as dom from '../dom.js';
import * as pieces from './pieces.js';
import * as drawers from './drawers.js';

/** Whether a container type is one of these plugins and the editor has it. */
export function loadedFor(ge) {
    return function(type) {
        return pieces.TYPES.indexOf(type) !== -1 && !!GridEditor.containers[type] &&
            (!ge.settings.plugins || ge.settings.plugins.indexOf(type) !== -1);
    };
}

/**
 * A click on a link of a navbar or a sidenav never takes the page
 * elsewhere, nor to a `#` of it: not while editing and not in the preview,
 * which lets Bootstrap's toggles work and nothing else. Bootstrap's own
 * handlers listen on the document, so they run as ever.
 */
export function guardLinks(ge, loaded) {
    var listening = null;

    return {
        start: function() {
            if (listening) { listening.abort(); }
            listening = new AbortController();

            dom.delegate(ge.canvas, 'click', 'a', function(e) {
                var holder = this.closest('[data-ge-container], [data-ge-nav="zone"]');

                if (holder && !pieces.isZone(holder) && loaded(pieces.typeOf(holder))) { e.preventDefault(); }
            }, { signal: listening.signal });
        },
        stop: function() {
            if (listening) { listening.abort(); }
            listening = null;
        },
    };
}

var STATE_ATTRIBUTES = ['class', 'style', 'aria-expanded', 'aria-hidden', 'aria-modal', 'role', 'data-bs-popper'];

function stateOf(node) {
    var state = {};

    STATE_ATTRIBUTES.forEach(function(name) { state[name] = node.getAttribute(name); });

    return state;
}

function putState(node, state) {
    STATE_ATTRIBUTES.forEach(function(name) {
        // Read first: a style written through the element's style object is
        // only in the attribute once it is read
        node.getAttribute(name);

        if (state[name] === null) {
            node.removeAttribute(name);
        } else {
            node.setAttribute(name, state[name]);
        }
    });
}

function isOffcanvas(node) {
    return Array.prototype.some.call(node.classList, function(name) {
        return name === 'offcanvas' || /^offcanvas-(sm|md|lg|xl|xxl)$/.test(name);
    });
}

/** What Bootstrap would close, asked of its component for this node: the dropdown's lives on its toggle. */
function closer(node) {
    var bootstrap = window.bootstrap;
    if (!bootstrap) { return null; }

    var name = dom.hasClass(node, 'dropdown-menu') ? 'Dropdown' : isOffcanvas(node) ? 'Offcanvas' : 'Collapse';
    var target = name === 'Dropdown' ? node.previousElementSibling : node;
    var instance = target && bootstrap[name] && bootstrap[name].getInstance ? bootstrap[name].getInstance(target) : null;

    return instance ? { instance: instance, target: target, event: 'hidden.bs.' + name.toLowerCase() } : null;
}

/**
 * The preview pressed: the toggles of the containers of this type reach
 * Bootstrap. Let go, what is open is closed - by Bootstrap, so its backdrop
 * and the page's scroll go back too - and each node is left as the preview
 * found it.
 */
export function previewFor(ge, type) {
    var found = new Map();

    function containers() {
        return dom.all(ge.canvas, '[data-ge-container="' + type + '"]');
    }

    return function(previewing) {
        if (previewing) {
            containers().forEach(function(container) {
                dom.all(container, '.navbar-collapse, .collapse, .offcanvas, [class*="offcanvas-"], .dropdown-menu, [aria-expanded]')
                    .filter(function(node) { return pieces.isOwn(container, node); })
                    .forEach(function(node) { if (!found.has(node)) { found.set(node, stateOf(node)); } });

                pieces.togglesOf(container).forEach(function(node) { ge.resumeToggles(node); });
            });
            return;
        }

        var left = Array.from(found.entries());
        var waiting = 0;
        var restored = false;

        // Bootstrap changes a toggler as it finishes closing what it opened,
        // so every node goes back once all of them are done
        var restoreAll = function() {
            if (restored) { return; }
            restored = true;

            left.forEach(function(entry) { putState(entry[0], entry[1]); });
        };

        left.forEach(function(entry) {
            var close = dom.hasClass(entry[0], 'show') ? closer(entry[0]) : null;
            if (!close) { return; }

            waiting++;
            close.target.addEventListener(close.event, function() {
                waiting--;
                if (!waiting) { restoreAll(); }
            }, { once: true });
            close.instance.hide();
        });
        found = new Map();

        if (waiting) { window.setTimeout(restoreAll, 1500); } else { restoreAll(); }

        containers().forEach(function(container) {
            pieces.togglesOf(container).forEach(function(node) { ge.suspendToggles(node); });
        });
    };
}

/** The pieces of a container definition that the two plugins share. */
export function containerBase(ge, type) {
    var loaded = loadedFor(ge);

    return {
        loaded: loaded,

        mark: function(container) { drawers.markContainer(ge, container, loaded); },

        unmark: function(container) { drawers.unmarkContainer(ge, container); },

        // The same on a copy of the canvas: unmark only touches markup
        cleanMarkup: function(root) {
            var definition = this;
            dom.all(root, '[data-ge-container="' + type + '"]').forEach(function(container) { definition.unmark(container); });
        },

        tools: function(drawer, container) { drawers.containerTools(ge, drawer, container); },

        afterPaneMove: function(container, node) { drawers.afterMove(ge, container, node, loaded); },

        onPreviewChange: previewFor(ge, type),
    };
}
