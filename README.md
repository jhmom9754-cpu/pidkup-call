# pidkup-call

A lightweight **callback-request (call pickup) queue** service. Visitors request a
callback with their name, phone number, and an optional reason; agents see the
live queue and mark requests as picked up.

Built with Node.js + Express and a small static frontend, with a JSON-file
persisted queue.

## Requirements

- Node.js >= 20 (repo is developed on Node 22)
- npm

## Getting started

```bash
npm install      # install dependencies
npm start        # start the server on http://localhost:3000
```

For live-reload during development:

```bash
npm run dev
```

## Testing

```bash
npm test         # runs the node:test suite in test/
```

## Configuration

| Variable    | Default             | Description                          |
| ----------- | ------------------- | ------------------------------------ |
| `PORT`      | `3000`              | HTTP port the server listens on.     |
| `DATA_FILE` | `data/calls.json`   | Where the callback queue is stored.  |

## API

| Method   | Path                    | Description                     |
| -------- | ----------------------- | ------------------------------- |
| `GET`    | `/api/health`           | Health check.                   |
| `GET`    | `/api/calls`            | List callback requests.         |
| `POST`   | `/api/calls`            | Create a callback request.      |
| `POST`   | `/api/calls/:id/pickup` | Mark a request as picked up.    |
| `DELETE` | `/api/calls/:id`        | Remove a request.               |
