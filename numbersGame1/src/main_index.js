import { applyPalette } from "./modules/ui.js";
import { initHeartCursor } from "./modules/cursor.js"; 

initHeartCursor(); // Запуск

console.log('main_index.js loaded');

const nameInput = document.getElementById('username-input');
const startBtn = document.getElementById('btn-play');
const themeToggle = document.getElementById('btn-theme');
const rulesBtn = document.getElementById('btn-rules');
const rulesModal = document.getElementById('rules-modal');
const rulesCloseBtn = document.getElementById('rules-close');

const settingsKey = 'game_settings';

/* Инициализация и настройки */
function saveSettings(settings) {
    localStorage.setItem(settingsKey, JSON.stringify(settings));
}

function loadSettings() {
    const raw = localStorage.getItem(settingsKey);
    if(raw) {
        try {
            return JSON.parse(raw);
        } catch(e) {
            return { palette: 'light' };
        }
    }
    return { palette: 'light' };
}

// Загрузка настроек при старте
const currentSettings = loadSettings();
applyPalette(currentSettings.palette);
themeToggle.checked = currentSettings.palette === 'dark';

/* Обработчики событий */
startBtn.addEventListener('click', () => {
    console.log('startBtn clicked');
    const playerName = nameInput.value.trim() || 'Гость';
    sessionStorage.setItem('currentUser', playerName);
    window.location.href = 'game.html';
});

themeToggle.addEventListener('click', (e) => {
    const body = document.getElementsByTagName('body')[0];
    const newPalette = body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  
    applyPalette(newPalette);
    
    // Сохранение новой настройки
    const settings = loadSettings();
    settings.palette = newPalette;
    saveSettings(settings);
});

// Обработчик открытия модального окна правил
rulesBtn.addEventListener('click', () => {
    rulesModal.classList.remove('hidden');
});

// Обработчик закрытия модального окна правил
rulesCloseBtn.addEventListener('click', () => {
    rulesModal.classList.add('hidden');
});

// Закрытие модального окна при клике вне его области
rulesModal.addEventListener('click', (e) => {
    if (e.target === rulesModal) {
        rulesModal.classList.add('hidden');
    }
});

// Если имя пользователя уже введено, отображаем его
const storedName = sessionStorage.getItem('currentUser');
if (storedName && storedName !== 'Гость') {
    nameInput.value = storedName;
}