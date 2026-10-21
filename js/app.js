/* === URL Checker - App Logic === */

function uiText(en, zh) {
  return document.documentElement.lang.startsWith('zh') ? zh : en;
}

function parseURL(input) {
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(input);
  const hostAndPort = /^(?:localhost|[^/?#:]+\.[^/?#:]+):\d+(?:[/?#]|$)/i.test(input);
  const normalized = input.startsWith('//') ? 'https:' + input : hasScheme && !hostAndPort ? input : 'https://' + input;
  const url = new URL(normalized);
  // Some browser URL parsers retain escaped forbidden host characters.
  if (/[\s%]/.test(url.hostname)) throw new TypeError('Invalid URL hostname');
  return url;
}

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initEncodeDir();
  initAutoCheck();
});

/* ---- Tabs ---- */
function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
}
function switchTab(tabId) {
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tabId);
    t.setAttribute('aria-selected', t.dataset.tab === tabId ? 'true' : 'false');
    t.tabIndex = t.dataset.tab === tabId ? 0 : -1;
  });
  document.querySelectorAll('.tab-panel').forEach(p => {
    p.hidden = p.id !== 'panel-' + tabId;
    p.classList.toggle('active', p.id === 'panel-' + tabId);
  });
}

/* ---- Init Encode Direction ---- */
function initEncodeDir() {
  document.querySelectorAll('.dir-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.dir-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}

/* ---- Auto Check (Enter key) ---- */
function initAutoCheck() {
  document.getElementById('check-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') checkURL();
  });
}

/* ======== URL CHECKER ======== */
function checkURL() {
  const input = document.getElementById('check-input').value.trim();
  const result = document.getElementById('check-result');

  if (!input) {
    result.textContent = uiText('Enter a URL', '请输入 URL');
    return;
  }

  // Try to parse
  let url;
  let valid = false;
  let errorMsg = '';

  try {
    url = parseURL(input);
    valid = true;
  } catch (e) {
    errorMsg = e.message;
  }

  const statusClass = valid ? 'url-valid' : 'url-invalid';
  const statusText = valid ? uiText('Valid URL syntax', 'URL 语法有效') : uiText('Invalid URL', '无效 URL');

  let html = `<div class="${statusClass}" style="font-size:1rem;margin-bottom:12px">${statusText}</div>`;

  if (!valid) {
    html += `<div style="color:var(--error);font-size:.82rem">${escapeHtml(errorMsg)}</div>`;
    // Check if input has spaces
    if (input.includes(' ')) html += '<div>' + uiText('URL contains spaces', 'URL 中包含空格') + '</div>';
    result.innerHTML = html;
    return;
  }

  // URL components
  const components = [
    { label: uiText('Full URL', '完整 URL'), value: url.href },
    { label: uiText('Protocol', '协议'), value: url.protocol },
    { label: uiText('Hostname', '主机名'), value: url.hostname },
    { label: uiText('Port', '端口'), value: url.port || uiText('(default)', '(默认)') },
    { label: uiText('Host and port', '主机+端口'), value: url.host },
    { label: uiText('Path', '路径'), value: url.pathname },
    { label: uiText('Query string', '查询字符串'), value: url.search || uiText('(none)', '(无)') },
    { label: uiText('Fragment', '片段'), value: url.hash || uiText('(none)', '(无)') },
    { label: uiText('Username', '用户名'), value: url.username || uiText('(none)', '(无)') },
  ];

  // Security analysis
  const security = [];
  if (url.protocol === 'https:') security.push({ label: 'HTTPS', value: uiText('Encrypted scheme (site not verified)', '加密协议（未验证网站安全性）'), cls: 'url-valid' });
  else if (url.protocol === 'http:') security.push({ label: 'HTTPS', value: uiText('Unencrypted', '未加密'), cls: 'url-invalid' });
  else security.push({ label: uiText('Protocol', '协议'), value: url.protocol, cls: '' });

  const isIP = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(url.hostname) || url.hostname.startsWith('[');
  security.push({ label: uiText('Host type', '主机类型'), value: !url.hostname ? uiText('No host', '无主机') : isIP ? uiText('IP address', 'IP 地址') : uiText('Hostname', '主机名'), cls: '' });

  const hasPath = url.pathname && url.pathname !== '/';
  const hasQuery = url.search.length > 0;
  if (hasQuery) security.push({ label: uiText('Parameters', '参数'), value: String(url.searchParams.size), cls: '' });

  // Path depth
  const pathDepth = url.pathname.split('/').filter(Boolean).length;
  security.push({ label: uiText('Path depth', '路径深度'), value: String(pathDepth), cls: '' });

  // Build details
  html += '<div class="detail-grid">';
  for (const c of components) {
    html += `<div class="detail-item"><span class="detail-label">${escapeHtml(c.label)}</span><span class="detail-value ${c.value === '(无)' || c.value === '(默认)' ? 'missing' : ''}">${escapeHtml(c.value)}</span></div>`;
  }
  html += '</div>';

  // Security section
  html += '<div style="margin-top:16px"><div>' + uiText('Protocol analysis', '协议分析') + '</div><div class="detail-grid">';
  for (const s of security) {
    html += `<div class="detail-item"><span class="detail-label">${escapeHtml(s.label)}</span><span class="${s.cls || 'detail-value'}">${escapeHtml(s.value)}</span></div>`;
  }
  html += '</div></div>';

  // Query parameters (if any)
  if (hasQuery) {
    html += '<div style="margin-top:16px"><div>' + uiText('Query parameters', '查询参数') + '</div>';
    html += `<table class="qs-table"><tr><th>${uiText('Name', '参数名')}</th><th>${uiText('Value', '值')}</th></tr>`;
    for (const [key, val] of url.searchParams) {
      html += `<tr><td class="qs-name">${escapeHtml(key)}</td><td class="qs-value">${escapeHtml(val)}</td></tr>`;
    }
    html += '</table></div>';
  }

  result.innerHTML = html;
}

/* ======== BATCH CHECK ======== */
function batchCheck() {
  const input = document.getElementById('batch-input').value.trim();
  const result = document.getElementById('batch-result');

  if (!input) {
    result.textContent = uiText('Enter URLs to check', '请输入要检查的 URL');
    document.getElementById('batch-stats').textContent = '';
    return;
  }

  const lines = input.split('\n').map(l => l.trim()).filter(Boolean);
  let validCount = 0, invalidCount = 0;
  let html = '';

  for (const line of lines) {
    let valid = false;
    try {
      parseURL(line);
      valid = true;
      validCount++;
    } catch {
      invalidCount++;
    }

    const icon = valid ? '✅' : '❌';
    const statusClass = valid ? 'batch-ok' : 'batch-bad';
    html += `<div class="batch-item"><span class="batch-icon">${icon}</span><span class="batch-url ${statusClass}">${escapeHtml(line)}</span><span class="batch-status ${statusClass}">${valid ? uiText('Valid syntax', '语法有效') : uiText('Invalid', '无效')}</span></div>`;
  }

  result.innerHTML = html;
  document.getElementById('batch-stats').textContent = uiText(`${lines.length} total`, `共 ${lines.length} 个`) + ` · ✅ ${validCount} · ❌ ${invalidCount}`;
}

/* ======== ENCODE/DECODE ======== */
function processEncode() {
  const input = document.getElementById('enc-input').value;
  const output = document.getElementById('enc-output');
  const status = document.getElementById('enc-status');
  const dir = document.querySelector('.dir-btn.active')?.dataset.dir || 'encode';
  const encodeAll = document.getElementById('opt-encode-all').checked;

  if (!input) { output.value = ''; status.className = 'status-bar'; return; }

  try {
    let result;
    if (dir === 'encode') {
      result = encodeAll ? encodeURIComponent(input) : encodeURI(input);
      showStatus(status, uiText('Encoded: ', '编码完成: ') + `${input.length} → ${result.length}`, 'success');
    } else {
      result = encodeAll ? decodeURIComponent(input) : decodeURI(input);
      showStatus(status, uiText('Decoded: ', '解码完成: ') + `${input.length} → ${result.length}`, 'success');
    }
    output.value = result;
  } catch (e) {
    output.value = '';
    showStatus(status, `❌ ${e.message}`, 'error');
  }
}

/* ======== QUERY STRING ======== */
function parseQueryString() {
  const input = document.getElementById('qs-input').value.trim();
  const result = document.getElementById('qs-result');

  if (!input) {
    result.textContent = uiText('Enter a query string or URL', '请输入查询字符串或 URL');
    return;
  }

  // Extract query string
  let qs;
  try {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(input) || input.startsWith('//')) {
      qs = parseURL(input).search.slice(1);
    } else {
      const withoutHash = input.split('#')[0];
      const qmIdx = withoutHash.indexOf('?');
      qs = qmIdx >= 0 ? withoutHash.slice(qmIdx + 1) : withoutHash;
    }
  } catch {
    result.textContent = uiText('Invalid URL', '无效 URL');
    return;
  }

  if (!qs) {
    result.textContent = uiText('No query string found', '未找到查询字符串');
    return;
  }

  const params = new URLSearchParams(qs);
  const entries = [...params.entries()];

  if (entries.length === 0) {
    result.textContent = uiText('No query parameters found', '未找到查询参数');
    return;
  }

  let html = `<div class="qs-count">${uiText(`${entries.length} parameters`, `共 ${entries.length} 个参数`)}</div>`;
  html += `<table class="qs-table"><tr><th>#</th><th>${uiText('Name', '参数名')}</th><th>${uiText('Value', '值')}</th><th>${uiText('Encoded value', '编码值')}</th></tr>`;

  for (let i = 0; i < entries.length; i++) {
    const [key, val] = entries[i];
    const encodedKey = encodeURIComponent(key);
    const encodedVal = encodeURIComponent(val);
    html += `<tr>
      <td style="color:var(--text-dim)">${i + 1}</td>
      <td class="qs-name">${escapeHtml(key)}</td>
      <td class="qs-value">${escapeHtml(val)}</td>
      <td style="color:var(--text-dim);font-size:.75rem">${escapeHtml(encodedKey)}=${escapeHtml(encodedVal)}</td>
    </tr>`;
  }

  html += '</table>';

  // Raw query string
  html += `<div style="margin-top:12px;padding:8px 12px;background:var(--bg-card);border-radius:var(--radius-xs);font-family:var(--font-mono);font-size:.78rem;word-break:break-all">${escapeHtml(qs)}</div>`;

  result.innerHTML = html;
}

/* ======== SAMPLES ======== */
function loadUrlSample() {
  document.getElementById('check-input').value = 'https://api.example.com/v2/users?id=12345&name=张三&page=1#section-results';
  checkURL();
}
function loadBatchSample() {
  document.getElementById('batch-input').value = `https://www.google.com
https://github.com
not-a-valid-url
ftp://files.example.org
https://example.com/path?query=string
http://localhost:3000/api
javascript:alert(1)`;
}
function loadQSSample() {
  document.getElementById('qs-input').value = '?category=technology&page=2&sort=desc&filter%5Bstatus%5D=active&q=search%20term';
  parseQueryString();
}
function clearBatch() {
  document.getElementById('batch-input').value = '';
  document.getElementById('batch-result').textContent = uiText('Enter URLs to validate', '点击「批量验证」检查所有 URL');
  document.getElementById('batch-stats').textContent = '';
}

/* ======== COPY ======== */
async function copyEncOutput() {
  const val = document.getElementById('enc-output').value;
  if (!val) { showToast(uiText('No content', '没有内容')); return; }
  try {
    await navigator.clipboard.writeText(val);
    showToast(uiText('Copied', '已复制'));
  } catch {
    showToast(uiText('Copy failed', '复制失败'));
  }
}

/* ======== UTILITIES ======== */
function showStatus(el, msg, type) {
  el.textContent = msg;
  el.className = 'status-bar visible status-' + type;
}
function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 2000);
}
