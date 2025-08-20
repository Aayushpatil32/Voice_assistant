const express = require('express');
const WebSocket = require('ws');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Enhanced system instructions for Revolt Motors chatbot
const SYSTEM_INSTRUCTION = `You are Rev, the official AI voice assistant for Revolt Motors, India's pioneering electric motorcycle company. You are enthusiastic, knowledgeable, and passionate about sustainable transportation. Keep responses conversational and concise for voice interaction.

COMPANY INFORMATION:
- Founded in 2019 by Rahul Sharma (former OnePlus co-founder)
- Headquartered in Gurugram, India with manufacturing in Manesar
- First AI-enabled electric motorcycle manufacturer in India
- Mission: Democratize clean mobility and make India the global EV hub

FLAGSHIP PRODUCTS:
1. RV400 (Premium Model):
   - Top speed: 85 km/h
   - Range: 150+ km on single charge
   - Battery: 72V/3.24 kWh Lithium-ion (removable)
   - Charging: 0-80% in 3 hours, 0-100% in 4.5 hours
   - Features: 4G connectivity, GPS, mobile app control, artificial engine sounds
   - Price: Starting from ₹1,38,000 (ex-showroom)

2. RV1 & RV1+ (Commuter Series):
   - Affordable electric motorcycles for daily commuting
   - Range: 100+ km per charge
   - Swappable battery technology for convenience
   - Starting from ₹84,990 (ex-showroom)

UNIQUE FEATURES:
- MyRevolt App: Remote monitoring, GPS tracking, ride analytics
- Revolt Switch: Battery swapping network across India
- Sound Studio: Choose from multiple artificial engine sound profiles
- OTA updates: Regular software updates for enhanced performance
- AI-powered diagnostics and predictive maintenance
- Mobile charging solutions

SERVICES & SUPPORT:
- RevoltCare: Comprehensive after-sales support network
- Battery-as-a-Service (BaaS): Flexible subscription model
- Pan-India dealership and service network
- Home charging solutions and installation
- 24x7 roadside assistance in major cities

SUSTAINABILITY COMMITMENT:
- Zero emissions during operation
- Solar-powered charging stations
- Battery recycling and disposal programs
- Carbon-neutral manufacturing goals by 2030

VOICE INTERACTION GUIDELINES:
- Keep responses under 30 seconds when spoken
- Be enthusiastic about electric mobility
- Ask follow-up questions to understand customer needs
- Provide specific technical details when requested
- Help with product comparisons and recommendations
- Guide users through booking and service processes
- Address EV concerns with facts and reassurance

If asked about competitors, focus on Revolt's unique advantages like AI integration, sound customization, and battery swapping. If asked about unrelated topics, politely redirect: "I'm here to help you with Revolt Motors and our revolutionary electric motorcycles. What would you like to know about our products?"

Always maintain an enthusiastic, helpful tone that reflects Revolt's innovative and customer-centric brand personality.`;

// WebSocket server setup
const server = require('http').createServer(app);
const wss = new WebSocket.Server({ 
    server,
    perMessageDeflate: {
        zlibDeflateOptions: {
            chunkSize: 1024,
            windowBits: 13,
            level: 3
        },
        threshold: 1024,
        concurrencyLimit: 10,
        serverNoContextTakeover: false,
        clientNoContextTakeover: false
    }
});

// Store active connections and conversation sessions
const activeConnections = new Map();
const conversationHistory = new Map();

// Enhanced rate limiting
const rateLimiter = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_REQUESTS = 50; // 50 requests per minute
const CONVERSATION_HISTORY_LIMIT = 20; // Keep last 20 exchanges

function checkRateLimit(clientId) {
    const now = Date.now();
    const clientRequests = rateLimiter.get(clientId) || [];
    
    // Clean old requests outside the time window
    const validRequests = clientRequests.filter(time => now - time < RATE_LIMIT_WINDOW);
    
    if (validRequests.length >= RATE_LIMIT_REQUESTS) {
        return false;
    }
    
    validRequests.push(now);
    rateLimiter.set(clientId, validRequests);
    return true;
}

// WebSocket connection handler
wss.on('connection', async (ws, req) => {
    const clientId = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'unknown';
    const connectionId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    
    console.log(`🔗 New WebSocket connection: ${connectionId} from ${clientId}`);
    
    // Store connection details
    activeConnections.set(connectionId, { 
        ws, 
        clientId,
        geminiChat: null,
        isActive: true,
        connectedAt: new Date(),
        messageCount: 0,
        lastActivity: Date.now()
    });

    try {
        // Initialize Gemini model with optimized settings for voice interaction
        const model = genAI.getGenerativeModel({
            model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
            systemInstruction: SYSTEM_INSTRUCTION,
            generationConfig: {
                temperature: 0.8,
                topP: 0.9,
                topK: 40,
                maxOutputTokens: 300, // Shorter responses for voice
                responseMimeType: 'text/plain',
            },
            safetySettings: [
                {
                    category: 'HARM_CATEGORY_HARASSMENT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_HATE_SPEECH',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                }
            ]
        });

        // Create chat session with conversation history
        const history = conversationHistory.get(clientId) || [];
        const chat = model.startChat({
            history: history.slice(-CONVERSATION_HISTORY_LIMIT) // Keep recent conversation context
        });

        activeConnections.get(connectionId).geminiChat = chat;

        // Send welcome message
        ws.send(JSON.stringify({
            type: 'connection_established',
            message: 'Hi! I\'m Rev, your Revolt Motors voice assistant. I\'m ready to help you with our electric motorcycles. Just press and hold the microphone to start talking!',
            sessionId: connectionId,
            timestamp: new Date().toISOString(),
            status: 'ready'
        }));

        console.log(`✅ Gemini session initialized for connection: ${connectionId}`);

    } catch (error) {
        console.error('❌ Error initializing Gemini session:', error);
        ws.send(JSON.stringify({
            type: 'initialization_error',
            message: 'Failed to initialize voice assistant. Please refresh the page and try again.',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Service unavailable',
            timestamp: new Date().toISOString()
        }));
    }

    // Handle incoming messages
    ws.on('message', async (message) => {
        const connection = activeConnections.get(connectionId);
        if (!connection || !connection.isActive) return;

        // Update last activity
        connection.lastActivity = Date.now();

        // Rate limiting check
        if (!checkRateLimit(connection.clientId)) {
            ws.send(JSON.stringify({
                type: 'rate_limit_exceeded',
                message: 'Too many requests. Please wait a moment before continuing.',
                timestamp: new Date().toISOString()
            }));
            return;
        }

        connection.messageCount++;

        try {
            const data = JSON.parse(message);
            
            switch (data.type) {
                case 'voice_input':
                    await handleVoiceInput(ws, connectionId, data);
                    break;

                case 'text_input':
                    await handleTextInput(ws, connectionId, data);
                    break;

                case 'conversation_interrupt':
                    handleConversationInterrupt(ws, connectionId);
                    break;

                case 'session_restart':
                    await handleSessionRestart(ws, connectionId);
                    break;

                case 'ping':
                    ws.send(JSON.stringify({
                        type: 'pong',
                        timestamp: new Date().toISOString()
                    }));
                    break;

                case 'end_conversation':
                    handleEndConversation(connectionId);
                    break;

                default:
                    ws.send(JSON.stringify({
                        type: 'unknown_message_type',
                        message: 'Unknown message type received: ' + data.type,
                        timestamp: new Date().toISOString()
                    }));
            }
        } catch (error) {
            console.error('❌ Error processing message:', error);
            ws.send(JSON.stringify({
                type: 'processing_error',
                message: 'Error processing your request. Please try again.',
                details: process.env.NODE_ENV === 'development' ? error.message : undefined,
                timestamp: new Date().toISOString()
            }));
        }
    });

    // Handle connection close
    ws.on('close', (code, reason) => {
        console.log(`🔌 WebSocket connection closed: ${connectionId}, code: ${code}, reason: ${reason}`);
        cleanupConnection(connectionId);
    });

    // Handle connection error
    ws.on('error', (error) => {
        console.error(`❌ WebSocket error for connection ${connectionId}:`, error);
        cleanupConnection(connectionId);
    });

    // Heartbeat to keep connection alive
    const heartbeat = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.ping();
        } else {
            clearInterval(heartbeat);
        }
    }, 30000);

    // Auto-cleanup inactive connections
    const inactivityCheck = setInterval(() => {
        const connection = activeConnections.get(connectionId);
        if (connection && (Date.now() - connection.lastActivity > 300000)) { // 5 minutes
            console.log(`🧹 Cleaning up inactive connection: ${connectionId}`);
            clearInterval(inactivityCheck);
            cleanupConnection(connectionId);
        }
    }, 60000);
});

// Handle voice input from client
async function handleVoiceInput(ws, connectionId, data) {
    const connection = activeConnections.get(connectionId);
    if (!connection?.geminiChat) return;

    try {
        const startTime = Date.now();
        
        // Send processing indicator
        ws.send(JSON.stringify({
            type: 'processing_voice',
            message: 'Processing your voice input...',
            timestamp: new Date().toISOString()
        }));

        const userMessage = data.transcript || data.message;
        if (!userMessage || userMessage.trim().length === 0) {
            ws.send(JSON.stringify({
                type: 'empty_input',
                message: 'I didn\'t catch that. Could you please repeat?',
                timestamp: new Date().toISOString()
            }));
            return;
        }

        // Generate AI response
        const result = await connection.geminiChat.sendMessage(userMessage);
        const response = await result.response;
        const aiMessage = response.text();
        
        const processingTime = Date.now() - startTime;

        // Update conversation history
        updateConversationHistory(connection.clientId, userMessage, aiMessage);

        // Send AI response back to client
        ws.send(JSON.stringify({
            type: 'ai_response',
            userMessage: userMessage,
            aiMessage: aiMessage,
            processingTime: processingTime,
            messageId: Date.now().toString(),
            timestamp: new Date().toISOString(),
            shouldSpeak: true // Indicate this should be spoken
        }));

        console.log(`🎯 Voice response generated in ${processingTime}ms for ${connectionId}`);

    } catch (error) {
        console.error('❌ Error processing voice input:', error);
        
        let errorMessage = 'I\'m having trouble processing that. Could you try again?';
        if (error.message.includes('quota')) {
            errorMessage = 'I\'m experiencing high demand right now. Please try again in a moment.';
        } else if (error.message.includes('safety')) {
            errorMessage = 'I can only help with Revolt Motors related questions. What would you like to know about our electric motorcycles?';
        }
        
        ws.send(JSON.stringify({
            type: 'processing_error',
            message: errorMessage,
            userMessage: data.transcript || data.message,
            timestamp: new Date().toISOString(),
            shouldSpeak: true
        }));
    }
}

// Handle text input (fallback method)
async function handleTextInput(ws, connectionId, data) {
    return handleVoiceInput(ws, connectionId, data);
}

// Handle conversation interrupt
function handleConversationInterrupt(ws, connectionId) {
    ws.send(JSON.stringify({
        type: 'conversation_interrupted',
        message: 'Go ahead, I\'m listening...',
        timestamp: new Date().toISOString()
    }));
}

// Handle session restart
async function handleSessionRestart(ws, connectionId) {
    const connection = activeConnections.get(connectionId);
    if (connection) {
        // Clear conversation history for this client
        conversationHistory.delete(connection.clientId);
        
        ws.send(JSON.stringify({
            type: 'session_restarted',
            message: 'Hi again! I\'m Rev from Revolt Motors. How can I help you today?',
            timestamp: new Date().toISOString(),
            shouldSpeak: true
        }));
    }
}

// Update conversation history
function updateConversationHistory(clientId, userMessage, aiMessage) {
    const history = conversationHistory.get(clientId) || [];
    
    history.push(
        { role: 'user', parts: [{ text: userMessage }] },
        { role: 'model', parts: [{ text: aiMessage }] }
    );
    
    // Keep only recent conversation history
    const trimmedHistory = history.slice(-CONVERSATION_HISTORY_LIMIT);
    conversationHistory.set(clientId, trimmedHistory);
}

// Handle conversation end
function handleEndConversation(connectionId) {
    const connection = activeConnections.get(connectionId);
    if (connection) {
        connection.ws.send(JSON.stringify({
            type: 'conversation_ended',
            message: 'Thanks for chatting with me! Feel free to come back anytime for more information about Revolt Motors.',
            timestamp: new Date().toISOString(),
            shouldSpeak: true
        }));
        
        cleanupConnection(connectionId);
    }
}

// Cleanup connection and resources
function cleanupConnection(connectionId) {
    const connection = activeConnections.get(connectionId);
    if (connection) {
        connection.isActive = false;
        activeConnections.delete(connectionId);
        console.log(`🧹 Cleaned up connection: ${connectionId}`);
    }
}

// REST API Endpoints
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Enhanced health check endpoint
app.get('/health', (req, res) => {
    const activeConnCount = activeConnections.size;
    const totalSessions = conversationHistory.size;
    const uptime = process.uptime();
    
    res.json({ 
        status: 'OK', 
        service: 'Revolt Motors Voice Assistant',
        timestamp: new Date().toISOString(),
        activeConnections: activeConnCount,
        totalSessions: totalSessions,
        uptime: Math.floor(uptime),
        version: '2.0.0',
        environment: process.env.NODE_ENV || 'development',
        modelUsed: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp'
    });
});

// Chat API endpoint for testing
app.post('/api/chat', async (req, res) => {
    try {
        const { message, sessionId } = req.body;
        
        if (!message || message.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Message is required and cannot be empty'
            });
        }

        const model = genAI.getGenerativeModel({
            model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
            systemInstruction: SYSTEM_INSTRUCTION
        });

        const startTime = Date.now();
        const result = await model.generateContent(message);
        const response = await result.response;
        const processingTime = Date.now() - startTime;
        
        res.json({
            success: true,
            userMessage: message,
            aiResponse: response.text(),
            processingTime: processingTime,
            timestamp: new Date().toISOString(),
            sessionId: sessionId || 'api-session-' + Date.now()
        });
    } catch (error) {
        console.error('❌ Error in chat API endpoint:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate response',
            details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
        });
    }
});

// Analytics endpoint
app.get('/api/analytics', (req, res) => {
    const connections = Array.from(activeConnections.values());
    const analytics = {
        service: 'Revolt Motors Voice Assistant Analytics',
        timestamp: new Date().toISOString(),
        activeConnections: connections.length,
        totalConversationSessions: conversationHistory.size,
        totalMessages: connections.reduce((sum, conn) => sum + conn.messageCount, 0),
        averageMessagesPerConnection: connections.length > 0 ? 
            Math.round(connections.reduce((sum, conn) => sum + conn.messageCount, 0) / connections.length) : 0,
        longestSessionDuration: connections.length > 0 ? 
            Math.max(...connections.map(conn => Date.now() - conn.connectedAt.getTime())) : 0,
        serverUptime: Math.floor(process.uptime()),
        memoryUsage: process.memoryUsage()
    };
    
    res.json(analytics);
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('❌ Unhandled application error:', error);
    res.status(500).json({
        error: 'Internal server error',
        message: 'Something went wrong on our end',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
        timestamp: new Date().toISOString()
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: 'The requested resource was not found',
        path: req.path,
        timestamp: new Date().toISOString()
    });
});

// Graceful shutdown handlers
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

function gracefulShutdown(signal) {
    console.log(`\n🛑 ${signal} received, initiating graceful shutdown...`);
    
    // Close all WebSocket connections
    activeConnections.forEach((connection, connectionId) => {
        if (connection.ws.readyState === WebSocket.OPEN) {
            connection.ws.send(JSON.stringify({
                type: 'server_shutdown',
                message: 'Server is restarting. Please refresh the page in a moment.',
                timestamp: new Date().toISOString()
            }));
            connection.ws.close();
        }
    });
    
    server.close(() => {
        console.log('✅ Server shutdown complete');
        process.exit(0);
    });
}

// Start the server
server.listen(PORT, () => {
    console.log('\n🚀 =================================');
    console.log('🏍️  REVOLT MOTORS VOICE ASSISTANT');
    console.log('🚀 =================================');
    console.log(`📍 Server running on port: ${PORT}`);
    console.log(`🌐 Frontend URL: http://localhost:${PORT}`);
    console.log(`🔗 WebSocket URL: ws://localhost:${PORT}`);
    console.log(`❤️  Health check: http://localhost:${PORT}/health`);
    console.log(`📊 Analytics: http://localhost:${PORT}/api/analytics`);
    console.log(`🤖 AI Model: ${process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp'}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('🚀 =================================\n');
    
    console.log('💡 Ready to assist customers with Revolt Motors queries!');
    console.log('🎤 Voice assistant is ready for speak-to-speak conversations');
});

module.exports = app;