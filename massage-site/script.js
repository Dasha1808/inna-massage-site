// ============================================================
// ДАННЫЕ
// ============================================================

const SERVICES = [
    { id: 'classic', name: 'Классический массаж лица', price: 2000, duration: '60 мин', desc: 'Глубокое воздействие на мышцы лица. Улучшает тонус, разглаживает морщины.', featured: true },
    { id: 'lifting', name: 'Скульптурный массаж лица', price: 2500, duration: '75 мин', desc: 'Подтяжка овала лица, уменьшение второго подбородка.', featured: false },
    { id: 'relax', name: 'Расслабляющий массаж лица', price: 1800, duration: '45 мин', desc: 'Мягкие движения с аромамаслами. Снимает стресс.', featured: false },
    { id: 'lymph', name: 'Лимфодренажный массаж лица', price: 2200, duration: '50 мин', desc: 'Убирает отеки, улучшает цвет лица.', featured: false },
    { id: 'buccal', name: 'Буккальный массаж лица', price: 2800, duration: '60 мин', desc: 'Внутриротовая техника. Омоложение и подтяжка.', featured: false },
    { id: 'complex', name: 'Комплексный уход (массаж + маска)', price: 3000, duration: '90 мин', desc: 'Массаж + питательная маска. Максимальный эффект.', featured: false }
];

// ============================================================
// МАСТЕР
// ============================================================

const MASTER_LOGIN = 'Inna';
const MASTER_PASSWORD = 'Inna08192026';

// ============================================================
// КУКИ
// ============================================================

function setCookie(name, value, days = 30) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    document.cookie = name + '=' + value + ';expires=' + date.toUTCString() + ';path=/';
}

function getCookie(name) {
    const value = '; ' + document.cookie;
    const parts = value.split('; ' + name + '=');
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
}

function deleteCookie(name) {
    document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
}

// ============================================================
// LOCALSTORAGE
// ============================================================

function getUsers() { try { return JSON.parse(localStorage.getItem('massage_users')) || []; } catch { return []; } }
function saveUsers(u) { localStorage.setItem('massage_users', JSON.stringify(u)); }
function getBookings() { try { return JSON.parse(localStorage.getItem('massage_bookings')) || []; } catch { return []; } }
function saveBookings(b) { localStorage.setItem('massage_bookings', JSON.stringify(b)); }

function getCurrentUser() {
    const cookieUser = getCookie('massage_user');
    if (cookieUser) {
        try { return JSON.parse(cookieUser); } catch { return null; }
    }
    return null;
}

function setCurrentUser(user) {
    if (user) {
        setCookie('massage_user', JSON.stringify(user), 30);
        localStorage.setItem('massage_current_user', JSON.stringify(user));
    } else {
        deleteCookie('massage_user');
        localStorage.removeItem('massage_current_user');
    }
}

function isMaster(user) {
    if (!user) return false;
    return user.login === MASTER_LOGIN || user.email === MASTER_LOGIN || user.isMaster === true;
}

function isMasterLoggedIn() {
    const u = getCurrentUser();
    return u && isMaster(u);
}

function isAuthenticated() {
    return getCurrentUser() !== null;
}

// ============================================================
// АВТОРИЗАЦИЯ
// ============================================================

function registerUser(name, email, phone, password) {
    const users = getUsers();
    if (users.find(u => u.email === email)) {
        showNotification('Этот email уже зарегистрирован', 'error');
        return false;
    }
    users.push({
        id: Date.now(),
        name,
        email,
        phone,
        password,
        login: email,
        registeredAt: new Date().toISOString()
    });
    saveUsers(users);
    showNotification('✅ Регистрация успешна! Войдите.', 'success');
    return true;
}

function loginUser(login, password) {
    const users = getUsers();
    
    if (login === MASTER_LOGIN && password === MASTER_PASSWORD) {
        const masterUser = {
            id: 'master',
            name: '👑 Админ',
            email: MASTER_LOGIN,
            login: MASTER_LOGIN,
            phone: '',
            isMaster: true
        };
        setCurrentUser(masterUser);
        updateUI();
        showNotification('👋 Здравствуйте, мастер Инна!', 'success');
        navigateTo('admin');
        return true;
    }
    
    const user = users.find(u => (u.email === login || u.login === login) && u.password === password);
    if (!user) {
        showNotification('❌ Неверный логин или пароль', 'error');
        return false;
    }
    
    setCurrentUser(user);
    updateUI();
    showNotification('👋 Добро пожаловать, ' + user.name + '!', 'success');
    navigateTo('home');
    return true;
}

function logout() {
    setCurrentUser(null);
    updateUI();
    navigateTo('home');
    showNotification('Вы вышли из аккаунта', 'info');
}

// ============================================================
// ЗАПИСЬ
// ============================================================

function getBookedTimesForDate(date) {
    const bookings = getBookings();
    return bookings
        .filter(b => b.date === date && b.status !== 'cancelled')
        .map(b => b.time);
}

function getAvailableTimes(date) {
    const allTimes = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
    const bookedTimes = getBookedTimesForDate(date);
    
    const available = allTimes.filter(time => !bookedTimes.includes(time));
    
    const today = new Date().toISOString().split('T')[0];
    if (date === today) {
        const now = new Date();
        const mins = now.getHours() * 60 + now.getMinutes() + 60;
        return available.filter(t => {
            const [h, m] = t.split(':').map(Number);
            return h * 60 + m >= mins;
        });
    }
    
    return available;
}

function createBooking(userId, serviceId, date, time, name, phone, message) {
    const bookings = getBookings();
    const bookedTimes = getBookedTimesForDate(date);
    
    if (bookedTimes.includes(time)) {
        showNotification('⚠️ Это время уже занято!', 'error');
        return false;
    }
    
    const service = SERVICES.find(s => s.id === serviceId);
    if (!service) {
        showNotification('Услуга не найдена', 'error');
        return false;
    }
    
    bookings.push({
        id: Date.now(),
        userId,
        serviceId,
        serviceName: service.name,
        servicePrice: service.price,
        date,
        time,
        clientName: name,
        clientPhone: phone,
        message: message || '',
        status: 'pending',
        createdAt: new Date().toISOString()
    });
    saveBookings(bookings);
    updateStats();
    showBookingSuccessModal();
    return true;
}

// ============================================================
// ВСПЛЫВАЮЩЕЕ СООБЩЕНИЕ ПОСЛЕ ЗАПИСИ
// ============================================================

function showBookingSuccessModal() {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.6);
        z-index: 99999;
        display: flex;
        justify-content: center;
        align-items: center;
        animation: fadeIn 0.3s ease;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        background: white;
        padding: 2.5rem 3rem;
        border-radius: 25px;
        max-width: 450px;
        width: 90%;
        text-align: center;
        box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        animation: scaleUp 0.4s ease;
    `;
    
    modal.innerHTML = `
        <div style="font-size: 4rem; margin-bottom: 0.5rem;">💆‍♀️</div>
        <h2 style="color: #e91e63; margin-bottom: 0.5rem;">Запись создана! ✨</h2>
        <p style="font-size: 1.1rem; color: #333; margin-bottom: 1.5rem; line-height: 1.6;">
            Спасибо за вашу запись! 🙏<br>
            <strong>В ближайшее время с вами свяжется мастер</strong> 📞
        </p>
        <div style="background: #fce4ec; border-radius: 12px; padding: 0.8rem; margin-bottom: 1.5rem;">
            <p style="margin: 0; color: #666; font-size: 0.9rem;">
                ⏳ Ожидайте подтверждения в ближайшее время
            </p>
        </div>
        <button onclick="this.closest('div[style]').parentElement.remove()" 
                style="background: #e91e63; color: white; border: none; padding: 0.8rem 2.5rem; border-radius: 50px; font-size: 1rem; font-weight: 500; cursor: pointer; transition: background 0.3s;">
            ✅ Отлично!
        </button>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    overlay.addEventListener('click', function(e) {
        if (e.target === this) this.remove();
    });
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && document.body.contains(overlay)) {
            overlay.remove();
        }
    });
}

// ============================================================
// АДМИН
// ============================================================

function getAllBookings() { return getBookings(); }

function updateBookingStatus(id, status) {
    const bookings = getBookings();
    const b = bookings.find(b => b.id === id);
    if (!b) return;
    b.status = status;
    saveBookings(bookings);
    renderAdminBookings();
    updateStats();
    const labels = { pending: '⏳ Ожидает', confirmed: '✅ Подтверждена', completed: '✔️ Выполнена', cancelled: '❌ Отменена' };
    showNotification('Статус: ' + labels[status], 'success');
}

function deleteBooking(id) {
    if (!confirm('Удалить запись?')) return;
    let bookings = getBookings();
    bookings = bookings.filter(b => b.id !== id);
    saveBookings(bookings);
    renderAdminBookings();
    updateStats();
    showNotification('Запись удалена', 'info');
}

let adminFilter = 'all';

function getFilteredBookings(filter) {
    const b = getAllBookings().sort((a, b) => new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time));
    return filter === 'all' ? b : b.filter(x => x.status === filter);
}

// ============================================================
// НАВИГАЦИЯ
// ============================================================

function navigateTo(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-menu a[data-page]').forEach(l => l.classList.toggle('active', l.dataset.page === page));
    if (page !== 'home') window.history.pushState({ page }, '', '#' + page);
    else window.history.pushState({ page: 'home' }, '', '#');
    if (page === 'booking') renderBookingForm();
    if (page === 'services') renderServices();
    if (page === 'portfolio') renderPortfolio();
    if (page === 'admin') renderAdminPanel();
    if (page === 'profile') renderProfile();
}

// ============================================================
// РЕНДЕР
// ============================================================

function renderServices() {
    const grid = document.getElementById('servicesGrid');
    if (!grid) return;
    grid.innerHTML = SERVICES.map(s => `
        <div class="service-card ${s.featured ? 'featured' : ''}">
            <h3>${s.name}</h3>
            <p>${s.desc}</p>
            <div class="service-price">${s.price}₽</div>
            <div class="service-time">${s.duration}</div>
        </div>
    `).join('');
}

function renderPortfolio() {
    const grid = document.getElementById('portfolioGrid');
    if (!grid) return;
    const images = [
        'https://via.placeholder.com/400x300/ffc0cb/ffffff?text=Работа+1',
        'https://via.placeholder.com/400x300/ffd1dc/ffffff?text=Работа+2',
        'https://via.placeholder.com/400x300/ffc0cb/ffffff?text=Работа+3',
        'https://via.placeholder.com/400x300/ffd1dc/ffffff?text=Работа+4',
        'https://via.placeholder.com/400x300/ffc0cb/ffffff?text=Работа+5',
        'https://via.placeholder.com/400x300/ffd1dc/ffffff?text=Работа+6'
    ];
    grid.innerHTML = images.map(img => `
        <div class="portfolio-item"><img src="${img}" alt="Работа"></div>
    `).join('');
    document.querySelectorAll('.portfolio-item img').forEach(img => {
        img.addEventListener('click', function() { createImageModal(this.src); });
    });
}

function renderBookingForm() {
    const guest = document.getElementById('bookingGuest');
    const form = document.getElementById('bookingForm');
    const sel = document.getElementById('bookingService');
    const servSel = document.getElementById('serviceSelection');
    if (!guest || !form) return;
    if (!isAuthenticated()) {
        guest.style.display = 'block';
        form.style.display = 'none';
        return;
    }
    guest.style.display = 'none';
    form.style.display = 'block';
    if (sel) sel.innerHTML = '<option value="">Выберите услугу</option>' + SERVICES.map(s => `<option value="${s.id}">${s.name} - ${s.price}₽</option>`).join('');
    if (servSel) {
        servSel.innerHTML = SERVICES.map(s => `
            <div class="service-card" style="margin-bottom:0.5rem; padding:0.8rem; text-align:left; cursor:pointer; border:2px solid transparent;" onclick="selectService('${s.id}')">
                <strong>${s.name}</strong> - <span style="color:#e91e63;">${s.price}₽</span> <span style="color:#666;">${s.duration}</span>
            </div>
        `).join('');
    }
    const user = getCurrentUser();
    if (user) {
        const n = document.getElementById('bookingName');
        const p = document.getElementById('bookingPhone');
        if (n) n.value = user.name || '';
        if (p) p.value = user.phone || '';
    }
    updateDateSuggestions();
    updateTimeSuggestions();
}

function selectService(id) {
    const sel = document.getElementById('bookingService');
    if (sel) sel.value = id;
    document.querySelectorAll('#serviceSelection .service-card').forEach(c => c.style.border = '2px solid transparent');
    if (event && event.target) {
        const card = event.target.closest('.service-card');
        if (card) card.style.border = '2px solid #e91e63';
    }
}

function renderProfile() {
    const guest = document.getElementById('profileGuest');
    const content = document.getElementById('profileContent');
    if (!guest || !content) return;
    if (!isAuthenticated()) {
        guest.style.display = 'block';
        content.style.display = 'none';
        return;
    }
    guest.style.display = 'none';
    content.style.display = 'block';
    
    const user = getCurrentUser();
    document.getElementById('profileName').textContent = user.name || 'Пользователь';
    document.getElementById('profileEmail').textContent = user.email || 'Не указано';
    document.getElementById('profilePhone').textContent = user.phone || 'Не указано';
    
    const bookings = getBookings().filter(b => b.userId === user.id && b.status !== 'cancelled');
    const container = document.getElementById('profileBookings');
    if (bookings.length === 0) {
        container.innerHTML = '<p style="color:#666; text-align:center;">У вас пока нет активных записей</p>';
    } else {
        container.innerHTML = bookings.map(b => `
            <div style="padding:0.5rem; background:#f8f9fa; border-radius:8px; margin-bottom:0.3rem; font-size:0.9rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap;">
                <span><strong>${b.serviceName}</strong> — ${b.date} в ${b.time}</span>
                <span style="color:#e91e63; font-weight:600;">${b.servicePrice}₽</span>
            </div>
        `).join('');
    }
}

function renderAdminPanel() {
    const guest = document.getElementById('adminGuest');
    const content = document.getElementById('adminContent');
    if (!guest || !content) return;
    if (!isMasterLoggedIn()) {
        guest.style.display = 'block';
        content.style.display = 'none';
        return;
    }
    guest.style.display = 'none';
    content.style.display = 'block';
    renderAdminBookings();
    updateAdminStats();
}

function renderAdminBookings() {
    const container = document.getElementById('adminBookingsList');
    if (!container) return;
    const bookings = getFilteredBookings(adminFilter);
    if (bookings.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:40px; background:#f8f9fa; border-radius:15px;"><p>Записей нет</p></div>`;
        return;
    }
    const statusMap = { pending: '⏳ Ожидает', confirmed: '✅ Подтверждено', completed: '✔️ Выполнено', cancelled: '❌ Отменено' };
    container.innerHTML = bookings.map(b => `
        <div class="booking-history-item" style="border-left-color: ${b.status === 'pending' ? '#ffc107' : b.status === 'confirmed' ? '#28a745' : b.status === 'completed' ? '#17a2b8' : '#dc3545'};">
            <div style="flex:1;">
                <strong>${b.clientName}</strong> 📞 ${b.clientPhone}<br>
                ${b.serviceName} — ${b.date} в ${b.time} — <span style="color:#e91e63;">${b.servicePrice}₽</span>
                ${b.message ? `<br>📝 ${b.message}` : ''}
            </div>
            <div style="display:flex; flex-direction:column; align-items:flex-end; gap:0.3rem;">
                <span class="booking-status ${b.status}">${statusMap[b.status] || b.status}</span>
                <div style="display:flex; gap:0.3rem; flex-wrap:wrap;">
                    ${b.status === 'pending' ? `
                        <button class="btn btn-sm btn-primary" onclick="updateBookingStatus(${b.id}, 'confirmed')" style="padding:0.2rem 0.6rem; font-size:0.7rem;">✅ Подтвердить</button>
                        <button class="btn btn-sm btn-secondary" onclick="updateBookingStatus(${b.id}, 'cancelled')" style="padding:0.2rem 0.6rem; font-size:0.7rem;">❌ Отменить</button>
                    ` : ''}
                    ${b.status === 'confirmed' ? `
                        <button class="btn btn-sm" onclick="updateBookingStatus(${b.id}, 'completed')" style="padding:0.2rem 0.6rem; font-size:0.7rem; background:#17a2b8; color:white; border:none; border-radius:50px;">✔️ Выполнить</button>
                    ` : ''}
                    ${b.status === 'pending' || b.status === 'confirmed' ? `
                        <button class="btn btn-sm btn-logout" onclick="deleteBooking(${b.id})" style="padding:0.2rem 0.6rem; font-size:0.7rem;">🗑️</button>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

function filterAdminBookings(filter) { adminFilter = filter; renderAdminBookings(); }

function updateAdminStats() {
    const b = getAllBookings();
    const el = document.getElementById('adminStats');
    if (!el) return;
    const p = b.filter(x => x.status === 'pending').length;
    const c = b.filter(x => x.status === 'confirmed').length;
    const co = b.filter(x => x.status === 'completed').length;
    const ca = b.filter(x => x.status === 'cancelled').length;
    el.textContent = `Всего: ${b.length} | ⏳ ${p} | ✅ ${c} | ✔️ ${co} | ❌ ${ca}`;
}

// ============================================================
// ДАТА/ВРЕМЯ
// ============================================================

function updateDateSuggestions() {
    const el = document.getElementById('bookingDate');
    if (!el) return;
    const today = new Date().toISOString().split('T')[0];
    const max = new Date();
    max.setDate(max.getDate() + 30);
    el.setAttribute('min', today);
    el.setAttribute('max', max.toISOString().split('T')[0]);
    const now = new Date();
    let d = new Date();
    if (now.getHours() >= 18) d.setDate(d.getDate() + 1);
    el.value = d.toISOString().split('T')[0];
}

function updateTimeSuggestions() {
    const el = document.getElementById('bookingTime');
    const noTimeMsg = document.getElementById('noTimeMessage');
    if (!el) return;
    
    const dateInput = document.getElementById('bookingDate');
    if (!dateInput || !dateInput.value) {
        el.innerHTML = '<option value="">Сначала выберите дату</option>';
        if (noTimeMsg) noTimeMsg.style.display = 'none';
        return;
    }
    
    const selectedDate = dateInput.value;
    const availableTimes = getAvailableTimes(selectedDate);
    
    const currentValue = el.value;
    
    while (el.options.length > 0) {
        el.remove(0);
    }
    
    if (availableTimes.length === 0) {
        el.innerHTML = '<option value="">Нет свободного времени</option>';
        if (noTimeMsg) noTimeMsg.style.display = 'block';
        return;
    }
    
    if (noTimeMsg) noTimeMsg.style.display = 'none';
    
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Выберите время';
    el.appendChild(defaultOption);
    
    availableTimes.forEach(time => {
        const option = document.createElement('option');
        option.value = time;
        option.textContent = time;
        el.appendChild(option);
    });
    
    if (availableTimes.includes(currentValue)) {
        el.value = currentValue;
    }
}

// ============================================================
// UI — ГЛАВНОЕ! ПОКАЗЫВАЕМ ИМЯ ВМЕСТО КНОПОК
// ============================================================

function updateUI() {
    const user = getCurrentUser();
    const authButtons = document.getElementById('authButtons');
    const userNameBlock = document.getElementById('userNameBlock');
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userNameLink = document.getElementById('userNameLink');
    
    console.log('updateUI вызван, user:', user);
    
    if (user) {
        // Скрываем кнопки Вход/Регистрация
        if (authButtons) authButtons.style.display = 'none';
        // Показываем блок с именем
        if (userNameBlock) userNameBlock.style.display = 'flex';
        // Устанавливаем имя
        if (userNameDisplay) {
            if (user.isMaster) {
                userNameDisplay.textContent = '👑 Админ';
                if (userNameLink) userNameLink.dataset.page = 'admin';
            } else {
                userNameDisplay.textContent = '👤 ' + user.name;
                if (userNameLink) userNameLink.dataset.page = 'profile';
            }
        }
    } else {
        // Показываем кнопки Вход/Регистрация
        if (authButtons) authButtons.style.display = 'flex';
        // Скрываем блок с именем
        if (userNameBlock) userNameBlock.style.display = 'none';
    }
}

function updateStats() {
    const users = getUsers();
    const bookings = getBookings();
    const el1 = document.getElementById('statClients');
    const el2 = document.getElementById('statBookings');
    if (el1) el1.textContent = users.length;
    if (el2) el2.textContent = bookings.length;
}

// ============================================================
// МОДАЛКИ
// ============================================================

function showLoginModal() { const m = document.getElementById('loginModal'); if (m) m.classList.add('active'); }
function closeLoginModal() { const m = document.getElementById('loginModal'); if (m) m.classList.remove('active'); }
function showRegisterModal() { const m = document.getElementById('registerModal'); if (m) m.classList.add('active'); }
function closeRegisterModal() { const m = document.getElementById('registerModal'); if (m) m.classList.remove('active'); }

// ============================================================
// УВЕДОМЛЕНИЯ
// ============================================================

function showNotification(msg, type = 'info') {
    const n = document.createElement('div');
    n.className = `notification notification-${type}`;
    n.textContent = msg;
    document.body.appendChild(n);
    setTimeout(() => {
        n.style.opacity = '0';
        n.style.transition = 'opacity 0.3s';
        setTimeout(() => {
            if (document.body.contains(n)) document.body.removeChild(n);
        }, 300);
    }, 3000);
}

function createImageModal(src) {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);display:flex;justify-content:center;align-items:center;z-index:10000;cursor:pointer;';
    const img = document.createElement('img');
    img.src = src;
    img.style.cssText = 'max-width:90%;max-height:90%;object-fit:contain;border-radius:10px;';
    m.appendChild(img);
    document.body.appendChild(m);
    m.addEventListener('click', () => { if (document.body.contains(m)) document.body.removeChild(m); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.contains(m)) document.body.removeChild(m); });
}

// ============================================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM загружен, инициализация...');
    
    // Навигация
    document.querySelectorAll('.nav-menu a[data-page]').forEach(l => {
        l.addEventListener('click', function(e) {
            e.preventDefault();
            navigateTo(this.dataset.page);
        });
    });
    document.querySelectorAll('[data-page]').forEach(el => {
        el.addEventListener('click', function(e) {
            e.preventDefault();
            navigateTo(this.dataset.page);
        });
    });
    
    // Регистрация
    document.getElementById('registerForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        const inputs = this.querySelectorAll('input');
        const name = inputs[0]?.value?.trim() || '';
        const email = inputs[1]?.value?.trim() || '';
        const phone = inputs[2]?.value?.trim() || '';
        const password = inputs[3]?.value?.trim() || '';
        if (!name || !email || !phone || !password) {
            showNotification('Заполните все поля', 'error');
            return;
        }
        if (registerUser(name, email, phone, password)) {
            closeRegisterModal();
            showLoginModal();
            this.reset();
        }
    });
    
    // Вход
    document.getElementById('loginForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        const login = document.getElementById('loginEmail')?.value?.trim() || '';
        const password = document.getElementById('loginPassword')?.value?.trim() || '';
        if (!login || !password) {
            showNotification('Заполните все поля', 'error');
            return;
        }
        loginUser(login, password);
        this.reset();
        closeLoginModal();
    });
    
    // Кнопки Вход/Регистрация
    document.getElementById('loginBtn')?.addEventListener('click', showLoginModal);
    document.getElementById('registerBtn')?.addEventListener('click', showRegisterModal);
    
    // Кнопка Выйти
    document.getElementById('logoutBtn')?.addEventListener('click', logout);
    
    // Модалки
    document.querySelectorAll('.modal').forEach(m => {
        m.addEventListener('click', function(e) {
            if (e.target === this) this.classList.remove('active');
        });
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
    });
    
    // Форма записи
    document.getElementById('bookingFormSubmit')?.addEventListener('submit', function(e) {
        e.preventDefault();
        if (!isAuthenticated()) {
            showNotification('Войдите в аккаунт', 'error');
            return;
        }
        const user = getCurrentUser();
        const name = document.getElementById('bookingName')?.value?.trim() || '';
        const phone = document.getElementById('bookingPhone')?.value?.trim() || '';
        const date = document.getElementById('bookingDate')?.value || '';
        const time = document.getElementById('bookingTime')?.value || '';
        const serviceId = document.getElementById('bookingService')?.value || '';
        const message = document.getElementById('bookingMessage')?.value?.trim() || '';
        if (!name || !phone || !date || !time || !serviceId) {
            showNotification('Заполните все поля', 'error');
            return;
        }
        if (createBooking(user.id, serviceId, date, time, name, phone, message)) {
            this.reset();
            setTimeout(() => navigateTo('home'), 500);
        }
    });
    
    // Обновление времени при смене даты
    document.getElementById('bookingDate')?.addEventListener('change', updateTimeSuggestions);
    
    // Старт
    updateUI();
    updateStats();
    const hash = window.location.hash.replace('#', '') || 'home';
    navigateTo(hash);
    
    console.log('✅ Сайт работает!');
    console.log('🔑 Мастер: Inna / Inna08192026');
});