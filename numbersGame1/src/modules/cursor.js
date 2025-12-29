export function initHeartCursor() {
    document.addEventListener('mousemove', (e) => {
        createHeart(e.pageX, e.pageY);
    });
}

function createHeart(x, y) {
    const heart = document.createElement('div');
    heart.className = 'cursor-heart';
    
    // Случайный размер от 10 до 20 пикселей
    const size = Math.random() * 10 + 10;
    heart.style.width = `${size}px`;
    heart.style.height = `${size}px`;
    
    // Позиция
    heart.style.left = `${x}px`;
    heart.style.top = `${y}px`;
    
    // Случайное смещение по горизонтали для разлета
    const destinationX = (Math.random() - 0.5) * 100;
    const destinationY = (Math.random() - 0.5) * 100;
    heart.style.setProperty('--dest-x', `${destinationX}px`);
    heart.style.setProperty('--dest-y', `${destinationY}px`);

    document.body.appendChild(heart);

    // Удаляем элемент после завершения анимации (1 секунда)
    setTimeout(() => {
        heart.remove();
    }, 1000);
}