import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, getDoc, updateDoc, deleteDoc, doc, query, orderBy, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2u0J2_e0Z7a6o5y8o7e4x2t9w1v3u5s7",
  authDomain: "defense-news-app.firebaseapp.com",
  projectId: "defense-news-app",
  storageBucket: "defense-news-app.appspot.com",
  messagingSenderId: "104857291048",
  appId: "1:104857291048:web:9f8e7d6c5b4a3210fedcba"
};

const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbx_example_gas_url_for_video_upload/exec";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let userRole = 'guest';
let currentRoomUser = null;
let allNews = [];
let currentFilter = 'all';
let currentSlideIndex = 0;
let slideInterval = null;
let activeAudio = null;
let currentPlayingId = null;
let currentReportFilter = 'all';
let cachedReports = [];
let cachedTasks = [];
let cachedAdjustments = [];

const ROOM_CREDENTIALS = {
  "104": "room104",
  "105": "room105",
  "108": "room108",
  "109": "room109",
  "110": "room110",
  "111": "room111",
  "112": "room112",
  "113": "room113",
  "114": "room114"
};

const ALL_ROOMS = ["104", "105", "108", "109", "110", "111", "112", "113", "114"];

const AUDIO_LIBRARY = [
  { id: "alert1", name: "警报音效 1", url: "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" },
  { id: "alert2", name: "通知提示音 2", url: "https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3" },
  { id: "alert3", name: "系统提示音 3", url: "https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3" }
];

function getWeekNumber(d) {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getMonthTag(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getYearTag(d) {
  return `${d.getFullYear()}`;
}

function playNotificationTone() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.25);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch (e) {}
}

window.checkInAppBrowser = function () {
  const ua = navigator.userAgent || navigator.vendor || window.opera || '';
  const isInApp = /FBAN|FBAV|Zalo|Line|Instagram|MicroMessenger|WeChat/i.test(ua);
  const banner = document.getElementById('inapp-browser-banner');
  if (isInApp && banner) {
    banner.classList.remove('hidden');
  }
};

window.copyCurrentUrl = function () {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(window.location.href).then(() => {
      alert('✅ 链接已复制，请在外部浏览器中打开');
    }).catch(() => {});
  }
};

function isMobileDevice() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
}

function isInsideDaNang(lat, lng) {
  return lat >= 15.90 && lat <= 16.25 && lng >= 107.95 && lng <= 108.40;
}

async function enforceAccessPolicy() {
  if (userRole === 'admin') {
    const gate = document.getElementById('access-restriction-gate');
    if (gate) gate.classList.add('hidden');
    return;
  }

  const gate = document.getElementById('access-restriction-gate');
  const msg = document.getElementById('access-restriction-msg');

  if (!isMobileDevice()) {
    if (gate && msg) {
      msg.innerText = '普通访客仅限使用移动设备访问本系统（管理员不受此限制）。';
      gate.classList.remove('hidden');
    }
    return;
  }

  if (!navigator.geolocation) {
    if (gate && msg) {
      msg.innerText = '您的设备不支持定位功能，无法验证岘港市访问范围。';
      gate.classList.remove('hidden');
    }
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      if (isInsideDaNang(latitude, longitude)) {
        if (gate) gate.classList.add('hidden');
      } else {
        if (gate && msg) {
          msg.innerText = '当前位置不在岘港市范围内，普通访客暂无法查看系统内容。';
          gate.classList.remove('hidden');
        }
      }
    },
    () => {
      if (gate && msg) {
        msg.innerText = '请开启位置权限以验证您是否在岘港市范围内。';
        gate.classList.remove('hidden');
      }
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

window.retryLocationCheck = function () {
  enforceAccessPolicy();
};

signInAnonymously(auth).catch((err) => {
  console.error("Anonymous auth error:", err);
});

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  const savedRole = localStorage.getItem('userRole');
  const savedRoom = localStorage.getItem('currentRoomUser');

  if (savedRole === 'admin') {
    userRole = 'admin';
    currentRoomUser = savedRoom || 'Admin 管理员';
    onRoleUpdated();
  } else if (savedRoom && ROOM_CREDENTIALS[savedRoom]) {
    userRole = 'member';
    currentRoomUser = savedRoom;
    onRoleUpdated();
  } else {
    userRole = 'guest';
    currentRoomUser = null;
    onRoleUpdated();
  }

  enforceAccessPolicy();
  await loadNews();
  await loadFullScoreSummary();
  await loadMemberReports();
  await loadTasks();
  await loadFeedbacks();
  listenToNotifications();
});

function onRoleUpdated() {
  const badge = document.getElementById('user-role-badge');
  const adminCreateBtn = document.getElementById('admin-create-post-btn');
  const adminChatNav = document.getElementById('admin-chat-nav-btn');
  const adminFeedbackNav = document.getElementById('admin-feedback-nav-btn');
  const adminAdjustBox = document.getElementById('admin-score-adjust-box');
  const logoutBtn = document.getElementById('logout-btn');
  const roomLoginBtn = document.getElementById('room-login-btn');

  if (userRole === 'admin') {
    if (badge) {
      badge.innerText = `🛡️ ${currentRoomUser || 'Admin 管理员'}`;
      badge.className = "text-xs px-3 py-1 rounded-full bg-amber-900/70 text-amber-300 border border-amber-500/40";
    }
    if (adminCreateBtn) adminCreateBtn.classList.remove('hidden');
    if (adminChatNav) adminChatNav.classList.remove('hidden');
    if (adminFeedbackNav) adminFeedbackNav.classList.remove('hidden');
    if (adminAdjustBox) adminAdjustBox.classList.remove('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    if (roomLoginBtn) roomLoginBtn.classList.add('hidden');
  } else if (userRole === 'member') {
    if (badge) {
      badge.innerText = `🏠 房间 ${currentRoomUser}`;
      badge.className = "text-xs px-3 py-1 rounded-full bg-emerald-900/70 text-emerald-300 border border-emerald-500/40";
    }
    if (adminCreateBtn) adminCreateBtn.classList.add('hidden');
    if (adminChatNav) adminChatNav.classList.add('hidden');
    if (adminFeedbackNav) adminFeedbackNav.classList.add('hidden');
    if (adminAdjustBox) adminAdjustBox.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    if (roomLoginBtn) roomLoginBtn.classList.add('hidden');
  } else {
    if (badge) {
      badge.innerText = "👤 访客模式";
      badge.className = "text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700";
    }
    if (adminCreateBtn) adminCreateBtn.classList.add('hidden');
    if (adminChatNav) adminChatNav.classList.add('hidden');
    if (adminFeedbackNav) adminFeedbackNav.classList.add('hidden');
    if (adminAdjustBox) adminAdjustBox.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.add('hidden');
    if (roomLoginBtn) roomLoginBtn.classList.remove('hidden');
  }

  enforceAccessPolicy();
  renderNews();
  renderMemberReports();
  renderTasks();
}

window.openRoomLoginModal = function () {
  document.getElementById('room-login-modal').classList.remove('hidden');
};

window.closeRoomLoginModal = function () {
  document.getElementById('room-login-modal').classList.add('hidden');
};

window.submitRoomLogin = function () {
  const inputVal = document.getElementById('room-login-input').value.trim();
  const passVal = document.getElementById('room-pass-input').value.trim();

  if (inputVal.toLowerCase() === 'admin' && passVal === 'admin1234') {
    userRole = 'admin';
    currentRoomUser = 'Admin 管理员';
    localStorage.setItem('userRole', 'admin');
    localStorage.setItem('currentRoomUser', currentRoomUser);
    closeRoomLoginModal();
    onRoleUpdated();
    alert('✅ 管理员登录成功!');
    return;
  }

  if (ROOM_CREDENTIALS[inputVal] && ROOM_CREDENTIALS[inputVal] === passVal) {
    userRole = 'member';
    currentRoomUser = inputVal;
    localStorage.setItem('userRole', 'member');
    localStorage.setItem('currentRoomUser', currentRoomUser);
    closeRoomLoginModal();
    onRoleUpdated();
    alert(`✅ 房间 [${inputVal}] 登录成功!`);
    return;
  }

  alert('❌ 房间号或密码错误!');
};

window.logoutUser = function () {
  userRole = 'guest';
  currentRoomUser = null;
  localStorage.removeItem('userRole');
  localStorage.removeItem('currentRoomUser');
  onRoleUpdated();
  alert('已退出登录');
};

window.switchTab = function (tabName) {
  const tabs = ['news', 'scores', 'report', 'tasks', 'feedback', 'admin-chat', 'admin-feedback'];
  tabs.forEach(t => {
    const section = document.getElementById(`section-${t}`);
    const navBtn = document.getElementById(`nav-${t}`);
    if (section) section.classList.add('hidden');
    if (navBtn) {
      navBtn.classList.remove('bg-sky-600/30', 'text-sky-300', 'border', 'border-sky-500/40');
      navBtn.classList.add('text-slate-300', 'hover:bg-slate-800/80');
    }
  });

  const targetSection = document.getElementById(`section-${tabName}`);
  const targetNav = document.getElementById(`nav-${tabName}`);
  if (targetSection) targetSection.classList.remove('hidden');
  if (targetNav) {
    targetNav.classList.remove('text-slate-300', 'hover:bg-slate-800/80');
    targetNav.classList.add('bg-sky-600/30', 'text-sky-300', 'border', 'border-sky-500/40');
  }

  if (tabName === 'scores') loadFullScoreSummary();
  if (tabName === 'report') loadMemberReports();
  if (tabName === 'tasks') loadTasks();
  if (tabName === 'feedback') loadFeedbacks();
  if (tabName === 'admin-feedback') loadAdminFeedbacks();
  if (tabName === 'admin-chat') loadAdminChat();
};

function getCategoryBadge(category) {
  if (category === 'notice') return `<span class="text-xs px-2.5 py-1 rounded-full bg-amber-900/60 text-amber-300 border border-amber-600/40">📢 公告</span>`;
  if (category === 'activity') return `<span class="text-xs px-2.5 py-1 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-600/40">🎉 活动</span>`;
  if (category === 'security') return `<span class="text-xs px-2.5 py-1 rounded-full bg-rose-900/60 text-rose-300 border border-rose-600/40">🛡️ 安全</span>`;
  return `<span class="text-xs px-2.5 py-1 rounded-full bg-sky-900/60 text-sky-300 border border-sky-600/40">📰 综合</span>`;
}

function getMediaHtml(item, isDetail = false) {
  if (!item.mediaUrl) return '';
  if (item.mediaType === 'video') {
    return `<video src="${item.mediaUrl}" controls class="w-full ${isDetail ? 'max-h-96' : 'h-48'} object-cover rounded-xl bg-black"></video>`;
  }
  return `<img src="${item.mediaUrl}" alt="${item.title || ''}" class="w-full ${isDetail ? 'max-h-96' : 'h-48'} object-cover rounded-xl">`;
}

function buildShareLinks(post) {
  const shareUrl = encodeURIComponent(window.location.href);
  const shareText = encodeURIComponent(`${post.title || '宿舍资讯'} - ${post.content || ''}`);
  return `
    <div class="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs">
      <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" class="px-2.5 py-1 rounded-lg bg-blue-900/50 text-blue-300 hover:bg-blue-800/60">Facebook</a>
      <a href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" class="px-2.5 py-1 rounded-lg bg-sky-900/50 text-sky-300 hover:bg-sky-800/60">X / Twitter</a>
      <a href="https://social-plugins.line.me/lineit/share?url=${shareUrl}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-900/50 text-emerald-300 hover:bg-emerald-800/60">LINE</a>
      <button onclick="copyPostShareLink('${post.id}')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700">📋 复制链接</button>
    </div>
  `;
}

window.copyPostShareLink = function (postId) {
  const url = `${window.location.origin}${window.location.pathname}?post=${postId}`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => alert('✅ 文章链接已复制!'));
  }
};

function renderHeroSlideshow(newsList) {
  const container = document.getElementById('hero-slideshow');
  if (!container) return;

  const featured = newsList.filter(n => n.mediaUrl).slice(0, 5);
  if (featured.length === 0) {
    container.innerHTML = '';
    return;
  }

  if (currentSlideIndex >= featured.length) currentSlideIndex = 0;

  container.innerHTML = `
    <div class="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/80 shadow-xl">
      <div class="h-56 sm:h-72 w-full relative">
        ${featured[currentSlideIndex].mediaType === 'video'
          ? `<video src="${featured[currentSlideIndex].mediaUrl}" autoplay muted loop playsinline class="w-full h-full object-cover"></video>`
          : `<img src="${featured[currentSlideIndex].mediaUrl}" class="w-full h-full object-cover">`
        }
        <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
        <div class="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            ${getCategoryBadge(featured[currentSlideIndex].category)}
            <h2 onclick="openPostDetail('${featured[currentSlideIndex].id}')" class="text-lg sm:text-2xl font-bold text-white mt-1 cursor-pointer hover:text-sky-300">${featured[currentSlideIndex].title}</h2>
          </div>
          <div class="flex gap-1.5">
            ${featured.map((_, idx) => `<button onclick="goToSlide(${idx})" class="w-2.5 h-2.5 rounded-full ${idx === currentSlideIndex ? 'bg-sky-400' : 'bg-slate-600'}"></button>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  if (slideInterval) clearInterval(slideInterval);
  slideInterval = setInterval(() => {
    currentSlideIndex = (currentSlideIndex + 1) % featured.length;
    renderHeroSlideshow(newsList);
  }, 5000);
}

window.goToSlide = function (idx) {
  currentSlideIndex = idx;
  renderHeroSlideshow(allNews);
};

async function loadNews() {
  try {
    const q = query(collection(db, "news"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allNews = [];
    snap.forEach(docSnap => {
      allNews.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderHeroSlideshow(allNews);
    renderNews();

    const params = new URLSearchParams(window.location.search);
    const targetPostId = params.get('post');
    if (targetPostId) {
      openPostDetail(targetPostId);
    }
  } catch (e) {
    console.error("Load news error:", e);
  }
}

window.filterNews = function (category) {
  currentFilter = category;
  renderNews();
};

function renderNews() {
  const listEl = document.getElementById('news-list');
  if (!listEl) return;

  const searchVal = (document.getElementById('news-search')?.value || '').trim().toLowerCase();

  const filtered = allNews.filter(item => {
    const matchCat = currentFilter === 'all' || item.category === currentFilter;
    const matchSearch = !searchVal ||
      (item.title && item.title.toLowerCase().includes(searchVal)) ||
      (item.content && item.content.toLowerCase().includes(searchVal));
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="col-span-full text-center text-slate-400 py-10">暂无相关资讯</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(post => {
    const likes = post.likes || 0;
    return `
      <article class="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-sky-500/40 transition">
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            ${getCategoryBadge(post.category)}
            <span class="text-xs text-slate-400">${post.date || ''}</span>
          </div>
          ${getMediaHtml(post, false)}
          <h3 onclick="openPostDetail('${post.id}')" class="text-lg font-bold text-white mt-3 cursor-pointer hover:text-sky-300">${post.title || ''}</h3>
          <p class="text-sm text-slate-300 mt-1.5 line-clamp-3">${post.content || ''}</p>
        </div>
        <div>
          <div class="flex items-center justify-between mt-4 pt-2 border-t border-slate-800/60">
            <button onclick="likePost('${post.id}')" class="text-xs px-3 py-1.5 rounded-lg bg-rose-950/60 text-rose-300 hover:bg-rose-900/60">❤️ 赞 (${likes})</button>
            <div class="flex gap-2">
              <button onclick="openPostDetail('${post.id}')" class="text-xs px-3 py-1.5 rounded-lg bg-sky-900/60 text-sky-300 hover:bg-sky-800/60">详情</button>
              ${userRole === 'admin' ? `<button onclick="deletePost('${post.id}')" class="text-xs px-2.5 py-1.5 rounded-lg bg-red-950 text-red-300 hover:bg-red-900">删除</button>` : ''}
            </div>
          </div>
          ${buildShareLinks(post)}
        </div>
      </article>
    `;
  }).join('');
}

window.likePost = async function (postId) {
  const post = allNews.find(p => p.id === postId);
  if (!post) return;
  const newLikes = (post.likes || 0) + 1;
  post.likes = newLikes;
  renderNews();
  try {
    await updateDoc(doc(db, "news", postId), { likes: newLikes });
  } catch (e) {}
};

window.openPostDetail = function (postId) {
  const post = allNews.find(p => p.id === postId);
  if (!post) return;
  const modal = document.getElementById('post-detail-modal');
  const contentEl = document.getElementById('post-detail-content');
  if (!modal || !contentEl) return;

  contentEl.innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-3">
      ${getCategoryBadge(post.category)}
      <span class="text-xs text-slate-400">${post.date || ''}</span>
    </div>
    <h2 class="text-2xl font-bold text-white mb-4">${post.title || ''}</h2>
    ${getMediaHtml(post, true)}
    <p class="text-slate-200 whitespace-pre-line mt-4 leading-relaxed">${post.content || ''}</p>
    ${buildShareLinks(post)}
  `;
  modal.classList.remove('hidden');
};

window.closePostDetailModal = function () {
  document.getElementById('post-detail-modal').classList.add('hidden');
};

window.openCreatePostModal = function () {
  if (userRole !== 'admin') return alert('仅限管理员发布内容!');
  document.getElementById('create-post-modal').classList.remove('hidden');
};

window.closeCreatePostModal = function () {
  document.getElementById('create-post-modal').classList.add('hidden');
};

window.createNewsPost = async function () {
  if (userRole !== 'admin') return alert('仅限管理员发布内容!');
  const title = document.getElementById('new-post-title').value.trim();
  const category = document.getElementById('new-post-category').value;
  const content = document.getElementById('new-post-content').value.trim();
  const mediaUrl = document.getElementById('new-post-media-url').value.trim();
  const mediaType = document.getElementById('new-post-media-type').value;

  if (!title || !content) return alert('请填写标题和正文!');

  try {
    await addDoc(collection(db, "news"), {
      title,
      category,
      content,
      mediaUrl,
      mediaType,
      likes: 0,
      date: new Date().toLocaleString('lo-LA'),
      createdAt: new Date()
    });
    document.getElementById('new-post-title').value = '';
    document.getElementById('new-post-content').value = '';
    document.getElementById('new-post-media-url').value = '';
    closeCreatePostModal();
    alert('✅ 发布成功!');
    loadNews();
  } catch (e) {
    alert('发布失败: ' + e.message);
  }
};

window.deletePost = async function (postId) {
  if (userRole !== 'admin') return alert('仅限管理员删除!');
  if (!confirm('确定要删除这条资讯吗?')) return;
  try {
    await deleteDoc(doc(db, "news", postId));
    alert('✅ 已删除');
    loadNews();
  } catch (e) {
    alert('删除失败: ' + e.message);
  }
};

async function loadFullScoreSummary() {
  try {
    const [tasksSnap, adjSnap] = await Promise.all([
      getDocs(collection(db, "tasks")),
      getDocs(collection(db, "score_adjustments"))
    ]);

    cachedTasks = [];
    tasksSnap.forEach(d => cachedTasks.push({ id: d.id, ...d.data() }));

    cachedAdjustments = [];
    adjSnap.forEach(d => cachedAdjustments.push({ id: d.id, ...d.data() }));

    renderScoreSummary();
  } catch (e) {
    console.error("Load scores error:", e);
  }
}

window.renderScoreSummary = function () {
  const period = document.getElementById('score-period-select')?.value || 'all';
  const now = new Date();
  const currentWeek = getWeekNumber(now);
  const currentMonth = getMonthTag(now);
  const currentYear = getYearTag(now);

  const matchPeriod = (item) => {
    const dt = item.createdAt?.toDate ? item.createdAt.toDate() : (item.date ? new Date(item.date) : now);
    const wTag = item.weekTag || getWeekNumber(dt);
    const mTag = getMonthTag(dt);
    const yTag = getYearTag(dt);

    if (period === 'week') return wTag === currentWeek;
    if (period === 'month') return mTag === currentMonth;
    if (period === 'year') return yTag === currentYear;
    return true;
  };

  const scoresMap = {};
  ALL_ROOMS.forEach(r => {
    scoresMap[r] = { room: r, taskPoints: 0, adjPoints: 0, total: 0 };
  });

  cachedTasks.filter(matchPeriod).forEach(t => {
    const r = String(t.room || '').trim();
    if (scoresMap[r]) {
      const pts = Number(t.points || 10);
      scoresMap[r].taskPoints += pts;
      scoresMap[r].total += pts;
    }
  });

  cachedAdjustments.filter(matchPeriod).forEach(a => {
    const r = String(a.room || '').trim();
    if (scoresMap[r]) {
      const pts = Number(a.points || 0);
      scoresMap[r].adjPoints += pts;
      scoresMap[r].total += pts;
    }
  });

  const sortedRooms = Object.values(scoresMap).sort((a, b) => b.total - a.total);

  const dashEl = document.getElementById('score-dashboard-cards');
  if (dashEl) {
    dashEl.innerHTML = sortedRooms.map((item, idx) => `
      <div class="bg-slate-900/90 border ${idx === 0 ? 'border-amber-400/60' : 'border-slate-800'} rounded-2xl p-4">
        <div class="flex items-center justify-between">
          <span class="text-sm font-bold text-white">🏠 房间 ${item.room}</span>
          <span class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-sky-300">#${idx + 1}</span>
        </div>
        <div class="text-2xl font-extrabold text-emerald-400 mt-2">${item.total} 分</div>
        <div class="text-xs text-slate-400 mt-1">任务: ${item.taskPoints} | 奖惩: ${item.adjPoints >= 0 ? '+' + item.adjPoints : item.adjPoints}</div>
      </div>
    `).join('');
  }

  const tableBody = document.getElementById('score-table-body');
  if (tableBody) {
    tableBody.innerHTML = sortedRooms.map((item, idx) => `
      <tr class="border-b border-slate-800/80 hover:bg-slate-800/40">
        <td class="py-3 px-4 font-bold text-slate-300">#${idx + 1}</td>
        <td class="py-3 px-4 font-bold text-white">房间 ${item.room}</td>
        <td class="py-3 px-4 text-sky-300">${item.taskPoints}</td>
        <td class="py-3 px-4 ${item.adjPoints >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${item.adjPoints >= 0 ? '+' + item.adjPoints : item.adjPoints}</td>
        <td class="py-3 px-4 font-extrabold text-amber-300">${item.total} 分</td>
      </tr>
    `).join('');
  }

  const adjListEl = document.getElementById('score-adjustments-log');
  if (adjListEl) {
    const recentAdj = cachedAdjustments.slice().reverse().slice(0, 15);
    adjListEl.innerHTML = recentAdj.length === 0
      ? `<p class="text-xs text-slate-400">暂无加减分记录</p>`
      : recentAdj.map(a => `
        <div class="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-xl px-3 py-2 text-xs">
          <div>
            <span class="font-bold text-white">房间 ${a.room}</span>
            <span class="text-slate-400 ml-2">${a.reason || ''}</span>
          </div>
          <span class="font-bold ${Number(a.points) >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
            ${Number(a.points) >= 0 ? '+' + a.points : a.points} 分
          </span>
        </div>
      `).join('');
  }
};

window.submitScoreAdjustment = async function () {
  if (userRole !== 'admin') return alert('仅限管理员调整分数!');
  const room = document.getElementById('adj-room-select').value;
  const points = Number(document.getElementById('adj-points-input').value);
  const reason = document.getElementById('adj-reason-input').value.trim();

  if (!room || isNaN(points) || points === 0) return alert('请选择房间并输入有效分值!');

  try {
    const now = new Date();
    await addDoc(collection(db, "score_adjustments"), {
      room,
      points,
      reason: reason || (points > 0 ? '表现优秀加分' : '违规扣分'),
      weekTag: getWeekNumber(now),
      date: now.toLocaleString('lo-LA'),
      createdAt: now
    });
    document.getElementById('adj-points-input').value = '';
    document.getElementById('adj-reason-input').value = '';
    alert('✅ 分数调整已保存!');
    await loadFullScoreSummary();
  } catch (e) {
    alert('保存失败: ' + e.message);
  }
};

function checkVideoDuration(file) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = function () {
      window.URL.revokeObjectURL(video.src);
      resolve(video.duration || 0);
    };
    video.onerror = function () {
      resolve(0);
    };
    video.src = URL.createObjectURL(file);
  });
}

async function uploadMediaSmart(file) {
  const base64Data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const resp = await fetch(GAS_WEB_APP_URL, {
    method: 'POST',
    body: JSON.stringify({
      filename: `${Date.now()}_${file.name}`,
      mimeType: file.type || 'video/mp4',
      base64: base64Data
    })
  });

  const result = await resp.json();
  if (!result || !result.url) {
    throw new Error(result?.error || 'Google Drive 上传失败');
  }

  return {
    name: file.name,
    type: file.type || 'video/mp4',
    url: result.url
  };
}

// 🔓 管理员批准指定房间在指定周次重新提交 1 次视频报告
window.grantResubmitPermission = async (roomName, weekTag) => {
  if (userRole !== 'admin') {
    alert('⚠️ 仅限管理员!');
    return;
  }
  if (!roomName || !weekTag) {
    alert('⚠️ 缺少房间或周次信息!');
    return;
  }

  try {
    const permDocId = `${roomName}_${weekTag}`;
    await setDoc(doc(db, "report_resubmit_permissions", permDocId), {
      room: roomName,
      weekTag: weekTag,
      allowResubmit: true,
      grantedBy: currentRoomUser || 'Admin',
      updatedAt: new Date()
    }, { merge: true });

    alert(`✅ 已批准 [${roomName}] 在 [${weekTag}] 重新提交 1 次报告!`);
  } catch (e) {
    alert('错误: ' + e.message);
  }
};

// ✅ 规则：每周可提交 1 次（任意日期及时间均可）；若本周已提交，需先由管理员批准重新提交权限
window.submitMemberReport = async () => {
  if (!currentRoomUser || currentRoomUser.includes('Admin') || currentRoomUser.includes('创作者')) {
    alert('请先使用房间ID登录!');
    document.getElementById('room-login-modal').classList.remove('hidden');
    return;
  }

  const now = new Date();
  const name = document.getElementById('member-name').value.trim();
  const description = document.getElementById('member-task-desc').value.trim();
  const fileInput = document.getElementById('member-media-files');
  const statusText = document.getElementById('member-upload-status');

  if (!name || !description) return alert('请完整输入信息');

  const files = fileInput ? fileInput.files : [];
  if (!files || files.length === 0) return alert('提交前请先打开相机录制实时视频!');

  const videoFile = files[0];

  statusText.innerText = `⏳ 正在检查视频时长...`;
  const duration = await checkVideoDuration(videoFile);
  if (duration > 62) {
    alert(`❌ 视频时间过长 (${Math.round(duration)} 秒)! 系统限制视频时长最多不超过1分钟.`);
    statusText.innerText = '⚠️ 请重新录制不超过1分钟的视频!';
    return;
  }

  const currentWeekStr = getWeekNumber(now);
  const reportsSnap = await getDocs(collection(db, "member_reports"));
  let alreadySubmittedThisWeek = false;
  reportsSnap.forEach(docSnap => {
    const d = docSnap.data();
    if (d.room === currentRoomUser && d.weekTag === currentWeekStr) {
      alreadySubmittedThisWeek = true;
    }
  });

  const permDocId = `${currentRoomUser}_${currentWeekStr}`;
  const permRef = doc(db, "report_resubmit_permissions", permDocId);
  const permSnap = await getDoc(permRef);
  const hasResubmitPermission = permSnap.exists() && permSnap.data().allowResubmit === true;

  if (alreadySubmittedThisWeek && !hasResubmitPermission) {
    statusText.innerText = '⚠️ 本周已提交过报告，如需再次提交请联系管理员申请权限';
    return alert('⚠️ 您的房间本周已提交过 1 次报告! 如需重新提交，请先向管理员申请权限。');
  }

  statusText.innerText = `⏳ 正在上传实时视频 Google Drive...`;
  try {
    let mediaItems = [];
    const uploadedMedia = await uploadMediaSmart(videoFile);
    mediaItems.push(uploadedMedia);

    statusText.innerText = `⏳ 正在保存报告...`;
    await addDoc(collection(db, "member_reports"), {
      room: currentRoomUser,
      name,
      description,
      mediaItems,
      date: new Date().toLocaleString('lo-LA'),
      weekTag: currentWeekStr,
      isResubmission: alreadySubmittedThisWeek && hasResubmitPermission,
      approved: false,
      createdAt: new Date()
    });

    if (hasResubmitPermission) {
      await setDoc(permRef, {
        allowResubmit: false,
        usedAt: new Date()
      }, { merge: true });
    }

    alert('🎉 视频报告提交成功!');
    document.getElementById('member-name').value = '';
    document.getElementById('member-task-desc').value = '';
    fileInput.value = '';
    statusText.innerText = '⚠️ 每周可提交 1 次（任意时间），视频不超过 60 秒并自动上传至 Google Drive';
    loadMemberReports();
    loadFullScoreSummary();
  } catch (e) {
    alert(e.message);
    statusText.innerText = '❌ 上传失败';
  }
};

async function loadMemberReports() {
  try {
    const q = query(collection(db, "member_reports"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    cachedReports = [];
    snap.forEach(docSnap => {
      cachedReports.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderMemberReports();
  } catch (e) {
    console.error("Load reports error:", e);
  }
}

window.filterMemberReports = function (filterType) {
  currentReportFilter = filterType;
  renderMemberReports();
};

function renderMemberReports() {
  const listEl = document.getElementById('member-reports-list');
  if (!listEl) return;

  const filtered = cachedReports.filter(rep => {
    if (currentReportFilter === 'pending') return !rep.approved;
    if (currentReportFilter === 'approved') return !!rep.approved;
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<p class="text-sm text-slate-400 text-center py-6">暂无报告记录</p>`;
    return;
  }

  listEl.innerHTML = filtered.map(rep => {
    const firstMedia = Array.isArray(rep.mediaItems) && rep.mediaItems.length > 0 ? rep.mediaItems[0] : null;
    const weekTag = rep.weekTag || getWeekNumber(new Date());

    return `
      <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="text-sm font-bold text-white">🏠 房间 ${rep.room || '-'}</span>
            <span class="text-xs text-slate-400 ml-2">${rep.name || ''}</span>
            <span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-sky-300 ml-2">${weekTag}</span>
            ${rep.isResubmission ? `<span class="text-xs px-2 py-0.5 rounded bg-amber-900/60 text-amber-300 ml-1">补交/重交</span>` : ''}
          </div>
          <span class="text-xs px-2.5 py-1 rounded-full ${rep.approved ? 'bg-emerald-900/70 text-emerald-300' : 'bg-amber-900/70 text-amber-300'}">
            ${rep.approved ? '✅ 已通过' : '⏳ 待审核'}
          </span>
        </div>

        <p class="text-sm text-slate-200">${rep.description || ''}</p>
        <p class="text-xs text-slate-400">📅 ${rep.date || ''}</p>

        ${firstMedia ? `
          <div>
            <video src="${firstMedia.url}" controls class="w-full max-h-60 rounded-xl bg-black"></video>
          </div>
        ` : ''}

        ${userRole === 'admin' ? `
          <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
            ${!rep.approved ? `<button onclick="approveReport('${rep.id}')" class="text-xs bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 rounded-lg text-white font-medium">✅ 审核通过并记分</button>` : ''}
            <button onclick="grantResubmitPermission('${rep.room || ''}', '${weekTag}')" class="text-xs bg-amber-600 hover:bg-amber-500 px-3 py-1.5 rounded-lg text-white font-medium">🔓 允许重交</button>
            <button onclick="deleteReport('${rep.id}')" class="text-xs bg-rose-900 hover:bg-rose-800 px-3 py-1.5 rounded-lg text-rose-200 font-medium">🗑️ 删除</button>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

window.approveReport = async function (reportId) {
  if (userRole !== 'admin') return alert('仅限管理员审核!');
  const rep = cachedReports.find(r => r.id === reportId);
  if (!rep || rep.approved) return;

  try {
    await updateDoc(doc(db, "member_reports", reportId), {
      approved: true,
      approvedAt: new Date()
    });

    const now = new Date();
    await addDoc(collection(db, "tasks"), {
      room: rep.room,
      title: `卫生报告：${rep.description || '本周清洁'}`,
      points: 10,
      weekTag: rep.weekTag || getWeekNumber(now),
      date: now.toLocaleString('lo-LA'),
      createdAt: now
    });

    alert('✅ 审核通过并已为房间 +10 分!');
    await loadMemberReports();
    await loadFullScoreSummary();
  } catch (e) {
    alert('操作失败: ' + e.message);
  }
};

window.deleteReport = async function (reportId) {
  if (userRole !== 'admin') return alert('仅限管理员删除!');
  if (!confirm('确定删除该报告吗?')) return;
  try {
    await deleteDoc(doc(db, "member_reports", reportId));
    alert('✅ 已删除');
    await loadMemberReports();
  } catch (e) {
    alert('删除失败: ' + e.message);
  }
};

async function loadTasks() {
  try {
    const q = query(collection(db, "tasks"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    cachedTasks = [];
    snap.forEach(docSnap => {
      cachedTasks.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderTasks();
  } catch (e) {
    console.error("Load tasks error:", e);
  }
}

function renderTasks() {
  const listEl = document.getElementById('tasks-list');
  if (!listEl) return;

  if (cachedTasks.length === 0) {
    listEl.innerHTML = `<p class="text-sm text-slate-400 text-center py-6">暂无已完成任务记录</p>`;
    return;
  }

  listEl.innerHTML = cachedTasks.map(t => `
    <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
      <div>
        <div class="text-sm font-bold text-white">🏠 房间 ${t.room} · ${t.title || '清洁任务'}</div>
        <div class="text-xs text-slate-400 mt-1">📅 ${t.date || ''} · ${t.weekTag || ''}</div>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-sm font-bold text-emerald-400">+${t.points || 10} 分</span>
        ${userRole === 'admin' ? `<button onclick="deleteTask('${t.id}')" class="text-xs bg-rose-950 hover:bg-rose-900 text-rose-300 px-2.5 py-1 rounded-lg">删除</button>` : ''}
      </div>
    </div>
  `).join('');
}

window.deleteTask = async function (taskId) {
  if (userRole !== 'admin') return alert('仅限管理员删除!');
  if (!confirm('确定删除该任务记录吗?')) return;
  try {
    await deleteDoc(doc(db, "tasks", taskId));
    await loadTasks();
    await loadFullScoreSummary();
  } catch (e) {
    alert('删除失败: ' + e.message);
  }
};

window.submitFeedback = async function () {
  const name = document.getElementById('feedback-name').value.trim();
  const room = document.getElementById('feedback-room').value.trim();
  const message = document.getElementById('feedback-message').value.trim();

  if (!message) return alert('请输入反馈内容!');

  try {
    await addDoc(collection(db, "feedbacks"), {
      name: name || '匿名同学',
      room: room || currentRoomUser || '-',
      message,
      date: new Date().toLocaleString('lo-LA'),
      createdAt: new Date()
    });
    document.getElementById('feedback-name').value = '';
    document.getElementById('feedback-room').value = '';
    document.getElementById('feedback-message').value = '';
    alert('✅ 反馈已提交，感谢您的建议!');
    loadFeedbacks();
  } catch (e) {
    alert('提交失败: ' + e.message);
  }
};

async function loadFeedbacks() {
  const listEl = document.getElementById('feedback-list');
  if (!listEl) return;
  try {
    const q = query(collection(db, "feedbacks"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach(d => items.push({ id: d.id, ...d.data() }));

    listEl.innerHTML = items.length === 0
      ? `<p class="text-xs text-slate-400">暂无反馈</p>`
      : items.slice(0, 20).map(fb => `
        <div class="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
          <div class="flex justify-between text-xs text-slate-400">
            <span><strong class="text-white">${fb.name}</strong> (房间 ${fb.room})</span>
            <span>${fb.date || ''}</span>
          </div>
          <p class="text-sm text-slate-200 mt-1.5">${fb.message}</p>
        </div>
      `).join('');
  } catch (e) {}
}

async function loadAdminFeedbacks() {
  if (userRole !== 'admin') return;
  const listEl = document.getElementById('admin-feedback-list');
  if (!listEl) return;
  try {
    const q = query(collection(db, "feedbacks"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach(d => items.push({ id: d.id, ...d.data() }));

    listEl.innerHTML = items.map(fb => `
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-start justify-between gap-3">
        <div>
          <div class="text-xs text-slate-400"><strong class="text-white">${fb.name}</strong> · 房间 ${fb.room} · ${fb.date || ''}</div>
          <p class="text-sm text-slate-200 mt-1">${fb.message}</p>
        </div>
        <button onclick="deleteFeedback('${fb.id}')" class="text-xs bg-rose-950 hover:bg-rose-900 text-rose-300 px-3 py-1 rounded-lg">删除</button>
      </div>
    `).join('');
  } catch (e) {}
}

window.deleteFeedback = async function (id) {
  if (userRole !== 'admin') return;
  await deleteDoc(doc(db, "feedbacks", id));
  loadAdminFeedbacks();
  loadFeedbacks();
};

async function loadAdminChat() {
  if (userRole !== 'admin') return;
  const box = document.getElementById('admin-chat-messages');
  if (!box) return;
  try {
    const q = query(collection(db, "admin_chat"), orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    const msgs = [];
    snap.forEach(d => msgs.push(d.data()));

    box.innerHTML = msgs.map(m => `
      <div class="bg-slate-800/70 rounded-xl p-3 text-sm">
        <div class="flex justify-between text-xs text-slate-400 mb-1">
          <span class="font-bold text-sky-300">${m.sender || 'Admin'}</span>
          <span>${m.date || ''}</span>
        </div>
        <p class="text-slate-100">${m.text || ''}</p>
      </div>
    `).join('');
    box.scrollTop = box.scrollHeight;
  } catch (e) {}
}

window.sendAdminChatMessage = async function () {
  if (userRole !== 'admin') return alert('仅限管理员!');
  const input = document.getElementById('admin-chat-input');
  const text = input.value.trim();
  if (!text) return;

  try {
    await addDoc(collection(db, "admin_chat"), {
      sender: currentRoomUser || 'Admin',
      text,
      date: new Date().toLocaleString('lo-LA'),
      createdAt: new Date()
    });
    input.value = '';
    loadAdminChat();
  } catch (e) {
    alert('发送失败: ' + e.message);
  }
};

function listenToNotifications() {
  const banner = document.getElementById('realtime-notification-banner');
  const textEl = document.getElementById('realtime-notification-text');
  let initialLoad = true;

  onSnapshot(collection(db, "notifications"), (snapshot) => {
    if (initialLoad) {
      initialLoad = false;
      return;
    }
    snapshot.docChanges().forEach((change) => {
      if (change.type === "added") {
        const data = change.doc.data();
        if (banner && textEl) {
          textEl.innerText = data.message || '收到新通知';
          banner.classList.remove('hidden');
          playNotificationTone();
        }
      }
    });
  });
}

window.closeNotificationBanner = function () {
  document.getElementById('realtime-notification-banner').classList.add('hidden');
};

// 🐍 Snake Mini Game
let snakeGameInterval = null;
let snakeScore = 0;

window.startSnakeGame = function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const gridSize = 15;
  let snake = [{ x: 150, y: 150 }];
  let dx = gridSize;
  let dy = 0;
  let food = { x: 225, y: 150 };
  snakeScore = 0;
  const scoreSpan = document.getElementById('snake-score');
  if (scoreSpan) scoreSpan.innerText = snakeScore;

  if (snakeGameInterval) clearInterval(snakeGameInterval);

  document.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' && dx === 0) { dx = -gridSize; dy = 0; }
    else if (e.key === 'ArrowUp' && dy === 0) { dx = 0; dy = -gridSize; }
    else if (e.key === 'ArrowRight' && dx === 0) { dx = gridSize; dy = 0; }
    else if (e.key === 'ArrowDown' && dy === 0) { dx = 0; dy = gridSize; }
  };

  snakeGameInterval = setInterval(() => {
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) {
      clearInterval(snakeGameInterval);
      alert(`游戏结束! 得分: ${snakeScore}`);
      return;
    }
    for (let part of snake) {
      if (part.x === head.x && part.y === head.y) {
        clearInterval(snakeGameInterval);
        alert(`游戏结束! 得分: ${snakeScore}`);
        return;
      }
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      snakeScore += 10;
      if (scoreSpan) scoreSpan.innerText = snakeScore;
      food = {
        x: Math.floor(Math.random() * (canvas.width / gridSize)) * gridSize,
        y: Math.floor(Math.random() * (canvas.height / gridSize)) * gridSize
      };
    } else {
      snake.pop();
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(food.x, food.y, gridSize - 2, gridSize - 2);
    ctx.fillStyle = '#10b981';
    snake.forEach(part => ctx.fillRect(part.x, part.y, gridSize - 2, gridSize - 2));
  }, 130);
};

window.addEventListener('DOMContentLoaded', () => {
  checkInAppBrowser();
});
```[cite: 3]

---

### 2. ໂຄດເຕັມ `index_ch.html`

```html
<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>宿舍卫生与资讯管理系统</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="translations2.js"></script>
  <script src="common.js"></script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen">

  <!-- In-App Browser Banner -->
  <div id="inapp-browser-banner" class="hidden bg-amber-900/90 text-amber-100 px-4 py-2.5 text-xs flex items-center justify-between gap-2">
    <span>⚠️ 检测到您正在内置浏览器中打开，建议在外部浏览器中访问以获得最佳体验。</span>
    <button onclick="copyCurrentUrl()" class="bg-amber-600 hover:bg-amber-500 text-white px-3 py-1 rounded-lg font-medium shrink-0">复制链接</button>
  </div>

  <!-- Realtime Notification Banner -->
  <div id="realtime-notification-banner" class="hidden fixed bottom-4 right-4 z-50 max-w-sm bg-slate-900 border border-sky-500/50 rounded-2xl p-4 shadow-2xl">
    <div class="flex items-start justify-between gap-3">
      <div>
        <div class="text-xs font-bold text-sky-400 mb-1">🔔 实时通知</div>
        <p id="realtime-notification-text" class="text-sm text-white"></p>
      </div>
      <button onclick="closeNotificationBanner()" class="text-slate-400 hover:text-white text-xs">✕</button>
    </div>
  </div>

  <!-- Access Restriction Gate -->
  <div id="access-restriction-gate" class="hidden fixed inset-0 z-40 bg-slate-950/95 flex items-center justify-center p-4">
    <div class="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
      <div class="text-3xl">🛡️</div>
      <h2 class="text-lg font-bold text-white">访问范围限制</h2>
      <p id="access-restriction-msg" class="text-sm text-slate-300"></p>
      <div class="flex justify-center gap-3">
        <button onclick="retryLocationCheck()" class="bg-sky-600 hover:bg-sky-500 text-white text-xs px-4 py-2 rounded-xl">重新验证位置</button>
        <button onclick="openRoomLoginModal()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-4 py-2 rounded-xl">管理员/房间登录</button>
      </div>
    </div>
  </div>

  <!-- Header -->
  <header class="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800">
    <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <span class="text-2xl">🏢</span>
        <div>
          <h1 class="text-base sm:text-lg font-bold text-white">宿舍卫生与资讯系统</h1>
          <p class="text-xs text-slate-400">房间 104–114 · 卫生打卡与积分管理</p>
        </div>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <select onchange="changeWebsiteLanguage(this.value)" class="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-2.5 py-1.5">
          <option value="zh" selected>🇨🇳 中文</option>
          <option value="en">🇺🇸 English</option>
          <option value="vi">🇻🇳 Tiếng Việt</option>
          <option value="la">🇱🇦 ລາວ</option>
          <option value="th">🇹🇭 ไทย</option>
          <option value="ko">🇰🇷 한국어</option>
        </select>

        <span id="user-role-badge" class="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">👤 访客模式</span>

        <button id="room-login-btn" onclick="openRoomLoginModal()" class="text-xs bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 rounded-xl font-medium">🔑 登录</button>
        <button id="logout-btn" onclick="logoutUser()" class="hidden text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl">退出</button>
        <button id="admin-create-post-btn" onclick="openCreatePostModal()" class="hidden text-xs bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl font-medium">➕ 发布资讯</button>
      </div>
    </div>

    <!-- Navigation -->
    <nav class="max-w-7xl mx-auto px-4 pb-2.5 flex items-center gap-2 overflow-x-auto text-xs">
      <button id="nav-news" onclick="switchTab('news')" class="px-3 py-1.5 rounded-xl bg-sky-600/30 text-sky-300 border border-sky-500/40 shrink-0">📰 资讯公告</button>
      <button id="nav-scores" onclick="switchTab('scores')" class="px-3 py-1.5 rounded-xl text-slate-300 hover:bg-slate-800/80 shrink-0">🏆 积分统计</button>
      <button id="nav-report" onclick="switchTab('report')" class="px-3 py-1.5 rounded-xl text-slate-300 hover:bg-slate-800/80 shrink-0">📹 提交卫生视频</button>
      <button id="nav-tasks" onclick="switchTab('tasks')" class="px-3 py-1.5 rounded-xl text-slate-300 hover:bg-slate-800/80 shrink-0">✅ 任务记录</button>
      <button id="nav-feedback" onclick="switchTab('feedback')" class="px-3 py-1.5 rounded-xl text-slate-300 hover:bg-slate-800/80 shrink-0">💬 意见反馈</button>
      <button id="nav-admin-chat" onclick="switchTab('admin-chat')" class="hidden px-3 py-1.5 rounded-xl text-slate-300 hover:bg-slate-800/80 shrink-0">🛡️ 管理员群聊</button>
      <button id="nav-admin-feedback" onclick="switchTab('admin-feedback')" class="hidden px-3 py-1.5 rounded-xl text-slate-300 hover:bg-slate-800/80 shrink-0">📋 反馈管理</button>
      <a href="game_ch.html" class="px-3 py-1.5 rounded-xl text-amber-300 hover:bg-slate-800/80 shrink-0">🎮 小游戏大厅</a>
    </nav>
  </header>

  <main class="max-w-7xl mx-auto px-4 py-6 space-y-8">

    <!-- SECTION 1: News -->
    <section id="section-news" class="space-y-6">
      <div id="hero-slideshow"></div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
        <div class="flex flex-wrap gap-2">
          <button onclick="filterNews('all')" class="text-xs px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white">全部</button>
          <button onclick="filterNews('notice')" class="text-xs px-3 py-1.5 rounded-xl bg-amber-950/70 hover:bg-amber-900/70 text-amber-300">📢 公告</button>
          <button onclick="filterNews('activity')" class="text-xs px-3 py-1.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-300">🎉 活动</button>
          <button onclick="filterNews('security')" class="text-xs px-3 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/70 text-rose-300">🛡️ 安全</button>
        </div>
        <input id="news-search" oninput="renderNews()" type="text" placeholder="搜索标题或内容..." class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white w-full sm:w-64">
      </div>

      <div id="news-list" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"></div>

      <!-- Snake Mini Game Card -->
      <div class="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 class="text-sm font-bold text-white">🐍 贪吃蛇放松一下</h3>
          <p class="text-xs text-slate-400">当前得分: <span id="snake-score" class="text-emerald-400 font-bold">0</span></p>
          <button onclick="startSnakeGame()" class="mt-2 text-xs bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 rounded-xl font-medium">开始游戏</button>
        </div>
        <canvas id="snake-canvas" width="300" height="210" class="rounded-xl border border-slate-700 bg-slate-950"></canvas>
      </div>
    </section>

    <!-- SECTION 2: Scores -->
    <section id="section-scores" class="hidden space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-xl font-bold text-white">🏆 宿舍卫生积分统计</h2>
        <select id="score-period-select" onchange="renderScoreSummary()" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
          <option value="all">全部累计</option>
          <option value="week">本周统计</option>
          <option value="month">本月统计</option>
          <option value="year">本年统计</option>
        </select>
      </div>

      <div id="score-dashboard-cards" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"></div>

      <!-- Admin Score Adjustment Box -->
      <div id="admin-score-adjust-box" class="hidden bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 space-y-3">
        <h3 class="text-sm font-bold text-amber-300">⚖️ 管理员手动加减分</h3>
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select id="adj-room-select" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
            <option value="104">房间 104</option>
            <option value="105">房间 105</option>
            <option value="108">房间 108</option>
            <option value="109">房间 109</option>
            <option value="110">房间 110</option>
            <option value="111">房间 111</option>
            <option value="112">房间 112</option>
            <option value="113">房间 113</option>
            <option value="114">房间 114</option>
          </select>
          <input id="adj-points-input" type="number" placeholder="分值（如 5 或 -5）" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
          <input id="adj-reason-input" type="text" placeholder="加减分原因" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
          <button onclick="submitScoreAdjustment()" class="bg-amber-600 hover:bg-amber-500 text-white rounded-xl px-4 py-2 text-xs font-medium">确认调整</button>
        </div>
      </div>

      <div class="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-900 text-slate-400 text-xs border-b border-slate-800">
            <tr>
              <th class="py-3 px-4">排名</th>
              <th class="py-3 px-4">房间</th>
              <th class="py-3 px-4">任务得分</th>
              <th class="py-3 px-4">奖惩分</th>
              <th class="py-3 px-4">总积分</th>
            </tr>
          </thead>
          <tbody id="score-table-body"></tbody>
        </table>
      </div>

      <div class="space-y-2">
        <h3 class="text-sm font-bold text-slate-300">📌 最近加减分记录</h3>
        <div id="score-adjustments-log" class="space-y-2"></div>
      </div>
    </section>

    <!-- SECTION 5: Member Report Form -->
    <section id="section-report" class="hidden space-y-6">
      <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h2 class="text-xl font-bold text-white">📹 提交卫生检查视频报告</h2>

        <div class="bg-amber-950/50 border border-amber-600/50 p-3 rounded-xl text-xs text-amber-300 space-y-1">
          <p>⚠️ <b>提交规则：</b> 每个房间每周可提交 <b>1 次（任意日期及时间均可提交）</b>；如需再次提交，必须先向管理员申请权限！</p>
          <p>📹 <b>视频规则：</b> 必须使用 <b>实时相机拍摄（Live Camera Capture）</b>，且视频长度 <b>不得超过 1 分钟（60秒）</b>。</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input id="member-name" type="text" placeholder="提交人姓名" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
          <input id="member-task-desc" type="text" placeholder="清洁区域 / 卫生情况说明" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
        </div>

        <div>
          <label class="block text-xs text-slate-400 mb-1">录制/选择实时视频（最长不超过 60 秒）</label>
          <input type="file" id="member-media-files" accept="video/*" capture="environment" class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs text-slate-300">
        </div>

        <p id="member-upload-status" class="text-xs text-amber-300">⚠️ 每周可提交 1 次（任意时间），视频不超过 60 秒并自动上传至 Google Drive</p>

        <button onclick="submitMemberReport()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 px-4 rounded-xl transition text-sm shadow-lg">
          🚀 提交报告以赚取积分（每周 1 次 · 随时可交）
        </button>
      </div>

      <div class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-base font-bold text-white">📄 报告审核列表</h3>
          <div class="flex gap-2 text-xs">
            <button onclick="filterMemberReports('all')" class="px-3 py-1 rounded-lg bg-slate-800 text-slate-200">全部</button>
            <button onclick="filterMemberReports('pending')" class="px-3 py-1 rounded-lg bg-amber-950 text-amber-300">待审核</button>
            <button onclick="filterMemberReports('approved')" class="px-3 py-1 rounded-lg bg-emerald-950 text-emerald-300">已通过</button>
          </div>
        </div>
        <div id="member-reports-list" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
    </section>

    <!-- SECTION 3: Tasks -->
    <section id="section-tasks" class="hidden space-y-4">
      <h2 class="text-xl font-bold text-white">✅ 已通过任务与得分记录</h2>
      <div id="tasks-list" class="space-y-3"></div>
    </section>

    <!-- SECTION 4: Feedback -->
    <section id="section-feedback" class="hidden space-y-6">
      <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 class="text-xl font-bold text-white">💬 提交意见反馈</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input id="feedback-name" type="text" placeholder="您的姓名（可选）" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
          <input id="feedback-room" type="text" placeholder="房间号（可选）" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
        </div>
        <textarea id="feedback-message" rows="3" placeholder="请输入您的建议或问题..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"></textarea>
        <button onclick="submitFeedback()" class="bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium px-5 py-2.5 rounded-xl">提交反馈</button>
      </div>
      <div id="feedback-list" class="space-y-3"></div>
    </section>

    <!-- SECTION 6: Admin Chat -->
    <section id="section-admin-chat" class="hidden space-y-4">
      <h2 class="text-xl font-bold text-white">🛡️ 管理员内部沟通</h2>
      <div id="admin-chat-messages" class="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 h-80 overflow-y-auto space-y-3"></div>
      <div class="flex gap-2">
        <input id="admin-chat-input" type="text" placeholder="输入消息..." class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
        <button onclick="sendAdminChatMessage()" class="bg-sky-600 hover:bg-sky-500 text-white text-sm px-5 py-2 rounded-xl">发送</button>
      </div>
    </section>

    <!-- SECTION 7: Admin Feedback -->
    <section id="section-admin-feedback" class="hidden space-y-4">
      <h2 class="text-xl font-bold text-white">📋 反馈意见管理</h2>
      <div id="admin-feedback-list" class="space-y-3"></div>
    </section>

  </main>

  <!-- Room / Admin Login Modal -->
  <div id="room-login-modal" class="hidden fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
    <div class="max-w-sm w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4">
      <h3 class="text-lg font-bold text-white">🔑 房间 / 管理员登录</h3>
      <input id="room-login-input" type="text" placeholder="输入房间号（104-114）或 admin" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
      <input id="room-pass-input" type="password" placeholder="输入密码" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
      <div class="flex justify-end gap-2">
        <button onclick="closeRoomLoginModal()" class="px-4 py-2 text-xs rounded-xl bg-slate-800 text-slate-300">取消</button>
        <button onclick="submitRoomLogin()" class="px-4 py-2 text-xs rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-medium">登录</button>
      </div>
    </div>
  </div>

  <!-- Post Detail Modal -->
  <div id="post-detail-modal" class="hidden fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
    <div class="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4">
      <div id="post-detail-content"></div>
      <div class="flex justify-end">
        <button onclick="closePostDetailModal()" class="px-4 py-2 text-xs rounded-xl bg-slate-800 hover:bg-slate-700 text-white">关闭</button>
      </div>
    </div>
  </div>

  <!-- Create Post Modal -->
  <div id="create-post-modal" class="hidden fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
    <div class="max-w-lg w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-3">
      <h3 class="text-lg font-bold text-white">➕ 发布新资讯</h3>
      <input id="new-post-title" type="text" placeholder="标题" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
      <select id="new-post-category" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
        <option value="notice">📢 公告</option>
        <option value="activity">🎉 活动</option>
        <option value="security">🛡️ 安全</option>
      </select>
      <textarea id="new-post-content" rows="4" placeholder="正文内容..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"></textarea>
      <input id="new-post-media-url" type="text" placeholder="图片或视频链接（可选）" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
      <select id="new-post-media-type" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
        <option value="image">图片</option>
        <option value="video">视频</option>
      </select>
      <div class="flex justify-end gap-2 pt-2">
        <button onclick="closeCreatePostModal()" class="px-4 py-2 text-xs rounded-xl bg-slate-800 text-slate-300">取消</button>
        <button onclick="createNewsPost()" class="px-4 py-2 text-xs rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium">发布</button>
      </div>
    </div>
  </div>

  <div id="cyber-modal"></div>

  <script type="module" src="app_ch.js"></script>
</body>
</html>
```[cite: 4]

---

### 3. ໂຄດເຕັມ `app_ch_2.js`

```javascript
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, getDoc, updateDoc, deleteDoc, doc, query, orderBy, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2u0J2_e0Z7a6o5y8o7e4x2t9w1v3u5s7",
  authDomain: "defense-news-app.firebaseapp.com",
  projectId: "defense-news-app",
  storageBucket: "defense-news-app.appspot.com",
  messagingSenderId: "104857291048",
  appId: "1:104857291048:web:9f8e7d6c5b4a3210fedcba"
};

const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbx_example_gas_url_for_video_upload/exec";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let userRole = 'guest';
let currentRoomUser = null;
let allNews = [];
let currentFilter = 'all';
let currentSlideIndex = 0;
let slideInterval = null;
let activeAudio = null;
let currentPlayingId = null;
let currentReportFilter = 'all';
let cachedReports = [];
let cachedTasks = [];
let cachedAdjustments = [];

const ROOM_CREDENTIALS = {
  "104": "room104",
  "105": "room105",
  "108": "room108",
  "109": "room109",
  "110": "room110",
  "111": "room111",
  "112": "room112",
  "113": "room113",
  "114": "room114"
};

const ALL_ROOMS = ["104", "105", "108", "109", "110", "111", "112", "113", "114"];

const AUDIO_LIBRARY = [
  { id: "alert1", name: "警报音效 1", url: "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" },
  { id: "alert2", name: "通知提示音 2", url: "https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3" },
  { id: "alert3", name: "系统提示音 3", url: "https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3" }
];

function getWeekNumber(d) {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getMonthTag(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getYearTag(d) {
  return `${d.getFullYear()}`;
}

function playNotificationTone() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.25);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch (e) {}
}

window.checkInAppBrowser = function () {
  const ua = navigator.userAgent || navigator.vendor || window.opera || '';
  const isInApp = /FBAN|FBAV|Zalo|Line|Instagram|MicroMessenger|WeChat/i.test(ua);
  const banner = document.getElementById('inapp-browser-banner');
  if (isInApp && banner) {
    banner.classList.remove('hidden');
  }
};

window.copyCurrentUrl = function () {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(window.location.href).then(() => {
      alert('✅ 链接已复制，请在外部浏览器中打开');
    }).catch(() => {});
  }
};

function isMobileDevice() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
}

function isInsideDaNang(lat, lng) {
  return lat >= 15.90 && lat <= 16.25 && lng >= 107.95 && lng <= 108.40;
}

async function enforceAccessPolicy() {
  if (userRole === 'admin') {
    const gate = document.getElementById('access-restriction-gate');
    if (gate) gate.classList.add('hidden');
    return;
  }

  const gate = document.getElementById('access-restriction-gate');
  const msg = document.getElementById('access-restriction-msg');

  if (!isMobileDevice()) {
    if (gate && msg) {
      msg.innerText = '普通访客仅限使用移动设备访问本系统（管理员不受此限制）。';
      gate.classList.remove('hidden');
    }
    return;
  }

  if (!navigator.geolocation) {
    if (gate && msg) {
      msg.innerText = '您的设备不支持定位功能，无法验证岘港市访问范围。';
      gate.classList.remove('hidden');
    }
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      if (isInsideDaNang(latitude, longitude)) {
        if (gate) gate.classList.add('hidden');
      } else {
        if (gate && msg) {
          msg.innerText = '当前位置不在岘港市范围内，普通访客暂无法查看系统内容。';
          gate.classList.remove('hidden');
        }
      }
    },
    () => {
      if (gate && msg) {
        msg.innerText = '请开启位置权限以验证您是否在岘港市范围内。';
        gate.classList.remove('hidden');
      }
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

window.retryLocationCheck = function () {
  enforceAccessPolicy();
};

signInAnonymously(auth).catch((err) => {
  console.error("Anonymous auth error:", err);
});

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  const savedRole = localStorage.getItem('userRole');
  const savedRoom = localStorage.getItem('currentRoomUser');

  if (savedRole === 'admin') {
    userRole = 'admin';
    currentRoomUser = savedRoom || 'Admin 管理员';
    onRoleUpdated();
  } else if (savedRoom && ROOM_CREDENTIALS[savedRoom]) {
    userRole = 'member';
    currentRoomUser = savedRoom;
    onRoleUpdated();
  } else {
    userRole = 'guest';
    currentRoomUser = null;
    onRoleUpdated();
  }

  enforceAccessPolicy();
  await loadNews();
  await loadFullScoreSummary();
  await loadMemberReports();
  await loadTasks();
  await loadFeedbacks();
  listenToNotifications();
});

function onRoleUpdated() {
  const badge = document.getElementById('user-role-badge');
  const adminCreateBtn = document.getElementById('admin-create-post-btn');
  const adminChatNav = document.getElementById('admin-chat-nav-btn');
  const adminFeedbackNav = document.getElementById('admin-feedback-nav-btn');
  const adminAdjustBox = document.getElementById('admin-score-adjust-box');
  const logoutBtn = document.getElementById('logout-btn');
  const roomLoginBtn = document.getElementById('room-login-btn');

  if (userRole === 'admin') {
    if (badge) {
      badge.innerText = `🛡️ ${currentRoomUser || 'Admin 管理员'}`;
      badge.className = "text-xs px-3 py-1 rounded-full bg-amber-900/70 text-amber-300 border border-amber-500/40";
    }
    if (adminCreateBtn) adminCreateBtn.classList.remove('hidden');
    if (adminChatNav) adminChatNav.classList.remove('hidden');
    if (adminFeedbackNav) adminFeedbackNav.classList.remove('hidden');
    if (adminAdjustBox) adminAdjustBox.classList.remove('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    if (roomLoginBtn) roomLoginBtn.classList.add('hidden');
  } else if (userRole === 'member') {
    if (badge) {
      badge.innerText = `🏠 房间 ${currentRoomUser}`;
      badge.className = "text-xs px-3 py-1 rounded-full bg-emerald-900/70 text-emerald-300 border border-emerald-500/40";
    }
    if (adminCreateBtn) adminCreateBtn.classList.add('hidden');
    if (adminChatNav) adminChatNav.classList.add('hidden');
    if (adminFeedbackNav) adminFeedbackNav.classList.add('hidden');
    if (adminAdjustBox) adminAdjustBox.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    if (roomLoginBtn) roomLoginBtn.classList.add('hidden');
  } else {
    if (badge) {
      badge.innerText = "👤 访客模式";
      badge.className = "text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700";
    }
    if (adminCreateBtn) adminCreateBtn.classList.add('hidden');
    if (adminChatNav) adminChatNav.classList.add('hidden');
    if (adminFeedbackNav) adminFeedbackNav.classList.add('hidden');
    if (adminAdjustBox) adminAdjustBox.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.add('hidden');
    if (roomLoginBtn) roomLoginBtn.classList.remove('hidden');
  }

  enforceAccessPolicy();
  renderNews();
  renderMemberReports();
  renderTasks();
}

window.openRoomLoginModal = function () {
  document.getElementById('room-login-modal').classList.remove('hidden');
};

window.closeRoomLoginModal = function () {
  document.getElementById('room-login-modal').classList.add('hidden');
};

window.submitRoomLogin = function () {
  const inputVal = document.getElementById('room-login-input').value.trim();
  const passVal = document.getElementById('room-pass-input').value.trim();

  if (inputVal.toLowerCase() === 'admin' && passVal === 'admin1234') {
    userRole = 'admin';
    currentRoomUser = 'Admin 管理员';
    localStorage.setItem('userRole', 'admin');
    localStorage.setItem('currentRoomUser', currentRoomUser);
    closeRoomLoginModal();
    onRoleUpdated();
    alert('✅ 管理员登录成功!');
    return;
  }

  if (ROOM_CREDENTIALS[inputVal] && ROOM_CREDENTIALS[inputVal] === passVal) {
    userRole = 'member';
    currentRoomUser = inputVal;
    localStorage.setItem('userRole', 'member');
    localStorage.setItem('currentRoomUser', currentRoomUser);
    closeRoomLoginModal();
    onRoleUpdated();
    alert(`✅ 房间 [${inputVal}] 登录成功!`);
    return;
  }

  alert('❌ 房间号或密码错误!');
};

window.logoutUser = function () {
  userRole = 'guest';
  currentRoomUser = null;
  localStorage.removeItem('userRole');
  localStorage.removeItem('currentRoomUser');
  onRoleUpdated();
  alert('已退出登录');
};

window.switchTab = function (tabName) {
  const tabs = ['news', 'scores', 'report', 'tasks', 'feedback', 'admin-chat', 'admin-feedback'];
  tabs.forEach(t => {
    const section = document.getElementById(`section-${t}`);
    const navBtn = document.getElementById(`nav-${t}`);
    if (section) section.classList.add('hidden');
    if (navBtn) {
      navBtn.classList.remove('bg-sky-600/30', 'text-sky-300', 'border', 'border-sky-500/40');
      navBtn.classList.add('text-slate-300', 'hover:bg-slate-800/80');
    }
  });

  const targetSection = document.getElementById(`section-${tabName}`);
  const targetNav = document.getElementById(`nav-${tabName}`);
  if (targetSection) targetSection.classList.remove('hidden');
  if (targetNav) {
    targetNav.classList.remove('text-slate-300', 'hover:bg-slate-800/80');
    targetNav.classList.add('bg-sky-600/30', 'text-sky-300', 'border', 'border-sky-500/40');
  }

  if (tabName === 'scores') loadFullScoreSummary();
  if (tabName === 'report') loadMemberReports();
  if (tabName === 'tasks') loadTasks();
  if (tabName === 'feedback') loadFeedbacks();
  if (tabName === 'admin-feedback') loadAdminFeedbacks();
  if (tabName === 'admin-chat') loadAdminChat();
};

function getCategoryBadge(category) {
  if (category === 'notice') return `<span class="text-xs px-2.5 py-1 rounded-full bg-amber-900/60 text-amber-300 border border-amber-600/40">📢 公告</span>`;
  if (category === 'activity') return `<span class="text-xs px-2.5 py-1 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-600/40">🎉 活动</span>`;
  if (category === 'security') return `<span class="text-xs px-2.5 py-1 rounded-full bg-rose-900/60 text-rose-300 border border-rose-600/40">🛡️ 安全</span>`;
  return `<span class="text-xs px-2.5 py-1 rounded-full bg-sky-900/60 text-sky-300 border border-sky-600/40">📰 综合</span>`;
}

function getMediaHtml(item, isDetail = false) {
  if (!item.mediaUrl) return '';
  if (item.mediaType === 'video') {
    return `<video src="${item.mediaUrl}" controls class="w-full ${isDetail ? 'max-h-96' : 'h-48'} object-cover rounded-xl bg-black"></video>`;
  }
  return `<img src="${item.mediaUrl}" alt="${item.title || ''}" class="w-full ${isDetail ? 'max-h-96' : 'h-48'} object-cover rounded-xl">`;
}

function buildShareLinks(post) {
  const shareUrl = encodeURIComponent(window.location.href);
  const shareText = encodeURIComponent(`${post.title || '宿舍资讯'} - ${post.content || ''}`);
  return `
    <div class="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs">
      <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" class="px-2.5 py-1 rounded-lg bg-blue-900/50 text-blue-300 hover:bg-blue-800/60">Facebook</a>
      <a href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" class="px-2.5 py-1 rounded-lg bg-sky-900/50 text-sky-300 hover:bg-sky-800/60">X / Twitter</a>
      <a href="https://social-plugins.line.me/lineit/share?url=${shareUrl}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-900/50 text-emerald-300 hover:bg-emerald-800/60">LINE</a>
      <button onclick="copyPostShareLink('${post.id}')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700">📋 复制链接</button>
    </div>
  `;
}

window.copyPostShareLink = function (postId) {
  const url = `${window.location.origin}${window.location.pathname}?post=${postId}`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => alert('✅ 文章链接已复制!'));
  }
};

function renderHeroSlideshow(newsList) {
  const container = document.getElementById('hero-slideshow');
  if (!container) return;

  const featured = newsList.filter(n => n.mediaUrl).slice(0, 5);
  if (featured.length === 0) {
    container.innerHTML = '';
    return;
  }

  if (currentSlideIndex >= featured.length) currentSlideIndex = 0;

  container.innerHTML = `
    <div class="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/80 shadow-xl">
      <div class="h-56 sm:h-72 w-full relative">
        ${featured[currentSlideIndex].mediaType === 'video'
          ? `<video src="${featured[currentSlideIndex].mediaUrl}" autoplay muted loop playsinline class="w-full h-full object-cover"></video>`
          : `<img src="${featured[currentSlideIndex].mediaUrl}" class="w-full h-full object-cover">`
        }
        <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
        <div class="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            ${getCategoryBadge(featured[currentSlideIndex].category)}
            <h2 onclick="openPostDetail('${featured[currentSlideIndex].id}')" class="text-lg sm:text-2xl font-bold text-white mt-1 cursor-pointer hover:text-sky-300">${featured[currentSlideIndex].title}</h2>
          </div>
          <div class="flex gap-1.5">
            ${featured.map((_, idx) => `<button onclick="goToSlide(${idx})" class="w-2.5 h-2.5 rounded-full ${idx === currentSlideIndex ? 'bg-sky-400' : 'bg-slate-600'}"></button>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  if (slideInterval) clearInterval(slideInterval);
  slideInterval = setInterval(() => {
    currentSlideIndex = (currentSlideIndex + 1) % featured.length;
    renderHeroSlideshow(newsList);
  }, 5000);
}

window.goToSlide = function (idx) {
  currentSlideIndex = idx;
  renderHeroSlideshow(allNews);
};

async function loadNews() {
  try {
    const q = query(collection(db, "news"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allNews = [];
    snap.forEach(docSnap => {
      allNews.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderHeroSlideshow(allNews);
    renderNews();

    const params = new URLSearchParams(window.location.search);
    const targetPostId = params.get('post');
    if (targetPostId) {
      openPostDetail(targetPostId);
    }
  } catch (e) {
    console.error("Load news error:", e);
  }
}

window.filterNews = function (category) {
  currentFilter = category;
  renderNews();
};

function renderNews() {
  const listEl = document.getElementById('news-list');
  if (!listEl) return;

  const searchVal = (document.getElementById('news-search')?.value || '').trim().toLowerCase();

  const filtered = allNews.filter(item => {
    const matchCat = currentFilter === 'all' || item.category === currentFilter;
    const matchSearch = !searchVal ||
      (item.title && item.title.toLowerCase().includes(searchVal)) ||
      (item.content && item.content.toLowerCase().includes(searchVal));
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="col-span-full text-center text-slate-400 py-10">暂无相关资讯</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(post => {
    const likes = post.likes || 0;
    return `
      <article class="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-sky-500/40 transition">
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            ${getCategoryBadge(post.category)}
            <span class="text-xs text-slate-400">${post.date || ''}</span>
          </div>
          ${getMediaHtml(post, false)}
          <h3 onclick="openPostDetail('${post.id}')" class="text-lg font-bold text-white mt-3 cursor-pointer hover:text-sky-300">${post.title || ''}</h3>
          <p class="text-sm text-slate-300 mt-1.5 line-clamp-3">${post.content || ''}</p>
        </div>
        <div>
          <div class="flex items-center justify-between mt-4 pt-2 border-t border-slate-800/60">
            <button onclick="likePost('${post.id}')" class="text-xs px-3 py-1.5 rounded-lg bg-rose-950/60 text-rose-300 hover:bg-rose-900/60">❤️ 赞 (${likes})</button>
            <div class="flex gap-2">
              <button onclick="openPostDetail('${post.id}')" class="text-xs px-3 py-1.5 rounded-lg bg-sky-900/60 text-sky-300 hover:bg-sky-800/60">详情</button>
              ${userRole === 'admin' ? `<button onclick="deletePost('${post.id}')" class="text-xs px-2.5 py-1.5 rounded-lg bg-red-950 text-red-300 hover:bg-red-900">删除</button>` : ''}
            </div>
          </div>
          ${buildShareLinks(post)}
        </div>
      </article>
    `;
  }).join('');
}

window.likePost = async function (postId) {
  const post = allNews.find(p => p.id === postId);
  if (!post) return;
  const newLikes = (post.likes || 0) + 1;
  post.likes = newLikes;
  renderNews();
  try {
    await updateDoc(doc(db, "news", postId), { likes: newLikes });
  } catch (e) {}
};

window.openPostDetail = function (postId) {
  const post = allNews.find(p => p.id === postId);
  if (!post) return;
  const modal = document.getElementById('post-detail-modal');
  const contentEl = document.getElementById('post-detail-content');
  if (!modal || !contentEl) return;

  contentEl.innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-3">
      ${getCategoryBadge(post.category)}
      <span class="text-xs text-slate-400">${post.date || ''}</span>
    </div>
    <h2 class="text-2xl font-bold text-white mb-4">${post.title || ''}</h2>
    ${getMediaHtml(post, true)}
    <p class="text-slate-200 whitespace-pre-line mt-4 leading-relaxed">${post.content || ''}</p>
    ${buildShareLinks(post)}
  `;
  modal.classList.remove('hidden');
};

window.closePostDetailModal = function () {
  document.getElementById('post-detail-modal').classList.add('hidden');
};

window.openCreatePostModal = function () {
  if (userRole !== 'admin') return alert('仅限管理员发布内容!');
  document.getElementById('create-post-modal').classList.remove('hidden');
};

window.closeCreatePostModal = function () {
  document.getElementById('create-post-modal').classList.add('hidden');
};

window.createNewsPost = async function () {
  if (userRole !== 'admin') return alert('仅限管理员发布内容!');
  const title = document.getElementById('new-post-title').value.trim();
  const category = document.getElementById('new-post-category').value;
  const content = document.getElementById('new-post-content').value.trim();
  const mediaUrl = document.getElementById('new-post-media-url').value.trim();
  const mediaType = document.getElementById('new-post-media-type').value;

  if (!title || !content) return alert('请填写标题和正文!');

  try {
    await addDoc(collection(db, "news"), {
      title,
      category,
      content,
      mediaUrl,
      mediaType,
      likes: 0,
      date: new Date().toLocaleString('lo-LA'),
      createdAt: new Date()
    });
    document.getElementById('new-post-title').value = '';
    document.getElementById('new-post-content').value = '';
    document.getElementById('new-post-media-url').value = '';
    closeCreatePostModal();
    alert('✅ 发布成功!');
    loadNews();
  } catch (e) {
    alert('发布失败: ' + e.message);
  }
};

window.deletePost = async function (postId) {
  if (userRole !== 'admin') return alert('仅限管理员删除!');
  if (!confirm('确定要删除这条资讯吗?')) return;
  try {
    await deleteDoc(doc(db, "news", postId));
    alert('✅ 已删除');
    loadNews();
  } catch (e) {
    alert('删除失败: ' + e.message);
  }
};

async function loadFullScoreSummary() {
  try {
    const [tasksSnap, adjSnap] = await Promise.all([
      getDocs(collection(db, "tasks")),
      getDocs(collection(db, "score_adjustments"))
    ]);

    cachedTasks = [];
    tasksSnap.forEach(d => cachedTasks.push({ id: d.id, ...d.data() }));

    cachedAdjustments = [];
    adjSnap.forEach(d => cachedAdjustments.push({ id: d.id, ...d.data() }));

    renderScoreSummary();
  } catch (e) {
    console.error("Load scores error:", e);
  }
}

window.renderScoreSummary = function () {
  const period = document.getElementById('score-period-select')?.value || 'all';
  const now = new Date();
  const currentWeek = getWeekNumber(now);
  const currentMonth = getMonthTag(now);
  const currentYear = getYearTag(now);

  const matchPeriod = (item) => {
    const dt = item.createdAt?.toDate ? item.createdAt.toDate() : (item.date ? new Date(item.date) : now);
    const wTag = item.weekTag || getWeekNumber(dt);
    const mTag = getMonthTag(dt);
    const yTag = getYearTag(dt);

    if (period === 'week') return wTag === currentWeek;
    if (period === 'month') return mTag === currentMonth;
    if (period === 'year') return yTag === currentYear;
    return true;
  };

  const scoresMap = {};
  ALL_ROOMS.forEach(r => {
    scoresMap[r] = { room: r, taskPoints: 0, adjPoints: 0, total: 0 };
  });

  cachedTasks.filter(matchPeriod).forEach(t => {
    const r = String(t.room || '').trim();
    if (scoresMap[r]) {
      const pts = Number(t.points || 10);
      scoresMap[r].taskPoints += pts;
      scoresMap[r].total += pts;
    }
  });

  cachedAdjustments.filter(matchPeriod).forEach(a => {
    const r = String(a.room || '').trim();
    if (scoresMap[r]) {
      const pts = Number(a.points || 0);
      scoresMap[r].adjPoints += pts;
      scoresMap[r].total += pts;
    }
  });

  const sortedRooms = Object.values(scoresMap).sort((a, b) => b.total - a.total);

  const dashEl = document.getElementById('score-dashboard-cards');
  if (dashEl) {
    dashEl.innerHTML = sortedRooms.map((item, idx) => `
      <div class="bg-slate-900/90 border ${idx === 0 ? 'border-amber-400/60' : 'border-slate-800'} rounded-2xl p-4">
        <div class="flex items-center justify-between">
          <span class="text-sm font-bold text-white">🏠 房间 ${item.room}</span>
          <span class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-sky-300">#${idx + 1}</span>
        </div>
        <div class="text-2xl font-extrabold text-emerald-400 mt-2">${item.total} 分</div>
        <div class="text-xs text-slate-400 mt-1">任务: ${item.taskPoints} | 奖惩: ${item.adjPoints >= 0 ? '+' + item.adjPoints : item.adjPoints}</div>
      </div>
    `).join('');
  }

  const tableBody = document.getElementById('score-table-body');
  if (tableBody) {
    tableBody.innerHTML = sortedRooms.map((item, idx) => `
      <tr class="border-b border-slate-800/80 hover:bg-slate-800/40">
        <td class="py-3 px-4 font-bold text-slate-300">#${idx + 1}</td>
        <td class="py-3 px-4 font-bold text-white">房间 ${item.room}</td>
        <td class="py-3 px-4 text-sky-300">${item.taskPoints}</td>
        <td class="py-3 px-4 ${item.adjPoints >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${item.adjPoints >= 0 ? '+' + item.adjPoints : item.adjPoints}</td>
        <td class="py-3 px-4 font-extrabold text-amber-300">${item.total} 分</td>
      </tr>
    `).join('');
  }

  const adjListEl = document.getElementById('score-adjustments-log');
  if (adjListEl) {
    const recentAdj = cachedAdjustments.slice().reverse().slice(0, 15);
    adjListEl.innerHTML = recentAdj.length === 0
      ? `<p class="text-xs text-slate-400">暂无加减分记录</p>`
      : recentAdj.map(a => `
        <div class="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-xl px-3 py-2 text-xs">
          <div>
            <span class="font-bold text-white">房间 ${a.room}</span>
            <span class="text-slate-400 ml-2">${a.reason || ''}</span>
          </div>
          <span class="font-bold ${Number(a.points) >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
            ${Number(a.points) >= 0 ? '+' + a.points : a.points} 分
          </span>
        </div>
      `).join('');
  }
};

window.submitScoreAdjustment = async function () {
  if (userRole !== 'admin') return alert('仅限管理员调整分数!');
  const room = document.getElementById('adj-room-select').value;
  const points = Number(document.getElementById('adj-points-input').value);
  const reason = document.getElementById('adj-reason-input').value.trim();

  if (!room || isNaN(points) || points === 0) return alert('请选择房间并输入有效分值!');

  try {
    const now = new Date();
    await addDoc(collection(db, "score_adjustments"), {
      room,
      points,
      reason: reason || (points > 0 ? '表现优秀加分' : '违规扣分'),
      weekTag: getWeekNumber(now),
      date: now.toLocaleString('lo-LA'),
      createdAt: now
    });
    document.getElementById('adj-points-input').value = '';
    document.getElementById('adj-reason-input').value = '';
    alert('✅ 分数调整已保存!');
    await loadFullScoreSummary();
  } catch (e) {
    alert('保存失败: ' + e.message);
  }
};

function checkVideoDuration(file) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = function () {
      window.URL.revokeObjectURL(video.src);
      resolve(video.duration || 0);
    };
    video.onerror = function () {
      resolve(0);
    };
    video.src = URL.createObjectURL(file);
  });
}

async function uploadMediaSmart(file) {
  const base64Data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const resp = await fetch(GAS_WEB_APP_URL, {
    method: 'POST',
    body: JSON.stringify({
      filename: `${Date.now()}_${file.name}`,
      mimeType: file.type || 'video/mp4',
      base64: base64Data
    })
  });

  const result = await resp.json();
  if (!result || !result.url) {
    throw new Error(result?.error || 'Google Drive 上传失败');
  }

  return {
    name: file.name,
    type: file.type || 'video/mp4',
    url: result.url
  };
}

// 🔓 管理员批准指定房间在指定周次重新提交 1 次视频报告
window.grantResubmitPermission = async (roomName, weekTag) => {
  if (userRole !== 'admin') {
    alert('⚠️ 仅限管理员!');
    return;
  }
  if (!roomName || !weekTag) {
    alert('⚠️ 缺少房间或周次信息!');
    return;
  }

  try {
    const permDocId = `${roomName}_${weekTag}`;
    await setDoc(doc(db, "report_resubmit_permissions", permDocId), {
      room: roomName,
      weekTag: weekTag,
      allowResubmit: true,
      grantedBy: currentRoomUser || 'Admin',
      updatedAt: new Date()
    }, { merge: true });

    alert(`✅ 已批准 [${roomName}] 在 [${weekTag}] 重新提交 1 次报告!`);
  } catch (e) {
    alert('错误: ' + e.message);
  }
};

// ✅ 规则：每周可提交 1 次（任意日期及时间均可）；若本周已提交，需先由管理员批准重新提交权限
window.submitMemberReport = async () => {
  if (!currentRoomUser || currentRoomUser.includes('Admin') || currentRoomUser.includes('创作者')) {
    alert('请先使用房间ID登录!');
    document.getElementById('room-login-modal').classList.remove('hidden');
    return;
  }

  const now = new Date();
  const name = document.getElementById('member-name').value.trim();
  const description = document.getElementById('member-task-desc').value.trim();
  const fileInput = document.getElementById('member-media-files');
  const statusText = document.getElementById('member-upload-status');

  if (!name || !description) return alert('请完整输入信息');

  const files = fileInput ? fileInput.files : [];
  if (!files || files.length === 0) return alert('提交前请先打开相机录制实时视频!');

  const videoFile = files[0];

  statusText.innerText = `⏳ 正在检查视频时长...`;
  const duration = await checkVideoDuration(videoFile);
  if (duration > 62) {
    alert(`❌ 视频时间过长 (${Math.round(duration)} 秒)! 系统限制视频时长最多不超过1分钟.`);
    statusText.innerText = '⚠️ 请重新录制不超过1分钟的视频!';
    return;
  }

  const currentWeekStr = getWeekNumber(now);
  const reportsSnap = await getDocs(collection(db, "member_reports"));
  let alreadySubmittedThisWeek = false;
  reportsSnap.forEach(docSnap => {
    const d = docSnap.data();
    if (d.room === currentRoomUser && d.weekTag === currentWeekStr) {
      alreadySubmittedThisWeek = true;
    }
  });

  const permDocId = `${currentRoomUser}_${currentWeekStr}`;
  const permRef = doc(db, "report_resubmit_permissions", permDocId);
  const permSnap = await getDoc(permRef);
  const hasResubmitPermission = permSnap.exists() && permSnap.data().allowResubmit === true;

  if (alreadySubmittedThisWeek && !hasResubmitPermission) {
    statusText.innerText = '⚠️ 本周已提交过报告，如需再次提交请联系管理员申请权限';
    return alert('⚠️ 您的房间本周已提交过 1 次报告! 如需重新提交，请先向管理员申请权限。');
  }

  statusText.innerText = `⏳ 正在上传实时视频 Google Drive...`;
  try {
    let mediaItems = [];
    const uploadedMedia = await uploadMediaSmart(videoFile);
    mediaItems.push(uploadedMedia);

    statusText.innerText = `⏳ 正在保存报告...`;
    await addDoc(collection(db, "member_reports"), {
      room: currentRoomUser,
      name,
      description,
      mediaItems,
      date: new Date().toLocaleString('lo-LA'),
      weekTag: currentWeekStr,
      isResubmission: alreadySubmittedThisWeek && hasResubmitPermission,
      approved: false,
      createdAt: new Date()
    });

    if (hasResubmitPermission) {
      await setDoc(permRef, {
        allowResubmit: false,
        usedAt: new Date()
      }, { merge: true });
    }

    alert('🎉 视频报告提交成功!');
    document.getElementById('member-name').value = '';
    document.getElementById('member-task-desc').value = '';
    fileInput.value = '';
    statusText.innerText = '⚠️ 每周可提交 1 次（任意时间），视频不超过 60 秒并自动上传至 Google Drive';
    loadMemberReports();
    loadFullScoreSummary();
  } catch (e) {
    alert(e.message);
    statusText.innerText = '❌ 上传失败';
  }
};

async function loadMemberReports() {
  try {
    const q = query(collection(db, "member_reports"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    cachedReports = [];
    snap.forEach(docSnap => {
      cachedReports.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderMemberReports();
  } catch (e) {
    console.error("Load reports error:", e);
  }
}

window.filterMemberReports = function (filterType) {
  currentReportFilter = filterType;
  renderMemberReports();
};

function renderMemberReports() {
  const listEl = document.getElementById('member-reports-list');
  if (!listEl) return;

  const filtered = cachedReports.filter(rep => {
    if (currentReportFilter === 'pending') return !rep.approved;
    if (currentReportFilter === 'approved') return !!rep.approved;
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<p class="text-sm text-slate-400 text-center py-6">暂无报告记录</p>`;
    return;
  }

  listEl.innerHTML = filtered.map(rep => {
    const firstMedia = Array.isArray(rep.mediaItems) && rep.mediaItems.length > 0 ? rep.mediaItems[0] : null;
    const weekTag = rep.weekTag || getWeekNumber(new Date());

    return `
      <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="text-sm font-bold text-white">🏠 房间 ${rep.room || '-'}</span>
            <span class="text-xs text-slate-400 ml-2">${rep.name || ''}</span>
            <span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-sky-300 ml-2">${weekTag}</span>
            ${rep.isResubmission ? `<span class="text-xs px-2 py-0.5 rounded bg-amber-900/60 text-amber-300 ml-1">补交/重交</span>` : ''}
          </div>
          <span class="text-xs px-2.5 py-1 rounded-full ${rep.approved ? 'bg-emerald-900/70 text-emerald-300' : 'bg-amber-900/70 text-amber-300'}">
            ${rep.approved ? '✅ 已通过' : '⏳ 待审核'}
          </span>
        </div>

        <p class="text-sm text-slate-200">${rep.description || ''}</p>
        <p class="text-xs text-slate-400">📅 ${rep.date || ''}</p>

        ${firstMedia ? `
          <div>
            <video src="${firstMedia.url}" controls class="w-full max-h-60 rounded-xl bg-black"></video>
          </div>
        ` : ''}

        ${userRole === 'admin' ? `
          <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
            ${!rep.approved ? `<button onclick="approveReport('${rep.id}')" class="text-xs bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 rounded-lg text-white font-medium">✅ 审核通过并记分</button>` : ''}
            <button onclick="grantResubmitPermission('${rep.room || ''}', '${weekTag}')" class="text-xs bg-amber-600 hover:bg-amber-500 px-3 py-1.5 rounded-lg text-white font-medium">🔓 允许重交</button>
            <button onclick="deleteReport('${rep.id}')" class="text-xs bg-rose-900 hover:bg-rose-800 px-3 py-1.5 rounded-lg text-rose-200 font-medium">🗑️ 删除</button>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

window.approveReport = async function (reportId) {
  if (userRole !== 'admin') return alert('仅限管理员审核!');
  const rep = cachedReports.find(r => r.id === reportId);
  if (!rep || rep.approved) return;

  try {
    await updateDoc(doc(db, "member_reports", reportId), {
      approved: true,
      approvedAt: new Date()
    });

    const now = new Date();
    await addDoc(collection(db, "tasks"), {
      room: rep.room,
      title: `卫生报告：${rep.description || '本周清洁'}`,
      points: 10,
      weekTag: rep.weekTag || getWeekNumber(now),
      date: now.toLocaleString('lo-LA'),
      createdAt: now
    });

    alert('✅ 审核通过并已为房间 +10 分!');
    await loadMemberReports();
    await loadFullScoreSummary();
  } catch (e) {
    alert('操作失败: ' + e.message);
  }
};

window.deleteReport = async function (reportId) {
  if (userRole !== 'admin') return alert('仅限管理员删除!');
  if (!confirm('确定删除该报告吗?')) return;
  try {
    await deleteDoc(doc(db, "member_reports", reportId));
    alert('✅ 已删除');
    await loadMemberReports();
  } catch (e) {
    alert('删除失败: ' + e.message);
  }
};

async function loadTasks() {
  try {
    const q = query(collection(db, "tasks"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    cachedTasks = [];
    snap.forEach(docSnap => {
      cachedTasks.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderTasks();
  } catch (e) {
    console.error("Load tasks error:", e);
  }
}

function renderTasks() {
  const listEl = document.getElementById('tasks-list');
  if (!listEl) return;

  if (cachedTasks.length === 0) {
    listEl.innerHTML = `<p class="text-sm text-slate-400 text-center py-6">暂无已完成任务记录</p>`;
    return;
  }

  listEl.innerHTML = cachedTasks.map(t => `
    <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
      <div>
        <div class="text-sm font-bold text-white">🏠 房间 ${t.room} · ${t.title || '清洁任务'}</div>
        <div class="text-xs text-slate-400 mt-1">📅 ${t.date || ''} · ${t.weekTag || ''}</div>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-sm font-bold text-emerald-400">+${t.points || 10} 分</span>
        ${userRole === 'admin' ? `<button onclick="deleteTask('${t.id}')" class="text-xs bg-rose-950 hover:bg-rose-900 text-rose-300 px-2.5 py-1 rounded-lg">删除</button>` : ''}
      </div>
    </div>
  `).join('');
}

window.deleteTask = async function (taskId) {
  if (userRole !== 'admin') return alert('仅限管理员删除!');
  if (!confirm('确定删除该任务记录吗?')) return;
  try {
    await deleteDoc(doc(db, "tasks", taskId));
    await loadTasks();
    await loadFullScoreSummary();
  } catch (e) {
    alert('删除失败: ' + e.message);
  }
};

window.submitFeedback = async function () {
  const name = document.getElementById('feedback-name').value.trim();
  const room = document.getElementById('feedback-room').value.trim();
  const message = document.getElementById('feedback-message').value.trim();

  if (!message) return alert('请输入反馈内容!');

  try {
    await addDoc(collection(db, "feedbacks"), {
      name: name || '匿名同学',
      room: room || currentRoomUser || '-',
      message,
      date: new Date().toLocaleString('lo-LA'),
      createdAt: new Date()
    });
    document.getElementById('feedback-name').value = '';
    document.getElementById('feedback-room').value = '';
    document.getElementById('feedback-message').value = '';
    alert('✅ 反馈已提交，感谢您的建议!');
    loadFeedbacks();
  } catch (e) {
    alert('提交失败: ' + e.message);
  }
};

async function loadFeedbacks() {
  const listEl = document.getElementById('feedback-list');
  if (!listEl) return;
  try {
    const q = query(collection(db, "feedbacks"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach(d => items.push({ id: d.id, ...d.data() }));

    listEl.innerHTML = items.length === 0
      ? `<p class="text-xs text-slate-400">暂无反馈</p>`
      : items.slice(0, 20).map(fb => `
        <div class="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
          <div class="flex justify-between text-xs text-slate-400">
            <span><strong class="text-white">${fb.name}</strong> (房间 ${fb.room})</span>
            <span>${fb.date || ''}</span>
          </div>
          <p class="text-sm text-slate-200 mt-1.5">${fb.message}</p>
        </div>
      `).join('');
  } catch (e) {}
}

async function loadAdminFeedbacks() {
  if (userRole !== 'admin') return;
  const listEl = document.getElementById('admin-feedback-list');
  if (!listEl) return;
  try {
    const q = query(collection(db, "feedbacks"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach(d => items.push({ id: d.id, ...d.data() }));

    listEl.innerHTML = items.map(fb => `
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-start justify-between gap-3">
        <div>
          <div class="text-xs text-slate-400"><strong class="text-white">${fb.name}</strong> · 房间 ${fb.room} · ${fb.date || ''}</div>
          <p class="text-sm text-slate-200 mt-1">${fb.message}</p>
        </div>
        <button onclick="deleteFeedback('${fb.id}')" class="text-xs bg-rose-950 hover:bg-rose-900 text-rose-300 px-3 py-1 rounded-lg">删除</button>
      </div>
    `).join('');
  } catch (e) {}
}

window.deleteFeedback = async function (id) {
  if (userRole !== 'admin') return;
  await deleteDoc(doc(db, "feedbacks", id));
  loadAdminFeedbacks();
  loadFeedbacks();
};

async function loadAdminChat() {
  if (userRole !== 'admin') return;
  const box = document.getElementById('admin-chat-messages');
  if (!box) return;
  try {
    const q = query(collection(db, "admin_chat"), orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    const msgs = [];
    snap.forEach(d => msgs.push(d.data()));

    box.innerHTML = msgs.map(m => `
      <div class="bg-slate-800/70 rounded-xl p-3 text-sm">
        <div class="flex justify-between text-xs text-slate-400 mb-1">
          <span class="font-bold text-sky-300">${m.sender || 'Admin'}</span>
          <span>${m.date || ''}</span>
        </div>
        <p class="text-slate-100">${m.text || ''}</p>
      </div>
    `).join('');
    box.scrollTop = box.scrollHeight;
  } catch (e) {}
}

window.sendAdminChatMessage = async function () {
  if (userRole !== 'admin') return alert('仅限管理员!');
  const input = document.getElementById('admin-chat-input');
  const text = input.value.trim();
  if (!text) return;

  try {
    await addDoc(collection(db, "admin_chat"), {
      sender: currentRoomUser || 'Admin',
      text,
      date: new Date().toLocaleString('lo-LA'),
      createdAt: new Date()
    });
    input.value = '';
    loadAdminChat();
  } catch (e) {
    alert('发送失败: ' + e.message);
  }
};

function listenToNotifications() {
  const banner = document.getElementById('realtime-notification-banner');
  const textEl = document.getElementById('realtime-notification-text');
  let initialLoad = true;

  onSnapshot(collection(db, "notifications"), (snapshot) => {
    if (initialLoad) {
      initialLoad = false;
      return;
    }
    snapshot.docChanges().forEach((change) => {
      if (change.type === "added") {
        const data = change.doc.data();
        if (banner && textEl) {
          textEl.innerText = data.message || '收到新通知';
          banner.classList.remove('hidden');
          playNotificationTone();
        }
      }
    });
  });
}

window.closeNotificationBanner = function () {
  document.getElementById('realtime-notification-banner').classList.add('hidden');
};

// 🐍 Snake Mini Game
let snakeGameInterval = null;
let snakeScore = 0;

window.startSnakeGame = function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const gridSize = 15;
  let snake = [{ x: 150, y: 150 }];
  let dx = gridSize;
  let dy = 0;
  let food = { x: 225, y: 150 };
  snakeScore = 0;
  const scoreSpan = document.getElementById('snake-score');
  if (scoreSpan) scoreSpan.innerText = snakeScore;

  if (snakeGameInterval) clearInterval(snakeGameInterval);

  document.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' && dx === 0) { dx = -gridSize; dy = 0; }
    else if (e.key === 'ArrowUp' && dy === 0) { dx = 0; dy = -gridSize; }
    else if (e.key === 'ArrowRight' && dx === 0) { dx = gridSize; dy = 0; }
    else if (e.key === 'ArrowDown' && dy === 0) { dx = 0; dy = gridSize; }
  };

  snakeGameInterval = setInterval(() => {
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) {
      clearInterval(snakeGameInterval);
      alert(`游戏结束! 得分: ${snakeScore}`);
      return;
    }
    for (let part of snake) {
      if (part.x === head.x && part.y === head.y) {
        clearInterval(snakeGameInterval);
        alert(`游戏结束! 得分: ${snakeScore}`);
        return;
      }
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      snakeScore += 10;
      if (scoreSpan) scoreSpan.innerText = snakeScore;
      food = {
        x: Math.floor(Math.random() * (canvas.width / gridSize)) * gridSize,
        y: Math.floor(Math.random() * (canvas.height / gridSize)) * gridSize
      };
    } else {
      snake.pop();
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(food.x, food.y, gridSize - 2, gridSize - 2);
    ctx.fillStyle = '#10b981';
    snake.forEach(part => ctx.fillRect(part.x, part.y, gridSize - 2, gridSize - 2));
  }, 130);
};

window.addEventListener('DOMContentLoaded', () => {
  checkInAppBrowser();
});

ຕ້ອງການໃຫ້ເພີ່ມປຸ່ມໃຫ້ Admin ເລືອກຫ້ອງເພື່ອອະນຸມັດສິດສົ່ງໃໝ່ລ່ວງໜ້າ (ເຖິງແມ່ນຫ້ອງນັ້ນຍັງບໍ່ທັນສົ່ງ ຫຼື ຢູ່ໜ້າອື່ນກໍຕາມ) ນຳບໍ?
