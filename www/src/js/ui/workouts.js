import { state } from '../core/state.js';
import { showToast, formatExerciseName, escapeHtml } from '../utils/helpers.js';
import { switchTab } from './tabs.js';

export function initWorkouts() {
    const exerciseInput = document.getElementById('exercise');
    if (exerciseInput) {
        exerciseInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase().trim();
            const lastWorkout = state.workouts.find(w => w.exercise.toLowerCase().trim() === val);
            if (lastWorkout) {
                const wWeight = document.getElementById('w-weight');
                const wReps = document.getElementById('w-reps');
                if (wWeight) wWeight.value = lastWorkout.weight;
                if (wReps) wReps.value = lastWorkout.reps;
            }
        });
    }

    const workoutForm = document.getElementById('workout-form');
    if (workoutForm) {
        workoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const rawName = document.getElementById('exercise').value;
            const exerciseName = formatExerciseName(rawName);
            const wWeight = document.getElementById('w-weight');
            const wReps = document.getElementById('w-reps');
            
            const workout = {
                id: Date.now(),
                exercise: exerciseName,
                weight: parseFloat(wWeight.value),
                reps: parseInt(wReps.value),
                date: new Date().toLocaleDateString()
            };
            state.addWorkout(workout);
            e.target.reset();
            showToast(`Logged ${exerciseName} successfully!`, 'success');
        });
    }

    const weightForm = document.getElementById('weight-form');
    if (weightForm) {
        weightForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const bodyWeightInput = document.getElementById('body-weight');
            const entry = {
                id: Date.now(),
                weight: parseFloat(bodyWeightInput.value),
                date: new Date().toLocaleDateString()
            };
            state.addWeight(entry);
            e.target.reset();
            showToast('Body weight logged successfully!', 'success');
        });
    }
}

export function deleteItem(id, type) {
    const itemType = type === 'workout' ? 'workout' : 'body weight';
    if (!confirm(`Are you sure you want to delete this ${itemType} entry?`)) return;
    
    if (type === 'workout') {
        state.deleteWorkout(id);
        showToast('Workout entry deleted', 'danger');
    } else {
        state.deleteWeight(id);
        showToast('Weight entry deleted', 'danger');
    }
}

export function repeatWorkout(weight, reps, exercise) {
    const exerciseEl = document.getElementById('exercise');
    const wWeightEl = document.getElementById('w-weight');
    const wRepsEl = document.getElementById('w-reps');

    if (exerciseEl) exerciseEl.value = exercise;
    if (wWeightEl) wWeightEl.value = weight;
    if (wRepsEl) wRepsEl.value = reps;
    
    switchTab('workout');
    showToast(`Loaded ${exercise} (${weight}kg x ${reps})`, 'success');
}

export function renderLists() {
    const wList = document.getElementById('workout-list');
    if (wList) {
        if (state.workouts.length === 0) {
            wList.innerHTML = `<div class="empty-state" style="position:relative; height:auto; padding:2rem;">No workouts logged yet. Add your first workout above!</div>`;
        } else {
            wList.innerHTML = state.workouts.map(w => {
                const has1RM = w.reps >= 1 && w.reps <= 12;
                const est1RM = has1RM ? Math.round((w.weight * (1 + w.reps / 30)) * 10) / 10 : null;
                const escapedExercise = escapeHtml(w.exercise);
                const safeExerciseStr = escapedExercise.replace(/'/g, "\\'");
                return `
                    <li class="history-item">
                        <div class="item-info">
                            <div>${escapedExercise}</div>
                            <div>${w.weight} kg x ${w.reps} reps${has1RM ? ` (1RM: ${est1RM}kg)` : ''} | ${w.date}</div>
                        </div>
                        <div class="item-actions">
                            <button class="repeat-btn" data-repeat-weight="${w.weight}" data-repeat-reps="${w.reps}" data-repeat-exercise="${safeExerciseStr}" title="Quick Repeat">Repeat</button>
                            <button class="delete-btn" data-delete-id="${w.id}" data-delete-type="workout" title="Delete">&times;</button>
                        </div>
                    </li>
                `;
            }).join('');
        }
    }

    const weightList = document.getElementById('weight-list');
    if (weightList) {
        if (state.weights.length === 0) {
            weightList.innerHTML = `<div class="empty-state" style="position:relative; height:auto; padding:2rem;">No body weight entries yet.</div>`;
        } else {
            weightList.innerHTML = state.weights.map(w => `
                <li class="history-item">
                    <div class="item-info">
                        <div>${w.weight} kg</div>
                        <div>${w.date}</div>
                    </div>
                    <div class="item-actions">
                        <button class="delete-btn" data-delete-id="${w.id}" data-delete-type="weight" title="Delete">&times;</button>
                    </div>
                </li>
            `).join('');
        }
    }

    // Update Exercise Select (with normalized unique exercises)
    const select = document.getElementById('exercise-select');
    const suggestions = document.getElementById('exercise-suggestions');
    
    const exerciseMap = new Map();
    state.workouts.forEach(w => {
        const canonical = formatExerciseName(w.exercise);
        if (canonical && !exerciseMap.has(canonical.toLowerCase())) {
            exerciseMap.set(canonical.toLowerCase(), canonical);
        }
    });
    const exercises = Array.from(exerciseMap.values()).sort();
    
    if (select) {
        const currentVal = select.value;
        select.innerHTML = '<option value="">Select an exercise</option>' + 
            exercises.map(e => `<option value="${e}" ${e.toLowerCase() === currentVal.toLowerCase() ? 'selected' : ''}>${escapeHtml(e)}</option>`).join('');
    }

    if (suggestions) {
        suggestions.innerHTML = exercises.map(e => `<option value="${e}">`).join('');
    }
}
