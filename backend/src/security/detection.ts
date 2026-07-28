import type { RequestContext } from './context';

const FAKE_ROUTE_PATHS = new Set([
  '/admin', '/admin/login', '/administrator', '/wp-admin', '/panel',
  '/.env', '/config.php', '/config.json', '/settings', '/configuration',
  '/backup.sql', '/db.sql', '/dump.sql', '/backup.zip', '/backup.tar.gz',
  '/var/log/system.log', '/error.log', '/access.log',
  '/credentials.json', '/.aws/credentials', '/.git/config', '/.git/HEAD', '/.git/description',
  '/dashboard', '/monitoring', '/grafana', '/kibana', '/jenkins',
  '/api', '/api/v1', '/api/v2', '/api/v3', '/api/docs', '/api/swagger', '/api/health',
  '/graphql', '/swagger.json', '/openapi.json',
  '/phpmyadmin', '/phpinfo.php', '/debug',
  '/actuator', '/actuator/health', '/server-status',
  '/crossdomain.xml', '/sitemap.xml', '/robots.txt',
  '/.git', '/.svn', '/.hg', '/.htaccess', '/.htpasswd', '/.DS_Store',
  '/.npmrc', '/.yarnrc', '/.dockerignore',
  '/wordpress', '/joomla', '/drupal', '/magento',
  '/wp-content', '/wp-includes', '/wp-json', '/wp-login.php', '/wp-content/uploads',
  '/sql', '/mysql', '/database', '/mongo', '/redis', '/elasticsearch',
  '/test', '/tests', '/dev', '/tmp', '/staging',
  '/Dockerfile', '/docker-compose.yml',
  '/cpanel', '/etc/passwd',
  '/security.txt', '/well-known', '/.well-known',
]);

const SENSITIVE_PATH_PATTERNS = [
  '/.env', '/.git', '/.aws', '/.svn', '/.hg', '/.htaccess', '/.htpasswd', '/.DS_Store',
  '/.npmrc', '/.yarnrc', '/.dockerignore',
  '/config', '/backup', '/admin', '/wp-admin', '/wp-content', '/wp-includes',
  '/phpmyadmin', '/phpinfo', '/actuator', '/server-status',
  '/debug', '/sql', '/mysql', '/database', '/mongo', '/redis', '/elasticsearch',
  '/credentials', '/Dockerfile', '/docker-compose',
  '/wordpress', '/joomla', '/drupal', '/magento',
  '/cpanel', '/etc/passwd', '/security.txt',
];

const BAIT_CATEGORIES: Record<string, string> = {
  '/admin': 'admin_panel', '/admin/login': 'admin_panel', '/administrator': 'admin_panel',
  '/wp-admin': 'admin_panel', '/panel': 'admin_panel', '/cpanel': 'admin_panel',
  '/.env': 'config_exposure', '/config.php': 'config_exposure', '/config.json': 'config_exposure',
  '/settings': 'config_exposure', '/configuration': 'config_exposure',
  '/backup.sql': 'backup_file', '/db.sql': 'backup_file', '/dump.sql': 'backup_file',
  '/backup.zip': 'backup_file', '/backup.tar.gz': 'backup_file',
  '/var/log/system.log': 'log_file', '/error.log': 'log_file', '/access.log': 'log_file',
  '/credentials.json': 'credentials', '/.aws/credentials': 'credentials', '/.git/config': 'config_exposure',
  '/dashboard': 'fake_panel', '/monitoring': 'fake_panel', '/grafana': 'fake_panel',
  '/kibana': 'fake_panel', '/jenkins': 'fake_panel',
  '/api': 'api_endpoint', '/api/v1': 'api_endpoint', '/api/v2': 'api_endpoint', '/api/v3': 'api_endpoint',
  '/graphql': 'api_endpoint', '/swagger.json': 'api_endpoint', '/openapi.json': 'api_endpoint',
  '/phpmyadmin': 'vulnerability', '/phpinfo.php': 'vulnerability', '/debug': 'vulnerability',
  '/actuator': 'vulnerability', '/actuator/health': 'vulnerability', '/server-status': 'vulnerability',
  '/crossdomain.xml': 'config_exposure', '/sitemap.xml': 'fake_asset', '/robots.txt': 'fake_asset',
  '/wordpress': 'fake_panel', '/joomla': 'fake_panel', '/drupal': 'fake_panel', '/magento': 'fake_panel',
  '/wp-admin': 'admin_panel', '/wp-login.php': 'admin_panel',
  '/sql': 'vulnerability', '/mysql': 'vulnerability', '/database': 'vulnerability',
  '/mongo': 'vulnerability', '/redis': 'vulnerability', '/elasticsearch': 'vulnerability',
};

export interface DetectionResult {
  threats: string[];
  attackType: string | null;
  isBaitRoute: boolean;
  baitCategory: string | null;
}

const KNOWN_SCANNERS = ['nmap', 'gobuster', 'ffuf', 'dirbuster', 'dirb', 'feroxbuster', 'sqlmap', 'nikto', 'wapiti', 'acunetix', 'nessus', 'openvas'];

function anyInText(text: string, patterns: RegExp[]): boolean {
  return patterns.some(p => p.test(text));
}

function flattenBody(body: any): string {
  if (typeof body === 'string') return body;
  if (body === null || body === undefined) return '';
  if (typeof body === 'object') {
    const values: string[] = [];
    for (const val of Object.values(body)) {
      if (typeof val === 'string') values.push(val);
      else if (val !== null && typeof val === 'object') values.push(JSON.stringify(val));
    }
    return values.join(' ');
  }
  return String(body);
}

export function detect(ctx: RequestContext): DetectionResult {
  const threats: string[] = [];
  let attackType: string | null = null;
  const path = ctx.path.toLowerCase();
  const queryText = Object.values(ctx.query).join(' ').toLowerCase();
  const bodyText = flattenBody(ctx.body).toLowerCase();
  const ua = ctx.userAgent.toLowerCase();
  const combined = `${path} ${queryText} ${bodyText}`;

  const sqlPatterns = [
    /('|")\s*(or|and)\s+1\s*=\s*1/i, /union\s+select/i, /drop\s+table/i,
    /select\s+\*\s+from/i, /insert\s+into/i, /--/, /#/, /\bexec\b.*\bxp_/i,
  ];
  const xssPatterns = [
    /<script[\s>]/i, /javascript:/i, /onerror\s*=/i, /onload\s*=/i, /alert\s*\(/i,
    /<img[\s>]/i, /<svg[\s>]/i, /<iframe[\s>]/i, /prompt\s*\(/i, /confirm\s*\(/i,
  ];
  const lfiPatterns = [
    /(\.\.\/|\.\.\\|%2e%2e%2f|\/etc\/passwd|\/etc\/shadow|\/windows\/win\.ini)/i,
  ];
  const rfiPatterns = [
    /(file|include|require|page|load|read|url|loc)=https?:\/\//i,
  ];

  if (anyInText(combined, xssPatterns)) {
    threats.push('XSS_ATTEMPT');
    attackType = 'XSS_ATTEMPT';
  } else if (anyInText(combined, sqlPatterns)) {
    threats.push('SQL_INJECTION');
    attackType = 'SQL_INJECTION';
  } else if (anyInText(combined, lfiPatterns)) {
    threats.push('LFI_ATTEMPT');
    attackType = 'LFI_ATTEMPT';
  } else if (anyInText(combined, rfiPatterns)) {
    threats.push('RFI_ATTEMPT');
    attackType = 'RFI_ATTEMPT';
  }

  if (KNOWN_SCANNERS.some(s => ua.includes(s))) {
    threats.push('RECON_ACTIVITY');
    if (!attackType) attackType = 'RECON_ACTIVITY';
  }

  if (!attackType) {
    if (path === '/.env' || path === '/.git/config' || path === '/.aws/credentials') {
      threats.push('SENSITIVE_FILE_ACCESS');
      attackType = 'SENSITIVE_FILE_ACCESS';
    } else if (SENSITIVE_PATH_PATTERNS.some(p => path.startsWith(p) || path.includes(p))) {
      threats.push('ROUTE_PROBE');
      attackType = 'ROUTE_PROBE';
    }
  }

  const isBaitRoute = FAKE_ROUTE_PATHS.has(path) || [...FAKE_ROUTE_PATHS].some(r => path.startsWith(r + '/'));
  const baitCategory = isBaitRoute ? (BAIT_CATEGORIES[path] || null) : null;

  return { threats, attackType, isBaitRoute, baitCategory };
}
