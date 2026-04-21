const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// Bill status transitions
const VALID_TRANSITIONS = {
  DRAFT: ['SUBMITTED'],
  SUBMITTED: ['APPROVED'],
  APPROVED: ['PAID'],
  PAID: []
};

function validateTransition(currentStatus, newStatus) {
  const allowedTransitions = VALID_TRANSITIONS[currentStatus];
  return allowedTransitions.includes(newStatus);
}

// GET /bills - list all bills
app.get('/bills', async (req, res) => {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};
    
    const bills = await prisma.bill.findMany({
      where,
      include: {
        vendor: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    res.json(bills);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /bills/:id - get bill detail
app.get('/bills/:id', async (req, res) => {
  try {
    const bill = await prisma.bill.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        vendor: true
      }
    });
    
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }
    
    res.json(bill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /bills - create bill (DRAFT)
app.post('/bills', async (req, res) => {
  try {
    const { vendorName, amount, dueDate } = req.body;
    
    // Validation
    if (!vendorName || !amount || !dueDate) {
      return res.status(400).json({ error: 'Vendor name, amount, and due date are required' });
    }
    
    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }
    
    // Find or create vendor
    let vendor = await prisma.vendor.findUnique({
      where: { name: vendorName }
    });
    
    if (!vendor) {
      vendor = await prisma.vendor.create({
        data: { name: vendorName }
      });
    }
    
    // Check for duplicate bills
    const existingBill = await prisma.bill.findFirst({
      where: {
        vendorId: vendor.id,
        amount: parseFloat(amount),
        dueDate: new Date(dueDate)
      }
    });
    
    if (existingBill) {
      return res.status(400).json({ error: 'Possible duplicate bill detected' });
    }
    
    // Auto-approval for amounts under 1000
    const initialStatus = parseFloat(amount) < 1000 ? 'APPROVED' : 'DRAFT';
    
    const bill = await prisma.bill.create({
      data: {
        vendorId: vendor.id,
        amount: parseFloat(amount),
        dueDate: new Date(dueDate),
        status: initialStatus
      },
      include: {
        vendor: true
      }
    });
    
    res.status(201).json(bill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /bills/:id/submit - DRAFT → SUBMITTED
app.post('/bills/:id/submit', async (req, res) => {
  try {
    const bill = await prisma.bill.findUnique({
      where: { id: parseInt(req.params.id) }
    });
    
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }
    
    if (!validateTransition(bill.status, 'SUBMITTED')) {
      return res.status(400).json({ error: 'Cannot submit bill in current status' });
    }
    
    const updatedBill = await prisma.bill.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'SUBMITTED' },
      include: {
        vendor: true
      }
    });
    
    res.json(updatedBill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /bills/:id/approve - SUBMITTED → APPROVED
app.post('/bills/:id/approve', async (req, res) => {
  try {
    const bill = await prisma.bill.findUnique({
      where: { id: parseInt(req.params.id) }
    });
    
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }
    
    if (!validateTransition(bill.status, 'APPROVED')) {
      return res.status(400).json({ error: 'Cannot approve bill in current status' });
    }
    
    const updatedBill = await prisma.bill.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'APPROVED' },
      include: {
        vendor: true
      }
    });
    
    res.json(updatedBill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /bills/:id/pay - APPROVED → PAID
app.post('/bills/:id/pay', async (req, res) => {
  try {
    const bill = await prisma.bill.findUnique({
      where: { id: parseInt(req.params.id) }
    });
    
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }
    
    if (!validateTransition(bill.status, 'PAID')) {
      return res.status(400).json({ error: 'Cannot pay bill in current status' });
    }
    
    const updatedBill = await prisma.bill.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'PAID' },
      include: {
        vendor: true
      }
    });
    
    res.json(updatedBill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
