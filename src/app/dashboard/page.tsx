'use client';

import { useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { FiPlus, FiLogOut, FiSettings } from 'react-icons/fi';
import AddCurtainDialog from './components/AddCurtainDialog';
import CurtainCard from './components/CurtainCard';
import CurtainControlDialog from './components/CurtainControlDialog';

interface Curtain {
  _id: string;
  name: string;
  uuid: string;
  currentPosition: number;
  lastUpdated: string;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [curtains, setCurtains] = useState<Curtain[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedCurtain, setSelectedCurtain] = useState<Curtain | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchCurtains();
    }
  }, [status]);

  const fetchCurtains = async () => {
    try {
      const response = await fetch('/api/curtains');
      if (response.ok) {
        const data = await response.json();
        setCurtains(data.curtains);
      }
    } catch (error) {
      console.error('Failed to fetch curtains:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCurtain = async (name: string, uuid: string) => {
    try {
      const response = await fetch('/api/curtains', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, uuid }),
      });

      if (response.ok) {
        setShowAddDialog(false);
        fetchCurtains();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to add curtain');
      }
    } catch (error) {
      console.error('Failed to add curtain:', error);
      alert('Failed to add curtain');
    }
  };

  const handleDeleteCurtain = async (id: string) => {
    if (!confirm('Are you sure you want to delete this curtain?')) {
      return;
    }

    try {
      const response = await fetch(`/api/curtains/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchCurtains();
      }
    } catch (error) {
      console.error('Failed to delete curtain:', error);
    }
  };

  const handleCurtainUpdate = () => {
    fetchCurtains();
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Smart Curtain Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">Welcome, {session?.user?.name}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
            >
              <FiLogOut />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">My Curtains</h2>
          <button
            onClick={() => setShowAddDialog(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <FiPlus />
            <span>Add Curtain</span>
          </button>
        </div>

        {curtains.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <FiSettings className="mx-auto text-gray-400 text-5xl mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No curtains yet</h3>
            <p className="text-gray-600 mb-6">Get started by adding your first smart curtain</p>
            <button
              onClick={() => setShowAddDialog(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <FiPlus />
              <span>Add Your First Curtain</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {curtains.map((curtain) => (
              <CurtainCard
                key={curtain._id}
                curtain={curtain}
                onSelect={() => setSelectedCurtain(curtain)}
                onDelete={() => handleDeleteCurtain(curtain._id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Dialogs */}
      {showAddDialog && (
        <AddCurtainDialog
          onClose={() => setShowAddDialog(false)}
          onAdd={handleAddCurtain}
        />
      )}

      {selectedCurtain && (
        <CurtainControlDialog
          curtain={selectedCurtain}
          onClose={() => setSelectedCurtain(null)}
          onUpdate={handleCurtainUpdate}
        />
      )}
    </div>
  );
}
