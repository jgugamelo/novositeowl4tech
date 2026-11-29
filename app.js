/* ==========================================================================
   OWL4TECH — ENTERPRISE HIGH-TECH MOTION & INTERACTIVITY (VANILLA JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initMobileNav();
    initHeaderScroll();
    initStatsCountUp();
    initContactForms();
    initDemoModal();
    initDynamicNavHighlight();

    // High-Tech Motion & Mouse Reactivity
    initHeroGraphCanvas();
    initHeroTilt();
    initCardSpotlights();
    initScrollReveal();
    initPrecisionCursor();

    if (document.querySelector('.carousel-container')) {
        initEcoCarousel();
    }
    if (document.querySelector('.workbench-tabs')) {
        initWorkbenchGallery();
    }

    // Duplicate client marquee items for seamless infinite scroll
    const sliderTrack = document.querySelector('.slider-track');
    if (sliderTrack) {
        sliderTrack.innerHTML += sliderTrack.innerHTML;
    }
});

/* ==========================================================================
   HEADER SCROLL ELEVATION
   ========================================================================== */
function initHeaderScroll() {
    const header = document.querySelector('.main-header');
    if (!header) return;
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

/* ==========================================================================
   HERO MOUSE-REACTIVE INTELLIGENCE GRAPH CANVAS
   ========================================================================== */
function initHeroGraphCanvas() {
    const canvas = document.querySelector('.hero-graph-canvas');
    if (!canvas) return;
    const hero = canvas.closest('section');
    if (!hero) return;

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let nodes = [];
    const mouse = { x: null, y: null, radius: 190 };

    const resize = () => {
        const rect = hero.getBoundingClientRect();
        width = canvas.width = rect.width;
        height = canvas.height = rect.height;
        const count = Math.min(60, Math.max(28, Math.floor((width * height) / 24000)));
        nodes = Array.from({ length: count }, (_, i) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.45,
            vy: (Math.random() - 0.5) * 0.45,
            r: i % 6 === 0 ? 2.6 : 1.7,
            coral: i % 6 === 0
        }));
    };

    hero.addEventListener('mousemove', (e) => {
        const rect = hero.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
    });

    hero.addEventListener('mouseleave', () => {
        mouse.x = null;
        mouse.y = null;
    });

    window.addEventListener('resize', resize);
    resize();

    const animate = () => {
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            n.x += n.vx;
            n.y += n.vy;

            if (n.x < 0 || n.x > width) n.vx *= -1;
            if (n.y < 0 || n.y > height) n.vy *= -1;

            // Connect node-to-node
            for (let j = i + 1; j < nodes.length; j++) {
                const m = nodes[j];
                const dx = n.x - m.x;
                const dy = n.y - m.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 135) {
                    const alpha = (1 - dist / 135) * 0.22;
                    ctx.strokeStyle = `rgba(96, 165, 250, ${alpha})`;
                    ctx.lineWidth = 0.85;
                    ctx.beginPath();
                    ctx.moveTo(n.x, n.y);
                    ctx.lineTo(m.x, m.y);
                    ctx.stroke();
                }
            }

            // Mouse telemetry attraction & link highlight
            if (mouse.x !== null && mouse.y !== null) {
                const dx = mouse.x - n.x;
                const dy = mouse.y - n.y;
                const dist = Math.hypot(dx, dy);
                if (dist < mouse.radius) {
                    const alpha = (1 - dist / mouse.radius) * 0.55;
                    ctx.strokeStyle = n.coral
                        ? `rgba(255, 85, 68, ${alpha})`
                        : `rgba(40, 115, 255, ${alpha})`;
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.moveTo(n.x, n.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();

                    // Gentle magnetic pull toward pointer
                    n.x += dx * 0.004;
                    n.y += dy * 0.004;
                }
            }

            // Draw node
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fillStyle = n.coral ? 'rgba(255, 85, 68, 0.85)' : 'rgba(147, 197, 253, 0.72)';
            ctx.fill();
        }

        requestAnimationFrame(animate);
    };

    animate();
}

/* ==========================================================================
   HERO 3D SHOWCASE TILT ON MOUSE MOVE
   ========================================================================== */
function initHeroTilt() {
    const hero = document.querySelector('.hero-section, .inner-hero');
    const frame = document.querySelector('.hero-showcase-frame');
    if (!hero || !frame || !window.matchMedia('(pointer: fine)').matches) return;

    hero.addEventListener('mousemove', (e) => {
        const rect = hero.getBoundingClientRect();
        const xNorm = (e.clientX - rect.left) / rect.width - 0.5;
        const yNorm = (e.clientY - rect.top) / rect.height - 0.5;
        const rotY = xNorm * 9;
        const rotX = -yNorm * 7;
        frame.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    });

    hero.addEventListener('mouseleave', () => {
        frame.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
}

/* ==========================================================================
   MOUSE-TRACKING SPOTLIGHT ON CARDS
   ========================================================================== */
function initCardSpotlights() {
    const cards = document.querySelectorAll(
        '.solution-card, .service-card, .feature-box-card, .partner-card, .diff-card, .case-card'
    );
    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        });
    });
}

/* ==========================================================================
   SCROLL-TRIGGERED CHOREOGRAPHED MOTION REVEAL
   ========================================================================== */
function initScrollReveal() {
    const targets = document.querySelectorAll(
        '.solution-card, .service-card, .feature-box-card, .partner-card, .diff-card, .diff-command-panel, .team-card, .case-card, .eco-pipeline'
    );
    if (!targets.length) return;

    targets.forEach((el, idx) => {
        el.classList.add('reveal-item');
        el.style.transitionDelay = `${(idx % 4) * 70}ms`;
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    targets.forEach(el => observer.observe(el));
}

/* ==========================================================================
   PRECISION TECH CURSOR RETICLE (DESKTOP ONLY)
   ========================================================================== */
function initPrecisionCursor() {
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const ring = document.createElement('div');
    ring.className = 'tech-cursor-ring';
    const dot = document.createElement('div');
    dot.className = 'tech-cursor-dot';
    document.body.appendChild(ring);
    document.body.appendChild(dot);

    let targetX = -100, targetY = -100;
    let ringX = -100, ringY = -100;

    window.addEventListener('mousemove', (e) => {
        targetX = e.clientX;
        targetY = e.clientY;
        dot.style.transform = `translate3d(${targetX - 2.5}px, ${targetY - 2.5}px, 0)`;
    }, { passive: true });

    const interactiveSelector = 'a, button, .solution-card, .service-card, .workbench-tab, .diff-card, input, textarea, select';
    document.addEventListener('mouseover', (e) => {
        if (e.target.closest(interactiveSelector)) {
            ring.classList.add('active');
        }
    });
    document.addEventListener('mouseout', (e) => {
        if (e.target.closest(interactiveSelector)) {
            ring.classList.remove('active');
        }
    });

    const loop = () => {
        ringX += (targetX - ringX) * 0.16;
        ringY += (targetY - ringY) * 0.16;
        const offset = ring.classList.contains('active') ? 22 : 15;
        ring.style.transform = `translate3d(${ringX - offset}px, ${ringY - offset}px, 0)`;
        requestAnimationFrame(loop);
    };
    loop();
}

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
   ANALYST'S NOTEBOOK INTERACTIVE WORKBENCH GALLERY
   ========================================================================== */
function initWorkbenchGallery() {
    const tabs = document.querySelectorAll('.workbench-tab');
    const imgEl = document.getElementById('workbench-img');
    const videoEl = document.getElementById('workbench-video');
    const pathEl = document.getElementById('workbench-path');
    const hud1 = document.getElementById('hud-val-1');
    const hud2 = document.getElementById('hud-val-2');
    const hud3 = document.getElementById('hud-val-3');

    if (!tabs.length || !imgEl) return;

    const modules = [
        {
            type: 'image',
            src: 'assets/i2/anb-darkmode.png',
            path: 'i2 ANB // MÓDULO: ANÁLISE DE VÍNCULOS',
            hud: ['Grafos & Associações', 'Dark Mode v10', 'Pathfinding Automático']
        },
        {
            type: 'video',
            src: 'assets/video/analyst-demo.mp4',
            path: 'i2 ANB // MÓDULO: OPERAÇÃO EM TEMPO REAL',
            hud: ['Fluxo Investigativo', 'Correlação Instantânea', 'Análise Evidencial']
        },
        {
            type: 'image',
            src: 'assets/i2/battle-room.jpg',
            path: 'i2 ANB // MÓDULO: GEOESPACIAL & DEFESA',
            hud: ['Plotagem Territorial', 'ERBs & Deslocamentos', 'Comando Operacional']
        },
        {
            type: 'image',
            src: 'assets/i2/anb-screenshot.png',
            path: 'i2 ANB // MÓDULO: REDE SOCIAL (SNA) & IA',
            hud: ['Centralidade & Líderes', 'Filtros Dinâmicos', 'Integração ECO + OSINT']
        }
    ];

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const mod = modules[index % modules.length];
            if (pathEl) pathEl.textContent = mod.path;
            if (hud1) hud1.textContent = mod.hud[0];
            if (hud2) hud2.textContent = mod.hud[1];
            if (hud3) hud3.textContent = mod.hud[2];

            if (mod.type === 'video' && videoEl) {
                imgEl.style.opacity = '0';
                videoEl.style.display = 'block';
                videoEl.play().catch(() => {});
            } else {
                if (videoEl) {
                    videoEl.pause();
                    videoEl.style.display = 'none';
                }
                imgEl.style.opacity = '0.25';
                setTimeout(() => {
                    imgEl.setAttribute('src', mod.src);
                    imgEl.style.opacity = '1';
                }, 150);
            }
        });
    });
}
