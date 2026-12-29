/**
 * 微信小游戏适配器
 * 将PixiJS适配到微信小游戏的Canvas环境
 */

/**
 * 检测是否在微信小游戏环境中运行
 */
export function isWechatMiniGame() {
  return typeof wx !== 'undefined' && typeof wx.createCanvas === 'function';
}

/**
 * 微信小游戏Canvas适配
 * 在微信小游戏中，需要使用wx.createCanvas()获取canvas对象
 */
export function getCanvas() {
  if (isWechatMiniGame()) {
    return wx.createCanvas();
  }
  return document.createElement('canvas');
}

/**
 * 微信小游戏图片加载适配
 */
export function loadImage(src) {
  if (isWechatMiniGame()) {
    return new Promise((resolve, reject) => {
      const img = wx.createImage();
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = src;
    });
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * 微信小游戏触摸事件适配
 * 将微信触摸事件转换为标准PointerEvent
 */
export function adaptTouchEvents(canvas) {
  if (!isWechatMiniGame()) return;

  const touchToPointer = (touch, type) => {
    return {
      type,
      clientX: touch.clientX,
      clientY: touch.clientY,
      offsetX: touch.clientX,
      offsetY: touch.clientY,
      pageX: touch.clientX,
      pageY: touch.clientY,
      pointerId: touch.identifier,
      pointerType: 'touch',
      preventDefault: () => {},
      stopPropagation: () => {},
    };
  };

  wx.onTouchStart((res) => {
    res.touches.forEach(touch => {
      canvas.dispatchEvent(touchToPointer(touch, 'pointerdown'));
    });
  });

  wx.onTouchMove((res) => {
    res.touches.forEach(touch => {
      canvas.dispatchEvent(touchToPointer(touch, 'pointermove'));
    });
  });

  wx.onTouchEnd((res) => {
    res.changedTouches.forEach(touch => {
      canvas.dispatchEvent(touchToPointer(touch, 'pointerup'));
    });
  });
}

/**
 * 微信小游戏存储适配
 */
export const storage = {
  getItem(key) {
    if (isWechatMiniGame()) {
      try {
        return wx.getStorageSync(key);
      } catch (e) {
        return null;
      }
    }
    return localStorage.getItem(key);
  },

  setItem(key, value) {
    if (isWechatMiniGame()) {
      try {
        wx.setStorageSync(key, value);
      } catch (e) {}
    } else {
      localStorage.setItem(key, value);
    }
  },

  removeItem(key) {
    if (isWechatMiniGame()) {
      try {
        wx.removeStorageSync(key);
      } catch (e) {}
    } else {
      localStorage.removeItem(key);
    }
  },
};

/**
 * 微信小游戏网络请求适配
 */
export function fetch(url, options = {}) {
  if (isWechatMiniGame()) {
    return new Promise((resolve, reject) => {
      wx.request({
        url,
        method: options.method || 'GET',
        data: options.body,
        header: options.headers || {},
        success: (res) => {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            json: () => Promise.resolve(res.data),
            text: () => Promise.resolve(JSON.stringify(res.data)),
          });
        },
        fail: (err) => reject(err),
      });
    });
  }
  return window.fetch(url, options);
}

/**
 * 微信小游戏分享
 */
export function shareAppMessage(title, imageUrl) {
  if (isWechatMiniGame()) {
    wx.shareAppMessage({
      title,
      imageUrl,
    });
  }
}

/**
 * 微信小游戏登录
 */
export function wxLogin() {
  if (!isWechatMiniGame()) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => resolve(res.code),
      fail: (err) => reject(err),
    });
  });
}

/**
 * 获取系统信息
 */
export function getSystemInfo() {
  if (isWechatMiniGame()) {
    return new Promise((resolve) => {
      wx.getSystemInfo({
        success: resolve,
      });
    });
  }
  return Promise.resolve({
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    pixelRatio: window.devicePixelRatio || 1,
    platform: 'web',
  });
}
