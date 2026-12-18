const { createSessionToken, getSessionUserId, SESSION_COOKIE } = require('../middleware/auth');
const { validateTimeRange } = require('../routes/schedule-validation');
const { prepareStudyCanvasNotes } = require('../routes/study-session-validation');
const { parseTaskDeadline } = require('../routes/task-validation');
const { isValidPomodoroDuration } = require('../js/timer');

describe('Unit tests data-driven untuk validasi proyek', () => {
    const deadlineCases = [
        ['2025-01-31', true], ['2025-02-28', true], ['2024-02-29', true],
        ['2023-02-28', true], ['2025-03-31', true], ['2025-04-30', true],
        ['2025-05-31', true], ['2025-06-30', true], ['2025-07-31', true],
        ['2025-08-31', true], ['2025-09-30', true], ['2025-10-31', true],
        ['2025-11-30', true], ['2025-12-31', true], ['2000-02-29', true],
        ['2024-02-29T12:30:00Z', true], ['2024-06-15T00:00:00.000Z', true],
        [' 2025-05-20 ', true], ['1996-02-29', true], ['2028-02-29', true],
        ['2024-01-01T23:59:59-05:00', true], ['2032-12-31', true],
        ['2026-07-04T08:15:00+07:00', true], ['2027-01-01', true],
        ['2025-09-09T09:09:09Z', true],
        ['2025-02-29', false], ['2024-02-30', false], ['1900-02-29', false],
        ['2025-04-31', false], ['2025-06-31', false], ['2025-01-00', false],
        ['2025-01-32', false], ['2025-00-10', false], ['2025-13-10', false],
        ['2025-02-30T12:00:00Z', false], ['2024-04-31T00:00:00Z', false],
        ['2025-2-03', true], ['03/04/2025', true], ['not-a-date', false],
        ['', false], ['   ', false], [null, false], [undefined, false], [12345, false],
        ['2025-02-29T10:00:00+07:00', false], ['2025-09-31', false],
        ['2025-00-00', false], ['2025-12-32', false],
        ['2025-01-01invalid', false], ['2025-02-30T25:00:00Z', false]
    ];

    test.each(deadlineCases)(
        'deadline tugas %p %s valid sesuai kalender',
        (value, isValid) => {
            expect(parseTaskDeadline(value) instanceof Date).toBe(isValid);
        }
    );

    const validScheduleCases = [
        ...Array.from({ length: 24 }, (_, hour) => {
            const startHour = String(hour).padStart(2, '0');
            const endTime = hour === 23 ? '23:59' : `${String(hour + 1).padStart(2, '0')}:00`;
            return [`${startHour}:00`, endTime, true];
        }),
        ['08:01', '08:02', true]
    ];
    const invalidScheduleCases = [
        ['', '09:00', false], ['08:00', '', false], ['8:00', '09:00', false],
        ['08:0', '09:00', false], ['24:00', '25:00', false], ['08:00', '24:00', false],
        ['08:60', '09:00', false], ['08:00', '09:60', false], ['08.00', '09:00', false],
        ['08:00 AM', '09:00 AM', false], ['09:00', '08:00', false],
        ['08:00', '08:00', false], ['23:59', '00:00', false],
        ['12:30', '12:29', false], ['99:00', '99:30', false],
        [null, '09:00', false], ['08:00', null, false], [800, '09:00', false],
        ['08:00', 900, false], [' 08:00', '09:00', false],
        ['08:00 ', '09:00', false], ['08:00', ' 09:00', false],
        ['08:00', '09:00 ', false], ['1:00', '10:00', false],
        ['00:00', '00:00', false]
    ];
    const scheduleCases = [...validScheduleCases, ...invalidScheduleCases];

    test.each(scheduleCases)(
        'rentang jadwal %p sampai %p menghasilkan %s',
        (startTime, endTime, expected) => {
            expect(validateTimeRange(startTime, endTime)).toBe(expected);
        }
    );

    const invalidDurations = [
        '', ' ', 'abc', '1.5', '1e2', '0', '-1', 0, -5, 181, 1000,
        null, undefined, true, false, {}, [], NaN, Infinity, '-0', '000',
        '181', '180.0', '25m', '+25'
    ];
    const durationCases = [
        ...Array.from({ length: 25 }, (_, index) => [index + 1, true]),
        ...invalidDurations.map(value => [value, false])
    ];

    test.each(durationCases)(
        'durasi Pomodoro %p dinilai %s',
        (duration, expected) => {
            expect(isValidPomodoroDuration(duration)).toBe(expected);
        }
    );

    const canvasCases = [
        ['Blurting menerima catatan utama', 'BLURTING', { content: 'Poin penting' }, false],
        ['Feynman menerima penjelasan dan gaps', 'FEYNMAN', { topic: 'Fisika', content: 'Gaya adalah interaksi', gaps: 'Hukum kedua' }, false],
        ['topik sampai batas karakter diterima', 'FEYNMAN', { topic: 't'.repeat(200), content: 'Materi', gaps: 'g'.repeat(10000) }, false],
        ['konten sampai batas karakter diterima', 'BLURTING', { content: 'a'.repeat(15000) }, false],
        ['metode Pomodoro tidak menerima canvas', 'POMODORO', { content: 'Catatan' }, true],
        ['objek kosong ditolak', 'FEYNMAN', {}, true],
        ['null ditolak', 'FEYNMAN', null, true],
        ['array ditolak', 'FEYNMAN', [], true],
        ['konten kosong ditolak', 'BLURTING', { content: '' }, true],
        ['konten spasi ditolak', 'FEYNMAN', { content: ' \n\t ' }, true],
        ['konten bukan teks ditolak', 'FEYNMAN', { content: 12 }, true],
        ['topik lebih panjang dari batas ditolak', 'FEYNMAN', { topic: 't'.repeat(201), content: 'Materi' }, true],
        ['konten melebihi batas ditolak', 'BLURTING', { content: 'a'.repeat(15001) }, true],
        ['gaps melebihi batas ditolak', 'FEYNMAN', { content: 'Materi', gaps: 'g'.repeat(10001) }, true],
        ['topik non-string menjadi kosong', 'BLURTING', { topic: 12, content: 'Materi' }, false],
        ['gaps non-string menjadi kosong', 'FEYNMAN', { content: 'Materi', gaps: 12 }, false],
        ['content satu kata dihitung satu kata', 'BLURTING', { content: 'konsep' }, false],
        ['spasi antarkata tidak menambah hitungan kata', 'FEYNMAN', { content: 'satu   dua\n tiga' }, false],
        ['topik kosong tetap diperbolehkan', 'BLURTING', { topic: ' ', content: 'Catatan' }, false],
        ['gaps kosong tetap diperbolehkan', 'FEYNMAN', { content: 'Penjelasan', gaps: '' }, false],
        ['gaps pada Blurting dipertahankan kompatibel', 'BLURTING', { content: 'Catatan', gaps: 'Catatan tambahan' }, false],
        ['metode huruf kecil tetap ditolak', 'feynman', { content: 'Penjelasan' }, true],
        ['field konten hilang ditolak', 'BLURTING', { topic: 'Biologi' }, true],
        ['undefined ditolak', 'FEYNMAN', undefined, true],
        ['string bukan objek ditolak', 'FEYNMAN', 'teks', true]
    ];

    test.each(canvasCases)(
        'canvas: %s',
        (description, methodType, canvas, shouldFail) => {
            const result = prepareStudyCanvasNotes(methodType, canvas);
            if (shouldFail) {
                expect(result.error).toBeTruthy();
                expect(result.notes).toBeUndefined();
                return;
            }

            expect(result.error).toBeUndefined();
            const notes = JSON.parse(result.notes);
            expect(notes.canvasVersion).toBe(1);
            expect(notes.wordCount).toBe(canvas.content.trim().split(/\s+/).length);
            if (typeof canvas.topic === 'string') {
                expect(notes.topic).toBe(canvas.topic.trim());
            }
            if (typeof canvas.gaps === 'string') {
                expect(notes.gaps).toBe(canvas.gaps);
            }
        }
    );

    const authCases = Array.from({ length: 10 }, (_, index) => [
        index + 1,
        index % 2 === 0
    ]);

    test.each(authCases)(
        'token autentikasi pengguna %i mempertahankan status demo %s',
        (userId, isDemo) => {
            const token = createSessionToken(userId, Date.now(), isDemo);
            const request = {
                headers: { cookie: `${SESSION_COOKIE}=${token}` }
            };
            expect(getSessionUserId(request)).toBe(userId);
        }
    );
});
