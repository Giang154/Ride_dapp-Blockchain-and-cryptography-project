# Deploy ChainRide

## URLs

The intended public URLs are:

```text
https://chainride.app/
https://chainride.app/admin
```

The `frontend/vercel.json` rewrite keeps `/admin` working after a browser refresh.

## Frontend deploy

Deploy the `frontend` directory to Vercel (or another static host) with:

```shell
npm install
npm run build
```

Set this production environment variable in the hosting dashboard:

```text
VITE_API_URL=https://api.chainride.app
```

Add the custom domain `chainride.app` to the frontend project and configure the DNS records requested by the hosting provider.

## Backend deploy

Run the backend on a public HTTPS host such as `https://api.chainride.app`:

```shell
cd backend
npm install
npm start
```

Set these environment variables on the backend host:

```text
HOST=0.0.0.0
PORT=4000
CORS_ORIGIN=https://chainride.app,http://chainride.app
AUTH_SECRET=<long-random-secret>
AUTH_ADMIN_PASSWORD=<strong-admin-password>
AUTH_VIEWER_PASSWORD=<strong-viewer-password>
```

The backend must be reachable from the public internet over HTTPS. `127.0.0.1:4000` only works on the development computer and must not be used in the production frontend.

## Admin route

The Admin UI is not linked from the public home page. Open it directly at:

```text
https://chainride.app/admin
```