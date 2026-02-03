import React, { useState } from 'react';
import { testConnection } from '../services/api';

const ConnectionTest = () => {
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const testn8nConnection = async () => {
    setStatus('testing');
    setMessage('Testing connection to n8n...');
    
    const result = await testConnection();
    
    if (result.success) {
      setStatus('connected');
      setMessage('✅ n8n is running!');
    } else {
      setStatus('disconnected');
      setMessage('❌ n8n is not running. Start n8n with: npx n8n start');
    }
  };

  return (
    <div className="fixed bottom-4 right-4 bg-white p-4 rounded-lg shadow-lg border">
      <h3 className="font-bold mb-2">n8n Connection</h3>
      <button
        onClick={testn8nConnection}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 mb-2"
      >
        Test Connection
      </button>
      <p className={`text-sm ${status === 'connected' ? 'text-green-600' : 'text-red-600'}`}>
        {message}
      </p>
    </div>
  );
};

export default ConnectionTest;