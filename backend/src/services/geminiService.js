const { model, isGeminiMock } = require('../config/gemini');
const AppError = require('../utils/appError');

class GeminiService {
  buildPersonalizedContext(entries = [], insights = [], userProfile = {}) {
    const recentEntries = (entries || []).filter(entry => entry?.entryText).slice(0, 5);
    const averageMood = recentEntries.length
      ? recentEntries.reduce((sum, entry) => sum + Number(entry.moodRating || 3), 0) / recentEntries.length
      : 3;

    const stressSignals = recentEntries.filter(entry => /anxious|anxiety|stress|burnout|overwhelmed|fear|sleep|tired|panic/i.test((entry.entryText || '').toLowerCase())).length;
    const dominantTags = [...new Set(
      recentEntries.flatMap(entry => entry.tags || [])
        .concat((insights || []).flatMap(insight => insight.relatedKeywords || []))
    )].slice(0, 4);

    let trendLabel = 'steady';
    let focusArea = 'maintain balance';
    let supportPlan = `Keep a calm study rhythm for ${userProfile?.examGoal || 'your exams'} by taking short breaks, hydrating, and protecting sleep.`;
    let summary = `You have logged ${recentEntries.length} recent reflections. Keep your routine steady and use short resets to protect focus.`;

    if (averageMood <= 2.5 || stressSignals >= 2) {
      trendLabel = 'high-stress';
      focusArea = 'recover and reset';
      summary = `Your recent journal entries suggest elevated stress and fatigue. Focus on recovery, lower pressure, and one small study goal at a time.`;
      supportPlan = `Prioritize a short breathing break, a light walk, and a realistic study block for ${userProfile?.examGoal || 'your exams'}. Keep expectations gentle today.`;
    } else if (averageMood >= 4) {
      trendLabel = 'positive';
      focusArea = 'maintain momentum';
      summary = `Your recent mood trend looks encouraging. Use that momentum to stay consistent and protect your energy.`;
      supportPlan = `Keep the streak going with one focused study block, one short break, and one act of self-care for ${userProfile?.examGoal || 'your exams'}.`;
    }

    return {
      summary,
      focusArea,
      supportPlan,
      trendLabel,
      averageMood: Number(averageMood.toFixed(1)),
      stressSignals,
      dominantTags,
      examGoal: userProfile?.examGoal || 'your exams'
    };
  }

  async analyzeJournalEntry(entryText, userId, userProfile) {
    if (!entryText) {
      throw new AppError('Journal entry text cannot be empty.', 400);
    }

    if (isGeminiMock) {
      // Simulate realistic analysis based on keyword scanning
      const lowerText = entryText.toLowerCase();
      let sentimentScore = 0.2; // default slightly positive
      let tags = ["reflection"];
      let summary = "General self-reflection journal entry.";
      let details = "You expressed some general thoughts about your routine.";
      let actionableAdvice = "Maintain a steady daily routine and allocate time for brief relaxation breaks.";
      let type = "emotionalpattern";

      if (lowerText.includes("anxious") || lowerText.includes("anxiety") || lowerText.includes("nervous") || lowerText.includes("fear") || lowerText.includes("scared")) {
        sentimentScore = -0.6;
        tags = ["anxiety", "exam stress", "apprehension"];
        summary = "Experiencing test anxiety and fear of failure.";
        details = `Exam preparation stress is triggering anxiety. Studying for ${userProfile?.examGoal || 'your exams'} can feel overwhelming.`;
        actionableAdvice = "Try the 4-7-8 breathing technique (inhale for 4s, hold for 7s, exhale for 8s) before studying. Break syllabus into bite-sized daily modules.";
        type = "stresstrigger";
      } else if (lowerText.includes("tired") || lowerText.includes("exhausted") || lowerText.includes("sleep") || lowerText.includes("burnout") || lowerText.includes("stress")) {
        sentimentScore = -0.5;
        tags = ["exhaustion", "burnout", "sleep issues"];
        summary = "Signs of physical and mental fatigue.";
        details = "The high load of study hours might be causing fatigue and potential burnout symptoms.";
        actionableAdvice = "Prioritize getting at least 7 hours of sleep. Try to step outside for a 15-minute walk in natural daylight every afternoon.";
        type = "copingstrategy";
      } else if (lowerText.includes("happy") || lowerText.includes("great") || lowerText.includes("excited") || lowerText.includes("good") || lowerText.includes("success")) {
        sentimentScore = 0.8;
        tags = ["positive mood", "motivation", "progress"];
        summary = "Positive sentiment and high motivation levels.";
        details = "You are feeling confident and happy with your current exam preparation state.";
        actionableAdvice = "Keep up this excellent momentum! Share your progress with a classmate to reinforce mutual support.";
        type = "motivationalencouragement";
      }

      return {
        summary,
        details,
        actionableAdvice,
        sentimentScore,
        relatedKeywords: tags,
        type
      };
    }

    try {
      const prompt = `Analyze the following journal entry for user ID ${userId} who is studying for ${userProfile?.examGoal || 'exams'}. Identify potential stress triggers, emotional patterns, overall sentiment, and suggest relevant coping strategies or motivational encouragement. 
Return ONLY a valid JSON object matching this structure:
{
  "summary": "Concise summary of the emotional state",
  "details": "Detailed explanation of patterns/triggers observed",
  "actionableAdvice": "Specific, practical advice or mindfulness exercise suitable for a student",
  "sentimentScore": 0.5, // Float between -1.0 and 1.0
  "relatedKeywords": ["stress", "focus", "fatigue"], // Array of keywords
  "type": "stresstrigger" // "stresstrigger", "emotionalpattern", "copingstrategy", or "motivationalencouragement"
}

Journal Entry: "${entryText}"`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      
      // Clean JSON formatting if Gemini wrapped it in ```json
      const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch (error) {
      console.error("Error analyzing journal entry with Gemini API:", error);
      throw new AppError(`Failed to analyze journal entry: ${error.message}`, 500);
    }
  }

  async getChatResponse(messages, userId, userProfile, journalContext = {}) {
    if (isGeminiMock) {
      const lastMessage = messages[messages.length - 1]?.content || "";
      const lowerMsg = lastMessage.toLowerCase();
      const contextNote = journalContext.summary ? `\n\nCurrent context: ${journalContext.summary}` : '';
      
      if (lowerMsg.includes("hello") || lowerMsg.includes("hi")) {
        return `Hello! I'm your Wellness Companion. Preparing for ${userProfile?.examGoal || 'your exams'} can be challenging. How are you feeling today? Let's chat about your mood, study pressure, or mindfulness.${contextNote}`;
      }
      if (lowerMsg.includes("stressed") || lowerMsg.includes("overwhelmed") || lowerMsg.includes("pressure")) {
        return `I hear you, and it's completely normal to feel this way. Remember, preparing for competitive exams is a marathon, not a sprint. Take a deep breath right now. What's the main thing causing pressure today? ${contextNote}`;
      }
      if (lowerMsg.includes("tired") || lowerMsg.includes("sleep")) {
        return `Fatigue is your brain telling you to pause and recharge. Let's try a quick mindfulness break. Close your eyes, let your shoulders drop, and take three slow deep breaths. Try to step away from screens for a bit.${contextNote}`;
      }
      return `I understand. I am right here with you. It's great that you're taking a moment to address your mental well-being. ${contextNote}`;
    }

    try {
      // Format messages in role/parts format
      const history = messages.slice(0, -1).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      const chat = model.startChat({
        history,
        generationConfig: {
          maxOutputTokens: 500,
        },
      });

      const prepPrompt = `System instructions: You are an empathetic mental wellness companion for students preparing for high-stakes exams like ${userProfile?.examGoal || 'competitive exams'}. Provide supportive, contextual, and actionable advice. Focus on stress management, mindfulness, and motivation. Keep responses safe, supportive, and encouraging. Current User ID is ${userId}. Recent wellness context: ${journalContext.summary || 'No recent journal context available.'} Focus area: ${journalContext.focusArea || 'maintain balance'}. Support plan: ${journalContext.supportPlan || 'Keep a calm routine.'}`;

      const result = await chat.sendMessage(prepPrompt + "\n\nUser message: " + messages[messages.length - 1].content);
      return result.response.text();
    } catch (error) {
      console.error("Error getting chat response from Gemini API:", error);
      throw new AppError(`Failed to get AI chat response: ${error.message}`, 500);
    }
  }
}

module.exports = new GeminiService();
