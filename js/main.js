/**
 * FC NIGHTLINE テストページ
 *  1. 右PCエリア：ul#flowList の li を複製して、縦に無限ループさせる
 *  2. 左PCエリア：スクロール位置に合わせて目次の現在地をハイライト
 * JSが動かない環境でも、リストと目次はそのまま表示される（動きがないだけ）
 */
(function () {
  'use strict';

  /* ---------------------------------------
     1. 画像の縦流れ（無限ループ）
     HTMLの li をそのまま1セット複製し、
     CSSで -50% 移動 → 1周したところで先頭に戻る
  --------------------------------------- */
  var list = document.getElementById('flowList');
  var SPEED = 40; // 1秒あたりに流れるpx（大きいほど速い）

  function setupFlow() {
    if (!list || list.dataset.cloned) return;

    var items = Array.prototype.slice.call(list.children);
    items.forEach(function (li) {
      var clone = li.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      list.appendChild(clone);
    });
    list.dataset.cloned = 'true';
    list.classList.add('is-loop');
    updateDuration();
  }

  // 画像の枚数・高さが変わっても同じ速さで流れるように、時間を計算
  function updateDuration() {
    if (!list) return;
    var oneLap = list.scrollHeight / 2;
    if (oneLap > 0) {
      list.style.setProperty('--flow-dur', (oneLap / SPEED) + 's');
    }
  }

  // 画像読み込み後に高さが確定するので load で計算し直す
  window.addEventListener('load', function () {
    setupFlow();
    updateDuration();
  });
  window.addEventListener('resize', updateDuration);
  setupFlow();

  /* ---------------------------------------
     2. 目次の現在地ハイライト
  --------------------------------------- */
  var links = document.querySelectorAll('#toc a');
  if (!links.length || !('IntersectionObserver' in window)) return;

  var linkMap = {};
  links.forEach(function (a) {
    linkMap[a.getAttribute('href').slice(1)] = a;
  });

  function setCurrent(id) {
    links.forEach(function (a) { a.classList.remove('is-current'); });
    if (linkMap[id]) linkMap[id].classList.add('is-current');
  }

  // 目次の最後の項目（お問い合わせ）のid
  var lastId = links[links.length - 1].getAttribute('href').slice(1);

  // ページ最下段までスクロールしたか（2pxの誤差を許容）
  function isAtBottom() {
    return window.innerHeight + window.pageYOffset >=
      document.documentElement.scrollHeight - 2;
  }

  // 画面の上から40%あたりのラインに来たセクションを「現在地」とする
  // ただし最下段では、最後のセクションが短くてラインに届かないため
  // 最後の項目を強制的に現在地にする
  var secObserver = new IntersectionObserver(function (entries) {
    if (isAtBottom()) {
      setCurrent(lastId);
      return;
    }
    entries.forEach(function (entry) {
      if (entry.isIntersecting) setCurrent(entry.target.id);
    });
  }, { rootMargin: '-40% 0px -60% 0px' });

  Object.keys(linkMap).forEach(function (id) {
    var sec = document.getElementById(id);
    if (sec) secObserver.observe(sec);
  });

  // 最下段に着いた／最下段から離れたときの切り替え
  var wasBottom = false;
  window.addEventListener('scroll', function () {
    var bottom = isAtBottom();
    if (bottom && !wasBottom) {
      setCurrent(lastId);
    } else if (!bottom && wasBottom) {
      // 最下段から戻ったら、40%ラインにあるセクションに戻す
      var y = window.innerHeight * 0.4;
      Object.keys(linkMap).forEach(function (id) {
        var sec = document.getElementById(id);
        if (!sec) return;
        var r = sec.getBoundingClientRect();
        if (r.top <= y && r.bottom > y) setCurrent(id);
      });
    }
    wasBottom = bottom;
  }, { passive: true });
})();
