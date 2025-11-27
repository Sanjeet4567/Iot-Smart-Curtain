# Weather API Configuration Guide

This guide shows you how to set up weather APIs for the auto control feature of your smart curtain system.

## 🌤️ Recommended Weather APIs

### 1. OpenWeatherMap (Recommended)
- **Free Tier**: 1,000 calls/day
- **Features**: Current weather, sunrise/sunset, precipitation
- **Perfect for**: Home automation projects
- **Cost**: Free tier available

**Setup Steps:**
1. Go to https://openweathermap.org/api
2. Sign up for a free account
3. Go to "API keys" in your account
4. Copy your API key
5. Add to your `.env.local` file (see below)

### 2. WeatherAPI (Currently implemented)
- **Free Tier**: 1 million calls/month
- **Features**: Current weather, astronomy, air quality
- **Perfect for**: High-frequency usage
- **Cost**: Free up to 1M calls/month

**Setup Steps:**
1. Go to https://www.weatherapi.com/
2. Sign up for a free account
3. Go to your dashboard and copy the API key
4. Add to your `.env.local` file (see below)

### 3. AccuWeather (Enterprise)
- **Free Tier**: 50 calls/day
- **Features**: Very accurate forecasts
- **Perfect for**: High accuracy requirements
- **Cost**: Limited free tier

## ⚙️ Configuration

### Add API Credentials
Add these lines to your `.env.local` file:

```env
# Weather API Configuration
NEXT_PUBLIC_WEATHER_API_KEY=your_api_key_here
NEXT_PUBLIC_WEATHER_PROVIDER=openweather

# Options for NEXT_PUBLIC_WEATHER_PROVIDER:
# - openweather (OpenWeatherMap - Recommended)
# - weatherapi (WeatherAPI - Current default)
# - accuweather (AccuWeather - Requires additional setup)
```

### Example Configurations:

#### For OpenWeatherMap:
```env
NEXT_PUBLIC_WEATHER_API_KEY=abcd1234567890abcd1234567890abcd
NEXT_PUBLIC_WEATHER_PROVIDER=openweather
```

#### For WeatherAPI:
```env
NEXT_PUBLIC_WEATHER_API_KEY=abcd1234567890abcd1234567890abcd
NEXT_PUBLIC_WEATHER_PROVIDER=weatherapi
```

## 🚀 Quick Start (OpenWeatherMap)

1. **Get API Key:**
   - Visit: https://openweathermap.org/api
   - Sign up for free
   - Navigate to "API keys" tab
   - Copy the generated key

2. **Update Configuration:**
   ```bash
   # Edit your .env.local file
   echo "NEXT_PUBLIC_WEATHER_API_KEY=YOUR_API_KEY_HERE" >> .env.local
   echo "NEXT_PUBLIC_WEATHER_PROVIDER=openweather" >> .env.local
   ```

3. **Restart Your App:**
   ```bash
   npm run dev
   ```

4. **Test Auto Control:**
   - Open a curtain control dialog
   - Click "Auto Control"
   - You should see real weather data instead of mock data

## 🔧 API Comparison

| Feature | OpenWeatherMap | WeatherAPI | AccuWeather |
|---------|---------------|------------|-------------|
| **Free Calls/Day** | 1,000 | 33,333* | 50 |
| **Current Weather** | ✅ | ✅ | ✅ |
| **Sunrise/Sunset** | ✅ | ✅ | ✅ |
| **UV Index** | ✅** | ✅ | ✅ |
| **Precipitation** | ✅ | ✅ | ✅ |
| **Setup Difficulty** | Easy | Easy | Complex |
| **Accuracy** | Good | Good | Excellent |
| **Documentation** | Excellent | Good | Good |

*WeatherAPI: 1M calls/month ÷ 30 days ≈ 33,333/day
**OpenWeatherMap UV requires separate API call

## 📍 Location Detection

The system supports multiple ways to determine location:

1. **Auto-detection**: Uses IP-based location (default)
2. **City name**: "London", "New York", "Tokyo"
3. **Coordinates**: "40.7128,-74.0060" (latitude,longitude)

## 🛠️ Troubleshooting

### No Weather Data Showing
1. Check if API key is set correctly in `.env.local`
2. Verify the API provider is supported
3. Check browser console for error messages
4. Ensure you haven't exceeded API rate limits

### Mock Data Always Shows
- This happens when `NEXT_PUBLIC_WEATHER_API_KEY` is not set
- Check your `.env.local` file exists and is in the project root
- Restart your development server after adding environment variables

### API Key Invalid
- Verify the API key is correct and active
- Some APIs require email verification before keys work
- Check if you're using the right API provider setting

## 🎯 Recommended Setup

For most users, we recommend **OpenWeatherMap**:
- Reliable and well-documented
- 1,000 free calls/day is plenty for home automation
- Easy to set up
- Widely used and trusted

Just add these two lines to your `.env.local`:
```env
NEXT_PUBLIC_WEATHER_API_KEY=your_openweather_api_key
NEXT_PUBLIC_WEATHER_PROVIDER=openweather
```

## 🔐 Security Note

The API key uses `NEXT_PUBLIC_` prefix because it needs to be accessible in the browser for client-side weather fetching. While this exposes the key in the frontend, weather APIs are designed for this usage pattern and have rate limiting to prevent abuse.