import React, { useState, useEffect } from 'react';
import { Send, MessageCircle, BarChart3, RefreshCw, Users, Smartphone, CheckCircle, AlertCircle } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000'; // Adjust this to your FastAPI server URL

const MessagingApp = () => {
  const [stats, setStats] = useState({
    daily_sent: 0,
    daily_limit: 1500,
    remaining: 1500,
    sms_count: 0,
    whatsapp_count: 0
  });
  const [messages, setMessages] = useState([]);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userSession] = useState(() => `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Fetch stats
  const fetchStats = async () => {
    try {
      const response = await fetch(`https://supportive-youthfulness-production-5697.up.railway.app/api/user/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  // Fetch active messages
  const fetchMessages = async () => {
    try {
      const response = await fetch(`https://supportive-youthfulness-production-5697.up.railway.app/api/user/messages`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
        if (data.length > 0 && !selectedMessage) {
          setSelectedMessage(data[0]);
        }
      }
    } catch (err) {
      setError('Failed to fetch messages');
    }
  };

  // Get random contacts
  const getRandomContacts = async () => {
    if (!selectedMessage) {
      setError('Please select a message first');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(
        `https://supportive-youthfulness-production-5697.up.railway.app/api/user/random-contacts?message_id=${selectedMessage.id}&user_session=${userSession}`
      );
      
      if (response.ok) {
        const data = await response.json();
        setContacts(data.contacts);
        setSuccess(`Loaded ${data.contacts.length} available contacts`);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Failed to fetch contacts');
      }
    } catch (err) {
      setError('Failed to fetch contacts');
    } finally {
      setLoading(false);
    }
  };

  // Send SMS batch
  const sendSMSBatch = async () => {
    if (!selectedMessage) {
      setError('Please select a message first');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(`https://supportive-youthfulness-production-5697.up.railway.app/api/user/send-batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message_id: selectedMessage.id,
          user_session: userSession
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess(`SMS batch prepared! ${data.sent_count} contacts ready.`);
        
        // Auto-open SMS apps for each contact
        data.contacts.forEach((contact, index) => {
          setTimeout(() => {
            window.open(contact.url, '_blank');
          }, index * 500); // Stagger the opens
        });
        
        await fetchStats(); // Refresh stats
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Failed to send SMS batch');
      }
    } catch (err) {
      setError('Failed to send SMS batch');
    } finally {
      setLoading(false);
    }
  };

  // Send WhatsApp batch
  const sendWhatsAppBatch = async () => {
    if (!selectedMessage) {
      setError('Please select a message first');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(`https://supportive-youthfulness-production-5697.up.railway.app/api/user/send-whatsapp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message_id: selectedMessage.id,
          user_session: userSession
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess(`WhatsApp batch prepared! ${data.sent_count} contacts ready.`);
        
        // Auto-open WhatsApp for each contact
        data.contacts.forEach((contact, index) => {
          setTimeout(() => {
            window.open(contact.url, '_blank');
          }, index * 500); // Stagger the opens
        });
        
        await fetchStats(); // Refresh stats
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Failed to send WhatsApp batch');
      }
    } catch (err) {
      setError('Failed to send WhatsApp batch');
    } finally {
      setLoading(false);
    }
  };

  // Clear notifications
  const clearNotifications = () => {
    setError('');
    setSuccess('');
  };

  useEffect(() => {
    fetchStats();
    fetchMessages();
  }, []);

  const StatsCard = ({ title, value, icon: Icon, color = "blue" }) => (
    <div className={`bg-white rounded-xl shadow-lg p-6 border-l-4 border-${color}-500`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <Icon className={`w-8 h-8 text-${color}-500`} />
      </div>
    </div>
  );

  const ProgressBar: React.FC<ProgressBarProps> = ({ current, max, label }) => {
    const percentage = Math.min((current / max) * 100, 100);
    const isNearLimit = percentage > 80;
    
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">{label}</span>
          <span className="text-sm text-gray-500">{current}/{max}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-300 ${
              isNearLimit ? 'bg-red-500' : 'bg-blue-500'
            }`}
            style={{ width: `${percentage}%` }}
          ></div>
        </div>
        <div className="mt-2 text-right">
          <span className={`text-sm font-medium ${isNearLimit ? 'text-red-600' : 'text-green-600'}`}>
            {max - current} remaining
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-lg border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <MessageCircle className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Messaging Dashboard</h1>
            </div>
            <button
              onClick={fetchStats}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex space-x-4 mb-8">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'messaging', label: 'Send Messages', icon: Send },
            { id: 'contacts', label: 'Contacts', icon: Users }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Notifications */}
      {(error || success) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <div className={`p-4 rounded-lg flex items-center justify-between ${
            error ? 'bg-red-100 border border-red-300' : 'bg-green-100 border border-green-300'
          }`}>
            <div className="flex items-center space-x-2">
              {error ? (
                <AlertCircle className="w-5 h-5 text-red-600" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-600" />
              )}
              <span className={error ? 'text-red-800' : 'text-green-800'}>
                {error || success}
              </span>
            </div>
            <button
              onClick={clearNotifications}
              className="text-gray-500 hover:text-gray-700"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatsCard
                title="Messages Sent Today"
                value={stats.daily_sent}
                icon={Send}
                color="blue"
              />
              <StatsCard
                title="SMS Sent"
                value={stats.sms_count}
                icon={Smartphone}
                color="green"
              />
              <StatsCard
                title="WhatsApp Sent"
                value={stats.whatsapp_count}
                icon={MessageCircle}
                color="green"
              />
              <StatsCard
                title="Daily Limit"
                value={stats.daily_limit}
                icon={BarChart3}
                color="gray"
              />
            </div>

            {/* Progress Bar */}
            <ProgressBar
              current={stats.daily_sent}
              max={stats.daily_limit}
              label="Daily Usage"
            />
          </div>
        )}

        {/* Messaging Tab */}
        {activeTab === 'messaging' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Message Selection */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Select Message</h2>
              <div className="space-y-3">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                      selectedMessage?.id === message.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedMessage(message)}
                  >
                    <h3 className="font-medium text-gray-900">{message.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">{message.content}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Send Actions */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Send Messages</h2>
              
              {selectedMessage && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-900">Selected Message:</h3>
                  <p className="text-sm text-gray-600 mt-1">{selectedMessage.content}</p>
                </div>
              )}

              <div className="space-y-4">
                <button
                  onClick={sendSMSBatch}
                  disabled={loading || !selectedMessage}
                  className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  <Smartphone className="w-5 h-5" />
                  <span>{loading ? 'Processing...' : 'Send SMS Batch'}</span>
                </button>

                <button
                  onClick={sendWhatsAppBatch}
                  disabled={loading || !selectedMessage}
                  className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{loading ? 'Processing...' : 'Send WhatsApp Batch'}</span>
                </button>
              </div>

              <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> Clicking send will automatically open your SMS/WhatsApp apps with pre-filled messages for each contact in the batch.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Contacts Tab */}
        {activeTab === 'contacts' && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Available Contacts</h2>
              <button
                onClick={getRandomContacts}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                <Users className="w-4 h-4" />
                <span>{loading ? 'Loading...' : 'Load Contacts'}</span>
              </button>
            </div>

            {contacts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {contacts.map((contact) => (
                  <div key={contact.id} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <h3 className="font-medium text-gray-900">{contact.name}</h3>
                    <p className="text-sm text-gray-600">{contact.phone}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No contacts loaded. Click "Load Contacts" to fetch available contacts.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagingApp;