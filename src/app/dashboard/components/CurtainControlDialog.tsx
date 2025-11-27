'use client';

import { useState, useEffect } from 'react';
import { FiX, FiPlus, FiTrash2, FiClock, FiSun, FiCloud, FiDroplet } from 'react-icons/fi';

interface Curtain {
  _id: string;
  name: string;
  uuid: string;
  currentPosition: number;
  lastUpdated: string;
}

interface Schedule {
  _id: string;
  name: string;
  position: number;
  time: string;
  daysOfWeek: number[];
  enabled: boolean;
}

interface CurtainControlDialogProps {
  curtain: Curtain;
  onClose: () => void;
  onUpdate: () => void;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CurtainControlDialog({ curtain, onClose, onUpdate }: CurtainControlDialogProps) {
  const [position, setPosition] = useState(curtain.currentPosition);
  const [updating, setUpdating] = useState(false);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [scheduleName, setScheduleName] = useState('');
  const [scheduleTime, setScheduleTime] = useState('08:00');
  const [schedulePosition, setSchedulePosition] = useState(100);
  const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  
  // Auto control state
  const [showAutoControl, setShowAutoControl] = useState(false);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [autoControlLoading, setAutoControlLoading] = useState(false);
  const [customLocation, setCustomLocation] = useState('');
  const [autoPreferences, setAutoPreferences] = useState({
    openAtSunrise: true,
    closeAtSunset: true,
    sunriseOffset: 30,
    sunsetOffset: -30,
    morningPosition: 100,
    eveningPosition: 0,
    closeOnRain: true,
    rainPosition: 0,
    closeOnHighTemp: true,
    highTempThreshold: 32,
    highTempPosition: 50,
    closeOnHighUV: true,
    highUVThreshold: 7,
    highUVPosition: 60,
  });

  useEffect(() => {
    fetchSchedules();
    // Update position when curtain prop changes
    setPosition(curtain.currentPosition);
  }, [curtain.currentPosition]);

  const fetchSchedules = async () => {
    try {
      const response = await fetch(`/api/schedules?curtainId=${curtain._id}`);
      if (response.ok) {
        const data = await response.json();
        setSchedules(data.schedules);
      }
    } catch (error) {
      console.error('Failed to fetch schedules:', error);
    }
  };

  const handleUpdatePosition = async () => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/curtains/${curtain._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ position }),
      });

      if (response.ok) {
        onUpdate();
        // Show success message
        alert('Curtain position updated successfully!');
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update position');
      }
    } catch (error) {
      console.error('Failed to update position:', error);
      alert('Failed to update position');
    } finally {
      setUpdating(false);
    }
  };

  const handleAddSchedule = async () => {
    if (!scheduleName.trim()) {
      alert('Please enter a schedule name');
      return;
    }

    try {
      const response = await fetch('/api/schedules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          curtainId: curtain._id,
          name: scheduleName,
          position: schedulePosition,
          time: scheduleTime,
          daysOfWeek: selectedDays,
          enabled: true,
        }),
      });

      if (response.ok) {
        setShowAddSchedule(false);
        setScheduleName('');
        setScheduleTime('08:00');
        setSchedulePosition(100);
        setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
        fetchSchedules();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to create schedule');
      }
    } catch (error) {
      console.error('Failed to create schedule:', error);
      alert('Failed to create schedule');
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) {
      return;
    }

    try {
      const response = await fetch(`/api/schedules/${scheduleId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchSchedules();
      }
    } catch (error) {
      console.error('Failed to delete schedule:', error);
    }
  };

  const handleToggleSchedule = async (scheduleId: string, enabled: boolean) => {
    try {
      const response = await fetch(`/api/schedules/${scheduleId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ enabled: !enabled }),
      });

      if (response.ok) {
        fetchSchedules();
      }
    } catch (error) {
      console.error('Failed to toggle schedule:', error);
    }
  };

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const fetchWeatherData = async (location?: string) => {
    try {
      const locationParam = location || customLocation || 'auto';
      const response = await fetch(`/api/auto-control?location=${encodeURIComponent(locationParam)}`);
      if (response.ok) {
        const data = await response.json();
        setWeatherData(data);
      }
    } catch (error) {
      console.error('Failed to fetch weather data:', error);
    }
  };

  const handleEnableAutoControl = async () => {
    setAutoControlLoading(true);
    try {
      const response = await fetch('/api/auto-control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          curtainId: curtain._id,
          preferences: autoPreferences,
          location: customLocation || 'auto'
        }),
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Auto control activated! Created ${data.created} weather-based schedules.`);
        fetchSchedules(); // Refresh schedules
        setShowAutoControl(false);
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to enable auto control');
      }
    } catch (error) {
      console.error('Failed to enable auto control:', error);
      alert('Failed to enable auto control');
    } finally {
      setAutoControlLoading(false);
    }
  };

  const getPositionColor = (pos: number) => {
    if (pos === 0) return 'text-gray-600';
    if (pos < 50) return 'text-orange-600';
    return 'text-green-600';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">{curtain.name}</h2>
            <p className="text-sm text-gray-500">UUID: {curtain.uuid}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <FiX size={24} />
          </button>
        </div>

        {/* Position Control */}
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Control Position</h3>
          
          <div className="space-y-4">
            <div className="text-center">
              <span className={`text-5xl font-bold ${getPositionColor(position)}`}>
                {position}%
              </span>
              <p className="text-sm text-gray-500 mt-2">
                {position === 0 ? 'Closed' : position === 100 ? 'Fully Open' : 'Partially Open'}
              </p>
            </div>

            <div className="px-2">
              <input
                type="range"
                min="0"
                max="100"
                value={position}
                onChange={(e) => setPosition(Number(e.target.value))}
                className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setPosition(0)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => setPosition(50)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                50%
              </button>
              <button
                onClick={() => setPosition(100)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                Open
              </button>
            </div>

            <button
              onClick={handleUpdatePosition}
              disabled={updating}
              className="w-full px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {updating ? 'Updating...' : `Apply Position (${position}%)`}
            </button>
          </div>
        </div>

        {/* Schedules */}
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Schedules</h3>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowAutoControl(!showAutoControl);
                  if (!showAutoControl && !weatherData) {
                    fetchWeatherData();
                  }
                }}
                className="flex items-center gap-2 px-3 py-2 text-green-600 hover:bg-green-50 rounded-md transition-colors"
              >
                <FiSun />
                <span>Auto Control</span>
              </button>
              <button
                onClick={() => setShowAddSchedule(!showAddSchedule)}
                className="flex items-center gap-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
              >
                <FiPlus />
                <span>Add Schedule</span>
              </button>
            </div>
          </div>

          {showAddSchedule && (
            <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Schedule Name
                </label>
                <input
                  type="text"
                  value={scheduleName}
                  onChange={(e) => setScheduleName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                  placeholder="e.g., Morning Open"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time
                  </label>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Position
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={schedulePosition}
                    onChange={(e) => setSchedulePosition(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Days of Week
                </label>
                <div className="flex gap-2">
                  {DAYS.map((day, index) => (
                    <button
                      key={index}
                      onClick={() => toggleDay(index)}
                      className={`flex-1 py-2 rounded-md transition-colors ${
                        selectedDays.includes(index)
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddSchedule(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddSchedule}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add Schedule
                </button>
              </div>
            </div>
          )}

          {showAutoControl && (
            <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6 mb-4 space-y-6">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <FiSun className="text-yellow-500" size={24} />
                  <h4 className="text-xl font-semibold text-gray-900">Auto Control Mode</h4>
                  <FiCloud className="text-blue-500" size={24} />
                </div>
                <p className="text-sm text-gray-600">
                  Automatically adjust curtains based on weather conditions
                </p>
              </div>

              <div className="bg-white rounded-lg p-4">
                <h5 className="font-medium text-gray-900 mb-3">📍 Location</h5>
                <div className="flex gap-2 max-md:flex-col">
                  <input
                    type="text"
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                    placeholder="Auto-detect, City name, or coordinates"
                  />
                  <button
                    onClick={() => fetchWeatherData()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Update Weather
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Examples: "New York", "London,UK", "28.6139,77.2090", or leave empty for auto-detection
                </p>
              </div>

              {weatherData && (
                <div className="bg-white rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 mb-3">Current Weather</h5>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="text-center">
                      <FiSun className="mx-auto text-yellow-500 mb-1" />
                      <p className="text-gray-600">Temperature</p>
                      <p className="font-semibold text-gray-500">{weatherData.weather.temperature}°C</p>
                    </div>
                    <div className="text-center">
                      <FiDroplet className="mx-auto text-blue-500 mb-1" />
                      <p className="text-gray-600">Humidity</p>
                      <p className="font-semibold text-gray-500">{weatherData.weather.humidity}%</p>
                    </div>
                    <div className="text-center">
                      <FiSun className="mx-auto text-orange-500 mb-1" />
                      <p className="text-gray-600">Sunrise</p>
                      <p className="font-semibold text-gray-500">{weatherData.weather.sunrise}</p>
                    </div>
                    <div className="text-center">
                      <FiCloud className="mx-auto text-purple-500 mb-1" />
                      <p className="text-gray-600">Sunset</p>
                      <p className="font-semibold text-gray-500">{weatherData.weather.sunset}</p>
                    </div>
                  </div>
                  <div className="mt-3 text-center">
                    <p className="text-sm text-gray-600">
                      Condition: <span className="font-medium capitalize">{weatherData.weather.condition}</span>
                      {weatherData.weather.precipitation > 0 && (
                        <span className="ml-2 text-blue-600">
                          • Rain: {weatherData.weather.precipitation.toFixed(1)}mm
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h5 className="font-medium text-gray-900">Sunrise/Sunset Control</h5>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={autoPreferences.openAtSunrise}
                      onChange={(e) => setAutoPreferences(prev => ({
                        ...prev,
                        openAtSunrise: e.target.checked
                      }))}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">Open at sunrise</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={autoPreferences.closeAtSunset}
                      onChange={(e) => setAutoPreferences(prev => ({
                        ...prev,
                        closeAtSunset: e.target.checked
                      }))}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">Close at sunset</span>
                  </label>
                </div>

                <div className="space-y-3">
                  <h5 className="font-medium text-gray-900">Weather Protection</h5>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={autoPreferences.closeOnRain}
                      onChange={(e) => setAutoPreferences(prev => ({
                        ...prev,
                        closeOnRain: e.target.checked
                      }))}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">Close on rain</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={autoPreferences.closeOnHighTemp}
                      onChange={(e) => setAutoPreferences(prev => ({
                        ...prev,
                        closeOnHighTemp: e.target.checked
                      }))}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">Close on high temperature ({'>'}
{autoPreferences.highTempThreshold}°C)</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={autoPreferences.closeOnHighUV}
                      onChange={(e) => setAutoPreferences(prev => ({
                        ...prev,
                        closeOnHighUV: e.target.checked
                      }))}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">Close on high UV ({'>'}
{autoPreferences.highUVThreshold})</span>
                  </label>
                </div>
              </div>

              {weatherData && weatherData.suggestedSchedules && (
                <div className="bg-white rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 mb-3">Suggested Schedules for Today</h5>
                  <div className="space-y-2">
                    {weatherData.suggestedSchedules.map((schedule: any, index: number) => (
                      <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-md">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{schedule.time}</p>
                          <p className="text-xs text-gray-600">{schedule.reason}</p>
                        </div>
                        <div className="text-sm text-gray-700">→ {schedule.position}%</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setShowAutoControl(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEnableAutoControl}
                  disabled={autoControlLoading}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  {autoControlLoading ? 'Activating...' : 'Activate Auto Control'}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {schedules.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FiClock className="mx-auto text-4xl mb-2" />
                <p>No schedules yet</p>
              </div>
            ) : (
              schedules.map((schedule) => (
                <div
                  key={schedule._id}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    schedule.enabled ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-200 opacity-60'
                  }`}
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{schedule.name}</h4>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                      <span>{schedule.time}</span>
                      <span>→ {schedule.position}%</span>
                      <span className="text-xs">
                        {schedule.daysOfWeek.length === 7
                          ? 'Every day'
                          : schedule.daysOfWeek.map((d) => DAYS[d]).join(', ')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={schedule.enabled}
                        onChange={() => handleToggleSchedule(schedule._id, schedule.enabled)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                    <button
                      onClick={() => handleDeleteSchedule(schedule._id)}
                      className="text-red-500 hover:text-red-700 transition-colors"
                    >
                      <FiTrash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #2563eb;
          cursor: pointer;
        }
        .slider::-moz-range-thumb {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #2563eb;
          cursor: pointer;
          border: none;
        }
      `}</style>
    </div>
  );
}
