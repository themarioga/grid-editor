/**
 * The fields of the settings panel: the builders the two plugins share, and
 * the section each piece has.
 */
import * as dom from '../dom.js';
import * as pieces from './pieces.js';
import * as convert from './convert.js';
import { browseButton } from './browse.js';
import { editInPlace, relabelBrand, markContainer } from './drawers.js';
import * as brand from './brand.js';

var counter = 0;

/** The title of a piece's section, which is also what the panel calls the piece. */
export var SECTION_KEYS = {
    'nav-list': { labelKey: 'container.nav_list_section' },
    'nav-link': { labelKey: 'container.nav_link_section' },
    'nav-dropdown': { labelKey: 'container.nav_dropdown_section' },
    'nav-menu-item': { labelKey: 'container.nav_menu_item_section' },
    'nav-text': { labelKey: 'container.nav_text_section' },
    'nav-zone': { labelKey: 'container.nav_zone_section' },
    'nav-brand': { labelKey: 'container.nav_brand_section' },
};

function nextId() {
    return 'ge-nav-option-' + (++counter);
}

/** A field: its label, its control and a name tests and styles can find it by. */
export function fieldRow(name, label, control, id) {
    var box = dom.element('div', { 'class': 'ge-nav-option mb-2', 'data-ge-nav-option': name });

    if (label) { box.appendChild(dom.element('label', { 'class': 'form-label', 'for': id }, label)); }
    box.appendChild(control);

    return box;
}

/** A select over `choices`, each { value, label }. */
export function selectControl(choices, onChange) {
    var id = nextId();
    var control = dom.element('select', { 'class': 'form-select form-select-sm', id: id });

    choices.forEach(function(each) { control.appendChild(dom.element('option', { value: each.value }, each.label)); });
    control.addEventListener('change', function() { onChange(control.value); });

    return { id: id, control: control };
}

/** A checkbox; `box` is what goes in the panel. */
export function checkControl(label, onChange) {
    var id = nextId();
    var box = dom.element('div', { 'class': 'form-check ge-nav-option mb-2' });
    var input = box.appendChild(dom.element('input', { 'class': 'form-check-input', type: 'checkbox', id: id }));

    box.appendChild(dom.element('label', { 'class': 'form-check-label', 'for': id }, label));
    input.addEventListener('change', function() { onChange(input.checked); });

    return { box: box, input: input };
}

/** A text field that writes as it is typed in and when it is left. */
export function textControl(onChange) {
    var id = nextId();
    var control = dom.element('input', { 'class': 'form-control form-control-sm', type: 'text', id: id });

    ['input', 'change'].forEach(function(name) {
        control.addEventListener(name, function() { onChange(control.value); });
    });

    return { id: id, control: control };
}

/** A field marked as wrong, or not. */
export function markInvalid(control, invalid) {
    dom.toggleClass(control, 'is-invalid', invalid);
}

/** A list of the sections open, to fill again when the markup changes. */
export function sectionsOf() {
    var kept = [];

    return {
        add: function(entry) {
            kept = kept.filter(function(each) { return each.element.isConnected; });
            kept.push(entry);
        },
        render: function(scope) {
            kept = kept.filter(function(each) { return each.element.isConnected; });
            kept.forEach(function(each) {
                if (!scope || each.node === scope || scope.contains(each.node)) { each.render(); }
            });
        },
        clear: function() { kept = []; },
    };
}

/** Clear what marks a link active, and give it to one. */
export function setActive(container, anchor, on) {
    var clear = function(each) {
        dom.removeClass(each, 'active');
        each.removeAttribute('aria-current');
        dom.dropEmptyClass(each);
    };

    if (!on) {
        clear(anchor);
        return;
    }

    dom.all(container, 'a.nav-link, a.dropdown-item').filter(function(each) {
        return pieces.isOwn(container, each);
    }).forEach(clear);

    dom.addClass(anchor, 'active');
    anchor.setAttribute('aria-current', 'page');
}

function alignOf(node) {
    return dom.hasClass(node, 'ms-auto') ? 'end' : dom.hasClass(node, 'mx-auto') ? 'center' : 'after';
}

function settingsOf(ge, container) {
    return ge.settings[pieces.typeOf(container)] || {};
}

/**
 * A URL field, with the host's file browser beside it when it gave one. `context`
 * says the editor is gone, and `kept` is the list of sections to fill again.
 */
export function urlFieldFor(ge, context, kept, container, node, property, name, label, read, write, browseNode) {
    var field = textControl(write);
    var holder = dom.element('div', { 'class': 'input-group input-group-sm' });

    holder.appendChild(field.control);

    var button = browseButton(ge, context, settingsOf(ge, container).browse, browseNode || node, property, read, function(url) {
        write(url);
        kept.render();
    });
    if (button) { holder.appendChild(button); }

    return {
        row: fieldRow(name, label, holder, field.id),
        render: function() { field.control.value = read(); },
    };
}

export function linkFieldsFor(ge, context, kept, container, node, anchor, fields) {
    fields.push(urlFieldFor(ge, context, kept, container, node, 'href', 'href', ge.t('container.nav_href'),
        function() { return anchor.getAttribute('href') || ''; },
        function(value) { anchor.setAttribute('href', value); }, anchor));

    var active = checkControl(ge.t('container.nav_active'), function(on) {
        setActive(container, anchor, on);
        kept.render();
    });
    var disabled = checkControl(ge.t('container.nav_disabled'), function(on) {
        dom.toggleClass(anchor, 'disabled', on);
        if (on) {
            anchor.setAttribute('aria-disabled', 'true');
        } else {
            anchor.removeAttribute('aria-disabled');
            dom.dropEmptyClass(anchor);
        }
    });
    var tab = checkControl(ge.t('container.nav_new_tab'), function(on) {
        if (on) {
            anchor.setAttribute('target', '_blank');
            anchor.setAttribute('rel', 'noopener');
        } else {
            anchor.removeAttribute('target');
            anchor.removeAttribute('rel');
        }
    });

    active.box.setAttribute('data-ge-nav-option', 'active');
    disabled.box.setAttribute('data-ge-nav-option', 'disabled');
    tab.box.setAttribute('data-ge-nav-option', 'new_tab');

    fields.push({ row: active.box, render: function() { active.input.checked = dom.hasClass(anchor, 'active'); } });
    fields.push({ row: disabled.box, render: function() { disabled.input.checked = dom.hasClass(anchor, 'disabled'); } });
    fields.push({ row: tab.box, render: function() { tab.input.checked = anchor.getAttribute('target') === '_blank'; } });
}

/** The panels of the pieces of a navbar and a sidenav, for one editor. */
export function createPanels(ge, loaded) {
    var kept = sectionsOf();
    var context = { destroyed: false };

    function urlField(container, node, property, name, label, read, write, browseNode) {
        return urlFieldFor(ge, context, kept, container, node, property, name, label, read, write, browseNode);
    }

    function linkFields(container, node, anchor, fields) {
        linkFieldsFor(ge, context, kept, container, node, anchor, fields);
    }

    function dropdownFields(container, node, fields) {
        var type = pieces.typeOf(container);

        if (type === 'sidenav') {
            var kind = selectControl([
                { value: 'collapse', label: ge.t('container.nav_submenu_type_collapse') },
                { value: 'dropdown', label: ge.t('container.nav_submenu_type_dropdown') },
            ], function(value) {
                if (value === 'collapse') { convert.toSubmenu(ge, node); } else { convert.toDropdown(ge, node); }
                kept.render();
            });

            fields.push({
                row: fieldRow('submenu_type', ge.t('container.nav_submenu_type'), kind.control, kind.id),
                render: function() { kind.control.value = pieces.isSubmenu(node) ? 'collapse' : 'dropdown'; },
            });
        }

        var end = checkControl(ge.t('container.nav_menu_end'), function(on) {
            var menu = pieces.menuOf(node);
            if (!menu) { return; }

            dom.toggleClass(menu, 'dropdown-menu-end', on);
            dom.dropEmptyClass(menu);
        });
        end.box.setAttribute('data-ge-nav-option', 'menu_end');
        fields.push({
            row: end.box,
            render: function() {
                var menu = pieces.menuOf(node);

                end.input.checked = dom.hasClass(menu, 'dropdown-menu-end');
                end.input.disabled = pieces.isSubmenu(node);
            },
        });

        if (type !== 'sidenav') { return; }

        var open = checkControl(ge.t('container.nav_submenu_open'), function(on) {
            var collapse = dom.child(node, '.collapse');
            var toggle = dom.child(node, 'a');
            if (!collapse) { return; }

            dom.toggleClass(collapse, 'show', on);
            toggle.setAttribute('aria-expanded', on ? 'true' : 'false');
        });
        open.box.setAttribute('data-ge-nav-option', 'submenu_open');
        fields.push({
            row: open.box,
            render: function() {
                var collapse = dom.child(node, '.collapse');

                open.input.checked = dom.hasClass(collapse, 'show');
                open.input.disabled = !pieces.isSubmenu(node);
            },
        });
    }

    function alignmentField(node, fields) {
        var align = selectControl([
            { value: 'after', label: ge.t('container.nav_align_after') },
            { value: 'end', label: ge.t('container.nav_align_end') },
            { value: 'center', label: ge.t('container.nav_align_center') },
        ], function(value) {
            dom.removeClass(node, 'ms-auto mx-auto');
            if (value === 'end') { dom.addClass(node, 'ms-auto'); }
            if (value === 'center') { dom.addClass(node, 'mx-auto'); }
            dom.dropEmptyClass(node);
        });

        fields.push({
            row: fieldRow('align', ge.t('container.nav_align'), align.control, align.id),
            render: function() { align.control.value = alignOf(node); },
        });
    }

    function scrollFields(node, fields) {
        var height = textControl(function(value) {
            if (!dom.hasClass(node, 'navbar-nav-scroll')) { return; }

            var valid = value.trim() !== '' && window.CSS && CSS.supports('height', value.trim());

            markInvalid(height.control, !valid);
            if (valid) { ge.setHostStyle(node, '--bs-scroll-height', value.trim()); }
        });
        var scroll = checkControl(ge.t('container.nav_scroll'), function(on) {
            if (on) {
                var typed = height.control.value.trim();
                var wanted = typed && CSS.supports('height', typed) ? typed : '75vh';

                dom.addClass(node, 'navbar-nav-scroll');
                ge.setHostStyle(node, '--bs-scroll-height', wanted);
            } else {
                dom.removeClass(node, 'navbar-nav-scroll');
                dom.dropEmptyClass(node);
                ge.setHostStyle(node, '--bs-scroll-height', '');
            }

            markInvalid(height.control, false);
        });

        scroll.box.setAttribute('data-ge-nav-option', 'scroll');
        fields.push({ row: scroll.box, render: function() { scroll.input.checked = dom.hasClass(node, 'navbar-nav-scroll'); } });
        fields.push({
            row: fieldRow('scroll_height', ge.t('container.nav_scroll_height'), height.control, height.id),
            render: function() {
                var shown = ge.hostStyle(node, '--bs-scroll-height').value;

                height.control.value = shown || '75vh';
                height.control.disabled = !dom.hasClass(node, 'navbar-nav-scroll');
                markInvalid(height.control, false);
            },
        });
    }

    function bottomField(node, fields) {
        var bottom = checkControl(ge.t('container.nav_bottom'), function(on) {
            dom.toggleClass(node, 'mt-auto', on);
            dom.dropEmptyClass(node);
        });

        bottom.box.setAttribute('data-ge-nav-option', 'bottom');
        fields.push({ row: bottom.box, render: function() { bottom.input.checked = dom.hasClass(node, 'mt-auto'); } });
    }

    function brandFields(container, node, fields) {
        var imageOf = function() { return dom.child(node, 'img'); };
        var type = pieces.typeOf(container);

        // The other copy of a navbar's brand follows every change
        var synced = function() {
            if (type === 'navbar') { brand.syncFrom(container, node, relabelBrand(ge, container)); }
        };

        fields.push(urlField(container, node, 'href', 'href', ge.t('container.nav_href'),
            function() { return node.getAttribute('href') || ''; },
            function(value) { node.setAttribute('href', value); synced(); }));

        fields.push(urlField(container, node, 'src', 'image', ge.t('container.nav_brand_image'),
            function() { var img = imageOf(); return img ? img.getAttribute('src') || '' : ''; },
            function(value) { setImage(value); synced(); },
            function() { return imageOf() || node; }));

        var alt = textControl(function(value) {
            var img = imageOf();
            if (img) { img.setAttribute('alt', value); }
            synced();
        });
        fields.push({
            row: fieldRow('alt', ge.t('container.nav_brand_alt'), alt.control, alt.id),
            render: function() {
                var img = imageOf();

                alt.control.value = img ? img.getAttribute('alt') || '' : '';
                alt.control.disabled = !img;
            },
        });

        var height = textControl(function(value) {
            var img = imageOf();
            var valid = /^\d+$/.test(value.trim()) && parseInt(value, 10) >= 1;

            markInvalid(height.control, !valid);
            if (valid && img) { img.setAttribute('height', String(parseInt(value, 10))); }
            synced();
        });
        fields.push({
            row: fieldRow('image_height', ge.t('container.nav_brand_height'), height.control, height.id),
            render: function() {
                var img = imageOf();

                height.control.value = img ? img.getAttribute('height') || '30' : '30';
                height.control.disabled = !img;
                markInvalid(height.control, false);
            },
        });

        if (type === 'navbar') { navbarBrandFields(container, node, fields); } else { sidenavBrandFields(node, fields); }

        function setImage(url) {
            var img = imageOf();

            if (url === '') {
                if (img) { img.remove(); }
                if (!node.textContent.trim().replace(/\s+/g, '')) {
                    node.appendChild(document.createTextNode(ge.t(pieces.defaultLabelKey(node, 'nav-brand', container))));
                    editInPlace(ge, node, function() { return ge.t(pieces.defaultLabelKey(node, 'nav-brand', container)); });
                }
                return;
            }

            if (img) {
                img.setAttribute('src', url);
                return;
            }

            var first = dom.children(node).filter(function(each) { return !dom.hasClass(each, 'ge-tools-drawer'); })[0] || null;

            node.insertBefore(dom.element('img', { src: url, alt: '', height: '30' }), first || node.firstChild);
        }
    }

    /** Where a navbar's brand stands from its breakpoint up, and what it does while the navbar is folded. */
    function navbarBrandFields(container, node, fields) {
        var change = function(changes) {
            if (!brand.relayout(ge, container, changes)) { return; }

            markContainer(ge, container, loaded);
            kept.render();
        };

        var align = selectControl([
            { value: 'after', label: ge.t('container.nav_align_after') },
            { value: 'end', label: ge.t('container.nav_align_end') },
            { value: 'center', label: ge.t('container.nav_align_center') },
            { value: 'bar', label: ge.t('container.nav_align_bar_center') },
        ], function(value) { change({ align: value }); });

        fields.push({
            row: fieldRow('align', ge.t('container.nav_align'), align.control, align.id),
            render: function() {
                var state = brand.read(container);
                var fixed = state.bp === false && brand.applies(state) && state.mode !== 'collapsed';

                align.control.value = state.recognized && state.source ? state.align : 'after';
                align.control.disabled = !state.recognized || !state.source || fixed;
                align.control.querySelector('option[value="bar"]').disabled = state.mode === 'collapsed';
            },
        });

        var mobile = selectControl([
            { value: 'left', label: ge.t('container.nav_brand_mobile_left') },
            { value: 'center', label: ge.t('container.nav_brand_mobile_center') },
            { value: 'right', label: ge.t('container.nav_brand_mobile_right') },
            { value: 'collapsed', label: ge.t('container.nav_brand_mobile_collapsed') },
        ], function(value) { change({ mode: value }); });

        fields.push({
            row: fieldRow('brand_mobile', ge.t('container.nav_brand_mobile'), mobile.control, mobile.id),
            render: function() {
                var state = brand.read(container);

                mobile.control.value = state.mode || 'left';
                mobile.control.disabled = !state.recognized || !state.source || state.mode === null;
            },
        });
    }

    /** A sidenav's brand, at the left or in the middle of its panel. */
    function sidenavBrandFields(node, fields) {
        var align = selectControl([
            { value: 'start', label: ge.t('container.sidenav_brand_align_start') },
            { value: 'center', label: ge.t('container.sidenav_brand_align_center') },
        ], function(value) {
            dom.toggleClass(node, 'justify-content-center', value === 'center');
            dom.dropEmptyClass(node);
        });

        fields.push({
            row: fieldRow('brand_align', ge.t('container.nav_align'), align.control, align.id),
            render: function() { align.control.value = dom.hasClass(node, 'justify-content-center') ? 'center' : 'start'; },
        });
    }

    /** The fields of a piece, or an empty list for a piece with none. */
    function fieldsOf(container, node, kind) {
        var type = pieces.typeOf(container);
        var fields = [];

        if (kind === 'nav-link') { linkFields(container, node, pieces.anchorOf(node), fields); }
        if (kind === 'nav-dropdown') { dropdownFields(container, node, fields); }

        if (kind === 'nav-menu-item' && pieces.itemType(node) === 'link') {
            linkFields(container, node, pieces.anchorOf(node), fields);
        }

        if (kind === 'nav-list') {
            if (type === 'navbar') {
                alignmentField(node, fields);
                scrollFields(node, fields);
            } else {
                bottomField(node, fields);
            }
        }

        if (kind === 'nav-text' || kind === 'nav-zone') {
            if (type === 'navbar') { alignmentField(node, fields); } else { bottomField(node, fields); }
        }

        if (kind === 'nav-brand') { brandFields(container, node, fields); }

        return fields;
    }

    return {
        context: context,

        /** The section of a piece's settings panel, or null for a piece with nothing to set. */
        pieceSection: function(node, kind) {
            if (pieces.KINDS.indexOf(kind) === -1) { return null; }

            var container = pieces.ownerOf(node, loaded);
            if (!container) { return null; }

            var fields = fieldsOf(container, node, kind);
            if (!fields.length) { return null; }

            var body = dom.element('div', { 'class': 'ge-nav-options' });

            fields.forEach(function(each) { body.appendChild(each.row); });

            var render = function() { fields.forEach(function(each) { each.render(); }); };

            render();
            kept.add({ node: node, element: body, render: render });

            return { labelKey: SECTION_KEYS[kind].labelKey, body: body };
        },

        /** Every section open, filled again from the markup. */
        refresh: function() { kept.render(); },

        onRefresh: function(scope) { kept.render(scope); },

        onDeinit: function() { kept.clear(); },

        onDestroy: function() { context.destroyed = true; },
    };
}
