/* ==========================================================================
   OWL4TECH — ENTERPRISE INTERACTIVITY (VANILLA JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initMobileNav();
    initStatsCountUp();
    initContactForms();
    initDemoModal();
    initDynamicNavHighlight();

    if (document.querySelector('.carousel-container')) {
        initEcoCarousel();
    }
    if (document.querySelector('.gallery-details-list')) {
        initGalleryTabs();
    }

    // Duplicate client marquee items for seamless infinite scroll
    const sliderTrack = document.querySelector('.slider-track');
    if (sliderTrack) {
        sliderTrack.innerHTML += sliderTrack.innerHTML;
    }
});

/* ==========================================================================
   MOBILE NAVIGATION DRAWER
   ========================================================================== */
function initMobileNav() {
    const mobileToggle = document.querySelector('.mobile-nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (!mobileToggle || !navMenu) return;

    const resetBars = () => {
        const spans = mobileToggle.querySelectorAll('span');
        spans[0].style.transform = 'none';
        spans[1].style.opacity = '1';
        spans[2].style.transform = 'none';
    };

    mobileToggle.addEventListener('click', () => {
        navMenu.classList.toggle('open');
        const spans = mobileToggle.querySelectorAll('span');
        if (navMenu.classList.contains('open')) {
            spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
            spans[1].style.opacity = '0';
            spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
        } else {
            resetBars();
        }
    });

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (navMenu.classList.contains('open')) {
                navMenu.classList.remove('open');
                resetBars();
            }
        });
    });
}

/* ==========================================================================
   STATS COUNTER ANIMATION
   ========================================================================== */
function initStatsCountUp() {
    const statsSection = document.querySelector('.stats-section');
    if (!statsSection) return;

    const statNumbers = document.querySelectorAll('.stat-number');
    let animated = false;

    const countUp = (element) => {
        const target = parseInt(element.getAttribute('data-target'), 10);
        const duration = 1600;
        const stepTime = 25;
        const totalSteps = duration / stepTime;
        let currentStep = 0;

        const format = (val) => (target >= 2000 ? val.toLocaleString('pt-BR') : val) + '+';

        const timer = setInterval(() => {
            currentStep++;
            const progress = currentStep / totalSteps;
            const eased = progress * (2 - progress);
            element.textContent = format(Math.floor(eased * target));

            if (currentStep >= totalSteps) {
                clearInterval(timer);
                element.textContent = format(target);
            }
        }, stepTime);
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !animated) {
                statNumbers.forEach(countUp);
                animated = true;
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });

    observer.observe(statsSection);
}

/* ==========================================================================
   SCROLL-SPY NAVIGATION HIGHLIGHT
   ========================================================================== */
function initDynamicNavHighlight() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    if (!sections.length || !navLinks.length) return;

    window.addEventListener('scroll', () => {
        let currentSectionId = '';
        const scrollPosition = window.scrollY + 180;

        sections.forEach(section => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            if (scrollPosition >= top && scrollPosition < top + height) {
                currentSectionId = section.getAttribute('id');
            }
        });

        if (currentSectionId) {
            navLinks.forEach(link => {
                const href = link.getAttribute('href');
                if (href === `#${currentSectionId}` || href === `index.html#${currentSectionId}`) {
                    navLinks.forEach(l => l.classList.remove('active'));
                    link.classList.add('active');
                }
            });
        }
    });
}

/* ==========================================================================
   DEMO MODAL SCHEDULER
   ========================================================================== */
function initDemoModal() {
    const modalOverlay = document.getElementById('demo-modal');
    const closeBtn = document.querySelector('.modal-close-btn');
    const triggerButtons = document.querySelectorAll('.btn-trigger-demo');
    const form = document.getElementById('modal-demo-form');

    if (!modalOverlay) return;

    triggerButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            modalOverlay.classList.add('open');
            document.body.style.overflow = 'hidden';
        });
    });

    const closeModal = () => {
        modalOverlay.classList.remove('open');
        document.body.style.overflow = '';
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalOverlay.classList.contains('open')) {
            closeModal();
        }
    });

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitBtn = form.querySelector('button[type="submit"]');
            submitBtn.textContent = 'Enviando solicitação...';
            submitBtn.disabled = true;

            setTimeout(() => {
                form.innerHTML = `
                    <div style="text-align: center; padding: 1.5rem 0;">
                        <h3 class="form-title" style="margin-bottom: 0.75rem;">Demonstração Solicitada</h3>
                        <p style="color: var(--text-body-dark); margin-bottom: 1.5rem; font-size: 0.94rem;">
                            Obrigado pelo contato. Nossa equipe técnica entrará em contato em breve para agendar a apresentação personalizada.
                        </p>
                        <button type="button" class="btn btn-primary" onclick="location.reload()">Fechar</button>
                    </div>
                `;
            }, 900);
        });
    }
}

/* ==========================================================================
   HOME CONTACT FORM
   ========================================================================== */
function initContactForms() {
    const contactForm = document.getElementById('home-contact-form');
    if (!contactForm) return;

    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        submitBtn.textContent = 'Enviando...';
        submitBtn.disabled = true;

        setTimeout(() => {
            contactForm.innerHTML = `
                <div style="text-align: center; padding: 2.5rem 1rem;">
                    <h4 style="font-family: var(--font-heading); font-size: 1.35rem; color: var(--navy-800); margin-bottom: 0.5rem;">
                        Mensagem Recebida
                    </h4>
                    <p style="color: var(--text-body-dark); font-size: 0.94rem;">
                        Agradecemos o contato. Um especialista da OWL4TECH responderá ao seu e-mail corporativo em breve.
                    </p>
                </div>
            `;
        }, 900);
    });
}

/* ==========================================================================
   ECO CASE STUDY CAROUSEL
   ========================================================================== */
function initEcoCarousel() {
    const slides = document.querySelectorAll('.carousel-slide-item');
    const dotsContainer = document.querySelector('.carousel-dots');
    const prevBtn = document.querySelector('.carousel-nav-btn.prev');
    const nextBtn = document.querySelector('.carousel-nav-btn.next');

    if (!slides.length || !dotsContainer) return;

    let currentSlide = 0;
    const totalSlides = slides.length;

    dotsContainer.innerHTML = '';
    slides.forEach((_, idx) => {
        const dot = document.createElement('div');
        dot.classList.add('carousel-dot');
        if (idx === 0) dot.classList.add('active');
        dot.addEventListener('click', () => {
            currentSlide = idx;
            updateSliderUI();
            resetTimer();
        });
        dotsContainer.appendChild(dot);
    });

    const dots = document.querySelectorAll('.carousel-dot');

    const updateSliderUI = () => {
        slides.forEach((slide, idx) => {
            slide.classList.toggle('active', idx === currentSlide);
            dots[idx].classList.toggle('active', idx === currentSlide);
        });
    };

    const nextSlide = () => {
        currentSlide = (currentSlide + 1) % totalSlides;
        updateSliderUI();
    };

    const prevSlide = () => {
        currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
        updateSliderUI();
    };

    let autoRotate = setInterval(nextSlide, 7000);
    const resetTimer = () => {
        clearInterval(autoRotate);
        autoRotate = setInterval(nextSlide, 7000);
    };

    if (nextBtn) nextBtn.addEventListener('click', () => { nextSlide(); resetTimer(); });
    if (prevBtn) prevBtn.addEventListener('click', () => { prevSlide(); resetTimer(); });
}

/* ==========================================================================
   ANALYST'S NOTEBOOK GALLERY TABS
   ========================================================================== */
function initGalleryTabs() {
    const tabItems = document.querySelectorAll('.gallery-detail-item');
    const galleryImage = document.getElementById('gallery-screenshot');

    if (!tabItems.length || !galleryImage) return;

    const images = [
        'assets/i2/anb-darkmode.png',
        'assets/i2/anb-screenshot.png',
        'assets/i2/anb-darkmode.png',
        'assets/i2/battle-room.jpg'
    ];

    tabItems.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            tabItems.forEach(item => item.classList.remove('active'));
            tab.classList.add('active');

            const nextSrc = images[index % images.length];
            if (galleryImage.getAttribute('src') !== nextSrc) {
                galleryImage.style.opacity = '0.35';
                setTimeout(() => {
                    galleryImage.setAttribute('src', nextSrc);
                    galleryImage.style.opacity = '1';
                }, 180);
            }
        });
    });
}
