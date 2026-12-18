// ==UserScript==
// @name        Show all Jira Cloud comments (and more)
// @description Manually expand all Jira comments and replies.
// @match       https://*.atlassian.net/*
// @version     0.18
// @author      Guilhem Vellut <guilhem.vellut@gmail.com>
// @license     public domain
// @run-at      document-idle
// @grant       none
// ==/UserScript==

(function () {
    'use strict';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Expand all';
    btn.style.cssText = `
        display: block; width: fit-content; margin: 12px 0 12px 40px;
        padding: 5px 10px; border: 0; border-radius: 4px;
        background: var(--ds-background-neutral, #eee);
        color: var(--ds-text-subtle, #44546f);
        font: 500 13px system-ui; cursor: pointer;
    `;

    // Simulate mouse interaction without scrolling.
    function click(b) {
        const r = b.getBoundingClientRect();
        const options = {
            bubbles: true, cancelable: true, composed: true,
            view: window, detail: 1, button: 0,
            clientX: r.left + r.width / 2,
            clientY: r.top + r.height / 2,
            pointerType: 'mouse', pointerId: 1, isPrimary: true
        };

        for (const type of ['pointerover', 'mouseover', 'pointerdown',
            'mousedown', 'pointerup', 'mouseup', 'click']) {
            const EventType = type.startsWith('pointer') ? PointerEvent : MouseEvent;
            b.dispatchEvent(new EventType(type, {
                ...options, buttons: type.endsWith('down') ? 1 : 0
            }));
        }
    }

    // Expand successive batches of comments and replies.
    btn.onclick = async () => {
        btn.disabled = true;
        btn.textContent = 'Expanding…';

        const seen = new WeakMap();
        const url = location.href;
        let idle = 0;

        try {
            while (idle < 6 && btn.isConnected && location.href === url) {
                idle++;

                for (const b of document.querySelectorAll('button, [role="button"]')) {
                    const text = (b.innerText || b.textContent || '').trim();
                    if (!/^(show|view|load) more (comments|replies)$/i.test(text)) continue;
                    if (b.disabled || !b.getClientRects().length) continue;

                    const thread = b.closest('[data-pagination-comment-id]') || document;
                    const count = thread.querySelectorAll('[data-comment-id]').length;

                    if (seen.get(b) === count) continue;
                    seen.set(b, count);

                    click(b);
                    idle = 0;
                    break;
                }

                await new Promise(resolve => setTimeout(resolve, 600));
            }
        } finally {
            btn.disabled = false;
            btn.textContent = 'Expand all';
        }
    };

    // Insert directly above the comments list, below the editor.
    setInterval(() => {
        const first = document.querySelector('li[data-pagination-comment-id]');
        if (!first) return;

        const list = first.closest('ul, ol') || first;

        if (list.previousElementSibling !== btn) {
            list.before(btn);
        }
    }, 1000);
})();
