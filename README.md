# Fieldnotes Taskboard

A small multi-page task manager with a React frontend, Spring Boot REST API, and PostgreSQL database.

## Run with Docker

From the project root:

```sh
docker compose up --build
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The backend API is available at [http://localhost:8080/api](http://localhost:8080/api); the frontend also proxies its `/api` requests to the backend inside the Compose network. PostgreSQL data is persisted in the `postgres_data` volume.

To stop the services, run `docker compose down`. To remove the database volume as well, run `docker compose down -v`.

## Local development

Use Java 21 and Maven. Start PostgreSQL with `docker compose up -d db`, then run the backend and frontend in separate terminals:

```sh
cd backend
mvn spring-boot:run
```

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` requests to the Spring Boot backend on port 8080.

The frontend is built with React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form, and Zod. Run `npm test` for API tests, `npm run typecheck` to check TypeScript, and `npm run build` for a production build. `VITE_API_BASE_URL` is optional; leave it unset to use same-origin `/api` requests (with the Vite development proxy locally). If pointing directly to a different API origin, configure backend CORS to allow the frontend's origin. The production backend already allows `https://crud9.duckdns.org`.

## API

- `GET /api/health` checks API and database connectivity
- `GET /api/tasks` lists tasks
- `GET /api/tasks/:id` reads one task
- `POST /api/tasks` creates a task
- `PUT /api/tasks/:id` updates a task
- `DELETE /api/tasks/:id` deletes a task

Tasks have a title, optional notes and due date, a status (`todo`, `in_progress`, or `done`), and a priority (`low`, `normal`, or `high`).
