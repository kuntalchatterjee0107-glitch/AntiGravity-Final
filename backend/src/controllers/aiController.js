const { db, admin } = require('../config/firebase');
const geminiService = require('../services/geminiService');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

exports.analyzeJournal = catchAsync(async (req, res, next) => {
  const { journalId } = req.body;
  const userId = req.user.uid;

  if (!journalId) {
    return next(new AppError('journalId is required.', 400));
  }

  const journalDoc = await db.collection('journals').doc(journalId).get();
  if (!journalDoc.exists) {
    return next(new AppError('Journal entry not found', 404));
  }

  const journalData = journalDoc.data();
  if (journalData.userId !== userId) {
    return next(new AppError('Unauthorized', 403));
  }

  const userDoc = await db.collection('users').doc(userId).get();
  const userProfile = userDoc.exists ? userDoc.data() : {};

  const insight = await geminiService.analyzeJournalEntry(journalData.entryText, userId, userProfile);

  await db.collection('wellness_insights').add({
    ...insight,
    userId,
    journalId,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await db.collection('journals').doc(journalId).update({
    tags: insight.relatedKeywords || [],
    aiAnalysisStatus: 'completed'
  });

  res.status(200).json({
    status: 'success',
    data: {
      insight
    }
  });
});

exports.chatWithAI = catchAsync(async (req, res, next) => {
  const { messages, sessionId } = req.body;
  const userId = req.user.uid;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return next(new AppError('Messages list is required.', 400));
  }

  const userDoc = await db.collection('users').doc(userId).get();
  const userProfile = userDoc.exists ? userDoc.data() : {};

  const [journalSnapshot, insightSnapshot] = await Promise.all([
    db.collection('journals').where('userId', '==', userId).get(),
    db.collection('wellness_insights').where('userId', '==', userId).get()
  ]);

  const entries = [];
  journalSnapshot.docs.forEach(doc => entries.push({ id: doc.id, ...doc.data() }));
  entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const insights = [];
  insightSnapshot.docs.forEach(doc => insights.push({ id: doc.id, ...doc.data() }));
  insights.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const journalContext = geminiService.buildPersonalizedContext(entries, insights, userProfile);

  // Fetch AI response
  const aiResponseText = await geminiService.getChatResponse(messages, userId, userProfile, journalContext);

  // Save/Update session context
  let targetSessionId = sessionId;
  const newMessageList = [
    ...messages,
    { role: 'model', content: aiResponseText, timestamp: new Date().toISOString() }
  ];

  if (targetSessionId) {
    await db.collection('chat_sessions').doc(targetSessionId).update({
      messages: newMessageList,
      contextSummary: journalContext.summary,
      endedAt: null,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  } else {
    const docRef = await db.collection('chat_sessions').add({
      userId,
      startedAt: admin.firestore.FieldValue.serverTimestamp(),
      messages: newMessageList,
      contextSummary: journalContext.summary,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    targetSessionId = docRef.id;
  }

  res.status(200).json({
    status: 'success',
    data: {
      sessionId: targetSessionId,
      response: aiResponseText
    }
  });
});

exports.getWellnessSummary = catchAsync(async (req, res, next) => {
  const userId = req.user.uid;

  const userDoc = await db.collection('users').doc(userId).get();
  const userProfile = userDoc.exists ? userDoc.data() : {};

  const [journalSnapshot, insightSnapshot] = await Promise.all([
    db.collection('journals').where('userId', '==', userId).get(),
    db.collection('wellness_insights').where('userId', '==', userId).get()
  ]);

  const entries = [];
  journalSnapshot.docs.forEach(doc => entries.push({ id: doc.id, ...doc.data() }));
  entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const insights = [];
  insightSnapshot.docs.forEach(doc => insights.push({ id: doc.id, ...doc.data() }));
  insights.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const summary = geminiService.buildPersonalizedContext(entries, insights, userProfile);

  res.status(200).json({
    status: 'success',
    data: { summary }
  });
});

exports.getWellnessInsights = catchAsync(async (req, res, next) => {
  const userId = req.user.uid;

  const snapshot = await db.collection('wellness_insights')
    .where('userId', '==', userId)
    .get();

  const insights = [];
  snapshot.docs.forEach(doc => {
    insights.push({ id: doc.id, ...doc.data() });
  });

  // Sort insights by timestamp descending
  insights.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.status(200).json({
    status: 'success',
    results: insights.length,
    data: {
      insights
    }
  });
});
