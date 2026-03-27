
/**
 * Smart fetch with fallback to local JSON files if API fails
 */
async function smartFetch(apiUrl, fallbackPath) {
    try {
        const response = await fetch(apiUrl + "?v=" + new Date().getTime());
        if (!response.ok) throw new Error("API failed");
        return await response.json();
    } catch (e) {
        console.warn(`⚠️ API ${apiUrl} failed, falling back to ${fallbackPath}`);
        try {
            const fbRes = await fetch(fallbackPath + "?v=" + new Date().getTime());
            if (!fbRes.ok) throw new Error("Fallback failed");
            return await fbRes.json();
        } catch (err) {
            console.error(`❌ Both API and Fallback failed for ${apiUrl}`, err);
            return [];
        }
    }
}

/**
 * Fetches and applies global site settings
 */
async function applySettings() {
    try {
        const settings = await smartFetch('/api/settings', 'data/settings.json');


        // 1. Meta Tags (SEO)
        if (settings.seo) {
            if (settings.seo.default_title && !window.location.pathname.includes('journal') && !window.location.pathname.includes('article') && !window.location.pathname.includes('page')) {
                document.title = settings.seo.default_title;
            }
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc && settings.seo.default_description) {
                metaDesc.setAttribute('content', settings.seo.default_description);
            }
        }

        // 2. About Section
        const elAboutImg = document.getElementById('dynamic-about-image');
        if (elAboutImg && settings.about_image) elAboutImg.src = settings.about_image;

        const elStatBrands = document.getElementById('dynamic-stat-brands');
        if (elStatBrands && settings.stat_brands) elStatBrands.innerText = settings.stat_brands;

        const elStatYears = document.getElementById('dynamic-stat-years');
        if (elStatYears && settings.stat_years) elStatYears.innerText = settings.stat_years;

        // 3. Contact & Maps
        const elAddress = document.getElementById('dynamic-contact-address');
        if (elAddress && settings.contact_address) elAddress.innerHTML = settings.contact_address; // Use innerHTML to allow <br>

        const elPhone = document.getElementById('dynamic-contact-phone');
        if (elPhone && settings.contact_phone) elPhone.innerText = settings.contact_phone;

        const elEmail = document.getElementById('dynamic-contact-email');
        if (elEmail && settings.contact_email) elEmail.innerText = settings.contact_email;

        const elMap = document.getElementById('dynamic-map-url');
        if (elMap && settings.map_url) elMap.src = settings.map_url;

        // 4. Social Links
        if (settings.social_links) {
            if (settings.social_links.instagram) {
                document.querySelectorAll('.dynamic-social-ig').forEach(el => el.href = settings.social_links.instagram);
            }
            if (settings.social_links.whatsapp) {
                document.querySelectorAll('.dynamic-social-wa').forEach(el => el.href = settings.social_links.whatsapp);
            }
            if (settings.social_links.linkedin) {
                document.querySelectorAll('.dynamic-social-in').forEach(el => el.href = settings.social_links.linkedin);
            }
            if (settings.social_links.behance) {
                document.querySelectorAll('.dynamic-social-be').forEach(el => el.href = settings.social_links.behance);
            }
        }

        // 5. Footer Text
        const currentYear = new Date().getFullYear();
        const fallbackText = `&copy; ${currentYear} ${settings.site_name || 'La Casa Agency'}. All Rights Reserved.`;
        const footerText = settings.footer_text ? settings.footer_text.replace('{year}', currentYear) : fallbackText;
        document.querySelectorAll('.dynamic-footer-text').forEach(el => el.innerHTML = footerText);

    } catch (error) {
        console.error('❌ Error applying settings:', error);
    }
}

/**
 * Fetches and renders menu from api
 */
async function loadDynamicMenu() {
    try {
        const menuData = await smartFetch('/api/menu', 'data/menu.json');

        
        const currentLang = document.documentElement.lang || 'en';
        const navLinksContainers = document.querySelectorAll('.nav-links');
        
        const currentPath = window.location.pathname.split('/').pop() || 'index.html';
        const currentHash = window.location.hash;
        
        navLinksContainers.forEach(container => {
            container.innerHTML = menuData.map(m => {
                const label = m[`label_${currentLang}`] || m.label || '';
                
                // Determine if active
                let isActive = false;
                if (m.url === currentPath + currentHash) isActive = true;
                if (m.url === currentPath && !currentHash && !m.url.includes('#')) isActive = true;
                if (m.url === 'index.html' && currentPath === '') isActive = true;

                const activeStyle = isActive ? 'class="active" style="color:var(--brand-color, #D4AF37);"' : '';
                return `<li><a href="${m.url}" ${activeStyle}>${label}</a></li>`;
            }).join('');
        });
    } catch (error) {
        console.log('Using default static menu');
    }
}

/**
 * Fetches and renders services from services.json
 */
async function renderServices() {
    const container = document.getElementById('services-grid');
    if (!container) return;

    try {
        const services = await smartFetch('/api/services', 'js/services.json');

        const currentLang = document.documentElement.lang || 'en';

        container.innerHTML = '';

        services.forEach(service => {
            const title = service[`title_${currentLang}`] || service.title_en;
            const desc = service[`desc_${currentLang}`] || service.desc_en;

            const serviceHTML = `
                <div class="service-card glass hover-lift animate-on-scroll">
                    <div class="icon-box">
                        <i class="${service.icon}"></i>
                    </div>
                    <div class="service-category">${service.category}</div>
                    <h3>${title}</h3>
                    <p>${desc}</p>
                </div>
            `;
            container.innerHTML += serviceHTML;
        });

        if (window.scrollObserver) {
            container.querySelectorAll('.animate-on-scroll').forEach(el => {
                window.scrollObserver.observe(el);
            });
        }
    } catch (error) {
        console.error('❌ Error loading services:', error);
    }
}

/**
 * Fetches and renders projects as a 3D Showcase
 */
async function renderPortfolio() {
    try {
        let displayList = await smartFetch('/api/masterpieces', 'data/masterpieces.json');

        // Fallback or Empty check
        if (!displayList || displayList.length === 0) {
            displayList = await smartFetch('/api/case-studies', 'js/projects.json');
            displayList = displayList.slice(0, 5);
        }


        const track = document.getElementById('showcase-track');
        const nav = document.getElementById('showcase-nav');
        if (!track) return;

        track.innerHTML = displayList.map((p, idx) => `
            <div class="showcase-item ${idx === 0 ? 'active' : (idx === 1 ? 'next' : '')}" data-index="${idx}">
                <img src="${p.image || (p.media ? p.media[0] : '')}" alt="${p.title}" onerror="this.src='https://images.unsplash.com/photo-1492691523567-30750375806c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'">
                <div class="showcase-content">
                    <span>${p.category}</span>
                    <h3>${p.title}</h3>
                    <a href="${p.url || '#'}" class="btn-link" style="color:white; font-size:12px;">READ MORE <i class="fas fa-plus"></i></a>
                </div>
            </div>
        `).join('');

        if (nav) {
            nav.innerHTML = displayList.map((_, idx) => `
                <div class="nav-dot ${idx === 0 ? 'active' : ''}" onclick="gotoShowcase(${idx})"></div>
            `).join('');
        }

        // Add Click events
        document.querySelectorAll('.showcase-item').forEach(item => {
            item.onclick = (e) => {
                const idx = parseInt(item.getAttribute('data-index'));
                gotoShowcase(idx);
            };
        });

        window.currentShowcaseIndex = 0;
        window.showcaseLength = displayList.length;

        // Auto rotation
        if (window.showcaseInterval) clearInterval(window.showcaseInterval);
        window.showcaseInterval = setInterval(() => {
            if (window.showcaseLength > 0) {
                let next = (window.currentShowcaseIndex + 1) % window.showcaseLength;
                gotoShowcase(next);
            }
        }, 5000);

    } catch (error) {
        console.error('❌ Error rendering showcase:', error);
    }
}

window.gotoShowcase = function (index) {
    const items = document.querySelectorAll('.showcase-item');
    const dots = document.querySelectorAll('.nav-dot');
    window.currentShowcaseIndex = index;

    if (!items.length) return;

    items.forEach((item, i) => {
        item.className = 'showcase-item';
        if (i === index) item.classList.add('active');
        else if (i === (index - 1 + items.length) % items.length) item.classList.add('prev');
        else if (i === (index + 1) % items.length) item.classList.add('next');
        else if (i < index) item.classList.add('far-prev');
        else item.classList.add('far-next');
    });

    dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
    });

    // Reset Interval on manual click
    if (window.showcaseInterval) {
        clearInterval(window.showcaseInterval);
        window.showcaseInterval = setInterval(() => {
            if (window.showcaseLength > 0) {
                let next = (window.currentShowcaseIndex + 1) % window.showcaseLength;
                gotoShowcase(next);
            }
        }, 5000);
    }
};

/**
 * Fetches and renders articles from posts.json
 */
async function renderArticles(limit) {
    const container = document.getElementById('journal-container') || document.getElementById('blog-container');
    if (!container) return;

    try {
        let rawData = await smartFetch('/api/posts', 'js/posts.json');
        
        // Ensure we have an array, supporting both { posts: [] } and []
        let posts = Array.isArray(rawData) ? rawData : (rawData.posts || []);

        // Inject original array index as ID for routing (since backend uses index)
        posts = posts.map((p, idx) => ({ ...p, id: p.id !== undefined ? p.id : idx }));

        // Filter: only show posts with title and Published status
        posts = posts.filter(p => p.title && (p.status === 'Published' || !p.status));

        if (posts.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:3rem;">Aucun article publié pour le moment.</p>';
            return;
        }

        // Sort by date (newest first)
        posts.sort((a, b) => {
            const dateA = a.date ? new Date(a.date) : new Date(0);
            const dateB = b.date ? new Date(b.date) : new Date(0);
            return dateB - dateA;
        });

        function renderGrid(postList) {
            const isSlider = container.id === 'blog-container';
            
            container.innerHTML = postList.map(post => {
                const dateStr = post.date ? new Date(post.date).toLocaleDateString(document.documentElement.lang || 'en', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
                const url = `article.html?id=${post.id !== undefined ? post.id : ''}`;
                
                if (isSlider) {
                    // FRMF News Slider Style
                    return `
                        <a href="${url}" class="blog-card-frmf animate-on-scroll">
                            <div class="blog-card-meta">${dateStr}</div>
                            <h3 class="blog-card-title">${post.title}</h3>
                            <div class="blog-card-image-wrap">
                                <img src="${post.image}" alt="${post.title}" onerror="this.src='https://images.unsplash.com/photo-1499750310107-5fef28a66643?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'">
                            </div>
                        </a>
                    `;
                }

                // Default Journal Grid Style
                const textPreview = (post.content || '').replace(/<[^>]*>?/gm, '').substring(0, 120);
                return `
                    <article class="blog-card glass hover-lift animate-on-scroll">
                        <div class="blog-image">
                            <a href="${url}">
                                <img src="${post.image}" alt="${post.title}" onerror="this.src='https://images.unsplash.com/photo-1499750310107-5fef28a66643?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'">
                            </a>
                            <span class="blog-category">${post.category || 'News'}</span>
                        </div>
                        <div class="blog-content">
                            <div class="blog-meta">
                                <span><i class="fas fa-calendar"></i> ${dateStr}</span>
                            </div>
                            <h3><a href="${url}" style="color:inherit; text-decoration:none;">${post.title}</a></h3>
                            <p>${textPreview}...</p>
                            <a href="${url}" class="read-more">Read More <i class="fas fa-arrow-right"></i></a>
                        </div>
                    </article>
                `;
            }).join('');
        }

        function setupFilters(allPosts) {
            const filterContainer = document.getElementById('journal-filter');
            if(!filterContainer) return;
            
            const categories = new Set();
            allPosts.forEach(p => { if (p.category) categories.add(p.category); });
            
            categories.forEach(cat => {
                filterContainer.innerHTML += `<button class="filter-btn" data-filter="${cat}">${cat}</button>`;
            });
            
            filterContainer.querySelectorAll('.filter-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    filterContainer.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const f = btn.getAttribute('data-filter');
                    const filtered = f === 'all' ? allPosts : allPosts.filter(p => p.category === f);
                    renderGrid(filtered);
                });
            });
        }

        if (limit) {
            renderGrid(posts.slice(0, limit));
        } else {
            renderGrid(posts);
            setupFilters(posts);
        }

        if (window.scrollObserver) {
            container.querySelectorAll('.animate-on-scroll').forEach(el => {
                window.scrollObserver.observe(el);
            });
        }
    } catch (error) {
        console.error('❌ Error loading articles:', error);
        container.innerHTML = '<p style="text-align:center; color:var(--danger); padding:3rem;">Failed to load articles. Please try again later.</p>';
    }
}

function getYouTubeId(url) {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

async function renderLatestProjects() {
    const container = document.getElementById('latest-projects-grid');
    if (!container) return;

    try {
        let allProjects = await smartFetch('/api/case-studies', 'js/projects.json');
        if (!allProjects || allProjects.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:var(--text-muted); width:100%; padding:3rem;">No projects found.</p>';
            return;
        }

        // Prioritize projects that were manually pinned/featured in the dashboard
        let projectsToShow = allProjects.filter(p => p.featured);
        
        // If nothing pinned, just show the last 3 added
        if (projectsToShow.length === 0) projectsToShow = allProjects;

        projectsToShow = projectsToShow.slice(0, 3);

        
        container.innerHTML = projectsToShow.map(p => {
            const ytId = getYouTubeId(p.youtubeUrl);
            const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : (p.image || (p.media && p.media[0]) || '');
            const title = p.title || p.title_en || 'Project';
            const description = p.description || p.service || p.category || '';
            
            return `
                <div class="project-card hover-lift animate-on-scroll">

                    <div class="project-thumbnail" onclick="playInlineVideo(this, '${p.youtubeUrl || ''}', '${p.id}')">
                        <img src="${thumb}" alt="${title}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1492691523567-30750375806c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'">
                        <div class="play-overlay"><i class="fas fa-play"></i></div>
                    </div>
                    <div class="project-info">
                        <h3>${title}</h3>
                        <p>${description}</p>
                    </div>
                </div>
            `;

        }).join('');

        if (window.scrollObserver) {
            container.querySelectorAll('.animate-on-scroll').forEach(el => {
                window.scrollObserver.observe(el);
            });
        }
    } catch (error) {
        console.error('❌ Error rendering latest projects:', error);
    }
}

window.playInlineVideo = function(containerElement, url, id) {
    const ytId = getYouTubeId(url);
    if (!ytId) {
        window.location.href = `projects.html`;
        return;
    }

    containerElement.innerHTML = `<iframe style="position:absolute; top:0; left:0; width:100%; height:100%; border-radius:12px 12px 0 0;" src="https://www.youtube.com/embed/${ytId}?autoplay=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    containerElement.onclick = null;
    containerElement.style.cursor = 'default';
};

window.openVideoModal = function(url, id) {
    const ytId = getYouTubeId(url);
    if (!ytId) {
        window.location.href = `projects.html`;
        return;
    }

    let modal = document.getElementById('video-modal');
    if (!modal) {
        const modalHtml = `
            <div id="video-modal" class="modal-overlay" style="display:flex; z-index:99999;">
                <div class="modal-box" style="background:transparent; border:none; padding:0; width:90%; max-width:1000px; box-shadow:none;">
                    <button class="close-btn" style="top:-40px; right:0; color:white; font-size:2rem;" onclick="closeVideoModal()"><i class="fas fa-times"></i></button>
                    <div class="video-container" id="video-iframe-container" style="position:relative; padding-bottom:56.25%; height:0; overflow:hidden; border-radius:12px; border: 1px solid var(--gold);">
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        modal = document.getElementById('video-modal');
    } else {
        modal.style.display = 'flex';
    }
    
    document.getElementById('video-iframe-container').innerHTML = `<iframe style="position:absolute; top:0; left:0; width:100%; height:100%;" src="https://www.youtube.com/embed/${ytId}?autoplay=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
}

window.closeVideoModal = function() {
    const modal = document.getElementById('video-modal');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('video-iframe-container').innerHTML = '';
    }
};

// --- Hero Image Sequence Animation ---
const canvas = document.getElementById('hero-sequence');
if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
        const frameCount = 80;
        const images = [];
        let currentFrame = 0;
        let imagesLoaded = 0;

        function resizeCanvas() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        for (let i = 0; i < frameCount; i++) {
            const img = new Image();
            const frameNumber = String(i).padStart(3, '0');
            img.src = `hero section/I_want_to_202602041527_mvupv_${frameNumber}.jpg`;
            img.onload = () => {
                imagesLoaded++;
                if (imagesLoaded === frameCount) animateSequence();
            };
            images[i] = img;
        }

        function drawFrame(index) {
            if (images[index] && images[index].complete) {
                const img = images[index];
                const imgRatio = img.width / img.height;
                const canvasRatio = canvas.width / canvas.height;
                let drawWidth, drawHeight, offsetX, offsetY;
                if (imgRatio > canvasRatio) {
                    drawHeight = canvas.height;
                    drawWidth = drawHeight * imgRatio;
                    offsetX = (canvas.width - drawWidth) / 2;
                    offsetY = 0;
                } else {
                    drawWidth = canvas.width;
                    drawHeight = drawWidth / imgRatio;
                    offsetX = 0;
                    offsetY = (canvas.height - drawHeight) / 2;
                }
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
            }
        }

        function animateSequence() {
            function loop() {
                drawFrame(currentFrame);
                currentFrame = (currentFrame + 1) % frameCount;
                setTimeout(() => requestAnimationFrame(loop), 1000 / 30);
            }
            loop();
        }
    }
}

/**
 * Handles the contact form submission
 */
window.submitContactForm = async function(e) {
    e.preventDefault();
    const form = document.getElementById('contact-form');
    if (!form) return;

    const inputs = form.querySelectorAll('input, textarea, select');
    const data = {
        name: inputs[0]?.value || '',
        email: inputs[1]?.value || '',
        interest: inputs[2]?.value || '',
        message: inputs[3]?.value || '',
        date: new Date().toISOString(),
        status: 'New'
    };

    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    btn.disabled = true;

    try {
        const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            btn.innerHTML = '<i class="fas fa-check"></i> Message Sent!';
            btn.style.background = 'green';
            form.reset();
            setTimeout(() => {
                btn.innerHTML = originalText;
                btn.style.background = '';
                btn.disabled = false;
            }, 3000);
        } else {
            throw new Error('Server error');
        }
    } catch (err) {
        btn.innerHTML = '<i class="fas fa-exclamation"></i> Error, try again';
        btn.style.background = 'crimson';
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.background = '';
            btn.disabled = false;
        }, 3000);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Nav Scroll
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        const handleScroll = () => {
            if (window.scrollY > 50) navbar.classList.add('scrolled');
            else navbar.classList.remove('scrolled');
        };
        window.addEventListener('scroll', handleScroll);
        handleScroll();
    }

    // Mobile Menu
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');
    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            hamburger.classList.toggle('active');
        });
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                hamburger.classList.remove('active');
            });
        });
    }

    // Intersection Observer
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    window.scrollObserver = observer;

    const animatedElements = document.querySelectorAll('.service-card, .portfolio-item, .section-title, .about-section .col-text, .about-section .col-image, .testimonial-card, .blog-card');
    animatedElements.forEach(el => {
        el.classList.add('animate-on-scroll');
        observer.observe(el);
    });

    // Cursor Glow
    const cursor = document.querySelector('.cursor-glow');
    if (cursor) {
        document.addEventListener('mousemove', (e) => {
            cursor.style.left = e.clientX + 'px';
            cursor.style.top = e.clientY + 'px';
        });
    }

    // Translation Logic
    let translations = {};

    // Load translations
    fetch(`js/translations.json?v=${new Date().getTime()}`)
        .then(response => response.json())
        .then(data => {
            translations = data;
            // Initialize with default or saved language
            const savedLang = localStorage.getItem('site_lang') || 'en';
            updateLanguage(savedLang);
        })
        .catch(err => console.error('Error loading translations:', err));

    function updateLanguage(lang) {
        document.documentElement.lang = lang;
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            if (translations[lang][key]) {
                if (translations[lang][key].includes('<')) element.innerHTML = translations[lang][key];
                else element.innerText = translations[lang][key];
            }
        });
        if (lang === 'ar') {
            document.documentElement.setAttribute('dir', 'rtl');
            document.body.classList.add('rtl');
        } else {
            document.documentElement.setAttribute('dir', 'ltr');
            document.body.classList.remove('rtl');
        }
        renderServices();
        loadDynamicMenu();
    }

    const langOptions = document.querySelectorAll('.lang-switch span');
    langOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            langOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            updateLanguage(opt.getAttribute('data-lang'));
        });
    });

    // Initial Render
    applySettings();
    loadDynamicMenu();
    renderServices();
    renderPortfolio();
    renderLatestProjects();
    loadDynamicPartners(); // <--- Dynamic Marquee
    if (document.getElementById('journal-container')) renderArticles();
    else if (document.getElementById('blog-container')) {
        renderArticles(5);
        initDragToScroll(document.getElementById('blog-container'));
    }
});

/**
 * Enables mouse drag-to-scroll on a container
 */
function initDragToScroll(container) {
    if (!container) return;
    let isDown = false;
    let startX;
    let scrollLeft;

    container.addEventListener('mousedown', (e) => {
        isDown = true;
        container.classList.add('active-drag');
        startX = e.pageX - container.offsetLeft;
        scrollLeft = container.scrollLeft;
    });
    container.addEventListener('mouseleave', () => {
        isDown = false;
        container.classList.remove('active-drag');
    });
    container.addEventListener('mouseup', () => {
        isDown = false;
        container.classList.remove('active-drag');
    });
    container.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - container.offsetLeft;
        const walk = (x - startX) * 2; //scroll-fast
        container.scrollLeft = scrollLeft - walk;
    });
}

/**
 * Fetches and renders Partners Marquee from api/json
 */
async function loadDynamicPartners() {
    try {
        const row1 = document.getElementById('marquee-row-1');
        const row2 = document.getElementById('marquee-row-2');
        const row3 = document.getElementById('marquee-row-3');
        if (!row1) return; // Exit if not on homepage

        const partners = await smartFetch('/api/partners', 'data/partners.json') || [];
        if (partners.length === 0) return;

        const renderRow = (el, animClass, list) => {
            if (!el) return;
            // Repeat list if too short to fill screen width
            let displayList = [...list];
            while (displayList.length < 12) displayList = [...displayList, ...list];

            const html = `
                <div class="marquee-content ${animClass}">
                    ${displayList.map(p => `
                        <div class="partner-card">
                            <img src="${p.image}" alt="${p.name || 'Brand'}">
                        </div>
                    `).join('')}
                </div>
                <div class="marquee-content ${animClass}">
                    ${displayList.map(p => `
                        <div class="partner-card">
                            <img src="${p.image}" alt="${p.name || 'Brand'}">
                        </div>
                    `).join('')}
                </div>
            `;
            el.innerHTML = html;
        };

        // Split into 3 logical slices or just use same list for all
        renderRow(row1, 'marquee-anim-right', partners);
        renderRow(row2, 'marquee-anim-left', partners);
        renderRow(row3, 'marquee-anim-right', partners);

    } catch (e) {
        console.error("Partner rendering failed", e);
    }
}

