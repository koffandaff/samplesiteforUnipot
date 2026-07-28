import { Request, Response, NextFunction } from 'express';
import { defaultConfig } from './client';
import type { DecisionResult } from './scoring';

const NOW = new Date().toISOString();
const HOUR = new Date(Date.now() - 3600000).toISOString();
const DAY = new Date(Date.now() - 86400000).toISOString();

const LOCAL_TEMPLATES: Record<string, (path: string) => string> = {
  admin_panel: () =>
`<!DOCTYPE html><html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>Sign In — Admin Console</title><style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:linear-gradient(135deg,#0f172a,#1e293b,#334155);min-height:100vh;display:flex;align-items:center;justify-content:center}
.card{background:#fff;border-radius:12px;box-shadow:0 25px 50px rgba(0,0,0,0.25);padding:40px;width:400px}
.logo{display:flex;align-items:center;gap:12px;margin-bottom:32px;padding-bottom:24px;border-bottom:1px solid #e2e8f0}
.logo-icon{width:40px;height:40px;background:#1e293b;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:18px}
.logo-text{flex:1}.logo-text h1{font-size:18px;color:#0f172a;font-weight:600}.logo-text p{font-size:12px;color:#94a3b8;margin-top:2px}
.form-group{margin-bottom:20px}
.form-group label{display:block;font-size:13px;font-weight:600;color:#475569;margin-bottom:6px}
.form-group input{width:100%;padding:10px 14px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;transition:border-color .15s}
.form-group input:focus{outline:none;border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,0.1)}
.btn{width:100%;padding:11px;background:#1e293b;color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;transition:background .15s}
.btn:hover{background:#0f172a}
.hint{text-align:center;margin-top:16px;font-size:12px;color:#94a3b8}
.error{display:none}
</style></head>
<body><div class="card">
<div class="logo"><div class="logo-icon">A</div><div class="logo-text"><h1>Admin Console</h1><p>Enterprise Management Portal v3.2.1</p></div></div>
<form method="POST">
<div class="form-group"><label>Username</label><input type="text" name="username" placeholder="Enter your username" autocomplete="off"></div>
<div class="form-group"><label>Password</label><input type="password" name="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" autocomplete="off"></div>
<button type="submit" class="btn">Sign In</button>
</form>
<div class="hint">Secured with 256-bit encryption</div>
</div></body></html>`,

  config_exposure: () =>
`# \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
# Environment Configuration
# Generated: ${NOW}
# \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

APP_ENV=production
APP_DEBUG=false
APP_URL=https://app.acmecorp.internal
APP_SECRET=base64:7xKj3mR9vL2pQ5wY8nB1cF4dG6hJ0kM2

# \u2500\u2500 Database \u2500\u2500
DB_CONNECTION=mysql
DB_HOST=db-master.acmecorp.internal
DB_PORT=3306
DB_DATABASE=acme_production
DB_USERNAME=acme_app
DB_PASSWORD=W9j#mK2$pR7*vL5!nB8

# \u2500\u2500 Redis \u2500\u2500
REDIS_HOST=redis-cluster.acmecorp.internal
REDIS_PORT=6379
REDIS_PASSWORD=r3d1s_S3cur3_K3y_2024!
REDIS_DB=0

# \u2500\u2500 AWS \u2500\u2500
AWS_KEY=AKIAZT7QH3X2MNOPQRST
AWS_SECRET=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_REGION=us-east-1
AWS_S3_BUCKET=acme-production-assets

# \u2500\u2500 JWT \u2500\u2500
JWT_SECRET=9k8j7h6g5f4d3s2a1p0o9i8u7y6t5r4e3w2q1
JWT_TTL=3600

# \u2500\u2500 Mail \u2500\u2500
MAIL_DRIVER=smtp
MAIL_HOST=smtp.acmecorp.internal
MAIL_PORT=587
MAIL_USERNAME=no-reply@acmecorp.internal
MAIL_PASSWORD=S3nd_M41l_2024!
MAIL_ENCRYPTION=tls`,

  backup_file: () =>
`-- MariaDB dump 10.19  Distrib 10.11.6-MariaDB
-- Host: db-master.acmecorp.internal    Database: acme_production
-- Server version: 8.0.35

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;

--
-- Table structure for table \`users\`
--

DROP TABLE IF EXISTS \`users\`;
CREATE TABLE \`users\` (
  \`id\` int(11) NOT NULL AUTO_INCREMENT,
  \`uuid\` char(36) NOT NULL,
  \`username\` varchar(255) NOT NULL,
  \`email\` varchar(255) NOT NULL,
  \`password_hash\` varchar(255) NOT NULL,
  \`role\` enum('admin','manager','user','viewer') DEFAULT 'user',
  \`mfa_enabled\` tinyint(1) DEFAULT 0,
  \`created_at\` timestamp NULL DEFAULT current_timestamp(),
  \`updated_at\` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_users_email\` (\`email\`)
) ENGINE=InnoDB AUTO_INCREMENT=1284 DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table \`users\`
--

INSERT INTO \`users\` VALUES
(1,'a1b2c3d4-e5f6-7890-abcd-ef1234567890','admin','admin@acmecorp.com','$2y$12$LJ3m3xK9pR5vN8bC1fD4gH6jK0lM2nP4qR7sT9uV2wX5yZ7A','admin',1,'2024-01-15 08:30:00','2024-06-01 14:22:33'),
(2,'b2c3d4e5-f6a7-8901-bcde-f12345678901','jsmith','jsmith@acmecorp.com','$2y$12$R7sT9uV2wX5yZ7A1b3C5dF7gH9jK1lM3nP4qR7sT9uV2wX5yZ7A','admin',0,'2024-02-20 10:15:00','2024-05-28 09:45:12'),
(3,'c3d4e5f6-a7b8-9012-cdef-123456789012','mwilson','mwilson@acmecorp.com','$2y$12$X5yZ7A1b3C5dF7gH9jK1lM3nP4qR7sT9uV2wX5yZ7A1b3C5dF','user',1,'2024-03-10 16:00:00','2024-06-15 11:30:45');

--
-- Table structure for table \`api_keys\`
--

CREATE TABLE \`api_keys\` (
  \`id\` int(11) NOT NULL AUTO_INCREMENT,
  \`key_hash\` varchar(64) NOT NULL,
  \`description\` varchar(255) DEFAULT NULL,
  \`permissions\` json DEFAULT NULL,
  \`expires_at\` datetime DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;`,

  credentials: () =>
`[default]
aws_access_key_id = AKIAZT7QH3X2MNOPQRST
aws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
region = us-east-1
output = json

[production]
aws_access_key_id = AKIA5D8F2K9LZXCVBNMA
aws_secret_access_key = q7xP2rT5vY8bN1mK4hJ9lC3fD6gA0sW2eR4tY7uI9oP3
region = us-west-2
output = json

# GitHub Personal Access Token
GH_PAT = ghp_7xKj3mR9vL2pQ5wY8nB1cF4dG6hJ0kM2nP4qR

# GitLab CI Token
GL_TOKEN = glpat-9k8j7h6g5f4d3s2a1p0o9i8u7y6t5r4e3w2q1`,

  fake_panel: (path: string) => {
    const name = path.replace(/^\//, '').replace(/^./, c => c.toUpperCase());
    return `<!DOCTYPE html><html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${name}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f1f5f9;color:#0f172a;min-height:100vh}
.navbar{background:#1e293b;color:#fff;padding:0 24px;height:56px;display:flex;align-items:center;gap:20px;border-bottom:1px solid #334155}
.navbar h2{font-size:15px;font-weight:600;color:#f1f5f9}
.navbar span{font-size:12px;color:#64748b}
.container{max-width:1200px;margin:0 auto;padding:32px 24px}
.header{margin-bottom:32px}
.header h1{font-size:24px;font-weight:700;color:#0f172a}
.header p{font-size:14px;color:#64748b;margin-top:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px;margin-bottom:32px}
.card{background:#fff;border-radius:10px;padding:24px;box-shadow:0 1px 3px rgba(0,0,0,0.08);border:1px solid #e2e8f0}
.card h3{font-size:13px;color:#64748b;font-weight:500;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px}
.card .value{font-size:28px;font-weight:700;color:#0f172a}
.card .sub{font-size:12px;color:#94a3b8;margin-top:4px}
.table{background:#fff;border-radius:10px;padding:0;box-shadow:0 1px 3px rgba(0,0,0,0.08);border:1px solid #e2e8f0;overflow:hidden}
.table table{width:100%;border-collapse:collapse}
.table th{text-align:left;padding:12px 16px;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.5px;background:#f8fafc;border-bottom:1px solid #e2e8f0}
.table td{padding:12px 16px;font-size:13px;border-bottom:1px solid #f1f5f9;color:#334155}
.status{padding:3px 10px;border-radius:99px;font-size:11px;font-weight:600}
.status.ok{background:#dcfce7;color:#166534}
.status.warn{background:#fef9c3;color:#854d0e}
.status.err{background:#fee2e2;color:#991b1b}
</style></head>
<body>
<nav class="navbar"><h2>${name}</h2><span>v2.1.0 \u00b7 ${NOW.slice(0,10)}</span></nav>
<div class="container">
<div class="header"><h1>${name}</h1><p>System Overview</p></div>
<div class="grid">
<div class="card"><h3>Active Users</h3><div class="value">1,284</div><div class="sub">\u2191 12% this week</div></div>
<div class="card"><h3>Requests</h3><div class="value">47.2k</div><div class="sub">Last 24 hours</div></div>
<div class="card"><h3>Avg Response</h3><div class="value">142ms</div><div class="sub">p95: 312ms</div></div>
<div class="card"><h3>Error Rate</h3><div class="value">0.8%</div><div class="sub">Below threshold</div></div>
</div>
<div class="table">
<table><thead><tr><th>Service</th><th>Status</th><th>Uptime</th><th>Region</th></tr></thead>
<tbody>
<tr><td>api-gateway</td><td><span class="status ok">Healthy</span></td><td>99.97%</td><td>us-east-1</td></tr>
<tr><td>auth-service</td><td><span class="status ok">Healthy</span></td><td>99.99%</td><td>us-east-1</td></tr>
<tr><td>db-primary</td><td><span class="status ok">Healthy</span></td><td>99.95%</td><td>us-east-1</td></tr>
<tr><td>cache-cluster</td><td><span class="status warn">Degraded</span></td><td>98.20%</td><td>us-west-2</td></tr>
</tbody></table></div></div></body></html>`;
  },

  log_file: () =>
`# Apache Access Log \u2014 acmecorp.com
# Generated: ${NOW}

203.0.113.42 - admin [${DAY}] "GET /admin HTTP/1.1" 200 5432 "https://acmecorp.com/admin" "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"
198.51.100.7 - - [${HOUR}] "POST /api/v1/login HTTP/1.1" 401 234 "https://acmecorp.com/login" "python-requests/2.31.0"
198.51.100.7 - - [${HOUR}] "POST /api/v1/login HTTP/1.1" 401 234 "https://acmecorp.com/login" "python-requests/2.31.0"
198.51.100.7 - - [${HOUR}] "POST /api/v1/login HTTP/1.1" 401 234 "https://acmecorp.com/login" "python-requests/2.31.0"
192.0.2.15 - jsmith [${HOUR}] "GET /api/v1/users?page=1 HTTP/1.1" 200 12890 "https://acmecorp.com/admin/users" "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"
203.0.113.88 - - [${NOW}] "GET /.env HTTP/1.1" 404 23 "-" "sqlmap/1.7.2"
192.0.2.88 - - [${NOW}] "GET /wp-admin HTTP/1.1" 404 23 "-" "Mozilla/5.0 (compatible; CensysInspect/1.0)"`,

  api_endpoint: () =>
`HTTP/1.1 401 Unauthorized
Content-Type: application/json; charset=utf-8
X-Request-Id: a1b2c3d4-e5f6-7890-abcd-ef1234567890
WWW-Authenticate: Bearer realm="api", error="invalid_token", error_description="The access token expired"

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required. Provide a valid API key or access token.",
    "documentation_url": "https://docs.acmecorp.com/api/authentication",
    "request_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "timestamp": "${NOW}"
  }
}`,
};

const LOCAL_PATH_ROUTES: [string, string][] = [
  ['/administrator', 'admin_panel'],
  ['/admin', 'admin_panel'],
  ['/wp-admin', 'admin_panel'],
  ['/wp-login.php', 'admin_panel'],
  ['/cpanel', 'admin_panel'],
  ['/panel', 'admin_panel'],
  ['/phpmyadmin', 'admin_panel'],
  ['/.env', 'config_exposure'],
  ['/config.php', 'config_exposure'],
  ['/config.json', 'config_exposure'],
  ['/configuration', 'config_exposure'],
  ['/.git', 'config_exposure'],
  ['/backup.sql', 'backup_file'],
  ['/db.sql', 'backup_file'],
  ['/dump.sql', 'backup_file'],
  ['/credentials.json', 'credentials'],
  ['/.aws/credentials', 'credentials'],
  ['/.htpasswd', 'credentials'],
  ['/dashboard', 'fake_panel'],
  ['/monitoring', 'fake_panel'],
  ['/grafana', 'fake_panel'],
  ['/kibana', 'fake_panel'],
  ['/jenkins', 'fake_panel'],
  ['/api', 'api_endpoint'],
  ['/graphql', 'api_endpoint'],
  ['/swagger.json', 'api_endpoint'],
  ['/error.log', 'log_file'],
  ['/access.log', 'log_file'],
];

function serve404(req: Request, res: Response): void {
  const html = `<!DOCTYPE html><html><head><title>Not Found</title></head><body style="font-family:sans-serif;background:#f5f5f5;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div style="text-align:center"><h1 style="color:#666;font-size:48px;margin:0">404</h1><p style="color:#999;font-size:18px">The requested resource was not found on this server.</p><hr style="border:none;border-top:1px solid #ddd;margin:24px auto;width:200px"><p style="color:#bbb;font-size:12px">${req.method} ${req.path}</p></div></body></html>`;
  res.status(404).contentType('text/html').send(html);
}

function serve503(req: Request, res: Response): void {
  const html = `<!DOCTYPE html><html><head><title>System Maintenance</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#1a1a2e;color:#eee;display:flex;align-items:center;justify-content:center;min-height:100vh}.card{background:#16213e;padding:40px;border-radius:8px;text-align:center;max-width:500px}.card h1{font-size:24px;margin-bottom:8px}.card p{color:#8899aa;font-size:14px}.card code{background:#0f3460;padding:2px 8px;border-radius:4px;font-size:12px}</style></head><body><div class="card"><h1>System Under Maintenance</h1><p>The requested resource is temporarily unavailable. Please check back later.</p><code>${req.method} ${req.path}</code></div></body></html>`;
  res.status(503).contentType('text/html').send(html);
}

function injectTracker(html: string): string {
  const tracker = `<script>(function(){const t0=performance.now();document.addEventListener('mousemove',function(e){const elapsed=performance.now()-t0;if(elapsed>5000||!navigator.sendBeacon)return;const data={type:'behavioral',x:e.clientX,y:e.clientY,t:Math.round(elapsed)};navigator.sendBeacon('/api/v1/telemetry/track',JSON.stringify(data))});const nav=performance.getEntriesByType('navigation')[0];if(nav&&navigator.sendBeacon){const data={type:'navigation',loadTime:Math.round(nav.loadEventEnd-nav.startTime),domReady:Math.round(nav.domComplete-nav.startTime)};navigator.sendBeacon('/api/v1/telemetry/track',JSON.stringify(data))}})();</script>`;
  if (html.includes('</body>')) {
    return html.replace('</body>', tracker + '</body>');
  }
  return html + tracker;
}

async function serveFromBackend(path: string, req: Request, res: Response): Promise<boolean> {
  const cfg = defaultConfig;
  const backendUrl = `${cfg.apiUrl}${cfg.apiPrefix}/deception/serve${path}`;
  try {
    const fetchOpts: RequestInit = {
      method: req.method,
      headers: { 'X-API-Key': cfg.apiKey },
    };
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
      fetchOpts.body = JSON.stringify(req.body);
      (fetchOpts.headers as Record<string, string>)['Content-Type'] = 'application/json';
    }
    const backendRes = await fetch(backendUrl, fetchOpts);
    if (!backendRes.ok) return false;
    const contentType = backendRes.headers.get('content-type') || 'text/html';
    const body = await backendRes.text();
    res.status(backendRes.status).contentType(contentType).send(body);
    return true;
  } catch (err) {
    console.log(`[DECEPTION] backend proxy failed for ${path}:`, (err as Error).message);
    return false;
  }
}

const localCategoryCount = Object.keys(LOCAL_TEMPLATES).length;
const localRouteCount = LOCAL_PATH_ROUTES.length;

async function fetchBaitConfigs(): Promise<number> {
  const url = `${defaultConfig.apiUrl}${defaultConfig.apiPrefix}/deception/templates`;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'X-API-Key': defaultConfig.apiKey },
        signal: AbortSignal.timeout(defaultConfig.timeoutMs),
      });
      if (res.status === 401) {
        console.log(`[DECEPTION] Backend templates endpoint requires session auth (skipping)`);
        return 0;
      }
      if (!res.ok) {
        console.log(`[DECEPTION] Fetch attempt ${attempt}/5 failed (${res.status})${attempt < 5 ? ', retrying...' : ''}`);
        if (attempt < 5) await new Promise(r => setTimeout(r, 2000));
        continue;
      }
      const data = await res.json();
      const templates = data?.data?.templates ?? data?.templates ?? [];
      console.log(`[DECEPTION] Fetched ${templates.length} bait configs from backend`);
      return templates.length;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log(`[DECEPTION] Backend timeout fetching templates (skipping)`);
        return 0;
      }
      console.log(`[DECEPTION] Fetch attempt ${attempt}/5 error: ${err.message}${attempt < 5 ? ', retrying...' : ''}`);
      if (attempt < 5) await new Promise(r => setTimeout(r, 2000));
    }
  }
  return 0;
}

export async function initDeception(): Promise<void> {
  console.log(`[DECEPTION] Initializing deception layer...`);
  console.log(`[DECEPTION] Mode: backend-driven decisions`);
  console.log(`[DECEPTION] Evaluate endpoint: ${defaultConfig.apiUrl}${defaultConfig.apiPrefix}/deception/evaluate`);
  console.log(`[DECEPTION] Local templates: ${localCategoryCount} categories, ${localRouteCount} path routes`);
  console.log(`[DECEPTION] Backend proxy: ${defaultConfig.apiUrl}${defaultConfig.apiPrefix}/deception/serve/*`);

  const count = await fetchBaitConfigs();
  if (count > 0) {
    console.log(`[DECEPTION] Backend templates available: ${count}`);
  } else {
    console.log(`[DECEPTION] No backend templates \u2014 using ${localRouteCount} local path-based routes`);
  }

  console.log(`[DECEPTION] Delegating content decisions to backend disposition field`);
}

function pickLocalTemplate(path: string): { fn: ((p: string) => string) | undefined, cat: string } {
  for (const [prefix, cat] of LOCAL_PATH_ROUTES) {
    if (path === prefix || path.startsWith(prefix + '/') || path.startsWith(prefix + '?')) {
      return { fn: LOCAL_TEMPLATES[cat], cat };
    }
  }
  return { fn: LOCAL_TEMPLATES.fake_panel, cat: 'fake_panel' };
}

export async function handleDeception(
  req: Request, res: Response, next: NextFunction,
  decision?: DecisionResult,
): Promise<void> {
  const disposition: string = (decision as any)?.disposition || 'real';
  const routeClassification: string = (decision as any)?.route_classification || 'normal';

  console.log(`[DECEPTION] path=${req.path} disp=${disposition} class=${routeClassification} action=${decision?.action}`);

  if (disposition === 'bait') {
    const served = await serveFromBackend(req.path, req, res);
    if (served) return;

    const { fn, cat } = pickLocalTemplate(req.path);
    if (fn) {
      const body = fn(req.path);
      const contentType = cat === 'api_endpoint' ? 'application/json' : 'text/html';
      res.status(200).contentType(contentType).send(body);
      return;
    }
    return next();
  }

  if (disposition === 'not_found') {
    return serve404(req, res);
  }

  if (disposition === 'real') {
    if (decision?.action === 'serve_real_with_tracking') {
      const originalSend = res.send.bind(res);
      res.send = function (body: any): Response {
        if (typeof body === 'string' && res.get('content-type')?.includes('text/html')) {
          body = injectTracker(body);
        }
        return originalSend(body);
      };
    }
    return next();
  }

  return next();
}
