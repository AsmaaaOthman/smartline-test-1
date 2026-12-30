/**
 * Company profile viewer: opens a PDF as a book with turning pages.
 *
 * Markup: a button with  data-flipbook-open  and the overlay  #flipbook  (see about-us/index.blade.php).
 * The overlay holds the PDF address (data-pdf), the library paths (data-pdfjs, data-worker, data-pageflip)
 * and the texts in the site language (data-text-*).
 * Libraries load only when the book is opened, so the About page stays light.
 */
(function () {
    const overlay = document.getElementById('flipbook');
    if (!overlay) return;

    const els = {
        book: overlay.querySelector('[data-flipbook-book]'),
        status: overlay.querySelector('[data-flipbook-status]'),
        message: overlay.querySelector('[data-flipbook-message]'),
        progress: overlay.querySelector('[data-flipbook-progress]'),
        counter: overlay.querySelector('[data-flipbook-counter]'),
        prev: overlay.querySelectorAll('[data-flipbook-prev]'),
        next: overlay.querySelectorAll('[data-flipbook-next]'),
        close: overlay.querySelectorAll('[data-flipbook-close]'),
        full: overlay.querySelector('[data-flipbook-full]'),
    };
    const t = (key, fallback) => overlay.dataset['text' + key] || fallback;

    let flip = null, pdf = null, lastFocus = null, loading = null;

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            if (document.querySelector('script[src="' + src + '"]')) return resolve();
            const s = document.createElement('script');
            s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('script'));
            document.head.appendChild(s);
        });
    }

    function showStatus(text, spinning) {
        els.status.hidden = false;
        els.message.textContent = text;
        els.status.querySelector('.flipbook__spinner').hidden = !spinning;
        els.progress.parentElement.hidden = !spinning;
    }

    function updateCounter() {
        if (!flip || !pdf) return;
        const i = flip.getCurrentPageIndex();
        const total = pdf.numPages;
        const single = flip.getOrientation() === 'portrait' || i === 0 || i === total - 1;
        const pages = single ? String(i + 1) : (i + 1) + '–' + Math.min(i + 2, total);
        els.counter.textContent = t('Page', 'Page') + ' ' + pages + ' ' + t('Of', 'of') + ' ' + total;
        els.prev.forEach(b => b.disabled = i === 0);
        els.next.forEach(b => b.disabled = i >= total - (single ? 1 : 2));
    }

    /** Page size that fits the screen, keeping the PDF page shape. */
    function pageSize(ratio) {
        const stage = overlay.querySelector('.flipbook__stage');
        const availH = stage.clientHeight - 48;
        const narrow = window.innerWidth < 768;
        const availW = (stage.clientWidth - (narrow ? 24 : 144)) / (narrow ? 1 : 2);
        let h = Math.max(200, availH), w = h * ratio;
        if (w > availW) { w = availW; h = w / ratio; }
        return { width: Math.floor(w), height: Math.floor(h) };
    }

    async function renderPage(num, holder, width) {
        const page = await pdf.getPage(num);
        const base = page.getViewport({ scale: 1 });
        const scale = (width / base.width) * Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        holder.replaceChildren(canvas);
        holder.classList.remove('is-loading');
    }

    async function build() {
        showStatus(t('Loading', 'Loading the profile…'), true);
        await loadScript(overlay.dataset.pdfjs);
        await loadScript(overlay.dataset.pageflip);
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = overlay.dataset.worker;

        const task = window.pdfjsLib.getDocument(overlay.dataset.pdf);
        task.onProgress = (p) => {
            if (p.total) els.progress.style.width = Math.round((p.loaded / p.total) * 100) + '%';
        };
        pdf = await task.promise;

        const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
        const size = pageSize(first.width / first.height);

        // One empty page per PDF page; they are drawn below, the first ones first.
        els.book.replaceChildren();
        const holders = [];
        for (let n = 1; n <= pdf.numPages; n++) {
            const div = document.createElement('div');
            div.className = 'flipbook__page is-loading';
            if (n === 1 || n === pdf.numPages) div.dataset.density = 'hard';
            els.book.appendChild(div);
            holders.push(div);
        }

        flip = new window.St.PageFlip(els.book, {
            width: size.width,
            height: size.height,
            size: 'fixed',
            showCover: true,
            usePortrait: true,
            maxShadowOpacity: 0.4,
            mobileScrollSupport: false,
            flippingTime: 700,
        });
        flip.loadFromHTML(holders);
        flip.on('flip', updateCounter);
        flip.on('changeOrientation', updateCounter);

        els.status.hidden = true;
        updateCounter();

        for (let n = 1; n <= pdf.numPages; n++) {
            await renderPage(n, holders[n - 1], size.width);
        }
    }

    function open(e) {
        if (e) e.preventDefault();
        lastFocus = document.activeElement;
        overlay.hidden = false;
        document.body.classList.add('flipbook-open');
        overlay.querySelector('[data-flipbook-close]').focus();

        if (!loading) {
            loading = build().catch(() => {
                loading = null;
                showStatus(t('Error', 'The profile could not be opened. Please use “Download PDF”.'), false);
            });
        }
    }

    function close() {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        overlay.hidden = true;
        document.body.classList.remove('flipbook-open');
        if (lastFocus) lastFocus.focus();
    }

    document.querySelectorAll('[data-flipbook-open]').forEach(btn => btn.addEventListener('click', open));
    els.close.forEach(b => b.addEventListener('click', close));
    els.prev.forEach(b => b.addEventListener('click', () => flip && flip.flipPrev()));
    els.next.forEach(b => b.addEventListener('click', () => flip && flip.flipNext()));
    if (els.full) {
        els.full.hidden = !document.fullscreenEnabled;
        els.full.addEventListener('click', () => {
            document.fullscreenElement ? document.exitFullscreen() : overlay.requestFullscreen().catch(() => {});
        });
    }

    document.addEventListener('keydown', (e) => {
        if (overlay.hidden) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowRight' && flip) flip.flipNext();
        if (e.key === 'ArrowLeft' && flip) flip.flipPrev();
    });

    // Open straight away when the address ends with #profile (handy to share).
    if (location.hash === '#profile') open();
})();
