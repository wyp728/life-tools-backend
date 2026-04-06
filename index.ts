import express, { Request, Response } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// 静态资源：提供音频访问
app.use('/uploads/audio', express.static(path.join(__dirname, 'uploads/audio')));

// 统一回调封装
function jsonResponse(res: Response, success: boolean, data: any, message: string, statusCode: number = 200) {
  res.status(statusCode).json({ success, data, message });
}

// ------ Word (点读机) ------
app.post('/api/words', async (req, res) => {
  try {
    const { english, chinese, audioUrl } = req.body;
    if (!english || !chinese) return jsonResponse(res, false, null, 'English and Chinese are required', 400);
    const word = await prisma.word.create({ data: { english, chinese, audioUrl: audioUrl || '' } });
    jsonResponse(res, true, word, 'Word created successfully', 201);
  } catch (err: any) {
    jsonResponse(res, false, null, err.message, 500);
  }
});

app.get('/api/words', async (req, res) => {
  try {
    const words = await prisma.word.findMany({ orderBy: { id: 'desc' } });
    jsonResponse(res, true, words, 'Words fetched');
  } catch (err: any) {
    jsonResponse(res, false, null, err.message, 500);
  }
});

app.delete('/api/words/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.word.delete({ where: { id: Number(id) } });
    jsonResponse(res, true, null, 'Word deleted');
  } catch (err: any) {
    jsonResponse(res, false, null, err.message, 500);
  }
});

// ------ Ledger (记账本) ------
app.post('/api/ledgers', async (req, res) => {
  try {
    const { amount, category, remark, date } = req.body;
    
    // Validation
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return jsonResponse(res, false, null, 'Amount must be a positive number', 400);
    }
    if (!category) {
      return jsonResponse(res, false, null, 'Category is required', 400);
    }

    const ledger = await prisma.ledger.create({
      data: {
        amount: parsedAmount,
        type: 'EXPENSE', // 强制固定为减法/支出
        category,
        remark: remark || '',
        date: date ? new Date(date) : new Date(),
      }
    });
    jsonResponse(res, true, ledger, 'Ledger created', 201);
  } catch (err: any) {
    console.error(err);
    jsonResponse(res, false, null, err.message, 500);
  }
});

app.get('/api/ledgers', async (req, res) => {
  try {
    const { date } = req.query;
    let where = {};
    
    if (date && typeof date === 'string') {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      where = {
        date: {
          gte: start,
          lte: end,
        }
      };
    }

    const ledgers = await prisma.ledger.findMany({ 
      where,
      orderBy: { date: 'desc' } 
    });
    jsonResponse(res, true, ledgers, 'Ledgers fetched');
  } catch (err: any) {
    jsonResponse(res, false, null, err.message, 500);
  }
});

app.delete('/api/ledgers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.ledger.delete({ where: { id: Number(id) } });
    jsonResponse(res, true, null, 'Ledger deleted');
  } catch (err: any) {
    jsonResponse(res, false, null, err.message, 500);
  }
});

// ------ Note (备忘录) ------
app.post('/api/notes', async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) return jsonResponse(res, false, null, 'Title and content are required', 400);
    const note = await prisma.note.create({ data: { title, content } });
    jsonResponse(res, true, note, 'Note created', 201);
  } catch (err: any) {
    jsonResponse(res, false, null, err.message, 500);
  }
});

app.get('/api/notes', async (req, res) => {
  try {
    const notes = await prisma.note.findMany({ orderBy: { updatedAt: 'desc' } });
    jsonResponse(res, true, notes, 'Notes fetched');
  } catch (err: any) {
    jsonResponse(res, false, null, err.message, 500);
  }
});

app.get('/api/status', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Life Tools Backend is running on http://localhost:${port}`);
});
