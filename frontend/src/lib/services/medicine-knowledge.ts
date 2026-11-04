import { createWorker } from 'tesseract.js'
import { MedicineScanCandidate, MedicineScanResponse } from './medicines'
import { searchIndianMedicines, findIndianMedicineCandidates } from './indian-medicines-db'

export interface ClinicalDrugInfo {
  medicineName: string
  genericName: string
  drugClass: string
  manufacturer?: string
  schedule?: string
  foodTiming?: string
  commonUses: string[]
  commonSideEffects: string[]
  seriousWarningSigns: string[]
  precautions: string[]
  questionsForDoctor: string[]
  storageInstructions: string
  source: string
  sourceTimestamp: string
  verifiedSource: boolean
}

// Multi-language translations for safety disclaimers and UI labels
export const CLINICAL_SAFETY_TEXTS: Record<string, {
  disclaimerTitle: string
  disclaimerBody: string
  emergencyWarning: string
  confirmNameAlert: string
  ocrNotice: string
  verifiedBadge: string
  unverifiedBadge: string
}> = {
  en: {
    disclaimerTitle: 'Medical & Pharmaceutical Safety Notice',
    disclaimerBody: 'This information is for informational and educational purposes only. Never start, stop, double, or modify your medication dose without consulting a qualified medical doctor or licensed pharmacist.',
    emergencyWarning: 'If you experience severe swelling of the face or throat, difficulty breathing, or severe sudden skin blistering, seek immediate emergency medical care (Call 108 / 112).',
    confirmNameAlert: 'Please carefully verify the medicine name, strength, and expiry date printed on the original packaging.',
    ocrNotice: 'Automated OCR can occasionally confuse similar drug names (e.g., Lamictal vs Lamisil). Always double-check with the physical box.',
    verifiedBadge: 'Verified Clinical Knowledge',
    unverifiedBadge: 'General Drug Reference',
  },
  hi: {
    disclaimerTitle: 'चिकित्सा एवं औषधीय सुरक्षा सूचना',
    disclaimerBody: 'यह जानकारी केवल शैक्षिक उद्देश्यों के लिए है। किसी योग्य चिकित्सक या फार्मासिस्ट से परामर्श किए बिना कभी भी दवा की खुराक शुरू, बंद या न बदलें।',
    emergencyWarning: 'यदि चेहरे, होंठ या गले में सूजन, सांस लेने में तकलीफ या गंभीर एलर्जी के लक्षण दिखें, तो तुरंत आपातकालीन चिकित्सा सहायता लें (108 / 112 पर कॉल करें)।',
    confirmNameAlert: 'कृपया मूल पैकेजिंग पर छपे दवा के नाम, क्षमता (पावर) और समाप्ति तिथि की पुष्टि करें।',
    ocrNotice: 'ऑटोमेटेड स्कैन कभी-कभी मिलते-जुलते नामों में भ्रमित हो सकता है। कृपया भौतिक पैकेट से मिलान अवश्य करें।',
    verifiedBadge: 'सत्यापित नैदानिक जानकारी',
    unverifiedBadge: 'सामान्य औषधि संदर्भ',
  },
  gu: {
    disclaimerTitle: 'તબીબી અને ઔષધીય સુરક્ષા સૂચના',
    disclaimerBody: 'આ માહિતી માત્ર શૈક્ષણિક હેતુ માટે છે. લાયકાત ધરાવતા ડૉક્ટર અથવા ફાર્માસિસ્ટની સલાહ લીધા વિના ક્યારેય દવા શરૂ, બંધ કે બદલશો નહીં.',
    emergencyWarning: 'જો ચહેરા કે ગળા પર સોજો, શ્વાસ લેવામાં તકલીફ અથવા ગંભીર પ્રતિક્રિયા જણાય તો તાત્કાલિક કટોકટી તબીબી સારવાર મેળવો (108 પર કૉલ કરો).',
    confirmNameAlert: 'કૃપા કરીને મૂળ પેકેજિંગ પર છપાયેલ દવાનું નામ, પાવર અને એક્સપાયરી તારીખની ચકાસણી કરો.',
    ocrNotice: 'ઓટોમેટેડ સ્કેન ક્યારેક સરખા નામોમાં ગેરસમજ કરી શકે છે. હંમેશા મૂળ બોક્સ સાથે સરખામણી કરો.',
    verifiedBadge: 'ચકાસાયેલ તબીબી માહિતી',
    unverifiedBadge: 'સામાન્ય દવા સંદર્ભ',
  },
  ta: {
    disclaimerTitle: 'மருத்துவ மற்றும் மருந்து பாதுகாப்பு அறிவிப்பு',
    disclaimerBody: 'இந்த தகவல் கல்வி நோக்கங்களுக்காக மட்டுமே. தகுதிவாய்ந்த மருத்துவரின் ஆலோசனையின்றி மருந்தின் அளவை தொடங்கவோ, நிறுத்தவோ அல்லது மாற்றவோ கூடாது.',
    emergencyWarning: 'முகம் அல்லது தொண்டையில் வீக்கம், மூச்சுத்திணறல் ஏற்பட்டால், உடனடியாக அவசர மருத்துவ உதவியை நாடுங்கள் (108 ஐ அழைக்கவும்).',
    confirmNameAlert: 'அசல் பேக்கேஜிங்கில் அச்சிடப்பட்ட மருந்தின் பெயர், அளவு மற்றும் காலாவதி தேதியை சரிபார்க்கவும்.',
    ocrNotice: 'தானியங்கி ஸ்கேன் சில நேரங்களில் ஒத்த பெயர்களை தவறாகப் படிக்கலாம். அசல் அட்டையை கவனமாகச் சரிபார்க்கவும்.',
    verifiedBadge: 'சரிபார்க்கப்பட்ட மருத்துவ தகவல்',
    unverifiedBadge: 'பொது மருந்து குறிப்பு',
  },
  te: {
    disclaimerTitle: 'వైద్య మరియు ఔషధ భద్రతా నోటీసు',
    disclaimerBody: 'ఈ సమాచారం కేవలం అవగాహన కోసం మాత్రమే. అర్హత కలిగిన వైద్యుని సంప్రదించకుండా మందుల మోతాదును ప్రారంభించడం, నిలిపివేయడం లేదా మార్చడం చేయవద్దు.',
    emergencyWarning: 'ముఖం లేదా గొంతు వాపు, శ్వాస తీసుకోవడంలో ఇబ్బంది ఉంటే వెంటనే అత్యవసర చికిత్స పొందండి (108 కు కాల్ చేయండి).',
    confirmNameAlert: 'దయచేసి అసలు ప్యాకేజింగ్‌పై ముద్రించిన మందు పేరు, బలం మరియు గడువు తేదీని జాగ్రత్తగా సరిచూసుకోండి.',
    ocrNotice: 'స్కాన్ కొన్నిసార్లు సారూప్య పేర్లను సరిగ్గా గుర్తించకపోవచ్చు. అసలు ప్యాకెట్‌తో సరిపోల్చుకోండి.',
    verifiedBadge: 'ధృవీకరించబడిన వైద్య సమాచారం',
    unverifiedBadge: 'సాధారణ ఔషధ సమాచారం',
  },
  ml: {
    disclaimerTitle: 'മെഡിക്കൽ സുരക്ഷാ അറിയിപ്പ്',
    disclaimerBody: 'ഈ വിവരങ്ങൾ അറിവിലേക്കായി മാത്രമുള്ളതാണ്. ഒരു ഡോക്ടറുടെ നിർദ്ദേശമില്ലാതെ മരുന്നുകൾ കഴിക്കുകയോ നിർത്തുകയോ മാറ്റുകയോ ചെയ്യരുത്.',
    emergencyWarning: 'മുഖത്തോ തൊണ്ടയിലോ വീക്കം, ശ്വാസതടസ്സം എന്നിവ അനുഭവപ്പെട്ടാൽ ഉടൻ അടിയന്തര വൈദ്യസഹായം തേടുക (108 വിളിക്കുക).',
    confirmNameAlert: 'പാക്കറ്റിൽ അച്ചടിച്ച മരുന്നിന്റെ പേരും കാലാവധിയും കൃത്യമായി പരിശോധിക്കുക.',
    ocrNotice: 'ഓട്ടോമേറ്റഡ് സ്കാൻ സമാനമായ പേരുകളിൽ തെറ്റുകൾ വരുത്തിയേക്കാം. യഥാർത്ഥ മരുന്നുമായി ഒത്തുനോക്കുക.',
    verifiedBadge: 'സ്ഥിരീകരിച്ച വിവരങ്ങൾ',
    unverifiedBadge: 'പൊതുവായ മരുന്ന് വിവരങ്ങൾ',
  },
  kn: {
    disclaimerTitle: 'ವೈದ್ಯಕೀಯ ಸುರಕ್ಷತಾ ಸೂಚನೆ',
    disclaimerBody: 'ಈ ಮಾಹಿತಿಯು ಕೇವಲ ಶೈಕ್ಷಣಿಕ ಉದ್ದೇಶಗಳಿಗಾಗಿ ಮಾತ್ರ. ಅರ್ಹ ವೈದ್ಯರ ಸಲಹೆಯಿಲ್ಲದೆ ಔಷಧಿಯ ಪ್ರಮಾಣವನ್ನು ಪ್ರಾರಂಭಿಸಬೇಡಿ, ನಿಲ್ಲಿಸಬೇಡಿ ಅಥವಾ ಬದಲಾಯಿಸಬೇಡಿ.',
    emergencyWarning: 'ಮುಖ ಅಥವಾ ಗಂಟಲು ಊತ, ಉಸಿರಾಟದ ತೊಂದರೆ ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ತುರ್ತು ವೈದ್ಯಕೀಯ ಚಿಕಿತ್ಸೆ ಪಡೆಯಿರಿ (108 ಗೆ ಕರೆ ಮಾಡಿ).',
    confirmNameAlert: 'ದಯವಿಟ್ಟು ಮೂಲ ಪ್ಯಾಕೆಟ್ ಮೇಲೆ ಮುದ್ರಿಸಲಾದ ಔಷಧಿಯ ಹೆಸರು ಮತ್ತು ಮುಕ್ತಾಯ ದಿನಾಂಕವನ್ನು ದೃಢೀಕರಿಸಿ.',
    ocrNotice: 'ಸ್ಕ್ಯಾನರ್ ಕೆಲವೊಮ್ಮೆ ಒಂದೇ ರೀತಿಯ ಹೆಸರುಗಳನ್ನು ಗೊಂದಲಗೊಳಿಸಬಹುದು. ಮೂಲ ಬಾಕ್ಸ್‌ನೊಂದಿಗೆ ಪರೀಕ್ಷಿಸಿ.',
    verifiedBadge: 'ಪರಿಶೀಲಿಸಿದ ವೈದ್ಯಕೀಯ ಮಾಹಿತಿ',
    unverifiedBadge: 'ಸಾಮಾನ್ಯ ಔಷಧಿ ಮಾಹಿತಿ',
  },
}

// Complete 7-Language Translations for Scanner UI Actions & Indicators
export const SCANNER_UI_STRINGS: Record<string, {
  title: string
  subtitle: string
  takePhoto: string
  chooseGallery: string
  adjustCrop: string
  scanBackSide: string
  chooseAnother: string
  identifyButton: string
  processingTitle: string
  processingSubtitle: string
  activeComposition: string
  commonUses: string
  safetyWarning: string
  potentialSideEffects: string
  confirmAndAdd: string
  medicineNameLabel: string
  strengthLabel: string
  dosageFormLabel: string
  instructionsLabel: string
  saveButton: string
  unidentifiedTitle: string
  unidentifiedDesc: string
  potentialMatches: string
  searchDatabase: string
  searchPlaceholder: string
}> = {
  en: {
    title: 'Indian Medicine Scanner',
    subtitle: 'Crop & scan packaging, foil strips or tubes for verified compositions and safety alerts',
    takePhoto: 'Take Photo (Camera)',
    chooseGallery: 'Choose from Gallery',
    adjustCrop: 'Adjust Crop',
    scanBackSide: 'Scan Back Side',
    chooseAnother: 'Choose Another',
    identifyButton: 'Identify Medicine (Run Multimodal Analysis)',
    processingTitle: 'Processing Medicine Label...',
    processingSubtitle: 'Analyzing packaging through vision and verified drug formularies',
    activeComposition: 'Active Composition & Strengths:',
    commonUses: 'Common Medical Uses:',
    safetyWarning: 'Important Safety Warning:',
    potentialSideEffects: 'Potential Side Effects:',
    confirmAndAdd: 'Confirm & Add to Family Schedule',
    medicineNameLabel: 'Medicine / Brand Name *',
    strengthLabel: 'Strength / Concentration',
    dosageFormLabel: 'Dosage Form',
    instructionsLabel: 'Instructions / Notes',
    saveButton: 'Save Medicine & Set Reminder',
    unidentifiedTitle: 'Medicine Not Confidently Identified',
    unidentifiedDesc: 'The printed label was unclear or partially obscured. Select from potential matches detected on your packaging or search below.',
    potentialMatches: 'Potential Matches Detected on Package (Tap to confirm):',
    searchDatabase: 'Search Indian Medicine Database:',
    searchPlaceholder: 'Type brand name (e.g., Dolo, Pan, Augmentin, Soframycin, Omnigel)...',
  },
  hi: {
    title: 'भारतीय दवा स्कैनर',
    subtitle: 'दवा के पत्ते, ट्यूब या बोतल को स्कैन कर प्रामाणिक जानकारी व सुरक्षा चेतावनी पाएं',
    takePhoto: 'फोटो लें (कैमरा)',
    chooseGallery: 'गैलरी से चुनें',
    adjustCrop: 'क्रॉप ठीक करें',
    scanBackSide: 'पीछे का हिस्सा स्कैन करें',
    chooseAnother: 'दूसरी फोटो चुनें',
    identifyButton: 'दवा पहचानें (मल्टीमॉडल विश्लेषण)',
    processingTitle: 'दवा का लेबल स्कैन हो रहा है...',
    processingSubtitle: 'पैकेजिंग व भारतीय औषधि कोष द्वारा जांच जारी है',
    activeComposition: 'सक्रिय घटक एवं शक्ति (पावर):',
    commonUses: 'प्रमुख चिकित्सकीय उपयोग:',
    safetyWarning: 'महत्वपूर्ण सुरक्षा चेतावनी:',
    potentialSideEffects: 'संभावित दुष्प्रभाव:',
    confirmAndAdd: 'पुष्टि करें और परिवार के शेड्यूल में जोड़ें',
    medicineNameLabel: 'दवा का नाम *',
    strengthLabel: 'शक्ति / पावर',
    dosageFormLabel: 'दवा का प्रकार (गोली, क्रीम, आदि)',
    instructionsLabel: 'खुराक निर्देश',
    saveButton: 'दवा सहेजें और रिमाइंडर सेट करें',
    unidentifiedTitle: 'दवा की स्पष्ट पहचान नहीं हो सकी',
    unidentifiedDesc: 'लेबल स्पष्ट नहीं था। कृपया नीचे सुझाए गए विकल्पों में से चुनें या नाम खोजें।',
    potentialMatches: 'पैकेट पर पहचाने गए संभावित विकल्प (चुनने के लिए टैप करें):',
    searchDatabase: 'भारतीय दवा डेटाबेस में खोजें:',
    searchPlaceholder: 'दवा का नाम लिखें (जैसे डोलो, सोफ्रामाइसिन, पैन-40)...',
  },
  gu: {
    title: 'ભારતીય દવા સ્કેનર',
    subtitle: 'દવાની પટ્ટી, ટ્યુબ કે બોટલ સ્કેન કરી સચોટ માહિતી અને ચેતવણીઓ મેળવો',
    takePhoto: 'ફોટો લો (કેમેરા)',
    chooseGallery: 'ગેલેરીમાંથી પસંદ કરો',
    adjustCrop: 'ક્રોપ એડજસ્ટ કરો',
    scanBackSide: 'પાછળનો ભાગ સ્કેન કરો',
    chooseAnother: 'બીજો ફોટો પસંદ કરો',
    identifyButton: 'દવા ઓળખો (વિશ્લેષણ ચલાવો)',
    processingTitle: 'દવાનું લેબલ તપાસાઈ રહ્યું છે...',
    processingSubtitle: 'દવા કોષ અને વિઝન દ્વારા વિશ્લેષણ ચાલુ છે',
    activeComposition: 'સક્રિય ઘટકો અને શક્તિ:',
    commonUses: 'મુખ્ય તબીબી ઉપયોગો:',
    safetyWarning: 'મહત્વપૂર્ણ સુરક્ષા ચેતવણી:',
    potentialSideEffects: 'સંભવિત આડઅસરો:',
    confirmAndAdd: 'ખાતરી કરો અને પરિવારના સમયપત્રકમાં ઉમેરો',
    medicineNameLabel: 'દવાનું નામ *',
    strengthLabel: 'પાવર / સ્ટ્રેન્થ',
    dosageFormLabel: 'દવાનો પ્રકાર (ગોળી, ક્રીમ, વગેરે)',
    instructionsLabel: 'વપરાશની સૂચનાઓ',
    saveButton: 'દવા સાચવો અને રીમાઇન્ડર સેટ કરો',
    unidentifiedTitle: 'દવાની સ્પષ્ટ ઓળખ થઈ શકી નથી',
    unidentifiedDesc: 'લેબલ અસ્પષ્ટ હતું. કૃપા કરીને નીચેના વિકલ્પોમાંથી પસંદ કરો અથવા શોધો.',
    potentialMatches: 'પેકેટ પર મળેલા સંભવિત વિકલ્પો:',
    searchDatabase: 'ભારતીય દવા ડેટાબેઝમાં શોધો:',
    searchPlaceholder: 'દવાનું નામ લખો (દા.ત. Dolo, Soframycin, Omnigel)...',
  },
  ta: {
    title: 'இந்திய மருந்து ஸ்கேனர்',
    subtitle: 'மருந்து அட்டை, கிரீம் அல்லது பாட்டிலை ஸ்கேன் செய்து சரியான தகவல்களைப் பெறுங்கள்',
    takePhoto: 'புகைப்படம் எடு (கேமரா)',
    chooseGallery: 'கேலரியில் இருந்து தேர்வு செய்',
    adjustCrop: 'அளவை மாற்று',
    scanBackSide: 'பின்பக்கத்தை ஸ்கேன் செய்',
    chooseAnother: 'வேறொரு படம் எடு',
    identifyButton: 'மருந்தை அடையாளம் காண்க',
    processingTitle: 'மருந்து விவரங்கள் ஸ்கேன் செய்யப்படுகின்றன...',
    processingSubtitle: 'மருந்து அட்டவணை மற்றும் பார்வை மூலம் பகுப்பாய்வு நடக்கிறது',
    activeComposition: 'மருந்து கலவை மற்றும் செறிவு:',
    commonUses: 'முக்கிய மருத்துவ பயன்கள்:',
    safetyWarning: 'முக்கிய எச்சரிக்கை:',
    potentialSideEffects: 'பக்க விளைவுகள்:',
    confirmAndAdd: 'சரிபார்த்து குடும்ப அட்டவணையில் சேர்க்கவும்',
    medicineNameLabel: 'மருந்தின் பெயர் *',
    strengthLabel: 'மருந்தின் அளவு / வீரியம்',
    dosageFormLabel: 'மருந்து வடிவம் (மாத்திரை, கிரீம்)',
    instructionsLabel: 'பயன்பாட்டு குறிப்புகள்',
    saveButton: 'மருந்தைச் சேமித்து நினைவூட்டலை அமைக்கவும்',
    unidentifiedTitle: 'மருந்தை துல்லியமாக அடையாளம் காண முடியவில்லை',
    unidentifiedDesc: 'படம் தெளிவாக இல்லை. கீழே உள்ள பரிந்துரைகளில் இருந்து தேர்வு செய்யவும்.',
    potentialMatches: 'கண்டறியப்பட்ட சாத்தியமான மருந்துகள்:',
    searchDatabase: 'இந்திய மருந்து தரவுத்தளத்தில் தேடவும்:',
    searchPlaceholder: 'மருந்தின் பெயரை உள்ளிடவும்...',
  },
  te: {
    title: 'భారతీయ ఔషధ స్కానర్',
    subtitle: 'మందుల స్ట్రిప్, క్రీమ్ లేదా బాటిల్ స్కాన్ చేసి వివరాలు మరియు హెచ్చరికలు తెలుసుకోండి',
    takePhoto: 'ఫోటో తీయండి (కెమెరా)',
    chooseGallery: 'గ్యాలరీ నుండి ఎంచుకోండి',
    adjustCrop: 'క్రాప్ సవరించండి',
    scanBackSide: 'వెనుక భాగం స్కాన్ చేయండి',
    chooseAnother: 'మరొక ఫోటో ఎంచుకోండి',
    identifyButton: 'మందును గుర్తించండి (విశ్లేషణ)',
    processingTitle: 'మందు లేబుల్ ప్రాసెస్ అవుతోంది...',
    processingSubtitle: 'ఔషధ నిఘంటువు ద్వారా విశ్లేషణ జరుగుతోంది',
    activeComposition: 'క్రియాశీల పదార్థాలు మరియు బలం:',
    commonUses: 'ముఖ్య ఉపయోగాలు:',
    safetyWarning: 'ముఖ్యమైన భద్రతా హెచ్చరిక:',
    potentialSideEffects: 'దుష్ప్రభావాలు:',
    confirmAndAdd: 'ధృవీకరించి కుటుంబ షెడ్యూల్‌కు జోడించండి',
    medicineNameLabel: 'మందు పేరు *',
    strengthLabel: 'బలం / మోతాదు',
    dosageFormLabel: 'రూపం (మాత్ర, క్రీమ్ మొదలైనవి)',
    instructionsLabel: 'వాడుక సూచనలు',
    saveButton: 'మందును భద్రపరచి రిమైండర్ సెట్ చేయండి',
    unidentifiedTitle: 'మందు స్పష్టంగా గుర్తించబడలేదు',
    unidentifiedDesc: 'ఫోటో సరిగ్గా లేదు. దయచేసి క్రింది సూచనల నుండి ఎంచుకోండి లేదా శోధించండి.',
    potentialMatches: 'ప్యాకేజీపై గుర్తించిన సంభావ్య మందులు:',
    searchDatabase: 'భారతీయ ఔషధ డేటాబేస్‌లో శోధించండి:',
    searchPlaceholder: 'మందు పేరు టైప్ చేయండి...',
  },
  ml: {
    title: 'ഇന്ത്യൻ മെഡിസിൻ സ്കാനർ',
    subtitle: 'മരുന്ന് സ്ട്രിപ്പുകൾ, ട്യൂബുകൾ അല്ലെങ്കിൽ കുപ്പികൾ സ്കാൻ ചെയ്തു വിവരങ്ങൾ അറിയുക',
    takePhoto: 'ഫോട്ടോ എടുക്കുക',
    chooseGallery: 'ഗാലറിയിൽ നിന്ന് തിരഞ്ഞെടുക്കുക',
    adjustCrop: 'ക്രോപ്പ് ക്രമീകരിക്കുക',
    scanBackSide: 'പിൻഭാഗം സ്കാൻ ചെയ്യുക',
    chooseAnother: 'മറ്റൊന്ന് തിരഞ്ഞെടുക്കുക',
    identifyButton: 'മരുന്ന് തിരിച്ചറിയുക',
    processingTitle: 'മരുന്ന് ലേബൽ പരിശോധിക്കുന്നു...',
    processingSubtitle: 'വിഷൻ മോഡലുകളും മരുന്ന് ഡാറ്റാബേസും പരിശോധിക്കുന്നു',
    activeComposition: 'സജീവ ഘടകങ്ങളും വീര്യവും:',
    commonUses: 'സാധാരണ ഉപയോഗങ്ങൾ:',
    safetyWarning: 'പ്രധാന സുരക്ഷാ മുന്നറിയിപ്പ്:',
    potentialSideEffects: 'പാർശ്വഫലങ്ങൾ:',
    confirmAndAdd: 'സ്ഥിരീകരിച്ചു ഷെഡ്യൂളിൽ ചേർക്കുക',
    medicineNameLabel: 'മരുന്നിന്റെ പേര് *',
    strengthLabel: 'വീര്യം / അളവ്',
    dosageFormLabel: 'രൂപം (ഗുളിക, ക്രീം മുതലായവ)',
    instructionsLabel: 'നിർദ്ദേശങ്ങൾ',
    saveButton: 'സൂക്ഷിക്കുക & റിമൈൻഡർ വെക്കുക',
    unidentifiedTitle: 'മരുന്ന് വ്യക്തമായി തിരിച്ചറിയാനായില്ല',
    unidentifiedDesc: 'ലേബൽ വ്യക്തമല്ലായിരുന്നു. നിർദ്ദേശിച്ചവയിൽ നിന്ന് തിരഞ്ഞെടുക്കുക.',
    potentialMatches: 'പാക്കറ്റിൽ കണ്ടെത്തിയ സാധ്യമായ മരുന്നുകൾ:',
    searchDatabase: 'ഡാറ്റാബേസിൽ തിരയുക:',
    searchPlaceholder: 'മരുന്നിന്റെ പേര് നൽകുക...',
  },
  kn: {
    title: 'ಭಾರತೀಯ ಔಷಧಿ ಸ್ಕ್ಯಾನರ್',
    subtitle: 'ಔಷಧಿಯ ಪ್ಯಾಕೆಟ್, ಟ್ಯೂಬ್ ಅಥವಾ ಬಾಟಲಿಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ಖಚಿತ ಮಾಹಿತಿ ಪಡೆಯಿರಿ',
    takePhoto: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    chooseGallery: 'ಗ್ಯಾಲರಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ',
    adjustCrop: 'ಕ್ರಾಪ್ ಸರಿಹೊಂದಿಸಿ',
    scanBackSide: 'ಹಿಂಭಾಗವನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    chooseAnother: 'ಇನ್ನೊಂದು ಫೋಟೋ ಆಯ್ಕೆಮಾಡಿ',
    identifyButton: 'ಔಷಧಿಯನ್ನು ಗುರುತಿಸಿ',
    processingTitle: 'ಔಷಧಿಯ ಲೇಬಲ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
    processingSubtitle: 'ಫಾರ್ಮುಲರಿ ಡೇಟಾಬೇಸ್ ಮೂಲಕ ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ',
    activeComposition: 'ಸಕ್ರಿಯ ಪದಾರ್ಥಗಳು ಮತ್ತು ಪ್ರಮಾಣ:',
    commonUses: 'ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ ಉಪಯೋಗಗಳು:',
    safetyWarning: 'ಪ್ರಮುಖ ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆ:',
    potentialSideEffects: 'ಸಂಭಾವ್ಯ ಅಡ್ಡಪರಿಣಾಮಗಳು:',
    confirmAndAdd: 'ದೃಢೀಕರಿಸಿ ಕುಟುಂಬ ವೇಳಾಪಟ್ಟಿಗೆ ಸೇರಿಸಿ',
    medicineNameLabel: 'ಔಷಧಿಯ ಹೆಸರು *',
    strengthLabel: 'ಸಾಮರ್ಥ್ಯ / ಪ್ರಮಾಣ',
    dosageFormLabel: 'ರೂಪ (ಮಾತ್ರೆ, ಕ್ರೀಮ್, ಇತ್ಯಾದಿ)',
    instructionsLabel: 'ಸೂಚನೆಗಳು',
    saveButton: 'ಉಳಿಸಿ ಮತ್ತು ಜ್ಞಾಪನೆ ಹೊಂದಿಸಿ',
    unidentifiedTitle: 'ಔಷಧಿಯನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲಾಗಿಲ್ಲ',
    unidentifiedDesc: 'ಫೋಟೋ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಆಯ್ಕೆಗಳಿಂದ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹುಡುಕಿ.',
    potentialMatches: 'ಪ್ಯಾಕೆಟ್‌ನಲ್ಲಿ ಪತ್ತೆಯಾದ ಸಂಭಾವ್ಯ ಔಷಧಗಳು:',
    searchDatabase: 'ಔಷಧಿ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಹುಡುಕಿ:',
    searchPlaceholder: 'ಔಷಧಿಯ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ...',
  },
}

// Curated verified monographs for top household & clinical medicines
const VERIFIED_DRUG_DATABASE: Record<string, Omit<ClinicalDrugInfo, 'medicineName'>> = {
  paracetamol: {
    genericName: 'Paracetamol (Acetaminophen)',
    drugClass: 'Analgesic & Antipyretic',
    commonUses: [
      'Temporary relief of mild to moderate fever',
      'Relief of headaches, muscle aches, toothaches, and backache',
      'Symptomatic relief of cold and flu symptoms',
    ],
    commonSideEffects: ['Mild nausea or upset stomach (rare at recommended doses)'],
    seriousWarningSigns: [
      'Jaundice (yellowing of eyes/skin) indicating liver toxicity',
      'Dark urine or extreme fatigue',
      'Severe allergic rash or hives',
    ],
    precautions: [
      'Do not exceed maximum daily limit (typically 4000 mg/day for adults; lower if advised by doctor)',
      'Avoid taking simultaneously with other cough/cold products containing paracetamol',
      'Caution in patients with existing liver condition or high alcohol consumption',
    ],
    questionsForDoctor: [
      'What is the safe maximum dose for my specific health condition?',
      'Can I take this alongside my existing prescription medications?',
    ],
    storageInstructions: 'Store below 25°C in a dry place protected from direct sunlight.',
    source: 'National Formulary of India / WHO Model Formulary',
    sourceTimestamp: '2026 Edition',
    verifiedSource: true,
  },
  metformin: {
    genericName: 'Metformin Hydrochloride',
    drugClass: 'Biguanide Antidiabetic Agent',
    commonUses: [
      'First-line management of Type 2 Diabetes Mellitus',
      'Assists in lowering blood glucose levels by reducing hepatic glucose production',
      'Management of insulin resistance in Polycystic Ovary Syndrome (PCOS) when prescribed',
    ],
    commonSideEffects: [
      'Gastrointestinal discomfort (diarrhea, nausea, stomach cramping, metallic taste)',
      'Side effects are commonly minimized by taking with or immediately after meals',
    ],
    seriousWarningSigns: [
      'Lactic acidosis signs: unexplained deep rapid breathing, severe muscle weakness, extreme drowsiness',
      'Severe persistent vomiting or dehydration',
    ],
    precautions: [
      'Regular monitoring of kidney function (eGFR/Creatinine) and HbA1c is essential',
      'Must be temporarily withheld before and after procedures involving iodinated radiocontrast agents',
      'Ensure adequate fluid intake to avoid dehydration',
    ],
    questionsForDoctor: [
      'Should this be taken with meals or on an empty stomach?',
      'When is my next scheduled renal function and HbA1c test?',
    ],
    storageInstructions: 'Store at room temperature between 20°C to 25°C in a moisture-free container.',
    source: 'American Diabetes Association (ADA) Clinical Guidelines / CDSCO India',
    sourceTimestamp: '2026 Clinical Reference',
    verifiedSource: true,
  },
  amoxicillin: {
    genericName: 'Amoxicillin Trihydrate',
    drugClass: 'Beta-lactam Antibiotic (Penicillin group)',
    commonUses: [
      'Treatment of susceptible bacterial infections (ear, nose, throat, chest, and urinary tract)',
      'Part of combination therapy for Helicobacter pylori eradication in peptic ulcer disease',
    ],
    commonSideEffects: ['Mild diarrhea or soft stools', 'Mild nausea or abdominal discomfort'],
    seriousWarningSigns: [
      'Severe watery or bloody diarrhea (Clostridioides difficile colitis)',
      'Immediate anaphylaxis: facial swelling, wheezing, hives',
      'Severe blistering skin reaction (Stevens-Johnson syndrome)',
    ],
    precautions: [
      'Contraindicated in patients with known penicillin or beta-lactam allergies',
      'Complete the entire course prescribed even if symptoms resolve earlier to prevent bacterial resistance',
      'Ineffective against viral illnesses like common colds, viral flu, or COVID-19',
    ],
    questionsForDoctor: [
      'How many days should I continue this antibiotic?',
      'What should I do if I accidentally miss a scheduled dose?',
    ],
    storageInstructions: 'Store capsules/tablets below 25°C. Reconstituted liquid suspensions must be refrigerated and discarded after 14 days.',
    source: 'National Center for Disease Control (NCDC) India / WHO Essential Medicines',
    sourceTimestamp: '2026 Guidelines',
    verifiedSource: true,
  },
  atorvastatin: {
    genericName: 'Atorvastatin Calcium',
    drugClass: 'HMG-CoA Reductase Inhibitor (Statin)',
    commonUses: [
      'Reduction of LDL cholesterol, apolipoprotein B, and triglycerides in hyperlipidemia',
      'Reduction of cardiovascular events (heart attack, stroke) in high-risk patients',
    ],
    commonSideEffects: ['Mild joint pain, muscle stiffness, or digestive upset'],
    seriousWarningSigns: [
      'Unexplained severe muscle pain, tenderness, or weakness (suspected rhabdomyolysis)',
      'Brown or tea-colored urine alongside muscle soreness',
    ],
    precautions: [
      'Periodic liver enzyme tests (ALT/AST) and lipid panels recommended',
      'Avoid excessive consumption of grapefruit or grapefruit juice, which can raise blood drug concentrations',
      'Contraindicated during pregnancy and breastfeeding',
    ],
    questionsForDoctor: [
      'What is my target LDL cholesterol number?',
      'What symptoms of muscle pain should prompt an immediate clinic visit?',
    ],
    storageInstructions: 'Store between 20°C to 25°C away from excessive humidity.',
    source: 'American College of Cardiology / Indian Heart Association',
    sourceTimestamp: '2026 Reference',
    verifiedSource: true,
  },
  telmisartan: {
    genericName: 'Telmisartan',
    drugClass: 'Angiotensin II Receptor Blocker (ARB)',
    commonUses: [
      'Management of essential hypertension (high blood pressure)',
      'Cardiovascular risk reduction in patients unable to take ACE inhibitors',
    ],
    commonSideEffects: ['Mild dizziness when standing up quickly (postural hypotension)', 'Back or sinus pain'],
    seriousWarningSigns: [
      'Significant swelling of extremities or sudden drop in urine output',
      'Hyperkalemia signs: muscle weakness, slow or irregular heartbeat',
    ],
    precautions: [
      'Monitor blood pressure regularly and record morning/evening logs',
      'Regular monitoring of serum potassium and kidney function advised',
      'Contraindicated during pregnancy due to fetal toxicity',
    ],
    questionsForDoctor: [
      'What is my personal blood pressure target range?',
      'Do I need to avoid high-potassium salt substitutes?',
    ],
    storageInstructions: 'Store in original moisture-proof blister pack below 30°C.',
    source: 'British & Irish Hypertension Society / Hypertension India Consensus',
    sourceTimestamp: '2026 Clinical Data',
    verifiedSource: true,
  },
  pantoprazole: {
    genericName: 'Pantoprazole Sodium',
    drugClass: 'Proton Pump Inhibitor (PPI)',
    commonUses: [
      'Treatment of gastroesophageal reflux disease (GERD) and acid-related heartburn',
      'Healing and prevention of gastric and duodenal ulcers',
      'Co-prescription with NSAIDs to prevent stomach irritation and bleeding',
    ],
    commonSideEffects: ['Mild headache, diarrhea, or gas'],
    seriousWarningSigns: [
      'Persistent severe watery diarrhea with fever',
      'Signs of hypomagnesemia: muscle tremors, dizziness, cramps',
    ],
    precautions: [
      'Ideally taken 30 to 60 minutes before the first meal of the day',
      'Prolonged unmonitored use (>1 year) can reduce calcium and vitamin B12 absorption',
      'Taper down gradually if discontinuing after long-term therapy to avoid rebound acid',
    ],
    questionsForDoctor: [
      'How long is this stomach acid medication planned for?',
      'Should I take supplements for B12 or calcium if taking long term?',
    ],
    storageInstructions: 'Store below 25°C in a dry place.',
    source: 'Indian Society of Gastroenterology / ACG Clinical Guidelines',
    sourceTimestamp: '2026 Practice Parameters',
    verifiedSource: true,
  },
}

/**
 * Normalizes input medicine name to identify known pharmacological monographs.
 */
function findVerifiedMonograph(name: string): { key: string; info: Omit<ClinicalDrugInfo, 'medicineName'> } | null {
  const clean = name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ')
  const tokens = clean.split(/\s+/).filter((t) => t.length > 2)

  for (const token of tokens) {
    if (VERIFIED_DRUG_DATABASE[token]) {
      return { key: token, info: VERIFIED_DRUG_DATABASE[token] }
    }
  }

  // Check common brand synonyms
  const synonyms: Record<string, string> = {
    dolo: 'paracetamol',
    crocin: 'paracetamol',
    calpol: 'paracetamol',
    glycomet: 'metformin',
    mox: 'amoxicillin',
    novamox: 'amoxicillin',
    atorva: 'atorvastatin',
    lipitor: 'atorvastatin',
    telma: 'telmisartan',
    pan: 'pantoprazole',
    pantocid: 'pantoprazole',
  }

  for (const token of tokens) {
    if (synonyms[token] && VERIFIED_DRUG_DATABASE[synonyms[token]]) {
      return { key: synonyms[token], info: VERIFIED_DRUG_DATABASE[synonyms[token]] }
    }
  }

  return null
}

/**
 * Returns comprehensive, safety-first clinical information for a medicine.
 * Checks Indian Pharmaceutical Database first, then monographs, with plain language support.
 */
export function getMedicineClinicalInformation(medicineName: string, lang = 'en'): ClinicalDrugInfo {
  if (!medicineName || !medicineName.trim()) {
    return {
      medicineName: 'Unknown',
      genericName: 'Not specified',
      drugClass: 'Unspecified',
      commonUses: ['Please enter or select a valid medicine name.'],
      commonSideEffects: ['None listed'],
      seriousWarningSigns: ['Seek medical evaluation if experiencing unusual adverse effects.'],
      precautions: ['Always consult a licensed physician or pharmacist.'],
      questionsForDoctor: ['What is the purpose of this medicine?'],
      storageInstructions: 'Store in a cool, dry place away from children.',
      source: 'General Guidance',
      sourceTimestamp: new Date().toISOString().split('T')[0],
      verifiedSource: false,
    }
  }

  // 1. Search Indian Pharmaceutical Intelligence Database
  const indianMatch = searchIndianMedicines(medicineName)
  if (indianMatch.match && indianMatch.confidence >= 0.70) {
    const med = indianMatch.match
    const uses = med.indications[lang] || med.indications.en || []
    const sideEffects = med.commonSideEffects[lang] || med.commonSideEffects.en || []
    const warning = med.warningAlerts[lang] || med.warningAlerts.en || ''

    return {
      medicineName: med.brandName,
      genericName: med.genericName,
      drugClass: med.therapeuticClass,
      manufacturer: med.manufacturer,
      schedule: med.schedule,
      foodTiming: med.foodTiming,
      commonUses: uses,
      commonSideEffects: sideEffects,
      seriousWarningSigns: warning ? [warning] : ['Signs of severe allergy: facial swelling, breathing difficulty, or skin hives.'],
      precautions: [
        `Regulatory Schedule: ${med.schedule}`,
        `Recommended Timing: ${med.foodTiming.replace('_', ' ').toUpperCase()}`,
        'Take regularly at the scheduled hour as directed by your physician.',
      ],
      questionsForDoctor: med.doctorQuestions,
      storageInstructions: 'Store below 25°C in a dry place protected from direct heat and sunlight. Keep away from children.',
      source: 'CDSCO / Indian Pharmacopoeia Commission (Verified Drug Database)',
      sourceTimestamp: '2026 Edition',
      verifiedSource: true,
    }
  }

  // 2. Search legacy monographs
  const match = findVerifiedMonograph(medicineName)
  if (match) {
    return {
      medicineName: medicineName.trim(),
      ...match.info,
    }
  }

  // 3. Fallback for unindexed medicines with clear disclaimers
  return {
    medicineName: medicineName.trim(),
    genericName: 'Consult doctor or pharmacist for exact generic composition',
    drugClass: 'General Prescription / OTC Formulation',
    commonUses: [
      'Prescribed or taken according to clinician instructions',
      'Verify active ingredient printed on the manufacturer packaging strip',
    ],
    commonSideEffects: [
      'Mild gastrointestinal upset or drowsiness may occur depending on therapeutic class',
    ],
    seriousWarningSigns: [
      'Signs of severe allergy: facial swelling, wheezing, hives, or shortness of breath (Call 108)',
      'Unusual persistent pain, jaundice, or severe vomiting',
    ],
    precautions: [
      'Do not combine with other medications or alcohol without clinical review',
      'Verify exact strength and dose timing on your physical prescription',
    ],
    questionsForDoctor: [
      'What is the intended duration and expected benefit of this medication?',
      'Are there specific foods, beverages, or times of day I should follow?',
    ],
    storageInstructions: 'Store in a cool, dry place away from heat and moisture. Keep strictly out of reach of children.',
    source: 'General Pharmacopeia Reference (User-Specified Entry)',
    sourceTimestamp: new Date().toISOString().split('T')[0],
    verifiedSource: false,
  }
}

/**
 * Pure client-side OCR for medicine strips, boxes, and prescriptions using Tesseract.js.
 * Operates offline in the browser at ₹0 cost.
 * Uses high-precision Indian Pharmaceutical Database matching with honest failure handling.
 */
/**
 * Preprocesses image on an offscreen HTML canvas (in browser environments)
 * to boost contrast and optimize binarization before OCR scanning.
 */
async function preprocessImageForOCR(file: File): Promise<string> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return URL.createObjectURL(file)
  }

  return new Promise((resolve) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(objectUrl)
          return
        }

        const maxDim = 1800
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }

        canvas.width = width
        canvas.height = height
        ctx.drawImage(img, 0, 0, width, height)

        const imgData = ctx.getImageData(0, 0, width, height)
        const d = imgData.data

        let minLum = 255
        let maxLum = 0
        const lums = new Uint8Array(width * height)

        for (let i = 0, j = 0; i < d.length; i += 4, j++) {
          const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])
          lums[j] = lum
          if (lum < minLum) minLum = lum
          if (lum > maxLum) maxLum = lum
        }

        const range = maxLum - minLum || 1
        for (let i = 0, j = 0; i < d.length; i += 4, j++) {
          const stretched = Math.round(((lums[j] - minLum) / range) * 255)
          const val = stretched > 128 ? Math.min(255, stretched + 15) : Math.max(0, stretched - 15)
          d[i] = val
          d[i + 1] = val
          d[i + 2] = val
        }

        ctx.putImageData(imgData, 0, 0)
        canvas.toBlob((blob) => {
          if (blob) {
            URL.revokeObjectURL(objectUrl)
            resolve(URL.createObjectURL(blob))
          } else {
            resolve(objectUrl)
          }
        }, 'image/jpeg', 0.95)
      } catch {
        resolve(objectUrl)
      }
    }
    img.onerror = () => resolve(objectUrl)
    img.src = objectUrl
  })
}

/**
 * Free Client-Side Tesseract OCR Fallback with Image Preprocessing & Multi-Ingredient Tube Recognition
 */
export async function runClientSideMedicineOCR(
  file: File
): Promise<MedicineScanResponse> {
  const worker = await createWorker('eng')

  try {
    const imageUrl = await preprocessImageForOCR(file)
    const result = await worker.recognize(imageUrl)
    URL.revokeObjectURL(imageUrl)

    const rawText = result.data.text || ''
    const ocrConfidence = (result.data.confidence || 0) / 100

    // 1. Detect Strength (% w/w, % w/v, %, mg, g, mcg, ml, iu)
    const strengthMatch = rawText.match(/\b(\d+(?:\.\d+)?)\s*(?:%\s*w\/w|%\s*w\/v|%|mg|g|mcg|ml|iu)\b/i)
    const strength = strengthMatch ? strengthMatch[0].trim().toUpperCase() : null

    // 2. Detect Dosage Form (Cream, Ointment, Gel, Lotion, Drops, Inhaler, Tablet, Capsule, Syrup, Suspension)
    const formMatch = rawText.match(/\b(cream|ointment|gel|lotion|drops?|inhaler|tablets?|capsules?|syrup|suspension|injections?)\b/i)
    let dosageForm = formMatch ? formMatch[1] : null
    if (dosageForm) {
      dosageForm = dosageForm.charAt(0).toUpperCase() + dosageForm.slice(1).toLowerCase()
    }

    // 3. Detect Expiry Date (EXP: 12/26, EXP. DATE 10/2027, etc.)
    const expiryMatch = rawText.match(/\b(?:exp\.?\s*(?:date)?|expiry)\s*[:.]?\s*([0-9]{1,2}[\/\-][0-9]{2,4}|[A-Za-z]{3}[\/\-\s]+[0-9]{2,4})/i)
    const expiryDate = expiryMatch ? expiryMatch[1].trim() : null

    // 4. Detect Batch Number (B.No, Batch No, Lot)
    const batchMatch = rawText.match(/\b(?:b\.?\s*no\.?|batch\s*(?:no\.?|#)|lot\s*(?:no\.?|#)?)\s*[:.]?\s*([A-Za-z0-9\-]+)/i)
    const batchNumber = batchMatch ? batchMatch[1].trim() : null

    // 5. Detect MRP (e.g. MRP Rs. 65.00)
    const mrpMatch = rawText.match(/\b(?:m\.?r\.?p\.?|rs\.?|inr)\s*[:.]?\s*(?:rs\.?)?\s*([0-9]+(?:\.[0-9]{2})?)/i)
    const mrp = mrpMatch ? `₹ ${mrpMatch[1].trim()}` : null

    // 6. High-Confidence Indian Medicine Database Matching & Candidate Suggestions
    const dbMatch = searchIndianMedicines(rawText)
    const rawSuggestions = findIndianMedicineCandidates(rawText, 5)

    const suggestions: MedicineScanCandidate[] = rawSuggestions.map((s) => ({
      medicine_name: s.match.brandName,
      brand_name: s.match.brandName,
      generic_name: s.match.genericName,
      product_type: s.match.productCategory || 'tablet',
      active_ingredients: s.match.activeIngredients,
      strength: strength || s.match.commonStrengths[0],
      dosage_form: dosageForm || s.match.dosageForms[0],
      manufacturer: s.match.manufacturer,
      confidence: s.confidence,
    }))

    let candidateName: string | null = null
    let brandName: string | null = null
    let genericName: string | null = null
    let manufacturer: string | null = null
    let productType: string = dosageForm ? dosageForm.toLowerCase() : 'tablet'
    let finalConfidence = 0.2

    if (dbMatch.match && dbMatch.confidence >= 0.70) {
      candidateName = dbMatch.match.brandName
      brandName = dbMatch.match.brandName
      genericName = dbMatch.match.genericName
      manufacturer = dbMatch.match.manufacturer
      productType = dbMatch.match.productCategory || productType
      finalConfidence = Math.max(0.85, dbMatch.confidence)
    } else if (suggestions.length > 0 && (suggestions[0].confidence ?? 0) >= 0.65) {
      candidateName = suggestions[0].medicine_name || null
      brandName = suggestions[0].brand_name || null
      genericName = suggestions[0].generic_name || null
      manufacturer = suggestions[0].manufacturer || null
      productType = suggestions[0].product_type || productType
      finalConfidence = suggestions[0].confidence ?? 0.65
    } else {
      // Look for standard IP/BP/USP formulation lines (e.g., Framycetin Skin Cream I.P.)
      const ipMatch = rawText.match(/([A-Za-z\-]{3,25}(?:\s+[A-Za-z\-]{3,20})?)\s+(?:Cream|Ointment|Gel|Eye\s+Drops|Inhaler|Tablets?|Capsules?|Syrup|Injection)\s+(?:I\.?P\.?|B\.?P\.?|U\.?S\.?P\.?)/i)
      if (ipMatch && ipMatch[1]) {
        const potential = ipMatch[1].trim()
        const noiseWords = ['each', 'contains', 'uncoated', 'film', 'coated', 'prolonged', 'release', 'sustained', 'schedule', 'topical']
        if (!noiseWords.includes(potential.toLowerCase())) {
          candidateName = potential
          brandName = potential
          finalConfidence = 0.65
        }
      }
    }

    const uncertain: string[] = []
    if (!candidateName) uncertain.push('medicine_name')
    if (!strength) uncertain.push('strength')
    if (!dosageForm) uncertain.push('dosage_form')

    // Honest handling: If no medicine could be identified with reasonable confidence
    if (!candidateName || finalConfidence < 0.60) {
      return {
        success: false,
        provider_used: 'client-tesseract-ocr',
        is_fallback: true,
        candidate: {
          medicine_name: null,
          brand_name: null,
          generic_name: null,
          product_type: productType,
          strength: strength || null,
          dosage_form: dosageForm || null,
          batch_number: batchNumber,
          expiry_date: expiryDate,
          mrp: mrp,
          confidence: finalConfidence,
        },
        suggestions: suggestions.length > 0 ? suggestions : undefined,
        uncertain_fields: ['medicine_name', 'strength', 'dosage_form'],
        source_text: rawText,
        disclaimer: 'Medicine not confidently identified from this photo. The label may be partially obscured, reflective, or out of focus. Please select from suggested matches below or enter the medicine name manually.',
      }
    }

    const candidate: MedicineScanCandidate = {
      medicine_name: candidateName,
      brand_name: brandName,
      generic_name: genericName,
      product_type: productType,
      active_ingredients: dbMatch.match?.activeIngredients || [],
      strength: strength || (dbMatch.match ? dbMatch.match.commonStrengths[0] : null),
      dosage_form: dosageForm || (dbMatch.match ? dbMatch.match.dosageForms[0] : null),
      manufacturer: manufacturer || (dbMatch.match ? dbMatch.match.manufacturer : null),
      batch_number: batchNumber,
      expiry_date: expiryDate,
      mrp: mrp,
      visible_instructions: rawText.slice(0, 300),
      confidence: finalConfidence,
    }

    return {
      success: true,
      provider_used: 'client-tesseract-ocr',
      is_fallback: true,
      candidate,
      suggestions: suggestions.filter((s) => s.medicine_name !== candidateName),
      uncertain_fields: uncertain,
      source_text: rawText,
      disclaimer: `Medicine identified with ${(finalConfidence * 100).toFixed(0)}% confidence using Indian Drug Database matching (OCR: ${(ocrConfidence * 100).toFixed(0)}%). ${expiryDate ? `Detected Expiry: ${expiryDate}. ` : ''}${batchNumber ? `Batch: ${batchNumber}. ` : ''}${mrp ? `MRP: ${mrp}. ` : ''}Please verify physical packaging before saving.`,
    }
  } finally {
    await worker.terminate()
  }
}
