import { Storage } from "./modules/storage.js";
import { applyPalette } from "./modules/ui.js";
import { initHeartCursor } from "./modules/cursor.js"; 

initHeartCursor(); // Запуск

const storage = new Storage('game_LastName_PoryadokChisel_results');
const scoreTableBody = document.getElementById('score-tbody');
const clearScoresBtn = document.getElementById('btn-clear-scores');

/* Инициализация темы */
const settingsKey = 'game_settings';
(function loadSettings(){
  const raw = localStorage.getItem(settingsKey);
  if(raw) {
    try {
      const s = JSON.parse(raw);
      applyPalette(s.palette || 'light');
    } catch(e){}
  } else {
    applyPalette('light');
  }
})();


/* Функции таблицы */
function renderScores() {
    const results = storage.getAllResults();
console.log('results:', results);
    scoreTableBody.innerHTML = ''; 

    if (results.length === 0) {
        scoreTableBody.innerHTML = '<tr><td colspan="4" class="no-scores">Таблица рекордов пуста.</td></tr>';
        clearScoresBtn.style.display = 'none';
        return;
    }

    results.forEach((result, index) => {
        const row = scoreTableBody.insertRow();
        
        row.insertCell().textContent = index + 1; // Место
        row.insertCell().textContent = result.player; // Имя игрока
        row.insertCell().textContent = result.score; // Очки
        row.insertCell().textContent = result.date; // Дата
    });
    
    clearScoresBtn.style.display = 'block';
}

clearScoresBtn?.addEventListener('click', () => {
    if (confirm('Вы уверены, что хотите очистить все рекорды? Это действие необратимо.')) {
        storage.clearAll();
        renderScores();
    }
});

// Запуск рендеринга при загрузке страницы
renderScores();