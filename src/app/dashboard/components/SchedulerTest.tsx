'use client';

import { useState } from 'react';

export default function SchedulerTest() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testScheduler = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/test-scheduler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test' })
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({ error: 'Failed to test scheduler' });
    } finally {
      setLoading(false);
    }
  };

  const startScheduler = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/test-scheduler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' })
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({ error: 'Failed to start scheduler' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">🔧 Scheduler Debug</h3>
      
      <div className="flex gap-3 mb-4">
        <button
          onClick={testScheduler}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Testing...' : 'Test Scheduler'}
        </button>
        
        <button
          onClick={startScheduler}
          disabled={loading}
          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
        >
          {loading ? 'Starting...' : 'Start Scheduler'}
        </button>
      </div>

      {result && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-2">Result:</h4>
          <pre className="text-sm text-gray-700 whitespace-pre-wrap overflow-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}