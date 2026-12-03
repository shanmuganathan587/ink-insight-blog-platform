# Ink & Insight — Blog Platform

A full-stack blog application built with HTML, CSS, vanilla JavaScript, Node.js, Express, MongoDB Atlas and Mongoose.

## Features
- User registration and login with bcrypt password hashing and JWT authentication.
- Public blog feed with search and category filtering.
- Authenticated users can create posts.
- Authors can edit and delete their own posts.
- Signed-in users can comment on posts.
- Comment authors and the post author can remove comments.
- REST API with validation and ownership checks.
- Responsive layout for desktop and mobile.

## Requirements
- Node.js 18 or newer
- MongoDB Atlas free cluster (or local MongoDB)

## Setup
1. Extract the project and open its folder in VS Code.
2. Open a terminal in this folder and run:
   ```bash
   npm install
   ```
3. Copy `.env.example` to a new file named `.env`.
4. In MongoDB Atlas, open your cluster → Connect → Drivers → Node.js. Copy the connection string into `MONGODB_URI` in `.env`.
5. Replace the username and password placeholders in the URI with your database user's credentials. If the password contains special characters, URL-encode them. Keep `.env` private; it is ignored by Git.
6. Set `JWT_SECRET` to a long random value (at least 32 characters).
7. Run:
   ```bash
   npm start
   ```
8. Open http://localhost:3000

## Screenshots

### 1. Home Page
![Ink & Insight Home Page](screenshots/Screenshot%202026-12-03%20220902.png)

### 2. Discover Stories
![Discover Stories](screenshots/Screenshot%202026-12-03%20220906.png)

### 3. Blog Post and Comments
![Blog Post and Comments](screenshots/Screenshot%202026-12-03%20221343.png)

## MongoDB Atlas checklist
- Cluster is active.
- Database user exists under Security → Database Access.
- Your current IP is allowed under Security → Network Access. For temporary development only, Atlas may allow `0.0.0.0/0`; restrict it again after testing.
- Database name in the connection string is `blogplatform`.

## REST API
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Authenticated | Current user |
| GET | `/api/posts` | Public | List/search/filter posts |
| GET | `/api/posts/:id` | Public | Read a post and comments |
| POST | `/api/posts` | Authenticated | Create post |
| PUT | `/api/posts/:id` | Author only | Edit post |
| DELETE | `/api/posts/:id` | Author only | Delete post |
| POST | `/api/posts/:id/comments` | Authenticated | Add comment |
| DELETE | `/api/posts/:postId/comments/:commentId` | Comment author or post author | Delete comment |
| GET | `/api/health` | Public | Server/database status |

## Before submission
- Test registration and login with two separate accounts.
- Verify a user can edit/delete only their own posts.
- Verify comments are saved and remain after refresh.
- Verify `.env` is not committed to GitHub.
- Add screenshots of the homepage, a post with comments, and the signed-in writing form to your submission if requested.

This is a learning project. Review and understand the code before presenting it as your own work.
