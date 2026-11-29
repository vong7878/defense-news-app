import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js"; 
import { getAuth, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js"; 
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, getDoc, setDoc, runTransaction, increment, query, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js"; 

const firebaseConfig = { 
    apiKey: "AIzaSyCiD4zPW-iNzSM6iMP8A4EmaxHInxB0Z9k", 
    authDomain: "defense-news-app-2143d.firebaseapp.com", 
    projectId: "defense-news-app-2143d", 
    storageBucket: "defense-news-app-2143d.appspot.com", 
    messagingSenderId: "55873751006", 
    appId: "1:55873751006:web:b7e9b971ae94a1f5d93f4f", 
    measurementId: "G-YYM4JLS1L2" 
}; 

const app = initializeApp(firebaseConfig); 
const auth = getAuth(app); 
const db = getFirestore(app); 

const DRIVE_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzExA_T2J2SpmD1fykUwV4ZK1oPuGSrpbsUMiLifVdROjL9Uocq3MBAtR3TnYjcFOkj/exec"; 

setPersistence(auth, browserLocalPersistence).catch((err) => { 
    console.error("Auth persistence error:", err); 
}); 

let currentRoomUser = localStorage.getItem('current_room_user') || null; 
let userRole = localStorage.getItem('current_user_role') || 'user'; 
let deviceSessionId = localStorage.getItem('device_session_id') || ('dev_' + Math.random().toString(36).substring(2)); 
localStorage.setItem('device_session_id', deviceSessionId); 

let allNews = []; 
let allCyberTasks = []; 
let allMemberReports = []; 
let notifications = []; 

// 🔑 ໂຫຼດ Notification ແຍກຕາມ User / Room
function loadUserNotifications() {
    const key = currentRoomUser ? `user_notifications_${currentRoomUser}` : 'user_notifications_guest';
    notifications = JSON.parse(localStorage.getItem(key) || '[]');
}

function saveUserNotifications() {
    const key = currentRoomUser ? `user_notifications_${currentRoomUser}` : 'user_notifications_guest';
    localStorage.setItem(key, JSON.stringify(notifications));
}

let currentShareData = { title: '', text: '', url: '' }; 
let chatUnsubscribe = null; 
let globalNewsUnsubscribe = null; 
let globalFeedbackUnsubscribe = null; 
let isInitialLoad = true; 
let isHeaderHidden = false; 
let currentSummaryPeriod = 'weekly'; 

// Snake Game Variables 
let snakeInterval = null; 
let snake = []; 
let frog = {}; 
let score = 0; 
let highScore = 0; 
let dx = 12; 
let dy = 0; 
let nextDx = 12; 
let nextDy = 0; 
const gridSize = 12; 
const canvasSize = 240; 

function loadUserHighScore() {
    const key = currentRoomUser ? `snake_highscore_${currentRoomUser}` : 'snake_highscore_guest';
    highScore = localStorage.getItem(key) || 0;
}

const subAdminPins = { 
    "SUB_ADMIN_1": "1234", 
    "SUB_ADMIN_2": "5678", 
    "SUB_ADMIN_3": "9999" 
}; 

window.addEventListener('DOMContentLoaded', () => { 
    loadUserNotifications();
    loadUserHighScore();
    checkDeviceRestriction(); 
    checkLocationRestriction(); 
    checkRoomAuthUI(); 
    loadFullScoreSummary(); 
    updateLiveClock(); 
    setInterval(updateLiveClock, 1000); 
     
    setInterval(verifySubAdminSession, 10000); 
    initRealtimeListeners(); 
    initTouchGoldGlowEffect(); 
    initAntiCopyProtection(); 
    initSnakeKeyboardControls(); 
    initFirefliesMovement(); 
     
    setTimeout(checkUrlHashForPost, 800); 
}); 

function checkUrlHashForPost() { 
    const hash = window.location.hash; 
    if (hash && hash.startsWith('#post-')) { 
        switchTab('news'); 
        setTimeout(() => { 
            const postElem = document.querySelector(hash); 
            if (postElem) { 
                postElem.scrollIntoView({ behavior: 'smooth', block: 'center' }); 
                postElem.classList.add('highlight-flash'); 
                setTimeout(() => postElem.classList.remove('highlight-flash'), 3000); 
            } 
        }, 400); 
    } 
} 

window.toggleHeaderVis = () => { 
    const header = document.getElementById('main-header'); 
    const icon = document.getElementById('floating-toggle-icon'); 
    const text = document.getElementById('floating-toggle-text'); 
     
    isHeaderHidden = !isHeaderHidden; 
    if (isHeaderHidden) { 
        header.classList.add('-translate-y-full', 'opacity-0'); 
        icon.innerText = '👁️'; 
        text.innerText = 'ເປີດ Header'; 
    } else { 
        header.classList.remove('-translate-y-full', 'opacity-0'); 
        icon.innerText = '🙈'; 
        text.innerText = 'ຊ່ອນ Header'; 
    } 
}; 

window.toggleSidebarMobile = () => { 
    const sidebar = document.getElementById('sidebar-container'); 
    const header = document.getElementById('main-header');
    const icon = document.getElementById('floating-toggle-icon'); 
    const text = document.getElementById('floating-toggle-text'); 

    sidebar.classList.toggle('hidden'); 
    
    if (!sidebar.classList.contains('hidden')) { 
        sidebar.classList.add('fixed', 'inset-0', 'z-50', 'bg-slate-900/95', 'p-6', 'overflow-y-auto'); 
        if (header) {
            header.classList.add('-translate-y-full', 'opacity-0');
            isHeaderHidden = true;
            if (icon) icon.innerText = '👁️';
            if (text) text.innerText = 'ເປີດ Header';
        }
    } else { 
        sidebar.classList.remove('fixed', 'inset-0', 'z-50', 'bg-slate-900/95', 'p-6', 'overflow-y-auto'); 
        if (header) {
            header.classList.remove('-translate-y-full', 'opacity-0');
            isHeaderHidden = false;
            if (icon) icon.innerText = '🙈';
            if (text) text.innerText = 'ຊ່ອນ Header';
        }
    } 
};

function initFirefliesMovement() { 
    const fireflies = document.querySelectorAll('.interactive-firefly'); 
    fireflies.forEach((ff) => { 
        let posX = Math.random() * window.innerWidth * 0.8; 
        let posY = Math.random() * window.innerHeight * 0.8; 
        let speedX = (Math.random() - 0.5) * 1.2; 
        let speedY = (Math.random() - 0.5) * 1.2; 

        ff.style.left = `${posX}px`; 
        ff.style.top = `${posY}px`; 

        setInterval(() => { 
            posX += speedX; 
            posY += speedY; 
            if (posX <= 0 || posX >= window.innerWidth - 30) speedX *= -1; 
            if (posY <= 0 || posY >= window.innerHeight - 30) speedY *= -1; 
            ff.style.left = `${posX}px`; 
            ff.style.top = `${posY}px`; 
        }, 60); 
    }); 

    window.addEventListener('pointermove', (e) => { 
        const mouseX = e.clientX; 
        const mouseY = e.clientY; 
        fireflies.forEach((ff, index) => { 
            const offsetX = (index + 1) * 8; 
            const offsetY = (index + 1) * 5; 
            ff.style.left = `${mouseX + offsetX - 20}px`; 
            ff.style.top = `${mouseY + offsetY - 20}px`; 
        }); 
    }); 
} 

function checkDeviceRestriction() { 
    const isDesktop = getDeviceType() === 'desktop'; 
    const isCurrentlyAdmin = userRole === 'admin'; 
    if (isDesktop && !isCurrentlyAdmin) { 
        document.getElementById('desktop-blocked-modal').classList.remove('hidden'); 
        document.getElementById('room-login-modal').classList.add('hidden'); 
    } 
} 

function checkLocationRestriction() { 
    if (userRole === 'admin') return; 
    if ("geolocation" in navigator) { 
        navigator.geolocation.getCurrentPosition((position) => { 
            const lat = position.coords.latitude; 
            const lon = position.coords.longitude; 
            const danangLat = 16.0544; 
            const danangLon = 108.2022; 
            const maxDistanceKm = 40;  
            const distance = getDistanceFromLatLonInKm(lat, lon, danangLat, danangLon); 
            if (distance > maxDistanceKm) { 
                document.getElementById('location-blocked-modal').classList.remove('hidden'); 
                document.getElementById('room-login-modal').classList.add('hidden'); 
            } 
        }, (error) => { console.warn("Geolocation error:", error); }, { timeout: 10000 }); 
    } 
} 

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) { 
    const R = 6371;  
    const dLat = deg2rad(lat2 - lat1); 
    const dLon = deg2rad(lon2 - lon1); 
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon/2) * Math.sin(dLon/2);  
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));  
} 

function deg2rad(deg) { return deg * (Math.PI/180); } 

window.openAdminLoginFromBlocked = () => { 
    document.getElementById('desktop-blocked-modal').classList.add('hidden'); 
    document.getElementById('location-blocked-modal').classList.add('hidden'); 
    document.getElementById('room-login-modal').classList.remove('hidden'); 
}; 

window.startSnakeGame = () => { 
    document.getElementById('snake-overlay').classList.add('hidden'); 
    snake = [{ x: 120, y: 120 }, { x: 108, y: 120 }, { x: 96, y: 120 }]; 
    score = 0; 
    document.getElementById('snake-score').innerText = score; 
    document.getElementById('snake-highscore').innerText = highScore; 
    dx = gridSize; dy = 0; nextDx = gridSize; nextDy = 0; 
    spawnFrog(); 
    if (snakeInterval) clearInterval(snakeInterval); 
    snakeInterval = setInterval(gameLoop, 150); 
}; 

function spawnFrog() { 
    const cols = canvasSize / gridSize; 
    frog = { x: Math.floor(Math.random() * cols) * gridSize, y: Math.floor(Math.random() * cols) * gridSize }; 
    snake.forEach(part => { if (part.x === frog.x && part.y === frog.y) spawnFrog(); }); 
} 

function gameLoop() { 
    dx = nextDx; dy = nextDy; 
    const head = { x: snake[0].x + dx, y: snake[0].y + dy }; 
    if (head.x < 0 || head.x >= canvasSize || head.y < 0 || head.y >= canvasSize) { gameOver(); return; } 
    for (let i = 0; i < snake.length; i++) { 
        if (head.x === snake[i].x && head.y === snake[i].y) { gameOver(); return; } 
    } 
    snake.unshift(head); 
    if (head.x === frog.x && head.y === frog.y) { 
        score += 10; 
        document.getElementById('snake-score').innerText = score; 
        if (score > highScore) { 
            highScore = score; 
            const key = currentRoomUser ? `snake_highscore_${currentRoomUser}` : 'snake_highscore_guest';
            localStorage.setItem(key, highScore); 
            document.getElementById('snake-highscore').innerText = highScore; 
        } 
        spawnFrog(); 
    } else { snake.pop(); } 
    drawSnakeGame(); 
} 

function drawSnakeGame() { 
    const canvas = document.getElementById('snakeCanvas'); 
    if (!canvas) return; 
    const ctx = canvas.getContext('2d'); 
    ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, canvasSize, canvasSize); 
    ctx.font = '14px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; 
    ctx.fillText('🐸', frog.x + gridSize / 2, frog.y + gridSize / 2); 
    snake.forEach((part, index) => { 
        ctx.fillStyle = index === 0 ? '#10b981' : '#059669'; 
        ctx.beginPath(); ctx.roundRect(part.x + 1, part.y + 1, gridSize - 2, gridSize - 2, 3); ctx.fill(); 
    }); 
} 

function gameOver() { 
    clearInterval(snakeInterval); snakeInterval = null; 
    const overlay = document.getElementById('snake-overlay'); 
    document.getElementById('snake-overlay-title').innerText = '💀 Game over (Game Over)'; 
    document.getElementById('snake-overlay-desc').innerHTML = `Your points: <strong class="text-amber-400 text-sm">${score}</strong><br>Press the button below to play!`; 
    overlay.classList.remove('hidden'); 
} 

window.changeSnakeDir = (dir) => { 
    if (dir === 'UP' && dy === 0) { nextDx = 0; nextDy = -gridSize; } 
    if (dir === 'DOWN' && dy === 0) { nextDx = 0; nextDy = gridSize; } 
    if (dir === 'LEFT' && dx === 0) { nextDx = -gridSize; nextDy = 0; } 
    if (dir === 'RIGHT' && dx === 0) { nextDx = gridSize; nextDy = 0; } 
}; 

function initSnakeKeyboardControls() { 
    window.addEventListener('keydown', (e) => { 
        if (['ArrowUp', 'KeyW'].includes(e.code)) { window.changeSnakeDir('UP'); e.preventDefault(); } 
        if (['ArrowDown', 'KeyS'].includes(e.code)) { window.changeSnakeDir('DOWN'); e.preventDefault(); } 
        if (['ArrowLeft', 'KeyA'].includes(e.code)) { window.changeSnakeDir('LEFT'); e.preventDefault(); } 
        if (['ArrowRight', 'KeyD'].includes(e.code)) { window.changeSnakeDir('RIGHT'); e.preventDefault(); } 
    }); 
} 

window.openGuideModal = () => { 
    const userSec = document.getElementById('guide-section-user'); 
    const adminSec = document.getElementById('guide-section-admin'); 
    const superSec = document.getElementById('guide-section-super'); 
    
    if (userSec) userSec.classList.add('hidden'); 
    if (adminSec) adminSec.classList.add('hidden'); 
    if (superSec) superSec.classList.add('hidden'); 

    if (isSuperAdmin()) { 
        if (userSec) userSec.classList.remove('hidden'); 
        if (adminSec) adminSec.classList.remove('hidden'); 
        if (superSec) superSec.classList.remove('hidden'); 
    } else if (userRole === 'admin') { 
        if (userSec) userSec.classList.remove('hidden'); 
        if (adminSec) adminSec.classList.remove('hidden'); 
    } else { 
        if (userSec) userSec.classList.remove('hidden'); 
    } 
    
    const guideModal = document.getElementById('guide-modal');
    if (guideModal) guideModal.classList.remove('hidden'); 
};

window.closeGuideModal = () => document.getElementById('guide-modal').classList.add('hidden'); 

function initAntiCopyProtection() { 
    document.addEventListener('contextmenu', (e) => e.preventDefault()); 
    document.addEventListener('copy', (e) => { e.preventDefault(); alert('⚠️ Sorry,'); }); 
} 

function initTouchGoldGlowEffect() { 
    window.addEventListener('pointerdown', (e) => { 
        const glow = document.createElement('div'); 
        glow.className = 'touch-gold-glow'; 
        glow.style.left = `${e.clientX}px`; glow.style.top = `${e.clientY}px`; 
        document.body.appendChild(glow); 
        setTimeout(() => glow.remove(), 600); 
    }); 
} 

function playLoudAlertSound() { 
    try { 
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)(); 
        for (let i = 0; i < 3; i++) { 
            setTimeout(() => { 
                if (audioCtx.state === 'suspended') audioCtx.resume(); 
                const osc = audioCtx.createOscillator(); 
                const gain = audioCtx.createGain(); 
                osc.type = 'sine'; osc.frequency.setValueAtTime(880, audioCtx.currentTime); 
                gain.gain.setValueAtTime(1.0, audioCtx.currentTime); 
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3); 
                osc.connect(gain); gain.connect(audioCtx.destination); 
                osc.start(); osc.stop(audioCtx.currentTime + 0.3); 
            }, i * 350); 
        } 
    } catch (e) { console.error(e); } 
} 

function addNotification(title, message, linkId = null) { 
    const newNotif = { 
        id: Date.now(), title, message, linkId, 
        time: new Date().toLocaleTimeString('lo-LA', { hour: '2-digit', minute: '2-digit' }), 
        read: false 
    }; 
    notifications.unshift(newNotif); 
    if (notifications.length > 20) notifications.pop(); 
    saveUserNotifications(); 
    updateNotificationUI(); 
    playLoudAlertSound(); 
} 

function updateNotificationUI() { 
    const badge = document.getElementById('notification-badge'); 
    const bellIcon = document.getElementById('bell-icon'); 
    const list = document.getElementById('notification-list'); 
    const unreadCount = notifications.filter(n => !n.read).length; 

    if (unreadCount > 0) { badge.innerText = unreadCount; badge.classList.remove('hidden'); bellIcon.classList.add('animate-bell'); } 
    else { badge.classList.add('hidden'); bellIcon.classList.remove('animate-bell'); } 

    if (notifications.length === 0) { list.innerHTML = `<div class="p-4 text-center text-slate-500">No notifications yet</div>`; return; } 

    list.innerHTML = notifications.map(n => ` 
        <div onclick="clickNotificationItem(${n.linkId ? `'${n.linkId}'` : 'null'})" class="p-3 hover:bg-slate-800 transition cursor-pointer ${n.read ? 'opacity-70' : 'bg-slate-800/60 font-semibold'}"> 
            <div class="flex justify-between items-center text-amber-400 mb-0.5"> 
                <span>${n.title}</span> 
                <span class="text-[10px] text-slate-400">${n.time}</span> 
            </div> 
            <p class="text-slate-200 text-[11px] truncate">${n.message}</p> 
        </div> 
    `).join(''); 
} 

window.clickNotificationItem = (postId) => { 
    document.getElementById('notification-dropdown').classList.add('hidden'); 
    if (postId) { 
        switchTab('news'); 
        setTimeout(() => { 
            const postElem = document.getElementById(`post-${postId}`); 
            if (postElem) { 
                postElem.scrollIntoView({ behavior: 'smooth', block: 'center' }); 
                postElem.classList.add('highlight-flash'); 
                setTimeout(() => postElem.classList.remove('highlight-flash'), 2000); 
            } 
        }, 200); 
    } 
}; 

window.toggleNotificationDropdown = () => { 
    const dropdown = document.getElementById('notification-dropdown'); 
    dropdown.classList.toggle('hidden'); 
    if (!dropdown.classList.contains('hidden')) { 
        notifications.forEach(n => n.read = true); 
        saveUserNotifications(); 
        updateNotificationUI(); 
    } 
}; 

window.clearNotifications = () => { 
    notifications = []; 
    saveUserNotifications(); 
    updateNotificationUI(); 
}; 

function initRealtimeListeners() { 
    const newsQuery = query(collection(db, "news"), orderBy("date", "desc")); 
    globalNewsUnsubscribe = onSnapshot(newsQuery, (snapshot) => { 
        allNews = []; 
        snapshot.forEach(docSnap => allNews.push({ id: docSnap.id, ...docSnap.data() })); 
        document.getElementById('stat-total-news').innerText = allNews.length; 
        renderNews(allNews); 

        if (!isInitialLoad) { 
            snapshot.docChanges().forEach((change) => { 
                if (change.type === "added") { 
                    const newPostData = change.doc.data(); 
                    addNotification("📢 New announcement/news!", newPostData.title, change.doc.id); 
                } 
            }); 
        } 
    }); 

    const reportsQuery = query(collection(db, "member_reports"), orderBy("date", "desc")); 
    onSnapshot(reportsQuery, (snapshot) => { 
        if (!isInitialLoad) { 
            snapshot.docChanges().forEach((change) => { 
                const data = change.doc.data(); 
                if (currentRoomUser && data.room === currentRoomUser) { 
                    if (data.approved && change.type === "modified") { 
                        addNotification("🎉 Report approved!", `Your room hygiene report (${data.room}) has been approved!`); 
                        loadFullScoreSummary(); loadFullScoreboard(); 
                    } 
                    else if (data.specialPoints !== undefined && change.type === "added") { 
                        const pts = data.specialPoints; 
                        const signText = pts > 0 ? `+${pts}` : `${pts}`; 
                        addNotification("⭐ Special score adjustment!", `Your room (${data.room}) Score adjusted ${signText}Score from the website creator!`); 
                        loadFullScoreSummary(); loadFullScoreboard(); 
                    } 
                } 
            }); 
        } 
    }); 

    const chatQuery = query(collection(db, "admin_chats"), orderBy("timestamp", "desc")); 
    globalFeedbackUnsubscribe = onSnapshot(chatQuery, (snapshot) => { 
        if (!isInitialLoad) { 
            snapshot.docChanges().forEach((change) => { 
                if (change.type === "added") { 
                    const msgData = change.doc.data(); 
                    if (userRole === 'admin' && msgData.sender !== currentRoomUser) { 
                        addNotification("💬 Group chat Admin", `${msgData.sender}: ${msgData.text}`); 
                    } 
                } 
            }); 
        } 
        isInitialLoad = false; 
    }, () => { isInitialLoad = false; }); 
}

async function verifySubAdminSession() { 
    if (userRole === 'admin' && currentRoomUser && currentRoomUser.startsWith('Admin ຮອງ')) { 
        try { 
            const adminKey = currentRoomUser.includes('1') ? 'SUB_ADMIN_1' : currentRoomUser.includes('2') ? 'SUB_ADMIN_2' : 'SUB_ADMIN_3'; 
            const docRef = doc(db, "admin_sessions", adminKey); 
            const docSnap = await getDoc(docRef); 
            if (docSnap.exists()) { 
                const data = docSnap.data(); 
                if (adminKey === 'SUB_ADMIN_1') { 
                    let devices = data.devices || []; 
                    if (!devices.includes(deviceSessionId)) { 
                        alert('⚠️ This Sub-Admin 1 account has reached the maximum login limit of 2 devices!'); 
                        await logoutSession(); 
                    } 
                } else { 
                    if (data.deviceId !== deviceSessionId) { 
                        alert('⚠️ This account has already been logged in from another mobile device!'); 
                        await logoutSession(); 
                    } 
                } 
            } 
        } catch (e) { console.error(e); } 
    } 
} 

function isSuperAdmin() { 
    return currentRoomUser && currentRoomUser.includes('Creator:'); 
} 

function updateLiveClock() { 
    const clockElement = document.getElementById('live-clock'); 
    if (!clockElement) return; 
    const now = new Date(); 
    clockElement.innerText = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); 
} 

function checkRoomAuthUI() { 
    loadUserNotifications();
    loadUserHighScore();
    const authNav = document.getElementById('auth-nav'); 
    const adminBox = document.getElementById('admin-panel-box'); 
    const roomModal = document.getElementById('room-login-modal'); 
    const roomDisplay = document.getElementById('member-room-display'); 
    const feedbackRoomDisplay = document.getElementById('feedback-room-display'); 
    const adminChatLi = document.getElementById('tab-admin-chat-li'); 
    const superAdminSpecialPoints = document.getElementById('super-admin-special-points'); 

    if (currentRoomUser) { 
        if (roomModal) roomModal.classList.add('hidden'); 
        if (roomDisplay) roomDisplay.value = currentRoomUser; 
        if (feedbackRoomDisplay) feedbackRoomDisplay.value = currentRoomUser; 

        if (authNav) {
            authNav.innerHTML = ` 
                <div class="text-right">                
                    <span class="text-xs block text-emerald-400 font-bold">🏠 ${currentRoomUser}</span>                
                    <span class="text-[10px] bg-slate-700 px-2 py-0.5 rounded text-slate-300 uppercase">${userRole}</span>            
                </div>
                <button onclick="logoutSession()" class="bg-red-600/80 hover:bg-red-600 text-white text-xs px-3 py-1.5 rounded-lg transition shadow">Log out</button> 
            `;
        }

        if (userRole === 'admin') { 
            if (adminBox) adminBox.classList.remove('hidden'); 
            if (adminChatLi) adminChatLi.classList.remove('hidden'); 
            if (isSuperAdmin()) { if(superAdminSpecialPoints) superAdminSpecialPoints.classList.remove('hidden'); } 
            else { if(superAdminSpecialPoints) superAdminSpecialPoints.classList.add('hidden'); } 
            listenAdminChat(); 
        } else { 
            if (adminBox) adminBox.classList.add('hidden'); 
            if (adminChatLi) adminChatLi.classList.add('hidden'); 
            if(superAdminSpecialPoints) superAdminSpecialPoints.classList.add('hidden'); 
        } 
    } else { 
        if (roomModal && !(getDeviceType() === 'desktop' && userRole !== 'admin')) { roomModal.classList.remove('hidden'); } 
        if (authNav) authNav.innerHTML = `<span class="text-xs text-amber-400 font-semibold">⚠️ Please select a room first</span>`; 
        if (adminBox) adminBox.classList.add('hidden'); 
        if (adminChatLi) adminChatLi.classList.add('hidden'); 
        if(superAdminSpecialPoints) superAdminSpecialPoints.classList.add('hidden'); 
    } 
}

const roomDisplays = ['member-room-display', 'feedback-room-display'];
roomDisplays.forEach(id => {
    const el = document.getElementById(id);
    const activeUser = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : '';
    if (el && activeUser) {
        const roomNum = String(activeUser).replace(/[^0-9]/g, '');
        el.value = roomNum ? `${t('room')} ${roomNum}` : activeUser;
    }
});

window.searchNews = function searchNews() {
    const searchInput = document.getElementById('search-input');
    if (!searchInput) return;
    const kw = searchInput.value.toLowerCase();
    if (typeof renderNews !== 'undefined' && typeof allNews !== 'undefined') {
        renderNews(allNews.filter(n => n.title.toLowerCase().includes(kw) || n.content.toLowerCase().includes(kw)));
    }
};

window.handleLoginTypeChange = (val) => { 
    const adminFields = document.getElementById('admin-auth-fields'); 
    const subAdminFields = document.getElementById('sub-admin-fields'); 
    const hintElem = document.getElementById('sub-admin-hint'); 
    if (adminFields) adminFields.classList.add('hidden'); 
    if (subAdminFields) subAdminFields.classList.add('hidden'); 

    if (val === 'SUPER_ADMIN') { 
        if (adminFields) adminFields.classList.remove('hidden'); 
    } else if (val.startsWith('SUB_ADMIN')) { 
        if (subAdminFields) subAdminFields.classList.remove('hidden'); 
        if (hintElem) hintElem.innerText = (val === 'SUB_ADMIN_1') ? '* This ID can be logged in on up to 2 devices simultaneously' : '* 1 ID can only be logged in on 1 device'; 
    } 
};

window.confirmRoomLogin = async () => {  
    const select = document.getElementById('login-room-select');  
    if (!select) return;
    const val = select.value;  
    if (!val) { alert('Please select a room or Admin mode!'); return; }  

    if (val === 'SUPER_ADMIN') {  
        const email = document.getElementById('admin-email-input').value;  
        const password = document.getElementById('admin-password-input').value;  
        if (!email || !password) {  
            alert("Please enter the creator's email and password!");
            return;  
        }  
        try {  
            const userCredential = await signInWithEmailAndPassword(auth, email, password);  
            currentRoomUser = `Creator: ${userCredential.user.email}`;  
            userRole = 'admin';  
            localStorage.setItem('current_room_user', currentRoomUser);  
            localStorage.setItem('current_user_role', userRole);  
            document.getElementById('desktop-blocked-modal').classList.add('hidden');  
            document.getElementById('location-blocked-modal').classList.add('hidden');  
            if (typeof checkRoomAuthUI === 'function') checkRoomAuthUI();  
        } catch (err) { 
            alert('Developer login failed: ' + err.message); 
        }  
    } else if (val.startsWith('SUB_ADMIN')) {  
        const pinInput = document.getElementById('sub-admin-pin').value;  
        if (pinInput !== subAdminPins[val]) { alert('❌ Invalid PIN!'); return; }  
        const adminName = val === 'SUB_ADMIN_1' ? 'Admin Deputy 1' : val === 'SUB_ADMIN_2' ? 'Admin Deputy 2' : 'Admin Deputy 3';  
        try {  
            const docRef = doc(db, "admin_sessions", val);  
            const docSnap = await getDoc(docRef);  
            if (val === 'SUB_ADMIN_1') {  
                let devices = docSnap.exists() ? (docSnap.data().devices || []) : [];  
                if (!devices.includes(deviceSessionId)) {  
                    if (devices.length >= 2) { alert(`⚠️ "${adminName}" This account has reached the maximum login limit of 2 devices.`); return; }  
                    devices.push(deviceSessionId);  
                }  
                await setDoc(docRef, { devices: devices, timestamp: new Date() }, { merge: true });  
            } else {  
                if (docSnap.exists()) {  
                    const data = docSnap.data();  
                    if (data.deviceId !== deviceSessionId && (Date.now() - (data.timestamp ? data.timestamp.toMillis() : 0) < 7200000)) {  
                        alert(`⚠️ "${adminName}" it is currently active on another mobile device!`);  
                        return;  
                    }  
                }  
                await setDoc(docRef, { deviceId: deviceSessionId, timestamp: new Date() });  
            }  
            currentRoomUser = adminName;  
            userRole = 'admin';  
            localStorage.setItem('current_room_user', currentRoomUser);  
            localStorage.setItem('current_user_role', userRole);  
            document.getElementById('desktop-blocked-modal').classList.add('hidden');  
            document.getElementById('location-blocked-modal').classList.add('hidden');  
            if (typeof checkRoomAuthUI === 'function') checkRoomAuthUI();  
            alert(`🎉 Log in ${adminName} Success!`);  
        } catch (err) { alert('Error (Failed): ' + err.message); }  
    } else {  
        if (getDeviceType() === 'desktop') { alert('⚠️Users are restricted from access via computer.'); return; }  
        currentRoomUser = val;  
        userRole = 'user';  
        localStorage.setItem('current_room_user', currentRoomUser);  
        localStorage.setItem('current_user_role', userRole);  
        if (typeof checkRoomAuthUI === 'function') checkRoomAuthUI();  
    }  
};

window.logoutSession = async () => { 
    try { 
        if (userRole === 'admin' && currentRoomUser.includes('Creator')) await signOut(auth); 
        else if (userRole === 'admin' && currentRoomUser.includes('Admin Deputy 1')) { 
            const docRef = doc(db, "admin_sessions", "SUB_ADMIN_1"); 
            const docSnap = await getDoc(docRef); 
            if (docSnap.exists()) { 
                let devices = (docSnap.data().devices || []).filter(id => id !== deviceSessionId); 
                await updateDoc(docRef, { devices: devices }); 
            } 
        } 
    } catch (e) { console.error(e); } 
    localStorage.removeItem('current_room_user'); 
    localStorage.removeItem('current_user_role'); 
    currentRoomUser = null; 
    userRole = 'user'; 
    document.getElementById('login-room-select').value = ""; 
    checkRoomAuthUI(); checkDeviceRestriction(); checkLocationRestriction(); 
}; 

window.submitSpecialPoint = async () => { 
    if (!isSuperAdmin()) { alert('⚠️ Only the website creator is authorized to adjust special points!'); return; } 
    const room = document.getElementById('special-room-select').value; 
    const pointInput = document.getElementById('special-point-value').value; 
    if (!room) { alert('Please select a room!'); return; } 
    const points = parseInt(pointInput); 
    if (isNaN(points) || points === 0) { alert('Please enter a valid score amount.'); return; } 

    try { 
        const dateStr = new Date().toLocaleString('lo-LA'); 
        const reasonText = points > 0 ? `➕ Received special points (+${points} Points) From the website creator` : `➖ Points deducted (${points} ຄະແນນ) From the website creator`; 
        await addDoc(collection(db, "member_reports"), { 
            room: room, name: "Website creator (Super Admin)", description: reasonText, mediaItems: [], date: dateStr, weekTag: "special_adjustment_" + Date.now(), approved: true, specialPoints: points, createdAt: new Date() 
        }); 
        alert(`🎉 Score adjustment record saved for [${room}] Completed!`); 
        document.getElementById('special-point-value').value = ''; 
        loadMemberReports(); loadFullScoreSummary(); loadFullScoreboard(); 
    } catch (err) { alert('Error (Failed): ' + err.message); } 
}; 

window.switchTab = (tab) => { 
    const newsSec = document.getElementById('section-news'); 
    const scoreSummarySec = document.getElementById('section-score-summary'); 
    const scoreboardSec = document.getElementById('section-scoreboard'); 
    const cyberSec = document.getElementById('section-cyber'); 
    const memberSec = document.getElementById('section-member'); 
    const snakeGameSec = document.getElementById('section-snake-game'); 
    const feedbackSec = document.getElementById('section-user-feedback'); 
    const adminChatSec = document.getElementById('section-admin-chat'); 
    const newsCategoriesBox = document.getElementById('news-categories-box');
    const fireflyLayer = document.getElementById('firefly-layer'); 
     
    if (newsSec) newsSec.classList.add('hidden'); 
    if (scoreSummarySec) scoreSummarySec.classList.add('hidden'); 
    if (scoreboardSec) scoreboardSec.classList.add('hidden'); 
    if (cyberSec) cyberSec.classList.add('hidden'); 
    if (memberSec) memberSec.classList.add('hidden'); 
    if (snakeGameSec) snakeGameSec.classList.add('hidden'); 
    if (feedbackSec) feedbackSec.classList.add('hidden'); 
    if (adminChatSec) adminChatSec.classList.add('hidden'); 

    if (tab === 'snake-game') { if (fireflyLayer) fireflyLayer.classList.add('hidden'); } 
    else { if (fireflyLayer) fireflyLayer.classList.remove('hidden'); } 

    if (tab === 'news') { 
        if (newsSec) newsSec.classList.remove('hidden'); 
        if (newsCategoriesBox) newsCategoriesBox.classList.remove('hidden'); 
        loadNews();
    } 
    else if (tab === 'score-summary') { if (scoreSummarySec) scoreSummarySec.classList.remove('hidden'); if (newsCategoriesBox) newsCategoriesBox.classList.add('hidden'); loadFullScoreSummary(); } 
    else if (tab === 'scoreboard') { if (scoreboardSec) scoreboardSec.classList.remove('hidden'); if (newsCategoriesBox) newsCategoriesBox.classList.add('hidden'); loadFullScoreboard(); } 
    else if (tab === 'cyber') { if (cyberSec) cyberSec.classList.remove('hidden'); if (newsCategoriesBox) newsCategoriesBox.classList.add('hidden'); loadCyberTasks(); } 
    else if (tab === 'member') { if (memberSec) memberSec.classList.remove('hidden'); if (newsCategoriesBox) newsCategoriesBox.classList.add('hidden'); loadMemberReports(); } 
    else if (tab === 'snake-game') { if (snakeGameSec) snakeGameSec.classList.remove('hidden'); if (newsCategoriesBox) newsCategoriesBox.classList.add('hidden'); } 
    else if (tab === 'user-feedback') { if (feedbackSec) feedbackSec.classList.remove('hidden'); if (newsCategoriesBox) newsCategoriesBox.classList.add('hidden'); loadUserFeedbacks(); } 
    else if (tab === 'admin-chat') { 
        if (userRole !== 'admin') { alert('⚠️ Admin only!'); return; } 
        if (adminChatSec) adminChatSec.classList.remove('hidden'); 
        if (newsCategoriesBox) newsCategoriesBox.classList.add('hidden'); 
    } 

    const sidebar = document.getElementById('sidebar-container'); 
    if (sidebar && window.innerWidth < 1024 && !sidebar.classList.contains('hidden')) { 
        toggleSidebarMobile(); 
    } 
};

window.switchSummaryPeriod = (period) => { 
    currentSummaryPeriod = period; 
    const btnW = document.getElementById('btn-period-weekly'); 
    const btnM = document.getElementById('btn-period-monthly'); 
    const btnY = document.getElementById('btn-period-yearly'); 
    
    const weekPicker = document.getElementById('summary-week-picker');
    const monthPicker = document.getElementById('summary-month-picker');
    const yearPicker = document.getElementById('summary-year-picker');
     
    btnW.className = "px-3.5 py-2 rounded-lg transition text-slate-300 hover:text-white"; 
    btnM.className = "px-3.5 py-2 rounded-lg transition text-slate-300 hover:text-white"; 
    btnY.className = "px-3.5 py-2 rounded-lg transition text-slate-300 hover:text-white"; 

    if (weekPicker) weekPicker.classList.add('hidden');
    if (monthPicker) monthPicker.classList.add('hidden');
    if (yearPicker) yearPicker.classList.add('hidden');

    if (period === 'weekly') { 
        btnW.className = "px-3.5 py-2 rounded-lg transition bg-amber-500 text-slate-950 font-bold shadow"; 
        if (weekPicker) weekPicker.classList.remove('hidden');
    } else if (period === 'monthly') { 
        btnM.className = "px-3.5 py-2 rounded-lg transition bg-amber-500 text-slate-950 font-bold shadow"; 
        if (monthPicker) monthPicker.classList.remove('hidden');
    } else if (period === 'yearly') { 
        btnY.className = "px-3.5 py-2 rounded-lg transition bg-amber-500 text-slate-950 font-bold shadow"; 
        if (yearPicker) yearPicker.classList.remove('hidden');
    } 

    loadFullScoreSummary(); 
};

window.submitUserFeedback = async () => { 
    if (!currentRoomUser || currentRoomUser.includes('Admin') || currentRoomUser.includes('Creator')) { 
        alert('Please login with your room ID before submitting a comment!'); 
        document.getElementById('room-login-modal').classList.remove('hidden'); return; 
    } 
    const commentText = document.getElementById('feedback-text-input').value.trim(); 
    if (!commentText) { alert('Please enter a comment message!'); return; } 

    try { 
        await addDoc(collection(db, "user_feedbacks"), { room: currentRoomUser, comment: commentText, date: new Date().toLocaleString('lo-LA'), timestamp: new Date() }); 
        await addDoc(collection(db, "admin_chats"), { sender: `💬 Comment from [${currentRoomUser}]`, text: commentText, time: new Date().toLocaleTimeString('lo-LA', { hour: '2-digit', minute: '2-digit' }), timestamp: new Date() }); 
        alert('🎉 Comment submitted successfully!'); 
        document.getElementById('feedback-text-input').value = ''; 
        loadUserFeedbacks(); 
    } catch (err) { alert('Error: ' + err.message); } 
}; 

async function loadUserFeedbacks() { 
    const container = document.getElementById('user-feedback-history'); 
    if (!container) return; 
    try { 
        const snapshot = await getDocs(query(collection(db, "user_feedbacks"), orderBy("timestamp", "desc"))); 
        if (snapshot.empty) { container.innerHTML = `<div class="text-center py-6 text-slate-500">No comment history yet.</div>`; return; } 
        let html = ''; 
        snapshot.forEach(docSnap => { 
            const fb = docSnap.data(); 
            if (fb.room === currentRoomUser || userRole === 'admin') { 
                html += ` 
                    <div class="bg-slate-900/60 p-4 rounded-xl border border-pink-500/30 space-y-2 animate-fade-in"> 
                        <div class="flex justify-between items-center text-xs text-slate-400 border-b border-slate-800 pb-1.5"> 
                            <span class="font-bold text-pink-400">🏠 ${fb.room}</span> 
                            <span>${fb.date || ''}</span> 
                        </div> 
                        <p class="text-sm text-slate-200 whitespace-pre-line">${fb.comment}</p> 
                    </div> 
                `; 
            } 
        }); 
        container.innerHTML = html || `<div class="text-center py-6 text-slate-500">No history for your room yet.</div>`; 
    } catch (err) { container.innerHTML = `<div class="text-center py-6 text-red-400">Error: ${err.message}</div>`; } 
} 

function listenAdminChat() { 
    if (chatUnsubscribe) chatUnsubscribe(); 
    chatUnsubscribe = onSnapshot(query(collection(db, "admin_chats"), orderBy("timestamp", "asc")), (snapshot) => { 
        const container = document.getElementById('admin-chat-messages'); 
        if (!container) return; 
        if (snapshot.empty) { container.innerHTML = `<div class="text-center py-12 text-slate-500">Chưa có tin nhắn trò chuyện.</div>`; return; } 
        
        const getEmail = (str) => {
            if (!str) return '';
            const match = str.match(/[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/);
            return match ? match[0].toLowerCase() : str.trim().toLowerCase();
        };

        let html = ''; 
        snapshot.forEach((docSnap) => { 
            const msg = docSnap.data(); 
            const isMe = getEmail(msg.sender) === getEmail(currentRoomUser); 
            const isFeedback = msg.sender.includes('Bình luận'); 
            
            html += ` 
                <div class="flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-fade-in"> 
                    <span class="text-[10px] text-slate-400 mb-1 px-1">${msg.sender} (${msg.time || ''})</span> 
                    <div class="max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${isFeedback ? 'bg-pink-950/80 text-pink-200 border border-pink-500/60 rounded-bl-none shadow-lg' : isMe ? 'bg-sky-600 text-white rounded-br-none shadow-lg' : 'bg-slate-700 text-slate-100 rounded-bl-none border border-slate-600'}"> 
                        ${msg.text} 
                    </div> 
                </div> 
            `; 
        }); 
        container.innerHTML = html; container.scrollTop = container.scrollHeight; 
    }); 
}

window.sendAdminMessage = async () => { 
    const input = document.getElementById('admin-chat-input'); 
    const text = input.value.trim(); 
    if (!text || userRole !== 'admin') return; 
    try { 
        input.value = ''; 
        await addDoc(collection(db, "admin_chats"), { sender: currentRoomUser, text: text, time: new Date().toLocaleTimeString('lo-LA', { hour: '2-digit', minute: '2-digit' }), timestamp: new Date() }); 
    } catch (err) { alert('Error: ' + err.message); } 
}; 

let selectedWeekHistory = null; 

window.changeHistoryWeek = (weekStr) => {
    selectedWeekHistory = weekStr;
    loadFullScoreSummary();
};

window.filterScoreSummaryByPeriod = () => {
    loadFullScoreSummary();
};

async function loadFullScoreSummary() { 
    const container = document.getElementById('summary-bars-container'); 
    if (!container) return; 
     
    const topRoomLabel = document.getElementById('summary-top-room-label'); 
    const totalPtsLabel = document.getElementById('summary-total-points-label'); 
    const appCountLabel = document.getElementById('summary-approved-count-label'); 
    const chartTitle = document.getElementById('summary-chart-title'); 

    const weekPicker = document.getElementById('summary-week-picker');
    const monthPicker = document.getElementById('summary-month-picker');
    const yearPicker = document.getElementById('summary-year-picker');

    const now = new Date(); 
    if (weekPicker && !weekPicker.value) weekPicker.value = getCurrentWeekInputString(now);
    if (monthPicker && !monthPicker.value) monthPicker.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (yearPicker && !yearPicker.value) yearPicker.value = String(now.getFullYear());

    let selectedFilterText = '';

    try { 
        const querySnapshot = await getDocs(collection(db, "member_reports")); 
        const rooms = ["104", "105", "108", "109", "110", "111", "112", "113", "114"]; 

        if (currentSummaryPeriod === 'weekly') { 
            selectedFilterText = weekPicker ? weekPicker.value : getCurrentWeekInputString(now);
            if (topRoomLabel) topRoomLabel.innerText = `Ranking room 1 (${selectedFilterText})`; 
            if (totalPtsLabel) totalPtsLabel.innerText = `Total score (${selectedFilterText})`; 
            if (appCountLabel) appCountLabel.innerText = `Approved reports (${selectedFilterText})`; 
            if (chartTitle) chartTitle.innerHTML = `<span>📈</span> <span>Weekly score summary graph (${selectedFilterText})</span>`; 

            let scores = {}; let totalPts = 0; let approvedReportsCount = 0; 
            rooms.forEach(r => { scores[r] = 0; }); 

            querySnapshot.forEach(docSnap => { 
                const data = docSnap.data(); 
                if (data.approved && data.room) { 
                    let reportDate = new Date();
                    try {
                        reportDate = data.createdAt ? data.createdAt.toDate() : (data.date ? parseLaoDate(data.date) : new Date());
                    } catch (e) { reportDate = new Date(); }
                     
                    const reportWeekStr = getWeekNumber(reportDate);
                    if (data.weekTag === selectedFilterText || reportWeekStr === selectedFilterText) { 
                        const ptsToAdd = (data.specialPoints !== undefined) ? data.specialPoints : 1; 
                        scores[data.room] = (scores[data.room] || 0) + ptsToAdd; 
                        if (scores[data.room] < 0) scores[data.room] = 0; 
                        if (ptsToAdd > 0) approvedReportsCount += 1; 
                    } 
                } 
            }); 

            totalPts = Object.values(scores).reduce((a, b) => a + b, 0); 
            let maxPts = -1; let topRoom = 'No data yet'; 
            rooms.forEach(r => { if (scores[r] > maxPts) { maxPts = scores[r]; topRoom = r; } }); 

            if (document.getElementById('summary-top-room')) document.getElementById('summary-top-room').innerText = `${topRoom} (${maxPts} Score)`; 
            if (document.getElementById('summary-total-points')) document.getElementById('summary-total-points').innerText = `${totalPts} Score`; 
            if (document.getElementById('summary-approved-count')) document.getElementById('summary-approved-count').innerText = `${approvedReportsCount} Report`; 

            const highestPoint = Math.max(...Object.values(scores), 1); 
            container.innerHTML = rooms.map(room => { 
                const pts = scores[room] || 0; 
                const percent = highestPoint > 0 ? Math.round((pts / highestPoint) * 100) : 0; 
                return ` 
                    <div class="space-y-1 bg-slate-900/60 p-3.5 rounded-xl border border-slate-700/60 animate-fade-in"> 
                        <div class="flex justify-between items-center text-xs font-semibold"> 
                            <span class="text-slate-200">🏠 ${room}</span> 
                            <span class="text-amber-400 font-bold">${pts} Score (${percent}%)</span> 
                        </div> 
                        <div class="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700"> 
                            <div class="bg-gradient-to-r from-emerald-500 to-amber-400 h-3 rounded-full transition-all duration-500" style="width: ${percent}%"></div> 
                        </div> 
                    </div> 
                `; 
            }).join(''); 

        } else if (currentSummaryPeriod === 'monthly') { 
            selectedFilterText = monthPicker ? monthPicker.value : ''; 
            const [selYear, selMonth] = selectedFilterText.split('-').map(Number);

            if (topRoomLabel) topRoomLabel.innerText = `Ranking room 1 (Month ${selectedFilterText})`; 
            if (totalPtsLabel) totalPtsLabel.innerText = `Total score for the month`; 
            if (appCountLabel) appCountLabel.innerText = `All reports in the month`; 
            if (chartTitle) chartTitle.innerHTML = `<span>📈</span> <span> Monthly score graph by room (${selectedFilterText})</span>`; 

            let scores = {}; let totalMonthPts = 0; let monthReportsCount = 0;
            rooms.forEach(r => { scores[r] = 0; });

            querySnapshot.forEach(docSnap => { 
                const data = docSnap.data(); 
                if (data.approved && data.room) { 
                    let reportDate = new Date();
                    try {
                        reportDate = data.createdAt ? data.createdAt.toDate() : (data.date ? parseLaoDate(data.date) : new Date());
                    } catch (e) { reportDate = new Date(); }

                    if (reportDate.getFullYear() === selYear && (reportDate.getMonth() + 1) === selMonth) {
                        const ptsToAdd = (data.specialPoints !== undefined) ? data.specialPoints : 1;
                        scores[data.room] = (scores[data.room] || 0) + ptsToAdd;
                        if (scores[data.room] < 0) scores[data.room] = 0;
                        totalMonthPts += ptsToAdd;
                        if (ptsToAdd > 0) monthReportsCount += 1;
                    }
                } 
            }); 

            let maxPts = -1; let topRoom = 'No data yet';
            rooms.forEach(r => { if (scores[r] > maxPts) { maxPts = scores[r]; topRoom = r; } });

            if (document.getElementById('summary-top-room')) document.getElementById('summary-top-room').innerText = `${topRoom} (${maxPts} Score)`; 
            if (document.getElementById('summary-total-points')) document.getElementById('summary-total-points').innerText = `${totalMonthPts} Score`; 
            if (document.getElementById('summary-approved-count')) document.getElementById('summary-approved-count').innerText = `${monthReportsCount} Report`; 

            const highestPoint = Math.max(...Object.values(scores), 1); 
            container.innerHTML = rooms.map(room => { 
                const pts = scores[room] || 0; 
                const percent = highestPoint > 0 ? Math.round((pts / highestPoint) * 100) : 0; 
                return ` 
                    <div class="space-y-1 bg-slate-900/60 p-3.5 rounded-xl border border-slate-700/60 animate-fade-in"> 
                        <div class="flex justify-between items-center text-xs font-semibold"> 
                            <span class="text-amber-300 font-bold">🏠 ${room}</span> 
                            <span class="text-emerald-400 font-bold">${pts} Score (${percent}%)</span> 
                        </div> 
                        <div class="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700"> 
                            <div class="bg-gradient-to-r from-sky-500 to-emerald-400 h-3 rounded-full transition-all duration-500" style="width: ${percent}%"></div> 
                        </div> 
                    </div> 
                `; 
            }).join(''); 

        } else if (currentSummaryPeriod === 'yearly') {
            selectedFilterText = yearPicker ? yearPicker.value : String(now.getFullYear());
            const selYear = Number(selectedFilterText);

            if (topRoomLabel) topRoomLabel.innerText = `Ranking room 1 (Year ${selectedFilterText})`; 
            if (totalPtsLabel) totalPtsLabel.innerText = `Total score for the year (${selectedFilterText})`; 
            if (appCountLabel) appCountLabel.innerText = `All reports in the year`; 
            if (chartTitle) chartTitle.innerHTML = `<span>📈</span> <span>Yearly score graph by room (${selectedFilterText})</span>`; 
            
            let scores = {}; let totalYearPts = 0; let yearReportsCount = 0;
            rooms.forEach(r => { scores[r] = 0; });

            querySnapshot.forEach(docSnap => { 
                const data = docSnap.data(); 
                if (data.approved && data.room) { 
                    let reportDate = new Date();
                    try {
                        reportDate = data.createdAt ? data.createdAt.toDate() : (data.date ? parseLaoDate(data.date) : new Date());
                    } catch (e) { reportDate = new Date(); }

                    if (reportDate.getFullYear() === selYear) {
                        const ptsToAdd = (data.specialPoints !== undefined) ? data.specialPoints : 1;
                        scores[data.room] = (scores[data.room] || 0) + ptsToAdd;
                        if (scores[data.room] < 0) scores[data.room] = 0;
                        totalYearPts += ptsToAdd;
                        if (ptsToAdd > 0) yearReportsCount += 1;
                    }
                } 
            }); 

            let maxPts = -1; let topRoom = 'No data yet';
            rooms.forEach(r => { if (scores[r] > maxPts) { maxPts = scores[r]; topRoom = r; } });

            if (document.getElementById('summary-top-room')) document.getElementById('summary-top-room').innerText = `${topRoom} (${maxPts} Score)`; 
            if (document.getElementById('summary-total-points')) document.getElementById('summary-total-points').innerText = `${totalYearPts} Score`; 
            if (document.getElementById('summary-approved-count')) document.getElementById('summary-approved-count').innerText = `${yearReportsCount} Report`; 

            const highestPoint = Math.max(...Object.values(scores), 1); 
            container.innerHTML = rooms.map(room => { 
                const pts = scores[room] || 0; 
                const percent = highestPoint > 0 ? Math.round((pts / highestPoint) * 100) : 0; 
                return ` 
                    <div class="space-y-1 bg-slate-900/60 p-3.5 rounded-xl border border-slate-700/60 animate-fade-in"> 
                        <div class="flex justify-between items-center text-xs font-semibold"> 
                            <span class="text-amber-300 font-bold">🏠 ${room}</span> 
                            <span class="text-emerald-400 font-bold">${pts} Score (${percent}%)</span> 
                        </div> 
                        <div class="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700"> 
                            <div class="bg-gradient-to-r from-amber-500 to-emerald-400 h-3 rounded-full transition-all duration-500" style="width: ${percent}%"></div> 
                        </div> 
                    </div> 
                `; 
            }).join(''); 
        }

    } catch (err) { 
        console.error("Dashboard error:", err);
        container.innerHTML = `<div class="text-center py-6 text-red-400">Error: ${err.message}</div>`; 
    } 
}

function getCurrentWeekInputString(d) {
    const year = d.getFullYear();
    const week = Math.ceil((((d - new Date(d.getFullYear(), 0, 1)) / 86400000) + new Date(d.getFullYear(), 0, 1).getDay() + 1) / 7);
    return `${year}-W${String(week).padStart(2, '0')}`;
}

function parseLaoDate(dateStr) { 
    try { 
        if (dateStr.includes('/')) { 
            const parts = dateStr.split(',')[0].split('/'); 
            if (parts.length === 3) { 
                return new Date(parts[2], parts[1] - 1, parts[0]); 
            } 
        } 
    } catch (e) { } 
    return new Date(); 
} 

async function loadFullScoreboard() { 
    const container = document.getElementById('full-scoreboard-container'); 
    if (!container) return; 
    try { 
        const querySnapshot = await getDocs(collection(db, "member_reports")); 
        let scores = {}; 
        const rooms = ["104", "105", "108", "109", "110", "111", "112", "113", "114"]; 
        rooms.forEach(room => { scores[room] = 0; }); 
        querySnapshot.forEach(docSnap => { 
            const data = docSnap.data(); 
            if (data.approved && data.room) {  
                const ptsToAdd = (data.specialPoints !== undefined) ? data.specialPoints : 1; 
                scores[data.room] = (scores[data.room] || 0) + ptsToAdd;  
                if (scores[data.room] < 0) scores[data.room] = 0; 
            } 
        }); 
         
        container.innerHTML = rooms.map((room, index) => { 
            const pts = scores[room] || 0; 
            return ` 
                <div class="bg-slate-800/85 backdrop-blur border border-amber-500/50 bg-amber-950/20 p-5 rounded-2xl shadow-xl flex items-center justify-between animate-fade-in"> 
                    <div class="flex items-center space-x-3"> 
                        <div class="bg-amber-500/20 text-amber-400 font-bold w-10 h-10 rounded-xl flex items-center justify-center text-base border border-amber-500/40"> 
                            #${index + 1} 
                        </div> 
                        <div> 
                            <h4 class="font-bold text-slate-100 text-base">${room}</h4> 
                            <p class="text-xs text-slate-400">Status: Ready to operate</p> 
                        </div> 
                    </div> 
                    <div class="text-right"> 
                        <span class="text-2xl font-extrabold text-amber-400">${pts}</span> 
                        <span class="block text-[10px] text-slate-400 uppercase">Cumulative score</span> 
                    </div> 
                </div> 
            `; 
        }).join(''); 
    } catch (err) { container.innerHTML = `<div class="text-center py-12 text-red-400 col-span-full">Error: ${err.message}</div>`; } 
} 

function getDeviceType() { 
    const ua = navigator.userAgent; 
    if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) return "mobile"; 
    if (/Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return "mobile"; 
    return "desktop"; 
} 

async function trackVisitor() { 
    const today = new Date().toISOString().split('T')[0]; 
    const device = getDeviceType();  
    if (sessionStorage.getItem(`visited_${today}`)) { loadVisitorStats(); return; } 

    try { 
        await runTransaction(db, async (transaction) => { 
            const todayRef = doc(db, "visitors", today); 
            const totalRef = doc(db, "visitors", "total_stats"); 

            const todayDoc = await transaction.get(todayRef); 
            const totalDoc = await transaction.get(totalRef); 

            if (!todayDoc.exists()) {
                transaction.set(todayRef, { desktop: device === 'desktop' ? 1 : 0, mobile: device === 'mobile' ? 1 : 0, count: 1 }); 
            } else {
                transaction.update(todayRef, { desktop: increment(device === 'desktop' ? 1 : 0), mobile: increment(device === 'mobile' ? 1 : 0), count: increment(1) }); 
            }

            if (!totalDoc.exists()) {
                transaction.set(totalRef, { desktop: device === 'desktop' ? 1 : 0, mobile: device === 'mobile' ? 1 : 0, count: 1 }); 
            } else {
                transaction.update(totalRef, { desktop: increment(device === 'desktop' ? 1 : 0), mobile: increment(device === 'mobile' ? 1 : 0), count: increment(1) }); 
            }
        }); 
        sessionStorage.setItem(`visited_${today}`, 'true'); 
    } catch (e) { console.error("Visitor tracking error:", e); } 
    loadVisitorStats(); 
}

async function loadVisitorStats() { 
    try { 
        const totalDoc = await getDoc(doc(db, "visitors", "total_stats")); 
        if (totalDoc.exists()) { 
            const data = totalDoc.data(); 
            document.getElementById('visitor-desktop').innerText = (data.desktop || 0).toLocaleString(); 
            document.getElementById('visitor-mobile').innerText = (data.mobile || 0).toLocaleString(); 
            document.getElementById('visitor-total').innerText = (data.count || 0).toLocaleString(); 
        } 
    } catch (e) { console.error(e); } 
} 

trackVisitor(); 

async function loadNews() { 
    try { 
        const q = query(collection(db, "news"), orderBy("date", "desc")); 
        const snapshot = await getDocs(q); 
        allNews = []; 
        snapshot.forEach(docSnap => allNews.push({ id: docSnap.id, ...docSnap.data() })); 
        document.getElementById('stat-total-news').innerText = allNews.length; 
        renderNews(allNews); 
    } catch (e) { console.error(e); } 
} 

function renderNews(newsList) { 
    const container = document.getElementById('news-container'); 
    if (!container) return; 
    if (newsList.length === 0) { container.innerHTML = `<div class="text-center py-12 text-slate-500 bg-slate-800/85 rounded-2xl border border-slate-700">ຍັງບໍ່ມີຂ່າວສານ</div>`; return; } 
    container.innerHTML = newsList.map(item => { 
        const likes = item.likes || []; 
        const hasLiked = currentRoomUser && likes.includes(currentRoomUser); 
        return ` 
            <div id="post-${item.id}" class="bg-slate-800/85 backdrop-blur border border-slate-700/80 rounded-2xl p-5 space-y-3 shadow-xl animate-fade-in transition-all"> 
                <div class="flex justify-between items-start"> 
                    <span class="text-xs px-3 py-1 rounded-full font-medium ${item.category === 'notice' ? 'bg-red-950 text-red-300 border border-red-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'}"> 
                        ${item.category === 'notice' ? '📢 Urgent notice' : '🎖️ Mission / Activity'} 
                    </span> 
                    <span class="text-xs text-slate-400">${item.date || ''}</span> 
                </div> 
                <h3 class="text-lg font-bold text-emerald-300">${item.title}</h3> 
                <p class="text-sm text-slate-300 whitespace-pre-line leading-relaxed">${item.content}</p> 
                 
                <div class="flex flex-wrap justify-between items-center pt-3 border-t border-slate-700/60 gap-2"> 
                    <div class="flex items-center space-x-2"> 
                        <button onclick="toggleLike('${item.id}')" class="text-xs px-3.5 py-1.5 rounded-xl border transition flex items-center space-x-1.5 ${hasLiked ? 'bg-pink-600/30 text-pink-400 border-pink-500/50' : 'bg-slate-900/60 text-slate-300 border-slate-700'}"> 
                            <span>${hasLiked ? '❤️' : '🤍'}</span> <span>${hasLiked ? 'liked' : 'Like'} (${likes.length})</span> 
                        </button> 
                        <button onclick="handleShare('${item.id}', '${item.title.replace(/'/g, "\\'")}', '${item.content.replace(/'/g, "\\'").replace(/\n/g, ' ').substring(0, 100)}...')" class="text-xs bg-emerald-900/60 text-emerald-300 px-3.5 py-1.5 rounded-xl border border-emerald-700/60 transition flex items-center space-x-1"><span>🔗</span> <span>Share</span></button> 
                    </div> 
                    ${userRole === 'admin' && isSuperAdmin() ? ` 
                        <div class="flex space-x-2"> 
                            <button onclick="openEditNewsModal('${item.id}', '${item.title.replace(/'/g, "\\'")}', '${item.category}', '${item.content.replace(/'/g, "\\'").replace(/\n/g, '\\n')}')" class="text-xs bg-amber-600 px-3 py-1.5 rounded-lg text-white">Edit</button> 
                            <button onclick="deleteNewsItem('${item.id}')" class="text-xs bg-red-950 px-3 py-1.5 rounded-lg text-red-300">Delete</button> 
                        </div> 
                    ` : ''} 
                </div> 
            </div> 
        `; 
    }).join(''); 
} 

window.toggleLike = async (newsId) => { 
    if (!currentRoomUser) { alert('Please select a room first!'); document.getElementById('room-login-modal').classList.remove('hidden'); return; } 
    const newsRef = doc(db, "news", newsId); 
    try { 
        await runTransaction(db, async (transaction) => { 
            const docSnap = await transaction.get(newsRef); 
            if (!docSnap.exists()) throw "No news found!"; 
            let likes = docSnap.data().likes || []; 
            if (likes.includes(currentRoomUser)) likes = likes.filter(r => r !== currentRoomUser); 
            else likes.push(currentRoomUser); 
            transaction.update(newsRef, { likes: likes }); 
        }); 
        loadNews(); 
    } catch (e) { alert('Error: ' + e); } 
}; 

window.handleShare = (id, title, text) => { 
    const baseUrl = window.location.origin + window.location.pathname; 
    currentShareData = { title, text, url: `${baseUrl}#post-${id}` }; 
    
    const titleElem = document.getElementById('share-modal-title');
    if (titleElem) {
        titleElem.innerText = title; 
    }
    
    const shareModal = document.getElementById('share-modal');
    if (shareModal) {
        shareModal.classList.remove('hidden'); 
    }
};

window.closeShareModal = () => document.getElementById('share-modal').classList.add('hidden'); 

window.shareToPlatform = (platform) => { 
    const url = encodeURIComponent(currentShareData.url); 
    const text = encodeURIComponent(`${currentShareData.title}\n${currentShareData.text}`); 
    if (platform === 'facebook') window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank', 'width=600,height=400'); 
    else if (platform === 'messenger') window.open(`https://www.facebook.com/dialog/send?link=${url}&app_id=291494419107518&redirect_uri=${url}`, '_blank', 'width=600,height=400'); 
    else if (platform === 'telegram') window.open(`https://t.me/share/url?url=${url}&text=${text}`, '_blank', 'width=600,height=400'); 
    else if (platform === 'whatsapp') window.open(`https://api.whatsapp.com/send?text=${text}%20${url}`, '_blank', 'width=600,height=400'); 
    else if (platform === 'copy') { 
        navigator.clipboard.writeText(`${currentShareData.title}\n${currentShareData.url}`).then(() => { alert('Link copied successfully!'); closeShareModal(); }); 
    } 
}; 

window.openNewsModal = () => { if (!isSuperAdmin()) { alert('Website creator only!'); return; } document.getElementById('news-modal').classList.remove('hidden'); }; 
window.closeNewsModal = () => document.getElementById('news-modal').classList.add('hidden'); 
window.openEditNewsModal = (id, title, category, content) => { 
    if (!isSuperAdmin()) { alert('Website creator only!'); return; } 
    document.getElementById('edit-news-id').value = id; 
    document.getElementById('edit-news-title').value = title; 
    document.getElementById('edit-news-category').value = category; 
    document.getElementById('edit-news-content').value = content; 
    document.getElementById('edit-news-modal').classList.remove('hidden'); 
}; 
window.closeEditNewsModal = () => document.getElementById('edit-news-modal').classList.add('hidden'); 

window.saveNews = async () => { 
    if (!isSuperAdmin()) return; 
    const title = document.getElementById('news-title').value; 
    const category = document.getElementById('news-category').value; 
    const content = document.getElementById('news-content').value; 
    if (!title || !content) return alert('Please fill in all information'); 
    await addDoc(collection(db, "news"), { title, category, content, date: new Date().toLocaleString('lo-LA'), likes: [] }); 
    alert('News added successfully!'); closeNewsModal(); loadNews(); 
}; 

window.updateNews = async () => { 
    if (!isSuperAdmin()) return; 
    const id = document.getElementById('edit-news-id').value; 
    const title = document.getElementById('edit-news-title').value; 
    const category = document.getElementById('edit-news-category').value; 
    const content = document.getElementById('edit-news-content').value; 
    if (!title || !content) return alert('Please fill in all information'); 
    await updateDoc(doc(db, "news", id), { title, category, content }); 
    alert('News edited successfully!'); closeEditNewsModal(); loadNews(); 
}; 

window.deleteNewsItem = async (id) => { 
    if (!isSuperAdmin()) return; 
    if (confirm('Are you sure you want to delete this news?')) { 
        try {
            await deleteDoc(doc(db, "news", id)); 

            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('user_notifications_')) {
                    let userNotifs = JSON.parse(localStorage.getItem(key) || '[]');
                    userNotifs = userNotifs.filter(n => n.linkId !== id);
                    localStorage.setItem(key, JSON.stringify(userNotifs));
                }
            }

            loadUserNotifications();
            updateNotificationUI();
            loadNews(); 
            
            alert('News and related notifications deleted successfully!');
        } catch (e) {
            alert('Error in deletion: ' + e.message);
        }
    } 
};

const uploadMediaSmart = (file) => { 
    return new Promise((resolve, reject) => { 
        const reader = new FileReader(); 
        reader.readAsDataURL(file); 
        reader.onload = async () => { 
            try { 
                const base64Data = reader.result; 
                const response = await fetch(DRIVE_WEB_APP_URL, { 
                    method: "POST", 
                    body: JSON.stringify({ 
                        room: currentRoomUser || "Admin", 
                        filename: `video_${Date.now()}.webm`, 
                        filedata: base64Data 
                    }) 
                }); 
                const result = await response.json(); 
                if (result.status === "success") { 
                    resolve({ type: 'video', url: result.webViewUrl }); 
                } else { 
                    reject(new Error(result.message || "Upload failed")); 
                } 
            } catch (err) { 
                reject(err); 
            } 
        }; 
        reader.onerror = (error) => reject(error); 
    }); 
}; 

function getWeekNumber(d) { 
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); 
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay()||7)); 
    return `${d.getUTCFullYear()}-W${Math.ceil((((d - new Date(Date.UTC(d.getUTCFullYear(),0,1))) / 86400000) + 1)/7)}`; 
} 

function checkVideoDuration(file) { 
    return new Promise((resolve) => { 
        const video = document.createElement('video'); 
        video.preload = 'metadata'; 
        video.onloadedmetadata = function() { 
            window.URL.revokeObjectURL(video.src); 
            resolve(video.duration); 
        }; 
        video.onerror = function() { 
            resolve(0);  
        }; 
        video.src = URL.createObjectURL(file); 
    }); 
} 

// 🔑 ຂໍສິດສົ່ງລາຍງານໃໝ່ໃນອາທິດປັດຈຸບັນ (User)
window.requestResubmitPermission = async () => {
    if (!currentRoomUser || userRole === 'admin') {
        alert('Please login with your room ID first!');
        return;
    }
    const currentWeekStr = getWeekNumber(new Date());
    const permId = `${currentRoomUser}_${currentWeekStr}`;
    try {
        await setDoc(doc(db, "report_permissions", permId), {
            room: currentRoomUser,
            weekTag: currentWeekStr,
            status: "pending",
            requestedAt: new Date().toISOString()
        }, { merge: true });

        await addDoc(collection(db, "admin_chats"), {
            sender: `🔑 Request Resubmit [${currentRoomUser}]`,
            text: `Room ${currentRoomUser} requests permission to submit another report for ${currentWeekStr}.`,
            time: new Date().toLocaleTimeString('lo-LA', { hour: '2-digit', minute: '2-digit' }),
            timestamp: new Date()
        });

        alert('✅ Permission request sent to Admin! Please wait for approval.');
    } catch (e) {
        alert('❌ Failed to request permission: ' + e.message);
    }
};

// ✅ ອະນຸມັດສິດໃຫ້ຫ້ອງສົ່ງລາຍງານໃໝ່ໄດ້ 1 ຄັ້ງ (Admin)
window.grantResubmitPermission = async (room, weekTag) => {
    if (userRole !== 'admin') {
        alert('⚠️ Admin only!');
        return;
    }
    const permId = `${room}_${weekTag}`;
    try {
        await setDoc(doc(db, "report_permissions", permId), {
            room,
            weekTag,
            status: "approved",
            approvedBy: currentRoomUser,
            approvedAt: new Date().toISOString()
        }, { merge: true });

        alert(`✅ Granted 1 extra submission permission to Room ${room} (${weekTag}).`);
    } catch (e) {
        alert('❌ Failed to grant permission: ' + e.message);
    }
};

// 📌 ກົດໃໝ່: ສົ່ງໄດ້ 1 ຄັ້ງ/ອາທິດ ວັນໃດກໍໄດ້ ເວລາໃດກໍໄດ້; ຖ້າຢາກສົ່ງໃໝ່ຕ້ອງຂໍສິດ ແລະ ໃຫ້ Admin ອະນຸມັດກ່ອນ
window.submitMemberReport = async () => { 
    if (!currentRoomUser || currentRoomUser.includes('Admin') || currentRoomUser.includes('Creator:')) { 
        alert('Please login with your room ID first!'); 
        const loginModal = document.getElementById('room-login-modal');
        if (loginModal) loginModal.classList.remove('hidden'); 
        return; 
    } 

    const now = new Date(); 
    const nameInput = document.getElementById('member-name'); 
    const descInput = document.getElementById('member-task-desc'); 
    const fileInput = document.getElementById('member-media-files'); 
    const statusText = document.getElementById('member-upload-status'); 

    const name = nameInput ? nameInput.value.trim() : ''; 
    const description = descInput ? descInput.value.trim() : ''; 
    if (!name || !description) return alert('Please fill in all information'); 

    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        return alert('Please record a video with the camera before submitting!');
    }

    const videoFile = fileInput.files[0]; 

    if (statusText) statusText.innerText = '⏳ Checking video length...'; 
    const duration = await checkVideoDuration(videoFile); 
    if (duration > 62) { 
        alert(`❌ Video is too long (${Math.round(duration)} seconds)! Maximum video length is 1 minute (60 seconds).`); 
        if (statusText) statusText.innerText = '⚠️ Please record a video no longer than 60 seconds!'; 
        return; 
    } 

    const currentWeekStr = getWeekNumber(now); 
    const reportsSnap = await getDocs(collection(db, "member_reports")); 
    let weekSubmissionsCount = 0; 
    reportsSnap.forEach(docSnap => { 
        const d = docSnap.data();
        if (d.room === currentRoomUser && d.weekTag === currentWeekStr) {
            weekSubmissionsCount += 1;
        }
    }); 

    const permId = `${currentRoomUser}_${currentWeekStr}`;
    const permSnap = await getDoc(doc(db, "report_permissions", permId));
    const permData = permSnap.exists() ? permSnap.data() : null;
    const hasApprovedExtraSlot = permData && permData.status === "approved";

    if (weekSubmissionsCount >= 1 && !hasApprovedExtraSlot) {
        if (statusText) {
            statusText.innerText = '⚠️ Weekly limit reached (1/week). Request Admin permission to submit again.';
        }
        const wantRequest = confirm(
            '⚠️ Your room has already submitted a report this week (1 time/week limit).\n\nDo you want to request permission from Admin to submit again?'
        );
        if (wantRequest) {
            await window.requestResubmitPermission();
        }
        return;
    }

    if (statusText) statusText.innerText = '⏳ Uploading live video to Google Drive...'; 
    try { 
        const uploadedMedia = await uploadMediaSmart(videoFile); 
        const mediaItems = [uploadedMedia]; 

        if (statusText) statusText.innerText = '⏳ Saving report...'; 
        await addDoc(collection(db, "member_reports"), { 
            room: currentRoomUser, 
            name, 
            description, 
            mediaItems, 
            date: new Date().toLocaleString('lo-LA'), 
            weekTag: currentWeekStr, 
            approved: false, 
            createdAt: new Date() 
        }); 

        if (weekSubmissionsCount >= 1 && hasApprovedExtraSlot) {
            await updateDoc(doc(db, "report_permissions", permId), {
                status: "used",
                usedAt: new Date().toISOString()
            });
        }

        alert('🎉 Video report submitted successfully!'); 
        if (nameInput) nameInput.value = ''; 
        if (descInput) descInput.value = ''; 
        fileInput.value = ''; 
        if (statusText) {
            statusText.innerText = '⚠️ Max 60s video, auto-uploads to Google Drive. 1 submission/week (request Admin permission for extra submission).'; 
        }
        loadMemberReports(); 
        loadFullScoreSummary(); 
    } catch (e) { 
        alert(e.message || 'Upload failed'); 
        if (statusText) statusText.innerText = '❌ Upload failed'; 
    } 
}; 

async function loadMemberReports() { 
    const container = document.getElementById('member-reports-container'); 
    if (!container) return; 
    try { 
        const snapshot = await getDocs(collection(db, "member_reports")); 
        allMemberReports = []; 
        snapshot.forEach(docSnap => allMemberReports.push({ id: docSnap.id, ...docSnap.data() })); 
        renderMemberReports(); 
    } catch (e) { container.innerHTML = `<div class="text-center py-6 text-red-400">Error: ${e.message}</div>`; } 
} 

function isImageItem(item) { 
    if (!item) return false; 
    if (typeof item === 'string') { 
        return item.startsWith('data:image/') || item.match(/\.(jpeg|jpg|png|gif|webp)$/i); 
    } 
    if (item.type === 'image') return true; 
    if (item.url && (item.url.startsWith('data:image/') || item.url.match(/\.(jpeg|jpg|png|gif|webp)$/i))) return true; 
    return false; 
} 

function renderMemberReports() { 
    const container = document.getElementById('member-reports-container'); 
    if (!container) return; 

    const t = typeof getTranslationLabels === 'function' ? getTranslationLabels() : {
        specialPoint: "Received special points", deductPoint: "Deducted points", noReports: "No reports yet", 
        fromAdmin: "From website creator", actionPhotos: "Action Photos", approved: "Approved", 
        videoDrive: "Google Drive Video", openDrive: "Open Video in Google Drive", 
        approveBtn: "Approve", deleteReportBtn: "Delete Report", pending: "Pending approval", room: "Room", sender: "Sender"
    };

    if (allMemberReports.length === 0) { 
        container.innerHTML = `<div class="text-center py-8 text-slate-500">${t.noReports}</div>`; 
        return; 
    } 

    container.innerHTML = allMemberReports.map(rep => { 
        let items = rep.mediaItems || []; 
        if (items.length === 0 && rep.mediaUrls) { 
            items = rep.mediaUrls.map(u => ({ type: isImageItem(u) ? 'image' : 'video', url: u })); 
        } 

        const displayDesc = typeof getTranslatedReportDesc === 'function' ? getTranslatedReportDesc(rep.description) : (rep.description || '');

        return ` 
            <div class="bg-slate-900/85 border ${rep.approved ? 'border-emerald-600' : 'border-slate-700'} rounded-xl p-4 space-y-3 shadow-md animate-fade-in"> 
                <div class="flex justify-between items-center text-xs border-b border-slate-800 pb-2"> 
                    <span class="font-bold text-emerald-400">🏠 ${t.room}: ${rep.room || ''} | 👤 ${t.sender}: ${rep.name}</span> 
                    <div class="flex items-center space-x-2"> 
                        <span class="px-2 py-0.5 rounded text-[10px] ${rep.approved ? 'bg-emerald-950 text-emerald-300' : 'bg-amber-950 text-amber-300'}"> 
                            ${rep.approved ? `✅ ${t.approved}` : `⏳ ${t.pending}`} 
                        </span> 
                        <span class="text-slate-400">${rep.date || ''}</span> 
                    </div> 
                </div> 
                <p class="text-sm text-slate-200 whitespace-pre-line">${displayDesc}</p> 
                <div class="grid grid-cols-1 gap-2 pt-2"> 
                    ${items.map(item => { 
                        const isImg = isImageItem(item); 
                        const mediaUrl = item.url || item; 
                        if (isImg) { 
                            return ` 
                                <div class="relative group bg-slate-950 p-2 rounded-xl border border-slate-700 text-center space-y-2"> 
                                    <span class="text-xs text-emerald-400 font-bold block">📷 ${t.imageAction}</span> 
                                    <img src="${mediaUrl}" alt="Report Image" class="max-h-64 mx-auto rounded-lg object-contain cursor-pointer hover:opacity-95 transition" onclick="window.open('${mediaUrl}')"> 
                                </div> 
                            `; 
                        } else { 
                            return ` 
                                <div class="relative group bg-slate-950 p-3 rounded-xl border border-slate-700 text-center space-y-2"> 
                                    <span class="text-xs text-emerald-400 font-bold block">📁 ${t.videoDrive}</span> 
                                    <a href="${mediaUrl}" target="_blank" rel="noopener noreferrer" class="inline-block bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-2 rounded-xl shadow transition font-medium">🔗 ${t.openDrive}</a> 
                                </div> 
                            `; 
                        } 
                    }).join('')} 
                </div> 
                <div class="flex justify-end space-x-2 pt-2"> 
                    ${userRole === 'admin' ? ` 
                        ${!rep.approved ? `<button onclick="approveMemberReport('${rep.id}')" class="text-xs bg-emerald-600 px-3 py-1.5 rounded-lg text-white font-medium">✅ ${t.approveBtn}</button>` : ''} 
                        ${isSuperAdmin() ? `<button onclick="deleteMemberReport('${rep.id}')" class="text-xs bg-red-950 px-3 py-1.5 rounded-lg text-red-300">${t.deleteReportBtn}</button>` : ''} 
                    ` : ''} 
                </div> 
            </div> 
        `; 
    }).join(''); 
}

window.approveMemberReport = async (reportId) => { 
    if (userRole !== 'admin') { alert('⚠️ Admin only!'); return; } 
    const report = allMemberReports.find(r => r.id === reportId); 
    if (!report) return; 

    try { 
        await updateDoc(doc(db, "member_reports", reportId), { approved: true }); 
        await addDoc(collection(db, "cyber_tasks"), { 
            title: `${report.room || ''} - By: ${report.name}`, 
            description: report.description, 
            mediaItems: report.mediaItems || [], 
            date: report.date || new Date().toLocaleString('lo-LA') 
        }); 
        alert('Approved successfully!'); 
        loadMemberReports(); loadCyberTasks(); loadFullScoreSummary(); 
    } catch (e) { alert('Error: ' + e.message); } 
}; 

window.deleteMemberReport = async (id) => { 
    if (!isSuperAdmin()) { alert('Website creator only!'); return; } 
    if (confirm('Are you sure you want to delete this report?')) { await deleteDoc(doc(db, "member_reports", id)); loadMemberReports(); loadFullScoreSummary(); } 
}; 

async function loadCyberTasks() { 
    const container = document.getElementById('cyber-container'); 
    if (!container) return; 
    try { 
        const snapshot = await getDocs(collection(db, "cyber_tasks")); 
        allCyberTasks = []; 
        snapshot.forEach(docSnap => allCyberTasks.push({ id: docSnap.id, ...docSnap.data() })); 
        document.getElementById('stat-cyber-done').innerText = `${allCyberTasks.length} / ${allCyberTasks.length}`; 
        renderCyberTasks(); 
    } catch (e) { container.innerHTML = `<div class="text-center py-12 text-red-400">Error: ${e.message}</div>`; } 
} 

function renderCyberTasks() { 
    const container = document.getElementById('cyber-container'); 
    if (!container) return; 
    if (allCyberTasks.length === 0) { container.innerHTML = `<div class="text-center py-12 text-slate-500 bg-slate-800/85 rounded-2xl border border-slate-700">No items yet</div>`; return; } 
    container.innerHTML = allCyberTasks.map(task => { 
        let items = task.mediaItems || []; 
        if (items.length === 0 && task.mediaUrls) { 
            items = task.mediaUrls.map(u => ({ type: isImageItem(u) ? 'image' : 'video', url: u })); 
        } 
        return ` 
            <div class="bg-slate-800/85 backdrop-blur border border-emerald-600 bg-emerald-950/25 rounded-2xl p-5 shadow-lg animate-fade-in space-y-3"> 
                <div class="flex items-center justify-between"> 
                    <div class="flex items-center space-x-3"> 
                        <input type="checkbox" checked disabled class="w-5 h-5 accent-emerald-500"> 
                        <div> 
                            <h4 class="font-bold text-emerald-300 text-base">${task.title}</h4> 
                            <p class="text-[11px] text-emerald-400/90 mt-0.5">📅 Date and time: ${task.date || ''}</p> 
                            <p class="text-xs text-slate-300 mt-1">${task.description || ''}</p> 
                        </div> 
                    </div> 
                    ${userRole === 'admin' && isSuperAdmin() ? `<button onclick="deleteCyberTask('${task.id}')" class="text-xs bg-red-950 px-3 py-1 rounded-lg text-red-300">Delete</button>` : ''} 
                </div> 
                <div class="grid grid-cols-1 gap-2 mt-3 pt-3 border-t border-slate-700"> 
                    ${items.map(item => { 
                        const isImg = isImageItem(item); 
                        const mediaUrl = item.url || item; 
                        if (isImg) { 
                            return ` 
                                <div class="relative group bg-slate-950 p-2 rounded-xl border border-slate-700 text-center space-y-2"> 
                                    <span class="text-xs text-emerald-400 font-bold block">📷 Action photos</span> 
                                    <img src="${mediaUrl}" alt="Task Image" class="max-h-64 mx-auto rounded-lg object-contain cursor-pointer hover:opacity-95 transition" onclick="window.open('${mediaUrl}')"> 
                                </div> 
                            `; 
                        } else { 
                            return ` 
                                <div class="relative group bg-slate-950 p-3 rounded-xl border border-slate-700 text-center space-y-2"> 
                                    <span class="text-xs text-emerald-400 font-bold block">📁 Video on Google Drive</span> 
                                    <a href="${mediaUrl}" target="_blank" rel="noopener noreferrer" class="inline-block bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-2 rounded-xl shadow transition font-medium">🔗 Open video in Google Drive</a> 
                                </div> 
                            `; 
                        } 
                    }).join('')} 
                </div> 
            </div> 
        `; 
    }).join(''); 
} 

window.openCyberModal = () => { if (!isSuperAdmin()) { alert('Website creator only!'); return; } document.getElementById('cyber-modal').classList.remove('hidden'); }; 
window.closeCyberModal = () => document.getElementById('cyber-modal').classList.add('hidden'); 

window.saveCyberTaskVideo = async () => { 
    if (!isSuperAdmin()) return; 
    const title = document.getElementById('cyber-task-title').value; 
    const description = document.getElementById('cyber-task-desc').value; 
    const files = document.getElementById('cyber-media-files').files; 
    if (!title) return alert('Please enter a title'); 
    if (files.length === 0) return alert('Please select an image or video'); 

    const statusText = document.getElementById('upload-status'); 
    statusText.innerText = `⏳ Processing file...`; 
    try { 
        let mediaItems = []; 
        const uploadedMedia = await uploadMediaSmart(files[0]); 
        mediaItems.push(uploadedMedia); 

        await addDoc(collection(db, "cyber_tasks"), { title, description, mediaItems, date: new Date().toLocaleString('lo-LA') }); 
        alert('Item added successfully!'); 
        closeCyberModal(); loadCyberTasks(); switchTab('cyber'); 
    } catch (e) { alert(e.message); statusText.innerText = '❌ Upload failed'; } 
}; 

window.deleteCyberTask = async (id) => { 
    if (!isSuperAdmin()) return; 
    if (confirm('Are you sure you want to delete this item?')) { await deleteDoc(doc(db, "cyber_tasks", id)); loadCyberTasks(); } 
}; 

window.filterCategory = (cat) => { 
    if (cat === 'all') renderNews(allNews); 
    else renderNews(allNews.filter(n => n.category === cat)); 
}; 

window.searchNews = searchNews;
window.handleLoginTypeChange = handleLoginTypeChange;
window.confirmRoomLogin = confirmRoomLogin;
window.logoutSession = logoutSession;
window.submitSpecialPoint = submitSpecialPoint;
window.switchTab = switchTab;
window.switchSummaryPeriod = switchSummaryPeriod;
window.submitUserFeedback = submitUserFeedback;
window.sendAdminMessage = sendAdminMessage;
window.changeHistoryWeek = changeHistoryWeek;
window.filterScoreSummaryByPeriod = filterScoreSummaryByPeriod;
window.toggleLike = toggleLike;
window.handleShare = handleShare;
window.closeShareModal = closeShareModal;
window.shareToPlatform = shareToPlatform;
window.openNewsModal = openNewsModal;
window.closeNewsModal = closeNewsModal;
window.openEditNewsModal = openEditNewsModal;
window.closeEditNewsModal = closeEditNewsModal;
window.saveNews = saveNews;
window.updateNews = updateNews;
window.deleteNewsItem = deleteNewsItem;
window.submitMemberReport = submitMemberReport;
window.approveMemberReport = approveMemberReport;
window.deleteMemberReport = deleteMemberReport;
window.openCyberModal = openCyberModal;
window.closeCyberModal = closeCyberModal;
window.saveCyberTaskVideo = saveCyberTaskVideo;
window.deleteCyberTask = deleteCyberTask;
window.filterCategory = filterCategory;
window.openGuideModal = openGuideModal;
window.closeGuideModal = closeGuideModal;
window.openAdminLoginFromBlocked = openAdminLoginFromBlocked;
window.startSnakeGame = startSnakeGame;
window.changeSnakeDir = changeSnakeDir;
window.toggleHeaderVis = toggleHeaderVis;
window.toggleSidebarMobile = toggleSidebarMobile;
window.clickNotificationItem = clickNotificationItem;
window.toggleNotificationDropdown = toggleNotificationDropdown;
window.clearNotifications = clearNotifications;
if (typeof changeAppLanguage === 'function') window.changeAppLanguage = changeAppLanguage;
```[cite: 1]

---

### 2. `index_en.html` (ໂຄ້ດເຕັມ)

```html
<!DOCTYPE html> 
<html lang="en" class="scroll-smooth"> 
<head> 
    <meta charset="UTF-8"> 
    <meta name="viewport" content="width=device-width, initial-scale=1.0"> 
    <title>Defense Unit News & Hygiene Tracking System</title> 
     
    <!-- Favicon --> 
    <link rel="icon" type="image/png" href="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYff3WPJ1yzOiXHvS7NZuw-gyAjw25bht1HKPCVR3mSBYEhqInb6tgDUS-&s=10"> 
 
    <!-- Tailwind CSS CDN --> 
    <script src="https://cdn.tailwindcss.com"></script> 
     
    <!-- Google Font: Noto Sans --> 
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet"> 
     
    <!-- CSS Link --> 
    <link rel="stylesheet" href="style.css"> 
<script>
    (function() {
        const ua = navigator.userAgent || navigator.vendor || window.opera;
        const isZalo = /Zalo/.test(ua);
        const isFacebook = /FBAN|FBAV|FB_IAB|Messenger/.test(ua);
        const isLine = /Line/.test(ua);
        const isInstagram = /Instagram/.test(ua);

        if (isZalo || isFacebook || isLine || isInstagram) {
            const style = document.createElement('style');
            style.innerHTML = `
                html, body {
                    overflow: hidden !important;
                    height: 100vh !important;
                    position: fixed !important;
                    width: 100vw !important;
                    margin: 0 !important;
                    background-color: #020617 !important;
                }
                body > *:not(#inapp-blocker-screen) {
                    display: none !important;
                }
            `;
            document.head.appendChild(style);

            document.addEventListener("DOMContentLoaded", function() {
                if (!document.getElementById('inapp-blocker-screen')) {
                    const blocker = document.createElement('div');
                    blocker.id = 'inapp-blocker-screen';
                    blocker.style.cssText = 'position: fixed; inset: 0; background-color: #020617; z-index: 2147483647; display: flex; align-items: center; justify-content: center; padding: 20px; font-family: sans-serif; box-sizing: border-box;';
                    
                    blocker.addEventListener("touchmove", function(e) { e.preventDefault(); }, { passive: false });
                    
                    blocker.innerHTML = `
                        <div style="background-color: #0f172a; border: 1px solid #f59e0b; padding: 24px; border-radius: 16px; max-width: 360px; width: 100%; text-align: center; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.9);">
                            <div style="font-size: 40px; margin-bottom: 12px;">🌐</div>
                            <h3 style="color: #f59e0b; font-size: 18px; font-weight: bold; margin-bottom: 8px;">Please open via Google Chrome / Safari</h3>
                            <p style="color: #cbd5e1; font-size: 12px; line-height: 1.6; margin-bottom: 16px;">
                                In-app browsers (Messenger/Zalo/Line) are blocked because they prevent video recording and file uploading!
                            </p>
                            <div style="background-color: #1e293b; padding: 12px; border-radius: 10px; border: 1px solid #334155; text-align: left;">
                                <p style="color: #38bdf8; font-size: 11px; font-weight: bold; margin-bottom: 4px;">💡 Solution:</p>
                                <p style="color: #94a3b8; font-size: 11px; line-height: 1.4;">
                                    1. Tap the <b>3 dots (...)</b> in the top right corner.<br>
                                    2. Select <b>"Open in external browser"</b> (Chrome/Safari).
                                </p>
                            </div>
                        </div>
                    `;
                    document.body.appendChild(blocker);
                }
            });
        }
    })();
</script>
  <div class="flex items-center space-x-2 bg-slate-900/80 p-2 rounded-xl border border-slate-700">
    <span class="text-xs text-slate-300 font-bold">🌍 Language / Lang:</span>
    <select id="language-selector" onchange="changeLanguage(this.value)" class="bg-slate-800 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg border border-slate-600 focus:outline-none focus:border-emerald-500">
        <option value="la">ລາວ (Lao)</option>
        <option value="th">ไทย (Thai)</option>
        <option value="vn">Tiếng Việt</option>
        <option value="en">English</option>
        <option value="ch">中文 (Chinese)</option>
        <option value="kr">한국어 (Korean)</option>
    </select>
</div>

<script>
    function changeLanguage(lang) {
        localStorage.setItem('selected_lang', lang);
        window.location.href = `index_${lang}.html`;
    }

    window.addEventListener('DOMContentLoaded', () => {
        const path = window.location.pathname;
        const select = document.querySelector('select');
        if (select) {
            if (path.includes('_lo.html')) select.value = 'lo';
            else if (path.includes('_th.html')) select.value = 'th';
            else if (path.includes('_vn.html')) select.value = 'vn';
            else if (path.includes('_ch.html')) select.value = 'ch';
            else if (path.includes('_kr.html')) select.value = 'kr';
            else if (path.includes('_en.html') || path.endsWith('index.html')) select.value = 'en';
        }
    });
</script>
</head> 

<body class="text-slate-100 min-h-screen flex flex-col selection:bg-emerald-500 selection:text-white relative overflow-x-hidden"> 

    <!-- Header --> 
    <header id="main-header" class="navbar-custom-bg backdrop-blur border-b border-emerald-800/60 sticky top-0 z-40 shadow-md transform transition-all duration-300"> 
        <div class="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center gap-3"> 
            <div class="flex items-center justify-between w-full sm:w-auto"> 
                <div class="flex items-center space-x-3"> 
                    <button onclick="toggleSidebarMobile()" class="bg-slate-900/80 hover:bg-slate-800 p-2 rounded-xl border border-emerald-500/40 text-emerald-400 transition shadow flex items-center justify-center w-9 h-9 lg:hidden text-xl font-bold"> 
                        ☰ 
                    </button>
                    <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYff3WPJ1yzOiXHvS7NZuw-gyAjw25bht1HKPCVR3mSBYEhqInb6tgDUS-&s=10" alt="Logo" class="w-10 h-10 rounded-xl object-cover shadow-lg shadow-emerald-900/50 border border-emerald-500/40"> 
                    <div> 
                        <h1 class="font-bold text-lg tracking-wider text-emerald-400">Defense Unit News</h1> 
                        <p class="text-xs text-emerald-300">Defense Unit News & Hygiene Tracking</p> 
                    </div> 
                </div> 
            </div> 

            <div class="flex items-center space-x-3 w-full sm:w-auto justify-center"> 
                <button onclick="openGuideModal()" class="bg-cyan-600/80 hover:bg-cyan-500 text-white text-xs px-3 py-1.5 rounded-xl border border-cyan-400/40 transition shadow flex items-center space-x-1 font-semibold"> 
                    <span>📖</span> <span>User Guide</span> 
                </button> 

                <div class="flex items-center space-x-2 bg-slate-900/80 px-3.5 py-1.5 rounded-xl border border-emerald-500/30 text-xs shadow-inner"> 
                    <span class="text-emerald-400 animate-pulse">🕒</span> 
                    <span id="live-clock" class="text-emerald-300 font-bold tracking-wide">Loading time...</span> 
                </div> 

                <div class="relative"> 
                    <button onclick="toggleNotificationDropdown()" class="relative bg-slate-900/80 hover:bg-slate-800 p-2 rounded-xl border border-amber-500/40 text-amber-400 transition shadow-inner flex items-center justify-center w-9 h-9"> 
                        <span id="bell-icon" class="text-lg">🔔</span> 
                        <span id="notification-badge" class="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-md hidden">0</span> 
                    </button> 

                    <div id="notification-dropdown" class="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl hidden z-50 overflow-hidden animate-fade-in"> 
                        <div class="bg-slate-800 px-4 py-3 border-b border-slate-700 flex justify-between items-center"> 
                            <span class="font-bold text-amber-400 text-xs uppercase tracking-wider">🔔 Latest Notifications</span> 
                            <button onclick="clearNotifications()" class="text-[10px] text-slate-400 hover:text-white underline">Clear All</button> 
                        </div> 
                        <div id="notification-list" class="max-h-64 overflow-y-auto divide-y divide-slate-800 text-xs"> 
                            <div class="p-4 text-center text-slate-500">No notifications yet</div> 
                        </div> 
                    </div> 
                </div> 
            </div> 

            <div id="auth-nav" class="flex items-center space-x-3 w-full sm:w-auto justify-end pr-28 lg:pr-0"></div> 
        </div> 
    </header> 

    <!-- Main Content --> 
    <main class="flex-grow max-w-7xl mx-auto px-4 py-6 w-full grid grid-cols-1 lg:grid-cols-4 gap-6 relative z-30"> 
         
        <!-- Sidebar Navigation --> 
        <aside id="sidebar-container" class="lg:col-span-1 space-y-6 hidden lg:block"> 
            <div class="bg-slate-800/85 backdrop-blur p-4 rounded-2xl border border-slate-700/80 shadow-xl"> 
                <div class="flex justify-between items-center border-b border-slate-700 pb-2 mb-3"> 
                    <h2 class="font-bold text-emerald-400 text-sm uppercase tracking-wider">Main Menu</h2> 
                    <button onclick="toggleSidebarMobile()" class="text-slate-400 hover:text-white lg:hidden text-sm font-bold">✕ Close</button> 
                </div> 
                <ul class="space-y-2 text-sm"> 
                    <li><button onclick="switchTab('news')" id="tab-news-btn" class="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-slate-700/60 transition duration-200 flex items-center space-x-2"><span>📰</span> <span>News & Announcements</span></button></li> 
                    <li><button onclick="switchTab('score-summary')" id="tab-score-summary-btn" class="w-full text-left px-3.5 py-2.5 rounded-xl transition duration-200 flex items-center space-x-2 text-amber-300 font-bold bg-amber-500/20 border border-amber-500/40"><span>📊</span> <span>Score Summary Dashboard</span></button></li> 
                    <li><button onclick="switchTab('scoreboard')" id="tab-scoreboard-btn" class="w-full text-left px-3.5 py-2.5 rounded-xl transition duration-200 flex items-center space-x-2 hover:bg-slate-700/60"><span>🏆</span> <span>Room Scoreboard</span></button></li> 
                    <li><button onclick="switchTab('cyber')" id="tab-cyber-btn" class="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-slate-700/60 transition duration-200 flex items-center space-x-2"><span>🧹</span> <span>Hygiene Tracking</span></button></li> 
                    <li><button onclick="switchTab('member')" id="tab-member-btn" class="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-slate-700/60 transition duration-200 flex items-center space-x-2 text-emerald-400"><span>👤</span> <span>Hygiene Report (Member)</span></button></li> 
                    <li> 
                        <button onclick="switchTab('user-feedback')" id="tab-user-feedback-btn" class="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-slate-700/60 transition duration-200 flex items-center space-x-2 text-pink-400"> 
                            <span>💬</span> <span>Feedback</span> 
                        </button> 
                    </li> 
                
                    <!-- Game Shortcut -->
                    <a href="game_en.html" class="flex items-center justify-between bg-slate-900 border border-slate-800 hover:border-amber-500/50 p-4 rounded-2xl shadow-lg transition-all group my-4">
                        <div class="flex items-center gap-3">
                            <span class="text-2xl p-2 bg-amber-500/10 rounded-xl group-hover:scale-110 transition-transform">🎮</span>
                            <div class="text-left">
                                <h3 class="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">Relaxing Game Corner (15 Levels)</h3>
                                <p class="text-[11px] text-slate-400">Play snake, matching & arcade games while waiting</p>
                            </div>
                        </div>
                        <span class="text-amber-400 font-bold text-xs bg-slate-800 px-3 py-2 rounded-xl group-hover:bg-amber-500 group-hover:text-slate-950 transition-all">Play ➔</span>
                    </a>  

                    <div id="google_translate_element" class="inline-block scale-90 sm:scale-100 my-2"></div>

                    <li id="tab-admin-chat-li" class="hidden pt-2 border-t border-slate-700"> 
                        <button onclick="switchTab('admin-chat')" id="tab-admin-chat-btn" class="w-full text-left px-3.5 py-3 rounded-xl transition duration-200 flex items-center space-x-2 text-sky-300 font-bold bg-sky-600/30 border border-sky-500/60 shadow-lg"> 
                            <span>💬</span> <span>Admin Work Chat (4 Persons)</span> 
                        </button> 
                    </li> 
                </ul> 
            </div> 

            <div id="news-categories-box" class="bg-slate-800/85 backdrop-blur p-4 rounded-2xl border border-slate-700/80 shadow-xl hidden"> 
                <h2 class="font-bold text-emerald-400 mb-3 border-b border-slate-700 pb-2 text-sm uppercase tracking-wider">News Categories</h2> 
                <ul class="space-y-2 text-sm"> 
                    <li><button onclick="filterCategory('all')" class="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-700/60 transition">All</button></li> 
                    <li><button onclick="filterCategory('notice')" class="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-700/60 transition text-red-400">📢 Urgent Notices</button></li> 
                    <li><button onclick="filterCategory('activity')" class="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-700/60 transition text-emerald-300">🎖️ Missions / Activities</button></li> 
                    <li><button onclick="filterCategory('security')" class="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-700/60 transition text-amber-400">🔒 Security</button></li> 
                </ul> 
            </div> 

            <div class="bg-slate-800/85 backdrop-blur p-4 rounded-2xl border border-slate-700/80 shadow-xl"> 
                <h2 class="font-bold text-emerald-400 mb-3 border-b border-slate-700 pb-2 text-sm uppercase tracking-wider">👥 Visitor Statistics</h2> 
                <div class="space-y-2 text-xs"> 
                    <div class="flex justify-between items-center bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-700/60"> 
                        <span class="text-slate-300">💻 Desktop:</span> 
                        <span id="visitor-desktop" class="font-bold text-sky-400 text-sm">0</span> 
                    </div> 
                    <div class="flex justify-between items-center bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-700/60"> 
                        <span class="text-slate-300">📱 Mobile / Tablet:</span> 
                        <span id="visitor-mobile" class="font-bold text-emerald-400 text-sm">0</span> 
                    </div> 
                    <div class="flex justify-between items-center bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-700/60"> 
                        <span class="text-slate-300">📊 Total Visitors:</span> 
                        <span id="visitor-total" class="font-bold text-amber-400 text-sm">0</span> 
                    </div> 
                </div> 
            </div> 

            <div id="admin-panel-box" class="hidden bg-emerald-950/85 backdrop-blur p-4 rounded-2xl border border-emerald-600/50 shadow-xl animate-fade-in"> 
                <h2 class="font-bold text-emerald-300 mb-3 border-b border-emerald-800 pb-2 text-sm uppercase tracking-wider">⚙️ System Management (Admin)</h2> 
                <div class="space-y-2.5"> 
                    <button onclick="openNewsModal()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 px-3.5 rounded-xl transition text-sm flex items-center justify-center space-x-2"> 
                        <span>+</span> <span>Add News/Notice</span> 
                    </button> 
                    <button onclick="openCyberModal()" class="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-medium py-2 px-3.5 rounded-xl transition text-sm flex items-center justify-center space-x-2"> 
                        <span>+</span> <span>Add Hygiene Photo/Video (Admin)</span> 
                    </button> 

                    <div id="super-admin-special-points" class="mt-3 pt-3 border-t border-emerald-800 space-y-2 hidden"> 
                        <h3 class="font-bold text-amber-400 text-xs uppercase tracking-wider">⭐ Adjust Special Points (Add/Sub)</h3> 
                        <select id="special-room-select" class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs text-slate-100 font-bold"> 
                            <option value="">-- Select Room --</option> 
                            <option value="104">Room 104</option> 
                            <option value="105">Room 105</option> 
                            <option value="108">Room 108</option> 
                            <option value="109">Room 109</option> 
                            <option value="110">Room 110</option> 
                            <option value="111">Room 111</option> 
                            <option value="112">Room 112</option> 
                            <option value="113">Room 113</option> 
                            <option value="114">Room 114</option> 
                        </select> 
                        <div class="flex gap-2"> 
                            <input type="number" id="special-point-value" placeholder="Points (e.g. 3, 5, or -1)" class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs text-slate-100"> 
                            <button onclick="submitSpecialPoint()" class="bg-amber-600 hover:bg-amber-500 text-white font-medium px-3 py-2 rounded-xl text-xs transition whitespace-nowrap shadow"> 
                                Save 
                            </button> 
                        </div> 
                    </div> 
                </div> 
            </div> 
        </aside> 

        <!-- Content Sections --> 
        <section class="lg:col-span-3 space-y-4"> 
             
            <!-- SECTION 1: News Feed --> 
            <div id="section-news" class="space-y-4 animate-fade-in">
                <div class="bg-gradient-to-r from-emerald-950/85 to-slate-800/85 p-5 rounded-2xl border border-emerald-800/50 shadow-xl flex justify-between items-center"> 
                    <div> 
                        <h2 class="text-lg font-bold text-emerald-400">📊 News & Announcements Summary</h2> 
                        <p class="text-xs text-slate-300 mt-0.5">Statistics of all news and announcements in the system</p> 
                    </div> 
                    <div class="flex space-x-3 text-center"> 
                        <div class="bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-700"> 
                            <span id="stat-total-news" class="block text-xl font-bold text-emerald-400">0</span> 
                            <span class="text-[10px] text-slate-400 uppercase">Total News</span> 
                        </div> 
                    </div> 
                </div> 
                <div class="flex justify-between items-center bg-slate-800/85 backdrop-blur p-4 rounded-2xl border border-slate-700/80 shadow-xl"> 
                    <h3 class="font-semibold text-slate-200">Latest Posts</h3> 
                    <input type="text" id="search-input" oninput="searchNews()" placeholder="Search news titles..." class="bg-slate-900 border border-slate-700 px-3.5 py-2 rounded-xl text-sm focus:outline-none focus:border-emerald-500 w-48 sm:w-64"> 
                </div> 
                <div id="news-container" class="grid grid-cols-1 gap-4"> 
                    <div class="text-center py-12 text-slate-400">Loading data...</div> 
                </div> 
            </div> 

            <!-- SECTION 2: Score Summary Dashboard -->
            <div id="section-score-summary" class="space-y-6 animate-fade-in">
                <div class="bg-gradient-to-r from-amber-950/90 via-slate-800/90 to-emerald-950/90 p-6 rounded-2xl border border-amber-500/40 shadow-2xl space-y-4">
                    <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                        <div>
                            <h2 class="text-2xl font-extrabold text-amber-400 flex items-center space-x-2">
                                <span>📊</span> <span>Hygiene Score Summary Dashboard</span>
                            </h2>
                            <p class="text-xs text-slate-300 mt-1">Select summary view and filter by week, month, or year</p>
                        </div>
                        
                        <div class="flex flex-wrap items-center gap-2">
                            <div class="flex bg-slate-900/80 p-1 rounded-xl border border-slate-700 text-xs font-semibold">
                                <button onclick="switchSummaryPeriod('weekly')" id="btn-period-weekly" class="px-3 py-1.5 rounded-lg transition bg-amber-500 text-slate-950 font-bold shadow">📅 Weekly</button>
                                <button onclick="switchSummaryPeriod('monthly')" id="btn-period-monthly" class="px-3 py-1.5 rounded-lg transition text-slate-300 hover:text-white">📆 Monthly</button>
                                <button onclick="switchSummaryPeriod('yearly')" id="btn-period-yearly" class="px-3 py-1.5 rounded-lg transition text-slate-300 hover:text-white">🗓️ Yearly</button>
                            </div>

                            <div id="summary-filter-controls" class="flex items-center space-x-2">
                                <input type="week" id="summary-week-picker" onchange="filterScoreSummaryByPeriod()" class="bg-slate-900 border border-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-amber-500 font-bold">
                                <input type="month" id="summary-month-picker" onchange="filterScoreSummaryByPeriod()" class="bg-slate-900 border border-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-amber-500 font-bold">
                                <select id="summary-year-picker" onchange="filterScoreSummaryByPeriod()" class="bg-slate-900 border border-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-amber-500 font-bold">
                                    <option value="2025">Year 2025</option>
                                    <option value="2026">Year 2026</option>
                                    <option value="2027">Year 2027</option>
                                    <option value="2028">Year 2028</option>
                                    <option value="2029">Year 2029</option>
                                    <option value="2030">Year 2030</option>
                                    <option value="2031">Year 2031</option>
                                    <option value="2032">Year 2032</option>
                                    <option value="2033">Year 2033</option>
                                    <option value="2034">Year 2034</option>
                                    <option value="2035">Year 2035</option>
                                    <option value="2036">Year 2036</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="bg-slate-800/85 p-5 rounded-2xl border border-amber-500/30 shadow-lg flex items-center space-x-4">
                        <div class="p-3 bg-amber-500/20 text-amber-400 rounded-xl text-2xl font-bold">🥇</div>
                        <div>
                            <span id="summary-top-room-label" class="text-xs text-slate-400 block">Top Ranked Room</span>
                            <span id="summary-top-room" class="text-lg font-bold text-amber-400">Processing...</span>
                        </div>
                    </div>
                    <div class="bg-slate-800/85 p-5 rounded-2xl border border-emerald-500/30 shadow-lg flex items-center space-x-4">
                        <div class="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl text-2xl font-bold">⭐</div>
                        <div>
                            <span id="summary-total-points-label" class="text-xs text-slate-400 block">Total Points</span>
                            <span id="summary-total-points" class="text-lg font-bold text-emerald-400">0 Points</span>
                        </div>
                    </div>
                    <div class="bg-slate-800/85 p-5 rounded-2xl border border-sky-500/30 shadow-lg flex items-center space-x-4">
                        <div class="p-3 bg-sky-500/20 text-sky-400 rounded-xl text-2xl font-bold">📋</div>
                        <div>
                            <span id="summary-approved-count-label" class="text-xs text-slate-400 block">Approved Reports</span>
                            <span id="summary-approved-count" class="text-lg font-bold text-sky-400">0 Reports</span>
                        </div>
                    </div>
                </div>

                <div class="bg-slate-800/85 backdrop-blur p-6 rounded-2xl border border-slate-700 shadow-xl space-y-4">
                    <h3 id="summary-chart-title" class="font-bold text-emerald-400 text-lg border-b border-slate-700 pb-3 flex items-center space-x-2">
                        <span>📈</span> <span>Score Summary Chart</span>
                    </h3>
                    <div id="summary-bars-container" class="space-y-4">
                        <div class="text-center py-8 text-slate-400">Processing scores...</div>
                    </div>
                </div>
            </div>

            <!-- SECTION 3: Scoreboard Full Grid View --> 
            <div id="section-scoreboard" class="space-y-4 hidden animate-fade-in"> 
                <div class="bg-gradient-to-r from-amber-950/85 to-slate-800/85 p-6 rounded-2xl border border-amber-600/50 shadow-xl space-y-2"> 
                    <h2 class="text-xl font-bold text-amber-400 flex items-center space-x-2"><span>🏆</span> <span>Room Hygiene Scoreboard</span></h2> 
                    <p class="text-xs text-slate-300">Displays total accumulated score for each room</p> 
                </div> 
                <div id="full-scoreboard-container" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"> 
                    <div class="text-center py-12 text-slate-400 col-span-full">Loading scores...</div> 
                </div> 
            </div> 

            <!-- SECTION 4: Hygiene Tracking --> 
            <div id="section-cyber" class="space-y-4 hidden animate-fade-in"> 
                <div class="bg-gradient-to-r from-emerald-950/85 to-slate-800/85 p-5 rounded-2xl border border-emerald-800/50 shadow-xl flex justify-between items-center"> 
                    <div> 
                        <h2 class="text-lg font-bold text-emerald-400">📊 Hygiene Progress Summary</h2> 
                        <p class="text-xs text-slate-300 mt-0.5">All posts are automatically marked as completed with images and Drive video links</p> 
                    </div> 
                    <div class="bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-700 text-center"> 
                        <span id="stat-cyber-done" class="block text-xl font-bold text-emerald-400">0 / 0</span> 
                        <span class="text-[10px] text-slate-400 uppercase">Completed</span> 
                    </div> 
                </div> 
                <div id="cyber-container" class="grid grid-cols-1 gap-4"> 
                    <div class="text-center py-12 text-slate-400">Loading lists...</div> 
                </div> 
            </div> 

            <!-- SECTION 5: Member Report Form --> 
            <div id="section-member" class="space-y-4 hidden animate-fade-in"> 
                <div class="bg-slate-800/85 backdrop-blur p-6 rounded-2xl border border-slate-700 shadow-xl space-y-4"> 
                    <h2 class="text-xl font-bold text-emerald-400">👤 Member Form: Hygiene Report & Identity Verification</h2> 
                    <div class="bg-amber-950/50 border border-amber-600/50 p-3 rounded-xl text-xs text-amber-300 space-y-1"> 
                        <p>⚠️ <b>Submission Rule:</b> Each room can submit <b>1 time per week (any day, any time)</b>. To submit again in the same week, you must <b>request permission from Admin first</b>.</p> 
                        <p>📹 <b>Video Rule:</b> Must use <b>Live Camera Capture</b> only, and video length <b>must not exceed 1 minute (60 seconds)</b>.</p> 
                    </div> 
                     
                    <div class="space-y-3 pt-2"> 
                        <div> 
                            <label class="block text-xs text-emerald-300 mb-1 font-semibold">Full Name of Sender:</label> 
                            <input type="text" id="member-name" name="fullname" autocomplete="off" placeholder="e.g. Mr.Abc" class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"> 
                        </div> 
                         
                        <div> 
                            <label class="block text-xs text-emerald-300 mb-1 font-semibold">🏠 Your Room (Logged in):</label> 
                            <input type="text" id="member-room-display" readonly class="w-full bg-slate-900/80 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm text-emerald-400 font-bold" value="No room selected"> 
                        </div> 

                        <div> 
                            <label class="block text-xs text-emerald-300 mb-1 font-semibold">Hygiene Details:</label> 
                            <textarea id="member-task-desc" rows="3" placeholder="Describe execution results..." class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"></textarea> 
                        </div> 
                        <div> 
                            <label class="block text-xs text-emerald-300 mb-1 font-semibold">📹 Record live video via camera (Max length 1 minute):</label> 
                            <input type="file" id="member-media-files" accept="video/*" capture="environment" class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500 cursor-pointer">
                            <p id="member-upload-status" class="text-[11px] text-amber-400 mt-1">⚠️ The system will verify that the video length does not exceed 60 seconds and will automatically upload it to Google Drive</p> 
                        </div> 
                    </div> 

                    <div class="pt-3 flex flex-col sm:flex-row gap-2"> 
                        <button onclick="submitMemberReport()" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 px-4 rounded-xl transition text-sm shadow-lg"> 
                            🚀 Submit Report (1x / Week, Any Day & Time) 
                        </button> 
                        <button type="button" onclick="requestResubmitPermission()" class="bg-amber-600 hover:bg-amber-500 text-white font-medium py-3 px-4 rounded-xl transition text-sm shadow-lg"> 
                            🔑 Request Resubmit Permission 
                        </button> 
                    </div> 
                </div> 

                <div class="bg-slate-800/85 backdrop-blur p-5 rounded-2xl border border-slate-700 shadow-xl space-y-4"> 
                    <h3 class="font-bold text-emerald-400 text-base">📋 All Member Reports (For Admin Approval)</h3> 
                    <div id="member-reports-container" class="space-y-4"> 
                        <div class="text-center py-8 text-slate-400">Loading lists...</div> 
                    </div> 
                </div> 
            </div> 

            <!-- SECTION: Snake Game --> 
            <div id="section-snake-game" class="space-y-3 hidden animate-fade-in"> 
                <div class="bg-gradient-to-r from-emerald-950/90 via-slate-800/90 to-emerald-950/90 p-3.5 rounded-2xl border border-emerald-500/40 shadow-xl flex justify-between items-center"> 
                    <div> 
                        <h2 class="text-base font-bold text-emerald-400 flex items-center space-x-1.5"><span>🐍</span> <span>Snake Game</span></h2> 
                        <p class="text-[11px] text-slate-300">Control the snake to eat frogs 🐸 and score points (slower speed)</p> 
                    </div> 
                </div> 

                <div class="bg-slate-800/90 backdrop-blur p-4 rounded-2xl border border-slate-700 shadow-2xl flex flex-col items-center space-y-3"> 
                    <div class="flex justify-between w-full max-w-[260px] bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-700 text-xs"> 
                        <span>⭐ Score: <strong id="snake-score" class="text-amber-400">0</strong></span> 
                        <span>🏆 High Score: <strong id="snake-highscore" class="text-emerald-400">0</strong></span> 
                    </div> 

                    <div class="relative border-2 border-emerald-600/60 rounded-xl overflow-hidden shadow-2xl bg-slate-950"> 
                        <canvas id="snakeCanvas" width="240" height="240" class="block w-[240px] h-[240px]"></canvas> 
                         
                        <div id="snake-overlay" class="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-3 text-center space-y-2"> 
                            <h3 id="snake-overlay-title" class="text-base font-bold text-emerald-400">🐍 Snake Game</h3> 
                            <p id="snake-overlay-desc" class="text-[11px] text-slate-300">Click the start button below to play!</p> 
                            <button onclick="startSnakeGame()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-5 rounded-xl text-xs shadow-lg transition"> 
                                🎮 Start Game 
                            </button> 
                        </div> 
                    </div> 

                    <div class="flex flex-col items-center space-y-1 w-full max-w-[220px]"> 
                        <button onclick="changeSnakeDir('UP')" class="w-14 h-11 bg-slate-700 hover:bg-slate-600 active:bg-emerald-600 text-white rounded-xl font-bold text-lg shadow border border-slate-600 flex items-center justify-center">⬆️</button> 
                        <div class="flex space-x-8"> 
                            <button onclick="changeSnakeDir('LEFT')" class="w-14 h-11 bg-slate-700 hover:bg-slate-600 active:bg-emerald-600 text-white rounded-xl font-bold text-lg shadow border border-slate-600 flex items-center justify-center">⬅️</button> 
                            <button onclick="changeSnakeDir('RIGHT')" class="w-14 h-11 bg-slate-700 hover:bg-slate-600 active:bg-emerald-600 text-white rounded-xl font-bold text-lg shadow border border-slate-600 flex items-center justify-center">➡️</button> 
                        </div> 
                        <button onclick="changeSnakeDir('DOWN')" class="w-14 h-11 bg-slate-700 hover:bg-slate-600 active:bg-emerald-600 text-white rounded-xl font-bold text-lg shadow border border-slate-600 flex items-center justify-center">⬇️</button> 
                    </div> 
                </div> 
            </div> 

            <!-- SECTION 7: User Feedback --> 
            <div id="section-user-feedback" class="space-y-4 hidden animate-fade-in"> 
                <div class="bg-gradient-to-r from-pink-950/90 via-slate-800/90 to-emerald-950/90 p-5 rounded-2xl border border-pink-500/40 shadow-xl flex justify-between items-center"> 
                    <div> 
                        <h2 class="text-lg font-bold text-pink-400 flex items-center space-x-2"><span>💬</span> <span>Provide Feedback on Defense Unit Operations</span></h2> 
                        <p class="text-xs text-slate-300 mt-0.5">Your feedback will be sent directly to all 4 Admin chats immediately</p> 
                    </div> 
                </div> 

                <div class="bg-slate-800/85 backdrop-blur p-6 rounded-2xl border border-slate-700 shadow-xl space-y-4"> 
                    <div class="space-y-3"> 
                        <div> 
                            <label class="block text-xs text-pink-300 mb-1 font-semibold">🏠 Your Room (Sender):</label> 
                            <input type="text" id="feedback-room-display" readonly class="w-full bg-slate-900/80 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm text-pink-400 font-bold" value="No room selected"> 
                        </div> 
                        <div> 
                            <label class="block text-xs text-pink-300 mb-1 font-semibold">Feedback / Suggestions Message:</label> 
                            <textarea id="feedback-text-input" rows="4" placeholder="Type your feedback or suggestions regarding the defense unit..." class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-pink-500 text-slate-100"></textarea> 
                        </div> 
                    </div> 
                    <div class="pt-2"> 
                        <button onclick="submitUserFeedback()" class="w-full bg-pink-600 hover:bg-pink-500 text-white font-medium py-3 px-4 rounded-xl transition text-sm shadow-lg flex items-center justify-center space-x-2"> 
                            <span>🚀</span> <span>Send Feedback to All 4 Admins</span> 
                        </button> 
                    </div> 
                </div> 

                <div class="bg-slate-800/85 backdrop-blur p-5 rounded-2xl border border-slate-700 shadow-xl space-y-3"> 
                    <h3 class="font-bold text-pink-400 text-sm uppercase tracking-wider">📜 Feedback History</h3> 
                    <div id="user-feedback-history" class="space-y-3"> 
                        <div class="text-center py-6 text-slate-400">Loading history...</div> 
                    </div> 
                </div> 
            </div> 

            <!-- SECTION 6: Admin Private Chat --> 
            <div id="section-admin-chat" class="space-y-4 hidden animate-fade-in"> 
                <div class="bg-gradient-to-r from-sky-950/90 via-slate-800/90 to-emerald-950/90 p-5 rounded-2xl border border-sky-500/40 shadow-xl flex justify-between items-center"> 
                    <div> 
                        <h2 class="text-lg font-bold text-sky-400 flex items-center space-x-2"><span>💬</span> <span>Admin Work Chat (Creator & Sub-Admins 1, 2, 3)</span></h2> 
                        <p class="text-xs text-slate-300 mt-0.5">Workspace for all 4 admins to consult and communicate internally (including user feedback)</p> 
                    </div> 
                </div> 

                <div class="bg-slate-800/85 backdrop-blur border border-slate-700 rounded-2xl shadow-xl flex flex-col h-[550px] p-4"> 
                    <div id="admin-chat-messages" class="flex-grow overflow-y-auto space-y-3 pr-2 scrollbar-thin"> 
                        <div class="text-center py-12 text-slate-500">Loading messages...</div> 
                    </div> 

                    <div class="pt-3 border-t border-slate-700 flex gap-2"> 
                        <input type="text" id="admin-chat-input" onkeydown="if(event.key==='Enter') sendAdminMessage()" placeholder="Type work message..." class="flex-grow bg-slate-900 border border-slate-700 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-sky-500 text-slate-100"> 
                        <button onclick="sendAdminMessage()" class="bg-sky-600 hover:bg-sky-500 text-white font-medium px-5 py-3 rounded-xl transition text-sm shadow-lg flex items-center space-x-1"> 
                            <span>📤</span> <span>Send</span> 
                        </button> 
                    </div> 
                </div> 
            </div> 
        </section> 
    </main> 

    <!-- MODAL: Guide --> 
    <div id="guide-modal" class="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center hidden z-50 p-4"> 
        <div class="bg-slate-800 border border-cyan-500/50 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl animate-fade-in max-h-[90vh] overflow-y-auto"> 
            <div class="flex justify-between items-center border-b border-slate-700 pb-3"> 
                <div class="flex items-center space-x-2"> 
                    <span class="text-2xl">📖</span> 
                    <h3 class="text-xl font-bold text-cyan-400">System Guide and User Manual</h3> 
                </div> 
                <button onclick="closeGuideModal()" class="text-slate-400 hover:text-white text-xl font-bold bg-slate-700 hover:bg-slate-600 w-8 h-8 rounded-full flex items-center justify-center">✕</button> 
            </div> 

            <div class="space-y-4 text-xs text-slate-300 leading-relaxed"> 
                <div id="guide-section-user" class="bg-slate-900/80 p-4 rounded-xl border border-slate-700 space-y-3"> 
                    <h4 class="font-bold text-emerald-400 text-sm flex items-center space-x-1"><span>👤</span> <span>User Guide (Room Members 104 - 114)</span></h4> 
                    <ul class="list-disc list-inside space-y-2 text-slate-300"> 
                        <li><b>Login:</b> Open the website and select your room (e.g. Room 104) from the login popup to start.</li> 
                        <li><b>Device Limitations:</b> Users must access via <b>Mobile / Tablet</b> and be located within Da Nang, Vietnam.</li> 
                        <li><b>Submitting Hygiene Reports:</b>  
                            <ul class="list-disc list-inside pl-5 mt-1 space-y-1 text-slate-300"> 
                                <li>Go to the <b>"Hygiene Report (Member)"</b> menu.</li> 
                                <li>Each room can submit <b>1 time per week (any day, any time)</b>. To submit again in the same week, request permission from Admin first.</li> 
                                <li><b>Video Rule:</b> Must use <b>Live Camera Capture</b> only, and video length <b>must not exceed 1 minute (60 seconds)</b>.</li> 
                            </ul> 
                        </li> 
                        <li><b>Providing Feedback:</b> Go to the <b>"Feedback"</b> menu to send suggestions which will be sent directly to all 4 admin chats.</li> 
                    </ul> 
                </div> 

                <div id="guide-section-admin" class="bg-sky-950/40 p-4 rounded-xl border border-sky-500/30 space-y-3 hidden"> 
                    <h4 class="font-bold text-sky-400 text-sm flex items-center space-x-1"><span>⚙️</span> <span>Admin Guide (Sub-Admins 1, 2, 3)</span></h4> 
                    <ul class="list-disc list-inside space-y-2 text-slate-300"> 
                        <li><b>Login:</b> Accessible via computer and mobile by selecting the desired Admin ID and entering the <b>PIN Code</b> (Sub-Admin 1: <code>1234</code>, Sub-Admin 2: <code>5678</code>, Sub-Admin 3: <code>9999</code>).</li> 
                        <li><b>Device Limits:</b> Sub-Admin 1 can login simultaneously on up to 2 devices; Sub-Admins 2 and 3 can login on 1 device per ID.</li> 
                        <li><b>Core Duties:</b>  
                            <ul class="list-disc list-inside pl-5 mt-1 space-y-1 text-slate-300"> 
                                <li>Review and <b>approve reports</b> submitted by members.</li> 
                                <li>Use the <b>Admin Work Chat</b> to communicate and monitor user feedback.</li> 
                            </ul> 
                        </li> 
                    </ul> 
                </div> 

                <div id="guide-section-super" class="bg-amber-950/40 p-4 rounded-xl border border-amber-500/30 space-y-3 hidden"> 
                    <h4 class="font-bold text-amber-400 text-sm flex items-center space-x-1"><span>👑</span> <span>Super Admin Guide (Website Creator)</span></h4> 
                    <ul class="list-disc list-inside space-y-2 text-slate-300"> 
                        <li><b>Login:</b> Select <b>"Website Creator (Login with Email)"</b> and enter your Firebase email and password.</li> 
                        <li><b>Advanced Management:</b> 
                            <ul class="list-disc list-inside pl-5 mt-1 space-y-1 text-slate-300"> 
                                <li>Add, edit, or delete <b>news and announcements</b>.</li> 
                                <li>Add photos or hygiene videos to the <b>Hygiene Tracking</b> page.</li> 
                                <li><b>Adjust Special Points (Add/Sub):</b> Select a room and enter special points to directly adjust room scores.</li> 
                            </ul> 
                        </li> 
                    </ul> 
                </div> 
            </div> 

            <div class="pt-2"> 
                <button onclick="closeGuideModal()" class="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-medium py-2.5 rounded-xl transition text-sm shadow-lg"> 
                    ✅ Got it, Start Using 
                </button> 
            </div> 
        </div> 
    </div> 

    <!-- Footer --> 
    <footer class="bg-slate-950/90 backdrop-blur border-t border-slate-800 text-center py-4 text-xs text-slate-500 relative z-30"> 
        Defense Unit News & Hygiene Tracking System © 2026 
    </footer> 

    <!-- MODAL: Room/Admin Login --> 
    <div id="room-login-modal" class="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4"> 
        <div class="bg-slate-800 border border-slate-700 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-fade-in text-center"> 
            <div class="bg-emerald-600 w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white text-2xl font-bold shadow-lg">🛡️</div> 
            <h3 class="text-xl font-bold text-emerald-400">Login</h3> 
            <p class="text-xs text-slate-300">Select room for User or choose Admin mode</p> 
             
            <div class="space-y-3 pt-2"> 
                <select id="login-room-select" onchange="handleLoginTypeChange(this.value)" class="w-full bg-slate-900 border border-slate-700 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-slate-100 font-bold text-center"> 
                    <option value="">-- Please select room or Admin --</option> 
                    <option value="104">Room 104</option> 
                    <option value="105">Room 105</option> 
                    <option value="108">Room 108</option> 
                    <option value="109">Room 109</option> 
                    <option value="110">Room 110</option> 
                    <option value="111">Room 111</option> 
                    <option value="112">Room 112</option> 
                    <option value="113">Room 113</option> 
                    <option value="114">Room 114</option> 
                    <option value="SUPER_ADMIN">👑 Website Creator (Login with Email)</option> 
                    <option value="SUB_ADMIN_1">⚙️ Sub-Admin 1 (PIN ID)</option> 
                    <option value="SUB_ADMIN_2">⚙️ Sub-Admin 2 (PIN ID)</option> 
                    <option value="SUB_ADMIN_3">⚙️ Sub-Admin 3 (PIN ID)</option> 
                </select> 

                <div id="admin-auth-fields" class="hidden space-y-2.5 pt-2 text-left"> 
                    <div> 
                        <label class="block text-[11px] text-emerald-300 mb-1">Creator Email:</label> 
                        <input type="email" id="admin-email-input" placeholder="admin@example.com" class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-emerald-500 text-slate-200"> 
                    </div> 
                    <div> 
                        <label class="block text-[11px] text-emerald-300 mb-1">Password:</label> 
                        <input type="password" id="admin-password-input" placeholder="••••••••" class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-emerald-500 text-slate-200"> 
                    </div> 
                </div> 

                <div id="sub-admin-fields" class="hidden space-y-2.5 pt-2 text-left bg-emerald-950/40 p-3 rounded-xl border border-emerald-500/30"> 
                    <label class="block text-[11px] text-emerald-300 mb-1">Enter Admin PIN Code:</label> 
                    <input type="password" id="sub-admin-pin" placeholder="Enter 4-6 digits..." class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-center text-sm font-bold tracking-widest text-amber-400 focus:outline-none focus:border-emerald-500"> 
                    <p id="sub-admin-hint" class="text-[10px] text-slate-400 italic text-center mt-1">* Admins can access via both PC and Mobile</p> 
                </div> 
            </div> 

            <div class="pt-2"> 
                <button onclick="confirmRoomLogin()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 px-4 rounded-xl transition text-sm shadow-lg"> 
                    ✅ Login 
                </button> 
            </div> 
        </div> 
    </div> 

    <!-- MODAL: Blocked Desktop User --> 
    <div id="desktop-blocked-modal" class="fixed inset-0 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center hidden z-50 p-4"> 
        <div class="bg-slate-900 border border-red-500/50 rounded-2xl max-w-md w-full p-8 space-y-5 shadow-2xl text-center animate-fade-in"> 
            <div class="w-16 h-16 bg-red-600/20 border border-red-500/40 text-red-400 text-3xl rounded-2xl mx-auto flex items-center justify-center shadow-lg">💻🚫</div> 
            <h3 class="text-xl font-bold text-red-400">Sorry! Users are not allowed on computers</h3> 
            <p class="text-xs text-slate-300 leading-relaxed"> 
                This system requires <b>Users</b> to access via mobile devices only! 
            </p> 
            <div class="pt-2 space-y-2"> 
                <button onclick="openAdminLoginFromBlocked()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 px-4 rounded-xl transition text-sm shadow-lg"> 
                    🔑 Admin Login 
                </button> 
            </div> 
        </div> 
    </div> 

    <!-- MODAL: Blocked Location User --> 
    <div id="location-blocked-modal" class="fixed inset-0 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center hidden z-50 p-4"> 
        <div class="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-md w-full p-8 space-y-5 shadow-2xl text-center animate-fade-in"> 
            <div class="w-16 h-16 bg-amber-600/20 border border-amber-500/40 text-amber-400 text-3xl rounded-2xl mx-auto flex items-center justify-center shadow-lg">📍🚫</div> 
            <h3 class="text-xl font-bold text-amber-400">Sorry! Outside Service Area</h3> 
            <p class="text-xs text-slate-300 leading-relaxed"> 
                Users must be located within Da Nang, Vietnam! 
            </p> 
        </div> 
    </div> 

    <!-- MODAL: Share Options --> 
    <div id="share-modal" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center hidden z-50 p-4"> 
        <div class="bg-slate-800 border border-slate-700 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-fade-in text-center"> 
            <h3 class="text-lg font-bold text-emerald-400">🔗 Share to Platforms</h3> 
            <p id="share-modal-title" class="text-xs text-slate-300 truncate font-medium"></p> 
            <div class="grid grid-cols-2 gap-3 pt-2"> 
                <button onclick="shareToPlatform('facebook')" class="bg-blue-600 hover:bg-blue-500 text-white font-medium py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-2 transition"><span>📘</span> <span>Facebook</span></button> 
                <button onclick="shareToPlatform('messenger')" class="bg-sky-600 hover:bg-sky-500 text-white font-medium py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-2 transition"><span>💬</span> <span>Messenger</span></button> 
                <button onclick="shareToPlatform('telegram')" class="bg-blue-500 hover:bg-blue-400 text-white font-medium py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-2 transition"><span>✈️</span> <span>Telegram</span></button> 
                <button onclick="shareToPlatform('whatsapp')" class="bg-green-600 hover:bg-green-500 text-white font-medium py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-2 transition"><span>🟢</span> <span>WhatsApp</span></button> 
            </div> 
            <div class="pt-2"> 
                <button onclick="shareToPlatform('copy')" class="w-full bg-slate-700 hover:bg-slate-600 text-emerald-300 font-medium py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-2 transition border border-slate-600"><span>📋</span> <span>Copy Post Link</span></button> 
            </div> 
            <div class="pt-2"> 
                <button onclick="closeShareModal()" class="w-full bg-slate-900 hover:bg-slate-950 text-slate-400 py-2 rounded-xl text-xs">Close</button> 
            </div> 
        </div> 
    </div> 

    <!-- MODAL: Add News --> 
    <div id="news-modal" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center hidden z-50 p-4"> 
        <div class="bg-slate-800 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-fade-in"> 
            <h3 class="text-xl font-bold text-emerald-400">Add New Announcement</h3> 
            <div class="space-y-3"> 
                <input type="text" id="news-title" placeholder="News Title / Notice" class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"> 
                <select id="news-category" class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-slate-300"> 
                    <option value="notice">📢 Urgent Notices</option> 
                    <option value="activity">🎖️ Missions / Activities</option> 
                    <option value="security">🔒 Security</option> 
                </select> 
                <textarea id="news-content" rows="5" placeholder="Detailed content..." class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"></textarea> 
            </div> 
            <div class="flex justify-end space-x-3 pt-2"> 
                <button onclick="closeNewsModal()" class="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm">Cancel</button> 
                <button onclick="saveNews()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium">Save Data</button> 
            </div> 
        </div> 
    </div> 

    <!-- MODAL: Edit News --> 
    <div id="edit-news-modal" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center hidden z-50 p-4"> 
        <div class="bg-slate-800 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-fade-in"> 
            <h3 class="text-xl font-bold text-emerald-400">✏️ Edit News</h3> 
            <input type="hidden" id="edit-news-id"> 
            <div class="space-y-3"> 
                <input type="text" id="edit-news-title" placeholder="News Title" class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"> 
                <select id="edit-news-category" class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-slate-300"> 
                    <option value="notice">📢 Urgent Notices</option> 
                    <option value="activity">🎖️ Missions / Activities</option> 
                    <option value="security">🔒 Security</option> 
                </select> 
                <textarea id="edit-news-content" rows="5" placeholder="Detailed content..." class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"></textarea> 
            </div> 
            <div class="flex justify-end space-x-3 pt-2"> 
                <button onclick="closeEditNewsModal()" class="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm">Cancel</button> 
                <button onclick="updateNews()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium">Save Changes</button> 
            </div> 
        </div> 
    </div> 

    <!-- MODAL: Add Hygiene Task Media (Admin) --> 
    <div id="cyber-modal" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center hidden z-50 p-4"> 
        <div class="bg-slate-800 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-fade-in max-h-[90vh] overflow-y-auto"> 
            <h3 class="text-xl font-bold text-emerald-400">Add Hygiene Photo/Video (Admin)</h3> 
            <div class="space-y-3"> 
                <input type="text" id="cyber-task-title" placeholder="Title (e.g. Room front cleaning photo/video)" class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"> 
                <textarea id="cyber-task-desc" rows="3" placeholder="Additional instructions..." class="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-emerald-500"></textarea> 
                 
                <div> 
                    <label class="block text-xs text-emerald-300 mb-1 font-semibold">📷 Select Photo (displays immediately) or 📹 Video (uploads to Drive):</label> 
                    <input type="file" id="cyber-media-files" accept="image/*,video/*" capture="environment" class="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500 cursor-pointer"> 
                    <p id="upload-status" class="text-[11px] text-amber-400 mt-1">⚠️ Photos will display immediately, videos will be uploaded to Google Drive</p> 
                </div> 
            </div> 
            <div class="flex justify-end space-x-3 pt-2"> 
                <button onclick="closeCyberModal()" class="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm">Cancel</button> 
                <button onclick="saveCyberTaskVideo()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium">Save Data</button> 
            </div> 
        </div> 
    </div> 

<script src="translations2.js"></script>
<script src="common.js"></script>
<script type="module" src="app_en.js"></script>
</body> 
</html>
```[cite: 2]
