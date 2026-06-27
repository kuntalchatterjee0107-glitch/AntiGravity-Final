import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import aiService from '../services/aiService';
import journalService from '../services/journalService';

export default function DashboardPage({ setActiveTab }) {
  const { user, updateProfile } = useContext(AuthContext);
  const [insights, setInsights] = useState([]);
  const [journals, setJournals] = useState([]);
  const [summary, setSummary] = useState(null);
  const [examGoal, setExamGoal] = useState(user?.examGoal || 'JEE');
  const [studySchedule, setStudySchedule] = useState(user?.studySchedule || 'Morning');
  const [updating, setUpdating] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [insightsList, journalList, wellnessSummary] = await Promise.all([
          aiService.getInsights(),
          journalService.getEntries(),
          aiService.getWellnessSummary()
        ]);
        setInsights(insightsList);
        setJournals(journalList);
        setSummary(wellnessSummary);
      } catch (err) {
        console.error("Error loading dashboard data:", err);
      } finally {
        setLoadingData(false);
      }
    }
    loadData();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await updateProfile({ examGoal, studySchedule });
      alert("Study configuration updated successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to update profile");
    } finally {
      setUpdating(false);
    }
  };

  // Compute stats
  const averageMood = journals.length > 0
    ? (journals.reduce((sum, j) => sum + Number(j.moodRating), 0) / journals.length).toFixed(1)
    : 'N/A';

  const stressIncidents = insights.filter(i => i.type === 'stresstrigger').length;

  return (
    <div className="dashboard-root">
      <div className="welcome-banner glass-panel">
        <div>
          <h2>Welcome Back, {user?.displayName || 'Aspirant'}</h2>
          <p style={{ marginTop: '0.5rem', color: 'rgba(255,255,255,0.8)' }}>
            Tracking wellness for {user?.examGoal || 'JEE'} preparation. Keep going, step by step!
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn" onClick={() => setActiveTab('journal')}>Journal Entry</button>
          <button className="btn btn-secondary" onClick={() => setActiveTab('chat')}>Talk to Companion</button>
        </div>
      </div>

      <div className="grid-dashboard">
        {/* Left column: main logs & configuration */}
        <div>
          <div className="dashboard-card glass-panel">
            <h3 className="card-title">🎯 Target Exam & Schedule Configuration</h3>
            <form onSubmit={handleProfileSave} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '1rem', alignItems: 'end' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Exam Focus</label>
                <select className="form-select" value={examGoal} onChange={e => setExamGoal(e.target.value)}>
                  <option value="JEE">JEE (Engineering)</option>
                  <option value="NEET">NEET (Medical)</option>
                  <option value="UPSC">UPSC (Civil Services)</option>
                  <option value="GATE">GATE</option>
                  <option value="CAT">CAT (Management)</option>
                  <option value="Boards">School Board Exams</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Prime Study Window</label>
                <select className="form-select" value={studySchedule} onChange={e => setStudySchedule(e.target.value)}>
                  <option value="Morning">Morning (5 AM - 12 PM)</option>
                  <option value="Afternoon">Afternoon (12 PM - 5 PM)</option>
                  <option value="Evening">Evening (5 PM - 10 PM)</option>
                  <option value="Night">Night (10 PM - 5 AM)</option>
                  <option value="Irregular">Irregular Hours</option>
                </select>
              </div>

              <button type="submit" className="btn" style={{ padding: '0.8rem 1.2rem' }} disabled={updating}>
                {updating ? 'Saving...' : 'Update'}
              </button>
            </form>
          </div>

          <div className="dashboard-card glass-panel">
            <h3 className="card-title">🧭 Personal Wellness Snapshot</h3>
            {summary ? (
              <div style={{ display: 'grid', gap: '0.8rem', marginTop: '0.8rem' }}>
                <p style={{ color: 'var(--text-secondary)' }}>{summary.summary}</p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="tag">Focus: {summary.focusArea}</span>
                  <span className="tag">Trend: {summary.trendLabel}</span>
                  <span className="tag">Avg mood: {summary.averageMood}</span>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}><strong>Support plan:</strong> {summary.supportPlan}</p>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>Loading your support summary...</p>
            )}
          </div>

          <div className="dashboard-card glass-panel">
            <h3 className="card-title">📊 Preparation Wellness Metrics</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', textAlign: 'center', marginTop: '1rem' }}>
              <div style={{ background: 'var(--bg-secondary)', padding: '1.2rem', borderRadius: 'var(--border-radius-sm)' }}>
                <h4 style={{ fontSize: '1.8rem', color: 'var(--accent-primary)' }}>{journals.length}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Journals</p>
              </div>
              <div style={{ background: 'var(--bg-secondary)', padding: '1.2rem', borderRadius: 'var(--border-radius-sm)' }}>
                <h4 style={{ fontSize: '1.8rem', color: 'var(--mood-5)' }}>{averageMood}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Avg Mood (1-5)</p>
              </div>
              <div style={{ background: 'var(--bg-secondary)', padding: '1.2rem', borderRadius: 'var(--border-radius-sm)' }}>
                <h4 style={{ fontSize: '1.8rem', color: 'var(--mood-1)' }}>{stressIncidents}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Stress Alerts</p>
              </div>
            </div>
          </div>

          <div className="dashboard-card glass-panel">
            <h3 className="card-title">📝 Recent Journal History</h3>
            {loadingData ? (
              <p style={{ color: 'var(--text-muted)' }}>Loading entries...</p>
            ) : journals.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No journal entry logs yet. Start by writing your mood today.</p>
            ) : (
              journals.slice(0, 3).map(entry => (
                <div key={entry.id} className="entry-card glass-panel" style={{ background: 'var(--bg-secondary)', border: 'none' }}>
                  <div className="entry-header">
                    <span className="entry-date">{new Date(entry.timestamp).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
                    <span className={`mood-indicator mood-indicator-${entry.moodRating}`}>
                      Mood: {entry.moodRating}
                    </span>
                  </div>
                  <p className="entry-text">{entry.entryText}</p>
                  <div className="tag-list">
                    {entry.tags?.map((tag, idx) => (
                      <span key={idx} className="tag">{tag}</span>
                    )) || <span className="tag">analyzing...</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right column: AI Wellness Insights */}
        <div>
          <div className="dashboard-card glass-panel" style={{ height: '100%' }}>
            <h3 className="card-title">💡 Real-time Coping Insights</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              These AI insights are extracted from your daily journal logs.
            </p>

            {loadingData ? (
              <p style={{ color: 'var(--text-muted)' }}>Analyzing insights...</p>
            ) : insights.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No insights generated yet. AI analyzes stress triggers automatically as you journal.</p>
            ) : (
              insights.slice(0, 4).map(insight => (
                <div key={insight.id} className={`insight-item glass-panel ${insight.type}`}>
                  <h4 className="insight-title" style={{
                    color: insight.type === 'stresstrigger' ? 'var(--mood-1)' :
                           insight.type === 'emotionalpattern' ? 'var(--mood-4)' :
                           insight.type === 'copingstrategy' ? 'var(--accent-secondary)' : 'var(--mood-5)'
                  }}>
                    {insight.type.replace(/^\w/, c => c.toUpperCase())}: {insight.summary}
                  </h4>
                  <p className="insight-desc">{insight.details}</p>
                  {insight.actionableAdvice && (
                    <div className="insight-action">
                      💡 <strong>Advice:</strong> {insight.actionableAdvice}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
