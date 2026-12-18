const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');
const { prepareStudyCanvasNotes } = require('./study-session-validation');

const prisma = new PrismaClient();
const VALID_METHODS = ['POMODORO', 'BLURTING', 'FEYNMAN'];
let demoSessions = [];
let nextDemoSessionId = 1;

router.use(requireAuth);

function isDemoFallback(req) {
    return req.isDemo && req.userId === 999999;
}

router.get('/', async (req, res) => {
    if (isDemoFallback(req)) {
        return res.json(demoSessions.filter(session => session.userId === req.userId));
    }

    try {
        const sessions = await prisma.studySession.findMany({
            where: { userId: req.userId },
            orderBy: { completedAt: 'desc' }
        });
        res.json(sessions);
    } catch (error) {
        if (req.isDemo) {
            return res.json(demoSessions.filter(session => session.userId === req.userId));
        }
        console.error('Gagal mengambil sesi belajar:', error);
        res.status(500).json({ error: 'Gagal mengambil sesi belajar' });
    }
});

router.post('/', async (req, res) => {
    const methodType = typeof req.body?.methodType === 'string'
        ? req.body.methodType.trim().toUpperCase()
        : '';
    const durationMinutes = Number(req.body?.durationMinutes);
    const canvas = req.body?.canvas;
    let notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    const taskId = req.body?.taskId == null ? null : Number(req.body.taskId);

    if (!VALID_METHODS.includes(methodType)) {
        return res.status(400).json({ error: 'Metode sesi belajar tidak valid' });
    }
    if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 180) {
        return res.status(400).json({ error: 'Durasi sesi harus antara 1 sampai 180 menit' });
    }
    if (canvas !== undefined && !['BLURTING', 'FEYNMAN'].includes(methodType)) {
        return res.status(400).json({ error: 'Data canvas hanya berlaku untuk sesi Blurting atau Feynman' });
    }

    if (canvas !== undefined) {
        const canvasResult = prepareStudyCanvasNotes(methodType, canvas);
        if (canvasResult.error) {
            return res.status(400).json({ error: canvasResult.error });
        }
        notes = canvasResult.notes;
    } else if (notes.length > 5000) {
        return res.status(400).json({ error: 'Catatan sesi maksimal 5000 karakter' });
    }
    if (taskId !== null && (!Number.isInteger(taskId) || taskId < 1)) {
        return res.status(400).json({ error: 'ID tugas tidak valid' });
    }

    if (isDemoFallback(req)) {
        const session = {
            id: nextDemoSessionId++,
            userId: req.userId,
            taskId,
            methodType,
            durationMinutes,
            notes: notes || null,
            completedAt: new Date().toISOString()
        };
        demoSessions.push(session);
        return res.status(201).json(session);
    }

    try {
        if (taskId !== null) {
            const task = await prisma.task.findFirst({
                where: { id: taskId, userId: req.userId },
                select: { id: true }
            });
            if (!task) {
                return res.status(404).json({ error: 'Tugas tidak ditemukan' });
            }
        }

        const session = await prisma.studySession.create({
            data: {
                userId: req.userId,
                taskId,
                methodType,
                durationMinutes,
                notes: notes || null
            }
        });
        res.status(201).json(session);
    } catch (error) {
        if (req.isDemo) {
            const session = {
                id: nextDemoSessionId++,
                userId: req.userId,
                taskId,
                methodType,
                durationMinutes,
                notes: notes || null,
                completedAt: new Date().toISOString()
            };
            demoSessions.push(session);
            return res.status(201).json(session);
        }
        console.error('Gagal menyimpan sesi belajar:', error);
        res.status(500).json({ error: 'Gagal menyimpan sesi belajar' });
    }
});

router.delete('/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: 'ID sesi tidak valid' });
    }

    if (isDemoFallback(req)) {
        const initialLength = demoSessions.length;
        demoSessions = demoSessions.filter(session =>
            session.id !== id || session.userId !== req.userId
        );
        if (demoSessions.length === initialLength) {
            return res.status(404).json({ error: 'Sesi belajar tidak ditemukan' });
        }
        return res.json({ message: 'Sesi belajar berhasil dihapus' });
    }

    try {
        const result = await prisma.studySession.deleteMany({
            where: {
                id,
                userId: req.userId,
                methodType: { in: ['BLURTING', 'FEYNMAN'] }
            }
        });
        if (!result.count) {
            return res.status(404).json({ error: 'Sesi belajar tidak ditemukan' });
        }
        res.json({ message: 'Sesi belajar berhasil dihapus' });
    } catch (error) {
        if (req.isDemo) {
            const initialLength = demoSessions.length;
            demoSessions = demoSessions.filter(session =>
                session.id !== id || session.userId !== req.userId
            );
            if (demoSessions.length !== initialLength) {
                return res.json({ message: 'Sesi belajar berhasil dihapus' });
            }
        }
        console.error('Gagal menghapus sesi belajar:', error);
        res.status(500).json({ error: 'Gagal menghapus sesi belajar' });
    }
});

module.exports = router;
