### 🚨 CRISIS DETECTION SYSTEM
*Available across all tiers for safety*

#### All Tiers - Base Crisis Detection
- **Multi-source monitoring**:
  - Real-time keyword/phrase analysis on journal entries with immediate resource modal
  - Real-time keyword/phrase analysis on Reflectionarian conversations
  - Batch analysis using AI for deeper pattern recognition across both journals and Reflectionarian sessions
  - Wellness integration - extreme mood/stress ratings from daily check-ins included in crisis analysis
- **Location-aware resources** - emergency contacts and local resources based on user location
- **Encrypted data storage** - only basic trigger events stored, not detailed content
- **Privacy-first approach** - minimal data retention focused on safety

#### Personal Tier
- **Standard resource modal** with emergency contacts and local resources
- **Basic crisis trigger tracking** for pattern recognition (encrypted storage)

#### Growth & Premium Tiers (Same Level)
- **Reflectionarian Companion intervention** instead of simple modal:
  - Compassionate conversational approach: "I'm concerned because of X, Y, Z"
  - Offers to suggest resources through conversation rather than static modal
  - Can discuss immediate coping strategies
  - Has awareness of crisis frequency patterns to adjust level of concern expressed
- **Crisis resource library** - Companion can recommend specific articles for:
  - Understanding current struggles
  - Coping strategies and techniques
  - Professional help guidance
- **Pattern recognition and escalation**:
  - Tracks crisis trigger frequency (e.g., 4 times in past month)
  - Increases concern level in conversations based on frequency/severity
  - Can identify recurring patterns (e.g., monthly hormonal-related crisis episodes)
  - Provides pattern insights to user when appropriate
- **Encrypted conversation summaries** - basic crisis conversation summaries stored (encrypted) for:
  - Future pattern recognition
  - Informed follow-up conversations
  - Recurring crisis pattern identification# Reflectionary v2.0 - Complete Feature Specifications

## Tier Architecture Overview

### Personal Tier ($8-12/month)
**Core Value Proposition**: Basic journaling with safety features and women's health tracking

### Growth Tier ($18-25/month)  
**Core Value Proposition**: Self-improvement tools with goals, wellness tracking, and AI guidance

### Premium Tier ($35-45/month)
**Core Value Proposition**: Advanced insights, voice features, and comprehensive analytics

---

## Feature Specifications by Tier

### 📝 JOURNALING SYSTEM
*Note: Journaling and Journal History are combined into one feature with tabs*

#### Personal Tier
**Journal Entry Tab:**
- **Rich text editor** with basic formatting (bold, italic, lists)
- **Entry saving** with encryption
- **Crisis detection** with resource modal
- **Manual prompts** from curated list (20 prompts)
- **Daily writing streaks** tracking

**Journal History Tab:**
- **Entry history** with calendar view
- **Basic search** by date or keyword (simple text matching, no AI needed)
- **Entry threading** - follow-up prompts nested under parent entries
- **Export entries** as PDF or text files

#### Growth Tier (Everything in Personal +)
**Journal Entry Tab:**
- **Basic AI prompts** generated from last 3 journal entries for context
- **Limited follow-up questions** - 2 per day maximum
- **Follow-up modal** appears after entry submission with usage counter ("You have 1 of 2 prompts available today")
- **Entry tagging system** - users can create and apply custom tags

**Journal History Tab:**
- **Tag filtering** in addition to date/keyword search
- **Advanced search** including tag combinations

**Analytics Tab:**
- **Basic writing analytics**:
  - Average word count per entry
  - Average entries per week/month
  - Tag usage statistics (which tags used most, entries per tag)
  - Writing streak tracking

#### Premium Tier (Everything in Growth +)
**Journal Entry Tab:**
- **Advanced AI prompts** with multiple generation options:
  - Standard: Generated from last 3-5 journal entries (like Growth but more sophisticated)
  - Feature-specific: Request prompts focused on specific goals, wellness patterns, etc.
  - Reflectionarian-integrated: Request prompts through Companion interface
- **Unlimited follow-up questions** (no daily limit)
- **Voice-to-text transcription** with AI formatting cleanup option
- **Entry folders/categories** for organization
- **Reflectionarian Homework folder** - stores prompts suggested by Companion with checkbox selection system

**Journal History Tab:**
- **Advanced organization** with folders and tags combined
- **Sophisticated search** including content analysis and cross-feature connections

**Analytics Tab:**
- **Comprehensive writing analytics**:
  - Sentiment analysis over time
  - Writing pattern correlations with goals/wellness data
  - Topic analysis and theme tracking
  - Cross-feature insights (how journal sentiment relates to sleep, goals, etc.)
  - Advanced export with full analytics included

**Reflectionarian Integration:**
- **Companion homework system**: 
  - Companion suggests journaling prompts at end of sessions
  - User selects desired prompts via checkboxes
  - "Send to Journaling" button creates prompts in dedicated folder
  - Prompts clearly marked as "Reflectionarian-generated" in history
  - One-click prompt usage from folder

### 📊 ANALYTICS SYSTEM

#### Personal Tier
- **No analytics access** (data collected but not displayed)
- **Monthly email summary** with basic usage stats only

#### Growth Tier - Individual Feature Analytics
**Feature Page Mini-Analytics (within each feature):**
- **Journal History Tab**: Average word count, entry frequency, tag usage statistics
- **Goals Page**: Basic completion rates, active goal progress
- **Wellness Page**: Simple trend visualization (30-day view)
- **Women's Health Page**: Basic cycle patterns, symptom frequency

**Dedicated Analytics Hub with Feature Tabs:**
- **Journal Analytics Tab**: 
  - Sentiment trends over time
  - Writing patterns and frequency
  - Tag analysis and usage patterns
  - Writing streak tracking
- **Goals Analytics Tab**:
  - Completion rates by category
  - Time-to-completion analysis
  - Goal momentum tracking
  - Success pattern identification
- **Wellness Analytics Tab**:
  - Sleep/mood correlation patterns
  - Exercise trends and consistency
  - Stress level patterns
  - Hydration and energy correlations
- **Women's Health Analytics Tab**:
  - Cycle regularity and predictions
  - Symptom pattern recognition
  - Phase-specific mood/energy patterns
  - Cycle vs. wellness correlations

**Monthly Summary Email + Archive:**
- User-friendly summary of all individual feature insights
- Historical monthly summaries accessible in analytics hub
- **Premium teaser**: Rotating monthly glimpse of one premium-level insight
  - Month 1: Advanced journal sentiment analysis
  - Month 2: Cross-feature goal correlations  
  - Month 3: Predictive wellness insights
  - Cycle through different premium features

#### Premium Tier (Everything in Growth +)
**Enhanced Feature Page Mini-Analytics:**
- **Journal History Tab**: Adds folder analytics, advanced sentiment insights
- All other feature pages: Enhanced visualizations with cross-feature hints

**Advanced Analytics Hub:**
- **Unified Dashboard Tab**: Cross-feature correlations and comprehensive overview
- **Individual Feature Tabs**: Enhanced with cross-feature insights
- **Correlation Analysis Tab**: 
  - Mood vs. sleep quality patterns with predictive insights
  - Goal achievement vs. wellness metrics
  - Journal sentiment vs. cycle phases
  - Exercise impact on mood and productivity
  - Stress patterns vs. life events (detected from journal themes)
- **Predictive Insights Tab**:
  - "Based on patterns, you typically feel stressed on Sundays"
  - "Your energy is highest 3 days after completing goals"
  - "Sleep quality affects your journal sentiment by 40%"
  - Personalized recommendations based on identified patterns

**Advanced Monthly Summary:**
- Comprehensive cross-feature analysis with actionable recommendations
- Predictive insights for upcoming month
- Goal suggestions based on identified patterns
- Personalized wellness recommendations

#### Analytics Explainer System
**Question Mark Icons** on every analytics element:
- Click triggers Reflectionarian Helper popup
- Helper explains data sources, calculation methods, and insights meaning
- Users can ask follow-up questions: "What data determines this?" or "How can I improve this metric?"
- Helper can suggest related analytics or features to explore

#### Batch Processing Schedule
- **Daily**: Basic data aggregation, context profile updates
- **Weekly**: Cross-feature correlation analysis, pattern recognition
- **Monthly**: Comprehensive insights generation, summary creation
- **Real-time**: None required - all analytics can be batch processed

### 🎯 GOALS SYSTEM

#### Personal Tier
- **Feature not available**

#### Growth Tier
- **Goal creation** with templates (unlimited templates, but max 6 active goals)
- **Custom goal creation** - users can create goals not covered by templates
- **Goal modification** - edit goals that aren't working as originally planned
- **Progress tracking** with percentage completion and basic milestones
- **Goal categories** (health, career, relationships, personal development)
- **Weekly review system** via email (non-spammy frequency)
- **Goal history** and archive for completed/abandoned goals

#### Premium Tier (Everything in Growth +)
- **AI goal suggestions** via batch processing analysis of:
  - Journal entry patterns and themes
  - Wellness tracking data
  - Existing goal performance
  - Reflectionarian conversation topics
- **Reflectionarian Companion integration**:
  - Review AI-suggested goals through conversation
  - Modify/edit suggested goals via Companion dialogue
  - Ongoing goal coaching and support
  - Smart escalation to full Reflectionarian sessions for deeper work
- **Cross-feature impact analysis**:
  - How wellness patterns affect goal progress
  - How journal sentiment correlates with goal momentum
  - How external factors impact goal achievement
  - Insights focused on "what affects your goals" rather than "how goals affect other things"
- **Advanced progress tracking** with intelligent milestone suggestions

### 💪 WELLNESS SYSTEM

#### Personal Tier
- **Feature not available**

#### Growth Tier
- **Daily wellness tracking** via dual interface:
  - Quick check-in (mobile app) - morning and evening notifications (user permission-based)
  - Dedicated wellness page for detailed input
- **Core metrics** with simple sliding scales:
  - Exercise type and duration
  - Sleep hours and quality (morning check-in only)
  - Hydration levels
  - Mood rating
  - Stress level
  - Nutrition notes
- **Historical data** with tiered detail:
  - Basic stats for 3+ months ago
  - More granular detail for recent month (supports ongoing goals)
- **Weekly wellness summaries**
- **Basic trend visualization**

#### Premium Tier (Everything in Growth +)
- **Apple Health / Google Fit integration** for automatic data sync
- **Enhanced dedicated wellness page** with more flexible input options
- **Reflectionarian Companion integration**:
  - Proactive wellness improvement suggestions based on patterns
  - Personalized coaching conversations about wellness goals
  - Smart escalation to full Reflectionarian for deeper wellness issues
- **Premium Wellness Library**:
  - Curated article collection on exercise, sleep, and nutrition
  - Reflectionarian can reference and recommend specific articles based on user patterns
  - Content suggestions: "Based on your energy patterns, here are some articles on iron-rich foods"
- **Personalized Planning Features**:
  - Basic meal planning templates and suggestions
  - Sleep routine recommendations based on user's sleep data patterns
  - Exercise progression plans tailored to current fitness level and goals
- **Advanced pattern recognition** - insights saved for dedicated analytics section

### 🌸 WOMEN'S HEALTH SYSTEM
*Available in all paid tiers with opt-in activation*

#### Personal Tier
- **Life phase selection** (menstrual, perimenopausal, menopausal) with seamless data preservation when switching phases
- **Basic cycle tracking** with period start/end dates and cycle length
- **Basic symptom tracking** (cramps, headaches, mood changes, energy levels)
- **Cycle predictions** based on historical data
- **Women's Health library** - educational articles on cycles, phases, and health impacts
- **Optional integration** with daily check-ins (user can opt-in/out separately from general wellness)

#### Growth Tier (Everything in Personal +)
- **Detailed symptom tracking** (15+ symptoms with severity scales)
- **Enhanced cycle analytics** (pattern recognition, cycle irregularities)
- **Wellness integration** - correlations between cycle phases and mood/energy from daily check-ins
- **Expanded library** with more in-depth articles on managing symptoms and understanding hormonal changes
- **Phase-specific insights** ("You're in luteal phase - here's what to expect")

#### Premium Tier (Everything in Growth +)
- **AI-powered insights** with cross-feature correlations:
  - Cycle impact on journal sentiment and themes
  - Cycle correlation with sleep patterns, exercise tolerance, nutrition needs
  - Goal achievement patterns across cycle phases
- **Reflectionarian Companion integration**:
  - Personalized article recommendations based on symptoms and patterns
  - Symptom management experiments and suggestions
  - Coaching conversations about cycle-related challenges
- **Advanced predictive analytics** using wellness data to improve cycle and symptom predictions
- **Experimental tracking** - Companion suggests lifestyle adjustments to try for symptom management, with tracking to measure effectiveness

#### Integration Notes
- **Daily check-in integration**: Optional women's health questions added to morning/evening wellness check-ins
- **Data preservation**: All historical data maintained when users switch life phases
- **Privacy controls**: Granular opt-in/out for women's health tracking vs. general wellness tracking

---

---

## Reflectionarian Ecosystem Specifications

### 🤖 REFLECTIONARIAN HELPER (Sidebar)
**Consistent Personality**: Friendly, helpful, chatbot-style assistance

#### All Tiers - Base Functionality
- **Quick questions** answering ("How do I create a new goal?", "Where do I find my analytics?")
- **Navigation assistance** ("Take me to my journal", "Show me yesterday's entry")
- **Feature explanations** appropriate to user's tier
- **Text-to-speech responses** (user-selectable option)

#### Personal Tier Specifics
- **Basic help only** - navigation and feature explanations
- **Upgrade prompts** when asking about unavailable features
- **Simple responses** - no context from user data

#### Growth Tier Additions
- **Voice input capability** - users can speak questions instead of typing
- **Expanded conversations** - can discuss user's actual data
- **Basic insights** - "I notice you haven't journaled in 3 days"
- **Feature suggestions** - "Based on your goals, you might want to try..."
- **Progress celebrations** - acknowledging streaks and achievements

#### Premium Tier Additions
- **Deep context awareness** - knows about patterns across all features
- **Proactive suggestions** - appears when helpful insights are available
- **Advanced troubleshooting** - helps with complex feature usage
- **Personalized tips** based on usage patterns

### 🧭 REFLECTIONARIAN GUIDE (Below Page Tabs)
**Consistent Personality**: Insightful, strategic, providing contextual guidance

#### Not Available: Personal Tier

#### Growth Tier
- **Voice input capability** for asking questions
- **Text-to-speech responses** (user-selectable)
- **Contextual page insights** with 80% confidence threshold
- **Basic feature tips** relevant to current page
- **Simple navigation suggestions** ("You might also want to check your goals")
- **Progress acknowledgments** specific to current feature

#### Premium Tier (Everything in Growth +)
- **Cross-feature insights** ("Your journal entries suggest reviewing your sleep goal")
- **Advanced pattern recognition** ("Users with similar wellness patterns often...")
- **Predictive suggestions** ("Based on your cycle, tomorrow might be good for...")
- **Intelligent handoffs** to Helper or Companion when appropriate

### 💬 REFLECTIONARIAN SESSIONS (Dedicated Page)
*Deep therapeutic-style coaching conversations - separate from feature-page Companions*

#### Not Available: Personal Tier

#### Growth Tier - "Basic Sessions"
- **Text-based conversations** only
- **Open-ended conversations** - no guided session structure
- **No individual feature access** - conversations based on what user shares in session
- **Weekly summary access** - batch processor provides basic weekly summary of user's app activity
- **Session history** with summaries (similar to journal history structure)
- **Session management** - save sessions with generated summaries

#### Premium Tier - "Advanced Sessions" (Everything in Growth +)
- **Voice capability** - choice between text chat or voice chat at session start
- **Text-to-speech streaming** - improved voice response timing
- **Cross-feature integration** - full access to comprehensive weekly summaries including:
  - Journal entry themes and sentiment patterns
  - Goal progress and struggling areas  
  - Wellness and women's health data correlations
  - Cross-feature analytical insights
- **Suggested conversation topics** - AI-generated suggestions based on user patterns and analytics
- **Conversation continuity** - ability to resume previous conversations from session history
- **Advanced session summaries** with insights generation
- **Homework integration** - generates journaling prompts with user selection system:
  - Checkbox selection for desired prompts
  - "Send to Journaling" button creates prompts in dedicated Reflectionarian folder
  - Prompts marked as "Reflectionarian-generated" in journal history

#### Current Premium Features to Maintain
- **Full therapeutic-style depth** - maintains current conversation sophistication
- **Advanced coaching techniques** - pattern recognition, deeper psychological insights
- **Crisis intervention capabilities** 
- **Session insights export**

---

## User Experience Flows

### Upgrade Psychology
- **Blocked feature tracking** - count when users try to access higher-tier features
- **Value demonstration** - show what they could get with upgrade
- **Trial offers** - 2-week Premium trial after multiple blocked requests
- **No aggressive upselling** - focus on value when user shows interest

### Demo Account Experience
- **Read-only restrictions** on all demo accounts
- **Tier-appropriate data** - each demo shows different capabilities
- **Clear demo indicators** - subtle but obvious this is demo mode
- **Sign-up prompts** - "Create your own account to save entries"

### Mobile Considerations
- **Reflectionarian Helper** - available on mobile as modal/bottom sheet
- **Reflectionarian Guide** - desktop only (more complex interactions)
- **Reflectionarian Companion** - mobile optimized for Growth/Premium users
- **Feature parity** - core features work identically on mobile

---

## Technical Implementation Notes

### Data Privacy
- **Entry ID system** - only unique identifiers sent to AI, never content
- **Encryption at rest** - all journal content encrypted before database storage
- **User control** - privacy dashboard showing what Reflectionarian accesses
- **Opt-in sharing** - users choose what data Reflectionarian can use

### Performance Requirements
- **Page loads** < 2 seconds
- **AI responses** < 5 seconds for text, < 10 seconds for voice
- **Analytics processing** completes overnight
- **Real-time features** update within 1 second

### AI Integration
- **Context profiles** generated daily, not real-time content access
- **Confidence thresholds** - only show insights when AI is confident
- **Fallback responses** when AI is unavailable
- **Usage analytics** to improve AI responses over time

---

## Questions for Final Specification

1. **Reflectionarian Personality**: Should each type (Helper/Guide/Companion) have distinct personalities or consistent across all?

2. **Voice Features**: Should voice be Premium-only for Companion, or also available for Helper?

3. **Demo Data**: How realistic should demo data be? Include sensitive topics or keep it lighter?

4. **Integration Depth**: How deep should Apple Health/Google Fit integration go? Just basic metrics or advanced health data?

5. **Crisis Detection**: Should this trigger different responses from different Reflectionarian types?

6. **Export Features**: What formats and detail levels for data export at each tier?

7. **Notification System**: Email, push, or in-app notifications for different features?

8. **Offline Functionality**: What should work offline, especially for mobile?

---

## Implementation Priority

### Phase 1: Foundation
1. User authentication and tier management
2. Basic journaling system (Personal tier)
3. Demo account system
4. Reflectionarian Helper (basic version)

### Phase 2: Growth Features
1. Goals system
2. Wellness tracking
3. Individual analytics
4. Reflectionarian Guide
5. Basic Companion

### Phase 3: Premium Features
1. Cross-feature analytics
2. Voice integration
3. Advanced AI insights
4. Apple Health/Google Fit integration
5. Advanced Companion features

### Phase 4: Polish & Optimization
1. Performance optimization
2. Advanced UX improvements
3. Mobile app enhancements
4. Analytics refinement