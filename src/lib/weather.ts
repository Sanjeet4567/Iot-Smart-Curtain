// Weather service for auto control mode
import { format, addDays, parseISO } from 'date-fns';

export interface WeatherData {
  location: string;
  temperature: number;
  humidity: number;
  condition: string;
  windSpeed: number;
  uvIndex: number;
  sunrise: string;
  sunset: string;
  precipitation: number;
  cloudCover: number;
}

export interface AutoSchedule {
  time: string;
  position: number;
  reason: string;
  enabled: boolean;
}

export class WeatherService {
  // Support multiple weather APIs
  private static readonly API_KEY = process.env.NEXT_PUBLIC_WEATHER_API_KEY || 'demo';
  private static readonly API_PROVIDER = process.env.NEXT_PUBLIC_WEATHER_PROVIDER || 'openweather'; // 'openweather', 'weatherapi', 'accuweather'
  private static readonly DEFAULT_LOCATION = process.env.NEXT_PUBLIC_DEFAULT_LOCATION || 'auto';
  
  // API URLs for different providers
  private static readonly API_URLS = {
    openweather: 'https://api.openweathermap.org/data/2.5',
    weatherapi: 'https://api.weatherapi.com/v1',
    accuweather: 'http://dataservice.accuweather.com'
  };

  static async getWeatherData(location: string = 'auto'): Promise<WeatherData | null> {
    try {
      // Use mock data if no API key provided
      if (this.API_KEY === 'demo') {
        console.log('🌤️ Using mock weather data (no API key provided)');
        return this.getMockWeatherData();
      }

      // Determine which location to use
      let locationQuery = location;
      
      // If 'auto' is requested, use default location from env or IP detection
      if (location === 'auto') {
        if (this.DEFAULT_LOCATION && this.DEFAULT_LOCATION !== 'auto' && this.DEFAULT_LOCATION.trim() !== '') {
          locationQuery = this.DEFAULT_LOCATION;
          console.log(`🌤️ Using configured default location: ${locationQuery}`);
        } else {
          // Fall back to IP-based detection
          const coordinates = await this.getUserLocation();
          locationQuery = coordinates ? `${coordinates.lat},${coordinates.lon}` : 'New York'; // fallback city
          console.log(`🌤️ Using auto-detected location: ${locationQuery}`);
        }
      }

      console.log(`🌤️ Fetching weather data from ${this.API_PROVIDER} for ${locationQuery}`);

      switch (this.API_PROVIDER) {
        case 'openweather':
          return await this.getOpenWeatherData(locationQuery);
        case 'weatherapi':
          return await this.getWeatherAPIData(locationQuery);
        case 'accuweather':
          return await this.getAccuWeatherData(locationQuery);
        default:
          console.warn(`Unknown weather provider: ${this.API_PROVIDER}, using OpenWeatherMap`);
          return await this.getOpenWeatherData(locationQuery);
      }
    } catch (error) {
      console.error('Error fetching weather data:', error);
      console.log('🌤️ Falling back to mock weather data');
      return this.getMockWeatherData();
    }
  }

  private static async getUserLocation(): Promise<{lat: number, lon: number} | null> {
    try {
      // Try to get user's location via IP (free service)
      const response = await fetch('http://ip-api.com/json/');
      const data = await response.json();
      if (data.status === 'success') {
        return { lat: data.lat, lon: data.lon };
      }
    } catch (error) {
      console.log('Could not determine user location');
    }
    return null;
  }

  // OpenWeatherMap implementation (Recommended)
  private static async getOpenWeatherData(location: string): Promise<WeatherData | null> {
    const baseUrl = this.API_URLS.openweather;
    
    // Determine if location is coordinates or city name
    const isCoordinates = location.includes(',');
    const currentWeatherUrl = isCoordinates
      ? `${baseUrl}/weather?lat=${location.split(',')[0]}&lon=${location.split(',')[1]}&appid=${this.API_KEY}&units=metric`
      : `${baseUrl}/weather?q=${location}&appid=${this.API_KEY}&units=metric`;

    const response = await fetch(currentWeatherUrl);
    if (!response.ok) throw new Error('OpenWeatherMap API request failed');
    
    const data = await response.json();
    
    // Convert sunrise/sunset from Unix timestamp
    const sunrise = new Date(data.sys.sunrise * 1000);
    const sunset = new Date(data.sys.sunset * 1000);

    return {
      location: data.name,
      temperature: Math.round(data.main.temp),
      humidity: data.main.humidity,
      condition: data.weather[0].description.toLowerCase(),
      windSpeed: Math.round(data.wind.speed * 3.6), // Convert m/s to km/h
      uvIndex: 5, // OpenWeatherMap requires separate UV call (would need to fetch separately)
      sunrise: format(sunrise, 'HH:mm'),
      sunset: format(sunset, 'HH:mm'),
      precipitation: data.rain?.['1h'] || data.snow?.['1h'] || 0,
      cloudCover: data.clouds.all,
    };
  }

  // WeatherAPI implementation (Current)
  private static async getWeatherAPIData(location: string): Promise<WeatherData | null> {
    const baseUrl = this.API_URLS.weatherapi;
    
    const response = await fetch(
      `${baseUrl}/current.json?key=${this.API_KEY}&q=${location}&aqi=no`
    );
    if (!response.ok) throw new Error('WeatherAPI request failed');
    
    const data = await response.json();
    
    // Get astronomy data for sunrise/sunset
    const astroResponse = await fetch(
      `${baseUrl}/astronomy.json?key=${this.API_KEY}&q=${location}&dt=${format(new Date(), 'yyyy-MM-dd')}`
    );
    const astroData = await astroResponse.json();

    return {
      location: data.location.name,
      temperature: data.current.temp_c,
      humidity: data.current.humidity,
      condition: data.current.condition.text.toLowerCase(),
      windSpeed: data.current.wind_kph,
      uvIndex: data.current.uv,
      sunrise: astroData.astronomy.astro.sunrise,
      sunset: astroData.astronomy.astro.sunset,
      precipitation: data.current.precip_mm,
      cloudCover: data.current.cloud,
    };
  }

  // AccuWeather implementation (Enterprise)
  private static async getAccuWeatherData(location: string): Promise<WeatherData | null> {
    // AccuWeather requires location key, which needs a separate API call
    // This is a simplified implementation
    throw new Error('AccuWeather implementation requires additional setup for location keys');
  }

  private static getMockWeatherData(): WeatherData {
    // Mock data for demonstration
    const now = new Date();
    const sunrise = new Date(now);
    sunrise.setHours(6, 30, 0, 0);
    const sunset = new Date(now);
    sunset.setHours(18, 45, 0, 0);

    return {
      location: 'Your Location',
      temperature: Math.floor(Math.random() * 15) + 20, // 20-35°C
      humidity: Math.floor(Math.random() * 30) + 40, // 40-70%
      condition: ['clear', 'partly cloudy', 'cloudy', 'rainy'][Math.floor(Math.random() * 4)],
      windSpeed: Math.floor(Math.random() * 20) + 5, // 5-25 kph
      uvIndex: Math.floor(Math.random() * 10) + 1, // 1-10
      sunrise: format(sunrise, 'HH:mm'),
      sunset: format(sunset, 'HH:mm'),
      precipitation: Math.random() * 5, // 0-5mm
      cloudCover: Math.floor(Math.random() * 100), // 0-100%
    };
  }

  static generateAutoSchedules(weather: WeatherData, preferences: AutoControlPreferences): AutoSchedule[] {
    const schedules: AutoSchedule[] = [];
    const now = new Date();

    // Morning opening based on sunrise
    if (preferences.openAtSunrise) {
      const sunriseTime = this.parseTime(weather.sunrise);
      const adjustedTime = new Date(sunriseTime.getTime() + (preferences.sunriseOffset * 60000));
      
      schedules.push({
        time: format(adjustedTime, 'HH:mm'),
        position: preferences.morningPosition,
        reason: `Open at sunrise (${weather.sunrise})`,
        enabled: true,
      });
    }

    // Weather-based adjustments
    if (weather.condition.includes('rain') || weather.precipitation > 2) {
      schedules.push({
        time: format(new Date(now.getTime() + 300000), 'HH:mm'), // 5 minutes from now
        position: preferences.rainPosition,
        reason: `Rain detected (${weather.precipitation.toFixed(1)}mm)`,
        enabled: preferences.closeOnRain,
      });
    }

    // High temperature protection
    if (weather.temperature > preferences.highTempThreshold) {
      const hotTime = new Date(now);
      hotTime.setHours(12, 0, 0, 0); // Noon
      
      schedules.push({
        time: format(hotTime, 'HH:mm'),
        position: preferences.highTempPosition,
        reason: `High temperature (${weather.temperature}°C)`,
        enabled: preferences.closeOnHighTemp,
      });
    }

    // High UV protection
    if (weather.uvIndex > preferences.highUVThreshold) {
      const uvTime = new Date(now);
      uvTime.setHours(11, 0, 0, 0);
      
      schedules.push({
        time: format(uvTime, 'HH:mm'),
        position: preferences.highUVPosition,
        reason: `High UV index (${weather.uvIndex})`,
        enabled: preferences.closeOnHighUV,
      });
    }

    // Evening closing based on sunset
    if (preferences.closeAtSunset) {
      const sunsetTime = this.parseTime(weather.sunset);
      const adjustedTime = new Date(sunsetTime.getTime() + (preferences.sunsetOffset * 60000));
      
      schedules.push({
        time: format(adjustedTime, 'HH:mm'),
        position: preferences.eveningPosition,
        reason: `Close at sunset (${weather.sunset})`,
        enabled: true,
      });
    }

    return schedules.filter(schedule => {
      const scheduleTime = this.parseTime(schedule.time);
      return scheduleTime > now; // Only future schedules
    });
  }

  private static parseTime(timeStr: string): Date {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  }
}

export interface AutoControlPreferences {
  // Sunrise/Sunset settings
  openAtSunrise: boolean;
  closeAtSunset: boolean;
  sunriseOffset: number; // minutes
  sunsetOffset: number; // minutes
  morningPosition: number; // 0-100%
  eveningPosition: number; // 0-100%

  // Weather-based settings
  closeOnRain: boolean;
  rainPosition: number; // 0-100%
  
  closeOnHighTemp: boolean;
  highTempThreshold: number; // Celsius
  highTempPosition: number; // 0-100%
  
  closeOnHighUV: boolean;
  highUVThreshold: number; // UV index
  highUVPosition: number; // 0-100%
  
  // Wind protection
  closeOnHighWind: boolean;
  highWindThreshold: number; // km/h
  windPosition: number; // 0-100%
}

export const DEFAULT_AUTO_PREFERENCES: AutoControlPreferences = {
  openAtSunrise: true,
  closeAtSunset: true,
  sunriseOffset: 30, // 30 minutes after sunrise
  sunsetOffset: -30, // 30 minutes before sunset
  morningPosition: 100, // Fully open
  eveningPosition: 0, // Fully closed

  closeOnRain: true,
  rainPosition: 0, // Fully closed

  closeOnHighTemp: true,
  highTempThreshold: 32, // 32°C
  highTempPosition: 50, // Half closed

  closeOnHighUV: true,
  highUVThreshold: 7, // UV index 7+
  highUVPosition: 60, // Partially closed

  closeOnHighWind: false,
  highWindThreshold: 30, // 30 km/h
  windPosition: 20, // Mostly closed
};