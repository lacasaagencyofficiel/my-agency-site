# 🌟 LA CASA AGENCY - Premium CMS & Website Engine

Professional CMS and API engine designed specifically for **La Casa Agency**. This system handles dynamic content management, lead generation, and showcase presentation.

## 🚀 Deployment Guide (Node.js Host)

To take your site live on a host (Heroku, DigitalOcean, Render, etc.):

1.  **Preparation**: Download/Zip all files in the `site la casa` folder.
2.  **Upload**: Upload to your server/repository.
3.  **Environment**: Ensure **Node.js 18+** is installed on your host.
4.  **Install**: Run `npm install` to download dependencies.
5.  **Start**: Run `npm start`.

### 🔗 Site URLs (Production)
- **Main Website**: `https://your-domain.com`
- **Admin Panel**: `https://your-domain.com/admin-editor-77.html`
- **User Database**: Stores in `data/users.json`

### 🛡️ Admin Security
The admin dashboard is protected. Default credentials:
- **Username**: `admin`
- **Password**: `password123`
- **Role**: `super_admin`

> [!IMPORTANT]
> **Change your password immediately** after your first login by editing `data/users.json`. In production, you should also change the `API_BASE` in the admin panel if your frontend/backend are on different domains.

## 📂 System Architecture

```text
site la casa/
├── server.js               # Vortex API Engine (Express)
├── package.json            # Deployment Config
├── index.html              # Main Site Entrance
├── projects.html           # Works Portfolio
├── journal.html            # News & Articles
├── article.html            # Single Post View
├── page.html               # Dynamic Page Template
├── admin-editor-77.html    # Systems Architect Dashboard
├── data/                   # Persistent Data (JSON)
│   ├── settings.json       # Site-wide Config
│   ├── users.json          # Admin Users
│   ├── leads.json          # Form Submissions
│   └── masterpiece.json    # Showcase Metadata
├── js/                     # Frontend Logic & Public Content
│   ├── main.js             # Core Engine
│   └── services.json       # Service Definitions
└── assets/                 # Brand Media Vault
```

## 🛠️ CMS Integration Strategy

This site uses a **Dynamic Mapping System**. Elements are linked to the CMS via semantic IDs:
- `dynamic-contact-email` -> Maps to settings.contact_email
- `dynamic-social-ig` -> Maps to settings.social_links.instagram

To add new fields, update the **Site Config** tab in the dashboard and the `applySettings` function in `main.js`.

---
**Crafted for Excellence by La Casa Agency Systems Architecture.**
 &copy; 2026 LA CASA AGENCY. All Rights Reserved.
