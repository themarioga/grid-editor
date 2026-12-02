/**
 * Sidebars for grid-editor: a vertical navigation, as in Bootstrap's
 * Sidebars example.
 *
 * A container plugin: load this file after the editor and the toolbar offers
 * a sidebar - a brand, lists of links, dropdowns or collapsible submenus,
 * texts and free zones of rows and columns - that below a breakpoint of your
 * choice becomes an offcanvas a button opens. It is called `sidenav` because
 * the editor's `sidebar` setting is its own settings panel.
 *
 *   <script src="dist/grideditor.min.js"></script>
 *   <script src="dist/plugins/grideditor.sidenav.min.js"></script>
 *
 * It is edited as the navbar plugin's navbar is: every piece has a drawer,
 * its text is renamed where it stands, and its options are in the settings
 * panel.
 *
 *   new GridEditor('#myGrid', { sidenav: { width: '20rem', responsive: 'lg' } });
 *   ge.createContainer('sidenav', { brand: 'ACME', full_height: true });
 */
import { GridEditor } from '../grideditor.js';
import * as dom from '../dom.js';
import { EN, BACKGROUND_CHOICES } from '../nav/locale.js';
import * as pieces from '../nav/pieces.js';
import * as markup from '../nav/markup.js';
import { registerNav } from '../nav/feature.js';
import { containerBase } from '../nav/canvas.js';
import { fieldRow, selectControl, checkControl, textControl, markInvalid, sectionsOf } from '../nav/panels.js';

Object.assign(GridEditor.locales.en, EN, { 'container.add_sidenav': 'Sidebar' });

registerNav();

var BACKGROUNDS = BACKGROUND_CHOICES.map(function(each) { return each.value; });
var FULL_HEIGHT = 'vh-100 sticky-top overflow-y-auto';

/** What a sidenav made new has when neither the call nor the setting says. */
var DEFAULTS = {
    width: '280px',
    bg: 'body-tertiary',
    theme: null,
    style: 'pills',
    full_height: false,
    responsive: null,
    brand_align: 'start',
};

GridEditor.containers.sidenav = function(ge) {
    var base = containerBase(ge, 'sidenav');
    var baseMark = base.mark;
    var BREAKPOINTS = ge.breakpoints.filter(function(key) { return key !== 'xs'; });
    var sections = sectionsOf();

    var VALUES = {
        bg: [null].concat(BACKGROUNDS),
        theme: [null, 'light', 'dark'],
        style: ['pills', 'plain'],
        responsive: [null].concat(BREAKPOINTS),
        brand_align: ['start', 'center'],
    };

    /** A width the browser takes: a text that is not blank, and that `width` accepts. */
    function widthOk(panel, value) {
        return typeof value === 'string' && value.trim() !== '' && ge.setHostStyle(panel, 'width', value) !== false;
    }

    /**
     * A value for a new sidenav: the option, or the sidenav setting, or the
     * default. One the option does not take is warned about and the default
     * used.
     */
    function chosen(options, key, panel) {
        var setting = ge.settings.sidenav || {};
        var value = options[key] !== undefined ? options[key] : setting[key];

        if (value === undefined) { return DEFAULTS[key]; }

        if (key === 'width') {
            if (widthOk(panel, value)) { return value; }

            ge.warn('sidenav: ' + JSON.stringify(value) + ' is not a width: ' + JSON.stringify(DEFAULTS.width) + ' is used');
            return DEFAULTS.width;
        }

        var valid = key === 'full_height' ? typeof value === 'boolean' : VALUES[key].indexOf(value) !== -1;
        if (valid) { return value; }

        ge.warn('sidenav: ' + JSON.stringify(value) + ' is not a ' + key + ', which takes ' +
            JSON.stringify(key === 'full_height' ? [true, false] : VALUES[key]) + ': ' + JSON.stringify(DEFAULTS[key]) + ' is used');
        return DEFAULTS[key];
    }

    function brandOf(options) {
        var brand = options.brand;

        if (brand === undefined) { return ge.t('container.sidenav_brand'); }
        if (brand === false || (typeof brand === 'string' && brand !== '')) { return brand; }

        ge.warn('sidenav: ' + JSON.stringify(brand) + ' is not a brand, which takes a text or false: ' +
            JSON.stringify(ge.t('container.sidenav_brand')) + ' is used');
        return ge.t('container.sidenav_brand');
    }

    function offcanvasClassOf(panel) {
        return Array.prototype.filter.call(panel.classList, function(name) {
            return /^offcanvas-(sm|md|lg|xl|xxl)$/.test(name);
        })[0] || null;
    }

    /** What a sidenav's classes say it is. */
    function read(container) {
        var panel = pieces.panelOf(container);
        var lists = dom.children(panel, 'ul.nav');
        var bg = BACKGROUNDS.filter(function(name) { return dom.hasClass(panel, 'bg-' + name); })[0];
        var responsive = offcanvasClassOf(panel);

        return {
            brand: !!dom.child(panel, 'a[data-ge-nav="brand"]'),
            width: ge.hostStyle(panel, 'width').value,
            bg: bg === undefined ? null : bg,
            theme: panel.getAttribute('data-bs-theme') || null,
            style: lists.length && !dom.hasClass(lists[0], 'nav-pills') ? 'plain' : 'pills',
            full_height: dom.hasClass(panel, 'vh-100'),
            responsive: responsive ? responsive.slice(10) : null,
        };
    }

    function makeTrigger(id, breakpoint, label) {
        return dom.element('button', {
            'class': 'btn btn-outline-secondary d-' + breakpoint + '-none',
            type: 'button',
            'data-bs-toggle': 'offcanvas',
            'data-bs-target': '#' + id,
            'aria-controls': id,
        }, label);
    }

    function makeHeader(id) {
        var header = dom.element('div', { 'class': 'offcanvas-header' });

        header.appendChild(dom.element('h5', { 'class': 'offcanvas-title', id: id + '-label' },
            ge.t('container.sidenav_offcanvas_title')));
        header.appendChild(dom.element('button', {
            type: 'button',
            'class': 'btn-close',
            'data-bs-dismiss': 'offcanvas',
            'data-bs-target': '#' + id,
            'aria-label': ge.t('container.nav_close'),
        }));

        return header;
    }

    /** The panel an offcanvas below `value`, or a panel that is always there. */
    function setResponsive(container, value, label) {
        var panel = pieces.panelOf(container);
        var before = offcanvasClassOf(panel);
        var trigger = pieces.triggerOf(container);
        var id = panel.id || ge.containerId('sidenav');

        if (before) { dom.removeClass(panel, before); }

        if (value === null) {
            dom.removeClass(panel, 'offcanvas-start');
            ['id', 'tabindex', 'aria-labelledby'].forEach(function(name) { panel.removeAttribute(name); });
            dom.children(panel, '.offcanvas-header').forEach(function(header) { header.remove(); });
            if (trigger) { trigger.remove(); }
            dom.dropEmptyClass(panel);
            return;
        }

        dom.addClass(panel, 'offcanvas-' + value);
        dom.addClass(panel, 'offcanvas-start');
        panel.setAttribute('id', id);
        panel.setAttribute('tabindex', '-1');
        panel.setAttribute('aria-labelledby', id + '-label');

        if (!dom.child(panel, '.offcanvas-header')) { panel.insertBefore(makeHeader(id), panel.firstChild); }

        if (trigger) {
            dom.removeClass(trigger, before ? 'd-' + before.slice(10) + '-none' : '');
            dom.addClass(trigger, 'd-' + value + '-none');
        } else {
            container.insertBefore(makeTrigger(id, value, label || ge.t('container.sidenav_trigger')), panel);
        }
    }

    function setBrand(container, text, options) {
        var panel = pieces.panelOf(container);
        var brand = dom.child(panel, 'a[data-ge-nav="brand"]');

        if (text === false) {
            if (brand) { brand.remove(); }
            return;
        }
        if (brand) { return; }

        var after = dom.child(panel, '.offcanvas-header');
        var made = dom.element('a', {
            'class': 'd-flex align-items-center mb-3 link-body-emphasis text-decoration-none fs-4',
            href: '#',
            'data-ge-nav': 'brand',
        }, text);

        // In the middle of the panel, as the option or the setting says
        if (chosen(options || {}, 'brand_align') === 'center') { dom.addClass(made, 'justify-content-center'); }

        panel.insertBefore(made, after ? after.nextSibling : panel.firstChild);
    }

    function write(container, key, value, label) {
        var panel = pieces.panelOf(container);

        if (key === 'width') { ge.setHostStyle(panel, 'width', value); }

        if (key === 'bg') {
            Array.prototype.filter.call(panel.classList, function(name) { return /^bg-/.test(name); })
                .forEach(function(name) { panel.classList.remove(name); });
            if (value !== null) { dom.addClass(panel, 'bg-' + value); }
        }

        if (key === 'theme') {
            if (value === null) { panel.removeAttribute('data-bs-theme'); } else { panel.setAttribute('data-bs-theme', value); }
        }

        if (key === 'style') {
            dom.children(panel, 'ul.nav').forEach(function(list) { dom.toggleClass(list, 'nav-pills', value === 'pills'); });
        }

        if (key === 'full_height') {
            dom.toggleClass(panel, FULL_HEIGHT, value);
            dom.dropEmptyClass(panel);
        }

        if (key === 'responsive') { setResponsive(container, value, label); }
        if (key === 'brand') { setBrand(container, value); }
    }

    /** The Sidebar section of a sidenav's settings panel. */
    function createSection(container) {
        var body = dom.element('div', { 'class': 'ge-nav-options' });
        var fields = {};

        function change(key, value) {
            write(container, key, value);
            baseMark(container);
            sections.render();
        }

        function select(name, label, choices, onChange) {
            var field = selectControl(choices, onChange);

            fields[name] = field.control;
            body.appendChild(fieldRow(name, label, field.control, field.id));
        }

        var brand = checkControl(ge.t('container.nav_brand_show'), function(on) {
            write(container, 'brand', on ? ge.t('container.sidenav_brand') : false);
            baseMark(container);
            sections.render();
        });
        brand.box.setAttribute('data-ge-nav-option', 'brand');
        body.appendChild(brand.box);

        var width = textControl(function(value) {
            var panel = pieces.panelOf(container);
            var valid = widthOk(panel, value);

            markInvalid(width.control, !valid);
        });
        fields.width = width.control;
        body.appendChild(fieldRow('width', ge.t('container.sidenav_width'), width.control, width.id));

        select('bg', ge.t('container.nav_bg'), [{ value: 'none', label: ge.t('container.nav_bg_none') }].concat(
            BACKGROUND_CHOICES.map(function(each) { return { value: each.value, label: ge.t(each.labelKey) }; })
        ), function(value) { change('bg', value === 'none' ? null : value); });

        select('theme', ge.t('container.nav_theme'), [
            { value: 'auto', label: ge.t('container.nav_theme_auto') },
            { value: 'light', label: ge.t('container.nav_theme_light') },
            { value: 'dark', label: ge.t('container.nav_theme_dark') },
        ], function(value) { change('theme', value === 'auto' ? null : value); });

        select('style', ge.t('container.sidenav_style'), [
            { value: 'pills', label: ge.t('container.sidenav_style_pills') },
            { value: 'plain', label: ge.t('container.sidenav_style_plain') },
        ], function(value) { change('style', value); });

        var full = checkControl(ge.t('container.sidenav_full_height'), function(on) { change('full_height', on); });
        full.box.setAttribute('data-ge-nav-option', 'full_height');
        body.appendChild(full.box);

        select('responsive', ge.t('container.sidenav_responsive'), [
            { value: 'never', label: ge.t('container.sidenav_responsive_never') },
        ].concat(BREAKPOINTS.map(function(key) {
            return { value: key, label: ge.t('container.sidenav_responsive_from', { breakpoint: key }) };
        })), function(value) { change('responsive', value === 'never' ? null : value); });

        function render() {
            var values = read(container);

            brand.input.checked = values.brand;
            width.control.value = values.width;
            markInvalid(width.control, false);
            fields.bg.value = values.bg === null ? 'none' : values.bg;
            fields.theme.value = values.theme === null ? 'auto' : values.theme;
            fields.style.value = values.style;
            full.input.checked = values.full_height;
            fields.responsive.value = values.responsive === null ? 'never' : values.responsive;
        }

        render();
        sections.add({ node: container, element: body, render: render });

        return body;
    }

    return Object.assign(base, {
        labelKey: 'container.add_sidenav',

        create: function(options) {
            options = options || {};

            var container = dom.element('div', { 'data-ge-container': 'sidenav' });
            var panel = container.appendChild(dom.element('div', { 'class': 'd-flex flex-column flex-shrink-0 p-3' }));

            var width = chosen(options, 'width', panel);
            var pills = chosen(options, 'style') === 'pills';
            var brand = brandOf(options);

            ge.setHostStyle(panel, 'width', width);
            if (brand !== false) { setBrand(container, brand, options); }
            panel.appendChild(markup.list(ge, 'sidenav', pills, 3));

            write(container, 'bg', chosen(options, 'bg'));
            write(container, 'theme', chosen(options, 'theme'));
            write(container, 'full_height', chosen(options, 'full_height'));
            write(container, 'responsive', chosen(options, 'responsive'),
                typeof options.trigger_label === 'string' && options.trigger_label !== '' ? options.trigger_label : undefined);

            return container;
        },

        panelSection: function(node, kind) {
            if (kind !== 'sidenav' || !pieces.panelOf(node)) { return null; }

            return { labelKey: 'container.sidenav_section', body: createSection(node) };
        },

        onRefresh: function(scope) { sections.render(scope); },

        onDeinit: function() { sections.clear(); },
    });
};
