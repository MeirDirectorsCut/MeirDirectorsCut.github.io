import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, memoryLocalCache,
  doc, setDoc, deleteDoc, getDoc, getDocFromServer, getDocs, getDocsFromServer, collection, onSnapshot,
  terminate, clearIndexedDbPersistence
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// =========================================================================
// ☁️ הגדרות Firebase לפרויקט החדש של Meir Director's Cut
// החלף את הערכים כאן לאחר יצירת הפרויקט החדש לפי המדריך,
// או הזן אותם ישירות במסך "חשבון" באפליקציה.
// =========================================================================
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDFCsC4xvo0BAo_5dFVAi5UML8tOE4WBj4",
  authDomain: "meirdirectorscut.firebaseapp.com",
  projectId: "meirdirectorscut",
  storageBucket: "meirdirectorscut.firebasestorage.app",
  messagingSenderId: "67021846339",
  appId: "1:67021846339:web:d473c9a7cd1cc76639e1f6"
};

// כתובות מנהל (עוברות אישור אוטומטי גם מול חוקי Firestore)
const ADMIN_EMAILS = [
  "meirhadad74@gmail.com",
  "meirhadad75@gmail.com"
];

const TMDB_IMG = "https://image.tmdb.org/t/p/";
const STORAGE_KEYS = {
  LIBRARY: "mdc_library_v1",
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
  CMS: "mdc_cms_config_v1"
};

const IS_SAFE_MODE = new URLSearchParams(location.search).get("safemode") === "1";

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
    showSwipeHints: true,
    showSwipeActions: true,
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

function loadLocalCms() {
  try { return mergeCmsConfig(JSON.parse(localStorage.getItem(STORAGE_KEYS.CMS) || "{}")); }
  catch { return mergeCmsConfig({}); }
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
    notificationsTitle: "🔔 התראות פרקים חדשים",
    notificationsDesc: "קבל התראה לטלפון/דפדפן ברגע שיוצא פרק חדש בסדרות שסימנת כ-LIKE או WATCHED.",
    enableNotifications: "הפעל התראות",
    testNotification: "בדוק התראה עכשיו",
    apiKeysTitle: "🔑 מפתחות API והגדרות (מסונכרן לענן)",
    apiKeysDesc: "כל המפתחות, ההגדרות וההיסטוריה נשמרים בצורה מאובטחת ומבודדת בחשבון ה-Google שלך ומסתנכרנים אוטומטית בין כל המכשירים.",
    firebaseConfigLabel: "הגדרות Firebase Config (JSON — אופציונלי אם כבר הוטמע ב-app.js)",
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
    notificationsDesc: "Get notified as soon as a new episode airs for shows in your LIKE or WATCHED lists.",
    enableNotifications: "Enable Alerts",
    testNotification: "Test Alert Now",
    apiKeysTitle: "🔑 API Keys & Settings (Cloud Synced)",
    apiKeysDesc: "All API keys, preferences, and feed history are securely stored in your private Google Cloud account and synced across all devices.",
    firebaseConfigLabel: "Firebase Config (JSON — optional if already embedded in app.js)",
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
  // Full CMS State
  cms: loadLocalCms(),
  cmsDraft: null,
  cmsStudioTab: "identity",
  cmsStudioDirty: false,
  unsubCms: null,
  liveEditMode: false,
  clickTextEditEnabled: true,
  liveEditSession: null,
  liveSessionSnapshot: null,
  liveSessionDirty: false,
  lastJsonRollback: null,
  lastCustomHtmlTop: null,
  lastCustomHtmlBottom: null,
  lastCustomJs: ""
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
    firebaseConfig: localSet.firebaseConfig || cloudSet.firebaseConfig || null,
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

function scheduleUiRefresh() {
  if (state.uiRefreshScheduled) return;
  state.uiRefreshScheduled = true;
  requestAnimationFrame(() => {
    state.uiRefreshScheduled = false;
    renderLibrary();
    renderStats();
  });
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
    tracked: Boolean(it.tracked),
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

function saveLocalLibrary() {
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
    el.style.transform = `translate3d(${dx}px, 0, 0)`;
    el.style.opacity = String(Math.max(0.12, 1 - Math.abs(dx) / 180));
  });

  const finish = (e) => {
    if (!active) return;
    active = false;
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
  const lang = state.settings.lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const k = el.getAttribute("data-i18n-placeholder");
    if (I18N[lang][k]) el.placeholder = I18N[lang][k];
  });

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
  badge.className = `sync-badge ${mode}`;
  if (mode === "synced") {
    badge.textContent = pending > 0 ? `🔄 מסנכרן (${pending})...` : t("syncSynced");
  } else if (mode === "pending") {
    if (!navigator.onLine && state.user) {
      badge.textContent = pending > 0 ? `🟡 אופליין • ${pending} יסונכרנו` : "🟡 מצב אופליין";
    } else {
      badge.textContent = t("syncPending");
    }
  } else if (mode === "error") {
    badge.textContent = t("syncError");
  } else {
    badge.textContent = pending > 0 ? `${t("syncLocal")} • ${pending} ממתינים` : t("syncLocal");
  }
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

function parseFirebaseConfigInput(rawText) {
  const text = (rawText || "").trim();
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("לא נמצא אובייקט הגדרות תקין בתוך הטקסט");
  }
  let objStr = text.slice(start, end + 1)
    .replace(/\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(['"])?([a-zA-Z0-9_]+)\1\s*:/g, '"$2":')
    .replace(/'([^']*)'/g, '"$1"')
    .replace(/,\s*}/g, "}");
  const parsed = JSON.parse(objStr);
  if (!parsed.apiKey || !parsed.authDomain || !parsed.projectId) {
    throw new Error("חסרים שדות חובה (apiKey, authDomain, projectId)");
  }
  return parsed;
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
          experimentalForceLongPolling: true
        });
      } catch {
        state.db = initializeFirestore(state.fbApp, {
          localCache: memoryLocalCache(),
          experimentalForceLongPolling: true
        });
      }

      subscribeCmsFromCloud();

      getRedirectResult(state.auth).catch((err) => {
        console.error("Google redirect login error:", err);
        showToast(`שגיאה בהתחברות Google: ${err.code || err.message}`, "error");
      });

      onAuthStateChanged(state.auth, async (user) => {
        state.user = user;
        updateHeaderAvatar();
        updateCmsAdminVisibility();
        if (user) {
          await handleSignedInUser(user);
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
  const isAdmin = ADMIN_EMAILS.includes(email);

  try {
    const accessRef = doc(state.db, "allowedUsers", email);

    if (isAdmin) {
      // מנהל מאושר מיידית — מתחילים סנכרון חי באפס המתנה בלי להיתקע על כתיבות מקדימות!
      state.isApproved = true;
      safeStorageSet(STORAGE_KEYS.ADMIN_KNOWN, "1");
      closeLegalModal({ skipHistoryBack: true });
      document.getElementById("authGate").classList.add("hidden");
      updateCmsAdminVisibility();
      renderAccountCard();
      updateSyncBadge("synced");

      state.cloudInitialLoaded = false;
      state.profileLoadedFromCloud = false;
      startAdminUsersListener();

      // 1) מושכים קודם פרופיל+מפתחות ורשימות במקביל (לפני כל כתיבה לענן — כך מפתחות לעולם לא נדרסים!)
      await Promise.all([
        setDoc(accessRef, {
          email,
          uid: user.uid,
          displayName: user.displayName || "",
          photoURL: user.photoURL || "",
          status: "approved",
          updatedAt: new Date().toISOString()
        }, { merge: true }).catch(() => {}),
        syncUserProfileWithCloud(user.uid),
        pullAllMediaFromServer(user.uid, false)
      ]);
      // 2) רק לאחר שהמפתחות והספרייה נמשכו מהענן — מפעילים סנכרון חי ודוחפים שינויים מקומיים
      startRealtimeSync(user.uid);
      await flushPendingSync(user.uid);
      return;
    }

    document.getElementById("adminUsersPanel")?.classList.add("hidden");
    let accessSnap;
    try {
      accessSnap = navigator.onLine ? await getDocFromServer(accessRef) : await getDoc(accessRef);
    } catch {
      accessSnap = await getDoc(accessRef);
    }
    const status = accessSnap.exists() ? accessSnap.data().status : null;

    if (status === "approved") {
      state.isApproved = true;
      document.getElementById("authGate").classList.add("hidden");
      document.getElementById("btnGateSignOut")?.classList.add("hidden");
      document.getElementById("btnGoogleLoginGate")?.classList.remove("hidden");
      renderAccountCard();
      updateSyncBadge("synced");

      state.cloudInitialLoaded = false;
      state.profileLoadedFromCloud = false;
      watchOwnAccessStatus(user);

      await Promise.all([
        setDoc(accessRef, {
          uid: user.uid,
          displayName: user.displayName || "",
          photoURL: user.photoURL || "",
          status: "approved",
          updatedAt: new Date().toISOString()
        }, { merge: true }).catch(() => {}),
        syncUserProfileWithCloud(user.uid),
        pullAllMediaFromServer(user.uid, false)
      ]);
      startRealtimeSync(user.uid);
      await flushPendingSync(user.uid);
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
    showToast("שגיאת הרשאה בענן — ודא שחוקי firestore.rules פורסמו", "error");
    renderAccountCard();
  }
}

function buildUserProfilePayload() {
  let notifiedEps = {};
  let dismissedNotifs = {};
  try {
    notifiedEps = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFIED_EPS) || "{}");
  } catch { notifiedEps = {}; }
  try {
    dismissedNotifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.DISMISSED_NOTIFS) || "{}");
  } catch { dismissedNotifs = {}; }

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
      firebaseConfig: state.settings.firebaseConfig || null,
      updatedAt: state.settings.updatedAt || new Date().toISOString()
    },
    feedMemory: {
      discoverPage: state.discoverPage || 1,
      seenKeys: Array.from(state.seenKeys).slice(-2500),
      usedSeedKeys: Array.from(state.usedSeedKeys).slice(-300)
    },
    notifiedEps,
    dismissedNotifs,
    updatedAt: new Date().toISOString()
  });
}

async function fetchUserProfileViaRestApi(uid) {
  if (!state.user || !navigator.onLine) return null;
  const cfg = getActiveFirebaseConfig();
  if (!cfg?.projectId) return null;
  try {
    const token = await state.user.getIdToken();
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    let res;
    try {
      res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 404) return { exists: false, data: {} };
    if (!res.ok) return null;
    const json = await res.json();
    const data = firestoreValueToJs({ mapValue: { fields: json.fields || {} } }) || {};
    return { exists: true, data };
  } catch {
    return null;
  }
}

async function saveUserProfileToCloud(showErrorToast = false, forceExplicit = false) {
  if (!state.user || !state.isApproved || !state.db || !navigator.onLine) return false;
  // הגנת ברזל: לעולם לא כותבים הגדרות לענן לפני שהפרופיל הקיים נמשך ממנו (מונע מחיקת מפתחות!)
  if (!state.profileLoadedFromCloud && !forceExplicit) return false;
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
  const cloudSettings = cloudData.settings || {};

  // מיזוג בטוח שמשמר מפתחות לא-ריקים משני הצדדים ולעולם לא דורס מפתח במחרוזת ריקה!
  const mergedSettings = mergeSettingsPreserveKeys(state.settings, cloudSettings);
  const localHadNewerKeys = ["tmdbKey", "mdblistKey", "omdbKey", "geminiKey"].some(
    k => (mergedSettings[k] || "") !== (cloudSettings[k] || "")
  );

  state.settings = mergedSettings;
  state.profileLoadedFromCloud = true;
  saveSettingsToLocal(false);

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
  updateNotifBellBadge();
  // כותב חזרה לענן רק אם באמת יש מידע חדש/חסר בענן
  if (!cloudExists || localHadNewerKeys || (state.settings.updatedAt > (cloudSettings.updatedAt || ""))) {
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
async function pullMediaViaRestApi(uid) {
  if (!state.user || !navigator.onLine) return null;
  const cfg = getActiveFirebaseConfig();
  if (!cfg?.projectId) return null;

  const token = await state.user.getIdToken();
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}/media`;
  const allDocs = [];
  let pageToken = "";

  for (let pageIdx = 0; pageIdx < 12; pageIdx++) {
    const url = `${baseUrl}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    let res;
    try {
      res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }

    if (res.status === 403) {
      const err = new Error("permission-denied");
      err.code = "permission-denied";
      throw err;
    }
    if (!res.ok) return null;

    const json = await res.json();
    (json.documents || []).forEach(docObj => {
      const key = (docObj.name || "").split("/").pop();
      const data = firestoreValueToJs({ mapValue: { fields: docObj.fields || {} } }) || {};
      if (key) {
        if (!data.key) data.key = key;
        allDocs.push({ key, data, removed: false });
      }
    });

    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }
  return allDocs;
}

async function pullAllMediaFromServer(uid, forceRender = true) {
  if (!uid || !state.db) return 0;
  state.isCloudSyncingMedia = true;
  if (Object.keys(state.library).length === 0) renderLibrary();

  try {
    // 1) ניסיון ראשון מהיר במיוחד דרך REST API ישיר
    const restDocs = await pullMediaViaRestApi(uid).catch(err => {
      if (err?.code === "permission-denied") throw err;
      return null;
    });

    if (Array.isArray(restDocs)) {
      state.isCloudSyncingMedia = false;
      applyCloudMediaSnapshot(restDocs, true, true);
      return restDocs.length;
    }

    // 2) גיבוי אוטומטי דרך Firestore SDK (כולל תמיכה במצב אופליין)
    const colRef = collection(state.db, "users", uid, "media");
    let snap;
    try {
      snap = navigator.onLine ? await getDocsFromServer(colRef) : await getDocs(colRef);
    } catch {
      snap = await getDocs(colRef);
    }
    const fullDocs = snap.docs.map(d => ({ key: d.id, data: d.data(), removed: false }));
    state.isCloudSyncingMedia = false;
    applyCloudMediaSnapshot(fullDocs, true, true);
    return fullDocs.length;
  } catch (err) {
    console.error("Direct server pull failed:", err);
    state.isCloudSyncingMedia = false;
    updateSyncBadge("error");
    if (err?.code === "permission-denied") {
      showToast("🚫 חסומה גישה ל-Firestore: פרסם את firestore.rules המעודכן וודא שהמייל שלך מאושר", "error");
    }
    if (forceRender) { renderLibrary(); renderStats(); }
    return 0;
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
    if (cloudSettings.updatedAt && cloudSettings.updatedAt > (state.settings.updatedAt || "")) {
      const prevTmdb = state.settings.tmdbKey || "";
      const prevLang = state.settings.lang || "he";
      state.settings = mergeSettingsPreserveKeys(state.settings, cloudSettings);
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
  const cleanEntry = sanitizeForFirestore({
    ...entry,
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
  if (!uid || !state.db || !navigator.onLine || state.isFlushingSync) return 0;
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
        try {
          await deleteDoc(doc(state.db, "users", uid, "media", k));
          delete state.syncQueue.deletes[k];
          syncedCount++;
        } catch (e) { console.warn("Retry delete skipped:", k, e); }
      }));
    }

    for (let i = 0; i < upsertKeys.length; i += chunkSize) {
      await Promise.all(upsertKeys.slice(i, i + chunkSize).map(async (k) => {
        const entry = state.library[k];
        if (!entry) { delete state.syncQueue.upserts[k]; return; }
        try {
          const clean = sanitizeForFirestore({
            ...entry,
            createdAt: entry.createdAt || new Date().toISOString(),
            updatedAt: entry.updatedAt || new Date().toISOString()
          });
          await setDoc(doc(state.db, "users", uid, "media", k), clean, { merge: true });
          delete state.syncQueue.upserts[k];
          syncedCount++;
        } catch (e) { console.warn("Retry upsert skipped:", k, e); }
      }));
    }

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
  return Boolean(state.user && ADMIN_EMAILS.includes((state.user.email || "").toLowerCase()));
}

function watchOwnAccessStatus(user) {
  if (state.unsubSelfAccess) state.unsubSelfAccess();
  const email = (user.email || "").toLowerCase();
  if (!email || ADMIN_EMAILS.includes(email)) return;

  state.unsubSelfAccess = onSnapshot(doc(state.db, "allowedUsers", email), (snap) => {
    const newStatus = snap.exists() ? snap.data().status : null;
    if (newStatus === "approved" && !state.isApproved) {
      showToast("🎉 החשבון שלך אושר על ידי המנהל! מתחבר לענן...", "success");
      handleSignedInUser(user);
    } else if (newStatus !== "approved" && state.isApproved) {
      state.isApproved = false;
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
    const isAdminRow = ADMIN_EMAILS.includes(email);
    const statusBadge = u.status === "approved"
      ? `<span class="badge badge-ongoing">🟢 מאושר</span>`
      : u.status === "rejected"
        ? `<span class="badge" style="border-color:#f43f5e;color:#fda4af;">🔴 חסום</span>`
        : `<span class="badge badge-next-ep">🟡 ממתין לאישור</span>`;
    const dateStr = (u.requestedAt || u.updatedAt || "").slice(0, 10);

    return `
      <div class="admin-user-row">
        <div class="admin-user-info">
          <img src="${u.photoURL || "./icon.svg"}" alt="User" />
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
  if (!email) return;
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
  if (!email || ADMIN_EMAILS.includes(email)) return;
  try {
    await deleteDoc(doc(state.db, "allowedUsers", email));
    showToast(`נמחק מרשימת המשתמשים: ${email}`, "info");
  } catch (err) {
    showToast(`שגיאה במחיקה: ${err.code || err.message}`, "error");
  }
}

async function signInWithGoogle() {
  if (!getActiveFirebaseConfig()) {
    switchView("account");
    document.getElementById("authGate").classList.add("hidden");
    const fbBox = document.getElementById("inputFirebaseJson");
    if (fbBox) {
      fbBox.scrollIntoView({ behavior: "smooth", block: "center" });
      fbBox.focus();
      fbBox.classList.add("input-highlight");
      setTimeout(() => fbBox.classList.remove("input-highlight"), 3500);
    }
    showToast("הדבק כאן את ה-Firebase Config מ-Firebase Console ולחץ 'שמור הגדרות'", "info");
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
      showToast("החלון הקופץ נחסם — מעביר להתחברות מלאה בדף...", "info");
      await signInWithRedirect(state.auth, provider);
      return;
    }
    if (err.code === "auth/unauthorized-domain") {
      showToast(`הדומיין ${location.hostname} לא מאושר! הוסף אותו ב-Firebase -> Authentication -> Settings -> Authorized domains`, "error");
    } else if (err.code === "auth/operation-not-allowed") {
      showToast("התחברות Google לא מופעלת ב-Firebase! הפעל אותה ב-Authentication -> Sign-in method", "error");
    } else if (err.code === "auth/invalid-api-key") {
      showToast("מפתח ה-apiKey ב-Firebase Config שגוי — הדבק מחדש מ-Firebase Console", "error");
    } else if (err.code !== "auth/popup-closed-by-user") {
      showToast(`שגיאה בהתחברות: ${err.code || err.message}`, "error");
    }
  }
}

async function signOutAndClean() {
  if (!state.auth) return;
  try {
    if (state.isApproved && state.user) {
      await flushPendingSync(state.user.uid, false);
      await saveUserProfileToCloud(false);
    }
   if (state.unsubSnapshot) { state.unsubSnapshot(); state.unsubSnapshot = null; }
    if (state.unsubUserDoc) { state.unsubUserDoc(); state.unsubUserDoc = null; }
    if (state.unsubAdminUsers) { state.unsubAdminUsers(); state.unsubAdminUsers = null; }
    if (state.unsubSelfAccess) { state.unsubSelfAccess(); state.unsubSelfAccess = null; }
    if (state.unsubPublicMedia) { state.unsubPublicMedia(); state.unsubPublicMedia = null; }
    await signOut(state.auth);
    if (state.isApproved) {
      localStorage.removeItem(STORAGE_KEYS.LIBRARY);
      localStorage.removeItem(STORAGE_KEYS.FEED_MEMORY);
      localStorage.removeItem(STORAGE_KEYS.NOTIFIED_EPS);
      localStorage.removeItem(STORAGE_KEYS.DISMISSED_NOTIFS);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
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

async function tmdbFetch(path, params = {}) {
  const key = state.settings.tmdbKey.trim();
  if (!key) return null;
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set("api_key", key);
  if (!params.language) url.searchParams.set("language", tmdbLang());
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  });
  const urlStr = url.toString();
  const cached = cacheGet(apiMemCache, urlStr);
  if (cached) return cached;

  const res = await fetch(urlStr);
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  const data = await res.json();
  cacheSet(apiMemCache, urlStr, data, 300);
  return data;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 2200) {
  const isGet = !options.method || options.method.toUpperCase() === "GET";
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
    const src = (r.source || "").toLowerCase();
    const val = r.value ?? r.score;
    if (val === null || val === undefined || val === "" || val === 0) return;
    if (src === "imdb") {
      out.imdb = String(val);
      if (r.url) out.imdbUrl = normalizeMdbUrl("https://www.imdb.com", r.url);
    } else if (src === "tomatoes") {
      out.rt = String(val).endsWith("%") ? String(val) : `${val}%`;
      if (r.url) out.rtUrl = normalizeMdbUrl("https://www.rottentomatoes.com", r.url);
    } else if (src === "tomatoesaudience" || src === "popcorn") {
      out.rta = String(val).endsWith("%") ? String(val) : `${val}%`;
      if (r.url && !out.rtUrl) out.rtUrl = normalizeMdbUrl("https://www.rottentomatoes.com", r.url);
    } else if (src === "metacritic") {
      out.mc = String(val);
      if (r.url) out.mcUrl = normalizeMdbUrl("https://www.metacritic.com", r.url);
    } else if (src === "letterboxd") {
      out.lb = String(val);
      if (r.url) out.lbUrl = normalizeMdbUrl("https://letterboxd.com", r.url);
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

function computeUnifiedScore(ratings = {}) {
  const entries = [
    { val: parseFloat(ratings.imdb) * 10, w: 1.4, ok: Boolean(ratings.imdb) },
    { val: parseFloat(ratings.rt), w: 1.1, ok: Boolean(ratings.rt) },
    { val: parseFloat(ratings.rta), w: 1.0, ok: Boolean(ratings.rta) },
    { val: parseFloat(ratings.mc), w: 1.0, ok: Boolean(ratings.mc) },
    { val: parseFloat(ratings.lb) * 20, w: 1.2, ok: Boolean(ratings.lb) },
    { val: parseFloat(ratings.trakt), w: 0.9, ok: Boolean(ratings.trakt) },
    { val: parseFloat(ratings.mal) * 10, w: 1.3, ok: Boolean(ratings.mal) },
    { val: parseFloat(ratings.tmdb) * 10, w: 0.85, ok: Boolean(ratings.tmdb) }
  ].filter(e => e.ok && Number.isFinite(e.val) && e.val > 0);

  if (entries.length === 0) return null;
  const wSum = entries.reduce((s, e) => s + e.val * e.w, 0);
  const wTotal = entries.reduce((s, e) => s + e.w, 0);
  return { score: Math.min(100, Math.round(wSum / wTotal)), sources: entries.length };
}

function renderRatingsChipsHtml(item) {
  const r = item.ratings || {};
  const unifiedObj = r.unified ? { score: r.unified, sources: r.sourcesCount || 1 } : computeUnifiedScore(r);
  const makeLink = (src, cls, label, tip) =>
    `<a class="rating-chip ${cls}" href="${escapeHtml(getRatingSourceUrl(src, item))}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(tip)}">${label}</a>`;

  return [
    unifiedObj ? makeLink("unified", "rating-unified", `🏆 ${unifiedObj.score}/100`, `ציון משוקלל מ-${unifiedObj.sources} מקורות — לחץ לפתיחה`) : "",
    r.tmdb ? makeLink("tmdb", "rating-tmdb", `TMDB ⭐ ${r.tmdb}`, "פתח ב-TMDB") : "",
    r.imdb ? makeLink("imdb", "rating-imdb", `IMDb ${r.imdb}`, "פתח ב-IMDb") : "",
    r.rt ? makeLink("rt", "rating-rt", `🍅 ${r.rt}`, "פתח ב-Rotten Tomatoes") : "",
    r.rta ? makeLink("rta", "rating-rta", `🍿 ${r.rta}`, "ציון קהל ב-Rotten Tomatoes") : "",
    r.mc ? makeLink("mc", "rating-mc", `MC ${r.mc}`, "פתח ב-Metacritic") : "",
    r.lb ? makeLink("lb", "rating-lb", `LB ${r.lb}`, "פתח ב-Letterboxd") : "",
    r.trakt ? makeLink("trakt", "rating-trakt", `Trakt ${r.trakt}`, "פתח ב-Trakt") : "",
    r.mal ? makeLink("mal", "rating-mal", `MAL ${r.mal}`, "פתח ב-MyAnimeList") : ""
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
      <a class="btn btn-sm btn-yt-open" href="${escapeHtml(ytUrl)}" target="_blank" rel="noopener noreferrer">▶️ ${activeYtKey ? "פתח ב-YouTube" : "חפש ב-YouTube"} ↗</a>
      <button id="btnTrailerGeoBypass" type="button" class="btn btn-sm btn-geo-bypass" title="מפעיל טריילר ישיר משרת ארה״ב או מקור בינלאומי שאינו חסום במדינה">🌍 עוקף חסימת מדינה</button>
    </div>
    <div class="trailer-bar-group">
      ${!isOnYoutube && hasYoutube ? `<button id="btnTrailerBackYt" type="button" class="btn btn-sm btn-accent">↩️ חזור ל-YouTube</button>` : ""}
      ${hasYoutube ? `<button id="btnTrailerNextSource" type="button" class="btn btn-sm btn-glass">🔄 סרטון אחר${ytCountTag}</button>` : ""}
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

  // עוקף חסימת מדינה — מפעיל מיד את הפלטפורמה הישירה הזמינה הראשונה (Apple US / AnimeThemes / Archive / PeerTube / Vimeo)
  document.getElementById("btnTrailerGeoBypass")?.addEventListener("click", async () => {
    const container = document.getElementById("modalTrailerContainer");
    if (!container) return;
    setBtnBusy("btnTrailerGeoBypass", true, "עוקף חסימה...");
    try {
      await expandYoutubeQueue(item);
      await expandNonYoutubePlatforms(item);
      if (state.currentModalItem?.key !== item.key || !document.body.contains(container)) return;

      const videoAltIdx = modalVideoState.altQueue.findIndex(x => x.kind !== "scenes");
      if (videoAltIdx !== -1) {
        playAltPlatformAt(container, item, videoAltIdx);
        showToast(`🌍 הופעל מקור פתוח ללא חסימת מדינה: ${modalVideoState.altQueue[videoAltIdx].label}`, "success");
        return;
      }

      if (modalVideoState.ytQueue.length > 1) {
        const nextYt = (modalVideoState.ytIdx + 1) % modalVideoState.ytQueue.length;
        playYoutubeAt(container, item, nextYt);
        showToast("🌍 הוחלף לטריילר/טיזר בינלאומי חלופי", "success");
        return;
      }

      playAltPlatformAt(container, item, modalVideoState.altQueue.length - 1);
      showToast("לא נמצא טריילר פתוח בפלטפורמות אחרות — מוצגת הצצת סצנות מהכותר", "info");
    } finally {
      setBtnBusy("btnTrailerGeoBypass", false);
    }
  });
}

const ADFREE_PIPED_APIS = ["https://pipedapi.kavin.rocks", "https://api.piped.private.coffee", "https://pipedapi.adminforge.de"];
const ADFREE_INVIDIOUS_APIS = ["https://inv.nadeko.net", "https://invidious.nerdvpn.de", "https://yewtu.be"];
const adFreeTrailerCache = new Map();

async function fetchAdFreeYoutubeStream(videoId) {
  if (!videoId || !navigator.onLine) return null;
  if (adFreeTrailerCache.has(videoId)) return adFreeTrailerCache.get(videoId);

  const pipedTasks = ADFREE_PIPED_APIS.map(async (base) => {
    const data = await fetchJsonWithTimeout(`${base}/streams/${encodeURIComponent(videoId)}`, {}, 2600);
    const streams = (data?.videoStreams || []).filter(s => !s.videoOnly && s.url && /mp4|webm/i.test(s.mimeType || ""));
    streams.sort((a, b) => (parseInt(b.quality) || 0) - (parseInt(a.quality) || 0));
    const best = streams.find(s => (parseInt(s.quality) || 0) <= 720) || streams[0];
    if (!best?.url) throw new Error("no piped");
    return { streamUrl: best.url, poster: data?.thumbnailUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` };
  });

  const invTasks = ADFREE_INVIDIOUS_APIS.map(async (base) => {
    const data = await fetchJsonWithTimeout(`${base}/api/v1/videos/${encodeURIComponent(videoId)}?fields=formatStreams`, {}, 2600);
    const streams = (data?.formatStreams || []).filter(s => s.url && /mp4|webm/i.test(s.type || ""));
    streams.sort((a, b) => (parseInt(b.qualityLabel) || 0) - (parseInt(a.qualityLabel) || 0));
    const best = streams.find(s => (parseInt(s.qualityLabel) || 0) <= 720) || streams[0];
    if (!best?.url) throw new Error("no inv");
    return { streamUrl: best.url, poster: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` };
  });

  try {
    const winner = await Promise.any([...pipedTasks, ...invTasks]);
    adFreeTrailerCache.set(videoId, winner);
    return winner;
  } catch {
    return null;
  }
}

function mountYoutubeIframe(container, videoKey, item = null) {
  if (!container || !videoKey) return;
  const activeItem = item || state.currentModalItem;
  const originParam = location.origin && location.origin.startsWith("http")
    ? `&origin=${encodeURIComponent(location.origin)}`
    : "";
  const noCookieUrl = `https://www.youtube-nocookie.com/embed/${escapeHtml(videoKey)}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&enablejsapi=1${originParam}`;

  const renderEmbed = () => {
    container.innerHTML = `<iframe src="${noCookieUrl}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  };

  const wantAdFree = state.settings.adBlockEnabled !== false && state.cms?.videoAdBlockMode !== "nocookie";
  if (wantAdFree) {
    const bgUrl = activeItem ? posterUrl(activeItem.backdrop_path || activeItem.poster_path, "w780") : "";
    container.innerHTML = `<div class="trailer-fallback" style="background-image:linear-gradient(to top,#090d16,rgba(9,13,22,0.5)),url('${bgUrl}')">${renderInlineLoader("🛡️ טוען זרם טריילר נקי ללא פרסומות...")}</div>`;
    fetchAdFreeYoutubeStream(videoKey).then(stream => {
      if (!document.body.contains(container) || modalVideoState.itemKey !== activeItem?.key || modalVideoState.activeMode !== "youtube" || modalVideoState.ytQueue[modalVideoState.ytIdx]?.key !== videoKey) return;
      if (stream?.streamUrl) {
        container.innerHTML = `<video id="adFreeYtVideo" controls autoplay playsinline poster="${escapeHtml(stream.poster)}"><source src="${escapeHtml(stream.streamUrl)}" type="video/mp4" /></video>`;
        const vEl = container.querySelector("#adFreeYtVideo");
        vEl?.addEventListener("error", renderEmbed, { once: true });
        vEl?.querySelector("source")?.addEventListener("error", renderEmbed, { once: true });
        vEl?.play?.().catch(() => {});
        recordAdBlocked(1);
      } else {
        renderEmbed();
      }
    });
  } else {
    renderEmbed();
  }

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
    const initialEnTitle = (
      (detail.original_language === "en" ? (detail.original_title || detail.original_name) : "") ||
      enTrans.title || enTrans.name || ""
    ).trim();

    let enFallback = null;
    const localizedTrailer = pickBestTrailer(detail.videos?.results || []);
    if (!localizedTrailer || !detail.overview || !initialEnTitle) {
      enFallback = await tmdbFetch(`/${type}/${raw.id}`, {
        language: "en-US",
        append_to_response: "videos"
      }).catch(() => null);
    }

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

    const [mdblist, omdb, tvMazeNext, malData, finalOverview, directLinks] = await Promise.all([
      fetchMdbListRatings(type, detail.id, imdbId),
      state.settings.mdblistKey.trim() ? Promise.resolve(null) : fetchOmdbRatings(imdbId),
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
      imdb: mdblist?.imdb || omdb?.imdb || "",
      imdbId: finalImdbId,
      imdbUrl: mdblist?.imdbUrl || "",
      rt: mdblist?.rt || omdb?.rt || "",
      rtUrl: mdblist?.rtUrl || "",
      rta: mdblist?.rta || "",
      mc: mdblist?.mc || omdb?.mc || "",
      mcUrl: mdblist?.mcUrl || "",
      lb: mdblist?.lb || "",
      lbUrl: mdblist?.lbUrl || "",
      trakt: mdblist?.trakt || "",
      traktId: mdblist?.traktId || "",
      traktUrl: mdblist?.traktUrl || "",
      mal: malData?.score || "",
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
  let likedRatingSum = 0, likedRatingCount = 0;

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

    if (weight > 0) {
      positiveItems.push({ ...item, _prefWeight: weight });
      const yr = Number(item.release_year);
      if (yr >= 1970 && yr <= 2030) positiveYears.push(yr);
      if (item.vote_average > 0) { likedRatingSum += Number(item.vote_average); likedRatingCount++; }
      (item.cast || []).slice(0, 5).forEach(c => {
        if (c.id) castScores[c.id] = (castScores[c.id] || 0) + weight;
      });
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

  // חישוב חכם של העשור המינימלי לפי ההיסטוריה שלך (ברירת מחדל: מודרני מ-2010 ומעלה!)
  let minPreferredYear = 2010;
  let avgYear = 2019;
  if (positiveYears.length > 0) {
    positiveYears.sort((a, b) => a - b);
    avgYear = Math.round(positiveYears.reduce((a, b) => a + b, 0) / positiveYears.length);
    const p20 = positiveYears[Math.floor(positiveYears.length * 0.2)] || 2010;
    minPreferredYear = Math.max(1998, Math.min(2014, p20 - 3));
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

  // התאמת תקופה — מונע סרטים ישנים שלא תואמים לטעם המשתמש (למעט יצירות מופת נדירות)
  const yr = Number((raw.release_date || raw.first_air_date || "").slice(0, 4));
  if (yr) {
    if (yr >= profile.minPreferredYear) {
      score += 2.6;
      if (Math.abs(yr - profile.avgYear) <= 7) score += 1.5;
    } else if (rating >= 8.2 && votes >= 3000) {
      score -= 0.5; // קלאסיקת מופת בלבד
    } else {
      score -= 8.5; // מרחיק סרטים ישנים ואקראיים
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
        requests.push(
          tmdbFetch(`/discover/${actorType}`, {
            with_people: String(favActorId),
            sort_by: "vote_average.desc",
            "vote_count.gte": 150,
            "vote_average.gte": 6.8,
            without_genres: withoutNeg,
            page: 1
          }).then(r => (r?.results || []).slice(0, 6).map(x => ({ ...x, media_type: actorType, _bucket: "actor" }))).catch(() => [])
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

    chosen.slice(2).forEach(async (raw) => {
      const rich = await enrichMediaItem(raw);
      const idx = state.deck.findIndex(d => d.id === raw.id && d.media_type === raw.media_type);
      if (idx !== -1) {
        state.deck[idx] = rich;
        if (idx === 0 && !document.querySelector(".tinder-card.dragging")) renderDeck();
      }
    });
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
  const isTv = item.media_type === "tv";
  const isOngoing = isTv && ["Returning Series", "In Production", "Planned"].includes(item.status);
  const statusText = isTv ? (isOngoing ? `🟢 ${t("ongoing")}` : `🏁 ${t("ended")}`) : `🎬 ${t("released")}`;

  const hasUniverse = (!isTv && (item.collection_count > 1 || item.collection_id));
  const countText = isTv
    ? `📺 ${item.number_of_seasons || "?"} ${t("seasons")} • ${item.number_of_episodes || "?"} ${t("episodes")}`
    : (hasUniverse
        ? `<button type="button" class="universe-link-btn" data-universe-btn="1" title="לחץ להצגת כל הסרטים והסדרות בעולם זה">🎞️ ${item.collection_count || 2} ${t("moviesInFranchise")} ↗</button>`
        : `🎞️ ${t("standaloneMovie")}`);

  const nextEpBadge = (isOngoing && item.next_episode_to_air?.air_date)
    ? `<span class="badge badge-next-ep">📅 ${t("nextEpisode")}: ${escapeHtml(item.next_episode_to_air.air_date)}</span>`
    : "";

  const ratingsHtml = renderRatingsChipsHtml(item);

  const providersHtml = renderProvidersHtml(item, true);
  const genresHtml = renderGenresHtml(item, 4);
  return `
    <img class="card-poster-bg" src="${posterUrl(item.poster_path)}" alt="${escapeHtml(item.title)}" draggable="false" />
    <div class="card-gradient-overlay"></div>

    <!-- חותמות זוהרות ל-4 כיוונים -->
    <div class="swipe-stamp stamp-like">♥ LIKE</div>
    <div class="swipe-stamp stamp-nope">✕ NOPE</div>
    <div class="swipe-stamp stamp-watched">👁️ WATCHED</div>
    <div class="swipe-stamp stamp-hide">🚫 HIDE / NOT INTERESTING</div>

    <div class="card-top-bar">
      <div class="badge-cluster">
        <span class="badge ${isTv ? "badge-tv" : "badge-movie"}">${isTv ? t("series") : t("movie")}</span>
        ${item.matchScore ? `<span class="badge badge-match">🎯 ${item.matchScore}% התאמה</span>` : ""}
        ${item.release_year ? `<span class="badge">📅 ${escapeHtml(item.release_year)}</span>` : ""}
        <span class="badge ${isOngoing ? "badge-ongoing" : "badge-ended"}">${statusText}</span>
        ${nextEpBadge}
      </div>
    </div>

    <div class="card-bottom-info">
      <div class="card-big-title" dir="auto">${escapeHtml(item.title)}</div>
      <div class="card-ratings-row">${ratingsHtml}</div>
      <div class="card-meta-row">
        <span>${countText}</span>
        <span>⏱️ ${t("universeTime")}: ${formatDuration(item.total_runtime_mins)}</span>
      </div>
      <div class="card-providers-row">
        <strong>${t("watchOn")}:</strong> ${providersHtml}
      </div>
      <div class="card-genres-row">${genresHtml}</div>
      <p class="card-overview" dir="auto">${escapeHtml(item.overview || "")}</p>
      <div class="card-tap-hint">${t("tapForDetails")}</div>
    </div>
  `;
}

function preloadUpcomingPosters() {
  state.deck.slice(0, 5).forEach(it => {
    if (it && it.poster_path) {
      const img = new Image();
      img.decoding = "async";
      img.src = posterUrl(it.poster_path);
      if (img.decode) img.decode().catch(() => {});
    }
  });
}

function createDeckCardElement(item, isTop) {
  const card = document.createElement("div");
  card.className = `tinder-card ${isTop ? "top-card" : "under-card"}`;
  card.dataset.key = item.key || itemKey(item.media_type, item.id);
  card.innerHTML = buildCardInnerHtml(item);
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

  // אם לכרטיס שמגיע מהרקע עדיין יש תקציר בשפה אחרת — מתרגם ומעדכן חלק במקום
  if (needsTranslation(item.overview, state.settings.lang)) {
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

function renderDeck() {
  const stack = document.getElementById("cardStack");
  stack.innerHTML = "";
  const visible = state.deck.slice(0, 2);
  if (visible.length === 0) {
    refillDeckIfNeeded();
    return;
  }

  if (visible[0]) {
    saveSessionState({ topCard: compactItemForLocalCache(visible[0]) });
  }
  preloadUpcomingPosters();
  visible.slice().reverse().forEach((item, revIdx) => {
    const isTop = revIdx === visible.length - 1;
    stack.appendChild(createDeckCardElement(item, isTop));
  });

  document.getElementById("btnUndoSwipe").disabled = state.swipeHistory.length === 0;
  if (state.liveEditMode) mountLiveEditPencils();
}

function attachSwipeHandlers(card, item) {
  let startX = 0, startY = 0, dx = 0, dy = 0, dragging = false;
  let rafId = null;
  let activeStamp = null;

  const stampLike = card.querySelector(".stamp-like");
  const stampNope = card.querySelector(".stamp-nope");
  const stampWatched = card.querySelector(".stamp-watched");
  const stampHide = card.querySelector(".stamp-hide");

  const clearStamps = () => {
    if (activeStamp) { activeStamp.style.opacity = "0"; activeStamp = null; }
  };

  const applyFrame = () => {
    rafId = null;
    if (!dragging) return;
    const rot = dx * 0.055;
    card.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;

    let nextStamp = null, op = 0;
    if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx > 18) { nextStamp = stampLike; op = Math.min(1, dx / 95); }
      else if (dx < -18) { nextStamp = stampNope; op = Math.min(1, -dx / 95); }
    } else {
      if (dy < -18) { nextStamp = stampWatched; op = Math.min(1, -dy / 95); }
      else if (dy > 18) { nextStamp = stampHide; op = Math.min(1, dy / 95); }
    }

    if (activeStamp && activeStamp !== nextStamp) {
      activeStamp.style.opacity = "0";
    }
    if (nextStamp) {
      nextStamp.style.opacity = op.toFixed(2);
      activeStamp = nextStamp;
    } else {
      activeStamp = null;
    }
  };

  card.addEventListener("dragstart", (e) => e.preventDefault());

  card.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("a, button, .genre-pill, .rating-chip, .provider-chip, .universe-link-btn, .live-edit-pencil")) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    dx = 0; dy = 0;
    card.classList.add("dragging");
    try { card.setPointerCapture(e.pointerId); } catch {}
  });

  card.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    dy = e.clientY - startY;
    if (!rafId) rafId = requestAnimationFrame(applyFrame);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    try { if (e && e.pointerId !== undefined) card.releasePointerCapture(e.pointerId); } catch {}
    card.classList.remove("dragging");

    const dist = Math.hypot(dx, dy);
    if (dist < 10) {
      card.style.transform = "";
      clearStamps();
      openDetailModal(item);
      return;
    }

    const threshold = 85;
    if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx > threshold) return commitSwipe("like", card, item);
      if (dx < -threshold) return commitSwipe("nope", card, item);
    } else {
      if (dy < -threshold) return commitSwipe("watched", card, item);
      if (dy > threshold) return commitSwipe("hide", card, item);
    }

    // חזרה חלקה למרכז
    card.style.transform = "";
    clearStamps();
  };

  card.addEventListener("pointerup", endDrag);
  card.addEventListener("pointercancel", endDrag);
}

async function commitSwipe(action, cardEl = null, itemObj = null) {
  const item = itemObj || state.deck[0];
  if (!item) return;
  if (navigator.vibrate) navigator.vibrate(14);

  const stack = document.getElementById("cardStack");
  const card = cardEl || stack.querySelector(".tinder-card.top-card");

  if (card) {
    card.classList.remove("top-card", "dragging");
    card.classList.add("exiting-card");
    const stampMap = { like: ".stamp-like", nope: ".stamp-nope", watched: ".stamp-watched", hide: ".stamp-hide" };
    const stamp = card.querySelector(stampMap[action]);
    if (stamp) stamp.style.opacity = 1;

    const vectors = {
      like: "translate3d(520px, -40px, 0) rotate(24deg)",
      nope: "translate3d(-520px, -40px, 0) rotate(-24deg)",
      watched: "translate3d(0, -620px, 0) scale(0.95)",
      hide: "translate3d(0, 620px, 0) scale(0.92)"
    };
    card.style.transition = "transform 0.32s cubic-bezier(.22,.61,.36,1), opacity 0.28s ease";
    card.style.transform = vectors[action];
    card.style.opacity = "0";
    setTimeout(() => card.remove(), 330);
  }

  // מקדם מיד את הכרטיס שכבר קיים מתחת — בלי למחוק ולהבהב
  state.deck.shift();
  state.swipeHistory.push({ item, previousEntry: state.library[item.key] ? { ...state.library[item.key] } : null });
  document.getElementById("btnUndoSwipe").disabled = state.swipeHistory.length === 0;

  const promoted = stack.querySelector(".tinder-card.under-card");
  if (promoted && state.deck[0]) {
    promoted.classList.remove("under-card");
    promoted.classList.add("top-card");
    attachSwipeHandlers(promoted, state.deck[0]);
    if (state.deck[1]) {
      stack.insertBefore(createDeckCardElement(state.deck[1], false), promoted);
    }
    preloadUpcomingPosters();
  } else if (state.deck.length > 0) {
    renderDeck();
  }

  refillDeckIfNeeded();

  const richItem = item.enriched ? item : await enrichMediaItem(item);
  const entry = {
    ...richItem,
    category: action,
    watchedAt: action === "watched" ? new Date().toISOString() : (richItem.watchedAt || null),
    updatedAt: new Date().toISOString()
  };

  await saveItemToCloud(entry);
  if (document.getElementById("view-library")?.classList.contains("active")) renderLibrary();
  if (document.getElementById("view-stats")?.classList.contains("active")) renderStats();
}

async function undoLastSwipe() {
  const last = state.swipeHistory.pop();
  if (!last) return;
  if (last.previousEntry) {
    await saveItemToCloud(last.previousEntry);
  } else {
    await deleteItemFromCloud(last.item.key);
  }
  state.deck.unshift(last.item);
  renderDeck();
  renderLibrary();
  renderStats();
  showToast(`בוטלה הפעולה עבור ${last.item.title}`, "info");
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

function renderDetailModal(item, opts = {}) {
  const content = document.getElementById("detailModalContent");
  const isTv = item.media_type === "tv";
  const isOngoing = isTv && ["Returning Series", "In Production", "Planned"].includes(item.status);
  const currentCat = state.library[item.key]?.category || item.category || "";

  const trailerHtml = `<div class="trailer-fallback" style="background-image:linear-gradient(to top,#090d16,rgba(9,13,22,0.55)),url('${posterUrl(item.backdrop_path || item.poster_path, "w780")}')">
      ${renderInlineLoader(item.trailer_key ? "טוען טריילר..." : "מחפש טריילר והצצה...")}
    </div>`;

  const ratingsHtml = renderRatingsChipsHtml(item);
  const officialEnTitle = getBestEnglishTitle(item);
  const showOfficialEnTitle = Boolean(
    officialEnTitle &&
    /[A-Za-z]/.test(officialEnTitle) &&
    officialEnTitle.toLowerCase() !== (item.title || "").trim().toLowerCase()
  );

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
        `<button class="season-pill ${n === initialSeason ? "active" : ""}" data-season-num="${n}">עונה ${n}</button>`
      ).join("")
    : "";

  content.innerHTML = `
    <div id="modalTrailerContainer" class="trailer-container">${trailerHtml}</div>
    <div id="modalTrailerBar" class="trailer-action-bar hidden"></div>
    <div class="modal-body">
      <div class="modal-header-block">
        <div class="badge-cluster">
          <span class="badge ${isTv ? "badge-tv" : "badge-movie"}">${isTv ? t("series") : t("movie")}</span>
          ${item.release_year ? `<span class="badge">📅 ${escapeHtml(item.release_year)}</span>` : ""}
          <span class="badge ${isOngoing ? "badge-ongoing" : "badge-ended"}">${isTv ? (isOngoing ? t("ongoing") : t("ended")) : t("released")}</span>
          ${isOngoing && item.next_episode_to_air?.air_date ? `<span class="badge badge-next-ep">🔔 ${t("nextEpisode")}: ${escapeHtml(item.next_episode_to_air.air_date)} (S${item.next_episode_to_air.season_number}E${item.next_episode_to_air.episode_number})</span>` : ""}
        </div>
        <h2 class="modal-title">${escapeHtml(item.title)}</h2>
        ${showOfficialEnTitle ? `<div id="modalOfficialEnTitle" class="modal-en-title" title="לחץ להעתקת השם הרשמי באנגלית"><span dir="ltr">${escapeHtml(officialEnTitle)}</span></div>` : ""}
        <div class="card-ratings-row">${ratingsHtml}</div>
        <div class="card-meta-row">
          <span>${isTv
            ? `📺 ${item.number_of_seasons || "?"} ${t("seasons")} • ${item.number_of_episodes || "?"} ${t("episodes")}`
            : ((item.collection_count > 1 || item.collection_id)
                ? `<button type="button" class="universe-link-btn" data-universe-btn="1" title="הצג את כל הסרטים והסדרות בעולם זה">🎞️ ${item.collection_count || 2} ${t("moviesInFranchise")} ↗</button>`
                : `🎞️ ${t("standaloneMovie")}`)}</span>
          ${isTv ? `<button type="button" class="universe-link-btn" data-universe-btn="1" title="חפש סרטים וסדרות נוספים מהעולם הזה">🌌 עולם התוכן ↗</button>` : ""}
          <span>⏱️ ${t("universeTime")}: ${formatDuration(item.total_runtime_mins)}</span>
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
          <span id="modalUserRatingStatus" class="muted-text">${item.userRating ? `דירגת ${item.userRating}/10 (לחץ שוב להסרה)` : "בחר 1–10 כדי לדייק את ההמלצות שלך"}</span>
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
          <h3>${t("seasonsEpisodesTitle")} <span id="epProgressBadge" class="badge"></span></h3>
          <div class="season-pills" id="seasonPillsWrap">${seasonPillsHtml}</div>
          <div id="episodesContainer" class="episodes-list"></div>
        </div>
      ` : ""}

      <!-- הערות וקישורים כלליים (משותפים לכל המשתמשים ללא הגבלה) -->
      <div class="notes-links-box">
        <div class="label-with-link">
          <h3>${t("notesAndLinksTitle")}</h3>
          <span class="badge badge-match">👥 משותף לכל המשתמשים</span>
        </div>

        ${hasLegacyPrivate ? `
          <div class="btn-row">
            <button id="btnMigrateLegacyPublic" type="button" class="btn btn-sm btn-glass">📤 פרסם גם את ההערות/קישורים הישנים שלי לכללי</button>
          </div>
        ` : ""}

        <div class="public-subhead">💬 הערות כלליות</div>
        <div id="publicNotesList" class="public-entries-list"></div>
        <textarea id="modalNotesTextarea" rows="3" class="input-glass" placeholder="${escapeHtml(t("notesPlaceholder"))}"></textarea>
        <div class="btn-row">
          <button id="btnSaveModalNotes" type="button" class="btn btn-sm btn-primary">💬 ${t("saveNotes")}</button>
        </div>

        <div class="public-subhead">🔗 קישורים כלליים (אפשר להוסיף קישור אחד או כמה קישורים יחד)</div>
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
    try {
      await navigator.clipboard.writeText(officialEnTitle);
      showToast(`📋 הועתק: ${officialEnTitle}`, "success");
    } catch {}
  });

  document.getElementById("btnOpenShareFromModal")?.addEventListener("click", () => openShareModal(item));

  document.getElementById("btnToggleTrack")?.addEventListener("click", async () => {
    const trackBtn = document.getElementById("btnToggleTrack");
    item.tracked = !item.tracked;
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
        ? `🔔 הופעל מעקב מלא על "${item.title}" — תקבל התראה על כל פרק, עונה, סרט המשך או טריילר חדש!`
        : `🔕 המעקב על "${item.title}" בוטל`,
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
        statusSpan.textContent = item.userRating
          ? `דירגת ${item.userRating}/10 (לחץ שוב להסרה)`
          : "בחר 1–10 כדי לדייק את ההמלצות שלך";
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
      box.textContent = await callGeminiApi(prompt);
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
  el.textContent = `${watchedCount} / ${item.number_of_episodes || "?"} נצפו`;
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
    ? `<span>פרק אחרון שסימנת: <strong>${escapeHtml(anchorInfo.key)}</strong></span>`
    : `<span>טרם סימנת פרקים בסדרה זו</span>`;

  bar.innerHTML = `
    <div class="quick-next-ep-info">${statusHtml}</div>
    <div class="quick-next-ep-actions">
      ${nextInfo ? `<button id="btnModalQuickCheckNext" type="button" class="btn btn-sm btn-primary">✓ סמן וי (${escapeHtml(nextInfo.key)})</button>` : `<span class="badge badge-ongoing">🏆 צפית בכל הפרקים!</span>`}
      ${anchorInfo ? `<button id="btnModalJumpLastEp" type="button" class="btn btn-sm btn-glass">↓ קפוץ ל-${escapeHtml(anchorInfo.key)}</button>` : ""}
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
      if (afterNext) seasonNextBtn.textContent = `✓ סמן וי (${afterNext.key})`;
      else seasonNextBtn.remove();
    }
    focusEpisodeRowInModal(nextInfo.key);
  } else {
    switchModalSeasonAndFocus(item, nextInfo.season, nextInfo.key);
  }

  showToast(`✓ סומן וי על ${nextInfo.key} בסדרה "${item.title}"`, "success");
}

function isGenericEpisodeTitle(name, epNum) {
  const s = String(name || "").trim();
  if (!s) return true;
  return /^(פרק|episode|ep\.?|chapter|part|תוכנית|פרק מס['׳]?)\s*#?\d+$/i.test(s) || s === String(epNum);
}

async function fetchTvMazeSeasonEpisodes(item, seasonNum) {
  let show = null;
  const imdbId = item.imdb_id || item.ratings?.imdbId || "";
  const searchTitle = getBestEnglishTitle(item) || item.title || "";
  if (imdbId) {
    show = await fetchJsonWithTimeout(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`, {}, 3200);
  }
  if (!show && searchTitle) {
    show = await fetchJsonWithTimeout(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(searchTitle)}`, {}, 3200);
  }
  if (!show?.id) return [];

  const allEps = await fetchJsonWithTimeout(`https://api.tvmaze.com/shows/${show.id}/episodes`, {}, 3500);
  if (!Array.isArray(allEps)) return [];

  return allEps
    .filter(ep => Number(ep.season) === Number(seasonNum))
    .map(ep => ({
      ep_num: ep.number || 1,
      name: (ep.name || "").trim(),
      en_name: (ep.name || "").trim(),
      overview: String(ep.summary || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      air_date: ep.airdate || "",
      runtime: ep.runtime || 45
    }));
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
  const loadToken = `${item.key}_${seasonNum}_${Date.now()}`;
  container.dataset.loadToken = loadToken;
  container.innerHTML = `<div style="padding:8px;">${renderInlineLoader(`טוען כותרות פרקי עונה ${seasonNum}...`)}</div>`;

  let episodes = [];
  const hasTmdb = Boolean((state.settings.tmdbKey || "").trim());

  // 1) שליפה מ-TMDB בשפת האפליקציה + השלמה אוטומטית מ-en-US לכל פרק שכותרתו חסרה או גנרית ("פרק 1")
  if (hasTmdb) {
    try {
      const data = await tmdbFetch(`/tv/${item.id}/season/${seasonNum}`);
      const rawEps = data?.episodes || [];
      const needsEnTitles = state.settings.lang !== "en" && rawEps.some(ep => isGenericEpisodeTitle(ep.name, ep.episode_number));

      let enMap = new Map();
      if (needsEnTitles || rawEps.length === 0) {
        const enData = await tmdbFetch(`/tv/${item.id}/season/${seasonNum}`, { language: "en-US" }).catch(() => null);
        (enData?.episodes || []).forEach(ep => enMap.set(ep.episode_number, ep));
      }

      const sourceList = rawEps.length > 0 ? rawEps : Array.from(enMap.values());
      episodes = sourceList.map(ep => {
        const enEp = enMap.get(ep.episode_number);
        const locGeneric = isGenericEpisodeTitle(ep.name, ep.episode_number);
        const enReal = enEp && !isGenericEpisodeTitle(enEp.name, ep.episode_number) ? enEp.name.trim() : "";
        const chosenName = (!locGeneric && ep.name) ? ep.name.trim() : (enReal || ep.name || "");
        return {
          ep_num: ep.episode_number,
          name: chosenName,
          en_name: enReal && enReal !== chosenName ? enReal : (locGeneric ? enReal : ""),
          overview: (ep.overview || enEp?.overview || "").trim(),
          air_date: ep.air_date || enEp?.air_date || "",
          runtime: ep.runtime || enEp?.runtime || 45
        };
      });
    } catch {
      episodes = [];
    }
  }

  // 2) גיבוי אוטומטי מ-TVMaze (חינמי ללא מפתח!) אם אין TMDB או שכל הכותרות עדיין גנריות
  const allGeneric = episodes.length === 0 || episodes.every(ep => isGenericEpisodeTitle(ep.name, ep.ep_num));
  if (allGeneric && navigator.onLine) {
    const tvmEps = await fetchTvMazeSeasonEpisodes(item, seasonNum).catch(() => []);
    if (tvmEps.length > 0) {
      if (episodes.length === 0) {
        episodes = tvmEps;
      } else {
        const tvmMap = new Map(tvmEps.map(e => [e.ep_num, e]));
        episodes = episodes.map(ep => {
          const hit = tvmMap.get(ep.ep_num);
          if (hit && isGenericEpisodeTitle(ep.name, ep.ep_num) && !isGenericEpisodeTitle(hit.name, ep.ep_num)) {
            return { ...ep, name: hit.name, en_name: hit.en_name, overview: ep.overview || hit.overview, air_date: ep.air_date || hit.air_date, runtime: ep.runtime || hit.runtime };
          }
          return ep;
        });
      }
    }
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

  // 4) גיבוי אחרון (אופליין מלא בלבד)
  if (episodes.length === 0) {
    const metaSeason = (item.seasons_meta || []).find(s => Number(s.season_number) === Number(seasonNum));
    const estCount = Number(metaSeason?.episode_count) || Math.max(6, Math.round((item.number_of_episodes || 10) / (item.number_of_seasons || 1)));
    episodes = Array.from({ length: Math.min(estCount, 30) }, (_, i) => ({
      ep_num: i + 1,
      name: `פרק ${i + 1}`,
      en_name: "",
      overview: "",
      air_date: item.release_year || "",
      runtime: 45
    }));
  } else {
    episodes = episodes.map(ep => ({
      ...ep,
      name: ep.name || `פרק ${ep.ep_num}`
    }));
  }

  // מוודא שהמשתמש לא עבר בינתיים לעונה אחרת בזמן הטעינה
  if (container.dataset.loadToken !== loadToken) return;

  // עדכון טווח הפרקים המדויק של העונה (כולל תמיכה במספור רציף באנימה כמו E113–E143)
  if (episodes.length > 0) {
    const epNums = episodes.map(e => Number(e.ep_num)).filter(n => Number.isFinite(n) && n > 0);
    const firstEp = epNums.length ? Math.min(...epNums) : 1;
    const lastEp = epNums.length ? Math.max(...epNums) : episodes.length;
    item.seasons_meta = Array.isArray(item.seasons_meta) ? item.seasons_meta.slice() : [];
    const sIdx = item.seasons_meta.findIndex(s => Number(s.season_number) === Number(seasonNum));
    const metaPatch = {
      season_number: Number(seasonNum),
      name: sIdx !== -1 ? (item.seasons_meta[sIdx].name || `עונה ${seasonNum}`) : `עונה ${seasonNum}`,
      episode_count: episodes.length,
      first_ep: firstEp,
      last_ep: lastEp
    };
    if (sIdx !== -1) item.seasons_meta[sIdx] = { ...item.seasons_meta[sIdx], ...metaPatch };
    else item.seasons_meta.push(metaPatch);
    item.seasons_meta.sort((a, b) => Number(a.season_number) - Number(b.season_number));
    if (state.library[item.key]) {
      state.library[item.key].seasons_meta = item.seasons_meta;
      saveLocalLibrary();
      renderContinueWatchingSection(Object.values(state.library));
    }
  }

  item.watchedEpisodes = item.watchedEpisodes || {};
  const allWatched = episodes.every(ep => Boolean(item.watchedEpisodes[`S${seasonNum}E${ep.ep_num}`]));
  const lastInfo = getContinueWatchingAnchorInfo(item);
  const nextInfo = getNextEpisodeAfter(item, lastInfo);

  container.innerHTML = `
    <div class="season-header-bar">
      <span class="muted-text">עונה ${seasonNum} (${episodes.length} ${t("episodes")})</span>
      <div class="season-header-actions">
        ${nextInfo ? `<button id="btnSeasonQuickCheckNext" type="button" class="btn btn-sm btn-primary">✓ סמן וי (${escapeHtml(nextInfo.key)})</button>` : ""}
        <button id="btnToggleWholeSeason" class="btn btn-sm ${allWatched ? "btn-danger" : "btn-accent"}">
          ${allWatched ? `✕ ${t("unmarkWholeSeason")}` : `✓ ${t("markWholeSeason")}`}
        </button>
      </div>
    </div>
    ${episodes.map(ep => {
      const epKey = `S${seasonNum}E${ep.ep_num}`;
      const checked = Boolean(item.watchedEpisodes[epKey]);
      const isLastMarked = lastInfo?.key === epKey;
      const isNextUp = nextInfo?.key === epKey && !checked;
      const showEnSub = ep.en_name && ep.en_name.toLowerCase() !== ep.name.toLowerCase();
      return `
        <label class="episode-row ${checked ? "ep-watched" : ""} ${isLastMarked ? "ep-last-watched" : ""} ${isNextUp ? "ep-next-up" : ""}">
          <input type="checkbox" data-ep-key="${epKey}" data-ep-runtime="${ep.runtime}" ${checked ? "checked" : ""} />
          <div class="ep-info">
            <div class="ep-title" dir="auto"><span class="ep-num-tag">E${ep.ep_num}</span>${isNextUp ? `<span class="ep-next-badge">▶️ הבא</span>` : ""} ${escapeHtml(ep.name)}${showEnSub ? ` <span class="ep-en-sub" dir="ltr">(${escapeHtml(ep.en_name)})</span>` : ""}</div>
            ${ep.overview ? `<div class="ep-overview" dir="auto">${escapeHtml(ep.overview)}</div>` : ""}
            <div class="ep-meta">${escapeHtml(ep.air_date)}${ep.air_date ? " • " : ""}${ep.runtime} ${t("mins")}</div>
          </div>
        </label>
      `;
    }).join("")}
  `;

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
      if (seasonNextBtn && updatedNext) seasonNextBtn.textContent = `✓ סמן וי (${updatedNext.key})`;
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

async function drawShareCard(item) {
  const canvas = document.getElementById("shareCardCanvas");
  const ctx = canvas.getContext("2d");
  const W = 900, H = 1350;
  canvas.width = W;
  canvas.height = H;

  const isHe = state.settings.lang === "he";
  const overviewText = needsTranslation(item.overview, state.settings.lang)
    ? await translateTextSmart(item.overview, state.settings.lang, item.title)
    : (item.overview || "");

  // 1) רקע קולנועי מדורג
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#080c17");
  bgGrad.addColorStop(0.45, "#151d38");
  bgGrad.addColorStop(1, "#060912");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // טעינה מקבילית של פוסטר + רקע (Backdrop)
  const [posterImg, backdropImg] = await Promise.all([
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
  ctx.strokeStyle = "rgba(251, 191, 36, 0.52)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // 4) כותרת המותג + תגית קטגוריה
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  drawRoundedRectPath(ctx, W / 2 - 210, 48, 420, 48, 14);
  ctx.fillStyle = "rgba(245, 158, 11, 0.2)";
  ctx.fill();
  ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fde68a";
  ctx.font = "900 24px Outfit, system-ui, sans-serif";
  ctx.fillText("MEIR DIRECTOR’S CUT", W / 2, 80);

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
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px Heebo, Outfit, system-ui, sans-serif";
  let curY = wrapCanvasText(ctx, item.title || "", W / 2, 650, W - 110, 48, 2);

  const isTv = item.media_type === "tv";
  const metaParts = [
    isTv ? t("series") : t("movie"),
    item.release_year || "",
    isTv && item.number_of_seasons ? `${item.number_of_seasons} ${t("seasons")} • ${item.number_of_episodes || "?"} ${t("episodes")}` : "",
    item.total_runtime_mins ? `⏱️ ${formatDuration(item.total_runtime_mins)}` : ""
  ].filter(Boolean).join("  •  ");

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 22px Heebo, system-ui, sans-serif";
  ctx.fillText(metaParts, W / 2, curY + 14);
  curY += 50;

  // 7) שורת דירוגים מעוצבת (ציון במאי + אתרים + דירוג אישי)
  const r = item.ratings || {};
  const unified = r.unified ? { score: r.unified } : computeUnifiedScore(r);
  const ratingBadges = [
    unified ? { txt: `🏆 ${unified.score}/100`, col: "#fde68a", bg: "rgba(245,158,11,0.28)" } : null,
    r.imdb ? { txt: `IMDb ${r.imdb}`, col: "#fbbf24", bg: "rgba(255,255,255,0.1)" } : null,
    r.rt ? { txt: `🍅 ${r.rt}`, col: "#fb7185", bg: "rgba(255,255,255,0.1)" } : null,
    r.tmdb ? { txt: `TMDB ${r.tmdb}`, col: "#38bdf8", bg: "rgba(255,255,255,0.1)" } : null,
    r.mc ? { txt: `MC ${r.mc}`, col: "#4ade80", bg: "rgba(255,255,255,0.1)" } : null,
    r.mal ? { txt: `MAL ${r.mal}`, col: "#818cf8", bg: "rgba(255,255,255,0.1)" } : null,
    item.userRating ? { txt: `⭐ ${item.userRating}/10`, col: "#ffffff", bg: "rgba(99,102,241,0.55)" } : null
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
  const pubNotes = (state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "note").map(e => e.text) : []);
  const displayNote = pubNotes.join(" • ") || (item.notes || "").trim();
  const pubLinks = (state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "link") : []);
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
  const pubNotes = (state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "note") : []);
  const pubLinks = (state.currentModalItem?.key === item.key ? state.publicEntries.filter(e => e.type === "link") : []);
  const allLinks = pubLinks.length > 0 ? pubLinks : (item.links || []);
  const r = item.ratings || {};
  const unified = r.unified ? { score: r.unified } : computeUnifiedScore(r);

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

function resolveSeasonEpisodeRanges(item, lastInfo = null) {
  const watchedMap = item?.watchedEpisodes || {};
  const hasRealMeta = Array.isArray(item?.seasons_meta) && item.seasons_meta.length > 0;
  const seasonsCount = Math.max(1, Number(item?.number_of_seasons || 0) || (item?.seasons_meta?.length || 0));
  const totalEps = Number(item?.number_of_episodes || 0);
  const avgPerSeason = Math.max(1, Math.ceil((totalEps || seasonsCount * 12) / seasonsCount));

  const rawSeasons = hasRealMeta
    ? item.seasons_meta
        .filter(s => Number(s.season_number) > 0)
        .map(s => ({
          season_number: Number(s.season_number),
          episode_count: Math.max(1, Number(s.episode_count || avgPerSeason)),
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
      const nextEpNum = nextSeasonObj ? nextSeasonObj.firstEp : (isContinuous ? lastInfo.ep + 1 : 1);
      const nextKey = `S${lastInfo.season + 1}E${nextEpNum}`;
      if (!watchedMap[nextKey]) return { key: nextKey, season: lastInfo.season + 1, ep: nextEpNum };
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

function getTvWatchingProgress(item) {
  if (!item) return null;
  const watchedMap = item.watchedEpisodes || {};
  const watchedKeys = Object.keys(watchedMap);
  const watchedCount = watchedKeys.length;
  if (watchedCount === 0) return null;

  const seasonsSum = Array.isArray(item.seasons_meta)
    ? item.seasons_meta.reduce((sum, s) => sum + Number(s.episode_count || 0), 0)
    : 0;
  const totalEps = Number(item.number_of_episodes || 0) || seasonsSum;
  // נשאר ב-"בצפייה כעת" עד שסימנת את כל הפרקים הקיימים בסדרה
  if (totalEps > 0 && watchedCount >= totalEps) return null;

  const lastInfo = getLastWatchedEpisodeInfo(item);
  const nextInfo = getNextEpisodeAfter(item, lastInfo);
  const pct = totalEps > 0 ? Math.min(99, Math.round((watchedCount / totalEps) * 100)) : Math.min(95, watchedCount * 8);

  return {
    watchedCount,
    totalEps: totalEps || "?",
    pct,
    lastKey: lastInfo?.key || null,
    nextKey: nextInfo?.key || null,
    nextLabel: nextInfo?.key || (item.next_episode_to_air ? `ממתין ל-S${item.next_episode_to_air.season_number}E${item.next_episode_to_air.episode_number}` : "מעודכן עד לפרק האחרון")
  };
}

function renderContinueWatchingSection(allItems) {
  const box = document.getElementById("continueWatchingSection");
  const strip = document.getElementById("continueWatchingStrip");
  const badge = document.getElementById("cwSummaryBadge");
  if (!box || !strip) return;

  const activeShows = allItems
    .map(item => ({ item, prog: getTvWatchingProgress(item) }))
    .filter(x => Boolean(x.prog))
    .sort((a, b) => new Date(b.item.updatedAt || 0) - new Date(a.item.updatedAt || 0));

  if (activeShows.length === 0) {
    box.classList.add("hidden");
    strip.innerHTML = "";
    return;
  }

  box.classList.remove("hidden");
  if (badge) badge.textContent = `${activeShows.length} סדרות פעילות`;

  strip.innerHTML = activeShows.map(({ item, prog }) => `
    <div class="cw-card">
      <img class="cw-poster" src="${posterUrl(item.poster_path)}" alt="${escapeHtml(item.title)}" data-cw-open="${escapeHtml(item.key)}" loading="lazy" />
      <div class="cw-info">
        <div class="cw-title" data-cw-open="${escapeHtml(item.key)}" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
        <div class="cw-meta">
          <span>👁️ ${prog.watchedCount}/${prog.totalEps} (${prog.pct}%)</span>
          <span>הבא: <strong>${escapeHtml(prog.nextLabel)}</strong></span>
        </div>
        <div class="cw-progress-track"><div class="cw-progress-fill" style="width:${prog.pct}%"></div></div>
        <div class="cw-actions">
          ${prog.nextKey ? `<button type="button" class="btn btn-primary" data-cw-next="${escapeHtml(item.key)}" data-cw-ep="${escapeHtml(prog.nextKey)}">✓ סמן וי (${escapeHtml(prog.nextKey)})</button>` : ""}
          <button type="button" class="btn btn-glass" data-cw-open="${escapeHtml(item.key)}">📺 פרקים</button>
        </div>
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
      showToast(`✓ סומן וי על ${epKey} בסדרה "${it.title}"`, "success");
    });
  });
}
// =========================================================================
// 📚 דף 2: הספרייה שלי לפי קטגוריות + עריכה מלאה
// =========================================================================
function renderLibrary() {
  const allItems = Object.values(state.library);
  renderContinueWatchingSection(allItems);

  const counts = { like: 0, watching: 0, watched: 0, nope: 0, hide: 0, tracked: 0, all: allItems.length };
  allItems.forEach(i => {
    if (counts[i.category] !== undefined) counts[i.category]++;
    if (i.tracked) counts.tracked++;
    if (getTvWatchingProgress(i)) counts.watching++;
  });

  Object.entries(counts).forEach(([k, v]) => {
    const el = document.getElementById(`cnt-${k}`);
    if (el) el.textContent = v;
  });

  const q = (document.getElementById("librarySearchInput")?.value || "").trim().toLowerCase();
  const sortBy = document.getElementById("librarySortSelect")?.value || "updated";

  let filtered = allItems.filter(item => {
    if (state.activeLibraryCat === "watching") {
      if (!getTvWatchingProgress(item)) return false;
    } else if (state.activeLibraryCat === "tracked") {
      if (!item.tracked) return false;
    } else if (state.activeLibraryCat !== "all" && item.category !== state.activeLibraryCat) {
      return false;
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
    if (sortBy === "myrating") return Number(b.userRating || 0) - Number(a.userRating || 0);
    if (sortBy === "rating") {
      const scoreA = a.ratings?.unified || (Number(a.vote_average || 0) * 10);
      const scoreB = b.ratings?.unified || (Number(b.vote_average || 0) * 10);
      return scoreB - scoreA;
    }
    if (sortBy === "title") return (a.title || "").localeCompare(b.title || "");
    if (sortBy === "year") return Number(b.release_year || 0) - Number(a.release_year || 0);
    return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
  });

  const grid = document.getElementById("libraryGrid");
  if (filtered.length === 0) {
    if (state.isCloudSyncingMedia && allItems.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;margin-bottom:8px;">${renderInlineLoader("טוען את הרשימות שלך מהענן...")}</div>${renderSkeletonCards(6)}`;
      return;
    }
    grid.innerHTML = `<div class="empty-state">${t("emptyLibrary")}</div>`;
    return;
  }

  grid.innerHTML = filtered.map(item => {
    const watchedEpsCount = Object.keys(item.watchedEpisodes || {}).length;
    const epBadge = item.media_type === "tv" && watchedEpsCount > 0
      ? `<span class="badge badge-ongoing">👁️ ${watchedEpsCount}/${item.number_of_episodes || "?"}</span>` : "";
    const noteDot = (item.notes || (item.links?.length > 0)) ? "📝" : "";

    return `
      <div class="media-card">
        <div class="media-poster-wrap" data-open-key="${escapeHtml(item.key)}">
          <img src="${posterUrl(item.poster_path)}" alt="${escapeHtml(item.title)}" loading="lazy" />
          <span class="badge media-poster-badge ${item.media_type === "tv" ? "badge-tv" : "badge-movie"}">${item.media_type === "tv" ? t("series") : t("movie")}</span>
          <span class="media-rating-badge">${item.ratings?.unified ? `🏆 ${item.ratings.unified}` : `⭐ ${item.ratings?.tmdb || item.vote_average || "-"}`}</span>
          ${item.tracked ? `<span class="media-track-badge" title="במעקב עדכונים פעיל">🔔</span>` : ""}
        </div>
        <div class="media-body">
          <div class="media-title" data-open-key="${escapeHtml(item.key)}">${escapeHtml(item.title)} ${noteDot}</div>
          <div class="media-sub">${escapeHtml(item.release_year || "")} ${item.userRating ? `<span class="media-user-rate">⭐ ${item.userRating}/10</span>` : ""} ${epBadge}</div>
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
      showToast(`נמחק: ${backup.title}`, "info", async () => {
        await saveItemToCloud(backup);
        renderLibrary();
        renderStats();
      });
    });
  });
  updateNotifBellBadge();
  tryApplyPendingScroll();
  if (state.liveEditMode) mountLiveEditPencils();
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
            ${it.vote_average ? `<span class="media-rating-badge">⭐ ${Number(it.vote_average).toFixed(1)}</span>` : ""}
          </div>
          <div class="media-body">
            <div class="media-title" data-ai-key="${escapeHtml(k)}">${escapeHtml(it.title || it.name)}</div>
            <div class="media-sub">${escapeHtml(yr)}</div>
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
      <span class="badge">⏱️ ${formatDuration(pick.total_runtime_mins)}</span>
    </div>
    <strong style="font-size:1.15rem;">${escapeHtml(pick.title)} (${escapeHtml(pick.release_year || "")})</strong>
    <div class="card-ratings-row" style="justify-content:center;">${renderRatingsChipsHtml(pick)}</div>
    <div class="btn-row center-row">
      <button id="btnOpenTonightPick" type="button" class="btn btn-sm btn-primary">▶️ פתח טריילר ופרטים</button>
      <button id="btnRespinTonight" type="button" class="btn btn-sm btn-glass">🎲 הגרל אחר</button>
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
  const topGenres = getTopUserGenres();
  const liked = Object.values(state.library).filter(i => i.category === "like" || i.category === "watched");

  if (topGenres.length > 0) {
    summaryEl.innerHTML = `🎯 <strong>פרופיל הטעם שלך:</strong> הז'אנרים החזקים אצלך הם ${topGenres.slice(0, 4).map(g => `<span class="badge">${escapeHtml(g.name)}</span>`).join(" ")} (על סמך ${liked.length} תכנים).`;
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

    // בלוק 1: התאמת ז'אנר מדויקת
    const genreIds = topGenres.slice(0, 2).map(g => g.id).join(",");
    const [mDisc, tDisc] = await Promise.all([
      tmdbFetch("/discover/movie", { with_genres: genreIds, sort_by: "vote_average.desc", "vote_count.gte": 400 }),
      tmdbFetch("/discover/tv", { with_genres: genreIds, sort_by: "vote_average.desc", "vote_count.gte": 250 })
    ]);
    const tasteList = [
      ...(mDisc?.results || []).slice(0, 6).map(x => ({ ...x, media_type: "movie" })),
      ...(tDisc?.results || []).slice(0, 6).map(x => ({ ...x, media_type: "tv" }))
    ].filter(x => !state.library[itemKey(x.media_type, x.id)]);
    blocks.push({ title: "🎯 נבחר במיוחד לפי הטעם שלך", items: tasteList });

    // בלוק 2: כי אהבת את הפריט האחרון
    if (liked.length > 0) {
      const seed = liked[0];
      const recRes = await tmdbFetch(`/${seed.media_type}/${seed.id}/recommendations`).catch(() => null);
      const recItems = (recRes?.results || []).slice(0, 8)
        .map(x => ({ ...x, media_type: seed.media_type }))
        .filter(x => !state.library[itemKey(x.media_type, x.id)]);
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
                <span class="media-rating-badge">⭐ ${score}</span>
              </div>
              <div class="media-body">
                <div class="media-title" data-pick-key="${escapeHtml(k)}">${escapeHtml(it.title || it.name)}</div>
                <div class="media-sub">${escapeHtml(yr)}</div>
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
function renderSearchResultCards(grid, results) {
  grid.innerHTML = results.slice(0, 36).map(it => {
    const k = itemKey(it.media_type, it.id);
    const yr = it.release_year || (it.release_date || it.first_air_date || "").slice(0, 4);
    return `
      <div class="media-card">
        <div class="media-poster-wrap" data-pick-key="${escapeHtml(k)}">
          <img src="${posterUrl(it.poster_path)}" alt="${escapeHtml(it.title || it.name)}" loading="lazy" />
          <span class="badge media-poster-badge ${it.media_type === "tv" ? "badge-tv" : "badge-movie"}">${it.media_type === "tv" ? t("series") : t("movie")}</span>
          <span class="media-rating-badge">⭐ ${it.vote_average ? Number(it.vote_average).toFixed(1) : "-"}</span>
        </div>
        <div class="media-body">
          <div class="media-title" data-pick-key="${escapeHtml(k)}">${escapeHtml(it.title || it.name)}</div>
          <div class="media-sub">${escapeHtml(yr)}</div>
        </div>
      </div>
    `;
  }).join("");
  bindStaticGridClicks(grid, results);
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
  document.getElementById("searchMinRating").value = "";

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
    if (!pid) {
      statusEl.textContent = `לא נמצא מידע נוסף עבור ${actorName}`;
      grid.innerHTML = `<div class="empty-state">לא נמצאו תוצאות עבור שחקן זה.</div>`;
      return;
    }

    const credits = await tmdbFetch(`/person/${pid}/combined_credits`);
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
  document.getElementById("searchMinRating").value = "";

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

    statusEl.textContent = `🎭 סרטים וסדרות בז'אנר "${genreName}" (${merged.length} תוצאות)`;
    if (merged.length === 0) {
      grid.innerHTML = `<div class="empty-state">לא נמצאו תוצאות נוספות בז'אנר זה.</div>`;
      return;
    }
    renderSearchResultCards(grid, merged);
  } catch (err) {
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
  document.getElementById("searchMinRating").value = "";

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
    console.error("Universe collection error:", err);
    statusEl.textContent = "אירעה שגיאה בטעינת עולם התוכן.";
    grid.innerHTML = "";
  } finally {
    setGlobalBusy(false);
  }
}

// 🌐 מנוע חיפוש גלובלי חינמי שעובד לגמרי ללא מפתחות API (TVMaze + Apple iTunes + Jikan/MAL + הספרייה המקומית)
async function runKeylessGlobalSearch({ query, type, year, personName, genre, minRating, statusEl, grid }) {
  const rawSearch = (query || personName || "").trim();
  const genreSel = document.getElementById("searchGenre");
  const selectedGenreText = genre && genreSel ? (genreSel.options[genreSel.selectedIndex]?.text || "") : "";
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
    reqs.push(
      fetchJsonWithTimeout(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(searchTermEn)}`, {}, 4000)
        .then(arr => (Array.isArray(arr) ? arr : []).map(row => {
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
            vote_average: Number(s.rating?.average || 0),
            ratings: { tmdb: s.rating?.average ? Number(s.rating.average).toFixed(1) : "" },
            status: s.status === "Running" ? "Returning Series" : "Ended",
            total_runtime_mins: Number(s.averageRuntime || s.runtime || 45) * 10,
            providers: netName ? [{ name: netName, logo: "" }] : [],
            direct_links: Object.keys(directLinks).length ? directLinks : null
          };
        }).filter(Boolean))
        .catch(() => [])
    );
  }

  // 2) Apple iTunes — עשרות אלפי סרטים (חינמי ללא מפתח + קישור ישיר ל-Apple TV)
  if (wantMovie && navigator.onLine) {
    reqs.push(
      fetchJsonWithTimeout(
        `https://itunes.apple.com/search?term=${encodeURIComponent(searchTermEn)}&media=movie&entity=movie&limit=25`,
        {},
        4000
      )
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
  if (navigator.onLine && rawSearch) {
    reqs.push(
      fetchJsonWithTimeout(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(searchTermEn)}&limit=10`, {}, 4000)
        .then(data => (Array.isArray(data?.data) ? data.data : []).map(a => {
          const mType = a.type === "Movie" ? "movie" : "tv";
          if ((mType === "movie" && !wantMovie) || (mType === "tv" && !wantTv)) return null;
          const poster = a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || "";
          const titleEn = a.title_english || a.title || "";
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
            vote_average: Number(a.score || 0),
            ratings: { mal: a.score ? Number(a.score).toFixed(1) : "", malUrl: a.url || "" },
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

  const localPool = [...Object.values(state.library), ...getActiveStarterCatalog()].filter(x =>
    (!rawSearch || fuzzyMatchesQuery(`${x.title} ${x.original_title} ${x.en_title}`, rawSearch)) &&
    (type === "all" || x.media_type === type)
  );

  const batches = await Promise.all(reqs);
  const merged = [...localPool, ...batches.flat()];
  const seen = new Set();
  let results = [];

  for (const it of merged) {
    if (!it || !it.title) continue;
    const dedupKey = `${it.media_type}_${(it.en_title || it.title).toLowerCase().replace(/[^a-z0-9\u0590-\u05ff]/g, "")}_${it.release_year || ""}`;
    if (seen.has(dedupKey)) continue;
    if (year && it.release_year && !String(it.release_year).startsWith(year)) continue;
    if (minRating && Number(it.vote_average || 0) > 0 && Number(it.vote_average) < Number(minRating)) continue;
    if (genreEnKeyword) {
      const gHay = (it.genres || []).map(g => g.name).join(" ").toLowerCase();
      if (gHay && !gHay.includes(genreEnKeyword.toLowerCase()) && !rawSearch) continue;
    }
    seen.add(dedupKey);
    results.push(it);
  }

  statusEl.textContent = `🌐 חיפוש חינמי ללא מפתח API — נמצאו ${results.length} תוצאות`;
  if (results.length === 0) {
    grid.innerHTML = `<div class="empty-state">לא נמצאו תוצאות עבור "${escapeHtml(rawSearch || searchTermEn)}". נסה לחפש באנגלית או להרחיב את הפילטרים.</div>`;
    return;
  }
  renderSearchResultCards(grid, results);
}

// =========================================================================
// 🔍 דף 4: חיפוש גלובלי מתקדם (שנה, שחקן/במאי, סטרימינג, ז'אנר, דירוג)
// =========================================================================
async function runAdvancedSearch(e) {
  e.preventDefault();
  const query = document.getElementById("searchQuery").value.trim();
  const type = document.getElementById("searchType").value;
  const year = document.getElementById("searchYear").value.trim();
  const personName = document.getElementById("searchPerson").value.trim();
  const provider = document.getElementById("searchProvider").value;
  const genre = document.getElementById("searchGenre").value;
  const minRating = document.getElementById("searchMinRating").value;

  const statusEl = document.getElementById("searchResultsStatus");
  const grid = document.getElementById("searchResultsGrid");

  if (!state.settings.tmdbKey.trim()) {
    const submitBtnNoKey = e.target?.querySelector('button[type="submit"]');
    setBtnBusy(submitBtnNoKey, true, "מחפש...");
    setGlobalBusy(true);
    statusEl.innerHTML = renderInlineLoader("מחפש במאגרים החינמיים (TVMaze + iTunes + MyAnimeList) ללא צורך במפתח API...");
    grid.innerHTML = renderSkeletonCards(8);
    try {
      await runKeylessGlobalSearch({ query, type, year, personName, genre, minRating, statusEl, grid });
    } finally {
      setBtnBusy(submitBtnNoKey, false);
      setGlobalBusy(false);
    }
    return;
  }

  const submitBtn = e.target?.querySelector('button[type="submit"]');
  setBtnBusy(submitBtn, true, "מחפש...");
  setGlobalBusy(true);
  statusEl.innerHTML = renderInlineLoader("מחפש במאגר העולמי לפי הפילטרים שבחרת...");
  grid.innerHTML = renderSkeletonCards(8);

  try {
    let personId = "";
    if (personName) {
      const pRes = await tmdbFetch("/search/person", { query: personName });
      if (pRes?.results?.[0]) personId = String(pRes.results[0].id);
    }

    let results = [];
    if (query && !provider && !personId && !genre) {
      const endpoint = type === "all" ? "/search/multi" : `/search/${type}`;
      const res = await tmdbFetch(endpoint, { query, year: type === "movie" ? year : undefined, first_air_date_year: type === "tv" ? year : undefined });
      results = (res?.results || [])
        .map(x => ({ ...x, media_type: x.media_type || (type === "all" ? "movie" : type) }))
        .filter(x => x.media_type === "movie" || x.media_type === "tv");
    } else {
      // Discover חזק עם כל הפילטרים
      const reqs = [];
      const common = {
        with_watch_providers: provider,
        watch_region: provider ? (state.settings.region || "IL") : "",
        with_genres: genre,
        "vote_average.gte": minRating,
        with_people: personId,
        sort_by: "popularity.desc"
      };
      if (type === "all" || type === "movie") {
        const mG = genre ? mapGenresForMediaType([Number(genre)], "movie").join("|") : "";
        if (!genre || mG) {
          reqs.push(tmdbFetch("/discover/movie", { ...common, with_genres: mG, primary_release_year: year }).then(r => (r?.results || []).map(x => ({ ...x, media_type: "movie" }))));
        }
      }
      if (type === "all" || type === "tv") {
        const tG = genre ? mapGenresForMediaType([Number(genre)], "tv").join("|") : "";
        if (!genre || tG) {
          reqs.push(tmdbFetch("/discover/tv", { ...common, with_genres: tG, first_air_date_year: year }).then(r => (r?.results || []).map(x => ({ ...x, media_type: "tv" }))));
        }
      }
      results = (await Promise.all(reqs)).flat();
      if (query) {
        const ql = query.toLowerCase();
        results = results.filter(x => (x.title || x.name || "").toLowerCase().includes(ql));
      }
    }

    if (minRating) results = results.filter(x => (x.vote_average || 0) >= Number(minRating));
    if (year) results = results.filter(x => (x.release_date || x.first_air_date || "").startsWith(year));

    // 🧠 תיקון חכם אוטומטי (היגיון + מקלדת הפוכה + Gemini AI) כאשר אין תוצאות בגלל שגיאת כתיב או תיאור חופשי
    let smartCorrectionNote = "";
    if (results.length === 0 && (query || personName)) {
      const targetText = query || personName;
      const flipped = flipKeyboardLayout(targetText);
      const endpoint = type === "all" ? "/search/multi" : `/search/${type}`;

      // ניסיון 1: בדיקת הקלדה במקלדת הפוכה (עברית <-> אנגלית)
      if (flipped && flipped !== targetText.toLowerCase()) {
        const flipRes = await tmdbFetch(endpoint, { query: flipped }).catch(() => null);
        const flipHits = (flipRes?.results || [])
          .map(x => ({ ...x, media_type: x.media_type || (type === "all" ? "movie" : type) }))
          .filter(x => x.media_type === "movie" || x.media_type === "tv");
        if (flipHits.length > 0) {
          results = flipHits;
          smartCorrectionNote = `⌨️ זיהיתי מקלדת הפוכה — מציג תוצאות עבור "${flipped}"`;
        }
      }

      // ניסיון 2: שימוש ב-Gemini AI להבנת שגיאות כתיב, תעתיק עברי או תיאור עלילה
      if (results.length === 0 && state.settings.geminiKey?.trim()) {
        statusEl.innerHTML = renderInlineLoader("🧠 מבין את הכוונה שלך ומתקן שגיאות כתיב באמצעות AI...");
        try {
          const aiPrompt = `The user searched a movie/TV database for: "${targetText}"${flipped ? ` (wrong-keyboard variant: "${flipped}")` : ""}.
Fix any typos, Hebrew phonetic transliterations, wrong keyboard layout, or interpret their plot/vibe description.
Return ONLY a valid JSON object: {"interpreted":"Short label of what they meant","titles":["Exact English Title 1","Exact English Title 2","Exact English Title 3","Exact English Title 4"]}`;
          const aiRaw = await callGeminiApi(aiPrompt);
          const sIdx = aiRaw.indexOf("{");
          const eIdx = aiRaw.lastIndexOf("}");
          if (sIdx !== -1 && eIdx !== -1) {
            const parsedAi = JSON.parse(aiRaw.slice(sIdx, eIdx + 1));
            const titles = Array.isArray(parsedAi.titles) ? parsedAi.titles.slice(0, 5) : [];
            const fetched = await Promise.all(titles.map(title =>
              tmdbFetch(endpoint, { query: title, language: tmdbLang() })
                .then(r => (r?.results || []).slice(0, 2).map(x => ({ ...x, media_type: x.media_type || (type === "all" ? "movie" : type) })))
                .catch(() => [])
            ));
            const seen = new Set();
            const mergedAi = [];
            fetched.flat().forEach(it => {
              if (!it || !it.id || (it.media_type !== "movie" && it.media_type !== "tv")) return;
              const k = itemKey(it.media_type, it.id);
              if (!seen.has(k)) { seen.add(k); mergedAi.push(it); }
            });
            if (mergedAi.length > 0) {
              results = mergedAi;
              smartCorrectionNote = `🧠 הבנתי שהתכוונת ל-"${parsedAi.interpreted || titles[0]}"`;
            }
          }
        } catch {}
      }

      // ניסיון 3 (גיבוי לוגי ללא מפתח AI): ניקוי אותיות כפולות/פיסוק וחיפוש לפי מילות מפתח
      if (results.length === 0 && query) {
        const cleaned = query.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/(.)\1{2,}/g, "$1").trim();
        const longestWord = cleaned.split(/\s+/).sort((a, b) => b.length - a.length)[0];
        if (longestWord && longestWord.length >= 3 && longestWord.toLowerCase() !== query.toLowerCase()) {
          const fallbackRes = await tmdbFetch(endpoint, { query: longestWord }).catch(() => null);
          const fallbackHits = (fallbackRes?.results || [])
            .map(x => ({ ...x, media_type: x.media_type || (type === "all" ? "movie" : type) }))
            .filter(x => x.media_type === "movie" || x.media_type === "tv");
          if (fallbackHits.length > 0) {
            results = fallbackHits;
            smartCorrectionNote = `🔍 תוצאות קרובות לפי מילת המפתח "${longestWord}"`;
          }
        }
      }
    }

    statusEl.innerHTML = smartCorrectionNote
      ? `<div class="ai-correction-banner">${escapeHtml(smartCorrectionNote)} • נמצאו ${results.length} תוצאות</div>`
      : `נמצאו ${results.length} תוצאות`;

    if (results.length === 0) {
      grid.innerHTML = `<div class="empty-state">לא נמצאו תוצאות התואמות לפילטרים. נסה להרחיב את החיפוש.</div>`;
      return;
    }

    grid.innerHTML = results.slice(0, 30).map(it => {
      const k = itemKey(it.media_type, it.id);
      const yr = (it.release_date || it.first_air_date || "").slice(0, 4);
      return `
        <div class="media-card">
          <div class="media-poster-wrap" data-pick-key="${escapeHtml(k)}">
            <img src="${posterUrl(it.poster_path)}" alt="${escapeHtml(it.title || it.name)}" loading="lazy" />
            <span class="badge media-poster-badge ${it.media_type === "tv" ? "badge-tv" : "badge-movie"}">${it.media_type === "tv" ? t("series") : t("movie")}</span>
            <span class="media-rating-badge">⭐ ${it.vote_average ? Number(it.vote_average).toFixed(1) : "-"}</span>
          </div>
          <div class="media-body">
            <div class="media-title" data-pick-key="${escapeHtml(k)}">${escapeHtml(it.title || it.name)}</div>
            <div class="media-sub">${escapeHtml(yr)}</div>
          </div>
        </div>
      `;
    }).join("");
    bindStaticGridClicks(grid, results);
  } catch (err) {
    console.error(err);
    statusEl.textContent = "אירעה שגיאה בחיפוש.";
    grid.innerHTML = "";
  } finally {
    setBtnBusy(submitBtn, false);
    setGlobalBusy(false);
  }
}

// =========================================================================
// 📊 דף 5: סטטיסטיקות צפייה, פרקים קרובים והישגים (Badges)
// =========================================================================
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
  const totalDays = (totalHours / 24).toFixed(1);

  document.getElementById("statsKpiGrid").innerHTML = `
    <div class="kpi-card glass"><div class="kpi-value">${totalHours}</div><div class="kpi-label">⏱️ שעות צפייה (${totalDays} ימים)</div></div>
    <div class="kpi-card glass"><div class="kpi-value">${moviesWatched}</div><div class="kpi-label">🎬 סרטים שנצפו</div></div>
    <div class="kpi-card glass"><div class="kpi-value">${episodesWatched}</div><div class="kpi-label">📺 פרקים שנצפו</div></div>
    <div class="kpi-card glass"><div class="kpi-value">${completedSeries}</div><div class="kpi-label">🏆 סדרות שלמות שהושלמו</div></div>
  `;

  // גרף ז'אנרים
  const sortedGenres = Object.entries(genreMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxG = sortedGenres[0]?.[1] || 1;
  document.getElementById("statsGenresChart").innerHTML = sortedGenres.length
    ? sortedGenres.map(([name, cnt]) => `
        <div class="genre-bar-row">
          <div class="genre-bar-top"><span>${escapeHtml(name)}</span><strong>${cnt}</strong></div>
          <div class="genre-bar-track"><div class="genre-bar-fill" style="width:${Math.round((cnt / maxG) * 100)}%"></div></div>
        </div>
      `).join("")
    : `<p class="muted-text">הז'אנרים המועדפים יופיעו כאן לאחר שתסמן תכנים.</p>`;

  // פרקים קרובים
  upcoming.sort((a, b) => a.next_episode_to_air.air_date.localeCompare(b.next_episode_to_air.air_date));
  const upEl = document.getElementById("statsUpcomingList");
  upEl.innerHTML = upcoming.length
    ? upcoming.map(it => `
        <div class="upcoming-item" data-up-key="${escapeHtml(it.key)}">
          <div>
            <strong>${escapeHtml(it.title)}</strong>
            <div class="ep-meta">S${it.next_episode_to_air.season_number}E${it.next_episode_to_air.episode_number} ${escapeHtml(it.next_episode_to_air.name || "")}</div>
          </div>
          <span class="badge badge-next-ep">📅 ${escapeHtml(it.next_episode_to_air.air_date)}</span>
        </div>
      `).join("")
    : `<p class="muted-text">אין כרגע פרקים עתידיים מתוזמנים בסדרות שלך.</p>`;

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

function buildTrackMeta(item) {
  return {
    status: item.status || "",
    seasons: Number(item.number_of_seasons || 0),
    episodes: Number(item.number_of_episodes || 0),
    collectionCount: Number(item.collection_count || 1),
    trailerKey: item.trailer_key || "",
    nextAirDate: item.next_episode_to_air?.air_date ? String(item.next_episode_to_air.air_date).slice(0, 10) : ""
  };
}

async function checkNewEpisodeNotifications(isManualTest = false) {
  const today = new Date().toISOString().slice(0, 10);
  const notified = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFIED_EPS) || "{}");
  let alertsSent = 0;

  if (isManualTest) setGlobalBusy(true);

  try {
    // 1) בדיקת שידור פרק היום אך ורק לסדרות במעקב פעיל או בצפייה פעילה
    const dismissedMap = getDismissedNotifs();
    for (const item of Object.values(state.library)) {
      const isWatching = Boolean(getTvWatchingProgress(item));
      if (item.media_type === "tv" && (item.tracked || isWatching) && item.next_episode_to_air?.air_date) {
        const airDay = String(item.next_episode_to_air.air_date).slice(0, 10);
        const dismissKey = `${item.key}_S${item.next_episode_to_air.season_number}E${item.next_episode_to_air.episode_number}_${airDay}`;
        if (dismissedMap[dismissKey]) continue;
        const ep = item.next_episode_to_air;
        const stamp = `${item.key}_S${ep.season_number}E${ep.episode_number}`;
        if (String(ep.air_date).slice(0, 10) <= today && !notified[stamp]) {
          alertsSent++;
          notified[stamp] = true;
          const title = `🎬 פרק חדש זמין: ${item.title}!`;
          const body = `עונה ${ep.season_number} פרק ${ep.episode_number}${ep.name ? ` (${ep.name})` : ""} יצא היום!`;
          showToast(`${title} ${body}`, "success");
          await sendLocalNotification(title, body);
        }
      }
    }

    // 2) בדיקה חיה מול TMDB ו-TVMaze לכל הסרטים והסדרות שסומנו ב-"🔔 במעקב"
    const trackedItems = Object.values(state.library).filter(i => i.tracked);
    const lastCheckTs = Number(localStorage.getItem(STORAGE_KEYS.LAST_TRACK_CHECK) || 0);
    const shouldPollLive = trackedItems.length > 0 && state.settings.tmdbKey.trim() && navigator.onLine &&
      (isManualTest || (Date.now() - lastCheckTs > 2 * 60 * 60 * 1000));

    if (shouldPollLive) {
      localStorage.setItem(STORAGE_KEYS.LAST_TRACK_CHECK, String(Date.now()));
      if (isManualTest) showToast(`🔔 בודק עדכונים חיים עבור ${trackedItems.length} תכנים במעקב...`, "info");

      const chunkSize = 4;
      for (let i = 0; i < trackedItems.length; i += chunkSize) {
        await Promise.all(trackedItems.slice(i, i + chunkSize).map(async (item) => {
          try {
            const oldMeta = item.trackMeta || buildTrackMeta(item);
            // ניקוי מטמון זיכרון כדי לקבל מידע חי מהשרת
            const fresh = await enrichMediaItem({ id: item.id, media_type: item.media_type, title: item.title });
            const newMeta = buildTrackMeta(fresh);
            const updates = [];

            if (item.media_type === "tv") {
              if (newMeta.seasons > oldMeta.seasons) {
                updates.push(`עונה חדשה (${newMeta.seasons}) נוספה!`);
              }
              if (newMeta.episodes > oldMeta.episodes) {
                updates.push(`נוספו פרקים חדשים (סה״כ ${newMeta.episodes} פרקים)`);
              }
              if (newMeta.nextAirDate && newMeta.nextAirDate !== oldMeta.nextAirDate) {
                updates.push(`נקבע תאריך לפרק הבא: ${fresh.next_episode_to_air?.air_date || newMeta.nextAirDate}`);
              }
            } else {
              if (newMeta.collectionCount > oldMeta.collectionCount) {
                updates.push(`סרט המשך חדש נוסף לעולם התוכן (${newMeta.collectionCount} סרטים)!`);
              }
            }

            if (oldMeta.status && newMeta.status && newMeta.status !== oldMeta.status) {
              updates.push(`סטטוס עודכן: ${newMeta.status}`);
            }
            if (newMeta.trailerKey && newMeta.trailerKey !== oldMeta.trailerKey) {
              updates.push("יצא טריילר רשמי חדש!");
            }

            const updatedEntry = {
              ...item,
              status: fresh.status || item.status,
              number_of_seasons: fresh.number_of_seasons ?? item.number_of_seasons,
              number_of_episodes: fresh.number_of_episodes ?? item.number_of_episodes,
              collection_count: fresh.collection_count ?? item.collection_count,
              next_episode_to_air: fresh.next_episode_to_air || item.next_episode_to_air,
              trailer_key: fresh.trailer_key || item.trailer_key,
              ratings: fresh.ratings || item.ratings,
              tracked: true,
              trackMeta: newMeta
            };

            if (updates.length > 0) {
              const stamp = `${item.key}_UPD_${JSON.stringify(newMeta)}`;
              if (!notified[stamp]) {
                notified[stamp] = true;
                alertsSent++;
                const notifTitle = `🔔 עדכון חדש: ${item.title}`;
                const notifBody = updates.join(" • ");
                showToast(`${notifTitle} — ${notifBody}`, "success");
                await sendLocalNotification(notifTitle, notifBody);
              }
              await saveItemToCloud(updatedEntry);
            } else if (!item.trackMeta) {
              await saveItemToCloud(updatedEntry);
            }
          } catch (err) {
            console.warn("Track poll error:", item.key, err);
          }
        }));
      }
    }

    localStorage.setItem(STORAGE_KEYS.NOTIFIED_EPS, JSON.stringify(notified));
    if (alertsSent > 0) scheduleUserProfileCloudSave();

    if (isManualTest && alertsSent === 0) {
      if (Notification.permission === "granted") {
        await sendLocalNotification(
          "Meir Director's Cut 🔔",
          trackedItems.length > 0
            ? `נבדקו ${trackedItems.length} תכנים במעקב — הכל מעודכן! תקבל התראה מיד כשייצא עדכון חדש.`
            : "מערכת ההתראות פעילה! סמן 🔔 'עקוב לעדכונים' על כל סרט או סדרה כדי לקבל התראות."
        );
      }
      showToast(
        trackedItems.length > 0
          ? `✅ נבדקו ${trackedItems.length} תכנים במעקב — אין עדכון חדש כרגע.`
          : "🔔 מערכת ההתראות פעילה! פתח סרט או סדרה ולחץ 'עקוב לעדכונים'.",
        "info"
      );
    }
  } finally {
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
  const today = new Date().toISOString().slice(0, 10);
  const twoWeeksAgo = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  const dismissed = getDismissedNotifs();
  const newOrUpcoming = [];

  Object.values(state.library).forEach(item => {
    const isWatching = Boolean(getTvWatchingProgress(item));
    // מציג אך ורק סדרות שסימנת עליהן מעקב פעיל (🔔) או שאתה צופה בהן כרגע (סימנת פרקים)
    if (!item.tracked && !isWatching) return;

    if (item.media_type === "tv" && item.next_episode_to_air?.air_date) {
      const airDate = String(item.next_episode_to_air.air_date).slice(0, 10);
      const season = item.next_episode_to_air.season_number || 1;
      const ep = item.next_episode_to_air.episode_number || 1;
      const notifId = `${item.key}_S${season}E${ep}_${airDate}`;
      if (dismissed[notifId]) return;

      const isNew = airDate <= today && airDate >= twoWeeksAgo;
      const isUpcoming = airDate > today;
      if (isNew || isUpcoming) {
        newOrUpcoming.push({
          notifId,
          item,
          airDate,
          airDisplay: item.next_episode_to_air.air_date,
          season,
          ep,
          epName: item.next_episode_to_air.name || "",
          isNew,
          isWatching
        });
      }
    }
  });

  newOrUpcoming.sort((a, b) => {
    if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
    return a.airDate.localeCompare(b.airDate);
  });
  return newOrUpcoming;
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
          <strong>📲 התקן את Meir Director's Cut כאפליקציה</strong>
          <div class="notif-ep-sub">מסך מלא, גישה מהירה ממסך הבית, אופליין והתראות</div>
        </div>
        <button id="btnNotifInstallPwa" type="button" class="btn btn-sm btn-accent">📲 התקן עכשיו</button>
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
        🔔 אין כרגע התראות חדשות לסדרות שאתה צופה בהן או עוקב אחריהן.<br/>
        <span style="font-size:0.78rem;opacity:0.85;">(${trackedCount} תכנים במעקב פעיל • לחץ "🔄 בדוק עכשיו" לבדיקה חיה)</span>
      </div>
    `;
  } else {
    listEl.innerHTML = `
      <div class="notif-clear-row">
        <span class="muted-text">${epItems.length} התראות פעילות (החלק הצידה או לחץ ✕ למחיקה)</span>
        <button id="btnClearAllNotifs" type="button" class="btn btn-sm btn-danger">🧹 מחק הכל</button>
      </div>
      ${epItems.map(x => `
        <div class="notif-ep-item" data-notif-open="${escapeHtml(x.item.key)}" data-notif-id="${escapeHtml(x.notifId)}">
          <img src="${posterUrl(x.item.poster_path, "w185")}" alt="${escapeHtml(x.item.title)}" loading="lazy" />
          <div class="notif-ep-body">
            <div class="notif-ep-title">${escapeHtml(x.item.title)}</div>
            <div class="notif-ep-sub">S${x.season}E${x.ep}${x.epName ? ` — ${escapeHtml(x.epName)}` : ""}</div>
            <div class="badge-cluster" style="margin-top:2px;">
              <span class="badge ${x.isNew ? "badge-ongoing" : "badge-next-ep"}">${x.isNew ? "🆕 יצא חדש!" : `📅 ${escapeHtml(x.airDisplay)}`}</span>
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
      <img src="${state.user.photoURL || "./icon.svg"}" alt="User" />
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
        <div class="muted-text">${hasCfg ? "התחבר עם Google כדי לסנכרן בין מכשירים בענן." : "הזן Firebase Config למטה או ב-app.js כדי להפעיל סנכרון ענן."}</div>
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
  document.getElementById("inputFirebaseJson").value = state.settings.firebaseConfig
    ? JSON.stringify(state.settings.firebaseConfig, null, 2)
    : "";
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
    settings: state.settings,
    feedMemory: loadFeedMemory(),
    cms: state.cms,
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
      state.settings = { ...state.settings, ...parsed.settings, updatedAt: new Date().toISOString() };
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
    if (parsed.cms && typeof parsed.cms === "object") {
      await saveCmsConfig(parsed.cms, "");
    }
    await saveUserProfileToCloud(true, true);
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
      `firebaseConfig: ${state.settings.firebaseConfig ? JSON.stringify(state.settings.firebaseConfig) : ""}`,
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
      settings: state.settings,
      feedMemory: loadFeedMemory(),
      cms: state.cms,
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
    const settingKeys = ["lang", "region", "adBlockEnabled", "tmdbKey", "mdblistKey", "omdbKey", "geminiKey", "firebaseConfig"];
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

    if (payload?.cms && typeof payload.cms === "object") {
      await saveCmsConfig(payload.cms, "");
    }
    await saveUserProfileToCloud(true, true);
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
    if (!document.getElementById("cmsCtxBackdrop")?.hidden) {
      closeCmsContextMenu();
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }
    if (!document.getElementById("liveEditDrawer")?.hidden) {
      closeLiveEditDrawer(true);
      if (history.state?.mdcRoot) {
        hasUserActivatedGuard = false;
        try { history.pushState({ mdcGuard: true, seq: ++backNavSeq }, "", location.href); } catch {}
      }
      return;
    }
    if (!document.getElementById("cmsStudioModal")?.classList.contains("hidden")) {
      closeCmsStudioModal({ fromBack: true });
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
  const viewChanged = viewName !== currentActiveView;
  if (!opts.fromBack && viewChanged) {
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
  if (!opts.skipSave) {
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
  if (viewName === "library") {
    renderLibrary();
    if (state.user && state.isApproved && (!state.cloudInitialLoaded || Object.keys(state.library).length === 0) && navigator.onLine) {
      pullAllMediaFromServer(state.user.uid, true);
    }
  }
  if (viewName === "recs") renderSmartRecommendations();
  if (viewName === "stats") {
    renderStats();
    if (state.user && state.isApproved && (!state.cloudInitialLoaded || Object.keys(state.library).length === 0) && navigator.onLine) {
      pullAllMediaFromServer(state.user.uid, true);
    }
  }
  if (viewName === "account") { populateSettingsInputs(); renderAccountCard(); }
  if (opts.preserveScroll) tryApplyPendingScroll();
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(err => console.warn("SW error:", err));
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
    closeCmsQuickMenu();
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
    if (e.key === "Escape") {
      if (!document.getElementById("cmsCtxBackdrop")?.hidden) { closeCmsContextMenu(); return; }
      if (!document.getElementById("liveEditDrawer")?.hidden) { closeLiveEditDrawer(true); return; }
      if (!document.getElementById("cmsStudioModal")?.classList.contains("hidden")) { document.getElementById("btnDiscardCmsStudio")?.click(); return; }
      closeCmsQuickMenu();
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

  // שמירת מיקום גלילה אוטומטית להמשך מדויק אחרי רענון
  let scrollSaveTimer = null;
  window.addEventListener("scroll", () => {
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(() => {
      saveSessionState({ scrollY: Math.round(window.scrollY || 0) });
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
  document.getElementById("advancedSearchForm").addEventListener("submit", runAdvancedSearch);

  // הגדרות וחשבון
  document.getElementById("settingLang").addEventListener("change", async (e) => {
    state.settings.lang = e.target.value;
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
    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal();
    const synced = await saveUserProfileToCloud(true);
    showToast(synced ? "אזור הסטרימינג עודכן וסונכרן לענן! ☁️" : "אזור הסטרימינג עודכן מקומית!", "success");
  });

  document.getElementById("btnSaveApiSettings").addEventListener("click", async () => {
    const prevFbId = state.settings.firebaseConfig?.projectId || "";
    state.settings.tmdbKey = document.getElementById("inputTmdbKey").value.trim();
    state.settings.mdblistKey = document.getElementById("inputMdblistKey").value.trim();
    state.settings.omdbKey = document.getElementById("inputOmdbKey").value.trim();
    state.settings.geminiKey = document.getElementById("inputGeminiKey").value.trim();
    const fbRaw = document.getElementById("inputFirebaseJson").value.trim();

    if (fbRaw) {
      try {
        const parsedFb = parseFirebaseConfigInput(fbRaw);
        state.settings.firebaseConfig = parsedFb;
        document.getElementById("inputFirebaseJson").value = JSON.stringify(parsedFb, null, 2);
      } catch (err) {
        return showToast(`שגיאה ב-Firebase Config: ${err.message}`, "error");
      }
    } else {
      state.settings.firebaseConfig = null;
    }

    state.settings.updatedAt = new Date().toISOString();
    saveSettingsToLocal(true);
    const newFbId = state.settings.firebaseConfig?.projectId || "";

    if (state.fbApp && newFbId && newFbId !== prevFbId) {
      showToast("הגדרות Firebase נשמרו! טוען מחדש לחיבור לענן...", "success");
      setTimeout(() => location.reload(), 700);
      return;
    }

    initFirebaseIfConfigured();
    const synced = await saveUserProfileToCloud(true, true);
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
      const pulledCount = await pullAllMediaFromServer(state.user.uid, true);
      showToast(`☁️ סנכרון הושלם! נטענו ${pulledCount} פריטים לרשימות ולסטטיסטיקות.`, "success");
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
function getLegalCopy() {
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
  if (state.settings.lang === "en") {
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

function renderLegalCopyrightUI() {
  const copy = getLegalCopy();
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
      <p><strong>${escapeHtml(copy.ownerLine)}</strong></p>
      <p>${escapeHtml(copy.body1)}</p>
      <hr class="legal-divider" />
      <p><strong>⚠️ </strong>${escapeHtml(copy.disclaimer)}</p>
    `;
  }
  if (mAdmin) mAdmin.textContent = copy.adminBtn;
  if (mAccept) mAccept.textContent = copy.acceptBtn;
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
    footer.className = "settings-copyright-footer full-span";
    footer.innerHTML = `
      <span id="settingsCopyrightText"></span>
      <button type="button" id="btnOpenLegalFromSettings" class="footer-legal-link"></button>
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
          <h3 id="legalModalTitle"></h3>
        </div>
        <div id="legalModalCardBody" class="legal-notice-card"></div>
        <div class="legal-modal-footer">
          <button id="btnLegalAdminLogin" type="button" class="btn btn-sm btn-glass"></button>
          <button id="btnLegalAccept" type="button" class="btn btn-sm btn-primary"></button>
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
function canEditCms() {
  return Boolean(isCurrentUserAdmin() || !state.user);
}

function setCmsSyncStatus(status, label) {
  const dot = document.getElementById("cmsSyncDot");
  const txt = document.getElementById("cmsSyncStatusLabel");
  const badge = document.getElementById("accountCmsStatusBadge");
  if (dot) dot.className = `cms-dot ${status === "online" ? "" : status}`.trim();
  if (txt) txt.textContent = label;
  if (badge) badge.textContent = label;
}

function closeCmsQuickMenu() {
  document.getElementById("cmsQuickMenu")?.classList.add("hidden");
}

function updateCmsAdminVisibility() {
  const allow = canEditCms();
  document.getElementById("btnHeaderCmsMenu")?.classList.toggle("hidden", !allow);
  document.getElementById("accountCmsCard")?.classList.toggle("hidden", !allow);
  if (!allow) {
    closeCmsQuickMenu();
    if (state.liveEditMode) setLiveEditMode(false);
  }
  const lbl = document.getElementById("cmsAdminLabel");
  if (lbl) lbl.textContent = isCurrentUserAdmin() ? "👑 ניהול האתר (ענן)" : "🛠️ עריכת האתר (מקומי)";
  setCmsSyncStatus("online", isCurrentUserAdmin() ? "מסונכרן לענן ✓" : "שמירה מקומית ✓");
}

function subscribeCmsFromCloud() {
  if (!state.db) return;
  if (state.unsubCms) { state.unsubCms(); state.unsubCms = null; }
  state.unsubCms = onSnapshot(doc(state.db, "siteConfig", "main"), (snap) => {
    if (!snap.exists() || state.liveEditSession) return;
    state.cms = mergeCmsConfig(snap.data());
    safeStorageSet(STORAGE_KEYS.CMS, JSON.stringify(state.cms));
    applyCmsToDom();
    setCmsSyncStatus("online", "מסונכרן לענן ✓");
  }, () => {});
}

async function saveCmsConfig(nextCms = state.cms, msg = "✅ שינויי העריכה נשמרו ופורסמו!") {
  state.cms = mergeCmsConfig(nextCms);
  safeStorageSet(STORAGE_KEYS.CMS, JSON.stringify(state.cms));
  applyCmsToDom();
  if (state.db && isCurrentUserAdmin()) {
    if (new Blob([JSON.stringify(state.cms)]).size > 950000) {
      showToast("⚠️ הגדרות האתר חורגות ממגבלת 1MB בענן (הקטן תמונה ונסה שוב)", "error");
      return;
    }
    setCmsSyncStatus("saving", "שומר לענן...");
    try {
      await setDoc(doc(state.db, "siteConfig", "main"), sanitizeForFirestore(state.cms));
      setCmsSyncStatus("online", "מסונכרן לענן ✓");
    } catch (e) {
      setCmsSyncStatus("error", "שגיאת שמירה");
      showToast(`❌ שמירת CMS לענן נכשלה (פרסם firestore.rules המעודכן): ${e.message}`, "error");
      return;
    }
  }
  if (msg) showToast(msg, "success");
}

async function compressCmsImage(file, maxW = 800, maxLen = 240000) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const sc = Math.min(1, maxW / img.width);
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        let q = 0.82, out = cv.toDataURL("image/jpeg", q);
        while (out.length > maxLen && q > 0.35) { q -= 0.1; out = cv.toDataURL("image/jpeg", q); }
        resolve(out);
      };
      img.onerror = reject; img.src = reader.result;
    };
    reader.onerror = reject; reader.readAsDataURL(file);
  });
}

function applyCmsTheme(cms = state.cms) {
  let st = document.getElementById("cmsDynamicThemeStyle");
  if (!st) { st = document.createElement("style"); st.id = "cmsDynamicThemeStyle"; document.head.appendChild(st); }
  const th = cms.theme || {};
  const ly = cms.layout || {};
  const safeCss = IS_SAFE_MODE ? "" : String(th.customCss || "").replace(/<\/style/gi, "");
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
    .media-grid { grid-template-columns: repeat(auto-fill, minmax(${Math.max(130, Math.min(280, Number(ly.cardMinWidth) || 175))}px, 1fr)); }
    .media-card, .panel-box { border-radius: var(--radius); }
    ${safeCss}
  `;
}

function wrapCmsTextPreservingControls(el) {
  let slot = el.querySelector(":scope > .cms-text-slot");
  if (!slot) {
    const isPreserved = (node) =>
      node.nodeType === 1 && node.matches("input, select, textarea, .count-badge, .live-edit-pencil");
    const movable = Array.from(el.childNodes).filter(n => !isPreserved(n));
    slot = document.createElement("span");
    slot.className = "cms-text-slot";
    const anchor = movable[0] || null;
    if (anchor) el.insertBefore(slot, anchor);
    else el.appendChild(slot);
    movable.forEach(n => slot.appendChild(n));
  }
  el.dataset.cmsPreserveChildren = "1";
  if (!el.dataset.cmsDefaultHtml) el.dataset.cmsDefaultHtml = slot.innerHTML;
  if (!el.dataset.cmsDefaultText) el.dataset.cmsDefaultText = slot.textContent.trim();
  return slot;
}

function getCmsCleanText(el) {
  if (!el) return "";
  if (el.dataset.cmsPreserveChildren === "1") {
    const slot = el.querySelector(":scope > .cms-text-slot");
    return (slot ? slot.textContent : el.dataset.cmsDefaultText || "").trim();
  }
  return Array.from(el.childNodes)
    .filter(n => !(n.nodeType === 1 && n.matches(".live-edit-pencil, .count-badge")))
    .map(n => n.textContent || "")
    .join("")
    .trim();
}

function registerInlineCmsTargets() {
  const skipInside = "#cmsStudioModal, #liveEditDrawer, #cmsQuickMenu, #cmsCtxBackdrop, #floatingEditDock, #cardStack, #libraryGrid, #recsSections, #aiRecsResults, #searchResultsGrid, #detailModalContent, #adminUsersList .admin-user-row, #statsKpiGrid, #statsGenresChart, #statsUpcomingList, #statsBadgesGrid, #continueWatchingStrip, #accountUserCard";
  const skipIds = new Set(["syncBadge", "notifBellBadge", "adShieldCounterBadge", "apiTestOutput", "notifStatusLabel", "searchResultsStatus", "aiRecsStatus", "cwSummaryBadge"]);
  let idx = 0;

  document.querySelectorAll(
    "main h2, main h3, main p, main label, main button, main a, .swipe-hints, .cw-header strong, " +
    "#apiNoticeBanner span, #apiNoticeBanner button, #settingsCopyrightText, #btnOpenLegalFromSettings, #adminUsersSummary, #adListsStatus"
  ).forEach(el => {
    if (el.dataset.cmsText || el.closest(skipInside)) return;
    if (el.id && skipIds.has(el.id)) return;
    if (el.matches(".action-fab") || el.querySelector(".fab-icon")) return;
    if (el.parentElement?.closest("[data-cms-text]")) return;

    const hasControls = Boolean(el.querySelector("input, select, textarea, .count-badge"));
    if (!hasControls && el.children.length > 0 && !el.matches("button, a, label, .cat-tab, .pill, .chip-btn, p")) return;

    const stableKey = el.id ? `id:${el.id}`
      : el.getAttribute("data-admin-filter") ? `admTab:${el.getAttribute("data-admin-filter")}`
      : el.getAttribute("data-cat") ? `libTab:${el.getAttribute("data-cat")}`
      : el.getAttribute("data-deck-type") ? `deck:${el.getAttribute("data-deck-type")}`
      : el.querySelector("input[id]") ? `lblFor:${el.querySelector("input[id]").id}`
      : el.getAttribute("for") ? `for:${el.getAttribute("for")}`
      : el.getAttribute("data-i18n") ? `i18n:${el.getAttribute("data-i18n")}`
      : `auto:${el.tagName}:${idx++}`;

    if (hasControls) {
      const slot = wrapCmsTextPreservingControls(el);
      if (!slot.textContent.trim()) return;
      el.dataset.cmsText = stableKey;
    } else {
      const txt = getCmsCleanText(el);
      if (txt.length < 2) return;
      el.dataset.cmsText = stableKey;
      el.dataset.cmsDefaultText = txt;
    }
    if (el.tagName === "A" && !el.dataset.cmsDefaultHref) {
      el.dataset.cmsDefaultHref = el.getAttribute("href") || "";
    }
  });

  document.querySelectorAll("main input[placeholder], main textarea[placeholder]").forEach(inp => {
    if (!inp.id || inp.dataset.cmsPhKey || inp.closest("#cmsStudioModal, #liveEditDrawer")) return;
    inp.dataset.cmsPhKey = `ph:${inp.id}`;
    inp.dataset.cmsDefaultPh = inp.placeholder || "";
  });

  document.querySelectorAll("main select[id]").forEach(sel => {
    if (sel.dataset.cmsSelectKey || sel.closest("#cmsStudioModal, #liveEditDrawer")) return;
    sel.dataset.cmsSelectKey = `sel:${sel.id}`;
    Array.from(sel.options).forEach(o => {
      if (!o.dataset.cmsDefaultText) o.dataset.cmsDefaultText = o.textContent.trim();
    });
  });

  document.querySelectorAll("main .panel-box, main .search-panel, main .taste-summary, main .continue-watching-box").forEach((panel, pIdx) => {
    if (panel.dataset.cmsPanelKey || panel.closest("#cmsStudioModal, #liveEditDrawer")) return;
    const secId = panel.closest("section")?.id || "main";
    panel.dataset.cmsPanelKey = panel.id ? `id:${panel.id}` : `panel:${secId}:${pIdx}`;
  });
}

function applyCmsCustomCode(forceRun = false) {
  const cc = state.cms?.customCode || {};
  const on = cc.enabled !== false && !IS_SAFE_MODE;
  const topHost = document.getElementById("cmsCustomHtmlTop");
  if (topHost) {
    const html = on ? String(cc.htmlTop || "").trim() : "";
    topHost.hidden = !html;
    if (state.lastCustomHtmlTop !== html) { topHost.innerHTML = html; state.lastCustomHtmlTop = html; }
  }
  const botHost = document.getElementById("cmsCustomHtmlBottom");
  if (botHost) {
    const html = on ? String(cc.htmlBottom || "").trim() : "";
    botHost.hidden = !html;
    if (state.lastCustomHtmlBottom !== html) { botHost.innerHTML = html; state.lastCustomHtmlBottom = html; }
  }
  window.MDC_API = { state, applyCmsToDom, showToast, openCmsStudio, setLiveEditMode };
  const jsCode = on ? String(cc.js || "").trim() : "";
  if (jsCode && (forceRun || jsCode !== state.lastCustomJs)) {
    state.lastCustomJs = jsCode;
    try { new Function("api", jsCode)(window.MDC_API); }
    catch (err) { showToast(`⚠️ שגיאת JS מותאם: ${err.message}`, "error"); }
  } else if (!jsCode) state.lastCustomJs = "";
}

function applyCmsToDom() {
  const cms = state.cms || DEFAULT_CMS_CONFIG;
  registerInlineCmsTargets();
  applyCmsTheme(cms);

  if (cms.pageTitle) document.title = cms.pageTitle;
  document.querySelectorAll(".brand-cut-pill, .brand-cut-pill-lg").forEach(el => { if (cms.brandName) el.textContent = cms.brandName; });
  const logoSrc = cms.brandLogo || "./icon.png";
  document.querySelectorAll(".header-logo, .auth-logo, .pwa-banner-icon").forEach(im => { im.src = logoSrc; });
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
    if (tx && cfg.label && (cfg.label !== defLbl || state.settings.lang === "he")) {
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
        if (state.liveEditMode) return;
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
  document.querySelector(".swipe-hints")?.classList.toggle("hidden", v.showSwipeHints === false);
  document.querySelector(".swipe-actions")?.classList.toggle("hidden", v.showSwipeActions === false);
  document.querySelector(".ai-ask-box")?.classList.toggle("hidden", v.showAiBox === false);
  if (v.showContinueWatching === false) document.getElementById("continueWatchingSection")?.classList.add("hidden");
  document.getElementById("settingsCopyrightFooter")?.classList.toggle("hidden", v.showFooter === false);

  if (cms.authGate?.subtitle) { const s = document.querySelector("#authGate .auth-subtitle"); if (s) s.textContent = cms.authGate.subtitle; }
  if (cms.authGate?.loginBtn) { const b = document.querySelector("#btnGoogleLoginGate [data-i18n]"); if (b) b.textContent = cms.authGate.loginBtn; }
  if (cms.authGate?.localBtn) { const b = document.querySelector("#btnContinueLocal [data-i18n]"); if (b) b.textContent = cms.authGate.localBtn; }

  renderLegalCopyrightUI();

  const ov = cms.textOverrides || {};
  const linkOv = cms.linkOverrides || {};
  const pStyles = cms.panelStyles || {};

  document.querySelectorAll("[data-cms-text]").forEach(el => {
    const key = el.dataset.cmsText;
    const val = ov[key];

    if (el.id === "adminUsersSummary") {
      if (val !== undefined && val !== "") {
        const c = { pending: 0, approved: 0, rejected: 0, all: state.adminUsers.length };
        state.adminUsers.forEach(u => { if (c[u.status] !== undefined) c[u.status]++; });
        el.textContent = val
          .replace(/\{pending\}/g, c.pending)
          .replace(/\{approved\}/g, c.approved)
          .replace(/\{rejected\}/g, c.rejected)
          .replace(/\{all\}/g, c.all);
      } else if (el.dataset.cmsDefaultText) {
        el.textContent = el.dataset.cmsDefaultText;
      }
    } else if (el.dataset.cmsPreserveChildren === "1") {
      const slot = el.querySelector(":scope > .cms-text-slot");
      if (slot) {
        if (val !== undefined && val !== "") {
          slot.textContent = val;
        } else {
          if (el.dataset.cmsDefaultHtml) slot.innerHTML = el.dataset.cmsDefaultHtml;
          slot.querySelectorAll("[data-i18n]").forEach(sp => {
            const k = sp.getAttribute("data-i18n");
            if (I18N[state.settings.lang]?.[k]) sp.textContent = I18N[state.settings.lang][k];
          });
        }
      }
    } else if (val !== undefined && val !== "") {
      el.textContent = val;
    } else if (el.hasAttribute("data-i18n")) {
      const k = el.getAttribute("data-i18n");
      if (I18N[state.settings.lang]?.[k]) el.textContent = I18N[state.settings.lang][k];
    } else if (el.dataset.cmsDefaultText) {
      el.textContent = el.dataset.cmsDefaultText;
    }

    if (el.tagName === "A") {
      const customHref = linkOv[key];
      if (customHref) el.setAttribute("href", customHref);
      else if (el.dataset.cmsDefaultHref !== undefined) el.setAttribute("href", el.dataset.cmsDefaultHref);
    }
  });

  document.querySelectorAll("[data-cms-ph-key]").forEach(inp => {
    const val = ov[inp.dataset.cmsPhKey];
    inp.placeholder = (val !== undefined && val !== "") ? val : (inp.dataset.cmsDefaultPh || "");
  });

  document.querySelectorAll("[data-cms-select-key]").forEach(sel => {
    Array.from(sel.options).forEach(opt => {
      const optKey = `opt:${sel.id}:${opt.value}`;
      const val = ov[optKey];
      if (val !== undefined && val !== "") {
        opt.textContent = val;
      } else if (opt.hasAttribute("data-i18n")) {
        const k = opt.getAttribute("data-i18n");
        if (I18N[state.settings.lang]?.[k]) opt.textContent = I18N[state.settings.lang][k];
      } else if (opt.dataset.cmsDefaultText) {
        opt.textContent = opt.dataset.cmsDefaultText;
      }
    });
  });

  document.querySelectorAll("[data-cms-panel-key]").forEach(panel => {
    const st = pStyles[panel.dataset.cmsPanelKey] || {};
    panel.classList.toggle("cms-panel-hidden", st.hidden === true);
    panel.style.background = st.bg || "";
    panel.style.borderColor = st.border || "";
  });

  applyCmsCustomCode(false);
  if (state.liveEditMode) mountLiveEditPencils();
}

function setLiveEditMode(on) {
  const next = Boolean(on && canEditCms());
  if (next && !state.liveEditMode) {
    state.liveSessionSnapshot = JSON.parse(JSON.stringify(state.cms));
    state.liveSessionDirty = false;
    state.clickTextEditEnabled = true;
  } else if (!next) {
    state.liveSessionSnapshot = null; state.liveSessionDirty = false;
    closeCmsContextMenu(); closeLiveEditDrawer(true);
  }
  state.liveEditMode = next;
  document.body.classList.toggle("live-edit-mode", next);
  document.body.classList.toggle("cms-text-edit-mode", next && state.clickTextEditEnabled);
  const dock = document.getElementById("floatingEditDock");
  if (dock) dock.hidden = !next;
  const btn = document.getElementById("btnToggleLiveEdit");
  if (btn) btn.textContent = next ? "✅ שמור וצא מעריכה" : "🪄 מצב עריכה חי בדף";
  const accBtn = document.getElementById("btnAccountLiveEdit");
  if (accBtn) accBtn.textContent = next ? "✅ שמור וצא מעריכה" : "🪄 הפעל מצב עריכה חי בדף";
  document.getElementById("btnHeaderCmsMenu")?.classList.toggle("is-editing", next);
  closeCmsQuickMenu();

  if (next) {
    mountLiveEditPencils();
    showToast("✏️ מצב עריכה חי פעיל — לחץ על עיפרון, טקסט או לחיצה ארוכה/קליק ימני על כל אלמנט!", "success");
  } else {
    document.querySelectorAll(".live-edit-pencil").forEach(p => p.remove());
    document.querySelectorAll("[data-live-editable]").forEach(e => e.removeAttribute("data-live-editable"));
  }
}

function attachLivePencil(el, label, onClick) {
  if (!el) return;
  el.setAttribute("data-live-editable", "1");
  el.querySelector(":scope > .live-edit-pencil")?.remove();
  const pen = document.createElement("span");
  pen.className = "live-edit-pencil"; pen.title = `ערוך: ${label}`; pen.textContent = "✏️";
  pen.onclick = (e) => { e.preventDefault(); e.stopPropagation(); onClick(el); };
  el.appendChild(pen);
}

function openQuickMediaLiveEditor(el, item) {
  openLiveEditDrawer({
    el, title: `עריכת כותר: ${item.title || ""}`,
    fields: [
      { label: "שם הסרט/סדרה", get: () => item.title || "", set: v => item.title = v },
      { label: "שנה", get: () => item.release_year || "", set: v => item.release_year = v },
      { label: "תקציר", type: "textarea", get: () => item.overview || "", set: v => item.overview = v },
      { label: "פוסטר (קישור או העלאה)", type: "image", get: () => item.poster_path || "", set: v => item.poster_path = v },
      { label: "מזהה טריילר YouTube (או קישור מלא)", dir: "ltr", get: () => item.trailer_key || "", set: v => {
        const m = String(v || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,20})/);
        item.trailer_key = m ? m[1] : String(v || "").trim();
      }}
    ],
    onSave: async () => {
      const starters = getActiveStarterCatalog();
      const sIdx = starters.findIndex(x => itemKey(x.media_type, x.id) === item.key || (x.id === item.id && x.media_type === item.media_type));
      if (sIdx >= 0) {
        const nextStarters = JSON.parse(JSON.stringify(starters));
        nextStarters[sIdx] = { ...nextStarters[sIdx], ...item };
        state.cms.starterCatalog = nextStarters;
        await saveCmsConfig(state.cms, "✅ הכותר עודכן בקטלוג הפתיחה!");
      }
      if (state.library[item.key]) await saveItemToCloud(item);
      const dIdx = state.deck.findIndex(x => (x.key || itemKey(x.media_type, x.id)) === item.key);
      if (dIdx >= 0) state.deck[dIdx] = { ...state.deck[dIdx], ...item };
      renderDeck(); renderLibrary();
    }
  });
}

function mountLiveEditPencils() {
  if (!state.liveEditMode) return;
  attachLivePencil(document.getElementById("btnHeaderHome"), "לוגו ושם האתר", (el) => openLiveEditDrawer({
    el, title: "עריכת זהות ולוגו האתר",
    fields: [
      { label: "שם המותג בכותרת", get: () => state.cms.brandName, set: v => state.cms.brandName = v },
      { label: "כותרת דף הדפדפן", get: () => state.cms.pageTitle, set: v => state.cms.pageTitle = v },
      { label: "לוגו האתר", type: "image", get: () => state.cms.brandLogo, set: v => state.cms.brandLogo = v }
    ]
  }));
  document.querySelectorAll(".bottom-nav .nav-item").forEach(btn => {
    const k = btn.getAttribute("data-view");
    if (!state.cms.navTabs?.[k]) return;
    attachLivePencil(btn, `לשונית ${state.cms.navTabs[k].label}`, (el) => openLiveEditDrawer({
      el, title: `עריכת לשונית תפריט (${k})`,
      fields: [
        { label: "אייקון", get: () => state.cms.navTabs[k].icon, set: v => state.cms.navTabs[k].icon = v },
        { label: "שם הלשונית", get: () => state.cms.navTabs[k].label, set: v => state.cms.navTabs[k].label = v },
        { label: "הצג לשונית", type: "checkbox", get: () => state.cms.navTabs[k].visible !== false, set: v => state.cms.navTabs[k].visible = v }
      ]
    }));
  });
  const topSwipe = document.querySelector("#cardStack .tinder-card.top-card");
  if (topSwipe && state.deck[0]) {
    attachLivePencil(topSwipe, "עריכת כותר זה", () => openQuickMediaLiveEditor(topSwipe, state.deck[0]));
  }
  document.querySelectorAll("#libraryGrid .media-card").forEach(card => {
    const k = card.querySelector("[data-open-key]")?.getAttribute("data-open-key");
    if (k && state.library[k]) {
      attachLivePencil(card, "עריכת כותר, פוסטר וטריילר", () => openQuickMediaLiveEditor(card, state.library[k]));
    }
  });
  document.querySelectorAll("main [data-cms-panel-key]").forEach(panel => {
    if (panel.id === "accountCmsCard") return;
    const h = panel.querySelector("h2, h3, .cw-header strong")?.textContent?.trim() || "פאנל";
    attachLivePencil(panel, `עיצוב והצגת פאנל: ${h.slice(0, 26)}`, () => openPanelStyleEditor(panel));
  });
  attachLivePencil(document.getElementById("siteAnnouncementBar"), "פס הודעה עליון", () => openCmsStudio("identity"));
  attachLivePencil(document.getElementById("settingsCopyrightFooter"), "פוטר וזכויות יוצרים", () => openCmsStudio("identity"));
}

function openPlaceholderEditor(inp) {
  const phKey = inp?.dataset?.cmsPhKey;
  if (!phKey) return;
  openLiveEditDrawer({
    el: inp, title: "עריכת טקסט רמז בשדה (Placeholder)",
    fields: [{
      label: "טקסט רמז חדש (השאר ריק לאיפוס)",
      get: () => state.cms.textOverrides?.[phKey] ?? inp.placeholder ?? "",
      set: v => { if (v.trim()) state.cms.textOverrides[phKey] = v.trim(); else delete state.cms.textOverrides[phKey]; }
    }]
  });
}

function openSelectOptionsEditor(sel) {
  if (!sel?.id) return;
  openLiveEditDrawer({
    el: sel, title: "עריכת האפשרויות ברשימה הנפתחת",
    fields: Array.from(sel.options).map((opt, i) => {
      const optKey = `opt:${sel.id}:${opt.value}`;
      return {
        label: `אפשרות #${i + 1} (ריק = ברירת מחדל)`,
        get: () => state.cms.textOverrides?.[optKey] ?? opt.textContent.trim(),
        set: v => { if (v.trim()) state.cms.textOverrides[optKey] = v.trim(); else delete state.cms.textOverrides[optKey]; }
      };
    })
  });
}

function openPanelStyleEditor(panel) {
  const key = panel?.dataset?.cmsPanelKey;
  if (!key) return;
  state.cms.panelStyles = state.cms.panelStyles || {};
  const ensureEntry = () => {
    if (!state.cms.panelStyles[key]) state.cms.panelStyles[key] = {};
    return state.cms.panelStyles[key];
  };
  const h = panel.querySelector("h2, h3, .cw-header strong")?.textContent?.trim() || "פאנל";
  openLiveEditDrawer({
    el: panel, title: `עריכת פאנל: ${h.slice(0, 32)}`,
    fields: [
      {
        label: "הסתר פאנל זה מהמבקרים (נשאר גלוי בעמעום במצב עריכה)", type: "checkbox",
        get: () => state.cms.panelStyles?.[key]?.hidden === true,
        set: v => { ensureEntry().hidden = Boolean(v); }
      },
      {
        label: "צבע רקע מותאם לפאנל (CSS או #HEX — ריק לאיפוס)", dir: "ltr",
        get: () => state.cms.panelStyles?.[key]?.bg || "",
        set: v => { ensureEntry().bg = v.trim(); }
      },
      {
        label: "צבע מסגרת מותאם לפאנל (#HEX — ריק לאיפוס)", dir: "ltr",
        get: () => state.cms.panelStyles?.[key]?.border || "",
        set: v => { ensureEntry().border = v.trim(); }
      }
    ]
  });
}

function openSwipeActionEditor(fabBtn) {
  const act = fabBtn?.getAttribute("data-swipe-action");
  if (!act || !state.cms.swipeActions?.[act]) return;
  openLiveEditDrawer({
    el: fabBtn, title: `עריכת כפתור החלקה (${act.toUpperCase()})`,
    fields: [
      { label: "אייקון", get: () => state.cms.swipeActions[act].icon, set: v => state.cms.swipeActions[act].icon = v },
      { label: "כיתוב", get: () => state.cms.swipeActions[act].label, set: v => state.cms.swipeActions[act].label = v }
    ]
  });
}

function openLiveEditDrawer(spec) {
  if (state.liveEditSession) closeLiveEditDrawer(true);
  state.liveEditSession = { spec, snapCms: JSON.parse(JSON.stringify(state.cms)) };
  spec.el?.classList.add("live-editing-active");
  document.getElementById("liveEditTitle").textContent = `✏️ ${spec.title}`;
  const body = document.getElementById("liveEditFields");
  body.innerHTML = "";

  spec.fields.forEach(f => {
    const wrap = document.createElement("div");
    if (f.type === "checkbox") {
      wrap.innerHTML = `<label class="toggle-row"><input type="checkbox" ${f.get() ? "checked" : ""} /><span>${escapeHtml(f.label)}</span></label>`;
      wrap.querySelector("input").onchange = (e) => { f.set(e.target.checked); applyCmsToDom(); };
    } else if (f.type === "image") {
      wrap.innerHTML = `<label class="muted-text">${escapeHtml(f.label)}</label><div class="btn-row"><input class="input-glass" dir="ltr" style="flex:1;" value="${escapeHtml(f.get() || "")}" /><label class="btn btn-sm btn-primary" style="cursor:pointer;">📷 העלה<input type="file" accept="image/*" hidden /></label></div>`;
      const txt = wrap.querySelector('input:not([type="file"])');
      txt.oninput = () => { f.set(txt.value); applyCmsToDom(); };
      wrap.querySelector('input[type="file"]').onchange = async (e) => {
        const file = e.target.files?.[0]; if (!file) return;
        const dataUrl = await compressCmsImage(file, 800, 220000);
        f.set(dataUrl); txt.value = dataUrl; applyCmsToDom();
      };
    } else {
      wrap.innerHTML = `<label class="muted-text">${escapeHtml(f.label)}</label>${f.type === "textarea" ? `<textarea rows="3" class="input-glass"></textarea>` : `<input class="input-glass" />`}`;
      const inp = wrap.querySelector("input, textarea");
      if (f.dir) inp.dir = f.dir;
      inp.value = f.get() ?? "";
      inp.oninput = () => { f.set(inp.value); applyCmsToDom(); };
    }
    body.appendChild(wrap);
  });

  document.getElementById("btnLiveEditSave").onclick = async () => {
    if (spec.onSave) await spec.onSave();
    else await saveCmsConfig(state.cms);
    state.liveSessionDirty = true;
    state.liveEditSession = null;
    closeLiveEditDrawer(false);
  };
  document.getElementById("liveEditDrawer").hidden = false;
}

function closeLiveEditDrawer(revert = false) {
  if (revert && state.liveEditSession) {
    state.cms = mergeCmsConfig(state.liveEditSession.snapCms);
    applyCmsToDom();
  }
  state.liveEditSession = null;
  document.querySelectorAll(".live-editing-active").forEach(e => e.classList.remove("live-editing-active"));
  const d = document.getElementById("liveEditDrawer");
  if (d) d.hidden = true;
}

function openDirectTextEditor(el) {
  const key = el?.dataset?.cmsText;
  if (!key) return;
  const labelHint = el.id === "adminUsersSummary"
    ? "טקסט חדש (אפשר {approved}, {pending}, {rejected}, {all} • ריק לאיפוס)"
    : "טקסט חדש (השאר ריק לאיפוס לברירת המחדל)";
  const fields = [{
    label: labelHint, type: "textarea",
    get: () => state.cms.textOverrides?.[key] ?? getCmsCleanText(el),
    set: (v) => { if (v.trim()) state.cms.textOverrides[key] = v.trim(); else delete state.cms.textOverrides[key]; }
  }];
  if (el.tagName === "A") {
    fields.push({
      label: "קישור יעד (URL — השאר ריק לאיפוס)", dir: "ltr",
      get: () => state.cms.linkOverrides?.[key] ?? el.getAttribute("href") ?? "",
      set: (v) => {
        state.cms.linkOverrides = state.cms.linkOverrides || {};
        if (v.trim()) state.cms.linkOverrides[key] = v.trim();
        else delete state.cms.linkOverrides[key];
      }
    });
  }
  openLiveEditDrawer({ el, title: "עריכת טקסט ישירה", fields });
}

let activeInspectedCmsEl = null;
function closeCmsContextMenu() {
  const b = document.getElementById("cmsCtxBackdrop");
  if (b) b.hidden = true;
  if (activeInspectedCmsEl) { activeInspectedCmsEl.classList.remove("cms-inspected-target"); activeInspectedCmsEl = null; }
}

function openCmsContextMenu(target, x, y) {
  if (!target || target.closest("#cmsStudioModal, #liveEditDrawer, #cmsCtxBackdrop, #floatingEditDock, #cmsQuickMenu")) return;
  closeCmsContextMenu();
  const card = target.closest(".media-card, .tinder-card.top-card");
  const fab = target.closest(".action-fab[data-swipe-action]");
  const phEl = target.closest("[data-cms-ph-key]");
  const selEl = target.closest("[data-cms-select-key]");
  const txt = target.closest("[data-cms-text]");
  const panel = target.closest("[data-cms-panel-key]");
  const actions = [];

  if (fab) actions.push({ icon: "🔥", label: "ערוך כפתור החלקה (אייקון וטקסט)", primary: true, run: () => openSwipeActionEditor(fab) });
  if (phEl) actions.push({ icon: "✏️", label: "ערוך טקסט רמז בשדה (Placeholder)", primary: !fab, run: () => openPlaceholderEditor(phEl) });
  if (selEl) actions.push({ icon: "📋", label: "ערוך אפשרויות ברשימה הנפתחת", primary: !fab && !phEl, run: () => openSelectOptionsEditor(selEl) });
  if (txt) actions.push({ icon: "✏️", label: `ערוך טקסט: "${getCmsCleanText(txt).slice(0, 28)}"`, primary: !fab && !phEl && !selEl, run: () => openDirectTextEditor(txt) });
  if (card) {
    const k = card.dataset.key || card.querySelector("[data-open-key]")?.getAttribute("data-open-key");
    const it = (k && state.library[k]) || (k && state.deck.find(d => (d.key || itemKey(d.media_type, d.id)) === k));
    if (it) actions.push({ icon: "🎬", label: "ערוך כותר, פוסטר וטריילר", primary: !txt, run: () => openQuickMediaLiveEditor(card, it) });
  }
  if (panel && panel.id !== "accountCmsCard") {
    actions.push({ icon: "📦", label: "ערוך עיצוב / הסתר פאנל זה", run: () => openPanelStyleEditor(panel) });
  }
  actions.push(
    { sep: true },
    { icon: "🎨", label: "צבעים, פריסה ו-CSS חי", run: () => openCmsStudio("design") },
    { icon: "🧭", label: "תפריטים, כפתורי החלקה ו-AI", run: () => openCmsStudio("layout") },
    { icon: "🎛️", label: "פתח סטודיו עריכת הכל", run: () => openCmsStudio("identity") }
  );

  const el = fab || phEl || selEl || txt || card || panel || target;
  activeInspectedCmsEl = el; el.classList.add("cms-inspected-target");
  document.getElementById("cmsCtxTitle").textContent = card ? "🎬 כרטיס סרט/סדרה" : (phEl ? "⌨️ שדה קלט" : (selEl ? "📋 רשימה נפתחת" : (txt ? "✏️ אלמנט טקסט" : (panel ? "📦 פאנל" : "🛠️ עריכת אלמנט"))));
  document.getElementById("cmsCtxSub").textContent = (txt ? getCmsCleanText(txt) : (phEl?.placeholder || card?.querySelector(".media-title, .card-big-title")?.textContent || "שליטה מלאה ללא קוד")).trim().slice(0, 48);
  const host = document.getElementById("cmsCtxActions");
  host.innerHTML = "";
  actions.forEach(a => {
    if (a.sep) { host.insertAdjacentHTML("beforeend", `<div class="cms-ctx-sep"></div>`); return; }
    const b = document.createElement("button");
    b.type = "button"; b.className = `cms-ctx-btn ${a.primary ? "is-primary" : ""}`;
    b.innerHTML = `<span>${a.icon}</span><span>${escapeHtml(a.label)}</span>`;
    b.onclick = () => { closeCmsContextMenu(); a.run(); };
    host.appendChild(b);
  });

  const backdrop = document.getElementById("cmsCtxBackdrop");
  const menu = document.getElementById("cmsCtxMenu");
  backdrop.hidden = false;
  if (window.innerWidth > 640) {
    menu.style.left = `${Math.max(12, Math.min(window.innerWidth - 332, x))}px`;
    menu.style.top = `${Math.max(12, Math.min(window.innerHeight - 280, y))}px`;
  }
}

function closeCmsStudioModal(opts = {}) {
  const modal = document.getElementById("cmsStudioModal");
  const wasOpen = modal && !modal.classList.contains("hidden");
  if (!wasOpen) return;
  if (!opts.skipConfirm && state.cmsStudioDirty && !confirm("לצאת ללא שמירה?")) return;
  state.cmsStudioDirty = false;
  applyCmsTheme(state.cms);
  modal.classList.add("hidden");
  if (!opts.fromBack && !opts.skipHistoryBack) popModalHistoryIfTop("cmsStudio");
}

function openCmsStudio(tab = "identity") {
  if (!canEditCms()) return;
  closeCmsQuickMenu();
  state.cmsDraft = JSON.parse(JSON.stringify(state.cms));
  state.cmsStudioTab = tab;
  state.cmsStudioDirty = false;
  const modal = document.getElementById("cmsStudioModal");
  const wasHidden = modal.classList.contains("hidden");
  modal.classList.remove("hidden");
  if (wasHidden) pushNavHistoryEntry("modal", "cmsStudio");
  renderCmsStudioTab(tab);
}

function renderCmsStudioTab(tab) {
  state.cmsStudioTab = tab;
  document.querySelectorAll("#cmsStudioTabsBar [data-cms-tab]").forEach(b => b.classList.toggle("active", b.dataset.cmsTab === tab));
  const body = document.getElementById("cmsStudioBody");
  const d = state.cmsDraft;
  const markDirty = () => {
    state.cmsStudioDirty = true;
    const st = document.getElementById("cmsStudioStatus");
    if (st) { st.textContent = "🟡 יש שינויים שטרם נשמרו"; st.style.color = "#fbbf24"; }
  };

  if (tab === "identity") {
    body.innerHTML = `
      <div class="cms-sub-card">
        <h4>🏷️ זהות, לוגו והגנת וידאו</h4>
        <div class="cms-form-row">
          <div><label class="muted-text">שם האתר בכותרת</label><input id="cmsBrandName" class="input-glass" value="${escapeHtml(d.brandName)}" /></div>
          <div><label class="muted-text">כותרת בלשונית הדפדפן</label><input id="cmsPageTitle" class="input-glass" value="${escapeHtml(d.pageTitle)}" /></div>
        </div>
        <div class="btn-row">
          <img id="cmsLogoPrev" src="${escapeHtml(d.brandLogo)}" style="width:46px;height:46px;border-radius:10px;object-fit:cover;border:1px solid rgba(251,191,36,0.5);" />
          <input id="cmsBrandLogo" dir="ltr" class="input-glass" style="flex:1;" value="${escapeHtml(d.brandLogo)}" />
          <button type="button" id="cmsPickLogoBtn" class="btn btn-sm btn-primary">📷 העלה לוגו</button>
        </div>
        <div>
          <label class="muted-text">🛡️ מצב נגן טריילרים וחסימת פרסומות</label>
          <select id="cmsVidAdMode" class="input-glass">
            <option value="adfree" ${d.videoAdBlockMode !== "nocookie" ? "selected" : ""}>🛡️ מקסימלי: זרם ישיר ללא פרסומות (Piped/Invidious) + גיבוי No-Cookie</option>
            <option value="nocookie" ${d.videoAdBlockMode === "nocookie" ? "selected" : ""}>🎬 נגן YouTube No-Cookie מאובטח בלבד</option>
          </select>
        </div>
      </div>
      <div class="cms-sub-card">
        <h4>📢 פס הודעה עליון</h4>
        <label class="toggle-row"><input type="checkbox" id="cmsAnnOn" ${d.announcement?.enabled ? "checked" : ""} /><span>הצג פס הודעה בראש האתר</span></label>
        <div class="cms-form-row">
          <input id="cmsAnnTxt" class="input-glass" placeholder="טקסט ההודעה..." value="${escapeHtml(d.announcement?.text || "")}" />
          <select id="cmsAnnTone" class="input-glass">
            <option value="gold" ${d.announcement?.tone === "gold" ? "selected" : ""}>✨ זהב</option>
            <option value="success" ${d.announcement?.tone === "success" ? "selected" : ""}>✅ ירוק</option>
            <option value="danger" ${d.announcement?.tone === "danger" ? "selected" : ""}>⚠️ אדום</option>
          </select>
        </div>
      </div>
      <div class="cms-sub-card">
        <h4>⚖️ פוטר וחלון זכויות יוצרים (ריק = ברירת מחדל לפי שפה)</h4>
        <div class="cms-form-row">
          <input id="cmsFooterTxt" class="input-glass" placeholder="טקסט פוטר ({year} לשנה)" value="${escapeHtml(d.legal?.footerText || "")}" />
          <input id="cmsLegalLink" class="input-glass" placeholder="כיתוב קישור זכויות" value="${escapeHtml(d.legal?.footerLink || "")}" />
        </div>
        <div class="cms-form-row">
          <input id="cmsLegalTitle" class="input-glass" placeholder="כותרת חלון זכויות" value="${escapeHtml(d.legal?.modalTitle || "")}" />
          <input id="cmsLegalAccept" class="input-glass" placeholder="כיתוב כפתור אישור" value="${escapeHtml(d.legal?.acceptBtn || "")}" />
        </div>
        <textarea id="cmsLegalBody1" rows="2" class="input-glass" placeholder="טקסט זכויות יוצרים">${escapeHtml(d.legal?.body1 || "")}</textarea>
        <textarea id="cmsLegalDisc" rows="2" class="input-glass" placeholder="הבהרת אחריות">${escapeHtml(d.legal?.disclaimer || "")}</textarea>
        <label class="toggle-row"><input type="checkbox" id="cmsLegalPopup" ${d.legal?.showPopupToGuests !== false ? "checked" : ""} /><span>הצג חלון זכויות אוטומטית בכניסה ראשונה לאורח</span></label>
      </div>
      <div class="cms-sub-card">
        <h4>🔐 מסך התחברות (ריק = ברירת מחדל לפי שפה)</h4>
        <input id="cmsAuthSub" class="input-glass" placeholder="תיאור מתחת ללוגו במסך הכניסה" value="${escapeHtml(d.authGate?.subtitle || "")}" />
        <div class="cms-form-row">
          <input id="cmsAuthLogin" class="input-glass" placeholder="טקסט כפתור Google" value="${escapeHtml(d.authGate?.loginBtn || "")}" />
          <input id="cmsAuthLocal" class="input-glass" placeholder="טקסט כפתור מצב מקומי" value="${escapeHtml(d.authGate?.localBtn || "")}" />
        </div>
      </div>`;
    const sync = () => {
      d.brandName = document.getElementById("cmsBrandName").value;
      d.pageTitle = document.getElementById("cmsPageTitle").value;
      d.brandLogo = document.getElementById("cmsBrandLogo").value || "./icon.png";
      document.getElementById("cmsLogoPrev").src = d.brandLogo;
      d.videoAdBlockMode = document.getElementById("cmsVidAdMode").value;
      d.announcement = { enabled: document.getElementById("cmsAnnOn").checked, text: document.getElementById("cmsAnnTxt").value, tone: document.getElementById("cmsAnnTone").value };
      d.legal = {
        ...d.legal,
        footerText: document.getElementById("cmsFooterTxt").value.trim(),
        footerLink: document.getElementById("cmsLegalLink").value.trim(),
        modalTitle: document.getElementById("cmsLegalTitle").value.trim(),
        acceptBtn: document.getElementById("cmsLegalAccept").value.trim(),
        body1: document.getElementById("cmsLegalBody1").value.trim(),
        disclaimer: document.getElementById("cmsLegalDisc").value.trim(),
        showPopupToGuests: document.getElementById("cmsLegalPopup").checked
      };
      d.authGate = {
        subtitle: document.getElementById("cmsAuthSub").value.trim(),
        loginBtn: document.getElementById("cmsAuthLogin").value.trim(),
        localBtn: document.getElementById("cmsAuthLocal").value.trim()
      };
      markDirty();
    };
    body.querySelectorAll("input, select, textarea").forEach(el => { el.oninput = sync; el.onchange = sync; });
    document.getElementById("cmsPickLogoBtn").onclick = () => document.getElementById("cmsLogoUploadInput").click();
  }

  else if (tab === "catalog") {
    const list = Array.isArray(d.starterCatalog) && d.starterCatalog.length ? d.starterCatalog : JSON.parse(JSON.stringify(STARTER_CATALOG));
    d.starterCatalog = list;
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
        <span class="muted-text">ערוך ישירות את כותרי הפתיחה, הפוסטרים והטריילרים (ללא קוד):</span>
        <button type="button" id="cmsAddStarterItem" class="btn btn-sm btn-accent">➕ הוסף כותר חדש</button>
      </div>
      ${list.map((it, i) => `
        <div class="cms-sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong>#${i + 1} ${escapeHtml(it.title)}</strong>
            <div class="btn-row">
              <button type="button" class="btn btn-sm btn-glass" data-ci-mv="${i}:-1">↑</button>
              <button type="button" class="btn btn-sm btn-glass" data-ci-mv="${i}:1">↓</button>
              <button type="button" class="btn btn-sm btn-glass" data-ci-dup="${i}">📑</button>
              <button type="button" class="btn btn-sm btn-danger" data-ci-del="${i}">🗑️</button>
            </div>
          </div>
          <div class="cms-form-row">
            <input class="input-glass" data-ci-i="${i}" data-ci-f="title" value="${escapeHtml(it.title || "")}" placeholder="שם הכותר" />
            <input class="input-glass" dir="ltr" data-ci-i="${i}" data-ci-f="trailer_key" value="${escapeHtml(it.trailer_key || "")}" placeholder="מזהה/קישור YouTube" />
          </div>
          <div class="btn-row">
            <input class="input-glass" dir="ltr" style="flex:1;" data-ci-i="${i}" data-ci-f="poster_path" value="${escapeHtml(it.poster_path || "")}" placeholder="קישור פוסטר..." />
            <button type="button" class="btn btn-sm btn-primary" data-ci-up="${i}">📷 העלה פוסטר</button>
          </div>
          <textarea rows="2" class="input-glass" data-ci-i="${i}" data-ci-f="overview" placeholder="תקציר...">${escapeHtml(it.overview || "")}</textarea>
        </div>`).join("")}`;
    body.querySelectorAll("[data-ci-i]").forEach(inp => {
      inp.oninput = () => {
        const idx = Number(inp.dataset.ciI), f = inp.dataset.ciF;
        let val = inp.value;
        if (f === "trailer_key") {
          const m = String(val || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,20})/);
          if (m) val = m[1];
        }
        d.starterCatalog[idx][f] = val;
        markDirty();
      };
    });
    body.querySelectorAll("[data-ci-mv]").forEach(b => b.onclick = () => {
      const [iStr, dStr] = b.dataset.ciMv.split(":");
      const i = Number(iStr), tIdx = i + Number(dStr);
      if (tIdx < 0 || tIdx >= d.starterCatalog.length) return;
      [d.starterCatalog[i], d.starterCatalog[tIdx]] = [d.starterCatalog[tIdx], d.starterCatalog[i]];
      markDirty(); renderCmsStudioTab("catalog");
    });
    body.querySelectorAll("[data-ci-dup]").forEach(b => b.onclick = () => {
      const i = Number(b.dataset.ciDup);
      const copy = JSON.parse(JSON.stringify(d.starterCatalog[i]));
      copy.id = Date.now(); copy.title += " (עותק)";
      d.starterCatalog.splice(i + 1, 0, copy);
      markDirty(); renderCmsStudioTab("catalog");
    });
    body.querySelectorAll("[data-ci-del]").forEach(b => b.onclick = () => { d.starterCatalog.splice(Number(b.dataset.ciDel), 1); markDirty(); renderCmsStudioTab("catalog"); });
    body.querySelectorAll("[data-ci-up]").forEach(b => b.onclick = () => {
      const inp = document.getElementById("cmsItemPosterUploadInput");
      inp.dataset.targetIdx = b.dataset.ciUp;
      inp.click();
    });
    document.getElementById("cmsAddStarterItem").onclick = () => {
      d.starterCatalog.unshift({
        id: Date.now(), media_type: "movie", title: "כותר חדש", original_title: "New Title",
        release_year: String(new Date().getFullYear()), vote_average: 8.0, ratings: { tmdb: "8.0" },
        poster_path: "./icon.png", backdrop_path: "", overview: "", genres: [], status: "Released",
        collection_count: 1, total_runtime_mins: 120, providers: [], trailer_key: "", cast: []
      });
      markDirty(); renderCmsStudioTab("catalog");
    };
  }

  else if (tab === "layout") {
    const v = d.visibility || {}, ly = d.layout || {};
    body.innerHTML = `
      <div class="cms-sub-card">
        <h4>🧭 תפריט ניווט תחתון (5 לשוניות)</h4>
        ${Object.keys(d.navTabs).map(k => `
          <div class="btn-row">
            <label class="toggle-row" style="padding:5px 9px;"><input type="checkbox" data-nt-vis="${k}" ${d.navTabs[k].visible !== false ? "checked" : ""} /><span>הצג</span></label>
            <input class="input-glass" style="width:62px;text-align:center;" data-nt-ic="${k}" value="${escapeHtml(d.navTabs[k].icon)}" />
            <input class="input-glass" style="flex:1;" data-nt-lb="${k}" value="${escapeHtml(d.navTabs[k].label)}" />
          </div>`).join("")}
      </div>
      <div class="cms-sub-card">
        <h4>🔥 כפתורי ההחלקה (אייקון ותווית)</h4>
        ${["like","watched","hide","nope"].map(k => `
          <div class="btn-row">
            <span class="badge" style="min-width:74px;justify-content:center;">${k.toUpperCase()}</span>
            <input class="input-glass" style="width:62px;text-align:center;" data-sa-ic="${k}" value="${escapeHtml(d.swipeActions?.[k]?.icon || "")}" />
            <input class="input-glass" style="flex:1;" data-sa-lb="${k}" value="${escapeHtml(d.swipeActions?.[k]?.label || "")}" />
          </div>`).join("")}
      </div>
      <div class="cms-sub-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h4>🧠 כפתורים מהירים של במאי Gemini AI</h4>
          <button type="button" id="cmsAddAiChip" class="btn btn-sm btn-accent">➕ הוסף כפתור</button>
        </div>
        ${(d.aiQuickChips || []).map((c, i) => `
          <div class="btn-row">
            <input class="input-glass" style="flex:1;min-width:130px;" data-ac-i="${i}" data-ac-f="label" value="${escapeHtml(c.label)}" placeholder="כיתוב" />
            <input class="input-glass" style="flex:2;min-width:170px;" data-ac-i="${i}" data-ac-f="prompt" value="${escapeHtml(c.prompt)}" placeholder="הנחיה ל-Gemini AI" />
            <button type="button" class="btn btn-sm btn-danger" data-ac-del="${i}">🗑️</button>
          </div>`).join("")}
      </div>
      <div class="cms-sub-card">
        <h4>👁️ הצגה/הסתרה ופריסה</h4>
        <div class="ubo-toggles-grid">
          <label class="toggle-row"><input type="checkbox" data-vis="showTonightBtn" ${v.showTonightBtn !== false ? "checked" : ""} /><span>🎲 כפתור "מה לראות הערב"</span></label>
          <label class="toggle-row"><input type="checkbox" data-vis="showNotifBtn" ${v.showNotifBtn !== false ? "checked" : ""} /><span>🔔 פעמון התראות</span></label>
          <label class="toggle-row"><input type="checkbox" data-vis="showSyncBadge" ${v.showSyncBadge !== false ? "checked" : ""} /><span>🟢 תגית סנכרון בכותרת</span></label>
          <label class="toggle-row"><input type="checkbox" data-vis="showSwipeHints" ${v.showSwipeHints !== false ? "checked" : ""} /><span>💡 רמזי החלקה</span></label>
          <label class="toggle-row"><input type="checkbox" data-vis="showSwipeActions" ${v.showSwipeActions !== false ? "checked" : ""} /><span>🎛️ 4 כפתורי החלקה</span></label>
          <label class="toggle-row"><input type="checkbox" data-vis="showAiBox" ${v.showAiBox !== false ? "checked" : ""} /><span>🧠 תיבת Gemini AI בהמלצות</span></label>
          <label class="toggle-row"><input type="checkbox" data-vis="showContinueWatching" ${v.showContinueWatching !== false ? "checked" : ""} /><span>▶️ אזור "ממשיך לצפות"</span></label>
          <label class="toggle-row"><input type="checkbox" data-vis="showFooter" ${v.showFooter !== false ? "checked" : ""} /><span>📄 שורת זכויות יוצרים</span></label>
        </div>
        <div class="cms-form-row" style="margin-top:8px;">
          <div><label class="muted-text">רוחב מינ׳ לכרטיס: <b id="vCardW">${ly.cardMinWidth || 175}px</b></label><input type="range" id="cmsCardW" min="130" max="260" value="${ly.cardMinWidth || 175}" style="width:100%;" /></div>
          <div><label class="muted-text">עיגול פינות: <b id="vRad">${ly.radius || 20}px</b></label><input type="range" id="cmsRad" min="8" max="32" value="${ly.radius || 20}" style="width:100%;" /></div>
          <div><label class="muted-text">גודל גופן: <b id="vFnt">${ly.fontScale || 100}%</b></label><input type="range" id="cmsFnt" min="85" max="120" value="${ly.fontScale || 100}" style="width:100%;" /></div>
        </div>
        <div class="btn-row" style="margin-top:6px;">
          <button type="button" id="cmsClearTextOv" class="btn btn-sm btn-danger">↩️ אפס טקסטים וקישורים (${Object.keys(d.textOverrides || {}).length + Object.keys(d.linkOverrides || {}).length})</button>
          <button type="button" id="cmsResetPanels" class="btn btn-sm btn-glass">📦 שחזר פאנלים מוסתרים ועיצובם (${Object.keys(d.panelStyles || {}).length})</button>
        </div>
      </div>`;
    const sync = () => {
      Object.keys(d.navTabs).forEach(k => {
        d.navTabs[k] = {
          visible: body.querySelector(`[data-nt-vis="${k}"]`).checked,
          icon: body.querySelector(`[data-nt-ic="${k}"]`).value,
          label: body.querySelector(`[data-nt-lb="${k}"]`).value
        };
      });
      ["like","watched","hide","nope"].forEach(k => {
        d.swipeActions[k] = {
          icon: body.querySelector(`[data-sa-ic="${k}"]`).value,
          label: body.querySelector(`[data-sa-lb="${k}"]`).value
        };
      });
      body.querySelectorAll("[data-ac-i]").forEach(inp => {
        const idx = Number(inp.dataset.acI);
        if (d.aiQuickChips[idx]) d.aiQuickChips[idx][inp.dataset.acF] = inp.value;
      });
      body.querySelectorAll("[data-vis]").forEach(cb => d.visibility[cb.dataset.vis] = cb.checked);
      d.layout = { cardMinWidth: Number(document.getElementById("cmsCardW").value), radius: Number(document.getElementById("cmsRad").value), fontScale: Number(document.getElementById("cmsFnt").value) };
      document.getElementById("vCardW").textContent = `${d.layout.cardMinWidth}px`;
      document.getElementById("vRad").textContent = `${d.layout.radius}px`;
      document.getElementById("vFnt").textContent = `${d.layout.fontScale}%`;
      applyCmsTheme(d); markDirty();
    };
    body.querySelectorAll("input").forEach(el => { el.oninput = sync; el.onchange = sync; });
    body.querySelectorAll("[data-ac-del]").forEach(b => b.onclick = () => { d.aiQuickChips.splice(Number(b.dataset.acDel), 1); markDirty(); renderCmsStudioTab("layout"); });
    document.getElementById("cmsAddAiChip").onclick = () => { d.aiQuickChips.push({ label: "🎬 רעיון חדש", prompt: "המלצה לסרט מעולה" }); markDirty(); renderCmsStudioTab("layout"); };
    document.getElementById("cmsClearTextOv").onclick = () => { d.textOverrides = {}; d.linkOverrides = {}; markDirty(); applyLanguage(); renderCmsStudioTab("layout"); };
    document.getElementById("cmsResetPanels").onclick = () => { d.panelStyles = {}; markDirty(); applyCmsToDom(); renderCmsStudioTab("layout"); };
  }

  else if (tab === "design") {
    const th = d.theme || {};
    const cols = [["bg","רקע ראשי"],["bgCard","רקע כרטיסים"],["primary","צבע ראשי"],["accent","צבע הדגשה (זהב)"],["text","צבע טקסט"],["like","צבע LIKE"],["watched","צבע WATCHED"],["nope","צבע NOPE"],["hide","צבע HIDE"]];
    body.innerHTML = `
      <div class="cms-sub-card">
        <div style="display:flex;justify-content:space-between;align-items:center;"><h4>🎨 צבעי האתר ו-CSS חי</h4><button type="button" id="cmsResetTheme" class="btn btn-sm btn-danger">↩️ אפס עיצוב</button></div>
        <div class="cms-color-grid">
          ${cols.map(([k, lbl]) => `<label class="cms-color-box"><span>${lbl}</span><input type="color" data-th="${k}" value="${escapeHtml(th[k] || "#6366f1")}" /></label>`).join("")}
        </div>
        <label class="muted-text">CSS מותאם אישית (חל מיידית על כל האתר)</label>
        <textarea id="cmsCustomCss" class="input-glass cms-code-area">${escapeHtml(th.customCss || "")}</textarea>
      </div>`;
    const sync = () => {
      body.querySelectorAll("[data-th]").forEach(c => d.theme[c.dataset.th] = c.value);
      d.theme.customCss = document.getElementById("cmsCustomCss").value;
      applyCmsTheme(d); markDirty();
    };
    body.querySelectorAll("input, textarea").forEach(el => el.oninput = sync);
    document.getElementById("cmsResetTheme").onclick = () => { d.theme = JSON.parse(JSON.stringify(DEFAULT_CMS_CONFIG.theme)); applyCmsTheme(d); markDirty(); renderCmsStudioTab("design"); };
  }

  else if (tab === "firebase") {
    const cc = d.customCode || { enabled: true, htmlTop: "", htmlBottom: "", js: "" };
    const cfg = getActiveFirebaseConfig() || DEFAULT_FIREBASE_CONFIG;
    const projId = cfg?.projectId || "meirdirectorscut";
    const snippetRules = `    // הגדרות עריכת האתר המלאה (CMS) — כולם קוראים, רק אדמין עורך\n    match /siteConfig/{docId} {\n      allow read: if true;\n      allow write: if isAdmin();\n    }`;

    body.innerHTML = `
      <div class="cms-sub-card">
        <h4>🔥 עורך מסמכי Firebase Firestore חי</h4>
        <div class="btn-row">
          <select id="cmsFbDocSel" class="input-glass" style="flex:1;min-width:200px;">
            <option value="siteConfig::main">🌐 siteConfig / main (הגדרות ה-CMS של האתר)</option>
            ${state.user ? `<option value="users::${escapeHtml(state.user.uid)}">👤 users / ${escapeHtml(state.user.email)} (הגדרות ומפתחות)</option>` : ""}
          </select>
          <button type="button" id="cmsFbLoadBtn" class="btn btn-sm btn-glass">⬇️ טען מ-Firebase</button>
        </div>
        <div id="cmsFbDocMeta" class="small-status"></div>
        <textarea id="cmsFbDocArea" class="input-glass cms-code-area" placeholder="לחץ 'טען מ-Firebase'..."></textarea>
        <div class="btn-row">
          <button type="button" id="cmsFbSaveBtn" class="btn btn-sm btn-accent">🔥 שמור ישירות ל-Firebase</button>
          <button type="button" id="cmsFbFmtBtn" class="btn btn-sm btn-glass">✨ סדר פורמט</button>
        </div>
      </div>

      <div class="cms-sub-card">
        <h4>⚡ קוד חי בענן (HTML / JS — חירום: הוסף <code>?safemode=1</code> לכתובת)</h4>
        <label class="toggle-row"><input type="checkbox" id="cmsCcOn" ${cc.enabled !== false ? "checked" : ""} /><span>הפעל קוד HTML / JS מותאם</span></label>
        <label class="muted-text">HTML בראש הדף</label><textarea id="cmsCcTop" class="input-glass cms-code-area" style="min-height:70px;">${escapeHtml(cc.htmlTop || "")}</textarea>
        <label class="muted-text">HTML בתחתית הדף</label><textarea id="cmsCcBot" class="input-glass cms-code-area" style="min-height:70px;">${escapeHtml(cc.htmlBottom || "")}</textarea>
        <label class="muted-text">JavaScript חי (מקבל <code>api</code>)</label><textarea id="cmsCcJs" class="input-glass cms-code-area" style="min-height:95px;">${escapeHtml(cc.js || "")}</textarea>
      </div>

      <div class="cms-sub-card">
        <h4>🛡️ שורת הרשאה ל-<code>firestore.rules</code> (להוספה חד-פעמית ב-Firebase Console לשמירת CMS)</h4>
        <textarea id="cmsRulesArea" class="input-glass cms-code-area" style="min-height:95px;">${escapeHtml(snippetRules)}</textarea>
        <div class="btn-row">
          <button type="button" id="cmsCopyRulesBtn" class="btn btn-sm btn-glass">📋 העתק שורת Rules</button>
          <a href="https://console.firebase.google.com/project/${encodeURIComponent(projId)}/firestore/rules" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">🔗 פתח Rules ב-Firebase Console ↗</a>
        </div>
      </div>`;

    const sync = () => {
      d.customCode = { enabled: document.getElementById("cmsCcOn").checked, htmlTop: document.getElementById("cmsCcTop").value, htmlBottom: document.getElementById("cmsCcBot").value, js: document.getElementById("cmsCcJs").value };
      markDirty();
    };
    ["cmsCcOn", "cmsCcTop", "cmsCcBot", "cmsCcJs"].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.oninput = sync; el.onchange = sync; }
    });

    const loadFbDoc = async () => {
      if (!state.db) return showToast("⚠️ אין חיבור Firebase פעיל", "error");
      const [col, docId] = (document.getElementById("cmsFbDocSel").value || "").split("::");
      document.getElementById("cmsFbDocMeta").textContent = "⏳ טוען...";
      try {
        const snap = await getDoc(doc(state.db, col, docId));
        const txt = snap.exists() ? JSON.stringify(snap.data(), null, 2) : "{}";
        document.getElementById("cmsFbDocArea").value = txt;
        document.getElementById("cmsFbDocMeta").textContent = `✅ ${col}/${docId} • ${(new Blob([txt]).size / 1024).toFixed(1)} KB`;
      } catch (err) { document.getElementById("cmsFbDocMeta").textContent = `❌ ${err.message}`; }
    };
    document.getElementById("cmsFbLoadBtn").onclick = loadFbDoc;
    document.getElementById("cmsFbDocSel").onchange = loadFbDoc;
    document.getElementById("cmsFbFmtBtn").onclick = () => {
      try { document.getElementById("cmsFbDocArea").value = JSON.stringify(JSON.parse(document.getElementById("cmsFbDocArea").value), null, 2); }
      catch (err) { showToast(`❌ ${err.message}`, "error"); }
    };
    document.getElementById("cmsFbSaveBtn").onclick = async () => {
      if (!state.db || !isCurrentUserAdmin()) return showToast("⚠️ שמירה ישירה ל-Firebase זמינה לאדמין מחובר", "error");
      const [col, docId] = (document.getElementById("cmsFbDocSel").value || "").split("::");
      try {
        const parsed = JSON.parse(document.getElementById("cmsFbDocArea").value);
        if (!confirm(`לשמור ישירות למסמך ${col}/${docId} ב-Firebase?`)) return;
        await setDoc(doc(state.db, col, docId), parsed);
        if (col === "siteConfig" && docId === "main") {
          state.cmsDraft = mergeCmsConfig(parsed);
          state.cmsStudioDirty = false;
        }
        showToast(`🔥 ${col}/${docId} נשמר ישירות ב-Firebase!`, "success");
      } catch (err) { showToast(`❌ ${err.message}`, "error"); }
    };
    document.getElementById("cmsCopyRulesBtn").onclick = () => navigator.clipboard.writeText(document.getElementById("cmsRulesArea").value).then(() => showToast("📋 הועתק!", "success"));
    setTimeout(loadFbDoc, 60);
  }

  else if (tab === "json") {
    body.innerHTML = `
      <div class="cms-sub-card">
        <h4>🧬 עורך JSON מלא (שליטה ב-100% בכל הגדרות האתר)</h4>
        <textarea id="cmsRawJson" class="input-glass cms-code-area" style="min-height:280px;">${escapeHtml(JSON.stringify(d, null, 2))}</textarea>
        <div class="btn-row">
          <button type="button" id="cmsApplyJson" class="btn btn-sm btn-accent">✅ החל JSON לטיוטה</button>
          <button type="button" id="cmsFmtJson" class="btn btn-sm btn-glass">✨ סדר פורמט</button>
          ${state.lastJsonRollback ? `<button type="button" id="cmsRollJson" class="btn btn-sm btn-danger">↩️ שחזר קודם</button>` : ""}
        </div>
      </div>`;
    document.getElementById("cmsFmtJson").onclick = () => { try { document.getElementById("cmsRawJson").value = JSON.stringify(JSON.parse(document.getElementById("cmsRawJson").value), null, 2); } catch (e) { showToast(`❌ ${e.message}`, "error"); } };
    document.getElementById("cmsApplyJson").onclick = () => {
      try {
        state.lastJsonRollback = JSON.parse(JSON.stringify(state.cmsDraft));
        state.cmsDraft = mergeCmsConfig(JSON.parse(document.getElementById("cmsRawJson").value));
        applyCmsTheme(state.cmsDraft); markDirty(); showToast("✅ JSON הוחל לטיוטה — לחץ שמור ופרסם", "success");
      } catch (e) { showToast(`❌ ${e.message}`, "error"); }
    };
    document.getElementById("cmsRollJson")?.addEventListener("click", () => { state.cmsDraft = state.lastJsonRollback; state.lastJsonRollback = null; renderCmsStudioTab("json"); });
  }
}

function initFullCmsEngine() {
  updateCmsAdminVisibility();
  applyCmsToDom();

  const quickMenu = document.getElementById("cmsQuickMenu");
  document.getElementById("btnHeaderCmsMenu")?.addEventListener("click", (e) => {
    e.stopPropagation();
    quickMenu?.classList.toggle("hidden");
  });
  document.addEventListener("click", (e) => {
    if (quickMenu && !quickMenu.classList.contains("hidden") && !e.target.closest("#cmsQuickMenu, #btnHeaderCmsMenu")) {
      closeCmsQuickMenu();
    }
  });

  const toggleLive = async () => {
    closeCmsQuickMenu();
    if (state.liveEditMode) { await saveCmsConfig(state.cms, "✅ שינויי העריכה החיה נשמרו!"); setLiveEditMode(false); }
    else setLiveEditMode(true);
  };
  document.getElementById("btnToggleLiveEdit")?.addEventListener("click", toggleLive);
  document.getElementById("btnAccountLiveEdit")?.addEventListener("click", toggleLive);
  document.getElementById("btnOpenCmsStudio")?.addEventListener("click", () => openCmsStudio("identity"));
  document.getElementById("btnAccountCmsStudio")?.addEventListener("click", () => openCmsStudio("identity"));
  document.getElementById("btnQuickCmsCatalog")?.addEventListener("click", () => openCmsStudio("catalog"));
  document.getElementById("btnQuickCmsLayout")?.addEventListener("click", () => openCmsStudio("layout"));
  document.getElementById("btnQuickCmsDesign")?.addEventListener("click", () => openCmsStudio("design"));
  document.getElementById("btnQuickCmsFirebase")?.addEventListener("click", () => openCmsStudio("firebase"));

  document.getElementById("dockStudioBtn")?.addEventListener("click", () => openCmsStudio("identity"));
  document.getElementById("dockSaveExitBtn")?.addEventListener("click", async () => {
    if (!document.getElementById("liveEditDrawer").hidden) await document.getElementById("btnLiveEditSave").onclick?.();
    await saveCmsConfig(state.cms, "✅ כל השינויים נשמרו ויצאת ממצב עריכה!");
    setLiveEditMode(false);
  });
  document.getElementById("dockDiscardBtn")?.addEventListener("click", async () => {
    if (state.liveSessionDirty && !confirm("לבטל את כל השינויים ולצאת ללא שמירה?")) return;
    if (state.liveSessionSnapshot) {
      if (state.liveSessionDirty) await saveCmsConfig(state.liveSessionSnapshot, "");
      else { state.cms = mergeCmsConfig(state.liveSessionSnapshot); safeStorageSet(STORAGE_KEYS.CMS, JSON.stringify(state.cms)); applyCmsToDom(); }
    }
    setLiveEditMode(false); showToast("↩️ יצאת ללא שמירה — האתר חזר למצב הקודם", "info");
  });
  document.getElementById("dockClickTextBtn")?.addEventListener("click", (e) => {
    state.clickTextEditEnabled = !state.clickTextEditEnabled;
    document.body.classList.toggle("cms-text-edit-mode", state.liveEditMode && state.clickTextEditEnabled);
    e.currentTarget.classList.toggle("active-cms-btn", state.clickTextEditEnabled);
  });
  document.getElementById("btnLiveEditCancel")?.addEventListener("click", () => closeLiveEditDrawer(true));
  document.getElementById("btnLiveEditCancelX")?.addEventListener("click", () => closeLiveEditDrawer(true));
  document.getElementById("btnCmsCtxClose")?.addEventListener("click", closeCmsContextMenu);
  document.getElementById("cmsCtxBackdrop")?.addEventListener("click", (e) => { if (e.target.id === "cmsCtxBackdrop") closeCmsContextMenu(); });

  document.querySelectorAll("#cmsStudioTabsBar [data-cms-tab]").forEach(b => b.onclick = () => renderCmsStudioTab(b.dataset.cmsTab));
  document.getElementById("btnCloseCmsStudio")?.addEventListener("click", () => closeCmsStudioModal());
  document.getElementById("btnDiscardCmsStudio")?.addEventListener("click", () => closeCmsStudioModal());
  document.getElementById("btnSaveCmsStudio")?.addEventListener("click", async () => {
    state.cmsStudioDirty = false;
    await saveCmsConfig(state.cmsDraft, "✅ כל שינויי הסטודיו נשמרו ופורסמו!");
    closeCmsStudioModal({ skipConfirm: true });
    renderDeck(); renderLibrary();
  });

  document.getElementById("cmsLogoUploadInput")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const url = await compressCmsImage(f, 256, 160000);
    if (state.cmsDraft) { state.cmsDraft.brandLogo = url; renderCmsStudioTab("identity"); state.cmsStudioDirty = true; }
    e.target.value = "";
  });
  document.getElementById("cmsItemPosterUploadInput")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0]; const idx = Number(e.target.dataset.targetIdx);
    if (!f || !state.cmsDraft?.starterCatalog?.[idx]) return;
    state.cmsDraft.starterCatalog[idx].poster_path = await compressCmsImage(f, 600, 200000);
    state.cmsStudioDirty = true; renderCmsStudioTab("catalog");
    e.target.value = "";
  });

  // עריכה בלחיצה ישירה על טקסט + לחיצה ארוכה / קליק ימני על כל אלמנט
  let holdTimer = null, sx = 0, sy = 0;
  const ring = document.getElementById("cmsHoldRing");
  const clearHold = () => { clearTimeout(holdTimer); holdTimer = null; if (ring) ring.hidden = true; };
  document.addEventListener("pointerdown", (e) => {
    if (!state.liveEditMode || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.target.closest("#cmsStudioModal, #liveEditDrawer, #cmsCtxBackdrop, #floatingEditDock, #cmsQuickMenu")) return;
    if (!state.clickTextEditEnabled && e.target.closest("input, textarea, select")) return;
    sx = e.clientX; sy = e.clientY;
    const target = e.target;
    if (ring) { ring.style.left = `${sx}px`; ring.style.top = `${sy}px`; ring.hidden = false; }
    holdTimer = setTimeout(() => { clearHold(); navigator.vibrate?.(20); openCmsContextMenu(target, sx, sy); }, 450);
  }, { passive: true });
  document.addEventListener("pointermove", (e) => { if (holdTimer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clearHold(); }, { passive: true });
  document.addEventListener("pointerup", clearHold, { passive: true });
  document.addEventListener("pointercancel", clearHold, { passive: true });
  document.addEventListener("contextmenu", (e) => {
    if (!state.liveEditMode) return;
    if (e.target.closest("#cmsStudioModal, #liveEditDrawer, #cmsCtxBackdrop, #floatingEditDock, #cmsQuickMenu")) return;
    e.preventDefault(); clearHold(); openCmsContextMenu(e.target, e.clientX, e.clientY);
  });
  document.addEventListener("click", (e) => {
    if (!state.liveEditMode || !state.clickTextEditEnabled) return;
    if (e.target.closest("#cmsStudioModal, #liveEditDrawer, #cmsCtxBackdrop, #floatingEditDock, #cmsQuickMenu, #btnHeaderCmsMenu, .live-edit-pencil")) return;
    const fab = e.target.closest(".action-fab[data-swipe-action]");
    if (fab) { e.preventDefault(); e.stopPropagation(); openSwipeActionEditor(fab); return; }
    const phEl = e.target.closest("[data-cms-ph-key]");
    if (phEl) { e.preventDefault(); e.stopPropagation(); openPlaceholderEditor(phEl); return; }
    const selEl = e.target.closest("[data-cms-select-key]");
    if (selEl) { e.preventDefault(); e.stopPropagation(); openSelectOptionsEditor(selEl); return; }
    const txt = e.target.closest("[data-cms-text]");
    if (txt) { e.preventDefault(); e.stopPropagation(); openDirectTextEditor(txt); }
  }, true);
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
  initFullCmsEngine();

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

  // סנכרון אוטומטי מיד כשחוזרים לאפליקציה בטלפון
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.user && state.isApproved && navigator.onLine) {
      flushPendingSync(state.user.uid, false);
      pullAllMediaFromServer(state.user.uid, true);
    }
  });

  const hasCloud = initFirebaseIfConfigured();
  if (hasCloud && !localStorage.getItem(STORAGE_KEYS.LOCAL_BYPASS)) {
    document.getElementById("authGate").classList.remove("hidden");
  }

  switchView(startView, { skipSave: !isShortcutLaunch, preserveScroll: !isShortcutLaunch });
  if (startView === "discover") renderDeck();
  if (startView !== "library") renderLibrary();
  if (startView !== "stats") renderStats();
  refillDeckIfNeeded();

  // אם הייתה פתוחה בועת סרט/סדרה בזמן הרענון — פותח אותה מחדש אוטומטית
  if (!isShortcutLaunch && savedSession.openModalItem?.id && savedSession.openModalItem?.media_type) {
    setTimeout(() => openDetailModal(savedSession.openModalItem, { fromRestore: true }), 120);
  }

  setTimeout(() => checkNewEpisodeNotifications(false), 4500);
})();
