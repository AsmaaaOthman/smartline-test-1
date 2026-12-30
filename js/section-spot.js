/* Opened from the admin panel with #sec-<part>: scroll to that part and highlight it for a moment. */
(function () {
    function spot() {
        var id = decodeURIComponent(location.hash.slice(1));
        if (id.indexOf('sec-') !== 0) return;
        var el = document.getElementById(id);
        if (!el) return;
        el.scrollIntoView({ block: 'start' });
        el.classList.remove('is-spot');
        void el.offsetWidth;                       // restart the animation
        el.classList.add('is-spot');
        setTimeout(function () { el.classList.remove('is-spot'); }, 3400);
    }
    // after images and sliders have their final height
    window.addEventListener('load', function () { setTimeout(spot, 150); });
    window.addEventListener('hashchange', spot);
})();
