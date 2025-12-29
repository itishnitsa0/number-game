import { createItemElement } from "./ui.js";
import {
  animateBezier,
  startMovingAnimation,
  stopMovingAnimation,
} from "./animations.js";
import { generateRandomInt } from "./utils.js";
const NUM_ITEMS = 10;
export class LevelManager {
  constructor(level, container, onTaskComplete, onWrong, hintEl, updateStatus) {
    this.level = level;
    this.container = container;
    this.onTaskComplete = onTaskComplete;
    this.onWrong = onWrong;
    this.hintEl = hintEl;
    this.updateStatus = updateStatus;
    this.items = [];
    this.expectedElements = [];
    this.nextExpectedValue = null;
    this.config = this._getLevelConfig(level);
    this.scorePerTask = this.config.score;
    this.penalty = this.config.penalty;

    /* Свойства для управления раундами */
    this.currentRound = 0; // Текущий раунд (счетчик для статистики)

    this.dropZones = [];
    this.level1Multiple = 0;
    this.selectedNumbers = []; // Массив для хранения выбранных правильных чисел
    this.selectedNumbersContainer = null; // Контейнер для отображения выбранных чисел
    this.level2AnimationId = null; // ID анимации для уровня 2
    this.sequenceFirstTerm = 0; // Первый член последовательности для уровня 2
    this.sequenceDifference = 0; // Разность последовательности для уровня 2
    this.sequenceNextIndex = 0; // Индекс следующего ожидаемого числа
    this.level1Input = null; // Поле ввода для уровня 1
  }

  _getLevelConfig(level) {
    switch (level) {
      case 1:
        return {
          score: 10,
          penalty: 5,
          hint: "Выберите числа, кратные указанному числу ИЛИ степени двойки, строго по возрастанию.",
          tooltip: `На этом уровне нужно выбирать числа, которые делятся на указанное число без остатка (кратные) ИЛИ являются степенями двойки (1, 2, 4, 8, 16, 32, 64...). Важно выбирать их строго по возрастанию - от меньшего к большему. Вы можете кликать по числам на экране или вводить их с клавиатуры в поле ввода.

Подсказки по делимости:
1) Последняя цифра — делится без остатка
2) Сумма всех цифр — делится без остатка
3) Последние две цифры — образуют число, которое делится без остатка
4) Последняя цифра — это 0 или 5
5) Должны выполняться правила для 2 и 3
6) Сложно! Удвоенная последняя цифра, вычтенная из оставшегося числа, должна делиться без остатка
7) Последние три цифры — образуют число, которое делится без остатка
8) Сумма всех цифр — делится без остатка
9) Начиная с 2^1, последние цифры повторяются в цикле, который состоит всего из четырёх чисел: 2, 4, 8, 6.`,
        };
      case 2:
        return {
          score: 20,
          penalty: 10,
          hint: "Выберите числа, которые продолжают арифметическую последовательность.",
          tooltip:
            "Арифметическая прогрессия — это последовательность чисел, где разница между любым последующим и предыдущим членом всегда остается постоянной. Эта постоянная разница называется шагом или разностью прогрессии (d).",
        };
      case 3:
        return {
          score: 30,
          penalty: 15,
          hint: "Перетащите числа и знаки в ряд, чтобы составить верное арифметическое выражение.",
          tooltip:
            "Используйте Drag and Drop (перетаскивание мышью) чтобы составить верное математическое выражение. Перетащите числа и знаки операций в специальные зоны. После составления выражения нажмите кнопку 'Проверить выражение'. Если выражение верное, вы получите очки и перейдете к следующему раунду.",
        };
      default:
        return {
          score: 0,
          penalty: 0,
          hint: "Неизвестный уровень.",
          tooltip: "",
        };
    }
  }

  start() {
    this.currentRound = 0; // Сбрасываем счетчик раундов при старте уровня
    this.hintEl.textContent = this.config.hint;
    this._updateTooltip();
    this._setupTask();

    if ((this.level === 1 || this.level === 2) && this.items.length > 0) {
      if (this.level === 2) {
        // Для уровня 2 включаем анимацию движения
        this._startLevel2Animation();
      } else {
        startMovingAnimation(this.container, this.items);
      }
    }
  }

  _updateTooltip() {
    const hintModalTitle = document.getElementById("hint-modal-title");
    const hintModalBody = document.getElementById("hint-modal-body");
    if (hintModalTitle) {
      hintModalTitle.textContent = `Подсказка уровня ${this.level}`;
    }
    if (hintModalBody) {
      hintModalBody.innerHTML = this._formatTooltip(this.config.tooltip);
    }
  }

  _formatTooltip(text) {
    return text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `<p>${line}</p>`)
      .join("");
  } 
  
  /* Генераторы заданий */
  _generateLevel1Task() {
    // Число-делитель меняется от раунда к раунду
    this.level1Multiple = generateRandomInt(2, 7);
    this.currentRound++;
    this.hintEl.textContent = `Выберите числа, кратные ${this.level1Multiple} ИЛИ степени двойки, строго по возрастанию. (Раунд ${this.currentRound})`;

    const allNumbers = new Set();
    const expected = [];
    const maxNum = 80; // Уменьшили максимальное число

    // Функция для проверки, является ли число степенью двойки
    const isPowerOfTwo = (n) => {
      if (n <= 0) return false;
      return (n & (n - 1)) === 0;
    };

    // Генерируем степени двойки до maxNum
    const powersOfTwo = [];
    for (let i = 0; i <= 10; i++) {
      const power = Math.pow(2, i);
      if (power <= maxNum) {
        powersOfTwo.push(power);
      }
    }

    // Генерируем кратные числа
    const multiples = [];
    for (let i = 2; i <= Math.floor(maxNum / this.level1Multiple); i++) {
      const multiple = this.level1Multiple * i;
      if (multiple <= maxNum) {
        multiples.push(multiple);
      }
    }

    const collections = [[...powersOfTwo], [...multiples]];

    const randomCollection =
      collections[Math.floor(Math.random() * collections.length)];

    // Объединяем кратные и степени двойки, убираем дубликаты

    // let validNumbers = this.currentRound == 2 ? [...new Set([...powersOfTwo])] : [...new Set([...multiples])];
    const validNumbers = [...new Set([...randomCollection])];

    // Выбираем 4-6 чисел из валидных
    const numExpected = generateRandomInt(4, 6);
    const shuffledValid = validNumbers.sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(numExpected, shuffledValid.length); i++) {
      const num = shuffledValid[i];
      if (!allNumbers.has(num)) {
        allNumbers.add(num);
        expected.push(num);
      }
    }

    // Генерируем остальные (не кратные и не степени двойки)
    while (allNumbers.size < NUM_ITEMS) {
      let num = generateRandomInt(1, maxNum);
      const isMultiple = num % this.level1Multiple === 0;
      const isPower = isPowerOfTwo(num);

      if (!allNumbers.has(num) && !isMultiple && !isPower) {
        allNumbers.add(num);
      }
    }

    const taskItems = Array.from(allNumbers).map((val) => ({
      type: "number",
      value: val,
    }));

    this.expectedElements = expected.sort((a, b) => a - b);
    this.nextExpectedValue = this.expectedElements[0];
    this.selectedNumbers = []; // Сбрасываем выбранные числа

    return taskItems.sort(() => Math.random() - 0.5);
  }

  _generateLevel2Task() {
    this.currentRound++;

    // Генерируем арифметическую последовательность
    // Формат: a, a+d, a+2d, a+3d, ...
    const firstTerm = generateRandomInt(1, 20); // Первый член последовательности
    const difference = generateRandomInt(2, 10); // Разность последовательности
    const sequenceLength = generateRandomInt(3, 4); // Количество чисел в начальной последовательности

    // Создаем начальную последовательность для показа
    const initialSequence = [];
    for (let i = 0; i < sequenceLength; i++) {
      initialSequence.push(firstTerm + i * difference);
    }

    // Определяем, сколько чисел нужно выбрать (продолжение последовательности)
    const numToSelect = generateRandomInt(2, 4);
    const expected = [];
    for (let i = sequenceLength; i < sequenceLength + numToSelect; i++) {
      expected.push(firstTerm + i * difference);
    }

    // Обновляем подсказку с показом начальной последовательности
    const sequenceStr = initialSequence.join(", ");
    this.hintEl.textContent = `Последовательность: ${sequenceStr}, ... Выберите следующие ${numToSelect} числа. (Раунд ${this.currentRound})`;

    // Сохраняем информацию о последовательности для проверки
    this.sequenceFirstTerm = firstTerm;
    this.sequenceDifference = difference;
    this.sequenceNextIndex = sequenceLength; // Индекс следующего ожидаемого числа

    const allNumbers = new Set();
    const maxNum = 100;

    // Добавляем ожидаемые числа
    expected.forEach((num) => {
      if (num <= maxNum) {
        allNumbers.add(num);
      }
    });

    // Добавляем числа из начальной последовательности (чтобы они тоже были в списке, но не выбирались)
    initialSequence.forEach((num) => {
      allNumbers.add(num);
    });

    // Генерируем остальные числа (не из последовательности)
    while (allNumbers.size < NUM_ITEMS) {
      let num = generateRandomInt(1, maxNum);
      // Проверяем, что число не является членом последовательности
      const isInSequence =
        (num - firstTerm) % difference === 0 &&
        num >= firstTerm &&
        num <= firstTerm + (sequenceLength + numToSelect + 2) * difference;

      if (!allNumbers.has(num) && !isInSequence) {
        allNumbers.add(num);
      }
    }

    const taskItems = Array.from(allNumbers).map((val) => ({
      type: "number",
      value: val,
    }));
    this.expectedElements = expected.sort((a, b) => a - b);
    this.nextExpectedValue = this.expectedElements[0];
    this.selectedNumbers = [];

    return taskItems.sort(() => Math.random() - 0.5);
  }

  _generateLevel3Task() {
    this.currentRound++;

    let n1, n2, n3, sign;
    const signs = ["+", "-", "*"];

    let success = false;
    while (!success) {
      n1 = generateRandomInt(1, 20);
      n2 = generateRandomInt(1, 20);
      sign = signs[generateRandomInt(0, signs.length - 1)];

      try {
        if (sign === "+") {
          n3 = n1 + n2;
        } else if (sign === "-") {
          n3 = n1 - n2;
          if (n3 <= 0) continue; // Результат должен быть положительным
        } else if (sign === "*") {
          n3 = n1 * n2;
        }

        if (n3 > 0 && n3 <= 100) {
          success = true;
        }
      } catch (e) {
        // Если ошибка, цикл сгенерирует новое выражение
      }
    }

    // Создаем массив всех элементов для выражения
    const allItems = [
      { type: "number", value: n1 },
      { type: "sign", value: sign },
      { type: "number", value: n2 },
      { type: "sign", value: "=" },
      { type: "number", value: n3 },
    ];

    // Добавляем случайные отвлекающие элементы (числа и знаки)
    while (allItems.length < NUM_ITEMS) {
      let type = Math.random() < 0.5 ? "number" : "sign";
      let value;
      if (type === "number") {
        value = generateRandomInt(1, 50);
        // Убедимся, что это не одно из чисел выражения
        if (value === n1 || value === n2 || value === n3) {
          continue;
        }
      } else {
        value = ["+", "-", "*", "/"][generateRandomInt(0, 3)];
        // Убедимся, что это не знак из выражения
        if (value === sign || value === "=") {
          continue;
        }
      }

      // Проверяем, чтобы элемент был уникален (не повторялся)
      const isDuplicate = allItems.some(
        (item) => item.type === type && item.value === value
      );

      if (!isDuplicate) {
        allItems.push({ type, value });
      }
    }

    this.expectedElements = [n1, sign, n2, "=", n3];
    this.hintEl.textContent = `${this.config.hint} (Раунд ${this.currentRound})`;

    return allItems.sort(() => Math.random() - 0.5);
  } 
  
  /* Настройка задачи */
  _setupTask() {
    // Останавливаем анимацию уровня 2 перед очисткой
    if (this.level2AnimationId) {
      cancelAnimationFrame(this.level2AnimationId);
      this.level2AnimationId = null;
    }

    this.container.innerHTML = "";
    this.items = [];
    this.container.classList.remove("level-3");
    this.expectedElements = [];
    this.dropZones = [];
    this.selectedNumbers = [];

    // Удаляем контейнер выбранных чисел при переходе на другой уровень
    if (this.selectedNumbersContainer && this.level !== 1 && this.level !== 2) {
      this.selectedNumbersContainer.remove();
      this.selectedNumbersContainer = null;
    }
    if (this.level1Input && this.level !== 1) {
      this.level1Input.parentElement?.remove();
      this.level1Input = null;
    }

    let taskItems = [];
    if (this.level === 1) {
      // Создаем контейнер для выбранных чисел (только для уровня 1)
      if (!this.selectedNumbersContainer) {
        this.selectedNumbersContainer = document.createElement("div");
        this.selectedNumbersContainer.className = "selected-numbers-container";
        this.selectedNumbersContainer.innerHTML =
          '<div class="selected-numbers-label">Выбранные числа:</div><div class="selected-numbers-list"></div>';
      }

      taskItems = this._generateLevel1Task();

      // Добавляем поле ввода для уровня 1
      if (!this.level1Input) {
        const inputWrap = document.createElement("div");
        inputWrap.className = "level1-input-wrap";
        inputWrap.innerHTML = `
                    <label class="level1-input-label">Введите число и нажмите Enter:</label>
                    <input type="number" class="level1-input" placeholder="Например, 12" />
                `;
        this.container.parentElement.appendChild(inputWrap);
        this.level1Input = inputWrap.querySelector(".level1-input");
        this.level1Input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            const value = Number(this.level1Input.value);
            if (Number.isNaN(value)) return;
            this._handleKeyboardInput(value);
            this.level1Input.value = "";
          }
        });
      }

      // Добавляем контейнер для выбранных чисел под полем ввода
      if (
        this.selectedNumbersContainer &&
        !this.container.parentElement.querySelector(
          ".selected-numbers-container"
        )
      ) {
        this.container.parentElement.appendChild(this.selectedNumbersContainer);
      }
    } else if (this.level === 2) {
      taskItems = this._generateLevel2Task();
      // Для уровня 2 создаем контейнер выбранных чисел
      if (!this.selectedNumbersContainer) {
        this.selectedNumbersContainer = document.createElement("div");
        this.selectedNumbersContainer.className = "selected-numbers-container";
        this.selectedNumbersContainer.innerHTML =
          '<div class="selected-numbers-label">Выбранные числа:</div><div class="selected-numbers-list"></div>';
      }
      if (
        this.selectedNumbersContainer &&
        !this.container.parentElement.querySelector(
          ".selected-numbers-container"
        )
      ) {
        this.container.parentElement.appendChild(this.selectedNumbersContainer);
      }
    } else if (this.level === 3) {
      taskItems = this._generateLevel3Task();
      this.container.classList.add("level-3");
    }

    if (taskItems.length === 0) {
      console.error(
        `Ошибка: LevelManager не смог сгенерировать задание для уровня ${this.level}.`
      );
      return;
    }

    taskItems.forEach((itemData) => {
      const itemEl = createItemElement(
        itemData.value,
        itemData.type,
        this.level
      );
      this.container.appendChild(itemEl);
      this.items.push(itemEl);

      if (this.level === 1) {
        itemEl.addEventListener("dblclick", (e) => {
          this._handleItemClick(itemEl, itemData);
        });
      } else if (this.level === 2) {
        itemEl.addEventListener("click", () =>
          this._handleItemClick(itemEl, itemData)
        );
      } else if (this.level === 3) {
        itemEl.setAttribute("draggable", true);
        itemEl.addEventListener("dragstart", (e) =>
          this._handleDragStart(e, itemEl)
        );
      }
    });

    if (this.level === 3) {
      this._setupLevel3DropZones();
    }
  }

  _handleKeyboardInput(val) {
    if (this.level !== 1) return;
    // Находим невыбранный элемент с нужным значением
    const itemEl = this.items.find(
      (el) =>
        el.dataset.type === "number" &&
        Number(el.dataset.value) === val &&
        !el.classList.contains("correct-selected")
    );
    if (!itemEl) {
      this.onWrong(this.penalty);
      return;
    }
    this._handleItemClick(itemEl, { value: val });
  } 
  
  /* Обработчики уровня */
  _handleItemClick(itemEl, itemData) {
    const val = itemData.value;
    let isCorrect = false;

    if (this.level === 1) {
      // Проверяем, является ли число кратным ИЛИ степенью двойки
      const isMultiple = val % this.level1Multiple === 0;
      const isPowerOfTwo = (n) => {
        if (n <= 0) return false;
        return (n & (n - 1)) === 0;
      };
      const isPower = isPowerOfTwo(val);
      const isNextInOrder = val === this.nextExpectedValue;

      // Число должно быть либо кратным, либо степенью двойки, и быть следующим в порядке
      if ((isMultiple || isPower) && isNextInOrder) {
        isCorrect = true;
      } else {
        isCorrect = false;
      }
    } else if (this.level === 2) {
      // Проверяем, является ли число следующим в арифметической последовательности
      const expectedValue =
        this.sequenceFirstTerm +
        this.sequenceNextIndex * this.sequenceDifference;
      const isNextInOrder = val === this.nextExpectedValue;

      // Число должно быть следующим ожидаемым и соответствовать формуле последовательности
      if (isNextInOrder && val === expectedValue) {
        isCorrect = true;
      } else {
        isCorrect = false;
      }
    }

    if (isCorrect) {
      const index = this.expectedElements.indexOf(val);
      if (index > -1) {
        this.expectedElements.splice(index, 1);
      }

      if (this.level === 1 || this.level === 2) {
        this.nextExpectedValue = this.expectedElements[0];
        // Добавляем число в список выбранных
        this.selectedNumbers.push(val);
        this._updateSelectedNumbersDisplay();

        // Подсвечиваем элемент вместо удаления
        itemEl.classList.add("correct-selected");
        itemEl.style.opacity = "0.6";
        itemEl.style.pointerEvents = "none";

        // Останавливаем анимацию движения для этого элемента
        if (this.level === 2 && itemEl.dataset.animationId) {
          cancelAnimationFrame(parseInt(itemEl.dataset.animationId));
        }

        // Небольшая анимация подсветки
        itemEl.style.transform = "scale(1.1)";
        setTimeout(() => {
          itemEl.style.transform = "scale(1)";
        }, 300);

        if (this.level === 2) {
          // Обновляем индекс следующего ожидаемого числа
          this.sequenceNextIndex++;
        }

        if (this.expectedElements.length === 0) {
          this.onTaskComplete(this.scorePerTask);
          // Автоматически запускаем следующий раунд
          setTimeout(() => {
            this._setupTask();
          }, 1000);
        }
      }
    } else {
      this.onWrong(this.penalty);
      animateBezier(itemEl, 500, "wrong");
    }
  }
  _setupLevel3DropZones() {
    this.dropZones = [];
    const zoneContainer = document.createElement("div");
    zoneContainer.className = "expression-zone";
    const totalZones = 5;
    for (let i = 0; i < totalZones; i++) {
      const isNumberZone = i === 0 || i === 2 || i === 4;
      const isSignZone = i === 1;
      const isEqualsZone = i === 3;
      const zone = document.createElement("div");
      zone.dataset.index = i;

      if (isNumberZone) {
        zone.className = "drop-zone number-zone";
      } else if (isSignZone) {
        zone.className = "drop-zone sign-zone";
      } else if (isEqualsZone) {
        zone.className = "drop-zone equals-zone";
        zone.textContent = "=";
        zone.dataset.value = "=";
      }
      if (isNumberZone || isSignZone) {
        zone.addEventListener("dragover", (e) => e.preventDefault());
        zone.addEventListener("drop", (e) => this._handleDrop(e, zone));
      }

      zoneContainer.appendChild(zone);
      this.dropZones.push(zone);
    }
    this.container.appendChild(zoneContainer);
    const checkBtn = document.createElement("button");
    checkBtn.textContent = "Проверить выражение";
    checkBtn.className = "check-expression-btn btn";
    checkBtn.addEventListener("click", () => this._checkLevel3());
    this.container.appendChild(checkBtn);
  }
  _handleDragStart(e, itemEl) {
    e.dataTransfer.setData("text/plain", itemEl.dataset.value);
    e.dataTransfer.setData("text/type", itemEl.dataset.type);
    setTimeout(() => itemEl.classList.add("dragging"), 0);
  }
  _handleDrop(e, zone) {
    e.preventDefault();
    const value = e.dataTransfer.getData("text/plain");
    const type = e.dataTransfer.getData("text/type");
    const isNumberTarget = zone.classList.contains("number-zone");
    const isSignTarget = zone.classList.contains("sign-zone");

    if (
      (type === "number" && isNumberTarget) ||
      (type === "sign" && isSignTarget && value !== "=")
    ) {
      if (zone.firstChild) {
        const oldItem = zone.firstChild;
        this.container.appendChild(oldItem);
        oldItem.classList.remove("dragging");
        oldItem.style.position = "static";
      }
      const draggedEl = document.querySelector(".dragging");
      if (draggedEl) {
        zone.appendChild(draggedEl);
        draggedEl.classList.remove("dragging");
        draggedEl.style.position = "static";
      }
    }
  }
  _checkLevel3() {
    const expression = [];
    let isValid = true;
    const requiredIndices = [0, 1, 2, 4];
    requiredIndices.forEach((i) => {
      const zone = this.dropZones[i];
      if (zone.firstChild) {
        expression.push(zone.firstChild.dataset.value);
      } else if (i === 3) {
        expression.push("=");
      } else {
        isValid = false;
      }
    });
    if (!isValid || expression.length !== 4) {
      alert(
        "Заполните все числовые и знаковые ячейки (N S N = R) для проверки."
      );
      return;
    }

    const n1 = expression[0];
    const sign = expression[1];
    const n2 = expression[2];
    const resultValue = Number(expression[3]);
    let calculatedResult;

    try {
      if (sign === "/") {
        calculatedResult = Number(eval(`${n1}/${n2}`).toFixed(1));
      } else {
        calculatedResult = eval(`${n1}${sign}${n2}`);
      }
    } catch (e) {
      this.onWrong(this.penalty);
      alert("Ошибка в выражении. Попробуйте еще раз.");
      return;
    }

    if (calculatedResult === resultValue) {
      this.onTaskComplete(this.scorePerTask);
      // Автоматически запускаем следующий раунд
      this._setupTask();
    } else {
      this.onWrong(this.penalty);
      alert(
        `Неверно! Результат выражения: ${calculatedResult}. Вы ввели: ${resultValue}.`
      );
    }
  }

  _updateSelectedNumbersDisplay() {
    if (
      this.selectedNumbersContainer &&
      (this.level === 1 || this.level === 2)
    ) {
      const listEl = this.selectedNumbersContainer.querySelector(
        ".selected-numbers-list"
      );
      if (listEl) {
        // Сортируем выбранные числа по возрастанию для отображения
        const sorted = [...this.selectedNumbers].sort((a, b) => a - b);
        listEl.innerHTML = sorted
          .map((num) => `<span class="selected-number-badge">${num}</span>`)
          .join("");
      }
    }
  }

  _startLevel2Animation() {
    // Останавливаем предыдущую анимацию, если есть
    if (this.level2AnimationId) {
      cancelAnimationFrame(this.level2AnimationId);
    }

    const container = this.container;
    const containerRect = container.getBoundingClientRect();
    let lastTime = performance.now();

    // Инициализируем позиции и направления для каждого элемента
    this.items.forEach((item, index) => {
      // Сбрасываем инициализацию для новых элементов
      if (item.classList.contains("correct-selected")) {
        return; // Пропускаем уже выбранные элементы
      }

      // Устанавливаем абсолютное позиционирование
      item.style.position = "absolute";

      // Случайная начальная позиция
      const startX =
        Math.random() *
        Math.max(0, containerRect.width - item.offsetWidth - 20);
      const startY =
        Math.random() *
        Math.max(0, containerRect.height - item.offsetHeight - 20);

      item.style.left = `${startX}px`;
      item.style.top = `${startY}px`;

      // Случайное направление и скорость
      item.dataset.currentX = startX;
      item.dataset.currentY = startY;
      item.dataset.directionX =
        (Math.random() < 0.5 ? 1 : -1) * (1 + Math.random());
      item.dataset.directionY =
        (Math.random() < 0.5 ? 1 : -1) * (1 + Math.random());
      item.dataset.initialized = "true";
    });

    // Функция анимации движения
    const animate = () => {
      if (this.level !== 2) {
        return; // Прекращаем анимацию, если уровень изменился
      }

      const currentRect = container.getBoundingClientRect();

      this.items.forEach((item) => {
        // Пропускаем уже выбранные элементы
        if (item.classList.contains("correct-selected")) {
          return;
        }

        let currentX = parseFloat(item.dataset.currentX || item.style.left);
        let currentY = parseFloat(item.dataset.currentY || item.style.top);
        let directionX = parseFloat(item.dataset.directionX);
        let directionY = parseFloat(item.dataset.directionY);

        // Обновляем позицию
        currentX += directionX;
        currentY += directionY;

        // Отскок от границ
        if (currentX + item.offsetWidth > currentRect.width || currentX < 0) {
          directionX *= -1;
          currentX = Math.max(
            0,
            Math.min(currentX, currentRect.width - item.offsetWidth)
          );
        }

        if (currentY + item.offsetHeight > currentRect.height || currentY < 0) {
          directionY *= -1;
          currentY = Math.max(
            0,
            Math.min(currentY, currentRect.height - item.offsetHeight)
          );
        }

        // Сохраняем состояние
        item.dataset.currentX = currentX;
        item.dataset.currentY = currentY;
        item.dataset.directionX = directionX;
        item.dataset.directionY = directionY;

        // Применяем позицию
        item.style.left = `${currentX}px`;
        item.style.top = `${currentY}px`;
      });

      this.level2AnimationId = requestAnimationFrame(animate);
    };

    animate(performance.now());
  }

  stop() {
    // Останавливаем анимацию уровня 2
    if (this.level2AnimationId) {
      cancelAnimationFrame(this.level2AnimationId);
      this.level2AnimationId = null;
    }

    this.container.innerHTML = "";
    this.items = [];
    this.container.classList.remove("level-3");
    if (this.selectedNumbersContainer) {
      this.selectedNumbersContainer.remove();
      this.selectedNumbersContainer = null;
    }
    if (this.level1Input) {
      this.level1Input.parentElement?.remove();
      this.level1Input = null;
    }
    stopMovingAnimation(this.container);
  }
}
