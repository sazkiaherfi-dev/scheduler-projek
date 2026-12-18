const POMODORO_MODES = {
    FOCUS: {
        label: 'Fokus',
        guide: 'Fokus pada tugas, abaikan distraksi.',
        defaultMinutes: 25,
        presets: [15, 25, 45, 60]
    },
    SHORT_BREAK: {
        label: 'Istirahat Singkat',
        guide: 'Tarik napas, regangkan badan sejenak.',
        defaultMinutes: 5,
        presets: [5, 10]
    },
    LONG_BREAK: {
        label: 'Istirahat Panjang',
        guide: 'Istirahat lebih lama sebelum lanjut sesi berikutnya.',
        defaultMinutes: 15,
        presets: [15, 20, 30]
    }
};

function isValidPomodoroDuration(value) {
    let minutes = value;
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!/^\d+$/.test(trimmed)) return false;
        minutes = Number(trimmed);
    } else if (typeof value !== 'number') {
        return false;
    }
    return Number.isInteger(minutes) && minutes >= 1 && minutes <= 180;
}

function getPomodoroRemainingMs(endsAt, now = Date.now()) {
    return Math.max(0, endsAt - now);
}

function formatPomodoroTime(remainingMs) {
    const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getNextPomodoroMode(mode, focusSessionsToday) {
    if (mode !== 'FOCUS') return 'FOCUS';
    return focusSessionsToday > 0 && focusSessionsToday % 4 === 0
        ? 'LONG_BREAK'
        : 'SHORT_BREAK';
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        formatPomodoroTime,
        getNextPomodoroMode,
        getPomodoroRemainingMs,
        isValidPomodoroDuration
    };
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        const timeDisplay = document.getElementById('timeDisplay');
        const btnStart = document.getElementById('btnStart');
        const btnPause = document.getElementById('btnPause');
        const btnReset = document.getElementById('btnReset');

        if (!timeDisplay || !btnStart || !btnPause || !btnReset) return;

        const originalTitle = document.title;
        const modeButtons = [...document.querySelectorAll('[data-pomodoro-mode]')];
        const presetsContainer = document.getElementById('pomodoroPresets');
        const customInput = document.getElementById('pomodoroCustomMinutes');
        const customSetButton = document.getElementById('pomodoroCustomSet');
        const customError = document.getElementById('pomodoroCustomError');
        const guideElement = document.getElementById('pomodoroGuide');
        const statusElement = document.getElementById('pomodoroStatus');
        const progressContainer = document.querySelector('[role="progressbar"]');
        const progressElement = document.getElementById('pomodoroProgress');
        const focusCountElement = document.getElementById('pomodoroFocusCount');
        const resetCountButton = document.getElementById('pomodoroResetCount');
        const messageElement = document.getElementById('pomodoroMessage');
        const suggestionElement = document.getElementById('pomodoroNextSuggestion');
        const suggestionText = document.getElementById('pomodoroNextText');
        const suggestionButton = document.getElementById('pomodoroNextButton');
        const saveSessionButton = document.getElementById('savePomodoroSession');

        let timerInterval = null;
        let storageKey = null;
        let storageFailed = false;
        let state = createDefaultState();

        function localDateKey(date = new Date()) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        }

        function createDefaultState() {
            return {
                mode: 'FOCUS',
                durationsMinutes: {
                    FOCUS: POMODORO_MODES.FOCUS.defaultMinutes,
                    SHORT_BREAK: POMODORO_MODES.SHORT_BREAK.defaultMinutes,
                    LONG_BREAK: POMODORO_MODES.LONG_BREAK.defaultMinutes
                },
                remainingMs: POMODORO_MODES.FOCUS.defaultMinutes * 60 * 1000,
                endsAt: null,
                status: 'ready',
                focusSessionsToday: 0,
                focusCountDate: localDateKey()
            };
        }

        function showMessage(message, isError = false) {
            if (!messageElement) return;
            messageElement.textContent = message;
            messageElement.classList.remove(
                'hidden',
                'text-red-600',
                'dark:text-red-400',
                'text-green-600',
                'dark:text-green-400'
            );
            messageElement.classList.add(
                isError ? 'text-red-600' : 'text-green-600',
                isError ? 'dark:text-red-400' : 'dark:text-green-400'
            );
        }

        function saveState() {
            if (!storageKey) return;
            try {
                localStorage.setItem(storageKey, JSON.stringify(state));
            } catch (error) {
                console.warn('Status Pomodoro tidak dapat disimpan di browser ini:', error);
                if (!storageFailed) {
                    showMessage('Timer berjalan, tetapi status tidak dapat disimpan di browser ini.', true);
                    storageFailed = true;
                }
            }
        }

        function loadState(savedState) {
            const defaults = createDefaultState();
            if (!savedState || typeof savedState !== 'object') return defaults;

            const durationsMinutes = { ...defaults.durationsMinutes };
            Object.keys(POMODORO_MODES).forEach(mode => {
                if (isValidPomodoroDuration(savedState.durationsMinutes?.[mode])) {
                    durationsMinutes[mode] = Number(savedState.durationsMinutes[mode]);
                }
            });

            const mode = Object.prototype.hasOwnProperty.call(POMODORO_MODES, savedState.mode)
                ? savedState.mode
                : defaults.mode;
            const maximumRemainingMs = durationsMinutes[mode] * 60 * 1000;
            const remainingMs = Number.isFinite(savedState.remainingMs)
                ? Math.min(maximumRemainingMs, Math.max(0, savedState.remainingMs))
                : maximumRemainingMs;
            const savedStatus = ['ready', 'running', 'paused', 'complete'].includes(savedState.status)
                ? savedState.status
                : 'ready';

            return {
                mode,
                durationsMinutes,
                remainingMs,
                endsAt: Number.isFinite(savedState.endsAt) ? savedState.endsAt : null,
                status: savedStatus,
                focusSessionsToday: Number.isInteger(savedState.focusSessionsToday)
                    ? Math.max(0, savedState.focusSessionsToday)
                    : 0,
                focusCountDate: typeof savedState.focusCountDate === 'string'
                    ? savedState.focusCountDate
                    : localDateKey()
            };
        }

        function updateFocusDay() {
            const today = localDateKey();
            if (state.focusCountDate !== today) {
                state.focusCountDate = today;
                state.focusSessionsToday = 0;
            }
        }

        function updateTitle() {
            if (state.status === 'running') {
                document.title = `${formatPomodoroTime(state.remainingMs)} • ${POMODORO_MODES[state.mode].label} — ${originalTitle}`;
            } else {
                document.title = originalTitle;
            }
        }

        function updateControls() {
            const isRunning = state.status === 'running';
            modeButtons.forEach(button => {
                const isActive = button.dataset.pomodoroMode === state.mode;
                button.disabled = isRunning;
                button.setAttribute('aria-pressed', String(isActive));
                button.className = isActive
                    ? 'pomodoro-mode-button rounded-md px-2 py-2 text-xs sm:text-sm font-medium bg-white dark:bg-gray-600 shadow text-blue-700 dark:text-blue-200 disabled:opacity-50'
                    : 'pomodoro-mode-button rounded-md px-2 py-2 text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300 disabled:opacity-50';
            });
            if (presetsContainer) {
                presetsContainer.querySelectorAll('button').forEach(button => {
                    button.disabled = isRunning;
                    button.classList.toggle('opacity-50', isRunning);
                    button.classList.toggle('cursor-not-allowed', isRunning);
                });
            }
            if (customInput) customInput.disabled = isRunning;
            if (customSetButton) customSetButton.disabled = isRunning;
            btnStart.disabled = isRunning;
            btnStart.textContent = state.status === 'paused' ? 'Lanjutkan' : 'Mulai';
            btnPause.disabled = !isRunning;
            btnReset.disabled = false;
            if (statusElement) {
                const labels = {
                    ready: 'Siap',
                    running: 'Berjalan',
                    paused: 'Dijeda',
                    complete: 'Selesai'
                };
                statusElement.textContent = labels[state.status];
                statusElement.className = state.status === 'running'
                    ? 'rounded-full bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200 px-2.5 py-1'
                    : 'rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2.5 py-1';
            }
        }

        function render() {
            updateFocusDay();
            const durationMs = state.durationsMinutes[state.mode] * 60 * 1000;
            const remainingMs = Math.min(durationMs, Math.max(0, state.remainingMs));
            state.remainingMs = remainingMs;
            timeDisplay.textContent = formatPomodoroTime(remainingMs);

            if (guideElement) guideElement.textContent = POMODORO_MODES[state.mode].guide;
            if (focusCountElement) focusCountElement.textContent = String(state.focusSessionsToday);

            const progress = durationMs > 0 ? ((durationMs - remainingMs) / durationMs) * 100 : 0;
            if (progressElement) {
                progressElement.style.width = `${progress}%`;
                progressElement.className = state.mode === 'FOCUS'
                    ? 'h-full rounded-full bg-blue-500 dark:bg-blue-400 transition-[width] duration-300'
                    : 'h-full rounded-full bg-green-500 dark:bg-green-400 transition-[width] duration-300';
            }
            if (progressContainer) progressContainer.setAttribute('aria-valuenow', String(Math.round(progress)));
            if (saveSessionButton) {
                saveSessionButton.textContent = `Simpan Sesi ${state.durationsMinutes[state.mode]} Menit`;
            }

            updateControls();
            updateTitle();
        }

        function renderPresets() {
            if (!presetsContainer) return;
            presetsContainer.replaceChildren();
            POMODORO_MODES[state.mode].presets.forEach(minutes => {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = `${minutes} mnt`;
                button.dataset.pomodoroPreset = String(minutes);
                button.className = state.durationsMinutes[state.mode] === minutes
                    ? 'rounded-full border border-blue-600 bg-blue-600 px-3 py-1 text-xs font-medium text-white dark:border-blue-400 dark:bg-blue-500'
                    : 'rounded-full border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600';
                button.disabled = state.status === 'running';
                presetsContainer.appendChild(button);
            });
        }

        function setMode(mode) {
            if (!Object.prototype.hasOwnProperty.call(POMODORO_MODES, mode) || state.status === 'running') return;
            state.mode = mode;
            state.remainingMs = state.durationsMinutes[mode] * 60 * 1000;
            state.endsAt = null;
            state.status = 'ready';
            if (suggestionElement) suggestionElement.classList.add('hidden');
            if (messageElement) messageElement.classList.add('hidden');
            renderPresets();
            render();
            saveState();
        }

        function setDuration(value) {
            if (state.status === 'running' || !isValidPomodoroDuration(value)) return false;
            const minutes = Number(value);
            state.durationsMinutes[state.mode] = minutes;
            state.remainingMs = minutes * 60 * 1000;
            state.endsAt = null;
            state.status = 'ready';
            if (suggestionElement) suggestionElement.classList.add('hidden');
            renderPresets();
            render();
            saveState();
            return true;
        }

        function clearIntervalTimer() {
            if (timerInterval !== null) {
                clearInterval(timerInterval);
                timerInterval = null;
            }
        }

        function playCompletionSound() {
            try {
                const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
                if (!AudioContextConstructor) return;
                const audioContext = new AudioContextConstructor();
                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();
                oscillator.type = 'sine';
                oscillator.frequency.value = 660;
                gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.07, audioContext.currentTime + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.35);
                oscillator.connect(gain);
                gain.connect(audioContext.destination);
                oscillator.start();
                oscillator.stop(audioContext.currentTime + 0.36);
                oscillator.addEventListener('ended', () => audioContext.close());
            } catch (error) {
                console.info('Notifikasi suara Pomodoro tidak tersedia:', error);
            }
        }

        function showNextMode(mode) {
            if (!suggestionElement || !suggestionText || !suggestionButton) return;
            const nextMode = POMODORO_MODES[mode];
            suggestionText.textContent = `Selanjutnya disarankan: ${nextMode.label}.`;
            suggestionButton.textContent = `Mulai ${nextMode.label}`;
            suggestionButton.dataset.nextPomodoroMode = mode;
            suggestionElement.classList.remove('hidden');
        }

        function completeTimer() {
            if (state.status !== 'running') return;
            clearIntervalTimer();
            state.remainingMs = 0;
            state.endsAt = null;
            state.status = 'complete';
            updateFocusDay();

            if (state.mode === 'FOCUS') {
                state.focusSessionsToday += 1;
            }

            const nextMode = getNextPomodoroMode(state.mode, state.focusSessionsToday);
            showMessage(`${POMODORO_MODES[state.mode].label} selesai.`, false);
            showNextMode(nextMode);
            render();
            saveState();
            playCompletionSound();
        }

        function tick() {
            if (state.status !== 'running' || !Number.isFinite(state.endsAt)) return;
            state.remainingMs = getPomodoroRemainingMs(state.endsAt);
            if (state.remainingMs <= 0) {
                completeTimer();
                return;
            }
            render();
        }

        function startTimer() {
            if (state.status === 'running') return;
            if (state.remainingMs <= 0) {
                state.remainingMs = state.durationsMinutes[state.mode] * 60 * 1000;
            }
            state.status = 'running';
            state.endsAt = Date.now() + state.remainingMs;
            if (suggestionElement) suggestionElement.classList.add('hidden');
            if (messageElement) messageElement.classList.add('hidden');
            clearIntervalTimer();
            timerInterval = setInterval(tick, 250);
            render();
            saveState();
        }

        function pauseTimer() {
            if (state.status !== 'running') return;
            state.remainingMs = getPomodoroRemainingMs(state.endsAt);
            if (state.remainingMs <= 0) {
                completeTimer();
                return;
            }
            clearIntervalTimer();
            state.endsAt = null;
            state.status = 'paused';
            render();
            saveState();
        }

        function resetTimer() {
            clearIntervalTimer();
            state.remainingMs = state.durationsMinutes[state.mode] * 60 * 1000;
            state.endsAt = null;
            state.status = 'ready';
            if (suggestionElement) suggestionElement.classList.add('hidden');
            if (messageElement) messageElement.classList.add('hidden');
            render();
            saveState();
        }

        function showCustomDurationError(message) {
            if (!customError) return;
            customError.textContent = message;
            customError.classList.toggle('hidden', !message);
        }

        function submitCustomDuration() {
            const value = customInput?.value;
            if (!isValidPomodoroDuration(value)) {
                showCustomDurationError('Masukkan angka bulat antara 1 dan 180 menit.');
                return;
            }
            showCustomDurationError('');
            setDuration(value);
            showMessage(`Durasi diatur ke ${Number(value)} menit.`);
        }

        function resetFocusCounter() {
            updateFocusDay();
            state.focusSessionsToday = 0;
            render();
            saveState();
        }

        modeButtons.forEach(button => {
            button.addEventListener('click', () => setMode(button.dataset.pomodoroMode));
        });

        if (presetsContainer) {
            presetsContainer.addEventListener('click', event => {
                const button = event.target.closest('button[data-pomodoro-preset]');
                if (!button) return;
                setDuration(button.dataset.pomodoroPreset);
                showCustomDurationError('');
                if (customInput) customInput.value = '';
                if (messageElement) messageElement.classList.add('hidden');
            });
        }

        if (customSetButton) customSetButton.addEventListener('click', submitCustomDuration);
        if (customInput) {
            customInput.addEventListener('keydown', event => {
                if (event.key === 'Enter') submitCustomDuration();
            });
            customInput.addEventListener('input', () => showCustomDurationError(''));
        }
        if (resetCountButton) resetCountButton.addEventListener('click', resetFocusCounter);
        if (suggestionButton) {
            suggestionButton.addEventListener('click', () => {
                setMode(suggestionButton.dataset.nextPomodoroMode);
            });
        }

        btnStart.addEventListener('click', startTimer);
        btnPause.addEventListener('click', pauseTimer);
        btnReset.addEventListener('click', resetTimer);

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && state.status === 'running') {
                tick();
            }
        });

        window.getPomodoroSessionInfo = () => ({
            durationMinutes: state.durationsMinutes[state.mode],
            label: POMODORO_MODES[state.mode].label
        });

        async function initialize() {
            modeButtons.forEach(button => { button.disabled = true; });
            if (customInput) customInput.disabled = true;
            if (customSetButton) customSetButton.disabled = true;
            btnStart.disabled = true;
            btnPause.disabled = true;
            btnReset.disabled = true;

            let userKey = 'anonymous';
            try {
                const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const result = await response.json();
                const user = result.user || {};
                if (!Number.isInteger(user.id) || user.id < 1) {
                    throw new Error('Identitas pengguna tidak valid');
                }
                userKey = `${result.isDemo === true ? 'demo' : 'user'}_${user.id}`;
            } catch (error) {
                console.warn('Identitas pengguna Pomodoro tidak dapat diverifikasi:', error);
                try {
                    let sessionKey = sessionStorage.getItem('scheduler_pomodoro_session');
                    if (!sessionKey) {
                        sessionKey = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
                        sessionStorage.setItem('scheduler_pomodoro_session', sessionKey);
                    }
                    userKey = `session_${sessionKey}`;
                } catch (storageError) {
                    console.warn('ID sesi browser tidak dapat disimpan:', storageError);
                    userKey = `session_${Date.now().toString(36)}`;
                }
                showMessage('Akun tidak dapat diverifikasi; timer disimpan untuk sesi browser ini.', true);
            }

            storageKey = `scheduler_pomodoro_${userKey}`;
            try {
                const saved = localStorage.getItem(storageKey);
                if (saved) state = loadState(JSON.parse(saved));
            } catch (error) {
                console.warn('Status Pomodoro tersimpan tidak dapat dibaca:', error);
                showMessage('Status timer sebelumnya tidak dapat dibaca; timer dimulai dengan pengaturan default.', true);
                state = createDefaultState();
            }

            updateFocusDay();
            if (state.status === 'running') {
                if (Number.isFinite(state.endsAt) && state.endsAt > Date.now()) {
                    state.remainingMs = getPomodoroRemainingMs(state.endsAt);
                    timerInterval = setInterval(tick, 250);
                } else if (Number.isFinite(state.endsAt)) {
                    completeTimer();
                } else {
                    state.status = 'paused';
                    state.endsAt = null;
                }
            }

            renderPresets();
            render();
            if (state.status === 'complete') {
                const nextMode = getNextPomodoroMode(state.mode, state.focusSessionsToday);
                showNextMode(nextMode);
                showMessage(`${POMODORO_MODES[state.mode].label} selesai.`, false);
            }
            saveState();
        }

        initialize();
    });
}
