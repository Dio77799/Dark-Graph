# Dark Graph

A visual Docker/Terraform architecture workspace built with React, Vite, Tailwind CSS, Motion, and Lucide icons.

## Run with Docker Compose

From PowerShell in this project directory:

```powershell
cd C:\Users\jackl\OneDrive\Documents\GitHub\Dark-Graph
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
