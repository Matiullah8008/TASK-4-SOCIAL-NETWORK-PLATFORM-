# Social Network Platform
> **TASK 4: SOCIAL NETWORK PLATFORM**  
> Developed for the **ARCH TECHNOLOGIES** Internship.

A full-featured, real-time social networking application built with Next.js 14, Node.js, Express, Socket.IO, Prisma, and SQLite. Featuring a stunning **dark glassmorphism** UI.

## Features

- **Authentication:** Secure user registration and login with bcrypt hashing (via NextAuth).
- **Real-Time Feed:** See posts, likes, and comments instantly without refreshing, powered by Socket.IO.
- **Media Uploads:** Drag-and-drop image uploads securely saved via Multer.
- **Social Graph:** Send, accept, and decline friend requests with live sidebar notifications.
- **Privacy Controls:** Set your profile visibility to Public, Friends Only, or Private.
- **Premium UI:** Custom dark-mode glassmorphism styling utilizing `lucide-react` scalable icons.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React, vanilla CSS
- **Backend:** Node.js, Express, Socket.IO
- **Database Backend:** SQLite, Prisma ORM
- **Authentication:** NextAuth.js
- **Icons:** Lucide React

## Getting Started

Because this application uses a custom server wrapper to support real-time WebSockets alongside Next.js rendering, you **must run the app using the custom server file**.

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup the Database

Push the Prisma schema to initialize your local SQLite database:

```bash
npx prisma db push
```

### 3. Run the Development Server

Start the custom server (this handles both Next.js and Socket.IO):

```bash
node server.js
```

> **Important:** Do *not* run `npm run dev` directly, as the WebSocket connection will fail to bind.

The application will be running at `http://localhost:3000`.

## Directory Structure

- `/app` - Next.js 14 frontend routes and components.
- `/prisma` - Database schema (`schema.prisma`) and SQLite file.
- `/lib` - Reusable backend utilities (Prisma client).
- `server.js` - The main entry point integrating Express, Socket.IO, and Next.js.
- `public/uploads` - Local storage for user-uploaded post images.
