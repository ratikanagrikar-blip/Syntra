/**
 * i18n Middleware
 * Detects user language from header / query param and attaches translations.
 * Supports: English, Hindi, Marathi, Tamil, Telugu, Bengali, Kannada, Gujarati
 */

const TRANSLATIONS = {
  en: {
    findRoute: 'Find Best Route',
    arriving: 'Arriving in',
    delayed: 'Delayed',
    onTime: 'On time',
    cheapest: 'Cheapest',
    fastest: 'Fastest',
    safest: 'Safest',
    greenest: 'Greenest',
    recommended: 'Recommended',
    totalFare: 'Total Estimated Fare',
    womenMode: 'Women Safety Mode',
    sosActive: 'SOS MODE ACTIVE',
    cancel: 'Cancel',
    startJourney: 'Start Journey',
    arrivalTime: 'Estimated Arrival',
    carbonSaved: 'CO₂ Saved',
    govtFare: 'Govt. Approved Rate',
    reportOvercharge: 'Report Overcharge',
    helpline: 'Women Helpline: 1091',
    police: 'Police: 100',
    noNetwork: 'Using cached data (offline mode)',
  },
  hi: {
    findRoute: 'सर्वोत्तम मार्ग खोजें',
    arriving: 'पहुंचने में',
    delayed: 'विलंबित',
    onTime: 'समय पर',
    cheapest: 'सबसे सस्ता',
    fastest: 'सबसे तेज़',
    safest: 'सबसे सुरक्षित',
    greenest: 'सबसे हरित',
    recommended: 'अनुशंसित',
    totalFare: 'कुल अनुमानित किराया',
    womenMode: 'महिला सुरक्षा मोड',
    sosActive: 'SOS मोड सक्रिय',
    cancel: 'रद्द करें',
    startJourney: 'यात्रा शुरू करें',
    arrivalTime: 'अनुमानित आगमन',
    carbonSaved: 'बचाया CO₂',
    govtFare: 'सरकारी अनुमोदित दर',
    reportOvercharge: 'अधिक शुल्क की रिपोर्ट करें',
    helpline: 'महिला हेल्पलाइन: 1091',
    police: 'पुलिस: 100',
    noNetwork: 'कैश डेटा का उपयोग (ऑफलाइन मोड)',
  },
  mr: {
    findRoute: 'सर्वोत्तम मार्ग शोधा',
    arriving: 'येण्यास',
    delayed: 'उशीर',
    onTime: 'वेळेवर',
    cheapest: 'सर्वात स्वस्त',
    fastest: 'सर्वात जलद',
    safest: 'सर्वात सुरक्षित',
    greenest: 'सर्वात हरित',
    recommended: 'शिफारस केलेले',
    totalFare: 'एकूण अंदाजे भाडे',
    womenMode: 'महिला सुरक्षा मोड',
    sosActive: 'SOS मोड सक्रिय',
    cancel: 'रद्द करा',
    startJourney: 'प्रवास सुरू करा',
    arrivalTime: 'अंदाजे आगमन',
    carbonSaved: 'वाचवलेला CO₂',
    govtFare: 'सरकारी मान्य दर',
    reportOvercharge: 'जास्त आकाराची तक्रार करा',
    helpline: 'महिला हेल्पलाइन: 1091',
    police: 'पोलीस: 100',
    noNetwork: 'कॅश डेटा वापरत आहे (ऑफलाइन)',
  },
  ta: {
    findRoute: 'சிறந்த பாதை கண்டுபிடி',
    arriving: 'வருகிறது',
    delayed: 'தாமதமானது',
    onTime: 'நேரத்தில்',
    cheapest: 'மலிவான',
    fastest: 'வேகமான',
    safest: 'பாதுகாப்பான',
    greenest: 'பசுமையான',
    recommended: 'பரிந்துரைக்கப்பட்டது',
    totalFare: 'மொத்த கட்டண மதிப்பீடு',
    womenMode: 'பெண்கள் பாதுகாப்பு முறை',
    sosActive: 'SOS முறை செயலில் உள்ளது',
    cancel: 'ரத்து செய்',
    startJourney: 'பயணத்தை தொடங்கு',
    arrivalTime: 'மதிப்பிடப்பட்ட வருகை',
    carbonSaved: 'CO₂ சேமிக்கப்பட்டது',
    govtFare: 'அரசு அங்கீகரிக்கப்பட்ட கட்டணம்',
    reportOvercharge: 'அதிக கட்டணம் புகாரளி',
    helpline: 'பெண்கள் உதவி: 1091',
    police: 'காவல்துறை: 100',
    noNetwork: 'தற்காலிக தரவு பயன்படுத்துகிறோம் (ஆஃப்லைன்)',
  },
  te: {
    findRoute: 'ఉత్తమ మార్గం కనుగొనండి',
    arriving: 'వస్తోంది',
    delayed: 'జాప్యం',
    onTime: 'సమయానికి',
    cheapest: 'చవకైన',
    fastest: 'వేగవంతమైన',
    safest: 'సురక్షితమైన',
    recommended: 'సిఫార్సు చేయబడింది',
    totalFare: 'మొత్తం అంచనా చార్జి',
    womenMode: 'మహిళా భద్రతా మోడ్',
    govtFare: 'ప్రభుత్వ ఆమోదిత రేటు',
    helpline: 'మహిళా హెల్ప్‌లైన్: 1091',
    police: 'పోలీసు: 100',
    noNetwork: 'కాష్ డేటా ఉపయోగిస్తున్నాం (ఆఫ్‌లైన్)',
  },
  bn: {
    findRoute: 'সেরা রুট খুঁজুন',
    arriving: 'আসছে',
    delayed: 'বিলম্বিত',
    onTime: 'সময়মতো',
    cheapest: 'সবচেয়ে সস্তা',
    fastest: 'দ্রুততম',
    safest: 'সবচেয়ে নিরাপদ',
    recommended: 'প্রস্তাবিত',
    totalFare: 'মোট আনুমানিক ভাড়া',
    womenMode: 'মহিলা নিরাপত্তা মোড',
    govtFare: 'সরকার অনুমোদিত হার',
    helpline: 'মহিলা হেল্পলাইন: 1091',
    police: 'পুলিশ: 100',
    noNetwork: 'ক্যাশ ডেটা ব্যবহার করা হচ্ছে (অফলাইন)',
  },
  kn: {
    findRoute: 'ಉತ್ತಮ ಮಾರ್ಗ ಹುಡುಕಿ',
    arriving: 'ಬರುತ್ತಿದೆ',
    delayed: 'ವಿಳಂಬ',
    onTime: 'ಸಮಯಕ್ಕೆ',
    cheapest: 'ಅಗ್ಗದ',
    fastest: 'ವೇಗವಾದ',
    safest: 'ಸುರಕ್ಷಿತ',
    recommended: 'ಶಿಫಾರಸು ಮಾಡಲಾದ',
    totalFare: 'ಒಟ್ಟು ಅಂದಾಜು ದರ',
    womenMode: 'ಮಹಿಳಾ ಸುರಕ್ಷತಾ ಮೋಡ್',
    govtFare: 'ಸರ್ಕಾರ ಅನುಮೋದಿತ ದರ',
    helpline: 'ಮಹಿಳಾ ಸಹಾಯ: 1091',
    police: 'ಪೊಲೀಸ್: 100',
    noNetwork: 'ಸಂಗ್ರಹಿಸಿದ ಡೇಟಾ ಬಳಸುತ್ತಿದ್ದೇವೆ (ಆಫ್‌ಲೈನ್)',
  },
  gu: {
    findRoute: 'શ્રેષ્ઠ માર્ગ શોધો',
    arriving: 'આવી રહ્યું છે',
    delayed: 'વિલંબ',
    onTime: 'સમયસર',
    cheapest: 'સૌથી સસ્તો',
    fastest: 'સૌથી ઝડપી',
    safest: 'સૌથી સુરક્ષિત',
    recommended: 'ભલામણ',
    totalFare: 'કુલ અંદાજિત ભાડું',
    womenMode: 'મહિલા સુરક્ષા મોડ',
    govtFare: 'સરકારી મંજૂર દર',
    helpline: 'મહિલા હેલ્પલાઇન: 1091',
    police: 'પોલીસ: 100',
    noNetwork: 'કેશ ડેટા વાપરી રહ્યા છીએ (ઓફલાઇન)',
  },
};

const SUPPORTED_LANGS = Object.keys(TRANSLATIONS);

function i18nMiddleware(req, res, next) {
  // Detect language: query param > Accept-Language header > default 'en'
  let lang = req.query.lang
    || (req.headers['accept-language'] || '').split(',')[0].split('-')[0].toLowerCase()
    || 'en';

  if (!SUPPORTED_LANGS.includes(lang)) lang = 'en';

  req.language = lang;
  req.t = (key) => TRANSLATIONS[lang][key] || TRANSLATIONS['en'][key] || key;
  req.translations = TRANSLATIONS[lang];

  // Also expose supported languages list
  req.supportedLanguages = SUPPORTED_LANGS;

  next();
}

module.exports = i18nMiddleware;
module.exports.TRANSLATIONS = TRANSLATIONS;
module.exports.SUPPORTED_LANGS = SUPPORTED_LANGS;
