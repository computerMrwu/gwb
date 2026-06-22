/**
 * 公文自动排版工具 — 国风雅韵增强交互
 * Refined Authority Enhancements
 *
 * 纯前端增强逻辑，不侵入 React 渲染周期
 * 功能：骨架屏管理 | 字体加载检测 | 水波纹效果 | PWA 更新提示
 */
(function () {
  'use strict';

  // ============================================================
  // 1. 骨架屏管理
  // ============================================================
  function initSkeletonScreen() {
    const SKELETON_ID = 'app-loading-skeleton';
    const skeleton = document.getElementById(SKELETON_ID);
    if (!skeleton) return;

    // 检测 React 是否已渲染完成
    function checkReactReady() {
      // 通过观察 #root 内是否出现非骨架屏的自定义元素来判断
      const root = document.getElementById('root');
      if (!root) return false;

      // React 渲染完成后，骨架屏会被替换为 React 组件
      // 检测标准：root 内有自定义元素（非文本节点），且骨架屏不再是唯一子节点
      const children = root.children;
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child.id !== SKELETON_ID && child.tagName !== 'SCRIPT') {
          return true;
        }
      }
      return false;
    }

    function dismissSkeleton() {
      if (!skeleton || skeleton.classList.contains('skeleton-fade-out')) return;

      // 添加淡出类
      skeleton.classList.add('skeleton-fade-out');

      // 动画完成后移除 DOM
      setTimeout(function () {
        if (skeleton && skeleton.parentNode) {
          skeleton.parentNode.removeChild(skeleton);
        }
      }, 400);
    }

    // 使用 MutationObserver 监听 React 渲染
    var observer = new MutationObserver(function () {
      if (checkReactReady()) {
        observer.disconnect();
        dismissSkeleton();
      }
    });

    observer.observe(document.getElementById('root'), {
      childList: true,
      subtree: true,
      attributes: false,
    });

    // 兜底：5 秒后无论如何隐藏骨架屏
    setTimeout(function () {
      if (skeleton && skeleton.parentNode) {
        dismissSkeleton();
      }
      observer.disconnect();
    }, 5000);
  }

  // ============================================================
  // 2. 字体加载检测
  // ============================================================
  function initFontDetection() {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        document.documentElement.classList.add('fonts-loaded');
      });

      // 兜底：3 秒后如果字体还未加载完成，也标记为已加载
      // （避免 Observed 字体一直不加载导致页面无状态切换）
      setTimeout(function () {
        if (!document.documentElement.classList.contains('fonts-loaded')) {
          document.documentElement.classList.add('fonts-loaded');
        }
      }, 3000);
    } else {
      // 不支持 document.fonts 的浏览器直接标记
      document.documentElement.classList.add('fonts-loaded');
    }
  }

  // ============================================================
  // 3. 按钮水波纹效果
  // ============================================================
  function initRippleEffect() {
    // 给所有 toolbar 内的按钮添加水波纹
    function addRipple(e) {
      var btn = e.currentTarget;

      // 避免已有水波纹
      if (btn.querySelector('.ripple-effect')) return;

      var ripple = document.createElement('span');
      ripple.className = 'ripple-effect';

      var rect = btn.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height);

      ripple.style.width = size + 'px';
      ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';

      btn.appendChild(ripple);

      // 自动移除
      setTimeout(function () {
        if (ripple && ripple.parentNode) {
          ripple.parentNode.removeChild(ripple);
        }
      }, 600);
    }

    // 使用事件委托监听所有按钮点击
    document.addEventListener('click', function (e) {
      var target = e.target;
      // 向上查找最近的按钮
      while (target && target !== document.body) {
        if (target.matches && target.matches('.toolbar-btn, .preview-action-btn, .settings-btn--*, .first-visit-notice-primary')) {
          addRipple.call(target, e);
          break;
        }
        target = target.parentElement;
      }
    });
  }

  // ============================================================
  // 4. 滚动提示智能控制
  // ============================================================
  function initScrollCue() {
    // 对于预览区的滚动提示，检测内容是否真的需要滚动
    var scrollCues = document.querySelectorAll('.preview-scroll-cue, .editor-scroll-cue');

    function checkScrollCue() {
      scrollCues.forEach(function (cue) {
        // 查找关联的滚动容器
        var container = cue.closest('.preview-scroll, .editor-container');
        if (!container) return;

        var scrollable = container.querySelector('.preview-scroll, .editor-textarea');
        if (!scrollable) {
          scrollable = container;
        }

        // 检测是否可滚动
        var isScrollable = scrollable.scrollHeight > scrollable.clientHeight + 5;

        if (!isScrollable) {
          cue.style.display = 'none';
        } else {
          cue.style.display = '';
        }
      });
    }

    // 延迟执行，等待 React 渲染完成
    setTimeout(checkScrollCue, 1000);
    // 窗口变化时重新检查
    window.addEventListener('resize', checkScrollCue);
  }

  // ============================================================
  // 5. PWA 更新提示
  // ============================================================
  function initPWAUpdateNotification() {
    // 监听 Service Worker 更新事件
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(function (registration) {
        registration.addEventListener('updatefound', function () {
          var installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', function () {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // 新版本已安装，显示更新提示
              showUpdateNotification();
            }
          });
        });
      });
    }

    function showUpdateNotification() {
      // 创建更新提示条
      var notice = document.createElement('div');
      notice.id = 'pwa-update-notice';
      notice.setAttribute('style',
        'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);' +
        'background:#FBF8F5;border:1px solid #E5DDD4;' +
        'border-radius:6px;box-shadow:0 8px 24px rgba(44,24,16,0.12);' +
        'padding:12px 20px;display:flex;align-items:center;gap:14px;' +
        'z-index:99999;font-family:"Noto Sans SC","Microsoft YaHei",sans-serif;' +
        'font-size:14px;color:#2C1810;animation:update-notice-enter 0.3s ease-out'
      );

      notice.innerHTML =
        '<span>✨ 新版本已就绪</span>' +
        '<button id="pwa-update-btn" style="' +
        'background:#C41E24;color:#fff;border:none;border-radius:4px;' +
        'padding:6px 16px;cursor:pointer;font-size:13px;font-weight:500;' +
        'transition:background 0.2s ease">立即刷新</button>' +
        '<button id="pwa-update-dismiss" style="' +
        'background:transparent;color:#8A7A6E;border:none;border-radius:4px;' +
        'padding:6px 8px;cursor:pointer;font-size:13px">稍后</button>';

      document.body.appendChild(notice);

      // 添加入场动画样式
      if (!document.getElementById('pwa-update-style')) {
        var style = document.createElement('style');
        style.id = 'pwa-update-style';
        style.textContent =
          '@keyframes update-notice-enter {' +
          'from { opacity:0; transform:translateX(-50%) translateY(12px); }' +
          'to   { opacity:1; transform:translateX(-50%) translateY(0); }' +
          '}';
        document.head.appendChild(style);
      }

      // 刷新按钮
      document.getElementById('pwa-update-btn').addEventListener('click', function () {
        window.location.reload();
      });

      // 关闭按钮
      document.getElementById('pwa-update-dismiss').addEventListener('click', function () {
        if (notice.parentNode) notice.parentNode.removeChild(notice);
      });
    }
  }

  // ============================================================
  // 6. 添加水波纹 CSS 样式
  // ============================================================
  function addRippleStyles() {
    var style = document.createElement('style');
    style.textContent =
      '.ripple-effect{' +
      'position:absolute;border-radius:50%;' +
      'background:rgba(255,255,255,0.3);' +
      'transform:scale(0);' +
      'animation:ripple-anim 0.6s ease-out;' +
      'pointer-events:none;' +
      'z-index:1;' +
      '}' +
      '@keyframes ripple-anim{' +
      'to{transform:scale(4);opacity:0}' +
      '}' +
      'button{touch-action:manipulation}';
    document.head.appendChild(style);
  }

  // ============================================================
  // 初始化
  // ============================================================
  // 等待 DOM 就绪后执行
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      addRippleStyles();
      initSkeletonScreen();
      initFontDetection();
      initRippleEffect();
      initScrollCue();
      initPWAUpdateNotification();
    });
  } else {
    addRippleStyles();
    initSkeletonScreen();
    initFontDetection();
    initRippleEffect();
    initScrollCue();
    initPWAUpdateNotification();
  }
})();