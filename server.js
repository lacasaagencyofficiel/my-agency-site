const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// --- CONFIGURATION & PATHS ---
const DATA_DIR = path.join(__dirname, 'data');
const JS_DIR = path.join(__dirname, 'js');
const ASSETS_DIR = path.join(__dirname, 'assets');
const PORTFOLIO_DIR = path.join(ASSETS_DIR, 'portfolio');

// Ensure directories exist
[DATA_DIR, JS_DIR, ASSETS_DIR, PORTFOLIO_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// File Paths
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const CASE_STUDIES_FILE = path.join(JS_DIR, 'projects.json');
const SERVICES_FILE = path.join(JS_DIR, 'services.json'); // Publicly accessible for frontend
const POSTS_FILE = path.join(JS_DIR, 'posts.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const MENU_FILE = path.join(DATA_DIR, 'menu.json');
const PAGES_FILE = path.join(DATA_DIR, 'pages.json');
const MASTERPIECES_FILE = path.join(DATA_DIR, 'masterpieces.json');
const PARTNERS_FILE = path.join(DATA_DIR, 'partners.json');

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname)); // Serve static files

// --- AUTHENTICATION (Simple Token Implementation) ---
// In a real production app, use bcrypt and jsonwebtoken.
// Since npm install was cancelled, we use a simple in-memory session store.
const sessions = {};

const generateToken = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

const requireAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token provided' });

    const token = authHeader.split(' ')[1];
    const session = sessions[token];
    if (!session) return res.status(401).json({ error: 'Invalid or expired session' });

    req.user = session;
    next();
};

const requireRole = (role) => (req, res, next) => {
    if (req.user.role !== 'super_admin' && req.user.role !== role) {
        return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
};

// --- HELPER FUNCTIONS ---
function readJSON(filePath, defaultValue = []) {
    try {
        if (!fs.existsSync(filePath)) return defaultValue;
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
        console.error(`Error reading ${filePath}:`, err);
        return defaultValue;
    }
}

function writeJSON(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 4), 'utf8');
        return true;
    } catch (err) {
        console.error(`Error writing ${filePath}:`, err);
        return false;
    }
}

// Multer Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, PORTFOLIO_DIR),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const nameWithoutExt = path.basename(file.originalname, ext).replace(/\s+/g, '-');
        cb(null, `lacasa-${nameWithoutExt}-${uniqueSuffix}${ext}`);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp|mp4|webm)$/i)) {
            return cb(new Error('Only image and video files are allowed!'), false);
        }
        cb(null, true);
    }
});

// --- API ROUTES ---

// 1. AUTH ROUTES
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    const users = readJSON(USERS_FILE);

    // Simple plain text check (For demo only)
    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
        const token = generateToken();
        sessions[token] = { id: user.id, username: user.username, role: user.role };
        res.json({ token, user: { username: user.username, role: user.role } });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
    const token = req.headers.authorization.split(' ')[1];
    delete sessions[token];
    res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
});

// 2. DASHBOARD OVERVIEW
app.get('/api/stats', requireAuth, (req, res) => {
    const leads = readJSON(LEADS_FILE);
    const bookings = readJSON(BOOKINGS_FILE);
    const posts = readJSON(POSTS_FILE);
    const caseStudies = readJSON(CASE_STUDIES_FILE);
    const services = readJSON(SERVICES_FILE);
    const masterpieces = readJSON(MASTERPIECES_FILE);
    const pages = readJSON(PAGES_FILE);

    const today = new Date().toISOString().split('T')[0];
    const leadsToday = leads.filter(l => l.date && l.date.startsWith(today)).length;
    const newLeads = leads.filter(l => l.status === 'New').length;

    res.json({
        leads: { total: leads.length, today: leadsToday, new: newLeads },
        bookings: { total: bookings.length, pending: bookings.filter(b => b.status === 'pending').length },
        content: {
            posts: posts.length,
            caseStudies: caseStudies.length,
            services: services.length,
            masterpieces: masterpieces.length,
            pages: pages.length
        }
    });
});

// 3. SERVICES MANAGEMENT
app.get('/api/services', (req, res) => {
    const services = readJSON(SERVICES_FILE);
    res.json(services);
});

app.post('/api/services', requireAuth, upload.single('icon'), (req, res) => {
    // Only Admin can add services
    if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Admin only' });

    const services = readJSON(SERVICES_FILE);
    const newService = {
        id: req.body.id || `service-${Date.now()}`,
        ...req.body,
        icon: req.file ? `assets/portfolio/${req.file.filename}` : req.body.icon
    };
    services.push(newService);
    writeJSON(SERVICES_FILE, services);
    res.json({ success: true, service: newService });
});

app.put('/api/services/:id', requireAuth, upload.single('icon'), (req, res) => {
    if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Admin only' });

    let services = readJSON(SERVICES_FILE);
    const index = services.findIndex(s => s.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Service not found' });

    let iconPath = services[index].icon;
    if (req.file) iconPath = `assets/portfolio/${req.file.filename}`;

    services[index] = { ...services[index], ...req.body, icon: iconPath };
    writeJSON(SERVICES_FILE, services);
    res.json({ success: true, service: services[index] });
});

app.delete('/api/services/:id', requireAuth, (req, res) => {
    if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Admin only' });

    let services = readJSON(SERVICES_FILE);
    const filtered = services.filter(s => s.id !== req.params.id);
    writeJSON(SERVICES_FILE, filtered);
    res.json({ success: true });
});

// 4. CASE STUDIES MANAGEMENT
app.get('/api/case-studies', (req, res) => {
    const cases = readJSON(CASE_STUDIES_FILE);
    res.json(cases);
});

app.post('/api/case-studies', requireAuth, upload.array('media', 5), (req, res) => {
    const cases = readJSON(CASE_STUDIES_FILE);
    let mediaFiles = req.files ? req.files.map(f => `assets/portfolio/${f.filename}`) : [];

    // Fallback to body media/image if provided (for JSON requests)
    if (mediaFiles.length === 0 && req.body.image) mediaFiles = [req.body.image];
    if (mediaFiles.length === 0 && req.body.media) mediaFiles = Array.isArray(req.body.media) ? req.body.media : [req.body.media];

    // Construct metrics from individual fields if metrics json is not provided
    let metrics = req.body.metrics ? (typeof req.body.metrics === 'string' ? JSON.parse(req.body.metrics) : req.body.metrics) : {};
    if (req.body.metric_views || req.body.metric_engagement) {
        metrics = {
            views: req.body.metric_views || '',
            engagement: req.body.metric_engagement || ''
        };
    }

    const newCase = {
        id: `project-${Date.now()}`,
        ...req.body,
        featured: req.body.featured === 'true' || req.body.featured === true || req.body.featured === 'on',
        media: mediaFiles,
        metrics: metrics
    };

    cases.unshift(newCase);
    writeJSON(CASE_STUDIES_FILE, cases);
    res.json({ success: true, project: newCase });
});

app.put('/api/case-studies/:id', requireAuth, upload.array('media', 5), (req, res) => {
    let cases = readJSON(CASE_STUDIES_FILE);
    const index = cases.findIndex(c => c.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Project not found' });

    // Handle Media Files (Uploaded)
    let mediaFiles = cases[index].media || [];
    let primaryImage = cases[index].image || (mediaFiles.length > 0 ? mediaFiles[0] : '');

    if (req.files && req.files.length > 0) {
        mediaFiles = req.files.map(f => `assets/portfolio/${f.filename}`);
        primaryImage = mediaFiles[0]; // New upload becomes primary image
    } else if (req.body.media) {
        mediaFiles = Array.isArray(req.body.media) ? req.body.media : [req.body.media];
    }

    // Handle Manual URL update
    if (req.body.image && (!req.files || req.files.length === 0)) {
        primaryImage = req.body.image;
    }

    // Metrics Logic
    let metrics = cases[index].metrics || {};
    if (req.body.metrics) {
        metrics = typeof req.body.metrics === 'string' ? JSON.parse(req.body.metrics) : req.body.metrics;
    } else if (req.body.metric_views || req.body.metric_engagement) {
        metrics = {
            views: req.body.metric_views || metrics.views || '',
            engagement: req.body.metric_engagement || metrics.engagement || ''
        };
    }

    // Update the record
    cases[index] = {
        ...cases[index],
        ...req.body, // This might include 'image' URL from text input
        image: primaryImage, // Ensure the correct image (uploaded or manual URL) is used
        featured: req.body.featured === 'true' || req.body.featured === true || req.body.featured === 'on',
        media: mediaFiles,
        metrics: metrics,
        id: req.params.id // Prevent ID change
    };

    writeJSON(CASE_STUDIES_FILE, cases);
    res.json({ success: true, project: cases[index] });
});

app.delete('/api/case-studies/:id', requireAuth, (req, res) => {
    let cases = readJSON(CASE_STUDIES_FILE);
    const newCases = cases.filter(c => c.id !== req.params.id);
    writeJSON(CASE_STUDIES_FILE, newCases);
    res.json({ success: true });
});

// 5. LEADS & BOOKINGS
app.post('/api/leads', (req, res) => {
    const leads = readJSON(LEADS_FILE);
    const newLead = {
        id: `lead-${Date.now()}`,
        date: new Date().toISOString(),
        status: 'New',
        ...req.body
    };
    leads.unshift(newLead);
    writeJSON(LEADS_FILE, leads);
    res.json({ success: true, message: 'Lead captured' });
});

// Contact form alias → saves as a lead
app.post('/api/contact', (req, res) => {
    const leads = readJSON(LEADS_FILE);
    const newLead = {
        id: `lead-${Date.now()}`,
        date: new Date().toISOString(),
        status: 'New',
        source: 'contact_form',
        ...req.body
    };
    leads.unshift(newLead);
    writeJSON(LEADS_FILE, leads);
    res.json({ success: true, message: 'Message received!' });
});

app.get('/api/leads', requireAuth, (req, res) => {
    const leads = readJSON(LEADS_FILE);
    res.json(leads);
});

app.post('/api/bookings', (req, res) => {
    const bookings = readJSON(BOOKINGS_FILE);
    const newBooking = {
        id: `booking-${Date.now()}`,
        dateCreated: new Date().toISOString(),
        status: 'pending',
        ...req.body
    };
    bookings.push(newBooking);
    writeJSON(BOOKINGS_FILE, bookings);
    res.json({ success: true, message: 'Booking request sent' });
});

// 6. MEDIA & POSTS (Existing Functionality Preserved/Enhanced)
app.get('/api/media', (req, res) => {
    try {
        let allImages = [];
        if (fs.existsSync(PORTFOLIO_DIR)) {
            allImages = fs.readdirSync(PORTFOLIO_DIR)
                .filter(f => /\.(jpg|jpeg|png|gif|webp)$/i.test(f))
                .map(f => ({ name: f, url: `assets/portfolio/${f}` }));
        }
        res.json({ images: allImages });
    } catch (err) {
        res.status(500).json({ error: 'Media error' });
    }
});

app.get('/api/posts', (req, res) => res.json({ posts: readJSON(POSTS_FILE) }));

app.post('/api/publish', requireAuth, upload.single('image'), (req, res) => {
    const posts = readJSON(POSTS_FILE);

    let imagePath = req.body.image || req.body.existingImage || ''; // Prioritize body image (URL)
    if (req.file) imagePath = `assets/portfolio/${req.file.filename}`;

    const newPost = {
        ...req.body,
        image: imagePath,
        date: req.body.date || new Date().toISOString().split('T')[0],
        status: req.body.status || 'Published'
    };

    posts.unshift(newPost);
    writeJSON(POSTS_FILE, posts);
    res.status(201).json({ success: true, post: newPost });
});

app.put('/api/posts/:index', requireAuth, upload.single('image'), (req, res) => {
    const posts = readJSON(POSTS_FILE);
    const index = parseInt(req.params.index);

    if (index < 0 || index >= posts.length) return res.status(404).json({ error: 'Post not found' });

    let imagePath = posts[index].image; // Default to existing
    if (req.file) imagePath = `assets/portfolio/${req.file.filename}`;
    else if (req.body.image) imagePath = req.body.image; // Update if URL provided
    else if (req.body.existingImage) imagePath = req.body.existingImage;

    posts[index] = { ...posts[index], ...req.body, image: imagePath };
    writeJSON(POSTS_FILE, posts);
    res.json({ success: true, post: posts[index] });
});

app.delete('/api/posts/:index', requireAuth, (req, res) => {
    const posts = readJSON(POSTS_FILE);
    posts.splice(parseInt(req.params.index), 1);
    writeJSON(POSTS_FILE, posts);
    res.json({ success: true });
});

// 7. PAGE CONTENT MANAGEMENT (CMS)
const TRANSLATIONS_FILE = path.join(JS_DIR, 'translations.json');

app.get('/api/content', (req, res) => {
    const content = readJSON(TRANSLATIONS_FILE, {});
    res.json(content);
});

app.post('/api/content', requireAuth, (req, res) => {
    if (req.user.role !== 'super_admin' && req.user.role !== 'editor') {
        return res.status(403).json({ error: 'Insufficient permissions' });
    }
    // Deep merge or replace? Replace is safer for this simple structure
    if (writeJSON(TRANSLATIONS_FILE, req.body)) {
        res.json({ success: true, message: 'Content updated' });
    } else {
        res.status(500).json({ error: 'Failed to save content' });
    }
});

// 8. SETTINGS MANAGEMENT
app.get('/api/settings', (req, res) => {
    const settings = readJSON(SETTINGS_FILE, {});
    res.json(settings);
});

app.post('/api/settings', requireAuth, (req, res) => {
    if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Admin only' });
    if (writeJSON(SETTINGS_FILE, req.body)) {
        res.json({ success: true, message: 'Settings saved' });
    } else {
        res.status(500).json({ error: 'Failed to save settings' });
    }
});

// 9. DYNAMIC PAGES
app.get('/api/pages', (req, res) => {
    res.json(readJSON(PAGES_FILE));
});

app.post('/api/pages', requireAuth, (req, res) => {
    const pages = readJSON(PAGES_FILE);
    const newPage = { id: `page-${Date.now()}`, ...req.body };
    pages.unshift(newPage);
    writeJSON(PAGES_FILE, pages);
    res.json({ success: true, page: newPage });
});

app.put('/api/pages/:id', requireAuth, (req, res) => {
    let pages = readJSON(PAGES_FILE);
    const index = pages.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    pages[index] = { ...pages[index], ...req.body, id: req.params.id };
    writeJSON(PAGES_FILE, pages);
    res.json({ success: true, page: pages[index] });
});

app.delete('/api/pages/:id', requireAuth, (req, res) => {
    let pages = readJSON(PAGES_FILE);
    pages = pages.filter(p => p.id !== req.params.id);
    writeJSON(PAGES_FILE, pages);
    res.json({ success: true });
});

// 10. MENU MANAGEMENT
app.get('/api/menu', (req, res) => {
    // Return default menu if empty
    const menu = readJSON(MENU_FILE);
    if (menu.length === 0) {
        return res.json([
            { id: 'm1', label: 'Home', label_fr: 'Accueil', url: 'index.html' },
            { id: 'm2', label: 'Services', label_fr: 'Services', url: 'index.html#services' },
            { id: 'm3', label: 'Work', label_fr: 'Projets', url: 'projects.html' },
            { id: 'm4', label: 'Journal', label_fr: 'Journal', url: 'journal.html' },
            { id: 'm5', label: 'Contact', label_fr: 'Contact', url: 'index.html#contact' }
        ]);
    }
    res.json(menu);
});

app.post('/api/menu', requireAuth, (req, res) => {
    if (writeJSON(MENU_FILE, req.body)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed' });
    }
});

// 11. MASTERPIECES
app.get('/api/masterpieces', (req, res) => {
    res.json(readJSON(MASTERPIECES_FILE));
});

app.post('/api/masterpieces', requireAuth, upload.array('media', 5), (req, res) => {
    const list = readJSON(MASTERPIECES_FILE);
    let mediaFiles = req.files ? req.files.map(f => `/assets/portfolio/${f.filename}`) : [];
    if (req.body.image) mediaFiles.push(req.body.image);
    
    const newItem = {
        id: `mp-${Date.now()}`,
        title: req.body.title,
        category: req.body.category,
        image: mediaFiles[0] || '',
        media: mediaFiles,
        url: req.body.url || ''
    };
    list.unshift(newItem);
    writeJSON(MASTERPIECES_FILE, list);
    res.json({ success: true, item: newItem });
});

app.put('/api/masterpieces/:id', requireAuth, upload.array('media', 5), (req, res) => {
    let list = readJSON(MASTERPIECES_FILE);
    const index = list.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    
    let mediaFiles = list[index].media || [];
    if (req.files && req.files.length > 0) {
        mediaFiles = req.files.map(f => `/assets/portfolio/${f.filename}`);
    }
    if (req.body.image) mediaFiles[0] = req.body.image;

    list[index] = {
        ...list[index],
        title: req.body.title,
        category: req.body.category,
        image: mediaFiles[0] || list[index].image,
        media: mediaFiles,
        url: req.body.url || list[index].url
    };
    writeJSON(MASTERPIECES_FILE, list);
    res.json({ success: true, item: list[index] });
});

app.delete('/api/masterpieces/:id', requireAuth, (req, res) => {
    let list = readJSON(MASTERPIECES_FILE);
    list = list.filter(p => p.id !== req.params.id);
    writeJSON(MASTERPIECES_FILE, list);
    res.json({ success: true });
});

// --- PARTNERS MARQUEE ---
app.get('/api/partners', (req, res) => {
    res.json(readJSON(PARTNERS_FILE));
});

app.post('/api/partners', requireAuth, upload.single('logo'), (req, res) => {
    let list = readJSON(PARTNERS_FILE);
    const logoPath = req.file ? `/assets/portfolio/${req.file.filename}` : req.body.url;
    
    const newItem = {
        id: `pn-${Date.now()}`,
        name: req.body.name || 'Partner',
        image: logoPath || ''
    };
    list.unshift(newItem);
    writeJSON(PARTNERS_FILE, list);
    res.json({ success: true, item: newItem });
});

app.put('/api/partners/:id', requireAuth, upload.single('logo'), (req, res) => {
    let list = readJSON(PARTNERS_FILE);
    const idx = list.findIndex(p => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Partner not found' });
    
    const logoPath = req.file ? `/assets/portfolio/${req.file.filename}` : req.body.url;
    list[idx] = {
        ...list[idx],
        name: req.body.name || list[idx].name,
        image: logoPath || list[idx].image
    };
    writeJSON(PARTNERS_FILE, list);
    res.json({ success: true, item: list[idx] });
});

app.delete('/api/partners/:id', requireAuth, (req, res) => {
    let list = readJSON(PARTNERS_FILE);
    list = list.filter(p => p.id !== req.params.id);
    writeJSON(PARTNERS_FILE, list);
    res.json({ success: true });
});

// START SERVER
app.listen(PORT, () => {
    console.log(`
🚀 LA CASA AGENCY BACKEND RUNNING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Base URL:   http://localhost:${PORT}
Admin UI:   http://localhost:${PORT}/admin-editor-77.html
Data Dir:   ${DATA_DIR}
Status:     Protected Mode (Auth Enabled)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    `);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Server shutting down gracefully...');
    process.exit(0);
});
