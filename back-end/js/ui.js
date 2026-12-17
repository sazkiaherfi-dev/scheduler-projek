// ==========================================
// 1. LOGIKA TEMA (DARK MODE / LIGHT MODE)
// ==========================================
const themeToggle = document.getElementById('themeToggle');
const htmlElement = document.documentElement;
const logoutButton = document.getElementById('logoutButton');
const userGreeting = document.getElementById('userGreeting');
const userInitial = document.getElementById('userInitial');
const profileName = document.getElementById('profileName');
const profileNameDetail = document.getElementById('profileNameDetail');
const profileEmail = document.getElementById('profileEmail');
const profileInitial = document.getElementById('profileInitial');
const editProfileButton = document.getElementById('editProfileButton');
const profileEditForm = document.getElementById('profileEditForm');
const profileNameInput = document.getElementById('profileNameInput');
const profileEmailInput = document.getElementById('profileEmailInput');
const profilePasswordInput = document.getElementById('profilePasswordInput');
const profileUpdateMessage = document.getElementById('profileUpdateMessage');
const cancelEditProfile = document.getElementById('cancelEditProfile');

let currentUser = null;

function setProfileMessage(message, isError = false) {
    if (!profileUpdateMessage) return;
    profileUpdateMessage.textContent = message;
    profileUpdateMessage.classList.remove('hidden', 'text-red-600', 'text-green-600');
    profileUpdateMessage.classList.add(isError ? 'text-red-600' : 'text-green-600');
    profileUpdateMessage.classList.remove('hidden');
}

function populateProfileForm(user) {
    if (!user) return;
    if (profileNameInput) profileNameInput.value = user.name || '';
    if (profileEmailInput) profileEmailInput.value = user.email || '';
    if (profilePasswordInput) profilePasswordInput.value = '';
}

function toggleProfileEdit(show) {
    if (!profileEditForm) return;
    profileEditForm.classList.toggle('hidden', !show);
    if (show && currentUser) {
        populateProfileForm(currentUser);
    }
    if (profileUpdateMessage) {
        profileUpdateMessage.classList.add('hidden');
    }
}

async function loadCurrentUser() {
    try {
        const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (!response.ok) {
            throw new Error('Belum login');
        }

        const result = await response.json();
        const user = result.user || {};
        user.isDemo = result.isDemo === true;
        currentUser = user;
        const firstName = (user.name || 'User').trim();
        const initial = firstName.charAt(0).toUpperCase();
        if (userGreeting) userGreeting.textContent = `Hai, ${firstName}`;
        if (userInitial) userInitial.textContent = initial || 'U';
        if (profileName) profileName.textContent = user.name || '-';
        if (profileNameDetail) profileNameDetail.textContent = user.name || '-';
        if (profileEmail) profileEmail.textContent = user.email || '-';
        if (profileInitial) profileInitial.textContent = initial || 'U';
        if (editProfileButton) editProfileButton.classList.toggle('hidden', user.isDemo);
        if (user.isDemo && profileEmail) profileEmail.textContent = 'Mode demo — data terpisah';
        populateProfileForm(user);
    } catch (error) {
        window.location.href = '/login.html';
    }
}

if (editProfileButton) {
    editProfileButton.addEventListener('click', () => toggleProfileEdit(true));
}

if (cancelEditProfile) {
    cancelEditProfile.addEventListener('click', () => toggleProfileEdit(false));
}

if (profileEditForm) {
    profileEditForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const name = profileNameInput?.value.trim() || '';
        const email = profileEmailInput?.value.trim() || '';
        const password = profilePasswordInput?.value || '';

        try {
            const response = await fetch('/api/auth/me', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ name, email, password })
            });

            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(result.error || 'Gagal memperbarui profil');
            }

            currentUser = result.user || currentUser;
            setProfileMessage('Profil berhasil diperbarui', false);
            await loadCurrentUser();
            toggleProfileEdit(false);
        } catch (error) {
            setProfileMessage(error.message || 'Profil gagal diperbarui', true);
        }
    });
}

// Cek preferensi sebelumnya di localStorage
if (localStorage.getItem('theme') === 'dark') {
    htmlElement.classList.add('dark');
}

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        htmlElement.classList.toggle('dark');
        if (htmlElement.classList.contains('dark')) {
            localStorage.setItem('theme', 'dark');
        } else {
            localStorage.setItem('theme', 'light');
        }
    });
}

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        try {
            await fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'same-origin'
            });
        } finally {
            window.location.href = '/login.html';
        }
    });
}

loadCurrentUser();

// ==========================================
// 2. LOGIKA NAVIGASI (PINDAH HALAMAN)
// ==========================================
function switchView(viewId) {
    // Sembunyikan semua section
    const sections = document.querySelectorAll('.view-section');
    sections.forEach(sec => {
        sec.classList.add('hidden');
        sec.classList.remove('block');
    });

    // Tampilkan section yang dituju
    const targetSection = document.getElementById(`view-${viewId}`);
    if (targetSection) {
        targetSection.classList.remove('hidden');
        targetSection.classList.add('block');
    }

    // Update indikator warna pada tombol sidebar
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        if (btn.getAttribute('data-target') === viewId) {
            btn.classList.add('bg-blue-600');
        } else {
            btn.classList.remove('bg-blue-600');
        }
    });
}

// ==========================================
// 3. LOGIKA BUKA TUTUP MODAL (POP-UP FORM)
// ==========================================
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Menutup modal jika area gelap di luar form di-klik
window.addEventListener('click', (e) => {
    if (e.target.id === 'modalTugas') closeModal('modalTugas');
    if (e.target.id === 'modalJadwal') closeModal('modalJadwal');
});

// ==========================================
// 4. LOGIKA TAMBAH DATA JADWAL KE TABEL
// ==========================================
const formTambahJadwal = document.getElementById('formTambahJadwal');
const scheduleTableBody = document.getElementById('scheduleTableBody');

if (formTambahJadwal) {
    formTambahJadwal.addEventListener('submit', async function(e) {
        e.preventDefault();
        const mataPelajaran = document.getElementById('inputMatkul').value;
        const hari = document.getElementById('inputHari').value;
        const jamMulai = document.getElementById('inputJamMulai').value;
        const jamSelesai = document.getElementById('inputJamSelesai').value;
        const catatan = document.getElementById('inputCatatan').value;
        if (jamSelesai <= jamMulai) {
            alert('Jam selesai harus lebih akhir dari jam mulai.');
            return;
        }

        try {
            const response = await fetch('/api/schedules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    courseName: mataPelajaran,
                    dayOfWeek: hari,
                    startTime: jamMulai,
                    endTime: jamSelesai,
                    room: catatan
                })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || 'Gagal menyimpan jadwal');

            closeModal('modalJadwal');
            formTambahJadwal.reset();
            await loadSchedules();
        } catch (error) {
            alert(error.message || 'Jadwal gagal disimpan.');
        }
    });
}

let allSchedules = [];

function createScheduleCell(text) {
    const cell = document.createElement('td');
    cell.className = 'p-3';
    cell.textContent = text;
    return cell;
}

function sortSchedules(schedules) {
    const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    return [...schedules].sort((a, b) =>
        dayOrder.indexOf(a.dayOfWeek) - dayOrder.indexOf(b.dayOfWeek) ||
        a.startTime.localeCompare(b.startTime)
    );
}

function renderSchedules() {
    if (!scheduleTableBody) return;

    scheduleTableBody.replaceChildren();
    allSchedules = sortSchedules(allSchedules);

    if (allSchedules.length === 0) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 5;
        cell.className = 'p-3 text-center text-gray-500';
        cell.textContent = 'Belum ada jadwal kuliah.';
        row.appendChild(cell);
        scheduleTableBody.appendChild(row);
    } else {
        allSchedules.forEach(schedule => {
            const row = document.createElement('tr');
            row.className = 'border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700';

            const dayCell = createScheduleCell(schedule.dayOfWeek);
            dayCell.className = 'p-3 font-bold';
            const timeCell = createScheduleCell(`${schedule.startTime} - ${schedule.endTime}`);
            const courseCell = createScheduleCell(schedule.courseName);
            const roomCell = createScheduleCell(schedule.room || '-');
            const actionCell = createScheduleCell('');
            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'text-red-500 hover:underline';
            deleteButton.textContent = 'Hapus';
            deleteButton.dataset.deleteSchedule = String(schedule.id);
            actionCell.appendChild(deleteButton);

            row.append(dayCell, timeCell, courseCell, roomCell, actionCell);
            scheduleTableBody.appendChild(row);
        });
    }

    const nearestName = document.getElementById('nearestScheduleName');
    const nearestTime = document.getElementById('nearestScheduleTime');
    if (allSchedules.length) {
        if (nearestName) nearestName.textContent = allSchedules[0].courseName;
        if (nearestTime) nearestTime.textContent =
            `${allSchedules[0].dayOfWeek}, ${allSchedules[0].startTime} - ${allSchedules[0].endTime}`;
    } else {
        if (nearestName) nearestName.textContent = 'Belum ada jadwal';
        if (nearestTime) nearestTime.textContent = 'Tambahkan jadwal kuliah';
    }
}

async function loadSchedules() {
    if (!scheduleTableBody) return;

    try {
        const response = await fetch('/api/schedules');
        const schedules = await response.json().catch(() => []);
        if (!response.ok) throw new Error(schedules.error || 'Gagal memuat jadwal');
        if (!Array.isArray(schedules)) throw new Error('Data jadwal tidak valid');

        allSchedules = schedules;
        renderSchedules();
    } catch (error) {
        console.error('Gagal memuat jadwal:', error);
        allSchedules = [];
        renderSchedules();
    }
}

if (scheduleTableBody) {
    scheduleTableBody.addEventListener('click', async event => {
        const button = event.target.closest('[data-delete-schedule]');
        if (!button) return;

        if (!confirm('Hapus jadwal ini? Tindakan ini tidak dapat dibatalkan.')) return;

        button.disabled = true;
        try {
            const response = await fetch(`/api/schedules/${button.dataset.deleteSchedule}`, {
                method: 'DELETE'
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || 'Gagal menghapus jadwal');
            await loadSchedules();
        } catch (error) {
            alert(error.message || 'Jadwal gagal dihapus.');
            button.disabled = false;
        }
    });
}

loadSchedules();

function showStudySessionMessage(message, isError = false) {
    const messageElement = document.getElementById('studySessionMessage');
    if (!messageElement) return;
    messageElement.textContent = message;
    messageElement.classList.remove('hidden', 'text-red-600', 'text-green-600');
    messageElement.classList.add(isError ? 'text-red-600' : 'text-green-600');
}

async function saveStudySession({ methodType, durationMinutes, notes = '', canvas }) {
    const response = await fetch('/api/study-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ methodType, durationMinutes, notes, ...(canvas ? { canvas } : {}) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(result.error || 'Gagal menyimpan sesi belajar');
    }
    return result;
}

const savePomodoroButton = document.getElementById('savePomodoroSession');
if (savePomodoroButton) {
    savePomodoroButton.addEventListener('click', async () => {
        savePomodoroButton.disabled = true;
        try {
            const timerInfo = window.getPomodoroSessionInfo?.();
            await saveStudySession({
                methodType: 'POMODORO',
                durationMinutes: timerInfo?.durationMinutes || 25,
                notes: timerInfo?.label ? `Mode: ${timerInfo.label}` : ''
            });
            showStudySessionMessage('Sesi Pomodoro berhasil disimpan.');
        } catch (error) {
            showStudySessionMessage(error.message || 'Sesi Pomodoro gagal disimpan.', true);
        } finally {
            savePomodoroButton.disabled = false;
        }
    });
}

const studyMethodSelect = document.getElementById('studyMethodSelect');
const studyMethodGuide = document.getElementById('studyMethodGuide');
const studyTopicInput = document.getElementById('studyTopic');
const studyNotesInput = document.getElementById('studyNotes');
const studyNotesLabel = document.getElementById('studyNotesLabel');
const studyWordCount = document.getElementById('studyWordCount');
const studyGapsField = document.getElementById('studyGapsField');
const studyGapsInput = document.getElementById('studyGaps');
const studyNotesMessage = document.getElementById('studyNotesMessage');
const studyHistoryList = document.getElementById('studyHistoryList');
const saveStudyNotesButton = document.getElementById('saveStudyNotes');
const studyFilterButtons = document.querySelectorAll('[data-study-filter]');
let savedStudySessions = [];
let currentStudyFilter = 'ALL';
let studyNotesMessageTimeout;

function countStudyWords(text) {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
}

function updateStudyMethod() {
    if (!studyMethodSelect) return;
    const isFeynman = studyMethodSelect.value === 'FEYNMAN';
    if (studyMethodGuide) {
        studyMethodGuide.textContent = isFeynman
            ? 'Jelaskan topik ini dengan bahasa sederhana seolah mengajari pemula, lalu catat bagian yang belum kamu pahami.'
            : 'Tutup catatanmu, lalu tuliskan semua poin yang kamu ingat dengan cepat tanpa melihat materi.';
    }
    if (studyNotesLabel) {
        studyNotesLabel.textContent = isFeynman ? 'Penjelasan sederhana' : 'Poin yang diingat';
    }
    if (studyNotesInput) {
        studyNotesInput.placeholder = isFeynman
            ? 'Jelaskan topik ini dengan bahasa sederhana...'
            : 'Tuliskan semua poin yang kamu ingat...';
    }
    if (studyGapsField) studyGapsField.classList.toggle('hidden', !isFeynman);
}

function showStudyNotesMessage(message, isError = false, autoHide = false) {
    if (!studyNotesMessage) return;
    clearTimeout(studyNotesMessageTimeout);
    studyNotesMessage.textContent = message;
    studyNotesMessage.classList.remove('hidden', 'text-red-600', 'dark:text-red-400', 'text-green-600', 'dark:text-green-400');
    studyNotesMessage.classList.add(
        isError ? 'text-red-600' : 'text-green-600',
        isError ? 'dark:text-red-400' : 'dark:text-green-400'
    );
    if (autoHide) {
        studyNotesMessageTimeout = setTimeout(() => {
            studyNotesMessage.classList.add('hidden');
        }, 2500);
    }
}

function normalizeStudySession(session) {
    let canvasData = null;
    if (typeof session.notes === 'string') {
        try {
            const parsedNotes = JSON.parse(session.notes);
            if (parsedNotes?.canvasVersion === 1 && typeof parsedNotes.content === 'string') {
                canvasData = parsedNotes;
            }
        } catch (error) {
            // Legacy canvas notes are stored as plain text.
        }
    }
    const content = canvasData?.content || session.notes || '';
    return {
        id: session.id,
        mode: session.methodType,
        topic: canvasData?.topic || '',
        content,
        gaps: canvasData?.gaps || '',
        wordCount: Number.isInteger(canvasData?.wordCount)
            ? canvasData.wordCount
            : countStudyWords(content),
        createdAt: session.completedAt || session.createdAt
    };
}

function makeStudyHistoryText(tagName, text, className) {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}

function renderStudyHistory() {
    if (!studyHistoryList) return;
    studyHistoryList.replaceChildren();
    const filteredSessions = savedStudySessions
        .filter(session => currentStudyFilter === 'ALL' || session.mode === currentStudyFilter)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (!filteredSessions.length) {
        const emptyState = document.createElement('div');
        emptyState.className = 'rounded-lg border border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 p-6 text-center text-sm text-gray-500 dark:text-gray-300';
        emptyState.textContent = currentStudyFilter === 'ALL'
            ? 'Belum ada sesi tersimpan. Catatan yang kamu simpan akan muncul di sini.'
            : `Belum ada sesi ${currentStudyFilter === 'FEYNMAN' ? 'Feynman' : 'Blurting'} tersimpan.`;
        studyHistoryList.appendChild(emptyState);
        return;
    }

    filteredSessions.forEach(session => {
        const isFeynman = session.mode === 'FEYNMAN';
        const article = document.createElement('article');
        article.className = 'rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-4';

        const heading = document.createElement('div');
        heading.className = 'flex flex-wrap items-start justify-between gap-3';
        const headingInfo = document.createElement('div');
        headingInfo.className = 'flex flex-wrap items-center gap-2';
        const badge = makeStudyHistoryText(
            'span',
            isFeynman ? 'Feynman' : 'Blurting',
            isFeynman
                ? 'rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200 px-2.5 py-1 text-xs font-semibold'
                : 'rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200 px-2.5 py-1 text-xs font-semibold'
        );
        const topic = makeStudyHistoryText(
            'h5',
            session.topic || 'Tanpa Judul',
            'font-semibold text-gray-900 dark:text-gray-100'
        );
        headingInfo.append(badge, topic);

        const timestamp = new Date(session.createdAt);
        const dateText = Number.isNaN(timestamp.getTime())
            ? 'Tanggal tidak tersedia'
            : new Intl.DateTimeFormat('id-ID', {
                timeZone: 'Asia/Jakarta',
                dateStyle: 'medium',
                timeStyle: 'short'
            }).format(timestamp);
        const meta = makeStudyHistoryText(
            'p',
            `${dateText} WIB · ${session.wordCount} kata`,
            'text-xs text-gray-500 dark:text-gray-400'
        );
        heading.append(headingInfo, meta);

        const content = makeStudyHistoryText(
            'p',
            session.content,
            'mt-3 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200'
        );
        article.append(heading, content);

        if (isFeynman && session.gaps) {
            const gapsSection = document.createElement('div');
            gapsSection.className = 'mt-3 rounded-md bg-amber-50 dark:bg-amber-900/20 p-3';
            gapsSection.appendChild(makeStudyHistoryText(
                'p',
                'Yang masih bingung',
                'text-xs font-semibold text-amber-800 dark:text-amber-200 mb-1'
            ));
            gapsSection.appendChild(makeStudyHistoryText(
                'p',
                session.gaps,
                'whitespace-pre-wrap break-words text-sm text-amber-900 dark:text-amber-100'
            ));
            article.appendChild(gapsSection);
        }

        const actions = document.createElement('div');
        actions.className = 'mt-4 flex justify-end gap-2';
        const loadButton = makeStudyHistoryText(
            'button',
            'Muat ke Form',
            'rounded border border-blue-600 px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-300 dark:hover:bg-gray-700'
        );
        loadButton.type = 'button';
        loadButton.dataset.studyAction = 'load';
        loadButton.dataset.studyId = String(session.id);
        const deleteButton = makeStudyHistoryText(
            'button',
            'Hapus',
            'rounded border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 dark:border-red-500 dark:text-red-300 dark:hover:bg-gray-700'
        );
        deleteButton.type = 'button';
        deleteButton.dataset.studyAction = 'delete';
        deleteButton.dataset.studyId = String(session.id);
        actions.append(loadButton, deleteButton);
        article.appendChild(actions);
        studyHistoryList.appendChild(article);
    });
}

async function loadStudySessions() {
    if (!studyHistoryList) return;
    try {
        const response = await fetch('/api/study-sessions', { credentials: 'same-origin' });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Gagal memuat riwayat sesi');
        if (!Array.isArray(result)) throw new Error('Data riwayat sesi tidak valid');
        savedStudySessions = result
            .filter(session => ['BLURTING', 'FEYNMAN'].includes(session.methodType))
            .map(normalizeStudySession);
        renderStudyHistory();
    } catch (error) {
        console.error('Gagal memuat riwayat sesi belajar:', error);
        studyHistoryList.replaceChildren(makeStudyHistoryText(
            'p',
            error.message || 'Riwayat sesi gagal dimuat.',
            'rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-700 dark:text-red-300'
        ));
    }
}

if (studyMethodSelect) {
    studyMethodSelect.addEventListener('change', updateStudyMethod);
    updateStudyMethod();
}

if (studyNotesInput && studyWordCount) {
    studyNotesInput.addEventListener('input', () => {
        studyWordCount.textContent = String(countStudyWords(studyNotesInput.value));
    });
}

studyFilterButtons.forEach(button => {
    button.addEventListener('click', () => {
        currentStudyFilter = button.dataset.studyFilter;
        studyFilterButtons.forEach(filterButton => {
            const isActive = filterButton === button;
            filterButton.setAttribute('aria-pressed', String(isActive));
            filterButton.className = isActive
                ? 'study-filter-button px-3 py-1 rounded-full text-sm bg-blue-600 dark:bg-blue-500 text-white'
                : 'study-filter-button px-3 py-1 rounded-full text-sm bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200';
        });
        renderStudyHistory();
    });
});

if (saveStudyNotesButton) {
    saveStudyNotesButton.addEventListener('click', async () => {
        const content = studyNotesInput?.value || '';
        if (!content.trim()) {
            showStudyNotesMessage('Isi catatan utama sebelum menyimpan sesi.', true);
            return;
        }

        const mode = studyMethodSelect?.value === 'FEYNMAN' ? 'FEYNMAN' : 'BLURTING';
        const canvas = {
            topic: studyTopicInput?.value.trim() || '',
            content,
            gaps: mode === 'FEYNMAN' ? studyGapsInput?.value || '' : ''
        };
        saveStudyNotesButton.disabled = true;
        try {
            const result = await saveStudySession({
                methodType: mode,
                durationMinutes: 1,
                canvas
            });
            const savedSession = normalizeStudySession(result);
            savedStudySessions = [
                savedSession,
                ...savedStudySessions.filter(session => String(session.id) !== String(savedSession.id))
            ];
            renderStudyHistory();
            if (studyTopicInput) studyTopicInput.value = '';
            if (studyNotesInput) studyNotesInput.value = '';
            if (studyGapsInput) studyGapsInput.value = '';
            if (studyWordCount) studyWordCount.textContent = '0';
            if (studyMethodSelect) studyMethodSelect.value = 'BLURTING';
            updateStudyMethod();
            showStudyNotesMessage('Sesi berhasil disimpan.', false, true);
        } catch (error) {
            showStudyNotesMessage(error.message || 'Sesi gagal disimpan.', true);
        } finally {
            saveStudyNotesButton.disabled = false;
        }
    });
}

if (studyHistoryList) {
    studyHistoryList.addEventListener('click', async event => {
        const button = event.target.closest('button[data-study-action]');
        if (!button) return;

        const session = savedStudySessions.find(item => String(item.id) === button.dataset.studyId);
        if (!session) return;

        if (button.dataset.studyAction === 'load') {
            if (studyMethodSelect) studyMethodSelect.value = session.mode;
            if (studyTopicInput) studyTopicInput.value = session.topic;
            if (studyNotesInput) studyNotesInput.value = session.content;
            if (studyGapsInput) studyGapsInput.value = session.gaps;
            if (studyWordCount) studyWordCount.textContent = String(countStudyWords(session.content));
            updateStudyMethod();
            showStudyNotesMessage('Sesi dimuat ke form.');
            return;
        }

        if (button.dataset.studyAction === 'delete') {
            button.disabled = true;
            try {
                const response = await fetch(`/api/study-sessions/${encodeURIComponent(session.id)}`, {
                    method: 'DELETE',
                    credentials: 'same-origin'
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(result.error || 'Gagal menghapus sesi');
                savedStudySessions = savedStudySessions.filter(item =>
                    String(item.id) !== String(session.id)
                );
                renderStudyHistory();
                showStudyNotesMessage('Sesi berhasil dihapus.', false, true);
            } catch (error) {
                showStudyNotesMessage(error.message || 'Sesi gagal dihapus.', true);
                button.disabled = false;
            }
        }
    });
}

loadStudySessions();

// ==========================================
// 5. LOGIKA DATA TUGAS DARI API
// ==========================================
const formTambahTugas = document.getElementById('formTambahTugas');
const taskTableBody = document.getElementById('taskTableBody');
const taskMessage = document.getElementById('taskMessage');
const countPending = document.getElementById('countPending');
const taskStatusFilter = document.getElementById('taskStatusFilter');
const taskDeadlineFilter = document.getElementById('taskDeadlineFilter');
const resetTaskFilters = document.getElementById('resetTaskFilters');
let allTasks = [];

function showTaskMessage(message, isError = false) {
    if (!taskMessage) return;

    taskMessage.textContent = message;
    taskMessage.classList.remove('hidden', 'text-red-600', 'text-gray-500');
    taskMessage.classList.add(isError ? 'text-red-600' : 'text-gray-500');
}

function createTaskCell(text) {
    const cell = document.createElement('td');
    cell.className = 'p-3';
    cell.textContent = text;
    return cell;
}

async function readTaskApiResponse(response) {
    const responseText = await response.text();
    const contentType = response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
        const detail = responseText.startsWith('<')
            ? 'Server mengirim halaman HTML, bukan respons API. Mulai ulang backend dari folder back-end.'
            : 'Server mengirim respons yang bukan JSON.';
        throw new Error(`${detail} (HTTP ${response.status})`);
    }

    try {
        return responseText ? JSON.parse(responseText) : {};
    } catch (error) {
        console.error('Respons API tugas bukan JSON yang valid:', error);
        throw new Error(`Respons API tugas tidak valid (HTTP ${response.status}).`);
    }
}

function createTaskRow(task) {
    const row = document.createElement('tr');
    row.className = 'border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700';

    const subjectCell = createTaskCell(task.description || 'Umum');
    const titleCell = createTaskCell(task.title || 'Tanpa judul');
    const statusCell = createTaskCell('');
    const statusBadge = document.createElement('span');
    const isCompleted = task.status === 'COMPLETED';
    statusBadge.className = isCompleted
        ? 'bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-bold'
        : 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-bold';
    statusBadge.textContent = isCompleted ? 'SELESAI' : task.status || 'PENDING';
    statusCell.appendChild(statusBadge);

    const deadlineCell = createTaskCell(
        task.deadline && !Number.isNaN(new Date(task.deadline).getTime())
            ? new Date(task.deadline).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            })
            : '-'
    );

    const actionCell = createTaskCell('');
    if (!isCompleted) {
        const completeButton = document.createElement('button');
        completeButton.type = 'button';
        completeButton.className = 'text-blue-500 hover:underline';
        completeButton.textContent = 'Selesai';
        completeButton.dataset.completeTask = String(task.id);
        actionCell.appendChild(completeButton);
    }

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = `${isCompleted ? '' : 'ml-3 '}text-red-500 hover:underline`;
    deleteButton.textContent = 'Hapus';
    deleteButton.dataset.deleteTask = String(task.id);
    actionCell.appendChild(deleteButton);

    row.append(subjectCell, titleCell, statusCell, deadlineCell, actionCell);
    return row;
}

function getLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function matchesDeadlineFilter(task, filter) {
    if (filter === 'all') return true;

    const deadline = new Date(task.deadline);
    if (Number.isNaN(deadline.getTime())) return false;

    const deadlineDate = deadline.toISOString().slice(0, 10);
    const todayDate = getLocalDateString(new Date());
    if (filter === 'overdue') return deadlineDate < todayDate;
    if (filter === 'today') return deadlineDate === todayDate;

    const today = new Date(`${todayDate}T00:00:00Z`);
    const deadlineDay = new Date(`${deadlineDate}T00:00:00Z`);
    const daysAhead = Math.floor((deadlineDay - today) / 86400000);
    if (filter === 'week') return daysAhead >= 0 && daysAhead <= 7;
    if (filter === 'month') return daysAhead >= 0 && daysAhead <= 30;
    return true;
}

function renderTasks() {
    if (!taskTableBody) return;

    const statusFilter = taskStatusFilter?.value || 'all';
    const deadlineFilter = taskDeadlineFilter?.value || 'all';
    const tasks = allTasks.filter(task =>
        (statusFilter === 'all' || task.status === statusFilter) &&
        matchesDeadlineFilter(task, deadlineFilter)
    );
    taskTableBody.replaceChildren();
    const pendingTasks = allTasks.filter(task => task.status !== 'COMPLETED');
    if (countPending) {
        countPending.textContent = String(pendingTasks.length);
    }

    if (tasks.length === 0) {
        showTaskMessage(allTasks.length === 0
            ? 'Belum ada tugas. Tambahkan tugas baru untuk mulai.'
            : 'Tidak ada tugas yang cocok dengan filter.');
        return;
    }

    taskMessage?.classList.add('hidden');
    tasks.forEach(task => taskTableBody.appendChild(createTaskRow(task)));
}

async function loadTasks() {
    if (!taskTableBody) return;

    try {
        const response = await fetch('/api/tasks');
        if (!response.ok) {
            throw new Error(`Gagal memuat tugas (${response.status}).`);
        }

        const tasks = await readTaskApiResponse(response);
        if (!response.ok) {
            throw new Error(tasks.error || `Gagal memuat tugas (${response.status}).`);
        }
        if (!Array.isArray(tasks)) {
            throw new Error('Data tugas dari server tidak valid.');
        }

        allTasks = tasks;
        renderTasks();
    } catch (error) {
        console.error('Gagal memuat daftar tugas:', error);
        showTaskMessage('Daftar tugas gagal dimuat. Pastikan server berjalan lalu muat ulang halaman.', true);
    }
}

if (formTambahTugas) {
    formTambahTugas.addEventListener('submit', async event => {
        event.preventDefault();

        const titleInput = document.getElementById('inputNamaTugas');
        const subjectInput = document.getElementById('inputMataPelajaran');
        const deadlineInput = document.getElementById('inputDeadline');
        const submitButton = formTambahTugas.querySelector('button[type="submit"]');

        if (!titleInput || !subjectInput || !deadlineInput) {
            showTaskMessage('Form tugas tidak lengkap.', true);
            return;
        }

        if (submitButton) submitButton.disabled = true;

        try {
            const response = await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: titleInput.value.trim(),
                    course: subjectInput.value.trim() || 'Umum',
                    deadline: deadlineInput.value
                })
            });

            const result = await readTaskApiResponse(response);
            if (!response.ok) {
                throw new Error(result.detail || result.error || `Gagal menyimpan tugas (${response.status}).`);
            }

            formTambahTugas.reset();
            closeModal('modalTugas');
            await loadTasks();
        } catch (error) {
            console.error('Gagal menyimpan tugas:', error);
            showTaskMessage(error.message || 'Tugas gagal disimpan. Periksa koneksi ke server.', true);
            alert(error.message || 'Tugas gagal disimpan. Periksa koneksi ke server.');
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}

if (taskTableBody) {
    taskTableBody.addEventListener('click', async event => {
        const button = event.target.closest('[data-complete-task], [data-delete-task]');
        if (!button) return;

        button.disabled = true;
        try {
            const isDeleteAction = button.hasAttribute('data-delete-task');
            if (isDeleteAction && !confirm('Hapus tugas ini? Tindakan ini tidak dapat dibatalkan.')) {
                button.disabled = false;
                return;
            }

            const taskId = isDeleteAction ? button.dataset.deleteTask : button.dataset.completeTask;
            const response = await fetch(`/api/tasks/${taskId}${isDeleteAction ? '' : '/complete'}`, {
                method: isDeleteAction ? 'DELETE' : 'PATCH'
            });
            const result = await readTaskApiResponse(response);
            if (!response.ok) {
                throw new Error(result.error || `Gagal ${isDeleteAction ? 'menghapus' : 'memperbarui'} tugas (${response.status}).`);
            }
            await loadTasks();
        } catch (error) {
            console.error('Gagal memproses tugas:', error);
            showTaskMessage(error.message || 'Tugas gagal diperbarui.', true);
            button.disabled = false;
        }
    });
}

taskStatusFilter?.addEventListener('change', renderTasks);
taskDeadlineFilter?.addEventListener('change', renderTasks);
resetTaskFilters?.addEventListener('click', () => {
    if (taskStatusFilter) taskStatusFilter.value = 'all';
    if (taskDeadlineFilter) taskDeadlineFilter.value = 'all';
    renderTasks();
});

loadTasks();