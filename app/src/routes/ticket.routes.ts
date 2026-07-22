import { Router } from 'express';
import { ticketController } from '../controllers/ticket.controller.ts';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

// Configure multer self-contained for Ticket attachments
const uploadDir = path.join(process.cwd(), 'uploads', 'attachments');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'attach-' + uniqueSuffix + ext);
  },
});

const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv'];

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB limit per file
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Formato de arquivo não permitido: ${ext}`));
    }
  },
});

router.get('/', ticketController.getTickets);
router.post('/', ticketController.createTicket);
router.post('/upload', upload.array('attachments'), ticketController.createTicketWithAttachments);
router.post('/bulk-delete', ticketController.bulkDelete);
router.delete('/:id', ticketController.deleteTicket);

export default router;
export { router as ticketRouter };
