/**
 * Dropdowns for grid-editor: a button that opens a menu, on its own.
 *
 * A container plugin: load this file after the editor and the toolbar offers
 * a dropdown. Its menu is a list of items - links, dividers, headers and
 * texts, as in the navbar plugin's dropdowns - or free content: rows and
 * columns. The button can be split, open in any direction, take the menu to
 * the right and have a Bootstrap style and size. What it can ask the editor
 * for is the handle its factory is called with, described in docs/plugins.md.
 *
 *   <script src="dist/grideditor.min.js"></script>
 *   <script src="dist/plugins/grideditor.dropdown.min.js"></script>
 *
 * It is edited as the navbar plugin's dropdowns are: its items have a drawer
 * each, the text of the buttons is renamed where it stands, and its options
 * are in the settings panel. It shares its code with the navbar and sidenav
 * plugins, which are of the same version.
 *
 *   new GridEditor('#myGrid', { dropdown: { style: 'primary', size: 'sm' } });
 *   ge.createContainer('dropdown', { label: 'Actions', menu: 'content', split: true });
 */
import { GridEditor } from '../grideditor.js';
import * as dom from '../dom.js';
import { EN } from '../nav/locale.js';
import * as pieces from '../nav/pieces.js';
import * as dropdown from '../nav/dropdown.js';
import { registerNav } from '../nav/feature.js';
import { containerBase } from '../nav/canvas.js';
import { fieldRow, selectControl, checkControl, sectionsOf, urlFieldFor } from '../nav/panels.js';

Object.assign(GridEditor.locales.en, EN, {
    'container.add_dropdown': 'Dropdown',
    'container.dropdown_label': 'Dropdown',
    'container.dropdown_toggle': 'Toggle Dropdown',
    'container.dropdown_section': 'Dropdown',
    'container.dropdown_menu': 'Menu',
    'container.dropdown_menu_items': 'Items',
    'container.dropdown_menu_content': 'Free content',
    'container.dropdown_style': 'Style',
    'container.dropdown_outline': 'Outline',
    'container.dropdown_size': 'Size',
    'container.dropdown_size_sm': 'Small',
    'container.dropdown_size_default': 'Normal',
    'container.dropdown_size_lg': 'Large',
    'container.dropdown_direction': 'Direction',
    'container.dropdown_down': 'Down',
    'container.dropdown_up': 'Up',
    'container.dropdown_end': 'Right',
    'container.dropdown_start': 'Left',
    'container.dropdown_menu_end': 'Menu on the right',
    'container.dropdown_split': 'Split button',
    'container.dropdown_split_href': 'Main button link',
    'container.dropdown_split_new_tab': 'Open in a new tab',
    'confirm.dropdown_change_menu': 'Change the menu? What it has now is removed.',
});

registerNav();

/** What a dropdown made new has when neither the call nor the setting says. */
var DEFAULTS = {
    menu: 'items',
    style: 'secondary',
    outline: false,
    size: null,
    direction: 'down',
    menu_end: false,
    split: false,
};

var VALUES = {
    menu: dropdown.MENUS,
    style: dropdown.STYLES,
    size: dropdown.SIZES,
    direction: dropdown.DIRECTIONS,
};
var BOOLEANS = ['outline', 'menu_end', 'split'];

/** The text each style is called: the backgrounds' have the same names. */
var STYLE_LABELS = {
    primary: 'container.nav_bg_primary',
    secondary: 'container.nav_bg_secondary',
    success: 'container.nav_bg_success',
    danger: 'container.nav_bg_danger',
    warning: 'container.nav_bg_warning',
    info: 'container.nav_bg_info',
    light: 'container.nav_bg_light',
    dark: 'container.nav_bg_dark',
    link: 'container.nav_link',
};

var DIRECTION_CHOICES = [
    { value: 'down', labelKey: 'container.dropdown_down' },
    { value: 'up', labelKey: 'container.dropdown_up' },
    { value: 'end', labelKey: 'container.dropdown_end' },
    { value: 'start', labelKey: 'container.dropdown_start' },
];

GridEditor.containers.dropdown = function(ge) {
    var base = containerBase(ge, 'dropdown');
    var baseMark = base.mark;
    var context = { destroyed: false };
    var sections = sectionsOf();

    function warnInvalid(key, value, taken, fallback) {
        ge.warn('dropdown: ' + JSON.stringify(value) + ' is not a ' + key + ', which takes ' + JSON.stringify(taken) +
            ': ' + JSON.stringify(fallback) + ' is used');
    }

    /**
     * A value for a new dropdown: the option, or the dropdown setting, or the
     * default. One the option does not take is warned about and the default
     * used.
     */
    function chosen(options, key) {
        var setting = ge.settings.dropdown || {};
        var value = options[key] !== undefined ? options[key] : setting[key];

        if (value === undefined) { return DEFAULTS[key]; }

        var isBoolean = BOOLEANS.indexOf(key) !== -1;

        if (isBoolean ? typeof value === 'boolean' : VALUES[key].indexOf(value) !== -1) { return value; }

        warnInvalid(key, value, isBoolean ? [true, false] : VALUES[key], DEFAULTS[key]);
        return DEFAULTS[key];
    }

    function labelOf(options) {
        var setting = ge.settings.dropdown || {};
        var value = options.label !== undefined ? options.label : setting.label;
        var fallback = ge.t('container.dropdown_label');

        if (value === undefined) { return fallback; }
        if (typeof value === 'string' && value.trim() !== '') { return value; }

        warnInvalid('label', value, 'a text', fallback);
        return fallback;
    }

    /** The tool that adds an item has nothing to add to a menu of free content. */
    function syncTools(container) {
        var tool = dom.one(container, ':scope > .ge-container-drawer .ge-nav-add');
        var menu = pieces.dropdownMenuOf(container);

        if (tool) { tool.style.display = menu && pieces.isContentMenu(menu) ? 'none' : ''; }
    }

    /**
     * The wrapper of the buttons, or the kind of menu, made over: the editor's
     * furniture comes off first, so the labels and toggles are plain while the
     * markup is rebuilt, and goes on again after.
     */
    function rebuild(container, change) {
        base.unmark(container);

        var menu = dropdown.arrange(ge, container, change);

        baseMark(container);
        syncTools(container);

        if (change.menu === 'content' && menu) {
            ge.place(ge.defaultRegion(), 'row', { appendTo: menu, source: 'tool' });
        }

        sections.render();
    }

    function changeMenu(container, to) {
        ge.confirm(ge.t('confirm.dropdown_change_menu'), { danger: true }, function(confirmed) {
            if (confirmed === true) {
                rebuild(container, { menu: to });
            } else {
                sections.render();
            }
        });
    }

    /** The Dropdown section of a dropdown's settings panel. */
    function createSection(container) {
        var body = dom.element('div', { 'class': 'ge-nav-options' });
        var fields = {};
        var optional = [];

        function select(name, label, choices, onChange) {
            var field = selectControl(choices, onChange);

            fields[name] = field.control;
            body.appendChild(fieldRow(name, label, field.control, field.id));
        }

        function check(name, label, onChange) {
            var field = checkControl(label, onChange);

            field.box.setAttribute('data-ge-nav-option', name);
            fields[name] = field.input;
            body.appendChild(field.box);

            return field;
        }

        function write(change) {
            var values = dropdown.read(container);
            var style = change.style !== undefined ? change.style : values.style;
            var outline = change.outline !== undefined ? change.outline : values.outline;

            if (change.style !== undefined || (change.outline !== undefined && style !== null)) {
                dropdown.setStyle(container, style, outline);
            }
            if (change.size !== undefined) { dropdown.setSize(container, change.size); }
            if (change.menu_end !== undefined) { dropdown.setMenuEnd(container, change.menu_end); }

            sections.render();
        }

        select('menu', ge.t('container.dropdown_menu'), [
            { value: 'items', label: ge.t('container.dropdown_menu_items') },
            { value: 'content', label: ge.t('container.dropdown_menu_content') },
        ], function(value) { changeMenu(container, value); });

        select('style', ge.t('container.dropdown_style'), dropdown.STYLES.map(function(name) {
            return { value: name, label: ge.t(STYLE_LABELS[name]) };
        }), function(value) { write({ style: value }); });

        check('outline', ge.t('container.dropdown_outline'), function(on) { write({ outline: on }); });

        select('size', ge.t('container.dropdown_size'), [
            { value: 'sm', label: ge.t('container.dropdown_size_sm') },
            { value: 'normal', label: ge.t('container.dropdown_size_default') },
            { value: 'lg', label: ge.t('container.dropdown_size_lg') },
        ], function(value) { write({ size: value === 'normal' ? null : value }); });

        select('direction', ge.t('container.dropdown_direction'), DIRECTION_CHOICES.map(function(each) {
            return { value: each.value, label: ge.t(each.labelKey) };
        }), function(value) { rebuild(container, { direction: value }); });

        check('menu_end', ge.t('container.dropdown_menu_end'), function(on) { write({ menu_end: on }); });
        check('split', ge.t('container.dropdown_split'), function(on) { rebuild(container, { split: on }); });

        // The action of a split button: where it goes, and whether in a tab of its own
        var href = urlFieldFor(ge, context, sections, container, container, 'href', 'split_href',
            ge.t('container.dropdown_split_href'),
            function() { var main = dropdown.mainOf(container); return main ? main.getAttribute('href') || '' : ''; },
            function(value) { var main = dropdown.mainOf(container); if (main) { main.setAttribute('href', value); } },
            function() { return dropdown.mainOf(container) || container; });

        body.appendChild(href.row);
        optional.push(href.row);

        var tab = check('split_new_tab', ge.t('container.dropdown_split_new_tab'), function(on) {
            var main = dropdown.mainOf(container);
            if (!main) { return; }

            if (on) {
                main.setAttribute('target', '_blank');
                main.setAttribute('rel', 'noopener');
            } else {
                main.removeAttribute('target');
                main.removeAttribute('rel');
            }
        });

        optional.push(tab.box);

        function render() {
            var values = dropdown.read(container);
            var main = dropdown.mainOf(container);

            fields.menu.value = values.menu;
            fields.style.value = values.style === null ? '' : values.style;
            fields.outline.checked = values.outline;
            fields.outline.disabled = values.style === 'link';
            fields.size.value = values.size === undefined ? '' : values.size === null ? 'normal' : values.size;
            fields.direction.value = values.direction;
            fields.menu_end.checked = values.menu_end;
            fields.split.checked = values.split;
            fields.split_new_tab.checked = !!main && main.getAttribute('target') === '_blank';

            href.render();
            optional.forEach(function(row) { row.hidden = !values.split; });
        }

        render();
        sections.add({ node: container, element: body, render: render });

        return body;
    }

    return Object.assign(base, {
        labelKey: 'container.add_dropdown',

        // Where rows go when it is the target: the menu, when it holds free content
        regionOf: function(container) {
            var menu = pieces.dropdownMenuOf(container);

            return menu && pieces.isContentMenu(menu) ? menu : null;
        },

        create: function(options) {
            options = options || {};

            return dropdown.create(ge, {
                label: labelOf(options),
                menu: chosen(options, 'menu'),
                style: chosen(options, 'style'),
                outline: chosen(options, 'outline'),
                size: chosen(options, 'size'),
                direction: chosen(options, 'direction'),
                menu_end: chosen(options, 'menu_end'),
                split: chosen(options, 'split'),
            });
        },

        // What is not a dropdown's own markup - nothing of it is read - is left as it is
        mark: function(container) {
            baseMark(container);
            syncTools(container);
        },

        panelSection: function(node, kind) {
            if (kind !== 'dropdown' || !pieces.dropdownOf(node)) { return null; }

            return { labelKey: 'container.dropdown_section', body: createSection(node) };
        },

        onInit: function() { context.destroyed = false; },

        onRefresh: function(scope) { sections.render(scope); },

        // An answer of the host's file browser that comes after is for a canvas that is gone
        onDeinit: function() {
            context.destroyed = true;
            sections.clear();
        },
    });
};
