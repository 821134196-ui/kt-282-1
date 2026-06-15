import { dataLoader } from './data.js';

export const SEASONS = ['spring', 'summer', 'fall', 'winter'];
export const SEASON_NAMES = {
    spring: '春',
    summer: '夏',
    fall: '秋',
    winter: '冬'
};
export const DAYS_PER_SEASON = 30;

export class TimeSystem {
    constructor() {
        this.year = 1;
        this.day = 1;
        this.seasonIndex = 0;
        this.hour = 6;
        this.minute = 0;
    }

    get season() {
        return SEASONS[this.seasonIndex];
    }

    get seasonName() {
        return SEASON_NAMES[this.season];
    }

    get dayOfSeason() {
        return this.day;
    }

    get dateString() {
        return `${this.seasonName} 第${this.day}天`;
    }

    get timeString() {
        return `${this.hour}:${this.minute.toString().padStart(2, '0')}`;
    }

    isLastDayOfSeason() {
        return this.day >= DAYS_PER_SEASON;
    }

    advanceTime(minutes = 30) {
        this.minute += minutes;
        while (this.minute >= 60) {
            this.minute -= 60;
            this.hour++;
        }
    }

    nextDay() {
        this.day++;
        this.hour = 6;
        this.minute = 0;

        if (this.day > DAYS_PER_SEASON) {
            this.day = 1;
            this.seasonIndex++;
            if (this.seasonIndex >= SEASONS.length) {
                this.seasonIndex = 0;
                this.year++;
            }
            return { seasonChanged: true, newSeason: this.season };
        }
        return { seasonChanged: false, newSeason: null };
    }

    toJSON() {
        return {
            year: this.year,
            day: this.day,
            seasonIndex: this.seasonIndex,
            hour: this.hour,
            minute: this.minute
        };
    }

    static fromJSON(data) {
        const t = new TimeSystem();
        Object.assign(t, data);
        return t;
    }
}

export class WeatherSystem {
    constructor() {
        this.currentWeather = null;
        this.nextWeather = null;
        this.currentDisaster = null;
    }

    rollWeather(season) {
        const weatherData = dataLoader.events.weather;
        const available = Object.values(weatherData).filter(w => {
            if (w.onlySeasons) return w.onlySeasons.includes(season);
            return true;
        });

        const totalWeight = available.reduce((sum, w) => sum + w.weight, 0);
        let roll = Math.random() * totalWeight;

        for (const w of available) {
            roll -= w.weight;
            if (roll <= 0) {
                this.currentWeather = w;
                return w;
            }
        }
        this.currentWeather = available[0];
        return this.currentWeather;
    }

    rollNextWeather(season) {
        const weatherData = dataLoader.events.weather;
        const available = Object.values(weatherData).filter(w => {
            if (w.onlySeasons) return w.onlySeasons.includes(season);
            return true;
        });

        const totalWeight = available.reduce((sum, w) => sum + w.weight, 0);
        let roll = Math.random() * totalWeight;

        for (const w of available) {
            roll -= w.weight;
            if (roll <= 0) {
                this.nextWeather = w;
                return w;
            }
        }
        return null;
    }

    rollDisaster() {
        const disasterData = dataLoader.events.disasters;
        const roll = Math.random() * 100;
        if (roll < 3) {
            const disasters = Object.values(disasterData);
            this.currentDisaster = disasters[Math.floor(Math.random() * disasters.length)];
            return this.currentDisaster;
        }
        this.currentDisaster = null;
        return null;
    }

    getTodayFestival(season, day) {
        const festivals = dataLoader.events.festivals;
        return festivals.find(f => f.season === season && f.day === day) || null;
    }

    getRandomEvent(season) {
        const events = dataLoader.events.random_events.filter(e => {
            if (e.seasons) return e.seasons.includes(season);
            return true;
        });

        const roll = Math.random() * 100;
        if (roll > 25) return null;

        const totalWeight = events.reduce((sum, e) => sum + (e.weight || 1), 0);
        let r = Math.random() * totalWeight;

        for (const e of events) {
            r -= (e.weight || 1);
            if (r <= 0) return e;
        }
        return null;
    }

    toJSON() {
        return {
            currentWeather: this.currentWeather ? this.currentWeather.id : null,
            nextWeather: this.nextWeather ? this.nextWeather.id : null,
            currentDisaster: this.currentDisaster ? this.currentDisaster.id : null
        };
    }

    static fromJSON(data) {
        const ws = new WeatherSystem();
        if (data.currentWeather) {
            ws.currentWeather = dataLoader.events.weather[data.currentWeather];
        }
        if (data.nextWeather) {
            ws.nextWeather = dataLoader.events.weather[data.nextWeather];
        }
        if (data.currentDisaster) {
            ws.currentDisaster = dataLoader.events.disasters[data.currentDisaster];
        }
        return ws;
    }
}
