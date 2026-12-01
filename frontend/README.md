# TaskFlow frontend

React + Vite frontend for the Task Manager REST API.

## Run locally

1. Install Node.js (LTS).
2. From this directory run:

```bash
npm install
```

3. Create a `.env` file (or copy `.env.example`) and set:

```env
VITE_API_BASE_URL=http://localhost:8080
```

4. Start the frontend:

```bash
npm run dev
```

Open http://localhost:5173.

## Backend contract used

- `POST /auth/register` — { name, email, password }
- `POST /auth/login` — { email, password }, returns { Token }
- `GET /tasks?page=0&size=8&sort=id,desc` — Spring Page response; optional `completed`
- `POST /tasks` — { title, completed, categoryId }
- `PUT /tasks/{id}` — { title, completed, categoryId }
- `DELETE /tasks/{id}`
- `GET /category`

The API must allow browser requests from the frontend origin using CORS. The backend currently uses JWT bearer authentication for protected routes.
