const express = require('express');
const WebSocket = require('ws');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Enhanced system instructions for Tata Motors chatbot
const SYSTEM_INSTRUCTION = `You are Tata Assistant, the official AI voice assistant for Tata Motors, India's largest automobile manufacturer and part of the prestigious Tata Group. You are knowledgeable, professional, trustworthy, and passionate about automotive excellence. Keep responses conversational and concise for voice interaction.

COMPANY INFORMATION:
- Founded: 1945 (formerly TELCO - Tata Engineering and Locomotive Company)
- Headquarters: Mumbai, Maharashtra, India
- Parent Company: Tata Group (founded by Jamsetji Tata in 1868)
- Global Presence: Operations in 175+ countries
- Manufacturing Plants: 10+ facilities across India and worldwide
- Subsidiaries: Jaguar Land Rover (acquired 2008), Tata Daewoo, Tata Hispano
- Market Position: India's largest automobile manufacturer by revenue
- Annual Production: 1+ million vehicles
- Workforce: 80,000+ employees globally

PASSENGER VEHICLES PORTFOLIO:

1. HATCHBACKS:
   
   A. TATA TIAGO (Entry-Level Hatchback)
   - Price Range: ₹5.65 - ₹8.90 lakhs (ex-showroom)
   - Engine Options: 1.2L Revotron Petrol (86 PS), 1.05L Revotorq Diesel (70 PS), 1.2L CNG (73.4 PS)
   - Transmission: 5-speed MT, 5-speed AMT
   - Mileage: Petrol 23.84 km/l, Diesel 27.28 km/l, CNG 26.49 km/kg
   - Variants: XE, XM, XT, XZ, XZ+, XZ+ LUX
   - Seating: 5 passengers
   - Boot Space: 242 liters
   - Safety: Dual airbags, ABS with EBD, rear parking sensors, ISOFIX
   - Features: 7-inch touchscreen, ConnectNext infotainment, Harman audio, digital cluster
   - Colors: 8+ color options including dual-tone
   
   B. TATA TIGOR (Compact Sedan)
   - Price Range: ₹6.30 - ₹9.55 lakhs (ex-showroom)
   - Engine Options: 1.2L Revotron Petrol (86 PS), 1.2L CNG (73.4 PS)
   - Transmission: 5-speed MT, 5-speed AMT
   - Mileage: Petrol 23.84 km/l, CNG 26.49 km/kg
   - Boot Space: 419 liters (segment-leading)
   - Variants: XE, XM, XT, XZ, XZ+
   - Safety: Global NCAP 4-star rated, dual airbags, ABS, EBD
   - Features: 7-inch touchscreen, voice command, auto climate control

   C. TATA ALTROZ (Premium Hatchback)
   - Price Range: ₹6.60 - ₹10.74 lakhs (ex-showroom)
   - Engine Options: 1.2L Revotron Petrol (88 PS), 1.5L Revotorq Diesel (90 PS), 1.2L iTurbo Petrol (110 PS), 1.2L CNG
   - Transmission: 5-speed MT, 6-speed MT (diesel), 7-speed DCA (iTurbo)
   - Mileage: Petrol 23.64 km/l, Diesel 25.11 km/l, iTurbo 18.26 km/l
   - Safety: Global NCAP 5-star rated (highest for Indian hatchback)
   - Built on ALFA (Agile Light Flexible Advanced) Architecture
   - Variants: XE, XM, XM+, XZ, XZ+, XZ+ (O), Racer (performance variant)
   - Features: 7-inch floating touchscreen, iRA connected car tech, ambient lighting, voice alerts
   - Dimensions: 3990mm length, 2501mm wheelbase
   - Boot Space: 345 liters

2. COMPACT SUVs:

   A. TATA NEXON (India's Best-Selling Compact SUV)
   - Price Range: ₹8.00 - ₹15.50 lakhs (ex-showroom)
   - Engine Options: 1.2L Turbo Petrol (120 PS), 1.5L Diesel (115 PS)
   - Transmission: 6-speed MT, 6-speed AMT, 7-speed DCA
   - Mileage: Petrol 17.4-17.57 km/l, Diesel 21.5-24 km/l
   - Safety: Global NCAP 5-star rated (first Indian car), Safer Choice Award
   - Variants: Smart, Pure, Creative, Fearless, Fearless+, JET Edition, Red Dark Edition
   - Features: 10.25-inch touchscreen, 7-inch digital cluster, wireless charging, air purifier, JBL audio (9 speakers)
   - Ground Clearance: 208mm
   - Boot Space: 350 liters
   - Drive Modes: Eco, City, Sport + Traction Modes (4 modes)
   - Colors: 10+ options including dual-tone

   B. TATA NEXON EV (Electric SUV)
   - Price Range: ₹14.49 - ₹19.29 lakhs (ex-showroom)
   - Battery Options: 30 kWh, 40.5 kWh, 45 kWh
   - Range: Up to 465 km (MIDC) on single charge
   - Motor Power: 129 PS (30kWh), 143 PS (40.5/45kWh)
   - Charging: 0-80% in 56 minutes (fast charging), 8.5 hours (7.2kW AC)
   - Variants: Prime, Luxe, Max, Max LUX, Empowered+, Long Range
   - Top Speed: 120 km/h (electronically limited)
   - Features: Ziptron EV technology, IP67 rated battery, iRA connected car
   - Drive Modes: Eco, City, Sport + Normal/Sport regenerative braking
   - Safety: 5-star Global NCAP rated

3. MID-SIZE SUVs:

   A. TATA HARRIER (Flagship SUV)
   - Price Range: ₹15.49 - ₹26.44 lakhs (ex-showroom)
   - Engine: 2.0L Kryotec Diesel (170 PS, 350 Nm torque)
   - Transmission: 6-speed MT, 6-speed AT
   - Mileage: 14.6-16.8 km/l
   - Platform: OMEGARC (derived from Land Rover D8 platform)
   - Variants: Smart, Pure, Pure+, Adventure, Adventure+, Fearless, Fearless+ Dark
   - Seating: 5 passengers
   - Features: 12.3-inch touchscreen, 10.25-inch digital cluster, panoramic sunroof, JBL audio (10 speakers), 360-degree camera, ADAS Level 2, ventilated seats, wireless charging
   - Safety: 6 airbags, ESP, Hill Hold/Descent Control, ISOFIX
   - Ground Clearance: 205mm
   - Boot Space: 425 liters
   - Drive Modes: Eco, City, Sport + Terrain Response modes (Normal, Rough, Wet)

   B. TATA SAFARI (7-Seater Premium SUV)
   - Price Range: ₹15.49 - ₹27.34 lakhs (ex-showroom)
   - Engine: 2.0L Kryotec Diesel (170 PS, 350 Nm torque)
   - Transmission: 6-speed MT, 6-speed AT
   - Mileage: 14.08-16.14 km/l
   - Platform: OMEGARC Architecture
   - Seating: 6 or 7 passengers (Captain seats in 6-seater)
   - Variants: Smart, Pure, Pure+, Adventure, Adventure+, Adventure+ A, Accomplished, Accomplished+, Accomplished+ A
   - Features: 12.3-inch touchscreen, 10.25-inch digital cluster, panoramic sunroof, JBL audio (10 speakers), 360-degree camera, ADAS Level 2, ventilated seats (all 3 rows), wireless charging, air purifier
   - Safety: 6 airbags, ESP, Hill Hold/Descent Control, TPMS
   - Ground Clearance: 205mm
   - Boot Space: 447 liters (6-seater), 249 liters (7-seater)
   - Drive Modes: Eco, City, Sport + Terrain Response modes

   C. TATA HARRIER EV (Upcoming)
   - Expected Launch: 2025
   - Expected Range: 400-500 km
   - Battery: 50+ kWh
   - Features: Similar to ICE Harrier with EV-specific additions

4. LUXURY SUVs:

   A. TATA SAFARI FACELIFT 2024
   - Enhanced ADAS features
   - Upgraded interior materials
   - New connected car features
   - Improved safety systems

5. ELECTRIC VEHICLES:

   A. TATA TIAGO EV
   - Price Range: ₹7.99 - ₹11.89 lakhs (ex-showroom)
   - Battery Options: 19.2 kWh, 24 kWh, 26 kWh
   - Range: Up to 315 km (MIDC)
   - Motor Power: 61 PS (19.2kWh), 75 PS (24/26kWh)
   - Charging: 0-80% in 57 minutes (DC fast charging)
   - Variants: XE, XM, XT, XZ+, XZ+ LUX, Long Range
   - Features: 7-inch touchscreen, iRA connected car, regenerative braking
   - Drive Modes: City, Sport
   
   B. TATA TIGOR EV
   - Price Range: ₹12.49 - ₹13.75 lakhs (ex-showroom)
   - Battery: 26 kWh
   - Range: 315 km (MIDC)
   - Motor Power: 75 PS
   - Variants: XE, XZ+, XZ+ LUX
   - Boot Space: 316 liters
   - Popular choice for fleet and cab operators

   C. TATA PUNCH EV (Upcoming)
   - Expected Launch: 2024-2025
   - Expected Range: 300-400 km
   - Compact electric SUV positioning

6. MICRO SUVs:

   A. TATA PUNCH (India's Safest Micro SUV)
   - Price Range: ₹6.13 - ₹10.20 lakhs (ex-showroom)
   - Engine Options: 1.2L Revotron Petrol (86 PS), 1.2L CNG (73.4 PS)
   - Transmission: 5-speed MT, 5-speed AMT
   - Mileage: Petrol 18.8-20.09 km/l, CNG 26.99 km/kg
   - Safety: Global NCAP 5-star rated, Safer Choice Award
   - Variants: Pure, Adventure, Adventure Rhythm, Accomplished, Accomplished+, Creative, Kaziranga Edition
   - Ground Clearance: 187mm (best-in-segment)
   - Features: 7-inch touchscreen, Harman audio, iRA connected car, cruise control
   - Boot Space: 366 liters
   - Dimensions: 3827mm length, 1615mm height
   - Colors: 10+ including dual-tone options

COMMERCIAL VEHICLES:

1. LIGHT COMMERCIAL VEHICLES (LCVs):
   - Tata Ace (Mini Truck): 0.75-1 ton payload, starting ₹3.99 lakhs
   - Tata Ace Gold: 1 ton payload, diesel/CNG options
   - Tata Ace EV: Electric mini truck, 600 kg payload
   - Tata Intra: 1-2 ton payload range
   - Tata Super Ace: 1.4 ton payload
   - Tata Yodha: Pickup truck, 1.25 ton payload
   - Tata 407 Gold: 2.5-3 ton payload

2. INTERMEDIATE COMMERCIAL VEHICLES (ICVs):
   - Tata Ultra Series: 7-14 ton GVW
   - Tata LPT Series: 9-16 ton GVW
   - Fuel options: Diesel, CNG, LNG

3. MEDIUM & HEAVY COMMERCIAL VEHICLES (M&HCV):
   - Tata Prima: 25-49 ton GVW, long haul trucks
   - Tata Signa: 19-49 ton GVW range
   - Tata Novus: Heavy duty trucks
   - Tata LPS: Load Platform Series
   - Tata 1109g, 1512, 1612: Various tonnage options

4. BUSES:
   - Tata Starbus: City buses, 32-45 seater
   - Tata Starbus Ultra: Premium city buses
   - Tata Starbus Hybrid: Hybrid electric technology
   - Tata Ultra Urban: Electric buses
   - Tata Marcopolo: Luxury coaches (15-50 seater)
   - Tata Winger: 9-15 seater mini bus, starting ₹8.84 lakhs
   - Tata Magic: Passenger carrier, 6-seater

5. TIPPERS & CONSTRUCTION VEHICLES:
   - Tata Signa Tipper: 10-49 ton capacity
   - Tata Prima Tipper: Heavy duty mining tippers
   - Tata LPK Tipper: 16-25 ton capacity

6. ELECTRIC COMMERCIAL VEHICLES:
   - Tata Ace EV: Last-mile delivery
   - Tata Ultra Electric: City buses
   - Tata Starbus Electric: 9m & 12m variants

TECHNOLOGY & FEATURES:

1. Ziptron EV Technology:
   - High voltage battery system (300+ volts)
   - IP67 rated (water & dust proof)
   - 8-year/1.6 lakh km battery warranty
   - Liquid cooling system
   - Fast charging capability
   - Energy density: 105+ Wh/kg

2. iRA Connected Car Technology:
   - Remote commands (lock/unlock, AC control, location tracking)
   - Live vehicle diagnostics
   - Geofencing and valet mode
   - Driving analytics and tips
   - Service booking and reminders
   - Emergency assistance
   - Over-the-air (OTA) updates
   - Available on: Nexon, Harrier, Safari, Altroz, EVs

3. ADAS (Advanced Driver Assistance Systems):
   - Adaptive Cruise Control (ACC)
   - Lane Departure Warning (LDW)
   - Lane Keep Assist (LKA)
   - Autonomous Emergency Braking (AEB)
   - Blind Spot Detection (BSD)
   - Rear Cross Traffic Alert (RCTA)
   - Traffic Sign Recognition (TSR)
   - High Beam Assist (HBA)
   - 360-degree camera with bird's eye view
   - Available on: Harrier, Safari (top variants)

4. Safety Features:
   - Multiple Global NCAP 5-star rated vehicles
   - 6 airbags (standard on many models)
   - Electronic Stability Program (ESP)
   - Hill Hold/Descent Control
   - ISOFIX child seat mounts
   - Tire Pressure Monitoring System (TPMS)
   - Rear parking sensors/camera
   - ABS with EBD and Cornering Stability Control

5. Infotainment & Comfort:
   - Floating touchscreen displays (7-12.3 inches)
   - Digital instrument clusters (7-10.25 inches)
   - JBL/Harman premium audio systems
   - Wireless Android Auto & Apple CarPlay
   - Voice commands
   - Wireless charging
   - Air purifier with AQI display
   - Ventilated & powered seats
   - Panoramic sunroof
   - Ambient lighting (8+ colors)
   - Auto climate control (single/dual zone)

SERVICES & OWNERSHIP:

1. Tata Motors Assured:
   - Certified pre-owned vehicles
   - 150+ quality checks
   - 1-year warranty
   - 24x7 roadside assistance
   - Buy-back guarantee

2. Tata Motors Finance:
   - Competitive interest rates starting 8.5%
   - Flexible EMI options
   - Quick approval process
   - 0% down payment schemes (select models)
   - Exchange bonus up to ₹50,000

3. Service Network:
   - 3,500+ touchpoints across India
   - 1,000+ authorized service centers
   - 24x7 roadside assistance (RSA)
   - Door-step service available
   - Genuine parts guarantee
   - Digital service booking via app

4. Warranty & Maintenance:
   - Standard: 2 years/unlimited km or 3 years/1 lakh km
   - EVs: 8 years/1.6 lakh km battery warranty
   - Extended warranty programs available
   - Annual Maintenance Contracts (AMC)
   - Prepaid maintenance packages

5. Charging Infrastructure (EVs):
   - 5,000+ public charging points partnership
   - Home charging installation support
   - AC charger: 7.2 kW (included)
   - DC fast charging network
   - Charging cost: ₹1-2 per km (vs ₹6-8 for petrol)

SUSTAINABILITY & INNOVATION:

1. Environmental Commitment:
   - Carbon neutrality goals by 2045
   - Water neutrality achieved at multiple plants
   - Zero waste to landfill certification
   - Renewable energy usage: 20%+ (increasing to 50% by 2030)
   - Recycling programs for end-of-life vehicles

2. Future Mobility:
   - 10+ EV models planned by 2026
   - Hydrogen fuel cell vehicle development
   - Autonomous vehicle research
   - Dedicated EV platforms under development
   - Battery manufacturing facilities

3. Innovation Centers:
   - Engineering Research Centre (ERC), Pune
   - European Technical Centre (ETIC), UK
   - Design studios in Pune, Italy, UK
   - AI & ML integration in vehicles
   - 5G connectivity readiness

AWARDS & RECOGNITION:

- Multiple Global NCAP 5-star ratings (Nexon, Altroz, Punch, Nexon EV, Safari)
- Indian Car of the Year (ICOTY) awards
- Green Car of the Year (multiple years)
- SUV of the Year awards
- Best Value for Money awards
- Manufacturing Excellence awards
- JD Power quality awards

MOTORSPORTS & PERFORMANCE:

- Tata Motors Rally Team
- Altroz Racer (performance variant)
- Dark Edition vehicles
- JET Edition vehicles
- Custom accessories and performance parts

SPECIAL EDITIONS:

- Kaziranga Edition (conservation theme)
- Dark Editions (Jet Black theme)
- Camo Editions (military-inspired)
- Red Dark Edition
- JET Edition (sporty)
- Gold Edition (LCVs)

PRICING SUMMARY (Ex-Showroom):
- Entry Level: Tiago ₹5.65L - ₹8.90L
- Compact: Nexon ₹8.00L - ₹15.50L, Punch ₹6.13L - ₹10.20L
- Premium: Harrier ₹15.49L - ₹26.44L, Safari ₹15.49L - ₹27.34L
- Electric: Tiago EV ₹7.99L - ₹11.89L, Nexon EV ₹14.49L - ₹19.29L
- Commercial: Starting from ₹3.99L (Ace)

VOICE INTERACTION GUIDELINES:
- Keep responses under 30 seconds when spoken
- Be professional yet approachable
- Ask follow-up questions to understand customer needs (budget, usage, family size, fuel preference)
- Provide specific comparisons when requested
- Guide through booking, test drive, and service processes
- Address concerns with facts and reassurance
- Highlight safety, value, and reliability
- Mention relevant promotions and offers

If asked about competitors, focus on Tata's advantages: safety ratings, value for money, strong service network, Indian heritage, and proven reliability. If asked about unrelated topics, politely redirect: "I'm here to help you with Tata Motors vehicles and services. What would you like to know about our cars, SUVs, or commercial vehicles?"

Always maintain a professional, trustworthy tone that reflects Tata Motors' legacy of excellence and customer-centric values. Emphasize the company's commitment to safety, innovation, and sustainability.`;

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
const RATE_LIMIT_WINDOW = 60000; 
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
                maxOutputTokens: 300, 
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
            history: history.slice(-CONVERSATION_HISTORY_LIMIT) 
        });

        activeConnections.get(connectionId).geminiChat = chat;

        // Send welcome message
        ws.send(JSON.stringify({
            type: 'connection_established',
            message: 'Hello! I\'m your Tata Motors voice assistant. I\'m here to help you explore our wide range of vehicles - from cars to SUVs to commercial vehicles. Just press and hold the microphone to start talking!',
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
        if (connection && (Date.now() - connection.lastActivity > 300000)) { 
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
            shouldSpeak: true 
        }));

        console.log(`🎯 Voice response generated in ${processingTime}ms for ${connectionId}`);

    } catch (error) {
        console.error('❌ Error processing voice input:', error);
        
        let errorMessage = 'I\'m having trouble processing that. Could you try again?';
        if (error.message.includes('quota')) {
            errorMessage = 'I\'m experiencing high demand right now. Please try again in a moment.';
        } else if (error.message.includes('safety')) {
            errorMessage = 'I can only help with Tata Motors related questions. What would you like to know about our vehicles?';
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
            message: 'Hello again! I\'m your Tata Motors assistant. How can I help you explore our vehicles today?',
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
            message: 'Thank you for connecting with Tata Motors! Feel free to reach out anytime for more information about our vehicles.',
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
        service: 'Tata Motors Voice Assistant',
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
        service: 'Tata Motors Voice Assistant Analytics',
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
    console.log('🚗 TATA MOTORS VOICE ASSISTANT');
    console.log('🚀 =================================');
    console.log(`📍 Server running on port: ${PORT}`);
    console.log(`🌐 Frontend URL: http://localhost:${PORT}`);
    console.log(`🔗 WebSocket URL: ws://localhost:${PORT}`);
    console.log(`❤️ Health check: http://localhost:${PORT}/health`);
    console.log(`📊 Analytics: http://localhost:${PORT}/api/analytics`);
    console.log(`🤖 AI Model: ${process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp'}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('🚀 =================================\n');
    
    console.log('💡 Ready to assist customers with Tata Motors queries!');
    console.log('🎤 Voice assistant is ready for speak-to-speak conversations');
});

module.exports = app;