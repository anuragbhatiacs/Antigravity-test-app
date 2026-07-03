import express from 'express';
import cors from 'cors';
import os from 'os';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// In-memory tasks store
let tasks = [
  {
    id: 1,
    title: 'Setup Node.js Backend & Express server',
    completed: true,
    category: 'Backend',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
  },
  {
    id: 2,
    title: 'Setup React Frontend with Vite & styling',
    completed: false,
    category: 'Frontend',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 3,
    title: 'Enable Dev Proxy for seamless API connectivity',
    completed: true,
    category: 'Infrastructure',
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 4,
    title: 'Design a premium glassmorphic dashboard UI',
    completed: false,
    category: 'Design',
    createdAt: new Date().toISOString()
  }
];

// In-memory subadmins store
let subadmins = [
  {
    id: 1,
    name: 'Sarah Connor',
    email: 'sarah.connor@example.com',
    role: 'Moderator',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    id: 2,
    name: 'John Doe',
    email: 'john.doe@example.com',
    role: 'Editor',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
  }
];

// In-memory chat messages store
let messages = [
  {
    id: 1,
    senderId: 'admin',
    receiverId: 1, // Sarah Connor
    text: "Hi Sarah, can you review the latest deployment plans?",
    timestamp: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 2,
    senderId: 1, // Sarah Connor
    receiverId: 'admin',
    text: "Sure! I'll look at the frontend logs now.",
    timestamp: new Date(Date.now() - 1800000).toISOString()
  }
];

// Helper to get system status
const getSystemMetrics = () => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memUsagePercentage = ((usedMem / totalMem) * 100).toFixed(1);

  // CPU load average (1 min, 5 min, 15 min)
  const cpus = os.cpus();
  const cpuModel = cpus.length > 0 ? cpus[0].model : 'Unknown';

  return {
    uptime: Math.floor(process.uptime()),
    memory: {
      total: (totalMem / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
      used: (usedMem / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
      percentage: memUsagePercentage
    },
    system: {
      platform: os.platform(),
      cpuModel,
      cpuCount: cpus.length
    }
  };
};

// API Routes
app.get('/api/status', (req, res) => {
  try {
    const metrics = getSystemMetrics();
    res.json({
      status: 'online',
      message: 'Server is running healthy',
      timestamp: new Date().toISOString(),
      metrics
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// GET all tasks
app.get('/api/tasks', (req, res) => {
  res.json(tasks);
});

// POST new task
app.post('/api/tasks', (req, res) => {
  const { title, category } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const newTask = {
    id: Date.now(),
    title,
    category: category || 'General',
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(newTask);
  res.status(201).json(newTask);
});

// PUT update/toggle task
app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { title, completed, category } = req.body;
  const taskIndex = tasks.findIndex(t => t.id === parseInt(id));

  if (taskIndex === -1) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const updatedTask = {
    ...tasks[taskIndex],
    ...(title !== undefined && { title }),
    ...(completed !== undefined && { completed }),
    ...(category !== undefined && { category })
  };

  tasks[taskIndex] = updatedTask;
  res.json(updatedTask);
});

// DELETE task
app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const initialLength = tasks.length;
  tasks = tasks.filter(t => t.id !== parseInt(id));

  if (tasks.length === initialLength) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json({ message: 'Task deleted successfully', deletedId: parseInt(id) });
});

// GET all subadmins
app.get('/api/subadmins', (req, res) => {
  res.json(subadmins);
});

// POST new subadmin
app.post('/api/subadmins', (req, res) => {
  const { name, email, role } = req.body;
  if (!name || !email || !role) {
    return res.status(400).json({ error: 'Name, email, and role are required' });
  }

  const newSubadmin = {
    id: Date.now(),
    name,
    email,
    role,
    createdAt: new Date().toISOString()
  };

  subadmins.unshift(newSubadmin);
  res.status(201).json(newSubadmin);
});

// DELETE subadmin
app.delete('/api/subadmins/:id', (req, res) => {
  const { id } = req.params;
  const initialLength = subadmins.length;
  subadmins = subadmins.filter(s => s.id !== parseInt(id));

  if (subadmins.length === initialLength) {
    return res.status(404).json({ error: 'Subadmin not found' });
  }

  res.json({ message: 'Subadmin deleted successfully', deletedId: parseInt(id) });
});

// GET messages for a specific subadmin
app.get('/api/messages/:subadminId', (req, res) => {
  const { subadminId } = req.params;
  const id = parseInt(subadminId);
  const conversation = messages.filter(m => 
    (m.senderId === 'admin' && m.receiverId === id) ||
    (m.senderId === id && m.receiverId === 'admin')
  );
  // Sort by timestamp
  conversation.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  res.json(conversation);
});

// POST message from admin to a subadmin
app.post('/api/messages', (req, res) => {
  const { receiverId, text } = req.body;
  if (!receiverId || !text) {
    return res.status(400).json({ error: 'Receiver ID and message text are required' });
  }

  const recId = parseInt(receiverId);

  // Verify subadmin exists
  const subadmin = subadmins.find(s => s.id === recId);
  if (!subadmin) {
    return res.status(404).json({ error: 'Target subadmin not found' });
  }

  const newMsg = {
    id: Date.now(),
    senderId: 'admin',
    receiverId: recId,
    text,
    timestamp: new Date().toISOString()
  };

  messages.push(newMsg);

  // Context-aware auto-reply simulation pool
  const replies = [
    `Hi Admin, I'm checking the ${subadmin.role.toLowerCase()} logs right now.`,
    "Understood. Starting on this task immediately.",
    "Acknowledged. Let me run some quick local tests first.",
    "Got it! Let me know if you need me to compile a progress report.",
    "On it. Will update you as soon as it's completed.",
    "Thanks for the ping. I'm investigating the metrics now."
  ];

  // Auto-reply after 1.5 seconds
  setTimeout(() => {
    // Check if the subadmin still exists
    if (subadmins.some(s => s.id === recId)) {
      const randomReply = replies[Math.floor(Math.random() * replies.length)];
      messages.push({
        id: Date.now() + 1, // Ensure distinct ID
        senderId: recId,
        receiverId: 'admin',
        text: randomReply,
        timestamp: new Date().toISOString()
      });
    }
  }, 1500);

  res.status(201).json(newMsg);
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
