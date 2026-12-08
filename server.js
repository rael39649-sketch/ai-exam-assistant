// Backend sederhana: API key disimpan di server, bukan di browser/APK.
require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
app.use(express.json({ limit: '8mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/ask', async (req, res) => {
  try {
    const { message, image } = req.body || {};
    if ((!message || typeof message !== 'string') && !image) {
      return res.status(400).json({ error: 'Masukkan pertanyaan atau foto.' });
    }
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: 'API belum dikonfigurasi di server.' });
    }

    const content = [];
    if (message) content.push({ type: 'input_text', text: message });
    if (image && typeof image === 'string' && image.startsWith('data:image/')) {
      content.push({ type: 'input_image', image_url: image });
    }

    const apiResponse = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        instructions: [
          'Kamu adalah tutor belajar yang ramah dan sabar untuk pelajar.',
          'Jawab dalam bahasa Indonesia yang jelas dan sesuai tingkat sekolah.',
          'Untuk soal latihan, jelaskan konsep, langkah penyelesaian, rumus, dan kesimpulan.',
          'Jika soal kurang jelas, tanyakan bagian yang perlu diperjelas.',
          'Jangan mengaku pasti jika tidak yakin; sebutkan jika ada kemungkinan kesalahan.',
          'Bantu memahami materi dan latihan, bukan memfasilitasi kecurangan dalam ujian yang sedang berlangsung.'
        ].join(' '),
        input: [{ role: 'user', content }]
      })
    });

    const data = await apiResponse.json();
    if (!apiResponse.ok) {
      return res.status(apiResponse.status).json({
        error: data.error?.message || 'Layanan AI mengembalikan kesalahan.'
      });
    }
    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === 'output_text')
      .map(item => item.text)
      .join('\n').trim();

    return res.json({ answer: answer || 'AI belum memberikan jawaban. Coba lagi.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`AI Exam Assistant aktif di port ${port}`));
