import React, { useState } from 'react';
import axios from 'axios';

const TestConnection = () => {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  // Use the same configuration as AuthContext
  const apiURL = 'http://localhost:5001/api';

  const testHealth = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${apiURL}/health`, {
        timeout: 10000,
        withCredentials: true
      });
      setResult(`✅ Health check successful: ${JSON.stringify(response.data)}`);
    } catch (error) {
      setResult(`❌ Health check failed: ${error.message}`);
      console.error('Health check error:', error);
      if (error.code === 'ERR_NETWORK') {
        setResult(`❌ Network Error: Cannot connect to backend. Is it running on port 5001?`);
      }
    }
    setLoading(false);
  };

  const testLogin = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${apiURL}/auth/login`, {
        email: 'admin@nephealth.com',
        password: 'password123'
      }, {
        timeout: 10000,
        withCredentials: true
      });
      setResult(`✅ Login test successful: Welcome ${response.data.user.firstName}!`);
    } catch (error) {
      console.error('Login test error:', error);
      if (error.code === 'ERR_NETWORK') {
        setResult(`❌ Network Error: Cannot connect to backend. Check CORS settings.`);
      } else if (error.response?.status === 400) {
        setResult(`❌ Login failed: ${error.response.data.message || 'Invalid credentials'}`);
      } else {
        setResult(`❌ Login test failed: ${error.message}`);
      }
    }
    setLoading(false);
  };

  return (
    <div className="p-8 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">API Connection Test</h2>
      
      <div className="space-y-4">
        <button 
          onClick={testHealth}
          disabled={loading}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? 'Testing...' : 'Test Health Endpoint'}
        </button>
        
        <button 
          onClick={testLogin}
          disabled={loading}
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 disabled:opacity-50 ml-4"
        >
          {loading ? 'Testing...' : 'Test Login Endpoint'}
        </button>
      </div>

      {result && (
        <div className="mt-4 p-4 bg-gray-100 rounded">
          <pre className="text-sm">{result}</pre>
        </div>
      )}
    </div>
  );
};

export default TestConnection;
