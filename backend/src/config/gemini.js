const { GoogleGenerativeAI } = require('@google/generative-ai');

const apiKey = process.env.GEMINI_API_KEY || process.env.GEMINIAPIKEY || process.env.GOOGLE_API_KEY;
let genAI = null;
let model = null;
let isGeminiMock = false;

if (apiKey) {
  try {
    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Fast and cheap for student wellness app
    console.log("Gemini client initialized successfully.");
  } catch (error) {
    console.error("Error initializing Gemini client. Falling back to Mock AI:", error);
    isGeminiMock = true;
  }
} else {
  console.log("Gemini API Key missing. Running in AI Simulation mode.");
  isGeminiMock = true;
}

module.exports = { genAI, model, isGeminiMock };
