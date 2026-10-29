/**
 * Curated Indian Pharmaceutical Intelligence Database
 * Covers leading branded and generic medications across India (CDSCO / Jan Aushadhi / Jan Suraksha).
 * Supports plain-language explanations in 7 Indian locales: en, hi, gu, ta, te, ml, kn.
 */

export interface IndianMedicineEntry {
  id: string
  brandName: string
  genericName: string
  therapeuticClass: string
  dosageForms: string[]
  commonStrengths: string[]
  schedule: 'OTC' | 'Schedule H' | 'Schedule H1' | 'Schedule X'
  foodTiming: 'with_food' | 'before_food' | 'after_food' | 'empty_stomach' | 'any_time'
  indications: Record<string, string[]>
  commonSideEffects: Record<string, string[]>
  warningAlerts: Record<string, string>
  doctorQuestions: string[]
  keywords: string[]
}

export const INDIAN_MEDICINE_DATABASE: IndianMedicineEntry[] = [
  // 1. DOLO 650 / PARACETAMOL
  {
    id: 'dolo-650',
    brandName: 'Dolo 650',
    genericName: 'Paracetamol',
    therapeuticClass: 'Antipyretic & Analgesic (Fever & Pain Relief)',
    dosageForms: ['Tablet'],
    commonStrengths: ['650 mg', '500 mg'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Fever reduction', 'Mild to moderate body pain', 'Headache relief', 'Dental pain'],
      hi: ['बुखार कम करना', 'हल्का से मध्यम बदन दर्द', 'सिरदर्द में राहत', 'दांत का दर्द'],
      gu: ['તાવ નિયંત્રણ', 'સામાન્ય શરીરનો દુખાવો', 'માથાનો દુખાવો', 'દાંતનો દુખાવો'],
      ta: ['காய்ச்சல் குறைப்பு', 'உடல் வலி நிவாரணம்', 'தலைவலி', 'பல் வலி'],
      te: ['జ్వరం తగ్గించడం', 'శరీర నొప్పుల ఉపశమనం', 'తలనొప్పి', 'పంటి నొప్పి'],
      ml: ['പനി കുറയ്ക്കുക', 'ശരീരവേദന', 'തലവേദന', 'പല്ലുവേദന'],
      kn: ['ಜ್ವರ ಶಮನ', 'ಮೈಕೈ ನೋವು ನಿವಾರಣೆ', 'ತಲೆನೋವು', 'ಹಲ್ಲು ನೋವು'],
    },
    commonSideEffects: {
      en: ['Nausea (rare at standard dose)', 'Mild gastric discomfort'],
      hi: ['हल्की मिचली', 'पेट में हल्की परेशानी'],
      gu: ['હળવી ઉબકા', 'પેટમાં અસ્વસ્થતા'],
      ta: ['லேசான குமட்டல்'],
      te: ['తేలికపాటి వికారం'],
      ml: ['ചെറിയ ഓക്കാനം'],
      kn: ['ಸ್ವಲ್ಪ ವಾಕರಿಕೆ'],
    },
    warningAlerts: {
      en: 'Do not exceed 4 tablets (2600 mg) in 24 hours. Avoid combining with other paracetamol products to protect liver.',
      hi: '24 घंटे में 4 गोली से अधिक न लें। लिवर सुरक्षा हेतु अन्य पैरासिटामोल दवाओं के साथ न लें।',
      gu: '24 કલાકમાં 4 કરતાં વધુ ગોળી ન લો. લીવર સુરક્ષા માટે અન્ય પેરાસીટામોલ સાથે ન લો.',
      ta: '24 மணி நேரத்தில் 4 மாத்திரைகளுக்கு மேல் எடுக்க வேண்டாம்.',
      te: '24 గంటల్లో 4 కంటే ఎక్కువ మాత్రలు తీసుకోకండి.',
      ml: '24 മണിക്കൂറിൽ 4 ഗുളികകളിൽ കൂടുതൽ കഴിക്കരുത്.',
      kn: '24 ಗಂಟೆಗಳಲ್ಲಿ 4 ಕ್ಕಿಂತ ಹೆಚ್ಚು ಮಾತ್ರೆಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.',
    },
    doctorQuestions: [
      'What is the maximum daily dose for my weight and condition?',
      'How many hours should I wait between two doses?',
    ],
    keywords: ['dolo', 'dolo650', 'dolo-650', 'paracetamol', 'crocin', 'calpol', 'pyrigesic', 'pcm', '650mg'],
  },

  // 2. CALPOL / CROCIN
  {
    id: 'calpol-500',
    brandName: 'Calpol',
    genericName: 'Paracetamol',
    therapeuticClass: 'Antipyretic & Analgesic',
    dosageForms: ['Tablet', 'Syrup', 'Drops'],
    commonStrengths: ['500 mg', '650 mg', '120 mg/5ml', '250 mg/5ml'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Fever', 'Sore throat pain', 'Post-vaccination fever in children', 'Cold-related aches'],
      hi: ['बुखार', 'गले का दर्द', 'टीकाकरण के बाद का बुखार', 'सर्दी-जुकाम दर्द'],
      gu: ['તાવ', 'ગળાનો દુખાવો', 'રસીકરણ પછીનો તાવ'],
      ta: ['காய்ச்சல்', 'தொண்டை வலி', 'தடுப்பூசிக்கு பின் வரும் காய்ச்சல்'],
      te: ['జ్వరం', 'గొంతు నొప్పి', 'టీకా వేసిన తర్వాత జ్వరం'],
      ml: ['പനി', 'തൊണ്ടവേദന', 'വാക്സിനേഷന് ശേഷമുള്ള പനി'],
      kn: ['ಜ್ವರ', 'ಗಂಟಲು ನೋವು', 'ಲಸಿಕೆ ನಂತರದ ಜ್ವರ'],
    },
    commonSideEffects: {
      en: ['Generally well tolerated at recommended dosages'],
      hi: ['अनुशंसित खुराक पर आमतौर पर सुरक्षित'],
      gu: ['યોગ્ય માત્રામાં સામાન્ય રીતે સલામત'],
      ta: ['பொதுவாக பாதுகாப்பானது'],
      te: ['సాధారణంగా సురక్షితం'],
      ml: ['സാധാരണയായി സുരക്ഷിതം'],
      kn: ['ಸಾಮಾನ್ಯವಾಗಿ ಸುರಕ್ಷಿತ'],
    },
    warningAlerts: {
      en: 'Check syringe calibration when administering pediatric syrup. Never guess children doses.',
      hi: 'बच्चों को सीरप देते समय ड्रॉपर/सिरिंज का सही माप जांचें।',
      gu: 'બાળકોને સીરપ આપતી વખતે સાચું માપ લો.',
      ta: 'குழந்தைகளுக்கு கொடுக்கும் போது சரியான அளவை சரிபார்க்கவும்.',
      te: 'పిల్లలకు ఇచ్చేటప్పుడు సరైన కొలతను సరిచూడండి.',
      ml: 'കുട്ടികൾക്ക് കൊടുക്കുമ്പോൾ കൃത്യമായ അളവ് പരിശോധിക്കുക.',
      kn: 'ಮಕ್ಕಳಿಗೆ ನೀಡುವಾಗ ನಿಖರವಾದ ಅಳತೆಯನ್ನು ಪರೀಕ್ಷಿಸಿ.',
    },
    doctorQuestions: ['What is the exact milliliter dose based on my child weight?'],
    keywords: ['calpol', 'crocin', 'calpol500', 'calpol650', 'paracetamol syrup'],
  },

  // 3. AUGMENTIN / CLAVAM 625
  {
    id: 'augmentin-625',
    brandName: 'Augmentin 625 Duo',
    genericName: 'Amoxicillin + Clavulanic Acid',
    therapeuticClass: 'Broad-Spectrum Penicillin Antibiotic',
    dosageForms: ['Tablet', 'Dry Syrup', 'Injection'],
    commonStrengths: ['625 mg (500mg Amox + 125mg Clav)', '375 mg', '1000 mg'],
    schedule: 'Schedule H',
    foodTiming: 'with_food',
    indications: {
      en: ['Bacterial respiratory infections (bronchitis, pneumonia)', 'Sinusitis and ear infections', 'Urinary tract infections (UTI)', 'Skin and soft tissue infections'],
      hi: ['फेफड़ों एवं श्वास नली का संक्रमण', 'साइनस एवं कान का संक्रमण', 'मूत्र मार्ग संक्रमण (UTI)', 'त्वचा एवं घाव का संक्रमण'],
      gu: ['શ્વસનતંત્રનો ચેપ', 'સાઇનસ અને કાનનો ચેપ', 'પેશાબનો ચેપ (UTI)', 'ત્વચાનો ચેપ'],
      ta: ['நுரையீரல் மற்றும் சுவாச தொற்று', 'காது மற்றும் சைனஸ் தொற்று', 'சிறுநீரக பாதை தொற்று'],
      te: ['శ్వాసకోశ ఇన్ఫెక్షన్లు', 'చెవి మరియు సైనస్ ఇన్ఫెక్షన్లు', 'మూత్రనాళ ఇన్ఫెక్షన్'],
      ml: ['ശ്വാസകോശ അണുബാധ', 'ചെവിയിലെ അണുബാധ', 'മൂത്രനാളിയിലെ അണുബാധ'],
      kn: ['ಉಸಿರಾಟದ ಸೋಂಕುಗಳು', 'ಕಿವಿ ಮತ್ತು ಸೈನಸ್ ಸೋಂಕು', 'ಮೂತ್ರನಾಳದ ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Loose stools / diarrhea', 'Nausea and stomach ache', 'Mild skin rash'],
      hi: ['दस्त (पतले दस्त)', 'पेट में मरोड़ या मिचली', 'हल्के दाने'],
      gu: ['ઝાડા', 'પેટમાં દુખાવો અથવા ઉબકા'],
      ta: ['வயிற்றுப்போக்கு', 'குமட்டல்'],
      te: ['విరేచనాలు', 'కడుపు నొప్పి'],
      ml: ['വയറിളക്കം', 'ഓക്കാനം'],
      kn: ['ಭೇದಿ', 'ಹೊಟ್ಟೆ ನೋವು'],
    },
    warningAlerts: {
      en: 'Complete the full prescribed 5 to 7 day course even if symptoms resolve early. Do not take if allergic to penicillin.',
      hi: 'लक्षण ठीक होने पर भी डॉक्टर द्वारा निर्देशित पूरा 5-7 दिन का कोर्स पूरा करें। पेनिसिलिन एलर्जी होने पर न लें।',
      gu: 'ડૉક્ટરે આપેલ પૂરો કોર્સ પૂર્ણ કરો. પેનિસિલિન એલર્જી હોય તો ન લો.',
      ta: 'முழு கோர்ஸையும் முடிக்கவும். பென்சிலின் ஒவ்வாமை இருந்தால் எடுக்க வேண்டாம்.',
      te: 'డాక్టర్ సూచించిన పూర్తి కోర్సును పూర్తి చేయండి.',
      ml: 'ഡോക്ടർ നിർദ്ദേശിച്ച മുഴുവൻ കോഴ്സും പൂർത്തിയാക്കുക.',
      kn: 'ವೈದ್ಯರು ಸೂಚಿಸಿದ ಪೂರ್ಣ ಕೋರ್ಸ್ ಮುಗಿಸಿ.',
    },
    doctorQuestions: [
      'Should I take a probiotic alongside to prevent antibiotic-associated diarrhea?',
      'What should I do if I miss a scheduled dose?',
    ],
    keywords: ['augmentin', 'clavam', 'moxikind-cv', 'amoxicillin', 'clavulanic', '625 duo', '625mg', 'amox-clav'],
  },

  // 4. PAN 40 / PANTOCID
  {
    id: 'pan-40',
    brandName: 'Pan 40',
    genericName: 'Pantoprazole Sodium',
    therapeuticClass: 'Proton Pump Inhibitor (Acid Reducer)',
    dosageForms: ['Tablet', 'Injection'],
    commonStrengths: ['40 mg', '20 mg'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Gastroesophageal reflux disease (GERD / Acid reflux)', 'Stomach and duodenal ulcers', 'Prevention of acidity during antibiotic / painkiller intake', 'Heartburn and dyspepsia'],
      hi: ['एसिडिटी और सीने में जलन (GERD)', 'पेट के छाले (अल्सर)', 'एंटीबायोटिक या दर्दनिवारक के साथ पेट की सुरक्षा', 'खट्टी डकार और अपच'],
      gu: ['એસિડિટી અને છાતીમાં બળતરા', 'પેટમાં ચાંદા (અલ્સર)', 'અપચો'],
      ta: ['அமிலத்தன்மை மற்றும் நெஞ்செரிச்சல்', 'வயிற்றுப் புண்'],
      te: ['ఎసిడిటీ మరియు గుండెల్లో మంట', 'కడుపులో పుండ్లు'],
      ml: ['അസിഡിറ്റിയും നെഞ്ചെരിച്ചിലും', 'അൾസർ'],
      kn: ['ಆಮ್ಲೀಯತೆ ಮತ್ತು ಎದೆ ಉರಿ', 'ಹೊಟ್ಟೆಯ ಹುಣ್ಣು'],
    },
    commonSideEffects: {
      en: ['Headache', 'Mild diarrhea or constipation', 'Bloating'],
      hi: ['सिरदर्द', 'हल्का दस्त या कब्ज', 'पेट फूलना'],
      gu: ['માથાનો દુખાવો', 'ગેસ'],
      ta: ['தலைவலி', 'மலச்சிக்கல்'],
      te: ['తలనొప్పి', 'మలబద్ధకం'],
      ml: ['തലവേദന'],
      kn: ['ತಲೆನೋವು'],
    },
    warningAlerts: {
      en: 'Take whole 30 to 45 minutes BEFORE morning breakfast. Do not crush or chew the enteric-coated tablet.',
      hi: 'सुबह नाश्ते से 30-45 मिनट पहले खाली पेट पानी के साथ निगलें। गोली को चबाएं या तोड़ें नहीं।',
      gu: 'સવારે નાસ્તાના 30-45 મિનિટ પહેલાં ખાલી પેટે લો. ગોળી ચાવવી નહીં.',
      ta: 'காலை உணவுக்கு 30-45 நிமிடங்களுக்கு முன் வெறும் வயிற்றில் எடுக்கவும்.',
      te: 'ఉదయం అల్పాహారానికి 30-45 నిమిషాల ముందు ఖాళీ కడుపుతో తీసుకోండి.',
      ml: 'രാവിലെ ഭക്ഷണത്തിന് 30-45 മിനിറ്റ് മുമ്പ് വെറുംവയറ്റിൽ കഴിക്കുക.',
      kn: 'ಬೆಳಗಿನ ಉಪಾಹಾರಕ್ಕೆ 30-45 ನಿಮಿಷಗಳ ಮೊದಲು ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: [
      'How many weeks should I continue this therapy?',
      'Can long-term use affect my Vitamin B12 or calcium levels?',
    ],
    keywords: ['pan 40', 'pan40', 'pantocid', 'pantodac', 'pantoprazole', 'pan-d', 'pantop', '40mg'],
  },

  // 5. GLYCOMET / METFORMIN
  {
    id: 'glycomet-500',
    brandName: 'Glycomet 500 SR',
    genericName: 'Metformin Hydrochloride (Sustained Release)',
    therapeuticClass: 'Biguanide Antidiabetic Agent',
    dosageForms: ['Tablet', 'SR Tablet'],
    commonStrengths: ['500 mg', '850 mg', '1000 mg'],
    schedule: 'Schedule H',
    foodTiming: 'with_food',
    indications: {
      en: ['Type 2 Diabetes Mellitus glycemic control', 'Improves insulin sensitivity', 'Weight management in insulin resistance / PCOS'],
      hi: ['टाइप 2 मधुमेह (डायबिटीज) में शुगर नियंत्रण', 'इंसुलिन संवेदनशीलता सुधार', 'पीसीओएस (PCOS) में प्रबंधन'],
      gu: ['ટાઇપ 2 ડાયાબિટીસ નિયંત્રણ', 'ઇન્સ્યુલિન સંવેદનશીલતા સુધારો'],
      ta: ['வகை 2 நீரிழிவு நோய் சர்க்கரை கட்டுப்பாடு', 'இன்சுலின் செயல்பாடு மேம்பாடு'],
      te: ['టైప్ 2 మధుమేహం నియంత్రణ', 'ఇన్సులిన్ సున్నితత్వం మెరుగుపరచడం'],
      ml: ['ടൈപ്പ് 2 പ്രമേഹ നിയന്ത്രണം'],
      kn: ['ಟೈಪ್ 2 ಮಧುಮೇಹ ನಿಯಂತ್ರಣ'],
    },
    commonSideEffects: {
      en: ['Nausea or loose stools (usually subsides after 1-2 weeks)', 'Metallic taste in mouth', 'Stomach bloating'],
      hi: ['शुरुआत में दस्त या पेट में गड़बड़ी', 'मुंह में कड़वा/धातु जैसा स्वाद'],
      gu: ['શરૂઆતમાં પેટમાં ગરબડ કે ઝાડા'],
      ta: ['ஆரம்பத்தில் வயிற்றுப்போக்கு', 'உலோக சுவை'],
      te: ['ప్రారంభంలో విరేచనాలు'],
      ml: ['തുടക്കത്തിൽ വയറിളക്കം'],
      kn: ['ಆರಂಭದಲ್ಲಿ ಭೇದಿ'],
    },
    warningAlerts: {
      en: 'Take with or immediately after the main meal to avoid stomach upset. Monitor kidney function (Creatinine) yearly.',
      hi: 'पेट की परेशानी से बचने के लिए भोजन के तुरंत बाद लें। वर्ष में कम से कम एक बार किडनी टेस्ट (क्रिएटिनिन) करवाएं।',
      gu: 'જમ્યા પછી તરત જ લો. વર્ષમાં એક વાર કિડની ટેસ્ટ કરાવો.',
      ta: 'வயிற்றுப் பிரச்சனையைத் தவிர்க்க உணவுக்குப் பின் உடனடியாக எடுத்துக் கொள்ளவும்.',
      te: 'కడుపు సమస్యలను నివారించడానికి భోజనం తర్వాత వెంటనే తీసుకోండి.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം ഉടൻ കഴിക്കുക.',
      kn: 'ಹೊಟ್ಟೆಯ ಸಮಸ್ಯೆಯನ್ನು ತಪ್ಪಿಸಲು ಊಟದ ನಂತರ ತಕ್ಷಣವೇ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: [
      'What target fasting and post-meal blood sugar levels should I aim for?',
      'Should this be withheld prior to CT scans involving contrast dye?',
    ],
    keywords: ['glycomet', 'metformin', 'glycomet-sr', 'glyciphage', 'cetapin', '500 sr', '1000 sr'],
  },

  // 6. TELMA 40 / TELMISARTAN
  {
    id: 'telma-40',
    brandName: 'Telma 40',
    genericName: 'Telmisartan',
    therapeuticClass: 'Angiotensin Receptor Blocker (Blood Pressure / Cardio Protection)',
    dosageForms: ['Tablet'],
    commonStrengths: ['40 mg', '20 mg', '80 mg'],
    schedule: 'Schedule H',
    foodTiming: 'any_time',
    indications: {
      en: ['Essential Hypertension (High Blood Pressure)', 'Reduction of cardiovascular risk in adults', 'Kidney protection in diabetic hypertension'],
      hi: ['उच्च रक्तचाप (हाई ब्लड प्रेशर)', 'हृदय रोगों एवं स्ट्रोक के जोखिम में कमी', 'मधुमेह में किडनी सुरक्षा'],
      gu: ['હાઈ બ્લડ પ્રેશર નિયંત્રણ', 'હૃદય સુરક્ષા'],
      ta: ['உயர் இரத்த அழுத்தம் கட்டுப்பாடு', 'இதய பாதுகாப்பு'],
      te: ['అధిక రక్తపోటు నియంత్రణ', 'గుండె రక్షణ'],
      ml: ['ഉയർന്ന രക്തസമ്മർദ്ദം നിയന്ത്രിക്കൽ'],
      kn: ['ಅಧಿಕ ರಕ್ತದೊತ್ತಡ ನಿಯಂತ್ರಣ'],
    },
    commonSideEffects: {
      en: ['Dizziness when standing up rapidly', 'Mild fatigue', 'Sinus congestion'],
      hi: ['अचानक खड़े होने पर हल्का चक्कर', 'थकान महसूस होना'],
      gu: ['ચક્કર આવવા', 'થાક'],
      ta: ['மயக்கம்', 'சோர்வு'],
      te: ['తలతిరగడం', 'అలసట'],
      ml: ['തലകറക്കം'],
      kn: ['ತಲೆತಿರುಗುವಿಕೆ'],
    },
    warningAlerts: {
      en: 'Take consistently at the same time every day. Never stop abruptly without consulting doctor. Strictly avoid in pregnancy.',
      hi: 'प्रतिदिन एक निश्चित समय पर लें। डॉक्टर की सलाह के बिना अचानक बंद न करें। गर्भावस्था में पूर्णतया वर्जित।',
      gu: 'રોજ એક જ સમયે લો. ગર્ભાવસ્થામાં બિલકુલ ન લેવી.',
      ta: 'தினமும் ஒரே நேரத்தில் எடுக்கவும். கர்ப்ப காலத்தில் தவிர்க்கவும்.',
      te: 'ప్రతిరోజూ ఒకే సమయానికి తీసుకోండి. గర్భధారణ సమయంలో వాడకూడదు.',
      ml: 'ദിവസവും ഒരേ സമയത്ത് കഴിക്കുക.',
      kn: 'ಪ್ರತಿದಿನ ಒಂದೇ ಸಮಯಕ್ಕೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: [
      'What is my blood pressure target reading?',
      'How often should I monitor my serum potassium levels?',
    ],
    keywords: ['telma', 'telmisartan', 'telmikind', 'telsartan', 'telma-am', 'telma-h', '40mg'],
  },

  // 7. MONTAIR-LC / MONTELUKAST + LEVOCETIRIZINE
  {
    id: 'montair-lc',
    brandName: 'Montair-LC',
    genericName: 'Montelukast Sodium + Levocetirizine',
    therapeuticClass: 'Antiallergic & Leukotriene Receptor Antagonist',
    dosageForms: ['Tablet', 'Kid Tablet', 'Syrup'],
    commonStrengths: ['Montelukast 10mg + Levocetirizine 5mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Allergic rhinitis (sneezing, runny nose, watery eyes)', 'Asthma flare prevention with allergic trigger', 'Chronic seasonal allergies'],
      hi: ['एलर्जिक राइनाइटिस (छींकें, बहती नाक, आंखों से पानी)', 'एलर्जी जनित सांस फूलने से बचाव', 'मौसमी एलर्जी एवं खुजली'],
      gu: ['એલર્જી (છીંક, વહેતું નાક)', 'શ્વાસની તકલીફમાં એલર્જી નિયંત્રણ'],
      ta: ['ஒவ்வாமை மூக்கு ஒழுகுதல்', 'தும்பல்', 'சுவாச ஒவ்வாமை'],
      te: ['అలెర్జీ రినైటిస్', 'తుమ్ములు', 'కారుతున్న ముక్కు'],
      ml: ['അലർജി തുമ്മലും മൂക്കൊഴുക്കും'],
      kn: ['ಅಲರ್ಜಿ ನೆಗಡಿ ಮತ್ತು ಸೀನು'],
    },
    commonSideEffects: {
      en: ['Drowsiness / sleepiness', 'Dry mouth', 'Headache'],
      hi: ['हल्की नींद / सुस्ती आना', 'मुंह सूखना'],
      gu: ['ઊંઘ આવવી', 'મોં સુકાવું'],
      ta: ['தூக்கக் கலக்கம்', 'வாய் வறட்சி'],
      te: ['మత్తు లేదా నిద్రమత్తు', 'నోరు ఎండిపోవడం'],
      ml: ['ഉറക്കം തൂങ്ങൽ'],
      kn: ['ಮಂಪರು'],
    },
    warningAlerts: {
      en: 'Prefer taking at bedtime due to mild sedative effect. Avoid driving or operating heavy machinery after taking.',
      hi: 'सुस्ती के प्रभाव के कारण रात को सोने से पहले लेना बेहतर है। लेने के बाद वाहन न चलाएं।',
      gu: 'રાત્રે સૂતા પહેલાં લેવું હિતાવહ છે. લીધા પછી ડ્રાઇવિંગ ટાળો.',
      ta: 'இரவு தூங்கும் முன் எடுக்கவும்.',
      te: 'రాత్రి పడుకునే ముందు తీసుకోవడం మంచిది.',
      ml: 'രാത്രി ഉറങ്ങാൻ പോകുന്നതിനു മുൻപ് കഴിക്കുക.',
      kn: 'ರಾತ್ರಿ ಮಲಗುವ ಮುನ್ನ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['How long should I continue taking this during seasonal allergy spikes?'],
    keywords: ['montair-lc', 'montair lc', 'monticope', 'levocet-m', 'montelukast', 'levocetirizine', 'telekast-l'],
  },

  // 8. AZITHRAL 500 / AZITHROMYCIN
  {
    id: 'azithral-500',
    brandName: 'Azithral 500',
    genericName: 'Azithromycin',
    therapeuticClass: 'Macrolide Antibiotic',
    dosageForms: ['Tablet', 'Suspension'],
    commonStrengths: ['500 mg', '250 mg'],
    schedule: 'Schedule H',
    foodTiming: 'before_food',
    indications: {
      en: ['Throat infections (tonsillitis, pharyngitis)', 'Bacterial chest and lung infections', 'Typhoid fever (as alternative)', 'Skin and genital bacterial infections'],
      hi: ['गले का गंभीर संक्रमण (टॉन्सिलाइटिस)', 'फेफड़ों का बैक्टीरियल संक्रमण', 'टाइफाइड बुखार', 'त्वचा संक्रमण'],
      gu: ['ગળાનો ચેપ (ટોન્સિલ)', 'છાતીનો ચેપ'],
      ta: ['தொண்டை தொற்று', 'நுரையீரல் தொற்று'],
      te: ['గొంతు ఇన్ఫెక్షన్', 'ఛాతీ ఇన్ఫెక్షన్'],
      ml: ['തൊണ്ടയിലെ അണുബാധ'],
      kn: ['ಗಂಟಲು ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Mild nausea or stomach cramping', 'Diarrhea'],
      hi: ['हल्की मिचली या पेट मरोड़', 'दस्त'],
      gu: ['ઉબકા', 'ઝાડા'],
      ta: ['குமட்டல்', 'வயிற்றுப்போக்கு'],
      te: ['వికారం', 'విరేచనాలు'],
      ml: ['ഓക്കാനം'],
      kn: ['ವಾಕರಿಕೆ'],
    },
    warningAlerts: {
      en: 'Typically taken as a short 3-day or 5-day once-daily course. Take at least 1 hour before or 2 hours after meals.',
      hi: 'आमतौर पर 3 या 5 दिन का एक बार दैनिक कोर्स होता है। भोजन से 1 घंटा पहले या 2 घंटे बाद लें।',
      gu: 'ભોજનના 1 કલાક પહેલાં અથવા 2 કલાક પછી લેવી.',
      ta: 'உணவுக்கு 1 மணி நேரத்திற்கு முன் அல்லது 2 மணி நேரத்திற்குப் பின் எடுக்கவும்.',
      te: 'భోజనానికి 1 గంట ముందు లేదా 2 గంటల తర్వాత తీసుకోండి.',
      ml: 'ഭക്ഷണത്തിന് 1 മണിക്കൂർ മുമ്പ് കഴിക്കുക.',
      kn: 'ಊಟಕ್ಕೆ 1 ಗಂಟೆ ಮೊದಲು ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Should I take this medicine with water on an empty stomach?'],
    keywords: ['azithral', 'azithromycin', 'azee', 'zady', 'azithro', '500mg'],
  },

  // 9. SHELCAL 500 / CALCIUM + VITAMIN D3
  {
    id: 'shelcal-500',
    brandName: 'Shelcal 500',
    genericName: 'Calcium (500mg) + Vitamin D3 (250 IU)',
    therapeuticClass: 'Nutritional Bone Mineral Supplement',
    dosageForms: ['Tablet'],
    commonStrengths: ['Calcium 500 mg + Vit D3 250 IU'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Prevention and treatment of calcium deficiency', 'Osteoporosis and osteopenia management', 'Pregnancy & lactation calcium support', 'Post-fracture healing support'],
      hi: ['कैल्शियम की कमी की रोकथाम एवं उपचार', 'हड्डियों की कमजोरी (ऑस्टियोपोरोसिस)', 'गर्भावस्था एवं स्तनपान में पोषण', 'हड्डी फ्रैक्चर के बाद सुधार'],
      gu: ['કેલ્શિયમની ખામી', 'હાડકાંની મજબૂતી'],
      ta: ['கால்சியம் குறைபாடு', 'எலும்பு பலவீனம்'],
      te: ['కాల్షియం లోపం నివారణ', 'ఎముకల బలం'],
      ml: ['കാൽസ്യത്തിന്റെ കുറവ്'],
      kn: ['ಕ್ಯಾಲ್ಸಿಯಂ ಕೊರತೆ ನಿವಾರಣೆ'],
    },
    commonSideEffects: {
      en: ['Mild constipation', 'Abdominal gas or bloating'],
      hi: ['हल्की कब्ज', 'पेट में गैस'],
      gu: ['કબજિયાત', 'ગેસ'],
      ta: ['மலச்சிக்கல்'],
      te: ['మలబద్ధకం'],
      ml: ['മലബന്ധം'],
      kn: ['ಮಲಬದ್ಧತೆ'],
    },
    warningAlerts: {
      en: 'Take with lunch or dinner with plenty of water. If you take thyroid medicine (Thyronorm), separate by at least 4 hours.',
      hi: 'दोपहर या रात के भोजन के बाद खूब पानी के साथ लें। यदि थायराइड की दवा लेते हैं, तो कम से कम 4 घंटे का अंतर रखें।',
      gu: 'જમ્યા પછી પુષ્કળ પાણી સાથે લો. થાયરોઇડની દવા સાથે 4 કલાકનું અંતર રાખો.',
      ta: 'தண்ணீருடன் உணவுக்குப் பின் எடுக்கவும்.',
      te: 'భోజనం తర్వాత పుష్కలంగా నీటితో తీసుకోండి.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം വെള്ളത്തോടൊപ്പം കഴിക്കുക.',
      kn: 'ಊಟದ ನಂತರ ಸಾಕಷ್ಟು ನೀರಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['How many months should I continue calcium supplementation?'],
    keywords: ['shelcal', 'shelcal-500', 'calcium', 'vitamin d3', 'cipcal', 'gemcal'],
  },

  // 10. THYRONORM / LEVOTHYROXINE
  {
    id: 'thyronorm-50',
    brandName: 'Thyronorm',
    genericName: 'Levothyroxine Sodium',
    therapeuticClass: 'Thyroid Hormone Replacement',
    dosageForms: ['Tablet'],
    commonStrengths: ['25 mcg', '50 mcg', '75 mcg', '88 mcg', '100 mcg', '125 mcg'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Hypothyroidism (Underactive thyroid gland)', 'Goiter management', 'Thyroid hormone replacement'],
      hi: ['हाइपोथायरायडिज्म (कम सक्रिय थायराइड)', 'घेंघा (गॉइटर) प्रबंधन', 'थायराइड हार्मोन प्रतिस्थापन'],
      gu: ['હાઇપોથાઇરોઇડિઝમ', 'થાઇરોઇડ હોર્મોન સંતુલન'],
      ta: ['ஹைப்போ தைராய்டிசம்', 'தைராய்டு ஹார்மோன் குறைபாடு'],
      te: ['హైపోథైరాయిడిజం', 'థైరాయిడ్ హార్మోన్ లోపం'],
      ml: ['ഹൈപ്പോതൈറോയിഡിസം'],
      kn: ['ಹೈಪೋಥೈರಾಯ್ಡಿಸಮ್'],
    },
    commonSideEffects: {
      en: ['Usually none when dosage is correctly titrated (overdose signs: palpitations, tremors, insomnia)'],
      hi: ['सही खुराक पर कोई दुष्प्रभाव नहीं (अधिक खुराक से घबराहट या कंपन हो सकता है)'],
      gu: ['યોગ્ય માત્રામાં કોઈ આડઅસર નથી'],
      ta: ['சரியான அளவில் பக்கவிளைவுகள் இல்லை'],
      te: ['సరైన మోతాదులో ఎటువంటి దుష్ప్రభావాలు లేవు'],
      ml: ['ശരിയായ അളവിൽ പാർശ്വഫലങ്ങളില്ല'],
      kn: ['ಸರಿಯಾದ ಪ್ರಮಾಣದಲ್ಲಿ ಯಾವುದೇ ಅಡ್ಡಪರಿಣಾಮಗಳಿಲ್ಲ'],
    },
    warningAlerts: {
      en: 'Take FIRST THING IN THE MORNING on empty stomach with plain water. Wait at least 30-45 minutes before tea, coffee, or breakfast.',
      hi: 'सुबह उठते ही खाली पेट केवल सादे पानी के साथ लें। चाय, कॉफी या नाश्ते से कम से कम 30-45 मिनट पहले लें।',
      gu: 'સવારે ઉઠીને ખાલી પેટે પાણી સાથે લો. ચા કે નાસ્તા પહેલાં 30-45 મિનિટનું અંતર રાખો.',
      ta: 'காலை எழுந்தவுடன் வெறும் வயிற்றில் தண்ணீருடன் எடுக்கவும். டீ அல்லது காபிக்கு முன் 45 நிமிடங்கள் இடைவெளி விடவும்.',
      te: 'ఉదయం లేవగానే ఖాళీ కడుపుతో నీటితో తీసుకోండి. టీ లేదా కాఫీకి 45 నిమిషాల ముందు తీసుకోండి.',
      ml: 'രാവിലെ വെറുംവയറ്റിൽ വെള്ളത്തോടൊപ്പം കഴിക്കുക.',
      kn: 'ಬೆಳಿಗ್ಗೆ ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ನೀರಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: [
      'When should I do my next TSH blood test checkup?',
      'Should I adjust dose during seasonal changes or pregnancy?',
    ],
    keywords: ['thyronorm', 'eltroxin', 'thyrox', 'levothyroxine', 'tsh', '50mcg', '100mcg', '75mcg'],
  },

  // 11. COMBIFLAM / IBUPROFEN + PARACETAMOL
  {
    id: 'combiflam',
    brandName: 'Combiflam',
    genericName: 'Ibuprofen (400mg) + Paracetamol (325mg)',
    therapeuticClass: 'NSAID + Analgesic Combination',
    dosageForms: ['Tablet'],
    commonStrengths: ['Ibuprofen 400 mg + Paracetamol 325 mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Dental pain and toothache', 'Musculoskeletal pain and sprains', 'Joint pain and swelling', 'Dysmenorrhea (period pain)'],
      hi: ['दांत का तेज दर्द', 'मांसपेशियों का खिंचाव एवं मोच', 'जोड़ों में सूजन एवं दर्द', 'पीरियड्स का दर्द'],
      gu: ['દાંતનો દુખાવો', 'સાંધા અને સ્નાયુનો દુખાવો'],
      ta: ['பல் வலி', 'மூட்டு வலி', 'தசைப்பிடிப்பு'],
      te: ['పంటి నొప్పి', 'కీళ్ల నొప్పులు', 'కండరాల నొప్పులు'],
      ml: ['പല്ലുവേദന', 'പേശിവേദന'],
      kn: ['ಹಲ್ಲು ನೋವು', 'ಸ್ನಾಯು ನೋವು'],
    },
    commonSideEffects: {
      en: ['Stomach burning or acidity', 'Nausea', 'Gastric irritation'],
      hi: ['पेट में जलन या एसिडिटी', 'मिचली'],
      gu: ['પેટમાં બળતરા', 'ઉબકા'],
      ta: ['வயிற்றில் எரிச்சல்'],
      te: ['కడుపులో మంట'],
      ml: ['വയറെരിച്ചിൽ'],
      kn: ['ಹೊಟ್ಟೆ ಉರಿ'],
    },
    warningAlerts: {
      en: 'Always take after food. Do not take on an empty stomach. Caution in patients with stomach ulcers, asthma, or kidney conditions.',
      hi: 'हमेशा भोजन के बाद लें। कभी भी खाली पेट न लें। पेट में अल्सर या अस्थमा के मरीज सावधानी बरतें।',
      gu: 'હંમેશા જમ્યા પછી લો. ક્યારેય ખાલી પેટે ન લો.',
      ta: 'எப்போதும் உணவுக்குப் பின் எடுத்துக் கொள்ளவும்.',
      te: 'ఎల్లప్పుడూ భోజనం తర్వాతే తీసుకోండి.',
      ml: 'എപ്പോഴും ഭക്ഷണത്തിന് ശേഷം മാത്രം കഴിക്കുക.',
      kn: 'ಯಾವಾಗಲೂ ಊಟದ ನಂತರವೇ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Can I take an antacid with this to prevent acidity?'],
    keywords: ['combiflam', 'ibuprofen', 'flexon', 'brufen', 'painkiller'],
  },

  // 12. ZERODOL-P / ACECLOFENAC + PARACETAMOL
  {
    id: 'zerodol-p',
    brandName: 'Zerodol-P',
    genericName: 'Aceclofenac (100mg) + Paracetamol (325mg)',
    therapeuticClass: 'Anti-inflammatory & Pain Reliever',
    dosageForms: ['Tablet'],
    commonStrengths: ['Aceclofenac 100 mg + Paracetamol 325 mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Osteoarthritis and Rheumatoid Arthritis pain', 'Ankylosing spondylitis', 'Post-operative orthopedic pain', 'Backache and cervical spondylitis'],
      hi: ['गठिया एवं जोड़ों का पुराना दर्द', 'पीठ एवं कमर दर्द', 'गर्दन का दर्द (सर्वाइकल)', 'सर्जरी या चोट के बाद दर्द'],
      gu: ['સાંધાનો દુખાવો (સંધિવા)', 'કમરનો દુખાવો'],
      ta: ['கீல்வாதம்', 'முதுகு வலி'],
      te: ['కీళ్లవాతం', 'నడుము నొప్పి'],
      ml: ['സന്ധിവാതം', 'നടുവേദന'],
      kn: ['ಸಂಧಿವಾತ', 'ಬೆನ್ನು ನೋವು'],
    },
    commonSideEffects: {
      en: ['Heartburn', 'Stomach ache', 'Dizziness'],
      hi: ['सीने में जलन', 'पेट दर्द', 'हल्का चक्कर'],
      gu: ['છાતીમાં બળતરા', 'પેટનો દુખાવો'],
      ta: ['நெஞ்செரிச்சல்'],
      te: ['గుండెల్లో మంట'],
      ml: ['നെഞ്ചെരിച്ചിൽ'],
      kn: ['ಎದೆ ಉರಿ'],
    },
    warningAlerts: {
      en: 'Take strictly after meals with water. Avoid alcohol. Not recommended during active stomach ulcer or bleeding.',
      hi: 'भोजन के बाद पानी से लें। शराब से बचें। पेट में छाले होने पर प्रयोग न करें।',
      gu: 'જમ્યા પછી જ લો. દારૂ સાથે ન લેવી.',
      ta: 'உணவுக்குப் பின் தண்ணீருடன் எடுக்கவும்.',
      te: 'భోజనం తర్వాత నీటితో తీసుకోండి.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം കഴിക്കുക.',
      kn: 'ಊಟದ ನಂತರ ನೀರಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['What is the safest duration for this course?'],
    keywords: ['zerodol', 'zerodol-p', 'zerodol-sp', 'aceclofenac', 'hifenac-p', 'dolokind'],
  },

  // 13. ALLEGRA / FEXOFENADINE
  {
    id: 'allegra-120',
    brandName: 'Allegra 120',
    genericName: 'Fexofenadine Hydrochloride',
    therapeuticClass: 'Non-sedating Second Generation Antihistamine',
    dosageForms: ['Tablet', 'Suspension'],
    commonStrengths: ['120 mg', '180 mg'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Non-drowsy allergy relief', 'Seasonal hay fever (sneezing, watery eyes)', 'Chronic hives and itchy skin rashes'],
      hi: ['बिना सुस्ती वाली एलर्जी राहत', 'मौसमी सर्दी एवं छींकें', 'त्वचा पर पित्ती (Urticaria) एवं खुजली'],
      gu: ['એલર્જીમાં રાહત (સુસ્તી વગર)', 'ખંજવાળ અને છીંક'],
      ta: ['தூக்கமின்மை இல்லாத ஒவ்வாமை நிவாரணம்', 'அரிப்பு மற்றும் தும்பல்'],
      te: ['మత్తులేని అలెర్జీ ఉపశమనం', 'దురద మరియు తుమ్ములు'],
      ml: ['ഉറക്കം വരാത്ത അലർജി മരുന്ന്'],
      kn: ['ಮಂಪರು ಬಾರದ ಅಲರ್ಜಿ ಶಮನ'],
    },
    commonSideEffects: {
      en: ['Headache', 'Drowsiness (very rare compared to older antihistamines)'],
      hi: ['हल्का सिरदर्द'],
      gu: ['હળવો માથાનો દુખાવો'],
      ta: ['லேசான தலைவலி'],
      te: ['తేలికపాటి తలనొప్పి'],
      ml: ['ചെറിയ തലവേദന'],
      kn: ['ಸ್ವಲ್ಪ ತಲೆನೋವು'],
    },
    warningAlerts: {
      en: 'Take with plain water. Avoid taking with fruit juices (apple, orange, grapefruit) as they decrease drug absorption.',
      hi: 'केवल सादे पानी के साथ लें। सेब, संतरे या मौसमी के जूस के साथ न लें क्योंकि यह दवा का असर घटाता है।',
      gu: 'સાદા પાણી સાથે લો. ફળોના રસ સાથે ન લેવી.',
      ta: 'பழச்சாறுகளுடன் எடுக்க வேண்டாம், தண்ணீருடன் மட்டுமே எடுக்கவும்.',
      te: 'పండ్ల రసాలతో తీసుకోకండి, నీటితో మాత్రమే తీసుకోండి.',
      ml: 'ജ്യൂസുകളോടൊപ്പം കഴിക്കരുത്, വെള്ളത്തോടൊപ്പം കഴിക്കുക.',
      kn: 'ಹಣ್ಣಿನ ರಸದೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ, ನೀರಿನೊಂದಿಗೆ ಮಾತ್ರ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Is this safe to take in the daytime before work?'],
    keywords: ['allegra', 'fexofenadine', 'allegra 120', 'allegra 180', 'fexo'],
  },

  // 14. AMLONG / AMLODIPINE
  {
    id: 'amlong-5',
    brandName: 'Amlong 5',
    genericName: 'Amlodipine Besylate',
    therapeuticClass: 'Calcium Channel Blocker (Antihypertensive)',
    dosageForms: ['Tablet'],
    commonStrengths: ['5 mg', '2.5 mg', '10 mg'],
    schedule: 'Schedule H',
    foodTiming: 'any_time',
    indications: {
      en: ['Hypertension (High Blood Pressure)', 'Chronic stable angina (chest pain relief)', 'Vasospastic angina'],
      hi: ['उच्च रक्तचाप (हाई बीपी)', 'एंजाइना (सीने का दर्द)', 'रक्त वाहिकाओं को शिथिल करना'],
      gu: ['હાઈ બીપી નિયંત્રણ', 'છાતીનો દુખાવો (એન્જાઇના)'],
      ta: ['உயர் இரத்த அழுத்தம்', 'நெஞ்சு வலி (ஆஞ்சைனா)'],
      te: ['అధిక రక్తపోటు', 'ఛాతీ నొప్పి (యాంజైనా)'],
      ml: ['രക്തസമ്മർദ്ദം നിയന്ത്രിക്കൽ', 'നെഞ്ചുവേദന'],
      kn: ['ಅಧಿಕ ರಕ್ತದೊತ್ತಡ', 'ಎದೆ ನೋವು'],
    },
    commonSideEffects: {
      en: ['Swelling of ankles or feet (peripheral edema)', 'Flushing or warmth', 'Dizziness'],
      hi: ['पैरों या टखनों में हल्की सूजन', 'चेहरे पर गर्माहट महसूस होना', 'चक्कर'],
      gu: ['પગમાં સોજો', 'ચક્કર'],
      ta: ['காலில் வீக்கம்', 'மயக்கம்'],
      te: ['కాళ్ళ వాపు', 'తలతిరగడం'],
      ml: ['കാലിൽ വീക്കം'],
      kn: ['ಪಾದಗಳಲ್ಲಿ ಊತ'],
    },
    warningAlerts: {
      en: 'Report ankle swelling to your doctor. Do not discontinue without medical advice even if your BP readings are normal.',
      hi: 'पैरों या टखनों में सूजन दिखने पर डॉक्टर को बताएं। बीपी सामान्य आने पर भी खुद से बंद न करें।',
      gu: 'પગમાં સોજો દેખાય તો ડૉક્ટરને જણાવો.',
      ta: 'கால் வீக்கம் இருந்தால் மருத்துவரிடம் தெரிவிக்கவும்.',
      te: 'కాళ్ల వాపు ఉంటే వైద్యుడికి తెలపండి.',
      ml: 'കാലിൽ വീക്കം കണ്ടാൽ ഡോക്ടറോട് പറയുക.',
      kn: 'ಪಾದಗಳಲ್ಲಿ ಊತ ಕಂಡುಬಂದರೆ ವೈದ್ಯರಿಗೆ ತಿಳಿಸಿ.',
    },
    doctorQuestions: ['What should I do if my ankles swell while on this medicine?'],
    keywords: ['amlong', 'amlodipine', 'stamlo', 'amlovas', 'amlong-5', 'amlong-10'],
  },

  // 15. ATORVA / ATORVASTATIN
  {
    id: 'atorva-10',
    brandName: 'Atorva 10',
    genericName: 'Atorvastatin Calcium',
    therapeuticClass: 'HMG-CoA Reductase Inhibitor (Cholesterol Lowering Statin)',
    dosageForms: ['Tablet'],
    commonStrengths: ['10 mg', '20 mg', '40 mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Hypercholesterolemia (lowers LDL bad cholesterol & triglycerides)', 'Cardiovascular risk reduction in heart patients', 'Stroke and heart attack prevention'],
      hi: ['हाई कोलेस्ट्रॉल (खराब LDL कोलेस्ट्रॉल और ट्राइग्लिसराइड कम करना)', 'हार्ट अटैक एवं स्ट्रोक के जोखिम में कमी', 'हृदय की धमनियों की सुरक्षा'],
      gu: ['ખરાબ કોલેસ્ટ્રોલ (LDL) ઘટાડવું', 'હાર્ટ એટેકથી બચાવ'],
      ta: ['கெட்ட கொழுப்பை குறைத்தல் (LDL)', 'மாரடைப்பு தடுப்பு'],
      te: ['చెడు కొలెస్ట్రాల్ (LDL) తగ్గించడం', 'గుండెపోటు నివారణ'],
      ml: ['കൊളസ്ട്രോൾ കുറയ്ക്കൽ', 'ഹൃദയാഘാത പ്രതിരോധം'],
      kn: ['ಕೆಟ್ಟ ಕೊಲೆಸ್ಟ್ರಾಲ್ ಕಡಿಮೆ ಮಾಡುವುದು', 'ಹೃದಯಾಘಾತ ತಡೆಗಟ್ಟುವಿಕೆ'],
    },
    commonSideEffects: {
      en: ['Muscle aches or mild weakness', 'Digestive discomfort'],
      hi: ['मांसपेशियों में हल्का दर्द या कमजोरी', 'पाचन में हल्की समस्या'],
      gu: ['સ્નાયુમાં દુખાવો', 'પાચન સમસ્યા'],
      ta: ['தசை வலி', 'செரிமான பிரச்சனை'],
      te: ['కండరాల నొప్పులు'],
      ml: ['പേശിവേദന'],
      kn: ['ಸ್ನಾಯು ನೋವು'],
    },
    warningAlerts: {
      en: 'Take once daily at bedtime. Notify doctor immediately if you experience unexplained severe muscle pain or dark-colored urine.',
      hi: 'रात को सोने से पहले लें। यदि मांसपेशियों में बहुत तेज दर्द या गहरे रंग का पेशाब हो, तो तुरंत डॉक्टर को सूचित करें।',
      gu: 'રાત્રે સૂતા પહેલાં લો. સ્નાયુઓમાં ગંભીર દુખાવો જણાય તો ડૉક્ટરને જણાવો.',
      ta: 'இரவு தூங்கும் முன் எடுக்கவும்.',
      te: 'రాత్రి పడుకునే ముందు తీసుకోండి.',
      ml: 'രാത്രി ഉറങ്ങാൻ പോകുമ്പോൾ കഴിക്കുക.',
      kn: 'ರಾತ್ರಿ ಮಲಗುವ ಮುನ್ನ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: [
      'How soon should we re-test my Lipid Profile?',
      'Should I also monitor my liver function enzymes (SGOT/SGPT)?',
    ],
    keywords: ['atorva', 'atorvastatin', 'storvas', 'lipitor', 'atocor', 'rosuvas', '10mg', '20mg'],
  },
]

/**
 * Normalizes input string for robust indexing and fuzzy matching
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * High-performance Indian Medicine Identification Engine.
 * Matches OCR or raw user query against brand names, generic names, and phonetic keywords.
 */
export function searchIndianMedicines(query: string): {
  match: IndianMedicineEntry | null
  confidence: number
  matchedTerm: string | null
} {
  const clean = normalizeText(query)
  if (!clean || clean.length < 2) {
    return { match: null, confidence: 0, matchedTerm: null }
  }

  const queryTokens = clean.split(' ').filter((t) => t.length >= 2)

  let bestMatch: IndianMedicineEntry | null = null
  let highestScore = 0
  let bestTerm: string | null = null

  for (const entry of INDIAN_MEDICINE_DATABASE) {
    // 1. Exact Brand Name match
    const brandClean = normalizeText(entry.brandName)
    if (clean === brandClean || clean.includes(brandClean)) {
      return { match: entry, confidence: 0.95, matchedTerm: entry.brandName }
    }

    // 2. Exact Generic Name match
    const genericClean = normalizeText(entry.genericName)
    if (clean.includes(genericClean)) {
      return { match: entry, confidence: 0.92, matchedTerm: entry.genericName }
    }

    // 3. Keyword token matching
    for (const kw of entry.keywords) {
      const kwClean = normalizeText(kw)
      if (clean.includes(kwClean)) {
        const score = kwClean.length >= 5 ? 0.88 : 0.75
        if (score > highestScore) {
          highestScore = score
          bestMatch = entry
          bestTerm = kw
        }
      } else {
        // Token-level check
        for (const token of queryTokens) {
          if (token === kwClean && token.length >= 4) {
            const score = 0.82
            if (score > highestScore) {
              highestScore = score
              bestMatch = entry
              bestTerm = token
            }
          }
        }
      }
    }
  }

  return {
    match: bestMatch,
    confidence: highestScore,
    matchedTerm: bestTerm,
  }
}
