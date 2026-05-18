 const displayEl = document.getElementById('display');
  const historyEl = document.getElementById('history');

  let current    = '0';
  let prev       = '';
  let operator   = '';
  let freshEntry = false;

  const opMap = { '÷': '/', '×': '*', '−': '-', '+': '+' };

  function setDisplay(val) {
    current = val;
    const formatted = formatNum(val);
    displayEl.textContent = formatted;
    displayEl.classList.remove('pop');
    void displayEl.offsetWidth;
    displayEl.classList.add('pop');
    adjustFontSize(formatted.length);
  }

  function formatNum(val) {
    if (val === 'Error' || val === 'Infinity') return val;
    if (val.includes('.')) return val;
    const n = parseFloat(val);
    if (isNaN(n)) return val;
    if (Math.abs(n) >= 1e10) return n.toExponential(4);
    return n.toLocaleString('en-US', { maximumFractionDigits: 10 }).replace(/,/g, '\u202F');
  }

  function adjustFontSize(len) {
    const base = window.innerWidth >= 600 ? 46 : window.innerWidth <= 380 ? 32 : 40;
    const size = len > 14 ? Math.max(16, base - (len - 10) * 2.2) : base;
    displayEl.style.fontSize = size + 'px';
  }

  function applyOp(a, op, b) {
    a = parseFloat(a); b = parseFloat(b);
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? 'Error' : a / b;
    }
  }

  function addRipple(btn, e) {
    const r = document.createElement('div');
    r.className = 'ripple-ring';
    const rect = btn.getBoundingClientRect();
    const s = Math.max(rect.width, rect.height);
    const cx = (e.clientX ?? rect.left + rect.width / 2) - rect.left - s / 2;
    const cy = (e.clientY ?? rect.top + rect.height / 2) - rect.top - s / 2;
    r.style.cssText = `width:${s}px;height:${s}px;left:${cx}px;top:${cy}px`;
    btn.appendChild(r);
    setTimeout(() => r.remove(), 600);
  }

  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', e => {
      addRipple(btn, e);
      const action = btn.dataset.action;
      const val    = btn.dataset.val;

      if (action === 'clear') {
        current = '0'; prev = ''; operator = ''; freshEntry = false;
        historyEl.textContent = '';
        setDisplay('0');
        return;
      }

      if (action === 'del') {
        if (current === 'Error') { current = '0'; setDisplay('0'); return; }
        current = current.length > 1 ? current.slice(0, -1) : '0';
        setDisplay(current);
        return;
      }

      if (action === 'pct') {
        if (current === 'Error') return;
        const n = parseFloat(current);
        if (prev && operator) {
          current = String(parseFloat(prev) * n / 100);
        } else {
          current = String(n / 100);
        }
        setDisplay(current);
        return;
      }

      if (action === 'op') {
        if (current === 'Error') return;
        if (prev && operator && !freshEntry) {
          const res = applyOp(prev, opMap[operator], current);
          current = res === 'Error' ? 'Error' : String(parseFloat(res.toFixed(10)));
          setDisplay(current);
        }
        prev = current; operator = val; freshEntry = true;
        historyEl.textContent = formatNum(prev) + ' ' + val;
        return;
      }

      if (action === 'equal') {
        if (!operator || !prev) return;
        historyEl.textContent = formatNum(prev) + ' ' + operator + ' ' + formatNum(current) + ' =';
        const res = applyOp(prev, opMap[operator], current);
        current = res === 'Error' ? 'Error' : String(parseFloat(res.toFixed(10)));
        prev = ''; operator = ''; freshEntry = false;
        setDisplay(current);
        return;
      }

      if (action === 'num') {
        if (current === 'Error') { current = '0'; }
        if (freshEntry) { current = ''; freshEntry = false; }
        if (val === '.') {
          if (current.includes('.')) return;
          current = (current === '' || current === '0') ? '0.' : current + '.';
        } else if (val === '00') {
          if (current === '0') return;
          current += '00';
        } else {
          current = current === '0' ? val : current + val;
        }
        setDisplay(current);
      }
    });
  });

  /* ── Keyboard support ── */
  document.addEventListener('keydown', e => {
    const map = {
      'Enter': 'equal', '=': 'equal',
      'Backspace': 'del', 'Escape': 'clear',
      '/': ['op','÷'], '*': ['op','×'], '-': ['op','−'], '+': ['op','+'],
      '%': 'pct'
    };
    if (/^[0-9]$/.test(e.key)) {
      document.querySelector(`[data-action="num"][data-val="${e.key}"]`)?.click();
    } else if (e.key === '.') {
      document.querySelector(`[data-action="num"][data-val="."]`)?.click();
    } else if (map[e.key]) {
      const m = map[e.key];
      if (Array.isArray(m)) {
        document.querySelector(`[data-action="${m[0]}"][data-val="${m[1]}"]`)?.click();
      } else {
        document.querySelector(`[data-action="${m}"]`)?.click();
      }
    }
  });