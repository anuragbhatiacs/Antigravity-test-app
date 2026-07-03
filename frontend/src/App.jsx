import { useState, useEffect } from 'react';

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('connecting');
  const [metrics, setMetrics] = useState(null);
  const [latency, setLatency] = useState(0);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('General');
  const [error, setError] = useState(null);

  // Subadmin States
  const [subadmins, setSubadmins] = useState([]);
  const [activeTab, setActiveTab] = useState('diagnostics');
  const [subadminName, setSubadminName] = useState('');
  const [subadminEmail, setSubadminEmail] = useState('');
  const [subadminRole, setSubadminRole] = useState('Moderator');
  const [subadminError, setSubadminError] = useState(null);
  const [subadminLoading, setSubadminLoading] = useState(true);

  // Chat States
  const [activeChatSubadmin, setActiveChatSubadmin] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessageText, setNewMessageText] = useState('');

  // Fetch status and metrics
  const fetchStatusAndMetrics = async () => {
    const startTime = performance.now();
    try {
      const response = await fetch('/api/status');
      if (!response.ok) throw new Error('Failed to fetch status');
      const data = await response.json();
      
      const endTime = performance.now();
      setLatency(Math.round(endTime - startTime));
      setStatus('online');
      setMetrics(data.metrics);
      setError(null);
    } catch (err) {
      setStatus('offline');
      setLatency(0);
      setMetrics(null);
      console.error('Status fetch failed:', err);
    }
  };

  // Fetch all tasks
  const fetchTasks = async () => {
    try {
      const response = await fetch('/api/tasks');
      if (!response.ok) throw new Error('Failed to fetch tasks');
      const data = await response.json();
      setTasks(data);
      setLoading(false);
    } catch (err) {
      setError('Could not retrieve tasks from backend.');
      setLoading(false);
      console.error('Task fetch failed:', err);
    }
  };

  // Lifecycle
  useEffect(() => {
    // Initial fetch
    fetchStatusAndMetrics();
    fetchTasks();
    fetchSubadmins();

    // Poll server status every 5 seconds
    const interval = setInterval(fetchStatusAndMetrics, 5000);
    return () => clearInterval(interval);
  }, []);

  // Poll messages every 2 seconds when chat is open
  useEffect(() => {
    if (!activeChatSubadmin) return;

    fetchMessages(activeChatSubadmin.id);
    const chatInterval = setInterval(() => {
      fetchMessages(activeChatSubadmin.id);
    }, 2000);

    return () => clearInterval(chatInterval);
  }, [activeChatSubadmin]);

  // Scroll chat messages to bottom
  const scrollToBottom = () => {
    const chatContainer = document.getElementById('chat-messages-area');
    if (chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  };

  useEffect(() => {
    if (activeChatSubadmin) {
      scrollToBottom();
    }
  }, [chatMessages, activeChatSubadmin]);

  // Add a task
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskTitle,
          category: newTaskCategory
        })
      });

      if (!response.ok) throw new Error('Failed to add task');
      const newTask = await response.json();
      
      setTasks(prev => [newTask, ...prev]);
      setNewTaskTitle('');
      setNewTaskCategory('General');
    } catch (err) {
      setError('Error adding task to server.');
      console.error(err);
    }
  };

  // Toggle task complete/incomplete
  const handleToggleTask = async (id, currentCompletedStatus) => {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !currentCompletedStatus })
      });

      if (!response.ok) throw new Error('Failed to update task');
      const updatedTask = await response.json();

      setTasks(prev => prev.map(t => t.id === id ? updatedTask : t));
    } catch (err) {
      setError('Error updating task.');
      console.error(err);
    }
  };

  // Delete a task
  const handleDeleteTask = async (id) => {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete task');
      
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      setError('Error deleting task.');
      console.error(err);
    }
  };

  // Fetch all subadmins
  const fetchSubadmins = async () => {
    try {
      const response = await fetch('/api/subadmins');
      if (!response.ok) throw new Error('Failed to fetch subadmins');
      const data = await response.json();
      setSubadmins(data);
      setSubadminLoading(false);
    } catch (err) {
      setSubadminError('Could not retrieve subadmins from server.');
      setSubadminLoading(false);
      console.error('Subadmin fetch failed:', err);
    }
  };

  // Add a subadmin
  const handleAddSubadmin = async (e) => {
    e.preventDefault();
    if (!subadminName.trim() || !subadminEmail.trim() || !subadminRole) return;

    try {
      const response = await fetch('/api/subadmins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: subadminName,
          email: subadminEmail,
          role: subadminRole
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create subadmin');
      }
      
      const newSubadmin = await response.json();
      setSubadmins(prev => [newSubadmin, ...prev]);
      setSubadminName('');
      setSubadminEmail('');
      setSubadminRole('Moderator');
      setSubadminError(null);
    } catch (err) {
      setSubadminError(err.message || 'Error creating subadmin.');
      console.error(err);
    }
  };

  // Delete a subadmin
  const handleDeleteSubadmin = async (id) => {
    try {
      const response = await fetch(`/api/subadmins/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete subadmin');
      
      setSubadmins(prev => prev.filter(s => s.id !== id));
      if (activeChatSubadmin && activeChatSubadmin.id === id) {
        setActiveChatSubadmin(null);
      }
    } catch (err) {
      setSubadminError('Error deleting subadmin.');
      console.error(err);
    }
  };

  // Fetch messages for a specific subadmin
  const fetchMessages = async (subadminId) => {
    try {
      const response = await fetch(`/api/messages/${subadminId}`);
      if (!response.ok) throw new Error('Failed to fetch messages');
      const data = await response.json();
      setChatMessages(data);
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  // Send message to subadmin
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activeChatSubadmin) return;

    const messageToSend = newMessageText;
    setNewMessageText(''); // Clear input immediately

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId: activeChatSubadmin.id,
          text: messageToSend
        })
      });

      if (!response.ok) throw new Error('Failed to send message');
      
      const newMsg = await response.json();
      setChatMessages(prev => [...prev, newMsg]);
    } catch (err) {
      setSubadminError('Error sending message.');
      console.error(err);
    }
  };

  // Format uptime (seconds to human readable)
  const formatUptime = (seconds) => {
    if (!seconds) return '0s';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    let result = '';
    if (hrs > 0) result += `${hrs}h `;
    if (mins > 0 || hrs > 0) result += `${mins}m `;
    result += `${secs}s`;
    return result;
  };

  // Completed task stats
  const completedCount = tasks.filter(t => t.completed).length;

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-section">
          <div className="logo-icon">🚀</div>
          <div>
            <h1 className="logo-title">StackFlow</h1>
            <p className="logo-subtitle">Full-Stack Workspace</p>
          </div>
        </div>

        <div className="connection-status">
          <span className={`status-indicator ${status}`}></span>
          <span>
            {status === 'connecting' && 'Connecting...'}
            {status === 'online' && `Backend Connected (${latency}ms)`}
            {status === 'offline' && 'Backend Offline'}
          </span>
        </div>
      </header>

      {/* Metrics Dashboard */}
      <section className="dashboard-grid">
        <div className="glass-card metric-card cyan">
          <div className="metric-header">
            <span className="metric-title">Server Uptime</span>
            <span className="metric-icon">⏱️</span>
          </div>
          <div className="metric-value">
            {metrics ? formatUptime(metrics.uptime) : 'Offline'}
          </div>
          <div className="metric-subtext">
            Node.js {metrics ? `running on ${metrics.system.platform}` : 'Metrics'}
          </div>
        </div>

        <div className="glass-card metric-card violet">
          <div className="metric-header">
            <span className="metric-title">RAM Allocation</span>
            <span className="metric-icon">💾</span>
          </div>
          <div className="metric-value">
            {metrics ? `${metrics.memory.percentage}%` : 'Offline'}
          </div>
          {metrics && (
            <div className="metric-progress-bar">
              <div 
                className="metric-progress-fill violet" 
                style={{ width: `${metrics.memory.percentage}%` }}
              ></div>
            </div>
          )}
          <div className="metric-subtext">
            {metrics ? `${metrics.memory.used} / ${metrics.memory.total} allocated` : 'Loading diagnostics'}
          </div>
        </div>

        <div className="glass-card metric-card cyan">
          <div className="metric-header">
            <span className="metric-title">API Response Latency</span>
            <span className="metric-icon">⚡</span>
          </div>
          <div className="metric-value">
            {status === 'online' ? `${latency}ms` : 'N/A'}
          </div>
          <div className="metric-subtext">
            Client-server roundtrip
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <div className="content-layout">
        {/* Left Side: Tasks Board */}
        <section className="glass-card">
          <div className="task-section-title">
            <h2>Development Roadmap</h2>
            <span className="task-count">
              {completedCount}/{tasks.length} Completed
            </span>
          </div>

          {error && (
            <div style={{ color: 'var(--accent-red)', marginBottom: '16px', fontSize: '0.9rem' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Task Entry Form */}
          <form onSubmit={handleAddTask} className="task-form-container">
            <div className="form-row">
              <input
                type="text"
                placeholder="Enter workspace task, objective or build milestone..."
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                disabled={status === 'offline'}
                required
              />
              <select
                value={newTaskCategory}
                onChange={(e) => setNewTaskCategory(e.target.value)}
                disabled={status === 'offline'}
              >
                <option value="General">General</option>
                <option value="Backend">Backend</option>
                <option value="Frontend">Frontend</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Design">Design</option>
              </select>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={status === 'offline'}
              >
                Add Objective
              </button>
            </div>
          </form>

          {/* Tasks List */}
          {loading ? (
            <div className="empty-state">
              <div className="empty-icon">⏳</div>
              <p>Loading roadmaps and API data...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📂</div>
              <p>No development objectives set. Add a milestone above!</p>
            </div>
          ) : (
            <div className="tasks-list">
              {tasks.map(task => (
                <div 
                  key={task.id} 
                  className={`task-item ${task.completed ? 'completed' : ''}`}
                >
                  <div className="task-left">
                    <label className="checkbox-container">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => handleToggleTask(task.id, task.completed)}
                      />
                      <span className="checkmark"></span>
                    </label>
                    
                    <div className="task-content">
                      <div className="task-title">{task.title}</div>
                      <div className="task-meta">
                        <span className={`category-badge ${task.category.toLowerCase()}`}>
                          {task.category}
                        </span>
                        <span className="task-date">
                          {new Date(task.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="btn-icon danger"
                    title="Delete objective"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Side: Control & Diagnostics Panel */}
        <section className="glass-card system-details">
          <div className="panel-header-tabs">
            <button 
              className={`panel-tab ${activeTab === 'diagnostics' ? 'active' : ''}`}
              onClick={() => setActiveTab('diagnostics')}
            >
              Diagnostics
            </button>
            <button 
              className={`panel-tab ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveTab('admin')}
            >
              Admin Panel
            </button>
          </div>

          {activeTab === 'diagnostics' ? (
            <>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                Real-time server state diagnostics fetched from Node.js Express server process APIs.
              </p>

              <div className="accent-box">
                <h3>Machine Environment</h3>
                <div className="detail-row">
                  <span className="detail-label">Platform OS</span>
                  <span className="detail-value">{metrics ? metrics.system.platform : 'Offline'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Node Processor</span>
                  <span className="detail-value" style={{ fontSize: '0.75rem', maxWidth: '160px', textAlign: 'right' }}>
                    {metrics ? metrics.system.cpuModel : 'Offline'}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Logical Cores</span>
                  <span className="detail-value">{metrics ? `${metrics.system.cpuCount} Cores` : 'Offline'}</span>
                </div>
              </div>

              <div className="accent-box">
                <h3>Full-Stack Configuration</h3>
                <div className="detail-row">
                  <span className="detail-label">Backend Host</span>
                  <span className="detail-value">http://localhost:5000</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Frontend Dev Proxy</span>
                  <span className="detail-value" style={{ color: 'var(--accent-cyan)' }}>Vite Proxy</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">API Endpoints</span>
                  <span className="detail-value">Express JSON</span>
                </div>
              </div>
            </>
          ) : activeChatSubadmin ? (
            <div className="chat-container">
              <div className="chat-header">
                <button 
                  className="btn-back" 
                  onClick={() => setActiveChatSubadmin(null)}
                >
                  ← Back
                </button>
                <div className="chat-header-info">
                  <span className="chat-header-name">{activeChatSubadmin.name}</span>
                  <span className="chat-header-status">
                    <span className="chat-header-status-dot"></span>
                    {activeChatSubadmin.role} • Online
                  </span>
                </div>
              </div>

              <div className="chat-messages-area" id="chat-messages-area">
                {chatMessages.length === 0 ? (
                  <div className="empty-state" style={{ padding: '24px' }}>
                    <div className="empty-icon">💬</div>
                    <p>No messages yet. Send a greeting to start the conversation!</p>
                  </div>
                ) : (
                  chatMessages.map(msg => (
                    <div 
                      key={msg.id} 
                      className={`message-bubble-wrapper ${msg.senderId === 'admin' ? 'admin' : 'subadmin'}`}
                    >
                      <div className="message-bubble">
                        {msg.text}
                      </div>
                      <span className="message-timestamp">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendMessage} className="chat-input-form">
                <input
                  type="text"
                  placeholder={`Message ${activeChatSubadmin.name}...`}
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  disabled={status === 'offline'}
                  required
                />
                <button 
                  type="submit" 
                  className="btn-send"
                  disabled={status === 'offline' || !newMessageText.trim()}
                >
                  Send
                </button>
              </form>
            </div>
          ) : (
            <div className="subadmin-panel">
              <h3>Subadmin Management</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '8px' }}>
                Create and manage sub-administrator credentials with specific system access roles.
              </p>

              {subadminError && (
                <div style={{ color: 'var(--accent-red)', fontSize: '0.9rem', marginBottom: '12px' }}>
                  ⚠️ {subadminError}
                </div>
              )}

              {/* Subadmin Form */}
              <form onSubmit={handleAddSubadmin} className="subadmin-form">
                <div className="form-group">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={subadminName}
                    onChange={(e) => setSubadminName(e.target.value)}
                    disabled={status === 'offline'}
                    required
                  />
                </div>
                <div className="form-group">
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={subadminEmail}
                    onChange={(e) => setSubadminEmail(e.target.value)}
                    disabled={status === 'offline'}
                    required
                  />
                </div>
                <div className="form-group">
                  <select
                    value={subadminRole}
                    onChange={(e) => setSubadminRole(e.target.value)}
                    disabled={status === 'offline'}
                  >
                    <option value="Moderator">Moderator</option>
                    <option value="Editor">Editor</option>
                    <option value="Support">Support</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={status === 'offline'}
                >
                  Create Subadmin
                </button>
              </form>

              {/* Subadmins List */}
              <div style={{ marginTop: '12px' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  Active Subadmins ({subadmins.length})
                </h4>

                {subadminLoading ? (
                  <div className="empty-state" style={{ padding: '24px' }}>
                    <div className="empty-icon">⏳</div>
                    <p>Loading subadmins...</p>
                  </div>
                ) : subadmins.length === 0 ? (
                  <div className="empty-state" style={{ padding: '24px' }}>
                    <div className="empty-icon">👤</div>
                    <p>No subadmins created yet.</p>
                  </div>
                ) : (
                  <div className="subadmin-list">
                    {subadmins.map(sub => {
                      const initials = sub.name ? sub.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '?';
                      return (
                        <div key={sub.id} className="subadmin-item">
                          <div className="subadmin-info">
                            <div className="subadmin-avatar">{initials}</div>
                            <div className="subadmin-details">
                              <span className="subadmin-name">{sub.name}</span>
                              <span className="subadmin-email">{sub.email}</span>
                              <span className={`role-badge ${sub.role.toLowerCase()}`}>{sub.role}</span>
                            </div>
                          </div>
                          <div className="subadmin-actions">
                            <button
                              onClick={() => {
                                setActiveChatSubadmin(sub);
                                setChatMessages([]);
                              }}
                              className="btn-icon chat"
                              title="Chat with subadmin"
                              disabled={status === 'offline'}
                            >
                              💬
                            </button>
                            <button
                              onClick={() => handleDeleteSubadmin(sub.id)}
                              className="btn-icon danger"
                              title="Delete subadmin"
                              disabled={status === 'offline'}
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <p>Built with Node.js, Express, React, and Vite</p>
        <p>
          <a href="https://vite.dev" target="_blank" rel="noreferrer">Vite Docs</a> • 
          <a href="https://expressjs.com" target="_blank" rel="noreferrer"> Express Docs</a> • 
          <a href="https://react.dev" target="_blank" rel="noreferrer"> React Docs</a>
        </p>
      </footer>
    </div>
  );
}

export default App;
