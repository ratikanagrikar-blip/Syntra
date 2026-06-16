// SYNTRA Frontend i18n — Language Switching
const SYNTRA_TRANSLATIONS = {
  en: {
    home: 'Home', routes: 'Routes', safety: 'Safety', profile: 'Profile',
    findBestRoute: 'Find Best Route', searchDest: 'Search Destination',
    womenSafetyMode: 'Women Safety Mode', saferRoutes: 'Safer routes & verified drivers',
    liveUpdates: 'Live Updates', recentJourneys: 'Recent Journeys',
    appTagline: 'Synchronizing every mode of transport',
    startJourney: 'Start Journey', endJourney: 'End Journey & Rate Trip',
    routeOptions: 'Route Options', routeDetails: 'Route Details',
  },
  hi: {
    home: 'होम', routes: 'मार्ग', safety: 'सुरक्षा', profile: 'प्रोफ़ाइल',
    findBestRoute: 'सर्वोत्तम मार्ग खोजें', searchDest: 'गंतव्य खोजें',
    womenSafetyMode: 'महिला सुरक्षा मोड', saferRoutes: 'सुरक्षित मार्ग और सत्यापित ड्राइवर',
    liveUpdates: 'लाइव अपडेट', recentJourneys: 'हाल की यात्राएं',
    appTagline: 'हर परिवहन को समन्वित करना',
    startJourney: 'यात्रा शुरू करें', endJourney: 'यात्रा समाप्त करें',
    routeOptions: 'मार्ग विकल्प', routeDetails: 'मार्ग विवरण',
  },
  mr: {
    home: 'होम', routes: 'मार्ग', safety: 'सुरक्षा', profile: 'प्रोफाइल',
    findBestRoute: 'सर्वोत्तम मार्ग शोधा', searchDest: 'गंतव्य शोधा',
    womenSafetyMode: 'महिला सुरक्षा मोड', saferRoutes: 'सुरक्षित मार्ग आणि सत्यापित चालक',
    liveUpdates: 'थेट अपडेट', recentJourneys: 'अलीकडील प्रवास',
    appTagline: 'प्रत्येक वाहतूक समन्वित करणे',
    startJourney: 'प्रवास सुरू करा', endJourney: 'प्रवास संपवा',
    routeOptions: 'मार्ग पर्याय', routeDetails: 'मार्ग तपशील',
  },
  ta: {
    home: 'முகப்பு', routes: 'பாதைகள்', safety: 'பாதுகாப்பு', profile: 'சுயவிவரம்',
    findBestRoute: 'சிறந்த பாதை கண்டறி', searchDest: 'இலக்கு தேடு',
    womenSafetyMode: 'பெண்கள் பாதுகாப்பு முறை', saferRoutes: 'பாதுகாப்பான பாதைகள்',
    liveUpdates: 'நேரடி புதுப்பிப்புகள்', recentJourneys: 'சமீபத்திய பயணங்கள்',
    appTagline: 'ஒவ்வொரு போக்குவரத்தையும் ஒத்திசைக்கிறது',
    startJourney: 'பயணம் தொடங்கு', endJourney: 'பயணம் முடி',
    routeOptions: 'பாதை விருப்பங்கள்', routeDetails: 'பாதை விவரங்கள்',
  },
  te: {
    home: 'హోమ్', routes: 'మార్గాలు', safety: 'భద్రత', profile: 'ప్రొఫైల్',
    findBestRoute: 'ఉత్తమ మార్గం కనుగొనండి', searchDest: 'గమ్యస్థానం వెతకండి',
    womenSafetyMode: 'మహిళా భద్రత మోడ్', saferRoutes: 'సురక్షిత మార్గాలు',
    liveUpdates: 'లైవ్ అప్‌డేట్‌లు', recentJourneys: 'ఇటీవలి యాత్రలు',
    appTagline: 'ప్రతి రవాణాను సమన్వయపరచడం',
    startJourney: 'ప్రయాణం ప్రారంభించు', endJourney: 'ప్రయాణం ముగించు',
    routeOptions: 'మార్గ ఎంపికలు', routeDetails: 'మార్గ వివరాలు',
  },
  bn: {
    home: 'হোম', routes: 'রুট', safety: 'নিরাপত্তা', profile: 'প্রোফাইল',
    findBestRoute: 'সেরা রুট খুঁজুন', searchDest: 'গন্তব্য খুঁজুন',
    womenSafetyMode: 'মহিলা নিরাপত্তা মোড', saferRoutes: 'নিরাপদ রুট এবং যাচাইকৃত চালক',
    liveUpdates: 'লাইভ আপডেট', recentJourneys: 'সাম্প্রতিক যাত্রা',
    appTagline: 'প্রতিটি পরিবহন সমন্বয়',
    startJourney: 'যাত্রা শুরু করুন', endJourney: 'যাত্রা শেষ করুন',
    routeOptions: 'রুট বিকল্প', routeDetails: 'রুট বিবরণ',
  },
  kn: {
    home: 'ಮುಖಪುಟ', routes: 'ಮಾರ್ಗಗಳು', safety: 'ಸುರಕ್ಷತೆ', profile: 'ಪ್ರೊಫೈಲ್',
    findBestRoute: 'ಉತ್ತಮ ಮಾರ್ಗ ಹುಡುಕಿ', searchDest: 'ಗಮ್ಯಸ್ಥಾನ ಹುಡುಕಿ',
    womenSafetyMode: 'ಮಹಿಳಾ ಸುರಕ್ಷತಾ ಮೋಡ್', saferRoutes: 'ಸುರಕ್ಷಿತ ಮಾರ್ಗಗಳು',
    liveUpdates: 'ನೇರ ಅಪ್‌ಡೇಟ್‌ಗಳು', recentJourneys: 'ಇತ್ತೀಚಿನ ಪ್ರಯಾಣಗಳು',
    appTagline: 'ಪ್ರತಿ ಸಾರಿಗೆಯನ್ನು ಸಮನ್ವಯಗೊಳಿಸುವುದು',
    startJourney: 'ಪ್ರಯಾಣ ಪ್ರಾರಂಭಿಸಿ', endJourney: 'ಪ್ರಯಾಣ ಮುಗಿಸಿ',
    routeOptions: 'ಮಾರ್ಗ ಆಯ್ಕೆಗಳು', routeDetails: 'ಮಾರ್ಗ ವಿವರಗಳು',
  },
  gu: {
    home: 'હોમ', routes: 'માર્ગ', safety: 'સુરક્ષા', profile: 'પ્રોફાઇલ',
    findBestRoute: 'શ્રેષ્ઠ માર્ગ શોધો', searchDest: 'ગંતવ્ય શોધો',
    womenSafetyMode: 'મહિલા સુરક્ષા મોડ', saferRoutes: 'સુરક્ષિત માર્ગો અને ચકાસાયેલ ડ્રાઇવર',
    liveUpdates: 'લાઇવ અપડેટ', recentJourneys: 'તાજેતરની મુસાફરી',
    appTagline: 'દરેક વાહનવ્યવહારને સમન્વય',
    startJourney: 'પ્રવાસ શરૂ કરો', endJourney: 'પ્રવાસ સમાપ્ત કરો',
    routeOptions: 'માર્ગ વિકલ્પો', routeDetails: 'માર્ગ વિગતો',
  },
};

const SyntraI18n = {
  getLanguage() {
    return localStorage.getItem('syntra_lang') || 'en';
  },
  setLanguage(lang) {
    localStorage.setItem('syntra_lang', lang);
    document.documentElement.lang = lang;
  },
  t(key) {
    const lang = this.getLanguage();
    return SYNTRA_TRANSLATIONS[lang]?.[key] || SYNTRA_TRANSLATIONS['en']?.[key] || key;
  },
  applyTranslations() {
    const lang = this.getLanguage();
    const dict = SYNTRA_TRANSLATIONS[lang] || SYNTRA_TRANSLATIONS['en'];
    // Apply data-i18n text
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });
    // Apply data-i18n-placeholder
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key]) el.placeholder = dict[key];
    });
  }
};

// Auto-apply on load
document.addEventListener('DOMContentLoaded', () => SyntraI18n.applyTranslations());
