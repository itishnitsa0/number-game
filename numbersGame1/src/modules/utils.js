export function generateRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function initHeartCursor() {
    let lastX = 0;
    let lastY = 0;

    document.addEventListener('mousemove', (e) => {
        const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        if (dist < 15) return; 

        lastX = e.clientX;
        lastY = e.clientY;

        const heart = document.createElement('div');
        heart.className = 'cursor-heart';
        
        // Настройки разлета
        heart.style.setProperty('--dx', (Math.random() - 0.5) * 80 + 'px');
        heart.style.setProperty('--dy', (Math.random() - 0.5) * 80 + 'px');
        // Случайный поворот
        heart.style.setProperty('--r', (Math.random() - 0.5) * 90 + 'deg');
        
        heart.style.left = (e.clientX + window.scrollX) + 'px';
        heart.style.top = (e.clientY + window.scrollY) + 'px';
        
        document.body.appendChild(heart);
        setTimeout(() => heart.remove(), 800);
    });
}