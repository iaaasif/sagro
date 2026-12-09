(function () {
  'use strict';

  var BN_MONTHS = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন',
                   'জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
  var BN_MONTHS_SHORT = ['জানু','ফেব্রু','মার্চ','এপ্রিল','মে','জুন',
                         'জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
  var BN_DAYS = ['শনি','রবি','সোম','মঙ্গল','বুধ','বৃহস্পতি','শুক্র'];
  var BN_DIGITS = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];

  function bn(s) {
    return String(s).replace(/\d/g, function (d) { return BN_DIGITS[+d]; });
  }
  function pad(n) { return String(n).padStart(2, '0'); }

  function parseValue(v, mode) {
    var m;
    if (mode === 'month') {
      m = /^(\d{4})-(\d{2})/.exec(v || '');
      return m ? { y: +m[1], m: +m[2] - 1 } : null;
    }
    m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || '');
    return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
  }

  function todayParts() {
    var t = new Date();
    return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() };
  }

  function attachDatePicker(input, opts) {
    if (!input || input.dataset.dpAttached) return;
    input.dataset.dpAttached = '1';
    var mode = (opts && opts.mode) || (input.type === 'month' ? 'month' : 'date');

    var wrap = document.createElement('div');
    wrap.className = 'dp-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.classList.add('dp-native');

    var display = document.createElement('button');
    display.type = 'button';
    display.className = 'dp-display';
    display.setAttribute('aria-haspopup', 'dialog');
    display.innerHTML =
      '<span class="dp-text"></span>' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="18" rx="2"></rect>' +
      '<line x1="16" y1="2" x2="16" y2="6"></line>' +
      '<line x1="8" y1="2" x2="8" y2="6"></line>' +
      '<line x1="3" y1="10" x2="21" y2="10"></line></svg>';
    wrap.appendChild(display);

    var popup = document.createElement('div');
    popup.className = 'dp-popup';
    popup.setAttribute('role', 'dialog');
    document.body.appendChild(popup);

    var parsed = parseValue(input.value, mode) || todayParts();
    var view = { y: parsed.y, m: parsed.m };

    function refreshDisplay() {
      var v = parseValue(input.value, mode);
      var textEl = display.querySelector('.dp-text');
      if (mode === 'month') {
        textEl.textContent = v ? BN_MONTHS[v.m] + ' ' + bn(v.y) : 'মাস বেছে নাও';
      } else {
        textEl.textContent = v
          ? bn(pad(v.d)) + ' ' + BN_MONTHS[v.m] + ' ' + bn(v.y)
          : 'তারিখ বেছে নাও';
      }
    }

    function setValue(y, m, d) {
      input.value = mode === 'month'
        ? y + '-' + pad(m + 1)
        : y + '-' + pad(m + 1) + '-' + pad(d);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      refreshDisplay();
    }

    function shift(dir) {
      view.m += dir;
      if (view.m < 0) { view.m = 11; view.y--; }
      if (view.m > 11) { view.m = 0; view.y++; }
    }

    function navBtn(ch, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dp-nav';
      b.textContent = ch;
      b.addEventListener('click', onClick);
      return b;
    }

    function renderHead() {
      var head = document.createElement('div');
      head.className = 'dp-head';
      var title = document.createElement('div');
      title.className = 'dp-title';
      title.textContent = mode === 'month'
        ? bn(view.y)
        : BN_MONTHS[view.m] + ' ' + bn(view.y);
      head.appendChild(navBtn('‹', function () {
        if (mode === 'month') view.y--; else shift(-1);
        render();
      }));
      head.appendChild(title);
      head.appendChild(navBtn('›', function () {
        if (mode === 'month') view.y++; else shift(1);
        render();
      }));
      return head;
    }

    function renderDays() {
      var grid = document.createElement('div');
      grid.className = 'dp-grid';
      BN_DAYS.forEach(function (d) {
        var el = document.createElement('div');
        el.className = 'dp-dow';
        el.textContent = d;
        grid.appendChild(el);
      });

      var first = new Date(view.y, view.m, 1);
      var offset = (first.getDay() + 1) % 7; // saturday-first week
      var daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
      var today = todayParts();
      var sel = parseValue(input.value, 'date');

      for (var i = 0; i < offset; i++) {
        var blank = document.createElement('div');
        blank.className = 'dp-day';
        blank.style.visibility = 'hidden';
        grid.appendChild(blank);
      }

      for (var d = 1; d <= daysInMonth; d++) {
        (function (day) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'dp-day';
          btn.textContent = bn(day);
          if (view.y === today.y && view.m === today.m && day === today.d) {
            btn.classList.add('today');
          }
          if (sel && sel.y === view.y && sel.m === view.m && sel.d === day) {
            btn.classList.add('selected');
          }
          btn.addEventListener('click', function () {
            setValue(view.y, view.m, day);
            close();
          });
          grid.appendChild(btn);
        })(d);
      }
      return grid;
    }

    function renderMonths() {
      var grid = document.createElement('div');
      grid.className = 'dp-months';
      var sel = parseValue(input.value, 'month');
      for (var m = 0; m < 12; m++) {
        (function (month) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'dp-month';
          btn.textContent = BN_MONTHS_SHORT[month];
          if (sel && sel.y === view.y && sel.m === month) {
            btn.classList.add('selected');
          }
          btn.addEventListener('click', function () {
            setValue(view.y, month);
            close();
          });
          grid.appendChild(btn);
        })(m);
      }
      return grid;
    }

    function render() {
      popup.innerHTML = '';
      popup.appendChild(renderHead());
      popup.appendChild(mode === 'month' ? renderMonths() : renderDays());
    }

    function open() {
      var r = display.getBoundingClientRect();
      popup.classList.add('open');
      render();

      var popupH = popup.offsetHeight || 340;
      var left = Math.max(8, Math.min(r.left, window.innerWidth - popup.offsetWidth - 8));
      popup.style.left = left + 'px';
      popup.style.right = 'auto';

      var spaceBelow = window.innerHeight - r.bottom;
      if (spaceBelow < popupH + 12 && r.top > popupH + 12) {
        popup.style.top = 'auto';
        popup.style.bottom = (window.innerHeight - r.top + 8) + 'px';
      } else {
        popup.style.bottom = 'auto';
        popup.style.top = (r.bottom + 8) + 'px';
      }
    }

    function close() {
      popup.classList.remove('open');
    }

    display.addEventListener('click', function () {
      if (popup.classList.contains('open')) close(); else open();
    });

    document.addEventListener('click', function (e) {
      if (!popup.contains(e.target) && !display.contains(e.target)) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
    window.addEventListener('resize', close);

    input.addEventListener('change', refreshDisplay);
    refreshDisplay();
  }

  window.attachDatePicker = attachDatePicker;
})();
