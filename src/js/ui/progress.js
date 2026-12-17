import { state } from '../core/state.js';

let weightChart = null;
let workoutChart = null;
const isChartAvailable = typeof Chart !== 'undefined';

function getSessionData(exerciseName) {
    if (!exerciseName) return [];
    const exWorkouts = state.workouts.filter(w => w.exercise.toLowerCase().trim() === exerciseName.toLowerCase().trim());
    
    const sessionMap = new Map();
    exWorkouts.forEach(w => {
        if (!sessionMap.has(w.date)) {
            sessionMap.set(w.date, {
                date: w.date,
                sets: [],
                timestamp: w.id
            });
        }
        const sess = sessionMap.get(w.date);
        sess.sets.push(w);
        if (w.id < sess.timestamp) {
            sess.timestamp = w.id;
        }
    });

    const sessions = Array.from(sessionMap.values()).sort((a, b) => a.timestamp - b.timestamp);

    sessions.forEach((session, index) => {
        let sessionVolume = 0;
        let best1RM = 0;
        let maxWeight = 0;

        session.sets.forEach(s => {
            sessionVolume += (s.weight * s.reps);
            if (s.weight > maxWeight) maxWeight = s.weight;
            if (s.reps >= 1 && s.reps <= 12) {
                const e1rm = s.weight * (1 + s.reps / 30);
                if (e1rm > best1RM) best1RM = e1rm;
            }
        });

        session.volume = sessionVolume;
        session.best1RM = Math.round(best1RM * 10) / 10;
        session.maxWeight = maxWeight;
        session.primaryMetric = session.best1RM > 0 ? session.best1RM : session.maxWeight;

        if (index > 0) {
            const prev = sessions[index - 1];
            session.delta1RM = Math.round((session.primaryMetric - prev.primaryMetric) * 10) / 10;
            session.deltaVolume = session.volume - prev.volume;
            session.deltaPct = prev.primaryMetric > 0 ? Math.round(((session.primaryMetric - prev.primaryMetric) / prev.primaryMetric) * 100 * 10) / 10 : 0;
        } else {
            session.delta1RM = 0;
            session.deltaVolume = 0;
            session.deltaPct = 0;
        }
    });

    return sessions;
}

export function updateProgress() {
    const statCurrentWeight = document.getElementById('stat-current-weight');
    const statWorkoutCount = document.getElementById('stat-workout-count');
    const statBest1RM = document.getElementById('stat-best-1rm');
    const statTotalVolume = document.getElementById('stat-total-volume');

    if (statCurrentWeight) {
        statCurrentWeight.innerText = state.weights.length > 0 ? `${state.weights[0].weight} kg` : '--';
    }
    
    const exerciseSelect = document.getElementById('exercise-select');
    const exercise = exerciseSelect ? exerciseSelect.value : '';
    
    let best1RM = 0;
    let totalVol = 0;
    let totalSessionsCount = 0;

    if (exercise) {
        const sessions = getSessionData(exercise);
        totalSessionsCount = sessions.length;
        sessions.forEach(s => {
            totalVol += s.volume;
            if (s.primaryMetric > best1RM) best1RM = s.primaryMetric;
        });
    } else {
        const globalSessionMap = new Map();
        state.workouts.forEach(w => {
            const key = `${w.exercise.toLowerCase().trim()}_${w.date}`;
            globalSessionMap.set(key, true);
            totalVol += (w.weight * w.reps);
            if (w.reps >= 1 && w.reps <= 12) {
                const e1rm = w.weight * (1 + w.reps / 30);
                if (e1rm > best1RM) best1RM = e1rm;
            } else {
                if (w.weight > best1RM) best1RM = w.weight;
            }
        });
        totalSessionsCount = globalSessionMap.size;
    }

    if (statWorkoutCount) statWorkoutCount.innerText = totalSessionsCount;
    if (statBest1RM) statBest1RM.innerText = best1RM > 0 ? `${Math.round(best1RM * 10) / 10} kg` : '--';
    if (statTotalVolume) statTotalVolume.innerText = totalVol > 0 ? `${totalVol.toLocaleString()} kg` : '--';

    updateWeightChart();
    updateWorkoutChart();
}

function updateWeightChart() {
    const msgEl = document.getElementById('weight-chart-message');
    const ctx = document.getElementById('weightChart');
    if (!isChartAvailable) {
        if (msgEl) {
            msgEl.innerText = '📊 Chart.js not found for offline rendering.';
            msgEl.classList.remove('hidden');
        }
        return;
    }

    if (!ctx) return;
    const data = [...state.weights].reverse();

    if (data.length === 0) {
        if (weightChart) {
            weightChart.destroy();
            weightChart = null;
        }
        if (msgEl) {
            msgEl.innerText = 'No body weight history logged yet.';
            msgEl.classList.remove('hidden');
        }
        return;
    }

    if (msgEl) msgEl.classList.add('hidden');
    if (weightChart) weightChart.destroy();
    
    weightChart = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: data.map(d => d.date),
            datasets: [{
                label: 'Body Weight (kg)',
                data: data.map(d => d.weight),
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                fill: true,
                tension: 0.3,
                pointBackgroundColor: '#3b82f6',
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            devicePixelRatio: 2,
            layout: { padding: { bottom: 10, left: 10, right: 20, top: 10 } },
            scales: {
                y: { 
                    grid: { color: 'rgba(148, 163, 184, 0.1)' }, 
                    ticks: { color: '#cbd5e1', font: { size: 11 } } 
                },
                x: { 
                    grid: { display: false }, 
                    ticks: { 
                        color: '#cbd5e1', 
                        font: { size: 10 },
                        maxRotation: 45,
                        minRotation: 45,
                        autoSkip: true,
                        maxTicksLimit: 10
                    } 
                }
            },
            plugins: { 
                legend: { labels: { color: '#f8fafc', font: { size: 13, weight: 'bold' } } },
                tooltip: { backgroundColor: '#1e293b', titleColor: '#f8fafc', bodyColor: '#f8fafc', borderColor: 'rgba(148,163,184,0.2)', borderWidth: 1 }
            }
        }
    });
}

function updateWorkoutChart() {
    const msgEl = document.getElementById('workout-chart-message');
    const exerciseSelect = document.getElementById('exercise-select');
    const exercise = exerciseSelect ? exerciseSelect.value.trim() : '';
    const ctx = document.getElementById('workoutChart');
    const breakdownContainer = document.getElementById('session-breakdown-container');
    const breakdownList = document.getElementById('session-breakdown-list');
    
    if (!isChartAvailable) {
        if (msgEl) {
            msgEl.innerText = '📊 Chart.js not found for offline rendering.';
            msgEl.classList.remove('hidden');
        }
        if (breakdownContainer) breakdownContainer.classList.add('hidden');
        return;
    }

    if (!ctx) return;
    
    if (!exercise) {
        if (workoutChart) {
            workoutChart.destroy();
            workoutChart = null;
        }
        if (msgEl) {
            msgEl.innerText = 'Select an exercise above to view session-to-session progress.';
            msgEl.classList.remove('hidden');
        }
        if (breakdownContainer) breakdownContainer.classList.add('hidden');
        return;
    }

    const sessions = getSessionData(exercise);
    
    if (sessions.length === 0) {
        if (workoutChart) {
            workoutChart.destroy();
            workoutChart = null;
        }
        if (msgEl) {
            msgEl.innerText = `No workout sessions for "${exercise}" yet.`;
            msgEl.classList.remove('hidden');
        }
        if (breakdownContainer) breakdownContainer.classList.add('hidden');
        return;
    }

    if (msgEl) msgEl.classList.add('hidden');
    if (breakdownContainer) breakdownContainer.classList.remove('hidden');

    if (breakdownList) {
        const revSessions = [...sessions].reverse();
        breakdownList.innerHTML = revSessions.map((s, idx) => {
            const actualIdx = sessions.length - 1 - idx;
            const deltaStr = actualIdx > 0 ? ` | Delta: <span style="color: ${s.delta1RM >= 0 ? 'var(--accent)' : 'var(--danger)'};">${s.delta1RM >= 0 ? '+' : ''}${s.delta1RM} kg (${s.deltaPct >= 0 ? '+' : ''}${s.deltaPct}%)</span>` : ' (First session)';
            const volumeDeltaStr = actualIdx > 0 ? ` (Vol Delta: ${s.deltaVolume >= 0 ? '+' : ''}${s.deltaVolume.toLocaleString()} kg)` : '';
            const setsDesc = s.sets.map(st => `${st.weight}kg x ${st.reps}`).join(', ');
            return `
                <li class="history-item" style="flex-direction: column; align-items: flex-start; gap: 0.4rem;">
                    <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
                        <div style="font-weight: 700; color: var(--primary);">${s.date}</div>
                        <div style="font-size: 0.85rem; font-weight: 600;">Best Metric: ${s.primaryMetric} kg${deltaStr}</div>
                    </div>
                    <div style="font-size: 0.825rem; color: var(--text-muted);">
                        Volume: <strong>${s.volume.toLocaleString()} kg</strong>${volumeDeltaStr} | Sets: ${setsDesc}
                    </div>
                </li>
            `;
        }).join('');
    }
    
    if (workoutChart) workoutChart.destroy();
    
    workoutChart = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: sessions.map(s => s.date),
            datasets: [{
                label: `${exercise} (Session Best Est. 1RM / Max Weight)`,
                data: sessions.map(s => s.primaryMetric),
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                fill: true,
                tension: 0.3,
                pointBackgroundColor: '#10b981',
                pointRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            devicePixelRatio: 2,
            layout: { padding: { bottom: 10, left: 10, right: 20, top: 10 } },
            scales: {
                y: { 
                    grid: { color: 'rgba(148, 163, 184, 0.1)' }, 
                    ticks: { color: '#cbd5e1', font: { size: 11 } } 
                },
                x: { 
                    grid: { display: false }, 
                    ticks: { 
                        color: '#cbd5e1', 
                        font: { size: 11 },
                        maxRotation: 45,
                        minRotation: 45,
                        autoSkip: true,
                        maxTicksLimit: 10
                    } 
                }
            },
            plugins: { 
                legend: { labels: { color: '#f8fafc', font: { size: 13, weight: 'bold' } } },
                tooltip: { 
                    backgroundColor: '#1e293b', 
                    titleColor: '#f8fafc', 
                    bodyColor: '#f8fafc',
                    borderColor: 'rgba(148,163,184,0.2)',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            const s = sessions[context.dataIndex];
                            const lines = [
                                `Session Best Metric: ${s.primaryMetric} kg`,
                                `Total Volume: ${s.volume.toLocaleString()} kg`,
                                `Sets: ${s.sets.map(st => `${st.weight}kg x ${st.reps}`).join(', ')}`
                            ];
                            if (context.dataIndex > 0) {
                                lines.push(`Delta vs Prev: ${s.delta1RM >= 0 ? '+' : ''}${s.delta1RM} kg (${s.deltaPct >= 0 ? '+' : ''}${s.deltaPct}%)`);
                            }
                            return lines;
                        }
                    }
                }
            }
        }
    });
}
