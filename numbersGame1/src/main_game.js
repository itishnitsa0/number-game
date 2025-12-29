import { Storage } from "./modules/storage.js";
import { Timer } from "./modules/timer.js";
import { LevelManager } from "./modules/levelManager.js";
import { applyPalette } from "./modules/ui.js"; 
import { startMovingAnimation, stopMovingAnimation } from "./modules/animations.js";
import { generateRandomInt, initHeartCursor } from "./modules/utils.js";

initHeartCursor();

console.log('main_index.js loaded');

const storage = new Storage('game_LastName_PoryadokChisel_results');
const player = sessionStorage.getItem('currentUser') || 'Гость';
document.getElementById('player-name').textContent = player;

/* Элементы игры и управления */
const gameArea = document.getElementById('game-area');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const timerEl = document.getElementById('timer');
const hintEl = document.getElementById('hint');

const currentLevelDisplayHeader = document.getElementById('current-level-display');
const currentLevelIndicatorPanel = document.querySelector('.current-level-indicator');
const tooltipTrigger = document.getElementById('level-tooltip-trigger');
const hintModal = document.getElementById('hint-modal');
const hintModalTitle = document.getElementById('hint-modal-title');
const hintModalBody = document.getElementById('hint-modal-body');
const hintModalClose = document.getElementById('hint-modal-close');

const pauseBtn = document.getElementById('btn-pause');
const pauseModal = document.getElementById('pause-modal');
const pauseResumeBtn = document.getElementById('pause-resume');
const pauseExitBtn = document.getElementById('pause-exit');

const jumpLevelSelect = document.getElementById('jump-level');
const jumpBtn = document.getElementById('jump-btn');

/* Настройки темы */
const settingsKey = 'game_settings';
let devMode = false;
(function loadSettings(){
  const raw = localStorage.getItem(settingsKey);
  if(raw) {
    try {
      const s = JSON.parse(raw);
      applyPalette(s.palette || 'light');
      devMode = !!s.dev;
    } catch(e){}
  } else {
    applyPalette('light');
   }
})();


let state = {
  score: 0,
  lives: 3,
  timer: null,
  levelManager: null,
  devMode: devMode,
};

/* Элементы кастомного модального окна */
const modal = document.getElementById('custom-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalButton = document.getElementById('modal-button');

/* Функции модальных окон */
function showCustomModal(title, body, buttonText, onConfirm) {
    modalTitle.textContent = title;
    modalBody.innerHTML = body; 
    modalButton.textContent = buttonText;
    modal.classList.remove('hidden');
    
    modalButton.removeEventListener('click', modalButton.currentListener);
    
    modalButton.currentListener = () => {
        modal.classList.add('hidden'); 
        
        // Логика возобновления таймера/анимации после информационного модала
        if (!onConfirm && state.timer && !state.timer.isRunning() && state.lives > 0) {
            state.timer.resume();
            if(state.levelManager && state.levelManager.level === 1) {
                 startMovingAnimation(gameArea, state.levelManager.items);
            } else if(state.levelManager && state.levelManager.level === 2) {
                 state.levelManager._startLevel2Animation();
            }
        }
        
        if (onConfirm) onConfirm();
    };
    modalButton.addEventListener('click', modalButton.currentListener);
    
    // Приостанавливаем таймер при показе модала
    if(state.timer && state.timer.isRunning()) state.timer.pause(); 
    stopMovingAnimation(gameArea);
}

modal.addEventListener('click', (e) => {
    // В обработчике клика по фону модала (если это не кнопка)
    
    const isInfoModal = modalButton.textContent === 'Понятно';
    
        if (e.target === modal && isInfoModal) { // Кликнули по фону, а модал - информационный
            modal.classList.add('hidden'); 
            if(state.timer && !state.timer.isRunning() && state.lives > 0) {
                state.timer.resume();
                if(state.levelManager && state.levelManager.level === 1) {
                     startMovingAnimation(gameArea, state.levelManager.items);
                } else if(state.levelManager && state.levelManager.level === 2) {
                     state.levelManager._startLevel2Animation();
                }
            }
        }
});

/* Обработчики управления */
pauseBtn.addEventListener('click', ()=>{
  if(!state.timer) return;
  if(state.timer.isRunning()) { 
    state.timer.pause(); 
    pauseModal.classList.remove('hidden');
    stopMovingAnimation(gameArea);
    // Останавливаем анимацию уровня 2
    if(state.levelManager && state.levelManager.level === 2 && state.levelManager.level2AnimationId) {
        cancelAnimationFrame(state.levelManager.level2AnimationId);
    }
  }
});

pauseResumeBtn.addEventListener('click', ()=>{
    pauseModal.classList.add('hidden');
    if(state.timer && !state.timer.isRunning()) {
        state.timer.resume(); 
        if(state.levelManager && state.levelManager.level === 1) {
            startMovingAnimation(gameArea, state.levelManager.items);
        } else if(state.levelManager && state.levelManager.level === 2) {
            state.levelManager._startLevel2Animation();
        }
    }
});

pauseExitBtn.addEventListener('click', ()=>{
  if(confirm('Прогресс текущей игры будет потерян. Вы уверены?')) window.location.href='index.html';
});

jumpBtn.addEventListener('click', ()=>{
  const lvl = Number(jumpLevelSelect.value);
  if (confirm(`Начать уровень ${lvl}? Текущий прогресс будет потерян.`)) {
    startLevel(lvl);
  }
});


/* Основные функции игры */
function startLevel(levelNum){
  // 1. Очистка и остановка старого уровня
  cleanupArea(); 
  
  // 2. Обновление индикаторов уровня
  currentLevelDisplayHeader.textContent = `Уровень: ${levelNum}`;
  currentLevelIndicatorPanel.textContent = levelNum;

  if (levelNum === 1) { 
    state.score = 0;
    state.lives = 3;
  }
  
  // 3. Создаем новый LevelManager синхронно 
  state.levelManager = new LevelManager(levelNum, gameArea, onTaskComplete, onWrong, hintEl, updateStatus); 
    
  updateStatus();
    
  // 4. Запускаем таймер
  const TIME_LIMIT = 60; 
    
  if(state.timer) state.timer.stop(); 

  state.timer = new Timer((remSec) => { 
      timerEl.textContent = `Время: ${Math.floor(remSec/60).toString().padStart(2,'0')}:${(remSec%60).toString().padStart(2,'0')}`; 
  }, () => {
      endLevel(); 
  });
  state.timer.start(TIME_LIMIT);
    
  // 5. Запускаем задание
  state.levelManager.start();
    
}

function updateStatus(){
  scoreEl.textContent = `Очки: ${state.score}`;
  livesEl.textContent = `Жизни: ${state.lives}`;
}

function onTaskComplete(points){
    state.score += points;
    updateStatus();
    
    // После завершения раунда автоматически запускается следующий раунд
    // Уровень завершается только по истечению времени таймера
}

function onWrong(penalty){
    state.lives -= 1; 
    
    if (state.levelManager.level > 1) { 
        state.score -= penalty;
    }
    
    updateStatus();
    
    if (state.lives <= 0) {
        finishGame();
        return;
    }
    
    let title = 'Неверно!';
    let body = '';
    
    if (state.levelManager.level === 1) {
        body = '<p>Нарушен порядок или число не является кратным указанному числу или степенью двойки. Штраф: -1 жизнь.</p>';
    } else if (state.levelManager.level === 2) {
        body = '<p>Неверно выбрано число. Число должно продолжать арифметическую последовательность. Штраф: -1 жизнь.</p>';
    } else { // Level 3
        body = `<p>Неверное выражение/число. Штраф: -1 жизнь и <strong>-${penalty}</strong> очков.</p>`;
    }
    
    showCustomModal(title, body, 'Понятно', null);
}

/* Завершение уровня (только по истечению времени таймера)*/
function endLevel(){
    if(state.timer) state.timer.stop(); 
    stopMovingAnimation(gameArea);
     
    if (state.lives <= 0) {
        finishGame();
        return;
    }
     
    const currentLevel = state.levelManager ? state.levelManager.level : 1;
    const nextLevelNum = currentLevel + 1;
    
    /* Переход на следующий уровень */
    if(nextLevelNum <= 3) { // Продолжаем, если не последний уровень
        const roundsCompleted = state.levelManager ? state.levelManager.currentRound : 0;
        const title = `Уровень ${currentLevel} окончен! ✨`;
        let body = `<p>Время на уровне истекло!</p>`;
        body += `<p>Пройдено раундов: <strong>${roundsCompleted}</strong></p>`;
        body += `<p>Вы набрали: <strong>${state.score}</strong> очков.</p>`;
        body += `<p>Переходим к уровню <strong>${nextLevelNum}</strong>.</p>`;

        // Функция, которая запускает следующий уровень
        const nextAction = () => {
            setTimeout(() => startLevel(nextLevelNum), 10); 
        };

        showCustomModal(title, body, 'Продолжить игру', nextAction);
    
    } else {
        // Уровень 3 окончен, финал
        finishGame();
    }
}

function finishGame(){
    if (state.timer) state.timer.stop();
    stopMovingAnimation(gameArea);
    const result = {
        id: new Date().toISOString(),
        player,
        score: state.score,
        levelReached: state.levelManager ? state.levelManager.level : 1, 
        date: new Date().toLocaleString()
    };
    storage.addResult(result);
    
    const title = 'Игра окончена! 🏆';
    const body = `
        <p>Поздравляем! Вы прошли игру.</p>
        <h3>Финальный счет: <strong>${state.score}</strong></h3>
        <p>Ваш результат сохранён в таблице рекордов.</p>
    `;
    
    showCustomModal(title, body, 'К таблице рекордов', () => window.location.href = 'score.html');
}

function cleanupArea(){
  // Сначала останавливаем LevelManager, чтобы он очистил анимации и обработчики
  if(state.levelManager) state.levelManager.stop(); 
  gameArea.innerHTML = '';
  gameArea.className = 'game-area'; 
  if(hintEl) hintEl.textContent = 'Описание, что нужно делать на этом уровне.';
  stopMovingAnimation(gameArea);
}

// Обработчики для всплывающей подсказки (модалка)
function openHintModal() {
    if (!hintModal) return;
    hintModal.classList.remove('hidden');

    // Пауза таймера и анимаций, чтобы игрок мог спокойно читать подсказку
    if (state.timer && state.timer.isRunning()) state.timer.pause();
    stopMovingAnimation(gameArea);
    if (state.levelManager && state.levelManager.level === 2 && state.levelManager.level2AnimationId) {
        cancelAnimationFrame(state.levelManager.level2AnimationId);
    }
}

function closeHintModal() {
    if (!hintModal) return;
    hintModal.classList.add('hidden');

    // Возобновляем игру, если жизни остались
    if (state.timer && !state.timer.isRunning() && state.lives > 0) {
        state.timer.resume();
        if(state.levelManager && state.levelManager.level === 1) {
            startMovingAnimation(gameArea, state.levelManager.items);
        } else if(state.levelManager && state.levelManager.level === 2) {
            state.levelManager._startLevel2Animation();
        }
    }
}

if (tooltipTrigger) {
    tooltipTrigger.addEventListener('click', (e) => {
        e.preventDefault();
        openHintModal();
    });
}

if (hintModalClose) {
    hintModalClose.addEventListener('click', closeHintModal);
}

if (hintModal) {
    hintModal.addEventListener('click', (e) => {
        if (e.target === hintModal) {
            closeHintModal();
        }
    });
}

// Запуск
startLevel(1);