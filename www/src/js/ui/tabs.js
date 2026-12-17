import { updateProgress } from './progress.js';

/**
 * Switch between application tabs
 * @param {string} tab 
 * @param {HTMLElement} [btn] 
 */
export function switchTab(tab, btn) {
    document.querySelectorAll('section').forEach(s => s.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    const section = document.getElementById(`${tab}-section`);
    if (section) section.classList.remove('hidden');

    if (btn) {
        btn.classList.add('active');
    } else {
        const defaultBtn = document.querySelector(`.tab-btn[onclick*="'${tab}'"]`);
        // Note: With module refactor, we'll need to update how onclick works or use addEventListener
        if (defaultBtn) defaultBtn.classList.add('active');
    }

    if (tab === 'progress') {
        updateProgress();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
