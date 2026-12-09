# Dark Graph

A visual Docker/Terraform architecture workspace built with React, Vite, Tailwind CSS, Motion, and Lucide icons.

## Run with Docker Compose

From PowerShell in this project directory:

```powershell
docker compose up --build -d
```

Open [http://localhost:5173](http://localhost:5173). The project root is bind-mounted into Vite; edits under `src/` hot-reload without rebuilding. Stop the app with `docker compose down`.

## Canvas interactions

- Drag a palette item onto the canvas. A ghost preview follows the pointer; releasing creates a node at that position. Click an item to add it at a default position.
- Hover a node to keep the normal arrow cursor; node cards use grab/grabbing while moving, and port dots use the pointer cursor.
- Drag an output port onto a compatible input port to create a connection. Drop an output into empty canvas space to see compatible node suggestions; selecting one adds and connects that node. Port types must match and direction must be output-to-input.
- Firewall nodes provide **Allow port** and **Deny port** actions. Container nodes provide **Add port output**.
- Drag vertical splitters to resize the node library and inspector. Drag the horizontal splitter above the bottom panel to resize Terraform, Security, and Activity views. Double-click a splitter to restore its default size.
- Drag the canvas to pan; use the zoom controls or mouse wheel to zoom.

## Architecture assistant and integrations

The Architecture Assistant reviews the current graph locally and refreshes suggestions periodically. The Security view lists graph findings. GitHub, Traefik, Prometheus, and Grafana shortcuts add design nodes only; they do not authenticate, deploy, or connect external services yet.

The Terraform panel and starting graph contain sample data. The current export button opens the Terraform panel; generating a complete Terraform file from edited graph nodes remains future work.

## Watchdog (runtime health monitor)

`src/lib/watchdog/` watches for failures while the app runs and reports them live in the **Activity** tab (the badge shows warnings/errors).

| Layer | What it catches |
| --- | --- |
| `ErrorBoundary` (app + canvas) | Render crashes; offers Retry / Undo last change instead of a blank screen |
| `window.onerror`, `unhandledrejection`, `console.error`, failed resources | Uncaught errors and rejected promises |
| `validateGraph` + commit guard in `App.jsx` | Dangling edges, missing/wrong-direction/mismatched ports, duplicate ids, NaN coordinates (rejected before they reach the canvas); cycles and shared inputs (warnings) |
| Event-loop heartbeat + Long Tasks API | Main-thread stalls (slow or infinite loops) |
| `createLoopGuard` | Iteration budget for data-dependent loops (used by cycle detection; use it in future Terraform generation) |
| `countEvent` | Render storms and commit storms |
| Gesture watchdog (`Canvas.jsx`) | Drags/cables stuck after a lost `pointerup` |
| Crash journal (`localStorage`) | Reports on next load if the previous session never closed cleanly (frozen/killed tab) and its last action |

In development, `window.__watchdog.simulate` triggers each failure on purpose: `brokenEdge()`, `typeMismatch()`, `nanNode()`, `cycle()`, `deleteAll()`, `commitStorm()`, `crashRender()`, `throwError()`, `rejectPromise()`, `runawayLoop()`, `blockMainThread(ms)`. `window.__watchdog.getEntries()` returns the log.

Run the unit tests with `npm test`.
