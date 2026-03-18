const express = require('express');
const multer = require('multer');
const { Pool } = require('pg');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const path = require('path');
const cors = require('cors');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const pool = new Pool({
    user: 'EXAMPLE',
    host: 'EXAMPLE',
    database: 'EXAMPLE',
    password: 'EXAMPLE',
    port: 5432,
});

app.use(cors());
app.use(express.static('public'));
app.use('/i', express.static('uploads'));

const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, 
    max: 20,
    message: { error: 'Слишком много загрузок. Попробуйте через час.' }
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const randomName = crypto.randomBytes(4).toString('hex');
        const ext = path.extname(file.originalname);
        cb(null, randomName + ext);
    }
});

const upload = multer({ 
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (allowedTypes.includes(file.mimetype)) cb(null, true);
        else cb(new Error('Разрешены только изображения!'));
    }
});

app.post('/upload', uploadLimiter, upload.single('image'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Файл не выбран или неверный формат.' });

    try {
        const { filename, originalname, mimetype, size } = req.file;
        
        await pool.query(
            'INSERT INTO images (filename, original_name, mimetype, size) VALUES ($1, $2, $3, $4)',
            [filename, originalname, mimetype, size]
        );

        const fileUrl = `${req.protocol}://${req.get('host')}/i/${filename}`;
        
        res.json({ success: true, url: fileUrl });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера при сохранении.' });
    }
});

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Файл слишком большой (Макс 5 МБ).' });
    }
    if (err) return res.status(400).json({ error: err.message });
    next();
});

app.listen(PORT, () => console.log(`Сервер запущен на порту ${PORT}`));