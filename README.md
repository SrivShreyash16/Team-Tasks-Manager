# Team Task Manager

Team Task Manager is a full-stack app for managing projects, tasks, and team members with JWT auth and role-based access.

## Features

- Signup and login
- Admin and member roles
- Project creation and member assignment
- Task creation, assignment, status updates, and deletion
- Dashboard stats for total, completed, pending, overdue, and recent tasks
- Responsive frontend with cards, badges, navbar, and modal forms

## Project Structure

```text
project-root/
|-- frontend/
|   |-- css/
|   |-- js/
|   |-- pages/
|   `-- index.html
`-- backend/
    |-- config/
    |-- controllers/
    |-- middleware/
    |-- models/
    |-- routes/
    |-- .env.example
    |-- Procfile
    |-- package.json
    `-- server.js
```

## Tech Stack

- Frontend: HTML, CSS, Vanilla JavaScript, Axios
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Auth: JWT, bcrypt
- Deployment: Railway backend, Vercel frontend

## API Endpoints

### Authentication

- `POST /api/auth/signup`
- `POST /api/auth/login`

### Projects

- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:id`

### Tasks

- `POST /api/tasks`
- `GET /api/tasks/project/:projectId`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`
- `GET /api/tasks/dashboard/stats`

### Users

- `GET /api/users`

## MongoDB Setup

Local:

```env
MONGO_URI=mongodb://127.0.0.1:27017/team-task-manager
```

Atlas sample:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/team-task-manager?retryWrites=true&w=majority
```

## Install And Run

### Backend

```bash
cd backend
npm install
npm run dev
```

Create `backend/.env` from `backend/.env.example`.

### Frontend

Run the `frontend` folder with Live Server or any static server.

Example:

```bash
npx serve frontend
```

Open `frontend/pages/login.html`.

## API Testing

Use Postman, Insomnia, or Thunder Client.

1. Sign up an admin or member with `POST /api/auth/signup`.
2. Log in with `POST /api/auth/login` and copy the JWT token.
3. Add `Authorization: Bearer <token>` to protected requests.
4. Create a project with `POST /api/projects`.
5. Create a task with `POST /api/tasks`.
6. Update a task with `PUT /api/tasks/:id`.

Sample task payload:

```json
{
  "title": "Create dashboard layout",
  "description": "Build the dashboard cards and stats section",
  "status": "pending",
  "priority": "high",
  "assignedTo": "<member_user_id>",
  "projectId": "<project_id>",
  "dueDate": "2026-06-15"
}
```

## Deployment

### Railway

1. Push the repo to GitHub.
2. Create a Railway project from the repo.
3. Set the root directory to `backend`.
4. Add the environment variables from `backend/.env.example`.
5. Railway runs `npm start`.
6. Set `CLIENT_URL` to your Vercel frontend URL.

### Vercel

1. Import the repo into Vercel.
2. Set the root directory to `frontend`.
3. Use framework preset `Other`.
4. Leave build command empty.
5. Update `frontend/js/config.js` with your Railway backend URL.

## Notes

- JWT tokens are stored in `localStorage`.
- Admins can create projects and tasks and view all tasks.
- Members can view assigned tasks and update status only.
