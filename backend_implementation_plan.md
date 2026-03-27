# Backend & Admin Dashboard Implementation Plan - LA CASA AGENCY

## 1. Authentication & Roles
- [ ] Implement JWT-based authentication in `server.js`.
- [ ] Create `data/users.json` for user storage (Super Admin, Editor, Sales).
- [ ] Implement login/logout functionality.
- [ ] Create role-based middleware for route protection.
- [ ] Implement activity logs (`data/logs.json`).

## 2. Admin Dashboard Overview
- [ ] Create a main dashboard view with statistics cards.
- [ ] Implement API endpoints for stats (leads count, requests, page counts).
- [ ] Add "Quick Actions" shortcuts.

## 3. Services Management
- [ ] Create `data/services.json`.
- [ ] Implement CRUD API for services.
- [ ] Add drag & drop reordering support in the backend.
- [ ] Add fields: name, description, content, icon/image, CTA, SEO metadata.
- [ ] Pre-load initial services (Brand Strategy, Digital Marketing, etc.).

## 4. Case Studies Management
- [ ] Create `data/case_studies.json`.
- [ ] Implement CRUD API for case studies.
- [ ] Add fields: Client, Industry, Problem/Solution/Results, metrics, media gallery, testimonial, SEO.
- [ ] Add "Featured" toggle.
- [ ] Pre-load 5 demo case studies.

## 5. Leads & Bookings System
- [ ] Create `data/leads.json` and `data/bookings.json`.
- [ ] Create public endpoints for lead/booking capture.
- [ ] Implement Admin UI for viewing, filtering, and exporting leads (CSV).
- [ ] Add calendar view for bookings.
- [ ] Implement email notification triggers (mocked or using Nodemailer).

## 6. Page Content Management (CMS)
- [ ] Create `data/pages.json` to store static text for Home, About, FAQ, etc.
- [ ] Implement a WYSIWYG editor or section-based editor in the admin panel.
- [ ] Support for live preview (if possible) or at least content updates.

## 7. Blog & Insights CMS
- [ ] Refactor current blog system to support "Insights" articles.
- [ ] Add categories, tags, scheduling (published status).
- [ ] SEO fields (meta title, description, slug, OG image).
- [ ] Pre-load demo content.

## Technical Improvements
- [ ] Organize `server.js` into modules (Routes, Middleware, Controllers).
- [ ] Improve media library management.
- [ ] Secure all administrative endpoints.
