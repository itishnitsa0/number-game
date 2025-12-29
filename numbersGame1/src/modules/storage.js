export class Storage {
    constructor(key) {
        this.key = key;
    }

    getAllResults() {
        const raw = localStorage.getItem(this.key);
        try {
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            console.error("Error parsing storage data:", e);
            return [];
        }
    }

    addResult(result) {
        const results = this.getAllResults();
        results.push(result);
        // Сортируем по очкам (от большего к меньшему)
        results.sort((a, b) => b.score - a.score); 
        // Ограничиваем количество рекордов (например, до 10)
        const limitedResults = results.slice(0, 10); 
        localStorage.setItem(this.key, JSON.stringify(limitedResults));
    }
    
    clearAll() {
        localStorage.removeItem(this.key);
    }
}