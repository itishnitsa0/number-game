export class Timer {
    constructor(onTick, onComplete) {
        this.onTick = onTick;
        this.onComplete = onComplete;
        this.intervalId = null;
        this.remainingSeconds = 0;
        this.startTime = 0;
        this.pausedTime = 0;
    }

    start(durationSeconds) {
        this.remainingSeconds = durationSeconds;
        this.startTime = Date.now();
        this.pausedTime = 0; 
        this.onTick(this.remainingSeconds); 
        this._run();
    }

    _run() {
        if (this.intervalId) return; 

        this.intervalId = setInterval(() => {
            const elapsedTime = Date.now() - this.startTime - this.pausedTime;
            const newRemaining = Math.max(0, this.remainingSeconds - Math.floor(elapsedTime / 1000));

            if (newRemaining !== this.currentDisplayedTime) {
                this.currentDisplayedTime = newRemaining;
                this.onTick(newRemaining);
            }

            if (newRemaining <= 0) {
                this.stop();
                this.onComplete();
            }
        }, 100); 
    }

    pause() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            // Сохраняем время, когда таймер был остановлен
            this.pauseStart = Date.now(); 
        }
    }

    resume() {
        if (!this.intervalId && this.remainingSeconds > 0) {
            // Увеличиваем общее время паузы
            this.pausedTime += Date.now() - this.pauseStart; 
            this._run();
        }
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            this.remainingSeconds = 0;
            this.onTick(0);
        }
    }

    isRunning() {
        return this.intervalId !== null;
    }
}