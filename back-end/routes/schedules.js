const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');
const { VALID_DAYS, validateTimeRange } = require('./schedule-validation');

const router = express.Router();
const prisma = new PrismaClient();
let demoSchedules = [];
let nextDemoScheduleId = 1;

// Semua endpoint jadwal wajib memiliki sesi pengguna (termasuk sesi demo/tamu)
router.use(requireAuth);

function isDemoFallback(req) {
    return req.isDemo && req.userId === 999999;
}

// GET: Mengambil semua data jadwal milik pengguna
router.get('/', async (req, res) => {
    if (isDemoFallback(req)) {
        return res.json(demoSchedules);
    }

    try {
        const schedules = await prisma.schedule.findMany({
            where: { userId: req.userId },
            orderBy: [
                { dayOfWeek: 'asc' },
                { startTime: 'asc' }
            ]
        });
        res.json(schedules);
    } catch (error) {
        if (req.isDemo) return res.json(demoSchedules);
        console.error('Gagal mengambil data jadwal:', error);
        res.status(500).json({ error: 'Gagal mengambil data jadwal' });
    }
});

// POST: Menambahkan jadwal baru
router.post('/', async (req, res) => {
    const courseName = typeof req.body?.courseName === 'string' ? req.body.courseName.trim() : '';
    const dayOfWeek = typeof req.body?.dayOfWeek === 'string' ? req.body.dayOfWeek.trim() : '';
    const startTime = typeof req.body?.startTime === 'string' ? req.body.startTime.trim() : '';
    const endTime = typeof req.body?.endTime === 'string' ? req.body.endTime.trim() : '';
    const room = typeof req.body?.room === 'string' ? req.body.room.trim() : '';
    const lecturer = typeof req.body?.lecturer === 'string' ? req.body.lecturer.trim() : '';

    if (!courseName || !dayOfWeek || !startTime || !endTime) {
        return res.status(400).json({
            error: 'Nama mata kuliah, hari, jam mulai, dan jam selesai wajib diisi'
        });
    }
    if (courseName.length > 120 || room.length > 120 || lecturer.length > 120) {
        return res.status(400).json({ error: 'Nama mata kuliah, ruangan, atau dosen terlalu panjang' });
    }
    if (!VALID_DAYS.includes(dayOfWeek)) {
        return res.status(400).json({ error: 'Hari jadwal tidak valid' });
    }
    if (!validateTimeRange(startTime, endTime)) {
        return res.status(400).json({ error: 'Rentang waktu jadwal tidak valid' });
    }

    if (isDemoFallback(req)) {
        const newSchedule = {
            id: nextDemoScheduleId++,
            userId: req.userId,
            courseName,
            dayOfWeek,
            startTime,
            endTime,
            room: room || null,
            lecturer: lecturer || null
        };
        demoSchedules.push(newSchedule);
        return res.status(201).json(newSchedule);
    }

    try {
        const newSchedule = await prisma.schedule.create({
            data: {
                userId: req.userId,
                courseName,
                dayOfWeek,
                startTime,
                endTime,
                room: room || null,
                lecturer: lecturer || null
            }
        });
        res.status(201).json(newSchedule);
    } catch (error) {
        if (req.isDemo) {
            const newSchedule = {
                id: nextDemoScheduleId++,
                userId: req.userId,
                courseName,
                dayOfWeek,
                startTime,
                endTime,
                room: room || null,
                lecturer: lecturer || null
            };
            demoSchedules.push(newSchedule);
            return res.status(201).json(newSchedule);
        }
        console.error('Gagal menyimpan jadwal:', error);
        res.status(500).json({ error: 'Gagal menyimpan jadwal ke database' });
    }
});

// DELETE: Menghapus jadwal berdasarkan ID
router.delete('/:id', async (req, res) => {
    const scheduleId = Number(req.params.id);

    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
        return res.status(400).json({ error: 'ID jadwal tidak valid' });
    }

    if (isDemoFallback(req)) {
        const initialLength = demoSchedules.length;
        demoSchedules = demoSchedules.filter(schedule => schedule.id !== scheduleId);
        if (demoSchedules.length === initialLength) {
            return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
        }
        return res.json({ message: 'Jadwal berhasil dihapus' });
    }

    try {
        await prisma.schedule.delete({
            where: {
                id: scheduleId,
                userId: req.userId
            }
        });
        res.json({ message: 'Jadwal berhasil dihapus' });
    } catch (error) {
        if (error.code === 'P2025') {
            return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
        }
        console.error('Gagal menghapus jadwal:', error);
        res.status(500).json({ error: 'Gagal menghapus jadwal' });
    }
});

module.exports = router;
module.exports.validateTimeRange = validateTimeRange;
module.exports.VALID_DAYS = VALID_DAYS;