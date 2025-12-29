const speed = 2; // Базовая скорость
let animationFrameId;

export function animateBezier(element, duration, type) {
    // Эта функция отвечает за анимацию элемента после клика
    return new Promise(resolve => {
        const startX = parseFloat(element.style.left) || 0;
        const startY = parseFloat(element.style.top) || 0;
        
        // Целевые координаты (вылет за пределы экрана)
        const targetX = type === 'correct' ? 1000 : -100;
        const targetY = type === 'correct' ? -100 : 800;
        
        // Контрольные точки для кривой Безье (для красивого полета)
        const cpX = (startX + targetX) / 2 + (Math.random() - 0.5) * 400;
        const cpY = (startY + targetY) / 2 + (Math.random() - 0.5) * 400;

        const startTime = performance.now();

        function step(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(1, elapsed / duration);
            
            // Расчет позиции по квадратичной кривой Безье
            const t = progress;
            const x = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * cpX + t * t * targetX;
            const y = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * cpY + t * t * targetY;
            
            element.style.left = `${x}px`;
            element.style.top = `${y}px`;

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                resolve();
            }
        }
        
        element.style.zIndex = 1000; // Поверх всех элементов во время полета
        requestAnimationFrame(step);
    });
}

function moveItems(container, items) {
    // Эта функция отвечает за постоянное движение элементов
    const containerRect = container.getBoundingClientRect();
    
    items.forEach(item => {
        let currentX = parseFloat(item.dataset.currentX || item.offsetLeft);
        let currentY = parseFloat(item.dataset.currentY || item.offsetTop);
        let directionX = parseFloat(item.dataset.directionX || (Math.random() < 0.5 ? 1 : -1));
        let directionY = parseFloat(item.dataset.directionY || (Math.random() < 0.5 ? 1 : -1));

        // Отскок от горизонтальных границ
        if (currentX + item.offsetWidth > containerRect.width || currentX < 0) {
            directionX *= -1;
            // Корректировка, чтобы элемент не застрял
            currentX = Math.max(0, Math.min(currentX, containerRect.width - item.offsetWidth)); 
        }

        // Отскок от вертикальных границ
        if (currentY + item.offsetHeight > containerRect.height || currentY < 0) {
            directionY *= -1;
            currentY = Math.max(0, Math.min(currentY, containerRect.height - item.offsetHeight));
        }

        // Обновление позиции
        currentX += directionX;
        currentY += directionY;

        item.style.left = `${currentX}px`;
        item.style.top = `${currentY}px`;
        
        // Сохранение состояния
//         item.dataset.currentX = currentX;
//         item.dataset.currentY = currentY;
//         item.dataset.directionX = directionX;
//         item.dataset.directionY = directionY;
    });

     animationFrameId = requestAnimationFrame(() => moveItems(container, items));
}

export function startMovingAnimation(container, items) {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    // Устанавливаем начальные позиции элементов в контейнере
//     items.forEach(item => {
//         item.style.position = 'absolute';
//         item.style.left = `${Math.random() * (container.offsetWidth - item.offsetWidth)}px`;
//         item.style.top = `${Math.random() * (container.offsetHeight - item.offsetHeight)}px`;
//     });
    
    // Запускаем анимацию
    //moveItems(container, items);
}

export function stopMovingAnimation(container) {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
}