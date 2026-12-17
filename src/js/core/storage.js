import { showToast } from '../utils/helpers.js';

export function loadData() {
    let workouts = [];
    let weights = [];
    try {
        const storedWorkouts = localStorage.getItem('workouts');
        if (storedWorkouts) workouts = JSON.parse(storedWorkouts);
    } catch (e) {
        console.error('Failed to read workouts from localStorage:', e);
    }

    try {
        const storedWeights = localStorage.getItem('weights');
        if (storedWeights) weights = JSON.parse(storedWeights);
    } catch (e) {
        console.error('Failed to read weights from localStorage:', e);
    }
    return { workouts, weights };
}

export function saveData(workouts, weights) {
    try {
        localStorage.setItem('workouts', JSON.stringify(workouts));
        localStorage.setItem('weights', JSON.stringify(weights));
        return true;
    } catch (e) {
        console.error('Failed to save data to localStorage:', e);
        showToast('Warning: Could not save data to local storage.', 'danger');
        return false;
    }
}
