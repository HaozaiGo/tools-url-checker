/* === URL Checker - App Logic === */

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
    result.innerHTML = '<div class="placeholder-text">请输入 URL</div>';
    return;
  }

  // Try to parse
  let url;
  let valid = false;
  let errorMsg = '';

  try {
    // Add protocol if missing
    let normalized = input;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(normalized)) {
      normalized = 'https://' + normalized;
    }
    url = new URL(normalized);
    valid = true;
  } catch (e) {
    errorMsg = e.message;
  }

  const statusClass = valid ? 'url-valid' : 'url-invalid';
  const statusText = valid ? '✅ 有效 URL' : '❌ 无效 URL';

  let html = `<div class="${statusClass}" style="font-size:1rem;margin-bottom:12px">${statusText}</div>`;

  if (!valid) {
    html += `<div style="color:var(--error);font-size:.82rem">${escapeHtml(errorMsg)}</div>`;
    // Check if input has spaces
    if (input.includes(' ')) html += '<div style="color:var(--warning);font-size:.78rem;margin-top:4px">⚠️ URL 中包含空格</div>';
    result.innerHTML = html;
    return;
  }

  // URL components
  const components = [
    { label: '完整 URL', value: url.href },
    { label: '协议', value: url.protocol },
    { label: '主机名', value: url.hostname },
    { label: '端口', value: url.port || '(默认)' },
    { label: '主机+端口', value: url.host },
    { label: '路径', value: url.pathname || '/' },
    { label: '查询字符串', value: url.search || '(无)' },
    { label: 'Hash/片段', value: url.hash || '(无)' },
    { label: '用户名', value: url.username || '(无)' },
  ];

  // Security analysis
  const security = [];
  if (url.protocol === 'https:') security.push({ label: 'HTTPS', value: '✅ 安全', cls: 'url-valid' });
  else if (url.protocol === 'http:') security.push({ label: 'HTTPS', value: '⚠️ 未加密', cls: 'url-invalid' });
  else security.push({ label: '协议', value: `ℹ️ ${url.protocol}`, cls: '' });

  const isIP = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(url.hostname);
  if (isIP) security.push({ label: '主机类型', value: 'IP 地址（非域名）', cls: 'url-invalid' });
  else security.push({ label: '主机类型', value: '域名', cls: 'url-valid' });

  const hasPath = url.pathname && url.pathname !== '/';
  const hasQuery = url.search.length > 0;
  if (hasQuery) security.push({ label: '含参数', value: `✅ ${url.searchParams.size} 个参数`, cls: '' });

  // Path depth
  const pathDepth = url.pathname.split('/').filter(Boolean).length;
  security.push({ label: '路径深度', value: `${pathDepth} 层`, cls: '' });

  // Build details
  html += '<div class="detail-grid">';
  for (const c of components) {
    html += `<div class="detail-item"><span class="detail-label">${escapeHtml(c.label)}</span><span class="detail-value ${c.value === '(无)' || c.value === '(默认)' ? 'missing' : ''}">${escapeHtml(c.value)}</span></div>`;
  }
  html += '</div>';

  // Security section
  html += '<div style="margin-top:16px"><div style="font-size:.82rem;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">🔒 安全检查</div><div class="detail-grid">';
  for (const s of security) {
    html += `<div class="detail-item"><span class="detail-label">${escapeHtml(s.label)}</span><span class="${s.cls || 'detail-value'}">${escapeHtml(s.value)}</span></div>`;
  }
  html += '</div></div>';

  // Query parameters (if any)
  if (hasQuery) {
    html += '<div style="margin-top:16px"><div style="font-size:.82rem;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">🔍 查询参数</div>';
    html += '<table class="qs-table"><tr><th>参数名</th><th>值</th></tr>';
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
    result.innerHTML = '<div class="placeholder-text">请输入要检查的 URL</div>';
    document.getElementById('batch-stats').textContent = '';
    return;
  }

  const lines = input.split('\n').map(l => l.trim()).filter(Boolean);
  let validCount = 0, invalidCount = 0;
  let html = '';

  for (const line of lines) {
    let valid = false;
    try {
      const norm = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(line) ? line : 'https://' + line;
      new URL(norm);
      valid = true;
      validCount++;
    } catch {
      invalidCount++;
    }

    const icon = valid ? '✅' : '❌';
    const statusClass = valid ? 'batch-ok' : 'batch-bad';
    html += `<div class="batch-item"><span class="batch-icon">${icon}</span><span class="batch-url ${statusClass}">${escapeHtml(line)}</span><span class="batch-status ${statusClass}">${valid ? '有效' : '无效'}</span></div>`;
  }

  result.innerHTML = html;
  document.getElementById('batch-stats').textContent = `共 ${lines.length} 个 · ✅ ${validCount} · ❌ ${invalidCount}`;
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
      showStatus(status, `✅ 编码完成: ${input.length} → ${result.length} 字符`, 'success');
    } else {
      result = decodeURIComponent(input.replace(/\+/g, ' '));
      showStatus(status, `✅ 解码完成: ${input.length} → ${result.length} 字符`, 'success');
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
    result.innerHTML = '<div class="placeholder-text">请输入查询字符串或 URL</div>';
    return;
  }

  // Extract query string
  let qs = input;
  const qmIdx = input.indexOf('?');
  if (qmIdx >= 0) {
    qs = input.substring(qmIdx + 1);
  }

  if (!qs) {
    result.innerHTML = '<div class="placeholder-text">未找到查询字符串</div>';
    return;
  }

  const params = new URLSearchParams(qs);
  const entries = [...params.entries()];

  if (entries.length === 0) {
    result.innerHTML = '<div class="placeholder-text">未找到查询参数</div>';
    return;
  }

  let html = `<div class="qs-count">共 ${entries.length} 个参数</div>`;
  html += '<table class="qs-table"><tr><th>#</th><th>参数名</th><th>值</th><th>编码值</th></tr>';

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
  document.getElementById('batch-result').innerHTML = '<div class="placeholder-text">点击「批量验证」检查所有 URL</div>';
  document.getElementById('batch-stats').textContent = '';
}

/* ======== COPY ======== */
function copyEncOutput() {
  const val = document.getElementById('enc-output').value;
  if (!val) { showToast('❌ 没有内容'); return; }
  navigator.clipboard.writeText(val).then(() => showToast('✅ 已复制'));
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
