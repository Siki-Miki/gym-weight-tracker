import { loadData, saveData } from './storage.js';

class AppState {
    constructor() {
        const data = loadData();
        this.workouts = data.workouts;
        this.weights = data.weights;
        this.listeners = [];
    }

    subscribe(listener) {
        this.listeners.push(listener);
    }

    notify() {
        this.listeners.forEach(listener => listener(this));
    }

    setWorkouts(workouts) {
        this.workouts = workouts;
        this.persist();
    }

    setWeights(weights) {
        this.weights = weights;
        this.persist();
    }

    addWorkout(workout) {
        this.workouts.unshift(workout);
        this.persist();
    }

    addWeight(entry) {
        this.weights.unshift(entry);
        this.persist();
    }

    deleteWorkout(id) {
        this.workouts = this.workouts.filter(w => w.id !== id);
        this.persist();
    }

    deleteWeight(id) {
        this.weights = this.weights.filter(w => w.id !== id);
        this.persist();
    }

    persist() {
        saveData(this.workouts, this.weights);
        this.notify();
    }
}

export const state = new AppState();
