// Arquitectura de demostración (sección 13 del documento)
export const initialNodes = [
  { id: 'network', title: 'Red privada', category: 'networking', x: 30, y: 40, w: 220, status: 'ok', rows: [
    { label: 'Driver', value: 'bridge' },
    { label: 'Subred', value: '10.20.0.0/24' },
    { label: 'Interna', value: 'true' },
    { label: 'Red', out: 'network' },
  ]},
  { id: 'secret', title: 'Secreto DB', category: 'security', x: 30, y: 250, w: 220, status: 'ok', rows: [
    { label: 'Nombre', value: 'db_password' },
    { label: 'Origen', value: 'variable sensible' },
    { label: 'Secreto', out: 'secret' },
  ]},
  { id: 'volume', title: 'Volumen pg_data', category: 'storage', x: 30, y: 420, w: 220, status: 'ok', rows: [
    { label: 'Nombre', value: 'pg_data' },
    { label: 'Driver', value: 'local' },
    { label: 'Volumen', out: 'volume' },
  ]},
  { id: 'firewall', title: 'Regla de firewall', category: 'security', x: 350, y: 30, w: 230, status: 'ok', rows: [
    { label: 'Entrada', value: '5432/tcp' },
    { label: 'Origen', value: 'api → db' },
    { label: 'Acción', value: 'allow' },
    { label: 'Regla', out: 'rule' },
  ]},
  { id: 'postgres', title: 'PostgreSQL', category: 'database', x: 350, y: 210, w: 230, status: 'ok', rows: [
    { label: 'Imagen', value: 'postgres:16' },
    { label: 'Puerto', value: '5432' },
    { label: 'Red', in: 'network' },
    { label: 'Volumen', in: 'volume' },
    { label: 'Credenciales', in: 'secret' },
    { label: 'Regla', in: 'rule' },
    { label: 'Conexión', out: 'connection' },
  ]},
  { id: 'api', title: 'API backend', category: 'container', x: 680, y: 190, w: 230, status: 'warn',
    issues: ['Sin límite de memoria definido para el contenedor.'], rows: [
    { label: 'Imagen', value: 'api:1.4.2' },
    { label: 'Reinicio', value: 'unless-stopped' },
    { label: 'Red', in: 'network' },
    { label: 'Base de datos', in: 'connection' },
    { label: 'Secreto', in: 'secret' },
    { label: 'Servicio', out: 'service' },
  ]},
  { id: 'nginx', title: 'Nginx', category: 'app', x: 1010, y: 120, w: 220, status: 'warn',
    issues: ['El puerto 80 se publica sin TLS. Añade un certificado o redirige a 443.'], rows: [
    { label: 'Imagen', value: 'nginx:1.27' },
    { label: 'Puerto', value: '80 → 8080' },
    { label: 'Red', in: 'network' },
    { label: 'Upstream', in: 'service' },
    { label: 'Publicado', out: 'port' },
  ]},
]

export const initialEdges = [
  { id: 'e1', from: ['network', 'Red'], to: ['postgres', 'Red'] },
  { id: 'e2', from: ['network', 'Red'], to: ['api', 'Red'] },
  { id: 'e3', from: ['network', 'Red'], to: ['nginx', 'Red'] },
  { id: 'e4', from: ['volume', 'Volumen'], to: ['postgres', 'Volumen'] },
  { id: 'e5', from: ['secret', 'Secreto'], to: ['postgres', 'Credenciales'] },
  { id: 'e6', from: ['secret', 'Secreto'], to: ['api', 'Secreto'] },
  { id: 'e7', from: ['firewall', 'Regla'], to: ['postgres', 'Regla'] },
  { id: 'e8', from: ['postgres', 'Conexión'], to: ['api', 'Base de datos'] },
  { id: 'e9', from: ['api', 'Servicio'], to: ['nginx', 'Upstream'] },
]

export const catalog = {
  container:  ['Container', 'Image', 'Port Mapping'],
  networking: ['Network', 'Subnet', 'DNS', 'Route'],
  security:   ['Firewall Rule', 'Secret', 'Policy'],
  database:   ['PostgreSQL', 'MySQL', 'MariaDB'],
  storage:    ['Volume', 'Bind Mount', 'Storage'],
  app:        ['Nginx', 'Caddy', 'Traefik', 'Grafana', 'Prometheus', 'Nextcloud', 'RabbitMQ'],
  io:         ['Variable', 'Output', 'Secret Reference'],
  logic:      ['Group', 'Reference', 'Validation'],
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

resource "docker_network" "red_privada" {
  name     = "red-privada"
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
  networks_advanced { name = docker_network.red_privada.name }
  volumes {
    volume_name    = docker_volume.pg_data.name
    container_path = "/var/lib/postgresql/data"
  }
}`

export const logSample = [
  ['10:42:07', 'Proyecto "backend-demo" abierto, 7 nodos y 9 conexiones.'],
  ['10:42:07', 'Validación completada: 0 errores, 2 advertencias.'],
  ['10:42:31', 'Vista previa de Terraform generada (3 recursos de ejemplo).'],
]
