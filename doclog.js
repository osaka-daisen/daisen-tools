/**
 * 大泉衛生 業務ツール共通 ― 書類の作成履歴と、PDFのファイル名
 *
 * これまでの困りごと
 *   1. 作成履歴がブラウザの中にしか残らず、他の人が作ったものが見えなかった
 *   2. PDFを保存するとツールの名前（「書類作成ツール - 大泉衛生」など）が
 *      ファイル名になってしまい、あとから探せなかった
 *
 * このファイルを読み込むと、どのツールでも次の2つが使えます。
 *   DocLog.printAs(ファイル名, 履歴情報)  … ファイル名を変えて印刷し、履歴も残す
 *   DocLog.record(履歴情報)              … 履歴だけ残す
 *
 * 履歴情報: { type:'見積書', client:'株式会社ABC', subject:'定期回収', amount:'12000', memo:'' }
 *
 * 使い方（各ツールのHTMLに1行足すだけ）
 *   <script src="https://osaka-daisen.github.io/daisen-tools/doclog.js" data-tool="見積書作成"></script>
 */
(function (global) {
  'use strict';

  var API = 'https://script.google.com/macros/s/AKfycbzmSkDq9_8PAc706RNqccvp0zFKVcUiO2fkwYEAxzcE41-fgMbZ-EOf9dQz5wXXnRuW/exec';
  var LS_KEY = 'daisen_sakusei_tantou';
  var CANDIDATES = ['木村', '原田', '藤川'];

  // このスクリプトタグの data-tool をツール名として使う
  var TOOL = (function () {
    var s = document.currentScript;
    if (s && s.getAttribute('data-tool')) return s.getAttribute('data-tool');
    return (document.title || '').split(/[|｜\-]/)[0].trim();
  })();

  // ── 担当者 ───────────────────────────────
  function getPerson() {
    try { return localStorage.getItem(LS_KEY) || ''; } catch (e) { return ''; }
  }
  function setPerson(v) {
    try { localStorage.setItem(LS_KEY, String(v || '').trim()); } catch (e) {}
  }

  /** 初回だけ名前を聞く。入れなくても作業は止めない。 */
  function askPerson(onDone) {
    var wrap = document.createElement('div');
    wrap.setAttribute('style',
      'position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.42);' +
      'display:flex;align-items:center;justify-content:center;padding:16px;' +
      'font-family:"BIZ UDPGothic","Yu Gothic","Hiragino Sans",sans-serif');
    var box = document.createElement('div');
    box.setAttribute('style',
      'background:#fff;border-radius:14px;max-width:360px;width:100%;padding:22px 20px;' +
      'box-shadow:0 10px 40px rgba(0,0,0,.25);color:#243029');
    box.innerHTML =
      '<div style="font-size:16px;font-weight:700;margin-bottom:6px">お名前を教えてください</div>' +
      '<div style="font-size:12.5px;line-height:1.7;color:#5b6b63;margin-bottom:14px">' +
      '作成した書類の履歴に残ります。<br>最初の1回だけです。あとから変更できます。</div>' +
      '<input id="dlg-name" list="dlg-names" placeholder="例：木村" ' +
      'style="width:100%;box-sizing:border-box;font-family:inherit;font-size:15px;padding:11px 12px;' +
      'border:1px solid #cfdcd6;border-radius:9px;margin-bottom:14px">' +
      '<datalist id="dlg-names">' + CANDIDATES.map(function (n) { return '<option value="' + n + '">'; }).join('') + '</datalist>' +
      '<div style="display:flex;gap:8px">' +
      '<button id="dlg-skip" style="flex:0 0 auto;font-family:inherit;font-size:13px;padding:11px 14px;' +
      'border:1px solid #cfdcd6;background:#fff;border-radius:9px;cursor:pointer;color:#5b6b63">あとで</button>' +
      '<button id="dlg-ok" style="flex:1;font-family:inherit;font-size:14px;font-weight:700;padding:11px 14px;' +
      'border:0;background:#1f6f5c;color:#fff;border-radius:9px;cursor:pointer">保存する</button>' +
      '</div>';
    wrap.appendChild(box);
    document.body.appendChild(wrap);

    var input = box.querySelector('#dlg-name');
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 30);

    function close(v) {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      onDone(v || '');
    }
    box.querySelector('#dlg-ok').onclick = function () {
      var v = input.value.trim();
      if (v) setPerson(v);
      close(v);
    };
    box.querySelector('#dlg-skip').onclick = function () { close(''); };
    input.onkeydown = function (ev) { if (ev.key === 'Enter') box.querySelector('#dlg-ok').click(); };
  }

  function withPerson(cb) {
    var p = getPerson();
    if (p) { cb(p); return; }
    askPerson(cb);
  }

  // ── 履歴を送る ────────────────────────────
  /** 送信が失敗しても印刷は止めない。履歴はあくまで「おまけ」の位置づけ。 */
  function record(info, cb) {
    withPerson(function (person) {
      var body = {
        tool: TOOL,
        person: person,
        type: (info && info.type) || '',
        client: (info && info.client) || '',
        subject: (info && info.subject) || '',
        amount: (info && info.amount) || '',
        memo: (info && info.memo) || ''
      };
      var done = false;
      function finish() { if (!done) { done = true; if (cb) cb(); } }
      try {
        fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },  // ← preflightを避ける
          body: JSON.stringify(body)
        }).then(finish, finish);
      } catch (e) { finish(); }
      setTimeout(finish, 1200);   // 通信を待ちすぎない
    });
  }

  // ── ファイル名 ────────────────────────────
  function today() {
    var d = new Date();
    return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  /** Windows・Macでファイル名に使えない文字を落とす */
  function safe(s) {
    return String(s || '').replace(/[\\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();
  }
  /** 「見積書_株式会社ABC_20261225」を組み立てる */
  function fileName(type, client, dateStr) {
    var parts = [safe(type)];
    if (client) parts.push(safe(client));
    parts.push(dateStr || today());
    return parts.filter(Boolean).join('_');
  }

  /** ファイル名を変えて印刷する。印刷のあとタイトルは元に戻す。 */
  function printAs(name, info) {
    var original = document.title;
    if (name) document.title = safe(name);
    function restore() {
      document.title = original;
      global.removeEventListener('afterprint', restore);
    }
    global.addEventListener('afterprint', restore);
    setTimeout(restore, 60000);   // afterprintが来ない環境の保険

    if (info) {
      record(info, function () { global.print(); });
    } else {
      global.print();
    }
  }

  global.DocLog = {
    record: record,
    printAs: printAs,
    fileName: fileName,
    today: today,
    getPerson: getPerson,
    setPerson: setPerson,
    changePerson: function () { askPerson(function () {}); },
    API: API
  };
})(window);
