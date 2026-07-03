import express from 'express';
import cors from 'cors';
import os from 'os';
import dotenv from 'dotenv';
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  setDoc,
  getDoc
} from 'firebase/firestore';
import { db } from './firebase.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Database seeding logic
const seedDatabase = async () => {
  try {
    // Seed Tasks
    const tasksCol = collection(db, 'tasks');
    const tasksSnapshot = await getDocs(tasksCol);
    if (tasksSnapshot.empty) {
      console.log('Seeding tasks...');
      const defaultTasks = [
        {
          title: 'Setup Node.js Backend & Express server',
          completed: true,
          category: 'Backend',
          createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
        },
        {
          title: 'Setup React Frontend with Vite & styling',
          completed: false,
          category: 'Frontend',
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
        },
        {
          title: 'Enable Dev Proxy for seamless API connectivity',
          completed: true,
          category: 'Infrastructure',
          createdAt: new Date(Date.now() - 3600000).toISOString()
        },
        {
          title: 'Design a premium glassmorphic dashboard UI',
          completed: false,
          category: 'Design',
          createdAt: new Date().toISOString()
        }
      ];
      for (const t of defaultTasks) {
        await addDoc(tasksCol, t);
      }
    }

    // Seed Subadmins
    const subadminsCol = collection(db, 'subadmins');
    const subadminsSnapshot = await getDocs(subadminsCol);
    if (subadminsSnapshot.empty) {
      console.log('Seeding subadmins...');
      const defaultSubadmins = [
        {
          id: '1',
          name: 'Sarah Connor',
          email: 'sarah.connor@example.com',
          role: 'Moderator',
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
        },
        {
          id: '2',
          name: 'John Doe',
          email: 'john.doe@example.com',
          role: 'Editor',
          createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
        }
      ];
      for (const s of defaultSubadmins) {
        const { id, ...data } = s;
        await setDoc(doc(db, 'subadmins', id), data);
      }
    }

    // Seed Messages
    const messagesCol = collection(db, 'messages');
    const messagesSnapshot = await getDocs(messagesCol);
    if (messagesSnapshot.empty) {
      console.log('Seeding messages...');
      const defaultMessages = [
        {
          senderId: 'admin',
          receiverId: '1',
          text: "Hi Sarah, can you review the latest deployment plans?",
          timestamp: new Date(Date.now() - 3600000).toISOString()
        },
        {
          senderId: '1',
          receiverId: 'admin',
          text: "Sure! I'll look at the frontend logs now.",
          timestamp: new Date(Date.now() - 1800000).toISOString()
        }
      ];
      for (const m of defaultMessages) {
        await addDoc(messagesCol, m);
      }
    }
    console.log('Database check/seeding complete.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

// Helper to get system status
const getSystemMetrics = () => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memUsagePercentage = ((usedMem / totalMem) * 100).toFixed(1);

  // CPU load average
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
app.get('/api/tasks', async (req, res) => {
  try {
    const tasksCol = collection(db, 'tasks');
    const q = query(tasksCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const tasksList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(tasksList);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST new task
app.post('/api/tasks', async (req, res) => {
  const { title, category } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  try {
    const newTask = {
      title,
      category: category || 'General',
      completed: false,
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'tasks'), newTask);
    res.status(201).json({ id: docRef.id, ...newTask });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update/toggle task
app.put('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const { title, completed, category } = req.body;

  try {
    const docRef = doc(db, 'tasks', id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (completed !== undefined) updates.completed = completed;
    if (category !== undefined) updates.category = category;

    await updateDoc(docRef, updates);
    res.json({ id, ...docSnap.data(), ...updates });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE task
app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const docRef = doc(db, 'tasks', id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await deleteDoc(docRef);
    res.json({ message: 'Task deleted successfully', deletedId: id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET all subadmins
app.get('/api/subadmins', async (req, res) => {
  try {
    const subadminsCol = collection(db, 'subadmins');
    const q = query(subadminsCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const subadminsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(subadminsList);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST new subadmin
app.post('/api/subadmins', async (req, res) => {
  const { name, email, role } = req.body;
  if (!name || !email || !role) {
    return res.status(400).json({ error: 'Name, email, and role are required' });
  }

  try {
    const newSubadmin = {
      name,
      email,
      role,
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'subadmins'), newSubadmin);
    res.status(201).json({ id: docRef.id, ...newSubadmin });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE subadmin
app.delete('/api/subadmins/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const docRef = doc(db, 'subadmins', id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return res.status(404).json({ error: 'Subadmin not found' });
    }

    await deleteDoc(docRef);
    res.json({ message: 'Subadmin deleted successfully', deletedId: id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET messages for a specific subadmin
app.get('/api/messages/:subadminId', async (req, res) => {
  const { subadminId } = req.params;

  try {
    const messagesCol = collection(db, 'messages');
    
    // Query both directions (admin -> subadmin, and subadmin -> admin)
    const q1 = query(messagesCol, where('senderId', '==', 'admin'), where('receiverId', '==', subadminId));
    const q2 = query(messagesCol, where('senderId', '==', subadminId), where('receiverId', '==', 'admin'));
    
    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    
    const m1 = snap1.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const m2 = snap2.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    const conversation = [...m1, ...m2];
    conversation.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    res.json(conversation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST message from admin to a subadmin
app.post('/api/messages', async (req, res) => {
  const { receiverId, text } = req.body;
  if (!receiverId || !text) {
    return res.status(400).json({ error: 'Receiver ID and message text are required' });
  }

  try {
    // Verify subadmin exists
    const subadminRef = doc(db, 'subadmins', receiverId);
    const subadminSnap = await getDoc(subadminRef);
    if (!subadminSnap.exists()) {
      return res.status(404).json({ error: 'Target subadmin not found' });
    }
    const subadmin = subadminSnap.data();

    const newMsg = {
      senderId: 'admin',
      receiverId,
      text,
      timestamp: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'messages'), newMsg);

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
    setTimeout(async () => {
      try {
        const checkSubadmin = await getDoc(subadminRef);
        if (checkSubadmin.exists()) {
          const randomReply = replies[Math.floor(Math.random() * replies.length)];
          await addDoc(collection(db, 'messages'), {
            senderId: receiverId,
            receiverId: 'admin',
            text: randomReply,
            timestamp: new Date().toISOString()
          });
        }
      } catch (err) {
        console.error('Error sending auto-reply:', err);
      }
    }, 1500);

    res.status(201).json({ id: docRef.id, ...newMsg });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Seed DB and Start Server
seedDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
});
