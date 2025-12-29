export function createItemElement(content, type, level) {
    const itemEl = document.createElement('div');
    itemEl.textContent = content;
    itemEl.className = `item ${type}-item level-${level}`;
    itemEl.dataset.value = content;
    itemEl.dataset.type = type;

    // Стилизация для Level 3
    if (level === 3) {
        itemEl.style.position = 'static'; // В Level 3 они не двигаются изначально
    } else if (level === 2) {
        // Для Level 2 устанавливаем абсолютное позиционирование для анимации
        itemEl.style.position = 'absolute';
    }
    // Для Level 1 позиционирование остается по умолчанию (flex)

    return itemEl;
}

export function applyPalette(paletteName) {
    document.body.setAttribute('data-theme', paletteName);
}