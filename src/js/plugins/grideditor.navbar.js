/**
 * Navbars for grid-editor.
 *
 * A container plugin: load this file after the editor and the toolbar offers
 * a Bootstrap 5.3 navbar - a brand, lists of links, dropdowns, texts and free
 * zones of rows and columns - that folds into a collapse or an offcanvas
 * below its breakpoint. It is edited in place: every piece has a drawer,
 * its text is renamed where it stands, and its options are in the settings
 * panel.
 *
 *   <script src="dist/grideditor.min.js"></script>
 *   <script src="dist/plugins/grideditor.navbar.min.js"></script>
 *
 * Nothing of Bootstrap's javascript reaches the canvas while editing: the
 * toggler, the dropdowns and the offcanvas are shown open, and the preview
 * button gives them back. `getHtml` is a navbar that works on the page with
 * Bootstrap's javascript.
 *
 *   new GridEditor('#myGrid', { navbar: { expand: 'md', browse: function(done, field) { … } } });
 *   ge.createContainer('navbar', { brand: 'ACME', collapse: 'offcanvas' });
 */
import { GridEditor } from '../grideditor.js';
import * as dom from '../dom.js';
import { EN, BACKGROUND_CHOICES, POSITION_CHOICES } from '../nav/locale.js';
import * as pieces from '../nav/pieces.js';
import * as markup from '../nav/markup.js';
import { registerNav } from '../nav/feature.js';
import { containerBase } from '../nav/canvas.js';
import { fieldRow, selectControl, checkControl, sectionsOf } from '../nav/panels.js';

Object.assign(GridEditor.locales.en, EN, { 'container.add_navbar': 'Navbar' });

registerNav();

var LAYOUT_ATTR = 'data-ge-navbar-layout';

var BACKGROUNDS = BACKGROUND_CHOICES.map(function(each) { return each.value; });
var POSITIONS = POSITION_CHOICES.map(function(each) { return each.value; });

/** What a navbar made new has when neither the call nor the setting says. */
var DEFAULTS = {
    expand: 'lg',
    collapse: 'collapse',
    offcanvas_placement: 'end',
    bg: 'body-tertiary',
    theme: null,
    position: null,
    width: 'fluid',
};

GridEditor.containers.navbar = function(ge) {
    var base = containerBase(ge, 'navbar');
    var baseMark = base.mark;
    var baseUnmark = base.unmark;
    var BREAKPOINTS = ge.breakpoints.filter(function(key) { return key !== 'xs'; });
    var sections = sectionsOf();

    var VALUES = {
        expand: [false, true].concat(BREAKPOINTS),
        collapse: ['collapse', 'offcanvas', false],
        offcanvas_placement: ['start', 'end'],
        bg: [null].concat(BACKGROUNDS),
        theme: [null, 'light', 'dark'],
        position: [null].concat(POSITIONS),
        width: ['fluid', 'fixed'].concat(BREAKPOINTS),
    };

    /**
     * A value for a new navbar: the option, or the navbar setting, or the
     * default. One the option does not take is warned about and the default
     * used.
     */
    function chosen(options, key) {
        var setting = ge.settings.navbar || {};
        var value = options[key] !== undefined ? options[key] : setting[key];

        if (value === undefined) { return DEFAULTS[key]; }
        if (VALUES[key].indexOf(value) !== -1) { return value; }

        ge.warn('navbar: ' + JSON.stringify(value) + ' is not a ' + key + ', which takes ' +
            JSON.stringify(VALUES[key]) + ': ' + JSON.stringify(DEFAULTS[key]) + ' is used');
        return DEFAULTS[key];
    }

    /** The brand a new navbar has: its own text, or none with `false`. */
    function brandOf(options) {
        var brand = options.brand;

        if (brand === undefined) { return ge.t('container.navbar_brand'); }
        if (brand === false || (typeof brand === 'string' && brand !== '')) { return brand; }

        ge.warn('navbar: ' + JSON.stringify(brand) + ' is not a brand, which takes a text or false: ' +
            JSON.stringify(ge.t('container.navbar_brand')) + ' is used');
        return ge.t('container.navbar_brand');
    }

    function navOf(container) { return pieces.navOf(container); }

    function infix(value) { return value === true ? '' : '-' + value; }

    /** What a navbar's classes and attributes say it is. */
    function read(container) {
        var nav = navOf(container);
        var wrap = pieces.wrapOf(container);
        var expand = false;
        var width = 'fluid';
        var offcanvas = pieces.offcanvasOf(container);

        Array.prototype.forEach.call(nav.classList, function(name) {
            if (name === 'navbar-expand') { expand = true; }
            if (/^navbar-expand-/.test(name) && BREAKPOINTS.indexOf(name.slice(14)) !== -1) { expand = name.slice(14); }
        });

        Array.prototype.forEach.call(wrap.classList, function(name) {
            if (name === 'container') { width = 'fixed'; }
            if (/^container-/.test(name) && name !== 'container-fluid') { width = name.slice(10); }
        });

        var bg = BACKGROUNDS.filter(function(name) { return dom.hasClass(nav, 'bg-' + name); })[0];
        var position = POSITIONS.filter(function(name) { return dom.hasClass(container, name); })[0];

        return {
            brand: !!dom.child(wrap, '.navbar-brand'),
            expand: expand,
            collapse: dom.child(wrap, '.navbar-collapse') ? 'collapse' : offcanvas ? 'offcanvas' : false,
            offcanvas_placement: offcanvas && dom.hasClass(offcanvas, 'offcanvas-start') ? 'start' : (offcanvas ? 'end' : null),
            bg: bg === undefined ? null : bg,
            theme: nav.getAttribute('data-bs-theme') || null,
            position: position === undefined ? null : position,
            width: width,
        };
    }

    function togglerOf(container) {
        return dom.child(pieces.wrapOf(container), '.navbar-toggler');
    }

    function makeToggler(id, offcanvas) {
        var toggler = dom.element('button', {
            'class': 'navbar-toggler',
            type: 'button',
            'data-bs-toggle': offcanvas ? 'offcanvas' : 'collapse',
            'data-bs-target': '#' + id,
            'aria-controls': id,
            'aria-expanded': 'false',
            'aria-label': ge.t('container.navbar_toggle'),
        });

        toggler.appendChild(dom.element('span', { 'class': 'navbar-toggler-icon' }));

        return toggler;
    }

    function makeOffcanvas(id, placement) {
        var panel = dom.element('div', {
            'class': 'offcanvas offcanvas-' + placement,
            tabindex: '-1',
            id: id,
            'aria-labelledby': id + '-label',
        });
        var header = panel.appendChild(dom.element('div', { 'class': 'offcanvas-header' }));

        header.appendChild(dom.element('h5', { 'class': 'offcanvas-title', id: id + '-label' },
            ge.t('container.navbar_offcanvas_title')));
        header.appendChild(dom.element('button', {
            type: 'button',
            'class': 'btn-close',
            'data-bs-dismiss': 'offcanvas',
            'aria-label': ge.t('container.nav_close'),
        }));
        panel.appendChild(dom.element('div', { 'class': 'offcanvas-body' }));

        return panel;
    }

    /**
     * Everything that was in the part that folds, in the same order and
     * untouched, goes into the new one: the pieces, and whatever else the
     * host put there. The id is kept when there was one, so going to another
     * way of folding and back leaves the markup as it was.
     */
    function setCollapse(container, to, placement, mark) {
        var wrap = pieces.wrapOf(container);
        var from = read(container).collapse;
        if (from === to) { return; }

        var area = pieces.areaOf(container);
        var toggler = togglerOf(container);
        var old = area === wrap ? null : (dom.child(wrap, '.navbar-collapse') || dom.child(wrap, '.offcanvas'));
        var id = old && old.id ? old.id : ge.containerId('navbar');
        var kids = dom.children(area).filter(function(node) {
            return !dom.is(node, '.navbar-brand, .navbar-toggler') && !(area === wrap && node === old);
        });

        if (toggler) { toggler.remove(); }
        if (old) { old.remove(); }

        var brand = dom.child(wrap, '.navbar-brand');
        var after = brand ? brand.nextSibling : wrap.firstChild;
        var target = wrap;

        if (to !== false) {
            var panel = to === 'collapse'
                ? dom.element('div', { 'class': 'collapse navbar-collapse', id: id })
                : makeOffcanvas(id, placement);

            wrap.insertBefore(makeToggler(id, to === 'offcanvas'), after);
            wrap.appendChild(panel);
            target = to === 'collapse' ? panel : dom.child(panel, '.offcanvas-body');
        }

        kids.forEach(function(node) { target.appendChild(node); });

        if (mark) {
            baseMark(container);
            // The lists the pieces are sorted in are the new part's
            ge.reinit();
        }
    }

    function setBrand(container, on) {
        var wrap = pieces.wrapOf(container);
        var brand = dom.child(wrap, '.navbar-brand');

        if (!on) {
            if (brand) { brand.remove(); }
            return;
        }
        if (brand) { return; }

        wrap.insertBefore(dom.element('a', { 'class': 'navbar-brand', href: '#' }, ge.t('container.navbar_brand')), wrap.firstChild);
    }

    function write(container, key, value, options) {
        var nav = navOf(container);
        var wrap = pieces.wrapOf(container);

        if (key === 'expand') {
            Array.prototype.filter.call(nav.classList, function(name) { return /^navbar-expand/.test(name); })
                .forEach(function(name) { nav.classList.remove(name); });
            if (value !== false) { dom.addClass(nav, 'navbar-expand' + (value === true ? '' : infix(value))); }
        }

        if (key === 'bg') {
            Array.prototype.filter.call(nav.classList, function(name) { return /^bg-/.test(name); })
                .forEach(function(name) { nav.classList.remove(name); });
            if (value !== null) { dom.addClass(nav, 'bg-' + value); }
        }

        if (key === 'theme') {
            if (value === null) { nav.removeAttribute('data-bs-theme'); } else { nav.setAttribute('data-bs-theme', value); }
        }

        if (key === 'position') {
            dom.removeClass(container, POSITIONS.join(' '));
            if (value !== null) { dom.addClass(container, value); }
            dom.dropEmptyClass(container);
        }

        if (key === 'width') {
            Array.prototype.filter.call(wrap.classList, function(name) { return /^container(-|$)/.test(name); })
                .forEach(function(name) { wrap.classList.remove(name); });
            dom.addClass(wrap, value === 'fluid' ? 'container-fluid' : value === 'fixed' ? 'container' : 'container-' + value);
        }

        if (key === 'offcanvas_placement') {
            var offcanvas = pieces.offcanvasOf(container);

            if (offcanvas) {
                dom.removeClass(offcanvas, 'offcanvas-start offcanvas-end');
                dom.addClass(offcanvas, 'offcanvas-' + value);
            }
        }

        if (key === 'collapse') {
            setCollapse(container, value, (options && options.placement) || placementOf(), !!(options && options.mark));
        }

        if (key === 'brand') { setBrand(container, value); }
    }

    /** The side a navbar that folds into an offcanvas gets: the setting's, or the end. */
    function placementOf() {
        var setting = (ge.settings.navbar || {}).offcanvas_placement;

        return VALUES.offcanvas_placement.indexOf(setting) !== -1 ? setting : DEFAULTS.offcanvas_placement;
    }

    /** The expand a view lays the navbar out as: null in the all view, which is what the window gives. */
    function layoutHere(container) {
        if (ge.view() === 'all') { return null; }

        var expand = read(container).expand;
        if (expand === true) { return 'expanded'; }
        if (expand === false) { return 'collapsed'; }

        return ge.breakpoints.indexOf(ge.view()) >= ge.breakpoints.indexOf(expand) ? 'expanded' : 'collapsed';
    }

    /**
     * A breakpoint view narrows the canvas, not the window, and Bootstrap's
     * classes answer to the window: so the view says how the navbar is laid
     * out, and the stylesheet paints it that way.
     */
    function markLayout(container) {
        var layout = layoutHere(container);

        if (layout) {
            container.setAttribute(LAYOUT_ATTR, layout);
        } else {
            container.removeAttribute(LAYOUT_ATTR);
        }
    }

    /** The Navbar section of a navbar's settings panel. */
    function createSection(container) {
        var body = dom.element('div', { 'class': 'ge-nav-options' });
        var fields = {};

        function change(key, value) {
            write(container, key, value, { mark: true });
            markLayout(container);
            sections.render();
        }

        function select(name, label, choices, onChange) {
            var field = selectControl(choices, onChange);

            fields[name] = field.control;
            body.appendChild(fieldRow(name, label, field.control, field.id));
        }

        var brand = checkControl(ge.t('container.nav_brand_show'), function(on) {
            write(container, 'brand', on);
            baseMark(container);
            sections.render();
        });
        brand.box.setAttribute('data-ge-nav-option', 'brand');
        body.appendChild(brand.box);

        select('expand', ge.t('container.navbar_expand'), [
            { value: 'false', label: ge.t('container.navbar_expand_never') },
            { value: 'true', label: ge.t('container.navbar_expand_always') },
        ].concat(BREAKPOINTS.map(function(key) {
            return { value: key, label: ge.t('container.navbar_expand_from', { breakpoint: key }) };
        })), function(value) { change('expand', value === 'true' ? true : value === 'false' ? false : value); });

        select('collapse', ge.t('container.navbar_collapse'), [
            { value: 'none', label: ge.t('container.navbar_collapse_none') },
            { value: 'collapse', label: ge.t('container.navbar_collapse_collapse') },
            { value: 'offcanvas', label: ge.t('container.navbar_collapse_offcanvas') },
        ], function(value) { change('collapse', value === 'none' ? false : value); });

        select('offcanvas_placement', ge.t('container.navbar_offcanvas_placement'), [
            { value: 'start', label: ge.t('container.nav_start') },
            { value: 'end', label: ge.t('container.nav_end') },
        ], function(value) { change('offcanvas_placement', value); });

        select('bg', ge.t('container.nav_bg'), [{ value: 'none', label: ge.t('container.nav_bg_none') }].concat(
            BACKGROUND_CHOICES.map(function(each) { return { value: each.value, label: ge.t(each.labelKey) }; })
        ), function(value) { change('bg', value === 'none' ? null : value); });

        select('theme', ge.t('container.nav_theme'), [
            { value: 'auto', label: ge.t('container.nav_theme_auto') },
            { value: 'light', label: ge.t('container.nav_theme_light') },
            { value: 'dark', label: ge.t('container.nav_theme_dark') },
        ], function(value) { change('theme', value === 'auto' ? null : value); });

        select('position', ge.t('container.navbar_position'), [
            { value: 'none', label: ge.t('container.navbar_position_none') },
        ].concat(POSITION_CHOICES.map(function(each) {
            return { value: each.value, label: ge.t(each.labelKey) };
        })), function(value) { change('position', value === 'none' ? null : value); });

        select('width', ge.t('container.navbar_width'), [
            { value: 'fluid', label: ge.t('container.navbar_width_fluid') },
            { value: 'fixed', label: ge.t('container.navbar_width_fixed') },
        ].concat(BREAKPOINTS.map(function(key) {
            return { value: key, label: ge.t('container.navbar_width_from', { breakpoint: key }) };
        })), function(value) { change('width', value); });

        function render() {
            var values = read(container);

            brand.input.checked = values.brand;
            fields.expand.value = String(values.expand);
            fields.collapse.value = values.collapse === false ? 'none' : values.collapse;
            fields.offcanvas_placement.value = values.offcanvas_placement || placementOf();
            fields.offcanvas_placement.disabled = values.collapse !== 'offcanvas';
            fields.bg.value = values.bg === null ? 'none' : values.bg;
            fields.theme.value = values.theme === null ? 'auto' : values.theme;
            fields.position.value = values.position === null ? 'none' : values.position;
            fields.width.value = values.width;
        }

        render();
        sections.add({ node: container, element: body, render: render });

        return body;
    }

    return Object.assign(base, {
        labelKey: 'container.add_navbar',

        create: function(options) {
            options = options || {};

            var container = dom.element('div', { 'data-ge-container': 'navbar' });
            var nav = container.appendChild(dom.element('nav', { 'class': 'navbar' }));
            var wrap = nav.appendChild(dom.element('div', { 'class': 'container-fluid' }));

            var brand = brandOf(options);
            if (brand !== false) { wrap.appendChild(dom.element('a', { 'class': 'navbar-brand', href: '#' }, brand)); }

            var list = wrap.appendChild(markup.list(ge, 'navbar', true, 2));
            list.appendChild(markup.dropdown(ge));

            ['expand', 'bg', 'theme', 'position', 'width'].forEach(function(key) {
                write(container, key, chosen(options, key));
            });

            var collapse = chosen(options, 'collapse');
            var placement = chosen(options, 'offcanvas_placement');

            write(container, 'collapse', collapse, { placement: placement });

            return container;
        },

        mark: function(container) {
            baseMark(container);
            markLayout(container);
        },

        unmark: function(container) {
            baseUnmark(container);
            container.removeAttribute(LAYOUT_ATTR);
        },

        panelSection: function(node, kind) {
            if (kind !== 'navbar' || !navOf(node)) { return null; }

            return { labelKey: 'container.navbar_section', body: createSection(node) };
        },

        // After a view change or a change of classes: the layout marks and the sections follow
        onRefresh: function(scope) {
            dom.selfAndAll(scope, '[data-ge-container="navbar"]').forEach(markLayout);
            sections.render(scope);
        },

        onDeinit: function() { sections.clear(); },
    });
};
