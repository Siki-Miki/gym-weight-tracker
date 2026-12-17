import { state } from '../core/state.js';
import { showToast } from '../utils/helpers.js';

export function exportJSON() {
    try {
        const data = {
            version: 3,
            exportDate: new Date().toISOString(),
            workouts: state.workouts,
            weights: state.weights
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gym-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Backup exported successfully!', 'success');
    } catch (e) {
        console.error('Export failed:', e);
        showToast('Failed to export backup.', 'danger');
    }
}

export function importJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!confirm('Importing a backup will overwrite your current data. Do you want to continue?')) {
        event.target.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const json = JSON.parse(e.target.result);
            if (json && Array.isArray(json.workouts) && Array.isArray(json.weights)) {
                state.setWorkouts(json.workouts);
                state.setWeights(json.weights);
                showToast('Backup imported successfully!', 'success');
            } else {
                throw new Error('Invalid backup file structure.');
            }
        } catch (err) {
            console.error('Import failed:', err);
            showToast('Import failed: Invalid file format.', 'danger');
        }
        event.target.value = '';
    };
    reader.readAsText(file);
}
