/* Display copy: forms do not send anything. */
document.addEventListener('submit', function (e) {
    e.preventDefault(); e.stopImmediatePropagation();
    alert(window.SL_DEMO_TEXT || 'Display copy: sending is not available.');
}, true);
