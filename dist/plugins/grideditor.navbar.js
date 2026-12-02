(() => {
  // src/js/register.js
  var GridEditor = window.GridEditor;
  if (!GridEditor || typeof GridEditor.get !== "function") {
    throw new Error("grid-editor: load grideditor.js (or grideditor.bundle.min.js) before its plugins, its locales and grideditor.jquery.js");
  }

  // src/js/dom.js
  function all(root, selector) {
    return root ? Array.prototype.slice.call(root.querySelectorAll(selector)) : [];
  }
  function one(root, selector) {
    return root ? root.querySelector(selector) : null;
  }
  function selfAndAll(root, selector) {
    if (!root) {
      return [];
    }
    var found = all(root, selector);
    if (root.nodeType === 1 && root.matches(selector)) {
      found.unshift(root);
    }
    return found;
  }
  function children(node, selector) {
    if (!node) {
      return [];
    }
    return Array.prototype.filter.call(node.children, function(each) {
      return !selector || each.matches(selector);
    });
  }
  function child(node, selector) {
    return children(node, selector)[0] || null;
  }
  function closest(node, selector, stopAt) {
    var found = node && node.nodeType === 1 ? node.closest(selector) : null;
    if (found && stopAt && found !== stopAt && !stopAt.contains(found)) {
      return null;
    }
    return found;
  }
  function is(node, selector) {
    return !!node && node.nodeType === 1 && node.matches(selector);
  }
  function element(tag, attributes, text2) {
    var node = document.createElement(tag);
    Object.keys(attributes || {}).forEach(function(name) {
      var value = attributes[name];
      if (value !== null && value !== void 0 && value !== false) {
        node.setAttribute(name, value);
      }
    });
    if (text2 !== void 0 && text2 !== null) {
      node.textContent = text2;
    }
    return node;
  }
  function addClass(node, names) {
    split(names).forEach(function(name) {
      node.classList.add(name);
    });
    return node;
  }
  function removeClass(node, names) {
    split(names).forEach(function(name) {
      node.classList.remove(name);
    });
    return node;
  }
  function toggleClass(node, names, state) {
    split(names).forEach(function(name) {
      if (state === void 0) {
        node.classList.toggle(name);
      } else {
        node.classList.toggle(name, !!state);
      }
    });
    return node;
  }
  function hasClass(node, name) {
    return !!node && node.nodeType === 1 && node.classList.contains(name);
  }
  function split(names) {
    return String(names || "").split(/\s+/).filter(Boolean);
  }
  function dropEmptyClass(node) {
    if (!node.getAttribute("class")) {
      node.removeAttribute("class");
    }
    return node;
  }
  function dropEmptyStyle(node) {
    if (!node.getAttribute("style")) {
      node.removeAttribute("style");
    }
    return node;
  }
  function attr(node, attributes) {
    Object.keys(attributes).forEach(function(name) {
      var value = attributes[name];
      if (value === null || value === void 0) {
        node.removeAttribute(name);
      } else {
        node.setAttribute(name, value);
      }
    });
    return node;
  }
  function hide(node) {
    node.style.display = "none";
    return node;
  }
  function visible(node) {
    return !!(node.offsetWidth || node.offsetHeight || node.getClientRects().length);
  }
  function unwrap(node) {
    var parent = node.parentNode;
    while (node.firstChild) {
      parent.insertBefore(node.firstChild, node);
    }
    node.remove();
  }
  function delegate(root, types, selector, handler, options) {
    var listener = function(event) {
      var match = closest(event.target, selector, root);
      if (match && root.contains(match)) {
        return handler.call(match, event);
      }
      return void 0;
    };
    split(types).forEach(function(type) {
      root.addEventListener(type, listener, options);
    });
    return listener;
  }
  var DEFAULT_DURATION = 400;
  function animateAway(node, frames, duration, done) {
    duration = duration === void 0 ? DEFAULT_DURATION : duration;
    addClass(node, "ge-leaving");
    var finish = function() {
      removeClass(node, "ge-leaving");
      dropEmptyClass(node);
      hide(node);
      if (done) {
        done();
      }
    };
    if (!visible(node) || !node.animate || duration <= 0) {
      window.setTimeout(finish, 0);
      return;
    }
    var animation = node.animate(frames(getComputedStyle(node)), {
      duration,
      easing: "ease-in-out"
    });
    var called = false;
    var once = function() {
      if (called) {
        return;
      }
      called = true;
      finish();
    };
    animation.onfinish = once;
    animation.oncancel = once;
  }
  function fadeOut(node, duration, done) {
    animateAway(node, function(style) {
      return [{ opacity: style.opacity }, { opacity: 0 }];
    }, duration, done);
  }

  // src/js/nav/locale.js
  var EN = {
    "container.navbar_brand": "Brand",
    "container.sidenav_brand": "Brand",
    "container.nav_link": "Link",
    "container.nav_dropdown": "Dropdown",
    "container.nav_submenu": "Submenu",
    "container.nav_menu_link": "Action",
    "container.nav_menu_header": "Header",
    "container.nav_text": "Text",
    "container.navbar_toggle": "Toggle navigation",
    "container.navbar_offcanvas_title": "Menu",
    "container.sidenav_trigger": "Menu",
    "tool.add_nav_piece": "Add\u2026",
    "tool.add_nav_link": "Add link or dropdown",
    "tool.add_nav_menu_item": "Add item",
    "tool.fold_nav_menu": "Fold this menu while editing",
    "confirm.delete_nav_piece": "Delete this and everything in it?",
    "container.navbar_section": "Navbar",
    "container.sidenav_section": "Sidebar",
    "container.nav_brand_show": "Brand",
    "container.nav_brand_image": "Image",
    "container.nav_brand_alt": "Alt text",
    "container.nav_brand_height": "Height (px)",
    "container.nav_brand_mobile": "Brand on mobile",
    "container.nav_brand_mobile_left": "Left",
    "container.nav_brand_mobile_center": "Centered",
    "container.nav_brand_mobile_right": "Right",
    "container.nav_brand_mobile_collapsed": "Folded",
    "container.sidenav_brand_align_start": "Left",
    "container.sidenav_brand_align_center": "Center",
    "container.navbar_expand": "Expand",
    "container.navbar_expand_never": "Never",
    "container.navbar_expand_always": "Always",
    "container.navbar_expand_from": "From {breakpoint}",
    "container.navbar_collapse": "Collapse",
    "container.navbar_collapse_collapse": "Collapse",
    "container.navbar_collapse_offcanvas": "Offcanvas",
    "container.navbar_collapse_none": "Not collapsed",
    "container.navbar_offcanvas_placement": "Side",
    "container.nav_start": "Start",
    "container.nav_end": "End",
    "container.nav_bg": "Background",
    "container.nav_bg_none": "None",
    "container.nav_bg_body_tertiary": "Light grey",
    "container.nav_bg_body": "Page",
    "container.nav_bg_primary": "Primary",
    "container.nav_bg_secondary": "Secondary",
    "container.nav_bg_success": "Success",
    "container.nav_bg_danger": "Danger",
    "container.nav_bg_warning": "Warning",
    "container.nav_bg_info": "Info",
    "container.nav_bg_light": "Light",
    "container.nav_bg_dark": "Dark",
    "container.nav_theme": "Theme",
    "container.nav_theme_auto": "Auto",
    "container.nav_theme_light": "Light",
    "container.nav_theme_dark": "Dark",
    "container.navbar_position": "Position",
    "container.navbar_position_none": "In the flow",
    "container.navbar_position_fixed_top": "Fixed top",
    "container.navbar_position_fixed_bottom": "Fixed bottom",
    "container.navbar_position_sticky_top": "Sticky top",
    "container.navbar_position_sticky_bottom": "Sticky bottom",
    "container.navbar_width": "Inner width",
    "container.navbar_width_fluid": "Full",
    "container.navbar_width_fixed": "Fixed",
    "container.navbar_width_from": "Full up to {breakpoint}",
    "container.sidenav_width": "Width",
    "container.sidenav_style": "Link style",
    "container.sidenav_style_pills": "Pills",
    "container.sidenav_style_plain": "Plain",
    "container.sidenav_full_height": "Full height",
    "container.sidenav_responsive": "Responsive",
    "container.sidenav_responsive_never": "Always visible",
    "container.sidenav_responsive_from": "Offcanvas below {breakpoint}",
    "container.sidenav_offcanvas_title": "Menu",
    "container.nav_close": "Close",
    "container.nav_list_section": "List",
    "container.nav_link_section": "Link",
    "container.nav_dropdown_section": "Dropdown",
    "container.nav_menu_item_section": "Item",
    "container.nav_text_section": "Text",
    "container.nav_zone_section": "Free zone",
    "container.nav_brand_section": "Brand",
    "container.nav_align": "Alignment",
    "container.nav_align_after": "After the previous",
    "container.nav_align_end": "At the end",
    "container.nav_align_center": "Centered",
    "container.nav_align_bar_center": "Bar center",
    "container.nav_scroll": "Scroll",
    "container.nav_scroll_height": "Height",
    "container.nav_bottom": "At the bottom",
    "container.nav_href": "URL",
    "container.nav_active": "Active",
    "container.nav_disabled": "Disabled",
    "container.nav_new_tab": "New tab",
    "container.nav_menu_end": "Menu on the right",
    "container.nav_submenu_type": "Type",
    "container.nav_submenu_type_collapse": "Collapsible",
    "container.nav_submenu_type_dropdown": "Dropdown",
    "container.nav_submenu_open": "Open on load",
    "container.nav_menu_divider": "Divider",
    "container.nav_zone": "Free zone",
    "tool.add_nav_list": "Add list",
    "tool.add_nav_text": "Add text",
    "tool.add_nav_zone": "Add free zone",
    "tool.unfold_nav_menu": "Unfold this menu",
    "container.nav_browse": "Browse\u2026",
    "tool.delete_nav_piece": "Delete"
  };
  var BACKGROUND_CHOICES = [
    { value: "body-tertiary", labelKey: "container.nav_bg_body_tertiary" },
    { value: "body", labelKey: "container.nav_bg_body" },
    { value: "primary", labelKey: "container.nav_bg_primary" },
    { value: "secondary", labelKey: "container.nav_bg_secondary" },
    { value: "success", labelKey: "container.nav_bg_success" },
    { value: "danger", labelKey: "container.nav_bg_danger" },
    { value: "warning", labelKey: "container.nav_bg_warning" },
    { value: "info", labelKey: "container.nav_bg_info" },
    { value: "light", labelKey: "container.nav_bg_light" },
    { value: "dark", labelKey: "container.nav_bg_dark" }
  ];
  var POSITION_CHOICES = [
    { value: "fixed-top", labelKey: "container.navbar_position_fixed_top" },
    { value: "fixed-bottom", labelKey: "container.navbar_position_fixed_bottom" },
    { value: "sticky-top", labelKey: "container.navbar_position_sticky_top" },
    { value: "sticky-bottom", labelKey: "container.navbar_position_sticky_bottom" }
  ];

  // src/js/nav/pieces.js
  var NAV_TYPES = ["navbar", "sidenav"];
  var TYPES = NAV_TYPES.concat(["dropdown"]);
  var DROPDOWN_WRAPS = ".dropdown, .dropup, .dropend, .dropstart, .btn-group";
  var WRAPS = ".container, .container-fluid, .container-sm, .container-md, .container-lg, .container-xl, .container-xxl";
  var KINDS = ["nav-list", "nav-link", "nav-dropdown", "nav-menu-item", "nav-text", "nav-zone", "nav-brand"];
  function typeOf(container) {
    return container ? container.getAttribute("data-ge-container") : null;
  }
  function isZone(node) {
    return is(node, '[data-ge-nav="zone"]');
  }
  function isSubmenu(node) {
    return is(node, 'li[data-ge-nav="submenu"]');
  }
  function navOf(container) {
    return child(container, "nav");
  }
  function wrapOf(container) {
    var nav = navOf(container);
    return nav ? child(nav, WRAPS) || nav : null;
  }
  function areaOf(container) {
    var wrap = wrapOf(container);
    if (!wrap) {
      return null;
    }
    var collapse = child(wrap, ".navbar-collapse");
    if (collapse) {
      return collapse;
    }
    var offcanvas = child(wrap, ".offcanvas");
    var body = offcanvas ? child(offcanvas, ".offcanvas-body") : null;
    return body || wrap;
  }
  function offcanvasOf(container) {
    var wrap = wrapOf(container);
    return wrap ? child(wrap, ".offcanvas") : null;
  }
  function panelOf(container) {
    return children(container).filter(function(node) {
      return !hasClass(node, "ge-tools-drawer") && node.tagName !== "BUTTON";
    })[0] || null;
  }
  function triggerOf(container) {
    return child(container, "button");
  }
  function dropdownOf(container) {
    return children(container).filter(function(node) {
      return is(node, DROPDOWN_WRAPS);
    })[0] || null;
  }
  function isContentMenu(node) {
    return is(node, "div.dropdown-menu");
  }
  function dropdownMenuOf(container) {
    return all(container, ".dropdown-menu").filter(function(node) {
      return isOwn(container, node);
    })[0] || null;
  }
  function holderOf(container) {
    var type = typeOf(container);
    if (type === "dropdown") {
      return dropdownOf(container);
    }
    return type === "sidenav" ? panelOf(container) : areaOf(container);
  }
  function ownerOf(node, loaded) {
    var holder = node && node.parentElement ? node.parentElement.closest('[data-ge-container], [data-ge-nav="zone"]') : null;
    if (!holder || isZone(holder)) {
      return null;
    }
    return loaded(typeOf(holder)) ? holder : null;
  }
  function isMenu(node) {
    return is(node, ".dropdown-menu");
  }
  function menuOf(dropdown2) {
    if (isSubmenu(dropdown2)) {
      return one(dropdown2, ":scope > .collapse > ul");
    }
    return child(dropdown2, ".dropdown-menu");
  }
  function itemType(item) {
    if (child(item, "hr")) {
      return "divider";
    }
    if (child(item, "h6")) {
      return "header";
    }
    if (child(item, "a")) {
      return "link";
    }
    return "text";
  }
  function anchorOf(piece) {
    return child(piece, "a");
  }
  function kindOf(node, loaded) {
    var container = ownerOf(node, loaded);
    if (!container) {
      return null;
    }
    var type = typeOf(container);
    var parent = node.parentElement;
    var holder = holderOf(container);
    if (type === "dropdown") {
      return is(node, "li") && is(parent, "ul.dropdown-menu") ? "nav-menu-item" : null;
    }
    if (parent === holder || type === "navbar" && parent === wrapOf(container) && is(node, ".navbar-brand")) {
      if (isZone(node)) {
        return "nav-zone";
      }
      if (type === "navbar") {
        if (is(node, ".navbar-brand")) {
          return "nav-brand";
        }
        if (is(node, "ul.navbar-nav")) {
          return "nav-list";
        }
        if (is(node, ".navbar-text")) {
          return "nav-text";
        }
        return null;
      }
      if (is(node, 'a[data-ge-nav="brand"]')) {
        return "nav-brand";
      }
      if (is(node, "ul.nav")) {
        return "nav-list";
      }
      if (is(node, '[data-ge-nav="text"]')) {
        return "nav-text";
      }
      return null;
    }
    if (!is(node, "li") || !parent) {
      return null;
    }
    if (is(parent, "ul") && parent.parentElement && kindOf(parent, loaded) === "nav-list") {
      if (is(node, ".nav-item.dropdown") || type === "sidenav" && isSubmenu(node)) {
        return "nav-dropdown";
      }
      if (is(node, ".nav-item") && child(node, "a.nav-link")) {
        return "nav-link";
      }
      return null;
    }
    if (isMenu(parent) && is(parent.parentElement, "li.nav-item.dropdown") && kindOf(parent.parentElement, loaded) === "nav-dropdown") {
      return "nav-menu-item";
    }
    if (type === "sidenav" && is(parent, "ul") && is(parent.parentElement, ".collapse") && isSubmenu(parent.parentElement.parentElement) && kindOf(parent.parentElement.parentElement, loaded) === "nav-dropdown") {
      return "nav-menu-item";
    }
    return null;
  }
  function piecesOf(container, loaded) {
    var found = [];
    all(container, "*").forEach(function(node) {
      if (ownerOf(node, loaded) !== container) {
        return;
      }
      var kind = kindOf(node, loaded);
      if (kind) {
        found.push({ node, kind });
      }
    });
    return found;
  }
  function isOwn(container, node) {
    var scope = node.parentElement ? node.parentElement.closest('[data-ge-container], [data-ge-nav="zone"]') : null;
    if (scope !== container) {
      return false;
    }
    if (typeOf(container) === "dropdown") {
      var content = node.parentElement.closest("div.dropdown-menu");
      return !content || !container.contains(content);
    }
    return true;
  }
  function togglesOf(container) {
    return all(container, "[data-bs-toggle], [data-ge-bs-toggle], [data-bs-dismiss], [data-ge-bs-dismiss]").filter(function(node) {
      return isOwn(container, node);
    });
  }
  function defaultLabelKey(node, kind, container) {
    var type = typeOf(container);
    if (kind === "nav-link") {
      return "container.nav_link";
    }
    if (kind === "nav-dropdown") {
      return isSubmenu(node) ? "container.nav_submenu" : "container.nav_dropdown";
    }
    if (kind === "nav-text") {
      return "container.nav_text";
    }
    if (kind === "nav-brand") {
      return type === "sidenav" ? "container.sidenav_brand" : "container.navbar_brand";
    }
    var itemKind = itemType(node);
    if (itemKind === "header") {
      return "container.nav_menu_header";
    }
    if (itemKind === "text") {
      return "container.nav_text";
    }
    return "container.nav_menu_link";
  }

  // src/js/nav/markup.js
  var MENU_CLASSES = {
    link: "dropdown-item",
    divider: "dropdown-divider",
    header: "dropdown-header",
    text: "dropdown-item-text"
  };
  var SUBMENU_CLASSES = {
    link: "nav-link",
    divider: "my-1",
    header: "small text-body-secondary px-3 pt-2 mb-1",
    text: "d-block small px-3 py-1"
  };
  var ITEM_TAGS = { link: "a", divider: "hr", header: "h6", text: "span" };
  function menuItem(ge, type, context) {
    var classes = context === "submenu" ? SUBMENU_CLASSES : MENU_CLASSES;
    var item = element("li", type === "link" && context === "submenu" ? { "class": "nav-item" } : {});
    var inner = element(ITEM_TAGS[type], { "class": classes[type] });
    if (type === "link") {
      inner.setAttribute("href", "#");
      inner.textContent = ge.t("container.nav_menu_link");
    } else if (type === "header") {
      inner.textContent = ge.t("container.nav_menu_header");
    } else if (type === "text") {
      inner.textContent = ge.t("container.nav_text");
    }
    item.appendChild(inner);
    return item;
  }
  function link(ge) {
    var item = element("li", { "class": "nav-item" });
    item.appendChild(element("a", { "class": "nav-link", href: "#" }, ge.t("container.nav_link")));
    return item;
  }
  function dropdown(ge) {
    var item = element("li", { "class": "nav-item dropdown" });
    item.appendChild(element("a", {
      "class": "nav-link dropdown-toggle",
      href: "#",
      role: "button",
      "data-bs-toggle": "dropdown",
      "aria-expanded": "false"
    }, ge.t("container.nav_dropdown")));
    var menu = item.appendChild(element("ul", { "class": "dropdown-menu" }));
    menu.appendChild(menuItem(ge, "link", "menu"));
    menu.appendChild(menuItem(ge, "link", "menu"));
    return item;
  }
  function submenu(ge) {
    var id = ge.containerId("nav");
    var item = element("li", { "class": "nav-item", "data-ge-nav": "submenu" });
    item.appendChild(element("a", {
      "class": "nav-link dropdown-toggle",
      href: "#" + id,
      "data-bs-toggle": "collapse",
      role: "button",
      "aria-expanded": "false",
      "aria-controls": id
    }, ge.t("container.nav_submenu")));
    var menu = item.appendChild(element("div", { "class": "collapse", id })).appendChild(element("ul", { "class": "nav flex-column ms-3" }));
    menu.appendChild(menuItem(ge, "link", "submenu"));
    menu.appendChild(menuItem(ge, "link", "submenu"));
    return item;
  }
  function listClass(type, pills) {
    return type === "sidenav" ? "nav" + (pills ? " nav-pills" : "") + " flex-column" : "navbar-nav";
  }
  function list(ge, type, pills, count) {
    var ul = element("ul", { "class": listClass(type, pills) });
    for (var i = 0; i < count; i++) {
      ul.appendChild(link(ge));
    }
    return ul;
  }
  function text(ge, type) {
    var label = ge.t("container.nav_text");
    return type === "sidenav" ? element("div", { "class": "px-3 py-2", "data-ge-nav": "text" }, label) : element("span", { "class": "navbar-text" }, label);
  }
  function zone(ge) {
    var node = element("div", { "class": "d-block", "data-ge-nav": "zone" });
    node.appendChild(ge.defaultRegion());
    return node;
  }

  // src/js/nav/brand.js
  var MODES = ["left", "center", "right", "collapsed"];
  var ALIGN_CLASSES = { after: "", end: "ms-auto", center: "mx-auto", bar: "position-absolute start-50 translate-middle-x" };
  var ALIGN_NAMES = ["ms-auto", "mx-auto", "position-absolute", "start-50", "translate-middle-x"];
  var SHOWN = /^d-(none|(sm|md|lg|xl|xxl)-(none|block))$/;
  function defaultMode(ge) {
    var setting = (ge.settings.navbar || {}).brand_mobile;
    return MODES.indexOf(setting) !== -1 ? setting : "left";
  }
  function expandOf(container) {
    var nav = navOf(container);
    var expand = false;
    if (!nav) {
      return false;
    }
    Array.prototype.forEach.call(nav.classList, function(name) {
      if (name === "navbar-expand") {
        expand = true;
      }
      if (/^navbar-expand-(sm|md|lg|xl|xxl)$/.test(name)) {
        expand = name.slice(14);
      }
    });
    return expand;
  }
  function isSpacer(node) {
    return is(node, "span.navbar-toggler.invisible");
  }
  function spacerOf(wrap) {
    return children(wrap, ".navbar-toggler").filter(isSpacer)[0] || null;
  }
  function makeSpacer() {
    var spacer = element("span", { "class": "navbar-toggler invisible", "aria-hidden": "true" });
    spacer.appendChild(element("span", { "class": "navbar-toggler-icon" }));
    return spacer;
  }
  function togglerOf(container) {
    var wrap = wrapOf(container);
    return wrap ? children(wrap, ".navbar-toggler").filter(function(node) {
      return !isSpacer(node);
    })[0] || null : null;
  }
  function all2(container) {
    var wrap = wrapOf(container);
    var area = areaOf(container);
    if (!wrap) {
      return [];
    }
    var found = children(wrap, ".navbar-brand");
    return area && area !== wrap ? found.concat(children(area, ".navbar-brand")) : found;
  }
  function alignOf(node) {
    if (hasClass(node, "position-absolute") && hasClass(node, "start-50")) {
      return "bar";
    }
    if (hasClass(node, "mx-auto")) {
      return "center";
    }
    return hasClass(node, "ms-auto") ? "end" : "after";
  }
  function setAlign(node, align) {
    removeClass(node, ALIGN_NAMES.join(" "));
    if (ALIGN_CLASSES[align]) {
      addClass(node, ALIGN_CLASSES[align]);
    }
    dropEmptyClass(node);
  }
  function stripShown(node) {
    Array.prototype.filter.call(node.classList, function(name) {
      return SHOWN.test(name);
    }).forEach(function(name) {
      node.classList.remove(name);
    });
    dropEmptyClass(node);
  }
  function before(node, other) {
    return !!(node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
  }
  function firstOf(area) {
    return children(area).filter(function(node) {
      return !hasClass(node, "ge-tools-drawer");
    })[0] || null;
  }
  function read(container) {
    var wrap = wrapOf(container);
    var area = areaOf(container);
    var brands = all2(container);
    var state = {
      brands,
      source: null,
      mirror: null,
      recognized: true,
      mode: null,
      align: "after",
      bp: expandOf(container),
      toggler: togglerOf(container),
      wrap,
      area
    };
    if (!brands.length) {
      return state;
    }
    if (brands.length === 1) {
      state.source = brands[0];
    } else {
      var bp = state.bp;
      var outside = brands.filter(function(node) {
        return node.parentElement === wrap;
      });
      var inside = brands.filter(function(node) {
        return node.parentElement === area;
      });
      if (brands.length === 2 && typeof bp === "string" && area !== wrap && outside.length === 1 && inside.length === 1 && hasClass(outside[0], "d-" + bp + "-none") && hasClass(inside[0], "d-none") && hasClass(inside[0], "d-" + bp + "-block")) {
        state.source = inside[0];
        state.mirror = outside[0];
      } else {
        state.recognized = false;
        return state;
      }
    }
    state.align = alignOf(state.source);
    state.mode = modeOf(state);
    return state;
  }
  function applies(state) {
    return !!state.toggler && state.bp !== true && !!state.area && state.area !== state.wrap;
  }
  function modeOf(state) {
    if (!applies(state)) {
      return null;
    }
    var outside = state.mirror || (state.source.parentElement === state.wrap ? state.source : null);
    if (spacerOf(state.wrap)) {
      return "center";
    }
    if (outside) {
      return before(outside, state.toggler) ? "left" : "right";
    }
    return "collapsed";
  }
  function copyContent(from, to, relabel) {
    ["href", "target", "rel", "title"].forEach(function(name) {
      if (from.hasAttribute(name)) {
        to.setAttribute(name, from.getAttribute(name));
      } else {
        to.removeAttribute(name);
      }
    });
    var managed = function(name) {
      return /^ge-/.test(name) || SHOWN.test(name) || ALIGN_NAMES.indexOf(name) !== -1;
    };
    var kept = Array.prototype.filter.call(to.classList, managed);
    var given = Array.prototype.filter.call(from.classList, function(name) {
      return !managed(name);
    });
    to.className = given.concat(kept).join(" ");
    children(to).concat(Array.prototype.filter.call(to.childNodes, function(node) {
      return node.nodeType !== 1;
    })).filter(function(node) {
      return !(node.nodeType === 1 && hasClass(node, "ge-tools-drawer"));
    }).forEach(function(node) {
      node.remove();
    });
    Array.prototype.forEach.call(from.childNodes, function(node) {
      if (node.nodeType === 1 && hasClass(node, "ge-tools-drawer")) {
        return;
      }
      if (node.nodeType === 1 && hasClass(node, "ge-pane-label")) {
        to.appendChild(document.createTextNode(node.textContent));
        return;
      }
      var copy = node.cloneNode(true);
      if (copy.nodeType === 1) {
        all(copy, ".ge-pane-label").forEach(function(label) {
          unwrap(label);
        });
      }
      to.appendChild(copy);
    });
    if (relabel) {
      relabel(to);
    }
  }
  function otherOf(container, node) {
    var state = read(container);
    if (!state.mirror) {
      return null;
    }
    if (node === state.source) {
      return state.mirror;
    }
    return node === state.mirror ? state.source : null;
  }
  function syncFrom(container, node, relabel) {
    var other = otherOf(container, node);
    if (other) {
      copyContent(node, other, relabel);
    }
  }
  function syncPair(container) {
    var state = read(container);
    if (state.mirror) {
      copyContent(state.source, state.mirror);
    }
  }
  function makeMirror(source, bp) {
    var mirror = element("a", {});
    copyContent(source, mirror);
    addClass(mirror, "navbar-brand d-" + bp + "-none");
    return mirror;
  }
  function lift(container, mode) {
    var state = read(container);
    if (!state.recognized) {
      return null;
    }
    var kept = { mode: mode !== void 0 ? mode : state.mode, align: state.align };
    if (!state.source) {
      return kept;
    }
    var spacer = state.wrap ? spacerOf(state.wrap) : null;
    if (spacer) {
      spacer.remove();
    }
    if (state.mirror) {
      state.mirror.remove();
    }
    stripShown(state.source);
    if (state.area && state.source.parentElement !== state.area) {
      state.area.insertBefore(state.source, firstOf(state.area));
    }
    return kept;
  }
  function settle(ge, container, kept) {
    if (!kept) {
      return;
    }
    var state = read(container);
    var source = state.source;
    if (!source || !state.recognized) {
      return;
    }
    var align = kept.align || "after";
    var mode = kept.mode || defaultMode(ge);
    if (!applies(state)) {
      setAlign(source, align);
      return;
    }
    if (mode === "collapsed") {
      setAlign(source, align === "bar" ? "center" : align);
      return;
    }
    var place = function(node) {
      if (mode === "right") {
        state.wrap.insertBefore(node, state.toggler.nextSibling);
        return;
      }
      state.wrap.insertBefore(node, state.toggler);
      if (mode === "center") {
        state.wrap.insertBefore(makeSpacer(), node);
      }
    };
    if (state.bp === false) {
      setAlign(source, "after");
      place(source);
      return;
    }
    if (firstOf(state.area) === source && align === "after") {
      setAlign(source, "after");
      place(source);
      return;
    }
    setAlign(source, align);
    addClass(source, "d-none d-" + state.bp + "-block");
    place(makeMirror(source, state.bp));
  }
  function relayout(ge, container, changes) {
    var state = read(container);
    if (!state.recognized || !state.source) {
      return false;
    }
    var kept = lift(container, changes.mode !== void 0 ? changes.mode : void 0);
    if (changes.align !== void 0) {
      kept.align = changes.align;
    }
    if (kept.mode === "collapsed" && kept.align === "bar") {
      kept.align = "center";
    }
    settle(ge, container, kept);
    return true;
  }
  function add(ge, container, text2, mode) {
    var area = areaOf(container);
    if (!area || all2(container).length) {
      return;
    }
    var made = element("a", { "class": "navbar-brand", href: "#" }, text2);
    area.insertBefore(made, firstOf(area));
    settle(ge, container, { mode: mode || null, align: "after" });
  }
  function removeAll(container) {
    var wrap = wrapOf(container);
    var spacer = wrap ? spacerOf(wrap) : null;
    all2(container).forEach(function(node) {
      node.remove();
    });
    if (spacer) {
      spacer.remove();
    }
  }
  function roleOf(container, node) {
    if (typeOf(container) !== "navbar") {
      return "still";
    }
    var state = read(container);
    if (!state.recognized) {
      return node.parentElement === state.area ? "piece" : "still";
    }
    if (node === state.mirror) {
      return "mirror";
    }
    if (state.bp === false && applies(state) && state.mode !== "collapsed") {
      return "fixed";
    }
    return "piece";
  }
  function isPairedSource(container, node) {
    if (typeOf(container) !== "navbar") {
      return false;
    }
    var state = read(container);
    return !!state.mirror && node === state.source;
  }
  var remembered = /* @__PURE__ */ new WeakMap();
  function remember(container) {
    var state = read(container);
    remembered.set(container, state.recognized ? state.mode : null);
  }
  function rememberedMode(container) {
    return remembered.has(container) ? remembered.get(container) : null;
  }

  // src/js/nav/convert.js
  function setItemContext(item, context) {
    var type = itemType(item);
    var inner = child(item, ITEM_TAGS[type]);
    var from = context === "submenu" ? MENU_CLASSES : SUBMENU_CLASSES;
    var to = context === "submenu" ? SUBMENU_CLASSES : MENU_CLASSES;
    if (!inner) {
      return;
    }
    var own = String(from[type]).split(" ");
    var target = String(to[type]).split(" ");
    var rest = Array.prototype.filter.call(inner.classList, function(name) {
      return own.indexOf(name) === -1 && target.indexOf(name) === -1;
    });
    inner.className = [to[type]].concat(rest).join(" ");
    if (type === "link") {
      toggleClass(item, "nav-item", context === "submenu");
    }
    dropEmptyClass(item);
  }
  function apartAgain(ge, node) {
    if (!ge.previewing()) {
      ge.suspendToggles(node);
    }
  }
  function setToggle(a, attributes) {
    ["data-bs-toggle", "data-ge-bs-toggle", "aria-controls", "aria-expanded", "role"].forEach(function(name) {
      a.removeAttribute(name);
    });
    attr(a, attributes);
  }
  function toDropdown(ge, item) {
    if (!isSubmenu(item)) {
      return;
    }
    var toggle = child(item, "a");
    var collapse = child(item, ".collapse");
    var menu = collapse ? child(collapse, "ul") : null;
    item.removeAttribute("data-ge-nav");
    addClass(item, "dropdown");
    setToggle(toggle, { href: "#", role: "button", "data-bs-toggle": "dropdown", "aria-expanded": "false" });
    if (menu) {
      removeClass(menu, "nav flex-column ms-3");
      addClass(menu, "dropdown-menu");
      children(menu, "li").forEach(function(each) {
        setItemContext(each, "menu");
      });
      item.insertBefore(menu, collapse);
      collapse.remove();
    }
    apartAgain(ge, item);
  }
  function toSubmenu(ge, item) {
    if (isSubmenu(item)) {
      return;
    }
    var id = ge.containerId("nav");
    var toggle = child(item, "a");
    var menu = child(item, ".dropdown-menu");
    item.setAttribute("data-ge-nav", "submenu");
    removeClass(item, "dropdown");
    setToggle(toggle, { href: "#" + id, "data-bs-toggle": "collapse", role: "button", "aria-expanded": "false", "aria-controls": id });
    if (menu) {
      var collapse = element("div", { "class": "collapse", id });
      removeClass(menu, "dropdown-menu dropdown-menu-end show");
      addClass(menu, "nav flex-column ms-3");
      menu.removeAttribute("data-bs-popper");
      children(menu, "li").forEach(function(each) {
        setItemContext(each, "submenu");
      });
      item.insertBefore(collapse, menu);
      collapse.appendChild(menu);
    }
    apartAgain(ge, item);
  }
  function pillsIn(container, except) {
    var lists = children(panelOf(container), "ul.nav").filter(function(each) {
      return each !== except;
    });
    return !lists.length || hasClass(lists[0], "nav-pills");
  }
  function convertList(list2, toType, pills) {
    removeClass(list2, "navbar-nav nav nav-pills flex-column");
    addClass(list2, listClass(toType, pills));
    if (toType === "sidenav") {
      removeClass(list2, "navbar-nav-scroll");
      list2.style.removeProperty("--bs-scroll-height");
      dropEmptyStyle(list2);
    }
  }
  function textOf(node) {
    var label = child(node, ".ge-pane-label");
    if (label) {
      return label.textContent;
    }
    return Array.prototype.filter.call(node.childNodes, function(each) {
      return each.nodeType === 3;
    }).map(function(each) {
      return each.textContent;
    }).join("");
  }
  function convertText(ge, node, toType) {
    var made = text(ge, toType);
    var own = Array.prototype.filter.call(node.classList, function(name) {
      return !/^ge-/.test(name) && ["navbar-text", "px-3", "py-2"].indexOf(name) === -1;
    });
    made.textContent = textOf(node);
    addClass(made, own.join(" "));
    node.parentNode.replaceChild(made, node);
    return made;
  }
  function dropped(ge, node, loaded) {
    var parent = node.parentElement;
    var container = ownerOf(node, loaded);
    if (!parent || !container) {
      return node;
    }
    var type = typeOf(container);
    if (parent === holderOf(container)) {
      if (is(node, "ul.navbar-nav, ul.nav")) {
        convertList(node, type, pillsIn(container, node));
      } else if (is(node, '.navbar-text, [data-ge-nav="text"]') && !is(node, type === "sidenav" ? '[data-ge-nav="text"]' : ".navbar-text")) {
        node = convertText(ge, node, type);
      }
      removeClass(node, type === "sidenav" ? "ms-auto mx-auto" : "mt-auto");
      dropEmptyClass(node);
      return node;
    }
    if (is(parent, "ul") && kindOf(parent, loaded) === "nav-list") {
      if (type === "navbar" && isSubmenu(node)) {
        toDropdown(ge, node);
      }
      return node;
    }
    if (is(parent, ".dropdown-menu")) {
      setItemContext(node, "menu");
    } else if (is(parent, "ul") && is(parent.parentElement, ".collapse")) {
      setItemContext(node, "submenu");
    }
    return node;
  }

  // src/js/nav/browse.js
  function browseButton(ge, context, browse, node, property, current, apply) {
    if (typeof browse !== "function") {
      return null;
    }
    var button = element("button", {
      type: "button",
      "class": "btn btn-outline-secondary ge-nav-browse",
      title: ge.t("container.nav_browse"),
      "aria-label": ge.t("container.nav_browse")
    });
    button.appendChild(element("i", { "class": "bi bi-folder2-open", "aria-hidden": "true" }));
    button.addEventListener("click", function() {
      var answered = false;
      var target = typeof node === "function" ? node() : node;
      function answer(url) {
        if (answered) {
          return;
        }
        answered = true;
        if (url === null || url === void 0) {
          return;
        }
        if (typeof url !== "string") {
          ge.warn("navbar and sidenav browse gave " + typeof url + ", not a text: ignored");
          return;
        }
        if (url.trim() === "" || context.destroyed || !ge.canvas.contains(target)) {
          return;
        }
        apply(url.trim());
      }
      var result = browse(answer, { node: target, property, value: current() });
      if (result && typeof result.then === "function") {
        result.then(answer);
      }
    });
    return button;
  }

  // src/js/nav/dropdown.js
  var STYLES = ["primary", "secondary", "success", "danger", "warning", "info", "light", "dark", "link"];
  var STYLE_CLASS = new RegExp("^btn-(outline-)?(" + STYLES.join("|") + ")$");
  function ownAll(container, selector) {
    return all(container, selector).filter(function(node) {
      return isOwn(container, node);
    });
  }
  function toggleOf(container) {
    return ownAll(container, ".dropdown-toggle")[0] || null;
  }
  function mainOf(container) {
    return ownAll(container, ".btn").filter(function(node) {
      return !hasClass(node, "dropdown-toggle");
    })[0] || null;
  }

  // src/js/nav/drawers.js
  var wired = /* @__PURE__ */ new WeakSet();
  var mirrored = /* @__PURE__ */ new WeakSet();
  var undraggable = /* @__PURE__ */ new WeakSet();
  var MARKS = /^ge-nav-/;
  function labelOf(node) {
    var existing = child(node, ".ge-pane-label");
    if (existing) {
      return existing;
    }
    var texts = Array.prototype.filter.call(node.childNodes, function(each) {
      return each.nodeType === 3;
    });
    var content = texts.map(function(each) {
      return each.textContent;
    }).join("").trim();
    if (!content) {
      return null;
    }
    texts.forEach(function(each) {
      each.remove();
    });
    return node.appendChild(element("span", { "class": "ge-pane-label" }, content));
  }
  function editInPlace(ge, node, fallback) {
    var label = labelOf(node);
    if (!label) {
      return null;
    }
    ge.makeLabelEditable(label);
    if (!wired.has(label)) {
      wired.add(label);
      label.addEventListener("blur", function() {
        if (label.textContent.trim() === "") {
          label.textContent = fallback();
        }
      });
    }
    return label;
  }
  function fallbackFor(ge, node, kind, container) {
    return function() {
      return ge.t(defaultLabelKey(node, kind, container));
    };
  }
  function labelTarget(node, kind) {
    if (kind === "nav-link" || kind === "nav-dropdown") {
      return child(node, "a");
    }
    if (kind === "nav-menu-item") {
      var type = itemType(node);
      return type === "divider" ? null : child(node, ITEM_TAGS[type]);
    }
    return kind === "nav-text" || kind === "nav-brand" ? node : null;
  }
  function brandDrawer(ge, node) {
    var drawer = element("div", { "class": "ge-tools-drawer ge-pane-drawer ge-nav-still" });
    node.insertBefore(drawer, node.firstChild);
    ge.addSettingsTool(drawer, node, []);
    return drawer;
  }
  function pieceDrawer(ge, node, kind, remove) {
    var drawer = ge.createPaneControls(node, kind, [], ge.t("confirm.delete_nav_piece"), remove || function(removed) {
      fadeOut(node, 200, removed);
    }, { presets: [] });
    var del = one(drawer, ".ge-delete-pane");
    if (del) {
      del.setAttribute("title", ge.t("tool.delete_nav_piece"));
      del.setAttribute("aria-label", ge.t("tool.delete_nav_piece"));
    }
    return drawer;
  }
  function markBrand(ge, container, node) {
    var role = roleOf(container, node);
    if (!undraggable.has(node)) {
      undraggable.add(node);
      node.addEventListener("dragstart", function(e) {
        e.preventDefault();
      });
    }
    var drawer = child(node, ".ge-tools-drawer");
    toggleClass(node, "ge-nav-brand-mirror", role === "mirror");
    toggleClass(node, "ge-nav-brand-still", role !== "piece");
    toggleClass(node, "ge-nav-brand-desk", isPairedSource(container, node));
    if (drawer && drawer.getAttribute("data-ge-nav-role") === role) {
      return;
    }
    if (drawer) {
      drawer.remove();
    }
    if (role === "still" || role === "mirror") {
      drawer = brandDrawer(ge, node);
    } else {
      drawer = pieceDrawer(ge, node, "nav-brand", function(removed) {
        fadeOut(node, 200, function() {
          removeAll(container);
          removed();
        });
      });
      if (role === "fixed") {
        var move = one(drawer, ".ge-move");
        if (move) {
          move.remove();
        }
        addClass(drawer, "ge-nav-still");
      }
    }
    drawer.setAttribute("data-ge-nav-role", role);
  }
  function relabelBrand(ge, container, fallback) {
    fallback = fallback || function() {
      return ge.t("container.navbar_brand");
    };
    return function(target) {
      var copied = editInPlace(ge, target, fallback);
      if (copied) {
        mirrorEdits(ge, container, copied, target, fallback);
      }
    };
  }
  function mirrorEdits(ge, container, label, node, fallback) {
    if (mirrored.has(label)) {
      return;
    }
    mirrored.add(label);
    var sync = function() {
      syncFrom(container, node, relabelBrand(ge, container, fallback));
    };
    label.addEventListener("input", sync);
    label.addEventListener("blur", sync);
  }
  function choice(label, choose, title) {
    return { label, title: title || label, choose };
  }
  function pickerTool(ge, drawer, title, choices) {
    var tool = one(drawer, ".ge-nav-add");
    function open() {
      ge.openPicker(tool, choices(), "ge-nav-picker");
    }
    if (!tool) {
      tool = ge.createTool(drawer, title, "ge-nav-add", "bi bi-plus-circle", function(e) {
        if (e) {
          e.preventDefault();
        }
        if (ge.closePicker()) {
          return;
        }
        open();
      });
    }
    ge.attachPicker(tool, open);
    return tool;
  }
  function add2(ge, node, kind, holder) {
    return ge.place(node, kind, { appendTo: holder, source: "tool" });
  }
  function itemChoices(ge, holder, context) {
    var addItem = function(itemType2) {
      add2(ge, menuItem(ge, itemType2, context), "nav-menu-item", holder);
    };
    return [
      choice(ge.t("container.nav_menu_link"), function() {
        addItem("link");
      }),
      choice(ge.t("container.nav_menu_divider"), function() {
        addItem("divider");
      }),
      choice(ge.t("container.nav_menu_header"), function() {
        addItem("header");
      }),
      choice(ge.t("container.nav_text"), function() {
        addItem("text");
      })
    ];
  }
  function containerTools(ge, drawer, container) {
    var type = typeOf(container);
    if (type === "dropdown") {
      var addButton = pickerTool(ge, drawer, ge.t("tool.add_nav_menu_item"), function() {
        var menu = dropdownMenuOf(container);
        return menu && !isContentMenu(menu) ? itemChoices(ge, menu, "menu") : [];
      });
      var held = dropdownMenuOf(container);
      if (held && isContentMenu(held)) {
        addButton.style.display = "none";
      }
      foldTool(ge, drawer, function() {
        return dropdownOf(container);
      });
      return;
    }
    pickerTool(ge, drawer, ge.t("tool.add_nav_piece"), function() {
      var holder = holderOf(container);
      return [
        choice(ge.t("container.nav_list_section"), function() {
          add2(ge, list(ge, type, pillsIn(container), 1), "nav-list", holder);
        }, ge.t("tool.add_nav_list")),
        choice(ge.t("container.nav_text"), function() {
          add2(ge, text(ge, type), "nav-text", holder);
        }, ge.t("tool.add_nav_text")),
        choice(ge.t("container.nav_zone"), function() {
          add2(ge, zone(ge), "nav-zone", holder);
        }, ge.t("tool.add_nav_zone"))
      ];
    });
  }
  function addsOf(ge, node, kind, container) {
    var type = typeOf(container);
    if (kind === "nav-list") {
      return {
        title: ge.t("tool.add_nav_link"),
        choices: function() {
          return [
            choice(ge.t("container.nav_link"), function() {
              add2(ge, link(ge), "nav-link", node);
            }),
            choice(ge.t(type === "sidenav" ? "container.nav_submenu" : "container.nav_dropdown"), function() {
              add2(ge, type === "sidenav" ? submenu(ge) : dropdown(ge), "nav-dropdown", node);
            })
          ];
        }
      };
    }
    if (kind !== "nav-dropdown") {
      return null;
    }
    return {
      title: ge.t("tool.add_nav_menu_item"),
      choices: function() {
        return itemChoices(ge, menuOf(node), isSubmenu(node) ? "submenu" : "menu");
      }
    };
  }
  function foldTool(ge, drawer, node) {
    var tool = ge.createTool(drawer, ge.t("tool.fold_nav_menu"), "ge-nav-fold", "bi bi-chevron-bar-contract", function(e) {
      if (e) {
        e.preventDefault();
      }
      var target = typeof node === "function" ? node() : node;
      if (!target) {
        return;
      }
      var folded = toggleClass(target, "ge-nav-folded").classList.contains("ge-nav-folded");
      tool.setAttribute("title", folded ? ge.t("tool.unfold_nav_menu") : ge.t("tool.fold_nav_menu"));
    });
    return tool;
  }
  function markContainer(ge, container, loaded) {
    var type = typeOf(container);
    if (!ge.previewing()) {
      togglesOf(container).forEach(function(node) {
        ge.suspendToggles(node);
      });
    }
    piecesOf(container, loaded).forEach(function(each) {
      var node = each.node;
      var kind = each.kind;
      addClass(node, "ge-nav-piece ge-" + kind);
      var labeled = labelTarget(node, kind);
      var fallback = fallbackFor(ge, node, kind, container);
      var label = labeled ? editInPlace(ge, labeled, fallback) : null;
      if (kind === "nav-brand") {
        if (label && type === "navbar") {
          mirrorEdits(ge, container, label, node, fallback);
        }
        markBrand(ge, container, node);
        return;
      }
      if (child(node, ".ge-tools-drawer")) {
        return;
      }
      var drawer = pieceDrawer(ge, node, kind);
      var adds = addsOf(ge, node, kind, container);
      if (adds) {
        pickerTool(ge, drawer, adds.title, adds.choices);
      }
      if (kind === "nav-dropdown") {
        foldTool(ge, drawer, node);
      }
    });
    if (type === "navbar") {
      remember(container);
    }
    if (type === "dropdown") {
      var button = mainOf(container) || toggleOf(container);
      if (button) {
        editInPlace(ge, button, function() {
          return ge.t("container.dropdown_label");
        });
      }
      return;
    }
    var offcanvas = type === "navbar" ? offcanvasOf(container) : panelOf(container);
    var title = offcanvas ? one(offcanvas, ":scope > .offcanvas-header .offcanvas-title") : null;
    if (title) {
      editInPlace(ge, title, function() {
        return ge.t(type === "navbar" ? "container.navbar_offcanvas_title" : "container.sidenav_offcanvas_title");
      });
    }
    var trigger = type === "sidenav" ? triggerOf(container) : null;
    if (trigger) {
      editInPlace(ge, trigger, function() {
        return ge.t("container.sidenav_trigger");
      });
    }
  }
  function unmarkContainer(ge, container) {
    var own = function(node) {
      return isOwn(container, node);
    };
    all(container, '[class*="ge-nav-"]').filter(own).forEach(function(node) {
      Array.prototype.filter.call(node.classList, function(name) {
        return MARKS.test(name);
      }).forEach(function(name) {
        node.classList.remove(name);
      });
      dropEmptyClass(node);
    });
    all(container, ".ge-pane-label").filter(own).forEach(function(label) {
      ge.unwrapLabels(label.parentElement);
    });
    togglesOf(container).forEach(function(node) {
      ge.resumeToggles(node);
    });
  }
  function afterMove(ge, container, node, loaded) {
    if (ownerOf(node, loaded) !== container) {
      return;
    }
    var moved = dropped(ge, node, loaded);
    if (moved !== node) {
      children(moved, ".ge-tools-drawer").forEach(function(drawer) {
        drawer.remove();
      });
    }
    markContainer(ge, container, loaded);
  }

  // src/js/nav/panels.js
  var counter = 0;
  var SECTION_KEYS = {
    "nav-list": { labelKey: "container.nav_list_section" },
    "nav-link": { labelKey: "container.nav_link_section" },
    "nav-dropdown": { labelKey: "container.nav_dropdown_section" },
    "nav-menu-item": { labelKey: "container.nav_menu_item_section" },
    "nav-text": { labelKey: "container.nav_text_section" },
    "nav-zone": { labelKey: "container.nav_zone_section" },
    "nav-brand": { labelKey: "container.nav_brand_section" }
  };
  function nextId() {
    return "ge-nav-option-" + ++counter;
  }
  function fieldRow(name, label, control, id) {
    var box = element("div", { "class": "ge-nav-option mb-2", "data-ge-nav-option": name });
    if (label) {
      box.appendChild(element("label", { "class": "form-label", "for": id }, label));
    }
    box.appendChild(control);
    return box;
  }
  function selectControl(choices, onChange) {
    var id = nextId();
    var control = element("select", { "class": "form-select form-select-sm", id });
    choices.forEach(function(each) {
      control.appendChild(element("option", { value: each.value }, each.label));
    });
    control.addEventListener("change", function() {
      onChange(control.value);
    });
    return { id, control };
  }
  function checkControl(label, onChange) {
    var id = nextId();
    var box = element("div", { "class": "form-check ge-nav-option mb-2" });
    var input = box.appendChild(element("input", { "class": "form-check-input", type: "checkbox", id }));
    box.appendChild(element("label", { "class": "form-check-label", "for": id }, label));
    input.addEventListener("change", function() {
      onChange(input.checked);
    });
    return { box, input };
  }
  function textControl(onChange) {
    var id = nextId();
    var control = element("input", { "class": "form-control form-control-sm", type: "text", id });
    ["input", "change"].forEach(function(name) {
      control.addEventListener(name, function() {
        onChange(control.value);
      });
    });
    return { id, control };
  }
  function markInvalid(control, invalid) {
    toggleClass(control, "is-invalid", invalid);
  }
  function sectionsOf() {
    var kept = [];
    return {
      add: function(entry) {
        kept = kept.filter(function(each) {
          return each.element.isConnected;
        });
        kept.push(entry);
      },
      render: function(scope) {
        kept = kept.filter(function(each) {
          return each.element.isConnected;
        });
        kept.forEach(function(each) {
          if (!scope || each.node === scope || scope.contains(each.node)) {
            each.render();
          }
        });
      },
      clear: function() {
        kept = [];
      }
    };
  }
  function setActive(container, anchor, on) {
    var clear = function(each) {
      removeClass(each, "active");
      each.removeAttribute("aria-current");
      dropEmptyClass(each);
    };
    if (!on) {
      clear(anchor);
      return;
    }
    all(container, "a.nav-link, a.dropdown-item").filter(function(each) {
      return isOwn(container, each);
    }).forEach(clear);
    addClass(anchor, "active");
    anchor.setAttribute("aria-current", "page");
  }
  function alignOf2(node) {
    return hasClass(node, "ms-auto") ? "end" : hasClass(node, "mx-auto") ? "center" : "after";
  }
  function settingsOf(ge, container) {
    return ge.settings[typeOf(container)] || {};
  }
  function urlFieldFor(ge, context, kept, container, node, property, name, label, read2, write, browseNode) {
    var field = textControl(write);
    var holder = element("div", { "class": "input-group input-group-sm" });
    holder.appendChild(field.control);
    var button = browseButton(ge, context, settingsOf(ge, container).browse, browseNode || node, property, read2, function(url) {
      write(url);
      kept.render();
    });
    if (button) {
      holder.appendChild(button);
    }
    return {
      row: fieldRow(name, label, holder, field.id),
      render: function() {
        field.control.value = read2();
      }
    };
  }
  function linkFieldsFor(ge, context, kept, container, node, anchor, fields) {
    fields.push(urlFieldFor(
      ge,
      context,
      kept,
      container,
      node,
      "href",
      "href",
      ge.t("container.nav_href"),
      function() {
        return anchor.getAttribute("href") || "";
      },
      function(value) {
        anchor.setAttribute("href", value);
      },
      anchor
    ));
    var active = checkControl(ge.t("container.nav_active"), function(on) {
      setActive(container, anchor, on);
      kept.render();
    });
    var disabled = checkControl(ge.t("container.nav_disabled"), function(on) {
      toggleClass(anchor, "disabled", on);
      if (on) {
        anchor.setAttribute("aria-disabled", "true");
      } else {
        anchor.removeAttribute("aria-disabled");
        dropEmptyClass(anchor);
      }
    });
    var tab = checkControl(ge.t("container.nav_new_tab"), function(on) {
      if (on) {
        anchor.setAttribute("target", "_blank");
        anchor.setAttribute("rel", "noopener");
      } else {
        anchor.removeAttribute("target");
        anchor.removeAttribute("rel");
      }
    });
    active.box.setAttribute("data-ge-nav-option", "active");
    disabled.box.setAttribute("data-ge-nav-option", "disabled");
    tab.box.setAttribute("data-ge-nav-option", "new_tab");
    fields.push({ row: active.box, render: function() {
      active.input.checked = hasClass(anchor, "active");
    } });
    fields.push({ row: disabled.box, render: function() {
      disabled.input.checked = hasClass(anchor, "disabled");
    } });
    fields.push({ row: tab.box, render: function() {
      tab.input.checked = anchor.getAttribute("target") === "_blank";
    } });
  }
  function createPanels(ge, loaded) {
    var kept = sectionsOf();
    var context = { destroyed: false };
    function urlField(container, node, property, name, label, read2, write, browseNode) {
      return urlFieldFor(ge, context, kept, container, node, property, name, label, read2, write, browseNode);
    }
    function linkFields(container, node, anchor, fields) {
      linkFieldsFor(ge, context, kept, container, node, anchor, fields);
    }
    function dropdownFields(container, node, fields) {
      var type = typeOf(container);
      if (type === "sidenav") {
        var kind = selectControl([
          { value: "collapse", label: ge.t("container.nav_submenu_type_collapse") },
          { value: "dropdown", label: ge.t("container.nav_submenu_type_dropdown") }
        ], function(value) {
          if (value === "collapse") {
            toSubmenu(ge, node);
          } else {
            toDropdown(ge, node);
          }
          kept.render();
        });
        fields.push({
          row: fieldRow("submenu_type", ge.t("container.nav_submenu_type"), kind.control, kind.id),
          render: function() {
            kind.control.value = isSubmenu(node) ? "collapse" : "dropdown";
          }
        });
      }
      var end = checkControl(ge.t("container.nav_menu_end"), function(on) {
        var menu = menuOf(node);
        if (!menu) {
          return;
        }
        toggleClass(menu, "dropdown-menu-end", on);
        dropEmptyClass(menu);
      });
      end.box.setAttribute("data-ge-nav-option", "menu_end");
      fields.push({
        row: end.box,
        render: function() {
          var menu = menuOf(node);
          end.input.checked = hasClass(menu, "dropdown-menu-end");
          end.input.disabled = isSubmenu(node);
        }
      });
      if (type !== "sidenav") {
        return;
      }
      var open = checkControl(ge.t("container.nav_submenu_open"), function(on) {
        var collapse = child(node, ".collapse");
        var toggle = child(node, "a");
        if (!collapse) {
          return;
        }
        toggleClass(collapse, "show", on);
        toggle.setAttribute("aria-expanded", on ? "true" : "false");
      });
      open.box.setAttribute("data-ge-nav-option", "submenu_open");
      fields.push({
        row: open.box,
        render: function() {
          var collapse = child(node, ".collapse");
          open.input.checked = hasClass(collapse, "show");
          open.input.disabled = !isSubmenu(node);
        }
      });
    }
    function alignmentField(node, fields) {
      var align = selectControl([
        { value: "after", label: ge.t("container.nav_align_after") },
        { value: "end", label: ge.t("container.nav_align_end") },
        { value: "center", label: ge.t("container.nav_align_center") }
      ], function(value) {
        removeClass(node, "ms-auto mx-auto");
        if (value === "end") {
          addClass(node, "ms-auto");
        }
        if (value === "center") {
          addClass(node, "mx-auto");
        }
        dropEmptyClass(node);
      });
      fields.push({
        row: fieldRow("align", ge.t("container.nav_align"), align.control, align.id),
        render: function() {
          align.control.value = alignOf2(node);
        }
      });
    }
    function scrollFields(node, fields) {
      var height = textControl(function(value) {
        if (!hasClass(node, "navbar-nav-scroll")) {
          return;
        }
        var valid = value.trim() !== "" && window.CSS && CSS.supports("height", value.trim());
        markInvalid(height.control, !valid);
        if (valid) {
          ge.setHostStyle(node, "--bs-scroll-height", value.trim());
        }
      });
      var scroll = checkControl(ge.t("container.nav_scroll"), function(on) {
        if (on) {
          var typed = height.control.value.trim();
          var wanted = typed && CSS.supports("height", typed) ? typed : "75vh";
          addClass(node, "navbar-nav-scroll");
          ge.setHostStyle(node, "--bs-scroll-height", wanted);
        } else {
          removeClass(node, "navbar-nav-scroll");
          dropEmptyClass(node);
          ge.setHostStyle(node, "--bs-scroll-height", "");
        }
        markInvalid(height.control, false);
      });
      scroll.box.setAttribute("data-ge-nav-option", "scroll");
      fields.push({ row: scroll.box, render: function() {
        scroll.input.checked = hasClass(node, "navbar-nav-scroll");
      } });
      fields.push({
        row: fieldRow("scroll_height", ge.t("container.nav_scroll_height"), height.control, height.id),
        render: function() {
          var shown = ge.hostStyle(node, "--bs-scroll-height").value;
          height.control.value = shown || "75vh";
          height.control.disabled = !hasClass(node, "navbar-nav-scroll");
          markInvalid(height.control, false);
        }
      });
    }
    function bottomField(node, fields) {
      var bottom = checkControl(ge.t("container.nav_bottom"), function(on) {
        toggleClass(node, "mt-auto", on);
        dropEmptyClass(node);
      });
      bottom.box.setAttribute("data-ge-nav-option", "bottom");
      fields.push({ row: bottom.box, render: function() {
        bottom.input.checked = hasClass(node, "mt-auto");
      } });
    }
    function brandFields(container, node, fields) {
      var imageOf = function() {
        return child(node, "img");
      };
      var type = typeOf(container);
      var synced = function() {
        if (type === "navbar") {
          syncFrom(container, node, relabelBrand(ge, container));
        }
      };
      fields.push(urlField(
        container,
        node,
        "href",
        "href",
        ge.t("container.nav_href"),
        function() {
          return node.getAttribute("href") || "";
        },
        function(value) {
          node.setAttribute("href", value);
          synced();
        }
      ));
      fields.push(urlField(
        container,
        node,
        "src",
        "image",
        ge.t("container.nav_brand_image"),
        function() {
          var img = imageOf();
          return img ? img.getAttribute("src") || "" : "";
        },
        function(value) {
          setImage(value);
          synced();
        },
        function() {
          return imageOf() || node;
        }
      ));
      var alt = textControl(function(value) {
        var img = imageOf();
        if (img) {
          img.setAttribute("alt", value);
        }
        synced();
      });
      fields.push({
        row: fieldRow("alt", ge.t("container.nav_brand_alt"), alt.control, alt.id),
        render: function() {
          var img = imageOf();
          alt.control.value = img ? img.getAttribute("alt") || "" : "";
          alt.control.disabled = !img;
        }
      });
      var height = textControl(function(value) {
        var img = imageOf();
        var valid = /^\d+$/.test(value.trim()) && parseInt(value, 10) >= 1;
        markInvalid(height.control, !valid);
        if (valid && img) {
          img.setAttribute("height", String(parseInt(value, 10)));
        }
        synced();
      });
      fields.push({
        row: fieldRow("image_height", ge.t("container.nav_brand_height"), height.control, height.id),
        render: function() {
          var img = imageOf();
          height.control.value = img ? img.getAttribute("height") || "30" : "30";
          height.control.disabled = !img;
          markInvalid(height.control, false);
        }
      });
      if (type === "navbar") {
        navbarBrandFields(container, node, fields);
      } else {
        sidenavBrandFields(node, fields);
      }
      function setImage(url) {
        var img = imageOf();
        if (url === "") {
          if (img) {
            img.remove();
          }
          if (!node.textContent.trim().replace(/\s+/g, "")) {
            node.appendChild(document.createTextNode(ge.t(defaultLabelKey(node, "nav-brand", container))));
            editInPlace(ge, node, function() {
              return ge.t(defaultLabelKey(node, "nav-brand", container));
            });
          }
          return;
        }
        if (img) {
          img.setAttribute("src", url);
          return;
        }
        var first = children(node).filter(function(each) {
          return !hasClass(each, "ge-tools-drawer");
        })[0] || null;
        node.insertBefore(element("img", { src: url, alt: "", height: "30" }), first || node.firstChild);
      }
    }
    function navbarBrandFields(container, node, fields) {
      var change = function(changes) {
        if (!relayout(ge, container, changes)) {
          return;
        }
        markContainer(ge, container, loaded);
        kept.render();
      };
      var align = selectControl([
        { value: "after", label: ge.t("container.nav_align_after") },
        { value: "end", label: ge.t("container.nav_align_end") },
        { value: "center", label: ge.t("container.nav_align_center") },
        { value: "bar", label: ge.t("container.nav_align_bar_center") }
      ], function(value) {
        change({ align: value });
      });
      fields.push({
        row: fieldRow("align", ge.t("container.nav_align"), align.control, align.id),
        render: function() {
          var state = read(container);
          var fixed = state.bp === false && applies(state) && state.mode !== "collapsed";
          align.control.value = state.recognized && state.source ? state.align : "after";
          align.control.disabled = !state.recognized || !state.source || fixed;
          align.control.querySelector('option[value="bar"]').disabled = state.mode === "collapsed";
        }
      });
      var mobile = selectControl([
        { value: "left", label: ge.t("container.nav_brand_mobile_left") },
        { value: "center", label: ge.t("container.nav_brand_mobile_center") },
        { value: "right", label: ge.t("container.nav_brand_mobile_right") },
        { value: "collapsed", label: ge.t("container.nav_brand_mobile_collapsed") }
      ], function(value) {
        change({ mode: value });
      });
      fields.push({
        row: fieldRow("brand_mobile", ge.t("container.nav_brand_mobile"), mobile.control, mobile.id),
        render: function() {
          var state = read(container);
          mobile.control.value = state.mode || "left";
          mobile.control.disabled = !state.recognized || !state.source || state.mode === null;
        }
      });
    }
    function sidenavBrandFields(node, fields) {
      var align = selectControl([
        { value: "start", label: ge.t("container.sidenav_brand_align_start") },
        { value: "center", label: ge.t("container.sidenav_brand_align_center") }
      ], function(value) {
        toggleClass(node, "justify-content-center", value === "center");
        dropEmptyClass(node);
      });
      fields.push({
        row: fieldRow("brand_align", ge.t("container.nav_align"), align.control, align.id),
        render: function() {
          align.control.value = hasClass(node, "justify-content-center") ? "center" : "start";
        }
      });
    }
    function fieldsOf(container, node, kind) {
      var type = typeOf(container);
      var fields = [];
      if (kind === "nav-link") {
        linkFields(container, node, anchorOf(node), fields);
      }
      if (kind === "nav-dropdown") {
        dropdownFields(container, node, fields);
      }
      if (kind === "nav-menu-item" && itemType(node) === "link") {
        linkFields(container, node, anchorOf(node), fields);
      }
      if (kind === "nav-list") {
        if (type === "navbar") {
          alignmentField(node, fields);
          scrollFields(node, fields);
        } else {
          bottomField(node, fields);
        }
      }
      if (kind === "nav-text" || kind === "nav-zone") {
        if (type === "navbar") {
          alignmentField(node, fields);
        } else {
          bottomField(node, fields);
        }
      }
      if (kind === "nav-brand") {
        brandFields(container, node, fields);
      }
      return fields;
    }
    return {
      context,
      /** The section of a piece's settings panel, or null for a piece with nothing to set. */
      pieceSection: function(node, kind) {
        if (KINDS.indexOf(kind) === -1) {
          return null;
        }
        var container = ownerOf(node, loaded);
        if (!container) {
          return null;
        }
        var fields = fieldsOf(container, node, kind);
        if (!fields.length) {
          return null;
        }
        var body = element("div", { "class": "ge-nav-options" });
        fields.forEach(function(each) {
          body.appendChild(each.row);
        });
        var render = function() {
          fields.forEach(function(each) {
            each.render();
          });
        };
        render();
        kept.add({ node, element: body, render });
        return { labelKey: SECTION_KEYS[kind].labelKey, body };
      },
      /** Every section open, filled again from the markup. */
      refresh: function() {
        kept.render();
      },
      onRefresh: function(scope) {
        kept.render(scope);
      },
      onDeinit: function() {
        kept.clear();
      },
      onDestroy: function() {
        context.destroyed = true;
      }
    };
  }

  // src/js/nav/canvas.js
  function loadedFor(ge) {
    return function(type) {
      return TYPES.indexOf(type) !== -1 && !!GridEditor.containers[type] && (!ge.settings.plugins || ge.settings.plugins.indexOf(type) !== -1);
    };
  }
  function guardLinks(ge, loaded) {
    var listening = null;
    return {
      start: function() {
        if (listening) {
          listening.abort();
        }
        listening = new AbortController();
        delegate(ge.canvas, "click", "a", function(e) {
          var holder = this.closest('[data-ge-container], [data-ge-nav="zone"]');
          if (holder && !isZone(holder) && loaded(typeOf(holder))) {
            e.preventDefault();
          }
        }, { signal: listening.signal });
      },
      stop: function() {
        if (listening) {
          listening.abort();
        }
        listening = null;
      }
    };
  }
  var STATE_ATTRIBUTES = ["class", "style", "aria-expanded", "aria-hidden", "aria-modal", "role", "data-bs-popper"];
  function stateOf(node) {
    var state = {};
    STATE_ATTRIBUTES.forEach(function(name) {
      state[name] = node.getAttribute(name);
    });
    return state;
  }
  function putState(node, state) {
    STATE_ATTRIBUTES.forEach(function(name) {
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
      return name === "offcanvas" || /^offcanvas-(sm|md|lg|xl|xxl)$/.test(name);
    });
  }
  function closer(node) {
    var bootstrap = window.bootstrap;
    if (!bootstrap) {
      return null;
    }
    var name = hasClass(node, "dropdown-menu") ? "Dropdown" : isOffcanvas(node) ? "Offcanvas" : "Collapse";
    var target = name === "Dropdown" ? node.previousElementSibling : node;
    var instance = target && bootstrap[name] && bootstrap[name].getInstance ? bootstrap[name].getInstance(target) : null;
    return instance ? { instance, target, event: "hidden.bs." + name.toLowerCase() } : null;
  }
  function previewFor(ge, type) {
    var found = /* @__PURE__ */ new Map();
    function containers() {
      return all(ge.canvas, '[data-ge-container="' + type + '"]');
    }
    return function(previewing) {
      if (previewing) {
        containers().forEach(function(container) {
          all(container, '.navbar-collapse, .collapse, .offcanvas, [class*="offcanvas-"], .dropdown-menu, [aria-expanded]').filter(function(node) {
            return isOwn(container, node);
          }).forEach(function(node) {
            if (!found.has(node)) {
              found.set(node, stateOf(node));
            }
          });
          togglesOf(container).forEach(function(node) {
            ge.resumeToggles(node);
          });
        });
        return;
      }
      var left = Array.from(found.entries());
      var waiting = 0;
      var restored = false;
      var restoreAll = function() {
        if (restored) {
          return;
        }
        restored = true;
        left.forEach(function(entry) {
          putState(entry[0], entry[1]);
        });
      };
      left.forEach(function(entry) {
        var close = hasClass(entry[0], "show") ? closer(entry[0]) : null;
        if (!close) {
          return;
        }
        waiting++;
        close.target.addEventListener(close.event, function() {
          waiting--;
          if (!waiting) {
            restoreAll();
          }
        }, { once: true });
        close.instance.hide();
      });
      found = /* @__PURE__ */ new Map();
      if (waiting) {
        window.setTimeout(restoreAll, 1500);
      } else {
        restoreAll();
      }
      containers().forEach(function(container) {
        togglesOf(container).forEach(function(node) {
          ge.suspendToggles(node);
        });
      });
    };
  }
  function containerBase(ge, type) {
    var loaded = loadedFor(ge);
    return {
      loaded,
      mark: function(container) {
        markContainer(ge, container, loaded);
      },
      unmark: function(container) {
        unmarkContainer(ge, container);
      },
      // The same on a copy of the canvas: unmark only touches markup
      cleanMarkup: function(root) {
        var definition = this;
        all(root, '[data-ge-container="' + type + '"]').forEach(function(container) {
          definition.unmark(container);
        });
      },
      tools: function(drawer, container) {
        containerTools(ge, drawer, container);
      },
      afterPaneMove: function(container, node) {
        afterMove(ge, container, node, loaded);
      },
      onPreviewChange: previewFor(ge, type)
    };
  }

  // src/js/nav/feature.js
  function holds(node, types) {
    var selector = types.map(function(type) {
      return '[data-ge-container="' + type + '"]';
    }).join(", ");
    return is(node, selector) || !!one(node, selector);
  }
  var CONTENT_MENU = '[data-ge-container="dropdown"] div.dropdown-menu';
  function registerNav() {
    if (GridEditor.features.nav) {
      return;
    }
    var factory = function(ge) {
      var loaded = loadedFor(ge);
      var panels = createPanels(ge, loaded);
      var guard = guardLinks(ge, loaded);
      return {
        kindOf: function(node) {
          return kindOf(node, loaded);
        },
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
          if (isZone(region) && !is(node, ".row")) {
            return false;
          }
          if (region.closest && region.closest('[data-ge-nav="zone"]') && holds(node, NAV_TYPES)) {
            return false;
          }
          if (loaded("dropdown") && region.closest && region.closest(CONTENT_MENU)) {
            if (is(region, CONTENT_MENU) && !is(node, ".row")) {
              return false;
            }
            if (holds(node, TYPES)) {
              return false;
            }
          }
          return true;
        },
        panelSection: function(node, kind) {
          return panels.pieceSection(node, kind);
        },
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
          all(ge.canvas, "[data-ge-container]").forEach(function(container) {
            if (!loaded(typeOf(container))) {
              return;
            }
            if (typeOf(container) === "dropdown") {
              var own = dropdownMenuOf(container);
              if (own && !isContentMenu(own)) {
                menus.push(own);
              }
              return;
            }
            var holder = holderOf(container);
            if (holder) {
              holders.push(holder);
            }
            var wrap = typeOf(container) === "navbar" ? wrapOf(container) : null;
            if (wrap && holder && wrap !== holder) {
              wraps.push(wrap);
            }
            piecesOf(container, loaded).forEach(function(each) {
              if (each.kind === "nav-list") {
                lists.push(each.node);
              }
              if (each.kind === "nav-dropdown") {
                menus.push(menuOf(each.node));
              }
            });
          });
          sortable(holders, {
            draggable: ".ge-nav-list, .ge-nav-text, .ge-nav-zone, .ge-nav-brand:not(.ge-nav-brand-still)",
            group: "nav-block",
            accepts: function(list2, item) {
              if (!is(item, ".navbar-brand")) {
                return true;
              }
              var owner = ownerOf(item, loaded);
              return !!owner && holderOf(owner) === list2;
            }
          });
          sortable(wraps, {
            draggable: ".ge-nav-brand:not(.ge-nav-brand-still)",
            group: "nav-block",
            accepts: function() {
              return false;
            }
          });
          sortable(lists, { draggable: ".ge-nav-link, .ge-nav-dropdown", group: "nav-item" });
          sortable(menus.filter(Boolean), { draggable: ".ge-nav-menu-item", group: "nav-menu-item" });
        },
        onInit: function() {
          guard.start();
        },
        onDeinit: function() {
          guard.stop();
          panels.onDeinit();
        },
        // Nothing of the feature's is in the markup
        cleanMarkup: function() {
        },
        onRefresh: function(scope) {
          panels.onRefresh(scope);
        },
        onDestroy: function() {
          panels.onDestroy();
        }
      };
    };
    factory.always = true;
    GridEditor.features.nav = factory;
  }

  // src/js/plugins/grideditor.navbar.js
  Object.assign(GridEditor.locales.en, EN, { "container.add_navbar": "Navbar" });
  registerNav();
  var LAYOUT_ATTR = "data-ge-navbar-layout";
  var BACKGROUNDS = BACKGROUND_CHOICES.map(function(each) {
    return each.value;
  });
  var POSITIONS = POSITION_CHOICES.map(function(each) {
    return each.value;
  });
  var DEFAULTS = {
    expand: "lg",
    collapse: "collapse",
    offcanvas_placement: "end",
    bg: "body-tertiary",
    theme: null,
    position: null,
    width: "fluid",
    brand_mobile: "left"
  };
  GridEditor.containers.navbar = function(ge) {
    var base = containerBase(ge, "navbar");
    var baseMark = base.mark;
    var baseUnmark = base.unmark;
    var baseAfterMove = base.afterPaneMove;
    var BREAKPOINTS = ge.breakpoints.filter(function(key) {
      return key !== "xs";
    });
    var sections = sectionsOf();
    var VALUES = {
      expand: [false, true].concat(BREAKPOINTS),
      collapse: ["collapse", "offcanvas", false],
      offcanvas_placement: ["start", "end"],
      bg: [null].concat(BACKGROUNDS),
      theme: [null, "light", "dark"],
      position: [null].concat(POSITIONS),
      width: ["fluid", "fixed"].concat(BREAKPOINTS),
      brand_mobile: MODES
    };
    function chosen(options, key) {
      var setting = ge.settings.navbar || {};
      var value = options[key] !== void 0 ? options[key] : setting[key];
      if (value === void 0) {
        return DEFAULTS[key];
      }
      if (VALUES[key].indexOf(value) !== -1) {
        return value;
      }
      ge.warn("navbar: " + JSON.stringify(value) + " is not a " + key + ", which takes " + JSON.stringify(VALUES[key]) + ": " + JSON.stringify(DEFAULTS[key]) + " is used");
      return DEFAULTS[key];
    }
    function brandOf(options) {
      var brand = options.brand;
      if (brand === void 0) {
        return ge.t("container.navbar_brand");
      }
      if (brand === false || typeof brand === "string" && brand !== "") {
        return brand;
      }
      ge.warn("navbar: " + JSON.stringify(brand) + " is not a brand, which takes a text or false: " + JSON.stringify(ge.t("container.navbar_brand")) + " is used");
      return ge.t("container.navbar_brand");
    }
    function navOf2(container) {
      return navOf(container);
    }
    function infix(value) {
      return value === true ? "" : "-" + value;
    }
    function read2(container) {
      var nav = navOf2(container);
      var wrap = wrapOf(container);
      var expand = false;
      var width = "fluid";
      var offcanvas = offcanvasOf(container);
      Array.prototype.forEach.call(nav.classList, function(name) {
        if (name === "navbar-expand") {
          expand = true;
        }
        if (/^navbar-expand-/.test(name) && BREAKPOINTS.indexOf(name.slice(14)) !== -1) {
          expand = name.slice(14);
        }
      });
      Array.prototype.forEach.call(wrap.classList, function(name) {
        if (name === "container") {
          width = "fixed";
        }
        if (/^container-/.test(name) && name !== "container-fluid") {
          width = name.slice(10);
        }
      });
      var bg = BACKGROUNDS.filter(function(name) {
        return hasClass(nav, "bg-" + name);
      })[0];
      var position = POSITIONS.filter(function(name) {
        return hasClass(container, name);
      })[0];
      return {
        brand: all2(container).length > 0,
        expand,
        collapse: child(wrap, ".navbar-collapse") ? "collapse" : offcanvas ? "offcanvas" : false,
        offcanvas_placement: offcanvas && hasClass(offcanvas, "offcanvas-start") ? "start" : offcanvas ? "end" : null,
        bg: bg === void 0 ? null : bg,
        theme: nav.getAttribute("data-bs-theme") || null,
        position: position === void 0 ? null : position,
        width
      };
    }
    function togglerOf2(container) {
      return togglerOf(container);
    }
    function makeToggler(id, offcanvas) {
      var toggler = element("button", {
        "class": "navbar-toggler",
        type: "button",
        "data-bs-toggle": offcanvas ? "offcanvas" : "collapse",
        "data-bs-target": "#" + id,
        "aria-controls": id,
        "aria-expanded": "false",
        "aria-label": ge.t("container.navbar_toggle")
      });
      toggler.appendChild(element("span", { "class": "navbar-toggler-icon" }));
      return toggler;
    }
    function makeOffcanvas(id, placement) {
      var panel = element("div", {
        "class": "offcanvas offcanvas-" + placement,
        tabindex: "-1",
        id,
        "aria-labelledby": id + "-label"
      });
      var header = panel.appendChild(element("div", { "class": "offcanvas-header" }));
      header.appendChild(element(
        "h5",
        { "class": "offcanvas-title", id: id + "-label" },
        ge.t("container.navbar_offcanvas_title")
      ));
      header.appendChild(element("button", {
        type: "button",
        "class": "btn-close",
        "data-bs-dismiss": "offcanvas",
        "aria-label": ge.t("container.nav_close")
      }));
      panel.appendChild(element("div", { "class": "offcanvas-body" }));
      return panel;
    }
    function setCollapse(container, to, placement, mark) {
      var wrap = wrapOf(container);
      var from = read2(container).collapse;
      if (from === to) {
        return;
      }
      var kept = lift(container);
      var area = areaOf(container);
      var toggler = togglerOf2(container);
      var old = area === wrap ? null : child(wrap, ".navbar-collapse") || child(wrap, ".offcanvas");
      var id = old && old.id ? old.id : ge.containerId("navbar");
      var kids = children(area).filter(function(node) {
        return !is(node, ".navbar-toggler") && !(area === wrap && node === old) && !(area === wrap && is(node, ".navbar-brand") && !kept);
      });
      if (toggler) {
        toggler.remove();
      }
      if (old) {
        old.remove();
      }
      var hosts = kept ? [] : children(wrap, ".navbar-brand");
      var after = hosts.length ? hosts[hosts.length - 1].nextSibling : wrap.firstChild;
      var target = wrap;
      if (to !== false) {
        var panel = to === "collapse" ? element("div", { "class": "collapse navbar-collapse", id }) : makeOffcanvas(id, placement);
        wrap.insertBefore(makeToggler(id, to === "offcanvas"), after);
        wrap.appendChild(panel);
        target = to === "collapse" ? panel : child(panel, ".offcanvas-body");
      }
      kids.forEach(function(node) {
        target.appendChild(node);
      });
      settle(ge, container, kept);
      if (mark) {
        baseMark(container);
        ge.reinit();
      }
    }
    function setBrand(container, on, mode) {
      if (!on) {
        removeAll(container);
        return;
      }
      add(ge, container, typeof on === "string" ? on : ge.t("container.navbar_brand"), mode);
    }
    function write(container, key, value, options) {
      var nav = navOf2(container);
      var wrap = wrapOf(container);
      if (key === "expand") {
        var kept = lift(container);
        Array.prototype.filter.call(nav.classList, function(name) {
          return /^navbar-expand/.test(name);
        }).forEach(function(name) {
          nav.classList.remove(name);
        });
        if (value !== false) {
          addClass(nav, "navbar-expand" + (value === true ? "" : infix(value)));
        }
        settle(ge, container, kept);
      }
      if (key === "bg") {
        Array.prototype.filter.call(nav.classList, function(name) {
          return /^bg-/.test(name);
        }).forEach(function(name) {
          nav.classList.remove(name);
        });
        if (value !== null) {
          addClass(nav, "bg-" + value);
        }
      }
      if (key === "theme") {
        if (value === null) {
          nav.removeAttribute("data-bs-theme");
        } else {
          nav.setAttribute("data-bs-theme", value);
        }
      }
      if (key === "position") {
        removeClass(container, POSITIONS.join(" "));
        if (value !== null) {
          addClass(container, value);
        }
        dropEmptyClass(container);
      }
      if (key === "width") {
        Array.prototype.filter.call(wrap.classList, function(name) {
          return /^container(-|$)/.test(name);
        }).forEach(function(name) {
          wrap.classList.remove(name);
        });
        addClass(wrap, value === "fluid" ? "container-fluid" : value === "fixed" ? "container" : "container-" + value);
      }
      if (key === "offcanvas_placement") {
        var offcanvas = offcanvasOf(container);
        if (offcanvas) {
          removeClass(offcanvas, "offcanvas-start offcanvas-end");
          addClass(offcanvas, "offcanvas-" + value);
        }
      }
      if (key === "collapse") {
        setCollapse(container, value, options && options.placement || placementOf(), !!(options && options.mark));
      }
      if (key === "brand") {
        setBrand(container, value, options && options.mode);
      }
    }
    function placementOf() {
      var setting = (ge.settings.navbar || {}).offcanvas_placement;
      return VALUES.offcanvas_placement.indexOf(setting) !== -1 ? setting : DEFAULTS.offcanvas_placement;
    }
    function layoutHere(container) {
      if (ge.view() === "all") {
        return null;
      }
      var expand = read2(container).expand;
      if (expand === true) {
        return "expanded";
      }
      if (expand === false) {
        return "collapsed";
      }
      return ge.breakpoints.indexOf(ge.view()) >= ge.breakpoints.indexOf(expand) ? "expanded" : "collapsed";
    }
    function markLayout(container) {
      var layout = layoutHere(container);
      if (layout) {
        container.setAttribute(LAYOUT_ATTR, layout);
      } else {
        container.removeAttribute(LAYOUT_ATTR);
      }
    }
    function createSection(container) {
      var body = element("div", { "class": "ge-nav-options" });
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
      var brand = checkControl(ge.t("container.nav_brand_show"), function(on) {
        write(container, "brand", on);
        baseMark(container);
        sections.render();
      });
      brand.box.setAttribute("data-ge-nav-option", "brand");
      body.appendChild(brand.box);
      select("expand", ge.t("container.navbar_expand"), [
        { value: "false", label: ge.t("container.navbar_expand_never") },
        { value: "true", label: ge.t("container.navbar_expand_always") }
      ].concat(BREAKPOINTS.map(function(key) {
        return { value: key, label: ge.t("container.navbar_expand_from", { breakpoint: key }) };
      })), function(value) {
        change("expand", value === "true" ? true : value === "false" ? false : value);
      });
      select("collapse", ge.t("container.navbar_collapse"), [
        { value: "none", label: ge.t("container.navbar_collapse_none") },
        { value: "collapse", label: ge.t("container.navbar_collapse_collapse") },
        { value: "offcanvas", label: ge.t("container.navbar_collapse_offcanvas") }
      ], function(value) {
        change("collapse", value === "none" ? false : value);
      });
      select("offcanvas_placement", ge.t("container.navbar_offcanvas_placement"), [
        { value: "start", label: ge.t("container.nav_start") },
        { value: "end", label: ge.t("container.nav_end") }
      ], function(value) {
        change("offcanvas_placement", value);
      });
      select("bg", ge.t("container.nav_bg"), [{ value: "none", label: ge.t("container.nav_bg_none") }].concat(
        BACKGROUND_CHOICES.map(function(each) {
          return { value: each.value, label: ge.t(each.labelKey) };
        })
      ), function(value) {
        change("bg", value === "none" ? null : value);
      });
      select("theme", ge.t("container.nav_theme"), [
        { value: "auto", label: ge.t("container.nav_theme_auto") },
        { value: "light", label: ge.t("container.nav_theme_light") },
        { value: "dark", label: ge.t("container.nav_theme_dark") }
      ], function(value) {
        change("theme", value === "auto" ? null : value);
      });
      select("position", ge.t("container.navbar_position"), [
        { value: "none", label: ge.t("container.navbar_position_none") }
      ].concat(POSITION_CHOICES.map(function(each) {
        return { value: each.value, label: ge.t(each.labelKey) };
      })), function(value) {
        change("position", value === "none" ? null : value);
      });
      select("width", ge.t("container.navbar_width"), [
        { value: "fluid", label: ge.t("container.navbar_width_fluid") },
        { value: "fixed", label: ge.t("container.navbar_width_fixed") }
      ].concat(BREAKPOINTS.map(function(key) {
        return { value: key, label: ge.t("container.navbar_width_from", { breakpoint: key }) };
      })), function(value) {
        change("width", value);
      });
      function render() {
        var values = read2(container);
        brand.input.checked = values.brand;
        fields.expand.value = String(values.expand);
        fields.collapse.value = values.collapse === false ? "none" : values.collapse;
        fields.offcanvas_placement.value = values.offcanvas_placement || placementOf();
        fields.offcanvas_placement.disabled = values.collapse !== "offcanvas";
        fields.bg.value = values.bg === null ? "none" : values.bg;
        fields.theme.value = values.theme === null ? "auto" : values.theme;
        fields.position.value = values.position === null ? "none" : values.position;
        fields.width.value = values.width;
      }
      render();
      sections.add({ node: container, element: body, render });
      return body;
    }
    return Object.assign(base, {
      labelKey: "container.add_navbar",
      create: function(options) {
        options = options || {};
        var container = element("div", { "data-ge-container": "navbar" });
        var nav = container.appendChild(element("nav", { "class": "navbar" }));
        var wrap = nav.appendChild(element("div", { "class": "container-fluid" }));
        var brand = brandOf(options);
        var list2 = wrap.appendChild(list(ge, "navbar", true, 2));
        list2.appendChild(dropdown(ge));
        ["expand", "bg", "theme", "position", "width"].forEach(function(key) {
          write(container, key, chosen(options, key));
        });
        var collapse = chosen(options, "collapse");
        var placement = chosen(options, "offcanvas_placement");
        write(container, "collapse", collapse, { placement });
        if (brand !== false) {
          setBrand(container, brand, chosen(options, "brand_mobile"));
        }
        return container;
      },
      mark: function(container) {
        baseMark(container);
        markLayout(container);
      },
      unmark: function(container) {
        baseUnmark(container);
        syncPair(container);
        container.removeAttribute(LAYOUT_ATTR);
      },
      /**
       * A brand dropped: set out again for where it landed, in the mode it
       * had - which a single brand dragged into the area no longer shows.
       */
      afterPaneMove: function(container, node, from) {
        if (is(node, ".navbar-brand")) {
          var kept = lift(container, rememberedMode(container));
          settle(ge, container, kept);
        }
        baseAfterMove(container, node, from);
      },
      panelSection: function(node, kind) {
        if (kind !== "navbar" || !navOf2(node)) {
          return null;
        }
        return { labelKey: "container.navbar_section", body: createSection(node) };
      },
      // After a view change or a change of classes: the layout marks and the sections follow
      onRefresh: function(scope) {
        selfAndAll(scope, '[data-ge-container="navbar"]').forEach(markLayout);
        sections.render(scope);
      },
      onDeinit: function() {
        sections.clear();
      }
    });
  };
})();
