import { createSiteStudio, clean as cleanSite } from "./site-studio.js";
import { createVisualStudio, paintVisual } from './visual-studio.js';
import { displayText, formatDisplay } from './display-format.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, memoryLocalCache,
  doc, setDoc, deleteDoc, getDoc, getDocFromServer, getDocs, getDocsFromServer, collection, onSnapshot,
  terminate, clearIndexedDbPersistence, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// =========================================================================
// ☁️ הגדרות Firebase לפרויקט החדש של Meir Director's Cut
// בעל הפרויקט בלבד: שמור את הגדרות הפרויקט הקיים. אין צורך להזין דבר במסך החשבון.
// =========================================================================
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDFCsC4xvo0BAo_5dFVAi5UML8tOE4WBj4",
  authDomain: "meirdirectorscut.firebaseapp.com",
  projectId: "meirdirectorscut",
  storageBucket: "meirdirectorscut.firebasestorage.app",
  messagingSenderId: "67021846339",
  appId: "1:67021846339:web:d473c9a7cd1cc76639e1f6"
};

const ADMIN_COLLECTION = "directorAdminsV1";

const TMDB_IMG = "https://image.tmdb.org/t/p/";
const STORAGE_KEYS = {
  LIBRARY: "mdc_library_v1",
  CACHE_ACTOR: "mdc_cache_actor_v1",
  GUEST_SEARCH_LANGUAGES: "mdc_guest_origin_languages_v1",
  LIBRARY_LAYOUT: "mdc_library_layout_v1",
  SETTINGS: "mdc_settings_v1",
  NOTIFIED_EPS: "mdc_notified_eps_v1",
  LOCAL_BYPASS: "mdc_local_bypass_v1",
  FEED_MEMORY: "mdc_feed_memory_v1",
  SYNC_QUEUE: "mdc_sync_queue_v1",
  AD_STATS: "mdc_ad_stats_v1",
  LAST_TRACK_CHECK: "mdc_last_track_check_v1",
  TRANS_CACHE: "mdc_trans_cache_v1",
  SESSION_STATE: "mdc_session_state_v1",
  KEYS_VAULT: "mdc_keys_vault_v1",
  DISMISSED_NOTIFS: "mdc_dismissed_notifs_v1",
  LEGAL_ACK: "mdc_legal_ack_v1",
  ADMIN_KNOWN: "mdc_admin_known_v1",
  AUTH_KNOWN: "mdc_auth_known_v1",
  TRACK_ALERTS: "mdc_track_alerts_v1",
  SWIPE_ONBOARD_SEEN: "mdc_swipe_onboard_seen_v1"
};

const DEFAULT_CMS_CONFIG = {
  brandName: "MEIR DIRECTOR’S CUT",
  brandLogo: "./icon.png",
  pageTitle: "Meir Director's Cut",
  videoAdBlockMode: "adfree", // 'adfree' | 'nocookie'
  announcement: { enabled: false, text: "", tone: "gold" },
  navTabs: {
    discover: { icon: "🔥", label: "גלה", visible: true },
    library: { icon: "🎬", label: "הרשימות", visible: true },
    recs: { icon: "✨", label: "המלצות", visible: true },
    search: { icon: "🔍", label: "חיפוש", visible: true },
    stats: { icon: "📊", label: "סטטיסטיקות", visible: true }
  },
  swipeActions: {
    nope: { icon: "✕", label: "NOPE" },
    hide: { icon: "🚫", label: "HIDE" },
    watched: { icon: "👁️", label: "WATCHED" },
    like: { icon: "♥", label: "LIKE" }
  },
  aiQuickChips: [
    { label: "⚡ מיני-סדרות מתח", prompt: "5 מיני-סדרות מתח חכמות וממכרות שאפשר לסיים בסופ״ש" },
    { label: "🛸 פניני מד״ב נסתרות", prompt: "סרטי מדע בדיוני ומתח פסיכולוגי מפתיעים שהם לא מיינסטרים" },
    { label: "🍿 קליל לערב (עד שעתיים)", prompt: "סרטי אקשן או קומדיה קלילים ומעולים לערב רגוע עד שעתיים" },
    { label: "🎌 אנימה גאונית", prompt: "אנימה בוגרת עם עלילה גאונית ופיתולים מפתיעים" }
  ],
  visibility: {
    showTonightBtn: true,
    showNotifBtn: true,
    showSyncBadge: true,
    showSwipeHints: false,
    showSwipeActions: false,
    showAiBox: true,
    showContinueWatching: true,
    showFooter: true
  },
  layout: {
    cardMinWidth: 175,
    radius: 20,
    fontScale: 100
  },
  theme: {
    bg: "#090d16",
    bgCard: "#111827",
    primary: "#6366f1",
    accent: "#f59e0b",
    text: "#f8fafc",
    like: "#10b981",
    nope: "#f43f5e",
    watched: "#06b6d4",
    hide: "#a855f7",
    customCss: ""
  },
  authGate: { subtitle: "", loginBtn: "", localBtn: "" },
  legal: {
    footerText: "",
    footerLink: "",
    modalTitle: "",
    ownerLine: "",
    body1: "",
    disclaimer: "",
    acceptBtn: "",
    showPopupToGuests: true
  },
  starterCatalog: null,
  textOverrides: {},
  linkOverrides: {},
  panelStyles: {},
  customCode: { enabled: true, htmlTop: "", htmlBottom: "", js: "" }
};

function mergeCmsConfig(raw = {}) {
  const base = JSON.parse(JSON.stringify(DEFAULT_CMS_CONFIG));
  const src = (raw && typeof raw === "object") ? raw : {};
  const mergedNav = {};
  Object.keys(base.navTabs).forEach(k => { mergedNav[k] = { ...base.navTabs[k], ...(src.navTabs?.[k] || {}) }; });
  const mergedSwipe = {};
  Object.keys(base.swipeActions).forEach(k => { mergedSwipe[k] = { ...base.swipeActions[k], ...(src.swipeActions?.[k] || {}) }; });
  return {
    ...base,
    ...src,
    announcement: { ...base.announcement, ...(src.announcement || {}) },
    navTabs: mergedNav,
    swipeActions: mergedSwipe,
    aiQuickChips: Array.isArray(src.aiQuickChips) && src.aiQuickChips.length ? src.aiQuickChips : base.aiQuickChips,
    visibility: { ...base.visibility, ...(src.visibility || {}) },
    layout: { ...base.layout, ...(src.layout || {}) },
    theme: { ...base.theme, ...(src.theme || {}) },
    authGate: { ...base.authGate, ...(src.authGate || {}) },
    legal: { ...base.legal, ...(src.legal || {}) },
    textOverrides: { ...base.textOverrides, ...(src.textOverrides || {}) },
    linkOverrides: { ...base.linkOverrides, ...(src.linkOverrides || {}) },
    panelStyles: { ...base.panelStyles, ...(src.panelStyles || {}) },
    customCode: { ...base.customCode, ...(src.customCode || {}) }
  };
}

function getActiveStarterCatalog() {
  if (Array.isArray(state.cms?.starterCatalog) && state.cms.starterCatalog.length) {
    return state.cms.starterCatalog;
  }
  return STARTER_CATALOG;
}

// =========================================================================
// 🌐 מילון תרגום מלא (עברית RTL / אנגלית LTR)
// =========================================================================
const I18N = {
  he: {
    libraryLayout: "גודל הכרטיסים",
    libraryMini: "קטן · 3 בשורה",
    libraryCompact: "קומפקטי",
    libraryLarge: "גדול",
    libraryRatings: "סינון לפי דירוג",
    libraryRatingSource: "מקור הדירוג",
    libraryMinRating: "ציון מינימלי",
    libraryRatingAny: "ללא סף",
    libraryRatingMissing: "ללא ציון",
    libraryCombined: "ציון משוקלל מהאתרים",
    libraryRtCritics: "Rotten Tomatoes (מבקרים)",
    libraryRtAudience: "Rotten Tomatoes (קהל)",
    libraryClearRating: "נקה סינון דירוג",
    libraryRatingNote: "הציון המשוקלל כולל רק אתרי דירוג שיש מהם ציון. הדירוג האישי נשאר בנפרד.",
    libraryNoMatches: "אין פריטים שתואמים את החיפוש והסינון.",
    libraryResults: "מספר תוצאות",
    librarySort: "מיון",
    authSubtitle: "מעקב סרטים וסדרות אינסופי, המלצות חכמות וסנכרון מאובטח בענן של גוגל",
    loginWithGoogle: "התחבר עם Google (שמירה בענן)",
    continueLocal: "המשך במצב מקומי (ללא ענן כרגע)",
    authHint: "ניתן להתחבר או להחליף חשבון בכל עת ממסך 'חשבון'.",
    apiBannerText: "מוצג קטלוג הדגמה. הוסף מפתח TMDB חינמי במסך 'חשבון' לקטלוג אינסופי חי!",
    openSettings: "הגדר עכשיו",
    filterAll: "הכל",
    filterMovies: "סרטים",
    filterSeries: "סדרות",
    undo: "חזור",
    loadingRecommendations: "טוען המלצות מותאמות אישית...",
    swipeHints: "ימינה: LIKE • שמאלה: NOPE • למעלה: WATCHED • למטה: HIDE • לחיצה: פרטים מלאים וטריילר",
    discoverAboutTitle: "על האפליקציה — Meir Director’s Cut",
    discoverAboutText: "אפליקציית מעקב אישית לסרטים וסדרות עם המלצות חכמות הלומדות את הטעם שלך, מעקב והתראות אוטומטיות על סרטי המשך ופרקים חדשים לכל תוכן ב״נצפה״, וסנכרון מקומי או מאובטח בענן של Google.",
    discoverLegalText: "אחריות המשתמש וזכויות יוצרים: האתר אינו מאחסן, מעלה או משדר קבצי וידאו או תוכן המוגן בזכויות יוצרים, ואינו קשור רשמית ל-TMDB, Google או ספקי הסטרימינג. כל הזכויות על סרטים, סדרות, פוסטרים וסימנים מסחריים שמורות לבעליהם החוקיים, וכל שימוש בקישורים חיצוניים הוא באחריות המשתמש בלבד.",
    navDiscover: "גלה",
    navLibrary: "הרשימות",
    navRecs: "המלצות",
    navSearch: "חיפוש",
    navStats: "סטטיסטיקות",
    navAccount: "חשבון",
    searchLibraryPlaceholder: "חפש ברשימות, הערות או קישורים...",
    sortNewest: "עודכן לאחרונה",
    sortMyRating: "הדירוג שלי",
    sortRating: "ציון הבמאי / דירוג",
    tonightBtn: "מה לראות הערב?",
    tonightTitle: "🎲 מה לראות הערב?",
    tonightDesc: "בחר כמה זמן פנוי יש לך ומה בא לך — והאפליקציה תבחר עבורך את ההתאמה הכי טובה.",
    aiRecsTitle: "🧠 שאל את עוזר הקולנוע החכם (Gemini AI)",
    aiTag: "מותאם אישית",
    aiPromptPlaceholder: "למשל: 5 מיני-סדרות מתח חכמות שאפשר לסיים בסופ״ש, או סרט בסגנון Inception...",
    askAiBtn: "המלץ לי",
    sortTitle: "לפי שם",
    sortYear: "שנת יציאה",
    catLike: "LIKE",
    catWatching: "בצפייה כעת",
    catWatched: "WATCHED",
    catNope: "NOPE",
    catHide: "HIDE",
    catTracked: "במעקב",
    catAll: "הכל",
    recsSubtitle: "מותאם אוטומטית על בסיס הז'אנרים והתכנים שסימנת כ-LIKE ו-WATCHED",
    refresh: "רענן המלצות",
    searchTitlePlaceholder: "שם סרט או סדרה...",
    filterYearPlaceholder: "שנה (למשל 2024)",
    filterPersonPlaceholder: "שחקן או במאי...",
    allProviders: "כל שירותי הסטרימינג",
    allGenres: "כל הז'אנרים",
    anyRating: "כל דירוג",
    searchCombined: "ציון משוקלל",
    searchMore: "בדוק עוד כותרים",
    searchAnySource: "ציון מכל אתר (מספיק אחד)",
    searchBtn: "חפש",
    favGenresTitle: "🎭 הז'אנרים המועדפים עליך",
    upcomingEpisodesTitle: "📅 פרקים קרובים בסדרות שלך",
    badgesTitle: "🏆 הישגים (Badges)",
    cloudAccountTitle: "☁️ חשבון גוגל וסנכרון ענן",
    signOut: "התנתק ונקה מטמון",
    syncNow: "סנכרן עכשיו",
    languageRegionTitle: "🌐 שפה ואזור סטרימינג",
    appLanguageLabel: "שפת האפליקציה והתוכן",
    streamingRegionLabel: "אזור בדיקת שירותי סטרימינג",
    notificationsTitle: "🔔 התראות פרקים והמשכים זמינים",
    notificationsDesc: "התראה רק כשפרק חדש או סרט המשך זמינים באמת לצפייה מחוץ ליפן או במיינסטרים — לא על סטטוס, טריילר או הכרזות.",
    enableNotifications: "הפעל התראות",
    testNotification: "בדוק התראה עכשיו",
    apiKeysTitle: "🔑 מפתחות API והגדרות (מסונכרן לענן)",
    apiKeysDesc: "כל המפתחות, ההגדרות וההיסטוריה נשמרים בצורה מאובטחת ומבודדת בחשבון ה-Google שלך ומסתנכרנים אוטומטית בין כל המכשירים.",
    cloudBackupScope: "Google מחבר אותך לסנכרון פרטי ב-Firebase: רשימות, הערות, פרקים, ציונים והגדרות. ייצוא קבצים נשאר מקומי.",
    saveSettings: "שמור הגדרות",
    testApis: "בדוק מפתחות",
    backupTitle: "📦 גיבוי וייבוא נתונים (JSON / TXT)",
    exportTxt: "ייצוא קובץ טקסט (TXT)",
    importTxt: "ייבוא קובץ טקסט (TXT)",
    exportJson: "ייצוא גיבוי JSON",
    importJson: "ייבוא גיבוי JSON",
    shareCardTitle: "🎬 כרטיס שיתוף מעוצב",
    shareNow: "שתף עם חברים",
    downloadPng: "הורד כתמונה",
    copyText: "העתק טקסט וקישורים",
    movie: "סרט",
    series: "סדרה",
    ongoing: "עדיין משודרת",
    ended: "הסתיימה",
    released: "שוחרר",
    nextEpisode: "פרק הבא",
    seasons: "עונות",
    episodes: "פרקים",
    moviesInFranchise: "סרטים בעולם זה",
    standaloneMovie: "סרט בודד",
    universeTime: "זמן צפייה כולל",
    hours: "שעות",
    mins: "דק׳",
    watchOn: "איפה לצפות",
    notInStreaming: "לא נמצא בסטרימינג באזורך",
    tapForDetails: "לחץ על הכרטיס לטריילר, שחקנים, פרקים והערות ▲",
    castTitle: "🎭 שחקנים מובילים",
    seasonsEpisodesTitle: "📺 עונות ופרקים",
    markWholeSeason: "סמן עונה שלמה",
    unmarkWholeSeason: "בטל סימון עונה",
    notesAndLinksTitle: "🌐 הערות וקישורים כלליים (ללא הגבלה — גלוי לכולם)",
    notesPlaceholder: "כתוב הערה, ביקורת או מידע כללי שכל המשתמשים יראו (ללא הגבלת תווים)...",
    linkTitlePlaceholder: "תיאור הקישור (למשל: צפייה ישירה / כתוביות / ביקורת)",
    linkUrlPlaceholder: "כתובת האתר (https://...)",
    addLink: "פרסם קישור כללי",
    saveNotes: "פרסם הערה כללית",
    shareBtn: "שתף כרטיס מעוצב",
    deleteBtn: "מחק",
    emptyLibrary: "אין עדיין פריטים בקטגוריה זו. החלק כרטיסים בדף הבית כדי להתחיל!",
    syncLocal: "🟠 מצב מקומי",
    syncSynced: "🟢 מסונכרן לענן",
    syncPending: "🟡 ממתין לאישור מנהל",
    syncError: "🔴 שגיאת סנכרון"
  },
  en: {
    libraryLayout: "Card size",
    libraryMini: "Small · 3 per row",
    libraryCompact: "Compact",
    libraryLarge: "Large",
    libraryRatings: "Filter by rating",
    libraryRatingSource: "Rating source",
    libraryMinRating: "Minimum score",
    libraryRatingAny: "No minimum",
    libraryRatingMissing: "Unrated only",
    libraryCombined: "Combined site score",
    libraryRtCritics: "Rotten Tomatoes (critics)",
    libraryRtAudience: "Rotten Tomatoes (audience)",
    libraryClearRating: "Clear rating filter",
    libraryRatingNote: "The combined score uses available site ratings only. Your own rating stays separate.",
    libraryNoMatches: "No titles match the search and filters.",
    libraryResults: "Results",
    librarySort: "Sort",
    authSubtitle: "Endless movie & TV tracking, smart recommendations, and secure Google Cloud sync",
    loginWithGoogle: "Sign in with Google (Cloud Sync)",
    continueLocal: "Continue Locally (No Cloud Yet)",
    authHint: "You can sign in or switch accounts anytime from the Account tab.",
    apiBannerText: "Showing starter demo catalog. Add a free TMDB API key in Account for an infinite live catalog!",
    openSettings: "Set up now",
    filterAll: "All",
    filterMovies: "Movies",
    filterSeries: "TV Series",
    undo: "Undo",
    loadingRecommendations: "Loading personalized recommendations...",
    swipeHints: "Right: LIKE • Left: NOPE • Up: WATCHED • Down: HIDE • Tap: Full Details & Trailer",
    discoverAboutTitle: "About — Meir Director’s Cut",
    discoverAboutText: "Personal movie and series tracker with smart recommendations that learn your taste, automatic sequel and new episode tracking for everything in Watched, and local or secure Google cloud sync.",
    discoverLegalText: "User Responsibility & Copyright: This site does not host, upload, or stream copyrighted media and is not officially affiliated with TMDB, Google, or streaming providers. All rights to movies, series, posters, and trademarks belong to their respective owners. Use of any external links is solely the user's responsibility.",
    navDiscover: "Discover",
    navLibrary: "My Lists",
    navRecs: "For You",
    navSearch: "Search",
    navStats: "Stats",
    navAccount: "Account",
    searchLibraryPlaceholder: "Search lists, notes, or links...",
    sortNewest: "Recently Updated",
    sortMyRating: "My Rating",
    sortRating: "Director's Score / Rating",
    tonightBtn: "What to Watch Tonight?",
    tonightTitle: "🎲 What to Watch Tonight?",
    tonightDesc: "Pick your mood and available time — and get the best match instantly.",
    aiRecsTitle: "🧠 Ask the AI Film Curator (Gemini AI)",
    aiTag: "Personalized",
    aiPromptPlaceholder: "e.g., 5 smart thriller miniseries for a weekend, or a movie like Inception...",
    askAiBtn: "Recommend",
    sortTitle: "Title (A-Z)",
    sortYear: "Release Year",
    catLike: "LIKE",
    catWatching: "Watching",
    catWatched: "WATCHED",
    catNope: "NOPE",
    catHide: "HIDE",
    catTracked: "Tracked",
    catAll: "All",
    recsSubtitle: "Automatically curated from the genres & titles in your LIKE and WATCHED lists",
    refresh: "Refresh",
    searchTitlePlaceholder: "Movie or series title...",
    filterYearPlaceholder: "Year (e.g. 2024)",
    filterPersonPlaceholder: "Actor or Director...",
    allProviders: "All Streaming Services",
    allGenres: "All Genres",
    anyRating: "Any Rating",
    searchCombined: "Weighted score",
    searchMore: "Check more titles",
    searchAnySource: "Any rating site (one is enough)",
    searchBtn: "Search",
    favGenresTitle: "🎭 Your Top Genres",
    upcomingEpisodesTitle: "📅 Upcoming Episodes",
    badgesTitle: "🏆 Achievements & Badges",
    cloudAccountTitle: "☁️ Google Account & Cloud Sync",
    signOut: "Sign Out & Clear Cache",
    syncNow: "Sync Now",
    languageRegionTitle: "🌐 Language & Streaming Region",
    appLanguageLabel: "App & Content Language",
    streamingRegionLabel: "Watch Providers Region",
    notificationsTitle: "🔔 New Episode Alerts",
    notificationsDesc: "Alerts only when a new episode or sequel is actually watchable outside Japan or in the mainstream — never for status, trailers or announcements.",
    enableNotifications: "Enable Alerts",
    testNotification: "Test Alert Now",
    apiKeysTitle: "🔑 API Keys & Settings (Cloud Synced)",
    apiKeysDesc: "All API keys, preferences, and feed history are securely stored in your private Google Cloud account and synced across all devices.",
    cloudBackupScope: "Google signs you in to private Firebase sync for lists, notes, episodes, ratings and settings. File exports stay local.",
    saveSettings: "Save Settings",
    testApis: "Test Keys",
    backupTitle: "📦 Backup & Restore (JSON / TXT)",
    exportTxt: "Export Text File (TXT)",
    importTxt: "Import Text File (TXT)",
    exportJson: "Export JSON Backup",
    importJson: "Import JSON Backup",
    shareCardTitle: "🎬 Styled Share Card",
    shareNow: "Share with Friends",
    downloadPng: "Download PNG",
    copyText: "Copy Text & Links",
    movie: "Movie",
    series: "Series",
    ongoing: "Ongoing",
    ended: "Ended",
    released: "Released",
    nextEpisode: "Next Ep",
    seasons: "Seasons",
    episodes: "Episodes",
    moviesInFranchise: "Movies in Universe",
    standaloneMovie: "Standalone Movie",
    universeTime: "Total Watch Time",
    hours: "h",
    mins: "m",
    watchOn: "Where to Watch",
    notInStreaming: "No local streaming info",
    tapForDetails: "Tap card for trailer, cast, episodes & notes ▲",
    castTitle: "🎭 Top Cast",
    seasonsEpisodesTitle: "📺 Seasons & Episodes",
    markWholeSeason: "Mark Whole Season",
    unmarkWholeSeason: "Unmark Season",
    notesAndLinksTitle: "🌐 Public Notes & Links (Unlimited — Visible to Everyone)",
    notesPlaceholder: "Write a public note or review visible to all users (unlimited)...",
    linkTitlePlaceholder: "Link description (e.g. Watch / Subtitles / Review)",
    linkUrlPlaceholder: "Website URL (https://...)",
    addLink: "Post Public Link",
    saveNotes: "Post Public Note",
    shareBtn: "Share Styled Card",
    deleteBtn: "Delete",
    emptyLibrary: "No items in this category yet. Swipe cards on Discover to get started!",
    syncLocal: "🟠 Local Mode",
    syncSynced: "🟢 Cloud Synced",
    syncPending: "🟡 Pending Admin Approval",
    syncError: "🔴 Sync Error"
  }
};

// =========================================================================
// 🎬 קטלוג הדגמה עשיר (עובד מיד עוד לפני הזנת מפתח TMDB)
// =========================================================================
const STARTER_CATALOG = [
  {
    id: 1396, media_type: "tv", title: "Breaking Bad", original_title: "Breaking Bad",
    release_year: "2008", vote_average: 8.9,
    ratings: { tmdb: "8.9", imdb: "9.5", rt: "96%", mc: "87" },
    poster_path: "https://image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg",
    backdrop_path: "https://image.tmdb.org/t/p/w780/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg",
    overview: "מורה לכימיה בתיכון המאובחן כחולה סרטן סופני חובר לתלמיד לשעבר כדי להבטיח את עתיד משפחתו באמצעות ייצור קריסטל מת'.",
    genres: [{ id: 18, name: "דרמה" }, { id: 80, name: "פשע" }, { id: 53, name: "מתח" }],
    status: "Ended", number_of_seasons: 5, number_of_episodes: 62, total_runtime_mins: 2914,
    providers: [{ name: "Netflix", logo: "" }],
    trailer_key: "HhesaQXLuRY",
    cast: [
      { name: "Bryan Cranston", character: "Walter White", profile: "" },
      { name: "Aaron Paul", character: "Jesse Pinkman", profile: "" },
      { name: "Bob Odenkirk", character: "Saul Goodman", profile: "" }
    ]
  },
  {
    id: 1429, media_type: "tv", title: "Attack on Titan (מתקפת הטיטאנים)", original_title: "進撃の巨人",
    release_year: "2013", vote_average: 8.7,
    ratings: { tmdb: "8.7", imdb: "9.1", rt: "95%", mc: "" },
    poster_path: "https://image.tmdb.org/t/p/w500/hTP1DtLGFamjfu8WqjnuQdP1n4i.jpg",
    backdrop_path: "https://image.tmdb.org/t/p/w780/rqbCbjB19amtOtFQbb3K2lgm2zv.jpg",
    overview: "האנושות מתבצרת מאחורי חומות ענק מפני טיטאנים אוכלי אדם. לאחר אסון נורא, ארן ייגר נשבע להשמיד את כולם ולגלות את האמת מאחורי העולם.",
    genres: [{ id: 16, name: "אנימציה" }, { id: 28, name: "אקשן" }, { id: 18, name: "דרמה" }, { id: 9648, name: "מסתורין" }],
    status: "Ended", number_of_seasons: 4, number_of_episodes: 94, total_runtime_mins: 2256,
    providers: [{ name: "Crunchyroll", logo: "" }, { name: "Netflix", logo: "" }],
    trailer_key: "MGRm4IzK1SQ",
    cast: [
      { name: "Yuki Kaji", character: "Eren Yeager", profile: "" },
      { name: "Yui Ishikawa", character: "Mikasa Ackerman", profile: "" },
      { name: "Hiroshi Kamiya", character: "Levi Ackerman", profile: "" }
    ]
  },
  {
    id: 27205, media_type: "movie", title: "Inception (התחלה)", original_title: "Inception",
    release_year: "2010", vote_average: 8.4,
    ratings: { tmdb: "8.4", imdb: "8.8", rt: "87%", mc: "74" },
    poster_path: "https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
    backdrop_path: "https://image.tmdb.org/t/p/w780/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg",
    overview: "גנב מיומן הפורץ לתוך חלומותיהם של אנשים מקבל משימה בלתי אפשרית: במקום לגנוב רעיון, עליו לשתול אחד בתת-המודע של יורש תאגיד.",
    genres: [{ id: 28, name: "אקשן" }, { id: 878, name: "מדע בדיוני" }, { id: 12, name: "הרפתקאות" }],
    status: "Released", collection_count: 1, total_runtime_mins: 148,
    providers: [{ name: "Apple TV+", logo: "" }, { name: "Amazon Prime", logo: "" }],
    trailer_key: "YoHD9XEInc0",
    cast: [
      { name: "Leonardo DiCaprio", character: "Dom Cobb", profile: "" },
      { name: "Joseph Gordon-Levitt", character: "Arthur", profile: "" },
      { name: "Cillian Murphy", character: "Robert Fischer", profile: "" }
    ]
  },
  {
    id: 95396, media_type: "tv", title: "Severance (ניתוק)", original_title: "Severance",
    release_year: "2022", vote_average: 8.4,
    ratings: { tmdb: "8.4", imdb: "8.7", rt: "97%", mc: "83" },
    poster_path: "https://image.tmdb.org/t/p/w500/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg",
    backdrop_path: "https://image.tmdb.org/t/p/w780/ixgFmf1X59PUZam2qbAfskx2gQr.jpg",
    overview: "עובדים בתאגיד מסתורי עוברים הליך כירורגי המפריד לחלוטין בין זיכרונות העבודה שלהם לזיכרונות החיים האישיים — עד שאמת אפלה מתחילה להיחשף.",
    genres: [{ id: 18, name: "דרמה" }, { id: 9648, name: "מסתורין" }, { id: 878, name: "מדע בדיוני" }],
    status: "Returning Series", number_of_seasons: 2, number_of_episodes: 19, total_runtime_mins: 950,
    next_episode_to_air: { air_date: "2027-01-15", season_number: 3, episode_number: 1, name: "Season 3 Premiere" },
    providers: [{ name: "Apple TV+", logo: "" }],
    trailer_key: "xEQP4VVuyrY",
    cast: [
      { name: "Adam Scott", character: "Mark Scout", profile: "" },
      { name: "Britt Lower", character: "Helly R.", profile: "" },
      { name: "John Turturro", character: "Irving Bailiff", profile: "" }
    ]
  },
  {
    id: 438631, media_type: "movie", title: "Dune (חולית)", original_title: "Dune",
    release_year: "2021", vote_average: 7.8,
    ratings: { tmdb: "7.8", imdb: "8.0", rt: "83%", mc: "74" },
    poster_path: "https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg",
    backdrop_path: "https://image.tmdb.org/t/p/w780/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg",
    overview: "פול אטריידס, צעיר מבריק בעל גורל גדול מעבר להבנתו, יוצא לכוכב הלכת המסוכן ביקום כדי להבטיח את עתיד משפחתו ועמו.",
    genres: [{ id: 878, name: "מדע בדיוני" }, { id: 12, name: "הרפתקאות" }],
    status: "Released", collection_count: 2, total_runtime_mins: 321,
    providers: [{ name: "Max", logo: "" }, { name: "Apple TV+", logo: "" }],
    trailer_key: "8g18jFHCLXk",
    cast: [
      { name: "Timothée Chalamet", character: "Paul Atreides", profile: "" },
      { name: "Rebecca Ferguson", character: "Lady Jessica", profile: "" },
      { name: "Zendaya", character: "Chani", profile: "" }
    ]
  },
  {
    id: 70523, media_type: "tv", title: "Dark (אפל)", original_title: "Dark",
    release_year: "2017", vote_average: 8.4,
    ratings: { tmdb: "8.4", imdb: "8.7", rt: "95%", mc: "72" },
    poster_path: "https://image.tmdb.org/t/p/w500/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg",
    backdrop_path: "https://image.tmdb.org/t/p/w780/3lBDg3i6nn5R2NKFCJ6oKyUo2j5.jpg",
    overview: "היעלמות מסתורית של ילדים בעיירה גרמנית חושפת מבוך מטלטל של סודות משפחתיים ומסע בזמן הנמתח על פני ארבעה דורות.",
    genres: [{ id: 80, name: "פשע" }, { id: 18, name: "דרמה" }, { id: 878, name: "מדע בדיוני" }, { id: 9648, name: "מסתורין" }],
    status: "Ended", number_of_seasons: 3, number_of_episodes: 26, total_runtime_mins: 1456,
    providers: [{ name: "Netflix", logo: "" }],
    trailer_key: "rrwycJ08PSA",
    cast: [
      { name: "Louis Hofmann", character: "Jonas Kahnwald", profile: "" },
      { name: "Lisa Vicari", character: "Martha Nielsen", profile: "" }
    ]
  }
];

// =========================================================================
// 🧠 State גלובלי
// =========================================================================
const state = {
  settings: loadSettings(),
  library: loadLocalLibrary(),
  deck: [],
  deckType: "all",
  discoverPage: loadFeedMemory().discoverPage,
  seenKeys: new Set(loadFeedMemory().seenKeys),
  usedSeedKeys: new Set(loadFeedMemory().usedSeedKeys),
  demoExhausted: false,
  swipeHistory: [],
  activeLibraryCat: "like",
  currentModalItem: null,
  currentShareItem: null,
  unsubPublicMedia: null,
  publicEntries: [],
  unsubAdminUsers: null,
  unsubSelfAccess: null,
  adminUsers: [],
  adminFilter: "pending",
  deferredInstallPrompt: null,
  isLoadingDeck: false,
  // Firebase runtime
  fbApp: null,
  auth: null,
  db: null,
  user: null,
  unsubSnapshot: null,
  unsubUserDoc: null,
  profileSyncTimer: null,
  syncQueue: loadSyncQueue(),
  cloudInitialLoaded: false,
  profileLoadedFromCloud: false,
  isCloudSyncingMedia: false,
  isFlushingSync: false,
  uiRefreshScheduled: false,
  adBlockedCount: Number(localStorage.getItem(STORAGE_KEYS.AD_STATS) || 0),
  isApproved: false,
  cms: mergeCmsConfig()
};

// =========================================================================
// 🛠️ פונקציות עזר
// =========================================================================
function t(key) {
  return (I18N[state.settings.lang] && I18N[state.settings.lang][key]) || I18N.he[key] || key;
}

function itemKey(mediaType, id) {
  return `${mediaType}_${id}`;
}

function sanitizeForFirestore(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadKeysVault() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.KEYS_VAULT) || "{}"); }
  catch { return {}; }
}

function saveKeysVault(settingsObj, allowExplicitEmpty = false) {
  const prev = allowExplicitEmpty ? {} : loadKeysVault();
  const next = {
    tmdbKey: settingsObj.tmdbKey || prev.tmdbKey || "",
    mdblistKey: settingsObj.mdblistKey || prev.mdblistKey || "",
    omdbKey: settingsObj.omdbKey || prev.omdbKey || "",
    geminiKey: settingsObj.geminiKey || prev.geminiKey || ""
  };
  try { localStorage.setItem(STORAGE_KEYS.KEYS_VAULT, JSON.stringify(next)); } catch {}
}

function cleanSearchLanguagePref(pref){
  const codes=Array.isArray(pref?.codes)?[...new Set(pref.codes.filter(x=>typeof x==='string' && /^[a-z]{2}$/.test(x)))].slice(0,184):[];
  const updatedAt=typeof pref?.updatedAt==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(pref.updatedAt)?pref.updatedAt:'';
  return {codes,updatedAt};
}
function mergeSearchLanguagePref(local,cloud){
  const a=cleanSearchLanguagePref(local),b=cleanSearchLanguagePref(cloud);
  return b.updatedAt && b.updatedAt>=a.updatedAt?b:a;
}
function mergeSettingsPreserveKeys(localSet, cloudSet) {
  const localTs = localSet.updatedAt || "";
  const cloudTs = cloudSet.updatedAt || "";
  const preferCloud = Boolean(cloudTs && (!localTs || cloudTs >= localTs));
  const pickKey = (k) => {
    const cVal = (cloudSet[k] || "").trim();
    const lVal = (localSet[k] || "").trim();
    if (preferCloud) return cVal || lVal;
    return lVal || cVal;
  };
  return {
    lang: (preferCloud ? cloudSet.lang : localSet.lang) || localSet.lang || cloudSet.lang || "he",
    region: (preferCloud ? cloudSet.region : localSet.region) || localSet.region || cloudSet.region || "IL",
    tmdbKey: pickKey("tmdbKey"),
    mdblistKey: pickKey("mdblistKey"),
    omdbKey: pickKey("omdbKey"),
    geminiKey: pickKey("geminiKey"),
    adBlockEnabled: preferCloud
      ? (cloudSet.adBlockEnabled !== undefined ? cloudSet.adBlockEnabled : localSet.adBlockEnabled !== false)
      : (localSet.adBlockEnabled !== false),
    uboStrictMode: preferCloud
      ? (cloudSet.uboStrictMode !== undefined ? cloudSet.uboStrictMode : localSet.uboStrictMode !== false)
      : (localSet.uboStrictMode !== false),
    customAdFilters: (preferCloud ? cloudSet.customAdFilters : localSet.customAdFilters) || localSet.customAdFilters || cloudSet.customAdFilters || "",
    firebaseConfig: localSet.firebaseConfig || null,
    searchLanguagePref:mergeSearchLanguagePref(localSet.searchLanguagePref,cloudSet.searchLanguagePref),
    updatedAt: preferCloud ? cloudTs : (localTs || cloudTs || new Date().toISOString())
  };
}

function loadSettings() {
  const vault = loadKeysVault();
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || "{}");
    return {
      lang: raw.lang || "he",
      region: raw.region || "IL",
      tmdbKey: raw.tmdbKey || vault.tmdbKey || "",
      mdblistKey: raw.mdblistKey || vault.mdblistKey || "",
      omdbKey: raw.omdbKey || vault.omdbKey || "",
      geminiKey: raw.geminiKey || vault.geminiKey || "",
      adBlockEnabled: raw.adBlockEnabled !== false,
      uboStrictMode: raw.uboStrictMode !== false,
      customAdFilters: raw.customAdFilters || "",
      firebaseConfig: raw.firebaseConfig || null,
      searchLanguagePref:cleanSearchLanguagePref(raw.searchLanguagePref),
      updatedAt: raw.updatedAt || ""
    };
  } catch {
    return { lang: "he", region: "IL", tmdbKey: vault.tmdbKey || "", mdblistKey: vault.mdblistKey || "", omdbKey: vault.omdbKey || "", geminiKey: vault.geminiKey || "", adBlockEnabled: true, uboStrictMode: true, customAdFilters: "", firebaseConfig: null, updatedAt: "" };
  }
}

function loadSyncQueue() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.SYNC_QUEUE) || "{}");
    return {
      upserts: raw.upserts && typeof raw.upserts === "object" ? raw.upserts : {},
      deletes: raw.deletes && typeof raw.deletes === "object" ? raw.deletes : {}
    };
  } catch {
    return { upserts: {}, deletes: {} };
  }
}

function saveSyncQueue() {
  safeStorageSet(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(state.syncQueue));
}

function getPendingSyncCount() {
  return Object.keys(state.syncQueue.upserts || {}).length + Object.keys(state.syncQueue.deletes || {}).length;
}

// מרענן רק את המסך שבאמת נראה. רינדור ספרייה/סטטיסטיקות מוסתרים בכל החלקה
// היה בונה מחדש גריד שלם עם מאות כרטיסים באמצע אנימציית ההחלקה וגורם לקיטועים.
// switchView מרנדר אותם ממילא ברגע שנכנסים אליהם, כך ששום דבר לא נשאר לא מעודכן.
function scheduleUiRefresh() {
  if (state.uiRefreshScheduled) return;
  state.uiRefreshScheduled = true;
  requestAnimationFrame(() => {
    state.uiRefreshScheduled = false;
    const activeView = document.querySelector(".view.active")?.id || "";
    if (activeView === "view-library") renderLibrary();
    else if (activeView === "view-stats") renderStats();
    updateNotifBellBadge();
  });
}

// עבודה כבדה שלא דחופה למסך (שמירות, מילוי חפיסה, בדיקת מעקב) רצה רק כשהדפדפן פנוי,
// ולעולם לא באמצע גרירת כרטיס.
function runWhenIdle(fn, timeoutMs = 1500) {
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(() => fn(), { timeout: timeoutMs });
  } else {
    setTimeout(fn, 60);
  }
}
function isCardBeingDragged() {
  return Boolean(document.querySelector(".tinder-card.dragging"));
}

// 🛡️ חוסם פרסומות וטרקרים מובנה (Ad-Shield + מנוע פילטרים בסגנון uBlock Origin)
const AD_TRACKING_PARAMS = [
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "utm_name",
  "fbclid", "gclid", "dclid", "gbraid", "wbraid", "msclkid", "yclid", "ttclid", "twclid",
  "mc_cid", "mc_eid", "igshid", "igsh", "si", "spm", "aff_id", "aff_platform", "ref_src",
  "ref_url", "_hsenc", "_hsmi", "mkt_tok", "vero_id", "oly_anon_id", "oly_enc_id"
];
const AD_DOM_PATTERN = /doubleclick|googlesyndication|googleadservices|taboola|outbrain|popads|popcash|adnxs|criteo|mgid|propellerads|exoclick|adsterra|monetag|clickadu|revcontent|hilltopads|highperformanceformat|pubmatic|rubiconproject|openx\.net/i;

function cleanTrackingUrl(rawUrl) {
  if (!state.settings.adBlockEnabled) return rawUrl;
  try {
    const u = new URL(rawUrl);
    let stripped = false;
    const strict = state.settings.uboStrictMode !== false;
    const list = strict ? AD_TRACKING_PARAMS : AD_TRACKING_PARAMS.slice(0, 14);
    list.forEach(p => {
      if (u.searchParams.has(p)) { u.searchParams.delete(p); stripped = true; }
    });
    if (stripped) recordAdBlocked(1);
    return u.toString();
  } catch {
    return rawUrl;
  }
}

function recordAdBlocked(delta = 1) {
  state.adBlockedCount = (Number(state.adBlockedCount) || 0) + delta;
  localStorage.setItem(STORAGE_KEYS.AD_STATS, String(state.adBlockedCount));
  updateAdShieldUI();
}

function updateAdShieldUI() {
  const enabled = state.settings.adBlockEnabled !== false;
  const strict = state.settings.uboStrictMode !== false;
  document.documentElement.classList.toggle("adblock-active", enabled);
  document.documentElement.classList.toggle("ubo-strict", enabled && strict);
  const badge = document.getElementById("adShieldCounterBadge");
  if (badge) {
    badge.className = `badge ${enabled ? "badge-ongoing" : "badge-ended"}`;
    badge.textContent = enabled
      ? `🛡️ uBO ${strict ? "מחמיר" : "פעיל"} • ${state.adBlockedCount} נחסמו`
      : "⚪ כבוי";
  }
  const cb = document.getElementById("settingAdBlock");
  if (cb) cb.checked = enabled;
  const strictCb = document.getElementById("settingUboStrict");
  if (strictCb) strictCb.checked = strict;
  const filtersEl = document.getElementById("inputCustomAdFilters");
  if (filtersEl && document.activeElement !== filtersEl) {
    filtersEl.value = state.settings.customAdFilters || "";
  }
}

function syncAdBlockStateToSW() {
  const enabled = state.settings.adBlockEnabled !== false;
  const strict = state.settings.uboStrictMode !== false;
  const customFilters = state.settings.customAdFilters || "";
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then(reg => {
      const target = navigator.serviceWorker.controller || reg.active;
      target?.postMessage({ type: "SET_ADBLOCK", enabled, strict, customFilters });
      if (enabled) target?.postMessage({ type: "SYNC_ADLISTS", force: false });
    }).catch(() => {});
  }
}

let adObserverStarted = false;
function initAdShield() {
  updateAdShieldUI();
  syncAdBlockStateToSW();

  if ("serviceWorker" in navigator && !adObserverStarted) {
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data?.type === "AD_BLOCKED") recordAdBlocked(1);
      else if (event.data?.type === "ADLISTS_READY") {
        const el = document.getElementById("adListsStatus");
        if (el) el.textContent = `✅ פעילים ${Number(event.data.count || 0).toLocaleString()} חוקי חסימה רשמיים מ-AdGuard DNS + uBlock Origin`;
      }
    });
  }

  if (!adObserverStarted && typeof MutationObserver !== "undefined") {
    adObserverStarted = true;
    const obs = new MutationObserver((mutations) => {
      if (!state.settings.adBlockEnabled) return;
      for (const m of mutations) {
        m.addedNodes.forEach(node => {
          if (node.nodeType !== 1) return;
          const tag = node.tagName;
          const src = node.getAttribute?.("src") || "";
          if ((tag === "IFRAME" || tag === "SCRIPT" || tag === "INS") && AD_DOM_PATTERN.test(src || node.className || "")) {
            node.remove();
            recordAdBlocked(1);
          }
        });
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });

    // הגנת Popunder בסגנון uBO — חוסמת פתיחת חלונות פרסום לא רצויים
    const origOpen = window.open.bind(window);
    window.open = function (url, target, features) {
      if (state.settings.adBlockEnabled && state.settings.uboStrictMode && typeof url === "string" && AD_DOM_PATTERN.test(url)) {
        recordAdBlocked(1);
        return null;
      }
      return origOpen(url, target, features);
    };
  }
}

function safeStorageSet(key, valueStr) {
  try {
    localStorage.setItem(key, valueStr);
    return true;
  } catch (err) {
    console.warn("Storage quota fallback for", key, err);
    return false;
  }
}

function compactItemForLocalCache(it) {
  if (!it || typeof it !== "object") return it;
  return {
    key: it.key,
    id: it.id,
    media_type: it.media_type,
    imdb_id: it.imdb_id || "",
    en_title: it.en_title || "",
    title: it.title || "",
    original_title: it.original_title || "",
    original_language: it.original_language || "",
    origin_country: searchOriginCountries(it),
    poster_path: it.poster_path || "",
    release_year: it.release_year || "",
    genres: (it.genres || []).slice(0, 5),
    vote_average: it.vote_average || 0,
    ratings: it.ratings || {},
    status: it.status || "",
    next_episode_to_air: it.next_episode_to_air || null,
    number_of_seasons: it.number_of_seasons || 0,
    number_of_episodes: it.number_of_episodes || 0,
    seasons_meta: (it.seasons_meta || []).slice(0, 30),
    collection_id: it.collection_id || null,
    collection_name: it.collection_name || "",
    collection_count: it.collection_count || 1,
    total_runtime_mins: it.total_runtime_mins || 0,
    providers: (it.providers || []).slice(0, 4),
    wikidata_id: it.wikidata_id || "",
    direct_links: it.direct_links || null,
    trailer_key: it.trailer_key || "",
    vimeo_key: it.vimeo_key || "",
    category: it.category || null,
    tracked: Boolean(it.tracked || (it.category === "watched" && !it.trackMutedByUser)),
    trackMutedByUser: Boolean(it.trackMutedByUser),
    trackMeta: it.trackMeta || null,
    userRating: it.userRating || null,
    notes: (it.notes || "").slice(0, 500),
    links: (it.links || []).slice(0, 10),
    watchedEpisodes: it.watchedEpisodes || {},
    lastWatchedEp: it.lastWatchedEp || "",
    createdAt: it.createdAt || "",
    updatedAt: it.updatedAt || "",
    enriched: Boolean(it.enriched)
  };
}

function saveSettingsToLocal(allowExplicitEmpty = false) {
  saveKeysVault(state.settings, allowExplicitEmpty);
  safeStorageSet(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
}

function loadLocalLibrary() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.LIBRARY) || "{}");
  } catch {
    return {};
  }
}

// שמירת הספרייה מסדרת את כל הספרייה ל-JSON. בכל החלקה זה חסם את החוט הראשי
// באמצע האנימציה, לכן שמירות רצופות מתאחדות לשמירה אחת קצרה אחרי ההחלקה,
// עם שטיפה מיידית כשהדף מוסתר/נסגר כדי ששום דבר לא יאבד.
let localLibrarySaveTimer = null;
let localLibrarySavePending = false;
function flushLocalLibrarySave() {
  if (localLibrarySaveTimer) { clearTimeout(localLibrarySaveTimer); localLibrarySaveTimer = null; }
  if (!localLibrarySavePending) return;
  localLibrarySavePending = false;
  const compact = {};
  Object.entries(state.library).forEach(([k, v]) => {
    compact[k] = compactItemForLocalCache(v);
  });
  if (!safeStorageSet(STORAGE_KEYS.LIBRARY, JSON.stringify(compact))) {
    // גיבוי חירום אם אחסון הטלפון מלא — שומר לפחות את ה-LIKE/WATCHED/מעקב
    const essential = {};
    Object.entries(compact).forEach(([k, v]) => {
      if (v.category === "like" || v.category === "watched" || v.tracked) essential[k] = v;
    });
    safeStorageSet(STORAGE_KEYS.LIBRARY, JSON.stringify(essential));
  }
}
function cancelLocalLibrarySave() {
  if (localLibrarySaveTimer) { clearTimeout(localLibrarySaveTimer); localLibrarySaveTimer = null; }
  localLibrarySavePending = false;
}
function saveLocalLibrary(immediate = false) {
  localLibrarySavePending = true;
  if (immediate) { flushLocalLibrarySave(); return; }
  if (localLibrarySaveTimer) return;
  localLibrarySaveTimer = setTimeout(() => {
    localLibrarySaveTimer = null;
    if (isCardBeingDragged()) { saveLocalLibrary(); return; }
    flushLocalLibrarySave();
  }, 450);
}
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushLocalLibrarySave);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushLocalLibrarySave();
  });
}

let pendingRestoreScrollY = 0;

function loadSessionState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION_STATE) || "{}");
    return {
      view: ["discover", "library", "recs", "search", "stats", "account"].includes(raw.view) ? raw.view : "discover",
      deckType: ["all", "movie", "tv"].includes(raw.deckType) ? raw.deckType : "all",
      libraryCat: ["like", "watching", "watched", "nope", "hide", "tracked", "all"].includes(raw.libraryCat) ? raw.libraryCat : "like",
      librarySort: raw.librarySort || "updated",
      librarySearch: raw.librarySearch || "",
      adminFilter: ["pending", "approved", "rejected", "all"].includes(raw.adminFilter) ? raw.adminFilter : "pending",
      scrollY: Number(raw.scrollY) > 0 ? Number(raw.scrollY) : 0,
      topCard: raw.topCard || null,
      openModalItem: raw.openModalItem || null
    };
  } catch {
    return { view: "discover", deckType: "all", libraryCat: "like", librarySort: "updated", librarySearch: "", adminFilter: "pending", scrollY: 0, topCard: null, openModalItem: null };
  }
}

function saveSessionState(patch = {}) {
  if(visualStudio?.active())return;
  const merged = { ...loadSessionState(), ...patch };
  safeStorageSet(STORAGE_KEYS.SESSION_STATE, JSON.stringify(merged));
}

function tryApplyPendingScroll() {
  if (!pendingRestoreScrollY) return;
  const targetY = pendingRestoreScrollY;
  requestAnimationFrame(() => {
    window.scrollTo({ top: targetY, behavior: "instant" });
    if (document.documentElement.scrollHeight >= targetY + window.innerHeight * 0.6) {
      pendingRestoreScrollY = 0;
    }
  });
}

function loadFeedMemory() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.FEED_MEMORY) || "{}");
    return {
      discoverPage: Number(raw.discoverPage) >= 1 ? Number(raw.discoverPage) : 1,
      seenKeys: Array.isArray(raw.seenKeys) ? raw.seenKeys : [],
      usedSeedKeys: Array.isArray(raw.usedSeedKeys) ? raw.usedSeedKeys : []
    };
  } catch {
    return { discoverPage: 1, seenKeys: [], usedSeedKeys: [] };
  }
}

function saveFeedMemoryToLocal() {
  safeStorageSet(STORAGE_KEYS.FEED_MEMORY, JSON.stringify({
    discoverPage: state.discoverPage,
    seenKeys: Array.from(state.seenKeys).slice(-2500),
    usedSeedKeys: Array.from(state.usedSeedKeys).slice(-300)
  }));
}

function saveFeedMemory() {
  saveFeedMemoryToLocal();
  scheduleUserProfileCloudSave();
}

function formatDuration(totalMins) {
  const mins = Math.max(0, Math.round(Number(totalMins) || 0));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} ${t("mins")}`;
  return `${h} ${t("hours")} ${m > 0 ? `ו-${m} ${t("mins")}` : ""}`.replace("ו-", state.settings.lang === "en" ? "" : "ו-");
}

const shownValue=(kind,value,other,options={})=>displayText(kind,value,other,{lang:state.settings.lang,...options});
const shownEpisode=(info,options)=>shownValue('episode-compact',info.season,info.ep,options);
const shownRating=(value,max,slot='rating')=>shownValue('rating',value,max,{slot});
const shownDuration=(value,slot='watch-duration')=>shownValue('duration',Math.max(0,Math.round(Number(value)||0)),'',{slot});
const copyCaption=(key,text)=>`<span data-v-fixed="${key}">${escapeHtml(text)}</span>`;

function posterUrl(path, size = "w500") {
  if (!path) return "./icon.svg";
  if (path.startsWith("http")) return path;
  return `${TMDB_IMG}${size}${path}`;
}

function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, s => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]));
}

const apiMemCache = new Map();
const enrichMemCache = new Map();
let activeBusyCount = 0;

function cacheSet(map, key, value, maxSize = 250) {
  if (map.size >= maxSize) map.delete(map.keys().next().value);
  map.set(key, { value, ts: Date.now() });
}

function cacheGet(map, key, ttlMs = 15 * 60 * 1000) {
  const hit = map.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > ttlMs) { map.delete(key); return null; }
  return hit.value;
}

function setGlobalBusy(isBusy) {
  activeBusyCount = Math.max(0, activeBusyCount + (isBusy ? 1 : -1));
  document.getElementById("globalTopLoader")?.classList.toggle("hidden", activeBusyCount === 0);
}

function setBtnBusy(btnOrId, isBusy, busyLabel = "מבצע...") {
  const btn = typeof btnOrId === "string" ? document.getElementById(btnOrId) : btnOrId;
  if (!btn) return;
  if (isBusy) {
    if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add("is-busy");
    btn.innerHTML = `<span class="mini-spinner"></span><span>${escapeHtml(busyLabel)}</span>`;
  } else {
    btn.disabled = false;
    btn.classList.remove("is-busy");
    if (btn.dataset.origHtml) {
      btn.innerHTML = btn.dataset.origHtml;
      delete btn.dataset.origHtml;
    }
  }
}

function renderInlineLoader(text) {
  return `<div class="inline-loader"><span class="mini-spinner"></span><span>${escapeHtml(text)}</span></div>`;
}

function renderSkeletonCards(count = 6) {
  return Array.from({ length: count }, () => `<div class="skeleton-card"></div>`).join("");
}

// 👆 החלקה מיידית הצידה (ימינה או שמאלה — גם במשיכה קצרה וגם בהחלקה מהירה) לסגירת התראות קופצות
function attachSwipeToDismiss(el, onDismiss, opts = {}) {
  if (!el || el.dataset.swipeDismissBound) return;
  el.dataset.swipeDismissBound = "1";
  const threshold = opts.threshold || 42;
  const ignoreSelector = opts.ignoreSelector || "button, a, input, textarea, select";

  let startX = 0, startY = 0, startTs = 0, dx = 0, active = false, captured = false;
  let rafId = null;
  const applyDismissFrame = () => {
    rafId = null;
    if (!active || !captured) return;
    el.style.transform = `translate3d(${dx}px, 0, 0)`;
    el.style.opacity = String(Math.max(0.12, 1 - Math.abs(dx) / 180));
  };

  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (ignoreSelector && e.target.closest(ignoreSelector)) return;
    startX = e.clientX;
    startY = e.clientY;
    startTs = Date.now();
    dx = 0;
    active = true;
    captured = false;
    el.style.transition = "none";
  });

  el.addEventListener("pointermove", (e) => {
    if (!active) return;
    dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!captured) {
      if (Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy) * 0.85) {
        captured = true;
        try { el.setPointerCapture(e.pointerId); } catch {}
      } else if (Math.abs(dy) > 18) {
        active = false;
        return;
      } else {
        return;
      }
    }
    if (!rafId) rafId = requestAnimationFrame(applyDismissFrame);
  }, { passive: true });

  const finish = (e) => {
    if (!active) return;
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    try { if (captured && e?.pointerId !== undefined) el.releasePointerCapture(e.pointerId); } catch {}
    if (!captured) { el.style.transition = ""; return; }
    captured = false;

    const elapsed = Math.max(1, Date.now() - startTs);
    const velocity = Math.abs(dx) / elapsed;
    if (Math.abs(dx) >= threshold || velocity >= 0.35) {
      const dir = dx >= 0 ? 1 : -1;
      el.style.transition = "transform 0.18s ease-out, opacity 0.16s ease-out";
      el.style.transform = `translate3d(${dir * 135}%, 0, 0)`;
      el.style.opacity = "0";
      setTimeout(() => {
        el.style.transition = "";
        el.style.transform = "";
        el.style.opacity = "";
        onDismiss();
      }, 175);
    } else {
      el.style.transition = "transform 0.2s ease, opacity 0.2s ease";
      el.style.transform = "";
      el.style.opacity = "";
    }
  };

  el.addEventListener("pointerup", finish);
  el.addEventListener("pointercancel", finish);
}

function showToast(message, type = "info", undoCb = null) {
  const container = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span>${escapeHtml(message)}</span>`;
  let removed = false;
  const dismiss = () => { if (!removed) { removed = true; el.remove(); } };
  if (undoCb) {
    const btn = document.createElement("button");
    btn.className = "btn btn-sm btn-accent";
    btn.textContent = t("undo");
    btn.onclick = () => { undoCb(); dismiss(); };
    el.appendChild(btn);
  }
  attachSwipeToDismiss(el, dismiss, { threshold: 40, ignoreSelector: "button, a" });
  container.appendChild(el);
  setTimeout(dismiss, 4500);
}

function applyLanguage() {
  if(visualStudio?.active())return;
  const lang = state.settings.lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  const episodeList = document.getElementById("episodesContainer");
  if (episodeList?.dataset.episodeLanguage && episodeList.dataset.episodeLanguage !== lang && state.currentModalItem) {
    const season = Number(document.querySelector("#seasonPillsWrap .season-pill.active")?.dataset.seasonNum || 1);
    loadSeasonEpisodes(state.currentModalItem, season);
  }

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const k = el.getAttribute("data-i18n-placeholder");
    if (I18N[lang][k]) el.placeholder = I18N[lang][k];
  });

  updateLibraryRatingThresholds();
  updateSearchRatingThresholds();
  updateSearchOriginOptions();
  updateSyncBadge();
  renderLegalCopyrightUI();
  applyCmsToDom();
}

function updateSyncBadge(statusOverride = null) {
  const badge = document.getElementById("syncBadge");
  if (!badge) return;
  const pending = getPendingSyncCount();
  let mode = statusOverride;
  if (!mode) {
    if (!state.user) mode = "local";
    else if (!state.isApproved) mode = "pending";
    else if (!navigator.onLine) mode = "pending";
    else mode = "synced";
  }
  let text;
  if (mode === "synced") {
    text = pending > 0 ? `🔄 מסנכרן (${pending})...` : t("syncSynced");
  } else if (mode === "pending") {
    if (!navigator.onLine && state.user) {
      text = pending > 0 ? `🟡 אופליין • ${pending} יסונכרנו` : "🟡 מצב אופליין";
    } else {
      text = t("syncPending");
    }
  } else if (mode === "error") {
    text = t("syncError");
  } else {
    text = pending > 0 ? `${t("syncLocal")} • ${pending} ממתינים` : t("syncLocal");
  }
  const className = `sync-badge ${mode}`;
  if (badge.className !== className) badge.className = className;
  if (badge.textContent !== text) badge.textContent = text;
}

// =========================================================================
// ☁️ Firebase Auth & Firestore (בדומה ל-MHLMP — Offline-First + בידוד UID)
// =========================================================================
function getActiveFirebaseConfig() {
  if (state.settings.firebaseConfig && state.settings.firebaseConfig.apiKey && state.settings.firebaseConfig.projectId) {
    return state.settings.firebaseConfig;
  }
  if (DEFAULT_FIREBASE_CONFIG.apiKey && DEFAULT_FIREBASE_CONFIG.projectId) {
    return DEFAULT_FIREBASE_CONFIG;
  }
  return null;
}

// On account changes, keep a local copy for the old account and stop it being merged into the new UID.
// Existing untouched 5.7 caches have no owner stamp; the existing session claims them on first approved sync.
const actorCacheParts = ['LIBRARY','LIBRARY_LAYOUT','FEED_MEMORY','NOTIFIED_EPS','DISMISSED_NOTIFS','TRACK_ALERTS','SWIPE_ONBOARD_SEEN','SETTINGS','KEYS_VAULT','SYNC_QUEUE','SESSION_STATE','LAST_TRACK_CHECK'];
let authEpoch=0, stopAdminRole=null, stopSharedSite=null, privilegedUid=null;
// A stalled Firebase read must not leave the setup dialog spinning indefinitely. These reads never write.
function studioReadFromServer(ref){
  let timeout;
  const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('studio-timeout')),4000);});
  return Promise.race([getDocFromServer(ref),deadline]).finally(()=>clearTimeout(timeout));
}
function claimLocalCache(user){
  const actor=`${getActiveFirebaseConfig().projectId}:${user.uid}`;
  const previous=localStorage.getItem(STORAGE_KEYS.CACHE_ACTOR);
  if(previous && previous!==actor){
    flushLocalLibrarySave();
    const projectConfig=state.settings.firebaseConfig;
    const record={};
    for(const key of actorCacheParts)record[key]=localStorage.getItem(STORAGE_KEYS[key]);
    try{
      localStorage.setItem(`mdc_actor_cache:${previous}`,JSON.stringify(record));
      const restored=JSON.parse(localStorage.getItem(`mdc_actor_cache:${actor}`)||'{}');
      for(const key of actorCacheParts) {
        if(typeof restored[key]==='string')localStorage.setItem(STORAGE_KEYS[key],restored[key]);
        else localStorage.removeItem(STORAGE_KEYS[key]);
      }
      localStorage.removeItem(`mdc_actor_cache:${actor}`);
    }catch{throw Error('local-cache-migration-failed');}
    state.library=loadLocalLibrary();state.settings=loadSettings();state.settings.firebaseConfig=projectConfig;
    const feed=loadFeedMemory();state.discoverPage=feed.discoverPage;state.seenKeys=new Set(feed.seenKeys);state.usedSeedKeys=new Set(feed.usedSeedKeys);
    state.deck=[];state.syncQueue=loadSyncQueue();state.demoExhausted=false;state.swipeHistory=[];state.publicEntries=[];closeDetailModal({skipHistoryBack:true});
    renderDeck();renderLibrary();renderStats();applyLanguage();refillDeckIfNeeded();
  }
  localStorage.setItem(STORAGE_KEYS.CACHE_ACTOR,actor);
}
function clearIdentityWatchers(){
  stopAdminRole?.();stopAdminRole=null;
  for(const key of ['unsubSnapshot','unsubUserDoc','unsubAdminUsers','unsubSelfAccess','unsubPublicMedia']){
    state[key]?.();state[key]=null;
  }
  state.adminUsers=[];document.getElementById('adminUsersList')?.replaceChildren();
  document.getElementById('adminUsersPanel')?.classList.add('hidden');
}
async function resolveAdminRole(user, epoch) {
  const token=await Promise.race([user.getIdTokenResult().catch(()=>null),new Promise(resolve=>setTimeout(resolve,3500,null))]);
  if(epoch!==authEpoch||state.user?.uid!==user.uid||token?.signInProvider!=='google.com'||token.claims.email_verified!==true)return;
  const ref=doc(state.db,ADMIN_COLLECTION,user.uid);
  let role;
  try{role=await studioReadFromServer(ref);}catch{}
  if(epoch!==authEpoch||state.user?.uid!==user.uid)return;
  privilegedUid=role?.exists()&&role.data().enabled===true?user.uid:null;
  stopAdminRole=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
    if(epoch!==authEpoch||state.user?.uid!==user.uid||snap.metadata?.fromCache)return;
    const next=snap.exists()&&snap.data().enabled===true?user.uid:null;
    if(next===privilegedUid)return;
    privilegedUid=next;
    resetPersonalStudio();state.unsubAdminUsers?.();state.unsubAdminUsers=null;
    document.getElementById('adminUsersList')?.replaceChildren();
    document.getElementById('adminUsersPanel')?.classList.add('hidden');
    handleSignedInUser(user);
  },err=>{
    if(epoch!==authEpoch||state.user?.uid!==user.uid)return;
    if(!privilegedUid)return;
    privilegedUid=null;resetPersonalStudio();state.unsubAdminUsers?.();state.unsubAdminUsers=null;
    document.getElementById('adminUsersList')?.replaceChildren();
    document.getElementById('adminUsersPanel')?.classList.add('hidden');
    handleSignedInUser(user);
  });
}

function initFirebaseIfConfigured() {
  const cfg = getActiveFirebaseConfig();
  if (!cfg) {
    renderAccountCard();
    return false;
  }
  try {
    if (!state.fbApp) {
      state.fbApp = initializeApp(cfg);
      state.auth = getAuth(state.fbApp);
      try {
        state.db = initializeFirestore(state.fbApp, {
          localCache: persistentLocalCache(),
          experimentalAutoDetectLongPolling: true
        });
      } catch {
        state.db = initializeFirestore(state.fbApp, {
          localCache: memoryLocalCache(),
          experimentalAutoDetectLongPolling: true
        });
      }


      stopSharedSite?.();
      sharedVerified=null;
      stopSharedSite=onSnapshot(sharedPublishedRef(state.db),{includeMetadataChanges:true},snap=>{
        const value=snapshotValue(snap);
        if(!snap.metadata?.fromCache&&!snap.metadata?.hasPendingWrites)sharedVerified={snapshot:value?.snapshot||null,version:value?.version||0};
        setSharedAppearance(value?.snapshot||null);
      },()=>{});
      onAuthStateChanged(state.auth, async (user) => {
        const epoch=++authEpoch;
        if ((state.user?.uid || null) !== (user?.uid || null)) resetAdvancedSearch({ clear: true, clearCache: true });
        clearIdentityWatchers();
        privilegedUid=null;state.isApproved=false;state.profileLoadedFromCloud=false;
        state.user=user;resetPersonalStudio();personalStudio?.setScope(user?`${cfg.projectId}:${user.uid}`:`local:${cfg.projectId}`);renderSearchLanguagePicker();
        updateHeaderAvatar();
        if (user) {
          await resolveAdminRole(user,epoch);
          if(epoch===authEpoch&&state.user?.uid===user.uid)await handleSignedInUser(user);
        } else {
          state.isApproved = false;
          if (state.unsubSnapshot) { state.unsubSnapshot(); state.unsubSnapshot = null; }
          if (state.unsubUserDoc) { state.unsubUserDoc(); state.unsubUserDoc = null; }
          if (state.unsubAdminUsers) { state.unsubAdminUsers(); state.unsubAdminUsers = null; }
          if (state.unsubSelfAccess) { state.unsubSelfAccess(); state.unsubSelfAccess = null; }
          if (state.unsubPublicMedia) { state.unsubPublicMedia(); state.unsubPublicMedia = null; }
          document.getElementById("adminUsersPanel")?.classList.add("hidden");
          document.getElementById("btnGateSignOut")?.classList.add("hidden");
          document.getElementById("btnGoogleLoginGate")?.classList.remove("hidden");
          document.getElementById("authStatusMsg")?.classList.add("hidden");
          updateSyncBadge("local");
          renderAccountCard();
          localStorage.removeItem(STORAGE_KEYS.AUTH_KNOWN);
          if (!localStorage.getItem(STORAGE_KEYS.LOCAL_BYPASS)) {
            document.getElementById("authGate").classList.remove("hidden");
          }
        }
      });
    }
    return true;
  } catch (err) {
    console.error("Firebase init failed:", err);
    showToast("שגיאה בחיבור ל-Firebase: בדוק את הגדרות ה-Config", "error");
    return false;
  }
}

async function handleSignedInUser(user) {
  const email = (user.email || "").toLowerCase();
  const isAdmin = isCurrentUserAdmin();
  const epoch=authEpoch;
  const stillHere=()=>epoch===authEpoch&&state.user?.uid===user.uid&&state.auth?.currentUser?.uid===user.uid;

  try {
    if(!stillHere())return;
    if(!user.emailVerified || !email){
      document.getElementById("authGate").classList.remove("hidden");
      const status=document.getElementById("authStatusMsg");status.textContent="נדרשת התחברות עם חשבון Google מאומת.";status.classList.remove("hidden");
      document.getElementById("btnGateSignOut")?.classList.remove("hidden");return;
    }
    const accessRef = doc(state.db, "allowedUsers", email);

    if (isAdmin) {
      claimLocalCache(user);
      // מנהל מאושר מיידית — מתחילים סנכרון חי באפס המתנה בלי להיתקע על כתיבות מקדימות!
      state.isApproved = true;
      safeStorageSet(STORAGE_KEYS.ADMIN_KNOWN, "1");
      safeStorageSet(STORAGE_KEYS.AUTH_KNOWN, "1");
      closeLegalModal({ skipHistoryBack: true });
      document.getElementById("authGate").classList.add("hidden");
      updateCmsAdminVisibility();
      renderAccountCard();
      updateSyncBadge("synced");

      state.cloudInitialLoaded = false;
      state.profileLoadedFromCloud = false;
      startAdminUsersListener();

      // מפעילים את הסנכרון החי מיד במקביל למשיכת REST המהירה (כתיבת פרופיל עדיין מוגנת ב-profileLoadedFromCloud כך שמפתחות לעולם לא נדרסים!)
      startRealtimeSync(user.uid);
      await Promise.allSettled([
        setDoc(accessRef, {
          email,
          uid: user.uid,
          displayName: user.displayName || "",
          photoURL: user.photoURL || "",
          status: "approved",
          updatedAt: new Date().toISOString()
        }, { merge: true }).catch(() => {}),
        syncUserProfileWithCloud(user.uid).catch(err => console.warn("Profile initial sync fallback to realtime:", err))
      ]);
      if(!stillHere()||!state.isApproved)return;
      if(state.cloudInitialLoaded) await flushPendingSync(user.uid);
      maybeShowSwipeOnboardingAfterLogin();
      return;
    }

    document.getElementById("adminUsersPanel")?.classList.add("hidden");
    let accessSnap;
    try {
      accessSnap = navigator.onLine ? await getDocFromServer(accessRef) : await getDoc(accessRef);
    } catch {
      accessSnap = await getDoc(accessRef);
    }
    if(!stillHere())return;
    const status = accessSnap.exists() ? accessSnap.data().status : null;

    if (status === "approved") {
      claimLocalCache(user);
      state.isApproved = true;
      safeStorageSet(STORAGE_KEYS.AUTH_KNOWN, "1");
      updateCmsAdminVisibility();
      document.getElementById("authGate").classList.add("hidden");
      document.getElementById("btnGateSignOut")?.classList.add("hidden");
      document.getElementById("btnGoogleLoginGate")?.classList.remove("hidden");
      renderAccountCard();
      updateSyncBadge("synced");

      state.cloudInitialLoaded = false;
      state.profileLoadedFromCloud = false;
      watchOwnAccessStatus(user);

      startRealtimeSync(user.uid);
      await Promise.allSettled([
        setDoc(accessRef, {
          uid: user.uid,
          displayName: user.displayName || "",
          photoURL: user.photoURL || "",
          status: "approved",
          updatedAt: new Date().toISOString()
        }, { merge: true }).catch(() => {}),
        syncUserProfileWithCloud(user.uid).catch(err => console.warn("Profile initial sync fallback to realtime:", err))
      ]);
      if(!stillHere()||!state.isApproved)return;
      if(state.cloudInitialLoaded) await flushPendingSync(user.uid);
      maybeShowSwipeOnboardingAfterLogin();
    } else {
      if (!accessSnap.exists()) {
        await setDoc(accessRef, {
          email,
          uid: user.uid,
          displayName: user.displayName || "",
          photoURL: user.photoURL || "",
          status: "pending",
          requestedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
      state.isApproved = false;
      resetPersonalStudio();
      if (state.unsubSnapshot) { state.unsubSnapshot(); state.unsubSnapshot = null; }
      if (state.unsubUserDoc) { state.unsubUserDoc(); state.unsubUserDoc = null; }
      updateSyncBadge(status === "rejected" ? "error" : "pending");
      const gateMsg = document.getElementById("authStatusMsg");
      gateMsg.textContent = status === "rejected"
        ? "🚫 הגישה לחשבון זה נדחתה או נחסמה על ידי המנהל."
        : "⏳ בקשת ההצטרפות שלך נשלחה וממתינה לאישור המנהל. ברגע שתאושר האפליקציה תיפתח אוטומטית!";
      gateMsg.classList.remove("hidden");
      document.getElementById("authGate").classList.remove("hidden");
      document.getElementById("btnGoogleLoginGate")?.classList.add("hidden");
      document.getElementById("btnGateSignOut")?.classList.remove("hidden");
      renderAccountCard();
      watchOwnAccessStatus(user);
    }
  } catch (err) {
    console.error("Cloud auth check error:", err);
    updateSyncBadge("error");
    showToast("לא ניתן לבדוק כרגע גישה לנתוני החשבון בענן. עריכה במכשיר עדיין זמינה.", "error");
    renderAccountCard();
  }
}

function buildUserProfilePayload() {
  let notifiedEps = {};
  let dismissedNotifs = {};
  let trackAlerts = [];
  try {
    notifiedEps = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFIED_EPS) || "{}");
  } catch { notifiedEps = {}; }
  try {
    dismissedNotifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.DISMISSED_NOTIFS) || "{}");
  } catch { dismissedNotifs = {}; }
  try {
    const parsedAlerts = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRACK_ALERTS) || "[]");
    trackAlerts = Array.isArray(parsedAlerts) ? parsedAlerts.slice(0, 150) : [];
  } catch { trackAlerts = []; }

  return sanitizeForFirestore({
    settings: {
      lang: state.settings.lang || "he",
      region: state.settings.region || "IL",
      tmdbKey: state.settings.tmdbKey || "",
      mdblistKey: state.settings.mdblistKey || "",
      omdbKey: state.settings.omdbKey || "",
      geminiKey: state.settings.geminiKey || "",
      adBlockEnabled: state.settings.adBlockEnabled !== false,
      uboStrictMode: state.settings.uboStrictMode !== false,
      customAdFilters: state.settings.customAdFilters || "",
      searchLanguagePref:cleanSearchLanguagePref(state.settings.searchLanguagePref),
      updatedAt: state.settings.updatedAt || new Date().toISOString()
    },
    feedMemory: {
      discoverPage: state.discoverPage || 1,
      seenKeys: Array.from(state.seenKeys).slice(-2500),
      usedSeedKeys: Array.from(state.usedSeedKeys).slice(-300)
    },
    notifiedEps,
    dismissedNotifs,
    trackAlerts,
    swipeOnboardingSeen: Boolean(localStorage.getItem(STORAGE_KEYS.SWIPE_ONBOARD_SEEN)),
    updatedAt: new Date().toISOString()
  });
}

async function fetchUserProfileViaRestApi(uid) {
  if (!state.user || !navigator.onLine) return null;
  const cfg = getActiveFirebaseConfig();
  if (!cfg?.projectId) return null;
  try {
    let token = await state.user.getIdToken();
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
    let res;
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: controller.signal });
      } catch {
        res = null;
      } finally {
        clearTimeout(timer);
      }
      if (res?.status === 401 && attempt === 0) {
        token = await state.user.getIdToken(true);
        continue;
      }
      if (res || attempt === 1) break;
    }
    if (!res) return null;
    if (res.status === 404) return { exists: false, data: {} };
    if (!res.ok) return null;
    const json = await res.json();
    const data = firestoreValueToJs({ mapValue: { fields: json.fields || {} } }) || {};
    return { exists: true, data };
  } catch {
    return null;
  }
}

async function saveUserProfileToCloud(showErrorToast = false) {
  if (!state.user || !state.isApproved || !state.db || !navigator.onLine) return false;
  // הגנת ברזל: לעולם לא כותבים הגדרות לענן לפני שהפרופיל הקיים נמשך ממנו (מונע מחיקת מפתחות!)
  if (!state.profileLoadedFromCloud || state.auth?.currentUser?.uid!==state.user.uid) return false;
  try {
    const userRef = doc(state.db, "users", state.user.uid);
    await setDoc(userRef, buildUserProfilePayload(), { merge: true });
    updateSyncBadge();
    return true;
  } catch (err) {
    console.error("Cloud profile save failed:", err);
    updateSyncBadge("error");
    if (showErrorToast) {
      showToast(`שמירה בענן נכשלה: ${err.code || err.message}`, "error");
    }
    return false;
  }
}

function scheduleUserProfileCloudSave() {
  if (!state.user || !state.isApproved || !state.db || !navigator.onLine || !state.profileLoadedFromCloud) return;
  clearTimeout(state.profileSyncTimer);
  state.profileSyncTimer = setTimeout(() => {
    saveUserProfileToCloud(false);
  }, 900);
}

async function syncUserProfileWithCloud(uid) {
  let cloudExists = false;
  let cloudData = {};

  // 1) משיכת בזק דרך REST API ישיר (מונע איבוד מפתחות במובייל)
  const restRes = await fetchUserProfileViaRestApi(uid);
  if (restRes) {
    cloudExists = restRes.exists;
    cloudData = restRes.data || {};
  } else {
    const userRef = doc(state.db, "users", uid);
    let snap;
    try {
      snap = navigator.onLine ? await getDocFromServer(userRef) : await getDoc(userRef);
    } catch {
      snap = await getDoc(userRef);
    }
    cloudExists = snap.exists();
    cloudData = cloudExists ? snap.data() : {};
  }

  const prevTmdb = state.settings.tmdbKey || "";
  const prevLang = state.settings.lang || "he";
  const prevSearchSettings = ["tmdbKey", "mdblistKey", "omdbKey", "geminiKey", "region", "lang"].map(key => state.settings[key]);
  if(state.auth?.currentUser?.uid!==uid||state.user?.uid!==uid||!state.isApproved)return;
  const cloudSettings = cloudData.settings || {};
  const prevLanguageFilter=currentSearchLanguages().join(",");

  // מיזוג בטוח שמשמר מפתחות לא-ריקים משני הצדדים ולעולם לא דורס מפתח במחרוזת ריקה!
  const mergedSettings = mergeSettingsPreserveKeys(state.settings, cloudSettings);
  const localHadNewerKeys = ["tmdbKey", "mdblistKey", "omdbKey", "geminiKey"].some(
    k => (mergedSettings[k] || "") !== (cloudSettings[k] || "")
  );

  state.settings = mergedSettings;
  if (["tmdbKey", "mdblistKey", "omdbKey", "geminiKey", "region", "lang"].some((key, i) => state.settings[key] !== prevSearchSettings[i])) {
    resetAdvancedSearch({ clear: true, clearCache: true });
    updateSearchRatingThresholds();
  }
  state.profileLoadedFromCloud = true;
  saveSettingsToLocal(false);
  if(prevLanguageFilter!==currentSearchLanguages().join(","))searchLanguageFiltersChanged();
  renderSearchLanguagePicker();

  const cloudFeed = cloudData.feedMemory || {};
  state.discoverPage = Math.max(state.discoverPage || 1, Number(cloudFeed.discoverPage) || 1);
  (cloudFeed.seenKeys || []).forEach(k => state.seenKeys.add(k));
  (cloudFeed.usedSeedKeys || []).forEach(k => state.usedSeedKeys.add(k));
  saveFeedMemoryToLocal();

  let localNotif = {};
  try { localNotif = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFIED_EPS) || "{}"); } catch { localNotif = {}; }
  const mergedNotif = { ...(cloudData.notifiedEps || {}), ...localNotif };
  safeStorageSet(STORAGE_KEYS.NOTIFIED_EPS, JSON.stringify(mergedNotif));

  let localDismissed = {};
  try { localDismissed = JSON.parse(localStorage.getItem(STORAGE_KEYS.DISMISSED_NOTIFS) || "{}"); } catch { localDismissed = {}; }
  const mergedDismissed = { ...(cloudData.dismissedNotifs || {}), ...localDismissed };
  safeStorageSet(STORAGE_KEYS.DISMISSED_NOTIFS, JSON.stringify(mergedDismissed));
  mergeCloudTrackAlerts(cloudData.trackAlerts);
  if (cloudData.swipeOnboardingSeen) {
    safeStorageSet(STORAGE_KEYS.SWIPE_ONBOARD_SEEN, "1");
  }
  updateNotifBellBadge();
  // כותב חזרה לענן רק אם באמת יש מידע חדש/חסר בענן
  if (!cloudExists || localHadNewerKeys || (state.settings.updatedAt > (cloudSettings.updatedAt || "")) || cleanSearchLanguagePref(state.settings.searchLanguagePref).updatedAt > cleanSearchLanguagePref(cloudSettings.searchLanguagePref).updatedAt) {
    saveUserProfileToCloud(false);
  }

  populateSettingsInputs();
  updateAdShieldUI();
  syncAdBlockStateToSW();
  if (state.settings.lang !== prevLang) applyLanguage();
  document.getElementById("apiNoticeBanner").classList.toggle("hidden", Boolean(state.settings.tmdbKey.trim()));

  if (state.settings.tmdbKey.trim() && state.settings.tmdbKey.trim() !== prevTmdb.trim()) {
    state.deck = [];
    state.demoExhausted = false;
    renderDeck();
    refillDeckIfNeeded();
  }
}

function firestoreValueToJs(v) {
  if (!v || typeof v !== "object") return null;
  if ("nullValue" in v) return null;
  if ("booleanValue" in v) return Boolean(v.booleanValue);
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("stringValue" in v) return v.stringValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue?.values || []).map(firestoreValueToJs);
  if ("mapValue" in v) {
    const obj = {};
    const fields = v.mapValue?.fields || {};
    Object.entries(fields).forEach(([k, val]) => { obj[k] = firestoreValueToJs(val); });
    return obj;
  }
  return null;
}

// ⚡ משיכת בזק ישירה ב-HTTP/2 REST (עוקפת את השהיית ה-SDK במובייל וב-VPN — ~250ms!)
async function pullMediaViaRestApi(uid, onPage = null) {
  if (!state.user || !navigator.onLine) return { docs: null, complete: false };
  const cfg = getActiveFirebaseConfig();
  if (!cfg?.projectId) return { docs: null, complete: false };

  let token = await state.user.getIdToken();
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}/media`;
  const allDocs = [];
  let pageToken = "";
  let complete = false;

  for (let pageIdx = 0; pageIdx < 30; pageIdx++) {
    const url = `${baseUrl}?pageSize=200${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    let res;
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: controller.signal
        });
      } catch {
        res = null;
      } finally {
        clearTimeout(timer);
      }
      if (res?.status === 401 && attempt === 0) {
        token = await state.user.getIdToken(true);
        continue;
      }
      if (res || attempt === 1) break;
    }
    if (!res) break;

    if (res.status === 403) {
      const err = new Error("permission-denied");
      err.code = "permission-denied";
      throw err;
    }
    if (!res.ok) break;

    const json = await res.json();
    const pageDocs = [];
    (json.documents || []).forEach(docObj => {
      const key = (docObj.name || "").split("/").pop();
      const data = firestoreValueToJs({ mapValue: { fields: docObj.fields || {} } }) || {};
      if (key) {
        if (!data.key) data.key = key;
        const entry = { key, data, removed: false };
        allDocs.push(entry);
        pageDocs.push(entry);
      }
    });

    if (pageDocs.length > 0 && typeof onPage === "function") {
      onPage(pageDocs);
    }

    if (!json.nextPageToken) {
      complete = true;
      break;
    }
    pageToken = json.nextPageToken;
  }
  return { docs: allDocs.length > 0 || complete ? allDocs : null, complete };
}

async function pullAllMediaFromServer(uid, forceRender = true) {
  if (!uid || !state.db || state.isCloudSyncingMedia) return 0;
  state.isCloudSyncingMedia = true;
  if (Object.keys(state.library).length === 0) renderLibrary();

  try {
    // 1) ניסיון ראשון מהיר במיוחד דרך REST API ישיר עם הזרמת עמודים למסך בזמן אמת
    const restResult = await pullMediaViaRestApi(uid, (pageDocs) => {
      if (state.auth?.currentUser?.uid !== uid || state.user?.uid !== uid || !state.isApproved) return;
      applyCloudMediaSnapshot(pageDocs, false, true);
    }).catch(err => {
      if (err?.code === "permission-denied") throw err;
      return { docs: null, complete: false };
    });

    if(state.auth?.currentUser?.uid!==uid||state.user?.uid!==uid||!state.isApproved)return 0;
    if (restResult.complete && Array.isArray(restResult.docs)) {
      state.isCloudSyncingMedia = false;
      applyCloudMediaSnapshot(restResult.docs, true, true);
      return restResult.docs.length;
    }

    // 2) גיבוי אוטומטי דרך Firestore SDK (כולל תמיכה במצב אופליין) — לא מסמן cloudInitialLoaded מקאש ריק!
    const colRef = collection(state.db, "users", uid, "media");
    let snap;
    try {
      snap = navigator.onLine ? await getDocsFromServer(colRef) : await getDocs(colRef);
    } catch {
      snap = await getDocs(colRef);
    }
    if(state.auth?.currentUser?.uid!==uid||state.user?.uid!==uid||!state.isApproved)return 0;
    const isFromCache = Boolean(snap.metadata?.fromCache);
    const fullDocs = snap.docs.map(d => ({ key: d.id, data: d.data(), removed: false }));
    state.isCloudSyncingMedia = false;
    if (fullDocs.length > 0 || !isFromCache) {
      applyCloudMediaSnapshot(fullDocs, !isFromCache, true);
    }
    return fullDocs.length;
  } catch (err) {
    console.error("Direct server pull failed:", err);
    state.isCloudSyncingMedia = false;
    updateSyncBadge("error");
    if (err?.code === "permission-denied") {
      showToast("🚫 חסומה גישה ל-Firestore: פרסם את firestore.rules המעודכן וודא שהמייל שלך מאושר", "error");
    }
    if (forceRender) { renderLibrary(); renderStats(); }
    return null;
  } finally {
    state.isCloudSyncingMedia = false;
  }
}

function applyCloudMediaSnapshot(docsArray, isFullInitial = false, forceRender = false) {
  let changed = false;
  const cloudKeys = new Set();

  docsArray.forEach(({ key, data, removed }) => {
    if (removed) {
      const pendingUpsertTs = state.syncQueue.upserts[key];
      if (!pendingUpsertTs && state.library[key]) {
        delete state.library[key];
        changed = true;
      }
      return;
    }

    cloudKeys.add(key);
    const cloudTs = data.updatedAt || "";
    const pendingDeleteTs = state.syncQueue.deletes[key];
    if (pendingDeleteTs && pendingDeleteTs >= cloudTs) return;

    const localItem = state.library[key];
    const pendingUpsertTs = state.syncQueue.upserts[key];
    if (localItem && pendingUpsertTs && (localItem.updatedAt || "") > cloudTs) {
      return;
    }

    if (
      !localItem ||
      (localItem.updatedAt || "") !== cloudTs ||
      localItem.category !== data.category ||
      Boolean(localItem.tracked) !== Boolean(data.tracked)
    ) {
      state.library[key] = data;
      state.seenKeys.add(key);
      changed = true;
    }
  });

  if (isFullInitial && !state.cloudInitialLoaded) {
    state.cloudInitialLoaded = true;
    let queuedLocalOnly = 0;
    Object.entries(state.library).forEach(([k, item]) => {
      if (!cloudKeys.has(k) && !state.syncQueue.deletes[k]) {
        state.syncQueue.upserts[k] = item.updatedAt || new Date().toISOString();
        queuedLocalOnly++;
      }
    });
    if (queuedLocalOnly > 0) {
      saveSyncQueue();
      if (state.user && state.isApproved) flushPendingSync(state.user.uid);
    }
  }

  if (changed || isFullInitial || forceRender) {
    saveLocalLibrary();
    saveFeedMemoryToLocal();
    // רינדור ישיר ומיידי כדי שגם במובייל הרשימות והסטטיסטיקות יתעדכנו בשבריר שנייה
    renderLibrary();
    renderStats();
    if (changed) checkNewEpisodeNotifications(false);
  }
  updateSyncBadge();
}

function startRealtimeSync(uid) {
  if (state.unsubSnapshot) state.unsubSnapshot();
  if (state.unsubUserDoc) state.unsubUserDoc();
  const userRef = doc(state.db, "users", uid);
  state.unsubUserDoc = onSnapshot(userRef, (snap) => {
    if (!snap.exists() || snap.metadata.hasPendingWrites) return;
    const cloudData = snap.data() || {};

    const cloudSettings = cloudData.settings || {};
    const cloudLanguagePref=cleanSearchLanguagePref(cloudSettings.searchLanguagePref);
    if ((cloudSettings.updatedAt && cloudSettings.updatedAt > (state.settings.updatedAt || "")) || cloudLanguagePref.updatedAt>cleanSearchLanguagePref(state.settings.searchLanguagePref).updatedAt) {
      const prevLanguageFilter=currentSearchLanguages().join(",");
      const prevTmdb = state.settings.tmdbKey || "";
      const prevLang = state.settings.lang || "he";
      state.settings = mergeSettingsPreserveKeys(state.settings, cloudSettings);
      if(prevLanguageFilter!==currentSearchLanguages().join(","))searchLanguageFiltersChanged();
      renderSearchLanguagePicker();
      saveSettingsToLocal(false);
      populateSettingsInputs();
      updateAdShieldUI();
      syncAdBlockStateToSW();
      if (state.settings.lang !== prevLang) applyLanguage();
      document.getElementById("apiNoticeBanner").classList.toggle("hidden", Boolean(state.settings.tmdbKey.trim()));
      if (state.settings.tmdbKey.trim() !== prevTmdb.trim()) {
        state.deck = [];
        state.demoExhausted = false;
        renderDeck();
        refillDeckIfNeeded();
      }
    }

    if (cloudData.feedMemory) {
      state.discoverPage = Math.max(state.discoverPage || 1, Number(cloudData.feedMemory.discoverPage) || 1);
      (cloudData.feedMemory.seenKeys || []).forEach(k => state.seenKeys.add(k));
      (cloudData.feedMemory.usedSeedKeys || []).forEach(k => state.usedSeedKeys.add(k));
      saveFeedMemoryToLocal();
    }

    if (cloudData.notifiedEps) {
      let localNotif = {};
      try { localNotif = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFIED_EPS) || "{}"); } catch { localNotif = {}; }
      safeStorageSet(STORAGE_KEYS.NOTIFIED_EPS, JSON.stringify({ ...cloudData.notifiedEps, ...localNotif }));
    }
    if (cloudData.dismissedNotifs) {
      let localDismissed = {};
      try { localDismissed = JSON.parse(localStorage.getItem(STORAGE_KEYS.DISMISSED_NOTIFS) || "{}"); } catch { localDismissed = {}; }
      safeStorageSet(STORAGE_KEYS.DISMISSED_NOTIFS, JSON.stringify({ ...cloudData.dismissedNotifs, ...localDismissed }));
      updateNotifBellBadge();
    }
    if (Array.isArray(cloudData.trackAlerts)) {
      mergeCloudTrackAlerts(cloudData.trackAlerts);
      updateNotifBellBadge();
    }
  }, (err) => {
    console.error("User profile snapshot error:", err);
  });

  // סנכרון חי מהיר לספריית הסרטים והסדרות (כולל מעבר cache -> server במובייל)
  const colRef = collection(state.db, "users", uid, "media");
  state.unsubSnapshot = onSnapshot(colRef, { includeMetadataChanges: true }, (snapshot) => {
    if (!snapshot.metadata.fromCache && !state.cloudInitialLoaded) {
      const fullDocs = snapshot.docs.map(d => ({ key: d.id, data: d.data(), removed: false }));
      applyCloudMediaSnapshot(fullDocs, true, true);
      return;
    }
    const changes = snapshot.docChanges().map(ch => ({
      key: ch.doc.id,
      data: ch.doc.data(),
      removed: ch.type === "removed"
    }));
    if (changes.length > 0) {
      applyCloudMediaSnapshot(changes, false, true);
    } else if (snapshot.docs.length > 0 && Object.keys(state.library).length === 0) {
      const fullDocs = snapshot.docs.map(d => ({ key: d.id, data: d.data(), removed: false }));
      applyCloudMediaSnapshot(fullDocs, false, true);
    } else {
      updateSyncBadge();
    }
  }, (err) => {
    console.error("Snapshot error:", err);
    updateSyncBadge("error");
  });
}

async function saveItemToCloud(entry) {
  const key = entry.key;
  const existing = state.library[key];
  const shouldAutoTrack = entry.category === "watched" && !entry.trackMutedByUser;
  const effectiveTracked = shouldAutoTrack ? true : Boolean(entry.tracked);
  const effectiveTrackMeta = effectiveTracked
    ? (entry.trackMeta || existing?.trackMeta || buildTrackMeta(entry))
    : (entry.trackMeta || existing?.trackMeta || null);
  const cleanEntry = sanitizeForFirestore({
    ...entry,
    tracked: effectiveTracked,
    trackMutedByUser: Boolean(entry.trackMutedByUser),
    trackMeta: effectiveTrackMeta,
    key,
    createdAt: existing?.createdAt || entry.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  state.library[key] = cleanEntry;
  state.seenKeys.add(key);
  delete state.syncQueue.deletes[key];
  state.syncQueue.upserts[key] = cleanEntry.updatedAt;
  saveLocalLibrary();
  saveSyncQueue();
  saveFeedMemory();
  scheduleUiRefresh();
  updateSyncBadge();

  if (state.user && state.isApproved && state.db && navigator.onLine) {
    try {
      const ref = doc(state.db, "users", state.user.uid, "media", key);
      await setDoc(ref, cleanEntry, { merge: true });
      if (state.syncQueue.upserts[key] === cleanEntry.updatedAt) {
        delete state.syncQueue.upserts[key];
        saveSyncQueue();
      }
      updateSyncBadge();
    } catch (err) {
      console.error("Cloud write queued for retry:", err);
      updateSyncBadge("error");
    }
  }
}

async function deleteItemFromCloud(key) {
  delete state.library[key];
  delete state.syncQueue.upserts[key];
  state.syncQueue.deletes[key] = new Date().toISOString();
  saveLocalLibrary();
  saveSyncQueue();
  scheduleUiRefresh();
  updateSyncBadge();

  if (state.user && state.isApproved && state.db && navigator.onLine) {
    try {
      await deleteDoc(doc(state.db, "users", state.user.uid, "media", key));
      delete state.syncQueue.deletes[key];
      saveSyncQueue();
      updateSyncBadge();
    } catch (err) {
      console.error("Cloud delete queued for retry:", err);
      updateSyncBadge("error");
    }
  }
}

async function flushPendingSync(uid, showSuccessToast = false) {
  if (!uid || state.auth?.currentUser?.uid!==uid || !state.db || !navigator.onLine || state.isFlushingSync) return 0;
  const queue=state.syncQueue;
  const isCurrent=()=>state.auth?.currentUser?.uid===uid && queue===state.syncQueue && state.isApproved;
  const upsertKeys = Object.keys(state.syncQueue.upserts || {});
  const deleteKeys = Object.keys(state.syncQueue.deletes || {});
  const total = upsertKeys.length + deleteKeys.length;
  if (total === 0) return 0;

  state.isFlushingSync = true;
  updateSyncBadge("synced");
  let syncedCount = 0;

  try {
    const chunkSize = 8;
    for (let i = 0; i < deleteKeys.length; i += chunkSize) {
      await Promise.all(deleteKeys.slice(i, i + chunkSize).map(async (k) => {
        if(!isCurrent())return;
        try {
          await deleteDoc(doc(state.db, "users", uid, "media", k));
          delete queue.deletes[k];
          syncedCount++;
        } catch (e) { console.warn("Retry delete skipped:", k, e); }
      }));
    }

    for (let i = 0; i < upsertKeys.length; i += chunkSize) {
      await Promise.all(upsertKeys.slice(i, i + chunkSize).map(async (k) => {
        if(!isCurrent())return;
        const entry = state.library[k];
        if (!entry) { delete queue.upserts[k]; return; }
        try {
          const clean = sanitizeForFirestore({
            ...entry,
            createdAt: entry.createdAt || new Date().toISOString(),
            updatedAt: entry.updatedAt || new Date().toISOString()
          });
          await setDoc(doc(state.db, "users", uid, "media", k), clean, { merge: true });
          delete queue.upserts[k];
          syncedCount++;
        } catch (e) { console.warn("Retry upsert skipped:", k, e); }
      }));
    }

    if(!isCurrent())return syncedCount;
    saveSyncQueue();
    await saveUserProfileToCloud(false);
    if (syncedCount > 0 && showSuccessToast) {
      showToast(`☁️ סונכרנו ${syncedCount} שינויים מקומיים לענן בהצלחה!`, "success");
    }
  } finally {
    state.isFlushingSync = false;
    updateSyncBadge();
  }
  return syncedCount;
}

async function pushLocalItemsToCloud(uid) {
  Object.entries(state.library).forEach(([k, item]) => {
    if (!state.syncQueue.deletes[k]) {
      state.syncQueue.upserts[k] = item.updatedAt || new Date().toISOString();
    }
  });
  saveSyncQueue();
  return flushPendingSync(uid, false);
}
// =========================================================================
// 🛡️ ניהול משתמשים והרשאות (אדמין בלבד) + פתיחה אוטומטית בזמן אמת באישור
// =========================================================================
function isCurrentUserAdmin() {
  return Boolean(state.user && privilegedUid===state.user.uid && state.user.emailVerified);
}

function watchOwnAccessStatus(user) {
  if (state.unsubSelfAccess) state.unsubSelfAccess();
  const email = (user.email || "").toLowerCase();
  if (!email || isCurrentUserAdmin()) return;

  state.unsubSelfAccess = onSnapshot(doc(state.db, "allowedUsers", email), (snap) => {
    const newStatus = snap.exists() ? snap.data().status : null;
    if (newStatus === "approved" && !state.isApproved) {
      showToast("🎉 החשבון שלך אושר על ידי המנהל! מתחבר לענן...", "success");
      handleSignedInUser(user);
    } else if (newStatus !== "approved" && state.isApproved) {
      resetAdvancedSearch({ clear: true, clearCache: true });
      state.isApproved = false;
      resetPersonalStudio();
      if (state.unsubSnapshot) { state.unsubSnapshot(); state.unsubSnapshot = null; }
      if (state.unsubUserDoc) { state.unsubUserDoc(); state.unsubUserDoc = null; }
      showToast("הרשאת הגישה לחשבון בוטלה על ידי המנהל", "error");
      handleSignedInUser(user);
    }
  }, () => {});
}

let lastNotifiedPendingCount = 0;
function startAdminUsersListener() {
  if (!isCurrentUserAdmin() || !state.db) return;
  document.getElementById("adminUsersPanel")?.classList.remove("hidden");
  if (state.unsubAdminUsers) state.unsubAdminUsers();

  state.unsubAdminUsers = onSnapshot(collection(state.db, "allowedUsers"), (snap) => {
    state.adminUsers = snap.docs.map(d => ({ emailId: d.id, ...d.data() }))
      .sort((a, b) => (b.updatedAt || b.requestedAt || "").localeCompare(a.updatedAt || a.requestedAt || ""));
    renderAdminUsersPanel();

    const pendingCnt = state.adminUsers.filter(u => u.status === "pending").length;
    if (pendingCnt > lastNotifiedPendingCount) {
      showToast(`🛡️ יש ${pendingCnt} בקשות הצטרפות ממתינות לאישורך במסך "חשבון"`, "info");
    }
    lastNotifiedPendingCount = pendingCnt;
  }, (err) => {
    console.error("Admin users listener error:", err);
  });
}

function renderAdminUsersPanel() {
  const panel = document.getElementById("adminUsersPanel");
  if (!panel || !isCurrentUserAdmin()) return;
  panel.classList.remove("hidden");

  const counts = { pending: 0, approved: 0, rejected: 0, all: state.adminUsers.length };
  state.adminUsers.forEach(u => { if (counts[u.status] !== undefined) counts[u.status]++; });

  Object.entries(counts).forEach(([k, v]) => {
    const el = document.getElementById(`adm-cnt-${k}`);
    if (el) el.textContent = v;
  });

  const summary = document.getElementById("adminUsersSummary");
  if (summary) {
    const defSummary = counts.pending > 0
      ? `🟡 ${counts.pending} ממתינים • 🟢 ${counts.approved} מאושרים`
      : `🟢 ${counts.approved} מאושרים • אין ממתינים`;
    summary.dataset.cmsText = "id:adminUsersSummary";
    summary.dataset.cmsDefaultText = defSummary;
    const customSum = state.cms?.textOverrides?.["id:adminUsersSummary"];
    summary.textContent = customSum
      ? customSum
          .replace(/\{pending\}/g, counts.pending)
          .replace(/\{approved\}/g, counts.approved)
          .replace(/\{rejected\}/g, counts.rejected)
          .replace(/\{all\}/g, counts.all)
      : defSummary;
  }

  const listEl = document.getElementById("adminUsersList");
  const filtered = state.adminUsers.filter(u => state.adminFilter === "all" || u.status === state.adminFilter);

  if (filtered.length === 0) {
    const emptyTxt = state.cms?.textOverrides?.["id:adminUsersEmpty"] || "אין משתמשים בקטגוריה זו.";
    listEl.innerHTML = `<div class="muted-text" data-cms-text="id:adminUsersEmpty" data-cms-default-text="אין משתמשים בקטגוריה זו." style="padding:14px;text-align:center;">${escapeHtml(emptyTxt)}</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(u => {
    const email = (u.email || u.emailId || "").toLowerCase();
    const isAdminRow = u.uid===state.user?.uid;
    const statusBadge = u.status === "approved"
      ? `<span class="badge badge-ongoing">🟢 מאושר</span>`
      : u.status === "rejected"
        ? `<span class="badge" style="border-color:#f43f5e;color:#fda4af;">🔴 חסום</span>`
        : `<span class="badge badge-next-ep">🟡 ממתין לאישור</span>`;
    const dateStr = (u.requestedAt || u.updatedAt || "").slice(0, 10);

    return `
      <div class="admin-user-row">
        <div class="admin-user-info">
          <img src="${escapeHtml(u.photoURL || "./icon.svg")}" alt="User" />
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong>${escapeHtml(u.displayName || email)}</strong>
              ${isAdminRow ? `<span class="badge badge-movie">👑 אדמין</span>` : ""}
              ${statusBadge}
            </div>
            <div class="admin-user-email">${escapeHtml(email)} ${dateStr ? `• ${dateStr}` : ""}</div>
          </div>
        </div>
        <div class="admin-user-actions">
          ${u.status !== "approved" ? `<button type="button" class="btn btn-sm btn-primary" data-adm-approve="${escapeHtml(email)}">✅ אשר</button>` : ""}
          ${!isAdminRow && u.status !== "rejected" ? `<button type="button" class="btn btn-sm btn-danger" data-adm-reject="${escapeHtml(email)}">🚫 חסום</button>` : ""}
          ${!isAdminRow ? `<button type="button" class="btn btn-sm btn-glass" data-adm-delete="${escapeHtml(email)}" title="מחק רשומה">🗑️</button>` : ""}
        </div>
      </div>
    `;
  }).join("");

  listEl.querySelectorAll("[data-adm-approve]").forEach(btn => {
    btn.addEventListener("click", () => setUserAccessStatus(btn.getAttribute("data-adm-approve"), "approved"));
  });
  listEl.querySelectorAll("[data-adm-reject]").forEach(btn => {
    btn.addEventListener("click", () => setUserAccessStatus(btn.getAttribute("data-adm-reject"), "rejected"));
  });
  listEl.querySelectorAll("[data-adm-delete]").forEach(btn => {
    btn.addEventListener("click", () => deleteUserAccess(btn.getAttribute("data-adm-delete")));
  });
}

async function setUserAccessStatus(emailRaw, newStatus) {
  if (!isCurrentUserAdmin() || !state.db) return;
  const email = (emailRaw || "").trim().toLowerCase();
  if (!/^[^@/\s]+@[^@/\s]+\.[^@/\s]+$/.test(email)||email.length>254) return showToast("הזן כתובת מייל תקינה", "error");
  if(newStatus!=="approved"&&email===(state.user?.email||"").toLowerCase())return;
  try {
    await setDoc(doc(state.db, "allowedUsers", email), {
      email,
      status: newStatus,
      reviewedBy: (state.user.email || "").toLowerCase(),
      updatedAt: new Date().toISOString()
    }, { merge: true });
    showToast(newStatus === "approved" ? `✅ המשתמש ${email} אושר!` : `🚫 המשתמש ${email} נחסם`, "success");
  } catch (err) {
    console.error(err);
    showToast(`שגיאה בעדכון הרשאה: ${err.code || err.message}`, "error");
  }
}

async function deleteUserAccess(emailRaw) {
  if (!isCurrentUserAdmin() || !state.db) return;
  const email = (emailRaw || "").trim().toLowerCase();
  if (!email || email===(state.user?.email||"").toLowerCase()) return;
  try {
    await deleteDoc(doc(state.db, "allowedUsers", email));
    showToast(`נמחק מרשימת המשתמשים: ${email}`, "info");
  } catch (err) {
    showToast(`שגיאה במחיקה: ${err.code || err.message}`, "error");
  }
}

async function signInWithGoogle() {
  if (!getActiveFirebaseConfig()) {
    showToast("סנכרון ענן עדיין לא הוגדר על ידי בעל האתר.", "info");
    return;
  }

  const ok = initFirebaseIfConfigured();
  if (!ok || !state.auth) return;

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    await signInWithPopup(state.auth, provider);
    localStorage.removeItem(STORAGE_KEYS.LOCAL_BYPASS);
    showToast("התחברת בהצלחה לחשבון גוגל!", "success");
  } catch (err) {
    console.error("Google Sign-In error:", err);
    if (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment") {
      showToast("אפשר חלונות קופצים לאתר או פתח אותו ישירות ב־Chrome/Safari ונסה שוב.", "info");
      return;
    }
    if (err.code === "auth/unauthorized-domain") {
      showToast(`הדומיין ${location.hostname} לא מאושר! הוסף אותו ב-Firebase -> Authentication -> Settings -> Authorized domains`, "error");
    } else if (err.code === "auth/operation-not-allowed") {
      showToast("התחברות Google לא מופעלת ב-Firebase! הפעל אותה ב-Authentication -> Sign-in method", "error");
    } else if (err.code === "auth/invalid-api-key") {
      showToast("הגדרות Firebase של האתר אינן תקינות. פנה לבעל האתר", "error");
    } else if (err.code !== "auth/popup-closed-by-user") {
      showToast(`שגיאה בהתחברות: ${err.code || err.message}`, "error");
    }
  }
}

async function signOutAndClean() {
  if (!state.auth) return;
  resetAdvancedSearch({ clear: true, clearCache: true });
  const approvedAccount = state.isApproved;
  const configBeforeSignOut=state.settings.firebaseConfig;
  resetPersonalStudio();
  try {
    if (approvedAccount && state.user) {
      await flushPendingSync(state.user.uid, false);
      const profileSaved=await saveUserProfileToCloud(false);
      if(getPendingSyncCount()||!profileSaved){
        const proceed=confirm("סנכרון הענן לא הושלם. ההתנתקות תנקה את העותק המקומי של החשבון. אפשר לבטל, להוריד גיבוי JSON מהחשבון ואז להתנתק. להתנתק בכל זאת?");
        if(!proceed){updateCmsAdminVisibility();return;}
      }
    }
   if (state.unsubSnapshot) { state.unsubSnapshot(); state.unsubSnapshot = null; }
    if (state.unsubUserDoc) { state.unsubUserDoc(); state.unsubUserDoc = null; }
    if (state.unsubAdminUsers) { state.unsubAdminUsers(); state.unsubAdminUsers = null; }
    if (state.unsubSelfAccess) { state.unsubSelfAccess(); state.unsubSelfAccess = null; }
    if (state.unsubPublicMedia) { state.unsubPublicMedia(); state.unsubPublicMedia = null; }
    stopSharedSite?.();stopSharedSite=null;
    await signOut(state.auth);
    if (approvedAccount) {
      cancelLocalLibrarySave();
      localStorage.removeItem(STORAGE_KEYS.CACHE_ACTOR);
      localStorage.removeItem(STORAGE_KEYS.LIBRARY);
      localStorage.removeItem(STORAGE_KEYS.FEED_MEMORY);
      localStorage.removeItem(STORAGE_KEYS.NOTIFIED_EPS);
      localStorage.removeItem(STORAGE_KEYS.DISMISSED_NOTIFS);
      localStorage.removeItem(STORAGE_KEYS.TRACK_ALERTS);
      localStorage.removeItem(STORAGE_KEYS.AUTH_KNOWN);
      localStorage.removeItem(STORAGE_KEYS.SWIPE_ONBOARD_SEEN);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      if(configBeforeSignOut)safeStorageSet(STORAGE_KEYS.SETTINGS,JSON.stringify({firebaseConfig:configBeforeSignOut}));
      localStorage.removeItem(STORAGE_KEYS.KEYS_VAULT);
      localStorage.removeItem(STORAGE_KEYS.SYNC_QUEUE);
      localStorage.removeItem(STORAGE_KEYS.SESSION_STATE);
    }
    if (state.db) {
      await terminate(state.db);
      await clearIndexedDbPersistence(state.db);
    }
    state.user = null;
    state.isApproved = false;
    state.fbApp = null;
    state.db = null;
    state.auth = null;
    showToast("התנתקת והמטמון המקומי נוקה בהצלחה", "info");
    setTimeout(() => location.reload(), 600);
  } catch (err) {
    console.error(err);
    location.reload();
  }
}

// =========================================================================
// 🎞️ TMDB & OMDb APIs (אינסופי, טריילר רשמי, עונות/פרקים, דירוגים, סטרימינג)
// =========================================================================
function tmdbLang() {
  return state.settings.lang === "he" ? "he-IL" : "en-US";
}

async function tmdbFetch(path, params = {}, timeoutMs = 0, opts = {}) {
  const key = state.settings.tmdbKey.trim();
  if (!key) return null;
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set("api_key", key);
  if (!params.language) url.searchParams.set("language", tmdbLang());
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  });
  const urlStr = url.toString();
  if (!opts.fresh) {
    const cached = cacheGet(apiMemCache, urlStr);
    if (cached) return cached;
  }

  if (timeoutMs) return fetchJsonWithTimeout(urlStr, {}, timeoutMs);
  const res = await fetch(urlStr);
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  const data = await res.json();
  cacheSet(apiMemCache, urlStr, data, 300);
  return data;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 2200) {
  const isGet = (!options.method || options.method.toUpperCase() === "GET") && options.cache !== "no-store";
  if (isGet) {
    const cached = cacheGet(apiMemCache, url, 20 * 60 * 1000);
    if (cached) return cached;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    if (isGet && data) cacheSet(apiMemCache, url, data, 300);
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOmdbRatings(imdbId) {
  const key = (state.settings.omdbKey || "").trim();
  if (!key || !imdbId) return null;
  const data = await fetchJsonWithTimeout(`https://www.omdbapi.com/?i=${encodeURIComponent(imdbId)}&apikey=${encodeURIComponent(key)}`);
  if (!data || data.Response !== "True") return null;
  const rtObj = (data.Ratings || []).find(r => r.Source === "Rotten Tomatoes");
  return {
    imdb: data.imdbRating && data.imdbRating !== "N/A" ? data.imdbRating : "",
    rt: rtObj ? rtObj.Value : "",
    mc: data.Metascore && data.Metascore !== "N/A" ? data.Metascore : ""
  };
}

async function fetchMdbListRatings(type, tmdbId, imdbId) {
  const key = (state.settings.mdblistKey || "").trim();
  if (!key) return null;
  const media = type === "tv" ? "show" : "movie";
  let data = await fetchJsonWithTimeout(`https://api.mdblist.com/tmdb/${media}/${tmdbId}?apikey=${encodeURIComponent(key)}`);
  if (!data || !Array.isArray(data.ratings)) {
    const q = imdbId ? `i=${encodeURIComponent(imdbId)}` : `tm=${tmdbId}&m=${media}`;
    data = await fetchJsonWithTimeout(`https://mdblist.com/api/?apikey=${encodeURIComponent(key)}&${q}`);
  }
  if (!data || !Array.isArray(data.ratings)) return null;

  const normalizeMdbUrl = (base, rawUrl) => {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const u = rawUrl.trim();
    if (!u || u === "/" || u === "null") return "";
    if (/^https?:\/\//i.test(u)) return u;
    return `${base}${u.startsWith("/") ? u : "/" + u}`;
  };

  const out = {};
  if (data.ids?.imdb) out.imdbId = String(data.ids.imdb);
  if (data.ids?.trakt) out.traktId = String(data.ids.trakt);
  if (data.ids?.mal) out.malId = String(data.ids.mal);

  data.ratings.forEach(r => {
    const src = String(r?.source || "").toLowerCase();
    const val = searchMdbRating(r, SEARCH_MDB_SOURCES[src]);
    if (val === null) return;
    if (src === "imdb") {
      out.imdb = String(val);
      if (r.url) out.imdbUrl = normalizeMdbUrl("https://www.imdb.com", r.url);
    } else if (src === "tomatoes") {
      out.rt = String(val).endsWith("%") ? String(val) : `${val}%`;
      if (r.url) out.rtUrl = normalizeMdbUrl("https://www.rottentomatoes.com", r.url);
    } else if (["tomatoesaudience", "popcorn", "audience"].includes(src)) {
      out.rta = String(val).endsWith("%") ? String(val) : `${val}%`;
      if (r.url && !out.rtUrl) out.rtUrl = normalizeMdbUrl("https://www.rottentomatoes.com", r.url);
    } else if (src === "metacritic") {
      out.mc = String(val);
      if (r.url) out.mcUrl = normalizeMdbUrl("https://www.metacritic.com", r.url);
    } else if (src === "letterboxd") {
      out.lb = String(val);
      if (r.url) out.lbUrl = normalizeMdbUrl("https://letterboxd.com", r.url);
    } else if (src === "myanimelist" || src === "mal") {
      out.mal = String(val);
    } else if (src === "trakt") {
      out.trakt = String(val).endsWith("%") ? String(val) : `${val}%`;
      if (r.url) out.traktUrl = normalizeMdbUrl("https://trakt.tv", r.url);
    }
  });
  return out;
}

async function fetchTvMazeNextEpisode(imdbId, title) {
  let show = null;
  if (imdbId) {
    show = await fetchJsonWithTimeout(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`);
  }
  if (!show && title) {
    show = await fetchJsonWithTimeout(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}`);
  }
  const nextHref = show?._links?.nextepisode?.href;
  if (!nextHref) return null;
  const ep = await fetchJsonWithTimeout(nextHref.replace(/^http:\/\//i, "https://"));
  if (!ep || !ep.airdate) return null;
  return {
    air_date: ep.airtime ? `${ep.airdate} ${ep.airtime}` : ep.airdate,
    season_number: ep.season || 1,
    episode_number: ep.number || 1,
    name: ep.name || ""
  };
}

async function fetchJikanMalRating(queryTitle) {
  if (!queryTitle) return { score: "", url: "" };
  const data = await fetchJsonWithTimeout(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(queryTitle)}&limit=1`);
  const top = data?.data?.[0];
  return {
    score: top?.score ? Number(top.score).toFixed(1) : "",
    url: top?.url || ""
  };
}

// 🌐 מנוע תרגום אוטומטי חכם לתקצירים (Gemini AI + Google Translate גיבוי אוטומטי + מטמון מקומי)
let transLocalCache = (() => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANS_CACHE) || "{}"); }
  catch { return {}; }
})();

function saveTransCache() {
  const keys = Object.keys(transLocalCache);
  if (keys.length > 320) {
    keys.slice(0, keys.length - 300).forEach(k => delete transLocalCache[k]);
  }
  try { localStorage.setItem(STORAGE_KEYS.TRANS_CACHE, JSON.stringify(transLocalCache)); } catch {}
}

function needsTranslation(text, targetLang) {
  const clean = (text || "").trim();
  if (clean.length < 4) return false;
  if (targetLang === "he") {
    const heMatches = clean.match(/[\u0590-\u05FF]/g) || [];
    const alphaMatches = clean.match(/[A-Za-z\u0590-\u05FF\u0400-\u04FF\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/g) || [];
    return heMatches.length < 3 || (alphaMatches.length > 0 && (heMatches.length / alphaMatches.length) < 0.25);
  }
  if (targetLang === "en") {
    return /[\u0590-\u05FF\u0400-\u04FF\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(clean);
  }
  return false;
}

async function translateTextSmart(text, targetLang, contextTitle = "") {
  const clean = (text || "").trim();
  if (!clean || !needsTranslation(clean, targetLang) || !navigator.onLine) return clean;

  const cacheKey = `${targetLang}:${clean.length}:${clean.slice(0, 90)}`;
  if (transLocalCache[cacheKey]) return transLocalCache[cacheKey];

  let translated = "";

  // 1) תרגום קולנועי מקצועי דרך Gemini (אם הוזן מפתח)
  const gemKey = (state.settings.geminiKey || "").trim();
  if (gemKey) {
    const langFull = targetLang === "he" ? "natural, professional Hebrew" : "natural, professional English";
    const prompt = `Translate this movie/TV synopsis${contextTitle ? ` for "${contextTitle}"` : ""} into ${langFull} like an official streaming service description. Keep it fluent, accurate, and concise. Return ONLY the translated text without quotes or explanations:\n\n${clean}`;
    const gemData = await fetchJsonWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${encodeURIComponent(gemKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      },
      3200
    );
    const out = gemData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (out && !needsTranslation(out, targetLang)) translated = out;
  }

  // 2) גיבוי חינמי מהיר ואוטומטי (Google Translate — עובד מיד ללא מפתח)
  if (!translated) {
    const gtx = await fetchJsonWithTimeout(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(clean.slice(0, 1800))}`,
      {},
      2600
    );
    if (Array.isArray(gtx?.[0])) {
      const joined = gtx[0].map(seg => seg?.[0] || "").join("").trim();
      if (joined) translated = joined;
    }
  }

  // 3) גיבוי משני במקרה של חסימת רשת
  if (!translated && clean.length <= 490) {
    const mm = await fetchJsonWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=autodetect|${encodeURIComponent(targetLang)}`,
      {},
      2400
    );
    const mmText = mm?.responseData?.translatedText?.trim();
    if (mmText && !/MYMEMORY WARNING/i.test(mmText)) translated = mmText;
  }

  if (translated) {
    transLocalCache[cacheKey] = translated;
    saveTransCache();
    return translated;
  }
  return clean;
}

// Display-only catalog labels; these never replace identity or origin data used for search, ratings or providers.
const catalogTitleCache = new Map(), localTitleCache = new Map(), pendingTitleLoads = new Map();
const titleLookupQueue=[];
let activeTitleLookups=0, pauseTitleLookupsUntil=0;
const titleKey = item => `${item?.media_type}:${item?.id}`;
const trimTitle = text => typeof text==='string'?text.replace(/\s+/gu,' ').trim().slice(0,380):'';
const equalTitle = (a,b)=>trimTitle(a).normalize('NFKC').toLowerCase()===trimTitle(b).normalize('NFKC').toLowerCase();
const hebrewTitle = text => /\p{Script=Hebrew}/u.test(trimTitle(text)) && !hasOtherTitleScript(text) ? trimTitle(text) : '';
const hasOtherTitleScript = text => [...trimTitle(text)].some(c=>/\p{L}/u.test(c)&&!/[\p{Script=Hebrew}\p{Script=Latin}]/u.test(c));
const latinTitle = text => /[\p{Script=Latin}0-9]/u.test(trimTitle(text)) && !/\p{Script=Hebrew}/u.test(trimTitle(text)) && !hasOtherTitleScript(text) ? trimTitle(text) : '';
const titleOrigin = item => trimTitle(item.original_title || item.original_name);
// Exact TMDB ID, confirmed against both TMDB and Crunchyroll's published title for the reported example.
const confirmedCatalogEnglish = new Map([['tv:288589','Easygoing Territory Defense by the Optimistic Lord']]);
function rememberCatalogTitles(item, labels){
  const key=titleKey(item), prev=cacheGet(catalogTitleCache,key,24*60*60*1000)||{};
  const value={he:hebrewTitle(labels.he)||prev.he||'',en:latinTitle(labels.en)||prev.en||'',loaded:labels.loaded||prev.loaded||false};
  if(value.he||value.en||value.loaded)cacheSet(catalogTitleCache,key,value,700);
  return value;
}
function tmdbTitleLabels(detail, locale){
  if(!detail)return {};
  const provider=detail.title||detail.name, original=titleOrigin(detail);
  const sameAsForeignOriginal=detail.original_language&&detail.original_language!=='en'&&equalTitle(provider,original);
  const rows=detail.translations?.translations||[];
  function translation(lang, region, validate){
    return rows.filter(r=>r.iso_639_1===lang||lang==='he'&&r.iso_639_1==='iw')
      .sort((a,b)=>Number(b.iso_3166_1===region)-Number(a.iso_3166_1===region))
      .map(r=>validate(r.data?.title||r.data?.name)).find(Boolean)||'';
  }
  return {
    loaded:Boolean(detail.translations?.translations),
    he:translation('he','IL',hebrewTitle)||(locale==='he-IL'?hebrewTitle(provider):'')||(detail.original_language==='he'?hebrewTitle(original):''),
    en:translation('en','US',latinTitle)||(detail.original_language==='en'?(latinTitle(original)||latinTitle(provider)):'')||(locale==='en-US'&&!sameAsForeignOriginal?latinTitle(provider):'')
  };
}
function displayTitleParts(item, lang=state.settings.lang){
  const raw=trimTitle(item.title||item.name), original=titleOrigin(item), origLang=item.original_language;
  const pair=/^(.+?)\s+\(([^()]+)\)$/.exec(raw);
  const seed=STARTER_CATALOG.some(row=>row.id===item.id&&row.media_type===item.media_type&&row.title===raw);
  const metadata=cacheGet(catalogTitleCache,titleKey(item),24*60*60*1000)||{};
  const acceptedStored=(text)=>!String(item.id).startsWith('mal_')&&latinTitle(text)&&(!origLang||origLang==='en'||!equalTitle(text,original))?latinTitle(text):'';
  const he=metadata.he|| (seed&&pair?hebrewTitle(pair[2]):hebrewTitle(raw))||hebrewTitle(original);
  const en=metadata.en||confirmedCatalogEnglish.get(titleKey(item))|| (seed&&pair?latinTitle(pair[1]):'') ||
    (origLang==='en'?(latinTitle(original)||latinTitle(raw)):'') || acceptedStored(item.en_title) ||
    (!origLang&&!String(item.id).startsWith('mal_')?latinTitle(raw):'');
  const localized=cacheGet(localTitleCache,`${titleKey(item)}:${original}`,24*60*60*1000)||{};
  const heLocal=he? '': localized.he, enLocal=en?'':localized.en;
  const fallbackReal = original || raw || trimTitle(item.en_title) || trimTitle(item.original_title) || trimTitle(item.original_name) || '';
  const primary=(lang==='he'?(he||heLocal||en||enLocal||fallbackReal):(en||enLocal||fallbackReal||he||heLocal));
  return {
    primary:primary||fallbackReal||(lang==='he'?'טוען שם...':'Loading title...'),
    translated:Boolean(primary&&(primary===heLocal||primary===enLocal)),
    en:en||enLocal||latinTitle(fallbackReal)||'', enTranslated:!en&&Boolean(enLocal),
    original:original||raw
  };
}
function mediaDisplayTitle(item){return displayTitleParts(item).primary;}
function englishLine(parts, tag='div', extra=''){
  // The English title stands on its own line without a label; the line is hidden until an English title is known.
  return `<${tag} ${extra}${parts.en?'':' hidden'}><bdi${parts.en?' lang="en" dir="ltr"':''}>${escapeHtml(parts.en)}</bdi></${tag}>`;
}
function titlePrimaryHtml(parts){
  return `<bdi>${escapeHtml(parts.primary)}</bdi>${parts.translated?` <span class="title-translation-label">${searchLanguage('תרגום','Translation')}</span>`:''}`;
}
function startTitleLookups(){
  while(activeTitleLookups<4&&titleLookupQueue.length){
    const {job,finish}=titleLookupQueue.shift();activeTitleLookups++;
    Promise.resolve().then(job).catch(()=>{}).finally(()=>{activeTitleLookups--;finish();startTitleLookups();});
  }
}
function ensureCatalogTitle(item){
  const key=titleKey(item), type=item.media_type;
  const providerId=String(item.id||''), apiKey=state.settings.tmdbKey.trim();
  if(!apiKey||!navigator.onLine||!['movie','tv'].includes(type)||!/^\d+$/.test(providerId)||titleLookupQueue.length>=32)return Promise.resolve();
  const parts=displayTitleParts(item);
  if(cacheGet(catalogTitleCache,key,24*60*60*1000)?.loaded||parts.en&&!parts.translated&&(state.settings.lang!=='he'||hebrewTitle(parts.primary))||Date.now()<pauseTitleLookupsUntil)return Promise.resolve();
  const locale=tmdbLang(), jobKey=`${key}:${locale}`;
  if(pendingTitleLoads.has(jobKey))return pendingTitleLoads.get(jobKey);
  const promise=new Promise(finish=>{
    titleLookupQueue.push({finish,job:async()=>{
      if(apiKey!==state.settings.tmdbKey.trim()||Date.now()<pauseTitleLookupsUntil)return;
      const url=new URL(`https://api.themoviedb.org/3/${type}/${providerId}`);
      // New requests use the same configured catalog only, keyed by its numeric provider ID. No private data goes to translation services.
      url.search=new URLSearchParams({api_key:apiKey,language:'en-US',append_to_response:'translations'});
      const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),2800);
      try{
        const response=await fetch(url,{signal:ctl.signal});
        if([401,403,429].includes(response.status))pauseTitleLookupsUntil=Date.now()+45e3;
        if(!response.ok)return;
        const data=await response.json();
        if(String(data.id)!==providerId)return;
        rememberCatalogTitles(item,tmdbTitleLabels(data,'en-US'));
      }catch{}finally{clearTimeout(timer);}
    }});
    startTitleLookups();
  });
  pendingTitleLoads.set(jobKey,promise);
  // Keep completed probes briefly, including negative results, to avoid hammering unknown titles.
  setTimeout(()=>{if(pendingTitleLoads.get(jobKey)===promise)pendingTitleLoads.delete(jobKey);},3*60e3);
  return promise;
}
function updateTitleNodes(host,item){
  const parts=displayTitleParts(item);
  const primary=host.querySelector('[data-title-primary]');
  if(primary)primary.innerHTML=titlePrimaryHtml(parts);
  const secondary=host.querySelector('[data-title-secondary]');
  if(secondary){
    const template=document.createElement('template');
    template.innerHTML=englishLine(parts);
    secondary.replaceChildren(...template.content.firstElementChild.childNodes);
    secondary.hidden=!parts.en;
    if(secondary.tagName==='BUTTON')secondary.disabled=!parts.en;
  }
  const poster=host.querySelector('[data-title-poster]');
  if(poster)poster.alt=parts.primary;
  const translate=host.querySelector('[data-local-title-translate]');
  if(translate)translate.hidden=Boolean(parts.en);
}
function bindLocalTitleTranslation(host,item){
  const button=host.querySelector('[data-local-title-translate]'), status=host.querySelector('[data-local-title-status]');
  if(!button||!status)return;
  button.addEventListener('click',async()=>{
    const source=verifiedLanguageCode(item.original_language), original=titleOrigin(item);
    if(!source||source==='en'||!original||!globalThis.Translator?.create)return;
    button.disabled=true;status.textContent=searchLanguage('מכין תרגום בדפדפן…','Preparing browser translation…');
    let translator;
    try{
      translator=await globalThis.Translator.create({sourceLanguage:source,targetLanguage:'en'});
      const translated=latinTitle(await translator.translate(original));
      if(!translated||equalTitle(translated,original))throw Error('no-usable-translation');
      cacheSet(localTitleCache,`${titleKey(item)}:${original}`,{en:translated},250);
      if(status.isConnected)updateTitleNodes(host,item);
      for(const node of document.querySelectorAll('[data-title-item]'))if(node.dataset.titleItem===titleKey(item))updateTitleNodes(node,item);
      status.textContent=searchLanguage('תרגום אוטומטי בדפדפן, לא שם רשמי.','Automatic browser translation, not an official title.');
    }catch{status.textContent=searchLanguage('תרגום בדפדפן אינו זמין לכותר הזה.','Browser translation is not available for this title.');}
    finally{translator?.destroy?.();button.disabled=false;}
  });
}

function getBestEnglishTitle(item) {
  const isLatin = (s) => Boolean(s && /[A-Za-z]/.test(s) && !/[\u0590-\u05FF]/.test(s));
  if (isLatin(item.en_title)) return item.en_title.trim();
  if (isLatin(item.original_title)) return item.original_title.trim();
  if (isLatin(item.title)) return item.title.trim();
  // מסיר סוגריים בעברית אם מופיעים לצד שם אנגלי כמו "Attack on Titan (מתקפת הטיטאנים)"
  const stripped = (item.title || "").replace(/\([^)]*[\u0590-\u05FF][^)]*\)/g, "").trim();
  if (isLatin(stripped)) return stripped;
  return (item.en_title || item.original_title || item.title || "").trim();
}

function sanitizePathQuery(str) {
  return String(str || "")
    .replace(/[\/?#%\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getJustWatchRegionUrl(item) {
  const regionMap = { IL: "il", US: "us", GB: "uk" };
  const reg = regionMap[(state.settings.region || "IL").toUpperCase()] || "il";
  const q = encodeURIComponent(getBestEnglishTitle(item) || item.title || "");
  return `https://www.justwatch.com/${reg}/search?q=${q}`;
}

function getRatingSourceUrl(source, item) {
  const type = item.media_type === "tv" ? "tv" : "movie";
  const r = item.ratings || {};
  const enTitle = getBestEnglishTitle(item);
  const cleanTitle = sanitizePathQuery(enTitle);
  const q = encodeURIComponent(cleanTitle || item.title || "");
  const imdbId = item.imdb_id || r.imdbId || "";

  switch (source) {
    case "tmdb":
      return `https://www.themoviedb.org/${type}/${item.id}`;
    case "imdb":
      if (imdbId) return `https://www.imdb.com/title/${encodeURIComponent(imdbId)}/`;
      if (r.imdbUrl) return r.imdbUrl;
      return `https://www.imdb.com/find/?q=${q}`;
    case "rt":
    case "rta":
      if (r.rtUrl) return r.rtUrl;
      return `https://www.rottentomatoes.com/search?search=${q}`;
    case "mc":
      if (r.mcUrl) return r.mcUrl;
      // ניקוי תווים ששוברים URL ב-Metacritic וגורמים ל-404
      return `https://www.metacritic.com/search/${encodeURIComponent(cleanTitle.replace(/[:'".,!?&]+/g, " ").replace(/\s+/g, " ").trim())}/`;
    case "lb":
      if (r.lbUrl) return r.lbUrl;
      return `https://letterboxd.com/search/films/${q}/`;
    case "trakt":
      if (r.traktUrl) return r.traktUrl;
      if (r.traktId) return `https://trakt.tv/${type === "tv" ? "shows" : "movies"}/${encodeURIComponent(r.traktId)}`;
      return `https://trakt.tv/search/tmdb/${item.id}?id_type=${type === "tv" ? "show" : "movie"}`;
    case "mal":
      if (item.mal_url || r.malUrl) return item.mal_url || r.malUrl;
      if (r.malId) return `https://myanimelist.net/anime/${encodeURIComponent(r.malId)}`;
      return `https://myanimelist.net/anime.php?q=${q}&cat=anime`;
    case "unified":
    default:
      return imdbId
        ? `https://www.imdb.com/title/${encodeURIComponent(imdbId)}/`
        : `https://www.themoviedb.org/${type}/${item.id}`;
  }
}

function extractWikidataClaimStr(claims, prop) {
  const val = claims?.[prop]?.[0]?.mainsnak?.datavalue?.value;
  return typeof val === "string" ? val.trim() : "";
}

function mapUrlToPlatformKey(rawUrl) {
  const u = String(rawUrl || "").toLowerCase();
  if (u.includes("netflix.com/title/") || u.includes("netflix.com/watch/")) return "netflix";
  if (u.includes("disneyplus.com/")) return "disney";
  if (u.includes("primevideo.com/detail/") || u.includes("amazon.com/gp/video/detail/")) return "prime";
  if (u.includes("tv.apple.com/") || u.includes("itunes.apple.com/")) return "apple";
  if (u.includes("play.max.com/") || u.includes("play.hbomax.com/") || u.includes("max.com/")) return "max";
  if (u.includes("hulu.com/")) return "hulu";
  if (u.includes("crunchyroll.com/")) return "crunchyroll";
  if (u.includes("paramountplus.com/")) return "paramount";
  if (u.includes("peacocktv.com/")) return "peacock";
  if (u.includes("cwtv.com/")) return "cw";
  return "";
}

async function fetchAppleDirectLink(title, type, releaseYear = "") {
  if (!title || !navigator.onLine) return "";
  const media = type === "tv" ? "tvShow" : "movie";
  const entity = type === "tv" ? "tvSeason" : "movie";
  const data = await fetchJsonWithTimeout(
    `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&media=${media}&entity=${entity}&limit=6`,
    {},
    2200
  );
  const results = Array.isArray(data?.results) ? data.results : [];
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const target = norm(title);
  const hit = results.find(r => {
    const name = norm(r.trackName || r.collectionName);
    const yr = String(r.releaseDate || "").slice(0, 4);
    const yearOk = !releaseYear || !yr || Math.abs(Number(yr) - Number(releaseYear)) <= 1;
    return name && (name === target || name.startsWith(target)) && yearOk;
  }) || results.find(r => norm(r.trackName || r.collectionName).includes(target));
  return hit?.trackViewUrl || hit?.collectionViewUrl || "";
}

// 🎯 שליפת קישורים ישירים לעמוד הפרטים בכל פלטפורמה (Netflix / Disney+ / Prime / Apple TV+ / Max / Hulu / Crunchyroll)
async function fetchStreamingDirectLinks(wikidataId, imdbId, type, enTitle, releaseYear = "", providers = [], officialSiteHint = "") {
  const links = {};
  const addOfficial = (url) => {
    const pKey = mapUrlToPlatformKey(url);
    if (pKey && !links[pKey]) links[pKey] = url;
  };
  if (officialSiteHint) addOfficial(officialSiteHint);
  if (!navigator.onLine) return links;

  let qid = (wikidataId || "").trim();
  if (!qid && imdbId) {
    const sr = await fetchJsonWithTimeout(
      `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(imdbId)}&language=en&limit=1&format=json&origin=*`,
      {},
      1800
    );
    qid = sr?.search?.[0]?.id || "";
  }

  const hasAppleProv = (providers || []).some(p => /apple/i.test(p.name || ""));
  const [wdData, appleUrl] = await Promise.all([
    qid
      ? fetchJsonWithTimeout(
          `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(qid)}&props=claims&format=json&origin=*`,
          {},
          2200
        )
      : Promise.resolve(null),
    hasAppleProv ? fetchAppleDirectLink(enTitle, type, releaseYear) : Promise.resolve("")
  ]);

  const claims = wdData?.entities?.[qid]?.claims;
  if (claims) {
    const nf = extractWikidataClaimStr(claims, "P1874");
    if (nf) links.netflix = `https://www.netflix.com/title/${encodeURIComponent(nf)}`;

    const dpMovie = extractWikidataClaimStr(claims, "P7595");
    const dpSeries = extractWikidataClaimStr(claims, "P7596");
    if (type === "tv" && dpSeries) links.disney = `https://www.disneyplus.com/series/_/${encodeURIComponent(dpSeries)}`;
    else if (dpMovie) links.disney = `https://www.disneyplus.com/movies/_/${encodeURIComponent(dpMovie)}`;
    else if (dpSeries) links.disney = `https://www.disneyplus.com/series/_/${encodeURIComponent(dpSeries)}`;

    const prime = extractWikidataClaimStr(claims, "P8055");
    if (prime) links.prime = `https://www.primevideo.com/detail/${encodeURIComponent(prime)}`;

    const maxId = extractWikidataClaimStr(claims, "P8298");
    if (maxId) links.max = `https://play.max.com/${maxId.replace(/^\/+/, "")}`;

    const appleMovie = extractWikidataClaimStr(claims, "P9586");
    if (appleMovie) links.apple = `https://tv.apple.com/movie/${encodeURIComponent(appleMovie)}`;

    const huluMovie = extractWikidataClaimStr(claims, "P6466");
    const huluSeries = extractWikidataClaimStr(claims, "P6467");
    if (type === "tv" && huluSeries) links.hulu = `https://www.hulu.com/series/${encodeURIComponent(huluSeries)}`;
    else if (huluMovie) links.hulu = `https://www.hulu.com/movie/${encodeURIComponent(huluMovie)}`;
    else if (huluSeries) links.hulu = `https://www.hulu.com/series/${encodeURIComponent(huluSeries)}`;

    const crId = extractWikidataClaimStr(claims, "P4110");
    if (crId) links.crunchyroll = `https://www.crunchyroll.com/${crId.replace(/^\/+/, "")}`;

    (claims.P856 || []).forEach(st => {
      const siteUrl = st?.mainsnak?.datavalue?.value;
      if (typeof siteUrl === "string") addOfficial(siteUrl);
    });
  }

  if (appleUrl && !links.apple) links.apple = appleUrl;
  return links;
}

function getProviderWatchUrl(providerName, item) {
  const name = (providerName || "").toLowerCase();
  const dl = item.direct_links || {};
  const enTitle = getBestEnglishTitle(item);
  const heOrLocalTitle = item.title || enTitle;
  const q = encodeURIComponent(enTitle);
  const qLocal = encodeURIComponent(heOrLocalTitle);

  // 1) עדיפות ראשונה: קישור ישיר לעמוד הפרטים של הסרט/סדרה בפלטפורמה (נפתח מיד בכותר ולא בדף הבית)
  if (name.includes("netflix")) return dl.netflix || `https://www.netflix.com/search?q=${q}`;
  if (name.includes("disney")) return dl.disney || `https://www.disneyplus.com/search?q=${q}`;
  if (name.includes("amazon") || name.includes("prime video") || name.includes("freevee")) return dl.prime || `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`;
  if (name.includes("apple tv") || name.includes("apple itunes")) return dl.apple || `https://tv.apple.com/search?term=${q}`;
  if (name === "max" || name.includes("hbo")) return dl.max || `https://play.max.com/search/result?q=${q}`;
  if (name === "the cw" || name.includes("cw ") || name.includes(" the cw") || name === "cw") return dl.cw || `https://www.cwtv.com/search/?q=${q}`;
  if (name.includes("crunchyroll")) return dl.crunchyroll || `https://www.crunchyroll.com/search?q=${q}`;
  if (name.includes("hidive")) return `https://www.hidive.com/search?q=${q}`;
  if (name.includes("retrocrush")) return `https://www.retrocrush.tv/search?q=${q}`;
  if (name.includes("paramount") || name.includes("showtime")) return dl.paramount || `https://www.paramountplus.com/search/?q=${q}`;
  if (name.includes("skyshowtime")) return `https://www.skyshowtime.com/watch/search?q=${q}`;
  if (name.includes("hulu")) return dl.hulu || `https://www.hulu.com/search?q=${q}`;
  if (name.includes("peacock") || name.includes("nbc")) return `https://www.peacocktv.com/search?q=${q}`;
  if (name.includes("abc")) return `https://abc.com/search?q=${q}`;
  if (name.includes("cbs")) return `https://www.cbs.com/search/?q=${q}`;
  if (name.includes("fox") && !name.includes("fx")) return `https://www.fox.com/search/?q=${q}`;
  if (name === "fx" || name.includes("fxnow")) return `https://www.fxnetworks.com/search?q=${q}`;
  if (name.includes("syfy")) return `https://www.syfy.com/search?q=${q}`;
  if (name.includes("usa network")) return `https://www.usanetwork.com/search?q=${q}`;
  if (name.includes("adult swim")) return `https://www.adultswim.com/search?q=${q}`;
  if (name.includes("tbs")) return `https://www.tbs.com/search?q=${q}`;
  if (name.includes("tnt")) return `https://www.tntdrama.com/search?q=${q}`;
  if (name.includes("mgm")) return `https://www.mgmplus.com/search?q=${q}`;
  if (name.includes("starz")) return `https://www.starz.com/us/en/search?q=${q}`;
  if (name.includes("amc")) return `https://www.amcplus.com/search?q=${q}`;
  if (name.includes("shudder")) return `https://www.shudder.com/search?q=${q}`;
  if (name.includes("discovery")) return `https://www.discoveryplus.com/search?q=${q}`;
  if (name.includes("youtube")) return `https://www.youtube.com/results?search_query=${q}`;
  if (name.includes("google play") || name.includes("google tv")) return `https://play.google.com/store/search?q=${q}&c=movies`;
  if (name.includes("rakuten")) return `https://www.rakuten.tv/search?q=${q}`;
  if (name.includes("mubi")) return `https://mubi.com/en/search/films?query=${q}`;
  if (name.includes("criterion")) return `https://www.criterionchannel.com/search?q=${q}`;
  if (name.includes("viki")) return `https://www.viki.com/search?q=${q}`;
  if (name.includes("tubi")) return `https://tubitv.com/search/${q}`;
  if (name.includes("pluto")) return `https://pluto.tv/search/details/movies/${q}`;
  if (name.includes("plex")) return `https://watch.plex.tv/search?q=${q}`;
  if (name.includes("roku")) return `https://therokuchannel.roku.com/search/${q}`;
  if (name.includes("vudu") || name.includes("fandango")) return `https://www.vudu.com/content/movies/search?searchString=${q}`;
  if (name.includes("britbox")) return `https://www.britbox.com/search?q=${q}`;
  if (name.includes("acorn")) return `https://acorn.tv/search?q=${q}`;
  if (name.includes("bbc iplayer")) return `https://www.bbc.co.uk/iplayer/search?q=${q}`;
  if (name.includes("itvx") || name === "itv") return `https://www.itv.com/watch/search?q=${q}`;
  if (name.includes("channel 4") || name.includes("all 4")) return `https://www.channel4.com/search?q=${q}`;
  if (name.includes("kanopy")) return `https://www.kanopy.com/en/search?query=${q}`;
  if (name.includes("hoopla")) return `https://www.hoopladigital.com/search?q=${q}`;
  if (name.includes("viaplay")) return `https://viaplay.com/search?query=${q}`;
  if (name.includes("crave")) return `https://www.crave.ca/en/search?q=${q}`;
  if (name.includes("stan")) return `https://play.stan.com.au/search?q=${q}`;
  if (name.includes("hotstar")) return `https://www.hotstar.com/explore?search_query=${q}`;
  if (name.includes("shahid")) return `https://shahid.mbc.net/en/search?q=${q}`;
  if (name.includes("osn")) return `https://osnplus.com/en-il/search?q=${q}`;

  // פלטפורמות ישראליות (שימוש בשם המקומי/אנגלי)
  if (name.includes("yes") || name.includes("sting")) return `https://www.yes.co.il/search?q=${qLocal}`;
  if (name.includes("hot") || name.includes("next tv")) return `https://www.hot.net.il/heb/TV/VOD/?q=${qLocal}`;
  if (name.includes("cellcom")) return `https://cellcomtv.cellcom.co.il/search?q=${qLocal}`;
  if (name.includes("partner")) return `https://www.partner.co.il/tv/search?q=${qLocal}`;
  if (name.includes("freetv") || name.includes("free tv")) return `https://freetv.tv/search?q=${qLocal}`;
  if (name.includes("kan") || name.includes("כאן")) return `https://www.kan.org.il/search/?q=${qLocal}`;
  if (name.includes("12+") || name.includes("mako") || name.includes("keshet")) return `https://www.12plus.co.il/search?q=${qLocal}`;
  if (name.includes("13tv") || name.includes("reshet")) return `https://13tv.co.il/?s=${qLocal}`;

  // כל פלטפורמה אחרת — מוביל ישר ל-JustWatch לפי האזור שלך (ולעולם לא לעמוד סתמי של themoviedb.org)
  return getJustWatchRegionUrl(item);
}

function renderProvidersHtml(item, compact = false) {
  const providers = item.providers || [];
  if (providers.length === 0) {
    return `<a class="provider-chip" href="${escapeHtml(getJustWatchRegionUrl(item))}" target="_blank" rel="noopener noreferrer" title="מצא היכן לצפות ב-JustWatch">${t("notInStreaming")} (בדוק ב-JustWatch) ↗</a>`;
  }
  return providers.map(p => {
    const href = getProviderWatchUrl(p.name, item);
    return `<a class="provider-chip" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="פתח צפייה ב-${escapeHtml(p.name)}">${p.logo ? `<img src="${p.logo}" alt="">` : ""}${escapeHtml(p.name)}</a>`;
  }).join("");
}

function renderGenresHtml(item, maxCount = 6) {
  return (item.genres || []).slice(0, maxCount).map(g =>
    `<button type="button" class="genre-pill" data-genre-id="${g.id}" data-genre-name="${escapeHtml(g.name)}" data-genre-type="${item.media_type}" title="הצג עוד תוצאות בז'אנר ${escapeHtml(g.name)}">${escapeHtml(g.name)}</button>`
  ).join("");
}

// Keep the original Director Score weights in one place for cards, details and filters.
const PUBLIC_RATING_SOURCES = Object.freeze({
  tmdb: { max: 10, weight: 0.85 },
  imdb: { max: 10, weight: 1.4 },
  rt: { max: 100, weight: 1.1 },
  rta: { max: 100, weight: 1 },
  mc: { max: 100, weight: 1 },
  lb: { max: 5, weight: 1.2 },
  trakt: { max: 100, weight: 0.9 },
  mal: { max: 10, weight: 1.3 }
});
const LIBRARY_RATING_MAX = Object.freeze({
  unified: 100, own: 10,
  ...Object.fromEntries(Object.entries(PUBLIC_RATING_SOURCES).map(([key, { max }]) => [key, max]))
});

function readRatingValue(value, max, allowZero = false) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const str = String(value).trim();
  if (!/^\d+(?:\.\d+)?%?$/.test(str) || (max !== 100 && str.endsWith("%"))) return null;
  const number = Number(str.replace(/%$/, ""));
  return number <= max && (number > 0 || allowZero) ? number : null;
}

function getPublicRating(item, source) {
  if (!Object.prototype.hasOwnProperty.call(PUBLIC_RATING_SOURCES, source)) return null;
  const { max } = PUBLIC_RATING_SOURCES[source];
  // These sources can explicitly report 0. TMDB's zero is an unrated sentinel.
  const allowZero = source === "rt" || source === "rta" || source === "mc";
  return readRatingValue(item.ratings?.[source], max, allowZero)
    ?? (source === "tmdb" ? readRatingValue(item.vote_average, 10) : null);
}

function computeUnifiedScore(ratings = {}) {
  let weightedSum = 0, weights = 0, sources = 0;
  for (const [key, { max, weight }] of Object.entries(PUBLIC_RATING_SOURCES)) {
    const value = getPublicRating({ ratings }, key);
    if (value === null) continue;
    weightedSum += value * 100 / max * weight;
    weights += weight;
    sources++;
  }
  return sources ? { score: Math.round(weightedSum / weights), sources } : null;
}

function getUnifiedScore(item) {
  const ratings = item.ratings || {};
  const tmdb = getPublicRating(item, "tmdb");
  const computed = computeUnifiedScore({ ...ratings, tmdb });
  if (computed) return computed;
  // Older imports may carry only the combined score, without the raw scores.
  const legacyScore = readRatingValue(ratings.unified, 100);
  return legacyScore === null ? null : { score: legacyScore, sources: 0 };
}

function renderRatingsChipsHtml(item) {
  const r = item.ratings || {};
  const unifiedObj = getUnifiedScore(item);
  const makeLink = (src, cls, label, tip) =>
    `<a class="rating-chip ${cls}" href="${escapeHtml(getRatingSourceUrl(src, item))}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(tip)}">${label}</a>`;

  return [
    unifiedObj ? makeLink("unified", "rating-unified", `🏆 ${shownValue('rating-ratio', unifiedObj.score, 100, {slot:'rating-unified'})}`, unifiedObj.sources ? `ציון משוקלל מ-${unifiedObj.sources} מקורות` : t("libraryCombined")) : "",
    r.tmdb ? makeLink("tmdb", "rating-tmdb", `TMDB ⭐ ${shownRating(r.tmdb, 10, 'rating-tmdb')}`, "פתח ב-TMDB") : "",
    r.imdb ? makeLink("imdb", "rating-imdb", `IMDb ${shownRating(r.imdb, 10, 'rating-imdb')}`, "פתח ב-IMDb") : "",
    r.rt ? makeLink("rt", "rating-rt", `🍅 ${shownRating(r.rt, 100, 'rating-rt')}`, "פתח ב-Rotten Tomatoes") : "",
    r.rta ? makeLink("rta", "rating-rta", `🍿 ${shownRating(r.rta, 100, 'rating-rta')}`, "ציון קהל ב-Rotten Tomatoes") : "",
    r.mc ? makeLink("mc", "rating-mc", `MC ${shownRating(r.mc, 100, 'rating-mc')}`, "פתח ב-Metacritic") : "",
    r.lb ? makeLink("lb", "rating-lb", `LB ${shownRating(r.lb, 5, 'rating-lb')}`, "פתח ב-Letterboxd") : "",
    r.trakt ? makeLink("trakt", "rating-trakt", `Trakt ${shownRating(r.trakt, 100, 'rating-trakt')}`, "פתח ב-Trakt") : "",
    r.mal ? makeLink("mal", "rating-mal", `MAL ${shownRating(r.mal, 10, 'rating-mal')}`, "פתח ב-MyAnimeList") : ""
  ].filter(Boolean).join("");
}

const FOREIGN_TRAILER_PATTERNS = /\b(vf|vostfr|vost|bande[- ]?annonce|fran[cç]ais|espa[nñ]ol|latino|castellano|tr[aá]iler\s+en|subtitulado|doblado|deutsch|german|italiano|portugu[eê]s|dublado|legendado|t[uü]rk[cç]e|fragman|polski|zwiastun|lektor|napisy|hindi|tamil|telugu|malayalam|kannada|punjabi|bengali|bhojpuri|urdu|thai|vietnamese|indonesian|bahasa|russian|русский|трейлер|озвучка|дубляж)\b|[\u0400-\u04FF\u0600-\u06FF\u0900-\u0D7F\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/i;

function isAllowedTrailerLang(isoLang, title = "") {
  const lang = String(isoLang || "").toLowerCase().trim();
  if (lang && lang !== "en" && lang !== "he" && lang !== "iw") return false;
  if (title && FOREIGN_TRAILER_PATTERNS.test(title)) return false;
  return true;
}

function pickBestTrailer(videos = []) {
  const yt = videos.filter(v => v.site === "YouTube" && isAllowedTrailerLang(v.iso_639_1, v.name));
  const prefLang = state.settings.lang === "he" ? "he" : "en";
  const byPref = yt.filter(v => (v.iso_639_1 || "").toLowerCase() === prefLang);
  const pickFrom = (arr) => (
    arr.find(v => v.type === "Trailer" && v.official) ||
    arr.find(v => v.type === "Trailer") ||
    arr.find(v => v.type === "Teaser" && v.official) ||
    arr.find(v => v.type === "Teaser") ||
    arr.find(v => v.type === "Clip" || v.type === "Opening Credits" || v.type === "Featurette") ||
    arr[0] ||
    null
  );
  return pickFrom(byPref) || pickFrom(yt);
}

function pickBestVimeoTrailer(videos = []) {
  const vm = videos.filter(v => v.site === "Vimeo" && isAllowedTrailerLang(v.iso_639_1, v.name));
  return (
    vm.find(v => v.type === "Trailer") ||
    vm.find(v => v.type === "Teaser" || v.type === "Clip") ||
    vm[0] ||
    null
  );
}

let modalVideoState = {
  itemKey: "",
  ytQueue: [],
  ytIdx: 0,
  altQueue: [],
  altIdx: -1,
  activeMode: "youtube",
  ytExpanded: false,
  altExpanded: false
};

// אימות מוקדם של Vimeo דרך oEmbed — מונע לחלוטין מסך "403 Forbidden" ומוודא שפה באנגלית/עברית
async function verifyVimeoEmbeddable(vimeoKey) {
  if (!vimeoKey || !navigator.onLine) return false;
  const data = await fetchJsonWithTimeout(
    `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${vimeoKey}`)}`,
    {},
    2400
  );
  if (!data || !data.html) return false;
  return isAllowedTrailerLang("", data.title || "");
}

// 🍎 שליפת טריילר HD ישיר משרתי Apple ארה״ב — HTML5 <video> ללא חסימת מדינה וללא Forbidden
async function fetchAppleDirectPreview(item) {
  const title = getBestEnglishTitle(item) || "";
  if (!title || !navigator.onLine) return "";
  const isTv = item.media_type === "tv";
  const media = isTv ? "tvShow" : "movie";
  const entity = isTv ? "tvEpisode" : "movie";

  const data = await fetchJsonWithTimeout(
    `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&country=US&media=${media}&entity=${entity}&limit=10`,
    {},
    2800
  );
  const list = Array.isArray(data?.results) ? data.results : [];
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const target = norm(title);

  const isVideoUrl = (u) => typeof u === "string" && /^https?:\/\//i.test(u) && /\.(m4v|mp4|mov)(\?|$)/i.test(u);
  const candidates = list.filter(r => isVideoUrl(r.previewUrl));
  if (!candidates.length) return "";

  const exact = candidates.find(r => {
    const candidateName = norm(isTv ? (r.artistName || r.collectionName) : (r.trackName || r.collectionName));
    const yr = String(r.releaseDate || "").slice(0, 4);
    const yearOk = isTv || !item.release_year || !yr || Math.abs(Number(yr) - Number(item.release_year)) <= 2;
    return candidateName && (candidateName === target || candidateName.startsWith(target) || target.startsWith(candidateName)) && yearOk;
  });
  const loose = exact || candidates.find(r => {
    const candidateName = norm(isTv ? (r.artistName || r.collectionName) : (r.trackName || r.collectionName));
    return candidateName && (candidateName.includes(target) || target.includes(candidateName));
  });
  return loose?.previewUrl || "";
}

// 🎌 AnimeThemes — וידאו פתיח/סגיר HD ישיר לסדרות וסרטי אנימה (HTML5 <video> ללא חסימות)
async function fetchAnimeThemesVideo(item) {
  const isAnim = (item.genres || []).some(g => g.id === 16 || /אנימציה|animation|anime/i.test(g.name || ""));
  if (!isAnim || !navigator.onLine) return null;
  const canWebm = Boolean(document.createElement("video").canPlayType?.('video/webm; codecs="vp8, vorbis"') || document.createElement("video").canPlayType?.("video/webm"));
  if (!canWebm) return null;

  const title = getBestEnglishTitle(item) || "";
  if (!title) return null;
  const data = await fetchJsonWithTimeout(
    `https://api.animethemes.moe/anime?q=${encodeURIComponent(title)}&include=animethemes.animethemeentries.videos&page[size]=3`,
    {},
    2800
  );
  const list = Array.isArray(data?.anime) ? data.anime : [];
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const target = norm(title);
  const hit = list.find(a => {
    const n = norm(a.name);
    return n && (n === target || n.includes(target) || target.includes(n));
  }) || list[0];
  const themes = Array.isArray(hit?.animethemes) ? hit.animethemes : [];
  const opFirst = [...themes.filter(t => t.type === "OP"), ...themes.filter(t => t.type !== "OP")];
  for (const th of opFirst) {
    const vid = th.animethemeentries?.[0]?.videos?.[0];
    if (vid?.link) {
      return { url: vid.link, label: `AnimeThemes (${th.slug || "OP"})`, mime: "video/webm" };
    }
  }
  return null;
}

// 📼 Internet Archive — טריילרים ופרומואים פתוחים ללא חסימות (אנגלית/עברית בלבד)
async function fetchArchiveOrgTrailer(item) {
  const title = getBestEnglishTitle(item) || "";
  if (!title || !navigator.onLine) return null;
  const cleanTitle = title.replace(/["'():]+/g, " ").replace(/\s+/g, " ").trim();
  if (cleanTitle.length < 2) return null;

  const q = `title:("${cleanTitle}") AND (trailer OR teaser OR promo) AND mediatype:movies`;
  const data = await fetchJsonWithTimeout(
    `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier,title,language&rows=6&output=json`,
    {},
    2800
  );
  const docs = Array.isArray(data?.response?.docs) ? data.response.docs : [];
  const words = cleanTitle.toLowerCase().split(/\s+/).filter(w => w.length >= 3);
  const pick = docs.find(d => {
    if (!d?.identifier || !d?.title) return false;
    const langStr = Array.isArray(d.language) ? d.language[0] : (d.language || "");
    if (langStr && !/^(en|eng|english|he|heb|hebrew)$/i.test(String(langStr).trim())) return false;
    if (!isAllowedTrailerLang("", d.title)) return false;
    const low = d.title.toLowerCase();
    return words.length === 0 || words.some(w => low.includes(w));
  });
  return pick?.identifier ? { id: pick.identifier, label: "Internet Archive" } : null;
}

// 📡 PeerTube (SepiaSearch) — רשת וידאו פתוחה מסוננת לאנגלית/עברית בלבד
async function fetchPeerTubeTrailer(item) {
  const title = getBestEnglishTitle(item) || "";
  if (!title || !navigator.onLine) return null;
  const q = item.release_year ? `${title} ${item.release_year} trailer` : `${title} trailer`;
  const data = await fetchJsonWithTimeout(
    `https://sepiasearch.org/api/v1/search/videos?search=${encodeURIComponent(q)}&count=8&nsfw=false&sort=-match`,
    {},
    2800
  );
  const list = Array.isArray(data?.data) ? data.data : [];
  const words = title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(w => w.length >= 3);

  const pick = list.find(v => {
    if (!v?.embedUrl || !/^https:\/\//i.test(v.embedUrl)) return false;
    const dur = Number(v.duration || 0);
    if (dur < 20 || dur > 360) return false;
    const langId = String(v.language?.id || "").toLowerCase();
    if (langId && langId !== "en" && langId !== "he" && langId !== "iw") return false;
    if (!isAllowedTrailerLang(langId, v.name || "")) return false;
    const low = (v.name || "").toLowerCase();
    const hits = words.filter(w => low.includes(w)).length;
    const minHits = words.length >= 2 ? Math.min(2, words.length) : words.length;
    return words.length === 0 || hits >= minHits;
  });
  return pick ? { embedUrl: pick.embedUrl, label: "PeerTube" } : null;
}

function rankTmdbVideo(v) {
  const pref = state.settings.lang === "he" ? "he" : "en";
  let score = 0;
  if ((v.iso_639_1 || "").toLowerCase() === pref) score += 20;
  if (v.type === "Trailer") score += 100;
  else if (v.type === "Teaser") score += 80;
  else if (v.type === "Clip") score += 60;
  else if (v.type === "Featurette") score += 50;
  else if (v.type === "Opening Credits") score += 45;
  else score += 25;
  if (v.official) score += 15;
  return score;
}

async function expandYoutubeQueue(item) {
  if (!item || modalVideoState.itemKey !== item.key || modalVideoState.ytExpanded) return modalVideoState.ytQueue;
  modalVideoState.ytExpanded = true;

  const type = item.media_type === "tv" ? "tv" : "movie";
  const tmdbKey = (state.settings.tmdbKey || "").trim();
  const seenYt = new Set(modalVideoState.ytQueue.map(x => x.key));

  if (tmdbKey && navigator.onLine) {
    const tmdbVidsData = await fetchJsonWithTimeout(
      `https://api.themoviedb.org/3/${type}/${item.id}/videos?api_key=${encodeURIComponent(tmdbKey)}`,
      {},
      2600
    );
    if (modalVideoState.itemKey !== item.key) return [];
    const rawList = Array.isArray(tmdbVidsData?.results) ? tmdbVidsData.results : [];

    // שמירת מזהי Vimeo פוטנציאליים מ-TMDB לשימוש הפלטפורמות החיצוניות
    const vmKey = pickBestVimeoTrailer(rawList)?.key || "";
    if (vmKey && !item.vimeo_key) item.vimeo_key = vmKey;

    const allowedYt = rawList
      .filter(v => v.site === "YouTube" && v.key && !seenYt.has(v.key) && isAllowedTrailerLang(v.iso_639_1, v.name))
      .sort((a, b) => rankTmdbVideo(b) - rankTmdbVideo(a))
      .slice(0, 8);

    allowedYt.forEach(v => {
      seenYt.add(v.key);
      const kindLbl = v.type === "Teaser" ? "טיזר" : (v.type === "Clip" ? "קליפ" : (v.type === "Featurette" ? "מאחורי הקלעים" : "טריילר"));
      modalVideoState.ytQueue.push({ kind: "youtube", key: v.key, label: `${kindLbl} (YouTube)` });
    });
  }
  return modalVideoState.ytQueue;
}

async function expandNonYoutubePlatforms(item) {
  if (!item || modalVideoState.itemKey !== item.key || modalVideoState.altExpanded) return modalVideoState.altQueue;
  modalVideoState.altExpanded = true;

  const [appleUrl, vmOk, animeTheme, archiveHit, peerHit] = await Promise.all([
    fetchAppleDirectPreview(item),
    item.vimeo_key ? verifyVimeoEmbeddable(item.vimeo_key) : Promise.resolve(false),
    fetchAnimeThemesVideo(item),
    fetchArchiveOrgTrailer(item),
    fetchPeerTubeTrailer(item)
  ]);

  if (modalVideoState.itemKey !== item.key) return [];

  const nextAlts = [];
  if (appleUrl) nextAlts.push({ kind: "video", url: appleUrl, mime: "video/mp4", platform: "Apple TV", label: "🍎 Apple TV (טריילר ישיר)" });
  if (vmOk && item.vimeo_key) nextAlts.push({ kind: "vimeo", key: item.vimeo_key, platform: "Vimeo", label: "🎬 Vimeo" });
  if (animeTheme?.url) nextAlts.push({ kind: "video", url: animeTheme.url, mime: animeTheme.mime, platform: "AnimeThemes", label: `🎌 ${animeTheme.label}` });
  if (archiveHit?.id) nextAlts.push({ kind: "archive", id: archiveHit.id, platform: "Archive.org", label: "📼 Internet Archive" });
  if (peerHit?.embedUrl) nextAlts.push({ kind: "peertube", embedUrl: peerHit.embedUrl, platform: "PeerTube", label: "📡 PeerTube" });
  // הצצת סצנות תמיד זמינה כפלטפורמה אחרונה בסבב כדי שלעולם לא תהיה שגיאה או מסך ריק
  nextAlts.push({ kind: "scenes", platform: "הצצת סצנות", label: "🎞️ הצצת סצנות" });

  modalVideoState.altQueue = nextAlts;
  return modalVideoState.altQueue;
}

function updateTrailerActionBar(item) {
  const bar = document.getElementById("modalTrailerBar");
  if (!bar || !item || modalVideoState.itemKey !== item.key) return;

  const curYt = modalVideoState.ytQueue[modalVideoState.ytIdx] || null;
  const activeYtKey = curYt?.key || item.trailer_key || "";
  const ytUrl = activeYtKey
    ? `https://www.youtube.com/watch?v=${encodeURIComponent(activeYtKey)}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${getBestEnglishTitle(item)} ${item.release_year || ""} official trailer`.trim())}`;

  const isOnYoutube = modalVideoState.activeMode === "youtube" && Boolean(activeYtKey);
  const hasYoutube = modalVideoState.ytQueue.length > 0 || Boolean(item.trailer_key);
  const ytCountTag = modalVideoState.ytQueue.length > 1 ? ` (${modalVideoState.ytIdx + 1}/${modalVideoState.ytQueue.length})` : "";

  const curAlt = modalVideoState.activeMode === "alt" ? modalVideoState.altQueue[modalVideoState.altIdx] : null;
  const altCountTag = modalVideoState.altExpanded && modalVideoState.altQueue.length > 1
    ? ` (${modalVideoState.altIdx >= 0 ? `${modalVideoState.altIdx + 1}/` : ""}${modalVideoState.altQueue.length})`
    : "";
  const altBtnLabel = curAlt
    ? `📺 פלטפורמה אחרת • ${escapeHtml(curAlt.platform)}${altCountTag}`
    : `📺 פלטפורמה אחרת${altCountTag}`;

  bar.classList.remove("hidden");
  bar.innerHTML = `
    <div class="trailer-bar-group">
      <a class="btn btn-sm btn-yt-open" href="${escapeHtml(ytUrl)}" target="_blank" rel="noopener noreferrer"><span data-v-fixed="${activeYtKey ? "trailer-open-provider" : "trailer-search-provider"}">▶️ ${activeYtKey ? "פתח ב-YouTube" : "חפש ב-YouTube"} ↗</span></a>
      <button id="btnTrailerGeoBypass" type="button" class="btn btn-sm btn-geo-bypass" title="מפעיל טריילר ישיר משרת ארה״ב או מקור בינלאומי שאינו חסום במדינה">🌍 עוקף חסימת מדינה</button>
    </div>
    <div class="trailer-bar-group">
      ${!isOnYoutube && hasYoutube ? `<button id="btnTrailerBackYt" type="button" class="btn btn-sm btn-accent">↩️ חזור ל-YouTube</button>` : ""}
      ${hasYoutube ? `<button id="btnTrailerNextSource" data-v-role="trailer-next" type="button" class="btn btn-sm btn-glass">🔄 סרטון אחר${ytCountTag}</button>` : ""}
      <button id="btnTrailerSwitchPlatform" type="button" class="btn btn-sm btn-alt-platform" title="החלף בין פלטפורמות חיצוניות ליוטיוב (Apple TV, Vimeo, AnimeThemes, Archive, PeerTube)">${altBtnLabel}</button>
    </div>
  `;

  document.getElementById("btnTrailerBackYt")?.addEventListener("click", () => {
    const container = document.getElementById("modalTrailerContainer");
    if (!container) return;
    if (modalVideoState.ytQueue.length === 0 && item.trailer_key) {
      modalVideoState.ytQueue.push({ kind: "youtube", key: item.trailer_key, label: "טריילר ראשי (YouTube)" });
    }
    if (modalVideoState.ytQueue.length > 0) {
      playYoutubeAt(container, item, Math.max(0, modalVideoState.ytIdx));
    }
  });

  // דפדוף בין כל הטריילרים/טיזרים/קליפים ב-YouTube
  document.getElementById("btnTrailerNextSource")?.addEventListener("click", async () => {
    const container = document.getElementById("modalTrailerContainer");
    if (!container) return;
    setBtnBusy("btnTrailerNextSource", true, "טוען...");
    try {
      await expandYoutubeQueue(item);
      if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;
      if (modalVideoState.ytQueue.length > 1) {
        const nextIdx = modalVideoState.activeMode === "youtube"
          ? (modalVideoState.ytIdx + 1) % modalVideoState.ytQueue.length
          : modalVideoState.ytIdx;
        playYoutubeAt(container, item, nextIdx);
      } else if (modalVideoState.ytQueue.length === 1 && modalVideoState.activeMode !== "youtube") {
        playYoutubeAt(container, item, 0);
      } else {
        showToast("אין סרטוני YouTube נוספים באנגלית/עברית — לחץ על '📺 פלטפורמה אחרת'", "info");
      }
    } finally {
      setBtnBusy("btnTrailerNextSource", false);
    }
  });

  // דפדוף בלחיצה בין כל הפלטפורמות החיצוניות ליוטיוב (Apple TV -> Vimeo -> AnimeThemes -> Archive -> PeerTube -> הצצת סצנות)
  document.getElementById("btnTrailerSwitchPlatform")?.addEventListener("click", async () => {
    const container = document.getElementById("modalTrailerContainer");
    if (!container) return;
    setBtnBusy("btnTrailerSwitchPlatform", true, "מחפש פלטפורמה...");
    try {
      await expandYoutubeQueue(item);
      await expandNonYoutubePlatforms(item);
      if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;
      if (modalVideoState.altQueue.length === 0) return;

      const nextAltIdx = modalVideoState.activeMode === "alt"
        ? (modalVideoState.altIdx + 1) % modalVideoState.altQueue.length
        : 0;
      playAltPlatformAt(container, item, nextAltIdx);
      const chosen = modalVideoState.altQueue[nextAltIdx];
      if (chosen) showToast(`📺 פלטפורמה: ${chosen.label}`, "info");
    } finally {
      setBtnBusy("btnTrailerSwitchPlatform", false);
    }
  });

  // עוקף חסימת מדינה — נשאר על אותו סרטון YouTube בלבד ומנסה עקיפה אמיתית דרך שרתי פרוקסי (Piped / Invidious) + אופציית VPN
  document.getElementById("btnTrailerGeoBypass")?.addEventListener("click", async () => {
    const container = document.getElementById("modalTrailerContainer");
    if (!container) return;
    setBtnBusy("btnTrailerGeoBypass", true, "עוקף חסימה...");
    try {
      await expandYoutubeQueue(item);
      if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;

      const activeYt = modalVideoState.ytQueue[modalVideoState.ytIdx] || modalVideoState.ytQueue[0];
      const videoId = activeYt?.key || item.trailer_key;
      if (!videoId) {
        showToast("לא נמצא מזהה סרטון YouTube עבור כותר זה", "info");
        return;
      }

      const bgUrl = posterUrl(item.backdrop_path || item.poster_path, "w780");
      container.innerHTML = `<div class="trailer-fallback" style="background-image:linear-gradient(to top,#090d16,rgba(9,13,22,0.55)),url('${bgUrl}')">${renderInlineLoader("🌍 מנסה עקיפת חסימת מדינה דרך שרתי פרוקסי בינלאומיים...")}</div>`;

      // Force fresh proxy lookup (bypass cache in case previous attempt hit a blocked node)
      adFreeTrailerCache.delete(videoId);
      const stream = await fetchAdFreeYoutubeStream(videoId);
      if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;

      if (stream?.streamUrl) {
        const mime = stream.mimeType || "video/mp4";
        container.innerHTML = `<video controls autoplay playsinline poster="${escapeHtml(stream.poster || bgUrl)}" style="width:100%;height:100%;object-fit:contain;background:#000;"><source src="${escapeHtml(stream.streamUrl)}" type="${escapeHtml(mime)}" /></video>`;
        modalVideoState.activeMode = "youtube";
        attachTrailerCleanAutoHide(container);
        showToast("🌍 הופעל בהצלחה זרם YouTube עוקף חסימת מדינה!", "success");
        return;
      }

      // Honest fallback — NEVER switch to another platform; offer direct proxy mirror + VPN copy link
      const ytUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
      const mirrorUrl = `https://yewtu.be/watch?v=${encodeURIComponent(videoId)}`;
      container.innerHTML = `
        <div class="trailer-fallback" style="background-image:linear-gradient(to top,#090d16,rgba(9,13,22,0.78)),url('${bgUrl}');padding:18px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;">
          <div style="font-weight:700;font-size:0.95rem;color:#fde047;">🌍 YouTube חסם סרטון זה במדינה שלך</div>
          <div style="font-size:0.8rem;color:rgba(226,232,240,0.88);max-width:340px;">הפרוקסי הזמין כרגע חסום גם הוא עבור הסרטון הזה. לצפייה ישירה באותו סרטון הפעל <strong>VPN</strong> ופתח את הקישור, או נסה מראת Invidious:</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            <a href="${mirrorUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-accent">🌍 פתח במראה (Invidious) ↗</a>
            <button id="btnCopyBlockedYtUrl" type="button" class="btn btn-sm btn-primary">📋 העתק קישור ל-VPN</button>
            <a href="${ytUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-glass">▶ YouTube ↗</a>
          </div>
        </div>
      `;
      document.getElementById("btnCopyBlockedYtUrl")?.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(ytUrl);
          showToast("📋 קישור ה-YouTube הועתק! הפעל VPN ופתח אותו בדפדפן.", "success");
        } catch {
          showToast(ytUrl, "info");
        }
      });
      showToast("YouTube חוסם סרטון זה גם בפרוקסי — פתח במראה או עם VPN", "info");
    } finally {
      setBtnBusy("btnTrailerGeoBypass", false);
    }
  });
}

const ADFREE_PIPED_APIS = [
  "https://pipedapi.kavin.rocks",
  "https://api.piped.private.coffee",
  "https://pipedapi.adminforge.de",
  "https://pipedapi.nosebs.ru",
  "https://piped-api.privacy.com.de",
  "https://pipedapi.reallyaweso.me",
  "https://pipedapi.ducks.party"
];
const ADFREE_INVIDIOUS_APIS = [
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://yewtu.be",
  "https://invidious.private.coffee",
  "https://inv.tux.pizza",
  "https://invidious.jing.rocks",
  "https://iv.datura.network"
];
const adFreeTrailerCache = new Map();
const adFreeTrailerListCache = new Map();
let trailerCleanIdleTimer = null;

function attachTrailerCleanAutoHide(container) {
  const modalBox = container?.closest(".modal-card, .modal-box, .detail-modal, .modal-dialog") || document.getElementById("detailModalOverlay");
  if (!container || !modalBox) return;
  const resetIdle = () => {
    modalBox.classList.remove("trailer-clean-idle");
    if (trailerCleanIdleTimer) clearTimeout(trailerCleanIdleTimer);
    trailerCleanIdleTimer = setTimeout(() => {
      if (document.body.contains(container)) {
        modalBox.classList.add("trailer-clean-idle");
      }
    }, 3000);
  };
  if (!container.dataset.cleanAutoHideBound) {
    container.dataset.cleanAutoHideBound = "1";
    ["mousemove", "pointermove", "pointerdown", "touchstart", "click", "keydown"].forEach(ev => {
      container.addEventListener(ev, resetIdle, { passive: true });
    });
    modalBox.addEventListener("mousemove", resetIdle, { passive: true });
  }
  resetIdle();
}

function withInvidiousProxy(url) {
  if (!url) return "";
  if (/[?&]local=true(&|$)/i.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}local=true`;
}

async function fetchAdFreeYoutubeStreams(videoId) {
  if (!videoId || !navigator.onLine) return { direct: [], embeds: [] };
  if (adFreeTrailerListCache.has(videoId)) return adFreeTrailerListCache.get(videoId);

  const pickBestStream = (streams, qualityField, mimeField) => {
    const sorted = streams.slice().sort((a, b) => {
      const aMp4 = /mp4/i.test(a[mimeField] || "") ? 1 : 0;
      const bMp4 = /mp4/i.test(b[mimeField] || "") ? 1 : 0;
      if (aMp4 !== bMp4) return bMp4 - aMp4; // Prefer universally supported MP4 over WebM
      return (parseInt(b[qualityField]) || 0) - (parseInt(a[qualityField]) || 0);
    });
    return sorted.find(s => (parseInt(s[qualityField]) || 0) <= 720) || sorted[0];
  };

  const posterFallback = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  const pipedTasks = ADFREE_PIPED_APIS.map(async (base) => {
    const data = await fetchJsonWithTimeout(`${base}/streams/${encodeURIComponent(videoId)}`, {}, 4500);
    const streams = (data?.videoStreams || []).filter(s => !s.videoOnly && s.url && /mp4|webm/i.test(s.mimeType || ""));
    const best = pickBestStream(streams, "quality", "mimeType");
    if (!best?.url) throw new Error("no piped");
    const mime = /webm/i.test(best.mimeType || "") ? "video/webm" : "video/mp4";
    return { kind: "direct", source: "piped", streamUrl: best.url, mimeType: mime, poster: data?.thumbnailUrl || posterFallback };
  });

  const invTasks = ADFREE_INVIDIOUS_APIS.map(async (base) => {
    const data = await fetchJsonWithTimeout(`${base}/api/v1/videos/${encodeURIComponent(videoId)}?fields=formatStreams`, {}, 4500);
    const streams = (data?.formatStreams || []).filter(s => s.url && /mp4|webm/i.test(s.type || ""));
    const best = pickBestStream(streams, "qualityLabel", "type");
    const embedUrl = `${base}/embed/${encodeURIComponent(videoId)}?autoplay=1&local=true&listen=0&player_style=youtube&related_videos=0`;
    if (!best?.url) return { kind: "embed", source: "invidious", embedUrl, poster: posterFallback };
    const mime = /webm/i.test(best.type || "") ? "video/webm" : "video/mp4";
    // Always proxy Invidious streams via local=true so googlevideo.com doesn't reject the user's IP with 403
    return {
      kind: "direct",
      source: "invidious",
      streamUrl: withInvidiousProxy(best.url),
      mimeType: mime,
      embedUrl,
      poster: posterFallback
    };
  });

  const settled = await Promise.allSettled([...pipedTasks, ...invTasks]);
  const direct = [];
  const embeds = [];
  const seenEmbed = new Set();
  for (const res of settled) {
    if (res.status !== "fulfilled" || !res.value) continue;
    const val = res.value;
    if (val.kind === "direct" && val.streamUrl) {
      direct.push(val);
      if (val.embedUrl && !seenEmbed.has(val.embedUrl)) {
        seenEmbed.add(val.embedUrl);
        embeds.push(val.embedUrl);
      }
    } else if (val.kind === "embed" && val.embedUrl && !seenEmbed.has(val.embedUrl)) {
      seenEmbed.add(val.embedUrl);
      embeds.push(val.embedUrl);
    }
  }
  // Prefer Piped proxied direct streams first (highest reliability), then Invidious proxied streams
  direct.sort((a, b) => (a.source === "piped" ? 0 : 1) - (b.source === "piped" ? 0 : 1));
  const result = { direct, embeds };
  if (direct.length > 0 || embeds.length > 0) {
    adFreeTrailerListCache.set(videoId, result);
    if (direct[0]) adFreeTrailerCache.set(videoId, direct[0]);
  }
  return result;
}

async function fetchAdFreeYoutubeStream(videoId) {
  if (!videoId || !navigator.onLine) return null;
  if (adFreeTrailerCache.has(videoId)) return adFreeTrailerCache.get(videoId);
  const { direct } = await fetchAdFreeYoutubeStreams(videoId);
  return direct[0] || null;
}

function mountYoutubeIframe(container, videoKey, item = null) {
  if (!container || !videoKey) return;
  const activeItem = item || state.currentModalItem;
  const originParam = location.origin && location.origin.startsWith("http")
    ? `&origin=${encodeURIComponent(location.origin)}`
    : "";
  const noCookieUrl = `https://www.youtube-nocookie.com/embed/${escapeHtml(videoKey)}?rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&playsinline=1&enablejsapi=1${originParam}`;

  // Default directly to the official YouTube no-cookie embed (zero Invidious bot-challenge screens or broken proxies)
  container.innerHTML = `<iframe src="${noCookieUrl}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  attachTrailerCleanAutoHide(container);

  if (activeItem) updateTrailerActionBar(activeItem);
}

function playYoutubeAt(container, item, idx) {
  const entry = modalVideoState.ytQueue[idx];
  if (!entry || !container) return;
  modalVideoState.activeMode = "youtube";
  modalVideoState.ytIdx = idx;
  mountYoutubeIframe(container, entry.key, item);
}

function playAltPlatformAt(container, item, idx) {
  const entry = modalVideoState.altQueue[idx];
  if (!entry || !container) return;
  modalVideoState.activeMode = "alt";
  modalVideoState.altIdx = idx;

  if (entry.kind === "video") {
    const bgUrl = posterUrl(item.backdrop_path || item.poster_path, "w780");
    container.innerHTML = `
      <video id="directTrailerVideo" controls autoplay playsinline poster="${bgUrl}">
        <source src="${escapeHtml(entry.url)}" type="${escapeHtml(entry.mime || "video/mp4")}" />
      </video>
    `;
    const vid = container.querySelector("#directTrailerVideo");
    const onFail = () => {
      if (state.currentModalItem?.key !== item.key) return;
      modalVideoState.altQueue.splice(idx, 1);
      if (modalVideoState.altQueue.length > 0) {
        playAltPlatformAt(container, item, idx % modalVideoState.altQueue.length);
      } else {
        mountScenePreviewFallback(container, item);
      }
    };
    vid?.addEventListener("error", onFail, { once: true });
    vid?.querySelector("source")?.addEventListener("error", onFail, { once: true });
    vid?.play?.().catch(() => {});
    updateTrailerActionBar(item);
    return;
  }

  if (entry.kind === "vimeo") {
    container.innerHTML = `<iframe src="https://player.vimeo.com/video/${escapeHtml(entry.key)}?autoplay=1&dnt=1" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    updateTrailerActionBar(item);
    return;
  }

  if (entry.kind === "archive") {
    container.innerHTML = `<iframe src="https://archive.org/embed/${encodeURIComponent(entry.id)}?autoplay=1" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    updateTrailerActionBar(item);
    return;
  }

  if (entry.kind === "peertube") {
    const sep = entry.embedUrl.includes("?") ? "&" : "?";
    container.innerHTML = `<iframe src="${escapeHtml(entry.embedUrl)}${sep}autoplay=1&warningTitle=0" sandbox="allow-same-origin allow-scripts allow-popups" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    updateTrailerActionBar(item);
    return;
  }

  mountScenePreviewFallback(container, item);
  updateTrailerActionBar(item);
}

async function mountScenePreviewFallback(container, item) {
  const type = item.media_type === "tv" ? "tv" : "movie";
  const tmdbKey = (state.settings.tmdbKey || "").trim();
  const images = [];
  if (item.backdrop_path) images.push(posterUrl(item.backdrop_path, "w780"));

  if (tmdbKey && navigator.onLine) {
    const imgData = await fetchJsonWithTimeout(
      `https://api.themoviedb.org/3/${type}/${item.id}/images?api_key=${encodeURIComponent(tmdbKey)}`,
      {},
      2600
    );
    (imgData?.backdrops || []).slice(0, 7).forEach(b => {
      if (!b.file_path) return;
      const u = posterUrl(b.file_path, "w780");
      if (!images.includes(u)) images.push(u);
    });
  }
  if (images.length === 0) images.push(posterUrl(item.poster_path, "w500"));

  if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;

  const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${getBestEnglishTitle(item)} ${item.release_year || ""} official trailer`.trim())}`;

  if (images.length === 1) {
    container.innerHTML = `
      <div class="trailer-fallback" style="background-image:linear-gradient(to top,#090d16,rgba(9,13,22,0.28)),url('${images[0]}')">
        <a class="btn btn-sm btn-glass trailer-yt-search-link" href="${escapeHtml(ytSearchUrl)}" target="_blank" rel="noopener noreferrer">🔍 חפש טריילר ב-YouTube ↗</a>
      </div>
    `;
    return;
  }

  let idx = 0;
  container.innerHTML = `
    <div class="trailer-slideshow">
      <img id="sceneSlideImg" class="trailer-slide-img" src="${images[0]}" alt="${escapeHtml(item.title)}" />
      <div class="trailer-slide-gradient"></div>
      <div class="trailer-slide-controls">
        <button type="button" class="slide-nav-btn" id="btnSlidePrev" aria-label="תמונה קודמת">‹</button>
        <span id="sceneSlideCounter" class="badge">🎞️ הצצה מתוך הכותר (1/${images.length})</span>
        <button type="button" class="slide-nav-btn" id="btnSlideNext" aria-label="תמונה הבאה">›</button>
        <a class="btn btn-sm btn-glass" href="${escapeHtml(ytSearchUrl)}" target="_blank" rel="noopener noreferrer">🔍 חפש ב-YouTube ↗</a>
      </div>
    </div>
  `;

  const imgEl = container.querySelector("#sceneSlideImg");
  const cntEl = container.querySelector("#sceneSlideCounter");
  const showSlide = (nextIdx) => {
    idx = (nextIdx + images.length) % images.length;
    if (imgEl) imgEl.src = images[idx];
    if (cntEl) cntEl.textContent = `🎞️ הצצה מתוך הכותר (${idx + 1}/${images.length})`;
  };

  container.querySelector("#btnSlidePrev")?.addEventListener("click", () => showSlide(idx - 1));
  container.querySelector("#btnSlideNext")?.addEventListener("click", () => showSlide(idx + 1));

  const timer = setInterval(() => {
    if (!document.body.contains(container) || state.currentModalItem?.key !== item.key) {
      clearInterval(timer);
      return;
    }
    showSlide(idx + 1);
  }, 3600);
}

// 🎬 נגן טריילר חכם: YouTube (עברית/אנגלית) ראשון + טעינת כל הפלטפורמות החיצוניות ברקע למעבר בלחיצה אחת
async function mountSmartTrailerPlayer(container, item) {
  if (!container || !item) return;

  modalVideoState = {
    itemKey: item.key,
    ytQueue: [],
    ytIdx: 0,
    altQueue: [],
    altIdx: -1,
    activeMode: "youtube",
    ytExpanded: false,
    altExpanded: false
  };

  if (item.trailer_key) {
    modalVideoState.ytQueue.push({ kind: "youtube", key: item.trailer_key, label: "טריילר ראשי (YouTube)" });
    playYoutubeAt(container, item, 0);
    // טוען ברקע את שאר סרטוני YouTube + הפלטפורמות החיצוניות כדי שכל לחיצה תגיב מיידית
    Promise.all([expandYoutubeQueue(item), expandNonYoutubePlatforms(item)]).then(() => {
      if (state.currentModalItem?.key === item.key) updateTrailerActionBar(item);
    });
    return;
  }

  await expandYoutubeQueue(item);
  if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;

  if (modalVideoState.ytQueue.length > 0) {
    playYoutubeAt(container, item, 0);
    expandNonYoutubePlatforms(item).then(() => {
      if (state.currentModalItem?.key === item.key) updateTrailerActionBar(item);
    });
    return;
  }

  // אם אין בכלל ב-YouTube — עובר אוטומטית לפלטפורמה החיצונית המאומתת הראשונה
  await expandNonYoutubePlatforms(item);
  if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;
  if (modalVideoState.altQueue.length > 0) {
    playAltPlatformAt(container, item, 0);
  }
}
async function enrichMediaItem(raw) {
  if (!state.settings.tmdbKey.trim()) {
    const key = raw.key || itemKey(raw.media_type, raw.id);
    const existing = state.library[key];
    let itemOut = { ...raw, key, enriched: true };

    // העשרה חינמית מלאה ללא מפתח (TVMaze לשחקנים/עונות/קישור רשמי + Wikidata לקישורים ישירים)
    if (navigator.onLine) {
      const enName = getBestEnglishTitle(itemOut) || itemOut.title || "";
      const [translatedOverview, tvmExtra, directLinks] = await Promise.all([
        needsTranslation(itemOut.overview, state.settings.lang)
          ? translateTextSmart(itemOut.overview, state.settings.lang, itemOut.title)
          : Promise.resolve(itemOut.overview || ""),
        itemOut._tvmazeId
          ? fetchJsonWithTimeout(`https://api.tvmaze.com/shows/${itemOut._tvmazeId}?embed[]=cast&embed[]=seasons`, {}, 2800)
          : Promise.resolve(null),
        !itemOut.direct_links
          ? fetchStreamingDirectLinks(itemOut.wikidata_id || "", itemOut.imdb_id || "", itemOut.media_type, enName, itemOut.release_year || "", itemOut.providers || [], itemOut._officialSite || "")
          : Promise.resolve(itemOut.direct_links)
      ]);
      itemOut.overview = translatedOverview || itemOut.overview || "";
      itemOut.direct_links = { ...(itemOut.direct_links || {}), ...(directLinks || {}) };

      if (tvmExtra) {
        const seasons = (tvmExtra._embedded?.seasons || []).filter(s => Number(s.number) > 0);
        if (seasons.length > 0) {
          itemOut.number_of_seasons = seasons.length;
          itemOut.seasons_meta = seasons.map(s => ({
            season_number: Number(s.number),
            name: s.name || `עונה ${s.number}`,
            episode_count: Number(s.episodeOrder || 10)
          }));
          if (!itemOut.number_of_episodes) {
            itemOut.number_of_episodes = itemOut.seasons_meta.reduce((sum, s) => sum + s.episode_count, 0);
          }
        }
        const cast = (tvmExtra._embedded?.cast || []).slice(0, 12).map(c => ({
          id: null,
          name: c.person?.name || "",
          character: c.character?.name || "",
          profile: (c.person?.image?.medium || "").replace(/^http:\/\//i, "https://")
        })).filter(c => c.name);
        if (cast.length > 0) itemOut.cast = cast;
        if (tvmExtra.officialSite) {
          const pKey = mapUrlToPlatformKey(tvmExtra.officialSite);
          if (pKey && !itemOut.direct_links[pKey]) itemOut.direct_links[pKey] = tvmExtra.officialSite;
        }
      }
    }

    return {
      ...itemOut,
      category: existing?.category ?? itemOut.category ?? null,
      tracked: Boolean(existing?.tracked),
      trackMeta: existing?.trackMeta || null,
      userRating: existing?.userRating ?? null,
      notes: existing?.notes || "",
      links: existing?.links || [],
      watchedEpisodes: existing?.watchedEpisodes || {},
      lastWatchedEp: existing?.lastWatchedEp || ""
    };
  }
  const type = raw.media_type === "tv" ? "tv" : "movie";
  const key = itemKey(type, raw.id);
  const existing = state.library[key];
  const eCacheKey = `${key}_${state.settings.lang}_${state.settings.region}_${Boolean(state.settings.mdblistKey)}_${Boolean(state.settings.omdbKey)}`;

  const cachedRich = cacheGet(enrichMemCache, eCacheKey, 30 * 60 * 1000);
  if (cachedRich) {
    return {
      ...cachedRich,
      category: existing?.category ?? cachedRich.category ?? null,
      tracked: Boolean(existing?.tracked),
      trackMeta: existing?.trackMeta || null,
      userRating: existing?.userRating ?? null,
      notes: existing?.notes || "",
      links: existing?.links || [],
      watchedEpisodes: existing?.watchedEpisodes || {},
      lastWatchedEp: existing?.lastWatchedEp || "",
      matchScore: raw.matchScore || cachedRich.matchScore || null,
      createdAt: existing?.createdAt || cachedRich.createdAt,
      updatedAt: existing?.updatedAt || cachedRich.updatedAt
    };
  }

  try {
    const detail = await tmdbFetch(`/${type}/${raw.id}`, {
      append_to_response: "videos,credits,watch/providers,external_ids,translations"
    });

    const enTranslations = (detail.translations?.translations || []).filter(tr => tr.iso_639_1 === "en");
    const bestEnTrans = enTranslations.find(tr => tr.iso_3166_1 === "US" && (tr.data?.title || tr.data?.name))
      || enTranslations.find(tr => tr.data?.title || tr.data?.name)
      || enTranslations[0]
      || {};
    const enTrans = bestEnTrans.data || {};
    const initialLabels=tmdbTitleLabels(detail,tmdbLang());
    if(String(detail.id)===String(raw.id))rememberCatalogTitles({...raw,media_type:type},initialLabels);
    const initialEnTitle = (
      (detail.original_language === "en" ? (detail.original_title || detail.original_name) : "") ||
      enTrans.title || enTrans.name || ""
    ).trim();

    let enFallback = null;
    const localizedTrailer = pickBestTrailer(detail.videos?.results || []);
    if (!localizedTrailer || !detail.overview || !initialLabels.en) {
      enFallback = await tmdbFetch(`/${type}/${raw.id}`, {
        language: "en-US",
        append_to_response: "videos"
      }).catch(() => null);
    }

    if(enFallback&&String(enFallback.id)===String(raw.id))rememberCatalogTitles({...raw,media_type:type},tmdbTitleLabels(enFallback,"en-US"));
    const bestTrailer = localizedTrailer || pickBestTrailer(enFallback?.videos?.results || []);
    const bestVimeo = pickBestVimeoTrailer(detail.videos?.results || []) || pickBestVimeoTrailer(enFallback?.videos?.results || []);
    const region = state.settings.region || "IL";
    const provBlock = detail["watch/providers"]?.results?.[region] || detail["watch/providers"]?.results?.US || {};
    const flatrate = provBlock.flatrate || provBlock.free || provBlock.ads || [];
    const providers = flatrate.slice(0, 5).map(p => ({
      name: p.provider_name,
      logo: p.logo_path ? posterUrl(p.logo_path, "w92") : ""
    }));

    let collectionCount = 1;
    let collectionId = null;
    let collectionName = "";
    let totalRuntimeMins = 0;

    if (type === "tv") {
      const avgEp = (detail.episode_run_time && detail.episode_run_time[0]) ||
                    (detail.last_episode_to_air?.runtime) || 45;
      totalRuntimeMins = (detail.number_of_episodes || 10) * avgEp;
    } else {
      const baseRuntime = detail.runtime || 115;
      totalRuntimeMins = baseRuntime;
      if (detail.belongs_to_collection?.id) {
        collectionId = detail.belongs_to_collection.id;
        collectionName = detail.belongs_to_collection.name || "";
        const col = await tmdbFetch(`/collection/${collectionId}`).catch(() => null);
        if (col && Array.isArray(col.parts) && col.parts.length > 0) {
          collectionCount = col.parts.length;
          if (col.name) collectionName = col.name;
          totalRuntimeMins = collectionCount * baseRuntime;
        }
      }
    }

    // שליפה מקבילית מהירה מכל המקורות האמינים (MDBList / OMDb / TVMaze / MyAnimeList / Wikidata לקישורים ישירים)
    const imdbId = detail.external_ids?.imdb_id || detail.imdb_id || "";
    const wikidataId = detail.external_ids?.wikidata_id || "";
    const releaseYear = (detail.release_date || detail.first_air_date || "").slice(0, 4);
    const isOngoingTv = type === "tv" && ["Returning Series", "In Production", "Planned"].includes(detail.status);
    const isJapaneseAnime = (detail.genres || []).some(g => g.id === 16) &&
      (detail.original_language === "ja" || (detail.origin_country || []).includes("JP"));

    const rawOverview = detail.overview || enFallback?.overview || enTrans.overview || "";
    const enTitle = (
      initialEnTitle ||
      enFallback?.title || enFallback?.name ||
      raw.original_title || raw.original_name || detail.title || detail.name || ""
    ).trim();

    const publicRatingsPromise = (async () => {
      const mdb = await fetchMdbListRatings(type, detail.id, imdbId);
      const needsOmdb = !mdb || ["imdb", "rt", "mc"].some(key => getPublicRating({ ratings: mdb }, key) === null);
      return [mdb, needsOmdb ? await fetchOmdbRatings(imdbId || mdb?.imdbId) : null];
    })();
    const [[mdblist, omdb], tvMazeNext, malData, finalOverview, directLinks] = await Promise.all([
      publicRatingsPromise,
      isOngoingTv ? fetchTvMazeNextEpisode(imdbId, enTitle || detail.original_name || detail.name) : Promise.resolve(null),
      isJapaneseAnime ? fetchJikanMalRating(enTitle || detail.original_title || detail.original_name) : Promise.resolve({ score: "", url: "" }),
      needsTranslation(rawOverview, state.settings.lang)
        ? translateTextSmart(rawOverview, state.settings.lang, detail.title || detail.name || enTitle)
        : Promise.resolve(rawOverview),
      fetchStreamingDirectLinks(wikidataId, imdbId, type, enTitle, releaseYear, providers, detail.homepage || "")
    ]);

    const finalImdbId = imdbId || mdblist?.imdbId || "";
    const ratings = {
      tmdb: detail.vote_average ? detail.vote_average.toFixed(1) : "",
      imdb: getPublicRating({ ratings: mdblist }, "imdb") !== null ? mdblist.imdb : omdb?.imdb || "",
      imdbId: finalImdbId,
      imdbUrl: mdblist?.imdbUrl || "",
      rt: getPublicRating({ ratings: mdblist }, "rt") !== null ? mdblist.rt : omdb?.rt || "",
      rtUrl: mdblist?.rtUrl || "",
      rta: mdblist?.rta || "",
      mc: getPublicRating({ ratings: mdblist }, "mc") !== null ? mdblist.mc : omdb?.mc || "",
      mcUrl: mdblist?.mcUrl || "",
      lb: mdblist?.lb || "",
      lbUrl: mdblist?.lbUrl || "",
      trakt: mdblist?.trakt || "",
      traktId: mdblist?.traktId || "",
      traktUrl: mdblist?.traktUrl || "",
      mal: malData?.score || mdblist?.mal || "",
      malId: mdblist?.malId || "",
      malUrl: malData?.url || ""
    };
    const unified = computeUnifiedScore(ratings);
    if (unified) {
      ratings.unified = unified.score;
      ratings.sourcesCount = unified.sources;
    }

    const nextEp = tvMazeNext || (detail.next_episode_to_air ? {
      air_date: detail.next_episode_to_air.air_date,
      season_number: detail.next_episode_to_air.season_number,
      episode_number: detail.next_episode_to_air.episode_number,
      name: detail.next_episode_to_air.name
    } : null);

    const enrichedObj = {
      key,
      id: detail.id,
      media_type: type,
      imdb_id: finalImdbId,
      wikidata_id: wikidataId,
      direct_links: directLinks || {},
      en_title: enTitle,
      watch_link: provBlock.link || "",
      title: detail.title || detail.name || raw.title || raw.name,
      original_title: detail.original_title || detail.original_name || "",
      poster_path: detail.poster_path ? posterUrl(detail.poster_path, "w500") : posterUrl(raw.poster_path),
      backdrop_path: detail.backdrop_path ? posterUrl(detail.backdrop_path, "w780") : "",
      overview: finalOverview || rawOverview,
      release_year: (detail.release_date || detail.first_air_date || "").slice(0, 4),
      genres: (detail.genres || []).map(g => ({ id: g.id, name: g.name })),
      vote_average: Number((detail.vote_average || 0).toFixed(1)),
      original_language: detail.original_language || raw.original_language || "",
      origin_country: searchOriginCountries(detail).length ? searchOriginCountries(detail) : searchOriginCountries(raw),
      ratings,
      status: detail.status || (type === "movie" ? "Released" : "Ended"),
      next_episode_to_air: nextEp,
      number_of_seasons: detail.number_of_seasons || 0,
      number_of_episodes: detail.number_of_episodes || 0,
      seasons_meta: (detail.seasons || []).filter(s => s.season_number > 0).map(s => ({
        season_number: s.season_number,
        name: s.name,
        episode_count: s.episode_count
      })),
      collection_id: collectionId,
      collection_name: collectionName,
      collection_count: collectionCount,
      total_runtime_mins: totalRuntimeMins,
      providers,
      trailer_key: bestTrailer?.key || "",
      vimeo_key: bestVimeo?.key || "",
      cast: (detail.credits?.cast || []).slice(0, 14).map(c => ({
        id: c.id || null,
        name: c.name,
        character: c.character || "",
        profile: c.profile_path ? posterUrl(c.profile_path, "w185") : ""
      })),
      category: existing?.category || null,
      tracked: Boolean(existing?.tracked),
      trackMeta: existing?.trackMeta || null,
      userRating: existing?.userRating || null,
      notes: existing?.notes || "",
      links: existing?.links || [],
      watchedEpisodes: existing?.watchedEpisodes || {},
      lastWatchedEp: existing?.lastWatchedEp || "",
      matchScore: raw.matchScore || null,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      enriched: true
    };
    cacheSet(enrichMemCache, eCacheKey, enrichedObj, 200);
    return enrichedObj;
  } catch (err) {
    console.warn("Enrich fallback:", err);
    return {
      key,
      id: raw.id,
      media_type: type,
      title: raw.title || raw.name || "Untitled",
      poster_path: posterUrl(raw.poster_path),
      backdrop_path: posterUrl(raw.backdrop_path, "w780"),
      overview: raw.overview || "",
      release_year: (raw.release_date || raw.first_air_date || "").slice(0, 4),
      genres: raw.genres || [],
      original_language: raw.original_language || "",
      origin_country: searchOriginCountries(raw),
      vote_average: Number((raw.vote_average || 0).toFixed(1)),
      ratings: { tmdb: raw.vote_average ? Number(raw.vote_average).toFixed(1) : "" },
      status: type === "movie" ? "Released" : "Ended",
      total_runtime_mins: type === "movie" ? 115 : 480,
      providers: [],
      cast: [],
      userRating: existing?.userRating || null,
      notes: existing?.notes || "",
      links: existing?.links || [],
      watchedEpisodes: existing?.watchedEpisodes || {},
      lastWatchedEp: existing?.lastWatchedEp || "",
      enriched: true
    };
  }
}

// =========================================================================
// 🎯 מנוע למידת טעם מדויק (90% מותאם לטעם, ז'אנרים, שחקנים ועשור מועדף — ללא ישנים אקראיים)
// =========================================================================
const ANIMATION_GENRE_ID = 16;

function isAnimatedItem(raw) {
  const gIds = raw.genre_ids || (raw.genres || []).map(g => g.id);
  return gIds.includes(ANIMATION_GENRE_ID);
}

function mapGenresForMediaType(ids, mediaType) {
  const mapped = new Set();
  ids.forEach(id => {
    if (mediaType === "tv") {
      if (id === 28 || id === 12) mapped.add(10759);
      else if (id === 878 || id === 14) mapped.add(10765);
      else if (id === 10752) mapped.add(10768);
      else if (id !== 27 && id !== 53 && id !== 36) mapped.add(id);
    } else {
      if (id === 10759) { mapped.add(28); mapped.add(12); }
      else if (id === 10765) { mapped.add(878); mapped.add(14); }
      else if (id === 10768) mapped.add(10752);
      else mapped.add(id);
    }
  });
  return Array.from(mapped);
}

function buildTasteProfile() {
  const rawGenreScores = {};
  const genreScores = {};
  const genreNames = {};
  const castScores = {};
  const positiveItems = [];
  const positiveYears = [];
  const negativeYears = [];
  let oldPositiveCount = 0;
  let oldNegativeCount = 0;
  let likedRatingSum = 0, likedRatingCount = 0;
  const nowTs = Date.now();

  Object.values(state.library).forEach(item => {
    let weight = 0;
    const ur = Number(item.userRating || 0);
    if (ur >= 1 && ur <= 10) {
      if (ur >= 9) weight = 4.6;
      else if (ur >= 7) weight = 2.8;
      else if (ur >= 5) weight = 0.2;
      else if (ur >= 3) weight = -2.8;
      else weight = -4.6;
    } else if (item.category === "like") weight = 3.2;
    else if (item.category === "watched") {
      const eps = Object.keys(item.watchedEpisodes || {}).length;
      weight = eps >= 5 ? 3.4 : 2.3;
    } else if (item.category === "nope") weight = -2.6;
    else if (item.category === "hide") weight = -4.5;

    // Slight recency boost so newly learned preferences adapt faster
    const itemTs = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
    if (itemTs && nowTs - itemTs < 30 * 86400000 && weight !== 0) {
      weight *= 1.15;
    }

    const yr = Number(item.release_year);
    if (weight > 0) {
      positiveItems.push({ ...item, _prefWeight: weight });
      if (yr >= 1950 && yr <= 2035) {
        positiveYears.push(yr);
        if (yr < 2010) oldPositiveCount++;
      }
      if (item.vote_average > 0) { likedRatingSum += Number(item.vote_average); likedRatingCount++; }
      (item.cast || []).slice(0, 5).forEach(c => {
        if (c.id) castScores[c.id] = (castScores[c.id] || 0) + weight;
      });
    } else if (weight < 0 && yr >= 1950 && yr <= 2035) {
      negativeYears.push(yr);
      if (yr < 2010) oldNegativeCount++;
    }

    (item.genres || []).forEach(g => {
      rawGenreScores[g.id] = (rawGenreScores[g.id] || 0) + weight;
      genreNames[g.id] = g.name;
    });
  });

  // ריסון לוגריתמי: מונע מז'אנר אחד (כמו אנימציה) להשתלט על כל הניקוד
  Object.entries(rawGenreScores).forEach(([id, raw]) => {
    const damped = Math.sign(raw) * Math.min(7.0, Math.log2(1 + Math.abs(raw)) * 2.2);
    genreScores[id] = Number(id) === ANIMATION_GENRE_ID ? damped * 0.72 : damped;
  });

  const allGenres = Object.entries(genreScores).map(([id, score]) => ({
    id: Number(id),
    name: genreNames[id] || "",
    score
  }));

  const positiveGenres = allGenres.filter(g => g.score > 0).sort((a, b) => b.score - a.score);
  const liveActionGenres = positiveGenres.filter(g => g.id !== ANIMATION_GENRE_ID);
  const negativeGenres = allGenres.filter(g => g.score <= -2.2).sort((a, b) => a.score - b.score);

  // חישוב חכם של העשור המינימלי לפי ההיסטוריה שלך (ברירת מחדל: מודרני מ-2014 ומעלה!)
  const currentYear = new Date().getFullYear();
  const maxFloorYear = Math.max(2016, currentYear - 4);
  const likesClassics = oldPositiveCount >= 3 || (positiveYears.length >= 4 && oldPositiveCount / positiveYears.length >= 0.28);
  let minPreferredYear = 2014;
  let avgYear = Math.max(2020, currentYear - 5);
  if (positiveYears.length > 0) {
    positiveYears.sort((a, b) => a - b);
    avgYear = Math.round(positiveYears.reduce((a, b) => a + b, 0) / positiveYears.length);
    const p25 = positiveYears[Math.floor(positiveYears.length * 0.25)] || 2014;
    minPreferredYear = Math.max(likesClassics ? 1995 : 2008, Math.min(maxFloorYear, p25 - (likesClassics ? 4 : 2)));
    if (!likesClassics && oldNegativeCount >= 2) {
      minPreferredYear = Math.max(minPreferredYear, 2014);
    }
  }

  // מיון זרעים: קודם תכנים עם דירוג אישי גבוה ו-LIKE אחרונים
  positiveItems.sort((a, b) =>
    (b._prefWeight - a._prefWeight) ||
    (new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
  );

  const topCastIds = Object.entries(castScores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id]) => Number(id));

  const likesAnimation = (genreScores[ANIMATION_GENRE_ID] || 0) >= 1.5;

  return {
    genreScores,
    positiveGenres,
    liveActionGenres,
    negativeGenres,
    positiveItems,
    liveSeeds: positiveItems.filter(it => !isAnimatedItem(it)),
    animSeeds: positiveItems.filter(it => isAnimatedItem(it)),
    topCastIds,
    likesAnimation,
    likesClassics,
    minPreferredYear,
    avgYear,
    avgRating: likedRatingCount ? (likedRatingSum / likedRatingCount) : 7.2
  };
}

function getTopUserGenres() {
  return buildTasteProfile().positiveGenres;
}

function scoreCandidateForUser(raw, profile) {
  let score = 0;
  const gIds = raw.genre_ids || (raw.genres || []).map(g => g.id);

  let posHits = 0;
  let negHits = 0;
  gIds.forEach(gid => {
    const aff = profile.genreScores[gid] || 0;
    if (aff > 0) { score += aff * 1.9; posHits++; }
    else if (aff < 0) { score += aff * 3.0; negHits++; }
  });

  if (posHits >= 2) score += 3.2;
  if (raw._bucket === "seed") score += 7.5;
  else if (raw._bucket === "actor") score += 5.0;
  else if (raw._bucket === "taste") score += 3.8;
  else if (raw._bucket === "gem") score += 3.0;

  const rating = Number(raw.vote_average) || 6.5;
  const votes = Number(raw.vote_count) || 0;
  score += (rating - 6.3) * 2.4;
  if (votes < 120) score -= 5.5;
  else if (votes >= 500) score += 1.6;

  // התאמת תקופה — מונע סרטים ישנים שלא תואמים לטעם המשתמש (למעט יצירות מופת נדירות או אוהבי קלאסיקות)
  const yr = Number((raw.release_date || raw.first_air_date || "").slice(0, 4));
  if (yr) {
    if (yr >= profile.minPreferredYear) {
      score += 2.8;
      if (Math.abs(yr - profile.avgYear) <= 6) score += 1.8;
    } else if (profile.likesClassics) {
      score += yr >= profile.minPreferredYear - 8 ? 0.4 : -2.0;
    } else if (rating >= 8.4 && votes >= 5000 && yr >= profile.minPreferredYear - 10) {
      score -= 3.5; // יצירת מופת נדירה בלבד
    } else {
      const yearsOld = Math.max(1, profile.minPreferredYear - yr);
      score -= Math.min(18, 6.5 + yearsOld * 0.55); // מרחיק סרטים ישנים שאינם בטעם המשתמש
    }
  }

  if (negHits > 0 && raw._bucket !== "seed") score -= 6.0;

  score += Math.random() * 1.6;
  const matchPct = Math.max(70, Math.min(99, Math.round(74 + score * 1.25)));
  return { rawScore: score, matchScore: matchPct };
}

function selectDiverseBatch(candidates, limit = 10) {
  const sorted = candidates.slice().sort((a, b) => b._rawScore - a._rawScore);
  const picked = [];
  const usedKeys = new Set();
  const primaryGenreCounts = {};
  const bucketCounts = { seed: 0, taste: 0, gem: 0, actor: 0, explore: 0 };
  let animCount = 0;

  const profile = buildTasteProfile();
  const maxAnim = profile.likesAnimation ? 2 : 1;
  // 9 מתוך 10 כרטיסים ישירות מהטעם האישי שלך (seed + taste + gem + actor) ומקסימום 1 לגילוי
  const maxPerBucket = { seed: 5, taste: 4, gem: 2, actor: 2, explore: 1 };

  const tryPick = (strict) => {
    for (const item of sorted) {
      if (picked.length >= limit) break;
      const k = itemKey(item.media_type, item.id);
      if (usedKeys.has(k)) continue;

      const anim = isAnimatedItem(item);
      const b = item._bucket || "taste";
      const gIds = item.genre_ids || [];
      const mainGenre = gIds.find(g => g !== ANIMATION_GENRE_ID) || gIds[0] || 0;

      if (strict) {
        if (anim && animCount >= maxAnim) continue;
        if ((bucketCounts[b] || 0) >= (maxPerBucket[b] || 4)) continue;
        if (mainGenre && (primaryGenreCounts[mainGenre] || 0) >= 4) continue;
      } else {
        if (anim && animCount >= Math.max(2, maxAnim)) continue;
      }

      picked.push(item);
      usedKeys.add(k);
      if (anim) animCount++;
      bucketCounts[b] = (bucketCounts[b] || 0) + 1;
      if (mainGenre) primaryGenreCounts[mainGenre] = (primaryGenreCounts[mainGenre] || 0) + 1;
    }
  };

  tryPick(true);
  if (picked.length < limit) tryPick(false);
  if (picked.length < limit) {
    for (const item of sorted) {
      if (picked.length >= limit) break;
      const k = itemKey(item.media_type, item.id);
      if (!usedKeys.has(k)) { picked.push(item); usedKeys.add(k); }
    }
  }

  // סידור מחדש כך שלא יופיעו 2 מצוירים ברצף
  const liveList = picked.filter(i => !isAnimatedItem(i));
  const animList = picked.filter(i => isAnimatedItem(i));
  const ordered = [];
  while (liveList.length || animList.length) {
    if (liveList.length) ordered.push(liveList.shift());
    if (liveList.length) ordered.push(liveList.shift());
    if (liveList.length) ordered.push(liveList.shift());
    if (animList.length) ordered.push(animList.shift());
  }
  return ordered;
}

function renderDemoFinishedCard() {
  const stack = document.getElementById("cardStack");
  stack.innerHTML = `
    <div class="glass" style="height:100%;border-radius:26px;padding:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px;">
      <div style="font-size:3rem;">🎬✨</div>
      <h3>סיימת את כל פריטי ההדגמה!</h3>
      <p class="muted-text">כדי לפתוח פיד אינסופי אמיתי של מאות אלפי סרטים וסדרות מותאמים אישית לטעם שלך — הזן מפתח TMDB חינמי במסך "חשבון".</p>
      <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener noreferrer" class="btn btn-accent">🔗 השג מפתח TMDB חינמי ↗</a>
      <button id="btnGoEnterTmdb" class="btn btn-primary">⚙️ הדבק מפתח במסך חשבון</button>
    </div>
  `;
  document.getElementById("btnGoEnterTmdb")?.addEventListener("click", () => {
    switchView("account");
    const inp = document.getElementById("inputTmdbKey");
    if (inp) {
      inp.scrollIntoView({ behavior: "smooth", block: "center" });
      inp.focus();
      inp.classList.add("input-highlight");
      setTimeout(() => inp.classList.remove("input-highlight"), 3000);
    }
  });
}

async function refillDeckIfNeeded() {
  if (state.isLoadingDeck || state.deck.length >= 6) return;
  state.isLoadingDeck = true;
  setGlobalBusy(true);
  document.getElementById("deckLoader").classList.toggle("hidden", state.deck.length > 0);
  try {
    const tmdbKey = state.settings.tmdbKey.trim();
    document.getElementById("apiNoticeBanner").classList.toggle("hidden", Boolean(tmdbKey));

    if (!tmdbKey) {
      const inDeckKeys = new Set(state.deck.map(d => itemKey(d.media_type, d.id)));
      const pool = getActiveStarterCatalog().filter(x => {
        const k = itemKey(x.media_type, x.id);
        return (state.deckType === "all" || x.media_type === state.deckType) &&
               !state.library[k] && !inDeckKeys.has(k);
      });
      if (pool.length === 0 && state.deck.length === 0) {
        state.demoExhausted = true;
        renderDemoFinishedCard();
        return;
      }
      state.demoExhausted = false;
      pool.forEach(item => state.deck.push({ ...item, key: itemKey(item.media_type, item.id), enriched: true }));
      renderDeck();
      return;
    }

    state.demoExhausted = false;
    const profile = buildTasteProfile();
    const negIds = profile.negativeGenres.slice(0, 4).map(g => g.id);
    const withoutNeg = negIds.join(",");
    const withoutAnimAndNeg = Array.from(new Set([...negIds, ANIMATION_GENRE_ID])).join(",");
    const minDate = `${profile.minPreferredYear}-01-01`;
    const inDeckKeys = new Set(state.deck.map(d => itemKey(d.media_type, d.id)));
    const freshCandidates = [];
    const batchSeen = new Set();

    const wantMovie = state.deckType === "all" || state.deckType === "movie";
    const wantTv = state.deckType === "all" || state.deckType === "tv";

    const pickSeed = (list) => {
      const eligible = list.filter(s => state.deckType === "all" || s.media_type === state.deckType);
      if (!eligible.length) return null;
      let seed = eligible.find(s => !state.usedSeedKeys.has(s.key));
      if (!seed) {
        eligible.forEach(s => state.usedSeedKeys.delete(s.key));
        seed = eligible[Math.floor(Math.random() * Math.min(eligible.length, 8))];
      }
      if (seed) state.usedSeedKeys.add(seed.key);
      return seed;
    };

    for (let attempt = 0; attempt < 4 && freshCandidates.length < 22; attempt++) {
      const page = ((state.discoverPage - 1) % 60) + 1;
      state.discoverPage++;

      const requests = [];
      const discoverPage = Math.min(20, ((page - 1) % 15) + 1);
      const liveGenresRaw = profile.liveActionGenres.slice(0, 4).map(g => g.id);

      // 1) המקור הכי מדויק: המלצות ישירות (Collaborative Filtering) מתוך 2-3 תכנים שבאמת אהבת!
      const s1 = pickSeed(profile.liveSeeds);
      const s2 = pickSeed(profile.liveSeeds);
      const sAnim = (profile.likesAnimation && attempt === 0) ? pickSeed(profile.animSeeds) : null;
      [s1, s2, sAnim].filter(Boolean).forEach((seed, idx) => {
        requests.push(
          tmdbFetch(`/${seed.media_type}/${seed.id}/recommendations`, { page: 1 })
            .then(r => (r?.results || []).slice(0, 10).map(x => ({ ...x, media_type: seed.media_type, _bucket: "seed" })))
            .catch(() => [])
        );
        if (idx === 0) {
          requests.push(
            tmdbFetch(`/${seed.media_type}/${seed.id}/recommendations`, { page: 2 })
              .then(r => (r?.results || []).slice(0, 8).map(x => ({ ...x, media_type: seed.media_type, _bucket: "seed" })))
              .catch(() => [])
          );
        }
      });

      // 2) גילוי ממוקד בדיוק בז'אנרים המובילים שלך + בתקופה המודרנית שאתה אוהב (בלי ישנים אקראיים!)
      if (wantMovie) {
        const mTop = mapGenresForMediaType(liveGenresRaw, "movie");
        const mPair = mTop.length >= 2
          ? `${mTop[attempt % mTop.length]},${mTop[(attempt + 1) % mTop.length]}`
          : (mTop[0] ? String(mTop[0]) : "");
        const mOr = mTop.slice(0, 3).join("|");

        requests.push(
          tmdbFetch("/discover/movie", {
            sort_by: attempt % 2 === 0 ? "popularity.desc" : "vote_average.desc",
            "primary_release_date.gte": minDate,
            "vote_count.gte": 280,
            "vote_average.gte": 6.8,
            with_genres: mPair || mOr,
            without_genres: withoutAnimAndNeg,
            page: discoverPage
          }).then(r => (r?.results || []).map(x => ({ ...x, media_type: "movie", _bucket: "taste" }))).catch(() => [])
        );

        // 3) פנינים איכותיות לא-מיינסטרים אבל עדיין בז'אנרים שלך ומודרניות!
        requests.push(
          tmdbFetch("/discover/movie", {
            sort_by: "vote_average.desc",
            "primary_release_date.gte": `${Math.max(2012, profile.minPreferredYear)}-01-01`,
            "vote_count.gte": 140,
            "vote_count.lte": 2200,
            "vote_average.gte": 7.2,
            with_genres: mOr,
            without_genres: withoutAnimAndNeg,
            page: ((page + attempt) % 10) + 1
          }).then(r => (r?.results || []).slice(0, 8).map(x => ({ ...x, media_type: "movie", _bucket: "gem" }))).catch(() => [])
        );
      }

      if (wantTv) {
        const tvTop = mapGenresForMediaType(liveGenresRaw, "tv");
        const tvPair = tvTop.length >= 2
          ? `${tvTop[attempt % tvTop.length]},${tvTop[(attempt + 1) % tvTop.length]}`
          : (tvTop[0] ? String(tvTop[0]) : "");
        const tvOr = tvTop.slice(0, 3).join("|");

        requests.push(
          tmdbFetch("/discover/tv", {
            sort_by: attempt % 2 === 0 ? "popularity.desc" : "vote_average.desc",
            "first_air_date.gte": minDate,
            "vote_count.gte": 140,
            "vote_average.gte": 7.0,
            with_genres: tvPair || tvOr,
            without_genres: withoutAnimAndNeg,
            page: discoverPage
          }).then(r => (r?.results || []).map(x => ({ ...x, media_type: "tv", _bucket: "taste" }))).catch(() => [])
        );

        requests.push(
          tmdbFetch("/discover/tv", {
            sort_by: "vote_average.desc",
            "first_air_date.gte": `${Math.max(2014, profile.minPreferredYear)}-01-01`,
            "vote_count.gte": 80,
            "vote_count.lte": 1500,
            "vote_average.gte": 7.4,
            with_genres: tvOr,
            without_genres: withoutAnimAndNeg,
            page: ((page + attempt) % 10) + 1
          }).then(r => (r?.results || []).slice(0, 8).map(x => ({ ...x, media_type: "tv", _bucket: "gem" }))).catch(() => [])
        );
      }

      // 4) התאמה לפי שחקנים/שחקניות שאתה אוהב
      if (profile.topCastIds.length > 0 && attempt === 0) {
        const favActorId = profile.topCastIds[page % profile.topCastIds.length];
        const actorType = wantMovie ? "movie" : "tv";
        const actorDateKey = actorType === "tv" ? "first_air_date.gte" : "primary_release_date.gte";
        const actorParams = {
          with_people: String(favActorId),
          sort_by: "vote_average.desc",
          "vote_count.gte": 150,
          "vote_average.gte": 6.8,
          without_genres: withoutNeg,
          page: 1
        };
        if (!profile.likesClassics) actorParams[actorDateKey] = minDate;
        requests.push(
          tmdbFetch(`/discover/${actorType}`, actorParams)
            .then(r => (r?.results || []).slice(0, 6).map(x => ({ ...x, media_type: actorType, _bucket: "actor" }))).catch(() => [])
        );
      }

      // 5) אנימה/אנימציה מותאמת (רק אם לא נדחה ע"י המשתמש)
      if (!negIds.includes(ANIMATION_GENRE_ID) && profile.likesAnimation && attempt === 0) {
        const animType = wantTv ? "tv" : "movie";
        requests.push(
          tmdbFetch(`/discover/${animType}`, {
            sort_by: "vote_average.desc",
            "vote_count.gte": 200,
            "vote_average.gte": 7.6,
            [animType === "tv" ? "first_air_date.gte" : "primary_release_date.gte"]: minDate,
            with_genres: String(ANIMATION_GENRE_ID),
            without_genres: withoutNeg,
            page: (page % 10) + 1
          }).then(r => (r?.results || []).slice(0, 5).map(x => ({ ...x, media_type: animType, _bucket: "taste" }))).catch(() => [])
        );
      }

      // 6) רענון עדין (מקסימום 1 מתוך 10): להיט איכותי מודרני בלבד (2016+, ציון 7.6+)
      if (attempt === 0) {
        const expType = wantMovie && wantTv ? (page % 2 === 0 ? "movie" : "tv") : (wantTv ? "tv" : "movie");
        requests.push(
          tmdbFetch(`/discover/${expType}`, {
            sort_by: "vote_average.desc",
            [expType === "tv" ? "first_air_date.gte" : "primary_release_date.gte"]: "2016-01-01",
            "vote_count.gte": expType === "tv" ? 300 : 800,
            "vote_average.gte": 7.6,
            without_genres: withoutAnimAndNeg,
            page: (page % 8) + 1
          }).then(r => (r?.results || []).slice(0, 4).map(x => ({ ...x, media_type: expType, _bucket: "explore" }))).catch(() => [])
        );
      }

      const batches = await Promise.all(requests);
      const merged = batches.flat();

      for (const item of merged) {
        if (!item || !item.id || !item.poster_path) continue;
        const k = itemKey(item.media_type, item.id);
        if (state.library[k] || state.seenKeys.has(k) || inDeckKeys.has(k) || batchSeen.has(k)) continue;
        // סינון מוקדם של סרטים עתיקים אקראיים או דלי הצבעות שלא הגיעו מזרע ישיר
        const yr = Number((item.release_date || item.first_air_date || "").slice(0, 4));
        const votes = Number(item.vote_count) || 0;
        const avg = Number(item.vote_average) || 0;
        if (item._bucket !== "seed" && yr && yr < profile.minPreferredYear && !(avg >= 8.2 && votes >= 3000)) continue;
        if (item._bucket !== "seed" && votes < 60) continue;

        batchSeen.add(k);
        const scored = scoreCandidateForUser(item, profile);
        freshCandidates.push({ ...item, _rawScore: scored.rawScore, matchScore: scored.matchScore });
      }
    }

    const chosen = selectDiverseBatch(freshCandidates, 10);
    chosen.forEach(item => state.seenKeys.add(itemKey(item.media_type, item.id)));
    saveFeedMemory();

    if (chosen.length === 0) {
      showToast("לא נמצאו פריטים נוספים בעמוד זה — נסה שוב בעוד רגע", "info");
      return;
    }

    const firstBatch = await Promise.all(chosen.slice(0, 2).map(enrichMediaItem));
    state.deck.push(...firstBatch, ...chosen.slice(2));
    renderDeck();

    // העשרת שאר החפיסה אחת-אחת בזמן פנוי, עם עצירה בזמן גרירה — לא 8 העשרות במקביל
    // שמתחרות עם האנימציה על החוט הראשי והרשת.
    (async () => {
      for (const raw of chosen.slice(2)) {
        while (isCardBeingDragged()) await new Promise(r => setTimeout(r, 220));
        const rich = await enrichMediaItem(raw).catch(() => null);
        if (!rich) continue;
        const idx = state.deck.findIndex(d => d.id === raw.id && d.media_type === raw.media_type);
        if (idx !== -1) {
          state.deck[idx] = rich;
          if (idx <= 1) {
            const key = rich.key || itemKey(rich.media_type, rich.id);
            prebuiltCardCache.delete(key);
            if (idx === 0 && !isCardBeingDragged()) runWhenIdle(() => {
              if (!isCardBeingDragged() && state.deck[0] && (state.deck[0].key || itemKey(state.deck[0].media_type, state.deck[0].id)) === key) renderDeck();
            }, 900);
          }
        }
        await new Promise(r => setTimeout(r, 90));
      }
      schedulePrebuildNextCard();
    })();
  } catch (err) {
    console.error("Deck refill error:", err);
    showToast("שגיאה בטעינת המלצות מ-TMDB — בדוק חיבור או מפתח API", "error");
  } finally {
    state.isLoadingDeck = false;
    setGlobalBusy(false);
    document.getElementById("deckLoader").classList.add("hidden");
  }
}
// =========================================================================
// 🃏 רינדור כרטיס טינדר ופיזיקת החלקה ל-4 כיוונים
// =========================================================================
function buildCardInnerHtml(item) {
  const titleParts=displayTitleParts(item);
  const isTv = item.media_type === "tv";
  const isOngoing = isTv && ["Returning Series", "In Production", "Planned"].includes(item.status);
  const statusText = isTv ? (isOngoing ? `🟢 ${t("ongoing")}` : `🏁 ${t("ended")}`) : `🎬 ${t("released")}`;

  const hasUniverse = (!isTv && (item.collection_count > 1 || item.collection_id));
  const countText = isTv
    ? `📺 ${shownValue('count',item.number_of_seasons||'?', '', {slot:'series-season-total'})} ${copyCaption('unit-seasons',t('seasons'))} • ${shownValue('count',item.number_of_episodes||'?', '', {slot:'series-episode-total'})} ${copyCaption('unit-episodes',t('episodes'))}`
    : (hasUniverse
        ? `<button type="button" class="universe-link-btn" data-universe-btn="1" title="לחץ להצגת כל הסרטים והסדרות בעולם זה">🎞️ ${shownValue('count',item.collection_count||2,'',{slot:'franchise-count'})} ${copyCaption('movies-in-franchise',t("moviesInFranchise"))} ↗</button>`
        : `🎞️ ${t("standaloneMovie")}`);

  const nextEpBadge = (isOngoing && item.next_episode_to_air?.air_date)
    ? `<span class="badge badge-next-ep">📅 ${copyCaption('next-episode',t('nextEpisode'))}: ${shownValue('date',item.next_episode_to_air.air_date)}</span>`
    : "";

  const ratingsHtml = renderRatingsChipsHtml(item);

  const providersHtml = renderProvidersHtml(item, true);
  const genresHtml = renderGenresHtml(item, 4);
  return `
    <img class="card-poster-bg" data-title-poster src="${posterUrl(item.poster_path)}" alt="${escapeHtml(titleParts.primary)}" draggable="false" decoding="async" />
    <div class="card-gradient-overlay"></div>

    <!-- חותמות זוהרות ל-4 כיוונים -->
    <div class="swipe-stamp stamp-like">♥ LIKE</div>
    <div class="swipe-stamp stamp-nope">✕ NOPE</div>
    <div class="swipe-stamp stamp-watched">👁️ WATCHED</div>
    <div class="swipe-stamp stamp-hide">🚫 HIDE / NOT INTERESTING</div>

    <div class="card-top-bar">
      <div class="badge-cluster">
        <span class="badge ${isTv ? "badge-tv" : "badge-movie"}">${isTv ? t("series") : t("movie")}</span>
        ${item.matchScore ? `<span class="badge badge-match">🎯 ${shownValue('percent',item.matchScore)} ${copyCaption('match-label',state.settings.lang==='en'?'match':'התאמה')}</span>` : ""}
        ${item.release_year ? `<span class="badge">📅 ${shownValue('year',item.release_year)}</span>` : ""}
        <span class="badge ${isOngoing ? "badge-ongoing" : "badge-ended"}">${statusText}</span>
        ${nextEpBadge}
      </div>
    </div>

    <div class="card-bottom-info">
      <div class="card-big-title" data-title-primary>${titlePrimaryHtml(titleParts)}</div>
      ${englishLine(titleParts,'div','class="card-en-title" data-title-secondary')}
      <div class="card-ratings-row">${ratingsHtml}</div>
      ${(() => {
        const extraBits = [];
        const langCode = String(item.original_language || "").toLowerCase();
        if (/^[a-z]{2}$/.test(langCode)) {
          try {
            const dn = new Intl.DisplayNames([state.settings.lang === "en" ? "en" : "he"], { type: "language" });
            const langLabel = dn.of(langCode);
            if (langLabel) extraBits.push(`🌐 ${escapeHtml(langLabel)}`);
          } catch {}
        }
        const countries = Array.isArray(item.origin_country) ? item.origin_country.filter(Boolean).slice(0, 2) : [];
        if (countries.length) extraBits.push(escapeHtml(countries.join(", ")));
        const votes = Number(item.vote_count || 0);
        if (votes > 0) {
          const compactVotes = votes >= 1000 ? `${(votes / 1000).toFixed(votes >= 10000 ? 0 : 1)}K` : String(votes);
          extraBits.push(`👥 ${compactVotes}`);
        }
        return `
      <div class="card-meta-row">
        <span>${countText}</span>
        <span>⏱️ ${copyCaption('watch-duration-label',t('universeTime'))}: ${shownDuration(item.total_runtime_mins)}</span>
        ${extraBits.length ? `<span class="card-extra-meta">${extraBits.join(" • ")}</span>` : ""}
      </div>`;
      })()}
      <div class="card-providers-row">
        <strong>${t("watchOn")}:</strong> ${providersHtml}
      </div>
      <div class="card-genres-row">${genresHtml}</div>
      <p class="card-overview" dir="auto">${escapeHtml(item.overview || "")}</p>
      <div class="card-tap-hint">${t("tapForDetails")}</div>
    </div>
  `;
}

// פוסטרים נטענים פעם אחת בלבד ורק לכרטיסים הקרובים, בזמן פנוי — לא בכל החלקה מחדש.
const preloadedPosterUrls = new Set();
function preloadUpcomingPosters() {
  runWhenIdle(() => {
    if (isCardBeingDragged()) { preloadUpcomingPosters(); return; }
    state.deck.slice(0, 3).forEach((it, idx) => {
      if (!it?.poster_path) return;
      const url = posterUrl(it.poster_path);
      if (preloadedPosterUrls.has(url)) return;
      preloadedPosterUrls.add(url);
      if (preloadedPosterUrls.size > 120) {
        preloadedPosterUrls.delete(preloadedPosterUrls.values().next().value);
      }
      const img = new Image();
      img.decoding = "async";
      if ("fetchPriority" in img) img.fetchPriority = idx === 0 ? "high" : "low";
      img.src = url;
      // פענוח מוקדם רק לכרטיס הבא, כדי שהחלפת הכרטיס לא תיתקע על decode באמצע אנימציה.
      if (idx <= 1 && img.decode) img.decode().catch(() => {});
    });
  }, 900);
}

function createDeckCardElement(item, isTop) {
  const card = document.createElement("div");
  card.className = `tinder-card ${isTop ? "top-card" : "under-card"}`;
  card.dataset.key = item.key || itemKey(item.media_type, item.id);
  card.dataset.titleItem=titleKey(item);
  card.innerHTML = buildCardInnerHtml(item);
  const posterImg = card.querySelector(".card-poster-bg");
  if (posterImg && "fetchPriority" in posterImg) posterImg.fetchPriority = isTop ? "high" : "low";
  card.querySelectorAll(".genre-pill[data-genre-id]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openGenreDiscovery(
        Number(btn.getAttribute("data-genre-id")),
        btn.getAttribute("data-genre-name") || "",
        btn.getAttribute("data-genre-type") || "all"
      );
    });
  });
  card.querySelectorAll("[data-universe-btn]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openUniverseCollection(item);
    });
  });
  if (isTop) attachSwipeHandlers(card, item);
  ensureCatalogTitle(item).then(()=>{if(card.isConnected)updateTitleNodes(card,item);});

  // אם לכרטיס חסר תקציר בשפה המקומית — מושך גיבוי מ-TMDB באנגלית ומתרגם למקומו בצורה חלקה
  if (!String(item.overview || "").trim() && !item._overviewBackfilled && (state.settings.tmdbKey || "").trim() && /^\d+$/.test(String(item.id)) && (item.media_type === "movie" || item.media_type === "tv")) {
    item._overviewBackfilled = true;
    tmdbFetch(`/${item.media_type}/${item.id}`, { language: "en-US" }, 3200).then(async data => {
      const enOv = String(data?.overview || "").trim();
      if (!enOv || !card.isConnected) return;
      let finalOv = enOv;
      if (state.settings.lang === "he" && needsTranslation(enOv, "he")) {
        const tr = await translateTextSmart(enOv, "he", item.title).catch(() => "");
        if (tr) finalOv = tr;
      }
      item.overview = finalOv;
      if (state.library[item.key] && !state.library[item.key].overview) {
        state.library[item.key].overview = finalOv;
      }
      const ovEl = card.querySelector(".card-overview");
      if (ovEl && card.isConnected) ovEl.textContent = finalOv;
    }).catch(() => {});
  } else if (needsTranslation(item.overview, state.settings.lang)) {
    // אם לכרטיס שמגיע מהרקע עדיין יש תקציר בשפה אחרת — מתרגם ומעדכן חלק במקום
    translateTextSmart(item.overview, state.settings.lang, item.title).then(tr => {
      if (tr && tr !== item.overview) {
        item.overview = tr;
        const ovEl = card.querySelector(".card-overview");
        if (ovEl) ovEl.textContent = tr;
      }
    });
  }
  return card;
}

// הכרטיס שמתחת לכרטיס הבא נבנה מראש בזמן פנוי, כך שברגע ההחלקה לא בונים DOM חדש
// באמצע האנימציה — רק מכניסים אלמנט מוכן.
const prebuiltCardCache = new Map();
function schedulePrebuildNextCard() {
  runWhenIdle(() => {
    if (isCardBeingDragged()) { schedulePrebuildNextCard(); return; }
    const upcoming = state.deck[2];
    const deckKeys = new Set(state.deck.slice(0, 4).map(d => d.key || itemKey(d.media_type, d.id)));
    for (const k of Array.from(prebuiltCardCache.keys())) {
      if (!deckKeys.has(k)) prebuiltCardCache.delete(k);
    }
    if (!upcoming) return;
    const key = upcoming.key || itemKey(upcoming.media_type, upcoming.id);
    if (!prebuiltCardCache.has(key)) {
      prebuiltCardCache.set(key, createDeckCardElement(upcoming, false));
    }
  }, 1200);
}
function takePrebuiltCard(item) {
  if (!item) return null;
  const key = item.key || itemKey(item.media_type, item.id);
  const el = prebuiltCardCache.get(key);
  if (!el || el.dataset.key !== key) return null;
  prebuiltCardCache.delete(key);
  try { updateTitleNodes(el, item); } catch {}
  return el;
}

let lastSavedTopCardKey = "";
function renderDeck() {
  const stack = document.getElementById("cardStack");
  stack.innerHTML = "";
  prebuiltCardCache.clear();
  const visible = state.deck.slice(0, 2);
  if (visible.length === 0) {
    refillDeckIfNeeded();
    return;
  }

  const topKey = visible[0].key || itemKey(visible[0].media_type, visible[0].id);
  if (topKey !== lastSavedTopCardKey) {
    lastSavedTopCardKey = topKey;
    saveSessionState({ topCard: compactItemForLocalCache(visible[0]) });
  }
  visible.slice().reverse().forEach((item, revIdx) => {
    const isTop = revIdx === visible.length - 1;
    stack.appendChild(createDeckCardElement(item, isTop));
  });
  preloadUpcomingPosters();
  schedulePrebuildNextCard();

  document.getElementById("btnUndoSwipe").disabled = state.swipeHistory.length === 0;
}

// =========================================================================
// 👆 מנוע החלקה מקצועי: מעקב 1:1 אחרי האצבע, מהירות/פליק, סף יחסי לגודל הכרטיס,
// פרלקס לכרטיס שמתחת, ויציאה שממשיכה את תנועת היד. כל העדכונים הם transform/opacity
// בלבד בתוך requestAnimationFrame אחד — בלי layout, בלי ציור מחדש של תוכן הכרטיס.
// =========================================================================
function attachSwipeHandlers(card, item) {
  if (card.dataset.swipeBound === "1") return;
  card.dataset.swipeBound = "1";

  let startX = 0, startY = 0, dx = 0, dy = 0, dragging = false;
  let rafId = null;
  let activeStamp = null;
  let lastStampOpacity = -1;
  let underCard = null;
  let cardWidth = 360, cardHeight = 560;
  let samples = [];

  const stampLike = card.querySelector(".stamp-like");
  const stampNope = card.querySelector(".stamp-nope");
  const stampWatched = card.querySelector(".stamp-watched");
  const stampHide = card.querySelector(".stamp-hide");

  const setStamp = (stamp, opacity) => {
    if (activeStamp && activeStamp !== stamp) {
      activeStamp.style.opacity = "0";
      lastStampOpacity = -1;
    }
    activeStamp = stamp;
    if (stamp && Math.abs(opacity - lastStampOpacity) >= 0.02) {
      stamp.style.opacity = opacity.toFixed(2);
      lastStampOpacity = opacity;
    }
  };
  const clearStamps = (animate = false) => {
    [stampLike, stampNope, stampWatched, stampHide].forEach(stamp => {
      if (!stamp) return;
      stamp.style.transition = animate ? "opacity 0.18s ease" : "";
      stamp.style.opacity = "0";
    });
    activeStamp = null;
    lastStampOpacity = -1;
  };

  const thresholds = () => ({
    x: Math.min(105, Math.max(64, cardWidth * 0.24)),
    y: Math.min(110, Math.max(64, cardHeight * 0.18))
  });

  const applyFrame = () => {
    rafId = null;
    if (!dragging) return;
    const rot = Math.max(-14, Math.min(14, (dx / Math.max(1, cardWidth)) * 18));
    card.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;

    // הכרטיס שמתחת מתקרב לגודל מלא ככל שמתקרבים לסף — תחושת עומק בלי שום layout.
    if (underCard) {
      const th = thresholds();
      const progress = Math.min(1, Math.max(Math.abs(dx) / th.x, Math.abs(dy) / th.y));
      underCard.style.transform = `translate3d(0, ${(12 * (1 - progress)).toFixed(2)}px, 0) scale(${(0.95 + 0.05 * progress).toFixed(4)})`;
      underCard.style.setProperty("--under-dim", (1 - progress).toFixed(2));
    }

    let nextStamp = null, op = 0;
    if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx > 16) { nextStamp = stampLike; op = Math.min(1, dx / 90); }
      else if (dx < -16) { nextStamp = stampNope; op = Math.min(1, -dx / 90); }
    } else {
      if (dy < -16) { nextStamp = stampWatched; op = Math.min(1, -dy / 90); }
      else if (dy > 16) { nextStamp = stampHide; op = Math.min(1, dy / 90); }
    }
    setStamp(nextStamp, op);
  };

  const INTERACTIVE_SEL = "a, button, .genre-pill, .rating-chip, .provider-chip, .universe-link-btn";
  const DRAG_SLOP = 8;
  let pointerActive = false;
  let activePointerId = null;
  let startedOnInteractive = false;
  let suppressNextClick = false;
  let downAt = 0;

  card.addEventListener("dragstart", (e) => e.preventDefault());

  // Prevent accidental click/navigation after a drag that started on a button, rating, or provider link
  card.addEventListener("click", (e) => {
    if (suppressNextClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextClick = false;
    }
  }, true);

  card.addEventListener("pointerdown", (e) => {
    if (pointerActive) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest(".live-edit-pencil")) return;
    pointerActive = true;
    activePointerId = e.pointerId;
    dragging = false;
    suppressNextClick = false;
    startedOnInteractive = Boolean(e.target.closest(INTERACTIVE_SEL));
    startX = e.clientX;
    startY = e.clientY;
    dx = 0; dy = 0;
    downAt = performance.now();
    samples = [{ x: e.clientX, y: e.clientY, t: downAt }];
    cardWidth = card.offsetWidth || cardWidth;
    cardHeight = card.offsetHeight || cardHeight;
    underCard = card.parentElement?.querySelector(".tinder-card.under-card") || null;
  }, { passive: true });

  card.addEventListener("pointermove", (e) => {
    if (!pointerActive || e.pointerId !== activePointerId) return;
    // הנקודה האחרונה מכל האירועים שהדפדפן איחד — הכרטיס לא מפגר אחרי האצבע.
    const points = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : null;
    const last = points && points.length ? points[points.length - 1] : e;
    dx = last.clientX - startX;
    dy = last.clientY - startY;

    const now = performance.now();
    samples.push({ x: last.clientX, y: last.clientY, t: now });
    while (samples.length > 2 && now - samples[0].t > 110) samples.shift();

    if (!dragging) {
      if (Math.hypot(dx, dy) < DRAG_SLOP) return;
      dragging = true;
      suppressNextClick = true;
      card.classList.add("dragging");
      clearStamps(false);
      if (underCard) underCard.style.transition = "none";
      try { card.setPointerCapture(e.pointerId); } catch {}
    }

    if (!rafId) rafId = requestAnimationFrame(applyFrame);
  }, { passive: true });

  const releaseUnderCard = (animateBack) => {
    const el = underCard;
    underCard = null;
    if (!el) return;
    el.style.transition = animateBack ? "" : "none";
    el.style.transform = "";
    el.style.removeProperty("--under-dim");
    if (!animateBack) {
      // מחזיר את המעבר הרגיל רק אחרי שהמצב החדש כבר צויר, בלי קפיצה.
      requestAnimationFrame(() => { el.style.transition = ""; });
    }
  };

  const snapBack = () => {
    card.style.transition = "transform 0.26s cubic-bezier(.22,.61,.36,1)";
    card.style.transform = "";
    clearStamps(true);
    releaseUnderCard(true);
    setTimeout(() => { card.style.transition = ""; }, 280);
  };

  const endDrag = (e) => {
    if (!pointerActive) return;
    if (e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
    const wasDragging = dragging;
    const wasInteractive = startedOnInteractive;
    pointerActive = false;
    activePointerId = null;
    dragging = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    try { if (wasDragging && e && e.pointerId !== undefined) card.releasePointerCapture(e.pointerId); } catch {}
    card.classList.remove("dragging");

    const dist = Math.hypot(dx, dy);
    if (!wasDragging || dist < DRAG_SLOP) {
      card.style.transform = "";
      clearStamps(false);
      releaseUnderCard(false);
      suppressNextClick = false;
      // If user tapped a button/link/rating/provider, let its native click handler run normally!
      if (!wasInteractive && e?.type === "pointerup" && performance.now() - downAt < 600) {
        openDetailModal(item);
      }
      return;
    }

    // ביטול של המערכת (שיחה נכנסת, מחווה של הדפדפן) לעולם לא מבצע פעולה.
    if (e?.type === "pointercancel") {
      suppressNextClick = false;
      snapBack();
      return;
    }

    setTimeout(() => { suppressNextClick = false; }, 120);

    // מהירות היד בסוף התנועה — פליק מהיר וקצר מבצע פעולה כמו גרירה ארוכה.
    let vx = 0, vy = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const lastS = samples[samples.length - 1];
      const dt = Math.max(1, lastS.t - first.t);
      vx = (lastS.x - first.x) / dt;
      vy = (lastS.y - first.y) / dt;
    }
    const th = thresholds();
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const flickX = Math.abs(vx) >= 0.5 && Math.abs(dx) >= 28 && Math.sign(vx) === Math.sign(dx) && Math.abs(vx) >= Math.abs(vy);
    const flickY = Math.abs(vy) >= 0.5 && Math.abs(dy) >= 28 && Math.sign(vy) === Math.sign(dy) && Math.abs(vy) > Math.abs(vx);

    let action = null;
    if (horizontal || flickX) {
      if (dx > th.x || (flickX && dx > 0)) action = "like";
      else if (dx < -th.x || (flickX && dx < 0)) action = "nope";
    }
    if (!action && (!horizontal || flickY)) {
      if (dy < -th.y || (flickY && dy < 0)) action = "watched";
      else if (dy > th.y || (flickY && dy > 0)) action = "hide";
    }

    if (action) {
      underCard = null;
      return commitSwipe(action, card, item, { dx, dy, vx, vy, cardWidth, cardHeight });
    }
    snapBack();
  };

  card.addEventListener("pointerup", endDrag, { passive: true });
  card.addEventListener("pointercancel", endDrag, { passive: true });
}

// שמירת החלקה: הספרייה מתעדכנת מיד במצב אופטימי, וההעשרה/ענן רצים מיד אחרי
// אנימציית היציאה — בדיוק כמו לפני התיקון. תג הסנכרון מראה "מסנכרן" רק בזמן
// הכתיבה האמיתית לענן בתוך saveItemToCloud, לא לאורך כל ההמתנה. ביטול (Undo)
// מבטל גם שמירה שטרם רצה.
const pendingSwipeSaves = new Map();
function queueSwipeSave(item, action, optimisticEntry) {
  const token = { cancelled: false };
  pendingSwipeSaves.set(item.key, token);
  const run = async () => {
    if (token.cancelled) return;
    try {
      const richItem = item.enriched ? item : await enrichMediaItem(item).catch(() => item);
      if (token.cancelled) return;
      const current = state.library[item.key];
      if (!current) return;
      const entry = {
        ...richItem,
        category: current.category ?? action,
        watchedAt: current.watchedAt ?? optimisticEntry.watchedAt ?? null,
        tracked: Boolean(current.tracked),
        trackMutedByUser: Boolean(current.trackMutedByUser),
        trackMeta: current.trackMeta || richItem.trackMeta || null,
        notes: current.notes || "",
        userRating: current.userRating ?? null,
        watchedEpisodes: current.watchedEpisodes || {},
        lastWatchedEp: current.lastWatchedEp || "",
        links: current.links || [],
        createdAt: current.createdAt || richItem.createdAt,
        updatedAt: new Date().toISOString()
      };
      await saveItemToCloud(entry);
    } catch (err) {
      console.warn("Swipe save failed, keeping optimistic entry:", err);
    } finally {
      if (pendingSwipeSaves.get(item.key) === token) pendingSwipeSaves.delete(item.key);
    }
  };
  setTimeout(run, 380);
  return token;
}

let refillScheduled = false;
function scheduleRefillDeck() {
  if (refillScheduled || state.deck.length >= 6) return;
  refillScheduled = true;
  runWhenIdle(() => {
    refillScheduled = false;
    if (isCardBeingDragged()) { scheduleRefillDeck(); return; }
    refillDeckIfNeeded();
  }, 1800);
}

async function commitSwipe(action, cardEl = null, itemObj = null, gesture = null) {
  const item = itemObj || state.deck[0];
  if (!item) return;
  // הגנה מפני ביצוע כפול של אותו כרטיס (לחיצה כפולה/מקלדת+גרירה באותו רגע).
  if (state.deck[0] && (state.deck[0].key || itemKey(state.deck[0].media_type, state.deck[0].id)) !== (item.key || itemKey(item.media_type, item.id))) return;
  if (navigator.vibrate) navigator.vibrate(10);

  const stack = document.getElementById("cardStack");
  const card = cardEl || stack.querySelector(".tinder-card.top-card");

  if (card) {
    card.classList.remove("top-card", "dragging");
    card.classList.add("exiting-card");
    const stampMap = { like: ".stamp-like", nope: ".stamp-nope", watched: ".stamp-watched", hide: ".stamp-hide" };
    const stamp = card.querySelector(stampMap[action]);
    if (stamp) { stamp.style.transition = ""; stamp.style.opacity = 1; }

    // היציאה ממשיכה בדיוק מהמקום ומהמהירות שהיד שחררה — לא קופצת למסלול קבוע.
    const gw = gesture?.cardWidth || card.offsetWidth || 360;
    const gh = gesture?.cardHeight || card.offsetHeight || 560;
    const startDx = gesture?.dx || 0;
    const startDy = gesture?.dy || 0;
    const speed = Math.hypot(gesture?.vx || 0, gesture?.vy || 0);
    const duration = Math.round(Math.min(330, Math.max(190, 330 - speed * 90)));
    const exitX = Math.max(window.innerWidth * 0.62, gw * 0.85);
    const exitY = Math.max(window.innerHeight * 0.62, gh * 0.85);
    const vectors = {
      like: `translate3d(${exitX}px, ${startDy + (gesture?.vy || 0) * duration - 24}px, 0) rotate(18deg)`,
      nope: `translate3d(${-exitX}px, ${startDy + (gesture?.vy || 0) * duration - 24}px, 0) rotate(-18deg)`,
      watched: `translate3d(${startDx + (gesture?.vx || 0) * duration}px, ${-exitY}px, 0) scale(0.96)`,
      hide: `translate3d(${startDx + (gesture?.vx || 0) * duration}px, ${exitY}px, 0) scale(0.94)`
    };
    card.style.transition = `transform ${duration}ms cubic-bezier(.22,.61,.36,1), opacity ${Math.round(duration * 0.85)}ms ease`;
    // מאלץ את הדפדפן לרשום את מיקום ההתחלה לפני שינוי היעד, אחרת האנימציה עלולה לקפוץ.
    void card.offsetWidth;
    card.style.transform = vectors[action];
    card.style.opacity = "0";
    setTimeout(() => card.remove(), duration + 40);
  }

  // מקדם מיד את הכרטיס שכבר קיים מתחת — בלי למחוק ולהבהב
  state.deck.shift();
  const previousEntry = state.library[item.key] ? { ...state.library[item.key] } : null;
  state.swipeHistory.push({ item, previousEntry });
  if (state.swipeHistory.length > 30) state.swipeHistory.shift();
  document.getElementById("btnUndoSwipe").disabled = state.swipeHistory.length === 0;

  const promoted = stack.querySelector(".tinder-card.under-card");
  if (promoted && state.deck[0]) {
    // התייצבות חלקה מהמיקום הנוכחי לגודל מלא — בלי קפיצת גודל מיידית שנראית כרעידה.
    promoted.style.transition = "transform 0.22s cubic-bezier(.22,.61,.36,1)";
    promoted.classList.remove("under-card");
    promoted.classList.add("top-card");
    promoted.style.transform = "";
    promoted.style.removeProperty("--under-dim");
    setTimeout(() => { promoted.style.transition = ""; }, 240);
    const posterImg = promoted.querySelector(".card-poster-bg");
    if (posterImg && "fetchPriority" in posterImg) posterImg.fetchPriority = "high";
    attachSwipeHandlers(promoted, state.deck[0]);
    if (state.deck[1]) {
      const under = takePrebuiltCard(state.deck[1]) || createDeckCardElement(state.deck[1], false);
      stack.insertBefore(under, promoted);
    }
    lastSavedTopCardKey = state.deck[0].key || itemKey(state.deck[0].media_type, state.deck[0].id);
    runWhenIdle(() => saveSessionState({ topCard: compactItemForLocalCache(state.deck[0]) }), 1200);
    preloadUpcomingPosters();
    schedulePrebuildNextCard();
  } else if (state.deck.length > 0) {
    renderDeck();
  }

  scheduleRefillDeck();

  // עדכון אופטימי מיידי של הספרייה; העשרה וסנכרון ענן ברקע בזמן פנוי.
  const nowIso = new Date().toISOString();
  const shouldTrack = action === "watched" && !item.trackMutedByUser;
  const optimisticEntry = {
    ...item,
    category: action,
    watchedAt: action === "watched" ? nowIso : (item.watchedAt || null),
    tracked: shouldTrack ? true : Boolean(item.tracked),
    trackMeta: item.trackMeta || (shouldTrack || item.tracked ? buildTrackMeta(item) : null),
    createdAt: previousEntry?.createdAt || item.createdAt || nowIso,
    updatedAt: nowIso
  };
  state.library[item.key] = optimisticEntry;
  state.seenKeys.add(item.key);
  saveLocalLibrary();
  queueSwipeSave(item, action, optimisticEntry);
}

async function undoLastSwipe() {
  const last = state.swipeHistory.pop();
  if (!last) return;
  const pending = pendingSwipeSaves.get(last.item.key);
  if (pending) { pending.cancelled = true; pendingSwipeSaves.delete(last.item.key); }
  document.getElementById("btnUndoSwipe").disabled = state.swipeHistory.length === 0;
  if (last.previousEntry) {
    await saveItemToCloud(last.previousEntry);
  } else {
    await deleteItemFromCloud(last.item.key);
  }
  state.deck.unshift(last.item);
  renderDeck();
  if (document.getElementById("view-library")?.classList.contains("active")) renderLibrary();
  if (document.getElementById("view-stats")?.classList.contains("active")) renderStats();
  showToast(searchLanguage(`בוטלה הפעולה עבור ${mediaDisplayTitle(last.item)}`,`Undid the action for ${mediaDisplayTitle(last.item)}`), "info");
}

// =========================================================================
// 🫧 בועת פרטים מלאים (טריילר אוטומטי, שחקנים, עונות/פרקים, הערות וקישורים)
// =========================================================================
async function openDetailModal(rawItem, opts = {}) {
  const overlay = document.getElementById("detailModalOverlay");
  const content = document.getElementById("detailModalContent");
  const wasHidden = overlay.classList.contains("hidden");
  overlay.classList.remove("hidden");
  if (wasHidden && !opts.fromRestore) pushNavHistoryEntry("modal", "detail");
  content.scrollTop = 0;
  episodeOverviewObserver?.disconnect();
  episodeOverviewObserver = null;
  content.innerHTML = `<div class="deck-loader" style="position:relative;min-height:260px;"><div class="spinner"></div></div>`;

 const key = itemKey(rawItem.media_type, rawItem.id);
  let item = state.library[key] ? { ...rawItem, ...state.library[key] } : rawItem;
  const needsEnrich = !item.enriched || !item.direct_links || (state.settings.tmdbKey && (!item.cast || item.cast.length === 0 || !item.imdb_id || !item.en_title || /[\u0590-\u05FF]/.test(item.en_title)));
  if (needsEnrich) {
    item = await enrichMediaItem(item);
  } else if (needsTranslation(item.overview, state.settings.lang)) {
    item = { ...item, overview: await translateTextSmart(item.overview, state.settings.lang, item.title) };
  }
  state.currentModalItem = item;
  state.publicEntries = [];
  saveSessionState({
    openModalItem: { id: item.id, media_type: item.media_type, key: item.key, title: item.title || "", poster_path: item.poster_path || "" }
  });
  renderDetailModal(item, opts);
  startPublicMediaSync(item.key);
  if (!opts.jumpToEpisodes) content.scrollTop = 0;
}

function closeDetailModal(opts = {}) {
  if (state.unsubPublicMedia) { state.unsubPublicMedia(); state.unsubPublicMedia = null; }
  state.publicEntries = [];
  saveSessionState({ openModalItem: null });
  const overlay = document.getElementById("detailModalOverlay");
  const wasOpen = overlay && !overlay.classList.contains("hidden");
  overlay.classList.add("hidden");
  episodeOverviewObserver?.disconnect();
  episodeOverviewObserver = null;
  // עוצר את נגן הטריילר מיד עם הסגירה
  document.getElementById("detailModalContent").innerHTML = "";
  state.currentModalItem = null;
  if (wasOpen && !opts.fromBack && !opts.skipHistoryBack) popModalHistoryIfTop("detail");
}

// =========================================================================
// 🌐 הערות וקישורים כלליים (משותפים בזמן אמת לכל המשתמשים המאושרים)
// =========================================================================
function startPublicMediaSync(mediaKey) {
  if (state.unsubPublicMedia) { state.unsubPublicMedia(); state.unsubPublicMedia = null; }
  if (!state.user || !state.isApproved || !state.db) {
    renderPublicContributions();
    return;
  }

  const colRef = collection(state.db, "publicMedia", mediaKey, "items");
  state.unsubPublicMedia = onSnapshot(colRef, (snap) => {
    state.publicEntries = snap.docs
      .map(d => ({ entryId: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    renderPublicContributions();
  }, (err) => {
    console.error("Public notes/links sync error:", err);
    renderPublicContributions();
  });
}

function renderPublicContributions() {
  const notesWrap = document.getElementById("publicNotesList");
  const linksWrap = document.getElementById("publicLinksList");
  if (!notesWrap || !linksWrap) return;

  if (!state.user || !state.isApproved || !state.db) {
    notesWrap.innerHTML = `<div class="muted-text">🔐 התחבר לחשבון Google מאושר כדי לראות ולפרסם הערות כלליות עם כל המשתמשים.</div>`;
    linksWrap.innerHTML = `<div class="muted-text">🔐 התחבר לחשבון Google מאושר כדי לראות ולפרסם קישורים כלליים.</div>`;
    return;
  }

  const canManage = (entry) => {
    if (isCurrentUserAdmin()) return true;
    if (entry.authorIsAdmin) return false;
    return entry.authorUid === state.user.uid;
  };
  const notes = state.publicEntries.filter(e => e.type === "note");
  const links = state.publicEntries.filter(e => e.type === "link");

  notesWrap.innerHTML = notes.length
    ? notes.map(n => `
        <div class="public-note-card">
          <div class="public-author-row">
            <div class="public-author-meta">
              <img class="public-author-avatar" src="${n.authorPhoto || "./icon.svg"}" alt="" />
              <span class="public-author-name">${escapeHtml(n.authorName || "משתמש")}${n.authorIsAdmin ? " 👑" : ""}</span>
              <span class="public-author-date">${escapeHtml((n.createdAt || "").slice(0, 10))}</span>
            </div>
            ${canManage(n) ? `<button type="button" class="btn btn-sm btn-danger" data-del-pub="${escapeHtml(n.entryId)}" title="מחק הערה">✕</button>` : ""}
          </div>
          <div class="public-note-text" dir="auto">${escapeHtml(n.text || "")}</div>
        </div>
      `).join("")
    : `<div class="muted-text">אין עדיין הערות כלליות לתוכן זה — היה הראשון לכתוב!</div>`;

  linksWrap.innerHTML = links.length
    ? links.map(l => `
        <div class="link-item">
          <div class="link-item-main">
            <div class="public-author-meta">
              <img class="public-author-avatar" src="${l.authorPhoto || "./icon.svg"}" alt="" />
              <span class="public-author-name">${escapeHtml(l.authorName || "משתמש")}${l.authorIsAdmin ? " 👑" : ""}</span>
              <span class="public-author-date">${escapeHtml((l.createdAt || "").slice(0, 10))}</span>
            </div>
            ${l.title ? `<div class="link-item-title" dir="auto">${escapeHtml(l.title)}</div>` : ""}
            <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">🔗 ${escapeHtml(l.url)}</a>
          </div>
          ${canManage(l) ? `<button type="button" class="btn btn-sm btn-danger" data-del-pub="${escapeHtml(l.entryId)}" title="מחק קישור">✕</button>` : ""}
        </div>
      `).join("")
    : `<div class="muted-text">אין עדיין קישורים כלליים לתוכן זה — הוסף קישור שכולם יוכלו לראות!</div>`;

  const mediaKey = state.currentModalItem?.key;
  [notesWrap, linksWrap].forEach(wrap => {
    wrap.querySelectorAll("[data-del-pub]").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!mediaKey) return;
        const entryId = btn.getAttribute("data-del-pub");
        try {
          await deleteDoc(doc(state.db, "publicMedia", mediaKey, "items", entryId));
          showToast("נמחק מהלוח הכללי", "info");
        } catch (err) {
          showToast(`שגיאה במחיקה: ${err.code || err.message}`, "error");
        }
      });
    });
  });
}

async function postPublicEntry(mediaKey, payload) {
  if (!state.user || !state.isApproved || !state.db) {
    showToast("יש להתחבר עם חשבון Google מאושר כדי לפרסם בלוח הכללי", "error");
    return false;
  }
  const ref = doc(collection(state.db, "publicMedia", mediaKey, "items"));
  const docData = sanitizeForFirestore({
    ...payload,
    authorUid: state.user.uid,
    authorIsAdmin: isCurrentUserAdmin(),
    authorName: state.user.displayName || (state.user.email || "").split("@")[0] || "משתמש",
    authorPhoto: state.user.photoURL || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  await setDoc(ref, docData);
  return true;
}

function ownRatingStatusHtml(rate){
  return rate ? `${copyCaption('rating-yours-intro','דירגת')} ${shownValue('rating-ratio',rate,10,{slot:'detail-own-rating'})} (${copyCaption('rating-yours-remove','לחץ שוב להסרה')})` : copyCaption('rating-prompt','בחר 1–10 כדי לדייק את ההמלצות שלך');
}
function renderDetailModal(item, opts = {}) {
  const content = opts.host || document.getElementById("detailModalContent");
  const isTv = item.media_type === "tv";
  const isOngoing = isTv && ["Returning Series", "In Production", "Planned"].includes(item.status);
  const currentCat = state.library[item.key]?.category || item.category || "";

  const trailerHtml = `<div class="trailer-fallback" style="background-image:linear-gradient(to top,#090d16,rgba(9,13,22,0.55)),url('${posterUrl(item.backdrop_path || item.poster_path, "w780")}')">
      ${renderInlineLoader(item.trailer_key ? "טוען טריילר..." : "מחפש טריילר והצצה...")}
    </div>`;

  const ratingsHtml = renderRatingsChipsHtml(item);
  const titleParts=displayTitleParts(item), original=titleParts.original;
  const canTranslate=Boolean(globalThis.Translator?.create&&verifiedLanguageCode(item.original_language)&&item.original_language!=='en'&&titleOrigin(item));

  const providersHtml = renderProvidersHtml(item, false);

  const castHtml = (item.cast || []).map(c => `
    <div class="cast-card" role="button" tabindex="0" data-actor-id="${c.id || ""}" data-actor-name="${escapeHtml(c.name)}" title="הצג עוד סרטים וסדרות של ${escapeHtml(c.name)}">
      <img src="${c.profile || "./icon.svg"}" alt="${escapeHtml(c.name)}" />
      <div class="cast-name">${escapeHtml(c.name)}</div>
      <div class="cast-char">${escapeHtml(c.character)}</div>
    </div>
  `).join("");
  const hasLegacyPrivate = Boolean((item.notes && item.notes.trim()) || (item.links && item.links.length > 0));

  const seasonsCount = item.number_of_seasons || (item.seasons_meta?.length || 0);
  const lastWatched = isTv ? getContinueWatchingAnchorInfo(item) : null;
  const initialSeason = lastWatched && seasonsCount > 0
    ? Math.min(seasonsCount, Math.max(1, lastWatched.season))
    : 1;
  const seasonPillsHtml = isTv && seasonsCount > 0
    ? Array.from({ length: seasonsCount }, (_, i) => i + 1).map(n =>
        `<button class="season-pill ${n === initialSeason ? "active" : ""}" data-season-num="${n}">${shownValue('season-only',n,'',{slot:'season-tab',sample:`season-tab-${n}`})}</button>`
      ).join("")
    : "";

  content.innerHTML = `
    <div id="modalTrailerContainer" class="trailer-container">${trailerHtml}</div>
    <div id="modalTrailerBar" class="trailer-action-bar hidden"></div>
    <div class="modal-body">
      <div class="modal-header-block">
        <div class="badge-cluster">
          <span class="badge ${isTv ? "badge-tv" : "badge-movie"}">${isTv ? t("series") : t("movie")}</span>
          ${item.release_year ? `<span class="badge">📅 ${shownValue('year',item.release_year)}</span>` : ""}
          <span class="badge ${isOngoing ? "badge-ongoing" : "badge-ended"}">${isTv ? (isOngoing ? t("ongoing") : t("ended")) : t("released")}</span>
          ${isOngoing && item.next_episode_to_air?.air_date ? `<span class="badge badge-next-ep">🔔 ${copyCaption('next-episode',t('nextEpisode'))}: ${shownValue('date',item.next_episode_to_air.air_date)} (${shownEpisode({season:item.next_episode_to_air.season_number,ep:item.next_episode_to_air.episode_number},{slot:'next-episode-detail'})})</span>` : ""}
        </div>
        <h2 class="modal-title" data-title-primary>${titlePrimaryHtml(titleParts)}</h2>
        ${englishLine(titleParts,'button',`id="modalOfficialEnTitle" type="button" class="modal-en-title" data-title-secondary title="${searchLanguage('העתק את השם באנגלית','Copy the English title')}" ${!titleParts.en?'disabled':''}`)}
        ${original&&!equalTitle(original,titleParts.primary)&&!equalTitle(original,titleParts.en)?`<details class="original-title-disclosure"><summary>${searchLanguage('השם בשפת המקור','Original title')}</summary><bdi>${escapeHtml(original)}</bdi></details>`:''}
        ${canTranslate?`<button type="button" class="btn btn-glass btn-sm local-title-translate" data-local-title-translate ${titleParts.en?'hidden':''}>${searchLanguage('תרגם את השם בדפדפן','Translate title in browser')}</button><p class="title-local-status" role="status" data-local-title-status></p>`:''}
        <div class="card-ratings-row">${ratingsHtml}</div>
        <div class="card-meta-row">
          <span>${isTv
            ? `📺 ${shownValue('count',item.number_of_seasons||'?', '', {slot:'series-season-total'})} ${copyCaption('unit-seasons',t('seasons'))} • ${shownValue('count',item.number_of_episodes||'?', '', {slot:'series-episode-total'})} ${copyCaption('unit-episodes',t('episodes'))}`
            : ((item.collection_count > 1 || item.collection_id)
                ? `<button type="button" class="universe-link-btn" data-universe-btn="1" title="הצג את כל הסרטים והסדרות בעולם זה">🎞️ ${shownValue('count',item.collection_count||2,'',{slot:'franchise-count'})} ${copyCaption('movies-in-franchise',t("moviesInFranchise"))} ↗</button>`
                : `🎞️ ${t("standaloneMovie")}`)}</span>
          ${isTv ? `<button type="button" class="universe-link-btn" data-universe-btn="1" title="חפש סרטים וסדרות נוספים מהעולם הזה">🌌 עולם התוכן ↗</button>` : ""}
          <span>⏱️ ${copyCaption('watch-duration-label',t('universeTime'))}: ${shownDuration(item.total_runtime_mins)}</span>
        </div>
        <div class="card-providers-row"><strong>${t("watchOn")}:</strong> ${providersHtml}</div>
        <div class="card-genres-row">${renderGenresHtml(item, 10)}</div>
        <p dir="auto" style="line-height:1.6;color:#e2e8f0;font-size:0.93rem;unicode-bidi:plaintext;">${escapeHtml(item.overview || "")}</p>
      </div>

      <!-- פס "סמן וי" בפרונט — סימון מהיר של הפרק הבא מיד אחרי האחרון שסימנת -->
      ${isTv && seasonsCount > 0 ? `<div id="modalQuickNextEpBar" class="quick-next-ep-bar"></div>` : ""}

      <!-- שינוי קטגוריה מהיר + שיתוף + AI -->
      <div class="modal-cat-bar">
        <button class="modal-cat-btn ${currentCat === "like" ? "active-like" : ""}" data-modal-cat="like">💚 LIKE</button>
        <button class="modal-cat-btn ${currentCat === "watched" ? "active-watched" : ""}" data-modal-cat="watched">👁️ WATCHED</button>
        <button class="modal-cat-btn ${currentCat === "nope" ? "active-nope" : ""}" data-modal-cat="nope">❌ NOPE</button>
        <button class="modal-cat-btn ${currentCat === "hide" ? "active-hide" : ""}" data-modal-cat="hide">🚫 HIDE</button>
        <button id="btnOpenShareFromModal" class="btn btn-sm btn-share">📤 ${t("shareBtn")}</button>
        <button id="btnToggleTrack" type="button" class="btn btn-sm modal-track-btn ${item.tracked ? "tracked-active" : ""}">${item.tracked ? "🔔 במעקב פעיל" : "🔕 עקוב לעדכונים"}</button>
        <button id="btnAiRecap" class="btn btn-sm btn-primary">🧠 ${isTv ? "רענון זיכרון AI (ללא ספוילרים)" : "ניתוח במאי AI (ללא ספוילרים)"}</button>
      </div>

      <div id="modalAiRecapBox" class="ai-recap-box hidden"></div>

      <!-- דירוג אישי 1-10 (מלמד את מנוע ההמלצות) -->
      <div class="user-rating-box">
        <div class="user-rating-top">
          <strong>⭐ הדירוג האישי שלך</strong>
          <span id="modalUserRatingStatus" class="muted-text">${ownRatingStatusHtml(item.userRating)}</span>
        </div>
        <div class="rating-pills">
          ${Array.from({ length: 10 }, (_, i) => i + 1).map(n =>
            `<button type="button" class="rate-pill ${Number(item.userRating) === n ? "active" : ""}" data-user-rate="${n}">${n}</button>`
          ).join("")}
        </div>
      </div>

      <!-- שחקנים -->
      ${castHtml ? `<div><h3 style="margin-bottom:8px;">${t("castTitle")}</h3><div class="cast-strip">${castHtml}</div></div>` : ""}

      <!-- עונות ופרקים -->
      ${isTv ? `
        <div class="seasons-section">
          <h3><span data-v-key="template-episodes-heading" data-v-copy>${t("seasonsEpisodesTitle")}</span> <span id="epProgressBadge" class="badge"></span></h3>
          <div class="season-pills" id="seasonPillsWrap">${seasonPillsHtml}</div>
          <div id="episodesContainer" class="episodes-list"></div>
        </div>
      ` : ""}

      <!-- הערות וקישורים כלליים (משותפים לכל המשתמשים ללא הגבלה) -->
      <div class="notes-links-box">
        <div class="label-with-link">
          <h3>${t("notesAndLinksTitle")}</h3>
          <span class="badge badge-match" data-v-fixed="detail-shared-notice">👥 משותף לכל המשתמשים</span>
        </div>

        ${hasLegacyPrivate ? `
          <div class="btn-row">
            <button id="btnMigrateLegacyPublic" type="button" class="btn btn-sm btn-glass">📤 פרסם גם את ההערות/קישורים הישנים שלי לכללי</button>
          </div>
        ` : ""}

        <div class="public-subhead" data-v-fixed="detail-public-notes">💬 הערות כלליות</div>
        <div id="publicNotesList" class="public-entries-list"></div>
        <textarea id="modalNotesTextarea" rows="3" class="input-glass" placeholder="${escapeHtml(t("notesPlaceholder"))}"></textarea>
        <div class="btn-row">
          <button id="btnSaveModalNotes" type="button" class="btn btn-sm btn-primary">💬 ${t("saveNotes")}</button>
        </div>

        <div class="public-subhead" data-v-fixed="detail-public-links">🔗 קישורים כלליים (אפשר להוסיף קישור אחד או כמה קישורים יחד)</div>
        <div id="publicLinksList" class="links-list"></div>
        <div class="add-link-row">
          <input id="inputNewLinkTitle" type="text" class="input-glass" placeholder="${escapeHtml(t("linkTitlePlaceholder"))}" />
          <textarea id="inputNewLinkUrl" rows="3" class="input-glass" dir="ltr" placeholder="הדבק קישור אחד או כמה קישורים (כל קישור בשורה נפרדת, ניתן גם: תיאור | https://...)"></textarea>
          <div class="btn-row">
            <button id="btnAddModalLink" type="button" class="btn btn-sm btn-accent">➕ ${t("addLink")}</button>
          </div>
        </div>
      </div>
    </div>
  `;

  if(opts.previewOnly)return;
  mountSmartTrailerPlayer(document.getElementById("modalTrailerContainer"), item);

  // חיבור אירועים במודל — עדכון במקום ללא רינדור מחדש כדי שהטריילר ימשיך להתנגן רצוף!
  const updateModalCatButtonsInPlace = (activeCat) => {
    content.querySelectorAll("[data-modal-cat]").forEach(b => {
      b.classList.remove("active-like", "active-watched", "active-nope", "active-hide");
      if (activeCat && b.getAttribute("data-modal-cat") === activeCat) {
        b.classList.add(`active-${activeCat}`);
      }
    });
  };

  content.querySelectorAll("[data-modal-cat]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const newCat = btn.getAttribute("data-modal-cat");
      item.category = newCat;
      item.updatedAt = new Date().toISOString();
      if (newCat === "watched" && !item.watchedAt) item.watchedAt = new Date().toISOString();
      updateModalCatButtonsInPlace(newCat);

      await saveItemToCloud(item);
      if (state.deck[0] && state.deck[0].key === item.key) {
        state.deck.shift();
        renderDeck();
        refillDeckIfNeeded();
      }
      scheduleUiRefresh();
      showToast(`עודכן לקטגוריה: ${newCat.toUpperCase()}`, "success");
    });
  });

  document.getElementById("modalOfficialEnTitle")?.addEventListener("click", async () => {
    const title=displayTitleParts(item).en;
    if(!title)return;
    try {await navigator.clipboard.writeText(title);showToast(searchLanguage(`📋 הועתק: ${title}`,`📋 Copied: ${title}`),"success");}catch{}
  });
  bindLocalTitleTranslation(content,item);
  ensureCatalogTitle(item).then(()=>{if(state.currentModalItem===item)updateTitleNodes(content,item);});

  document.getElementById("btnOpenShareFromModal")?.addEventListener("click", () => openShareModal(item));

  document.getElementById("btnToggleTrack")?.addEventListener("click", async () => {
    const trackBtn = document.getElementById("btnToggleTrack");
    item.tracked = !item.tracked;
    item.trackMutedByUser = !item.tracked;
    if (item.tracked) {
      item.trackMeta = buildTrackMeta(item);
      if (!item.category) {
        item.category = "like";
        updateModalCatButtonsInPlace("like");
      }
      if ("Notification" in window && Notification.permission === "default") {
        requestNotificationPermission();
      }
    }
    item.updatedAt = new Date().toISOString();
    if (trackBtn) {
      trackBtn.classList.toggle("tracked-active", item.tracked);
      trackBtn.textContent = item.tracked ? "🔔 במעקב פעיל" : "🔕 עקוב לעדכונים";
    }
    await saveItemToCloud(item);
    scheduleUiRefresh();
    showToast(
      item.tracked
        ? `🔔 הופעל מעקב על "${mediaDisplayTitle(item)}" — התראה רק כשפרק חדש או סרט המשך יהיו זמינים לצפייה מחוץ ליפן או במיינסטרים.`
        : `🔕 המעקב על "${mediaDisplayTitle(item)}" בוטל`,
      item.tracked ? "success" : "info"
    );
  });

  content.querySelectorAll("[data-user-rate]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const val = Number(btn.getAttribute("data-user-rate"));
      item.userRating = Number(item.userRating) === val ? null : val;
      if (item.userRating && !item.category) {
        item.category = "watched";
        updateModalCatButtonsInPlace("watched");
      }
      item.updatedAt = new Date().toISOString();

      content.querySelectorAll("[data-user-rate]").forEach(b => {
        b.classList.toggle("active", Number(b.getAttribute("data-user-rate")) === Number(item.userRating));
      });
      const statusSpan = document.getElementById("modalUserRatingStatus");
      if (statusSpan) {
        statusSpan.innerHTML = ownRatingStatusHtml(item.userRating);
      }

      await saveItemToCloud(item);
      scheduleUiRefresh();
      showToast(item.userRating ? `דירגת ${item.userRating}/10 — המנוע עודכן!` : "הדירוג האישי הוסר", "success");
    });
  });
  document.getElementById("btnAiRecap")?.addEventListener("click", async () => {
    const box = document.getElementById("modalAiRecapBox");
    if (!state.settings.geminiKey?.trim()) {
      showToast("הזן מפתח Google Gemini חינמי במסך 'חשבון' כדי להפעיל את עוזר ה-AI", "info");
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = renderInlineLoader("במאי ה-AI מכין סקירה חכמה ללא ספוילרים...");
    setBtnBusy("btnAiRecap", true, "מכין סקירה...");
    setGlobalBusy(true);
    const langName = state.settings.lang === "he" ? "Hebrew" : "English";
    const prompt = isTv
      ? `Provide a concise, engaging spoiler-free overview and "before you watch the next season" refresher for the TV series "${item.title}" (${item.release_year || ""}). Include the premise, tone, who it's for, and what makes it stand out. NO SPOILERS. Write strictly in ${langName}. Max 130 words.`
      : `Provide a concise, sharp spoiler-free director's insight for the movie "${item.title}" (${item.release_year || ""}): tone, strengths, pacing, and what kind of viewer will love it. NO SPOILERS. Write strictly in ${langName}. Max 110 words.`;
    try {
      const result=await callGeminiApi(prompt);
      const head=document.createElement('strong');head.dataset.vFixed='recap-heading';head.textContent='סיכום AI · ללא ספוילרים';
      const body=document.createElement('p');body.textContent=result;box.replaceChildren(head,body);
    } catch (err) {
      box.textContent = `שגיאה ב-Gemini AI: ${err.message}`;
    } finally {
      setBtnBusy("btnAiRecap", false);
      setGlobalBusy(false);
    }
  });
  content.querySelectorAll(".cast-card[data-actor-name]").forEach(cardEl => {
    const goActor = () => {
      openPersonFilmography(
        Number(cardEl.getAttribute("data-actor-id") || 0),
        cardEl.getAttribute("data-actor-name") || ""
      );
    };
    cardEl.addEventListener("click", goActor);
    cardEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goActor(); }
    });
  });

  content.querySelectorAll(".genre-pill[data-genre-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      openGenreDiscovery(
        Number(btn.getAttribute("data-genre-id")),
        btn.getAttribute("data-genre-name") || "",
        btn.getAttribute("data-genre-type") || "all"
      );
    });
  });
  content.querySelectorAll("[data-universe-btn]").forEach(btn => {
    btn.addEventListener("click", () => openUniverseCollection(item));
  });

  renderPublicContributions();

  document.getElementById("btnSaveModalNotes")?.addEventListener("click", async () => {
    const ta = document.getElementById("modalNotesTextarea");
    const noteText = (ta?.value || "").trim();
    if (!noteText) return showToast("כתוב הערה לפני הפרסום", "error");
    setBtnBusy("btnSaveModalNotes", true, "מפרסם...");
    try {
      const ok = await postPublicEntry(item.key, { type: "note", text: noteText });
      if (ok) {
        ta.value = "";
        showToast("🌐 ההערה פורסמה בלוח הכללי!", "success");
      }
    } catch (err) {
      showToast(`שגיאה בפרסום ההערה: ${err.code || err.message}`, "error");
    } finally {
      setBtnBusy("btnSaveModalNotes", false);
    }
  });

  document.getElementById("btnAddModalLink")?.addEventListener("click", async () => {
    const titleInp = document.getElementById("inputNewLinkTitle");
    const urlInp = document.getElementById("inputNewLinkUrl");
    const defaultTitle = (titleInp?.value || "").trim();
    const rawBlock = (urlInp?.value || "").trim();
    if (!rawBlock) return showToast("יש להזין לפחות כתובת אתר אחת תקינה", "error");

    const parsedLinks = [];
    rawBlock.split(/\r?\n/).forEach(rawLine => {
      const line = rawLine.trim();
      if (!line) return;
      if (line.includes("|")) {
        const idx = line.indexOf("|");
        const tPart = line.slice(0, idx).trim();
        let uPart = line.slice(idx + 1).trim();
        if (uPart) {
          if (!/^https?:\/\//i.test(uPart)) uPart = "https://" + uPart;
          parsedLinks.push({ title: tPart || defaultTitle, url: cleanTrackingUrl(uPart) });
        }
      } else {
        // תמיכה גם בכמה כתובות מופרדות ברווחים באותה שורה
        const tokens = line.split(/\s+/).filter(Boolean);
        const urlTokens = tokens.filter(tok => /^https?:\/\//i.test(tok) || /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(tok));
        if (urlTokens.length > 1) {
          urlTokens.forEach((u, i) => {
            const full = /^https?:\/\//i.test(u) ? u : "https://" + u;
            parsedLinks.push({ title: defaultTitle ? `${defaultTitle} (${i + 1})` : "", url: cleanTrackingUrl(full) });
          });
        } else {
          const full = /^https?:\/\//i.test(line) ? line : "https://" + line;
          parsedLinks.push({ title: defaultTitle, url: cleanTrackingUrl(full) });
        }
      }
    });

    if (parsedLinks.length === 0) return showToast("לא נמצאו כתובות תקינות לפרסום", "error");

    setBtnBusy("btnAddModalLink", true, `מפרסם (${parsedLinks.length})...`);
    try {
      let posted = 0;
      for (const lnk of parsedLinks) {
        const ok = await postPublicEntry(item.key, { type: "link", title: lnk.title, url: lnk.url });
        if (ok) posted++;
      }
      if (posted > 0) {
        if (titleInp) titleInp.value = "";
        if (urlInp) urlInp.value = "";
        showToast(
          posted === 1 ? "🔗 הקישור והתיאור פורסמו לכולם!" : `🔗 פורסמו ${posted} קישורים בהצלחה בלוח הכללי!`,
          "success"
        );
      }
    } catch (err) {
      showToast(`שגיאה בפרסום הקישורים: ${err.code || err.message}`, "error");
    } finally {
      setBtnBusy("btnAddModalLink", false);
    }
  });

  document.getElementById("btnMigrateLegacyPublic")?.addEventListener("click", async () => {
    setBtnBusy("btnMigrateLegacyPublic", true, "מעביר...");
    try {
      if (item.notes && item.notes.trim()) {
        await postPublicEntry(item.key, { type: "note", text: item.notes.trim() });
      }
      for (const lnk of (item.links || [])) {
        if (lnk?.url) await postPublicEntry(item.key, { type: "link", title: lnk.title || "", url: lnk.url });
      }
      item.notes = "";
      item.links = [];
      if (state.library[item.key]) await saveItemToCloud(item);
      document.getElementById("btnMigrateLegacyPublic")?.remove();
      showToast("ההערות והקישורים הועברו ללוח הכללי!", "success");
    } catch (err) {
      showToast(`שגיאה בהעברה: ${err.code || err.message}`, "error");
    } finally {
      setBtnBusy("btnMigrateLegacyPublic", false);
    }
  });

  if (isTv && seasonsCount > 0) {
    updateEpisodeProgressBadge(item);
    renderModalQuickNextBar(item);

    const activePill = content.querySelector(`.season-pill[data-season-num="${initialSeason}"]`);
    if (activePill) {
      requestAnimationFrame(() => activePill.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" }));
    }

    loadSeasonEpisodes(item, initialSeason, {
      focusEpKey: opts.jumpToEpisodes ? (lastWatched?.key || "") : "",
      jumpToEpisodes: Boolean(opts.jumpToEpisodes)
    });
    content.querySelectorAll("[data-season-num]").forEach(btn => {
      btn.addEventListener("click", () => {
        content.querySelectorAll("[data-season-num]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        loadSeasonEpisodes(item, Number(btn.getAttribute("data-season-num")));
      });
    });
  }
}

function updateEpisodeProgressBadge(item) {
  const el = document.getElementById("epProgressBadge");
  if (!el) return;
  const watchedCount = Object.keys(item.watchedEpisodes || {}).length;
  const releasedSum = Array.isArray(item.seasons_meta)
    ? item.seasons_meta
        .filter(s => isSeasonReleased(s))
        .reduce((sum, s) => sum + Number(s.released_count ?? s.episode_count ?? 0), 0)
    : 0;
  const totalCount = Number(item.number_of_episodes || 0) || releasedSum || '?';
  el.innerHTML = `${shownValue('ratio',watchedCount,totalCount,{slot:'detail-progress', defaultSpaced:true})} ${copyCaption('detail-progress-watched',state.settings.lang==='en'?'watched':'נצפו')}`;
}

function renderModalQuickNextBar(item) {
  const bar = document.getElementById("modalQuickNextEpBar");
  if (!bar || !item || item.media_type !== "tv") return;

  const anchorInfo = getContinueWatchingAnchorInfo(item);
  const nextInfo = getNextEpisodeAfter(item, anchorInfo);

  if (!anchorInfo && !nextInfo) {
    bar.classList.add("hidden");
    return;
  }

  bar.classList.remove("hidden");
  const statusHtml = anchorInfo
    ? `<span>${copyCaption('last-episode-marked','פרק אחרון שסימנת')}: <strong>${shownEpisode(anchorInfo,{slot:'marked-episode'})}</strong></span>`
    : `<span>טרם סימנת פרקים בסדרה זו</span>`;

  bar.innerHTML = `
    <div class="quick-next-ep-info">${statusHtml}</div>
    <div class="quick-next-ep-actions">
      ${nextInfo ? `<button id="btnModalQuickCheckNext" type="button" class="btn btn-sm btn-primary">${copyCaption('mark-next-episode','✓ סמן וי')} (${shownEpisode(nextInfo,{slot:'mark-next-episode'})})</button>` : `<span class="badge badge-ongoing">${copyCaption('all-episodes-watched','🏆 צפית בכל הפרקים!')}</span>`}
      ${anchorInfo ? `<button id="btnModalJumpLastEp" type="button" class="btn btn-sm btn-glass">${copyCaption('jump-to-episode','↓ קפוץ לפרק')} ${shownEpisode(anchorInfo,{slot:'jump-to-episode'})}</button>` : ""}
    </div>
  `;

  document.getElementById("btnModalQuickCheckNext")?.addEventListener("click", () => {
    markNextEpisodeFromModal(item);
  });

  document.getElementById("btnModalJumpLastEp")?.addEventListener("click", () => {
    if (!anchorInfo) return;
    const activeSeasonNum = Number(document.querySelector("#seasonPillsWrap .season-pill.active")?.getAttribute("data-season-num") || 0);
    if (activeSeasonNum === anchorInfo.season) {
      focusEpisodeRowInModal(anchorInfo.key, { scrollModalToSection: true });
    } else {
      switchModalSeasonAndFocus(item, anchorInfo.season, anchorInfo.key, { scrollModalToSection: true });
    }
  });
}

function focusEpisodeRowInModal(epKey, opts = {}) {
  const container = document.getElementById("episodesContainer");
  if (!container) return;

  let row = null;
  if (epKey) {
    container.querySelectorAll(".episode-row.ep-last-watched").forEach(r => r.classList.remove("ep-last-watched"));
    const cb = container.querySelector(`input[data-ep-key="${epKey}"]`);
    row = cb?.closest(".episode-row") || null;
    if (row) row.classList.add("ep-last-watched");
  }

  const alignNow = () => {
    if (!document.body.contains(container)) return;

    // 1) גלילת המודל החיצוני ישירות לכותרת "עונות ופרקים" (ללא גלילה חלקה מתנגשת)
    if (opts.scrollModalToSection) {
      const modalContent = document.getElementById("detailModalContent");
      const sec = modalContent?.querySelector(".seasons-section");
      if (modalContent && sec) {
        const mRect = modalContent.getBoundingClientRect();
        const sRect = sec.getBoundingClientRect();
        modalContent.scrollTop = Math.max(0, modalContent.scrollTop + (sRect.top - mRect.top) - 10);
      }
    }

    // 2) הצמדת הפרק האחרון שסומן לראש הרשימה כך שגם הוא וגם הפרק הבא מתחתיו יופיעו יחד באותו פריים!
    if (row && document.body.contains(row)) {
      const prevBehavior = container.style.scrollBehavior;
      container.style.scrollBehavior = "auto";
      if (row.offsetParent === container) {
        container.scrollTop = Math.max(0, row.offsetTop - 4);
      } else {
        const cRect = container.getBoundingClientRect();
        const rRect = row.getBoundingClientRect();
        container.scrollTop = Math.max(0, container.scrollTop + (rRect.top - cRect.top) - 4);
      }
      container.style.scrollBehavior = prevBehavior;
    }
  };

  requestAnimationFrame(alignNow);
  setTimeout(alignNow, 180);
  setTimeout(alignNow, 420);
}

function switchModalSeasonAndFocus(item, seasonNum, epKey, extraOpts = {}) {
  const pillsWrap = document.getElementById("seasonPillsWrap");
  if (pillsWrap) {
    pillsWrap.querySelectorAll(".season-pill").forEach(b => {
      b.classList.toggle("active", Number(b.getAttribute("data-season-num")) === Number(seasonNum));
    });
    const pill = pillsWrap.querySelector(`.season-pill[data-season-num="${seasonNum}"]`);
    pill?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }
  loadSeasonEpisodes(item, seasonNum, { focusEpKey: epKey, jumpToEpisodes: Boolean(extraOpts.scrollModalToSection) });
}

async function markNextEpisodeFromModal(item) {
  const lastInfo = getLastWatchedEpisodeInfo(item);
  const nextInfo = getNextEpisodeAfter(item, lastInfo);
  if (!nextInfo) return;

  item.watchedEpisodes = item.watchedEpisodes || {};
  const existingCb = document.querySelector(`#episodesContainer input[data-ep-key="${nextInfo.key}"]`);
  const runtime = Number(existingCb?.getAttribute("data-ep-runtime")) || 45;

  item.watchedEpisodes[nextInfo.key] = runtime;
  item.lastWatchedEp = nextInfo.key;
  if (!item.category) item.category = "watched";
  item.updatedAt = new Date().toISOString();

  await saveItemToCloud(item);
  updateEpisodeProgressBadge(item);
  renderModalQuickNextBar(item);
  renderLibrary();
  renderStats();

  const activeSeasonNum = Number(document.querySelector("#seasonPillsWrap .season-pill.active")?.getAttribute("data-season-num") || 0);
  if (activeSeasonNum === nextInfo.season && existingCb) {
    existingCb.checked = true;
    existingCb.closest(".episode-row")?.classList.add("ep-watched");
    const seasonNextBtn = document.getElementById("btnSeasonQuickCheckNext");
    const afterNext = getNextEpisodeAfter(item, nextInfo);
    if (seasonNextBtn) {
      if (afterNext) seasonNextBtn.innerHTML = `${copyCaption('mark-next-episode','✓ סמן וי')} (${shownEpisode(afterNext,{slot:'mark-next-episode'})})`;
      else seasonNextBtn.remove();
    }
    focusEpisodeRowInModal(nextInfo.key);
  } else {
    switchModalSeasonAndFocus(item, nextInfo.season, nextInfo.key);
  }

  showToast(`✓ סומן וי על ${nextInfo.key} בסדרה "${mediaDisplayTitle(item)}"`, "success");
}

function isGenericEpisodeTitle(name, epNum) {
  const s = String(name || "").trim();
  if (!s) return true;
  return /^(פרק|episode|ep\.?|chapter|part|תוכנית|פרק מס['׳]?)\s*#?\d+$/i.test(s) || s === String(epNum);
}

function episodeTextKey(text) {
  return String(text || "").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function usableEpisodeOverview(value, epNum, ...titles) {
  const text = typeof value === "string" ? value.trim() : "";
  const key = episodeTextKey(text);
  if (!key || isGenericEpisodeTitle(text, epNum) || titles.some(title => episodeTextKey(title) === key)) return "";
  if (/^(?:tba|tbd|no synopsis|no overview|no description available|אין תיאור|אין תקציר)[.!]?$/iu.test(text)) return "";
  return text;
}

function tvMazeEpisodeText(html) {
  // A template is inert: decode entities and keep paragraph breaks without attaching provider markup.
  const template = document.createElement("template");
  template.innerHTML = String(html || "").replace(/<br\s*\/?\s*>|<\/(?:p|div|li)>/gi, "\n");
  template.content.querySelectorAll("script,style").forEach(el => el.remove());
  return template.content.textContent.replace(/[^\S\r\n]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

async function fetchTvMazeEpisodes(item, seasonNum) {
  let showId = Number(item._tvmazeId || (/^tvm_\d+$/.test(String(item.id)) ? String(item.id).slice(4) : 0));
  if (!(Number.isSafeInteger(showId) && showId > 0)) {
    let imdb = [item.imdb_id, item.ratings?.imdbId].find(id => /^tt\d+$/.test(id || ""));
    if (!imdb && state.settings.tmdbKey?.trim() && /^\d+$/.test(String(item.id))) {
      const ids = await tmdbFetch(`/tv/${item.id}/external_ids`, {}, 2000).catch(() => null);
      if (/^tt\d+$/.test(ids?.imdb_id || "")) imdb = ids.imdb_id;
    }
    if (imdb) {
      const show = await fetchJsonWithTimeout(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdb)}`, {}, 2600);
      if (show?.externals?.imdb === imdb) showId = Number(show.id);
    } else {
      const title = getBestEnglishTitle(item) || item.title;
      const year = String(item.release_year || "").slice(0, 4);
      // A fuzzy first result is not enough to identify a series, especially with remakes.
      if (title && /^\d{4}$/.test(year)) {
        const hits = await fetchJsonWithTimeout(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(title)}`, {}, 2600);
        const titleKeys = [title, item.en_title, item.original_title, item.title].map(episodeTextKey).filter(Boolean);
        const exact = (Array.isArray(hits) ? hits : []).map(x => x?.show).filter(show =>
          titleKeys.includes(episodeTextKey(show?.name)) && show?.premiered?.slice(0, 4) === year);
        if (exact.length === 1) showId = Number(exact[0].id);
      }
    }
  }
  if (!(Number.isSafeInteger(showId) && showId > 0)) return null;
  const suffix = Number(seasonNum) === 0 ? "?specials=1" : "";
  const rows = await fetchJsonWithTimeout(`https://api.tvmaze.com/shows/${showId}/episodes${suffix}`, {}, 3200);
  return Array.isArray(rows) ? rows.filter(ep => ep && (seasonNum !== 0 || ep.type !== "regular")) : null;
}

function tvMazeEpisodeFields(hit) {
  if (!hit) return {};
  const name = String(hit.name || "").trim();
  const overview = usableEpisodeOverview(tvMazeEpisodeText(hit.summary), hit.number, name);
  const sourceUrl = /^https:\/\/www\.tvmaze\.com\/episodes\/\d+(?:\/[a-z0-9-]+)?$/i.test(hit.url || "") ? hit.url : "https://www.tvmaze.com/";
  return { name, en_name: name, overview, overview_source: overview ? "tvmaze" : "", overview_url: sourceUrl, air_date: hit.airdate || "", runtime: hit.runtime || 0 };
}

function matchingTvMazeEpisode(ep, episodes, rows) {
  // TVmaze may use broadcast years as seasons while TMDB uses arcs. Never assume
  // season or episode numbers refer to the same broadcast across providers.
  const titles = [ep.match_name, ep.en_name, ep.name].filter(name => !isGenericEpisodeTitle(name, ep.ep_num)).map(episodeTextKey);
  const date = ep.air_date;
  const sameDate = date ? rows.filter(hit => hit.airdate === date) : [];
  const named = (sameDate.length ? sameDate : rows).filter(hit => titles.includes(episodeTextKey(hit.name)));
  if (named.length === 1 && (!date || !named[0].airdate || date === named[0].airdate)) return named[0];
  if (sameDate.length === 1 && episodes.filter(other => other.air_date === date).length === 1
      && !rows.some(hit => hit.airdate !== date && titles.includes(episodeTextKey(hit.name)))) return sameDate[0];
  return null;
}

// Keep these verified translations usable without a translation API. The series,
// season, absolute episode number and air date must all match the verified records.
const verifiedHebrewEpisodeOverviews = {
  209: ["2011-04-28", "קאקאשי מחליט לרדוף אחרי סאקורה כדי לעצור אותה, ואילו יאמאטו ונארוטו מקבלים הוראה לחזור לכפר העלה. בינתיים, סאסקה מתעמת עם דאנזו לאחר שהוא רואה את עיני השארינגאן הרבות המושתלות בזרועו הימנית.", "44148/naruto-shippuden-2011-04-28-danzos-right-arm"],
  210: ["2011-05-05", "הג׳וטסו המסתורי של דאנזו מונע מסאסקה להנחית עליו מכה ישירה. בזמן שקארין מנסה להבין את הטכניקה של דאנזו, מאדארה מזהה אותה כאיזאנאגי.", "44149/naruto-shippuden-2011-05-05-the-forbidden-visual-jutsu"],
  211: ["2011-05-12", "דאנזו משוכנע שניצח את סאסקה, אבל אינו יודע שסאסקה לכד אותו בגנג׳וטסו עוד לפני חילופי המהלומות האחרונים ביניהם.", "44150/naruto-shippuden-2011-05-12-danzo-shimura"]
};

function verifiedEpisodeOverview(item, seasonNum, ep, lang) {
  if (lang !== "he" || !["31910", "tvm_488"].includes(String(item.id))) return null;
  if (Number(seasonNum) === 11 && ep.ep_num === 226 && ep.air_date === "2011-08-25") {
    return { text: "בדרך לארץ הברק, הספינה של נארוטו נקלעת לסערה. כשהצוות יוצא ממנה, שודדי ים מנסים להטביע את הספינה וללכוד את אנשי הצוות. יאמאטו מגן על הספינה בטכניקת עץ, והצוות נמלט מתחת למים בכלי דמוי צוללת, שמתפרק עד מהרה. הם נסחפים למערה תת־ימית מתחת לאי שהשודדים השתלטו עליו. תושבי האי מצאו מקלט במערות, אך איש מהם לא שרד. נארוטו נשבע לנקום את מותם. בעזרת המעיינות החמים שמתחת לאי הוא מצליח לשגר את הספינה מלוע הר הגעש הרדום, ולהביס את השודדים.",
      source: "tmdb", url: "https://www.themoviedb.org/tv/31910/season/11/episode/226", lang: "he", translated: true };
  }
  if (Number(seasonNum) !== 10) return null;
  const row = verifiedHebrewEpisodeOverviews[ep.ep_num];
  if (row?.[0] !== ep.air_date) return null;
  return { text: row[1], source: "tvmaze", url: `https://www.tvmaze.com/episodes/${row[2]}`, lang: "he", translated: true };
}

function episodeOverviewMatchesLanguage(text, lang) {
  const letters = text.match(/\p{L}/gu) || [];
  if (!letters.length) return false;
  const script = lang === "he" ? /\p{Script=Hebrew}/gu : /\p{Script=Latin}/gu;
  // Names and acronyms can retain their spelling, but a full foreign-language
  // synopsis must never appear as the localized episode description.
  if ((text.match(script) || []).length / letters.length < (lang === "he" ? 0.66 : 0.90)) return false;
  return lang !== "he" || text.split(/[.!?\n]+/u).every(part => {
    const words = part.trim().split(/\s+/u);
    return words.length < 5 || /\p{Script=Hebrew}/u.test(part);
  });
}

function nativeEpisodeOverview(candidate, lang) {
  if (!candidate?.text || !episodeOverviewMatchesLanguage(candidate.text, lang)) return false;
  return lang === "he" || candidate.lang === "en";
}

// MyMemory limits requests to 500 UTF-8 bytes. Split at word boundaries first
// (and by code point for long tokens or text with no spaces), never by JS length.
function episodeTranslationChunks(text, maxBytes) {
  const encoder = new TextEncoder();
  let chunk = "", size = 0;
  const chunks = [];
  for (const token of text.match(/\S+\s*/gu) || []) {
    const bytes = encoder.encode(token).length;
    if (chunk && size + bytes > maxBytes) { chunks.push(chunk.trim()); chunk = ""; size = 0; }
    if (bytes <= maxBytes) { chunk += token; size += bytes; continue; }
    for (const char of token) {
      const length = encoder.encode(char).length;
      if (size + length > maxBytes) { chunks.push(chunk.trim()); chunk = ""; size = 0; }
      chunk += char; size += length;
    }
  }
  if (chunk.trim()) chunks.push(chunk.trim());
  return chunks.filter(Boolean);
}

async function translateEpisodeOverview(candidate, lang, isCurrent) {
  const text = candidate.text;
  const key = `ep-overview-v2:${lang}:${text}`;
  const cached = transLocalCache[key];
  if (typeof cached === "string" && episodeOverviewMatchesLanguage(cached, lang)) return cached;
  if (!navigator.onLine) return "";
  const source = /^[a-z]{2}$/.test(candidate.lang || "") && candidate.lang !== lang ? candidate.lang : "auto";
  const target = lang === "he" ? "iw" : "en";
  const usable = (value, input) => typeof value === "string" && episodeOverviewMatchesLanguage(value, lang)
    && episodeTextKey(value) !== episodeTextKey(input) && !/MYMEMORY WARNING/i.test(value);
  const parts = text.replace(/\r\n?|[\u2028\u2029]/gu, "\n").split(/(\n+)/u);
  for (let i = 0; i < parts.length; i += 2) {
    if (!parts[i].trim()) continue;
    const translated = [];
    for (const piece of episodeTranslationChunks(parts[i], 1500)) {
      if (!isCurrent()) return "";
      const params = new URLSearchParams({ client: "gtx", sl: source, tl: target, dt: "t", q: piece });
      const result = await fetchJsonWithTimeout(`https://translate.googleapis.com/translate_a/single?${params}`, { cache: "no-store" }, 3200);
      if (!isCurrent()) return "";
      let out = Array.isArray(result?.[0]) ? result[0].map(segment => typeof segment?.[0] === "string" ? segment[0] : "").join("").trim() : "";
      if (!usable(out, piece)) {
        const detected = String(result?.[2] || "").replace(/^iw$/, "he");
        const backupSource = source !== "auto" ? source : /^[a-z]{2}$/.test(detected) ? detected : "";
        if (!backupSource || backupSource === lang) return "";
        const backupText = [];
        for (const segment of episodeTranslationChunks(piece, 480)) {
          const args = new URLSearchParams({ q: segment, langpair: `${backupSource}|${lang}` });
          const backup = await fetchJsonWithTimeout(`https://api.mymemory.translated.net/get?${args}`, { cache: "no-store" }, 3000);
          if (!isCurrent()) return "";
          const value = tvMazeEpisodeText(backup?.responseData?.translatedText);
          if (Number(backup?.responseStatus) !== 200 || backup.quotaFinished || !usable(value, segment)) return "";
          backupText.push(value);
        }
        out = backupText.join(" ");
      }
      translated.push(out);
    }
    parts[i] = translated.join(" ");
  }
  const out = parts.join("").trim();
  if (!isCurrent() || !episodeOverviewMatchesLanguage(out, lang)) return "";
  transLocalCache[key] = out;
  saveTransCache();
  return out;
}

function renderEpisodeOverview(ep, overviewId, status = "missing") {
  const retry = `<button type="button" class="ep-overview-retry btn btn-glass btn-sm" data-retry-overview>${searchLanguage("נסה שוב", "Retry")}</button>`;
  const message = status === "pending" ? searchLanguage("מתרגם את תיאור הפרק…", "Translating episode description…")
    : status === "lookup" ? searchLanguage("מחפש תיאור לפרק…", "Looking for an episode description…")
    : status === "lookup-failed" ? searchLanguage("לא הצלחנו לבדוק את מקורות התיאור כרגע.", "Could not check the description sources right now.")
    : searchLanguage("לא נמצא תיאור לפרק במקורות הזמינים.", "No episode description was found in the available sources.");
  if (!ep?.text) return `<p class="ep-overview-missing" role="status">${message}</p>${status === "lookup-failed" ? retry : ""}`;
  const originalNotice = status === "original" ? `<p class="ep-overview-missing" role="status">${searchLanguage("התרגום לא הצליח כרגע. מוצג התיאור המקורי.", "Translation did not finish. Showing the original description.")}</p>${retry}` : "";
  const read = searchLanguage("הרחב את התיאור", "Expand description");
  const less = searchLanguage("צמצם את התיאור", "Collapse description");
  const source = ep.source === "tvmaze"
    ? `<p class="ep-overview-source">${ep.translated ? searchLanguage("תרגום של ", "Translated from ") : ""}<bdi dir="ltr"><a href="${escapeHtml(ep.url)}" target="_blank" rel="noopener noreferrer">TVmaze</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA</a></bdi></p>` : ep.source === "tmdb" && ep.url
      ? `<p class="ep-overview-source">${searchLanguage("תרגום של ", "Translated from ")}<a href="${escapeHtml(ep.url)}" target="_blank" rel="noopener noreferrer">TMDB</a></p>` : "";
  return `${originalNotice}<p id="${overviewId}" class="ep-overview ep-overview-text" dir="auto">${escapeHtml(ep.text)}</p>
    <button type="button" class="ep-description-action" aria-expanded="false" aria-controls="${overviewId}" aria-label="${read}" title="${read}" data-expand-label="${read}" data-collapse-label="${less}" hidden><svg class="ep-description-chevron" aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="m3.5 6 4.5 4.5L12.5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>${source}`;
}

let episodeOverviewObserver = null;
function bindEpisodeOverviewDisclosure(slot, observer) {
  const text = slot.querySelector(".ep-overview-text");
  const button = slot.querySelector(".ep-description-action");
  if (!text || !button) return;
  let expanded = false;
  const refresh = () => {
    if (!text.clientWidth) return;
    const maxHeight = 2 * parseFloat(getComputedStyle(text).lineHeight);
    // scrollHeight includes hidden lines even when the preview is clamped.
    const overflows = text.scrollHeight > Math.ceil(maxHeight);
    if (!overflows) expanded = false;
    text.classList.toggle("ep-overview-clamped", overflows && !expanded);
    text.classList.toggle("ep-overview-clickable", overflows && !expanded);
    button.hidden = !overflows;
    button.setAttribute("aria-expanded", String(expanded));
    const label = expanded ? button.dataset.collapseLabel : button.dataset.expandLabel;
    button.setAttribute("aria-label", label);
    button.title = label;
  };
  button.addEventListener("click", () => { expanded = !expanded; refresh(); });
  text.addEventListener("click", () => {
    if (!text.classList.contains("ep-overview-clickable") || window.getSelection()?.toString()) return;
    expanded = true;
    refresh();
  });
  refresh();
  observer?.observe(text);
  text.refreshEpisodeDisclosure = refresh;
}

function uniqueEpisodeOverviewCandidates(candidates) {
  const unique = new Map();
  for (const candidate of candidates.filter(c => c.text)) {
    const key = episodeTextKey(candidate.text);
    if (!unique.has(key) || (!unique.get(key).lang && candidate.lang)) unique.set(key, candidate);
  }
  return [...unique.values()];
}

async function localizePendingEpisodeOverviews(pending, lang, isCurrent, observer) {
  let i = 0;
  const resolve = async row => {
    const { slot, overviewId, candidates, getAlternatives } = row;
    if (!isCurrent() || !slot?.isConnected) return;
    const current = () => isCurrent() && slot.isConnected;
    // Keep the source visible during a manual retry, including when offline.
    const retryButton = slot.querySelector("[data-retry-overview]");
    if (retryButton) { retryButton.disabled = true; retryButton.setAttribute("aria-busy", "true"); }
    const attempted = new Set();
    const localize = async rows => {
      const native = rows.find(candidate => nativeEpisodeOverview(candidate, lang));
      if (native) return native;
      for (const candidate of rows) {
        if (!current()) return null;
        const key = `${episodeTextKey(candidate.text)}:${candidate.lang || ""}`;
        if (attempted.has(key)) continue;
        attempted.add(key);
        const text = await translateEpisodeOverview(candidate, lang, current);
        if (text) return { ...candidate, text, lang, translated: true };
      }
      return null;
    };
    let localized = await localize(candidates);
    let alternatives = { rows: [], complete: false };
    if (!localized && current() && navigator.onLine) {
      alternatives = await getAlternatives().catch(() => alternatives);
      if (current()) localized = await localize(alternatives.rows);
    }
    if (!current()) return;
    const original = row.original ||= candidates[0] || alternatives.rows[0];
    if (localized || !original || !retryButton) {
      // Unobserve removed text before binding the replacement.
      const oldText = slot.querySelector(".ep-overview-text");
      if (oldText) observer?.unobserve(oldText);
      slot.innerHTML = renderEpisodeOverview(localized || original, overviewId,
        localized ? "ready" : original ? "original" : alternatives.complete ? "missing" : "lookup-failed");
      bindEpisodeOverviewDisclosure(slot, observer);
    } else {
      retryButton.disabled = false;
      retryButton.removeAttribute("aria-busy");
      return;
    }
    slot.querySelector("[data-retry-overview]")?.addEventListener("click", () => resolve(row));
  };
  const worker = async () => {
    while (isCurrent() && i < pending.length) await resolve(pending[i++]);
  };
  await Promise.all(Array.from({ length: Math.min(3, pending.length) }, worker));
}

async function translateEpisodeTitlesBatch(titles, targetLang) {
  if (!navigator.onLine || targetLang !== "he" || !titles.length) return titles;
  const out = titles.slice();
  const pendingIdx = [];

  titles.forEach((txt, idx) => {
    const clean = (txt || "").trim();
    if (!clean || !needsTranslation(clean, targetLang)) return;
    const cKey = `ep_${targetLang}:${clean.toLowerCase()}`;
    if (transLocalCache[cKey]) out[idx] = transLocalCache[cKey];
    else pendingIdx.push(idx);
  });

  // תרגום מרוכז בקבוצות קטנות (בקשה אחת מהירה לכל העונה)
  let ptr = 0;
  while (ptr < pendingIdx.length) {
    const batchIdx = [];
    let charCount = 0;
    while (ptr < pendingIdx.length && batchIdx.length < 22 && charCount < 1100) {
      const idx = pendingIdx[ptr];
      batchIdx.push(idx);
      charCount += titles[idx].length + 2;
      ptr++;
    }
    const joined = batchIdx.map(i => titles[i].replace(/\r?\n/g, " ")).join("\n");
    const gtx = await fetchJsonWithTimeout(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(joined)}`,
      {},
      2600
    );
    if (Array.isArray(gtx?.[0])) {
      const mergedText = gtx[0].map(seg => seg?.[0] || "").join("");
      const splitLines = mergedText.split(/\r?\n/).map(s => s.trim());
      if (splitLines.length === batchIdx.length) {
        batchIdx.forEach((origIdx, k) => {
          if (splitLines[k]) {
            out[origIdx] = splitLines[k];
            transLocalCache[`ep_${targetLang}:${titles[origIdx].trim().toLowerCase()}`] = splitLines[k];
          }
        });
        saveTransCache();
      }
    }
  }
  return out;
}

async function loadSeasonEpisodes(item, seasonNum, opts = {}) {
  const container = document.getElementById("episodesContainer");
  if (!container) return;
  episodeOverviewObserver?.disconnect();
  episodeOverviewObserver = null;
  const lang = state.settings.lang === "he" ? "he" : "en";
  const loadToken = (Number(container.dataset.loadToken) || 0) + 1;
  container.dataset.loadToken = String(loadToken);
  container.dataset.episodeLanguage = lang;
  const isCurrent = () => container.isConnected && container.dataset.loadToken === String(loadToken) && state.settings.lang === lang;
  container.innerHTML = `<div style="padding:8px;">${renderInlineLoader(searchLanguage(`טוען פרקים ותיאורים לעונה ${seasonNum}…`, `Loading season ${seasonNum} episodes and descriptions…`))}</div>`;

  let episodes = [];
  const hasTmdb = Boolean((state.settings.tmdbKey || "").trim()) && /^\d+$/.test(String(item.id));
  const seasonPath = `/tv/${item.id}/season/${seasonNum}`;
  const tmdbSeason = async language => {
    const data = await tmdbFetch(seasonPath, { language }, 4000).catch(() => null);
    return Array.isArray(data?.episodes) ? data.episodes.filter(ep => Number.isSafeInteger(ep?.episode_number) && ep.episode_number > 0) : null;
  };
  let tmdbFailed = false;
  if (hasTmdb) {
    const primaryRes = await tmdbSeason(lang === "he" ? "he-IL" : "en-US");
    if (!isCurrent()) return;
    const primary = primaryRes || [];
    const needsEnglish = lang !== "en" && (!primary.length || primary.some(ep =>
      isGenericEpisodeTitle(ep.name, ep.episode_number) || !episodeOverviewMatchesLanguage(usableEpisodeOverview(ep.overview, ep.episode_number, ep.name), lang)));
    const englishRes = needsEnglish ? await tmdbSeason("en-US") : null;
    if (!isCurrent()) return;
    const english = englishRes || [];
    if (primaryRes === null && (!needsEnglish || englishRes === null)) tmdbFailed = true;
    if (!isCurrent()) return;
    const localMap = new Map(primary.map(ep => [ep.episode_number, ep]));
    const enMap = new Map(english.map(ep => [ep.episode_number, ep]));
    const epNums = [...new Set([...localMap.keys(), ...enMap.keys()])].sort((a, b) => a - b);
    episodes = epNums.map(num => {
      const ep = localMap.get(num);
      const en = enMap.get(num);
      const enName = isGenericEpisodeTitle(en?.name, num) ? "" : en.name.trim();
      const name = !isGenericEpisodeTitle(ep?.name, num) ? ep.name.trim() : (enName || ep?.name?.trim() || "");
      const localOverview = usableEpisodeOverview(ep?.overview, num, ep?.name, enName);
      const enOverview = usableEpisodeOverview(en?.overview, num, en?.name, name);
      return {
        ep_num: num, name, en_name: "", match_name: enName,
        overview: localOverview || enOverview,
        overview_source: !localOverview && enOverview ? "tmdb-en" : "",
        overview_candidates: [
          { text: localOverview, lang: lang === "en" || (localOverview && localOverview === enOverview) ? "en" : "", source: "tmdb" },
          { text: enOverview, lang: "en", source: "tmdb" }
        ],
        air_date: ep?.air_date || en?.air_date || "", runtime: ep?.runtime || en?.runtime || 0
      };
    });
  }

  const originalLang = String(item.original_language || "").toLowerCase();
  const tvMazeNeeded = navigator.onLine && (!episodes.length || episodes.some(ep => !ep.overview || isGenericEpisodeTitle(ep.name, ep.ep_num)));
  const hasOriginalLocale = hasTmdb && /^[a-z]{2}$/.test(originalLang) && !["he", "en"].includes(originalLang);
  const originalNeeded = hasOriginalLocale && episodes.some(ep => !ep.overview);
  let tvMazeRequest, originalRequest;
  const getTvMaze = () => tvMazeRequest ||= fetchTvMazeEpisodes(item, seasonNum).catch(() => null);
  const getOriginal = () => originalRequest ||= tmdbSeason(originalLang);
  const [tvMazeResult, originalResult] = await Promise.all([
    tvMazeNeeded ? getTvMaze() : null,
    originalNeeded ? getOriginal() : null
  ]);
  if (tvMazeNeeded && !tvMazeResult) tvMazeRequest = null;
  if (originalNeeded && !originalResult) originalRequest = null;
  const tvMaze = tvMazeResult || [], original = originalResult || [];
  if (!isCurrent()) return;
  const originalMap = new Map(original.map(ep => [ep.episode_number, ep]));
  const metaSeason = (item.seasons_meta || []).find(s => Number(s.season_number) === Number(seasonNum));
  if (!episodes.length) {
    const start = Number(metaSeason?.first_ep);
    const finish = Number(metaSeason?.last_ep);
    const count = Number(metaSeason?.episode_count);
    if (start > 1 && finish - start + 1 === count && finish <= tvMaze.length && tvMaze.length === Number(item.number_of_episodes)
      && tvMaze.every((ep, i) => ep.airdate && (!i || tvMaze[i - 1].airdate < ep.airdate))) {
      // Previously verified continuous numbering, and both catalogs cover the same complete air order.
      episodes = tvMaze.slice(start - 1, finish).map((ep, i) => ({ ...tvMazeEpisodeFields(ep), ep_num: start + i }));
    } else if (!(start > 1)) {
      const direct = tvMaze.filter(ep => Number(ep.season) === Number(seasonNum) && Number.isSafeInteger(ep.number) && ep.number > 0);
      if (!count || !hasTmdb || direct.length === count) episodes = direct.map(ep => ({ ...tvMazeEpisodeFields(ep), ep_num: ep.number }));
    }
  } else {
    episodes = episodes.map(ep => {
      const hit = matchingTvMazeEpisode(ep, episodes, tvMaze);
      const fallback = tvMazeEpisodeFields(hit);
      const orig = originalMap.get(ep.ep_num);
      const originalOverview = usableEpisodeOverview(orig?.overview, ep.ep_num, orig?.name, ep.name, ep.en_name);
      const generic = isGenericEpisodeTitle(ep.name, ep.ep_num);
      return {
        ...ep,
        name: generic ? (fallback.name || ep.name) : ep.name,
        en_name: ep.en_name || (generic ? fallback.en_name : "") || "",
        overview: ep.overview || fallback.overview || originalOverview,
        overview_source: ep.overview ? ep.overview_source : (fallback.overview_source || (originalOverview ? "tmdb-original" : "")),
        overview_url: fallback.overview_url,
        overview_candidates: [
          ...(ep.overview_candidates || []),
          { text: fallback.overview, lang: "en", source: "tvmaze", url: fallback.overview_url },
          { text: originalOverview, lang: originalLang, source: "tmdb" }
        ],
        runtime: ep.runtime || fallback.runtime || orig?.runtime || 45
      };
    });
  }

  // 3) תרגום מרוכז ומהיר לעברית עבור כותרות שנמשכו באנגלית (כשהאפליקציה בעברית)
  if (state.settings.lang === "he" && episodes.length > 0) {
    const rawNames = episodes.map(ep => (!isGenericEpisodeTitle(ep.name, ep.ep_num) ? ep.name : ""));
    const translatedNames = await translateEpisodeTitlesBatch(rawNames, "he");
    episodes = episodes.map((ep, idx) => {
      const tr = translatedNames[idx];
      if (tr && tr !== ep.name) {
        return { ...ep, en_name: ep.en_name || ep.name, name: tr };
      }
      return ep;
    });
  }

  // Do not fabricate placeholder rows with fake year/runtime when catalogs return no episodes for this season.
  const hasCatalogEpisodes = episodes.length > 0;
  const catalogFetchFailed = !hasCatalogEpisodes && (tmdbFailed || (tvMazeNeeded && tvMazeResult === null));
  if (hasCatalogEpisodes) {
    episodes = episodes.map(ep => ({
      ...ep,
      name: ep.name || searchLanguage(`פרק ${ep.ep_num}`, `Episode ${ep.ep_num}`),
      runtime: ep.runtime || 45
    }));
  }

  // מוודא שהמשתמש לא עבר בינתיים לעונה אחרת בזמן הטעינה
  if (!isCurrent()) return;

  // הסתרת פרקים שטרם שודרו (תאריך עתידי / טרם יצאו) + מניעת הצגת פרקי Placeholder עתידיים כגון "Episode 1" בסוף עונה 1
  const todayIso = new Date().toISOString().slice(0, 10);
  const unreleasedEpisodes = [];
  if (hasCatalogEpisodes) {
    const releasedOnly = [];
    episodes.forEach(ep => {
      const ad = String(ep.air_date || "").slice(0, 10);
      const isFuture = /^\d{4}-\d{2}-\d{2}$/.test(ad) && ad > todayIso;
      if (isFuture) unreleasedEpisodes.push(ep);
      else releasedOnly.push(ep);
    });
    episodes = releasedOnly;
  }

  // עדכון טווח הפרקים המדויק של העונה (רק פרקים שכבר יצאו, כולל סימון עונה ריקה/טרם שודרה כדי שלא תופיע כ-S4E1 ב"בצפייה כעת")
  const shouldRecordMeta = (hasCatalogEpisodes) || (!hasCatalogEpisodes && !catalogFetchFailed);
  if (shouldRecordMeta) {
    item.seasons_meta = Array.isArray(item.seasons_meta) ? item.seasons_meta.slice() : [];
    const sIdx = item.seasons_meta.findIndex(s => Number(s.season_number) === Number(seasonNum));
    const prevMeta = sIdx !== -1 ? item.seasons_meta[sIdx] : {};
    let metaPatch;
    if (hasCatalogEpisodes && episodes.length > 0) {
      const epNums = episodes.map(e => Number(e.ep_num)).filter(n => Number.isFinite(n) && n > 0);
      const firstEp = epNums.length ? Math.min(...epNums) : 1;
      const lastEp = epNums.length ? Math.max(...epNums) : episodes.length;
      metaPatch = {
        ...prevMeta,
        season_number: Number(seasonNum),
        name: prevMeta.name || `עונה ${seasonNum}`,
        episode_count: episodes.length,
        released_count: episodes.length,
        has_released_episodes: true,
        first_ep: firstEp,
        last_ep: lastEp
      };
    } else {
      const futureDate = unreleasedEpisodes
        .map(ep => String(ep.air_date || "").slice(0, 10))
        .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort()[0] || "";
      metaPatch = {
        ...prevMeta,
        season_number: Number(seasonNum),
        name: prevMeta.name || `עונה ${seasonNum}`,
        released_count: 0,
        has_released_episodes: false,
        next_air_date: futureDate || prevMeta.next_air_date || "",
        checked_at: todayIso
      };
    }
    if (sIdx !== -1) item.seasons_meta[sIdx] = metaPatch;
    else item.seasons_meta.push(metaPatch);
    item.seasons_meta.sort((a, b) => Number(a.season_number) - Number(b.season_number));
    if (state.library[item.key]) {
      state.library[item.key].seasons_meta = item.seasons_meta;
      saveLocalLibrary();
      updateEpisodeProgressBadge(item);
      renderContinueWatchingSection(Object.values(state.library));
      renderLibrary();
    }
  }

  item.watchedEpisodes = item.watchedEpisodes || {};
  const allWatched = episodes.length > 0 && episodes.every(ep => Boolean(item.watchedEpisodes[`S${seasonNum}E${ep.ep_num}`]));
  const lastInfo = getContinueWatchingAnchorInfo(item);
  const nextInfo = getNextEpisodeAfter(item, lastInfo);

  const getAlternativesForEpisode = async ep => {
    if (!hasCatalogEpisodes) return { rows: [], complete: false };
    const [tmdbDetail, mazeRows, originalRows] = await Promise.all([
      hasTmdb ? tmdbFetch(`${seasonPath}/episode/${ep.ep_num}/translations`, {}, 3200).catch(() => null) : null,
      getTvMaze(),
      hasOriginalLocale ? getOriginal() : null
    ]);
    if (!mazeRows) tvMazeRequest = null;
    if (!originalRows) originalRequest = null;
    const details = Array.isArray(tmdbDetail?.translations) ? tmdbDetail.translations : null;
    const hit = tvMazeEpisodeFields(matchingTvMazeEpisode(ep, episodes, mazeRows || []));
    const originalEpisode = originalRows?.find(row => row.episode_number === ep.ep_num && (!row.air_date || !ep.air_date || row.air_date === ep.air_date));
    const clean = text => usableEpisodeOverview(text, ep.ep_num, ep.name, ep.en_name, ep.match_name, originalEpisode?.name);
    const localeRank = code => code === lang ? 0 : code === "en" ? 1 : code === originalLang ? 2 : 3;
    const rows = uniqueEpisodeOverviewCandidates([
      ...(details || []).map(r => ({ text: clean(r?.data?.overview), lang: r?.iso_639_1, source: "tmdb" }))
        .sort((a, b) => localeRank(a.lang) - localeRank(b.lang)),
      { text: clean(hit.overview), lang: "en", source: "tvmaze", url: hit.overview_url },
      { text: clean(originalEpisode?.overview), lang: originalLang, source: "tmdb" }
    ]);
    // Check the application's catalogs without claiming absence after a failed request.
    const complete = Boolean(mazeRows) && (!hasTmdb || Boolean(details))
      && (!hasOriginalLocale || Boolean(originalRows));
    return { rows, complete };
  };
  const pendingOverviews = [];
  const localizedOverviews = episodes.map(ep => {
    const candidates = (ep.overview_candidates || [{ text: ep.overview, lang: "en", source: ep.overview_source, url: ep.overview_url }]).filter(c => c.text);
    const native = candidates.find(c => nativeEpisodeOverview(c, lang));
    const known = native || verifiedEpisodeOverview(item, seasonNum, ep, lang);
    return { known, candidates: uniqueEpisodeOverviewCandidates(candidates) };
  });

  const nextUnreleasedDate = unreleasedEpisodes
    .map(ep => String(ep.air_date || "").slice(0, 10))
    .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()[0] || "";
  const upcomingNoteHtml = nextUnreleasedDate
    ? `<div class="upcoming-ep-note">🕒 ${searchLanguage(`פרק הבא טרם שודר — צפוי לצאת בתאריך ${nextUnreleasedDate}`, `Next episode hasn't aired yet — expected on ${nextUnreleasedDate}`)}</div>`
    : "";

  const emptySeasonHtml = !hasCatalogEpisodes
    ? `<div class="empty-state" style="padding:20px 14px; text-align:center;">
        <div style="margin-bottom:8px;">${catalogFetchFailed
          ? `⚠️ ${searchLanguage("לא הצלחנו לטעון את רשימת הפרקים של עונה זו כרגע.", "Could not load this season's episode list right now.")}`
          : `🕒 ${searchLanguage("אין פרקים זמינים לעונה זו במקורות כרגע.", "No episodes are currently available for this season in the sources.")}`
        }</div>
        <div class="muted-text" style="font-size:0.86rem; margin-bottom:12px;">${catalogFetchFailed
          ? searchLanguage("בדוק את החיבור או את מפתח TMDB ונסה שוב.", "Check your connection or TMDB key and try again.")
          : searchLanguage("ייתכן שהעונה טרם שודרה או שטרם עודכנה ב-TMDB / TVmaze.", "This season may not have aired yet or hasn't been updated on TMDB / TVmaze.")
        }</div>
        <button id="btnRetrySeasonLoad" type="button" class="btn btn-glass btn-sm">🔄 ${catalogFetchFailed ? searchLanguage("נסה לטעון שוב", "Retry loading") : searchLanguage("בדוק שוב", "Check again")}</button>
      </div>`
    : episodes.length === 0
      ? `<div class="empty-state" style="padding:18px 12px;">🕒 ${searchLanguage("עונה זו טרם שודרה.", "This season has not aired yet.")}${nextUnreleasedDate ? `<br/><span class="muted-text">${searchLanguage(`פרק ראשון צפוי לצאת בתאריך ${nextUnreleasedDate}`, `First episode expected ${nextUnreleasedDate}`)}</span>` : ""}</div>`
      : "";

  container.innerHTML = `
    <div class="season-header-bar">
      <span class="muted-text">${shownValue('season-only',seasonNum,'',{slot:'season-heading'})}${hasCatalogEpisodes ? ` (${shownValue('count',episodes.length,'',{slot:'season-episode-count'})} ${copyCaption('unit-episodes',t('episodes'))})` : ""}</span>
      <div class="season-header-actions">
        ${hasCatalogEpisodes && nextInfo && episodes.length > 0 ? `<button id="btnSeasonQuickCheckNext" type="button" class="btn btn-sm btn-primary">${copyCaption('mark-next-episode','✓ סמן וי')} (${shownEpisode(nextInfo,{slot:'mark-next-episode'})})</button>` : ""}
        ${hasCatalogEpisodes && episodes.length > 0 ? `<button id="btnToggleWholeSeason" class="btn btn-sm ${allWatched ? "btn-danger" : "btn-accent"}">
          ${allWatched ? `✕ ${t("unmarkWholeSeason")}` : `✓ ${t("markWholeSeason")}`}
        </button>` : ""}
      </div>
    </div>
    ${emptySeasonHtml}
    ${episodes.map((ep, index) => {
      const epKey = `S${seasonNum}E${ep.ep_num}`;
      const checked = Boolean(item.watchedEpisodes[epKey]);
      const isLastMarked = lastInfo?.key === epKey;
      const isNextUp = nextInfo?.key === epKey && !checked;
      const showEnSub = ep.en_name && ep.en_name.toLowerCase() !== ep.name.toLowerCase();
      const { known, candidates } = localizedOverviews[index];
      const overviewId = `ep-overview-${index}`;
      if (!known && hasCatalogEpisodes) pendingOverviews.push({ index, overviewId, candidates, getAlternatives: () => getAlternativesForEpisode(ep) });
      const overviewStatus = known ? "ready" : candidates.length ? "pending" : hasCatalogEpisodes ? "lookup" : "lookup-failed";
      return `
        <div class="episode-row ep-disclosure-row ${checked ? "ep-watched" : ""} ${isLastMarked ? "ep-last-watched" : ""} ${isNextUp ? "ep-next-up" : ""}">
          <label class="ep-check-target">
            <input type="checkbox" aria-label="${escapeHtml(searchLanguage("נצפה", "Watched") + " " + epKey + " " + ep.name)}" data-ep-key="${epKey}" data-ep-runtime="${ep.runtime}" ${checked ? "checked" : ""} />
          </label>
          <div class="ep-info">
            <div class="ep-title" dir="auto">${shownValue('episode-only',ep.ep_num,'',{slot:'episode-row-number',sample:`episode-row-${seasonNum}-${ep.ep_num}`,className:'ep-num-tag'})}${isNextUp ? `<span class="ep-next-badge">▶️ הבא</span>` : ""} ${escapeHtml(ep.name)}${showEnSub ? ` <span class="ep-en-sub" dir="ltr">(${escapeHtml(ep.en_name)})</span>` : ""}</div>
            <div class="ep-description" data-overview-index="${index}">${renderEpisodeOverview(known, overviewId, overviewStatus)}</div>
            <div class="ep-meta">${ep.air_date ? `${shownValue('date',ep.air_date,'',{slot:'episode-row-date',sample:`episode-row-date-${seasonNum}-${ep.ep_num}`})} • ` : ''}${shownDuration(ep.runtime,'episode-row-runtime')}</div>
          </div>
        </div>
      `;
    }).join("")}
    ${upcomingNoteHtml}
  `;

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(entries => {
    entries.forEach(({ target }) => target.refreshEpisodeDisclosure?.());
  }) : null;
  episodeOverviewObserver = observer;
  const overviewSlots = container.querySelectorAll("[data-overview-index]");
  overviewSlots.forEach(slot => {
    bindEpisodeOverviewDisclosure(slot, observer);
    if (!hasCatalogEpisodes) slot.querySelector("[data-retry-overview]")?.addEventListener("click", () => {
      if (isCurrent()) loadSeasonEpisodes(item, seasonNum, opts);
    });
  });
  localizePendingEpisodeOverviews(pendingOverviews.map(row => ({ ...row, slot: overviewSlots[row.index] })), lang, isCurrent, observer);

  document.getElementById("btnRetrySeasonLoad")?.addEventListener("click", () => {
    if (isCurrent()) loadSeasonEpisodes(item, seasonNum, opts);
  });

  renderModalQuickNextBar(item);

  document.getElementById("btnSeasonQuickCheckNext")?.addEventListener("click", () => {
    markNextEpisodeFromModal(item);
  });

  document.getElementById("btnToggleWholeSeason")?.addEventListener("click", async () => {
    episodes.forEach(ep => {
      const epKey = `S${seasonNum}E${ep.ep_num}`;
      if (allWatched) delete item.watchedEpisodes[epKey];
      else item.watchedEpisodes[epKey] = ep.runtime;
    });
    if (!allWatched && episodes.length > 0) {
      item.lastWatchedEp = `S${seasonNum}E${episodes[episodes.length - 1].ep_num}`;
    } else {
      item.lastWatchedEp = getLastWatchedEpisodeInfo(item)?.key || "";
    }
    if (!item.category) item.category = "watched";
    item.updatedAt = new Date().toISOString();
    await saveItemToCloud(item);
    updateEpisodeProgressBadge(item);
    renderModalQuickNextBar(item);
    loadSeasonEpisodes(item, seasonNum);
    renderLibrary();
    renderStats();
  });

  container.querySelectorAll("[data-ep-key]").forEach(cb => {
    cb.addEventListener("change", async () => {
      const epKey = cb.getAttribute("data-ep-key");
      const runtime = Number(cb.getAttribute("data-ep-runtime")) || 45;
      if (cb.checked) {
        item.watchedEpisodes[epKey] = runtime;
        item.lastWatchedEp = epKey;
      } else {
        delete item.watchedEpisodes[epKey];
        if (item.lastWatchedEp === epKey) {
          item.lastWatchedEp = getLastWatchedEpisodeInfo(item)?.key || "";
        }
      }
      cb.closest(".episode-row").classList.toggle("ep-watched", cb.checked);
      container.querySelectorAll(".episode-row.ep-last-watched").forEach(r => r.classList.remove("ep-last-watched"));
      if (item.lastWatchedEp) {
        container.querySelector(`input[data-ep-key="${item.lastWatchedEp}"]`)?.closest(".episode-row")?.classList.add("ep-last-watched");
      }
      if (!item.category) item.category = "watched";
      item.updatedAt = new Date().toISOString();
      await saveItemToCloud(item);
      updateEpisodeProgressBadge(item);
      renderModalQuickNextBar(item);
      const seasonNextBtn = document.getElementById("btnSeasonQuickCheckNext");
      const updatedNext = getNextEpisodeAfter(item, getLastWatchedEpisodeInfo(item));
      if (seasonNextBtn && updatedNext) seasonNextBtn.innerHTML = `${copyCaption('mark-next-episode','✓ סמן וי')} (${shownEpisode(updatedNext,{slot:'mark-next-episode'})})`;
      renderLibrary();
      renderStats();
    });
  });

  if (opts.focusEpKey || opts.jumpToEpisodes) {
    focusEpisodeRowInModal(opts.focusEpKey, { scrollModalToSection: Boolean(opts.jumpToEpisodes) });
  }
}

// =========================================================================
// 🎨 שיתוף חברתי — כרטיס קולנועי מעוצב (900x1350) עם תמונה חסינת-CORS וכל הפרטים
// =========================================================================
async function openShareModal(item) {
  state.currentShareItem = item;
  const overlay = document.getElementById("shareModalOverlay");
  const wasHidden = overlay.classList.contains("hidden");
  overlay.classList.remove("hidden");
  if (wasHidden) pushNavHistoryEntry("modal", "share");
  await drawShareCard(item);
}

function closeShareModal(opts = {}) {
  const overlay = document.getElementById("shareModalOverlay");
  const wasOpen = overlay && !overlay.classList.contains("hidden");
  overlay?.classList.add("hidden");
  if (wasOpen && !opts.fromBack && !opts.skipHistoryBack) popModalHistoryIfTop("share");
}

async function loadCorsSafeImage(url) {
  if (!url) return null;
  const fullUrl = url.startsWith("http") ? url : new URL(url, location.href).toString();
  // ניסיון 1: Fetch -> Blob (עוקף מטמון לא-CORS של הדפדפן ומבטיח תמונה חדה)
  try {
    const res = await fetch(fullUrl, { mode: "cors", cache: "no-store" });
    if (res.ok) {
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = objUrl;
      });
      img._revokeUrl = objUrl;
      return img;
    }
  } catch {}

  // ניסיון 2: טעינת תמונה עם פרמטר cache-bust ו-crossOrigin
  try {
    const sep = fullUrl.includes("?") ? "&" : "?";
    return await new Promise((resolve, reject) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = `${fullUrl}${sep}cors=1`;
    });
  } catch {
    return null;
  }
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function drawShareCard(item, preview=null) {
  const canvas = preview?.canvas || document.getElementById("shareCardCanvas");
  const design=preview?.design || actualStudioDesign();
  const artwork=design?.visual?.objects?.['share-art'] || {};
  const ctx = canvas.getContext("2d");
  const W = 900, H = 1350;
  canvas.width = W;
  canvas.height = H;

  const artLang=preview?.lang || state.settings.lang;
  const isHe=artLang==='he';
  const artFormat=design?.visual?.formats?.[artLang]||{};
  const artValue=(kind,a,b)=>formatDisplay(kind,[String(a??''),String(b??'')],artFormat,artLang);
  const artCopy=key=>I18N[artLang]?.[key]||I18N.he[key]||key;
  const overviewText = !preview && needsTranslation(item.overview, state.settings.lang)
    ? await translateTextSmart(item.overview, state.settings.lang, item.title)
    : (item.overview || "");

  // 1) רקע קולנועי מדורג
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, artwork.bg || "#080c17");
  bgGrad.addColorStop(0.45, artwork.bg || "#151d38");
  bgGrad.addColorStop(1, artwork.bg || "#060912");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // טעינה מקבילית של פוסטר + רקע (Backdrop)
  const [posterImg, backdropImg] = preview ? [null,null] : await Promise.all([
    loadCorsSafeImage(posterUrl(item.poster_path, "w500")),
    item.backdrop_path ? loadCorsSafeImage(posterUrl(item.backdrop_path, "w780")) : Promise.resolve(null)
  ]);

  // 2) תמונת רקע עליונה מעודנת
  if (backdropImg) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    const scale = Math.max(W / backdropImg.width, 520 / backdropImg.height);
    const bw = backdropImg.width * scale, bh = backdropImg.height * scale;
    ctx.drawImage(backdropImg, (W - bw) / 2, 0, bw, bh);
    ctx.restore();
    const fade = ctx.createLinearGradient(0, 0, 0, 560);
    fade.addColorStop(0, "rgba(8,12,23,0.45)");
    fade.addColorStop(1, "#0d1324");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, W, 560);
    if (backdropImg._revokeUrl) URL.revokeObjectURL(backdropImg._revokeUrl);
  }

  // 3) מסגרת זהב קולנועית מעוגלת
  drawRoundedRectPath(ctx, 22, 22, W - 44, H - 44, 34);
  ctx.strokeStyle = artwork.border || "rgba(251, 191, 36, 0.52)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // 4) כותרת המותג + תגית קטגוריה
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  drawRoundedRectPath(ctx, W / 2 - 210, 48, 420, 48, 14);
  ctx.fillStyle = "rgba(245, 158, 11, 0.2)";
  ctx.fill();
  ctx.strokeStyle = artwork.border || "rgba(251, 191, 36, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fde68a";
  ctx.font = "900 24px Outfit, system-ui, sans-serif";
  ctx.fillText(design?.brand?.name || "MEIR DIRECTOR’S CUT", W / 2, 80, 397);

  const catColors = { like: "#34d399", watched: "#22d3ee", nope: "#fb7185", hide: "#c084fc" };
  const catLabel = (item.category || "PICK").toUpperCase();
  const catColor = catColors[item.category] || "#fbbf24";
  drawRoundedRectPath(ctx, W / 2 - 115, 110, 230, 38, 19);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fill();
  ctx.strokeStyle = catColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = catColor;
  ctx.font = "800 20px system-ui, sans-serif";
  ctx.fillText(`★ ${catLabel} ★`, W / 2, 136);

  // 5) פוסטר מעוגל חד עם צל
  const pw = 290, ph = 430, px = (W - pw) / 2, py = 166;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.75)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRectPath(ctx, px, py, pw, ph, 22);
  ctx.fillStyle = "#111827";
  ctx.fill();
  ctx.restore();

  if (posterImg) {
    ctx.save();
    drawRoundedRectPath(ctx, px, py, pw, ph, 22);
    ctx.clip();
    ctx.drawImage(posterImg, px, py, pw, ph);
    ctx.restore();
    if (posterImg._revokeUrl) URL.revokeObjectURL(posterImg._revokeUrl);
  } else {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 74px system-ui";
    ctx.fillText("🎬", W / 2, py + ph / 2 + 24);
  }
  drawRoundedRectPath(ctx, px, py, pw, ph, 22);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 6) שם הכותר ופרטי בסיס
  ctx.direction = isHe ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.fillStyle = artwork.text || "#ffffff";
  ctx.font = "900 42px Heebo, Outfit, system-ui, sans-serif";
  let curY = wrapCanvasText(ctx, item.title || "", W / 2, 650, W - 110, 48, 2);

  const isTv = item.media_type === "tv";
  const metaParts = [
    artCopy(isTv?'series':'movie'),
    item.release_year||'',
    isTv&&item.number_of_seasons?`${artValue('count',item.number_of_seasons)} ${artCopy('seasons')} • ${artValue('count',item.number_of_episodes)} ${artCopy('episodes')}`:'',
    item.total_runtime_mins?`⏱️ ${artValue('duration',item.total_runtime_mins)}`:''
  ].filter(Boolean).join('  •  ');

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 22px Heebo, system-ui, sans-serif";
  ctx.fillText(metaParts, W / 2, curY + 14,W-100);
  curY += 50;

  // 7) שורת דירוגים מעוצבת (ציון במאי + אתרים + דירוג אישי)
  const r = item.ratings || {};
  const unified = getUnifiedScore(item);
  const ratingBadges = [
    unified ? { txt: `🏆 ${artValue('rating-ratio',unified.score,100)}`, col: "#fde68a", bg: "rgba(245,158,11,0.28)" } : null,
    r.imdb ? { txt: `IMDb ${artValue('rating',r.imdb)}`, col: "#fbbf24", bg: "rgba(255,255,255,0.1)" } : null,
    r.rt ? { txt: `🍅 ${artValue('rating',r.rt)}`, col: "#fb7185", bg: "rgba(255,255,255,0.1)" } : null,
    r.tmdb ? { txt: `TMDB ${artValue('rating',r.tmdb)}`, col: "#38bdf8", bg: "rgba(255,255,255,0.1)" } : null,
    r.mc ? { txt: `MC ${artValue('rating',r.mc)}`, col: "#4ade80", bg: "rgba(255,255,255,0.1)" } : null,
    r.mal ? { txt: `MAL ${artValue('rating',r.mal)}`, col: "#818cf8", bg: "rgba(255,255,255,0.1)" } : null,
    item.userRating ? { txt: `⭐ ${artValue('rating-ratio',item.userRating,10)}`, col: "#ffffff", bg: "rgba(99,102,241,0.55)" } : null
  ].filter(Boolean).slice(0, 5);

  if (ratingBadges.length > 0) {
    ctx.direction = "ltr";
    ctx.font = "800 20px system-ui, sans-serif";
    const gap = 10;
    const widths = ratingBadges.map(b => Math.round(ctx.measureText(b.txt).width + 26));
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (ratingBadges.length - 1);
    let rx = (W - totalW) / 2;
    ratingBadges.forEach((b, i) => {
      drawRoundedRectPath(ctx, rx, curY - 22, widths[i], 36, 10);
      ctx.fillStyle = b.bg;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = b.col;
      ctx.textAlign = "center";
      ctx.fillText(b.txt, rx + widths[i] / 2, curY + 3);
      rx += widths[i] + gap;
    });
    curY += 42;
  }

  // 8) ז'אנרים + איפה לצפות
  ctx.direction = isHe ? "rtl" : "ltr";
  ctx.textAlign = "center";
  const genresStr = (item.genres || []).slice(0, 4).map(g => g.name).join(" • ");
  const provStr = (item.providers || []).slice(0, 3).map(p => p.name).join(", ");
  const subDetails = [genresStr ? `🎭 ${genresStr}` : "", provStr ? `📺 ${provStr}` : ""].filter(Boolean).join("   |   ");
  if (subDetails) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 20px Heebo, system-ui, sans-serif";
    curY = wrapCanvasText(ctx, subDetails, W / 2, curY + 4, W - 120, 28, 2);
    curY += 12;
  }

  // 9) תקציר קצר בשפת האפליקציה
  if (overviewText) {
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "400 21px Heebo, system-ui, sans-serif";
    curY = wrapCanvasText(ctx, overviewText, W / 2, curY + 8, W - 130, 30, 3);
    curY += 16;
  }

  // 10) הערות וקישורים כלליים
  const pubNotes = (!preview && state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "note").map(e => e.text) : []);
  const displayNote = pubNotes.join(" • ") || (item.notes || "").trim();
  const pubLinks = (!preview && state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "link") : []);
  const links = pubLinks.length > 0 ? pubLinks : (item.links || []);

  if (displayNote || links.length > 0) {
    const boxY = Math.min(curY + 4, H - 295);
    const boxH = Math.max(120, H - 84 - boxY);
    drawRoundedRectPath(ctx, 58, boxY, W - 116, boxH, 18);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    let innerY = boxY + 34;
    if (displayNote) {
      ctx.fillStyle = "#fde68a";
      ctx.font = "800 20px Heebo, system-ui, sans-serif";
      ctx.fillText(isHe ? "🌐 הערות כלליות" : "🌐 Community Notes", W / 2, innerY);
      innerY += 30;
      ctx.fillStyle = "#f8fafc";
      ctx.font = "400 20px Heebo, system-ui, sans-serif";
      innerY = wrapCanvasText(ctx, displayNote, W / 2, innerY, W - 160, 28, links.length ? 2 : 4);
      innerY += 10;
    }

    if (links.length > 0 && innerY < boxY + boxH - 22) {
      ctx.direction = "ltr";
      ctx.fillStyle = "#38bdf8";
      ctx.font = "700 18px monospace";
      links.slice(0, 3).forEach((l) => {
        if (innerY > boxY + boxH - 16) return;
        const txt = `🔗 ${l.title ? `${l.title}: ` : ""}${l.url}`;
        ctx.fillText(txt.slice(0, 62), W / 2, innerY);
        innerY += 26;
      });
    }
  }

  // 11) חתימה תחתונה
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.48)";
  ctx.font = "600 18px Outfit, system-ui, sans-serif";
  ctx.fillText("Meir Director’s Cut  •  meirdirectorscut.github.io", W / 2, H - 42);
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  let line = "", lineCount = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      line = words[i];
      lineCount++;
      if (lineCount >= maxLines - 1) {
        let rest = [line, ...words.slice(i + 1)].join(" ");
        while (rest.length > 3 && ctx.measureText(rest + "...").width > maxWidth) {
          rest = rest.slice(0, -1);
        }
        ctx.fillText(rest.trim() + "...", x, y + lineCount * lineHeight);
        return y + (lineCount + 1) * lineHeight;
      }
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lineCount * lineHeight);
    lineCount++;
  }
  return y + Math.max(1, lineCount) * lineHeight;
}

function buildSharePlainText(item) {
  const pubNotes = (!preview && state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "note") : []);
  const pubLinks = (!preview && state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "link") : []);
  const allLinks = pubLinks.length > 0 ? pubLinks : (item.links || []);
  const r = item.ratings || {};
  const unified = getUnifiedScore(item);

  const ratingParts = [
    unified ? `🏆 ${unified.score}/100` : "",
    r.imdb ? `IMDb ${r.imdb}` : "",
    r.rt ? `🍅 RT ${r.rt}` : "",
    r.tmdb ? `TMDB ${r.tmdb}` : "",
    r.mc ? `MC ${r.mc}` : "",
    r.mal ? `MAL ${r.mal}` : "",
    item.userRating ? `⭐ הדירוג שלי: ${item.userRating}/10` : ""
  ].filter(Boolean).join(" | ");

  const lines = [
    `🎬 ${item.title}${item.release_year ? ` (${item.release_year})` : ""}${item.category ? ` [${item.category.toUpperCase()}]` : ""}`
  ];
  if (ratingParts) lines.push(ratingParts);
  if (item.genres?.length) lines.push(`🎭 ז'אנרים: ${item.genres.map(g => g.name).join(", ")}`);
  if (item.providers?.length) lines.push(`📺 איפה לצפות: ${item.providers.map(p => p.name).join(", ")}`);
  if (item.media_type === "tv" && item.number_of_seasons) {
    lines.push(`📺 ${item.number_of_seasons} עונות • ${item.number_of_episodes || "?"} פרקים${item.total_runtime_mins ? ` • ⏱️ ${formatDuration(item.total_runtime_mins)}` : ""}`);
  } else if (item.total_runtime_mins) {
    lines.push(`⏱️ זמן צפייה: ${formatDuration(item.total_runtime_mins)}`);
  }
  if (item.overview) lines.push(`\n📖 תקציר:\n${item.overview}`);

  if (pubNotes.length > 0) {
    lines.push(`\n🌐 הערות כלליות:`);
    pubNotes.forEach(n => lines.push(`• ${n.authorName || "משתמש"}: ${n.text}`));
  } else if (item.notes) {
    lines.push(`\n🌐 הערה כללית:\n${item.notes}`);
  }
  if (allLinks.length) {
    lines.push(`\n🔗 קישורים כלליים:`);
    allLinks.forEach(l => lines.push(`• ${l.title ? l.title + " — " : ""}${l.url}`));
  }
  lines.push(`\n🔗 לעמוד התוכן: ${getRatingSourceUrl("tmdb", item)}`);
  lines.push("— נשלח מ-Meir Director's Cut");
  return lines.join("\n");
}

// =========================================================================
// ▶️ ניהול סדרות בצפייה פעילה ("ממשיך לצפות") + חיפוש סלחני לשגיאות כתיב ומקלדת הפוכה
// =========================================================================
const HE_TO_EN_KB = {
  "ק": "e", "ר": "r", "א": "t", "ט": "y", "ו": "u", "ן": "i", "ם": "o", "פ": "p",
  "ש": "a", "ד": "s", "ג": "d", "כ": "f", "ע": "g", "י": "h", "ח": "j", "ל": "k", "ך": "l", "ף": ";",
  "ז": "z", "ס": "x", "ב": "c", "ה": "v", "נ": "b", "מ": "n", "צ": "m", "ת": ",", "ץ": ".", "/": "q", "'": "w"
};
const EN_TO_HE_KB = Object.fromEntries(Object.entries(HE_TO_EN_KB).map(([he, en]) => [en, he]));

function flipKeyboardLayout(str) {
  const s = String(str || "").toLowerCase();
  const hasHe = /[\u0590-\u05FF]/.test(s);
  const hasEn = /[a-z]/.test(s);
  if (hasHe && !hasEn) return s.split("").map(ch => HE_TO_EN_KB[ch] || ch).join("");
  if (hasEn && !hasHe) return s.split("").map(ch => EN_TO_HE_KB[ch] || ch).join("");
  return "";
}

function levenshteinDist(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[b.length];
}

function fuzzyMatchesQuery(haystack, rawQuery) {
  const hay = (haystack || "").toLowerCase();
  const q = (rawQuery || "").trim().toLowerCase();
  if (!q) return true;
  if (hay.includes(q)) return true;
  const flipped = flipKeyboardLayout(q);
  if (flipped && hay.includes(flipped)) return true;

  // התאמה סלחנית לשגיאות כתיב ברמת מילה (עד 1-2 אותיות שגויות)
  const hayWords = hay.split(/[\s,.\-:/()]+/).filter(w => w.length >= 2);
  const qWords = q.split(/\s+/).filter(w => w.length >= 2);
  if (qWords.length === 0) return false;
  return qWords.every(qw => {
    const maxErr = qw.length >= 6 ? 2 : 1;
    const fqw = flipKeyboardLayout(qw);
    return hayWords.some(hw =>
      hw.includes(qw) ||
      (fqw && hw.includes(fqw)) ||
      (Math.abs(hw.length - qw.length) <= maxErr && levenshteinDist(hw, qw) <= maxErr) ||
      (fqw && Math.abs(hw.length - fqw.length) <= maxErr && levenshteinDist(hw, fqw) <= maxErr)
    );
  });
}

function parseEpKey(epKey) {
  const m = String(epKey || "").match(/^S(\d+)E(\d+)$/i);
  if (!m) return null;
  return { key: `S${Number(m[1])}E${Number(m[2])}`, season: Number(m[1]), ep: Number(m[2]) };
}

function getHighestWatchedEpisodeInfo(item) {
  const watchedMap = item?.watchedEpisodes || {};
  let best = null;
  Object.keys(watchedMap).forEach(k => {
    const p = parseEpKey(k);
    if (!p) return;
    if (!best || p.season > best.season || (p.season === best.season && p.ep > best.ep)) {
      best = p;
    }
  });
  return best;
}

function getLastWatchedEpisodeInfo(item) {
  const watchedMap = item?.watchedEpisodes || {};
  if (Object.keys(watchedMap).length === 0) return null;

  if (item.lastWatchedEp && watchedMap[item.lastWatchedEp]) {
    const parsed = parseEpKey(item.lastWatchedEp);
    if (parsed) return parsed;
  }
  return getHighestWatchedEpisodeInfo(item);
}

// מחזיר תמיד את הפרק המסומן שצמוד לפרק הבא (למשל S7E147 לפני S7E148) כדי שיופיעו יחד באותו פריים!
function getContinueWatchingAnchorInfo(item) {
  const lastInfo = getLastWatchedEpisodeInfo(item);
  const highest = getHighestWatchedEpisodeInfo(item);
  const nextInfo = getNextEpisodeAfter(item, lastInfo);
  const watchedMap = item?.watchedEpisodes || {};

  if (nextInfo && nextInfo.ep > 1) {
    const prevKey = `S${nextInfo.season}E${nextInfo.ep - 1}`;
    if (watchedMap[prevKey]) {
      return { key: prevKey, season: nextInfo.season, ep: nextInfo.ep - 1 };
    }
  }
  if (highest && (!lastInfo || highest.season > lastInfo.season || (highest.season === lastInfo.season && highest.ep > lastInfo.ep))) {
    return highest;
  }
  return lastInfo || nextInfo || null;
}

function isSeasonReleased(s) {
  if (!s) return false;
  if (s.has_released_episodes === false) return false;
  if (s.released_count !== undefined && Number(s.released_count) <= 0) return false;
  if (isFutureReleaseDate(s.air_date)) return false;
  if (isFutureReleaseDate(s.next_air_date) && !Number(s.released_count)) return false;
  if (Number(s.episode_count) === 0) return false;
  return true;
}

function resolveSeasonEpisodeRanges(item, lastInfo = null) {
  const watchedMap = item?.watchedEpisodes || {};
  const hasRealMeta = Array.isArray(item?.seasons_meta) && item.seasons_meta.length > 0;
  const seasonsCount = Math.max(1, Number(item?.number_of_seasons || 0) || (item?.seasons_meta?.length || 0));
  const totalEps = Number(item?.number_of_episodes || 0);
  const avgPerSeason = Math.max(1, Math.ceil((totalEps || seasonsCount * 12) / seasonsCount));

  const rawSeasons = hasRealMeta
    ? item.seasons_meta
        .filter(s => Number(s.season_number) > 0 && isSeasonReleased(s))
        .map(s => ({
          season_number: Number(s.season_number),
          episode_count: Math.max(1, Number(s.released_count ?? s.episode_count ?? avgPerSeason)),
          first_ep: Number(s.first_ep || 0),
          last_ep: Number(s.last_ep || 0)
        }))
        .sort((a, b) => a.season_number - b.season_number)
    : Array.from({ length: seasonsCount }, (_, i) => ({
        season_number: i + 1,
        episode_count: avgPerSeason,
        first_ep: 0,
        last_ep: 0
      }));

  // זיהוי אוטומטי של סדרות עם מספור רציף (כמו נארוטו, וואן פיס, בליץ') מול מספור עונתי שמתאפס ל-1
  const seasonCountMap = new Map(rawSeasons.map(s => [s.season_number, s.episode_count]));
  let isContinuous = rawSeasons.some(s => s.season_number > 1 && s.first_ep > 1);

  if (!isContinuous) {
    const sampleKeys = Object.keys(watchedMap);
    if (lastInfo?.key) sampleKeys.push(lastInfo.key);
    for (const k of sampleKeys) {
      const p = parseEpKey(k);
      if (!p || p.season <= 1) continue;
      const cnt = seasonCountMap.get(p.season);
      if (cnt && p.ep > cnt) {
        isContinuous = true;
        break;
      }
    }
  }
  if (!isContinuous && item?.next_episode_to_air) {
    const ns = Number(item.next_episode_to_air.season_number || 0);
    const ne = Number(item.next_episode_to_air.episode_number || 0);
    const cnt = seasonCountMap.get(ns);
    if (ns > 1 && cnt && ne > cnt) isContinuous = true;
  }

  let runningEnd = 0;
  const seasons = rawSeasons.map(s => {
    let firstEp, lastEp;
    if (s.first_ep > 0 && s.last_ep >= s.first_ep) {
      firstEp = s.first_ep;
      lastEp = s.last_ep;
    } else if (isContinuous) {
      firstEp = runningEnd + 1;
      lastEp = runningEnd + s.episode_count;
    } else {
      firstEp = 1;
      lastEp = s.episode_count;
    }
    runningEnd = Math.max(runningEnd, lastEp);
    return { ...s, firstEp, lastEp };
  });

  return { seasons, isContinuous, hasRealMeta, seasonsCount, totalEps };
}

function getNextEpisodeAfter(item, lastInfo = null) {
  if (!item || item.media_type !== "tv") return null;
  const watchedMap = item.watchedEpisodes || {};
  const { seasons, isContinuous, hasRealMeta, seasonsCount, totalEps } = resolveSeasonEpisodeRanges(item, lastInfo);

  // 1) מחפש את הפרק הראשון שטרם סומן מיד אחרי הפרק האחרון שסומן
  if (lastInfo) {
    for (const s of seasons) {
      if (s.season_number < lastInfo.season) continue;
      const startEp = s.season_number === lastInfo.season
        ? Math.max(s.firstEp, lastInfo.ep + 1)
        : s.firstEp;
      for (let e = startEp; e <= s.lastEp; e++) {
        const key = `S${s.season_number}E${e}`;
        if (!watchedMap[key]) return { key, season: s.season_number, ep: e };
      }
    }

    // גיבוי בטוח אם אין עדיין seasons_meta מדויק על סדרה עם מספור רציף
    if (!hasRealMeta && isContinuous && totalEps > 0 && lastInfo.ep < totalEps) {
      const nextSameKey = `S${lastInfo.season}E${lastInfo.ep + 1}`;
      if (!watchedMap[nextSameKey]) return { key: nextSameKey, season: lastInfo.season, ep: lastInfo.ep + 1 };
    }

    if (lastInfo.season < seasonsCount) {
      const nextSeasonObj = seasons.find(s => s.season_number === lastInfo.season + 1);
      // Only suggest stepping into next season if it actually has released episodes (or there are confirmed unwatched episodes remaining)
      const watchedCount = Object.keys(watchedMap).length;
      const hasMoreConfirmedEps = totalEps > 0 && watchedCount < totalEps;
      if (nextSeasonObj || (!hasRealMeta && hasMoreConfirmedEps)) {
        const nextEpNum = nextSeasonObj ? nextSeasonObj.firstEp : (isContinuous ? lastInfo.ep + 1 : 1);
        const nextKey = `S${lastInfo.season + 1}E${nextEpNum}`;
        if (!watchedMap[nextKey]) return { key: nextKey, season: lastInfo.season + 1, ep: nextEpNum };
      }
    }
  }

  // 2) אם אין פרקים אחרי האחרון (או שטרם סומן אף פרק) — מחפש את הפרק הראשון שעדיין לא סומן
  for (const s of seasons) {
    for (let e = s.firstEp; e <= s.lastEp; e++) {
      const key = `S${s.season_number}E${e}`;
      if (!watchedMap[key]) return { key, season: s.season_number, ep: e };
    }
  }
  return null;
}

function isFutureReleaseDate(dateStr) {
  const s = String(dateStr || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return s > new Date().toISOString().slice(0, 10);
}

function getTvWatchingProgress(item) {
  if (!item) return null;
  // Never show unreleased movies/sequels in Continue Watching or Watching Now
  if (item.media_type === "movie" && isFutureReleaseDate(item.release_date)) return null;

  const watchedMap = item.watchedEpisodes || {};
  const watchedKeys = Object.keys(watchedMap);
  const watchedCount = watchedKeys.length;
  if (watchedCount === 0) return null;

  const nextAir = item.next_episode_to_air;
  const nextAirIsFuture = Boolean(nextAir?.air_date && isFutureReleaseDate(nextAir.air_date));
  const nextAirKey = nextAir ? `S${nextAir.season_number}E${nextAir.episode_number}` : "";
  const hasConfirmedReleasedAir = Boolean(nextAir && !nextAirIsFuture && nextAirKey && !watchedMap[nextAirKey]);

  const lastInfo = getLastWatchedEpisodeInfo(item);
  const nextInfo = getNextEpisodeAfter(item, lastInfo);

  // If the only remaining episode is an unreleased future episode or unreleased/empty season,
  // hide it from Continue Watching & Watching Now (background tracking & bell alerts stay 100% active!).
  if (nextAirIsFuture && nextInfo &&
      Number(nextInfo.season) === Number(nextAir.season_number) &&
      Number(nextInfo.ep) === Number(nextAir.episode_number)) {
    return null;
  }

  const releasedSeasonsSum = Array.isArray(item.seasons_meta)
    ? item.seasons_meta
        .filter(s => isSeasonReleased(s))
        .reduce((sum, s) => sum + Number(s.released_count ?? s.episode_count ?? 0), 0)
    : 0;
  // Rely on TMDB's confirmed number_of_episodes first (never inflate with unreleased/empty seasons_meta placeholders).
  const totalEps = Number(item.number_of_episodes || 0) || releasedSeasonsSum;

  // Core rule: if all existing/released episodes have been watched and no confirmed new episode has aired,
  // do NOT show in "בצפייה כעת" or "המשך צפייה".
  if (!hasConfirmedReleasedAir) {
    if (totalEps > 0 && watchedCount >= totalEps) return null;
    if (!nextInfo) return null;
  }

  const effectiveTotal = totalEps > 0
    ? (hasConfirmedReleasedAir ? Math.max(totalEps, watchedCount + 1) : totalEps)
    : 0;
  const pct = effectiveTotal > 0 ? Math.min(99, Math.round((watchedCount / effectiveTotal) * 100)) : Math.min(95, watchedCount * 8);

  return {
    watchedCount,
    totalEps: effectiveTotal || "?",
    pct,
    lastKey: lastInfo?.key || null,
    nextKey: nextInfo?.key || null,
    nextInfo,
    pendingInfo: hasConfirmedReleasedAir ? { season: nextAir.season_number, ep: nextAir.episode_number } : null
  };
}

const activeShowCountHtml=count=>`${shownValue('count',count,'',{slot:'cw-active-count'})} ${copyCaption('cw-active-series',state.settings.lang==='en'?'active series':'סדרות פעילות')}`;
function continueWatchingDisplay(prog){
  return `<div class="cw-meta">
    <span>👁️ ${shownValue('ratio-percent',prog.watchedCount,prog.totalEps,{slot:'cw-progress',percent:prog.pct})}</span>
    <span>${copyCaption('cw-next-label','הבא')}: <strong>${prog.nextInfo ? shownEpisode(prog.nextInfo,{slot:'cw-episode'}) : prog.pendingInfo ? `${copyCaption('cw-waiting','ממתין לפרק')} ${shownEpisode(prog.pendingInfo,{slot:'cw-episode'})}` : copyCaption('cw-up-to-date','מעודכן עד לפרק האחרון')}</strong></span>
  </div>`;
}
function continueWatchingActions(info, itemKey = null, epKey = null) {
  const en = state.settings.lang === 'en';
  const markAttrs = itemKey === null ? '' : ` data-cw-next="${escapeHtml(itemKey)}" data-cw-ep="${escapeHtml(epKey)}"`;
  const openAttrs = itemKey === null ? '' : ` data-cw-open="${escapeHtml(itemKey)}"`;
  return `<div class="cw-actions">
    ${info ? `<button type="button" class="btn btn-primary cw-mark-next"${markAttrs}>
      ${copyCaption('mark-next-episode', en ? '✓ Mark seen' : '✓ סמן כנצפה')}
      ${shownEpisode(info,{slot:'cw-mark-next',sample:'cw-episode',className:'cw-mark-episode'})}
    </button>` : ''}
    <button type="button" class="btn btn-glass cw-open-episodes"${openAttrs}>${en ? 'Episodes' : 'פרקים'}</button>
  </div>`;
}
function renderContinueWatchingSection(allItems) {
  const box = document.getElementById("continueWatchingSection");
  const strip = document.getElementById("continueWatchingStrip");
  const badge = document.getElementById("cwSummaryBadge");
  if (!box || !strip) return;

  const activeShows = allItems
    .filter(item => !isFutureReleaseDate(item?.release_date))
    .map(item => ({ item, prog: getTvWatchingProgress(item) }))
    .filter(x => Boolean(x.prog))
    .sort((a, b) => new Date(b.item.updatedAt || 0) - new Date(a.item.updatedAt || 0));

  if (activeShows.length === 0) {
    box.classList.add("hidden");
    strip.innerHTML = "";
    return;
  }

  box.classList.remove("hidden");
  if (badge) badge.innerHTML = activeShowCountHtml(activeShows.length);

  strip.innerHTML = activeShows.map(({ item, prog }) => `
    <div class="cw-card">
      <img class="cw-poster" src="${posterUrl(item.poster_path)}" alt="${escapeHtml(item.title)}" data-cw-open="${escapeHtml(item.key)}" loading="lazy" />
      <div class="cw-info">
        <div class="cw-title" data-cw-open="${escapeHtml(item.key)}" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
        ${continueWatchingDisplay(prog)}
        <div class="cw-progress-track"><div class="cw-progress-fill" style="width:${prog.pct}%"></div></div>
        ${continueWatchingActions(prog.nextKey ? prog.nextInfo : null, item.key, prog.nextKey)}
      </div>
    </div>
  `).join("");

  strip.querySelectorAll("[data-cw-open]").forEach(el => {
    el.addEventListener("click", () => {
      const it = state.library[el.getAttribute("data-cw-open")];
      if (it) openDetailModal(it, { jumpToEpisodes: true });
    });
  });

  strip.querySelectorAll("[data-cw-next]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const key = btn.getAttribute("data-cw-next");
      const epKey = btn.getAttribute("data-cw-ep");
      const it = state.library[key];
      if (!it || !epKey) return;
      it.watchedEpisodes = it.watchedEpisodes || {};
      it.watchedEpisodes[epKey] = 45;
      it.lastWatchedEp = epKey;
      if (!it.category) it.category = "watched";
      it.updatedAt = new Date().toISOString();
      await saveItemToCloud(it);
      renderLibrary();
      renderStats();
      showToast(`✓ סומן וי על ${epKey} בסדרה "${mediaDisplayTitle(it)}"`, "success");
    });
  });
}
// =========================================================================
// 📚 דף 2: הספרייה שלי לפי קטגוריות + עריכה מלאה
// =========================================================================
function getLibraryScore(item, source) {
  if (source === "own") return readRatingValue(item.userRating, 10);
  if (source === "unified") return getUnifiedScore(item)?.score ?? null;
  return getPublicRating(item, source);
}

function updateLibraryRatingThresholds({ preserve = true } = {}) {
  const select = document.getElementById("libraryMinRating");
  const source = document.getElementById("libraryRatingSource");
  const max = LIBRARY_RATING_MAX[source?.value];
  if (!select || !max) return;
  const oldValue = preserve ? select.value : "";
  const step = max === 100 ? 5 : max === 5 ? 0.5 : 1;
  select.replaceChildren(new Option(t("libraryRatingAny"), ""), new Option(t("libraryRatingMissing"), "unrated"));
  for (let min = step; min <= max; min += step) {
    select.add(new Option(`\u2066${min}/${max}\u2069`, String(min)));
  }
  if (Array.from(select.options).some(option => option.value === oldValue)) select.value = oldValue;
}

function applyLibraryLayout(layout, persist = false) {
  const normalized = layout === "large" ? "large" : layout === "compact" ? "compact" : "mini";
  document.getElementById("libraryGrid").dataset.layout = normalized;
  document.getElementById("libraryLayoutSelect").value = normalized;
  if (persist) safeStorageSet(STORAGE_KEYS.LIBRARY_LAYOUT, normalized);
}

const libraryCountHtml=count=>`${copyCaption('library-result-label',t('libraryResults'))}: ${shownValue('count',count,'',{slot:'library-result-count'})}`;
function renderLibrary() {
  const allItems = Object.values(state.library);
  renderContinueWatchingSection(allItems);

  const counts = { like: 0, watching: 0, watched: 0, nope: 0, hide: 0, tracked: 0, all: allItems.length };
  allItems.forEach(i => {
    if (["like", "watched", "nope", "hide"].includes(i.category)) counts[i.category]++;
    if (i.tracked) counts.tracked++;
    if (getTvWatchingProgress(i)) counts.watching++;
  });

  Object.entries(counts).forEach(([k, v]) => {
    const el = document.getElementById(`cnt-${k}`);
    if (el) el.textContent = v;
  });

  const q = (document.getElementById("librarySearchInput")?.value || "").trim().toLowerCase();
  const sortBy = document.getElementById("librarySortSelect")?.value || "updated";

  const sourceSelect = document.getElementById("libraryRatingSource");
  const ratingSource = sourceSelect.value;
  const sourceLabel = sourceSelect.selectedOptions[0]?.textContent || "";
  const filterValue = document.getElementById("libraryMinRating").value;
  const activeRating = document.getElementById("libraryRatingActive");
  const clearRating = document.getElementById("libraryClearRating");
  activeRating.hidden = !filterValue;
  activeRating.textContent = filterValue === "unrated" ? t("libraryRatingMissing") : filterValue ? `${sourceLabel} · \u2066${filterValue}+\u2069` : "";
  clearRating.disabled = !filterValue;
  const libraryScoreCache = new Map();
  const combinedScore = item => {
    if (!libraryScoreCache.has(item)) libraryScoreCache.set(item, getLibraryScore(item, "unified"));
    return libraryScoreCache.get(item);
  };
  const filtered = allItems.filter(item => {
    if (state.activeLibraryCat === "watching") {
      if (!getTvWatchingProgress(item)) return false;
    } else if (state.activeLibraryCat === "tracked") {
      if (!item.tracked) return false;
    } else if (state.activeLibraryCat !== "all" && item.category !== state.activeLibraryCat) {
      return false;
    }
    if (filterValue) {
      const score = ratingSource === "unified" ? combinedScore(item) : getLibraryScore(item, ratingSource);
      if (filterValue === "unrated" ? score !== null : score === null || score < Number(filterValue)) return false;
    }
    if (!q) return true;
    const hay = [
      item.title, item.original_title, item.en_title, item.notes,
      ...(item.links || []).map(l => `${l.title} ${l.url}`),
      ...(item.genres || []).map(g => g.name)
    ].join(" ");
    return fuzzyMatchesQuery(hay, q);
  });

  filtered.sort((a, b) => {
    if (sortBy === "myrating") return (getLibraryScore(b, "own") ?? -1) - (getLibraryScore(a, "own") ?? -1);
    if (sortBy === "rating") return (combinedScore(b) ?? -1) - (combinedScore(a) ?? -1);
    if (sortBy === "title") return (a.title || "").localeCompare(b.title || "");
    if (sortBy === "year") return Number(b.release_year || 0) - Number(a.release_year || 0);
    return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
  });

  const grid = document.getElementById("libraryGrid");
  const resultText = document.getElementById("libraryResultCount");
  resultText.innerHTML = state.isCloudSyncingMedia && allItems.length === 0 ? '' : libraryCountHtml(filtered.length);
  if (filtered.length === 0) {
    if (state.isCloudSyncingMedia && allItems.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;margin-bottom:8px;">${renderInlineLoader("טוען את הרשימות שלך מהענן...")}</div>${renderSkeletonCards(6)}`;
      return;
    }
    grid.innerHTML = `<div class="empty-state"><span data-v-fixed="${q || filterValue ? "library-no-match" : "library-empty"}">${t(q || filterValue ? "libraryNoMatches" : "emptyLibrary")}</span></div>`;
    return;
  }

  grid.innerHTML = filtered.map(item => {
    const watchedEpsCount = Object.keys(item.watchedEpisodes || {}).length;
    const epBadge = item.media_type === "tv" && watchedEpsCount > 0
      ? `<span class="badge badge-ongoing">👁️ ${shownValue('ratio',watchedEpsCount,item.number_of_episodes||'?',{slot:'library-card-progress'})}</span>` : "";
    const noteDot = (item.notes || (item.links?.length > 0)) ? "📝" : "";
    const publicScore = combinedScore(item);
    const ownScore = getLibraryScore(item, "own");
    const selectedScore = filterValue && ratingSource !== "unified" && ratingSource !== "own" ? getLibraryScore(item, ratingSource) : null;

    return `
      <div class="media-card">
        <div class="media-poster-wrap" data-open-key="${escapeHtml(item.key)}">
          <img src="${escapeHtml(posterUrl(item.poster_path))}" alt="${escapeHtml(item.title)}" loading="lazy" />
          <span class="badge media-poster-badge ${item.media_type === "tv" ? "badge-tv" : "badge-movie"}">${item.media_type === "tv" ? t("series") : t("movie")}</span>
          ${publicScore !== null ? `<span class="media-rating-badge" title="${escapeHtml(t("libraryCombined"))}">🏆 ${shownValue('rating-ratio',publicScore,100,{slot:'grid-public-rating'})}</span>` : ""}
          ${item.tracked ? `<span class="media-track-badge" title="במעקב עדכונים פעיל">🔔</span>` : ""}
        </div>
        <div class="media-body">
          <button type="button" class="media-title library-card-title" data-open-key="${escapeHtml(item.key)}">${escapeHtml(item.title)} ${noteDot}</button>
          <div class="media-sub">${item.release_year?shownValue('year',item.release_year):''} ${ownScore !== null ? `<span class="media-user-rate" title="${escapeHtml(t("sortMyRating"))}">⭐ ${shownValue('rating-ratio',ownScore,10,{slot:'grid-own-rating'})}</span>` : ""} ${epBadge}</div>
          ${selectedScore !== null ? `<div class="media-sub">${escapeHtml(sourceLabel)}: ${shownValue('rating-ratio',selectedScore,LIBRARY_RATING_MAX[ratingSource],{slot:'grid-filtered-rating'})}</div>` : ""}
          <div class="media-card-actions">
            <select class="media-cat-select" data-change-cat="${escapeHtml(item.key)}">
              <option value="like" ${item.category === "like" ? "selected" : ""}>💚 LIKE</option>
              <option value="watched" ${item.category === "watched" ? "selected" : ""}>👁️ WATCHED</option>
              <option value="nope" ${item.category === "nope" ? "selected" : ""}>❌ NOPE</option>
              <option value="hide" ${item.category === "hide" ? "selected" : ""}>🚫 HIDE</option>
            </select>
            <button class="btn btn-sm btn-glass" data-share-key="${escapeHtml(item.key)}" title="שתף">📤</button>
            <button class="btn btn-sm btn-danger" data-del-key="${escapeHtml(item.key)}" title="מחק">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  grid.querySelectorAll("[data-open-key]").forEach(el => {
    el.addEventListener("click", () => {
      const it = state.library[el.getAttribute("data-open-key")];
      if (it) openDetailModal(it);
    });
  });

  grid.querySelectorAll("[data-change-cat]").forEach(sel => {
    sel.addEventListener("change", async () => {
      const k = sel.getAttribute("data-change-cat");
      const it = state.library[k];
      if (!it) return;
      it.category = sel.value;
      it.updatedAt = new Date().toISOString();
      await saveItemToCloud(it);
      renderLibrary();
      renderStats();
      showToast(`עודכן ל-${sel.value.toUpperCase()}`, "success");
    });
  });

  grid.querySelectorAll("[data-share-key]").forEach(btn => {
    btn.addEventListener("click", () => {
      const it = state.library[btn.getAttribute("data-share-key")];
      if (it) openShareModal(it);
    });
  });

  grid.querySelectorAll("[data-del-key]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const k = btn.getAttribute("data-del-key");
      const backup = { ...state.library[k] };
      await deleteItemFromCloud(k);
      renderLibrary();
      renderStats();
      showToast(`נמחק: ${mediaDisplayTitle(backup)}`, "info", async () => {
        await saveItemToCloud(backup);
        renderLibrary();
        renderStats();
      });
    });
  });
  updateNotifBellBadge();
  tryApplyPendingScroll();
}

// =========================================================================
// 🤖 מנוע Gemini AI (עם גיבוי מודלים אוטומטי) + 🎲 בורר "מה לראות הערב?"
// =========================================================================
async function callGeminiApi(prompt) {
  const key = (state.settings.geminiKey || "").trim();
  if (!key) throw new Error("לא הוגדר מפתח Gemini API");
  const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];
  let lastErr = "שגיאת תקשורת";

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        }
      );
      const data = await res.json();
      if (res.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        return data.candidates[0].content.parts[0].text.trim();
      }
      lastErr = data?.error?.message || `HTTP ${res.status}`;
    } catch (e) {
      lastErr = e.message;
    }
  }
  throw new Error(lastErr);
}

async function runAiDirectorQuery(e) {
  if (e) e.preventDefault();
  const input = document.getElementById("aiAskInput");
  const statusEl = document.getElementById("aiRecsStatus");
  const out = document.getElementById("aiRecsResults");
  const userQuery = (input?.value || "").trim();
  if (!userQuery) return;

  if (!state.settings.geminiKey?.trim()) {
    showToast("כדי להשתמש בעוזר ה-AI, הוסף מפתח Gemini חינמי במסך 'חשבון'", "info");
    switchView("account");
    return;
  }

  setBtnBusy("btnAiAskSubmit", true, "חושב...");
  setGlobalBusy(true);
  statusEl.innerHTML = renderInlineLoader("שלב 1/2: מנתח את הטעם שלך ופונה ל-Gemini AI...");
  out.innerHTML = renderSkeletonCards(6);

  const loved = Object.values(state.library)
    .filter(i => i.category === "like" || (i.userRating && i.userRating >= 8))
    .slice(0, 12).map(i => i.title).join(", ");
  const disliked = Object.values(state.library)
    .filter(i => i.category === "nope" || i.category === "hide" || (i.userRating && i.userRating <= 4))
    .slice(0, 8).map(i => i.title).join(", ");

  const langName = state.settings.lang === "he" ? "Hebrew" : "English";
  const flippedHint = flipKeyboardLayout(userQuery);
  const prompt = `You are an elite film & TV curator. User request: "${userQuery}"${flippedHint ? ` (if typed on wrong keyboard layout: "${flippedHint}")` : ""}.
IMPORTANT: Understand the user's true intent even if there are typos, phonetic Hebrew spellings of English titles, wrong keyboard layout, or vague descriptions.
User likes: ${loved || "None yet"}.
User dislikes/already rejected (DO NOT suggest these): ${disliked || "None"}.
Return ONLY a valid JSON array of 6 specific movies or TV series matching the request.
Schema: [{"title":"Exact English Title","year":2022,"type":"movie" or "tv","reason":"Short compelling 1-sentence reason in ${langName}"}]`;

  try {
    const rawText = await callGeminiApi(prompt);
    const start = rawText.indexOf("[");
    const end = rawText.lastIndexOf("]");
    if (start === -1 || end === -1) throw new Error("לא התקבלה רשימה מובנית מה-AI");
    const recs = JSON.parse(rawText.slice(start, end + 1));

    statusEl.innerHTML = renderInlineLoader("שלב 2/2: מאתר פוסטרים, טריילרים ודירוגים חיים במקביל...");

    // שליפה מקבילית של כל 6 התוצאות בו-זמנית (מהיר פי 5!)
    const resolved = await Promise.all(recs.slice(0, 6).map(async (r) => {
      const type = r.type === "tv" ? "tv" : "movie";
      if (state.settings.tmdbKey.trim()) {
        const search = await tmdbFetch(`/search/${type}`, { query: r.title, language: tmdbLang() }).catch(() => null);
        const hit = search?.results?.[0];
        if (hit) return { ...hit, media_type: type, _aiReason: r.reason || "" };
      }
      return { id: Math.floor(Math.random() * 1e6), media_type: type, title: r.title, release_year: String(r.year || ""), _aiReason: r.reason || "", _unlinked: true };
    }));
    statusEl.textContent = `✨ נמצאו ${resolved.length} המלצות מותאמות במיוחד עבורך:`;
    out.innerHTML = resolved.map(it => {
      const k = itemKey(it.media_type, it.id);
      const yr = it.release_year || (it.release_date || it.first_air_date || "").slice(0, 4);
      return `
        <div class="media-card">
          <div class="media-poster-wrap" data-ai-key="${escapeHtml(k)}">
            <img src="${posterUrl(it.poster_path)}" alt="${escapeHtml(it.title || it.name)}" loading="lazy" />
            <span class="badge media-poster-badge ${it.media_type === "tv" ? "badge-tv" : "badge-movie"}">${it.media_type === "tv" ? t("series") : t("movie")}</span>
            ${it.vote_average ? `<span class="media-rating-badge">⭐ ${shownRating(Number(it.vote_average).toFixed(1),10,'grid-public-rating')}</span>` : ""}
          </div>
          <div class="media-body">
            <div class="media-title" data-ai-key="${escapeHtml(k)}">${escapeHtml(it.title || it.name)}</div>
            <div class="media-sub">${yr?shownValue('year',yr):''}</div>
            <p class="ai-reason-text">${escapeHtml(it._aiReason)}</p>
          </div>
        </div>
      `;
    }).join("");

    const map = new Map(resolved.map(it => [itemKey(it.media_type, it.id), it]));
    out.querySelectorAll("[data-ai-key]").forEach(el => {
      el.addEventListener("click", () => {
        const it = map.get(el.getAttribute("data-ai-key"));
        if (it && !it._unlinked) openDetailModal(it);
      });
    });
  } catch (err) {
    statusEl.textContent = "";
    out.innerHTML = `<div class="empty-state">לא ניתן היה להפיק המלצות AI: ${escapeHtml(err.message)}</div>`;
  } finally {
    setBtnBusy("btnAiAskSubmit", false);
    setGlobalBusy(false);
  }
}

let lastTonightKey = "";
function openTonightModal() {
  const el = document.getElementById("tonightModalOverlay");
  const wasHidden = el && el.classList.contains("hidden");
  el?.classList.remove("hidden");
  if (wasHidden) pushNavHistoryEntry("modal", "tonight");
}
function closeTonightModal(opts = {}) {
  const el = document.getElementById("tonightModalOverlay");
  const wasOpen = el && !el.classList.contains("hidden");
  el?.classList.add("hidden");
  if (wasOpen && !opts.fromBack && !opts.skipHistoryBack) popModalHistoryIfTop("tonight");
}

async function runTonightPicker() {
  const source = document.getElementById("tonightSource").value;
  const type = document.getElementById("tonightType").value;
  const maxDur = Number(document.getElementById("tonightMaxTime").value || 0);
  const genreId = Number(document.getElementById("tonightGenre").value || 0);
  const box = document.getElementById("tonightResultBox");

  setBtnBusy("btnSpinTonight", true, "מגריל...");
  setGlobalBusy(true);
  box.classList.remove("hidden");
  box.innerHTML = renderInlineLoader("מגריל עבורך את הבחירה הכי מתאימה להערב...");

  let pick = null;
  try {

  if (source === "discover" && state.settings.tmdbKey.trim()) {
    try {
      const pickType = type === "all" ? (Math.random() < 0.55 ? "movie" : "tv") : type;
      const mappedGenre = genreId ? mapGenresForMediaType([genreId], pickType)[0] : "";
      const params = {
        sort_by: "vote_average.desc",
        "vote_count.gte": pickType === "movie" ? 200 : 100,
        "vote_average.gte": 7.0,
        with_genres: mappedGenre ? String(mappedGenre) : "",
        page: Math.floor(Math.random() * 12) + 1
      };
      if (pickType === "movie" && maxDur > 0 && maxDur <= 240) params["with_runtime.lte"] = maxDur;
      const res = await tmdbFetch(`/discover/${pickType}`, params);
      const candidates = (res?.results || []).filter(x => x.poster_path && !state.library[itemKey(pickType, x.id)]);
      if (candidates.length > 0) {
        const chosenRaw = candidates[Math.floor(Math.random() * candidates.length)];
        pick = await enrichMediaItem({ ...chosenRaw, media_type: pickType });
      }
    } catch (err) {
      console.warn("Tonight TMDB pick failed:", err);
    }
  } else {
    let pool = Object.values(state.library).filter(it => {
      if (it.category !== "like") return false;
      if (type !== "all" && it.media_type !== type) return false;
      if (maxDur > 0 && Number(it.total_runtime_mins || 120) > maxDur) return false;
      if (genreId) {
        const mapped = mapGenresForMediaType([genreId], it.media_type);
        const itemGenreIds = (it.genres || []).map(g => g.id);
        if (!itemGenreIds.some(id => id === genreId || mapped.includes(id))) return false;
      }
      return true;
    });
    if (pool.length > 1) pool = pool.filter(i => i.key !== lastTonightKey);
    if (pool.length > 0) pick = pool[Math.floor(Math.random() * pool.length)];
  }

  if (!pick) {
    box.innerHTML = `<div class="muted-text">לא נמצאה התאמה לפילטרים שבחרת. נסה להרחיב את הפילטרים או לבחור "הפתעה חדשה מהמאגר (TMDB)".</div>`;
    return;
  }

  lastTonightKey = pick.key;
  box.innerHTML = `
    <img src="${posterUrl(pick.poster_path)}" alt="${escapeHtml(pick.title)}" />
    <div class="badge-cluster" style="justify-content:center;">
      <span class="badge badge-match">🎬 הבחירה להערב</span>
      <span class="badge">${pick.media_type === "tv" ? t("series") : t("movie")}</span>
      <span class="badge">⏱️ ${shownDuration(pick.total_runtime_mins)}</span>
    </div>
    <strong class="tonight-pick-title" style="font-size:1.15rem;">${escapeHtml(pick.title)}${pick.release_year?` (${shownValue('year',pick.release_year)})`:''}</strong>
    <div class="card-ratings-row" style="justify-content:center;">${renderRatingsChipsHtml(pick)}</div>
    <div class="btn-row center-row">
      <button id="btnOpenTonightPick" type="button" data-v-key="fixed-btn-open-tonight-pick" data-v-copy class="btn btn-sm btn-primary">▶️ פתח טריילר ופרטים</button>
      <button id="btnRespinTonight" type="button" data-v-fixed="tonight-respin" class="btn btn-sm btn-glass">🎲 הגרל אחר</button>
    </div>
  `;
  document.getElementById("btnOpenTonightPick")?.addEventListener("click", () => {
    closeTonightModal();
    openDetailModal(pick);
  });
  document.getElementById("btnRespinTonight")?.addEventListener("click", runTonightPicker);
  } finally {
    setBtnBusy("btnSpinTonight", false);
    setGlobalBusy(false);
  }
}
// =========================================================================
// ✨ דף 3: מנוע המלצות חכם
// =========================================================================
async function renderSmartRecommendations() {
  const summaryEl = document.getElementById("recsTasteSummary");
  const sectionsEl = document.getElementById("recsSections");
  const profile = buildTasteProfile();
  const topGenres = profile.positiveGenres;
  const liked = profile.positiveItems;
  const minDate = `${profile.minPreferredYear}-01-01`;
  const withoutNeg = profile.negativeGenres.slice(0, 4).map(g => g.id).join(",");

  if (topGenres.length > 0) {
    const eraText = profile.likesClassics ? "כולל קלאסיקות" : `מיקוד שנה: ${profile.minPreferredYear}+`;
    summaryEl.innerHTML = `🎯 <strong>פרופיל הטעם שלך:</strong> הז'אנרים החזקים אצלך הם ${topGenres.slice(0, 4).map(g => `<span class="badge">${escapeHtml(g.name)}</span>`).join(" ")} (על סמך ${liked.length} תכנים • ${eraText}).`;
  } else {
    summaryEl.innerHTML = `✨ סמן כמה סרטים או סדרות ב-<strong>LIKE</strong> או <strong>WATCHED</strong> כדי שמנוע ההמלצות ילמד את הטעם שלך בצורה מדויקת.`;
  }

  if (!state.settings.tmdbKey.trim()) {
    const starterList = getActiveStarterCatalog();
    sectionsEl.innerHTML = renderMediaCardGridBlock("מומלצי פתיחה (הזן מפתח TMDB להמלצות מותאמות אינסופיות)", starterList);
    bindStaticGridClicks(sectionsEl, starterList);
    return;
  }

  setBtnBusy("btnRefreshRecs", true, "טוען...");
  setGlobalBusy(true);
  sectionsEl.innerHTML = `${renderInlineLoader("מחשב המלצות חכמות לפי הטעם שלך...")}<div class="media-grid" style="margin-top:12px;">${renderSkeletonCards(6)}</div>`;

  try {
    const blocks = [];
    const poolMap = new Map();

    // בלוק 1: התאמת ז'אנר + תקופה מדויקת לפי הטעם הנלמד שלך
    const mGenres = mapGenresForMediaType(profile.liveActionGenres.slice(0, 3).map(g => g.id), "movie").slice(0, 2).join(",");
    const tGenres = mapGenresForMediaType(profile.liveActionGenres.slice(0, 3).map(g => g.id), "tv").slice(0, 2).join(",");
    const [mDisc, tDisc] = await Promise.all([
      tmdbFetch("/discover/movie", {
        with_genres: mGenres || topGenres.slice(0, 2).map(g => g.id).join(","),
        without_genres: withoutNeg,
        "primary_release_date.gte": minDate,
        sort_by: "vote_average.desc",
        "vote_count.gte": 350
      }),
      tmdbFetch("/discover/tv", {
        with_genres: tGenres || topGenres.slice(0, 2).map(g => g.id).join(","),
        without_genres: withoutNeg,
        "first_air_date.gte": minDate,
        sort_by: "vote_average.desc",
        "vote_count.gte": 200
      })
    ]);
    const tasteList = [
      ...(mDisc?.results || []).map(x => ({ ...x, media_type: "movie", _bucket: "taste" })),
      ...(tDisc?.results || []).map(x => ({ ...x, media_type: "tv", _bucket: "taste" }))
    ]
      .filter(x => !state.library[itemKey(x.media_type, x.id)])
      .map(x => ({ ...x, _rawScore: scoreCandidateForUser(x, profile).rawScore }))
      .sort((a, b) => b._rawScore - a._rawScore)
      .slice(0, 12);
    blocks.push({ title: "🎯 נבחר במיוחד לפי הטעם שלך", items: tasteList });

    // בלוק 2: כי אהבת את הפריט הכי חזק/אחרון שלך (מסונן ומדורג לפי טעם ותקופה)
    if (liked.length > 0) {
      const seed = liked[0];
      const recRes = await tmdbFetch(`/${seed.media_type}/${seed.id}/recommendations`).catch(() => null);
      const recItems = (recRes?.results || [])
        .map(x => ({ ...x, media_type: seed.media_type, _bucket: "seed" }))
        .filter(x => !state.library[itemKey(x.media_type, x.id)])
        .map(x => ({ ...x, _rawScore: scoreCandidateForUser(x, profile).rawScore }))
        .sort((a, b) => b._rawScore - a._rawScore)
        .slice(0, 8);
      if (recItems.length > 0) {
        blocks.push({ title: `💡 כי אהבת את "${seed.title}"`, items: recItems });
      }
    }

    // בלוק 3: טרנדי השבוע
    const trend = await tmdbFetch("/trending/all/week").catch(() => null);
    const trendItems = (trend?.results || [])
      .filter(x => (x.media_type === "movie" || x.media_type === "tv") && !state.library[itemKey(x.media_type, x.id)])
      .slice(0, 10);
    blocks.push({ title: "🔥 הכי חם השבוע בעולם", items: trendItems });

    blocks.forEach(b => b.items.forEach(it => poolMap.set(itemKey(it.media_type, it.id), it)));
    sectionsEl.innerHTML = blocks.map(b => renderMediaCardGridBlock(b.title, b.items)).join("");
    bindStaticGridClicks(sectionsEl, Array.from(poolMap.values()));
  } catch (err) {
    console.error(err);
    sectionsEl.innerHTML = `<div class="empty-state">לא ניתן לטעון המלצות כרגע. בדוק את מפתח ה-TMDB שלך.</div>`;
  } finally {
    setBtnBusy("btnRefreshRecs", false);
    setGlobalBusy(false);
  }
}

function renderMediaCardGridBlock(title, items) {
  if (!items || items.length === 0) return "";
  return `
    <div class="rec-block">
      <h3>${escapeHtml(title)}</h3>
      <div class="media-grid">
        ${items.map(it => {
          const k = itemKey(it.media_type, it.id);
          const yr = it.release_year || (it.release_date || it.first_air_date || "").slice(0, 4);
          const score = it.vote_average ? Number(it.vote_average).toFixed(1) : "-";
          return `
            <div class="media-card">
              <div class="media-poster-wrap" data-pick-key="${escapeHtml(k)}">
                <img src="${posterUrl(it.poster_path)}" alt="${escapeHtml(it.title || it.name)}" loading="lazy" />
                <span class="badge media-poster-badge ${it.media_type === "tv" ? "badge-tv" : "badge-movie"}">${it.media_type === "tv" ? t("series") : t("movie")}</span>
                <span class="media-rating-badge">⭐ ${score==='-'?'-':shownRating(score,10,'grid-public-rating')}</span>
              </div>
              <div class="media-body">
                <div class="media-title" data-pick-key="${escapeHtml(k)}">${escapeHtml(it.title || it.name)}</div>
                <div class="media-sub">${yr?shownValue('year',yr):''}</div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function bindStaticGridClicks(container, items) {
  const map = new Map(items.map(it => [itemKey(it.media_type, it.id), it]));
  container.querySelectorAll("[data-pick-key]").forEach(el => {
    el.addEventListener("click", () => {
      const raw = map.get(el.getAttribute("data-pick-key"));
      if (raw) openDetailModal(raw);
    });
  });
}

// =========================================================================
// 🎭 גילוי מיידי בלחיצה על שחקן/שחקנית או על ז'אנר מכל כרטיס
// =========================================================================
function renderSearchResultCards(grid, results, { append = false, ratings, search } = {}) {
  const shown=append ? results : results.slice(0,36);
  const html = shown.map(it => {
    const titles=displayTitleParts(it);
    const k = itemKey(it.media_type, it.id);
    const yr = it.release_year || (it.release_date || it.first_air_date || "").slice(0, 4);
    const checked = ratings?.get(k);
    const ratingSource = checked?.score != null ? search.source
      : search ? (getPublicRating({ ratings: searchCandidateRatings(it) }, "tmdb") !== null ? "tmdb"
        : getPublicRating(it, "mal") !== null ? "mal" : it._tvmScore != null ? "tvmaze" : null) : null;
    const label = ratingSource === "tvmaze" ? "TVMaze" : search?.sourceLabels[ratingSource] || "";
    const score = checked?.score ?? (ratingSource === "tvmaze" ? it._tvmScore : search ? searchCandidateRatings(it)[ratingSource] : null);
    const scale = ratingSource === "tvmaze" ? 10 : searchRatingMax(ratingSource);
    const sources = checked?.sources || [];
    const details = sources.map(key => search?.sourceLabels[key]).filter(Boolean).join(", ");
    const languageLabel=it._searchVerifiedLanguage?new Intl.DisplayNames([state.settings.lang],{type:"language"}).of(it._searchVerifiedLanguage):"";
    const display = score != null ? `${score}/${scale}` : "";
    const badgeTitle = [label, display, details].filter(Boolean).join(" · ");
    const sourceLine = details && ratingSource === "any" ? details
      : details ? `${label} · ${searchLanguage(`${sources.length} מקורות`, `${sources.length} ${sources.length === 1 ? "source" : "sources"}`)}` : label;
    return `
      <div class="media-card" data-title-item="${escapeHtml(titleKey(it))}">
        <div class="media-poster-wrap" data-pick-key="${escapeHtml(k)}">
          <img src="${posterUrl(it.poster_path)}" data-title-poster alt="${escapeHtml(titles.primary)}" loading="lazy" />
          <span class="badge media-poster-badge ${it.media_type === "tv" ? "badge-tv" : "badge-movie"}">${it.media_type === "tv" ? t("series") : t("movie")}</span>
          ${search
            ? (display ? `<span class="media-rating-badge search-score-badge" title="${escapeHtml(badgeTitle)}">${ratingSource === "unified" ? "🏆" : "⭐"} ${shownValue('rating-ratio',score,scale,{slot:'grid-public-rating'})}</span>` : "")
            : `<span class="media-rating-badge">⭐ ${it.vote_average ? shownRating(Number(it.vote_average).toFixed(1),10,'grid-public-rating') : '-'}</span>`}
        </div>
        <div class="media-body">
          <div class="media-title" data-pick-key="${escapeHtml(k)}" data-title-primary>${titlePrimaryHtml(titles)}</div>
          ${englishLine(titles,'div','class="media-sub search-en-title" data-title-secondary')}
          <div class="media-sub">${yr?shownValue('year',yr):''}${yr&&languageLabel?' · ':''}${escapeHtml(languageLabel)}</div>
          ${sourceLine && display ? `<div class="media-sub" title="${escapeHtml(badgeTitle)}">${escapeHtml(sourceLine)}</div>` : ""}
        </div>
      </div>
    `;
  }).join("");
  const bindTitles=host=>{
    const nodes=host.querySelectorAll('[data-title-item]');
    shown.forEach((it,i)=>ensureCatalogTitle(it).then(()=>{if(nodes[i]?.isConnected&&(!search||searchIsCurrent(search)))updateTitleNodes(nodes[i],it);}));
  };
  if (append) {
    const fragment = document.createElement("template");
    fragment.innerHTML = html;
    bindStaticGridClicks(fragment.content, results);
    bindTitles(fragment.content);
    grid.append(fragment.content);
  } else {
    grid.innerHTML = html;
    bindStaticGridClicks(grid, results);
    bindTitles(grid);
  }
}

async function openPersonFilmography(actorId, actorName) {
  closeDetailModal({ skipHistoryBack: true });
  switchView("search");

  document.getElementById("searchQuery").value = "";
  document.getElementById("searchType").value = "all";
  document.getElementById("searchYear").value = "";
  document.getElementById("searchPerson").value = actorName || "";
  document.getElementById("searchProvider").value = "";
  document.getElementById("searchGenre").value = "";
  document.getElementById("searchOriginCountry").value = "";
  document.getElementById("searchMinRating").value = "";
  resetAdvancedSearch();
  const currentRevision = searchScreenRevision;

  const statusEl = document.getElementById("searchResultsStatus");
  const grid = document.getElementById("searchResultsGrid");

  if (!state.settings.tmdbKey.trim()) {
    const hits = getActiveStarterCatalog().filter(x =>
      (x.cast || []).some(c => c.name.toLowerCase() === (actorName || "").toLowerCase())
    );
    statusEl.textContent = `🎭 סרטים וסדרות של ${actorName} (מצב הדגמה — ${hits.length} תוצאות)`;
    if (hits.length) renderSearchResultCards(grid, hits);
    else grid.innerHTML = `<div class="empty-state">הוסף מפתח TMDB במסך "חשבון" כדי לראות את כל הסרטים והסדרות של ${escapeHtml(actorName)}.</div>`;
    return;
  }

  setGlobalBusy(true);
  statusEl.innerHTML = renderInlineLoader(`טוען את כל הסרטים והסדרות בהשתתפות ${actorName}...`);
  grid.innerHTML = renderSkeletonCards(8);

  try {
    let pid = actorId;
    if (!pid && actorName) {
      const pRes = await tmdbFetch("/search/person", { query: actorName });
      pid = pRes?.results?.[0]?.id || 0;
    }
    if (currentRevision !== searchScreenRevision) return;
    if (!pid) {
      statusEl.textContent = `לא נמצא מידע נוסף עבור ${actorName}`;
      grid.innerHTML = `<div class="empty-state">לא נמצאו תוצאות עבור שחקן זה.</div>`;
      return;
    }

    const credits = await tmdbFetch(`/person/${pid}/combined_credits`);
    if (currentRevision !== searchScreenRevision) return;
    const seen = new Set();
    const rawList = [...(credits?.cast || []), ...(credits?.crew || []).filter(c => c.job === "Director")];
    const results = rawList
      .filter(it => {
        if (!it || !it.id || !it.poster_path) return false;
        if (it.media_type !== "movie" && it.media_type !== "tv") return false;
        const k = itemKey(it.media_type, it.id);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0) || (b.vote_count || 0) - (a.vote_count || 0));

    statusEl.textContent = `🎭 סרטים וסדרות של ${actorName} (${results.length} תוצאות)`;
    if (results.length === 0) {
      grid.innerHTML = `<div class="empty-state">לא נמצאו סרטים או סדרות נוספים עבור ${escapeHtml(actorName)}.</div>`;
      return;
    }
    renderSearchResultCards(grid, results);
  } catch (err) {
    if (currentRevision !== searchScreenRevision) return;
    console.error("Person filmography error:", err);
    statusEl.textContent = `שגיאה בטעינת תוצאות עבור ${actorName}`;
    grid.innerHTML = "";
  } finally {
    setGlobalBusy(false);
  }
}

async function openGenreDiscovery(genreId, genreName, preferredType = "all") {
  closeDetailModal({ skipHistoryBack: true });
  switchView("search");

  document.getElementById("searchQuery").value = "";
  document.getElementById("searchType").value = "all";
  document.getElementById("searchYear").value = "";
  document.getElementById("searchPerson").value = "";
  document.getElementById("searchProvider").value = "";
  document.getElementById("searchOriginCountry").value = "";
  document.getElementById("searchMinRating").value = "";
  resetAdvancedSearch();
  const currentRevision = searchScreenRevision;

  const genreSel = document.getElementById("searchGenre");
  if (genreSel && genreId) {
    if (!Array.from(genreSel.options).some(o => Number(o.value) === Number(genreId))) {
      const opt = document.createElement("option");
      opt.value = String(genreId);
      opt.textContent = genreName || `ז'אנר #${genreId}`;
      genreSel.appendChild(opt);
    }
    genreSel.value = String(genreId);
  }

  const statusEl = document.getElementById("searchResultsStatus");
  const grid = document.getElementById("searchResultsGrid");

  if (!state.settings.tmdbKey.trim()) {
    const hits = getActiveStarterCatalog().filter(x =>
      (x.genres || []).some(g => g.id === Number(genreId) || g.name === genreName)
    );
    statusEl.textContent = `🎭 תוצאות נוספות בז'אנר ${genreName} (מצב הדגמה — ${hits.length})`;
    if (hits.length) renderSearchResultCards(grid, hits);
    else grid.innerHTML = `<div class="empty-state">הוסף מפתח TMDB במסך "חשבון" כדי לראות מאות תוצאות בז'אנר ${escapeHtml(genreName)}.</div>`;
    return;
  }

  setGlobalBusy(true);
  statusEl.innerHTML = renderInlineLoader(`טוען סרטים וסדרות מומלצים בז'אנר ${genreName}...`);
  grid.innerHTML = renderSkeletonCards(8);

  try {
    const movieGenres = mapGenresForMediaType([Number(genreId)], "movie").join("|");
    const tvGenres = mapGenresForMediaType([Number(genreId)], "tv").join("|");

    const reqs = [];
    if (movieGenres) {
      reqs.push(
        tmdbFetch("/discover/movie", {
          with_genres: movieGenres,
          sort_by: "popularity.desc",
          "vote_count.gte": 80,
          page: 1
        }).then(r => (r?.results || []).map(x => ({ ...x, media_type: "movie" }))).catch(() => [])
      );
    }
    if (tvGenres) {
      reqs.push(
        tmdbFetch("/discover/tv", {
          with_genres: tvGenres,
          sort_by: "popularity.desc",
          "vote_count.gte": 50,
          page: 1
        }).then(r => (r?.results || []).map(x => ({ ...x, media_type: "tv" }))).catch(() => [])
      );
    }

    const merged = (await Promise.all(reqs)).flat()
      .filter(it => it && it.id && it.poster_path)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

    if (currentRevision !== searchScreenRevision) return;
    statusEl.textContent = `🎭 סרטים וסדרות בז'אנר "${genreName}" (${merged.length} תוצאות)`;
    if (merged.length === 0) {
      grid.innerHTML = `<div class="empty-state">לא נמצאו תוצאות נוספות בז'אנר זה.</div>`;
      return;
    }
    renderSearchResultCards(grid, merged);
  } catch (err) {
    if (currentRevision !== searchScreenRevision) return;
    console.error("Genre discovery error:", err);
    statusEl.textContent = `שגיאה בטעינת הז'אנר ${genreName}`;
    grid.innerHTML = "";
  } finally {
    setGlobalBusy(false);
  }
}

async function openUniverseCollection(item) {
  closeDetailModal({ skipHistoryBack: true });
  switchView("search");

  document.getElementById("searchQuery").value = "";
  document.getElementById("searchType").value = "all";
  document.getElementById("searchYear").value = "";
  document.getElementById("searchPerson").value = "";
  document.getElementById("searchProvider").value = "";
  document.getElementById("searchGenre").value = "";
  document.getElementById("searchOriginCountry").value = "";
  document.getElementById("searchMinRating").value = "";
  resetAdvancedSearch();
  const currentRevision = searchScreenRevision;

  const statusEl = document.getElementById("searchResultsStatus");
  const grid = document.getElementById("searchResultsGrid");
  const displayName = item.collection_name || item.title || "";

  if (!state.settings.tmdbKey.trim()) {
    const root = getBestEnglishTitle(item).split(/[:\-–(]/)[0].trim().toLowerCase();
    const hits = getActiveStarterCatalog().filter(x => (x.title + " " + x.original_title).toLowerCase().includes(root));
    statusEl.textContent = `🌌 עולם התוכן של ${displayName} (מצב הדגמה — ${hits.length} תוצאות)`;
    if (hits.length) renderSearchResultCards(grid, hits);
    else grid.innerHTML = `<div class="empty-state">הוסף מפתח TMDB במסך "חשבון" כדי לראות את כל הסרטים והסדרות בעולם זה.</div>`;
    return;
  }

  setGlobalBusy(true);
  statusEl.innerHTML = renderInlineLoader(`טוען את כל הסרטים והסדרות מהעולם של "${displayName}"...`);
  grid.innerHTML = renderSkeletonCards(8);

  try {
    let colId = item.collection_id || null;
    let colName = item.collection_name || "";

    // אם פריט ישן נשמר לפני עדכון זה — שולף את מזהה האוסף שלו מ-TMDB
    if (!colId && item.media_type === "movie") {
      const det = await tmdbFetch(`/movie/${item.id}`).catch(() => null);
      if (det?.belongs_to_collection?.id) {
        colId = det.belongs_to_collection.id;
        colName = det.belongs_to_collection.name || "";
      }
    }

    // שם בסיס נקי לחיפוש גם סדרות וסרטי ספין-אוף מאותו עולם
    const rawBase = colName || getBestEnglishTitle(item) || item.title || "";
    const cleanBase = rawBase
      .replace(/\s*(Collection|Film Series|Trilogy|Saga|אוסף|סדרת הסרטים)\s*$/i, "")
      .split(/[:–—]/)[0]
      .replace(/\s+(Part\s+\w+|\d+|II|III|IV|V)$/i, "")
      .trim();

    const reqs = [];
    if (colId) {
      reqs.push(
        tmdbFetch(`/collection/${colId}`)
          .then(c => {
            if (c?.name && !colName) colName = c.name;
            return (c?.parts || []).map(p => ({ ...p, media_type: "movie", _fromCollection: true }));
          })
          .catch(() => [])
      );
    }
    if (cleanBase.length >= 2) {
      reqs.push(
        tmdbFetch("/search/multi", { query: cleanBase, language: tmdbLang() })
          .then(r => (r?.results || []).filter(x => x.media_type === "movie" || x.media_type === "tv"))
          .catch(() => [])
      );
      if (state.settings.lang !== "en") {
        reqs.push(
          tmdbFetch("/search/multi", { query: cleanBase, language: "en-US" })
            .then(r => (r?.results || []).filter(x => x.media_type === "movie" || x.media_type === "tv"))
            .catch(() => [])
        );
      }
    }

    const batches = await Promise.all(reqs);
    const seen = new Set();
    const baseLower = cleanBase.toLowerCase();
    const results = [];

    for (const entry of batches.flat()) {
      if (!entry || !entry.id || !entry.poster_path) continue;
      if (entry.media_type !== "movie" && entry.media_type !== "tv") continue;
      const k = itemKey(entry.media_type, entry.id);
      if (seen.has(k)) continue;

      if (!entry._fromCollection) {
        const hay = `${entry.title || ""} ${entry.name || ""} ${entry.original_title || ""} ${entry.original_name || ""}`.toLowerCase();
        if (!hay.includes(baseLower)) continue;
        if ((entry.vote_count || 0) < 15 && entry.id !== item.id) continue;
      }

      seen.add(k);
      results.push(entry);
    }

    // מיון כרונולוגי לפי תאריך יציאה (סדר הצפייה המומלץ בעולם התוכן)
    results.sort((a, b) => {
      const da = a.release_date || a.first_air_date || "9999-99-99";
      const db = b.release_date || b.first_air_date || "9999-99-99";
      return da.localeCompare(db);
    });

    if (currentRevision !== searchScreenRevision) return;
    const finalLabel = colName || cleanBase || item.title;
    const moviesCnt = results.filter(r => r.media_type === "movie").length;
    const tvCnt = results.filter(r => r.media_type === "tv").length;
    statusEl.textContent = `🌌 עולם התוכן "${finalLabel}" — ${results.length} כותרים (${moviesCnt} סרטים, ${tvCnt} סדרות • לפי סדר יציאה)`;

    if (results.length === 0) {
      grid.innerHTML = `<div class="empty-state">לא נמצאו סרטים או סדרות נוספים מהעולם הזה.</div>`;
      return;
    }
    renderSearchResultCards(grid, results);
  } catch (err) {
    if (currentRevision !== searchScreenRevision) return;
    console.error("Universe collection error:", err);
    statusEl.textContent = "אירעה שגיאה בטעינת עולם התוכן.";
    grid.innerHTML = "";
  } finally {
    setGlobalBusy(false);
  }
}

// 🌐 מנוע חיפוש גלובלי חינמי שעובד לגמרי ללא מפתחות API (TVMaze + Apple iTunes + Jikan/MAL + הספרייה המקומית)
async function collectKeylessSearchCandidates(search) {
  const { query, type, year, genre, genreName } = search;
  const rawSearch = query;
  const selectedGenreText = genre ? genreName : "";
  const genreEnKeyword = selectedGenreText.split("/")[0].trim();

  // תמיכה בחיפוש בעברית ובמקלדת הפוכה גם ללא מפתח API
  let searchTermEn = rawSearch || genreEnKeyword || (year ? String(year) : "popular");
  const flipped = rawSearch ? flipKeyboardLayout(rawSearch) : "";
  if (rawSearch && /[\u0590-\u05FF]/.test(rawSearch) && navigator.onLine) {
    const translatedQ = await translateTextSmart(rawSearch, "en");
    if (translatedQ && /[A-Za-z]/.test(translatedQ)) searchTermEn = translatedQ;
    else if (flipped && /[A-Za-z]/.test(flipped)) searchTermEn = flipped;
  } else if (rawSearch && flipped && !/[\u0590-\u05FF]/.test(rawSearch)) {
    // משאיר את המקור באנגלית
    searchTermEn = rawSearch;
  }

  const wantMovie = type === "all" || type === "movie";
  const wantTv = type === "all" || type === "tv";
  const reqs = [];

  // 1) TVMaze — כל הסדרות בעולם (חינמי ללא מפתח)
  if (wantTv && navigator.onLine) {
    const languageBrowse = !rawSearch && search.originalLanguages.length > 0 && !search.originCountry;
    const tvmazeUrl = languageBrowse ? `https://api.tvmaze.com/shows?page=${search.keylessPage}`
      : `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(searchTermEn)}`;
    reqs.push(
      searchJson(search, tvmazeUrl, "TVMaze")
        .then(arr => {
          if (languageBrowse) {
            search.keylessContinue = Array.isArray(arr) && arr.length > 0;
            if (arr === null) search.catalogIncomplete = true;
          }
          return (Array.isArray(arr) ? arr : []).map(row => languageBrowse ? { show: row } : row).map(row => {
          const s = row.show;
          if (!s?.id) return null;
          const poster = (s.image?.original || s.image?.medium || "").replace(/^http:\/\//i, "https://");
          const netName = s.webChannel?.name || s.network?.name || "";
          const directLinks = {};
          if (s.officialSite) {
            const pk = mapUrlToPlatformKey(s.officialSite);
            if (pk) directLinks[pk] = s.officialSite;
          }
          return {
            id: `tvm_${s.id}`,
            _tvmazeId: s.id,
            original_language: SEARCH_ENGLISH_LANGUAGE_CODES.get(String(s.language || "").trim().toLowerCase()) || "",
            _searchOriginSource: "tvmaze",
            _officialSite: s.officialSite || "",
            media_type: "tv",
            imdb_id: s.externals?.imdb || "",
            title: s.name || "",
            en_title: s.name || "",
            original_title: s.name || "",
            poster_path: poster,
            backdrop_path: poster,
            overview: String(s.summary || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
            release_year: String(s.premiered || "").slice(0, 4),
            genres: (s.genres || []).map((g, i) => ({ id: 9000 + i, name: g })),
            vote_average: 0,
            _tvmScore: readRatingValue(s.rating?.average, 10),
            ratings: {},
            status: s.status === "Running" ? "Returning Series" : "Ended",
            total_runtime_mins: Number(s.averageRuntime || s.runtime || 45) * 10,
            providers: netName ? [{ name: netName, logo: "" }] : [],
            direct_links: Object.keys(directLinks).length ? directLinks : null
          };
          }).filter(Boolean);
        })
        .catch(() => [])
    );
  }

  // 2) Apple iTunes — עשרות אלפי סרטים (חינמי ללא מפתח + קישור ישיר ל-Apple TV)
  if (wantMovie && navigator.onLine && !search.keylessPage) {
    reqs.push(
      searchJson(search, `https://itunes.apple.com/search?term=${encodeURIComponent(searchTermEn)}&media=movie&entity=movie&limit=25`, "iTunes")
        .then(data => (Array.isArray(data?.results) ? data.results : []).map(m => {
          if (!m?.trackId) return null;
          const poster = String(m.artworkUrl100 || "").replace(/100x100bb/i, "600x600bb");
          const mins = m.trackTimeMillis ? Math.round(m.trackTimeMillis / 60000) : 110;
          return {
            id: `itn_${m.trackId}`,
            media_type: "movie",
            title: m.trackName || "",
            en_title: m.trackName || "",
            original_title: m.trackName || "",
            poster_path: poster,
            backdrop_path: poster,
            overview: m.longDescription || m.shortDescription || "",
            release_year: String(m.releaseDate || "").slice(0, 4),
            genres: m.primaryGenreName ? [{ id: 9100, name: m.primaryGenreName }] : [],
            vote_average: 0,
            ratings: {},
            status: "Released",
            collection_count: 1,
            total_runtime_mins: mins,
            providers: [{ name: "Apple TV+", logo: "" }],
            direct_links: m.trackViewUrl ? { apple: m.trackViewUrl } : null
          };
        }).filter(Boolean))
        .catch(() => [])
    );
  }

  // 3) Jikan / MyAnimeList — סדרות וסרטי אנימה (חינמי ללא מפתח + טריילר YouTube + ציון MAL)
  if (navigator.onLine && !search.keylessPage && (rawSearch || (search.minRating !== null && ["unified", "any", "mal"].includes(search.source)))) {
    const jikanUrl = rawSearch ? `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(searchTermEn)}&limit=10` : "https://api.jikan.moe/v4/top/anime?limit=10";
    reqs.push(
      searchJson(search, jikanUrl, "MyAnimeList")
        .then(data => (Array.isArray(data?.data) ? data.data : []).map(a => {
          const mType = a.type === "Movie" ? "movie" : "tv";
          if ((mType === "movie" && !wantMovie) || (mType === "tv" && !wantTv)) return null;
          const poster = a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || "";
          const titleEn = a.title_english || a.title || "";
          rememberCatalogTitles({media_type:mType,id:`mal_${a.mal_id}`},{en:a.title_english});
          return {
            id: `mal_${a.mal_id}`,
            media_type: mType,
            title: titleEn,
            en_title: titleEn,
            original_title: a.title_japanese || a.title || "",
            poster_path: poster,
            backdrop_path: poster,
            overview: a.synopsis || "",
            release_year: String(a.year || a.aired?.prop?.from?.year || ""),
            genres: (a.genres || []).map(g => ({ id: g.mal_id || 16, name: g.name })),
            vote_average: 0,
            ratings: { mal: a.score ?? "", malUrl: a.url || "" },
            status: a.airing ? "Returning Series" : "Ended",
            number_of_seasons: 1,
            number_of_episodes: Number(a.episodes || 0),
            total_runtime_mins: Number(a.episodes || 1) * 24,
            trailer_key: a.trailer?.youtube_id || "",
            providers: [{ name: "Crunchyroll", logo: "" }],
            direct_links: null
          };
        }).filter(Boolean))
        .catch(() => [])
    );
  }

  const localPool = (search.keylessPage ? [] : getActiveStarterCatalog()).filter(x =>
    (!rawSearch || fuzzyMatchesQuery([x.title, x.original_title, x.en_title].filter(Boolean).join(" "), rawSearch)) &&
    (type === "all" || x.media_type === type)
  );

  const batches = await Promise.all(reqs);
  const merged = [...localPool, ...batches.flat()];
  const seen = new Set();
  const results = [];

  for (const it of merged) {
    if (!it || !it.title) continue;
    const dedupKey = `${it.media_type}_${searchTitleIdentity(it.en_title || it.title)}_${it.release_year || ""}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    results.push(it);
  }

  return results;
}

const SEARCH_BATCH_SIZE = 12;
const SEARCH_MAX_CHECKS_PER_CLICK = 60;
const SEARCH_VISIBLE_GOAL = 6;
const SEARCH_PAGE_READS_PER_CLICK = 5;
const SEARCH_LANES_PER_PAGE = 4;
const SEARCH_LANGUAGE_CODES = "aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu".split(" ");
const SEARCH_COUNTRY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const SEARCH_MDB_SOURCES = Object.freeze({
  tmdb: "tmdb", imdb: "imdb", tomatoes: "rt", popcorn: "rta", tomatoesaudience: "rta", audience: "rta",
  metacritic: "mc", letterboxd: "lb", trakt: "trakt", myanimelist: "mal", mal: "mal"
});
const SEARCH_OMDB_SOURCES = new Set(["imdb", "rt", "mc"]);
const SEARCH_RATING_CACHE = new Map();
let activeSearch = null;
let searchScreenRevision = 0;
let nextJikanSearchAt = 0;

function searchLanguage(he, en) { return state.settings.lang === "he" ? he : en; }

function currentSearchLanguages(){
  let pref=state.settings.searchLanguagePref;
  if(!state.user||!state.isApproved){
    try{pref=JSON.parse(localStorage.getItem(STORAGE_KEYS.GUEST_SEARCH_LANGUAGES)||'null');}catch{pref=null;}
  }
  return cleanSearchLanguagePref(pref).codes.filter(code=>SEARCH_LANGUAGE_CODES.includes(code));
}
function searchLanguageFiltersChanged(){
  if(!activeSearch)return;
  resetAdvancedSearch({clear:true});
  document.getElementById('searchResultsStatus').textContent=searchLanguage('לחץ על חפש כדי להחיל את המסננים.','Select Search to apply these filters.');
}
function setSearchLanguages(codes){
  const next=cleanSearchLanguagePref({codes,updatedAt:new Date().toISOString()});
  if(currentSearchLanguages().join(',')===next.codes.join(','))return;
  if(state.user&&state.isApproved){
    state.settings.searchLanguagePref=next;state.settings.updatedAt=next.updatedAt;saveSettingsToLocal();scheduleUserProfileCloudSave();
  }else if(!safeStorageSet(STORAGE_KEYS.GUEST_SEARCH_LANGUAGES,JSON.stringify(next))){
    showToast(searchLanguage('אחסון הדפדפן חסום. הבחירה לא נשמרה.','Browser storage is unavailable; selection was not saved.'),'error');
  }
  renderSearchLanguagePicker();searchLanguageFiltersChanged();
}
let searchPickerLang='';
function renderSearchLanguagePicker(){
  const picker=document.getElementById('searchOriginalLanguage'),list=document.getElementById('searchLanguageOptions');
  const lang=state.settings.lang==='he'?'he':'en';
  const localized=new Intl.DisplayNames([lang],{type:'language'}),english=new Intl.DisplayNames(['en'],{type:'language'});
  const clear=document.getElementById('searchLanguagesClear'),finder=document.getElementById('searchLanguageFind');
  if(searchPickerLang!==lang){
    searchPickerLang=lang;
    const inputs=SEARCH_LANGUAGE_CODES.map(code=>[code,localized.of(code)]).sort((a,b)=>a[1].localeCompare(b[1],lang));
    list.replaceChildren(...inputs.map(([code,label])=>{
      const option=document.createElement('label'),box=document.createElement('input');
      option.dataset.languageSearch=`${label} ${english.of(code)} ${code}`.toLowerCase();
      box.type='checkbox';box.value=code;box.dataset.originLanguage=code;
      option.append(box,document.createTextNode(label));return option;
    }));
  }
  const selected=currentSearchLanguages();
  for(const box of list.querySelectorAll('input'))box.checked=selected.includes(box.value);
  const query=finder.value.trim().toLowerCase();
  for(const option of list.children)option.hidden=Boolean(query&&!option.dataset.languageSearch.includes(query));
  const summary=document.getElementById('searchLanguageSummary');
  summary.textContent=selected.length ? searchLanguage(`${selected.length} שפות נבחרו`,`${selected.length} selected`) : searchLanguage('כל השפות','Any language');
  const placeholder=searchLanguage('חפש שפה','Find a language');
  finder.placeholder=placeholder;document.getElementById('searchLanguageFindLabel').textContent=placeholder;
  clear.textContent=searchLanguage('נקה בחירת שפות','Clear languages');clear.disabled=!selected.length;
  const chips=document.getElementById('searchLanguageChips');
  chips.replaceChildren(...selected.map(code=>{
    const x=document.createElement('button'),name=localized.of(code);x.type='button';x.className='search-language-chip';
    x.textContent=`${name} ×`;x.setAttribute('aria-label',searchLanguage(`הסר ${name}`,`Remove ${name}`));
    x.onclick=()=>{setSearchLanguages(currentSearchLanguages().filter(v=>v!==code));picker.querySelector('summary').focus();};return x;
  }));
}
function updateSearchOriginOptions(){
  const lang=state.settings.lang==='he'?'he':'en';
  document.getElementById('searchOriginalLanguageLabel').textContent=searchLanguage('שפות מקור','Original languages');
  renderSearchLanguagePicker();
  const select=document.getElementById('searchOriginCountry'),previous=select.value;
  const names=new Intl.DisplayNames([lang],{type:'region'});
  const options=SEARCH_COUNTRY_CODES.map(code=>new Option(names.of(code),code));
  options.sort((a,b)=>a.text.localeCompare(b.text,lang));
  select.previousElementSibling.textContent=searchLanguage('ארץ מקור','Country of origin');
  select.replaceChildren(new Option(searchLanguage('כל המדינות','Any country'),''),...options);
  select.value=SEARCH_COUNTRY_CODES.includes(previous)?previous:'';
}

const SEARCH_ENGLISH_LANGUAGE_CODES = (() => {
  const names = new Intl.DisplayNames(["en"], { type: "language" });
  return new Map(SEARCH_LANGUAGE_CODES.map(code => [names.of(code).toLowerCase(), code]));
})();

function searchRatingMax(source) { return source === "any" ? 100 : LIBRARY_RATING_MAX[source]; }

function updateSearchRatingThresholds() {
  const source = document.getElementById("searchRatingSource");
  const min = document.getElementById("searchMinRating");
  const note = document.getElementById("searchRatingHelp");
  const max = searchRatingMax(source.value) || 100;
  const oldMax = Number(min.dataset.max || max);
  const oldValue = min.value ? String(Number((Number(min.value) * max / oldMax).toFixed(2))) : "";
  min.dataset.max = String(max);
  min.replaceChildren(new Option(t("anyRating"), ""));
  for (let i = 0; i <= 100; i++) {
    const threshold = Number((max * i / 100).toFixed(2));
    min.add(new Option(`\u2066${threshold}+ / ${max}\u2069`, String(threshold)));
  }
  if (Array.from(min.options).some(option => option.value === oldValue)) min.value = oldValue;
  const availability = searchSourceConfiguration(source.value, state.settings);
  note.textContent = [source.value === "unified"
    ? searchLanguage("הציון המשוקלל מחושב מהציונים הזמינים בלבד, מתוך 100.", "The weighted score is out of 100 and uses only the available site ratings.")
    : source.value === "any"
      ? searchLanguage("די שאתר דירוג אחד יעבור את הסף; כל הציונים מומרים לסולם 100.", "Any one site can meet the threshold; scores are converted to a 100-point scale.")
    : searchLanguage("בחר גם ציון מינימלי כדי לסנן לפי המקור. כותרים ללא ציון לא ייכללו.", "Choose a minimum to filter by this source. Titles without a score won't be included."), availability].filter(Boolean).join(" ");
}

function searchSourceConfiguration(source, settings) {
  const mdb = settings.mdblistKey?.trim();
  const omdb = settings.omdbKey?.trim();
  if ((source === "unified" || source === "any") && !mdb && !omdb) return searchLanguage(
    "בלי מפתחות MDBList או OMDb הכיסוי מוגבל לציונים הזמינים ללא המפתחות ולציונים שמורים.",
    "Without MDBList or OMDb keys, coverage is limited to ratings available without them and saved scores.");
  if ((source === "lb" || source === "rta" || source === "trakt") && !mdb) return searchLanguage(
    "לציונים חדשים מהמקור הזה נדרש מפתח MDBList (במסך חשבון).",
    "An MDBList key (in Account) is required to look up new scores from this source.");
  if (SEARCH_OMDB_SOURCES.has(source) && !mdb && !omdb) return searchLanguage(
    "לציונים חדשים מהמקור הזה נדרש מפתח MDBList או OMDb (במסך חשבון).",
    "An MDBList or OMDb key (in Account) is required to look up new scores from this source.");
  if (source === "tmdb" && !settings.tmdbKey?.trim() && !mdb) return searchLanguage(
    "לציוני TMDB חדשים נדרש מפתח TMDB או MDBList (במסך חשבון).",
    "A TMDB or MDBList key (in Account) is required to look up new TMDB scores.");
  if (source === "mal") return searchLanguage("MyAnimeList זמין לכותרים שמזוהים כאנימה.", "MyAnimeList is available for identified anime titles.");
  return "";
}

function resetAdvancedSearch({ clear = false, clearCache = false } = {}) {
  activeSearch?.controller.abort();
  activeSearch = null;
  searchScreenRevision++;
  document.getElementById("searchMoreRow").hidden = true;
  document.getElementById("searchMoreButton").textContent = t("searchMore");
  if (clearCache) SEARCH_RATING_CACHE.clear();
  if (clear) {
    document.getElementById("searchResultsStatus").textContent = "";
    document.getElementById("searchResultsGrid").replaceChildren();
  }
}

function searchIsCurrent(search) {
  return activeSearch === search && !search.controller.signal.aborted
    && search.uid === (state.user?.uid || null) && search.approved === state.isApproved;
}

function searchTmdbUrl(search, path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set("api_key", search.settings.tmdbKey);
  url.searchParams.set("language", search.settings.lang === "he" ? "he-IL" : "en-US");
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  }
  return url.href;
}

async function searchJson(search, url, service, { required = false, timeout = 4500 } = {}) {
  if (!searchIsCurrent(search)) return null;
  const cached = cacheGet(SEARCH_RATING_CACHE, url, 20 * 60 * 1000);
  if (cached) {
    if (service === "MDBList" && Array.isArray(cached.ratings)) search.usedMdb = true;
    return cached;
  }
  if (search.blocked.has(service)) return null;
  if (service === "MyAnimeList") {
    const at = Math.max(Date.now(), nextJikanSearchAt);
    nextJikanSearchAt = at + 1100;
    if (at > Date.now()) await new Promise(resolve => setTimeout(resolve, at - Date.now()));
    if (!searchIsCurrent(search) || search.blocked.has(service)) return null;
  }
  const request = new AbortController();
  const cancel = () => request.abort();
  search.controller.signal.addEventListener("abort", cancel, { once: true });
  const expiry = setTimeout(cancel, timeout);
  try {
    const response = await fetch(url, { signal: request.signal, cache: "no-store" });
    if (response.status === 404 && !required && service !== "MDBList") {
      const absent = {};
      if (searchIsCurrent(search)) cacheSet(SEARCH_RATING_CACHE, url, absent, 500);
      return absent;
    }
    if (!response.ok) {
      if (service === "MDBList" && response.status === 404) return {};
      if (!required && [401, 403, 429].includes(response.status)) search.blocked.add(service);
      throw new Error(`Search request failed (${response.status})`);
    }
    const data = await response.json();
    if (!searchIsCurrent(search)) return null;
    if (service === "OMDb" && data.Response !== "True") {
      const message = String(data.Error || "");
      if (/not found|incorrect imdb id/i.test(message)) {
        cacheSet(SEARCH_RATING_CACHE, url, {}, 500);
        return {};
      }
      if (/limit|key/i.test(message)) search.blocked.add(service);
      throw new Error("OMDb response unsuccessful");
    }
    if (service === "MDBList") {
      if (!Array.isArray(data.ratings)) throw new Error("MDBList returned no ratings list");
      search.usedMdb = true;
    }
    cacheSet(SEARCH_RATING_CACHE, url, data, 500);
    return data;
  } catch (err) {
    if (searchIsCurrent(search)) {
      if (required) throw err;
      search.unavailable.add(service);
    }
    return null;
  } finally {
    clearTimeout(expiry);
    search.controller.signal.removeEventListener("abort", cancel);
  }
}

function searchTmdb(search, path, params, options) {
  return searchJson(search, searchTmdbUrl(search, path, params), "TMDB", options);
}

async function searchMapBounded(rows, work) {
  let cursor = 0;
  const out = [];
  await Promise.all(Array.from({ length: Math.min(4, rows.length) }, async () => {
    while (cursor < rows.length) {
      const index = cursor++;
      out[index] = await work(rows[index]);
    }
  }));
  return out;
}

function searchMdbRating(row, key) {
  if (!Object.hasOwn(PUBLIC_RATING_SOURCES, key)) return null;
  const max = PUBLIC_RATING_SOURCES[key].max;
  const allowZero = ["rt", "rta", "mc"].includes(key);
  const normalized = readRatingValue(row.score, 100, allowZero);
  if (Number(row.votes ?? -1) === 0 && [0, "0", "0%", null, undefined, ""].includes(row.value)
    && (normalized === null || normalized === 0)) return null;
  // Documented MDBList rating fields: TMDB value can be /100, and Letterboxd can be /10.
  // Normalized score disambiguates Letterboxd (e.g. value 8 and score 80 => 4/5).
  if (key === "lb" && normalized !== null) return Number((normalized * max / 100).toFixed(3));
  if (key === "tmdb") {
    const raw = readRatingValue(row.value, 100);
    if (normalized !== null) return Math.round(normalized) / 10;
    return raw === null ? null : raw <= 10 ? raw : raw / 10;
  }
  const native = readRatingValue(row.value, max, allowZero);
  if (native !== null) return native;
  if (key === "lb") {
    const tenScale = readRatingValue(row.value, 10);
    if (tenScale !== null) return tenScale / 2;
  }
  return normalized === null ? null : Number((normalized * max / 100).toFixed(3));
}

function searchMdbScores(response) {
  const scores = {};
  for (const row of Array.isArray(response?.ratings) ? response.ratings : []) {
    const key = SEARCH_MDB_SOURCES[String(row?.source || "").toLowerCase()];
    if (!key || Object.hasOwn(scores, key)) continue;
    const value = searchMdbRating(row, key);
    if (value !== null) scores[key] = value;
  }
  return scores;
}

function searchCandidateRatings(item) {
  const ratings = {};
  const id = String(item.id);
  for (const source of Object.keys(PUBLIC_RATING_SOURCES)) {
    // External catalog rows can carry an explicit TMDB score, but their own vote_average is not TMDB.
    const nativeScore = source === "tmdb" && !/^\d+$/.test(id)
      ? readRatingValue(item.ratings?.tmdb, 10) : getPublicRating(item, source);
    if (nativeScore !== null) ratings[source] = nativeScore;
  }
  return ratings;
}

function searchReleaseYear(item) {
  return String(item.release_year || item.release_date || item.first_air_date || "").slice(0, 4);
}

function searchTitleIdentity(title) {
  return String(title || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

async function searchMalScore(search, item, malId) {
  if (/^\d+$/.test(String(malId || ""))) {
    const data = await searchJson(search, `https://api.jikan.moe/v4/anime/${malId}`, "MyAnimeList");
    return readRatingValue(data?.data?.score, 10);
  }
  if (item.original_language !== "ja" || !isAnimatedItem(item) || !searchReleaseYear(item)) return null;
  const titles = new Set([item.original_title, item.original_name, item.en_title, item.title, item.name].map(searchTitleIdentity).filter(Boolean));
  const title = item.original_title || item.original_name || item.en_title || item.title || item.name;
  if (!title) return null;
  const data = await searchJson(search, `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(title)}&limit=15`, "MyAnimeList");
  const sameTitle = (Array.isArray(data?.data) ? data.data : []).filter(a => {
    const year = String(a.year || a.aired?.prop?.from?.year || "");
    const matchingType = item.media_type === "movie" ? a.type === "Movie" : a.type === "TV";
    return matchingType && year === searchReleaseYear(item) && [a.title, a.title_english, a.title_japanese, ...(a.titles || []).map(x => x.title)]
      .some(aTitle => titles.has(searchTitleIdentity(aTitle)));
  });
  return sameTitle.length === 1 && !data?.pagination?.has_next_page ? readRatingValue(sameTitle[0].score, 10) : null;
}

function searchHasPersonCredit(data, personId) {
  const idMatches = credit => String(credit.id) === personId;
  const credits = data?.aggregate_credits || data?.credits;
  return Boolean(credits?.cast?.some(idMatches) || data?.created_by?.some(idMatches)
    || credits?.crew?.some(credit => idMatches(credit) && ([credit, ...(credit.jobs || [])].some(searchIsDirector))));
}

function searchIsDirector(credit) { return /^(director|series director|creator)$/i.test(credit.job || ""); }

function searchOriginCountries(item) {
  return Array.isArray(item.origin_country) && item.origin_country.length ? item.origin_country
    : Array.isArray(item.production_countries) ? item.production_countries.map(c => c.iso_3166_1).filter(Boolean) : [];
}

function searchRatingResult(item, source, ratings = searchCandidateRatings(item), legacy = null) {
  if (source === "unified") {
    const value = computeUnifiedScore(ratings);
    return { item, score: value?.score ?? legacy, sources: value ? Object.keys(ratings) : [] };
  }
  if (source === "any") {
    const scores = Object.entries(ratings).map(([key, value]) => [key, Number((value * 100 / PUBLIC_RATING_SOURCES[key].max).toFixed(2))]);
    const best = scores.length ? Math.max(...scores.map(([, value]) => value)) : null;
    return { item, score: best, sources: scores.filter(([, value]) => value === best).map(([key]) => key) };
  }
  return { item, score: ratings[source] ?? null, sources: [] };
}

function searchSavedScore(item, source) {
  return source === "unified" ? getUnifiedScore(item)?.score ?? null : searchRatingResult(item, source).score;
}

async function searchMdbLookup(search, lookup, tmdbId, imdbId, media) {
  const apiKey = encodeURIComponent(search.settings.mdblistKey);
  const modern = `https://api.mdblist.com/${lookup}?apikey=${apiKey}`;
  const data = await searchJson(search, modern, "MDBList");
  if (Array.isArray(data?.ratings) || !searchIsCurrent(search) || search.blocked.has("MDBList")) return data;
  const legacyQuery = /^tt\d+$/.test(imdbId) ? `i=${encodeURIComponent(imdbId)}` : tmdbId ? `tm=${tmdbId}&m=${media}` : "";
  if (!legacyQuery) return data;
  // Legacy details endpoint remains supported by the existing title-detail path.
  return searchJson(search, `https://mdblist.com/api/?apikey=${apiKey}&${legacyQuery}`, "MDBList");
}

function verifiedLanguageCode(value){
  if(typeof value!=='string')return '';
  const code=value.trim().toLowerCase();
  const normalized=({iw:'he',in:'id',ji:'yi'})[code]||code;
  return SEARCH_LANGUAGE_CODES.includes(normalized)?normalized:'';
}
async function contradictsTvmazeLanguage(search, details, lang){
  const external=details?.external_ids;
  const imdb=external?.imdb_id,tvdb=external?.tvdb_id;
  const key=/^tt\d+$/.test(imdb||'')?'imdb':(/^\d+$/.test(String(tvdb||''))?'thetvdb':'');
  if(!key)return false;
  const id=key==='imdb'?imdb:String(tvdb);
  const exact=await searchJson(search,`https://api.tvmaze.com/lookup/shows?${key}=${encodeURIComponent(id)}`,'TVMaze',{timeout:2600});
  if(String(exact?.externals?.[key])!==id)return false;
  const independent=SEARCH_ENGLISH_LANGUAGE_CODES.get(String(exact?.language||'').trim().toLowerCase());
  return Boolean(independent&&independent!==lang);
}
async function assessSearchCandidate(search, item) {
  if (!searchIsCurrent(search)) return null;
  const { source, minRating, provider, personId, originalLanguages, originCountry } = search;
  const type = item.media_type;
  const tmdbId = /^\d+$/.test(String(item.id)) ? String(item.id) : "";
  const saved = state.library[itemKey(type, item.id)];
  const liveLanguage= ['tmdb','tvmaze'].includes(item._searchOriginSource)?verifiedLanguageCode(item.original_language):'';
  let lang = liveLanguage;
  let countries = searchOriginCountries(item);
  if (!countries.length && saved) countries = searchOriginCountries(saved);
  let details = null;
  const needsLanguage = originalLanguages.length > 0;
  const needProvider = provider && !item._searchProviderVerified;
  const needPerson = personId && !item._searchPersonVerified;
  const fetchLanguage = needsLanguage && item._searchOriginSource !== 'tvmaze';
  const fetchCountry = originCountry && !countries.length;
  if((needsLanguage&&liveLanguage&&!originalLanguages.includes(liveLanguage)) || (originCountry&&countries.length&&!countries.includes(originCountry)))return null;
  if(needProvider||needPerson||((fetchLanguage||fetchCountry)&&tmdbId&&search.settings.tmdbKey)){
    if(!tmdbId||!search.settings.tmdbKey)return null;
    const append=[];
    if(needProvider)append.push('watch/providers');
    if(needPerson)append.push(type==='tv'?'aggregate_credits':'credits');
    if((fetchLanguage&&type==='tv')||(minRating!==null&&search.settings.omdbKey))append.push('external_ids');
    details=await searchTmdb(search,`/${type}/${tmdbId}`,{append_to_response:append.join(',')});
    if(!details||String(details.id)!==tmdbId){ if(needsLanguage)search.unknownOrigin++;return null; }
    if(needProvider){
      const region=details['watch/providers']?.results?.[search.settings.region||'IL'];
      if(!['flatrate','rent','buy','ads','free'].some(kind=>region?.[kind]?.some(p=>String(p.provider_id)===provider)))return null;
    }
    if(needPerson&&!searchHasPersonCredit(details,personId))return null;
    const detailLang=verifiedLanguageCode(details.original_language);
    if(needsLanguage&&(!detailLang||(liveLanguage&&liveLanguage!==detailLang))){search.unknownOrigin++;return null;}
    lang=detailLang||lang;
    const detailCountries=searchOriginCountries(details);
    if(detailCountries.length)countries=detailCountries;
  }else if(fetchLanguage){
    // Neither a requested-lane flag, a saved label, nor a localized title can prove origin.
    search.unknownOrigin++;return null;
  }
  if((needsLanguage&&!originalLanguages.includes(lang))||(originCountry&&!countries.includes(originCountry))){
    if((needsLanguage&&!lang)||(originCountry&&!countries.length))search.unknownOrigin++;
    return null;
  }
  const finish=async result=>{
    if(needsLanguage&&(minRating===null||(result.score!==null&&result.score>=minRating))){
      if(type==='tv'&&details&&await contradictsTvmazeLanguage(search,details,lang)){search.unknownOrigin++;return null;}
      return {...result, item:{...result.item,original_language:lang,_searchVerifiedLanguage:lang}};
    }
    return result;
  };
  if(minRating===null)return finish({item,score:null,sources:[]});
  // Scores may come from a saved list or a rating service; none of those scores establishes original language.
  if(saved&&source!=='any'&&searchSavedScore(saved,source)!==null){
    const savedRatings=searchCandidateRatings(saved);
    return finish(source==='unified' ? {item,score:getUnifiedScore(saved).score,sources:Object.keys(savedRatings),saved:true}
      : {...searchRatingResult(item,source,savedRatings),saved:true});
  }
  const ratings = { ...searchCandidateRatings(item), ...(saved ? searchCandidateRatings(saved) : {}) };
  if (ratings.tmdb === undefined && tmdbId && details) {
    const value = readRatingValue(details.vote_average, 10);
    if (value !== null) ratings.tmdb = value;
  }
  const configuredMdb = search.settings.mdblistKey;
  const configuredOmdb = search.settings.omdbKey;
  const composite = source === "unified" || source === "any";
  const media = type === "tv" ? "show" : "movie";
  let imdbId = [item.imdb_id, item.ratings?.imdbId, saved?.imdb_id, saved?.ratings?.imdbId, details?.external_ids?.imdb_id].find(id => /^tt\d+$/.test(id || "")) || "";
  const malIdFromItem = /^mal_(\d+)$/.exec(String(item.id))?.[1];
  const mdbLookup = tmdbId ? `tmdb/${media}/${tmdbId}` : /^tt\d+$/.test(imdbId) ? `imdb/${media}/${imdbId}` : malIdFromItem ? `mal/${media}/${malIdFromItem}` : "";
  const wantMdb = composite || !Object.hasOwn(ratings, source);
  let mdb;
  if (configuredMdb && mdbLookup && wantMdb) {
    mdb = await searchMdbLookup(search, mdbLookup, tmdbId, imdbId, media);
    Object.assign(ratings, { ...searchMdbScores(mdb), ...ratings });
    imdbId ||= [mdb?.ids?.imdb, mdb?.imdbid, mdb?.imdb_id].find(id => /^tt\d+$/.test(id || "")) || "";
  }
  const wantOmdb = configuredOmdb && !search.blocked.has("OMDb") && (composite
    ? [...SEARCH_OMDB_SOURCES].some(key => !Object.hasOwn(ratings, key))
    : SEARCH_OMDB_SOURCES.has(source) && !Object.hasOwn(ratings, source));
  if (wantOmdb) {
    if (!/^tt\d+$/.test(imdbId) && tmdbId && search.settings.tmdbKey) {
      const ids = await searchTmdb(search, `/${type}/${tmdbId}/external_ids`);
      imdbId = ids?.imdb_id || "";
    }
    if (/^tt\d+$/.test(imdbId)) {
      const data = await searchJson(search, `https://www.omdbapi.com/?i=${encodeURIComponent(imdbId)}&apikey=${encodeURIComponent(configuredOmdb)}`, "OMDb");
      const r = {
        imdb: data?.imdbRating,
        rt: Array.isArray(data?.Ratings) ? data.Ratings.find(row => row?.Source === "Rotten Tomatoes")?.Value : null,
        mc: data?.Metascore
      };
      for (const key of SEARCH_OMDB_SOURCES) {
        const score = getPublicRating({ ratings: r }, key);
        if (!Object.hasOwn(ratings, key) && score !== null) ratings[key] = score;
      }
    }
  }
  if ((composite || source === "mal") && !Object.hasOwn(ratings, "mal")) {
    const malScore = await searchMalScore(search, { ...item, original_language: lang }, malIdFromItem || mdb?.ids?.mal || item.ratings?.malId || saved?.ratings?.malId);
    if (malScore !== null) ratings.mal = malScore;
  }
  return finish(searchRatingResult(item, source, ratings, readRatingValue(item.ratings?.unified, 100)));
}

function prepareSearchTmdbRows(data, type, flags = {}) {
  return (Array.isArray(data?.results) ? data.results : []).filter(Boolean).map(x => ({ ...x, ...flags, _searchOriginSource:"tmdb", media_type: x.media_type || type }))
    .filter(x => x.id && ["movie", "tv"].includes(x.media_type));
}

function searchCheapFilters(search, item) {
  const { year, type, genre, isKeyless } = search;
  if (type !== "all" && item.media_type !== type) return false;
  if (year && searchReleaseYear(item) !== year) return false;
  const knownLang=['tmdb','tvmaze'].includes(item._searchOriginSource)?verifiedLanguageCode(item.original_language):'';
  if(search.originalLanguages.length&&knownLang&&!search.originalLanguages.includes(knownLang))return false;
  const countries = searchOriginCountries(item);
  if (search.originCountry && countries.length && !countries.includes(search.originCountry)) return false;
  if (!genre) return true;
  const ids = mapGenresForMediaType([Number(genre)], item.media_type);
  if (item._searchGenreVerified || (/^\d+$/.test(String(item.id)) && (item.genre_ids || item.genres?.map(g => g.id) || []).some(id => ids.includes(id)))) return true;
  if (!isKeyless) return false;
  const genreNames = (item.genres || []).map(g => String(g.name || "").toLowerCase());
  const names = search.genreName.toLowerCase().split(/\s*\/\s*/).filter(Boolean);
  return genreNames.some(g => names.some(n => g === n || (n === "sci-fi" && g === "science-fiction")));
}

function searchTitleRequest(search, text, page) {
  const type = search.type;
  return searchTmdb(search, type === "all" ? "/search/multi" : `/search/${type}`, {
    query: text, page, year: type === "movie" ? search.year : "", first_air_date_year: type === "tv" ? search.year : ""
  }, { required: true });
}

async function correctSearchTitle(search) {
  const query = search.query;
  // Only broaden the text if the initial title lookup itself produced no candidates and no more pages.
  // An empty rating-filtered page never triggers a different query.
  const useVariant = async (text, note) => {
    const found = await searchTitleRequest(search, text, 1).catch(() => null);
    const rows = prepareSearchTmdbRows(found, search.type).filter(item => searchCheapFilters(search, item));
    if (!rows.length || !searchIsCurrent(search)) return null;
    search.lookupTitle = text;
    search.note = note;
    return { rows, pages: Number(found.total_pages) || 1 };
  };
  const flipped = flipKeyboardLayout(query);
  if (flipped && flipped !== query.toLowerCase()) {
    const attempt = await useVariant(flipped, searchLanguage(`מקלדת הפוכה: "${flipped}"`, `Keyboard layout corrected: "${flipped}"`));
    if (attempt) return attempt;
  }
  if (searchIsCurrent(search) && search.settings.geminiKey) {
    try {
      const ai = await callGeminiApi(`Identify movie or TV titles matching this search: ${JSON.stringify(query)}. Return JSON only: {"titles":["Exact title"]}.`);
      const titles = JSON.parse(ai.slice(ai.indexOf("{"), ai.lastIndexOf("}") + 1)).titles;
      if (Array.isArray(titles) && searchIsCurrent(search)) {
        const corrected = titles.filter(title => typeof title === "string" && title.trim()).slice(0, 5);
        const responses = await searchMapBounded(corrected, title => searchTitleRequest(search, title, 1).catch(() => null));
        const rows = responses.flatMap(data => prepareSearchTmdbRows(data, search.type).slice(0, 2)).filter(item => searchCheapFilters(search, item));
        if (rows.length) {
          search.note = searchLanguage("תוצאות מתיקון חיפוש בעזרת Gemini", "Title suggestions from Gemini");
          return { rows, pages: 1 };
        }
      }
    } catch {}
  }
  const cleaned = query.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/(.)\1{2,}/g, "$1").trim();
  const longest = cleaned.split(/\s+/).sort((a, b) => b.length - a.length)[0];
  if (searchIsCurrent(search) && longest?.length >= 3 && longest.toLowerCase() !== query.toLowerCase()) {
    return useVariant(longest, searchLanguage(`תוצאות למילת המפתח "${longest}"`, `Results for the keyword "${longest}"`));
  }
  return null;
}

function searchSavedCandidates(search) {
  const { query, source, minRating, originCountry } = search;
  return Object.values(state.library).filter(item => {
    if (!item?.id || !["movie", "tv"].includes(item.media_type)) return false;
    if (query && !fuzzyMatchesQuery([item.title, item.original_title, item.en_title].filter(Boolean).join(" "), query)) return false;
    if (!searchCheapFilters(search, item)) return false;
    // An old saved label is not used as origin proof. Exact TMDB details will be checked if available.
    const countries = searchOriginCountries(item);
    if (originCountry && countries.length && !countries.includes(originCountry)) return false;
    if (minRating === null) return search.isKeyless;
    const score = searchSavedScore(item, source);
    return score !== null && score >= minRating;
  }).map(item=>({...item,_searchOriginSource:"saved"})).sort((a, b) => (searchSavedScore(b, source) ?? 0) - (searchSavedScore(a, source) ?? 0));
}

function makeSearchCatalogLanes({ query, personName, type, minRating, originalLanguages }) {
  if (query || personName) return [];
  const types = type === "all" ? ["movie", "tv"] : [type];
  // Good TMDB scores surface faster, but are NOT a minimum for other providers.
  // The independent broader lane continues to surface titles regardless of their TMDB score or vote count.
  const ranks = minRating === null ? ["popular"] : ["rated", "popular"];
  // TMDB accepts a single original-language code. Separate cursors give OR behavior without assuming undocumented syntax.
  const languages=originalLanguages.length?originalLanguages:[''];
  return ranks.flatMap(rank=>languages.flatMap(language=>types.map(media=>({rank,media,language,page:1}))));
}

function interleaveSearchRows(batches) {
  const last = Math.max(0, ...batches.map(rows => rows.length));
  return Array.from({ length: last }, (_, i) => batches.map(rows => rows[i])).flat().filter(Boolean);
}

function nextSearchBatch(search, limit) {
  const batch = [];
  while (batch.length < limit && (search.pending.length || search.savedPending.length)) {
    // Reserve room for both saved titles and new catalog candidates. Never let a large list drown out live search.
    const pool = search.savedPending.length && (!search.pending.length || search.nextSaved)
      ? search.savedPending : search.pending;
    let item = pool.shift();
    // Keyless saved records have no fresh source of original-language metadata; do not suppress a later matched live record.
    if(pool===search.savedPending&&search.originalLanguages.length&&search.isKeyless){search.unknownOrigin++;continue;}
    const keys = [itemKey(item.media_type, item.id)];
    if (pool === search.savedPending) {
      const catalogIndex = search.pending.findIndex(other => itemKey(other.media_type, other.id) === keys[0]);
      if (catalogIndex !== -1) {
        const catalog = search.pending.splice(catalogIndex, 1)[0];
        item = { ...item, ...catalog, title: catalog.title || catalog.name || item.title };
      }
    }
    const imdbId = item.imdb_id || item.ratings?.imdbId;
    if (/^tt\d+$/.test(imdbId || "")) keys.push(itemKey(item.media_type, imdbId));
    if (keys.some(key => search.seen.has(key))) continue;
    keys.forEach(key => search.seen.add(key));
    search.nextSaved = pool !== search.savedPending;
    batch.push(item);
  }
  return batch;
}

function searchHasMore(search) {
  return Boolean(search.savedPending.length || search.pending.length || !search.finished);
}

async function loadSearchCandidatePage(search) {
  if (search.isKeyless) {
    search.keylessContinue = false;
    const rows = await collectKeylessSearchCandidates(search);
    search.pending.push(...rows.filter(item => searchCheapFilters(search, item)));
    if (!search.catalogIncomplete) search.keylessPage++;
    search.finished = !search.keylessContinue && !search.catalogIncomplete;
    return;
  }
  const { query, year, type, genre, provider, personName, originCountry } = search;
  if (personName && !search.personId) {
    const data = await searchTmdb(search, "/search/person", { query: personName }, { required: true });
    const person = data?.results?.[0];
    if (!person?.id) {
      search.savedPending.length = 0;
      search.finished = true;
      search.note = searchLanguage(`לא נמצא אדם בשם "${personName}".`, `No person found for "${personName}".`);
      return;
    }
    search.personId = String(person.id);
    search.note = searchLanguage(`שחקן או במאי: ${person.name || personName}`, `Actor or director: ${person.name || personName}`);
  }
  if (!query && search.personId) {
    const data = await searchTmdb(search, `/person/${search.personId}/combined_credits`, {}, { required: true });
    const combined = [...(data?.cast || []), ...(data?.crew || []).filter(searchIsDirector)]
      .filter(item => item.id && ["movie", "tv"].includes(item.media_type))
      .map(item => ({ ...item, _searchOriginSource:"tmdb", _searchPersonVerified: true }))
      .filter(item => searchCheapFilters(search, item));
    combined.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    search.pending.push(...combined);
    search.finished = true;
    return;
  }
  let rows;
  if (query) {
    const data = await searchTitleRequest(search, search.lookupTitle, search.page);
    let candidatePage = { rows: prepareSearchTmdbRows(data, type), pages: Number(data?.total_pages) || 1 };
    if (search.page === 1 && candidatePage.pages === 1 && !personName && !genre && !provider
      && !candidatePage.rows.some(item => searchCheapFilters(search, item))) {
      candidatePage = await correctSearchTitle(search) || candidatePage;
    }
    rows = candidatePage.rows;
    search.catalogCapped ||= search.page === 500 && candidatePage.pages > 500;
    search.finished = search.page >= Math.min(500, candidatePage.pages);
  } else {
    const lanes=search.lanes.splice(0,SEARCH_LANES_PER_PAGE);
    const batches = await Promise.all(lanes.map(async lane => {
      const { media, page, rank, language } = lane;
      const genres = mapGenresForMediaType([Number(genre)], media);
      if (genre && !genres.length) return { lane, next: 0, rows: [] };
      try {
        const data = await searchTmdb(search, `/discover/${media}`, {
          page, sort_by: rank === "rated" ? "vote_average.desc" : "popularity.desc", with_genres: genre ? genres.join("|") : "",
          with_watch_providers: provider, watch_region: provider ? search.settings.region || "IL" : "",
          with_original_language: language, with_origin_country: originCountry,
          "vote_average.gte": search.source === "tmdb" ? search.minRating : null,
          "vote_count.gte": rank === "rated" ? (media === "movie" ? 40 : 15) : "",
          primary_release_year: media === "movie" ? year : "", first_air_date_year: media === "tv" ? year : ""
        }, { required: true });
        if (!data || !Array.isArray(data.results)) throw new Error("Invalid TMDB results");
        const pages = Number(data.total_pages) || 1;
        return {
          lane, next: page < Math.min(500, pages) ? page + 1 : 0, capped: page === 500 && pages > 500,
          rows: prepareSearchTmdbRows(data, media, { _searchProviderVerified: Boolean(provider), _searchGenreVerified: Boolean(genre) })
        };
      } catch {
        return {lane,next:page,rows:[],failed:true};
      }
    }));
    search.catalogIncomplete = batches.some(batch => batch.failed);
    if (search.catalogIncomplete) search.unavailable.add("TMDB");
    for (const batch of batches) {
      batch.lane.page = batch.next;
      if(batch.lane.page)search.lanes.push(batch.lane);
      search.catalogCapped ||= batch.capped;
    }
    search.finished = !search.lanes.length;
    rows = interleaveSearchRows(batches.map(batch => batch?.rows || []));
  }
  search.page++;
  search.pending.push(...rows.filter(item => searchCheapFilters(search, item)));
}

function readSearchForm() {
  const val = id => document.getElementById(id).value.trim();
  const genres = document.getElementById("searchGenre");
  const source = val("searchRatingSource");
  const minValue = val("searchMinRating");
  return {
    query: val("searchQuery"), type: val("searchType"), year: val("searchYear"), personName: val("searchPerson"),
    provider: val("searchProvider"), genre: val("searchGenre"), genreName: genres.selectedOptions[0]?.text || "", source,
    originalLanguages: currentSearchLanguages(), originCountry: val("searchOriginCountry"),
    originLabels: [currentSearchLanguages().map(code=>new Intl.DisplayNames([state.settings.lang],{type:"language"}).of(code)).join(" / "), val("searchOriginCountry")&&document.getElementById("searchOriginCountry").selectedOptions[0]?.text].filter(Boolean),
    minRating: minValue === "" ? null : Number(minValue)
  };
}

function searchSummaryHtml(matches,checked){
  return `${copyCaption('search-summary-matched',searchLanguage('נמצאו','Matched'))}: ${shownValue('ratio',matches,checked,{slot:'search-summary-count',defaultSpaced:true})} ${copyCaption('search-summary-checked',searchLanguage('כותרים שנבדקו','titles checked'))}`;
}
function renderAdvancedSearchSummary(search) {
  const status = document.getElementById("searchResultsStatus");
  const { matches, checked, missing, source, minRating } = search;
  const sourceLabel = search.sourceLabels[source];
  status.innerHTML = searchSummaryHtml(matches,checked);
  if (minRating !== null) status.append(` · ${sourceLabel} \u2066${minRating}+ / ${searchRatingMax(source)}\u2069`);
  if (search.originLabels.length) status.append(` · ${search.originLabels.join(" / ")}`);
  const detail = (text, url) => {
    const span = document.createElement("span");
    span.className = "search-status-detail";
    if (url) {
      const a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = text;
      span.append(a);
    } else span.textContent = text;
    status.append(span);
  };
  if (search.isKeyless) detail(searchLanguage("ללא מפתח TMDB החיפוש מוגבל למאגרים חינמיים ולציונים שמורים; ניתן לסנן מקור רק כשידועים שפה או מדינה.", "Without a TMDB key, search is limited to free catalogs and saved scores. Origin filters require known origin metadata."));
  if (search.savedMatches) detail(searchLanguage(`${search.savedMatches} התאמות לפי הציונים השמורים ברשימות שלך.`, `${search.savedMatches} matched using scores saved in your lists.`));
  if (search.note) detail(search.note);
  if (search.unknownOrigin) detail(searchLanguage(`${search.unknownOrigin} ללא פרטי מקור ברורים ועקביים.`, `${search.unknownOrigin} lacked clear, consistent origin information.`));
  if (search.catalogCapped) detail(searchLanguage("החיפוש הגיע למגבלת העמודים של TMDB. אפשר לצמצם את החיפוש כדי לבדוק כותרים נוספים.", "Search reached TMDB’s page limit. Narrow the filters to check additional titles."));
  if (missing) detail(searchLanguage(`${missing} ללא ציון שמיש במקור שנבחר.`, `${missing} without a usable score for the selected source.`));
  if (minRating !== null) {
    const availability = searchSourceConfiguration(source, search.settings);
    if (availability) detail(availability);
  }
  if (search.unavailable.size) detail(searchLanguage(
    `לא התקבלה תשובה תקינה מחלק מהמקורות: ${[...search.unavailable].join(", ")}. התוצאות עשויות להיות חלקיות.`,
    `Some lookups failed: ${[...search.unavailable].join(", ")}. Results may be incomplete.`));
  if (search.blocked.size) detail(searchLanguage("מקור שדחה בקשות עשוי לדרוש תיקון מפתח או המתנה למכסה. לאחר מכן לחצו חפש מחדש.", "If a source rejected requests, check its key or wait for its quota to reset, then start a new search."));
  if (search.usedMdb) detail("Data via MDBList", "https://mdblist.com/");
}

async function scanAdvancedSearch(search) {
  if (!searchIsCurrent(search) || search.busy) return;
  const status = document.getElementById("searchResultsStatus");
  const grid = document.getElementById("searchResultsGrid");
  const row = document.getElementById("searchMoreRow");
  const more = document.getElementById("searchMoreButton");
  search.busy = true;
  search.catalogIncomplete = false;
  more.disabled = true;
  more.textContent = searchLanguage("בודק…", "Checking…");
  setGlobalBusy(true);
  status.innerHTML = renderInlineLoader(searchLanguage("בודק כותרים לפי המסננים שבחרת...", "Checking titles against your filters…"));
  if (!search.matches) grid.innerHTML = renderSkeletonCards(8);
  try {
    let candidates = 0;
    let pages = 0;
    const initialMatches = search.matches;
    const started = Date.now();
    const limit = search.minRating === null ? SEARCH_BATCH_SIZE : SEARCH_MAX_CHECKS_PER_CLICK;
    // Continue automatically past empty filtered pages, with a bounded amount of work per click.
    while (searchIsCurrent(search) && candidates < limit) {
      if (!search.pending.length && !search.finished && pages < SEARCH_PAGE_READS_PER_CLICK && !search.catalogIncomplete) {
        try {
          await loadSearchCandidatePage(search);
        } catch {
          search.catalogIncomplete = true;
          search.unavailable.add("TMDB");
        }
        pages++;
      }
      if (!searchIsCurrent(search)) return;
      const batch = nextSearchBatch(search, Math.min(SEARCH_BATCH_SIZE, limit - candidates));
      if (!batch.length) {
        if (search.finished || search.catalogIncomplete || pages >= SEARCH_PAGE_READS_PER_CLICK) break;
        continue;
      }
      candidates += batch.length;
      const assessed = (await searchMapBounded(batch, item => assessSearchCandidate(search, item))).filter(Boolean);
      if (!searchIsCurrent(search)) return;
      search.checked += assessed.length;
      if (search.minRating !== null) search.missing += assessed.filter(result => result.score === null).length;
      const matches = assessed.filter(result => search.minRating === null || (result.score !== null && result.score >= search.minRating));
      if (!search.matches) grid.replaceChildren();
      if (matches.length) {
        renderSearchResultCards(grid, matches.map(x => x.item), { append: true, ratings: new Map(matches.map(x => [itemKey(x.item.media_type, x.item.id), x])), search });
        search.matches += matches.length;
        search.savedMatches += matches.filter(match => match.saved).length;
      }
      if (search.matches - initialMatches >= SEARCH_VISIBLE_GOAL || Date.now() - started > 10000) break;
      if (search.finished && !search.pending.length && !search.savedPending.length) break;
    }
    renderAdvancedSearchSummary(search);
    if (!search.matches) {
      const text = search.catalogIncomplete
        ? searchLanguage("חלק מהקטלוג לא נטען. אפשר לנסות שוב בלי לשנות את המסננים.", "Part of the catalog could not load. Retry without changing your filters.")
        : searchHasMore(search)
          ? searchLanguage("עדיין אין התאמות בכותרות שנבדקו. אפשר לבדוק עוד עם אותם מסננים.", "No matches among titles checked so far. Continue with the same filters.")
          : searchLanguage("לא נמצאו התאמות במאגרים שנבדקו. אפשר לשנות את המסננים ולחפש שוב.", "No matches in the catalogs checked. Change your filters and try again.");
      grid.innerHTML = `<div class="empty-state">${escapeHtml(text)}</div>`;
    }
  } catch {
    if (!searchIsCurrent(search)) return;
    status.textContent = searchLanguage("לא הצלחתי לטעון את הכותרים. בדוק את החיבור ואת מפתח ה-TMDB במסך חשבון ונסה שוב.", "Couldn't load titles. Check your connection and TMDB key in Account, then try again.");
    if (!search.matches) grid.replaceChildren();
  } finally {
    setGlobalBusy(false);
    if (searchIsCurrent(search)) {
      search.busy = false;
      more.disabled = false;
      more.textContent = t("searchMore");
      row.hidden = !searchHasMore(search);
    }
  }
}

async function runAdvancedSearch(event) {
  event.preventDefault();
  resetAdvancedSearch({ clear: true });
  const fields = readSearchForm();
  const settings = {
    lang: state.settings.lang, region: state.settings.region,
    tmdbKey: state.settings.tmdbKey.trim(), mdblistKey: (state.settings.mdblistKey || "").trim(),
    omdbKey: (state.settings.omdbKey || "").trim(), geminiKey: (state.settings.geminiKey || "").trim()
  };
  const isKeyless = !settings.tmdbKey;
  if (isKeyless && (fields.personName || fields.provider)) {
    document.getElementById("searchResultsStatus").textContent = searchLanguage(
      "כדי לסנן לפי שחקן, במאי או שירות סטרימינג, הוסף מפתח TMDB במסך חשבון או הסר את המסנן.",
      "To filter by actor, director or streaming service, add a TMDB key in Account or remove that filter.");
    return;
  }
  const onlySaved = fields.minRating !== null && !["tmdb", "unified", "any", "mal"].includes(fields.source)
    && !settings.mdblistKey && (!SEARCH_OMDB_SOURCES.has(fields.source) || !settings.omdbKey);
  const sourceLabels = Object.fromEntries([...document.getElementById("searchRatingSource").options].map(o => [o.value, o.text]));
  const search = activeSearch = {
    ...fields, settings, isKeyless, sourceLabels, uid: state.user?.uid || null, approved: state.isApproved, controller: new AbortController(),
    lookupTitle: fields.query, personId: "", page: 1, lanes: makeSearchCatalogLanes(fields), pending: [], savedPending: [], nextSaved: true,
    seen: new Set(), blocked: new Set(), unavailable: new Set(), catalogIncomplete: false, catalogCapped: false,
    checked: 0, matches: 0, savedMatches: 0, missing: 0, unknownOrigin: 0, keylessPage: 0, keylessContinue: false, finished: onlySaved && !fields.personName, busy: false, usedMdb: false, note: ""
  };
  search.savedPending = searchSavedCandidates(search);
  await scanAdvancedSearch(search);
}

// =========================================================================
// 📊 דף 5: סטטיסטיקות צפייה, פרקים קרובים והישגים (Badges)
// =========================================================================
function statsTilesHtml(hours,movies,episodes,series){
  const en=state.settings.lang==='en';
  const tiles=[['hours',hours,en?'⏱️ Hours watched':'⏱️ שעות צפייה'],['movies',movies,en?'🎬 Movies watched':'🎬 סרטים שנצפו'],['episodes',episodes,en?'📺 Episodes watched':'📺 פרקים שנצפו'],['series',series,en?'🏆 Series completed':'🏆 סדרות שלמות שהושלמו']];
  return tiles.map(([key,value,label])=>`<div class="kpi-card glass"><div class="kpi-value">${shownValue('count',value,'',{slot:`stats-${key}-number`})}</div><div class="kpi-label">${copyCaption(`stats-${key}-label`,label)}${key==='hours'?` (${shownValue('days',value,'',{slot:'stats-days-number',sample:'stats-hours-number'})} ${copyCaption('stats-days-label',en?'days':'ימים')})`:''}</div></div>`).join('');
}
function genreBarHtml(name,count,max,fixture=false){
  return `<div class="genre-bar-row" ${fixture?`data-dc-sample-bar="${max}"`:''}>
    <div class="genre-bar-top"><span>${escapeHtml(name)}</span><strong>${shownValue('count',count,'',{slot:'stats-genre-count'})}</strong></div>
    <div class="genre-bar-track"><div class="genre-bar-fill" style="width:${Math.round(count/max*100)}%"></div></div>
  </div>`;
}
function upcomingStatsHtml(it){
  const ep=it.next_episode_to_air;
  return `<div class="upcoming-item" data-up-key="${escapeHtml(it.key)}"><div><strong>${escapeHtml(it.title)}</strong>
    <div class="ep-meta">${shownValue('episode',ep.season_number,ep.episode_number,{slot:'stats-upcoming-episode'})}${ep.name?` ${escapeHtml(ep.name)}`:''}</div>
    </div><span class="badge badge-next-ep">📅 ${shownValue('date',ep.air_date,'',{slot:'stats-upcoming-date'})}</span></div>`;
}
function renderStats() {
  const items = Object.values(state.library);
  let totalMins = 0, moviesWatched = 0, episodesWatched = 0, completedSeries = 0, notesCount = 0, linksCount = 0;
  const genreMap = {};
  const upcoming = [];

  items.forEach(item => {
    if (item.notes && item.notes.trim()) notesCount++;
    linksCount += (item.links || []).length;

    const epEntries = Object.values(item.watchedEpisodes || {});
    if (item.media_type === "movie" && item.category === "watched") {
      moviesWatched++;
      totalMins += Number(item.total_runtime_mins || 115);
    } else if (item.media_type === "tv") {
      if (epEntries.length > 0) {
        episodesWatched += epEntries.length;
        totalMins += epEntries.reduce((sum, m) => sum + (Number(m) || 45), 0);
        if (item.number_of_episodes && epEntries.length >= item.number_of_episodes) completedSeries++;
      } else if (item.category === "watched") {
        const eps = item.number_of_episodes || 10;
        episodesWatched += eps;
        totalMins += Number(item.total_runtime_mins || eps * 45);
        completedSeries++;
      }
      if ((item.category === "like" || item.category === "watched") && item.next_episode_to_air?.air_date) {
        upcoming.push(item);
      }
    }

    if (item.category === "like" || item.category === "watched") {
      (item.genres || []).forEach(g => {
        genreMap[g.name] = (genreMap[g.name] || 0) + 1;
      });
    }
  });

  const totalHours = Math.round(totalMins / 60);
  document.getElementById("statsKpiGrid").innerHTML = statsTilesHtml(totalHours,moviesWatched,episodesWatched,completedSeries);

  // גרף ז'אנרים
  const sortedGenres = Object.entries(genreMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxG = sortedGenres[0]?.[1] || 1;
  document.getElementById("statsGenresChart").innerHTML = sortedGenres.length
    ? sortedGenres.map(([name,cnt])=>genreBarHtml(name,cnt,maxG)).join('')
    : `<p class="muted-text" data-v-fixed="stats-genres-empty">הז'אנרים המועדפים יופיעו כאן לאחר שתסמן תכנים.</p>`;

  // פרקים קרובים
  upcoming.sort((a, b) => a.next_episode_to_air.air_date.localeCompare(b.next_episode_to_air.air_date));
  const upEl = document.getElementById("statsUpcomingList");
  upEl.innerHTML = upcoming.length
    ? upcoming.map(upcomingStatsHtml).join('')
    : `<p class="muted-text" data-v-fixed="stats-upcoming-empty">אין כרגע פרקים עתידיים מתוזמנים בסדרות שלך.</p>`;

  upEl.querySelectorAll("[data-up-key]").forEach(el => {
    el.addEventListener("click", () => {
      const it = state.library[el.getAttribute("data-up-key")];
      if (it) openDetailModal(it);
    });
  });

  // הישגים (Badges)
  const badges = [
    { icon: "🎬", name: "צעד ראשון", desc: "צפייה בסרט או סדרה ראשונה", ok: moviesWatched + episodesWatched >= 1 },
    { icon: "🍿", name: "מרתון סרטים", desc: "צפייה ב-5 סרטים ומעלה", ok: moviesWatched >= 5 },
    { icon: "📺", name: "בינג'ר אמיתי", desc: "צפייה ב-50 פרקים ומעלה", ok: episodesWatched >= 50 },
    { icon: "🏆", name: "משלים סדרות", desc: "סיום סדרה שלמה מתחילתה ועד סופה", ok: completedSeries >= 1 },
    { icon: "👑", name: "אגדת בינג'", desc: "סיום 5 סדרות שלמות", ok: completedSeries >= 5 },
    { icon: "🎭", name: "חוקר ז'אנרים", desc: "צפייה ב-5 ז'אנרים שונים לפחות", ok: Object.keys(genreMap).length >= 5 },
    { icon: "📝", name: "מבקר קולנוע", desc: "כתיבת הערות אישיות על 3 תכנים", ok: notesCount >= 3 },
    { icon: "⏱️", name: "מועדון 100 השעות", desc: "צבירת 100 שעות צפייה ומעלה", ok: totalHours >= 100 }
  ];

  document.getElementById("statsBadgesGrid").innerHTML = badges.map(b => `
    <div class="ach-badge ${b.ok ? "unlocked" : ""}">
      <div class="ach-icon">${b.icon}</div>
      <div class="ach-name">${b.name} ${b.ok ? "✅" : "🔒"}</div>
      <div class="ach-desc">${b.desc}</div>
    </div>
  `).join("");
}

// =========================================================================
// 🔔 התראות מותאמות אישית לפרקים חדשים
// =========================================================================
async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    showToast("הדפדפן שלך אינו תומך בהתראות", "error");
    return;
  }
  const perm = await Notification.requestPermission();
  updateNotifStatusUI();
  if (perm === "granted") {
    showToast("התראות פרקים חדשים הופעלו!", "success");
    checkNewEpisodeNotifications(true);
  } else {
    showToast("לא ניתנה הרשאה להתראות", "error");
  }
}

function updateNotifStatusUI() {
  const el = document.getElementById("notifStatusLabel");
  if (!el) return;
  if (!("Notification" in window)) el.textContent = "לא נתמך במכשיר זה";
  else el.textContent = `סטטוס הרשאה: ${Notification.permission}`;
}

async function sendLocalNotification(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && reg.showNotification) {
      reg.showNotification(title, { body, icon: "./icon.svg", badge: "./icon.svg", dir: state.settings.lang === "he" ? "rtl" : "ltr" });
    } else {
      new Notification(title, { body, icon: "./icon.svg" });
    }
  } catch {
    new Notification(title, { body });
  }
}

function isAutoTrackedByWatched(item) {
  return Boolean(item && item.category === "watched" && !item.trackMutedByUser);
}

function getTrackAlerts() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRACK_ALERTS) || "[]");
    return Array.isArray(arr) ? arr.filter(isValidTrackAlert) : [];
  } catch { return []; }
}

function saveTrackAlerts(alerts) {
  const safe = (Array.isArray(alerts) ? alerts : []).filter(isValidTrackAlert).slice(0, 80);
  safeStorageSet(STORAGE_KEYS.TRACK_ALERTS, JSON.stringify(safe));
}

// התראות מהמנגנון הישן (סטטוס/טריילר/ספירת פרקים) נמחקות לצמיתות ולא חוזרות מהענן.
function purgeLegacyTrackAlerts() {
  let raw = [];
  try { raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRACK_ALERTS) || "[]"); } catch { raw = []; }
  if (!Array.isArray(raw)) raw = [];
  const valid = raw.filter(isValidTrackAlert);
  if (valid.length !== raw.length) {
    saveTrackAlerts(valid);
    scheduleUserProfileCloudSave();
    updateNotifBellBadge();
    return raw.length - valid.length;
  }
  return 0;
}

function mergeCloudTrackAlerts(cloudAlerts) {
  if (!Array.isArray(cloudAlerts) || !cloudAlerts.length) return;
  const byId = new Map();
  getTrackAlerts().forEach(a => { if (a?.id) byId.set(a.id, a); });
  let droppedLegacy = false;
  cloudAlerts.forEach(a => {
    if (!isValidTrackAlert(a)) { droppedLegacy = true; return; }
    if (!byId.has(a.id)) byId.set(a.id, a);
  });
  const merged = Array.from(byId.values()).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  saveTrackAlerts(merged);
  if (droppedLegacy) scheduleUserProfileCloudSave();
}

function addTrackAlert(alert) {
  if (!isValidTrackAlert(alert)) return false;
  const existing = getTrackAlerts();
  if (existing.some(a => a.id === alert.id)) return false;
  existing.unshift({ ...alert, createdAt: alert.createdAt || new Date().toISOString() });
  saveTrackAlerts(existing);
  return true;
}

function ensureWatchedTrackingMigration() {
  let changed = 0;
  Object.values(state.library).forEach(item => {
    if (isAutoTrackedByWatched(item) && (!item.tracked || item.trackMeta?.v !== TRACK_META_VERSION)) {
      item.tracked = true;
      if (item.trackMeta?.v !== TRACK_META_VERSION) item.trackMeta = buildTrackMeta(item);
      changed++;
    }
  });
  if (changed > 0) saveLocalLibrary();
  return changed;
}

// מטא-מעקב v2: נקודת בסיס שקטה. שום דבר שכבר קיים ברגע הפעלת המעקב לא מייצר התראה.
function buildTrackMeta(item) {
  if (item?.trackMeta?.v === TRACK_META_VERSION) return item.trackMeta;
  return {
    v: TRACK_META_VERSION,
    baselinePending: true,
    createdAt: new Date().toISOString(),
    baselineAt: "",
    lastAlertedOrdinal: 0,
    lastAlerted: null,
    lastSeenOrdinal: 0,
    pendingEpisode: null,
    providerSeen: false,
    status: item?.status || "",
    seasons: Number(item?.number_of_seasons || 0),
    episodes: Number(item?.number_of_episodes || 0),
    collectionId: item?.collection_id || null,
    collectionCount: Number(item?.collection_count || 1),
    collectionParts: {},
    nextAirDate: item?.next_episode_to_air?.air_date ? String(item.next_episode_to_air.air_date).slice(0, 10) : ""
  };
}

// === TRACK ENGINE PURE START ===
// מנוע החלטות טהור (בלי DOM/אחסון/רשת) כדי שאפשר יהיה לבדוק אותו בתרחישים.
// כלל ברזל: התראה רק על פרק חדש ששודר וזמין מחוץ ליפן/במיינסטרים, או סרט המשך
// חדש שיצא וזמין מחוץ ליפן/במיינסטרים. לעולם לא על סטטוס, טריילר, הכרזת עונה,
// ספירת פרקים עתידיים או תוכן שטרם יצא.
const TRACK_META_VERSION = 2;
const TRACK_MAINSTREAM_REGIONS = ["IL", "US", "GB", "CA", "AU", "IE", "NZ", "DE", "FR", "IT", "ES", "NL", "BE", "CH", "AT", "SE", "NO", "DK", "FI", "PL"];
const TRACK_SIMULCAST_PROVIDERS = ["crunchyroll", "hidive", "hulu", "disney plus", "amazon prime video", "prime video", "bilibili", "muse asia", "ani-one"];

function trackTodayIL(now = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}
function trackDateOnly(value) {
  const s = String(value || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
}
function trackDaysBetween(fromDate, toDate) {
  const a = Date.parse(`${trackDateOnly(fromDate)}T00:00:00Z`);
  const b = Date.parse(`${trackDateOnly(toDate)}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}
function episodeOrdinal(season, episode) {
  return Number(season || 0) * 10000 + Number(episode || 0);
}
function isJapaneseTitle(src) {
  if (!src) return false;
  const countries = src.origin_country || src.originCountry || [];
  if (Array.isArray(countries) && countries.includes("JP")) return true;
  const lang = String(src.original_language || src.originalLanguage || "").toLowerCase();
  const genreIds = (src.genres || []).map(g => (typeof g === "object" ? g.id : g));
  return lang === "ja" && genreIds.includes(16);
}
function isValidTrackAlert(alert) {
  if (!alert || alert.v !== TRACK_META_VERSION) return false;
  if (!["episode", "sequel"].includes(alert.kind)) return false;
  if (!alert.id || !alert.itemKey || !alert.message) return false;
  if (/סטטוס עודכן|טריילר|status updated|trailer/i.test(String(alert.message))) return false;
  return true;
}

// ראיות הפצה מחוץ ליפן מתוך watch/providers של TMDB.
function mainstreamProviderEvidence(providersResults) {
  const results = providersResults || {};
  let best = null;
  for (const region of TRACK_MAINSTREAM_REGIONS) {
    const block = results[region];
    if (!block) continue;
    const offers = [...(block.flatrate || []), ...(block.free || []), ...(block.ads || []), ...(block.rent || []), ...(block.buy || [])];
    if (!offers.length) continue;
    const names = offers.map(o => String(o.provider_name || "")).filter(Boolean);
    const simulcastName = names.find(n => TRACK_SIMULCAST_PROVIDERS.some(p => n.toLowerCase().includes(p)));
    const candidate = {
      hasProvider: true,
      region,
      providerName: simulcastName || names[0] || "",
      simulcast: Boolean(simulcastName),
      regions: TRACK_MAINSTREAM_REGIONS.filter(r => {
        const b = results[r];
        return b && [...(b.flatrate || []), ...(b.free || []), ...(b.ads || []), ...(b.rent || []), ...(b.buy || [])].length > 0;
      })
    };
    if (!best) best = candidate;
    if (region === "IL") { best = candidate; break; }
    if (candidate.simulcast && !best.simulcast) best = candidate;
  }
  return best || { hasProvider: false, region: "", providerName: "", simulcast: false, regions: [] };
}

function tvEvidenceDecision({ japanese, snapshot, meta, lastEpisode, today }) {
  const ageDays = trackDaysBetween(lastEpisode.airDate, today);
  const ext = snapshot.externalEvidence;
  if (ext?.level === "strong") return { ok: true, label: ext.label || "זמין לצפייה מחוץ ליפן" };
  if (!japanese) return { ok: true, label: "שודר וזמין לצפייה" };
  const prov = snapshot.providerEvidence || {};
  if (prov.simulcast && ["IL", "US", "GB"].includes(prov.region) && ageDays >= 1) {
    return { ok: true, label: `זמין מחוץ ליפן${prov.providerName ? ` (${prov.providerName})` : ""}` };
  }
  // ספק בינלאומי הופיע לראשונה מאז הבסיס = השקה מחוץ ליפן.
  if (prov.hasProvider && meta && meta.providerSeen === false && meta.baselineAt && ageDays >= 2) {
    return { ok: true, label: `הגיע להפצה מחוץ ליפן${prov.providerName ? ` (${prov.providerName})` : ""}` };
  }
  // עונה שהסתיימה + ספק בינלאומי + שבועיים מהפרק האחרון = שחרור עונה מלאה במיינסטרים.
  const seasonMeta = (snapshot.seasons || []).find(s => Number(s.season_number) === Number(lastEpisode.season));
  const seasonComplete = Boolean(seasonMeta && Number(seasonMeta.episode_count) > 0 &&
    Number(lastEpisode.episode) >= Number(seasonMeta.episode_count));
  if (prov.hasProvider && seasonComplete && ageDays >= 14) {
    return { ok: true, label: `העונה זמינה במלואה מחוץ ליפן${prov.providerName ? ` (${prov.providerName})` : ""}` };
  }
  return { ok: false, label: "" };
}

function evaluateTvTracking({ item, meta, snapshot, today, watchedEpisodes = {} }) {
  const japanese = isJapaneseTitle(snapshot) || isJapaneseTitle(item);
  const last = snapshot.lastEpisode && trackDateOnly(snapshot.lastEpisode.airDate)
    ? { season: Number(snapshot.lastEpisode.season || 0), episode: Number(snapshot.lastEpisode.episode || 0), airDate: trackDateOnly(snapshot.lastEpisode.airDate), name: snapshot.lastEpisode.name || "" }
    : null;
  const lastOrdinal = last ? episodeOrdinal(last.season, last.episode) : 0;
  const prov = snapshot.providerEvidence || { hasProvider: false };

  const baseMeta = (overrides = {}) => ({
    v: TRACK_META_VERSION,
    baselinePending: false,
    createdAt: meta?.createdAt || "",
    baselineAt: meta?.baselineAt || today,
    lastAlertedOrdinal: Number(meta?.lastAlertedOrdinal || 0),
    lastAlerted: meta?.lastAlerted || null,
    lastSeenOrdinal: Math.max(Number(meta?.lastSeenOrdinal || 0), lastOrdinal),
    pendingEpisode: meta?.pendingEpisode || null,
    providerSeen: Boolean(meta?.providerSeen || prov.hasProvider),
    status: snapshot.status || item?.status || "",
    seasons: Number(snapshot.seasonsCount ?? item?.number_of_seasons ?? 0),
    episodes: Number(snapshot.episodesCount ?? item?.number_of_episodes ?? 0),
    collectionId: meta?.collectionId ?? item?.collection_id ?? null,
    collectionCount: Number(meta?.collectionCount ?? item?.collection_count ?? 1),
    collectionParts: meta?.collectionParts || {},
    nextAirDate: trackDateOnly(snapshot.nextEpisode?.airDate) || "",
    lastCheckedAt: today,
    ...overrides
  });

  const isBaseline = !meta || meta.v !== TRACK_META_VERSION || meta.baselinePending;
  if (isBaseline) {
    const createdDate = trackDateOnly(meta?.createdAt);
    // פרק ששודר אחרי שהמעקב הופעל, עוד לפני הבדיקה הראשונה — זה פרק חדש אמיתי.
    const airedAfterTrackingStarted = Boolean(meta?.baselinePending && createdDate && last && last.airDate > createdDate && last.airDate <= today);
    if (!airedAfterTrackingStarted) {
      // נקודת בסיס שקטה: שום דבר קיים לא מתריע. פרק יפני טרי בלי ראיות מיינסטרים
      // נשמר כממתין, כדי להתריע בדיוק כשהוא יגיע מחוץ ליפן.
      let pendingEpisode = null;
      let lastAlertedOrdinal = lastOrdinal;
      if (last && japanese && last.airDate <= today && trackDaysBetween(last.airDate, today) <= 45) {
        const decision = tvEvidenceDecision({ japanese, snapshot, meta: { providerSeen: prov.hasProvider, baselineAt: today }, lastEpisode: last, today });
        if (!decision.ok) {
          pendingEpisode = { ...last, firstPendingAt: today };
          lastAlertedOrdinal = Math.max(0, lastOrdinal - 1);
        }
      }
      return {
        alerts: [],
        pending: Boolean(pendingEpisode),
        baseline: true,
        nextMeta: baseMeta({ baselineAt: today, lastAlertedOrdinal, lastAlerted: last, pendingEpisode })
      };
    }
    // ממשיך להערכה רגילה עם בסיס וירטואלי מרגע הפעלת המעקב.
    meta = {
      v: TRACK_META_VERSION,
      baselineAt: createdDate,
      createdAt: meta.createdAt,
      lastAlertedOrdinal: Math.max(0, lastOrdinal - 1),
      lastAlerted: null,
      lastSeenOrdinal: 0,
      pendingEpisode: null,
      providerSeen: prov.hasProvider,
      collectionParts: {}
    };
  }

  const nextMeta = baseMeta();
  if (!last || lastOrdinal <= Number(meta.lastAlertedOrdinal || 0)) {
    if (nextMeta.pendingEpisode && episodeOrdinal(nextMeta.pendingEpisode.season, nextMeta.pendingEpisode.episode) <= Number(meta.lastAlertedOrdinal || 0)) {
      nextMeta.pendingEpisode = null;
    }
    return { alerts: [], pending: Boolean(nextMeta.pendingEpisode), baseline: false, nextMeta };
  }
  if (last.airDate > today) {
    // פרק עתידי — לא יצא, לא מתריעים, לא מקדמים בסיס.
    return { alerts: [], pending: Boolean(nextMeta.pendingEpisode), baseline: false, nextMeta };
  }
  // תיקון נתונים של פרק ישן מלפני הבסיס — מתקדמים בשקט, לא מתריעים על העבר.
  if (meta.baselineAt && trackDaysBetween(last.airDate, meta.baselineAt) > 3 && !meta.pendingEpisode) {
    nextMeta.lastAlertedOrdinal = lastOrdinal;
    nextMeta.lastAlerted = last;
    nextMeta.pendingEpisode = null;
    return { alerts: [], pending: false, baseline: false, nextMeta };
  }
  // המשתמש כבר סימן את הפרק כנצפה — אין טעם להתריע.
  if (watchedEpisodes[`S${last.season}E${last.episode}`]) {
    nextMeta.lastAlertedOrdinal = lastOrdinal;
    nextMeta.lastAlerted = last;
    nextMeta.pendingEpisode = null;
    return { alerts: [], pending: false, baseline: false, nextMeta };
  }

  const decision = tvEvidenceDecision({ japanese, snapshot, meta, lastEpisode: last, today });
  if (!decision.ok) {
    const prevPending = meta.pendingEpisode;
    nextMeta.pendingEpisode = {
      ...last,
      firstPendingAt: prevPending && episodeOrdinal(prevPending.season, prevPending.episode) === lastOrdinal
        ? (prevPending.firstPendingAt || today)
        : today
    };
    return { alerts: [], pending: true, baseline: false, nextMeta };
  }

  const prev = meta.lastAlerted;
  let extra = "";
  if (prev && Number(prev.season) === last.season && last.episode - Number(prev.episode) > 1) {
    extra = ` (+${last.episode - Number(prev.episode) - 1} פרקים נוספים)`;
  } else if (prev && Number(prev.season) < last.season) {
    extra = " (כולל פרקים נוספים מהעונה החדשה)";
  }
  nextMeta.lastAlertedOrdinal = lastOrdinal;
  nextMeta.lastAlerted = last;
  nextMeta.pendingEpisode = null;
  return {
    alerts: [{
      kind: "episode",
      season: last.season,
      episode: last.episode,
      airDate: last.airDate,
      message: `עונה ${last.season} פרק ${last.episode} זמין עכשיו לצפייה${extra} • ${decision.label} • ${last.airDate}`
    }],
    pending: false,
    baseline: false,
    nextMeta
  };
}

// מצב סרט בודד: mainstream / released (יצא אבל בלי ראיות מחוץ ליפן) / unreleased.
function moviePartState(detail, today) {
  const releaseDate = trackDateOnly(detail?.release_date || detail?.releaseDate);
  const japanese = isJapaneseTitle(detail);
  const prov = mainstreamProviderEvidence(detail?.["watch/providers"]?.results || detail?.providersResults);
  let evidenceLabel = "";
  if (prov.hasProvider) {
    evidenceLabel = `זמין לצפייה${prov.region === "IL" ? " בישראל" : " מחוץ ליפן"}${prov.providerName ? ` (${prov.providerName})` : ""}`;
  }
  if (!evidenceLabel) {
    const releaseResults = detail?.release_dates?.results || detail?.releaseDatesResults || [];
    outer: for (const entry of releaseResults) {
      const region = String(entry.iso_3166_1 || "").toUpperCase();
      if (region === "JP") continue;
      if (!TRACK_MAINSTREAM_REGIONS.includes(region) && japanese) continue;
      for (const rel of entry.release_dates || []) {
        const relDate = trackDateOnly(rel.release_date);
        if (!relDate || relDate > today) continue;
        // 3=קולנוע, 4=דיגיטלי, 5=פיזי, 6=טלוויזיה. 2=הקרנה מוגבלת רק ב-IL/US/GB.
        if ([3, 4, 5, 6].includes(Number(rel.type)) || (Number(rel.type) === 2 && ["IL", "US", "GB"].includes(region))) {
          evidenceLabel = region === "IL" ? "יצא בישראל" : "יצא מחוץ ליפן";
          break outer;
        }
      }
    }
  }
  const released = Boolean(releaseDate && releaseDate <= today && detail?.status !== "Planned" && detail?.status !== "In Production" && detail?.status !== "Post Production");
  if (!released) return { state: "unreleased", releaseDate, evidenceLabel: "" };
  if (evidenceLabel) return { state: "mainstream", releaseDate, evidenceLabel };
  // גיבוי לסרט לא-יפני ותיק עם קהל רחב: הפצה רחבה מזמן.
  if (!japanese && trackDaysBetween(releaseDate, today) >= 30 && Number(detail?.vote_count || 0) >= 100) {
    return { state: "mainstream", releaseDate, evidenceLabel: "זמין בהפצה רחבה" };
  }
  return { state: "released", releaseDate, evidenceLabel: "" };
}

function evaluateMovieTracking({ item, meta, snapshot, today }) {
  const parts = Array.isArray(snapshot.parts) ? snapshot.parts : [];
  const isBaseline = !meta || meta.v !== TRACK_META_VERSION || meta.baselinePending;
  const createdDate = trackDateOnly(meta?.createdAt);
  const nextParts = { ...(meta?.collectionParts || {}) };
  const alerts = [];
  let pendingMainstream = 0;
  let futureCount = 0;

  for (const part of parts) {
    const partId = String(part.id);
    const prev = nextParts[partId];
    const isSelf = String(item?.id) === partId;
    if (part.state === "released") pendingMainstream++;
    if (part.state === "unreleased") futureCount++;

    if (isBaseline) {
      const releasedAfterTrackingStarted = Boolean(meta?.baselinePending && createdDate && part.state === "mainstream" &&
        part.releaseDate && part.releaseDate > createdDate && !isSelf);
      nextParts[partId] = {
        state: part.state,
        releaseDate: part.releaseDate || "",
        title: part.title || "",
        firstSeenAt: prev?.firstSeenAt || today,
        alerted: true,
        everMainstream: part.state === "mainstream"
      };
      if (releasedAfterTrackingStarted) {
        alerts.push({
          kind: "sequel",
          partId,
          airDate: part.releaseDate,
          message: `סרט ההמשך "${part.title}" זמין עכשיו לצפייה • ${part.evidenceLabel || "יצא מחוץ ליפן"} • ${part.releaseDate}`
        });
      }
      continue;
    }

    if (!prev) {
      // סרט חדש בעולם התוכן: מתריעים רק אם הוא באמת חדש וזמין. סרט ישן שנוסף
      // רטרואקטיבית לקטלוג נכנס לבסיס בשקט.
      const baselineAt = meta.baselineAt || today;
      const isRecent = part.releaseDate && trackDaysBetween(baselineAt, part.releaseDate) >= -60;
      nextParts[partId] = {
        state: part.state,
        releaseDate: part.releaseDate || "",
        title: part.title || "",
        firstSeenAt: today,
        alerted: true,
        everMainstream: part.state === "mainstream"
      };
      if (!isSelf && part.state === "mainstream" && isRecent) {
        alerts.push({
          kind: "sequel",
          partId,
          airDate: part.releaseDate,
          message: `סרט ההמשך "${part.title}" זמין עכשיו לצפייה • ${part.evidenceLabel || "יצא מחוץ ליפן"} • ${part.releaseDate}`
        });
      }
      continue;
    }

    const wasMainstream = prev.state === "mainstream" || Boolean(prev.everMainstream);
    nextParts[partId] = {
      ...prev,
      everMainstream: wasMainstream || part.state === "mainstream",
      state: part.state,
      releaseDate: part.releaseDate || prev.releaseDate || "",
      title: part.title || prev.title || ""
    };
    // מעבר נצפה ממצב "טרם יצא/יצא רק ביפן" ל"זמין מחוץ ליפן" — בדיוק הרגע להתריע.
    if (!isSelf && part.state === "mainstream" && prev.state !== "mainstream" && !wasMainstream) {
      nextParts[partId].alerted = true;
      alerts.push({
        kind: "sequel",
        partId,
        airDate: part.releaseDate || today,
        message: `סרט ההמשך "${part.title}" זמין עכשיו לצפייה • ${part.evidenceLabel || "יצא מחוץ ליפן"} • ${part.releaseDate || today}`
      });
    }
  }

  return {
    alerts,
    pending: pendingMainstream > 0,
    pendingMainstream,
    futureCount,
    baseline: isBaseline,
    nextMeta: {
      v: TRACK_META_VERSION,
      baselinePending: false,
      createdAt: meta?.createdAt || "",
      baselineAt: isBaseline ? today : (meta.baselineAt || today),
      lastAlertedOrdinal: Number(meta?.lastAlertedOrdinal || 0),
      lastAlerted: meta?.lastAlerted || null,
      lastSeenOrdinal: Number(meta?.lastSeenOrdinal || 0),
      pendingEpisode: meta?.pendingEpisode || null,
      providerSeen: Boolean(meta?.providerSeen),
      status: snapshot.status || item?.status || "",
      seasons: Number(meta?.seasons ?? item?.number_of_seasons ?? 0),
      episodes: Number(meta?.episodes ?? item?.number_of_episodes ?? 0),
      collectionId: snapshot.collectionId ?? meta?.collectionId ?? item?.collection_id ?? null,
      collectionCount: parts.length || Number(meta?.collectionCount ?? item?.collection_count ?? 1),
      collectionParts: nextParts,
      nextAirDate: meta?.nextAirDate || "",
      lastCheckedAt: today
    }
  };
}
// === TRACK ENGINE PURE END ===

// --- שליפת נתוני מעקב חיים (קלילה: בלי העשרת דירוגים/תרגומים/שחקנים) ---
async function fetchAniListStreamingEvidence(item, snapshot) {
  const malId = Number(item?.ratings?.malId || 0);
  if (!malId || !snapshot.lastEpisode) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        query: "query($idMal:Int){Media(idMal:$idMal,type:ANIME){seasonYear startDate{year} streamingEpisodes{title site}}}",
        variables: { idMal: malId }
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const media = data?.data?.Media;
    const eps = media?.streamingEpisodes || [];
    if (!eps.length) return null;
    const seasonMeta = (snapshot.seasons || []).find(s => Number(s.season_number) === Number(snapshot.lastEpisode.season));
    const seasonYear = Number(String(seasonMeta?.air_date || snapshot.lastEpisode.airDate || "").slice(0, 4));
    const mediaYear = Number(media.seasonYear || media.startDate?.year || 0);
    if (seasonYear && mediaYear && Math.abs(seasonYear - mediaYear) > 1) return null;
    let maxEp = 0;
    let site = "";
    eps.forEach(ep => {
      const m = String(ep.title || "").match(/episode\s*(\d+)/i);
      if (m && Number(m[1]) > maxEp) { maxEp = Number(m[1]); site = ep.site || site; }
    });
    const epCount = Number(seasonMeta?.episode_count || 0);
    if (maxEp >= Number(snapshot.lastEpisode.episode) && (!epCount || maxEp <= epCount + 2)) {
      return { level: "strong", label: `זמין בסטרימינג בינלאומי${site ? ` (${site})` : ""}` };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTvMazeShow(item) {
  let show = null;
  if (item.imdb_id) show = await fetchJsonWithTimeout(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(item.imdb_id)}`, {}, 3500);
  if (!show) {
    const title = item.en_title || item.original_title || item.title;
    if (title) show = await fetchJsonWithTimeout(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}`, {}, 3500);
  }
  return show;
}

async function fetchTvMazeTrackingEvidence(item, snapshot) {
  if (!snapshot.lastEpisode) return null;
  const show = await fetchTvMazeShow(item);
  if (!show) return null;
  const channel = show.webChannel || show.network || null;
  const country = String(channel?.country?.code || "").toUpperCase();
  if (!country || country === "JP") return null;
  const prevHref = show._links?.previousepisode?.href;
  if (!prevHref) return null;
  const ep = await fetchJsonWithTimeout(prevHref.replace(/^http:\/\//i, "https://"), {}, 3500);
  if (!ep) return null;
  const epOrdinal = episodeOrdinal(ep.season || 0, ep.number || 0);
  const lastOrdinal = episodeOrdinal(snapshot.lastEpisode.season, snapshot.lastEpisode.episode);
  if (epOrdinal >= lastOrdinal) {
    return { level: "strong", label: `זמין מחוץ ליפן${channel?.name ? ` (${channel.name})` : ""}` };
  }
  return null;
}

async function fetchTvTrackingSnapshot(item, meta, today) {
  const detail = await tmdbFetch(`/tv/${item.id}`, {
    append_to_response: "watch/providers,external_ids"
  }, 0, { fresh: true });
  if (!detail) return null;
  const snapshot = {
    status: detail.status || "",
    original_language: detail.original_language || "",
    origin_country: detail.origin_country || [],
    genres: detail.genres || [],
    seasonsCount: Number(detail.number_of_seasons || 0),
    episodesCount: Number(detail.number_of_episodes || 0),
    seasons: (detail.seasons || []).filter(s => Number(s.season_number) > 0).map(s => ({
      season_number: Number(s.season_number),
      episode_count: Number(s.episode_count || 0),
      air_date: trackDateOnly(s.air_date)
    })),
    lastEpisode: detail.last_episode_to_air ? {
      season: Number(detail.last_episode_to_air.season_number || 0),
      episode: Number(detail.last_episode_to_air.episode_number || 0),
      airDate: trackDateOnly(detail.last_episode_to_air.air_date),
      name: detail.last_episode_to_air.name || ""
    } : null,
    nextEpisode: detail.next_episode_to_air ? {
      season: Number(detail.next_episode_to_air.season_number || 0),
      episode: Number(detail.next_episode_to_air.episode_number || 0),
      airDate: trackDateOnly(detail.next_episode_to_air.air_date),
      name: detail.next_episode_to_air.name || ""
    } : null,
    providerEvidence: mainstreamProviderEvidence(detail["watch/providers"]?.results),
    externalEvidence: null,
    poster_path: detail.poster_path ? posterUrl(detail.poster_path, "w500") : item.poster_path
  };
  // ראיות חיצוניות ברמת הפרק רק כשבאמת צריך: כותר יפני עם פרק חדש מהבסיס.
  const japanese = isJapaneseTitle(snapshot) || isJapaneseTitle(item);
  const lastOrdinal = snapshot.lastEpisode ? episodeOrdinal(snapshot.lastEpisode.season, snapshot.lastEpisode.episode) : 0;
  const needsEvidence = japanese && snapshot.lastEpisode && snapshot.lastEpisode.airDate <= today &&
    lastOrdinal > Number(meta?.lastAlertedOrdinal || 0);
  if (needsEvidence) {
    snapshot.externalEvidence =
      await fetchAniListStreamingEvidence(item, snapshot).catch(() => null) ||
      await fetchTvMazeTrackingEvidence(item, snapshot).catch(() => null);
  }
  return snapshot;
}

async function fetchMovieTrackingSnapshot(item, meta, today) {
  const detail = await tmdbFetch(`/movie/${item.id}`, {
    append_to_response: "watch/providers,release_dates,external_ids"
  }, 0, { fresh: true });
  if (!detail) return null;
  const collectionId = detail.belongs_to_collection?.id || item.collection_id || null;
  const snapshot = {
    status: detail.status || "",
    original_language: detail.original_language || "",
    origin_country: (detail.production_countries || []).map(c => c.iso_3166_1).filter(Boolean),
    genres: detail.genres || [],
    collectionId,
    collectionName: detail.belongs_to_collection?.name || item.collection_name || "",
    parts: [],
    poster_path: detail.poster_path ? posterUrl(detail.poster_path, "w500") : item.poster_path
  };
  const selfPart = () => {
    const st = moviePartState(detail, today);
    return { id: detail.id, title: detail.title || item.title, poster_path: snapshot.poster_path, ...st };
  };
  if (!collectionId) {
    snapshot.parts = [selfPart()];
    return snapshot;
  }
  const col = await tmdbFetch(`/collection/${collectionId}`, {}, 0, { fresh: true }).catch(() => null);
  const colParts = Array.isArray(col?.parts) ? col.parts : [];
  if (!colParts.length) {
    snapshot.parts = [selfPart()];
    return snapshot;
  }
  snapshot.collectionName = col.name || snapshot.collectionName;
  const knownParts = meta?.collectionParts || {};
  const isBaseline = !meta || meta.v !== TRACK_META_VERSION || meta.baselinePending;
  // פרטי סרט נשלפים רק כשצריך: סרט חדש בעולם, סרט ממתין, או סרט עדכני בבסיס.
  const candidates = colParts.filter(part => {
    if (String(part.id) === String(item.id)) return false;
    const prev = knownParts[String(part.id)];
    if (prev && prev.state === "mainstream") return false;
    if (isBaseline) {
      const rel = trackDateOnly(part.release_date);
      return !rel || trackDaysBetween(rel, today) <= 730;
    }
    return true;
  }).sort((a, b) => String(b.release_date || "").localeCompare(String(a.release_date || ""))).slice(0, 6);
  const candidateIds = new Set(candidates.map(c => String(c.id)));

  const detailed = new Map();
  for (const part of candidates) {
    const partDetail = await tmdbFetch(`/movie/${part.id}`, {
      append_to_response: "watch/providers,release_dates"
    }, 0, { fresh: true }).catch(() => null);
    if (partDetail) {
      const st = moviePartState(partDetail, today);
      detailed.set(String(part.id), {
        id: part.id,
        title: partDetail.title || part.title || "",
        poster_path: partDetail.poster_path ? posterUrl(partDetail.poster_path, "w500") : posterUrl(part.poster_path),
        ...st
      });
    }
  }

  snapshot.parts = colParts.map(part => {
    const pid = String(part.id);
    if (pid === String(item.id)) return selfPart();
    if (detailed.has(pid)) return detailed.get(pid);
    const prev = knownParts[pid];
    if (prev && prev.state === "mainstream") {
      return { id: part.id, title: part.title || prev.title || "", state: "mainstream", releaseDate: trackDateOnly(part.release_date) || prev.releaseDate || "", evidenceLabel: "", poster_path: posterUrl(part.poster_path) };
    }
    if (candidateIds.has(pid)) return null; // שליפה נכשלה — לא מנחשים, ייבדק שוב
    if (!isBaseline) return null; // מעבר למכסת הבדיקה — נדחה לבדיקה הבאה, לא נרשם בשקט
    // סרט ישן בבסיס שלא נשלף: נרשם בשקט כזמין, בלי התראה על העבר.
    return { id: part.id, title: part.title || "", state: "mainstream", releaseDate: trackDateOnly(part.release_date), evidenceLabel: "", poster_path: posterUrl(part.poster_path) };
  }).filter(Boolean);
  return snapshot;
}

async function fetchKeylessTvTrackingSnapshot(item, today) {
  const show = await fetchTvMazeShow(item);
  if (!show) return null;
  const channel = show.webChannel || show.network || null;
  const country = String(channel?.country?.code || "").toUpperCase();
  const prevHref = show._links?.previousepisode?.href;
  const nextHref = show._links?.nextepisode?.href;
  const [prevEp, nextEp] = await Promise.all([
    prevHref ? fetchJsonWithTimeout(prevHref.replace(/^http:\/\//i, "https://"), {}, 3500) : Promise.resolve(null),
    nextHref ? fetchJsonWithTimeout(nextHref.replace(/^http:\/\//i, "https://"), {}, 3500) : Promise.resolve(null)
  ]);
  const japanese = country === "JP" || String(show.language || "").toLowerCase() === "japanese";
  return {
    status: show.status || "",
    original_language: japanese ? "ja" : "",
    origin_country: country ? [country] : [],
    genres: japanese ? [{ id: 16 }] : [],
    seasonsCount: Number(item.number_of_seasons || 0),
    episodesCount: Number(item.number_of_episodes || 0),
    seasons: [],
    lastEpisode: prevEp?.airdate ? {
      season: Number(prevEp.season || 0),
      episode: Number(prevEp.number || 0),
      airDate: trackDateOnly(prevEp.airdate),
      name: prevEp.name || ""
    } : null,
    nextEpisode: nextEp?.airdate ? {
      season: Number(nextEp.season || 0),
      episode: Number(nextEp.number || 0),
      airDate: trackDateOnly(nextEp.airdate),
      name: nextEp.name || ""
    } : null,
    providerEvidence: { hasProvider: false, region: "", providerName: "", simulcast: false, regions: [] },
    externalEvidence: !japanese && country && prevEp
      ? { level: "strong", label: `זמין מחוץ ליפן${channel?.name ? ` (${channel.name})` : ""}` }
      : null,
    poster_path: item.poster_path
  };
}

let trackCheckRunning = false;
async function checkNewEpisodeNotifications(isManualTest = false) {
  if (trackCheckRunning) {
    if (isManualTest) showToast("🔔 בדיקת המעקב כבר רצה — רגע אחד", "info");
    return;
  }
  purgeLegacyTrackAlerts();
  ensureWatchedTrackingMigration();
  const trackedItems = Object.values(state.library).filter(i => i.tracked || isAutoTrackedByWatched(i));
  const today = trackTodayIL();
  const hasTmdbKey = Boolean(state.settings.tmdbKey.trim());

  if (!trackedItems.length) {
    if (isManualTest) showToast("🔔 אין כרגע תכנים במעקב. סמן 🔔 על סרט/סדרה או סמן כ״נצפה״.", "info");
    return;
  }
  if (!navigator.onLine) {
    if (isManualTest) showToast("🔔 אין חיבור לאינטרנט — בדיקת המעקב תרוץ כשהחיבור יחזור.", "error");
    return;
  }

  const lastCheckTs = Number(localStorage.getItem(STORAGE_KEYS.LAST_TRACK_CHECK) || 0);
  const hasBaselinePending = trackedItems.some(i => i.trackMeta?.baselinePending || i.trackMeta?.v !== TRACK_META_VERSION);
  const hasPendingMainstream = trackedItems.some(i => i.trackMeta?.pendingEpisode ||
    Object.values(i.trackMeta?.collectionParts || {}).some(p => p.state === "released"));
  const minIntervalMs = hasPendingMainstream ? 3 * 60 * 60 * 1000 : 6 * 60 * 60 * 1000;
  if (!isManualTest && Date.now() - lastCheckTs < (hasBaselinePending ? 10 * 60 * 1000 : minIntervalMs)) return;
  if (!isManualTest && isCardBeingDragged()) {
    setTimeout(() => checkNewEpisodeNotifications(false), 4000);
    return;
  }

  trackCheckRunning = true;
  if (isManualTest) setGlobalBusy(true);
  const collectedAlerts = [];
  let checked = 0;
  let baselineCount = 0;
  let pendingCount = 0;
  let failedCount = 0;

  try {
    localStorage.setItem(STORAGE_KEYS.LAST_TRACK_CHECK, String(Date.now()));
    if (isManualTest) showToast(`🔔 בודק ${trackedItems.length} תכנים במעקב — רק פרקים/המשכים שזמינים לצפייה מחוץ ליפן או במיינסטרים...`, "info");

    const notified = (() => {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFIED_EPS) || "{}"); } catch { return {}; }
    })();
    const dismissed = getDismissedNotifs();
    let notifiedChanged = false;

    const processItem = async (item) => {
      const meta = item.trackMeta?.v === TRACK_META_VERSION ? item.trackMeta : buildTrackMeta(item);
      let snapshot = null;
      let result = null;
      if (hasTmdbKey && /^\d+$/.test(String(item.id))) {
        if (item.media_type === "tv") {
          snapshot = await fetchTvTrackingSnapshot(item, meta, today);
          if (snapshot) result = evaluateTvTracking({ item, meta, snapshot, today, watchedEpisodes: item.watchedEpisodes || {} });
        } else {
          snapshot = await fetchMovieTrackingSnapshot(item, meta, today);
          if (snapshot) result = evaluateMovieTracking({ item, meta, snapshot, today });
        }
      } else if (item.media_type === "tv") {
        snapshot = await fetchKeylessTvTrackingSnapshot(item, today);
        if (snapshot) result = evaluateTvTracking({ item, meta, snapshot, today, watchedEpisodes: item.watchedEpisodes || {} });
      }
      if (!snapshot || !result) { failedCount++; return; }
      checked++;
      if (result.baseline) baselineCount++;
      if (result.pending) pendingCount++;

      for (const alert of result.alerts) {
        const alertId = alert.kind === "episode"
          ? `${item.key}_v2_ep_S${alert.season}E${alert.episode}`
          : `${item.key}_v2_seq_${alert.partId}`;
        if (notified[alertId] || dismissed[alertId]) continue;
        notified[alertId] = true;
        notifiedChanged = true;
        const stored = {
          v: TRACK_META_VERSION,
          id: alertId,
          itemKey: item.key,
          title: item.title,
          poster_path: snapshot.poster_path || item.poster_path || "",
          media_type: item.media_type,
          kind: alert.kind,
          message: alert.message,
          airDate: alert.airDate || today,
          createdAt: new Date().toISOString()
        };
        if (addTrackAlert(stored)) collectedAlerts.push(stored);
      }

      // שומרים רק כשמשהו מהותי השתנה — לא כותבים לענן בכל בדיקה.
      const stripVolatile = (m) => {
        if (!m) return "";
        const { lastCheckedAt, ...rest } = m;
        return JSON.stringify(rest);
      };
      const updatedEntry = {
        ...item,
        status: snapshot.status || item.status,
        number_of_seasons: snapshot.seasonsCount ?? item.number_of_seasons,
        number_of_episodes: snapshot.episodesCount ?? item.number_of_episodes,
        next_episode_to_air: snapshot.nextEpisode
          ? { air_date: snapshot.nextEpisode.airDate, season_number: snapshot.nextEpisode.season, episode_number: snapshot.nextEpisode.episode, name: snapshot.nextEpisode.name || "" }
          : (item.media_type === "tv" ? null : item.next_episode_to_air),
        collection_id: snapshot.collectionId ?? item.collection_id ?? null,
        collection_name: snapshot.collectionName || item.collection_name || "",
        collection_count: result.nextMeta.collectionCount ?? item.collection_count ?? 1,
        tracked: true,
        trackMeta: result.nextMeta
      };
      const materialChange =
        stripVolatile(item.trackMeta) !== stripVolatile(result.nextMeta) ||
        updatedEntry.status !== item.status ||
        updatedEntry.number_of_seasons !== item.number_of_seasons ||
        updatedEntry.number_of_episodes !== item.number_of_episodes ||
        JSON.stringify(updatedEntry.next_episode_to_air || null) !== JSON.stringify(item.next_episode_to_air || null) ||
        updatedEntry.collection_count !== item.collection_count ||
        !item.tracked;
      if (materialChange && result.alerts.length > 0) {
        await saveItemToCloud(updatedEntry);
      } else {
        // נקודת בסיס/מצב ממתין/מטא-מעקב הם הנהלת חשבונות מקומית בלבד — לא כותבים
        // כל תוכן במעקב לענן ולא מקפיצים את תג הסנכרון. מכשיר אחר יקבע בסיס שקט
        // משלו, והתראות כפולות נמנעות דרך חותמות ההתראות המסונכרנות בפרופיל.
        state.library[item.key] = updatedEntry;
        if (materialChange) saveLocalLibrary();
      }
    };

    const chunkSize = 3;
    for (let i = 0; i < trackedItems.length; i += chunkSize) {
      await Promise.all(trackedItems.slice(i, i + chunkSize).map(item =>
        processItem(item).catch(err => { failedCount++; console.warn("Track poll error:", item.key, err); })
      ));
    }

    if (notifiedChanged) {
      const keys = Object.keys(notified);
      if (keys.length > 600) keys.slice(0, keys.length - 500).forEach(k => delete notified[k]);
      safeStorageSet(STORAGE_KEYS.NOTIFIED_EPS, JSON.stringify(notified));
      scheduleUserProfileCloudSave();
    }

    if (collectedAlerts.length === 1) {
      const a = collectedAlerts[0];
      const title = a.kind === "sequel" ? `🎬 סרט המשך חדש זמין: ${a.title}` : `🔔 פרק חדש זמין: ${a.title}`;
      showToast(`${title} — ${a.message}`, "success");
      await sendLocalNotification(title, a.message);
    } else if (collectedAlerts.length > 1) {
      const body = collectedAlerts.slice(0, 4).map(a => `${a.title}: ${a.message}`).join("\n");
      showToast(`🔔 ${collectedAlerts.length} עדכונים חדשים שזמינים לצפייה מחכים בפעמון`, "success");
      await sendLocalNotification(`🔔 ${collectedAlerts.length} עדכונים חדשים זמינים לצפייה`, body);
    }

    updateNotifBellBadge();
    if (!document.getElementById("notifModalOverlay")?.classList.contains("hidden")) renderNotifCenter();

    if (isManualTest && collectedAlerts.length === 0) {
      const parts = [`✅ נבדקו ${checked} תכנים במעקב — אין פרק/המשך חדש שזמין לצפייה כרגע.`];
      if (pendingCount > 0) parts.push(`${pendingCount} ממתינים להגעה מחוץ ליפן/למיינסטרים — תישלח התראה רק כשיהיו זמינים באמת.`);
      if (baselineCount > 0) parts.push(`נקבעה נקודת בסיס שקטה ל-${baselineCount} תכנים (בלי התראות על העבר).`);
      if (failedCount > 0) parts.push(`${failedCount} לא נבדקו כרגע (חיבור/מקור נתונים) וייבדקו שוב.`);
      if (!hasTmdbKey) parts.push("בלי מפתח TMDB נבדקות סדרות בלבד דרך TVMaze; סרטי המשך דורשים מפתח TMDB.");
      showToast(parts.join(" "), "info");
    }
  } finally {
    trackCheckRunning = false;
    if (isManualTest) setGlobalBusy(false);
  }
}

// =========================================================================
// 🔔 מרכז התראות ועדכונים (נפתח מהפעמון העליון: פרקים חדשים + התקנת אפליקציה)
// =========================================================================
function getDismissedNotifs() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.DISMISSED_NOTIFS) || "{}"); }
  catch { return {}; }
}

function dismissNotificationIds(ids = []) {
  if (!ids.length) return;
  const map = getDismissedNotifs();
  const now = new Date().toISOString();
  ids.forEach(id => { if (id) map[id] = now; });
  // שומר עד 400 התראות מחוקות אחרונות
  const keys = Object.keys(map);
  if (keys.length > 400) {
    keys.slice(0, keys.length - 400).forEach(k => delete map[k]);
  }
  safeStorageSet(STORAGE_KEYS.DISMISSED_NOTIFS, JSON.stringify(map));
  scheduleUserProfileCloudSave();
  renderNotifCenter();
}

function collectNotificationCenterItems() {
  // רק התראות v2 מאומתות: פרק חדש שזמין לצפייה או סרט המשך חדש שזמין לצפייה.
  // אין יותר התראות סטטוס/טריילר/עונה שהוכרזה, ואין פרקים עתידיים או יפניים בלבד.
  const today = trackTodayIL();
  const dismissed = getDismissedNotifs();
  const seenIds = new Set();
  const items = [];
  getTrackAlerts().forEach(alert => {
    if (dismissed[alert.id] || seenIds.has(alert.id)) return;
    const airDate = trackDateOnly(alert.airDate) || trackDateOnly(alert.createdAt) || today;
    if (airDate > today) return;
    const item = state.library[alert.itemKey];
    if (!item) return;
    seenIds.add(alert.id);
    items.push({
      notifId: alert.id,
      item,
      airDate,
      airDisplay: airDate,
      createdAt: alert.createdAt || "",
      kind: alert.kind,
      customMessage: alert.message || "",
      isNew: true,
      isWatching: Boolean(getTvWatchingProgress(item))
    });
  });
  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || b.airDate.localeCompare(a.airDate));
  return items;
}

function updateNotifBellBadge() {
  const badge = document.getElementById("notifBellBadge");
  if (!badge) return;
  const items = collectNotificationCenterItems();
  const newCount = items.filter(x => x.isNew).length;
  const totalCount = newCount > 0 ? newCount : items.length;
  if (totalCount > 0) {
    badge.textContent = totalCount > 99 ? "99+" : String(totalCount);
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

function renderNotifCenter() {
  const installSlot = document.getElementById("notifInstallSlot");
  const listEl = document.getElementById("notifCenterList");
  if (!installSlot || !listEl) return;

  // הצגת כפתור התקנה בפעמון רק כשהתקנה ישירה של הדפדפן מוכנה (בלי חלונות הוראות)
  if (!isRunningAsInstalledPwa() && canTriggerNativePwaInstall()) {
    installSlot.innerHTML = `
      <div class="notif-install-card">
        <div>
          <strong data-v-fixed="notif-install-title">📲 התקן את Meir Director's Cut כאפליקציה</strong>
          <div class="notif-ep-sub">מסך מלא, גישה מהירה ממסך הבית, אופליין והתראות</div>
        </div>
        <button id="btnNotifInstallPwa" data-v-fixed="notif-install-button" type="button" class="btn btn-sm btn-accent">📲 התקן עכשיו</button>
      </div>
    `;
    document.getElementById("btnNotifInstallPwa")?.addEventListener("click", () => {
      closeNotifModal();
      triggerPwaInstall();
    });
  } else {
    installSlot.innerHTML = "";
  }

  const epItems = collectNotificationCenterItems();
  const trackedCount = Object.values(state.library).filter(i => i.tracked).length;

  if (epItems.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state" style="padding:26px 16px;">
        🔔 אין כרגע פרקים או סרטי המשך חדשים שזמינים לצפייה מחוץ ליפן או במיינסטרים.<br/>
        <span style="font-size:0.78rem;opacity:0.85;">(${shownValue('count',trackedCount,'',{slot:'notification-tracked'})} ${copyCaption('notifications-tracked-label','תכנים במעקב פעיל • לחץ „🔄 בדוק עכשיו” לבדיקה חיה')})</span>
      </div>
    `;
  } else {
    listEl.innerHTML = `
      <div class="notif-clear-row">
        <span class="muted-text">${shownValue('count',epItems.length,'',{slot:'notification-count'})} ${copyCaption('notifications-count-label','התראות פעילות (החלק הצידה או לחץ ✕ למחיקה)')}</span>
        <button id="btnClearAllNotifs" data-v-fixed="notif-clear-button" type="button" class="btn btn-sm btn-danger">🧹 מחק הכל</button>
      </div>
      ${epItems.map(x => `
        <div class="notif-ep-item" data-notif-open="${escapeHtml(x.item.key)}" data-notif-id="${escapeHtml(x.notifId)}">
          <img src="${posterUrl(x.item.poster_path, "w185")}" alt="${escapeHtml(x.item.title)}" loading="lazy" />
          <div class="notif-ep-body">
            <div class="notif-ep-title">${escapeHtml(x.item.title)}</div>
            <div class="notif-ep-sub">${x.customMessage ? escapeHtml(x.customMessage) : `${shownEpisode(x,{slot:'notification-episode'})}${x.epName ? ` — ${escapeHtml(x.epName)}` : ""}`}</div>
            <div class="badge-cluster" style="margin-top:2px;">
              ${x.kind === "sequel"
                ? `<span class="badge badge-sequel">🎬 סרט המשך זמין לצפייה!</span>`
                : `<span class="badge badge-ongoing">🆕 פרק חדש זמין לצפייה!</span>`}
              ${x.item.tracked ? `<span class="badge">🔔 במעקב</span>` : ""}
              ${x.isWatching ? `<span class="badge">▶️ בצפייה</span>` : ""}
            </div>
          </div>
          <button type="button" class="notif-del-btn" data-notif-del="${escapeHtml(x.notifId)}" title="מחק התראה" aria-label="מחק התראה">✕</button>
        </div>
      `).join("")}
    `;

    document.getElementById("btnClearAllNotifs")?.addEventListener("click", () => {
      dismissNotificationIds(epItems.map(x => x.notifId));
      showToast("🧹 כל ההתראות נמחקו", "info");
    });

    listEl.querySelectorAll("[data-notif-del]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        dismissNotificationIds([btn.getAttribute("data-notif-del")]);
        showToast("ההתראה נמחקה", "info");
      });
    });

    listEl.querySelectorAll(".notif-ep-item[data-notif-open]").forEach(row => {
      const nid = row.getAttribute("data-notif-id");
      attachSwipeToDismiss(row, () => {
        dismissNotificationIds([nid]);
      }, { threshold: 50, ignoreSelector: "button" });

      row.addEventListener("click", (e) => {
        if (e.target.closest("[data-notif-del]")) return;
        const it = state.library[row.getAttribute("data-notif-open")];
        if (it) {
          closeNotifModal();
          openDetailModal(it);
        }
      });
    });
  }
  updateNotifBellBadge();
}

function openNotifModal() {
  renderNotifCenter();
  const el = document.getElementById("notifModalOverlay");
  const wasHidden = el && el.classList.contains("hidden");
  el?.classList.remove("hidden");
  if (wasHidden) pushNavHistoryEntry("modal", "notif");
}

function closeNotifModal(opts = {}) {
  const el = document.getElementById("notifModalOverlay");
  const wasOpen = el && !el.classList.contains("hidden");
  el?.classList.add("hidden");
  if (wasOpen && !opts.fromBack && !opts.skipHistoryBack) popModalHistoryIfTop("notif");
}
// =========================================================================
// ⚙️ חשבון, הגדרות, בדיקת מפתחות וייצוא/ייבוא JSON
// =========================================================================
function updateHeaderAvatar() {
  const img = document.getElementById("headerAvatarImg");
  const fb = document.getElementById("headerAvatarFallback");
  if (state.user?.photoURL) {
    img.src = state.user.photoURL;
    img.classList.remove("hidden");
    fb.classList.add("hidden");
  } else {
    img.classList.add("hidden");
    fb.classList.remove("hidden");
  }
}

function renderAccountCard() {
  const card = document.getElementById("accountUserCard");
  const btnIn = document.getElementById("btnGoogleSignIn");
  const btnOut = document.getElementById("btnGoogleSignOut");
  const btnSync = document.getElementById("btnForceCloudSync");

  if (state.user) {
    card.innerHTML = `
      <img src="${escapeHtml(state.user.photoURL || "./icon.svg")}" alt="User" />
      <div>
        <strong>${escapeHtml(state.user.displayName || "משתמש Google")}</strong>
        <div class="muted-text">${escapeHtml(state.user.email || "")}</div>
        <div class="small-status">${state.isApproved ? "🟢 מחובר ומאושר לסנכרון ענן" : "🟡 ממתין לאישור מנהל ב-Firestore"}</div>
      </div>
    `;
    btnIn.classList.add("hidden");
    btnOut.classList.remove("hidden");
    btnSync.classList.toggle("hidden", !state.isApproved);
  } else {
    const hasCfg = Boolean(getActiveFirebaseConfig());
    card.innerHTML = `
      <div style="font-size:2rem;">👤</div>
      <div>
        <strong>מצב מקומי (Local Storage)</strong>
        <div class="muted-text">${hasCfg ? "התחבר עם Google כדי לסנכרן בין מכשירים בענן." : "בעל האתר עדיין לא הגדיר את שירות הסנכרון."}</div>
      </div>
    `;
    btnIn.classList.remove("hidden");
    btnOut.classList.add("hidden");
    btnSync.classList.add("hidden");
  }
}

function populateSettingsInputs() {
  document.getElementById("settingLang").value = state.settings.lang;
  document.getElementById("settingRegion").value = state.settings.region;
  document.getElementById("inputTmdbKey").value = state.settings.tmdbKey || "";
  document.getElementById("inputMdblistKey").value = state.settings.mdblistKey || "";
  document.getElementById("inputOmdbKey").value = state.settings.omdbKey || "";
  document.getElementById("inputGeminiKey").value = state.settings.geminiKey || "";
  updateAdShieldUI();
  updateNotifStatusUI();
}

async function testApiKeys() {
  const out = document.getElementById("apiTestOutput");
  setBtnBusy("btnTestApis", true, "בודק...");
  setGlobalBusy(true);
  out.innerHTML = renderInlineLoader("בודק את כל חיבורי ה-API במקביל...");

  const tmdb = document.getElementById("inputTmdbKey").value.trim();
  const mdb = document.getElementById("inputMdblistKey").value.trim();
  const omdb = document.getElementById("inputOmdbKey").value.trim();
  const gem = document.getElementById("inputGeminiKey").value.trim();

  try {
    const results = await Promise.all([
      tmdb
        ? fetchJsonWithTimeout(`https://api.themoviedb.org/3/configuration?api_key=${encodeURIComponent(tmdb)}`, {}, 3500)
            .then(r => r ? "✅ TMDB תקין" : "❌ TMDB שגוי")
        : Promise.resolve("⚪ TMDB לא הוזן"),
      mdb
        ? fetchJsonWithTimeout(`https://api.mdblist.com/tmdb/show/1396?apikey=${encodeURIComponent(mdb)}`, {}, 3500)
            .then(r => r || fetchJsonWithTimeout(`https://mdblist.com/api/?apikey=${encodeURIComponent(mdb)}&tm=1396&m=show`, {}, 3500))
            .then(r => r && Array.isArray(r.ratings) ? "✅ MDBList תקין (IMDb/RT/MC/LB/Trakt)" : "❌ MDBList שגוי")
        : Promise.resolve("⚪ MDBList אופציונלי"),
      omdb
        ? fetchJsonWithTimeout(`https://www.omdbapi.com/?i=tt0903747&apikey=${encodeURIComponent(omdb)}`, {}, 3500)
            .then(d => d?.Response === "True" ? "✅ OMDb תקין" : "❌ OMDb שגוי")
        : Promise.resolve(""),
      gem
        ? fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(gem)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: "OK" }] }] })
          }).then(res => res.ok ? "✅ Gemini AI תקין" : `❌ Gemini (${res.status})`).catch(() => "❌ Gemini שגיאת רשת")
        : Promise.resolve("⚪ Gemini אופציונלי")
    ]);
    out.textContent = results.filter(Boolean).join("  |  ");
  } finally {
    setBtnBusy("btnTestApis", false);
    setGlobalBusy(false);
  }
}

function exportJsonBackup() {
  const payload = {
    app: "Meir Director's Cut",
    schema: 3,
    exportedAt: new Date().toISOString(),
    settings: { ...state.settings, firebaseConfig:undefined },
    feedMemory: loadFeedMemory(),
    items: state.library
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `Meir_Directors_Cut_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  showToast("קובץ הגיבוי המלא הורד בהצלחה!", "success");
}

async function importJsonBackup(file) {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (parsed.settings) {
      state.settings = { ...state.settings, ...parsed.settings, firebaseConfig:state.settings.firebaseConfig, updatedAt: new Date().toISOString() };
      saveSettingsToLocal();
      populateSettingsInputs();
      applyLanguage();
    }
    if (parsed.feedMemory) {
      state.discoverPage = Math.max(state.discoverPage, Number(parsed.feedMemory.discoverPage) || 1);
      (parsed.feedMemory.seenKeys || []).forEach(k => state.seenKeys.add(k));
      (parsed.feedMemory.usedSeedKeys || []).forEach(k => state.usedSeedKeys.add(k));
      saveFeedMemoryToLocal();
    }
    const items = parsed.items || parsed;
    let count = 0;
    for (const [k, val] of Object.entries(items)) {
      if (val && val.id && val.media_type) {
        val.key = val.key || k;
        await saveItemToCloud(val);
        count++;
      }
    }
    await saveUserProfileToCloud(true);
    renderLibrary();
    renderStats();
    showToast(`יובאו ${count} פריטים וההגדרות סונכרנו לענן!`, "success");
  } catch {
    showToast("קובץ JSON אינו תקין", "error");
  }
}

async function fetchPublicEntriesForKeys(keys) {
  const map = {};
  if (!state.user || !state.isApproved || !state.db || !keys.length) return map;
  const chunkSize = 8;
  for (let i = 0; i < keys.length; i += chunkSize) {
    await Promise.all(keys.slice(i, i + chunkSize).map(async (k) => {
      try {
        const snap = await getDocs(collection(state.db, "publicMedia", k, "items"));
        if (!snap.empty) {
          map[k] = snap.docs
            .map(d => d.data())
            .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
        }
      } catch {}
    }));
  }
  return map;
}

async function exportTxtBackup() {
  setBtnBusy("btnExportTxt", true, "מייצא TXT...");
  setGlobalBusy(true);
  try {
    const items = Object.values(state.library);
    const publicMap = await fetchPublicEntriesForKeys(items.map(i => i.key));
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);

    const catOrder = [
      { key: "like", label: "💚 רשימת LIKE" },
      { key: "watched", label: "👁️ רשימת WATCHED" },
      { key: "nope", label: "❌ רשימת NOPE" },
      { key: "hide", label: "🚫 רשימת HIDE" }
    ];
    const counts = { like: 0, watched: 0, nope: 0, hide: 0 };
    items.forEach(it => { if (counts[it.category] !== undefined) counts[it.category]++; });

    const lines = [
      "============================================================",
      "🎬 MEIR DIRECTOR'S CUT — FULL TEXT EXPORT & BACKUP",
      "============================================================",
      `תאריך ייצוא: ${nowStr}`,
      `חשבון: ${state.user?.email || "מקומי (ללא ענן)"}`,
      `סה״כ פריטים: ${items.length} (LIKE: ${counts.like} | WATCHED: ${counts.watched} | NOPE: ${counts.nope} | HIDE: ${counts.hide})`,
      "",
      "============================================================",
      "⚙️ הגדרות ומפתחות API (SETTINGS & API KEYS)",
      "============================================================",
      `lang: ${state.settings.lang || "he"}`,
      `region: ${state.settings.region || "IL"}`,
      `adBlockEnabled: ${state.settings.adBlockEnabled !== false}`,
      `tmdbKey: ${state.settings.tmdbKey || ""}`,
      `mdblistKey: ${state.settings.mdblistKey || ""}`,
      `omdbKey: ${state.settings.omdbKey || ""}`,
      `geminiKey: ${state.settings.geminiKey || ""}`,

      ""
    ];

    for (const cat of catOrder) {
      const catItems = items
        .filter(i => i.category === cat.key)
        .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));

      lines.push("============================================================");
      lines.push(`${cat.label} (${catItems.length})`);
      lines.push("============================================================");

      if (catItems.length === 0) {
        lines.push("(אין פריטים בקטגוריה זו)", "");
        continue;
      }

      catItems.forEach((it, idx) => {
        const typeLbl = it.media_type === "tv" ? "סדרה" : "סרט";
        const r = it.ratings || {};
        const ratingParts = [
          r.unified ? `ציון משוקלל: ${r.unified}/100` : "",
          r.tmdb ? `TMDB: ${r.tmdb}` : "",
          r.imdb ? `IMDb: ${r.imdb}` : "",
          r.rt ? `RT: ${r.rt}` : "",
          r.rta ? `RT קהל: ${r.rta}` : "",
          r.mc ? `MC: ${r.mc}` : "",
          r.lb ? `LB: ${r.lb}` : "",
          r.mal ? `MAL: ${r.mal}` : ""
        ].filter(Boolean).join(" | ");

        const watchedEps = Object.keys(it.watchedEpisodes || {});
        const pubEntries = publicMap[it.key] || [];
        const pubNotes = pubEntries.filter(e => e.type === "note");
        const pubLinks = pubEntries.filter(e => e.type === "link");

        lines.push("------------------------------------------------------------");
        lines.push(`[${idx + 1}] ${it.title || "Untitled"} (${it.release_year || "-"}) | ${typeLbl} | ID: ${it.key}`);
        if (ratingParts) lines.push(`דירוגים: ${ratingParts}`);
        if (it.userRating) lines.push(`הדירוג האישי שלי: ${it.userRating}/10`);
        if (it.genres?.length) lines.push(`ז'אנרים: ${it.genres.map(g => g.name).join(", ")}`);
        if (it.providers?.length) lines.push(`איפה לצפות: ${it.providers.map(p => p.name).join(", ")}`);
        if (it.media_type === "tv") {
          lines.push(`עונות/פרקים: ${it.number_of_seasons || "?"} עונות, ${it.number_of_episodes || "?"} פרקים | נצפו: ${watchedEps.length}`);
          if (watchedEps.length > 0) lines.push(`פרקים שנצפו: ${watchedEps.join(", ")}`);
        }
        if (it.total_runtime_mins) lines.push(`זמן צפייה כולל: ${formatDuration(it.total_runtime_mins)}`);

        if (pubNotes.length > 0 || (it.notes && it.notes.trim())) {
          lines.push("הערות כלליות:");
          pubNotes.forEach(n => {
            lines.push(`  • [${n.authorName || "משתמש"} | ${(n.createdAt || "").slice(0, 10)}]: ${(n.text || "").replace(/\r?\n/g, " ↵ ")}`);
          });
          if (it.notes && it.notes.trim()) {
            lines.push(`  • [שמור בפריט]: ${it.notes.trim().replace(/\r?\n/g, " ↵ ")}`);
          }
        }

        if (pubLinks.length > 0 || (it.links && it.links.length > 0)) {
          lines.push("קישורים כלליים:");
          pubLinks.forEach(l => {
            lines.push(`  • [${l.authorName || "משתמש"} | ${(l.createdAt || "").slice(0, 10)}] ${l.title ? `${l.title} | ` : ""}${l.url}`);
          });
          (it.links || []).forEach(l => {
            lines.push(`  • ${l.title ? `${l.title} | ` : ""}${l.url}`);
          });
        }
        lines.push("");
      });
    }

    const payload = {
      app: "Meir Director's Cut",
      schema: 4,
      exportedAt: new Date().toISOString(),
      settings: { ...state.settings, firebaseConfig:undefined },
      feedMemory: loadFeedMemory(),
        items: state.library,
      publicMedia: publicMap
    };

    lines.push("============================================================");
    lines.push("MDC_BACKUP_PAYLOAD_START");
    lines.push(JSON.stringify(payload));
    lines.push("MDC_BACKUP_PAYLOAD_END");
    lines.push("============================================================");

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Meir_Directors_Cut_Backup_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    showToast("📄 קובץ הטקסט המלא הורד בהצלחה!", "success");
  } catch (err) {
    console.error("TXT export error:", err);
    showToast(`שגיאה בייצוא הטקסט: ${err.message}`, "error");
  } finally {
    setBtnBusy("btnExportTxt", false);
    setGlobalBusy(false);
  }
}

async function importTxtBackup(file) {
  setGlobalBusy(true);
  try {
    const raw = (await file.text()).replace(/^\uFEFF/, "");

    // 1. פענוח הגדרות ומפתחות API ישירות מהטקסט הגלוי (כך שגם עריכה ידנית ב-Notepad תיטען!)
    const parsedTxtSettings = {};
    const settingKeys = ["lang", "region", "adBlockEnabled", "tmdbKey", "mdblistKey", "omdbKey", "geminiKey"];
    raw.split(/\r?\n/).forEach(line => {
      const m = line.match(/^(lang|region|adBlockEnabled|tmdbKey|mdblistKey|omdbKey|geminiKey|firebaseConfig):\s*(.*)$/);
      if (!m) return;
      const [, k, vRaw] = m;
      const v = vRaw.trim();
      if (k === "adBlockEnabled") parsedTxtSettings[k] = v !== "false";
      else if (k === "firebaseConfig") {
        if (v) { try { parsedTxtSettings[k] = JSON.parse(v); } catch {} }
      } else if (settingKeys.includes(k)) {
        parsedTxtSettings[k] = v;
      }
    });

    // 2. חילוץ גיבוי מלא מתוך קובץ הטקסט (אם קיים)
    let payload = null;
    const pMatch = raw.match(/MDC_BACKUP_PAYLOAD_START\s*([\s\S]*?)\s*MDC_BACKUP_PAYLOAD_END/);
    if (pMatch && pMatch[1]) {
      payload = JSON.parse(pMatch[1].trim());
    }

    // 3. החלת הגדרות ומפתחות (הטקסט הגלוי מקבל עדיפות במקרה שנערך ידנית)
    const mergedSettings = {
      ...state.settings,
      ...(payload?.settings || {}),
      ...parsedTxtSettings,
      firebaseConfig:state.settings.firebaseConfig,
      updatedAt: new Date().toISOString()
    };
    state.settings = mergedSettings;
    saveSettingsToLocal();
    populateSettingsInputs();
    updateAdShieldUI();
    syncAdBlockStateToSW();
    applyLanguage();

    if (payload?.feedMemory) {
      state.discoverPage = Math.max(state.discoverPage, Number(payload.feedMemory.discoverPage) || 1);
      (payload.feedMemory.seenKeys || []).forEach(k => state.seenKeys.add(k));
      (payload.feedMemory.usedSeedKeys || []).forEach(k => state.usedSeedKeys.add(k));
      saveFeedMemoryToLocal();
    }

    // 4. ייבוא רשימות הסרטים והסדרות
    let itemsCount = 0;
    const itemsMap = payload?.items || {};
    for (const [k, val] of Object.entries(itemsMap)) {
      if (val && val.id && val.media_type) {
        val.key = val.key || k;
        await saveItemToCloud(val);
        itemsCount++;
      }
    }

    // 5. שחזור הערות וקישורים כלליים לענן (ללא כפילויות) אם מחוברים
    let publicRestored = 0;
    if (payload?.publicMedia && state.user && state.isApproved && state.db) {
      const existingPub = await fetchPublicEntriesForKeys(Object.keys(payload.publicMedia));
      for (const [mKey, entries] of Object.entries(payload.publicMedia)) {
        const curList = existingPub[mKey] || [];
        for (const e of (entries || [])) {
          const dup = curList.some(c =>
            c.type === e.type &&
            (e.type === "note" ? (c.text || "") === (e.text || "") : (c.url || "") === (e.url || ""))
          );
          if (!dup) {
            const ok = await postPublicEntry(mKey, e.type === "note"
              ? { type: "note", text: e.text || "" }
              : { type: "link", title: e.title || "", url: e.url || "" });
            if (ok) publicRestored++;
          }
        }
      }
    }

    await saveUserProfileToCloud(true);
    scheduleUiRefresh();
    showToast(
      `📥 יובא TXT בהצלחה: ${itemsCount} פריטים, הגדרות ומפתחות${publicRestored ? ` + ${publicRestored} הערות/קישורים כלליים` : ""}!`,
      "success"
    );
  } catch (err) {
    console.error("TXT import error:", err);
    showToast("שגיאה בייבוא קובץ הטקסט — ודא שזהו קובץ שיוצא מהאפליקציה", "error");
  } finally {
    setGlobalBusy(false);
  }
}
// =========================================================================
// 🧭 ניווט, התאמת כפתור "חזור" במובייל ואתחול האפליקציה
// =========================================================================
let navViewStack = ["discover"];
let currentActiveView = "discover";
let backExitArmedUntil = 0;
let backRearmTimer = null;
let backNavSeq = 1;
let hasUserActivatedGuard = false;
let suppressNextPopstate = 0;

// דורך את הגנת כפתור "חזור" אך ורק בתוך מחוות משתמש אמיתית (חובה למניעת דילוג ב-Chrome Android)
function ensureBackGuardOnUserGesture() {
  if (Date.now() < backExitArmedUntil) {
    backExitArmedUntil = 0;
    clearTimeout(backRearmTimer);
  }
  if (hasUserActivatedGuard) return;
  hasUserActivatedGuard = true;
  try {
    history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href);
    if (currentActiveView !== "discover") {
      history.pushState({ mdcView: currentActiveView, seq: ++backNavSeq }, "", location.href);
    }
  } catch {}
}

function pushNavHistoryEntry(kind, value) {
  if (!hasUserActivatedGuard) ensureBackGuardOnUserGesture();
  try {
    if (kind === "view" && history.state?.mdcModal) {
      history.replaceState({ mdcView: value, seq: ++backNavSeq }, "", location.href);
      return;
    }
    const payload = kind === "modal"
      ? { mdcModal: value, seq: ++backNavSeq }
      : { mdcView: value, seq: ++backNavSeq };
    history.pushState(payload, "", location.href);
  } catch {}
}

function popModalHistoryIfTop(modalName) {
  if (history.state?.mdcModal === modalName) {
    suppressNextPopstate++;
    try { history.back(); } catch { suppressNextPopstate = Math.max(0, suppressNextPopstate - 1); }
  }
}

function initAppBackNavigation() {
  // לא מבצעים pushState ב-boot לפני מגע משתמש כדי ש-Chrome Android לא יסמן את הרשומה כ-skippable!
  try {
    history.replaceState({ mdcRoot: true }, "", location.href);
  } catch {}

  window.addEventListener("pointerdown", ensureBackGuardOnUserGesture, { passive: true });
  window.addEventListener("touchend", ensureBackGuardOnUserGesture, { passive: true });
  window.addEventListener("click", ensureBackGuardOnUserGesture, { passive: true });

  window.addEventListener("popstate", () => {
    if (suppressNextPopstate > 0) {
      suppressNextPopstate--;
      return;
    }

    // לחיצה שנייה על "חזור" מתוך הלייב תוך 2.2 שניות -> יציאה מהאפליקציה
    if (Date.now() < backExitArmedUntil) {
      clearTimeout(backRearmTimer);
      backExitArmedUntil = 0;
      if (history.state && !history.state.mdcRoot) {
        try { history.back(); } catch {}
      }
      return;
    }

    clearTimeout(backRearmTimer);
    backExitArmedUntil = 0;

   // 1) אם יש חלון CMS או בועה פתוחה — סוגר אותם לפי שכבה
    if (visualStudio?.active()) {
      if(!visualStudio.back())closeCmsStudioModal();
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }
    const legalEl = document.getElementById("legalModalOverlay");
    if (legalEl && !legalEl.classList.contains("hidden")) {
      if (localStorage.getItem(STORAGE_KEYS.LEGAL_ACK) === "1") {
        closeLegalModal({ fromBack: true });
      }
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }

    const notifEl = document.getElementById("notifModalOverlay");
    if (notifEl && !notifEl.classList.contains("hidden")) {
      closeNotifModal({ fromBack: true });
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }

    const tonightEl = document.getElementById("tonightModalOverlay");
    if (tonightEl && !tonightEl.classList.contains("hidden")) {
      closeTonightModal({ fromBack: true });
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }

    const shareEl = document.getElementById("shareModalOverlay");
    if (shareEl && !shareEl.classList.contains("hidden")) {
      closeShareModal({ fromBack: true });
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }

    const detailEl = document.getElementById("detailModalOverlay");
    if (detailEl && !detailEl.classList.contains("hidden")) {
      closeDetailModal({ fromBack: true });
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }

    // 2) חוזר אחורה במסכים עד שמגיע למסך הראשי "גלה" (הלייב)
    if (navViewStack.length > 1) {
      navViewStack.pop();
      const prevView = navViewStack[navViewStack.length - 1] || "discover";
      switchView(prevView, { fromBack: true });
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }

    if (currentActiveView !== "discover") {
      navViewStack = ["discover"];
      switchView("discover", { fromBack: true });
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }

    // 3) הגענו ללייב ("גלה"): עוצרים ומבקשים לחיצה שנייה תוך 2.2 שניות ליציאה
    hasUserActivatedGuard = false;
    backExitArmedUntil = Date.now() + 2200;
    showToast("לחץ שוב על 'חזור' כדי לצאת מהאפליקציה", "info");
    backRearmTimer = setTimeout(() => {
      backExitArmedUntil = 0;
    }, 2300);
  });
}

function switchView(viewName, opts = {}) {
  if(!opts.previewOnly&&state.cms?.navTabs?.[viewName]?.visible===false)viewName="discover";
  const viewChanged = viewName !== currentActiveView;
  if (!opts.previewOnly && !opts.fromBack && viewChanged) {
    if (viewName === "discover") {
      navViewStack = ["discover"];
    } else {
      navViewStack.push(viewName);
      if (navViewStack.length > 20) navViewStack.shift();
    }
    if (!opts.skipSave) {
      if (viewName === "discover") {
        if (!hasUserActivatedGuard) ensureBackGuardOnUserGesture();
      } else {
        pushNavHistoryEntry("view", viewName);
      }
    }
  }
  currentActiveView = viewName;
  if (!opts.previewOnly && !opts.skipSave) {
    saveSessionState({ view: viewName, scrollY: opts.preserveScroll ? window.scrollY : 0 });
  }

  document.body.classList.toggle("is-discover-view", viewName === "discover");
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`)?.classList.add("active");
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-view") === viewName);
  });
  document.getElementById("btnHeaderAccount")?.classList.toggle("active-nav", viewName === "account");

  if (viewName !== "discover" && !opts.preserveScroll) window.scrollTo({ top: 0 });
  if(opts.previewOnly)return;
  if (viewName === "library") {
    renderLibrary();
    if (state.user && state.isApproved && !state.unsubSnapshot && !state.isCloudSyncingMedia && navigator.onLine) {
      pullAllMediaFromServer(state.user.uid, true);
    }
  }
  if (viewName === "recs") renderSmartRecommendations();
  if (viewName === "stats") {
    renderStats();
    if (state.user && state.isApproved && !state.unsubSnapshot && !state.isCloudSyncingMedia && navigator.onLine) {
      pullAllMediaFromServer(state.user.uid, true);
    }
  }
  if (viewName === "account") { populateSettingsInputs(); renderAccountCard(); }
  if (opts.preserveScroll) tryApplyPendingScroll();
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register(new URL("./sw.js",import.meta.url)).catch(err => console.warn("SW error:", err));
  }
}

function bindEvents() {
  // ניווט + לחיצה על הלוגו בפינה העליונה מחזירה לפיד הראשי וסוגרת חלונות פתוחים
  const goHome = () => {
    closeDetailModal({ skipHistoryBack: true });
    closeTonightModal({ skipHistoryBack: true });
    closeNotifModal({ skipHistoryBack: true });
    closeShareModal({ skipHistoryBack: true });
    switchView("discover");
  };
  const homeBtn = document.getElementById("btnHeaderHome");
  if (homeBtn) {
    homeBtn.addEventListener("click", goHome);
    homeBtn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goHome(); }
    });
  }

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.getAttribute("data-view")));
  });
  document.getElementById("btnHeaderAccount").addEventListener("click", () => {
    closeDetailModal({ skipHistoryBack: true });
    closeTonightModal({ skipHistoryBack: true });
    closeNotifModal({ skipHistoryBack: true });
    closeShareModal({ skipHistoryBack: true });
    switchView("account");
  });
  document.getElementById("btnGoToApiSettings").addEventListener("click", () => switchView("account"));

  // פילטר סוג בחפיסת טינדר (לא מאפס את היסטוריית הפריטים שכבר ראית!)
  document.querySelectorAll("[data-deck-type]").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("[data-deck-type]").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      state.deckType = pill.getAttribute("data-deck-type");
      saveSessionState({ deckType: state.deckType, topCard: null });
      state.deck = [];
      state.demoExhausted = false;
      renderDeck();
      refillDeckIfNeeded();
    });
  });

  // כפתורי החלקה זוהרים + Undo
  document.querySelectorAll("[data-swipe-action]").forEach(btn => {
    btn.addEventListener("click", () => commitSwipe(btn.getAttribute("data-swipe-action")));
  });
  document.getElementById("btnUndoSwipe").addEventListener("click", undoLastSwipe);

  // קיצורי מקלדת לדסקטופ
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || visualStudio?.active() || e.target.closest?.("#visualStudioBar,#visualInspector,#visualTools")) return;
    if (e.key === "Escape") {
      const legalOverlay = document.getElementById("legalModalOverlay");
      if (legalOverlay && !legalOverlay.classList.contains("hidden")) {
        if (localStorage.getItem(STORAGE_KEYS.LEGAL_ACK) === "1") closeLegalModal();
        return;
      }
      if (!document.getElementById("notifModalOverlay")?.classList.contains("hidden")) {
        closeNotifModal();
      } else if (!document.getElementById("tonightModalOverlay")?.classList.contains("hidden")) {
        closeTonightModal();
      } else if (!document.getElementById("shareModalOverlay").classList.contains("hidden")) {
        closeShareModal();
      } else if (!document.getElementById("detailModalOverlay").classList.contains("hidden")) {
        closeDetailModal();
      }
      return;
    }
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (!document.getElementById("view-discover").classList.contains("active")) return;
    if (!document.getElementById("detailModalOverlay").classList.contains("hidden")) return;

    if (e.key === "ArrowRight") commitSwipe("like");
    else if (e.key === "ArrowLeft") commitSwipe("nope");
    else if (e.key === "ArrowUp") { e.preventDefault(); commitSwipe("watched"); }
    else if (e.key === "ArrowDown") { e.preventDefault(); commitSwipe("hide"); }
    else if (e.key === "Enter" && state.deck[0]) openDetailModal(state.deck[0]);
  });

  // סגירת בועות בלחיצה מחוץ לבועה או על X
  const detailOverlay = document.getElementById("detailModalOverlay");
  detailOverlay.addEventListener("click", (e) => {
    if (e.target === detailOverlay) closeDetailModal();
  });
  document.getElementById("btnCloseDetailModal").addEventListener("click", closeDetailModal);

  const shareOverlay = document.getElementById("shareModalOverlay");
  shareOverlay.addEventListener("click", (e) => {
    if (e.target === shareOverlay) closeShareModal();
  });
  document.getElementById("btnCloseShareModal").addEventListener("click", () => closeShareModal());

  // שיתוף כרטיס
  document.getElementById("btnDownloadShareCard").addEventListener("click", () => {
    const canvas = document.getElementById("shareCardCanvas");
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${(state.currentShareItem?.title || "movie").replace(/\W+/g, "_")}_card.png`;
    a.click();
  });

  document.getElementById("btnCopyShareText").addEventListener("click", async () => {
    if (!state.currentShareItem) return;
    await navigator.clipboard.writeText(buildSharePlainText(state.currentShareItem));
    showToast("הטקסט והקישורים הועתקו ללוח!", "success");
  });

  document.getElementById("btnNativeShareCard").addEventListener("click", async () => {
    const item = state.currentShareItem;
    if (!item) return;
    const text = buildSharePlainText(item);
    const canvas = document.getElementById("shareCardCanvas");
    try {
      const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
      const file = new File([blob], "meir_directors_cut_card.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: item.title, text, files: [file] });
      } else if (navigator.share) {
        await navigator.share({ title: item.title, text });
      } else {
        await navigator.clipboard.writeText(text);
        showToast("הטקסט הועתק לשיתוף!", "info");
      }
    } catch { /* המשתמש ביטל שיתוף */ }
  });

  // ספרייה (שומר לשונית, חיפוש ומיון להמשך מיידי אחרי רענון)
  document.querySelectorAll("#libraryCategoryTabs .cat-tab[data-cat]").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("#libraryCategoryTabs .cat-tab[data-cat]").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      state.activeLibraryCat = tab.getAttribute("data-cat");
      saveSessionState({ libraryCat: state.activeLibraryCat });
      renderLibrary();
    });
  });
  document.getElementById("librarySearchInput").addEventListener("input", (e) => {
    saveSessionState({ librarySearch: e.target.value || "" });
    renderLibrary();
  });
  document.getElementById("librarySortSelect").addEventListener("change", (e) => {
    saveSessionState({ librarySort: e.target.value || "updated" });
    renderLibrary();
  });

  const layoutSelect = document.getElementById("libraryLayoutSelect");
  let storedLayout;
  try {
    storedLayout = localStorage.getItem(STORAGE_KEYS.LIBRARY_LAYOUT);
    // ברירת המחדל החדשה היא "קטן · 3 בשורה": מעבר חד-פעמי מהבחירה הישנה,
    // ואחריו כל בחירה ידנית של המשתמש נשמרת ומכובדת כרגיל.
    if (!localStorage.getItem("mdc_library_layout_mini_default_v1")) {
      localStorage.setItem("mdc_library_layout_mini_default_v1", "1");
      storedLayout = "mini";
      safeStorageSet(STORAGE_KEYS.LIBRARY_LAYOUT, "mini");
    }
  } catch { storedLayout = "mini"; }
  applyLibraryLayout(storedLayout);
  layoutSelect.addEventListener("change", () => applyLibraryLayout(layoutSelect.value, true));
  document.getElementById("libraryRatingSource").addEventListener("change", () => {
    updateLibraryRatingThresholds({ preserve: false });
    renderLibrary();
  });
  document.getElementById("libraryMinRating").addEventListener("change", renderLibrary);
  document.getElementById("libraryClearRating").addEventListener("click", () => {
    document.getElementById("libraryMinRating").value = "";
    document.getElementById("libraryMinRating").focus();
    renderLibrary();
  });

  // שמירת מיקום גלילה אוטומטית להמשך מדויק אחרי רענון
  let scrollSaveTimer = null;
  window.addEventListener("scroll", () => {
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(() => {
      if(!visualStudio?.active())saveSessionState({ scrollY: Math.round(window.scrollY || 0) });
    }, 220);
  }, { passive: true });

  // בועת "מה לראות הערב?" (מהסרגל העליון + מהרשימות + סגירה בלחיצה בחוץ)
  document.getElementById("btnQuickTonight")?.addEventListener("click", openTonightModal);
  document.getElementById("btnOpenTonightPicker")?.addEventListener("click", openTonightModal);
  document.getElementById("btnCloseTonightModal")?.addEventListener("click", closeTonightModal);
  const tonightOverlay = document.getElementById("tonightModalOverlay");
  tonightOverlay?.addEventListener("click", (e) => {
    if (e.target === tonightOverlay) closeTonightModal();
  });
  document.getElementById("btnSpinTonight")?.addEventListener("click", runTonightPicker);

  // עוזר הקולנוע החכם (Gemini AI) + כפתורי ההצעות המהירות
  document.getElementById("aiAskForm")?.addEventListener("submit", runAiDirectorQuery);
  document.querySelectorAll("[data-ai-preset]").forEach(chip => {
    chip.addEventListener("click", () => {
      const inp = document.getElementById("aiAskInput");
      if (inp) inp.value = chip.getAttribute("data-ai-preset") || "";
      runAiDirectorQuery();
    });
  });

  // המלצות וחיפוש
  document.getElementById("btnRefreshRecs").addEventListener("click", renderSmartRecommendations);
  const searchForm = document.getElementById("advancedSearchForm");
  searchForm.addEventListener("submit", runAdvancedSearch);
  searchForm.addEventListener("input", (event) => {
    if(event.target.closest("#searchOriginalLanguage"))return;
    if (!activeSearch) return;
    resetAdvancedSearch({ clear: true });
    document.getElementById("searchResultsStatus").textContent = searchLanguage("לחץ על חפש כדי להחיל את המסננים.", "Select Search to apply these filters.");
  });
  document.getElementById('searchLanguageOptions').addEventListener('change',e=>{
    const code=e.target.dataset.originLanguage;if(!code)return;
    const codes=currentSearchLanguages();setSearchLanguages(e.target.checked?[...codes,code]:codes.filter(v=>v!==code));
  });
  document.getElementById('searchLanguageFind').addEventListener('input',renderSearchLanguagePicker);
  document.getElementById('searchLanguageFind').addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault();});
  document.getElementById('searchLanguagesClear').addEventListener('click',()=>{setSearchLanguages([]);document.querySelector('#searchOriginalLanguage summary').focus();});
  document.getElementById("searchRatingSource").addEventListener("change", updateSearchRatingThresholds);
  document.getElementById("searchMoreButton").addEventListener("click", () => {
    if (activeSearch) scanAdvancedSearch(activeSearch);
  });

  // הגדרות וחשבון
  document.getElementById("settingLang").addEventListener("change", async (e) => {
    state.settings.lang = e.target.value;
    resetAdvancedSearch({ clear: true });
    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal();
    applyLanguage();
    state.deck = [];
    renderDeck();
    refillDeckIfNeeded();
    renderLibrary();
    await saveUserProfileToCloud(true);
  });

  document.getElementById("settingRegion").addEventListener("change", async (e) => {
    state.settings.region = e.target.value;
    resetAdvancedSearch({ clear: true });
    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal();
    const synced = await saveUserProfileToCloud(true);
    showToast(synced ? "אזור הסטרימינג עודכן וסונכרן לענן! ☁️" : "אזור הסטרימינג עודכן מקומית!", "success");
  });

  document.getElementById("btnSaveApiSettings").addEventListener("click", async () => {
    state.settings.tmdbKey = document.getElementById("inputTmdbKey").value.trim();
    state.settings.mdblistKey = document.getElementById("inputMdblistKey").value.trim();
    state.settings.omdbKey = document.getElementById("inputOmdbKey").value.trim();
    state.settings.geminiKey = document.getElementById("inputGeminiKey").value.trim();
    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal(true);
    resetAdvancedSearch({ clear: true, clearCache: true });
    updateSearchRatingThresholds();
    initFirebaseIfConfigured();
    const synced = await saveUserProfileToCloud(true);
    state.deck = [];
    state.demoExhausted = false;
    refillDeckIfNeeded();
    showToast(
      synced
        ? "כל המפתחות וההגדרות נשמרו וסונכרנו לענן בהצלחה! ☁️"
        : "המפתחות נשמרו מקומית — התחבר ל-Google כדי לסנכרן אותם לענן",
      "success"
    );
  });
  document.getElementById("btnTestApis").addEventListener("click", testApiKeys);
  document.getElementById("btnEnableNotifs").addEventListener("click", requestNotificationPermission);
  document.getElementById("btnTestNotif").addEventListener("click", () => checkNewEpisodeNotifications(true));
  document.getElementById("btnQuickNotif")?.addEventListener("click", openNotifModal);
  document.getElementById("btnCloseNotifModal")?.addEventListener("click", closeNotifModal);
  const notifOverlay = document.getElementById("notifModalOverlay");
  notifOverlay?.addEventListener("click", (e) => {
    if (e.target === notifOverlay) closeNotifModal();
  });
  document.getElementById("btnRefreshNotifCenter")?.addEventListener("click", async () => {
    setBtnBusy("btnRefreshNotifCenter", true, "בודק...");
    try {
      await checkNewEpisodeNotifications(true);
      renderNotifCenter();
    } finally {
      setBtnBusy("btnRefreshNotifCenter", false);
    }
  });

  // התחברות גוגל + מסך כניסה
  document.getElementById("btnGoogleSignIn").addEventListener("click", signInWithGoogle);
  document.getElementById("btnGoogleLoginGate").addEventListener("click", signInWithGoogle);
  document.getElementById("btnContinueLocal").addEventListener("click", () => {
    localStorage.setItem(STORAGE_KEYS.LOCAL_BYPASS, "1");
    document.getElementById("authGate").classList.add("hidden");
  });
  document.getElementById("btnGateSignOut")?.addEventListener("click", signOutAndClean);
  document.getElementById("btnGoogleSignOut").addEventListener("click", signOutAndClean);

  // פאנל ניהול משתמשים (לאדמין בלבד)
  document.querySelectorAll("#adminFilterTabs [data-admin-filter]").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("#adminFilterTabs [data-admin-filter]").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      state.adminFilter = tab.getAttribute("data-admin-filter");
      saveSessionState({ adminFilter: state.adminFilter });
      renderAdminUsersPanel();
    });
  });

  document.getElementById("adminAddUserForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = document.getElementById("adminNewEmailInput");
    const email = (inp?.value || "").trim().toLowerCase();
    if (!email || !email.includes("@")) return showToast("הזן כתובת מייל תקינה", "error");
    setBtnBusy("btnAdminAddUser", true, "מאשר...");
    try {
      await setUserAccessStatus(email, "approved");
      if (inp) inp.value = "";
    } finally {
      setBtnBusy("btnAdminAddUser", false);
    }
  });
 document.getElementById("settingAdBlock")?.addEventListener("change", async (e) => {
    state.settings.adBlockEnabled = e.target.checked;
    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal();
    updateAdShieldUI();
    syncAdBlockStateToSW();
    await saveUserProfileToCloud(false);
    showToast(e.target.checked ? "🛡️ חוסם הפרסומות בסגנון uBO הופעל!" : "חוסם הפרסומות כובה", "info");
  });

  document.getElementById("settingUboStrict")?.addEventListener("change", async (e) => {
    state.settings.uboStrictMode = e.target.checked;
    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal();
    updateAdShieldUI();
    syncAdBlockStateToSW();
    await saveUserProfileToCloud(false);
    showToast(e.target.checked ? "🛡️ מצב uBO מחמיר הופעל!" : "מצב uBO מחמיר כובה", "info");
  });

  document.getElementById("btnSaveAdFilters")?.addEventListener("click", async () => {
    state.settings.customAdFilters = (document.getElementById("inputCustomAdFilters")?.value || "").trim();
    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal();
    syncAdBlockStateToSW();
    const synced = await saveUserProfileToCloud(false);
    showToast(synced ? "🛡️ חוקי ה-uBO האישיים נשמרו וסונכרנו לענן!" : "🛡️ חוקי ה-uBO האישיים נשמרו!", "success");
  });

  document.getElementById("btnSyncAdLists")?.addEventListener("click", () => {
    if ("serviceWorker" in navigator) {
      setBtnBusy("btnSyncAdLists", true, "מעדכן...");
      navigator.serviceWorker.ready.then(reg => {
        const target = navigator.serviceWorker.controller || reg.active;
        target?.postMessage({ type: "SYNC_ADLISTS", force: true });
      }).catch(() => {});
      setTimeout(() => {
        setBtnBusy("btnSyncAdLists", false);
        showToast("📡 רשימות AdGuard DNS + uBlock Origin עודכנו!", "success");
      }, 2200);
    }
  });

  document.getElementById("btnCopyAdGuardDns")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("dns.adguard-dns.com");
      showToast("📋 הועתק: dns.adguard-dns.com — הדבק בהגדרות הטלפון ← DNS פרטי", "success");
    } catch {
      showToast("כתובת AdGuard DNS: dns.adguard-dns.com", "info");
    }
  });

  document.getElementById("btnResetAdStats")?.addEventListener("click", () => {
    state.adBlockedCount = 0;
    localStorage.setItem(STORAGE_KEYS.AD_STATS, "0");
    updateAdShieldUI();
    showToast("מונה החסימות אופס", "info");
  });

  // 👆 החלקה מיידית הצידה לסגירת באנר ההתקנה (בנוסף לכל ההתראות הקופצות showToast)
  attachSwipeToDismiss(document.getElementById("pwaInstallBanner"), dismissPwaInstallBanner, {
    threshold: 45,
    ignoreSelector: "button, a"
  });

  document.getElementById("btnForceCloudSync").addEventListener("click", async () => {
    if (!state.user || !state.isApproved) return;
    setBtnBusy("btnForceCloudSync", true, "מסנכרן...");
    setGlobalBusy(true);
    try {
      await flushPendingSync(state.user.uid, false);
      await syncUserProfileWithCloud(state.user.uid);
      const uid=state.user?.uid;if(!uid||state.auth?.currentUser?.uid!==uid)return;
      const profileSaved=await saveUserProfileToCloud(true);
      const pulledCount = await pullAllMediaFromServer(uid, true);
      if(pulledCount!==null&&profileSaved&&!getPendingSyncCount())showToast(`☁️ סנכרון הושלם! נטענו ${pulledCount} פריטים לרשימות ולסטטיסטיקות.`, "success");
      else showToast("לא כל הנתונים סונכרנו. בדוק את החיבור וההרשאות ונסה שוב.","error");
    } finally {
      setBtnBusy("btnForceCloudSync", false);
      setGlobalBusy(false);
    }
  });

  // סנכרון אוטומטי ברגע שהאינטרנט חוזר אחרי עבודה במצב אופליין
  window.addEventListener("online", async () => {
    updateSyncBadge();
    if (state.user && state.isApproved) {
      await flushPendingSync(state.user.uid, true);
      await saveUserProfileToCloud(false);
    }
  });
  window.addEventListener("offline", () => {
    updateSyncBadge();
    showToast("עברת למצב אופליין — כל הפעולות נשמרות מקומית ויסתנכרנו אוטומטית בחזרת הרשת", "info");
  });

  // גיבוי וייבוא JSON + TXT
  document.getElementById("btnExportTxt")?.addEventListener("click", exportTxtBackup);
  document.getElementById("inputImportTxt")?.addEventListener("change", (e) => {
    if (e.target.files[0]) importTxtBackup(e.target.files[0]);
    e.target.value = "";
  });
  document.getElementById("btnExportJson").addEventListener("click", exportJsonBackup);
  document.getElementById("inputImportJson").addEventListener("change", (e) => {
    if (e.target.files[0]) importJsonBackup(e.target.files[0]);
    e.target.value = "";
  });

  // התקנת Web App (PWA) ישירה בדיוק כמו ב-MHLMP — מופיעה ומופעלת אך ורק כשההתקנה המקורית זמינה
  adoptDeferredPwaPrompt();
  window.addEventListener("mdc-pwa-ready", adoptDeferredPwaPrompt);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    window.__deferredPwaPrompt = e;
    adoptDeferredPwaPrompt();
  });

  window.addEventListener("appinstalled", () => {
    state.deferredInstallPrompt = null;
    window.__deferredPwaPrompt = null;
    document.getElementById("btnInstallPwa")?.classList.add("hidden");
    dismissPwaInstallBanner();
    renderNotifCenter();
  });

  document.getElementById("btnInstallPwa")?.addEventListener("click", triggerPwaInstall);
  document.getElementById("btnBannerInstallPwa")?.addEventListener("click", triggerPwaInstall);
  document.getElementById("btnDismissPwaBanner")?.addEventListener("click", dismissPwaInstallBanner);
  document.getElementById("btnBannerLaterPwa")?.addEventListener("click", dismissPwaInstallBanner);
}

// 📲 באנר התקנת Web App עם ספירה לאחור והיעלמות חלקה הצידה
let pwaBannerTimer = null;
let pwaBannerRemaining = 9000;
let pwaBannerStartTs = 0;

function isRunningAsInstalledPwa() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function canTriggerNativePwaInstall() {
  return Boolean(state.deferredInstallPrompt || window.__deferredPwaPrompt);
}

function adoptDeferredPwaPrompt() {
  const ev = window.__deferredPwaPrompt || state.deferredInstallPrompt;
  if (!ev || isRunningAsInstalledPwa()) return;
  state.deferredInstallPrompt = ev;
  document.getElementById("btnInstallPwa")?.classList.remove("hidden");
  showPwaInstallBanner();
}

async function triggerPwaInstall() {
  const promptEv = state.deferredInstallPrompt || window.__deferredPwaPrompt;
  if (!promptEv) return;

  clearTimeout(pwaBannerTimer);
  document.getElementById("btnInstallPwa")?.classList.add("hidden");
  dismissPwaInstallBanner();

  try {
    await promptEv.prompt();
    const choice = await promptEv.userChoice;
    state.deferredInstallPrompt = null;
    window.__deferredPwaPrompt = null;
    if (choice?.outcome === "accepted") {
      showToast("🎉 האפליקציה מותקנת כעת במכשיר שלך!", "success");
    }
  } catch (err) {
    console.warn("PWA install prompt error:", err);
  }
}

function dismissPwaInstallBanner() {
  clearTimeout(pwaBannerTimer);
  const banner = document.getElementById("pwaInstallBanner");
  if (!banner || banner.classList.contains("hidden")) return;
  safeStorageSet("mdc_pwa_banner_seen_v1", "1");
  banner.classList.add("slide-out");
  setTimeout(() => {
    banner.classList.add("hidden");
    banner.classList.remove("slide-out");
  }, 540);
}

function startPwaBannerCountdown(ms) {
  const bar = document.getElementById("pwaBannerBar");
  pwaBannerRemaining = ms;
  pwaBannerStartTs = Date.now();
  if (bar) {
    bar.style.transition = "none";
    bar.style.transform = `scaleX(${Math.max(0, ms / 9000)})`;
    requestAnimationFrame(() => {
      bar.style.transition = `transform ${ms}ms linear`;
      bar.style.transform = "scaleX(0)";
    });
  }
  clearTimeout(pwaBannerTimer);
  pwaBannerTimer = setTimeout(dismissPwaInstallBanner, ms);
}

function showPwaInstallBanner() {
  if (isRunningAsInstalledPwa() || !canTriggerNativePwaInstall()) return;
  if (localStorage.getItem("mdc_pwa_banner_seen_v1")) return;
  const banner = document.getElementById("pwaInstallBanner");
  if (!banner || !banner.classList.contains("hidden")) return;

  safeStorageSet("mdc_pwa_banner_seen_v1", "1");
  banner.classList.remove("hidden", "slide-out");
  startPwaBannerCountdown(7500);

  if (!banner.dataset.bound) {
    banner.dataset.bound = "1";
    const pause = () => {
      clearTimeout(pwaBannerTimer);
      pwaBannerRemaining = Math.max(1200, pwaBannerRemaining - (Date.now() - pwaBannerStartTs));
      const bar = document.getElementById("pwaBannerBar");
      if (bar) {
        bar.style.transition = "none";
        bar.style.transform = `scaleX(${Math.max(0, pwaBannerRemaining / 9000)})`;
      }
    };
    const resume = () => {
      if (!banner.classList.contains("hidden") && !banner.classList.contains("slide-out")) {
        startPwaBannerCountdown(pwaBannerRemaining);
      }
    };
    banner.addEventListener("mouseenter", pause);
    banner.addEventListener("mouseleave", resume);
    banner.addEventListener("touchstart", pause, { passive: true });
    banner.addEventListener("touchend", resume, { passive: true });
  }
}

// 🖼️ רענון מיידי של אייקון האתר והלוגו במובייל (תומך גם ב-icon.png וגם ב-icon.svg)
function refreshSiteIconsNow() {
  if (!navigator.onLine) return;
  if (state.cms?.brandLogo && state.cms.brandLogo !== "./icon.png") return;
  const bust = `v=2.8&t=${Math.floor(Date.now() / 60000)}`;
  const freshPng = `./icon.png?${bust}`;
  const freshSvg = `./icon.svg?${bust}`;
  document.getElementById("appFavicon")?.setAttribute("href", freshPng);
  document.getElementById("appAppleIcon")?.setAttribute("href", freshPng);
  document.querySelectorAll('img[src*="./icon.png"]').forEach(img => { img.src = freshPng; });
  document.querySelectorAll('img[src*="./icon.svg"]').forEach(img => { img.src = freshSvg; });
}

// =========================================================================
// ⚖️ זכויות יוצרים ותנאי שימוש (בתחתית ההגדרות + אישור חד-פעמי למבקרים)
// =========================================================================
function getLegalCopy(lang = state.settings.lang) {
  const year = new Date().getFullYear();
  const ov = state.cms?.legal || {};
  const applyOv = (base) => ({
    footerText: ov.footerText ? ov.footerText.replace("{year}", year) : base.footerText,
    footerLink: ov.footerLink || base.footerLink,
    modalTitle: ov.modalTitle || base.modalTitle,
    ownerLine: ov.ownerLine ? ov.ownerLine.replace("{year}", year) : base.ownerLine,
    body1: ov.body1 || base.body1,
    disclaimer: ov.disclaimer || base.disclaimer,
    adminBtn: base.adminBtn,
    acceptBtn: ov.acceptBtn || base.acceptBtn
  });
  if (lang === "en") {
    return applyOv({
      footerText: `© ${year} Meir Hadad — All rights reserved. Copying or use without permission is prohibited.`,
      footerLink: "Copyright & Terms ⚖️",
      modalTitle: "⚖️ Copyright & Terms — Meir Director's Cut",
      ownerLine: `© ${year} All rights reserved to Meir Hadad.`,
      body1: "Meir Director's Cut, including its design, code, structure, tools, and content, is owned by the site owner and protected by copyright. Copying, duplicating, republishing, distributing, or using any part of this site or its content without prior written permission is strictly prohibited.",
      disclaimer: "Disclaimer: All use of this application and its tools is at the user's sole responsibility. Data and ratings are provided for personal tracking only, and the site owner bears no liability for any damage, outage, or data loss.",
      adminBtn: "🔐 Site Owner? Sign in",
      acceptBtn: "✅ Understood & Agree"
    });
  }
  return applyOv({
    footerText: `© ${year} מאיר חדד — כל הזכויות שמורות. העתקה או שימוש ללא רשות אסורים.`,
    footerLink: "תנאי שימוש וזכויות ⚖️",
    modalTitle: "⚖️ זכויות יוצרים ותנאי שימוש — Meir Director's Cut",
    ownerLine: `© ${year} כל הזכויות שמורות למאיר חדד (Meir Hadad).`,
    body1: "האתר Meir Director's Cut, לרבות המבנה, העיצוב, הקוד, הכלים והתכנים שבו, שייכים לבעל האתר ומוגנים בזכויות יוצרים. אין להעתיק, לשכפל, לפרסם מחדש, להפיץ או לעשות שימוש מסחרי או ציבורי בכל חלק מהאתר ותוכנו ללא רשות מפורשת מראש.",
    disclaimer: "הבהרת אחריות: כל שימוש במערכת ובכלים המוצעים בה הוא לשימוש אישי ועל אחריות המשתמש בלבד. בעל האתר אינו נושא בכל אחריות לכל נזק, תקלה, אובדן מידע או תוצאה אחרת שתנבע מהשימוש בו.",
    adminBtn: "🔐 בעל האתר? התחבר",
    acceptBtn: "✅ הבנתי ומאשר/ת כניסה"
  });
}

function openLegalModal(allowClose = true) {
  const overlay = document.getElementById("legalModalOverlay");
  const closeBtn = document.getElementById("btnCloseLegalModal");
  if (!overlay) return;
  renderLegalCopyrightUI();
  if (closeBtn) closeBtn.classList.toggle("hidden", !allowClose);
  const wasHidden = overlay.classList.contains("hidden");
  overlay.classList.remove("hidden");
  if (wasHidden && allowClose) pushNavHistoryEntry("modal", "legal");
}

function closeLegalModal(opts = {}) {
  const overlay = document.getElementById("legalModalOverlay");
  const wasOpen = overlay && !overlay.classList.contains("hidden");
  overlay?.classList.add("hidden");
  if (wasOpen && !opts.fromBack && !opts.skipHistoryBack) popModalHistoryIfTop("legal");
}

function renderLegalCopyrightUI(lang = state.settings.lang) {
  const copy = getLegalCopy(lang);
  const fText = document.getElementById("settingsCopyrightText");
  const fBtn = document.getElementById("btnOpenLegalFromSettings");
  if (fText) fText.textContent = copy.footerText;
  if (fBtn) fBtn.textContent = copy.footerLink;

  const mTitle = document.getElementById("legalModalTitle");
  const mBody = document.getElementById("legalModalCardBody");
  const mAdmin = document.getElementById("btnLegalAdminLogin");
  const mAccept = document.getElementById("btnLegalAccept");
  if (mTitle) mTitle.textContent = copy.modalTitle;
  if (mBody) {
    mBody.innerHTML = `
      <p><strong data-v-key="copy-legal-owner" data-v-copy>${escapeHtml(copy.ownerLine)}</strong></p>
      <p data-v-key="copy-legal-body" data-v-copy>${escapeHtml(copy.body1)}</p>
      <hr class="legal-divider" />
      <p>⚠️ <span data-v-key="copy-legal-disclaimer" data-v-copy>${escapeHtml(copy.disclaimer)}</span></p>
    `;
  }
  if (mAdmin) mAdmin.textContent = copy.adminBtn;
  if (mAccept) mAccept.textContent = copy.acceptBtn;
  if(!visualStudio?.active())paintVisual(actualStudioDesign()?.visual,state.settings.lang);
}

function initCopyrightAndLegal() {
  // הזרקת תגיות meta לזכויות יוצרים ב-<head>
  if (!document.querySelector('meta[name="author"]')) {
    const mAuthor = document.createElement("meta");
    mAuthor.name = "author";
    mAuthor.content = "מאיר חדד (Meir Hadad)";
    document.head.appendChild(mAuthor);
  }
  if (!document.querySelector('meta[name="copyright"]')) {
    const mCopy = document.createElement("meta");
    mCopy.name = "copyright";
    mCopy.content = "© כל הזכויות שמורות למאיר חדד (Meir Hadad). אין להעתיק או לעשות שימוש ללא אישור מראש.";
    document.head.appendChild(mCopy);
  }

  // הוספת שורת זכויות היוצרים בתחתית מסך "חשבון / הגדרות"
  const settingsHost = document.querySelector("#view-account .settings-grid") || document.getElementById("view-account");
  if (settingsHost && !document.getElementById("settingsCopyrightFooter")) {
    const footer = document.createElement("footer");
    footer.id = "settingsCopyrightFooter";
    footer.dataset.vKey="site-footer";footer.dataset.vTitle="אזור זכויות יוצרים";
    footer.className = "settings-copyright-footer full-span";
    footer.innerHTML = `
      <span id="settingsCopyrightText" data-v-key="copy-copyright-footer" data-v-copy></span>
      <button type="button" id="btnOpenLegalFromSettings" class="footer-legal-link" data-v-key="copy-copyright-link" data-v-copy></button>
    `;
    settingsHost.appendChild(footer);
    footer.querySelector("#btnOpenLegalFromSettings")?.addEventListener("click", () => openLegalModal(true));
  }

  // הוספת חלונית זכויות היוצרים ותנאי השימוש
  if (!document.getElementById("legalModalOverlay")) {
    const overlay = document.createElement("div");
    overlay.id = "legalModalOverlay";
    overlay.className = "modal-overlay hidden";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="modal-bubble glass legal-bubble">
        <button id="btnCloseLegalModal" type="button" class="modal-close-btn hidden" aria-label="סגור">✕</button>
        <div class="legal-modal-header">
          <h3 id="legalModalTitle" data-v-key="copy-legal-title" data-v-copy></h3>
        </div>
        <div id="legalModalCardBody" class="legal-notice-card"></div>
        <div class="legal-modal-footer">
          <button id="btnLegalAdminLogin" data-v-key="fixed-btn-legal-admin-login" data-v-copy type="button" class="btn btn-sm btn-glass"></button>
          <button id="btnLegalAccept" data-v-key="copy-legal-accept" data-v-copy type="button" class="btn btn-sm btn-primary"></button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay && localStorage.getItem(STORAGE_KEYS.LEGAL_ACK) === "1") {
        closeLegalModal();
      }
    });
    document.getElementById("btnCloseLegalModal")?.addEventListener("click", () => closeLegalModal());
    document.getElementById("btnLegalAccept")?.addEventListener("click", () => {
      safeStorageSet(STORAGE_KEYS.LEGAL_ACK, "1");
      closeLegalModal({ skipHistoryBack: true });
    });
    document.getElementById("btnLegalAdminLogin")?.addEventListener("click", () => {
      closeLegalModal({ skipHistoryBack: true });
      signInWithGoogle();
    });
  }

  renderLegalCopyrightUI();

  // הצגה חד-פעמית בכניסה ראשונה למבקרים בלבד (לא קופץ לאדמין)
  setTimeout(() => {
    if (isCurrentUserAdmin()) return;
    if (state.cms?.legal?.showPopupToGuests === false) return;
    if (localStorage.getItem(STORAGE_KEYS.ADMIN_KNOWN) === "1") return;
    if (localStorage.getItem(STORAGE_KEYS.LEGAL_ACK) === "1") return;
    openLegalModal(false);
  }, 1500);
}

// =========================================================================
// 🛠️ מערכת עריכה מלאה ללא קוד (Full CMS + Live Edit — ברמת HADAD-360 ומעלה)
// =========================================================================
// Shared site is readable as a single published projection. Private copies remain owner-only.
let personalStudio, visualStudio, studioIdentity, studioLoad=0, appliedSite=null, sharedSite=null, sharedVerified=null, studioSavedView=null, studioSavedScroll=0, cleanStudioPage=()=>{};
const SHARED='@shared';
const siteRef=(db,uid,name)=>uid===SHARED?doc(db,'directorStudioV1','site','state',name):doc(db,'directorSiteV2',uid,'state',name);
const sharedPublishedRef=db=>doc(db,'directorPublicSiteV1','site');
const snapshotValue=snap=>snap.exists()?snap.data():null;
const originalNavView=()=>currentActiveView;

function resetPersonalStudio(){
  studioLoad++;
  studioIdentity=null;
  if(appliedSite!==null)applyStudioAppearance(null,state.user?.uid);
}
function actualStudioDesign(){return personalStudio?.current() || (appliedSite ? {...appliedSite,visual:sharedSite?.visual||appliedSite.visual}:sharedSite);}
function refreshStudioPresentation(raw=null, lang=state.settings.lang, preview=false){
  const site=raw?cleanSite(raw):null;
  const design=site || actualStudioDesign();
  const visual=design?.visual;
  const catalog=design?.catalog?.length?design.catalog:sharedSite?.catalog;
  const oldCatalog=JSON.stringify(state.cms.starterCatalog);
  let incoming={};
  if(design){
    const seeds=catalog?.map(c=>{
      const original=STARTER_CATALOG.find(x=>x.id===c.id&&x.media_type===c.type);
      return {...original,key:itemKey(c.type,c.id),id:c.id,media_type:c.type,title:c.title,original_title:original?.original_title||c.title,overview:c.summary,release_year:c.year?String(c.year):'',poster_path:c.poster,trailer_key:c.trailer,total_runtime_mins:c.runtime||(original?.total_runtime_mins>600?original.total_runtime_mins:0),ratings:original?.ratings||{},genres:original?.genres||[],cast:original?.cast||[],providers:original?.providers||[]};
    });
    incoming={brandName:design.brand.name,pageTitle:design.brand.pageTitle,brandLogo:visual?.logo||'./icon.png',announcement:{enabled:design.brand.announcementVisible,text:design.brand.announcement},theme:design.style,layout:design.style,navTabs:{recs:{visible:design.navigation.recommendations},search:{visible:design.navigation.search},stats:{visible:design.navigation.stats}},starterCatalog:seeds?.length?seeds:null};
  }
  if(preview){
    // Restore the actual app state after painting the synthetic draft, so background feeds cannot consume it.
    const previous=state.cms;
    state.cms=mergeCmsConfig(incoming);applyCmsToDom(lang,visual);state.cms=previous;
    return;
  }
  if(visualStudio?.active())return;
  state.cms=mergeCmsConfig(incoming);
  applyCmsToDom(lang,visual);
  if(!state.settings.tmdbKey && oldCatalog!==JSON.stringify(state.cms.starterCatalog) && !visualStudio?.active()){
    state.deck=[];state.demoExhausted=false;state.usedSeedKeys.clear();refillDeckIfNeeded();
  }
  if(!visualStudio?.active() && state.cms.navTabs?.[currentActiveView]?.visible===false) switchView('discover');
}
function setSharedAppearance(raw){
  const next=raw?cleanSite(raw):null;
  if(JSON.stringify(sharedSite)===JSON.stringify(next))return;
  sharedSite=next;refreshStudioPresentation();
}
function applyStudioAppearance(raw,uid){
  if(uid===SHARED){setSharedAppearance(raw);return;}
  const next=raw?cleanSite(raw):null;
  if(JSON.stringify(appliedSite)===JSON.stringify(next))return;
  appliedSite=next;refreshStudioPresentation();
}
function updateCmsAdminVisibility(){
  const user=state.user;
  if(!personalStudio||!user||!state.isApproved||!user.emailVerified)return;
  if(studioIdentity?.uid===user.uid&&studioIdentity?.admin===isCurrentUserAdmin())return;
  const op=++studioLoad;
  user.getIdTokenResult().then(async token=>{
    if(op!==studioLoad||state.user?.uid!==user.uid||!state.isApproved||token.signInProvider!=='google.com'||token.claims.email_verified!==true)return;
    studioIdentity={uid:user.uid,admin:isCurrentUserAdmin()};
    try{
      const snap=await getDocFromServer(siteRef(state.db,user.uid,'current'));
      if(op===studioLoad&&state.user?.uid===user.uid&&state.isApproved)applyStudioAppearance(snapshotValue(snap)?.snapshot||null,user.uid);
    }catch{ /* Leave the shared appearance intact if the private copy cannot be read. */ }
  }).catch(()=>{});
}
function closeCmsStudioModal(){personalStudio?.close();}
// Fixtures are siblings of live result hosts, never replacements for account/library state.
// Use the real presentation classes so the saved design applies when results arrive.
function showStudioPageSample(view, variant){
  cleanStudioPage();
  const remove=[];
  const mount=(id,html)=>{
    const host=document.getElementById(id);if(!host)return;
    const sample=document.createElement('div');sample.className=`${host.className} dc-page-fixture`;sample.innerHTML=html;
    host.classList.add('dc-live-data');host.after(sample);
    remove.push(()=>{host.classList.remove('dc-live-data');sample.remove();});
  };
  const title='עיר האורות';
  const demoEpisode={season_number:1,episode_number:2,air_date:'2027-01-15',name:'פרק לדוגמה'};
  const exampleCard=`<div class="media-card"><div class="media-poster-wrap"><img src="./icon.png" alt="" class="media-poster-img" /></div><div class="media-info"><div class="media-title" data-title-primary>${title}</div><div class="media-meta">${shownValue('year',2026)} • ${shownValue('rating-ratio',8.4,10,{slot:'grid-public-rating'})} • ${shownDuration(93)}</div><div class="media-card-actions"><button type="button" class="btn btn-sm btn-glass" data-open-key="preview">פתח פרטים</button><button type="button" class="btn btn-sm btn-glass" data-share-key="preview">שתף</button></div></div></div>`;
  if(view==='discover'){
    const demo={id:0,media_type:'tv',title,original_title:title,en_title:'City of Lights',release_year:'2026',overview:'בלשית חוזרת לעיר שבה גדלה. כותר דמה להמחשת העיצוב.',poster_path:'',ratings:{tmdb:8.4},genres:[{id:18,name:'דרמה'}],providers:[],number_of_seasons:2,number_of_episodes:16,total_runtime_mins:780,status:'Returning Series',matchScore:87,next_episode_to_air:demoEpisode};
    mount('cardStack',`<div class="tinder-card top-card" data-open-key="preview">${buildCardInnerHtml(demo)}</div>`);
    const loader=document.getElementById('deckLoader');loader.classList.add('dc-live-data');remove.push(()=>loader.classList.remove('dc-live-data'));
  }
  if(view==='library'){
    mount('libraryGrid',exampleCard+'<div class="empty-state"><span data-v-fixed="library-empty">אין עדיין פריטים ברשימה זו.</span></div>');
    mount('libraryResultCount',libraryCountHtml(1));
    const cw=document.getElementById('continueWatchingSection');cw.classList.add('dc-reveal-template');remove.push(()=>cw.classList.remove('dc-reveal-template'));
    mount('cwSummaryBadge',activeShowCountHtml(1));
    mount('continueWatchingStrip',`<div class="cw-card" data-dc-sample-bar=""><img class="cw-poster" src="./icon.svg" alt=""><div class="cw-info"><button type="button" class="btn btn-sm btn-glass cw-title">${title}</button>${continueWatchingDisplay({watchedCount:4,totalEps:16,pct:25,nextInfo:{season:1,ep:5}})}<div class="cw-progress-track"><div class="cw-progress-fill"></div></div>${continueWatchingActions({season:1,ep:5})}</div></div>`);
  }
  if(view==='recs'){
    mount('recsTasteSummary','<p>✨ פרופיל טעם לדוגמה</p>');
    mount('recsSections',`<section><h3>המלצות לדוגמה</h3><div class="media-grid">${exampleCard}</div></section>`);
  }
  if(view==='search'){
    const sampleStatus={person:'🎭 כותרים של שחקן לדוגמה',genre:'🎭 כותרים בז׳אנר לדוגמה',universe:'🌌 כותרים מעולם תוכן לדוגמה'};
    mount('searchResultsStatus', sampleStatus[variant] ? `${escapeHtml(sampleStatus[variant])} · ${searchSummaryHtml(1,12)}` : searchSummaryHtml(1,12));mount('searchResultsGrid',exampleCard);
    document.getElementById('searchMoreRow').classList.add('dc-reveal-template');
    remove.push(()=>document.getElementById('searchMoreRow').classList.remove('dc-reveal-template'));
  }
  if(view==='stats'){
    mount('statsKpiGrid',statsTilesHtml(12,2,4,1));
    mount('statsGenresChart',genreBarHtml('מתח',2,3,true));
    mount('statsUpcomingList',upcomingStatsHtml({key:'preview',title,next_episode_to_air:demoEpisode}));
    mount('statsBadgesGrid','<div class="ach-badge unlocked"><div class="ach-icon">🎬</div><div class="ach-name">צעד ראשון</div><div class="ach-desc">צפייה בסרט או סדרה ראשונה</div></div>');
  }
  if(remove.length){
    const notice=document.createElement('p');notice.className='dc-fixture-label dc-page-label';notice.textContent='תצוגת רכיבים לדוגמה · ללא נתוני משתמש';
    document.querySelector(`#view-${view} .section-header`)?.after(notice);remove.push(()=>notice.remove());
  }
  cleanStudioPage=()=>remove.forEach(fn=>fn());
}
function initPersonalStudio(){
  const seedCatalog=()=>STARTER_CATALOG.map(c=>({id:c.id,type:c.media_type,title:c.title,year:Number(c.release_year)||0,summary:c.overview||'',poster:c.poster_path||'',trailer:c.trailer_key||'',runtime:c.total_runtime_mins>600?0:c.total_runtime_mins||0}));
  visualStudio=createVisualStudio({
    repaint:(draft,lang,shareSample)=>{
      refreshStudioPresentation(draft,lang,true);
      const canvas=document.querySelector('.dc-share-art');
      if(canvas)drawShareCard({...shareSample,media_type:'tv',overview:'תצוגה לדוגמה · ללא נתוני משתמש',ratings:{tmdb:shareSample.rating},genres:[],providers:[]},{canvas,design:cleanSite(draft),lang});
    },
    renderRestore:()=>{cleanStudioPage();cleanStudioPage=()=>{};refreshStudioPresentation();if(studioSavedView){switchView(studioSavedView,{previewOnly:true,preserveScroll:true});window.scrollTo(0,studioSavedScroll);studioSavedView=null;}},
    switchView:(key,variant)=>{switchView(key,{previewOnly:true});showStudioPageSample(key,variant);},view:originalNavView,language:()=>state.settings.lang,seedCatalog,
    onDirty:()=>personalStudio.markDirty(),onReturn:()=>personalStudio.close(),
    sampleWindow(key,node){
      // The sample routes use the real dialog styling and design keys. They do not call app
      // handlers that log in, write records, fetch media, share anything, or change preferences.
      const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
      const sampleLabel=()=>el('p','תצוגה לדוגמה · ללא נתוני משתמש','dc-fixture-label');
      const sampleButton=(text,id,cls='btn btn-glass btn-sm')=>{const n=el('button',text,cls);n.type='button';n.id=id;return n;};
      const cleanup=[];
      const fixture=(insertion,child,hide=[])=>{
        if(!insertion)return;
        const nodes=hide.filter(Boolean);nodes.forEach(n=>n.classList.add('dc-hide-in-sample'));
        child.classList.add('dc-fixture');insertion.append(child);cleanup.push(()=>{child.remove();nodes.forEach(n=>n.classList.remove('dc-hide-in-sample'));});
      };
      if(key==='detail'){
        const overlay=el('section','','modal-overlay director-detail-sample');overlay.id='directorDetailSample';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','תצוגת חלון פרטי כותר לדוגמה');
        const panel=el('div','','modal-bubble glass');panel.dataset.vKey='surface-detailmodalbox';panel.dataset.vTitle='מבנה חלון פרטי כותר';
        const close=sampleButton('✕','directorSampleClose','modal-close-btn');close.setAttribute('aria-label','סגור');close.dataset.vKey='fixed-btn-close-detail-modal';
        const inner=el('div','','modal-content');panel.append(close,inner);overlay.append(panel);document.body.append(overlay);
        const demo={key:'dc-sample-title',media_type:'tv',title:'עיר האורות',en_title:'City of Lights',original_title:'La ville des lumières',overview:'בין רחובות מוארים לסודות ישנים, בלשית צעירה חוזרת לעיר שבה גדלה. זהו תוכן דמה להמחשת העיצוב, לא כותר אמיתי מהספרייה.',release_year:'2026',poster_path:'',number_of_seasons:2,number_of_episodes:16,total_runtime_mins:780,userRating:8,status:'Returning Series',next_episode_to_air:{season_number:1,episode_number:2,air_date:'2027-01-15'},cast:[{name:'שחקן לדוגמה',character:'דמות'}],ratings:{tmdb:8.4},genres:[{id:18,name:'דרמה'}],providers:[]};
        renderDetailModal(demo,{previewOnly:true,host:inner});
        const trailer=inner.querySelector('.trailer-container');if(trailer){
          const spot=el('div','▶  תצוגת טריילר לדוגמה','trailer-fallback dc-trailer-sample');trailer.replaceChildren(spot);
          const bar=inner.querySelector('.trailer-action-bar');bar.classList.remove('hidden');
          bar.innerHTML='<div class="trailer-bar-group"><button type="button" class="btn btn-sm btn-yt-open"><span data-v-fixed="trailer-open-provider">▶️ פתח ב-YouTube ↗</span></button><button type="button" class="btn btn-sm btn-glass" data-v-role="trailer-next">🔄 סרטון אחר</button></div>';
        }
        const header=inner.querySelector('.modal-header-block');header?.prepend(sampleLabel());
        const sampleProgress=inner.querySelector('#epProgressBadge');
        if(sampleProgress)sampleProgress.innerHTML=`${shownValue('ratio',1,16,{slot:'detail-progress',defaultSpaced:true})} ${copyCaption('detail-progress-watched','נצפו')}`;
        const quick=inner.querySelector('#modalQuickNextEpBar');
        if(quick)quick.innerHTML=`<div class="quick-next-ep-info">${copyCaption('last-episode-marked','פרק אחרון שסימנת')}: <strong>${shownEpisode({season:1,ep:1},{slot:'marked-episode'})}</strong></div><div class="quick-next-ep-actions"><button type="button" class="btn btn-sm btn-primary">${copyCaption('mark-next-episode','✓ סמן וי')} (${shownEpisode({season:1,ep:2},{slot:'mark-next-episode'})})</button></div>`;
        const ep=inner.querySelector('.episodes-list');
        const showEpisodes=(season=1)=>{
          if(!ep)return;
          const row=el('label','','episode-row'), input=el('input');input.type='checkbox';input.setAttribute('aria-label','סימון דמה');
          const info=el('div','','ep-info');
          info.innerHTML=`<div class="ep-title">${shownValue('episode-only',1,'',{slot:'episode-row-number',sample:`episode-row-${season}-1`,className:'ep-num-tag'})} פרק לדוגמה</div><div class="ep-meta">${shownValue('date','2026-11-28','',{slot:'episode-row-date',sample:`episode-row-date-${season}-1`})} • ${shownDuration(42,'episode-row-runtime')}</div>`;
          const seasonHead=el('div','','season-header-bar');seasonHead.innerHTML=`<span class="muted-text">${shownValue('season-only',season,'',{slot:'season-heading'})} (${shownValue('count',8,'',{slot:'season-episode-count'})} ${copyCaption('unit-episodes',t('episodes'))})</span>`;
          row.append(input,info);ep.replaceChildren(seasonHead,row);
        };
        showEpisodes();
        const notes=inner.querySelector('#publicNotesList'),links=inner.querySelector('#publicLinksList');
        notes?.append(el('div','💬 הערה לדוגמה','public-entry-item'));
        links?.append(el('div','🔗 קישור לדוגמה','public-link-item'));
        inner.querySelectorAll('[id]').forEach(n=>{n.dataset.dcSourceId=n.id;n.removeAttribute('id');});
        return {node:overlay,cleanup:()=>overlay.remove(),interact:(action,source)=>{
          if(action==='season'){
            inner.querySelectorAll('[data-season-num]').forEach(n=>n.classList.toggle('active',n===source));showEpisodes(Number(source.dataset.seasonNum));
          }else if(action==='recap'){
            const box=inner.querySelector('.ai-recap-box');box.classList.remove('hidden');
            if(!box.childElementCount){const head=el('strong','סיכום AI · ללא ספוילרים');head.dataset.vFixed='recap-heading';box.append(head,el('p','סיכום לדוגמה. לא נשלחה בקשה למנוע AI.'));}
            box.scrollIntoView({block:'nearest'});
          }
        }};
      }
      if(!node)return null;
      let interact;
      if(key==='share'){
        const canvas=node.querySelector('canvas');const art=el('canvas','','dc-share-art');art.dataset.vKey='share-art';art.setAttribute('aria-label','תצוגת גרפיקה לקובץ שיתוף לדוגמה');
        fixture(canvas?.parentElement,art,[canvas]);
      }else if(key==='notifications'){
        const list=node.querySelector('#notifCenterList'),box=el('div','','dc-demo-notif');
        box.append(sampleLabel());
        const row=el('div','','notif-ep-item');
        const body=el('div','','notif-ep-body');
        const notifSub=el('p','','notif-ep-sub');notifSub.innerHTML=`${shownEpisode({season:1,ep:2},{slot:'notification-episode'})} · פרק לדוגמה`;
        const notifDate=el('span','','badge badge-next-ep');notifDate.innerHTML=`📅 ${shownValue('date','2027-01-15','',{slot:'notification-date'})}`;
        body.append(el('strong','עיר האורות','notif-ep-title'),notifSub,notifDate);
        row.append(body,sampleButton('✕','directorNotifDelete','notif-del-btn'));
        row.dataset.dcNotifDetail='';box.append(row);
        fixture(list?.parentElement,box,[list,node.querySelector('#notifInstallSlot')]);
        const install=el('div','','notif-install-card');
        const label=el('strong','📲 התקן את Meir Director’s Cut כאפליקציה');label.dataset.vFixed='notif-install-title';
        const installButton=sampleButton('📲 התקן עכשיו','directorNotifInstall','btn btn-sm btn-accent');installButton.dataset.vFixed='notif-install-button';installButton.dataset.dcInstall='';
        const actions=el('div','','notif-clear-row');const clear=sampleButton('🧹 מחק הכל','directorNotifClear','btn btn-sm btn-danger');clear.dataset.vFixed='notif-clear-button';
        const count=el('span','','muted-text');count.innerHTML=`${shownValue('count',1,'',{slot:'notification-count'})} ${copyCaption('notifications-count-label','התראות פעילות (החלק הצידה או לחץ ✕ למחיקה)')}`;actions.append(count,clear);
        install.append(label,installButton);box.prepend(install,actions);
      }else if(key==='tonight'){
        let fixtureHost;
        const result=node.querySelector('#tonightResultBox');result?.classList.add('dc-hide-in-sample');
        interact=action=>{
          if(action!=='draw-tonight')return;
          fixtureHost?.remove();fixtureHost=el('div','','tonight-result dc-fixture');
          const title=el('strong','','tonight-pick-title');title.innerHTML=`🎬 עיר האורות (${shownValue('year',2026)})`;
          const scores=el('div','','card-ratings-row');scores.innerHTML=renderRatingsChipsHtml({id:0,media_type:'tv',ratings:{tmdb:8.4}});
          const runtime=el('span','','badge');runtime.innerHTML=`⏱️ ${shownDuration(93)}`;
          fixtureHost.append(sampleLabel(),title,runtime,scores);
          const open=sampleButton('פתח טריילר ופרטים','directorTonightDetails','btn btn-sm btn-primary');open.dataset.dcTonightDetail='';open.dataset.vKey='fixed-btn-open-tonight-pick';open.dataset.vCopy='';
          const again=sampleButton('🎲 הגרל מחדש','directorTonightAgain','btn btn-sm btn-glass');again.dataset.dcTonightDraw='';again.dataset.vFixed='tonight-respin';
          fixtureHost.append(open,again);node.querySelector('.tonight-bubble')?.append(fixtureHost);fixtureHost.scrollIntoView({block:'nearest'});
        };
        cleanup.push(()=>{fixtureHost?.remove();result?.classList.remove('dc-hide-in-sample');});
      }else if(key==='legal'){
        const close=node.querySelector('.modal-close-btn');close?.classList.add('dc-reveal-template');
        cleanup.push(()=>close?.classList.remove('dc-reveal-template'));
      }
      return {node,interact,cleanup:()=>{for(const remove of cleanup)remove();}};
    }
  });
  const live=visualStudio.start;
  visualStudio.start=working=>{studioSavedView=currentActiveView;studioSavedScroll=window.scrollY;showStudioPageSample(currentActiveView);live(working);};
  personalStudio=createSiteStudio({
    apply:()=>refreshStudioPresentation(),appearance:actualStudioDesign,readBase:()=>sharedSite,sharedBase:()=>sharedVerified,visual:visualStudio,
    async readPrevious(kind){
      const uid=state.auth?.currentUser?.uid,epoch=authEpoch,db=state.db;
      if(!uid||!db||(kind==='draft'&&!isCurrentUserAdmin()))throw Error('studio-denied');
      const snap=await studioReadFromServer(siteRef(db,kind==='privateDraft'||(!isCurrentUserAdmin()&&kind==='previous')?uid:SHARED,kind==='previous'?'current':'draft'));
      if(epoch!==authEpoch||uid!==state.auth?.currentUser?.uid)throw Error('studio-denied');
      return snapshotValue(snap)?.[kind==='previous'?'previous':'snapshot']||null;
    },
    publish:{available:()=>Boolean(state.db&&isCurrentUserAdmin()&&state.auth?.currentUser?.uid===state.user?.uid),
      async write(safe,baseVersion){
        const uid=state.auth?.currentUser?.uid,epoch=authEpoch,db=state.db;
        const checkActor=()=>{if(!uid||epoch!==authEpoch||uid!==state.auth?.currentUser?.uid||db!==state.db||!isCurrentUserAdmin())throw Error('studio-denied');};
        checkActor();
        const cr=siteRef(db,SHARED,'current'),pr=sharedPublishedRef(db);
        return runTransaction(db,async work=>{
          const [before,projection]=await Promise.all([work.get(cr),work.get(pr)]);
          const current=snapshotValue(before),published=snapshotValue(projection);
          checkActor();
          if((current?.version||0)!==baseVersion||(published?.version||0)!==baseVersion)throw Error('studio-conflict');
          const {visual,catalog,...content}=safe;
          const snapshot={...content,catalog:JSON.stringify(catalog),visual:JSON.stringify(visual)};
          const version=baseVersion+1,updatedAt=serverTimestamp();
          work.set(cr,{snapshot,version,updatedAt,actorUid:uid,previous:current?.snapshot||null});
          work.set(pr,{snapshot,version,updatedAt});
          return version;
        });
      }
    }
  });
  personalStudio.setScope(`local:${getActiveFirebaseConfig()?.projectId||'default'}`);
  for(const id of ['btnHeaderCmsMenu','btnAccountCmsLive','btnGateCmsLive'])document.getElementById(id)?.addEventListener('click',()=>personalStudio.start());
  refreshStudioPresentation();
  document.addEventListener('visibilitychange',()=>{
    const identity=studioIdentity,op=studioLoad;
    if(document.visibilityState!=='visible'||!identity||!navigator.onLine)return;
    getDocFromServer(siteRef(state.db,identity.uid,'current')).then(snap=>{
      if(studioLoad===op&&studioIdentity===identity)applyStudioAppearance(snapshotValue(snap)?.snapshot||null,identity.uid);
    }).catch(()=>{});
  });
}

function applyCmsTheme(cms = state.cms) {
  let st = document.getElementById("cmsDynamicThemeStyle");
  if (!st) { st = document.createElement("style"); st.id = "cmsDynamicThemeStyle"; document.head.appendChild(st); }
  const th = cms.theme || {};
  const ly = cms.layout || {};
  st.textContent = `
    html { font-size: ${Math.max(85, Math.min(120, Number(ly.fontScale) || 100))}%; background-color: ${th.bg || "#090d16"}; }
    :root {
      --bg: ${th.bg || "#090d16"}; --bg-card: ${th.bgCard || "#111827"};
      --primary: ${th.primary || "#6366f1"}; --accent: ${th.accent || "#f59e0b"};
      --text: ${th.text || "#f8fafc"}; --like: ${th.like || "#10b981"};
      --nope: ${th.nope || "#f43f5e"}; --watched: ${th.watched || "#06b6d4"};
      --hide: ${th.hide || "#a855f7"}; --radius: ${Math.max(8, Math.min(32, Number(ly.radius) || 20))}px;
    }
    body { background: radial-gradient(circle at top right, color-mix(in srgb, var(--primary) 20%, var(--bg)) 0%, var(--bg) 56%, #05070d 100%); }
    :root { --cms-card-min: ${Math.max(130, Math.min(280, Number(ly.cardMinWidth) || 175))}px; }
    .media-card, .panel-box { border-radius: var(--radius); }
  `;
}

function applyCmsToDom(lang = state.settings.lang, visual = actualStudioDesign()?.visual) {
  const cms = state.cms || DEFAULT_CMS_CONFIG;
  applyCmsTheme(cms);
  document.querySelectorAll("[data-v-copy][data-i18n]").forEach(el=>{ const copy=I18N[lang]?.[el.dataset.i18n];if(copy&&!el.children.length&&el.textContent!==copy)el.textContent=copy; });
  document.querySelectorAll("[data-v-placeholder][data-i18n-placeholder]").forEach(el=>{const copy=I18N[lang]?.[el.dataset.i18nPlaceholder];if(copy&&el.placeholder!==copy)el.placeholder=copy;});

  if (cms.pageTitle) document.title = cms.pageTitle;
  document.querySelectorAll(".brand-cut-pill, .brand-cut-pill-lg").forEach(el => { if (cms.brandName) el.textContent = cms.brandName; });
  const logoSrc = cms.brandLogo || "./icon.png";
  document.querySelectorAll(".header-logo, .auth-logo, .pwa-banner-icon").forEach(im => { if(im.getAttribute("src")!==logoSrc){im.referrerPolicy="no-referrer";im.src=logoSrc;} });
  document.getElementById("appFavicon")?.setAttribute("href", logoSrc);
  document.getElementById("appAppleIcon")?.setAttribute("href", logoSrc);

  const ann = document.getElementById("siteAnnouncementBar");
  if (ann) {
    const show = Boolean(cms.announcement?.enabled && String(cms.announcement?.text || "").trim());
    ann.hidden = !show;
    ann.className = `site-announcement-bar tone-${cms.announcement?.tone || "gold"}`;
    const aTxt = document.getElementById("siteAnnouncementText");
    if (aTxt) aTxt.textContent = cms.announcement?.text || "";
  }

  let visibleTabs = 0;
  document.querySelectorAll(".bottom-nav .nav-item").forEach(btn => {
    const viewKey = btn.getAttribute("data-view");
    const cfg = cms.navTabs?.[viewKey];
    if (!cfg) return;
    btn.hidden = cfg.visible === false;
    if (cfg.visible !== false) visibleTabs++;
    const ic = btn.querySelector(".nav-icon"), tx = btn.querySelector(".nav-text");
    if (ic && cfg.icon) ic.textContent = cfg.icon;
    const defLbl = DEFAULT_CMS_CONFIG.navTabs[viewKey]?.label;
    if (tx && cfg.label && (cfg.label !== defLbl || lang === "he")) {
      tx.textContent = cfg.label;
    }
  });
  const navBar = document.querySelector(".bottom-nav");
  if (navBar && visibleTabs > 0) navBar.style.gridTemplateColumns = `repeat(${visibleTabs}, 1fr)`;

  if (cms.swipeActions) {
    document.querySelectorAll("[data-swipe-action]").forEach(btn => {
      const cfg = cms.swipeActions[btn.getAttribute("data-swipe-action")];
      if (!cfg) return;
      const ic = btn.querySelector(".fab-icon"), lb = btn.querySelector(".fab-label");
      if (ic && cfg.icon) ic.textContent = cfg.icon;
      if (lb && cfg.label) lb.textContent = cfg.label;
    });
  }

  const chipsWrap = document.querySelector("#view-recs .ai-chips");
  if (chipsWrap && Array.isArray(cms.aiQuickChips) && cms.aiQuickChips.length) {
    chipsWrap.innerHTML = cms.aiQuickChips.map(c =>
      `<button type="button" class="chip-btn" data-ai-preset="${escapeHtml(c.prompt || c.label)}">${escapeHtml(c.label)}</button>`
    ).join("");
    chipsWrap.querySelectorAll("[data-ai-preset]").forEach(chip => {
      chip.addEventListener("click", () => {
        const inp = document.getElementById("aiAskInput");
        if (inp) inp.value = chip.getAttribute("data-ai-preset") || "";
        runAiDirectorQuery();
      });
    });
  }

  const v = cms.visibility || {};
  document.getElementById("btnQuickTonight")?.classList.toggle("hidden", v.showTonightBtn === false);
  document.getElementById("btnQuickNotif")?.classList.toggle("hidden", v.showNotifBtn === false);
  document.getElementById("syncBadge")?.classList.toggle("hidden", v.showSyncBadge === false);
  document.querySelector(".swipe-hints")?.classList.add("hidden");
  document.querySelector(".swipe-actions")?.classList.add("hidden");
  document.querySelector(".ai-ask-box")?.classList.toggle("hidden", v.showAiBox === false);
  if (v.showContinueWatching === false) document.getElementById("continueWatchingSection")?.classList.add("hidden");
  document.getElementById("settingsCopyrightFooter")?.classList.toggle("hidden", v.showFooter === false);

  if (cms.authGate?.subtitle) { const s = document.querySelector("#authGate .auth-subtitle"); if (s) s.textContent = cms.authGate.subtitle; }
  if (cms.authGate?.loginBtn) { const b = document.querySelector("#btnGoogleLoginGate [data-i18n]"); if (b) b.textContent = cms.authGate.loginBtn; }
  if (cms.authGate?.localBtn) { const b = document.querySelector("#btnContinueLocal [data-i18n]"); if (b) b.textContent = cms.authGate.localBtn; }

  renderLegalCopyrightUI(lang);
  paintVisual(visual,lang);

}


// =========================================================================
// ✨ הדרכת החלקות אנימטיבית (מופיעה פעם אחת בהתחברות ראשונה עם Google)
// =========================================================================
const SWIPE_ONBOARD_STEPS = [
  {
    badge: "♥",
    badgeBg: "#10b981",
    title: "החלק ימינה ל-LIKE ♥",
    desc: "אהבת סרט או סדרה? החלק ימינה כדי לשמור למועדפים וללמד את מנוע ההמלצות את הטעם שלך.",
    hint: ""
  },
  {
    badge: "✕",
    badgeBg: "#f43f5e",
    title: "החלק שמאלה ל-NOPE ✕",
    desc: "לא מתאים לך? החלק שמאלה לדילוג — האתר ילמד פחות להציע לך סגנונות ותקופות שלא אהבת.",
    hint: ""
  },
  {
    badge: "👁️",
    badgeBg: "#0ea5e9",
    title: "החלק למעלה ל-WATCHED 👁️",
    desc: "כבר צפית? החלק למעלה! כל תוכן ב״נצפה״ נכנס אוטומטית למעקב ומתריע על סרטי המשך ופרקים חדשים.",
    hint: "🔔 מעקב אוטומטי מופעל מרגע הסימון כ״נצפה״"
  },
  {
    badge: "🚫",
    badgeBg: "#f59e0b",
    title: "החלק למטה ל-HIDE 🚫",
    desc: "רוצה שלא יופיע שוב לעולם? החלק למטה להסתרה קבועה מהפיד הראשי.",
    hint: ""
  },
  {
    badge: "▶",
    badgeBg: "#eab308",
    title: "לחיצה קצרה לפרטים מלאים 🎬",
    desc: "לחץ על הכרטיס לטריילר, דירוגים מכל האתרים, שחקנים, פרקים, קישורי צפייה ורשימות.",
    hint: "💻 במחשב אפשר גם להשתמש בחצים (← → ↑ ↓) ובמקש Enter"
  }
];

let swipeOnboardStepIdx = 0;
let swipeOnboardTimer = null;
let swipeOnboardEventsBound = false;

function stopSwipeOnboardTimer() {
  if (swipeOnboardTimer) {
    clearTimeout(swipeOnboardTimer);
    swipeOnboardTimer = null;
  }
}

function renderSwipeOnboardStep(idx, autoAdvance = false) {
  swipeOnboardStepIdx = Math.max(0, Math.min(SWIPE_ONBOARD_STEPS.length - 1, idx));
  const step = SWIPE_ONBOARD_STEPS[swipeOnboardStepIdx];
  const stage = document.getElementById("onboardStage");
  const badge = document.getElementById("onboardMockBadge");
  const titleEl = document.getElementById("onboardStepTitle");
  const descEl = document.getElementById("onboardStepDesc");
  const hintEl = document.getElementById("onboardStepHint");
  const prevBtn = document.getElementById("btnOnboardPrev");
  const nextBtn = document.getElementById("btnOnboardNext");

  if (stage) stage.setAttribute("data-step", String(swipeOnboardStepIdx));
  if (badge) {
    badge.textContent = step.badge;
    badge.style.background = step.badgeBg;
  }
  if (titleEl) titleEl.textContent = step.title;
  if (descEl) descEl.textContent = step.desc;
  if (hintEl) {
    if (step.hint) {
      hintEl.textContent = step.hint;
      hintEl.classList.remove("hidden");
    } else {
      hintEl.classList.add("hidden");
    }
  }
  if (prevBtn) prevBtn.disabled = swipeOnboardStepIdx === 0;
  if (nextBtn) {
    nextBtn.textContent = swipeOnboardStepIdx === SWIPE_ONBOARD_STEPS.length - 1
      ? "הבנתי, בוא נתחיל! 🚀"
      : "הבא ←";
  }
  document.querySelectorAll("[data-onboard-dot]").forEach(dot => {
    dot.classList.toggle("active", Number(dot.getAttribute("data-onboard-dot")) === swipeOnboardStepIdx);
  });

  stopSwipeOnboardTimer();
  if (autoAdvance && swipeOnboardStepIdx < SWIPE_ONBOARD_STEPS.length - 1) {
    swipeOnboardTimer = setTimeout(() => {
      const ov = document.getElementById("swipeOnboardingOverlay");
      if (ov && !ov.classList.contains("hidden")) {
        renderSwipeOnboardStep(swipeOnboardStepIdx + 1, true);
      }
    }, 3400);
  }
}

function bindSwipeOnboardingEvents() {
  if (swipeOnboardEventsBound) return;
  swipeOnboardEventsBound = true;

  document.getElementById("btnOnboardSkip")?.addEventListener("click", () => closeSwipeOnboarding(true));
  document.getElementById("btnOnboardPrev")?.addEventListener("click", () => renderSwipeOnboardStep(swipeOnboardStepIdx - 1, false));
  document.getElementById("btnOnboardNext")?.addEventListener("click", () => {
    if (swipeOnboardStepIdx >= SWIPE_ONBOARD_STEPS.length - 1) {
      closeSwipeOnboarding(true);
    } else {
      renderSwipeOnboardStep(swipeOnboardStepIdx + 1, false);
    }
  });
  document.querySelectorAll("[data-onboard-dot]").forEach(dot => {
    dot.addEventListener("click", () => {
      renderSwipeOnboardStep(Number(dot.getAttribute("data-onboard-dot")), false);
    });
  });
  document.getElementById("btnReplaySwipeGuide")?.addEventListener("click", () => {
    switchView("discover");
    openSwipeOnboarding({ force: true });
  });
  document.getElementById("swipeOnboardingOverlay")?.addEventListener("click", (e) => {
    if (e.target.id === "swipeOnboardingOverlay") closeSwipeOnboarding(true);
  });
}

function openSwipeOnboarding({ force = false } = {}) {
  bindSwipeOnboardingEvents();
  const ov = document.getElementById("swipeOnboardingOverlay");
  if (!ov) return;
  if (!force && localStorage.getItem(STORAGE_KEYS.SWIPE_ONBOARD_SEEN)) return;
  ov.classList.remove("hidden");
  renderSwipeOnboardStep(0, true);
}

function closeSwipeOnboarding(markSeen = true) {
  stopSwipeOnboardTimer();
  const ov = document.getElementById("swipeOnboardingOverlay");
  ov?.classList.add("hidden");
  if (markSeen) {
    safeStorageSet(STORAGE_KEYS.SWIPE_ONBOARD_SEEN, "1");
    if (state.user && state.isApproved) {
      scheduleUserProfileCloudSave();
    }
  }
}

function maybeShowSwipeOnboardingAfterLogin() {
  if (localStorage.getItem(STORAGE_KEYS.SWIPE_ONBOARD_SEEN)) return;
  setTimeout(() => {
    if (state.user && state.isApproved && !localStorage.getItem(STORAGE_KEYS.SWIPE_ONBOARD_SEEN)) {
      const authGate = document.getElementById("authGate");
      if (authGate && authGate.classList.contains("hidden")) {
        openSwipeOnboarding({ force: false });
      }
    }
  }, 450);
}

function initDiscoverKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    const onboardOv = document.getElementById("swipeOnboardingOverlay");
    if (onboardOv && !onboardOv.classList.contains("hidden")) {
      if (e.key === "Escape") { closeSwipeOnboarding(true); e.preventDefault(); }
      else if (e.key === "ArrowLeft" || e.key === "Enter") {
        if (swipeOnboardStepIdx >= SWIPE_ONBOARD_STEPS.length - 1) closeSwipeOnboarding(true);
        else renderSwipeOnboardStep(swipeOnboardStepIdx + 1, false);
        e.preventDefault();
      } else if (e.key === "ArrowRight") {
        renderSwipeOnboardStep(swipeOnboardStepIdx - 1, false);
        e.preventDefault();
      }
      return;
    }

    if (currentActiveView !== "discover") return;
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || document.activeElement?.isContentEditable) return;
    const anyModalOpen = ["authGate", "detailModalOverlay", "notifModalOverlay", "shareModalOverlay", "legalModalOverlay", "tonightModalOverlay"]
      .some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains("hidden");
      });
    if (anyModalOpen) return;

    if (e.key === "ArrowRight") { e.preventDefault(); commitSwipe("like"); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); commitSwipe("nope"); }
    else if (e.key === "ArrowUp") { e.preventDefault(); commitSwipe("watched"); }
    else if (e.key === "ArrowDown") { e.preventDefault(); commitSwipe("hide"); }
    else if (e.key === "Enter" && state.deck?.[0]) { e.preventDefault(); openDetailModal(state.deck[0]); }
  });
}

// הפעלה ראשית — חוזרת בדיוק למסך, ללשונית, לכרטיס ולגלילה שבהם עצרת!
(function boot() {
  const savedSession = loadSessionState();
  state.deckType = savedSession.deckType;
  state.activeLibraryCat = savedSession.libraryCat;
  state.adminFilter = savedSession.adminFilter;
  pendingRestoreScrollY = savedSession.scrollY || 0;

  registerServiceWorker();
  refreshSiteIconsNow();
  initAdShield();
  applyLanguage();
  bindEvents();
  populateSettingsInputs();
  initCopyrightAndLegal();
  initPersonalStudio();

  // שחזור סינון הפיד, לשונית הרשימות, חיפוש, מיון ולשונית האדמין
  document.querySelectorAll("[data-deck-type]").forEach(p => {
    p.classList.toggle("active", p.getAttribute("data-deck-type") === state.deckType);
  });
  document.querySelectorAll("#libraryCategoryTabs .cat-tab[data-cat]").forEach(tab => {
    tab.classList.toggle("active", tab.getAttribute("data-cat") === state.activeLibraryCat);
  });
  document.querySelectorAll("#adminFilterTabs [data-admin-filter]").forEach(tab => {
    tab.classList.toggle("active", tab.getAttribute("data-admin-filter") === state.adminFilter);
  });
  const libSearchEl = document.getElementById("librarySearchInput");
  if (libSearchEl && savedSession.librarySearch) libSearchEl.value = savedSession.librarySearch;
  const libSortEl = document.getElementById("librarySortSelect");
  if (libSortEl && savedSession.librarySort) libSortEl.value = savedSession.librarySort;

  // שחזור הכרטיס שעליו עצרת בפיד "גלה" (אם עדיין לא סומן)
  if (savedSession.topCard && savedSession.topCard.id && savedSession.topCard.media_type) {
    const tk = itemKey(savedSession.topCard.media_type, savedSession.topCard.id);
    if (!state.library[tk] && (state.deckType === "all" || savedSession.topCard.media_type === state.deckType)) {
      state.deck.unshift({ ...savedSession.topCard, key: tk, enriched: true });
    }
  }

  // קיצור דרך ממסך הבית (#library / #search) מקבל עדיפות חד-פעמית ומתנקה כדי שרענון הבא יישאר במקום
  const hashView = (location.hash || "").replace("#", "");
  const isShortcutLaunch = ["discover", "library", "recs", "search", "stats", "account"].includes(hashView);
  const startView = isShortcutLaunch ? hashView : savedSession.view;
  if (isShortcutLaunch) {
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch {}
  }

  navViewStack = startView === "discover" ? ["discover"] : ["discover", startView];
  currentActiveView = startView;
  initAppBackNavigation();
  bindSwipeOnboardingEvents();
  initDiscoverKeyboardShortcuts();

  // סנכרון אוטומטי מיד כשחוזרים לאפליקציה בטלפון
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.user && state.isApproved && navigator.onLine) {
      flushPendingSync(state.user.uid, false);
      if (!state.unsubSnapshot) startRealtimeSync(state.user.uid);
    }
  });

  ensureWatchedTrackingMigration();
  const hasCloud = initFirebaseIfConfigured();
  // Returning signed-in users (AUTH_KNOWN) and local-mode users (LOCAL_BYPASS) enter the app immediately with zero splash delay.
  // First-time / signed-out visitors see the authGate welcome screen (with app info, copyright notice & Google login).
  if (hasCloud && !localStorage.getItem(STORAGE_KEYS.LOCAL_BYPASS) && !localStorage.getItem(STORAGE_KEYS.AUTH_KNOWN)) {
    document.getElementById("authGate").classList.remove("hidden");
  } else {
    document.getElementById("authGate").classList.add("hidden");
  }

  switchView(startView, { skipSave: !isShortcutLaunch, preserveScroll: !isShortcutLaunch });
  if (startView === "discover") renderDeck();
  refillDeckIfNeeded();
  purgeLegacyTrackAlerts();
  updateNotifBellBadge();

  // אם הייתה פתוחה בועת סרט/סדרה בזמן הרענון — פותח אותה מחדש אוטומטית
  if (!isShortcutLaunch && savedSession.openModalItem?.id && savedSession.openModalItem?.media_type) {
    setTimeout(() => openDetailModal(savedSession.openModalItem, { fromRestore: true }), 120);
  }

  // בדיקת מעקב לא מתחרה עם ההחלקות הראשונות: אחרי שהמסך נרגע ובזמן פנוי.
  setTimeout(() => runWhenIdle(() => checkNewEpisodeNotifications(false), 8000), 20000);
})();
