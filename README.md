# Revolt Motors Voice Assistant

A real-time conversational voice interface built with the Gemini Live API, replicating the functionality of the Revolt Motors chatbot with advanced voice capabilities.

## Features

- **Real-time Voice Interaction**: Natural conversation flow with low latency
- **Multi-language Support**: Supports Hindi, English, Telugu, Tamil, Bengali, and more
- **Interruption Handling**: Users can interrupt the AI while it's speaking
- **WebSocket Communication**: Server-to-server architecture for optimal performance
- **Speech Recognition & Synthesis**: Browser-based voice input/output
- **Clean UI**: Modern, responsive interface inspired by Revolt Motors branding
- **Revolt Motors Focused**: AI assistant specifically trained on Revolt Motors information

## Technology Stack

### Backend
- **Node.js/Express**: Server framework
- **WebSocket (ws)**: Real-time communication
- **Gemini Live API**: AI conversation engine
- **CORS**: Cross-origin resource sharing

### Frontend
- **HTML5/CSS3**: Modern web interface
- **JavaScript**: Client-side logic
- **Web Speech API**: Browser speech recognition/synthesis
- **WebSocket**: Real-time server communication

## Prerequisites

1. **Node.js** (version 18 or higher)
2. **Gemini API Key** from [Google AI Studio](https://aistudio.google.com)
3. **Modern Web Browser** with Web Speech API support (Chrome, Edge, Safari)

## Installation

1. **Clone/Download the project files**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   - Copy `.env.example` to `.env`
   - Add your Gemini API key:
     ```
     GEMINI_API_KEY=your_actual_api_key_here
     PORT=3000
     ```

4. **Get your Gemini API Key**:
   - Visit [Google AI Studio](https://aistudio.google.com)
   - Create a free account
   - Generate an API key
   - Add it to your `.env` file

## Usage

1. **Start the server**:
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

2. **Open your browser**:
   - Navigate to `http://localhost:3000`
   - The voice assistant interface will load

3. **Start a conversation**:
   - Click "Start Session" to initialize
   - Click the microphone button to speak
   - The AI will respond with voice and text
   - You can interrupt the AI anytime by speaking

## Configuration

### Gemini Models

The application supports different Gemini models:

- **Production**: `gemini-2.5-flash-preview-native-audio-dialog` (recommended for final deployment)
- **Development**: `gemini-2.0-flash-live-001` or `gemini-live-2.5-flash-preview` (for testing due to rate limits)

To change the model, edit the `model` parameter in `server.js`:

```javascript
const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash-live-001', // Change this line
    systemInstruction: SYSTEM_INSTRUCTION,
    // ...
});
```

### System Instructions

The AI is configured to only discuss Revolt Motors topics:

- Electric motorcycles (RV400, RV1, RV1+)
- Company information and history
- Technical specifications
- Purchasing and financing
- Services and support
- Charging infrastructure
- Mobile app features

## API Endpoints

### WebSocket Events

**Client to Server:**
- `audio_data`: Send audio data for processing
- `text_message`: Send text message for testing
- `interrupt`: Interrupt current AI response
- `end_session`: End the conversation session

**Server to Client:**
- `session_ready`: Session initialized successfully
- `audio_response`: AI audio response with optional text
- `text_response`: AI text response
- `interrupt_acknowledged`: Interruption processed
- `error`: Error message

### REST API

- `GET /health`: Health check endpoint
- `POST /api/chat`: Text-based chat for testing

## Features in Detail

### Voice Interaction
- **Speech Recognition**: Uses Web Speech API for voice input
- **Speech Synthesis**: Converts AI responses to speech
- **Language Support**: Multiple Indian and international languages
- **Interruption**: Real-time interruption capability

### User Interface
- **Modern Design**: Glass-morphism effects with Revolt Motors branding
- **Responsive**: Works on desktop and mobile devices
- **Visual Feedback**: Microphone states (listening, speaking, ready)
- **Chat Log**: Text history of the conversation
- **Connection Status**: Real-time connection indicator

### Performance Optimizations
- **WebSocket**: Low-latency real-time communication
- **Server-to-Server**: Architecture for better performance
- **Audio Streaming**: Efficient audio data handling
- **Auto-reconnection**: Automatic WebSocket reconnection

## Troubleshooting

### Common Issues

1. **"Speech recognition not supported"**
   - Use Chrome, Edge, or Safari browser
   - Ensure HTTPS is enabled (required for Web Speech API)

2. **"Connection failed"**
   - Check if the server is running on port 3000
   - Verify your Gemini API key is correct
   - Check network connectivity

3. **"Rate limit exceeded"**
   - Switch to `gemini-2.0-flash-live-001` for development
   - Wait for the rate limit to reset
   - Consider upgrading to a paid Gemini API plan

4. **Audio not working**
   - Allow microphone permissions in browser
   - Check browser compatibility
   - Ensure speakers/headphones are connected

### Development Tips

1. **Testing Text Mode**: Use the `/api/chat` endpoint for quick testing
2. **Debug Mode**: Check browser console for detailed error messages
3. **Network Issues**: Verify firewall settings for WebSocket connections
4. **API Limits**: Monitor your Gemini API usage in Google AI Studio

## Deployment

### Local Development
```bash
npm run dev
```

### Production
1. Set `NODE_ENV=production` in your `.env`
2. Configure proper CORS origins
3. Use a process manager like PM2:
   ```bash
   npm install -g pm2
   pm2 start server.js --name revolt-voice-assistant
   ```

### Cloud Deployment
The application can be deployed to platforms like:
- **Heroku**: Add buildpack for Node.js
- **AWS EC2**: Configure security groups for WebSocket
- **Google Cloud**: Use App Engine or Compute Engine
- **Vercel/Netlify**: For static frontend (separate backend needed)

## License

MIT License - feel free to modify and distribute

## Support

For issues related to:
- **Gemini API**: Check [Google AI Documentation](https://ai.google.dev/gemini-api/docs/live)
- **Revolt Motors**: Visit [official website](https://revoltmotors.com)
- **Technical Issues**: Check browser console and server logs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Note**: This application requires microphone permissions and works best in Chrome or Edge browsers. Ensure you have a stable internet connection for optimal performance.