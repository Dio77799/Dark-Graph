// Demo graph showcasing containers, services, networks, storage, secrets and firewall rules.
export const initialNodes = [
  { id: 'network', title: 'Private network', category: 'networking', x: 30, y: 40, w: 220, status: 'ok', rows: [
    { label: 'Driver', value: 'bridge' },
    { label: 'Subnet', value: '10.20.0.0/24' },
    { label: 'Internal', value: 'true' },
    { label: 'Network', out: 'network' },
  ]},
  { id: 'secret', title: 'Database secret', category: 'security', x: 30, y: 250, w: 220, status: 'ok', rows: [
    { label: 'Name', value: 'db_password' },
    { label: 'Source', value: 'sensitive variable' },
    { label: 'Secret', out: 'secret' },
  ]},
  { id: 'volume', title: 'Volume pg_data', category: 'storage', x: 30, y: 420, w: 220, status: 'ok', rows: [
    { label: 'Name', value: 'pg_data' },
    { label: 'Driver', value: 'local' },
    { label: 'Volume', out: 'volume' },
  ]},
  { id: 'firewall', title: 'Database firewall', category: 'security', x: 350, y: 30, w: 230, status: 'ok', rows: [
    { label: 'Ingress', value: '5432/tcp' },
    { label: 'Source', value: 'api → db' },
    { label: 'Action', value: 'allow' },
    { label: 'Rule', out: 'rule' },
  ]},
  { id: 'postgres', title: 'PostgreSQL', category: 'database', x: 350, y: 210, w: 230, status: 'ok', rows: [
    { label: 'Image', value: 'postgres:16' },
    { label: 'Port', value: '5432' },
    { label: 'Network', in: 'network' },
    { label: 'Volume', in: 'volume' },
    { label: 'Credentials', in: 'secret' },
    { label: 'Firewall', in: 'rule' },
    { label: 'Connection', out: 'connection' },
  ]},
  { id: 'api', title: 'Backend API', category: 'container', x: 680, y: 190, w: 230, status: 'warn',
    issues: ['No memory limit is defined for this container.'], rows: [
    { label: 'Image', value: 'api:1.4.2' },
    { label: 'Restart', value: 'unless-stopped' },
    { label: 'Network', in: 'network' },
    { label: 'Database', in: 'connection' },
    { label: 'Secret', in: 'secret' },
    { label: 'Service', out: 'service' },
  ]},
  { id: 'nginx', title: 'Nginx proxy', category: 'app', x: 1010, y: 120, w: 220, status: 'warn',
    issues: ['Port 80 is published without TLS. Add a certificate or redirect traffic to 443.'], rows: [
    { label: 'Image', value: 'nginx:1.27' },
    { label: 'Port mapping', value: '80 → 8080' },
    { label: 'Network', in: 'network' },
    { label: 'Upstream', in: 'service' },
    { label: 'Published port', out: 'port' },
  ]},
]

export const initialEdges = [
  { id: 'e1', from: ['network', 'Network'], to: ['postgres', 'Network'] },
  { id: 'e2', from: ['network', 'Network'], to: ['api', 'Network'] },
  { id: 'e3', from: ['network', 'Network'], to: ['nginx', 'Network'] },
  { id: 'e4', from: ['volume', 'Volume'], to: ['postgres', 'Volume'] },
  { id: 'e5', from: ['secret', 'Secret'], to: ['postgres', 'Credentials'] },
  { id: 'e6', from: ['secret', 'Secret'], to: ['api', 'Secret'] },
  { id: 'e7', from: ['firewall', 'Rule'], to: ['postgres', 'Firewall'] },
  { id: 'e8', from: ['postgres', 'Connection'], to: ['api', 'Database'] },
  { id: 'e9', from: ['api', 'Service'], to: ['nginx', 'Upstream'] },
]

// Catalog drives draggable palette entries; integrations are convenience node templates.
export const catalog = {
  container: ['Container', 'Image', 'Port Mapping', 'Docker Compose Service'],
  networking: ['Network', 'Subnet', 'DNS', 'Route', 'External Service'],
  security: ['Firewall Rule', 'Secret', 'Security Policy', 'TLS Certificate'],
  database: ['PostgreSQL', 'MySQL', 'MariaDB', 'Redis'],
  storage: ['Volume', 'Bind Mount', 'Storage'],
  app: ['Nginx', 'Caddy', 'Traefik', 'Grafana', 'Prometheus', 'Nextcloud', 'RabbitMQ', 'Docker Socket Proxy'],
  io: ['Variable', 'Output', 'Secret Reference', 'GitHub Repository', 'GitHub Actions'],
  logic: ['Service Group', 'Reference', 'Validation'],
}

export const terraformSample = `terraform {
  required_providers {
    docker = { source = "kreuzwerker/docker" }
  }
}

variable "db_password" {
  type      = string
  sensitive = true
}

resource "docker_network" "private" {
  name     = "private-network"
  driver   = "bridge"
  internal = true
  ipam_config { subnet = "10.20.0.0/24" }
}

resource "docker_volume" "pg_data" {
  name = "pg_data"
}

resource "docker_container" "postgres" {
  name  = "postgres"
  image = "postgres:16"
  env   = ["POSTGRES_PASSWORD=\${var.db_password}"]
  networks_advanced { name = docker_network.private.name }
  volumes {
    volume_name    = docker_volume.pg_data.name
    container_path = "/var/lib/postgresql/data"
  }
}`

export const logSample = [
  ['10:42:07', 'Project "backend-demo" opened with 7 nodes and 9 connections.'],
  ['10:42:07', 'Validation finished: 0 errors, 2 warnings.'],
  ['10:42:31', 'Terraform preview generated (3 sample resources).'],
]
