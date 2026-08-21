# CharityFlow

A web platform that connects local donors with NGOs for non-monetary
donations — clothes, food, books, electronics, furniture and more. Donors
list items with photos and tags; NGOs browse by location/category and
accept the items that fit their programs.

**Stack**: HTML · CSS · Vanilla JS · Express · MongoDB · Multer · JWT

---

## Project layout

```
donation-platform/
  server/DonationPlatform/
    client/                  # Static frontend (HTML/CSS/JS)
      index.html             # Landing page
      login.html             # Donor + NGO login (role toggle)
      register.html          # Donor registration
      register-ngo.html      # NGO registration
      donate.html            # Donor: submit a donation (+image)
      dashboard.html         # Donor: track own donations
      ngo-dashboard.html     # NGO: browse + claim donations
      scripts/               # api.js, nav.js, auth.js, donate.js, ...
      styles/main.css
    server/                  # Express API
      index.js               # App entry point
      config/db.js           # (legacy helper)
      controllers/
        authController.js    # register / login / me
        donationController.js# donation CRUD + matching
      middleware/
        authMiddleware.js    # JWT auth + requireRole()
        upload.js            # Multer image uploads
      models/
        user.js              # Donor
        ngo.js               # NGO
        donation.js          # Donation items
      routes/
        authRoutes.js        # /api/auth/*
        donationRoutes.js    # /api/donations/*
      uploads/               # Uploaded donation photos (auto-created)
      .env / .env.example
      package.json
```

## Prerequisites

- Node.js 18+ (tested with 22)
- MongoDB running locally at `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)

## Setup

```powershell
cd donation-platform/server/DonationPlatform/server
copy .env.example .env        # edit MONGO_URI / JWT_SECRET as needed
npm install
npm run dev                   # or: npm start
```

Open <http://localhost:5000> in your browser. The Express server serves
both the API (`/api/*`) and the static frontend from `client/`.

## API reference

All authenticated endpoints require `Authorization: Bearer <token>`.

### Auth

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/register/user` | `{ name, email, phone, password, dropOffLocation }` | Creates donor, returns JWT |
| POST | `/api/auth/register/ngo` | `{ organizationName, email, phone, password, address }` | Creates NGO, returns JWT |
| POST | `/api/auth/login` | `{ email, password, role: "user"|"ngo" }` | Returns JWT + user |
| GET  | `/api/auth/me` | — | Returns the logged-in account |

### Donations

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| POST   | `/api/donations` | donor | `multipart/form-data` fields: `name`, `description`, `category`, `tags`, `location?`, `image?` |
| GET    | `/api/donations/mine` | donor | Donor's own donations |
| GET    | `/api/donations/available?category=&location=&tag=` | NGO | Pending unclaimed items with optional filters |
| GET    | `/api/donations/ngo` | NGO | Donations this NGO has claimed |
| PATCH  | `/api/donations/:id/status` | NGO | `{ status: "accepted"|"rejected"|"completed" }` |
| DELETE | `/api/donations/:id` | donor | Only while donation is still `pending` |

Uploaded images are served from `/uploads/<filename>`.

## Donor → NGO matching

- Each donation records `category`, `tags`, and a `location` (defaulting to
  the donor's saved drop-off location).
- NGOs use `/api/donations/available` with filters to find items that fit.
- Accepting claims the donation exclusively; "Release" puts it back in the
  pool. "Mark completed" ends the lifecycle.

## Development tips

- Use `npm run dev` for auto-reload via nodemon.
- Images are capped at 5 MB and filtered to `jpg/jpeg/png/gif/webp`.
- Passwords are hashed with `bcryptjs`; JWTs expire after 7 days.
- To reset the data during development: `mongosh charityflow --eval "db.dropDatabase()"`.
