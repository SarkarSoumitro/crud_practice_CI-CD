# Taskboard CI/CD Pipeline

This repository is focused on the CI/CD pipeline for building, testing, publishing, and deploying the Taskboard application. GitHub Actions runs the pipeline defined in [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Production images are published to GitHub Container Registry (GHCR) and deployed to an EC2 host with Docker Compose.

## Pipeline Architecture

```mermaid
flowchart LR
	A[Push or pull request] --> B[Backend tests\nJava 21 + Maven verify]
	A --> C[Frontend checks\nNode 22: tests, types, build]
	B --> D{Both jobs pass?}
	C --> D
	D -->|Push to main only| E[Build backend and frontend images]
	E --> F[Publish versioned images to GHCR]
	F --> G[SSH to EC2]
	G --> H[Pull images and restart Compose services]
	H --> I[Remove older EC2 images]
	H --> J[Delete older GHCR versions\nkeep at least 2]
	D -->|Pull request or other branch| K[Stop after CI]
```

## Trigger and Release Rules

- Every push and pull request runs backend and frontend validation.
- Publishing and deployment run only after both validation jobs pass, and only for a push to `main`.
- Each release uses the GitHub Actions run number as its image tag: `v<run number>`.
- The workflow lowercases the repository owner for the GHCR image path. Images are `ghcr.io/<owner>/taskboard-backend:<tag>` and `ghcr.io/<owner>/taskboard-frontend:<tag>`.
- After a successful deployment, the workflow removes old GHCR versions and retains at least two versions of each package. The EC2 host also removes local tagged images beyond the two most recent versions.

## CI Checks

The backend job uses Temurin Java 21, Maven dependency caching, and runs `mvn -B verify` from `backend/`.

The frontend job uses Node.js 22 and npm caching, then runs these commands from `frontend/`:

```sh
npm ci
npm test
npm run typecheck
npm run build
```

Both jobs must pass before image publication can begin. The Docker image builds then use the Dockerfiles in `backend/` and `frontend/`.

## Deployment Setup

Configure these repository Actions secrets:

| Secret            | Purpose                                             |
| ----------------- | --------------------------------------------------- |
| `EC2_HOST`        | Public hostname or IP address of the EC2 instance   |
| `EC2_SSH_KEY`     | Private SSH key for connecting as the `ubuntu` user |
| `EC2_KNOWN_HOSTS` | Verified SSH `known_hosts` entry for the EC2 host   |

The workflow uses the automatically provided `GITHUB_TOKEN` to publish and pull GHCR packages. Its workflow permissions grant package write access for publishing and cleanup, and package read access during deployment. Ensure the packages are accessible to the EC2 login used by the workflow.

Prepare the EC2 instance before the first deployment:

- Install Docker Engine and the Docker Compose plugin; allow SSH and web traffic on ports 22, 80, and 443.
- Configure DNS for `crud9.duckdns.org` to point to the instance. Caddy uses this hostname to serve HTTPS and route `/api/*` to the backend and other requests to the frontend.
- Create `~/app/` and place the production [`deployment/docker-compose.yml`](deployment/docker-compose.yml) and [`deployment/Caddyfile`](deployment/Caddyfile) there.
- Create `~/app/.env` with the values below. Use a GHCR owner matching the lowercase GitHub account or organization that owns the published images. Set `TAG` to an existing image tag for initial startup; later deployments update it automatically.

```dotenv
GHCR_OWNER=your-lowercase-github-owner
TAG=v1
POSTGRES_DB=taskboard
POSTGRES_USER=taskboard
POSTGRES_PASSWORD=replace-with-a-strong-password
```

The deployment connects as `ubuntu`, logs the EC2 host in to GHCR, updates `TAG`, then runs `docker compose pull` and `docker compose up -d --wait` from `~/app`. The Compose stack includes PostgreSQL, backend, frontend, and Caddy. Database and Caddy state are stored in named Docker volumes, so a normal deploy does not remove them.

## Run the CI Checks Locally

Install Java 21 with Maven and Node.js 22 with npm, then run the same validation steps used by GitHub Actions:

```sh
cd backend
mvn -B verify

cd ../frontend
npm ci
npm test
npm run typecheck
npm run build
```

The root [`docker-compose.yml`](docker-compose.yml) is for local application development; production deployment uses the separate Compose configuration under `deployment/`.
