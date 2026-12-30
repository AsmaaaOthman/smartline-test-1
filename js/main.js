(function ($) {
    "use strict";

    // Arabic pages are right-to-left: carousels must scroll the other way.
    var isRtl = document.documentElement.getAttribute('dir') === 'rtl';

    // Sticky Navbar
    $(window).scroll(function () {
        if ($(this).scrollTop() > 40) {
            $('.navbar').addClass('sticky-top');
        } else {
            $('.navbar').removeClass('sticky-top');
        }
    });

    // Spinner
    var spinner = function () {
        setTimeout(function () {
            $('#spinner').removeClass('show');
        }, 1);
    };
    spinner();

    // WOW.js: entrance animations, skipped for visitors who ask for less motion
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion && window.WOW) {
        new WOW().init();
    }

    // Carousel arrows: icons for the eye, words for screen readers
    var arrowLabels = isRtl ? ['السابق', 'التالي'] : ['Previous', 'Next'];
    var carouselArrows = [
        '<i class="bi bi-arrow-left" aria-hidden="true"></i><span class="visually-hidden">' + arrowLabels[0] + '</span>',
        '<i class="bi bi-arrow-right" aria-hidden="true"></i><span class="visually-hidden">' + arrowLabels[1] + '</span>'
    ];

    // Dropdown on mouse hover
    $(document).ready(function () {
        function toggleNavbarMethod() {
            if ($(window).width() > 992) {
                $('.navbar .dropdown').on('mouseover', function () {
                    $('.dropdown-toggle', this).trigger('click');
                }).on('mouseout', function () {
                    $('.dropdown-toggle', this).trigger('click').blur();
                });
            } else {
                $('.navbar .dropdown').off('mouseover').off('mouseout');
            }
        }
        toggleNavbarMethod();
        $(window).resize(toggleNavbarMethod);
    });

    // Back to top button
    $(window).scroll(function () {
        if ($(this).scrollTop() > 100) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });
    $('.back-to-top').click(function () {
        $('html, body').animate({scrollTop: 0}, 1500, 'easeInOutExpo');
        return false;
    });

    // Portfolio isotope and filter (only where the page has a portfolio and the library is loaded)
    var portfolioIsotope = !$.fn.isotope ? $() : $('.portfolio-container').isotope({
        itemSelector: '.portfolio-item',
        layoutMode: 'fitRows'
    });
    $('#portfolio-flter li').on('click', function () {
        $("#portfolio-flter li").removeClass('active');
        $(this).addClass('active');

        portfolioIsotope.isotope({ filter: $(this).data('filter') });
    });
    $('#portfolio-flters li').on('click', function () {
        $("#portfolio-flters li").removeClass('filter-active');
        $(this).addClass('filter-active');

        portfolioIsotope.isotope({ filter: $(this).data('filter') });
    });


    // Gallery carousel
   $(".gallery-carousel").owlCarousel({
        rtl: isRtl,
        autoplay: true,
        smartSpeed: 1000,
        margin: 45,
        dots: false,
        loop: true,
        nav: true,
        navText: carouselArrows,
        responsive: {
            0: { items: 1 },
            768: { items: 2 },
            992: { items: 3 },
            1200: { items: 4 }
        }
    });

   // Project carousel

   // Wide screens (1600px+) show four projects when there are enough to scroll (5 or more).
   $(".project-carousel").each(function () {
       var count = $(this).children().length;
       $(this).owlCarousel({
            rtl: isRtl,
            autoplay: true,
            smartSpeed: 1000,
            margin: 45,
            dots: false,
            loop: true,
            nav: true,
            navText: carouselArrows,
            responsive: {
                0: { items: 1 },
                768: { items: 2 },
                992: { items: 3 },
                1200: { items: 3 },
                1600: { items: count > 4 ? 4 : 3 }
            }
       });
   });

   document.querySelectorAll('a[data-bs-toggle="pill"]').forEach(tab => {
    tab.addEventListener('shown.bs.tab', function (event) {
      document.querySelectorAll('.project-carousel').forEach(carousel => {
        $(carousel).trigger('refresh.owl.carousel');
      });
    });
  });

    // Partner carousel
    $(".partner-carousel").owlCarousel({
        rtl: isRtl,
        autoplay: true,
        smartSpeed: 1000,
        margin: 45,
        dots: false,
        loop: true,
        nav: true,
        navText: carouselArrows,
        responsive: {
            0: { items: 2},
            768: { items: 3 },
            992: { items: 4 },
            1200: { items: 5 }
        }
    });


    // factory carousel
    $(".factory-carousel").owlCarousel({
        rtl: isRtl,
        autoplay: true,
        smartSpeed: 1000,
        margin: 45,
        dots: false,
        loop: true,
        nav: true,
        navText: carouselArrows,
        responsive: {
            0: { items: 1 },
            768: { items: 2 },
            992: { items: 3 },
            1200: { items: 4 }
        }
    });

    // Production carousel
    $(".production-carousel").owlCarousel({
        rtl: isRtl,
        autoplay: true,
        smartSpeed: 1000,
        margin: 45,
        dots: false,
        loop: true,
        nav: true,
        navText: carouselArrows,
        responsive: {
            0: { items: 1 },
            768: { items: 2 },
            992: { items: 3 },
            1200: { items: 4 }
        }
    });

    // Flash messages: stay long enough to read (longer text stays longer), pause while the
    // mouse or keyboard is on them, and can always be closed with ×. Add data-sl-flash-sticky
    // to keep a message (an error, for example) until the visitor closes it.
    $('[data-sl-flash]').not('[data-sl-flash-sticky]').each(function () {
        var el = this;
        var left = Math.min(7000, Math.max(4000, $(el).text().trim().length * 60));
        var timer = null, startedAt = 0;

        function close() {
            if (window.bootstrap && bootstrap.Alert) (bootstrap.Alert.getInstance(el) || new bootstrap.Alert(el)).close();  // Bootstrap 5.0 has no getOrCreateInstance
            else $(el).remove();
        }
        function run() {
            if (timer) return;
            startedAt = Date.now();
            timer = setTimeout(close, Math.max(left, 1500));
        }
        function pause() {
            if (!timer) return;
            clearTimeout(timer);
            timer = null;
            left -= Date.now() - startedAt;
        }

        $(el).on('mouseenter focusin', pause).on('mouseleave focusout', run);
        run();
    });

    // Accessibility: carousel arrows usable with the keyboard (Enter / Space),
    // and the picture viewer's image gets an (empty) alt text.
    $(window).on('load', function () {
        $('.owl-prev, .owl-next').attr({ role: 'button', tabindex: 0 }).on('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $(this).trigger('click'); }
        });
        $('.lb-image').attr('alt', '');
        $('.lb-close').attr({ href: '#', role: 'button', 'aria-label': isRtl ? 'إغلاق' : 'Close' });
        $('.lb-cancel').attr({ href: '#', role: 'button', 'aria-label': isRtl ? 'إلغاء' : 'Cancel' });
    });

    // Home hero scene: the crane animation pauses while the hero is off screen.
    (function () {
        var hero = document.querySelector('.sl-hero');
        if (!hero || !('IntersectionObserver' in window)) return;
        new IntersectionObserver(function (entries) {
            hero.classList.toggle('slh-paused', !entries[0].isIntersecting);
        }).observe(hero);
    })();

})(jQuery);
