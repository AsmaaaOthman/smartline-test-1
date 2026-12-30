/*
 * Request-a-quote form (resources/views/quote/index.blade.php).
 * Builds the product items from the catalogue the page provides (products, sub products,
 * specification fields — all from the database). Only for convenience: the server checks
 * every product, sub product, field and value again.
 */
(function () {
    'use strict';

    var form = document.getElementById('sl-quote-form');
    var dataEl = document.getElementById('sl-quote-data');
    if (!form || !dataEl) return;

    var data = JSON.parse(dataEl.textContent);
    var catalog = data.catalog || [];
    var T = data.text || {};
    var errors = data.errors || {};
    var list = document.getElementById('sl-quote-items');
    var addBtn = document.getElementById('sl-quote-add');
    var limitNote = document.getElementById('sl-quote-limit');

    // Person check (App\Support\ContactSpamGuard): filled on the first real typing or click.
    function markPerson() {
        form.form_check.value = form.form_started.value.split('').reverse().join('');
    }
    ['keydown', 'pointerdown', 'touchstart', 'input'].forEach(function (type) {
        form.addEventListener(type, markPerson, { once: true, passive: true });
    });

    function findProduct(id) {
        return catalog.find(function (p) { return String(p.id) === String(id); }) || null;
    }
    function findSub(product, id) {
        return product && product.subs.find(function (s) { return String(s.id) === String(id); }) || null;
    }

    // Items as the visitor left them (after a validation error) or as the page started.
    var items = (data.items || []).map(function (it) {
        return {
            product_id: it.product_id ? String(it.product_id) : '',
            sub_product_id: it.sub_product_id ? String(it.sub_product_id) : '',
            quantity: it.quantity != null ? String(it.quantity) : '1',
            details: it.details || '',
            specs: it.specs && typeof it.specs === 'object' ? it.specs : {}
        };
    });
    if (!items.length) items.push(blank());

    function blank() {
        return { product_id: '', sub_product_id: '', quantity: '1', details: '', specs: {} };
    }

    /* Small DOM helper: el('div', {class: 'x'}, [children]) — text is always set as text. */
    function el(tag, attrs, children) {
        var node = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function (k) {
            var v = attrs[k];
            if (v === null || v === undefined || v === false) return;
            if (k === 'text') node.textContent = v;
            else if (k === 'class') node.className = v;
            else node.setAttribute(k, v === true ? '' : v);
        });
        (children || []).forEach(function (c) { if (c) node.appendChild(c); });
        return node;
    }

    function errorFor(key) {
        var msg = errors[key];
        return msg ? el('div', { class: 'invalid-feedback d-block', text: msg }) : null;
    }

    function fieldInput(i, field, value) {
        var name = 'items[' + i + '][specs][' + field.id + ']';
        var id = 'q-' + i + '-f' + field.id;
        var invalid = errors['items.' + i + '.specs.' + field.id] ? ' is-invalid' : '';
        var input;

        if (field.type === 'select') {
            input = el('select', { id: id, name: name, class: 'form-select' + invalid, required: field.required });
            input.appendChild(el('option', { value: '', text: T.choose }));
            field.options.forEach(function (o) {
                var opt = el('option', { value: o.value, text: o.label });
                if (String(value) === o.value) opt.selected = true;
                input.appendChild(opt);
            });
        } else {
            input = el('input', {
                id: id, name: name, class: 'form-control' + invalid,
                type: field.type === 'number' ? 'number' : 'text',
                min: field.type === 'number' ? '0' : null,
                step: field.type === 'number' ? 'any' : null,
                maxlength: field.type === 'text' ? '255' : null,
                inputmode: field.type === 'number' ? 'decimal' : null,
                required: field.required
            });
            input.value = value || '';
        }
        input.addEventListener('input', function () { items[i].specs[field.id] = input.value; });
        input.addEventListener('change', function () { items[i].specs[field.id] = input.value; });

        var control = field.unit && field.type !== 'select'
            ? el('div', { class: 'input-group' }, [input, el('span', { class: 'input-group-text', text: field.unit })])
            : input;

        var label = el('label', { class: 'form-label', for: id }, [document.createTextNode(field.label + (field.unit && field.type === 'select' ? ' (' + field.unit + ')' : ''))]);
        if (field.required) label.appendChild(el('span', { class: 'text-primary', 'aria-hidden': 'true', text: ' *' }));

        return el('div', { class: 'col-md-6 col-lg-4' }, [label, control, errorFor('items.' + i + '.specs.' + field.id)]);
    }

    function renderItem(i) {
        var item = items[i];
        var product = findProduct(item.product_id);
        var sub = findSub(product, item.sub_product_id);

        // Product
        var productSel = el('select', { id: 'q-' + i + '-product', name: 'items[' + i + '][product_id]', class: 'form-select' + (errors['items.' + i + '.product_id'] ? ' is-invalid' : ''), required: true });
        productSel.appendChild(el('option', { value: '', text: T.chooseProduct }));
        catalog.forEach(function (p) {
            var opt = el('option', { value: String(p.id), text: p.name });
            if (String(p.id) === item.product_id) opt.selected = true;
            productSel.appendChild(opt);
        });
        productSel.addEventListener('change', function () {
            // A new product: its sub product and specifications start again.
            items[i] = { product_id: productSel.value, sub_product_id: '', quantity: item.quantity, details: item.details, specs: {} };
            clearErrors(i);
            replaceItem(i, true);
        });

        var picture = sub && sub.image ? sub.image : (product && product.image ? product.image : null);
        var thumb = el('div', { class: 'sl-quote__thumb' + (picture ? '' : ' is-empty'), 'aria-hidden': 'true' },
            picture ? [el('img', { src: picture, alt: '', loading: 'lazy', width: '72', height: '72' })] : [el('i', { class: 'bi bi-box-seam' })]);

        var productCol = el('div', { class: 'col-md-6' }, [
            el('label', { class: 'form-label', for: 'q-' + i + '-product' }, [document.createTextNode(T.product), el('span', { class: 'text-primary', 'aria-hidden': 'true', text: ' *' })]),
            el('div', { class: 'sl-quote__pick' }, [thumb, productSel]),
            errorFor('items.' + i + '.product_id')
        ]);

        // Sub product: only when the product has some.
        var subCol = null;
        if (product && product.subs.length) {
            var subSel = el('select', { id: 'q-' + i + '-sub', name: 'items[' + i + '][sub_product_id]', class: 'form-select' + (errors['items.' + i + '.sub_product_id'] ? ' is-invalid' : '') });
            subSel.appendChild(el('option', { value: '', text: T.chooseSub }));
            product.subs.forEach(function (s) {
                var opt = el('option', { value: String(s.id), text: s.name });
                if (String(s.id) === item.sub_product_id) opt.selected = true;
                subSel.appendChild(opt);
            });
            subSel.addEventListener('change', function () {
                // Keep the product's own fields; the fields of the old sub product go.
                var keep = {};
                product.fields.forEach(function (f) { if (items[i].specs[f.id] !== undefined) keep[f.id] = items[i].specs[f.id]; });
                items[i].sub_product_id = subSel.value;
                items[i].specs = keep;
                clearErrors(i);
                replaceItem(i, false, 'q-' + i + '-sub');
            });
            subCol = el('div', { class: 'col-md-6' }, [
                el('label', { class: 'form-label', for: 'q-' + i + '-sub', text: T.sub }),
                subSel,
                errorFor('items.' + i + '.sub_product_id')
            ]);
        } else if (product) {
            subCol = el('div', { class: 'col-md-6 d-flex align-items-end' }, [el('p', { class: 'sl-quote__hint mb-2', text: T.noSubs })]);
        }

        // Specifications of this product (+ the chosen sub product), from the database.
        var fields = product ? product.fields.concat(sub ? sub.fields : []) : [];
        var specsRow = null;
        if (fields.length) {
            specsRow = el('div', { class: 'col-12' }, [
                el('p', { class: 'sl-quote__subtitle', text: T.specs }),
                errorFor('items.' + i + '.specs'),
                el('div', { class: 'row g-3' }, fields.map(function (f) { return fieldInput(i, f, item.specs[f.id]); }))
            ]);
        }

        // Quantity and details
        var qty = el('input', { id: 'q-' + i + '-qty', name: 'items[' + i + '][quantity]', type: 'number', min: '1', max: '100000', step: '1', inputmode: 'numeric', required: true, class: 'form-control' + (errors['items.' + i + '.quantity'] ? ' is-invalid' : '') });
        qty.value = item.quantity;
        qty.addEventListener('input', function () { items[i].quantity = qty.value; });

        var details = el('textarea', { id: 'q-' + i + '-details', name: 'items[' + i + '][details]', rows: '2', maxlength: '2000', class: 'form-control' + (errors['items.' + i + '.details'] ? ' is-invalid' : ''), placeholder: T.detailsHint });
        details.value = item.details;
        details.addEventListener('input', function () { items[i].details = details.value; });

        var removeBtn = items.length > 1
            ? el('button', { type: 'button', class: 'btn btn-sm btn-outline-primary sl-quote__remove' }, [el('i', { class: 'bi bi-trash3 me-1', 'aria-hidden': 'true' }), document.createTextNode(T.remove)])
            : null;
        if (removeBtn) {
            removeBtn.addEventListener('click', function () {
                items.splice(i, 1);
                errors = {}; // positions changed: old messages no longer match
                renderAll();
                var first = list.querySelector('select');
                if (first) first.focus();
            });
        }

        return el('div', { class: 'sl-quote__item', role: 'group', 'aria-labelledby': 'q-' + i + '-title' }, [
            el('div', { class: 'sl-quote__item-head' }, [
                el('h4', { id: 'q-' + i + '-title', text: T.item.replace(':n', String(i + 1)) }),
                removeBtn
            ]),
            el('div', { class: 'row g-3' }, [
                productCol,
                subCol,
                specsRow,
                el('div', { class: 'col-md-4 col-lg-3' }, [
                    el('label', { class: 'form-label', for: 'q-' + i + '-qty' }, [document.createTextNode(T.quantity), el('span', { class: 'text-primary', 'aria-hidden': 'true', text: ' *' })]),
                    qty,
                    errorFor('items.' + i + '.quantity')
                ]),
                el('div', { class: 'col-md-8 col-lg-9' }, [
                    el('label', { class: 'form-label', for: 'q-' + i + '-details', text: T.details }),
                    details,
                    errorFor('items.' + i + '.details')
                ])
            ])
        ]);
    }

    function clearErrors(i) {
        Object.keys(errors).forEach(function (k) { if (k.indexOf('items.' + i + '.') === 0) delete errors[k]; });
    }

    function replaceItem(i, focusProduct, focusId) {
        var old = list.children[i];
        var fresh = renderItem(i);
        list.replaceChild(fresh, old);
        var target = document.getElementById(focusId || ('q-' + i + '-product'));
        if (target && (focusProduct || focusId)) target.focus();
    }

    function renderAll() {
        list.textContent = '';
        items.forEach(function (_, i) { list.appendChild(renderItem(i)); });
        var full = items.length >= data.max;
        addBtn.hidden = full;
        if (limitNote) limitNote.hidden = !full;
    }

    addBtn.addEventListener('click', function () {
        if (items.length >= data.max) return;
        items.push(blank());
        renderAll();
        document.getElementById('q-' + (items.length - 1) + '-product').focus();
    });

    // One click sends once (the server also ignores the same form sent twice).
    var sendBtn = document.getElementById('sl-quote-submit');
    var sendHtml = sendBtn ? sendBtn.innerHTML : '';
    window.addEventListener('pageshow', function (e) {
        // Back button: the page comes back from the cache, the button must work again.
        if (e.persisted && sendBtn) {
            delete form.dataset.sending;
            sendBtn.disabled = false;
            sendBtn.innerHTML = sendHtml;
        }
    });
    form.addEventListener('submit', function (e) {
        if (e.defaultPrevented) return;   // e.g. files still uploading (see below)
        var btn = sendBtn;
        if (form.dataset.sending) return;
        form.dataset.sending = '1';
        if (btn) {
            btn.disabled = true;
            btn.textContent = T.sending;
        }
    });

    renderAll();

    /*
     * Attachments: "Add files" can be used several times (each choice adds to the list), every file can
     * be removed, and type / size / count are checked at once. Each file is sent right away in small
     * pieces (route quote.files), so the server's PHP upload limit (often 2 MB) does not matter; the form
     * itself then only carries the ids of the finished files (uploaded_files[]).
     * The server checks everything again (App\Support\QuoteUploads).
     */
    (function files() {
        var box = document.getElementById('sl-quote-files');
        var input = document.getElementById('q-files');
        if (!box || !input || !window.fetch || !window.FormData || !window.crypto || !crypto.getRandomValues) return;

        var maxFiles = parseInt(box.dataset.maxFiles, 10) || 5;
        var fileKb = parseInt(box.dataset.fileKb, 10) || 20480;
        var chunkBytes = (parseInt(box.dataset.chunkKb, 10) || 1024) * 1024;
        var uploadUrl = box.dataset.uploadUrl;
        var listEl = box.querySelector('.sl-quote__file-list');
        var msgEl = box.querySelector('.sl-quote__file-msg');
        var okType = /\.(pdf|jpe?g|png)$/i;
        var files = [];   // {id, name, size, state: 'uploading' | 'done', percent, li, hidden}

        // The files no longer travel with the form.
        input.removeAttribute('name');
        input.classList.add('sl-quote__file-input');
        var addBtn = el('label', { for: 'q-files', class: 'btn btn-outline-primary sl-quote__file-add', tabindex: '0', role: 'button' },
            [el('i', { class: 'bi bi-paperclip me-1', 'aria-hidden': 'true' }), document.createTextNode(T.addFiles)]);
        addBtn.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
        });
        box.insertBefore(addBtn, listEl);

        function newId() {
            var a = new Uint8Array(12);
            crypto.getRandomValues(a);
            return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        }
        function size(bytes) {
            return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
        }
        function say(messages) {
            msgEl.textContent = messages.join(' ');
            msgEl.hidden = !messages.length;
            addBtn.classList.toggle('is-invalid', messages.length > 0);
        }
        function refreshButton() {
            addBtn.hidden = files.length >= maxFiles;
        }
        function setState(f) {
            f.status.textContent = f.state === 'done' ? T.uploaded : T.uploading.replace(':percent', String(f.percent));
            f.li.classList.toggle('is-uploading', f.state !== 'done');
        }
        function drop(f) {
            files = files.filter(function (x) { return x !== f; });
            if (f.hidden) f.hidden.remove();
            f.li.remove();
            f.cancelled = true;
            refreshButton();
        }

        function addRow(f) {
            var remove = el('button', { type: 'button', class: 'btn btn-sm btn-link sl-quote__file-remove', 'aria-label': T.removeFile.replace(':name', f.name) },
                [el('i', { class: 'bi bi-x-lg', 'aria-hidden': 'true' })]);
            remove.addEventListener('click', function () { drop(f); say([]); addBtn.focus(); });
            f.status = el('span', { class: 'sl-quote__file-status' });
            f.li = el('li', {}, [
                el('i', { class: 'bi ' + (/\.pdf$/i.test(f.name) ? 'bi-file-earmark-pdf' : 'bi-file-earmark-image'), 'aria-hidden': 'true' }),
                el('span', { class: 'sl-quote__file-name', text: f.name, title: f.name }),
                el('span', { class: 'sl-quote__hint m-0', text: size(f.size) }),
                f.status,
                remove
            ]);
            listEl.appendChild(f.li);
            setState(f);
        }

        function finished(f) {
            f.state = 'done';
            f.hidden = el('input', { type: 'hidden', name: 'uploaded_files[]', value: f.id });
            box.appendChild(f.hidden);
            setState(f);
        }

        // Sends one file piece by piece; the server answers "done" with the last one.
        function upload(f, file) {
            var total = Math.max(1, Math.ceil(file.size / chunkBytes));
            var index = 0;

            function next() {
                if (f.cancelled) return;
                var body = new FormData();
                body.append('_token', form._token.value);
                body.append('submit_token', form.submit_token.value);
                body.append('file_id', f.id);
                body.append('index', String(index));
                body.append('total', String(total));
                body.append('name', file.name);
                body.append('chunk', file.slice(index * chunkBytes, (index + 1) * chunkBytes), 'part');

                fetch(uploadUrl, { method: 'POST', body: body, credentials: 'same-origin', headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
                    .then(function (res) {
                        return res.json().catch(function () { return {}; }).then(function (json) { return { ok: res.ok, json: json }; });
                    })
                    .then(function (r) {
                        if (f.cancelled) return;
                        if (!r.ok) {
                            var errs = r.json && r.json.errors ? Object.keys(r.json.errors).map(function (k) { return r.json.errors[k][0]; }) : [];
                            throw new Error(errs[0] || T.uploadFailed.replace(':name', file.name));
                        }
                        index++;
                        f.percent = Math.min(100, Math.round(index / total * 100));
                        if (r.json.done) {
                            finished(f);
                        } else {
                            setState(f);
                            next();
                        }
                    })
                    .catch(function (err) {
                        if (f.cancelled) return;
                        drop(f);
                        say([err && err.message ? err.message : T.uploadFailed.replace(':name', file.name)]);
                    });
            }
            next();
        }

        input.addEventListener('change', function () {
            var problems = [];
            Array.prototype.forEach.call(input.files, function (file) {
                var duplicate = files.some(function (f) { return f.name === file.name && f.size === file.size; });
                if (duplicate) return;
                if (!okType.test(file.name)) {
                    problems.push(T.fileType.replace(':name', file.name));
                } else if (file.size > fileKb * 1024) {
                    problems.push(T.fileSize.replace(':name', file.name).replace(':size', T.fileSizeLimit));
                } else if (files.length >= maxFiles) {
                    var countMsg = T.fileCount.replace(':count', String(maxFiles));
                    if (problems.indexOf(countMsg) < 0) problems.push(countMsg);
                } else {
                    var f = { id: newId(), name: file.name, size: file.size, state: 'uploading', percent: 0 };
                    files.push(f);
                    addRow(f);
                    upload(f, file);
                }
            });
            input.value = '';   // the same file can be chosen again after removing it
            say(problems);
            refreshButton();
        });

        // Files already uploaded before a refused send stay in the list.
        (data.uploaded || []).forEach(function (u) {
            var f = { id: u.id, name: u.name, size: u.size, state: 'done', percent: 100 };
            files.push(f);
            addRow(f);
            finished(f);
        });
        refreshButton();

        // Not while files are still on their way (runs before the "sending" handler below).
        form.addEventListener('submit', function (e) {
            if (files.some(function (f) { return f.state !== 'done'; })) {
                e.preventDefault();
                say([T.waitFiles]);
                msgEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }
        }, true);

        // The server's message (after a refused send) stays until the visitor picks files again.
        if (msgEl.textContent.trim()) {
            msgEl.hidden = false;
        }
    })();

    // After a server error, bring the first message into view.
    var firstError = form.querySelector('.is-invalid');
    if (firstError) firstError.focus({ preventScroll: false });

    // Arriving from a product page (#sl-quote-form): pictures above the form finish loading after the
    // browser has jumped to it and push it down, so go to it again once the page has loaded.
    if (!firstError && location.hash === '#sl-quote-form') {
        window.addEventListener('load', function () { form.scrollIntoView({ block: 'start' }); });
    }
})();
