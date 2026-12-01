/**
 * The button that opens the host's file browser: `browse(done, { node,
 * property, value })` in the navbar or sidenav setting, answered by
 * `done(url)` or by the promise it returns, whichever comes first.
 * Nothing, an empty text or a value that is not a text leaves the field as
 * it was, and so does an answer that comes when the node or the editor is
 * gone. Errors are the host's: not caught.
 */
import * as dom from '../dom.js';

/**
 * `browse` is the host's function, `context.destroyed` says the editor is
 * gone, and `current()` and `apply(url)` read and write the field. `node`
 * is the node the answer is for, or a function that says which when asked.
 * Nothing when the host gave no `browse`.
 */
export function browseButton(ge, context, browse, node, property, current, apply) {
    if (typeof browse !== 'function') { return null; }

    var button = dom.element('button', {
        type: 'button',
        'class': 'btn btn-outline-secondary ge-nav-browse',
        title: ge.t('container.nav_browse'),
        'aria-label': ge.t('container.nav_browse'),
    });
    button.appendChild(dom.element('i', { 'class': 'bi bi-folder2-open', 'aria-hidden': 'true' }));

    button.addEventListener('click', function() {
        var answered = false; // Each press takes one answer, the first
        var target = typeof node === 'function' ? node() : node;

        function answer(url) {
            if (answered) { return; }
            answered = true;

            if (url === null || url === undefined) { return; }
            if (typeof url !== 'string') {
                ge.warn('navbar and sidenav browse gave ' + typeof url + ', not a text: ignored');
                return;
            }
            if (url.trim() === '' || context.destroyed || !ge.canvas.contains(target)) { return; }

            apply(url.trim());
        }

        var result = browse(answer, { node: target, property: property, value: current() });
        if (result && typeof result.then === 'function') { result.then(answer); }
    });

    return button;
}
