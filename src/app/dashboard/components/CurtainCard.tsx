'use client';

import { FiTrash2, FiClock } from 'react-icons/fi';
import { format } from 'date-fns';

interface Curtain {
  _id: string;
  name: string;
  uuid: string;
  currentPosition: number;
  lastUpdated: string;
}

interface CurtainCardProps {
  curtain: Curtain;
  onSelect: () => void;
  onDelete: () => void;
}

export default function CurtainCard({ curtain, onSelect, onDelete }: CurtainCardProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div
      onClick={onSelect}
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden"
    >
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{curtain.name}</h3>
            <p className="text-sm text-gray-500">UUID: {curtain.uuid}</p>
          </div>
          <button
            onClick={handleDelete}
            className="text-red-500 hover:text-red-700 transition-colors"
          >
            <FiTrash2 size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-600">Position</span>
              <span className="font-semibold text-gray-900">{curtain.currentPosition}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${curtain.currentPosition}%` }}
              />
            </div>
          </div>

          <div className="flex items-center text-xs text-gray-500">
            <FiClock size={12} className="mr-1" />
            <span>
              Updated {format(new Date(curtain.lastUpdated), 'MMM d, yyyy h:mm a')}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 px-6 py-3 text-center">
        <span className="text-sm text-blue-600 font-medium">Click to control</span>
      </div>
    </div>
  );
}
