import { state } from '../core/state.js';
import { showToast } from '../utils/helpers.js';

function getCapacitorPlugins() {
    const cap = window.Capacitor;
    const isNative = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
    const Filesystem = cap?.Plugins?.Filesystem;
    const Share = cap?.Plugins?.Share;
    return { isNative, Filesystem, Share };
}

export async function exportJSON() {
    try {
        const data = {
            version: 3,
            exportDate: new Date().toISOString(),
            workouts: state.workouts,
            weights: state.weights
        };

        const fileName = `gym-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
        const jsonText = JSON.stringify(data, null, 2);
        const { isNative, Filesystem, Share } = getCapacitorPlugins();

        if (isNative && Filesystem && Share) {
            const writeResult = await Filesystem.writeFile({
                path: fileName,
                data: jsonText,
                directory: 'CACHE',
                encoding: 'utf8'
            });

            await Share.share({
                title: 'Gym Tracker Backup',
                text: 'Gym Tracker backup JSON file',
                url: writeResult.uri,
                dialogTitle: 'Share backup file'
            });

            showToast('Backup ready to share!', 'success');
            return;
        }

        const blob = new Blob([jsonText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Backup exported successfully!', 'success');
    } catch (e) {
        if (String(e?.message || e).toLowerCase().includes('cancel')) {
            showToast('Share cancelled.', 'info');
            return;
        }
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