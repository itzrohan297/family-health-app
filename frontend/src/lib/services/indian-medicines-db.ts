/**
 * Curated Indian Pharmaceutical Intelligence Database
 * Covers leading branded and generic medications across India (CDSCO / Jan Aushadhi / Indian Pharmacopoeia).
 * Supports plain-language explanations in 7 Indian locales: en, hi, gu, ta, te, ml, kn.
 */

export interface ActiveIngredientDetail {
  name: string
  concentration?: string
}

export interface IndianMedicineEntry {
  id: string
  brandName: string
  genericName: string
  therapeuticClass: string
  manufacturer: string
  commonBrands: string[]
  dosageForms: string[]
  commonStrengths: string[]
  productCategory?: 'tablet' | 'capsule' | 'cream' | 'ointment' | 'gel' | 'syrup' | 'drops' | 'inhaler' | 'lotion'
  activeIngredients?: ActiveIngredientDetail[]
  compositionText?: string
  schedule: 'OTC' | 'Schedule H' | 'Schedule H1' | 'Schedule X'
  foodTiming: 'with_food' | 'before_food' | 'after_food' | 'empty_stomach' | 'any_time' | 'external_use_only'
  indications: Record<string, string[]>
  commonSideEffects: Record<string, string[]>
  warningAlerts: Record<string, string>
  doctorQuestions: string[]
  keywords: string[]
}

export const INDIAN_MEDICINE_DATABASE: IndianMedicineEntry[] = [
  // 1. DOLO 650
  {
    id: 'dolo-650',
    brandName: 'Dolo 650',
    genericName: 'Paracetamol',
    therapeuticClass: 'Antipyretic & Analgesic (Fever & Pain Relief)',
    manufacturer: 'Micro Labs Ltd',
    commonBrands: ['Dolo', 'Calpol', 'Crocin', 'P-650', 'Pacimol'],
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
      ta: '24 மணி நேரத்தில் 4 மாத்திரைகளுக்கு மேல் எடுக்க வேண்டாம். கல்லீரலை பாதுகாக்க மற்ற பாராசிட்டமால் தயாரிப்புகளுடன் கலக்க வேண்டாம்.',
      te: '24 గంటల్లో 4 కంటే ఎక్కువ మాత్రలు తీసుకోకండి. కాలేయ రక్షణ కోసం ఇతర పారాసిటమాల్ ఉత్పత్తులతో కలపవద్దు.',
      ml: '24 മണിക്കൂറിൽ 4 ഗുളികകളിൽ കൂടുതൽ കഴിക്കരുത്. കരൾ സംരക്ഷണത്തിനായി മറ്റ് പാരസെറ്റാമോളുമായി ചേർക്കരുത്.',
      kn: '24 ಗಂಟೆಗಳಲ್ಲಿ 4 ಕ್ಕಿಂತ ಹೆಚ್ಚು ಮಾತ್ರೆಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ. ಯಕೃತ್ತಿನ ರಕ್ಷಣೆಗಾಗಿ ಇತರ ಪ್ಯಾರಸಿಟಮಾಲ್ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.',
    },
    doctorQuestions: [
      'Is 650 mg suitable for my body weight?',
      'How many hours should I wait between doses?',
    ],
    keywords: ['dolo', 'dolo650', 'paracetamol', 'crocin', 'calpol', 'p650', 'acetaminophen'],
  },

  // 2. CALPOL
  {
    id: 'calpol',
    brandName: 'Calpol',
    genericName: 'Paracetamol',
    therapeuticClass: 'Antipyretic & Analgesic',
    manufacturer: 'GlaxoSmithKline Pharmaceuticals (GSK)',
    commonBrands: ['Calpol 500', 'Calpol 650', 'Calpol T', 'Calpol Pead'],
    dosageForms: ['Tablet', 'Syrup', 'Suspension'],
    commonStrengths: ['500 mg', '650 mg', '120 mg/5ml', '250 mg/5ml'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Fever reduction in adults and pediatric care', 'Post-vaccination discomfort', 'Headache'],
      hi: ['बुखार कम करना', 'टीकाकरण के बाद का दर्द', 'सिरदर्द'],
      gu: ['તાવ નિયંત્રણ', 'રસીકરણ પછીનો દુખાવો', 'માથાનો દુખાવો'],
      ta: ['காய்ச்சல் குறைப்பு', 'தடுப்பூசிக்கு பின் ஏற்படும் வலி', 'தலைவலி'],
      te: ['జ్వరం తగ్గించడం', 'టీకా తర్వాత నొప్పి', 'తలనొప్పి'],
      ml: ['പനി കുറയ്ക്കൽ', 'വാക്സിനേഷൻ ശേഷമുള്ള വേദന'],
      kn: ['ಜ್ವರ ಶಮನ', 'ಲಸಿಕೆ ನಂತರದ ನೋವು'],
    },
    commonSideEffects: {
      en: ['Minimal side effects at prescribed dose', 'Rare skin hypersensitivity'],
      hi: ['निर्धारित खुराक में न्यूनतम दुष्प्रभाव', 'दुर्लभ त्वचा एलर्जी'],
      gu: ['નિયમિત માત્રામાં નહિવત આડઅસર'],
      ta: ['பரிந்துரைக்கப்பட்ட அளவில் குறைவான பக்க விளைவுகள்'],
      te: ['సూచించిన మోతాదులో స్వల్ప దుష్ప్రభావాలు'],
      ml: ['കുറഞ്ഞ പാർശ്വഫലങ്ങൾ'],
      kn: ['ಕಡಿಮೆ ಅಡ್ಡಪರಿಣಾಮಗಳು'],
    },
    warningAlerts: {
      en: 'Keep safe interval of at least 4 to 6 hours between doses. Measure pediatric suspension with calibrated syringe.',
      hi: 'दो खुराकों के बीच कम से कम 4 से 6 घंटे का अंतराल रखें। बच्चों के लिए सिरप सही माप से दें।',
      gu: 'બે ડોઝ વચ્ચે ઓછામાં ઓછો 4 થી 6 કલાકનો ગાળો રાખો.',
      ta: 'மருந்துகளுக்கு இடையில் குறைந்தது 4 முதல் 6 மணிநேரம் இடைவெளி விடவும்.',
      te: 'డోసుల మధ్య కనీసం 4 నుండి 6 గంటల సమయం పాటించండి.',
      ml: 'ഡോസുകൾക്കിടയിൽ 4 മുതൽ 6 മണിക്കൂർ വരെ ഇടവേള നൽകുക.',
      kn: 'ಡೋಸ್‌ಗಳ ನಡುವೆ ಕನಿಷ್ಠ 4 ರಿಂದ 6 ಗಂಟೆಗಳ ಅಂತರವಿರಲಿ.',
    },
    doctorQuestions: ['What is the correct suspension dosage by child weight?'],
    keywords: ['calpol', 'calpol500', 'calpol650', 'gsk', 'paracetamol syrup'],
  },

  // 3. AUGMENTIN 625 DUO
  {
    id: 'augmentin-625',
    brandName: 'Augmentin 625 Duo',
    genericName: 'Amoxicillin and Potassium Clavulanate',
    therapeuticClass: 'Broad Spectrum Antibiotic (Penicillin Class)',
    manufacturer: 'GlaxoSmithKline Pharmaceuticals (GSK)',
    commonBrands: ['Augmentin', 'Clavam 625', 'Moxikind-CV 625', 'Advent 625'],
    dosageForms: ['Tablet', 'Dry Syrup'],
    commonStrengths: ['625 mg (500mg Amoxicillin + 125mg Clavulanate)', '375 mg', '1 g'],
    schedule: 'Schedule H',
    foodTiming: 'with_food',
    indications: {
      en: ['Bacterial respiratory tract infections', 'Sinusitis & Otitis Media', 'Urinary tract infections', 'Skin & soft tissue infections'],
      hi: ['श्वसन तंत्र में जीवाणु संक्रमण', 'साइनस व कान का संक्रमण', 'मूत्र मार्ग संक्रमण', 'त्वचा संक्रमण'],
      gu: ['શ્વસનતંત્રના બેક્ટેરિયલ ચેપ', 'કાન અને સાઇનસ ચેપ', 'પેશાબનો ચેપ'],
      ta: ['சுவாசக்குழாய் பாக்டீரியா தொற்று', 'சைனஸ் மற்றும் காது தொற்று', 'சிறுநீர் பாதை தொற்று'],
      te: ['శ్వాసకోశ బాక్టీరియల్ ఇన్ఫెక్షన్', 'సైనస్ మరియు చెవి ఇన్ఫెక్షన్'],
      ml: ['ശ്വസനവ്യവസ്ഥയിലെ ബാക്ടീരിയൽ അണുബാധ', 'മൂത്രാശയ അണുബാധ'],
      kn: ['ಉಸಿರಾಟದ ಸೋಂಕುಗಳು', 'ಮೂತ್ರನಾಳದ ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Diarrhea / Loose stools', 'Mild nausea', 'Abdominal cramping', 'Vaginal thrush'],
      hi: ['दस्त / दस्त लगना', 'हल्की मिचली', 'पेट दर्द'],
      gu: ['ઝાડા', 'હળવી ઉબકા', 'પેટમાં દુખાવો'],
      ta: ['வயிற்றுப்போக்கு', 'லேசான குமட்டல்'],
      te: ['విరేచనాలు', 'తేలికపాటి వికారం'],
      ml: ['വയറിളക്കം', 'ഓക്കാനം'],
      kn: ['ಅತಿಸಾರ', 'ವಾಕರಿಕೆ'],
    },
    warningAlerts: {
      en: 'SCHEDULE H DRUG: Must be taken ONLY on prescription. Complete the entire prescribed antibiotic course even if symptoms resolve early.',
      hi: 'शेड्यूल एच औषधि: डॉक्टर के पर्चे पर ही लें। लक्षण ठीक होने पर भी पूरा कोर्स समाप्त करें।',
      gu: 'શેડ્યુલ H દવા: ડૉક્ટરની સલાહ મુજબ જ લો. કોર્સ અધવચ્ચે છોડશો નહીં.',
      ta: 'மருத்துவர் சீட்டு தேவை. அறிகுறிகள் குணமடைந்தாலும் முழு கோர்ஸையும் முடிக்கவும்.',
      te: 'షెడ్యూల్ H ఔషధం: వైద్యుల సలహా మేరకే వాడాలి. కోర్సు పూర్తిగా పూర్తి చేయండి.',
      ml: 'ഡോക്ടറുടെ കുറിപ്പടിയോടെ മാത്രം കഴിക്കുക. കോഴ്സ് പൂർത്തിയാക്കുക.',
      kn: 'ವೈದ್ಯರ ಚೀಟಿ ಅಗತ್ಯ. ರೋಗಲಕ್ಷಣ ಗುಣವಾದರೂ ಸಂಪೂರ್ಣ ಕೋರ್ಸ್ ಮುಗಿಸಿ.',
    },
    doctorQuestions: [
      'Should I take a probiotic alongside this antibiotic to prevent diarrhea?',
      'Do I have any penicillin allergy on record?',
    ],
    keywords: ['augmentin', 'augmentin625', 'amoxicillin', 'clavulanate', 'clavam', 'moxikind', 'antibiotic'],
  },

  // 4. PAN 40
  {
    id: 'pan-40',
    brandName: 'Pan 40',
    genericName: 'Pantoprazole Sodium',
    therapeuticClass: 'Proton Pump Inhibitor (Antacid & Anti-Ulcerant)',
    manufacturer: 'Alkem Laboratories Ltd',
    commonBrands: ['Pan', 'Pantocid', 'Pantodac', 'Pan-D'],
    dosageForms: ['Tablet', 'Injection'],
    commonStrengths: ['40 mg', '20 mg'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Gastroesophageal reflux disease (GERD)', 'Acid peptic disorder & heartburn', 'Gastric ulcer healing', 'Prevention of NSAID-induced gastritis'],
      hi: ['एसिड रिफ्लक्स व सीने में जलन', 'पेट का अल्सर', 'एसिडिटी व गैस', 'दर्द निवारक दवाओं से होने वाली पेट जलन से बचाव'],
      gu: ['એસિડિટી અને છાતીમાં બળતરા', 'પેટનું અલ્સર', 'ગેસ્ટ્રિક સમસ્યાઓ'],
      ta: ['நெஞ்செரிச்சல் மற்றும் அசிடிட்டி', 'வயிற்று புண்'],
      te: ['ఎసిడిటీ మరియు గుండెల్లో మంట', 'కడుపులో పుండ్లు'],
      ml: ['നെഞ്ചെരിച്ചിലും അസിഡിറ്റിയും', 'അൾസർ'],
      kn: ['ಎದೆಯುರಿ ಮತ್ತು ಆಮ್ಲೀಯತೆ', 'ಹೊಟ್ಟೆಯ ಹುಣ್ಣು'],
    },
    commonSideEffects: {
      en: ['Headache', 'Flatulence / Bloating', 'Constipation or diarrhea (mild)'],
      hi: ['सिरदर्द', 'पेट फूलना / गैस', 'कब्ज या हल्का दस्त'],
      gu: ['માથાનો દુખાવો', 'પેટમાં ગેસ'],
      ta: ['தலைவலி', 'வாயு தொல்லை'],
      te: ['తలనొప్పి', 'కడుపు ఉబ్బరం'],
      ml: ['തലവേദന', 'വാതകം'],
      kn: ['ತಲೆನೋವು', 'ಹೊಟ್ಟೆಯುಬ್ಬರ'],
    },
    warningAlerts: {
      en: 'Take at least 30-60 minutes before morning breakfast with water. Swallow tablet whole; do not chew or crush.',
      hi: 'सुबह के नाश्ते से 30-60 मिनट पहले खाली पेट पानी के साथ लें। गोली को साबुत निगलें, चबाएं नहीं।',
      gu: 'સવારના નાસ્તાના 30-60 મિનિટ પહેલાં ખાલી પેટે લો. ગોળી ચાવવી નહીં.',
      ta: 'காலை உணவுக்கு 30-60 நிமிடங்களுக்கு முன் வெறும் வயிற்றில் உட்கொள்ளவும்.',
      te: 'ఉదయం అల్పాహారానికి 30-60 నిమిషాల ముందు ఖాళీ కడుపుతో తీసుకోండి.',
      ml: 'രാവിലെ പ്രഭാതഭക്ഷണത്തിന് 30-60 മിനിറ്റ് മുമ്പ് വെറുംവയറ്റിൽ കഴിക്കുക.',
      kn: 'ಬೆಳಗಿನ ಉಪಾಹಾರಕ್ಕೆ 30-60 ನಿಮಿಷಗಳ ಮೊದಲು ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['How many weeks should I continue this PPI therapy?'],
    keywords: ['pan40', 'pan', 'pantoprazole', 'pantocid', 'pantodac', 'acidity', 'gerd'],
  },

  // 5. PAN-D (Pantoprazole + Domperidone)
  {
    id: 'pan-d',
    brandName: 'Pan-D',
    genericName: 'Pantoprazole (40mg) + Domperidone (30mg SR)',
    therapeuticClass: 'PPI with Prokinetic (Acidity with Nausea & Reflux)',
    manufacturer: 'Alkem Laboratories Ltd',
    commonBrands: ['Pan-D', 'Pantocid DSR', 'Omez-D', 'Razo-D'],
    dosageForms: ['Capsule'],
    commonStrengths: ['40mg/30mg'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Severe acid reflux with nausea/vomiting', 'Dyspepsia and delayed gastric emptying', 'Heartburn with bloating'],
      hi: ['उल्टी व मिचली के साथ एसिडिटी', 'अपच व पेट का भारीपन', 'सीने में जलन'],
      gu: ['ઉબકા સાથે એસિડિટી', 'અપચો અને પેટનું ભારેપણું'],
      ta: ['குமட்டலுடன் கூடிய அசிடிட்டி', 'அஜீரணம்'],
      te: ['వికారంతో కూడిన ఎసిడిటీ', 'అజీర్ణం'],
      ml: ['ഓക്കാനത്തോടെയുള്ള അസിഡിറ്റി'],
      kn: ['ವಾಕರಿಕೆಯೊಂದಿಗೆ ಎದೆಯುರಿ'],
    },
    commonSideEffects: {
      en: ['Dry mouth', 'Headache', 'Drowsiness'],
      hi: ['मुंह सूखना', 'सिरदर्द', 'सुस्ती'],
      gu: ['મોં સુકાવું', 'માથાનો દુખાવો'],
      ta: ['வாய் வறட்சி', 'தலைவலி'],
      te: ['నోరు ఎండిపోవడం', 'తలనొప్పి'],
      ml: ['വായ വരൾച്ച', 'തലവേദന'],
      kn: ['ಬಾಯಿ ಒಣಗುವುದು', 'ತಲೆನೋವು'],
    },
    warningAlerts: {
      en: 'Take 30 to 45 minutes before morning breakfast. Domperidone is contraindicated in cardiac rhythm disorders (QT prolongation).',
      hi: 'सुबह नाश्ते से 30-45 मिनट पहले लें। हृदय ताल विकार वाले मरीज डॉक्टर की कड़ी निगरानी में लें।',
      gu: 'સવારના નાસ્તાના 30-45 મિનિટ પહેલાં લો. હૃદયના દર્દીઓએ વિશેષ કાળજી રાખવી.',
      ta: 'காலை உணவுக்கு முன் வெறும் வயிற்றில் எடுக்கவும். இதய நோயாளிகள் கவனமாக இருக்க வேண்டும்.',
      te: 'ఉదయం అల్పాహారానికి ముందు ఖాళీ కడుపుతో తీసుకోండి.',
      ml: 'പ്രഭാതഭക്ഷണത്തിന് മുമ്പ് വെറുംവയറ്റിൽ കഴിക്കുക.',
      kn: 'ಬೆಳಗಿನ ಉಪಾಹಾರಕ್ಕೆ ಮುಂಚೆ ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Do I need Domperidone or is Pantoprazole alone sufficient for my symptoms?'],
    keywords: ['pand', 'pan-d', 'pantocid dsr', 'pantoprazole domperidone', 'dsr', 'reflux'],
  },

  // 6. GLYCOMET 500 SR (Metformin)
  {
    id: 'glycomet-500-sr',
    brandName: 'Glycomet 500 SR',
    genericName: 'Metformin Hydrochloride (Sustained Release)',
    therapeuticClass: 'Biguanide Antidiabetic (Blood Sugar Management)',
    manufacturer: 'USV Private Limited',
    commonBrands: ['Glycomet', 'Gliphage', 'Cetapin', 'Obimet', 'Gluformin'],
    dosageForms: ['Tablet SR'],
    commonStrengths: ['500 mg', '850 mg', '1000 mg'],
    schedule: 'Schedule H',
    foodTiming: 'with_food',
    indications: {
      en: ['Type 2 Diabetes Mellitus management', 'Insulin resistance reduction', 'PCOS metabolic support'],
      hi: ['टाइप 2 मधुमेह (शुगर) नियंत्रण', 'इंसुलिन संवेदनशीलता में सुधार', 'पीसीओएस मेटाबोलिक नियंत्रण'],
      gu: ['ટાઇપ 2 ડાયાબિટીસ નિયંત્રણ', 'ઇન્સ્યુલિન પ્રતિકાર ઘટાડવો'],
      ta: ['வகை 2 நீரிழிவு மேலாண்மை', 'இரத்த சர்க்கரை கட்டுப்பாடு'],
      te: ['టైప్ 2 డయాబెటిస్ నియంత్రణ', 'రక్తంలో చక్కెర స్థాయి నిర్వహణ'],
      ml: ['ടൈപ്പ് 2 പ്രമേഹ നിയന്ത്രണം'],
      kn: ['ಟೈಪ್ 2 ಮಧುಮೇಹ ನಿರ್ವಹಣೆ'],
    },
    commonSideEffects: {
      en: ['Metallic taste in mouth', 'Abdominal bloating / loose stools (initial weeks)', 'Vitamin B12 depletion on prolonged use'],
      hi: ['मुंह में धातु जैसा स्वाद', 'शुरुआती हफ्तों में दस्त या गैस', 'लंबे समय तक लेने पर विटामिन बी12 की कमी'],
      gu: ['મોંમાં ધાતુ જેવો સ્વાદ', 'પેટમાં ગેસ અથવા ઝાડા'],
      ta: ['வாயில் உலோக சுவை', 'வயிற்றுப்போக்கு'],
      te: ['నోటిలో లోహపు రుచి', 'కడుపు ఉబ్బరం'],
      ml: ['വായയിൽ ലോഹ രുചി', 'വയറിളക്കം'],
      kn: ['ಬಾಯಿಯಲ್ಲಿ ಲೋಹದ ರುಚಿ', 'ಹೊಟ್ಟೆಯುಬ್ಬರ'],
    },
    warningAlerts: {
      en: 'Take with or immediately after meals to minimize stomach upset. Inform doctor before CT scan / radiological imaging with iodinated contrast.',
      hi: 'पेट की गड़बड़ी से बचने के लिए भोजन के साथ या तुरंत बाद लें। सीटी स्कैन या कंट्रास्ट जांच से पहले डॉक्टर को सूचित करें।',
      gu: 'જમ્યા સાથે અથવા જમ્યા પછી તરત જ લો. સીટી સ્કેન પહેલાં ડૉક્ટરને જણાવો.',
      ta: 'வயிற்று உபாதைகளை தவிர்க்க உணவோடு சேர்த்து அல்லது உணவுக்குப் பின் உட்கொள்ளவும்.',
      te: 'కడుపు సమస్యలను నివారించడానికి భోజనంతో పాటు లేదా భోజనం తర్వాత వెంటనే తీసుకోండి.',
      ml: 'ഭക്ഷണത്തോടൊപ്പം അല്ലെങ്കിൽ ഭക്ഷണത്തിന് തൊട്ടുപിന്നാലെ കഴിക്കുക.',
      kn: 'ಹೊಟ್ಟೆಯ ತೊಂದರೆ ತಪ್ಪಿಸಲು ಊಟದ ಜೊತೆಗೆ ಅಥವಾ ಊಟದ ನಂತರ ತಕ್ಷಣ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Should I get my Vitamin B12 and kidney function (Creatinine) tested periodically?'],
    keywords: ['glycomet', 'metformin', 'glycomet500', 'gliphage', 'sugar', 'diabetes', 'cetapin'],
  },

  // 7. TELMA 40 (Telmisartan)
  {
    id: 'telma-40',
    brandName: 'Telma 40',
    genericName: 'Telmisartan',
    therapeuticClass: 'Angiotensin II Receptor Blocker (Blood Pressure / Anti-Hypertensive)',
    manufacturer: 'Glenmark Pharmaceuticals',
    commonBrands: ['Telma', 'Telmikind', 'Telsar', 'Creser', 'Telvas'],
    dosageForms: ['Tablet'],
    commonStrengths: ['40 mg', '20 mg', '80 mg'],
    schedule: 'Schedule H',
    foodTiming: 'any_time',
    indications: {
      en: ['Essential hypertension (high blood pressure)', 'Cardiovascular risk reduction in hypertensive patients', 'Renal protection in diabetic nephropathy'],
      hi: ['उच्च रक्तचाप (हाई ब्लड प्रेशर) नियंत्रण', 'हृदय जोखिम में कमी', 'किडनी सुरक्षा'],
      gu: ['હાઈ બ્લડ પ્રેશર નિયંત્રણ', 'હૃદય રોગના જોખમમાં ઘટાડો'],
      ta: ['உயர் இரத்த அழுத்த மேலாண்மை', 'இதய பாதுகாப்பு'],
      te: ['అధిక రక్తపోటు నియంత్రణ', 'గుండె రక్షణ'],
      ml: ['ഉയർന്ന രക്തസമ്മർദ്ദം നിയന്ത്രിക്കൽ', 'ഹൃദയ സംരക്ഷണം'],
      kn: ['ಅಧಿಕ ರಕ್ತದೊತ್ತಡ ನಿಯಂತ್ರಣ', 'ಹೃದಯ ರಕ್ಷಣೆ'],
    },
    commonSideEffects: {
      en: ['Dizziness upon standing quickly', 'Fatigue', 'Back pain'],
      hi: ['अचानक खड़े होने पर चक्कर आना', 'थकान', 'कमर दर्द'],
      gu: ['ચક્કર આવવા', 'થાક', 'કમરનો દુખાવો'],
      ta: ['மயக்கம்', 'சோர்வு'],
      te: ['తలతిరగడం', 'నీరసం'],
      ml: ['തലകറക്കം', 'ക്ഷീണം'],
      kn: ['ತಲೆತಿರುಗುವಿಕೆ', 'ದಣಿವು'],
    },
    warningAlerts: {
      en: 'DO NOT stop taking suddenly as blood pressure may spike. STRICTLY contraindicated during pregnancy (teratogenic risk).',
      hi: 'दवा अचानक बंद न करें क्योंकि रक्तचाप तेजी से बढ़ सकता है। गर्भावस्था में यह दवा बिल्कुल वर्जित है।',
      gu: 'અચાનક દવા બંધ કરશો નહીં. ગર્ભાવસ્થા દરમિયાન આ દવા સખત પ્રતિબંધિત છે.',
      ta: 'திடீரென மருந்தை நிறுத்த வேண்டாம். கர்ப்ப காலத்தில் முற்றிலும் தவிர்க்க வேண்டும்.',
      te: 'హఠాత్తుగా మందు ఆపవద్దు. గర్భధారణ సమయంలో ఖచ్చితంగా తీసుకోకూడదు.',
      ml: 'പെട്ടെന്ന് മരുന്ന് നിർത്തരുത്. ഗർഭകാലത്ത് കഴിക്കാൻ പാടില്ല.',
      kn: 'ಔಷಧಿಯನ್ನು ಇದ್ದಕ್ಕಿದ್ದಂತೆ ನಿಲ್ಲಿಸಬೇಡಿ. ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ಕಟ್ಟುನಿಟ್ಟಾಗಿ ನಿಷೇಧಿಸಲಾಗಿದೆ.',
    },
    doctorQuestions: ['What is my target blood pressure reading?', 'Do I need periodic potassium / kidney checks?'],
    keywords: ['telma', 'telma40', 'telmisartan', 'telmikind', 'bp', 'hypertension', 'blood pressure'],
  },

  // 8. AMLONG 5 (Amlodipine)
  {
    id: 'amlong-5',
    brandName: 'Amlong 5',
    genericName: 'Amlodipine Besylate',
    therapeuticClass: 'Calcium Channel Blocker (Anti-Hypertensive & Anti-Anginal)',
    manufacturer: 'Micro Labs Ltd',
    commonBrands: ['Amlong', 'Stamlo', 'Amlodac', 'Amlokind', 'Calchek'],
    dosageForms: ['Tablet'],
    commonStrengths: ['5 mg', '2.5 mg', '10 mg'],
    schedule: 'Schedule H',
    foodTiming: 'any_time',
    indications: {
      en: ['Hypertension (high blood pressure)', 'Chronic stable angina (chest discomfort)', 'Vasospastic angina'],
      hi: ['उच्च रक्तचाप नियंत्रण', 'एनजाइना (सीने में दर्द) में राहत', 'रक्त वाहिकाओं को शिथिल करना'],
      gu: ['હાઈ બ્લડ પ્રેશર નિયંત્રણ', 'છાતીનો દુખાવો'],
      ta: ['உயர் இரத்த அழுத்தம்', 'நெஞ்சு வலி தடுப்பு'],
      te: ['రక్తపోటు నియంత్రణ', 'ఛాతీ నొప్పి నివారణ'],
      ml: ['രക്തസമ്മർദ്ദം', 'നെഞ്ചുവേദന'],
      kn: ['ರಕ್ತದೊತ್ತಡ', 'ಎದೆನೋವು ಶಮನ'],
    },
    commonSideEffects: {
      en: ['Pedal edema (mild swelling of ankles or feet)', 'Flushing / warmth in face', 'Dizziness'],
      hi: ['टखनों या पैरों में हल्की सूजन (एडिमा)', 'चेहरे पर गर्माहट / लालिमा', 'चक्कर आना'],
      gu: ['પગના ઘૂંટીમાં સોજો', 'ચક્કર'],
      ta: ['கால் வீக்கம்', 'மயக்கம்'],
      te: ['పాదాల వాపు', 'తలతిరగడం'],
      ml: ['കാലിലെ വീക്കം', 'തലകറക്കം'],
      kn: ['ಪಾದಗಳಲ್ಲಿ ಊತ', 'ತಲೆತಿರುಗುವಿಕೆ'],
    },
    warningAlerts: {
      en: 'Take consistently at the same time each day. Notify physician if significant swelling appears in feet or ankles.',
      hi: 'प्रतिदिन एक निश्चित समय पर लें। यदि पैरों या टखनों में अधिक सूजन आए तो डॉक्टर को बताएं।',
      gu: 'દરરોજ એક જ સમયે લો. પગમાં સોજો આવે તો ડૉક્ટરને જણાવો.',
      ta: 'ஒவ்வொரு நாளும் ஒரே நேரத்தில் எடுத்துக்கொள்ளுங்கள்.',
      te: 'ప్రతిరోజూ ఒకే సమయానికి తీసుకోండి. పాదాల వాపు కనిపిస్తే వైద్యుడికి తెలపండి.',
      ml: 'ദിവസവും ഒരേ സമയത്ത് തന്നെ കഴിക്കുക.',
      kn: 'ಪ್ರತಿದಿನ ಅದೇ ಸಮಯದಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Is ankle swelling common with Amlodipine, and how should it be monitored?'],
    keywords: ['amlong', 'amlong5', 'amlodipine', 'stamlo', 'amlokind', 'bp', 'calcium channel'],
  },

  // 9. ATORVA 10 (Atorvastatin)
  {
    id: 'atorva-10',
    brandName: 'Atorva 10',
    genericName: 'Atorvastatin Calcium',
    therapeuticClass: 'HMG-CoA Reductase Inhibitor (Lipid-Lowering Statin)',
    manufacturer: 'Zydus Healthcare',
    commonBrands: ['Atorva', 'Storvas', 'Lipivas', 'Atocor', 'Tonact'],
    dosageForms: ['Tablet'],
    commonStrengths: ['10 mg', '20 mg', '40 mg', '80 mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Hypercholesterolemia (elevated LDL bad cholesterol)', 'Cardiovascular disease prevention', 'Prevention of stroke & heart attack in high-risk patients'],
      hi: ['कोलेस्ट्रॉल कम करना (खराब एलडीएल घटाना)', 'हार्ट अटैक व स्ट्रोक से बचाव', 'धमनियों की सुरक्षा'],
      gu: ['ખરાબ કોલેસ્ટ્રોલ (LDL) ઘટાડવું', 'હાર્ટ એટેકથી રક્ષણ'],
      ta: ['கொலஸ்ட்ரால் குறைப்பு', 'மாரடைப்பு மற்றும் பக்கவாதம் தடுப்பு'],
      te: ['చెడు కొలెస్ట్రాల్ తగ్గించడం', 'గుండెపోటు నివారణ'],
      ml: ['കൊളസ്ട്രോൾ കുറയ്ക്കൽ', 'ഹൃദയാഘാത സാധ്യത കുറയ്ക്കൽ'],
      kn: ['ಕೊಲೆಸ್ಟ್ರಾಲ್ ಇಳಿಕೆ', 'ಹೃದಯಾಘಾತ ತಡೆಗಟ್ಟುವಿಕೆ'],
    },
    commonSideEffects: {
      en: ['Mild muscle aches / myalgia', 'Digestive changes', 'Mild elevation of liver enzymes'],
      hi: ['मांसपेशियों में हल्का दर्द या अकड़न', 'पाचन में बदलाव'],
      gu: ['સ્નાયુઓમાં દુખાવો', 'પાચનમાં ફેરફાર'],
      ta: ['தசை வலி', 'செரிமான மாற்றங்கள்'],
      te: ['కండరాల నొప్పులు', 'జీర్ణక్రియలో మార్పులు'],
      ml: ['പേശിവേദന'],
      kn: ['ಸ್ನಾಯು ನೋವು'],
    },
    warningAlerts: {
      en: 'Best taken at night before bedtime (cholesterol synthesis peaks at night). Report unexplained severe muscle pain or dark tea-colored urine promptly.',
      hi: 'रात को सोने से पहले लेना सबसे प्रभावी है। यदि मांसपेशियों में बहुत तेज दर्द या गहरे रंग का पेशाब आए तो तुरंत डॉक्टर को दिखाएं।',
      gu: 'રાત્રે સૂતા પહેલાં લેવી વધુ ઉત્તમ. સ્નાયુઓમાં અસામાન્ય દુખાવો થાય તો તરત જણાવો.',
      ta: 'இரவு படுக்கைக்கு முன் எடுத்துக்கொள்வது நல்லது. கடுமையான தசை வலி ஏற்பட்டால் மருத்துவரிடம் தெரிவிக்கவும்.',
      te: 'రాత్రి పడుకునే ముందు తీసుకోవడం ఉత్తమం. తీవ్రమైన కండరాల నొప్పి ఉంటే వైద్యుడికి తెలపండి.',
      ml: 'രാത്രി ഉറങ്ങാൻ പോകുന്നതിനു മുമ്പ് കഴിക്കുക.',
      kn: 'ರಾತ್ರಿ ಮಲಗುವ ಮುನ್ನ ತೆಗೆದುಕೊಳ್ಳುವುದು ಉತ್ತಮ.',
    },
    doctorQuestions: ['When should I repeat my Lipid Profile blood test to check LDL progress?'],
    keywords: ['atorva', 'atorvastatin', 'cholesterol', 'storvas', 'tonact', 'lipid', 'statin'],
  },

  // 10. ECOSPRIN 75 (Aspirin)
  {
    id: 'ecosprin-75',
    brandName: 'Ecosprin 75',
    genericName: 'Aspirin (Enteric Coated Acetylsalicylic Acid)',
    therapeuticClass: 'Antiplatelet (Blood Thinner / Cardiovascular Protection)',
    manufacturer: 'USV Private Limited',
    commonBrands: ['Ecosprin', 'Delisprin', 'ASA 75', 'Loprin'],
    dosageForms: ['Tablet EC'],
    commonStrengths: ['75 mg', '150 mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Prevention of blood clots in arteries', 'Heart attack (Myocardial Infarction) prevention', 'Post-stenting and ischemic stroke protection'],
      hi: ['रक्त के थक्के (ब्लड क्लॉट) बनने से रोकना', 'हार्ट अटैक से सुरक्षा', 'स्ट्रोक की रोकथाम'],
      gu: ['લોહી ગંઠાતું અટકાવવું', 'હાર્ટ એટેકથી રક્ષણ'],
      ta: ['இரத்த உறைவு தடுப்பு', 'மாரடைப்பு தடுப்பு'],
      te: ['రక్తం గడ్డకట్టడాన్ని నివారించడం', 'గుండెపోటు రక్షణ'],
      ml: ['രക്തം കട്ടപിടിക്കുന്നത് തടയൽ', 'ഹൃദയാഘാത പ്രതിരോധം'],
      kn: ['ರಕ್ತ ಹೆಪ್ಪುಗಟ್ಟುವಿಕೆ ತಡೆಗಟ್ಟುವಿಕೆ', 'ಹೃದಯಾಘಾತ ತಡೆ'],
    },
    commonSideEffects: {
      en: ['Heartburn or stomach irritation', 'Easy bruising or slightly delayed clotting on minor cuts'],
      hi: ['पेट में हल्की जलन', 'चोट लगने पर थोड़ा अधिक समय तक खून बहना'],
      gu: ['પેટમાં બળતરા', 'નાની ઈજા પર વધુ રક્તસ્ત્રાવ'],
      ta: ['நெஞ்செரிச்சல்', 'காயங்களில் அதிக இரத்தப்போக்கு'],
      te: ['కడుపులో మంట', 'చిన్న గాయాల వద్ద ఎక్కువ రక్తస్రావం'],
      ml: ['നെഞ്ചെരിച്ചിൽ'],
      kn: ['ಎದೆಯುರಿ', 'ಸಣ್ಣ ಗಾಯಗಳಲ್ಲಿ ರಕ್ತಸ್ರಾವ'],
    },
    warningAlerts: {
      en: 'Always take strictly after food with water. Stop and consult surgeon/dentist prior to any scheduled surgical or dental extraction procedure.',
      hi: 'हमेशा भोजन के बाद ही लें। किसी भी सर्जरी या दांत निकालने से पहले डॉक्टर को अवश्य सूचित करें।',
      gu: 'હંમેશા જમ્યા પછી જ લો. કોઈપણ સર્જરી કે દાંત કઢાવતાં પહેલાં ડૉક્ટરને જણાવો.',
      ta: 'எப்போதும் உணவுக்குப் பின் எடுத்துக் கொள்ளுங்கள். பல் பிடுங்குதல் அல்லது அறுவை சிகிச்சைக்கு முன் தெரிவிக்கவும்.',
      te: 'ఎల్లప్పుడూ భోజనం తర్వాతే తీసుకోండి. శస్త్రచికిత్స లేదా పంటి చికిత్సకు ముందు తెలపండి.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം മാത്രം കഴിക്കുക. ശസ്ത്രക്രിയയ്ക്ക് മുമ്പ് ഡോക്ടറെ അറിയിക്കുക.',
      kn: 'ಯಾವಾಗಲೂ ಊಟದ ನಂತರವೇ ತೆಗೆದುಕೊಳ್ಳಿ. ಶಸ್ತ್ರಚಿಕಿತ್ಸೆಗೆ ಮುನ್ನ ವೈದ್ಯರಿಗೆ ತಿಳಿಸಿ.',
    },
    doctorQuestions: ['Do I need an antacid or PPI along with Ecosprin to safeguard my stomach?'],
    keywords: ['ecosprin', 'ecosprin75', 'ecosprin150', 'aspirin', 'blood thinner', 'antiplatelet'],
  },

  // 11. MONTAIR-LC
  {
    id: 'montair-lc',
    brandName: 'Montair-LC',
    genericName: 'Montelukast Sodium (10mg) + Levocetirizine Dihydrochloride (5mg)',
    therapeuticClass: 'Antiallergic & Leukotriene Receptor Antagonist',
    manufacturer: 'Cipla Limited',
    commonBrands: ['Montair-LC', 'Telekast-L', 'Monticope', 'Montek-LC', 'Romilast-L'],
    dosageForms: ['Tablet', 'Kid Syrup'],
    commonStrengths: ['10mg/5mg', '4mg/2.5mg (Kid)'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Allergic rhinitis (sneezing, runny nose, itchy watery eyes)', 'Chronic allergic bronchitis', 'Seasonal pollens and dust allergy relief'],
      hi: ['एलर्जी से छींकें, बहती नाक व आंखों में खुजली', 'एलर्जिक खांसी व ब्रोंकाइटिस', 'धूल व मौसम की एलर्जी'],
      gu: ['છીંક, વહેતું નાક અને એલર્જી', 'શ્વાસનળીની એલર્જી'],
      ta: ['தும்மல், மூக்கு ஒழுகுதல் மற்றும் ஒவ்வாமை', 'தூசி ஒவ்வாமை'],
      te: ['తుమ్ములు, ముక్కు కారడం మరియు అలర్జీ', 'దుమ్ము అలర్జీ'],
      ml: ['തുമ്മൽ, മൂക്കൊലിപ്പ്, അലർജി'],
      kn: ['ಸೀನು, ನೆಗಡಿ ಮತ್ತು ಅಲರ್ಜಿ ನಿವಾರಣೆ'],
    },
    commonSideEffects: {
      en: ['Drowsiness / Sleepiness', 'Dry mouth', 'Headache', 'Mild fatigue'],
      hi: ['नींद या सुस्ती आना', 'मुंह सूखना', 'सिरदर्द'],
      gu: ['ઊંઘ કે સુસ્તી આવવી', 'મોં સુકાવું'],
      ta: ['தூக்கக் கலக்கம்', 'வாய் வறட்சி'],
      te: ['మగత లేదా నిద్రమత్తు', 'నోరు ఎండిపోవడం'],
      ml: ['ഉറക്കം തൂങ്ങൽ', 'വായ വരൾച്ച'],
      kn: ['ನಿದ್ರೆ ಬರುವುದು', 'ಬಾಯಿ ಒಣಗುವುದು'],
    },
    warningAlerts: {
      en: 'Take in the evening or bedtime due to sedating effects. Avoid driving or operating heavy machinery after ingestion.',
      hi: 'नींद आने के प्रभाव के कारण शाम या रात में लें। लेने के बाद गाड़ी न चलाएं।',
      gu: 'ઊંઘ આવતી હોવાથી સાંજે કે રાત્રે લેવી. વાહન ચલાવવું નહીં.',
      ta: 'இரவில் எடுத்துக்கொள்வது நல்லது. வாகனம் ஓட்டுவதை தவிர்க்கவும்.',
      te: 'రాత్రి పడుకునే ముందు తీసుకోవడం మంచిది. డ్రైవింగ్ చేయవద్దు.',
      ml: 'രാത്രി ഉറങ്ങുന്നതിന് മുമ്പ് കഴിക്കുക.',
      kn: 'ರಾತ್ರಿ ಮಲಗುವ ಮುನ್ನ ತೆಗೆದುಕೊಳ್ಳಿ. ವಾಹನ ಚಾಲನೆ ಮಾಡಬೇಡಿ.',
    },
    doctorQuestions: ['Is this recommended for long-term seasonal allergy or short episodic use?'],
    keywords: ['montair', 'montair-lc', 'montairlc', 'montelukast', 'levocetirizine', 'telekast', 'allergy'],
  },

  // 12. ALLEGRA 120 (Fexofenadine)
  {
    id: 'allegra-120',
    brandName: 'Allegra 120',
    genericName: 'Fexofenadine Hydrochloride',
    therapeuticClass: 'Non-Sedating Second-Generation Antihistamine',
    manufacturer: 'Sanofi India Ltd',
    commonBrands: ['Allegra', 'Fexova', 'Fexigra', 'Histafree'],
    dosageForms: ['Tablet', 'Suspension'],
    commonStrengths: ['120 mg', '180 mg', '30 mg/5ml'],
    schedule: 'Schedule H',
    foodTiming: 'any_time',
    indications: {
      en: ['Allergic rhinitis with sneezing & nasal discharge', 'Chronic idiopathic urticaria (itchy hives/skin rashes)'],
      hi: ['एलर्जिक जुकाम, छींकें व नाक बहना', 'त्वचा पर पित्ती (अर्टिकेरिया) व खुजली'],
      gu: ['એલર્જીક શરદી, છીંક', 'ચામડી પર ચકામા અને ખંજવાળ'],
      ta: ['ஒவ்வாமை தும்மல்', 'தோல் தடிப்புகள் மற்றும் அரிப்பு'],
      te: ['అలర్జీ తుమ్ములు', 'చర్మంపై దద్దుర్లు మరియు దురద'],
      ml: ['അലർജി തുമ്മൽ', 'ചർമ്മ ചൊറിച്ചിൽ'],
      kn: ['ಅಲರ್ಜಿಕ್ ಸೀನುಗಳು', 'ಚರ್ಮದ ದದ್ದುಗಳು ಮತ್ತು ತುರಿಕೆ'],
    },
    commonSideEffects: {
      en: ['Non-drowsy formulation in majority', 'Mild headache', 'Dizziness (rare)'],
      hi: ['अधिकांश लोगों में नींद नहीं आती (नॉन-ड्रॉउजी)', 'हल्का सिरदर्द'],
      gu: ['ઊંઘ વગરની ઉત્તમ દવા', 'હળવો માથાનો દુખાવો'],
      ta: ['தூக்கத்தை ஏற்படுத்தாத மருந்து'],
      te: ['నిద్రమత్తు కలిగించదు'],
      ml: ['ഉറക്കം വരുത്താത്ത ഫോർമുലേഷൻ'],
      kn: ['ನಿದ್ರೆ ತರಿಸದ ಸೂತ್ರ'],
    },
    warningAlerts: {
      en: 'Take with plain water. Avoid fruit juices (apple, orange, grapefruit) within 4 hours as they significantly reduce drug absorption.',
      hi: 'सादा पानी के साथ लें। सेब, संतरे या अंगूर के रस के साथ न लें क्योंकि इससे दवा का असर कम होता है।',
      gu: 'સાદા પાણી સાથે લો. ફળોના રસ સાથે લેવી નહીં.',
      ta: 'சாதாரண தண்ணீருடன் உட்கொள்ளவும். பழச்சாறுகளுடன் தவிர்க்கவும்.',
      te: 'మంచి నీటితో తీసుకోండి. పండ్ల రసాలతో తీసుకోకండి.',
      ml: 'വെള്ളത്തോടൊപ്പം കഴിക്കുക. പഴച്ചാറുകൾ ഒഴിവാക്കുക.',
      kn: 'ಸಾದಾ ನೀರಿನೊಂದಿಗೆ ಸೇವಿಸಿ. ಹಣ್ಣಿನ ರಸಗಳೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.',
    },
    doctorQuestions: ['Is 120 mg sufficient or should I upgrade to 180 mg for severe skin hives?'],
    keywords: ['allegra', 'allegra120', 'allegra180', 'fexofenadine', 'sanofi', 'antihistamine', 'hives'],
  },

  // 13. AZITHRAL 500 (Azithromycin)
  {
    id: 'azithral-500',
    brandName: 'Azithral 500',
    genericName: 'Azithromycin Di安定ate',
    therapeuticClass: 'Macrolide Antibiotic',
    manufacturer: 'Alembic Pharmaceuticals Ltd',
    commonBrands: ['Azithral', 'Azee', 'Zady', 'Azax', 'Azikem'],
    dosageForms: ['Tablet', 'Syrup', 'Suspension'],
    commonStrengths: ['500 mg', '250 mg', '100 mg/5ml', '200 mg/5ml'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Throat infections (tonsillitis & pharyngitis)', 'Bacterial bronchitis & pneumonia', 'Skin infections', 'Typhoid (selected strains)'],
      hi: ['गले का संक्रमण (टॉन्सिलाइटिस व ग्रसनीशोथ)', 'छाती व फेफड़ों का संक्रमण', 'त्वचा संक्रमण'],
      gu: ['ગળાનો ચેપ અને કાકડા', 'શ્વાસનળી અને ફેફસાંનો ચેપ'],
      ta: ['தொண்டை தொற்று', 'நுரையீரல் பாக்டீரியா தொற்று'],
      te: ['గొంతు ఇన్ఫెక్షన్ (టాన్సిల్స్)', 'ఊపిరితిత్తుల ఇన్ఫెక్షన్'],
      ml: ['തൊണ്ടയിലെ അണുബാധ', 'ശ്വാസകോശ അണുബാധ'],
      kn: ['ಗಂಟಲು ಸೋಂಕು', 'ಶ್ವಾಸಕೋಶದ ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Nausea or stomach cramps', 'Diarrhea', 'Temporary taste disturbance'],
      hi: ['मिचली या पेट में मरोड़', 'दस्त', 'स्वाद में अस्थायी बदलाव'],
      gu: ['ઉબકા અથવા પેટમાં ચૂક', 'ઝાડા'],
      ta: ['குமட்டல் அல்லது வயிற்று வலி', 'வயிற்றுப்போக்கு'],
      te: ['వికారం లేదా కడుపు తిమ్మిరి', 'విరేచనాలు'],
      ml: ['ഓക്കാനം അല്ലെങ്കിൽ വയറുവേദന'],
      kn: ['ವಾಕರಿಕೆ ಅಥವಾ ಹೊಟ್ಟೆ ನೋವು'],
    },
    warningAlerts: {
      en: 'Take once daily 1 hour before or 2 hours after meals. Must complete full 3-day or 5-day course as prescribed. Contraindicated in liver dysfunction.',
      hi: 'भोजन से 1 घंटा पहले या 2 घंटे बाद दिन में केवल एक बार लें। 3 या 5 दिन का पूरा कोर्स अवश्य समाप्त करें।',
      gu: 'જમવાના 1 કલાક પહેલાં અથવા 2 કલાક પછી દિવસમાં એક જ વાર લો. 3 કે 5 દિવસનો કોર્સ પૂરો કરો.',
      ta: 'உணவுக்கு 1 மணி நேரத்திற்கு முன் அல்லது 2 மணி நேரத்திற்குப் பின் தினமும் ஒரு முறை எடுக்கவும்.',
      te: 'భోజనానికి 1 గంట ముందు లేదా 2 గంటల తర్వాత రోజుకు ఒకసారి మాత్రమే తీసుకోండి.',
      ml: 'ദിവസത്തിൽ ഒരു തവണ ഭക്ഷണത്തിന് മുമ്പോ ശേഷമോ കഴിക്കുക.',
      kn: 'ದಿನಕ್ಕೆ ಒಮ್ಮೆ ಊಟಕ್ಕೆ 1 ಗಂಟೆ ಮೊದಲು ಅಥವಾ 2 ಗಂಟೆ ನಂತರ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Is this a 3-day or 5-day prescribed course for my infection?'],
    keywords: ['azithral', 'azithral500', 'azithromycin', 'azee', 'zady', 'antibiotic', 'tonsillitis'],
  },

  // 14. SHELCAL 500 (Calcium + Vit D3)
  {
    id: 'shelcal-500',
    brandName: 'Shelcal 500',
    genericName: 'Elemental Calcium (500mg from Calcium Carbonate) + Vitamin D3 (Cholecalciferol 250 IU)',
    therapeuticClass: 'Nutritional Mineral & Bone Density Supplement',
    manufacturer: 'Torrent Pharmaceuticals',
    commonBrands: ['Shelcal', 'Gemcal', 'Cipcal', 'Calcimax'],
    dosageForms: ['Tablet'],
    commonStrengths: ['500 mg', '250 mg'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Prevention and treatment of calcium deficiency', 'Osteoporosis and osteopenia management', 'Pregnancy & lactation calcium support', 'Post-menopausal bone health'],
      hi: ['कैल्शियम की कमी की रोकथाम व इलाज', 'हड्डियों की कमजोरी (ऑस्टियोपोरोसिस)', 'गर्भावस्था व स्तनपान में कैल्शियम सहारा', 'हड्डी मजबूती'],
      gu: ['કેલ્શિયમની ખામી નિવારણ', 'હાડકાંની મજબૂતી'],
      ta: ['கால்சியம் குறைபாடு சிகிச்சை', 'எலும்பு வலிமை'],
      te: ['కాల్షియం లోప నివారణ', 'ఎముకల బలం'],
      ml: ['കാൽസ്യം കുറവ് പരിഹരിക്കൽ', 'അസ്ഥികളുടെ ആരോഗ്യം'],
      kn: ['ಕ್ಯಾಲ್ಸಿಯಂ ಕೊರತೆ ತಡೆಗಟ್ಟುವಿಕೆ', 'ಮೂಳೆಗಳ ಬಲವರ್ಧನೆ'],
    },
    commonSideEffects: {
      en: ['Constipation (mild)', 'Bloating or belching', 'Rare kidney stone risk if taken with excessive calcium in diet'],
      hi: ['हल्का कब्ज', 'पेट में भारीपन या डकारें'],
      gu: ['હળવો કબજિયાત', 'પેટમાં ગેસ'],
      ta: ['மலச்சிக்கல் (லேசான)', 'வாயு'],
      te: ['మలబద్ధకం', 'కడుపుబ్బరం'],
      ml: ['മലബന്ധം'],
      kn: ['ಮಲಬದ್ಧತೆ'],
    },
    warningAlerts: {
      en: 'Take with or after lunch or dinner with a full glass of water. Drink plenty of water throughout the day to avoid kidney stone formation.',
      hi: 'दोपहर या रात के भोजन के बाद भरपूर पानी के साथ लें। पथरी से बचाव के लिए दिनभर पर्याप्त पानी पिएं।',
      gu: 'જમ્યા પછી પુષ્કળ પાણી સાથે લો. દિવસ દરમિયાન પૂરતું પાણી પીવો.',
      ta: 'உணவுக்குப் பின் முழு டம்ளர் தண்ணீருடன் எடுத்துக் கொள்ளுங்கள்.',
      te: 'భోజనం తర్వాత గ్లాసుడు నీటితో తీసుకోండి. రోజంతా పుష్కలంగా నీరు త్రాగాలి.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം ധാരാളം വെള്ളത്തോടൊപ്പം കഴിക്കുക.',
      kn: 'ಊಟದ ನಂತರ ಸಾಕಷ್ಟು ನೀರಿನೊಂದಿಗೆ ಸೇವಿಸಿ.',
    },
    doctorQuestions: ['Should I check my serum calcium and Vitamin D levels before continuing for 6 months?'],
    keywords: ['shelcal', 'shelcal500', 'calcium', 'vitamin d3', 'gemcal', 'cipcal', 'bone', 'osteoporosis'],
  },

  // 15. THYRONORM (Levothyroxine)
  {
    id: 'thyronorm',
    brandName: 'Thyronorm',
    genericName: 'Levothyroxine Sodium',
    therapeuticClass: 'Thyroid Hormone Replacement',
    manufacturer: 'Abbott Healthcare Pvt Ltd',
    commonBrands: ['Thyronorm', 'Eltroxin', 'Thyrox', 'L-Thyroxin'],
    dosageForms: ['Tablet'],
    commonStrengths: ['25 mcg', '50 mcg', '75 mcg', '88 mcg', '100 mcg', '125 mcg'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Hypothyroidism (underactive thyroid gland)', 'Goiter management', 'Post-thyroidectomy hormone maintenance'],
      hi: ['हाइपोथायरायडिज्म (थायराइड हार्मोन की कमी)', 'घेंघा (गॉइटर) नियंत्रण', 'थायराइड सर्जरी के बाद हार्मोन संतुलन'],
      gu: ['હાઈપોથાઇરોઇડિઝમ (થાઇરોઇડ હોર્મોનની ખામી)', 'ગોઇટર સારવાર'],
      ta: ['ஹைப்போதைராய்டிசம் (தைராய்டு குறைபாடு)', 'தைராய்டு ஹார்மோன் சமநிலை'],
      te: ['హైపోథైరాయిడిజం (థైరాయిడ్ లోపం)', 'థైరాయిడ్ హార్మోన్ నిర్వహణ'],
      ml: ['ഹൈപ്പോതൈറോയിഡിസം', 'തൈറോയ്ഡ് ഹോർമോൺ തെറാപ്പി'],
      kn: ['ಹೈಪೋಥೈರಾಯ್ಡಿಸಮ್ (ಥೈರಾಯ್ಡ್ ಕೊರತೆ) ನಿರ್ವಹಣೆ'],
    },
    commonSideEffects: {
      en: ['Weight changes if dose inaccurate', 'Palpitations or tremors if overdosed', 'Insomnia (rare)'],
      hi: ['खुराक असंतुलित होने पर वजन में बदलाव', 'अधिक खुराक पर घबराहट या हाथ कांपना'],
      gu: ['ડોઝ અયોગ્ય હોય તો ધબકારા વધવા'],
      ta: ['தவறான அளவில் படபடப்பு'],
      te: ['మోతాదు ఎక్కువైతే గుండె దడ'],
      ml: ['നെഞ്ചിടിപ്പ്'],
      kn: ['ಎದೆಬಡಿತ'],
    },
    warningAlerts: {
      en: 'Take FIRST THING IN THE MORNING on a completely empty stomach with water. Wait at least 45 minutes before tea, coffee, breakfast or milk.',
      hi: 'सुबह उठते ही बिल्कुल खाली पेट सादे पानी से लें। चाय, कॉफी, दूध या नाश्ता करने से पहले कम से कम 45 मिनट प्रतीक्षा करें।',
      gu: 'સવારે ઉઠીને તરત ખાલી પેટે લો. ચા, કોફી કે દૂધ લેતાં પહેલાં 45 મિનિટ રાહ જુઓ.',
      ta: 'காலையில் வெறும் வயிற்றில் குடிக்கவும். தேநீர், காபி குடிக்க 45 நிமிடங்கள் காத்திருக்கவும்.',
      te: 'ఉదయాన్నే నిద్రలేవగానే ఖాళీ కడుపుతో తీసుకోండి. టీ, కాఫీ తాగడానికి 45 నిమిషాలు వేచి ఉండండి.',
      ml: 'രാവിലെ വെറുംവയറ്റിൽ കഴിക്കുക. ചായയോ കാപ്പിയോ കഴിക്കാൻ 45 മിനിറ്റ് കാത്തിരിക്കുക.',
      kn: 'ಬೆಳಿಗ್ಗೆ ಎದ್ದ ಕೂಡಲೇ ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ಸೇವಿಸಿ. ಟೀ, ಕಾಫಿ ಕುಡಿಯಲು 45 ನಿಮಿಷ ಕಾಯಿರಿ.',
    },
    doctorQuestions: ['When should I schedule my next TSH blood test?'],
    keywords: ['thyronorm', 'eltroxin', 'levothyroxine', 'thyroid', 'tsh', 'thyrox', 'abbott'],
  },

  // 16. COMBIFLAM (Ibuprofen + Paracetamol)
  {
    id: 'combiflam',
    brandName: 'Combiflam',
    genericName: 'Ibuprofen (400mg) + Paracetamol (325mg)',
    therapeuticClass: 'NSAID & Analgesic Combination',
    manufacturer: 'Sanofi India Ltd',
    commonBrands: ['Combiflam', 'Flexon', 'Ibugesic Plus', 'Brufen Plus'],
    dosageForms: ['Tablet', 'Suspension'],
    commonStrengths: ['400mg/325mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Moderate to severe musculoskeletal pain', 'Arthritis and joint swelling', 'Dental pain and tooth extraction', 'Fever with severe body ache'],
      hi: ['मांसपेशियों व जोड़ों का तेज दर्द', 'गठिया (आर्थराइटिस) की सूजन', 'दांत का गंभीर दर्द', 'बदन टूटने के साथ तेज बुखार'],
      gu: ['સાંધા અને સ્નાયુઓનો દુખાવો', 'દાંતનો દુખાવો', 'સોજો'],
      ta: ['மூட்டு மற்றும் தசை வலி', 'பல் வலி', 'வீக்கம்'],
      te: ['కీళ్ళు మరియు కండరాల నొప్పి', 'పంటి నొప్పి'],
      ml: ['സന്ധിവേദന', 'പേശിവേദന'],
      kn: ['ಕೀಲು ಮತ್ತು ಸ್ನಾಯು ನೋವು', 'ಹಲ್ಲು ನೋವು'],
    },
    commonSideEffects: {
      en: ['Gastric irritation / Heartburn', 'Nausea', 'Fluid retention'],
      hi: ['पेट में जलन या एसिडिटी', 'मिचली'],
      gu: ['પેટમાં બળતરા', 'ઉબકા'],
      ta: ['வயிற்று எரிச்சல்'],
      te: ['కడుపులో మంట'],
      ml: ['വയറെരിച്ചിൽ'],
      kn: ['ಹೊಟ್ಟೆಯುರಿ'],
    },
    warningAlerts: {
      en: 'Always take with or after meals with plenty of water. Contraindicated in active peptic ulcer, severe kidney disease or asthma sensitive to NSAIDs.',
      hi: 'हमेशा भोजन के बाद पर्याप्त पानी से लें। पेट में अल्सर या गंभीर किडनी रोग में न लें।',
      gu: 'હંમેશા જમ્યા પછી જ લો. અલ્સર કે કિડનીના દર્દીઓએ લેવી નહીં.',
      ta: 'எப்போதும் உணவுக்குப் பின் எடுத்துக் கொள்ளுங்கள். அல்சர் உள்ளவர்கள் தவிர்க்கவும்.',
      te: 'ఎల్లప్పుడూ భోజనం తర్వాతే తీసుకోండి. అల్సర్ ఉన్నవారు తీసుకోకూడదు.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം മാത്രം കഴിക്കുക.',
      kn: 'ಯಾವಾಗಲೂ ಊಟದ ನಂತರವೇ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Can I take Combiflam for sports injury without antacid?'],
    keywords: ['combiflam', 'ibuprofen', 'paracetamol', 'flexon', 'painkiller', 'nsaid', 'sanofi'],
  },

  // 17. ZERODOL-P (Aceclofenac + Paracetamol)
  {
    id: 'zerodol-p',
    brandName: 'Zerodol-P',
    genericName: 'Aceclofenac (100mg) + Paracetamol (325mg)',
    therapeuticClass: 'NSAID & Analgesic Combination',
    manufacturer: 'Ipca Laboratories Ltd',
    commonBrands: ['Zerodol-P', 'Hifenac-P', 'Dolokind-P', 'Aclopen-P'],
    dosageForms: ['Tablet'],
    commonStrengths: ['100mg/325mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['Osteoarthritis & Rheumatoid Arthritis pain', 'Ankylosing spondylitis & spinal stiffness', 'Post-surgical pain and swelling'],
      hi: ['जोड़ों का दर्द व गठिया', 'रीढ़ की हड्डी की जकड़न (स्पॉन्डिलाइटिस)', 'सर्जरी या चोट के बाद का दर्द'],
      gu: ['ગઠિયા અને સાંધાનો દુખાવો', 'કરોડરજ્જુની જકડન'],
      ta: ['கீல்வாதம் மற்றும் மூட்டு வலி', 'முதுகுத்தண்டு வலி'],
      te: ['కీళ్లవాతం మరియు కీళ్ల నొప్పి', 'వెన్నునొప్పి'],
      ml: ['സന്ധിവാതം', 'നടുവേദന'],
      kn: ['ಸಂಧಿವಾತ ಮತ್ತು ಕೀಲು ನೋವು'],
    },
    commonSideEffects: {
      en: ['Dyspepsia (indigestion)', 'Abdominal pain', 'Dizziness'],
      hi: ['अपच', 'पेट दर्द', 'हल्का चक्कर'],
      gu: ['અપચો', 'પેટમાં દુખાવો'],
      ta: ['அஜீரணம்', 'வயிற்று வலி'],
      te: ['అజీర్ణం', 'కడుపు నొప్పి'],
      ml: ['അജീർണ്ണം'],
      kn: ['ಅಜೀರ್ಣ'],
    },
    warningAlerts: {
      en: 'Take strictly after food. Limit usage to shortest duration recommended. Do not combine with other painkillers without doctor guidance.',
      hi: 'भोजन के बाद ही लें। कम से कम दिनों के लिए उपयोग करें। अन्य दर्द निवारक के साथ न लें।',
      gu: 'જમ્યા પછી જ લો. જરૂર પૂરતી જ લેવી.',
      ta: 'உணவுக்குப் பின் எடுத்துக் கொள்ளுங்கள். குறைந்த நாட்கள் மட்டும் பயன்படுத்தவும்.',
      te: 'భోజనం తర్వాతే తీసుకోండి. వైద్యుల సలహా లేకుండా ఇతర పెయిన్‌కిల్లర్లతో కలపవద్దు.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം കഴിക്കുക.',
      kn: 'ಊಟದ ನಂತರವೇ ಸೇವಿಸಿ.',
    },
    doctorQuestions: ['What is the safest maximum number of days I can take Zerodol-P?'],
    keywords: ['zerodol', 'zerodol-p', 'zerodolp', 'aceclofenac', 'hifenac', 'ipca', 'nsaid', 'arthritis'],
  },

  // 18. MEFTAL-SPAS
  {
    id: 'meftal-spas',
    brandName: 'Meftal-Spas',
    genericName: 'Mefenamic Acid (250mg) + Dicyclomine Hydrochloride (10mg)',
    therapeuticClass: 'Antispasmodic & NSAID (Abdominal Cramps & Spasms)',
    manufacturer: 'Blue Cross Laboratories Ltd',
    commonBrands: ['Meftal-Spas', 'Spasmonil', 'Colimex', 'Cyclopam'],
    dosageForms: ['Tablet', 'Syrup'],
    commonStrengths: ['250mg/10mg'],
    schedule: 'Schedule H',
    foodTiming: 'with_food',
    indications: {
      en: ['Spasmodic dysmenorrhea (menstrual cramps)', 'Intestinal / Colic abdominal pain', 'Biliary or ureteric colic relief'],
      hi: ['मासिक धर्म के दौरान पेट दर्द व मरोड़', 'आंतों की ऐंठन व पेट दर्द', 'कोलिक दर्द'],
      gu: ['માસિક દરમિયાન પેડુનો દુખાવો', 'પેટની ચૂક અને ખેંચાણ'],
      ta: ['மாதவிடாய் கால வயிற்று வலி', 'வயிற்று பிடிப்பு'],
      te: ['రుతుక్రమ కడుపు నొప్పి మరియు తిమ్మిరి', 'కడుపులో మెలితిప్పినట్లు నొప్పి'],
      ml: ['ആർത്തവ വേദന', 'വയറുവേദന'],
      kn: ['ಮುಟ್ಟಿನ ಹೊಟ್ಟೆ ನೋವು ಮತ್ತು ಸೆಳೆತ'],
    },
    commonSideEffects: {
      en: ['Dizziness', 'Dry mouth', 'Blurred vision (temporary)', 'Nausea'],
      hi: ['चक्कर आना', 'मुंह सूखना', 'धुंधली दृष्टि (अस्थायी)', 'मिचली'],
      gu: ['ચક્કર', 'મોં સુકાવું'],
      ta: ['மயக்கம்', 'வாய் வறட்சி'],
      te: ['తలతిరగడం', 'నోరు ఎండిపోవడం'],
      ml: ['തലകറക്കം', 'വായ വരൾച്ച'],
      kn: ['ತಲೆತಿರುಗುವಿಕೆ', 'ಬಾಯಿ ಒಣಗುವುದು'],
    },
    warningAlerts: {
      en: 'Take strictly after meals with water. Recent CDSCO safety alert: monitor for rare adverse drug reaction (DRESS syndrome). Seek medical advice if unexplained fever and rash occur.',
      hi: 'भोजन के बाद ही लें। यदि दवा लेने के बाद बुखार व त्वचा पर लाल दाने आएं तो तुरंत डॉक्टर को दिखाएं।',
      gu: 'જમ્યા પછી જ લો. તાવ કે ફોલ્લીઓ થાય તો તરત ડૉક્ટરને જણાવો.',
      ta: 'உணவுக்குப் பின் எடுத்துக் கொள்ளுங்கள். காய்ச்சல் மற்றும் தடிப்புகள் ஏற்பட்டால் மருத்துவரை அணுகவும்.',
      te: 'భోజనం తర్వాతే తీసుకోండి. జ్వరం మరియు దద్దుర్లు వస్తే వైద్యుడిని సంప్రదించండి.',
      ml: 'ഭക്ഷണത്തിന് ശേഷം കഴിക്കുക.',
      kn: 'ಊಟದ ನಂತರವೇ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Is this safe for recurrent monthly period cramps or do I need hormonal evaluation?'],
    keywords: ['meftal', 'meftal-spas', 'meftalspas', 'mefenamic', 'dicyclomine', 'period pain', 'spasms'],
  },

  // 19. TAXIM-O 200 (Cefixime)
  {
    id: 'taxim-o-200',
    brandName: 'Taxim-O 200',
    genericName: 'Cefixime Trihydrate',
    therapeuticClass: 'Third-Generation Cephalosporin Antibiotic',
    manufacturer: 'Alkem Laboratories Ltd',
    commonBrands: ['Taxim-O', 'Mahacef', 'Cefspan', 'Zifi 200', 'Omnix'],
    dosageForms: ['Tablet', 'Dispersible Tablet', 'Dry Syrup'],
    commonStrengths: ['200 mg', '100 mg', '50 mg/5ml'],
    schedule: 'Schedule H1',
    foodTiming: 'any_time',
    indications: {
      en: ['Typhoid fever (enteric fever)', 'Uncomplicated urinary tract infections', 'Otitis media (middle ear infection)', 'Bacterial pharyngitis & tonsillitis'],
      hi: ['टाइफाइड बुखार (मियादी बुखार)', 'मूत्र मार्ग संक्रमण (यूटीआई)', 'कान का संक्रमण', 'गले का गंभीर संक्रमण'],
      gu: ['ટાઇફોઇડ તાવ', 'પેશાબનો ચેપ (UTI)', 'કાનનો ચેપ'],
      ta: ['டைபாய்டு காய்ச்சல்', 'சிறுநீர் தொற்று', 'காது தொற்று'],
      te: ['టైఫాయిడ్ జ్వరం', 'మూత్ర ఇన్ఫెక్షన్'],
      ml: ['ടൈഫോയ്ഡ് പനി', 'മൂത്രാശയ അണുബാധ'],
      kn: ['ಟೈಫಾಯಿಡ್ ಜ್ವರ', 'ಮೂತ್ರನಾಳದ ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Diarrhea / Loose watery stools', 'Abdominal pain', 'Dyspepsia'],
      hi: ['दस्त लगना', 'पेट दर्द', 'अपच'],
      gu: ['ઝાડા', 'પેટમાં દુખાવો'],
      ta: ['வயிற்றுப்போக்கு'],
      te: ['విరేచనాలు'],
      ml: ['വയറിളക്കം'],
      kn: ['ಅತಿಸಾರ'],
    },
    warningAlerts: {
      en: 'SCHEDULE H1 DRUG: High-potency antibiotic. Must be dispensed on valid registered medical practitioner prescription only. Never stop course midway.',
      hi: 'शेड्यूल H1 औषधि: उच्च क्षमता एंटीबायोटिक। डॉक्टर के पर्चे पर ही लें। पूरा कोर्स समाप्त करें।',
      gu: 'શેડ્યુલ H1 દવા: ડૉક્ટરના પ્રિસ્ક્રિપ્શન વગર ન લો. કોર્સ પૂરો કરો.',
      ta: 'ஷெட்யூல் H1 மருந்து: மருத்துவர் சீட்டு கட்டாயம்.',
      te: 'షెడ్యూల్ H1 ఔషధం: వైద్యుల చీటీ లేకుండా తీసుకోకూడదు.',
      ml: 'ഷെഡ്യൂൾ H1 മരുന്ന്.',
      kn: 'ಶೆಡ್ಯೂಲ್ H1 ಔಷಧ.'
    },
    doctorQuestions: ['What is the exact duration of Cefixime course for my typhoid test results?'],
    keywords: ['taxim', 'taxim-o', 'taximo', 'cefixime', 'mahacef', 'zifi', 'typhoid', 'antibiotic'],
  },

  // 20. OMEZ 20 (Omeprazole)
  {
    id: 'omez-20',
    brandName: 'Omez 20',
    genericName: 'Omeprazole',
    therapeuticClass: 'Proton Pump Inhibitor (Antacid & Anti-Ulcer)',
    manufacturer: "Dr. Reddy's Laboratories Ltd",
    commonBrands: ['Omez', 'Omecip', 'Omee', 'Omez-D'],
    dosageForms: ['Capsule'],
    commonStrengths: ['20 mg', '40 mg', '10 mg'],
    schedule: 'Schedule H',
    foodTiming: 'empty_stomach',
    indications: {
      en: ['Heartburn and hyperacidity', 'Peptic ulcer disease', 'Zollinger-Ellison syndrome', 'Helicobacter pylori eradication (part of regimen)'],
      hi: ['सीने में जलन व अत्यधिक एसिडिटी', 'पेट व आंतों का अल्सर', 'गैस व पेट में भारीपन'],
      gu: ['એસિડિટી અને છાતીમાં બળતરા', 'અલ્સર સારવાર'],
      ta: ['அசிடிட்டி மற்றும் நெஞ்செரிச்சல்', 'வயிற்றுப்புண்'],
      te: ['ఎసిడిటీ మరియు అల్సర్'],
      ml: ['അസിഡിറ്റി', 'അൾസർ'],
      kn: ['ಆಮ್ಲೀಯತೆ ಮತ್ತು ಹುಣ್ಣು'],
    },
    commonSideEffects: {
      en: ['Headache', 'Abdominal discomfort', 'Nausea'],
      hi: ['सिरदर्द', 'पेट में हल्की परेशानी', 'मिचली'],
      gu: ['માથાનો દુખાવો', 'ઉબકા'],
      ta: ['தலைவலி', 'குமட்டல்'],
      te: ['తలనొప్పి', 'వికారం'],
      ml: ['തലവേദന'],
      kn: ['ತಲೆನೋವು'],
    },
    warningAlerts: {
      en: 'Take in the morning on an empty stomach with a glass of water. Swallow capsule whole without chewing.',
      hi: 'सुबह खाली पेट पानी के साथ लें। कैप्सूल को चबाएं नहीं।',
      gu: 'સવારે ખાલી પેટે લો.',
      ta: 'காலையில் வெறும் வயிற்றில் உட்கொள்ளவும்.',
      te: 'ఉదయం ఖాళీ కడుపుతో తీసుకోండి.',
      ml: 'രാവിലെ വെറുംവയറ്റിൽ കഴിക്കുക.',
      kn: 'ಬೆಳಿಗ್ಗೆ ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Can I take antacid gel if acidity breaks through while on Omez?'],
    keywords: ['omez', 'omez20', 'omeprazole', 'dr reddy', 'acidity', 'ulcer', 'gerd'],
  },

  // 21. UPRISE-D3 60K (Cholecalciferol)
  {
    id: 'uprise-d3-60k',
    brandName: 'Uprise-D3 60K',
    genericName: 'Cholecalciferol (Vitamin D3 - 60,000 International Units)',
    therapeuticClass: 'High-Dose Vitamin D3 (Weekly Bone & Immunity Therapy)',
    manufacturer: 'Alkem Laboratories Ltd',
    commonBrands: ['Uprise-D3', 'Calcirol', 'D-Rise', 'Tayobee', 'Lupicheck D3'],
    dosageForms: ['Softgel Capsule', 'Oral Sachet (Granules)', 'Oral Solution'],
    commonStrengths: ['60,000 IU'],
    schedule: 'OTC',
    foodTiming: 'with_food',
    indications: {
      en: ['Vitamin D deficiency treatment (serum 25-OH-D < 20 ng/mL)', 'Bone mineralization & fatigue recovery', 'Immunity and calcium absorption enhancement'],
      hi: ['विटामिन डी की कमी का इलाज', 'हड्डियों की कमजोरी व लगातार थकान', 'रोग प्रतिरोधक क्षमता में सुधार'],
      gu: ['વિટામિન ડીની ખામી નિવારણ', 'હાડકાંની મજબૂતી અને થાક દૂર કરવો'],
      ta: ['வைட்டமின் டி குறைபாடு சிகிச்சை', 'எலும்பு ஆரோக்கியம் மற்றும் நோய் எதிர்ப்பு சக்தி'],
      te: ['విటమిన్ డి లోప నివారణ', 'ఎముಕల బలం మరియు రోగనిరోధక శక్తి'],
      ml: ['വിറ്റാമിൻ ഡി കുറവ് പരിഹരിക്കൽ'],
      kn: ['ವಿಟಮಿನ್ ಡಿ ಕೊರತೆ ನಿವಾರಣೆ'],
    },
    commonSideEffects: {
      en: ['Extremely safe at weekly prescribed frequency', 'Rare hypercalcemia if abused daily without monitoring'],
      hi: ['साप्ताहिक खुराक में पूर्णतः सुरक्षित', 'रोजाना गलत लेने पर कैल्शियम बढ़ सकता है'],
      gu: ['અઠવાડિયે એક વાર લેવામાં સંપૂર્ણ સુરક્ષિત'],
      ta: ['வாரத்திற்கு ஒரு முறை எடுக்க மிகவும் பாதுகாப்பானது'],
      te: ['వారానికి ఒకసారి తీసుకోవడం చాలా సురక్షితం'],
      ml: ['ആഴ്ചയിലൊരിക്കൽ കഴിക്കാൻ സുരക്ഷിതമാണ്'],
      kn: ['ವಾರಕ್ಕೊಮ್ಮೆ ತೆಗೆದುಕೊಳ್ಳಲು ಸುರಕ್ಷಿತ'],
    },
    warningAlerts: {
      en: 'Take strictly ONCE A WEEK (not daily!) with a fatty meal or milk for optimal absorption. Usually prescribed for 8-12 weeks followed by maintenance.',
      hi: 'सावधानी: यह दवा हफ्ते में केवल एक बार (रोज नहीं!) दूध या भोजन के साथ लें। आमतौर पर 8 से 12 हफ्ते का कोर्स होता है।',
      gu: 'ધ્યાન રાખો: આ દવા અઠવાડિયે માત્ર એક જ વાર (રોજ નહીં!) દૂધ કે ભોજન સાથે લો.',
      ta: 'எச்சரிக்கை: வாரத்திற்கு ஒரு முறை மட்டுமே (தினமும் அல்ல!) பாலுடன் எடுத்துக் கொள்ளவும்.',
      te: 'హెచ్చరిక: వారానికి ఒకసారి మాత్రమే (రోజూ కాదు!) పాలతో లేదా భోజనంతో తీసుకోండి.',
      ml: 'മുന്നറിയിപ്പ്: ആഴ്ചയിൽ ഒരിക്കൽ മാത്രം (ദിവസവുമല്ല!) പാലോടൊപ്പമോ ഭക്ഷണത്തോടൊപ്പമോ കഴിക്കുക.',
      kn: 'ಎಚ್ಚರಿಕೆ: ವಾರಕ್ಕೊಮ್ಮೆ ಮಾತ್ರ (ದಿನವೂ ಅಲ್ಲ!) ಹಾಲಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['How many weeks should I take the 60K dose before retesting my Vitamin D level?'],
    keywords: ['uprise', 'uprise-d3', 'uprised3', 'cholecalciferol', 'vitamin d', '60000', 'calcirol', 'd3'],
  },

  // 22. NEUROBION FORTE (B-Complex with B12)
  {
    id: 'neurobion-forte',
    brandName: 'Neurobion Forte',
    genericName: 'Vitamin B-Complex (B1, B2, B3, B5, B6) + Vitamin B12 (Cyanocobalamin)',
    therapeuticClass: 'Neurotropic Vitamin Supplement (Nerve Health & Energy)',
    manufacturer: 'Procter & Gamble Health Ltd (P&G)',
    commonBrands: ['Neurobion Forte', 'Nurokind-Plus', 'Becosules', 'Cobadex Forte'],
    dosageForms: ['Tablet'],
    commonStrengths: ['Standard Formulation'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Nerve tingling & numbness in fingers and toes (neuropathy)', 'Vitamin B deficiency & mouth ulcers', 'General physical fatigue and weakness'],
      hi: ['हाथ-पैरों में झनझनाहट व सुन्नपन (नर्व कमजोरी)', 'विटामिन बी की कमी व मुंह के छाले', 'कमजोरी व थकान'],
      gu: ['હાથ-પગમાં કળતર અને ખાલી ચડવી', 'મોંના ચાંદા અને નબળાઈ'],
      ta: ['கை கால் மரத்துப்போதல் மற்றும் நரம்பு பலவீனம்', 'வாய் புண்கள்'],
      te: ['చేతులు కాళ్ళు తిమ్మిర్లు మరియు నరాల బలహీనత', 'నోటి పూత'],
      ml: ['കൈകാലുകളിലെ മരവിപ്പും തരിപ്പും', 'വായയിലെ പുണ്ണ്'],
      kn: ['ಕೈಕಾಲು ಮರಗಟ್ಟುವಿಕೆ ಮತ್ತು ನರಗಳ ದೌರ್ಬಲ್ಯ', 'ಬಾಯಿ ಹುಣ್ಣು'],
    },
    commonSideEffects: {
      en: ['Harmless bright yellow coloration of urine (due to Vitamin B2 riboflavin excretion)', 'Mild stomach warmth'],
      hi: ['पेशाब का हल्का पीला होना (विटामिन बी2 के कारण - पूरी तरह सामान्य)', 'हल्की गर्माहट'],
      gu: ['પેશાબનો પીળો રંગ (સામાન્ય છે)'],
      ta: ['சிறுநீர் மஞ்சள் நிறமாதல் (இயல்பானது)'],
      te: ['మూత్రం పసుపు రంగులోకి మారడం (సహజం)'],
      ml: ['മൂത്രത്തിന് മഞ്ഞനിറം (സാധാരണമാണ്)'],
      kn: ['ಮೂತ್ರ ಹಳದಿ ಬಣ್ಣಕ್ಕೆ ತಿರುಗುವುದು (ಸಾಮಾನ್ಯ)'],
    },
    warningAlerts: {
      en: 'Take with or after breakfast with a full glass of water. Bright yellow urine is completely normal and harmless.',
      hi: 'सुबह नाश्ते के बाद पानी के साथ लें। पेशाब का पीला होना स्वाभाविक है, घबराएं नहीं।',
      gu: 'સવારના નાસ્તા પછી લો. પેશાબ પીળો થાય તો ગભરાવું નહીં.',
      ta: 'காலை உணவுக்குப் பின் எடுத்துக் கொள்ளுங்கள்.',
      te: 'ఉదయం అల్పాహారం తర్వాత తీసుకోండి.',
      ml: 'രാവിലെ പ്രഭാതഭക്ഷണത്തിന് ശേഷം കഴിക്കുക.',
      kn: 'ಬೆಳಗಿನ ಉಪಾಹಾರದ ನಂತರ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Is this safe for diabetic peripheral neuropathy?'],
    keywords: ['neurobion', 'neurobionforte', 'vitamin b12', 'b-complex', 'nerve', 'numbness', 'tingling'],
  },

  // 23. EVION 400 (Vitamin E)
  {
    id: 'evion-400',
    brandName: 'Evion 400',
    genericName: 'Tocopheryl Acetate (Vitamin E - 400 mg)',
    therapeuticClass: 'Antioxidant & Nutritional Vitamin Support',
    manufacturer: 'Procter & Gamble Health Ltd (P&G)',
    commonBrands: ['Evion', 'Evion-LC', 'E-Vite'],
    dosageForms: ['Softgel Capsule'],
    commonStrengths: ['200 mg', '400 mg', '600 mg'],
    schedule: 'OTC',
    foodTiming: 'with_food',
    indications: {
      en: ['Antioxidant cellular protection', 'Nocturnal leg cramps / muscle twitches', 'Dermatological and hair support'],
      hi: ['एंटीऑक्सीडेंट कोशिका सुरक्षा', 'रात में पैरों में ऐंठन व मरोड़', 'त्वचा व बालों का स्वास्थ्य'],
      gu: ['રાત્રે પગમાં ખેંચાણ', 'ચામડી અને વાળનું સ્વાસ્થ્ય'],
      ta: ['இரவு நேர கால் பிடிப்புகள்', 'தோல் மற்றும் முடி ஆரோக்கியம்'],
      te: ['రాత్రి కాళ్ళ తిమ్మిర్లు', 'చర్మం మరియు జుట్టు ఆరోగ్యం'],
      ml: ['രാത്രി കാലിലെ കോച്ചിപ്പിടുത്തം'],
      kn: ['ರಾತ್ರಿ ಕಾಲಿನ ಸೆಳೆತ'],
    },
    commonSideEffects: {
      en: ['Well tolerated at standard dose', 'Mild nausea if taken on empty stomach'],
      hi: ['सामान्य खुराक में सुरक्षित', 'खाली पेट लेने पर हल्की मिचली'],
      gu: ['સામાન્ય રીતે સુરક્ષિત'],
      ta: ['பாதுகாப்பானது'],
      te: ['సురక్షితం'],
      ml: ['സുരക്ഷിതം'],
      kn: ['ಸುರಕ್ಷಿತ'],
    },
    warningAlerts: {
      en: 'Take with or after meals containing fats for proper absorption. Patients on blood thinners (Ecosprin / Warfarin) should consult doctor.',
      hi: 'भोजन के साथ लें। यदि खून पतला करने की दवा (एस्पिरिन) ले रहे हैं तो डॉक्टर से सलाह लें।',
      gu: 'જમ્યા સાથે લો. લોહી પાતળું કરવાની દવા ચાલુ હોય તો ધ્યાન રાખવું.',
      ta: 'உணவோடு சேர்த்து உட்கொள்ளவும்.',
      te: 'భోజనంతో పాటు తీసుకోండి.',
      ml: 'ഭക്ഷണത്തോടൊപ്പം കഴിക്കുക.',
      kn: 'ಊಟದ ಜೊತೆಗೆ ಸೇವಿಸಿ.',
    },
    doctorQuestions: ['How long should I take Vitamin E for leg cramps?'],
    keywords: ['evion', 'evion400', 'vitamin e', 'tocopherol', 'antioxidant', 'cramps', 'skin'],
  },

  // 24. BECOSULES (B-Complex with Vitamin C)
  {
    id: 'becosules',
    brandName: 'Becosules',
    genericName: 'Vitamin B-Complex + Vitamin C (Ascorbic Acid 150mg)',
    therapeuticClass: 'Water-Soluble Multivitamin & Oral Care Supplement',
    manufacturer: 'Pfizer India Ltd',
    commonBrands: ['Becosules', 'Surbex-T', 'Cobadex'],
    dosageForms: ['Capsule'],
    commonStrengths: ['Standard Capsule'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Recurrent painful mouth ulcers / aphthous stomatitis', 'Glossitis and inflamed tongue', 'Post-antibiotic nutritional recovery'],
      hi: ['मुंह के छाले (अल्सर) का इलाज', 'जीभ में सूजन व लाली', 'एंटीबायोटिक लेने के बाद कमजोरी'],
      gu: ['મોંના ચાંદાની સારવાર', 'જીભમાં બળતરા'],
      ta: ['வாய் புண்கள் சிகிச்சை', 'நாக்கு புண்'],
      te: ['నోటి పూత నివారణ', 'నాలుక మంట'],
      ml: ['വായയിലെ അൾസർ', 'നാക്കിലെ പുണ്ണ്'],
      kn: ['ಬಾಯಿ ಹುಣ್ಣು ನಿವಾರಣೆ'],
    },
    commonSideEffects: {
      en: ['Fluorescent yellow urine (completely normal due to Vitamin B2)', 'Mild gastrointestinal comfort'],
      hi: ['पेशाब का पीला होना (पूरी तरह सामान्य)'],
      gu: ['પેશાબ પીળો થવો (સામાન્ય)'],
      ta: ['மஞ்சள் நிற சிறுநீர் (இயல்பானது)'],
      te: ['పసుపు మూత్రం (సహజం)'],
      ml: ['മഞ്ഞ മൂത്രം (സാധാരണമാണ്)'],
      kn: ['ಹಳದಿ ಮೂತ್ರ (ಸಾಮಾನ್ಯ)'],
    },
    warningAlerts: {
      en: 'Take one capsule daily after breakfast with water. Swallow whole with water.',
      hi: 'रोज सुबह नाश्ते के बाद एक कैप्सूल पानी के साथ लें।',
      gu: 'દરરોજ સવારે નાસ્તા પછી એક કેપ્સ્યુલ લો.',
      ta: 'தினமும் காலை உணவுக்குப் பின் ஒரு மாத்திரை எடுக்கவும்.',
      te: 'ప్రతిరోజూ ఉదయం అల్పాహారం తర్వాత ఒక క్యాప్సూల్ తీసుకోండి.',
      ml: 'ദിവസവും രാവിലെ ഭക്ഷണത്തിന് ശേഷം ഒരു ഗുളിക കഴിക്കുക.',
      kn: 'ಪ್ರತಿದಿನ ಬೆಳಗಿನ ಉಪಾಹಾರದ ನಂತರ ಒಂದು ಕ್ಯಾಪ್ಸೂಲ್ ತೆಗೆದುಕೊಳ್ಳಿ.',
    },
    doctorQuestions: ['Is my mouth ulcer caused by B-vitamin deficiency or gut issues?'],
    keywords: ['becosules', 'pfizer', 'mouth ulcer', 'vitamin b', 'vitamin c', 'stomatitis'],
  },

  // 25. ASTHALIN (Salbutamol)
  {
    id: 'asthalin',
    brandName: 'Asthalin Inhaler',
    genericName: 'Salbutamol / Albuterol Sulfate',
    productCategory: 'inhaler',
    activeIngredients: [
      { name: 'Salbutamol Sulphate', concentration: '100 mcg/puff' }
    ],
    therapeuticClass: 'Short-Acting Beta-2 Agonist (Bronchodilator / Quick Relief)',
    manufacturer: 'Cipla Limited',
    commonBrands: ['Asthalin', 'Asthalin Inhaler', 'Ventorlin', 'Deriphyllin'],
    dosageForms: ['Inhaler', 'Tablet', 'Respules', 'Syrup'],
    commonStrengths: ['100 mcg/puff', '2 mg', '4 mg'],
    schedule: 'Schedule H',
    foodTiming: 'any_time',
    indications: {
      en: ['Acute bronchospasm in asthma & COPD', 'Sudden wheezing and chest tightness', 'Exercise-induced bronchospasm prevention'],
      hi: ['अस्थमा में अचानक सांस फूलना व घरघराहट', 'सीने में जकड़न में तुरंत राहत', 'व्यायाम से पहले सांस की सुरक्षा'],
      gu: ['અસ્થમામાં શ્વાસ ચડવો', 'છાતીની જકડન'],
      ta: ['ஆஸ்துமா மூச்சுத்திணறல்', 'நெஞ்சு இறுக்கம்'],
      te: ['ఆస్తమాలో శ్వాస తీసుకోవడంలో ఇబ్బంది', 'ఛాతీ పట్టేయడం'],
      ml: ['ശ്വാസംമുട്ടൽ', 'ആസ്ത്മ'],
      kn: ['ಉಬ್ಬಸ ಮತ್ತು ಉಸಿರಾಟದ ತೊಂದರೆ'],
    },
    commonSideEffects: {
      en: ['Transient tremors (especially hands)', 'Increased heart rate / Palpitations', 'Mild nervousness'],
      hi: ['हाथों में कंपन', 'दिल की धड़कन तेज होना', 'घबराहट'],
      gu: ['હાથ ધ્રૂજવા', 'ધબકારા વધવા'],
      ta: ['கை நடுக்கம்', 'படபடப்பு'],
      te: ['చేతులు వణకడం', 'గుండె దడ'],
      ml: ['കൈവിറയൽ', 'നെഞ്ചിടിപ്പ്'],
      kn: ['ಕೈ ನಡುಕ', 'ಎದೆಬಡಿತ'],
    },
    warningAlerts: {
      en: 'RESCUE MEDICATION: Rinse mouth with water after inhaler use. Seek immediate emergency care if breathing does not improve after 2-4 puffs.',
      hi: 'आपातकालीन दवा: इनहेलर लेने के बाद सादे पानी से कुल्ला करें। 2-4 पफ के बाद भी सांस न सुधरे तो तुरंत इमरजेंसी जाएं।',
      gu: 'ઇન્હેલર વાપર્યા પછી કોગળા કરવા. શ્વાસમાં રાહત ન મળે તો તરત હોસ્પિટલ પહોંચવું.',
      ta: 'இன்ஹேலர் பயன்படுத்திய பின் வாய் கொப்பளிக்கவும்.',
      te: 'ఇన్హేలర్ వాడిన తర్వాత నోరు పుక్కిలించండి.',
      ml: 'ഇൻഹേലർ ഉപയോഗിച്ച ശേഷം വായ കഴുകുക.',
      kn: 'ಇನ್‌ಹೇಲರ್ ಬಳಸಿದ ನಂತರ ಬಾಯಿ ಮುಕ್ಕಳಿಸಿ.',
    },
    doctorQuestions: ['How frequently can I safely use my rescue Asthalin inhaler during flare-ups?'],
    keywords: ['asthalin', 'salbutamol', 'inhaler', 'cipla', 'asthma', 'wheezing', 'breathing', 'puff'],
  },

  // 26. BUDECORT (Budesonide)
  {
    id: 'budecort',
    brandName: 'Budecort',
    genericName: 'Budesonide',
    therapeuticClass: 'Inhaled Corticosteroid (Maintenance / Preventive Inhaler)',
    manufacturer: 'Cipla Limited',
    commonBrands: ['Budecort', 'Pulmicort', 'Budetrol', 'Foracort'],
    dosageForms: ['Inhaler (Inhaler 100/200)', 'Respules'],
    commonStrengths: ['100 mcg', '200 mcg', '0.5 mg/2ml'],
    schedule: 'Schedule H',
    foodTiming: 'any_time',
    indications: {
      en: ['Long-term maintenance of bronchial asthma', 'COPD airway inflammation reduction'],
      hi: ['अस्थमा का दीर्घकालिक नियंत्रण', 'फेफड़ों की वायुमार्ग में सूजन कम करना'],
      gu: ['અસ્થમાનું લાંબાગાળાનું નિયંત્રણ'],
      ta: ['நீண்ட கால ஆஸ்துமா கட்டுப்பாடு'],
      te: ['దీర్ఘకాలిక ఆస్తమా నియంత్రణ'],
      ml: ['ദീർഘകാല ആസ്ത്മ നിയന്ത്രണം'],
      kn: ['ದೀರ್ಘಾವಧಿಯ ಉಬ್ಬಸ ನಿಯಂತ್ರಣ'],
    },
    commonSideEffects: {
      en: ['Hoarseness of voice (dysphonia)', 'Oral fungal infection (candidiasis / thrush) if mouth unrinsed'],
      hi: ['आवाज बैठना या भारी होना', 'कुल्ला न करने पर मुंह में फंगल छाले'],
      gu: ['અવાજ બેસી જવો', 'મોંમાં ફૂગનો ચેપ'],
      ta: ['தொண்டை கரகரப்பு', 'வாய் பூஞ்சை தொற்று'],
      te: ['గొంతు బొంగురుపోవడం', 'నోటి ఫంగస్'],
      ml: ['ശബ്ദമടപ്പ്'],
      kn: ['ಧ್ವನಿ ಬದಲಾವಣೆ'],
    },
    warningAlerts: {
      en: 'PREVENTER (NOT for sudden asthma attacks). ALWAYS rinse mouth thoroughly and spit water out after every inhalation to prevent fungal infection.',
      hi: 'निवारक दवा (अचानक दौरे के लिए नहीं)। मुंह में फंगल इन्फेक्शन से बचने के लिए इनहेलर के बाद हर बार कुल्ला करके पानी थूकें।',
      gu: 'ઇન્હેલર વાપર્યા પછી હંમેશાં સારી રીતે કોગળા કરી પાણી થૂંકી નાખવું.',
      ta: 'ஒவ்வொரு முறையும் இன்ஹேலர் பயன்படுத்திய பின் வாயை நன்கு கொப்பளித்து துப்பவும்.',
      te: 'ప్రతిసారీ ఇన్హేలర్ వాడిన తర్వాత నోటిని బాగా పుక్కిలించి ఉమ్మివేయండి.',
      ml: 'ഇൻഹേലർ ഉപയോഗിച്ച ശേഷം വായ നന്നായി കഴുകി തുപ്പുക.',
      kn: 'ಇನ್‌ಹೇಲರ್ ಬಳಸಿದ ನಂತರ ಬಾಯಿಯನ್ನು ಚೆನ್ನಾಗಿ ಮುಕ್ಕಳಿಸಿ ಉಗುಳಿ.',
    },
    doctorQuestions: ['Should I step down the dose when my asthma has been stable for 3 months?'],
    keywords: ['budecort', 'budesonide', 'inhaler', 'cipla', 'foracort', 'steroid', 'preventer'],
  },

  // 27. GELUSIL MPS
  {
    id: 'gelusil-mps',
    brandName: 'Gelusil MPS',
    genericName: 'Aluminium Hydroxide + Magnesium Hydroxide + Dimethicone / Simethicone',
    therapeuticClass: 'Antacid & Antiflatulent (Instant Acidity & Gas Relief)',
    manufacturer: 'Pfizer India Ltd',
    commonBrands: ['Gelusil', 'Digene', 'Mucaine', 'Polycrol'],
    dosageForms: ['Syrup / Antacid Liquid', 'Chewable Tablet'],
    commonStrengths: ['Standard Liquid'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Immediate heartburn relief', 'Sour stomach & acid belching', 'Excess gas and bloating'],
      hi: ['सीने में जलन से तुरंत राहत', 'खट्टी डकारें व पेट में एसिडिटी', 'पेट में अत्यधिक गैस व अफरा'],
      gu: ['એસિડિટીથી તાત્કાલિક રાહત', 'ખાટા ઓડકાર અને ગેસ'],
      ta: ['உடனடி நெஞ்செரிச்சல் நிவாரணம்', 'வாயு தொல்லை'],
      te: ['ఎసిడిటీ మరియు గ్యాస్ నుండి తక్షణ ఉపశమనం'],
      ml: ['അസിഡിറ്റിയിൽ നിന്നും ഗ്യാസിൽ നിന്നും പെട്ടെന്നുള്ള ആശ്വാസം'],
      kn: ['ಆಮ್ಲೀಯತೆ ಮತ್ತು ಗ್ಯಾಸ್ ನಿಂದ ತಕ್ಷಣದ ಉಪಶಮನ'],
    },
    commonSideEffects: {
      en: ['Chalky aftertaste', 'Mild change in bowel habits (well balanced between magnesium and aluminium)'],
      hi: ['मुंह में हल्का खड़िया जैसा स्वाद'],
      gu: ['મોંમાં હળવો સ્વાદ'],
      ta: ['லேசான சுவை மாற்றம்'],
      te: ['తేలికపాటి రుచి మార్పు'],
      ml: ['രുചി വ്യത്യാസം'],
      kn: ['ರುಚಿ ಬದಲಾವಣೆ'],
    },
    warningAlerts: {
      en: 'Shake bottle well before use. Take 1-2 teaspoons between meals or at bedtime. Space at least 2 hours apart from antibiotics or iron supplements.',
      hi: 'इस्तेमाल से पहले बोतल अच्छी तरह हिलाएं। भोजन के 1-2 घंटे बाद या रात में लें। एंटीबायोटिक या आयरन की गोली से 2 घंटे का अंतर रखें।',
      gu: 'વાપરતાં પહેલાં બોટલ હલાવવી. અન્ય દવાઓથી 2 કલાકનું અંતર રાખવું.',
      ta: 'பயன்படுத்துவதற்கு முன் பாட்டிலை நன்றாக குலுக்கவும்.',
      te: 'వాడే ముందు సీసాని బాగా కదపండి. ఇతర మందులకి 2 గంటల వ్యవధి ఇవ్వండి.',
      ml: 'ഉപയോഗിക്കുന്നതിന് മുമ്പ് കുപ്പി നന്നായി കുലുക്കുക.',
      kn: 'ಬಳಸುವ ಮೊದಲು ಬಾಟಲಿಯನ್ನು ಚೆನ್ನಾಗಿ ಅಲ್ಲಾಡಿಸಿ.'
    },
    doctorQuestions: ['How many days can I safely take Gelusil before needing an endoscopy?'],
    keywords: ['gelusil', 'gelusilmps', 'digene', 'antacid', 'acidity', 'gas', 'heartburn', 'syrup'],
  },

  // 28. DIGENE
  {
    id: 'digene',
    brandName: 'Digene',
    genericName: 'Dried Aluminium Hydroxide Gel, Magnesium Aluminium Silicate, Magnesium Hydroxide, Simethicone',
    therapeuticClass: 'Antacid & Antigas Oral Suspension',
    manufacturer: 'Abbott Healthcare Pvt Ltd',
    commonBrands: ['Digene', 'Gelusil', 'Mucaine Gel'],
    dosageForms: ['Oral Liquid / Suspension', 'Chewable Tablet'],
    commonStrengths: ['Standard Liquid (Mint / Orange)'],
    schedule: 'OTC',
    foodTiming: 'after_food',
    indications: {
      en: ['Heartburn & indigestion', 'Sour acid reflux', 'Abdominal fullness and trapped gas'],
      hi: ['सीने में जलन व अपच', 'खट्टी डकारें', 'पेट में भारीपन व गैस'],
      gu: ['છાતીમાં બળતરા અને અપચો', 'ગેસની તકલીફ'],
      ta: ['நெஞ்செரிச்சல் மற்றும் அஜீரணம்', 'வாயு'],
      te: ['గుండెల్లో మంట మరియు అజీర్ణం', 'గ్యాస్'],
      ml: ['നെഞ്ചെരിച്ചിൽ', 'ഗ്യാസ്'],
      kn: ['ಎದೆಯುರಿ ಮತ್ತು ಅಜೀರ್ಣ'],
    },
    commonSideEffects: {
      en: ['Safe OTC profile', 'Mild laxative effect or constipation at very high doses'],
      hi: ['अत्यधिक मात्रा में हल्का दस्त या कब्ज'],
      gu: ['વધુ પડતી માત્રામાં સામાન્ય આડઅસર'],
      ta: ['அதிக அளவில் லேசான மலச்சிக்கல்'],
      te: ['ఎక్కువ మోతాదులో స్వల్ప మలబద్ధకం'],
      ml: ['കുറഞ്ഞ പാർശ്വഫലങ്ങൾ'],
      kn: ['ಕಡಿಮೆ ಅಡ್ಡಪರಿಣಾಮಗಳು'],
    },
    warningAlerts: {
      en: 'Shake well before pouring. Chew tablets completely before swallowing; do not swallow whole.',
      hi: 'सिरप अच्छी तरह हिलाएं। गोलियों को चबाकर खाएं, साबुत न निगलें।',
      gu: 'ગોળીઓ ચાવીને ખાવી, આખી ગળવી નહીં.',
      ta: 'மாத்திரைகளை நன்றாக மென்று விழுங்கவும்.',
      te: 'మాత్రలను బాగా నమిలి మింగండి.',
      ml: 'ഗുളികകൾ നന്നായി ചവച്ചരച്ച് കഴിക്കുക.',
      kn: 'ಮಾತ್ರೆಗಳನ್ನು ಚೆನ್ನಾಗಿ ಅಗಿದು ನುಂಗಿ.',
    },
    doctorQuestions: ['Does frequent Digene use indicate underlying acid reflux disease?'],
    keywords: ['digene', 'abbott', 'antacid', 'chewable', 'gas', 'acidity', 'mint'],
  },

  // 29. CIPRAN 500 (Ciprofloxacin)
  {
    id: 'cifran-500',
    brandName: 'Cifran 500',
    genericName: 'Ciprofloxacin Hydrochloride',
    therapeuticClass: 'Fluoroquinolone Broad-Spectrum Antibiotic',
    manufacturer: 'Sun Pharmaceutical Industries Ltd',
    commonBrands: ['Cifran', 'Ciprobid'],
    dosageForms: ['Tablet', 'Injection'],
    commonStrengths: ['500 mg', '250 mg'],
    schedule: 'Schedule H1',
    foodTiming: 'any_time',
    indications: {
      en: ['Bacterial urinary tract infections (complicated UTI)', 'Infectious bacterial diarrhea / gastroenteritis', 'Bone and joint infections'],
      hi: ['मूत्र मार्ग में जीवाणु संक्रमण (यूटीआई)', 'बैक्टीरियल दस्त व पेट का इन्फेक्शन', 'हड्डी व जोड़ों का संक्रमण'],
      gu: ['પેશાબનો ચેપ (UTI)', 'બેક્ટેરિયલ ઝાડા', 'હાડકાંનો ચેપ'],
      ta: ['சிறுநீர் பாதை தொற்று', 'பாக்டீரியா வயிற்றுப்போக்கு'],
      te: ['మూత్ర ఇన్ఫెక్షన్', 'బాక్టీరియల్ విరేచనాలు'],
      ml: ['മൂത്രാശയ അണുബാध', 'ബാക്ടീരിയൽ വയറിളക്കം'],
      kn: ['ಮೂತ್ರನಾಳದ ಸೋಂಕು', 'ಅತಿಸಾರ'],
    },
    commonSideEffects: {
      en: ['Nausea', 'Diarrhea', 'Photosensitivity (sunlight sensitivity)', 'Rare tendon inflammation'],
      hi: ['मिचली', 'दस्त', 'धूप में त्वचा संवेदनशील होना', 'मांसपेशियों के टेंडन में खिंचाव'],
      gu: ['ઉબકા', 'ઝાડા', 'સૂર્યપ્રકાશમાં ચામડી લાલ થવી'],
      ta: ['குமட்டல்', 'வயிற்றுப்போக்கு', 'சூரிய ஒளி ஒவ்வாமை'],
      te: ['వికారం', 'విరేచనాలు', 'ఎండ పడకపోవడం'],
      ml: ['ഓക്കാനം', 'വയറിളക്കം'],
      kn: ['ವಾಕರಿಕೆ', 'ಅತಿಸಾರ'],
    },
    warningAlerts: {
      en: 'SCHEDULE H1 DRUG: Avoid taking with dairy products (milk, yogurt) or calcium supplements (take 2 hours apart). Stop immediately if joint/tendon pain occurs.',
      hi: 'शेड्यूल H1 दवा: दूध, दही या कैल्शियम के साथ न लें (2 घंटे का अंतर रखें)। जोड़ों या टेंडन में दर्द हो तो तुरंत डॉक्टर से संपर्क करें।',
      gu: 'શેડ્યુલ H1 દવા: દૂધ કે દહીં સાથે ન લેવી. સાંધામાં દુખાવો થાય તો તરત બંધ કરો.',
      ta: 'பால் அல்லது தயிருடன் சேர்த்து சாப்பிட வேண்டாம்.',
      te: 'పాలు, పెరుగుతో పాటు తీసుకోకూడదు.',
      ml: 'പാലുൽപ്പന്നങ്ങളോടൊപ്പം കഴിക്കരുത്.',
      kn: 'ಹಾಲಿನ ಉತ್ಪನ್ನಗಳೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.',
    },
    doctorQuestions: ['Can I take probiotics during this Ciprofloxacin course?'],
    keywords: ['cifran', 'cifran500', 'ciprofloxacin', 'sun pharma', 'antibiotic', 'uti'],
  },

  // 30. O2 (Ofloxacin + Ornidazole)
  {
    id: 'o2-tablet',
    brandName: 'O2',
    genericName: 'Ofloxacin (200mg) + Ornidazole (500mg)',
    therapeuticClass: 'Antiprotozoal & Fluoroquinolone Combination',
    manufacturer: 'Medley Pharmaceuticals Ltd',
    commonBrands: ['O2', 'Zenflox-OZ', 'Ornof', 'Oflomac-OZ'],
    dosageForms: ['Tablet', 'Suspension'],
    commonStrengths: ['200mg/500mg'],
    schedule: 'Schedule H1',
    foodTiming: 'after_food',
    indications: {
      en: ['Mixed bacterial & amoebic diarrhea / dysentery', 'Gastrointestinal & pelvic infectious diarrhea', 'Dental abscess / mixed anaerobic infections'],
      hi: ['बैक्टीरिया व अमीबा जनित दस्त व पेचिश', 'पेट में मरोड़ के साथ दस्त', 'दांत में मवाद व संक्रमण'],
      gu: ['ઝાડા અને મરડો', 'પેટનો ગંભીર ચેપ', 'દાંતમાં રસી'],
      ta: ['சீதபேதி மற்றும் வயிற்றுப்போக்கு', 'பல் தொற்று'],
      te: ['జిగట విరేచనాలు మరియు బాక్టీరియల్ ఇన్ఫెక్షన్'],
      ml: ['വയറിളക്കവും വയറുകടിയും', 'പല്ലിലെ അണുബാധ'],
      kn: ['ಅತಿಸಾರ ಮತ್ತು ಭೇದಿ', 'ಹಲ್ಲಿನ ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Metallic taste in mouth', 'Nausea / loss of appetite', 'Dizziness', 'Headache'],
      hi: ['मुंह में धातु जैसा कड़वा स्वाद', 'मिचली व भूख न लगना', 'सिरदर्द'],
      gu: ['મોંમાં કડવો સ્વાદ', 'ઉબકા અને ભૂખ ન લાગવી'],
      ta: ['வாயில் கசப்பு சுவை', 'குமட்டல்'],
      te: ['నోటిలో లోహపు రుచి', 'వికారం'],
      ml: ['വായയിൽ കയ്പ് രുചി', 'ഓക്കാനം'],
      kn: ['ಬಾಯಿಯಲ್ಲಿ ಕಹಿ ರುಚಿ', 'ವಾಕರಿಕೆ'],
    },
    warningAlerts: {
      en: 'SCHEDULE H1: Must be taken after meals. STRICTLY avoid alcohol during and for 48 hours after course (severe disulfiram-like vomiting reaction with Ornidazole).',
      hi: 'शेड्यूल H1: भोजन के बाद ही लें। इस दवा के दौरान और 48 घंटे बाद तक शराब बिल्कुल न पिएं (गंभीर उल्टी व बेचैनी हो सकती है)।',
      gu: 'જમ્યા પછી જ લો. આ દવા દરમિયાન દારૂનું સેવન બિલકુલ ન કરવું.',
      ta: 'உணவுக்குப் பின் உட்கொள்ளவும். மது அருந்துவதை முற்றிலும் தவிர்க்கவும்.',
      te: 'భోజనం తర్వాతే తీసుకోండి. ఆల్కహాల్ ఖచ్చితంగా తీసుకోకూడదు.',
      ml: 'മദ്യം പൂർണ്ണമായും ഒഴിവാക്കുക.',
      kn: 'ಮದ್ಯಪಾನವನ್ನು ಕಟ್ಟುನಿಟ್ಟಾಗಿ ತಪ್ಪಿಸಿ.',
    },
    doctorQuestions: ['How many days of O2 treatment are required for acute amoebic dysentery?'],
    keywords: ['o2', 'ofloxacin', 'ornidazole', 'zenflox', 'diarrhea', 'loose motion', 'dysentery'],
  },

  // 31. DUPHALAC (Lactulose)
  {
    id: 'duphalac',
    brandName: 'Duphalac',
    genericName: 'Lactulose Oral Solution (10 g / 15 ml)',
    therapeuticClass: 'Osmotic Laxative & Hepatic Encephalopathy Agent',
    manufacturer: 'Abbott Healthcare Pvt Ltd',
    commonBrands: ['Duphalac', 'Looz', 'Cremaffin Plus', 'Lactulac'],
    dosageForms: ['Oral Solution / Syrup'],
    commonStrengths: ['3.335 g / 5 ml'],
    schedule: 'OTC',
    foodTiming: 'any_time',
    indications: {
      en: ['Chronic constipation relief', 'Safe bowel regulation in elderly & pregnancy', 'Hepatic encephalopathy treatment'],
      hi: ['पुरानी कब्ज से राहत', 'गर्भावस्था व बुजुर्गों में सुरक्षित पेट साफ होना', 'लिवर रोग में अमोनिया घटाना'],
      gu: ['જૂની કબજિયાતમાંથી રાહત', 'ગર્ભાવસ્થામાં સુરક્ષિત'],
      ta: ['நாள்பட்ட மலச்சிக்கல் நிவாரணம்', 'கர்ப்ப காலத்தில் பாதுகாப்பானது'],
      te: ['దీర్ఘకాలిక మలబద్ధకం ఉపశమనం'],
      ml: ['വിട്ടുമാറാത്ത മലബന്ധം'],
      kn: ['ಮಲಬದ್ಧತೆ ನಿವಾರಣೆ'],
    },
    commonSideEffects: {
      en: ['Flatulence (initial 24-48 hours)', 'Mild cramping or bloating'],
      hi: ['शुरुआती 1-2 दिन पेट में गैस', 'हल्का पेट फूलना'],
      gu: ['પેટમાં ગેસ'],
      ta: ['வாயு தொல்லை'],
      te: ['కడుపులో గ్యాస్'],
      ml: ['ഗ്യാസ്'],
      kn: ['ಹೊಟ್ಟೆಯುಬ್ಬರ'],
    },
    warningAlerts: {
      en: 'Take with a glass of warm water or fruit juice. Takes 24 to 48 hours for full stool softening effect. Drink at least 8 glasses of water daily.',
      hi: 'एक गिलास गुनगुने पानी के साथ लें। इसका पूरा असर 24 से 48 घंटे में दिखता है। दिन में खूब पानी पिएं।',
      gu: 'હૂંફાળા પાણી સાથે લો. દિવસમાં પૂરતું પાણી પીવો.',
      ta: 'மிதமான வெந்நீருடன் எடுத்துக் கொள்ளவும். நிறைய தண்ணீர் குடிக்கவும்.',
      te: 'గోరువెచ్చని నీటితో తీసుకోండి. రోజులో తగినంత నీరు త్రాగండి.',
      ml: 'ചെറുചൂടുവെള്ളത്തോടൊപ്പം കഴിക്കുക.',
      kn: 'ಬೆಚ್ಚಗಿನ ನೀರಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.'
    },
    doctorQuestions: ['What is my ideal daily maintenance dose of Duphalac?'],
    keywords: ['duphalac', 'lactulose', 'looz', 'constipation', 'laxative', 'abbott', 'syrup'],
  },

  // 32. CANDID POWDER / CREAM (Clotrimazole)
  {
    id: 'candid',
    brandName: 'Candid Dusting Powder',
    genericName: 'Clotrimazole 1% w/w',
    therapeuticClass: 'Topical Antifungal Agent',
    manufacturer: 'Glenmark Pharmaceuticals',
    commonBrands: ['Candid', 'Abzorb', 'Canesten', 'Clocip'],
    dosageForms: ['Dusting Powder', 'Cream', 'Lotion'],
    commonStrengths: ['1% w/w'],
    schedule: 'OTC',
    foodTiming: 'any_time',
    indications: {
      en: ['Fungal skin infections (Ringworm / Tinea corporis)', "Athlete's foot & Jock itch (Dhobi itch)", 'Prickly heat and fungal sweat rash'],
      hi: ['दाद, खाज व फंगल इन्फेक्शन', 'जांघों व पैरों में पसीने का फंगल इन्फेक्शन', 'घमौरियों में खुजली से बचाव'],
      gu: ['દાદર અને ચામડીનો ફંગલ ચેપ', 'પરસેવાથી થતી ખંજવાળ'],
      ta: ['படர்தாமரை மற்றும் பூஞ்சை தொற்று', 'வியர்க்குரு அரிப்பு'],
      te: ['తామర మరియు చర్మ ఫంగల్ ఇన్ఫెక్షన్', 'చెమట దురద'],
      ml: ['ത്വക്കിലെ ഫംഗസ് അണുബാധ', 'ചൊറിച്ചിൽ'],
      kn: ['ತಾಮರೆ ಮತ್ತು ಚರ್ಮದ ಶಿಲೀಂಧ್ರ ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Mild local stinging or irritation on broken skin (rare)'],
      hi: ['कटी त्वचा पर हल्की जलन'],
      gu: ['હળવી બળતરા'],
      ta: ['லேசான எரிச்சல்'],
      te: ['స్వల్ప మంట'],
      ml: ['ചെറിയ പുകച്ചിൽ'],
      kn: ['ಸ್ವಲ್ಪ ಉರಿ'],
    },
    warningAlerts: {
      en: 'FOR EXTERNAL TOPICAL USE ONLY. Clean and thoroughly dry the affected skin fold before applying powder or cream. Continue 1-2 weeks after rash clears.',
      hi: 'केवल बाहरी त्वचा पर इस्तेमाल के लिए। लगाने से पहले त्वचा को अच्छी तरह धोकर सुखाएं। चकत्ते ठीक होने के 1 हफ्ते बाद तक जारी रखें।',
      gu: 'માત્ર બહારની ચામડી માટે જ. લગાવતાં પહેલાં જગ્યા સૂકી કરવી.',
      ta: 'வெளிப்புற பயன்பாட்டிற்கு மட்டுமே. சருமத்தை உலர வைத்து பயன்படுத்தவும்.',
      te: 'బాహ్య చర్మ వినియోగానికి మాత్రమే.',
      ml: 'പുറമെ പുരട്ടാൻ മാത്രം.',
      kn: 'ಹೊರಗಿನ ಚರ್ಮದ ಬಳಕೆಗೆ ಮಾತ್ರ.'
    },
    doctorQuestions: ['How long should I use Candid powder in monsoon season to prevent recurrence?'],
    keywords: ['candid', 'clotrimazole', 'abzorb', 'fungal', 'powder', 'ringworm', 'glenmark'],
  },

  // 33. BETNOVATE-N (Betamethasone + Neomycin)
  {
    id: 'betnovate-n',
    brandName: 'Betnovate-N Cream',
    genericName: 'Betamethasone Valerate + Neomycin Sulphate',
    productCategory: 'cream',
    activeIngredients: [
      { name: 'Betamethasone Valerate', concentration: '0.1% w/w' },
      { name: 'Neomycin Sulphate', concentration: '0.5% w/w' }
    ],
    therapeuticClass: 'Topical Corticosteroid & Antibiotic Combination',
    manufacturer: 'GlaxoSmithKline Pharmaceuticals (GSK)',
    commonBrands: ['Betnovate-N', 'Betnovate N', 'Betnovate Cream', 'Tenovate'],
    dosageForms: ['Cream', 'Ointment'],
    commonStrengths: ['0.1% + 0.5% w/w (20 g)', '0.1% + 0.5% w/w (50 g)'],
    schedule: 'Schedule H',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Inflammatory dermatoses with secondary bacterial infection', 'Eczema flare-ups', 'Psoriasis localized patches'],
      hi: ['त्वचा में सूजन व जीवाणु संक्रमण', 'एक्जिमा की गंभीर खुजली', 'सोरायसिस के धब्बे'],
      gu: ['ચામડીમાં સોજો અને ઇન્ફેક્શન', 'ખરજવું (એક્ઝિમા)'],
      ta: ['தோல் அழற்சி மற்றும் தொற்று', 'எக்ஸிமா'],
      te: ['చర్మ వాపు మరియు ఇన్ఫెక్షన్', 'ఎగ్జిమా'],
      ml: ['ത്വക്ക് വീക്കവും അണുബാധയും'],
      kn: ['ಚರ್ಮದ ಉರಿಯೂತ ಮತ್ತು ಸೋಂಕು'],
    },
    commonSideEffects: {
      en: ['Skin thinning (atrophy) on long-term misuse', 'Local burning sensation', 'Pigmentation changes'],
      hi: ['लंबे समय तक गलत लगाने से त्वचा का पतला होना', 'हल्की जलन'],
      gu: ['લાંબા સમય સુધી વાપરવાથી ચામડી પાતળી થવી'],
      ta: ['நீண்ட கால பயன்பாட்டில் தோல் மெலிந்து போதல்'],
      te: ['ఎక్కువ కాలం వాడితే చర్మం పలచబడటం'],
      ml: ['ചർമ്മം നേർത്തതാകൽ'],
      kn: ['ಚರ್ಮ ತೆಳುವಾಗುವುದು'],
    },
    warningAlerts: {
      en: 'STEROID COMBINATION: DO NOT use as a fair-skin or pimple cream on face. Prolonged facial use causes steroid dermatitis and irreversible skin thinning.',
      hi: 'चेतावनी: इसे चेहरे पर मुहांसे या रंग गोरा करने के लिए कभी न लगाएं। चेहरे पर लगाने से त्वचा खराब हो सकती है।',
      gu: 'ચેતવણી: આને ચહેરા પર ખીલ કે ગોરા થવા માટે ક્યારેય ન લગાવવી.',
      ta: 'எச்சரிக்கை: முகப்பரு அல்லது முகம் வெண்மையாக்க இதை முகத்தில் பயன்படுத்த வேண்டாம்.',
      te: 'హెచ్చరిక: మొటిమలు లేదా ముఖం తెల్లబడటం కోసం ముఖానికి పూయకండి.',
      ml: 'മുന്നറിയിപ്പ്: മുഖക്കുരു മാറ്റാനോ വെളുക്കാനോ ഇത് ഉപയോഗിക്കരുത്.',
      kn: 'ಎಚ್ಚರಿಕೆ: ಮುಖದ ಮೊಡವೆಗಳಿಗೆ ಅಥವಾ ಬೆಳ್ಳಗಾಗಲು ಇದನ್ನು ಮುಖಕ್ಕೆ ಹಚ್ಚಬೇಡಿ.'
    },
    doctorQuestions: ['What is the maximum number of days I can apply Betnovate-N safely?'],
    keywords: ['betnovate', 'betnovaten', 'betamethasone', 'neomycin', 'gsk', 'steroid', 'eczema'],
  },

  // 34. GLIMESTAR 1 (Glimepiride)
  {
    id: 'glimestar-1',
    brandName: 'Glimestar 1',
    genericName: 'Glimepiride',
    therapeuticClass: 'Sulfonylurea Antidiabetic (Insulin Secretagogue)',
    manufacturer: 'Mankind Pharma Ltd',
    commonBrands: ['Glimestar', 'Amaryl', 'Zoryl', 'Glimy'],
    dosageForms: ['Tablet'],
    commonStrengths: ['1 mg', '2 mg', '3 mg', '4 mg'],
    schedule: 'Schedule H',
    foodTiming: 'with_food',
    indications: {
      en: ['Type 2 Diabetes Mellitus glycemic control', 'Stimulates pancreatic beta cells to produce insulin'],
      hi: ['टाइप 2 मधुमेह (शुगर) नियंत्रण', 'अग्न्याशय से प्राकृतिक इंसुलिन स्राव बढ़ाना'],
      gu: ['ટાઇપ 2 ડાયાબિટીસમાં બ્લડ સુગર નિયંત્રણ'],
      ta: ['வகை 2 நீரிழிவு இரத்த சர்க்கரை கட்டுப்பாடு'],
      te: ['రక్తంలో చక్కెర స్థాయిని నియంత్రించడం'],
      ml: ['പ്രമേഹ നിയന്ത്രണം'],
      kn: ['ಮಧುಮೇಹ ರಕ್ತದ ಸಕ್ಕರೆ ನಿಯಂತ್ರಣ'],
    },
    commonSideEffects: {
      en: ['Hypoglycemia (low blood sugar symptoms)', 'Mild weight gain', 'Hunger pangs'],
      hi: ['लो ब्लड शुगर (हाइपोग्लाइसीमिया - पसीना, कंपकंपी)', 'हल्का वजन बढ़ना'],
      gu: ['સુગર અચાનક ઘટી જવું (ધ્રૂજારી, પરસેવો)'],
      ta: ['இரத்த சர்க்கரை அளவு குறைதல் (ஹைபோகிளைசீமியா)'],
      te: ['షుగర్ పడిపోవడం (చెమటలు, వణుకు)'],
      ml: ['രക്തത്തിലെ പഞ്ചസാര കുറയൽ'],
      kn: ['ರಕ್ತದಲ್ಲಿ ಸಕ್ಕರೆ ಅಂಶ ಕಡಿಮೆಯಾಗುವುದು'],
    },
    warningAlerts: {
      en: 'Take with or immediately before the first main meal (breakfast). NEVER skip a meal after taking Glimepiride to prevent severe low blood sugar.',
      hi: 'सुबह के नाश्ते के ठीक पहले या साथ लें। दवा लेने के बाद खाना कभी न छोड़ें अन्यथा शुगर खतरनाक स्तर तक गिर सकती है।',
      gu: 'નાસ્તા સાથે જ લો. દવા લીધા પછી જમવાનું ક્યારેય ચૂકશો નહીં.',
      ta: 'காலை உணவுக்கு முன் எடுத்துக் கொள்ளுங்கள். உணவை தவிர்க்க வேண்டாம்.',
      te: 'అల్పాహారానికి ముందే తీసుకోండి. భోజనం మానవద్దు.',
      ml: 'ഭക്ഷണത്തിന് തൊട്ടുമുമ്പ് കഴിക്കുക.',
      kn: 'ಊಟಕ್ಕೆ ಮುಂಚಿತವಾಗಿ ತೆಗೆದುಕೊಳ್ಳಿ. ಊಟ ಬಿಡಬೇಡಿ.'
    },
    doctorQuestions: ['What should I do immediately if I experience shaking, sweating or hypoglycemia?'],
    keywords: ['glimestar', 'glimepiride', 'amaryl', 'zoryl', 'mankind', 'diabetes', 'sugar'],
  },

  // 35. METOLAR 25 (Metoprolol Succinate)
  {
    id: 'metolar-25',
    brandName: 'Metolar 25',
    genericName: 'Metoprolol Succinate (Extended Release)',
    therapeuticClass: 'Cardioselective Beta-1 Blocker (Heart Rate & BP Control)',
    manufacturer: 'Cipla Limited',
    commonBrands: ['Metolar', 'Betaloc', 'Starpress', 'Metpure-XL'],
    dosageForms: ['Tablet ER'],
    commonStrengths: ['25 mg', '50 mg', '12.5 mg', '100 mg'],
    schedule: 'Schedule H',
    foodTiming: 'after_food',
    indications: {
      en: ['High blood pressure (hypertension)', 'Angina pectoris (chest pain relief)', 'Post-heart attack cardiac protection', 'Heart rate stabilization (tachycardia)'],
      hi: ['हाई ब्लड प्रेशर व दिल की तेज धड़कन नियंत्रण', 'सीने में दर्द (एनजाइना)', 'हार्ट अटैक के बाद दिल की सुरक्षा'],
      gu: ['હાઈ બીપી અને હૃદયના ધબકારા નિયંત્રણ'],
      ta: ['இரத்த அழுத்தம் மற்றும் இதய துடிப்பு கட்டுப்பாடு'],
      te: ['రక్తపోటు మరియు గుండె వేగం నియంత్రణ'],
      ml: ['രക്തസമ്മർദ്ദവും ഹൃദയമിടിപ്പും നിയന്ത്രിക്കൽ'],
      kn: ['ರಕ್ತದೊತ್ತಡ ಮತ್ತು ಹೃದಯ ಬಡಿತ ನಿಯಂತ್ರಣ'],
    },
    commonSideEffects: {
      en: ['Slow heart rate (bradycardia)', 'Fatigue or sluggishness', 'Cold hands and feet'],
      hi: ['दिल की धड़कन धीमी होना', 'थकान व सुस्ती', 'हाथ-पैर ठंडे पड़ना'],
      gu: ['ધબકારા ધીમા પડવા', 'થાક'],
      ta: ['மெதுவான இதயத் துடிப்பு', 'சோர்வு'],
      te: ['గుండె వేగం తగ్గడం', 'నీరసం'],
      ml: ['ഹൃദയമിടിപ്പ് കുറയൽ'],
      kn: ['ಹೃದಯ ಬಡಿತ ಕಡಿಮೆಯಾಗುವುದು'],
    },
    warningAlerts: {
      en: 'DO NOT abruptly stop taking Metoprolol (rebound hypertension or angina can trigger cardiac crisis). Swallow tablet whole.',
      hi: 'दवा अचानक बंद न करें अन्यथा गंभीर दिल का दौरा पड़ सकता है। गोली को चबाएं नहीं।',
      gu: 'અચાનક દવા બંધ કરશો નહીં. ગોળી આખી ગળવી.',
      ta: 'திடீரென மருந்தை நிறுத்த வேண்டாம்.',
      te: 'హఠాత్తుగా మందు ఆపవద్దు.',
      ml: 'പെട്ടെന്ന് മരുന്ന് നിർത്തരുത്.',
      kn: 'ಔಷಧಿಯನ್ನು ತಕ್ಷಣ ನಿಲ್ಲಿಸಬೇಡಿ.'
    },
    doctorQuestions: ['What pulse / heart rate range should I maintain on Metolar?'],
    keywords: ['metolar', 'metolar25', 'metoprolol', 'betaloc', 'beta blocker', 'cipla', 'heart rate'],
  },
  // 37. SOFRAMYCIN SKIN CREAM (Framycetin Sulphate)
  {
    id: 'soframycin-cream',
    brandName: 'Soframycin Skin Cream',
    genericName: 'Framycetin Sulphate',
    productCategory: 'cream',
    therapeuticClass: 'Topical Aminoglycoside Antibiotic (Bacterial Skin Infections & Cuts)',
    manufacturer: 'Sanofi India Ltd',
    commonBrands: ['Soframycin', 'Soframycin Cream', 'Framycetin Cream'],
    dosageForms: ['Cream'],
    commonStrengths: ['1% w/w (30 g)', '1% w/w (100 g)'],
    activeIngredients: [
      { name: 'Framycetin Sulphate', concentration: '1% w/w' }
    ],
    compositionText: 'Framycetin Sulphate I.P. 1% w/w in a non-greasy cream base',
    schedule: 'Schedule H',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Bacterial skin infections', 'Infected superficial burns', 'Minor cuts, wounds, scalds and abrasions', 'Boils and folliculitis'],
      hi: ['त्वचा के जीवाणु संक्रमण', 'हल्के जले हुए घाव', 'छोटे घाव, खरोंच और छाले', 'फुंसी और बालों की जड़ का संक्रमण'],
      gu: ['ચામડીના બેક્ટેરિયલ ચેપ', 'દાઝેલા ઘા', 'નાના ઘા અને કટ્સ', 'ગુમડાં અને ફોલ્લા'],
      ta: ['பாக்டீரியா தோல் தொற்றுகள்', 'லேசான தீக்காயங்கள்', 'சிறு காயங்கள் மற்றும் சிராய்ப்புகள்'],
      te: ['చర్మ బాక్టీరియల్ ఇన్ఫెక్షన్లు', 'కాలిన గాయాలు', 'చిన్న గాయాలు మరియు గీతలు'],
      ml: ['ത്വക്കിലെ അണുബാധകൾ', 'പൊള്ളലുകൾ', 'ചെറിയ മുറിവുകൾ'],
      kn: ['ಚರ್ಮದ ಸೋಂಕುಗಳು', 'ಸುಟ್ಟ ಗಾಯಗಳು', 'ಸಣ್ಣ ಗಾಯಗಳು']
    },
    commonSideEffects: {
      en: ['Local skin irritation or redness (rare)', 'Mild burning sensation on open cut'],
      hi: ['लगाने वाली जगह पर हल्की जलन या लालिमा'],
      gu: ['ચામડી પર હળવી બળતરા'],
      ta: ['லேசான எரிச்சல்'],
      te: ['తేలికపాటి మంట'],
      ml: ['ചെറിയ പുകച്ചിൽ'],
      kn: ['ಸ್ವಲ್ಪ ಉರಿ']
    },
    warningAlerts: {
      en: 'FOR EXTERNAL TOPICAL USE ONLY. Avoid applying over large open burn areas to prevent systemic aminoglycoside toxicity. Do not apply into eyes.',
      hi: 'केवल बाहरी त्वचा पर लगाएं। आंखों में न जाने दें। बहुत बड़े खुले घावों पर न लगाएं।',
      gu: 'માત્ર બાહ્ય ઉપયોગ માટે. આંખોમાં નાખશો નહીં.',
      ta: 'வெளிப்புற பயன்பாட்டிற்கு மட்டுமே. கண்களில் படாமல் பார்த்துக் கொள்ளவும்.',
      te: 'బాహ్య ఉపయోగానికి మాత్రమే. కళ్ళలో వేయకండి.',
      ml: 'ബാഹ്യ ഉപയോഗത്തിന് മാത്രം. കണ്ണിൽ വീഴാതെ സൂക്ഷിക്കുക.',
      kn: 'ಬಾಹ್ಯ ಬಳಕೆಗೆ ಮಾತ್ರ. ಕಣ್ಣುಗಳಿಗೆ ಹಾಕಬೇಡಿ.'
    },
    doctorQuestions: ['How many days should I continue applying Soframycin on this wound?'],
    keywords: ['soframycin', 'framycetin', 'sanofi', 'antibiotic cream', 'burn cream', 'wound cream']
  },
  // 38. CANDID-B / CANDID CREAM (Clotrimazole + Beclomethasone)
  {
    id: 'candid-b',
    brandName: 'Candid-B Cream',
    genericName: 'Clotrimazole + Beclomethasone Dipropionate',
    productCategory: 'cream',
    therapeuticClass: 'Antifungal with Anti-inflammatory Steroid (Ringworm, Jock Itch, Athlete\'s Foot)',
    manufacturer: 'Glenmark Pharmaceuticals',
    commonBrands: ['Candid-B', 'Candid B', 'Candid Cream', 'Candid V'],
    dosageForms: ['Cream', 'Lotion'],
    commonStrengths: ['1% + 0.025% w/w (10 g)', '1% + 0.025% w/w (20 g)', '1% + 0.025% w/w (30 g)'],
    activeIngredients: [
      { name: 'Clotrimazole', concentration: '1% w/w' },
      { name: 'Beclomethasone Dipropionate', concentration: '0.025% w/w' }
    ],
    compositionText: 'Clotrimazole I.P. 1.0% w/w + Beclomethasone Dipropionate I.P. 0.025% w/w',
    schedule: 'Schedule H',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Tinea cruris (jock itch)', 'Tinea corporis (ringworm/daadh)', 'Tinea pedis (athlete\'s foot)', 'Candidal intertrigo and fungal skin folds'],
      hi: ['दाद और जांघों की खुजली (जॉक इच)', 'फंगल इन्फेक्शन (टीनिया)', 'पैरों की उंगलियों में फंगस (एथलीट्स फुट)', 'पसीने वाले अंगों में लाल चकत्ते'],
      gu: ['દાદર અને જાંઘોની ખંજવાળ', 'ફંગલ ઇન્ફેક્શન', 'પગની આંગળીઓમાં ચેપ'],
      ta: ['படர்தாமரை மற்றும் வியர்வை அரிப்பு', 'பூஞ்சை தொற்று'],
      te: ['తామర మరియు గజ్జి', 'ఫంగల్ ఇన్ఫెక్షన్'],
      ml: ['പടർന്നുപിടിക്കുന്ന പൂപ്പൽ ബാധയും ചൊറിച്ചിലും'],
      kn: ['ದಾದ್ ಮತ್ತು ಶಿಲೀಂಧ್ರ ಸೋಂಕು (ರಿಂಗ್‌ವರ್ಮ್)']
    },
    commonSideEffects: {
      en: ['Mild itching or skin irritation', 'Temporary redness at application site'],
      hi: ['हल्की खुजली या लालिमा'],
      gu: ['હળવી ખંજવાળ'],
      ta: ['லேசான அரிப்பு'],
      te: ['తేలికపాటి దురద'],
      ml: ['ചെറിയ ചൊറിച്ചിൽ'],
      kn: ['ಸ್ವಲ್ಪ ತುರಿಕೆ']
    },
    warningAlerts: {
      en: 'Complete full prescribed course even if symptoms resolve early. Keep infected skin clean and dry. Avoid tight synthetic clothing.',
      hi: 'लक्षण ठीक होने के बाद भी कोर्स पूरा करें। प्रभावित जगह को सूखा और साफ रखें।',
      gu: 'લક્ષણો મટી જાય તો પણ કોર્સ પૂરો કરો. ભાગ સૂકો રાખો.',
      ta: 'அறிகுறிகள் குறைந்தாலும் முழு நாட்களும் பயன்படுத்தவும். பகுதியை உலர வைக்கவும்.',
      te: 'లక్షణాలు తగ్గినా పూర్తి కోర్సు వాడండి. ప్రభావిత ప్రాంతాన్ని పొడిగా ఉంచండి.',
      ml: 'ലക്ഷണങ്ങൾ മാറിയാലും മുഴുവൻ കോഴ്സും ഉപയോഗിക്കുക.',
      kn: 'ರೋಗಲಕ್ಷಣಗಳು ಕಡಿಮೆಯಾದರೂ ಪೂರ್ಣ ಕೋರ್ಸ್ ಬಳಸಿ.'
    },
    doctorQuestions: ['How long after the rash clears should I continue applying Candid-B?'],
    keywords: ['candid', 'candidb', 'clotrimazole', 'beclomethasone', 'glenmark', 'ringworm', 'antifungal']
  },

  // 40. OMNIGEL / VOLINI (Diclofenac Diethylamine + Methyl Salicylate)
  {
    id: 'omnigel',
    brandName: 'Omnigel Pain Relief Gel',
    genericName: 'Diclofenac Diethylamine + Linseed Oil + Methyl Salicylate + Menthol',
    productCategory: 'gel',
    therapeuticClass: 'Topical Analgesic & Anti-inflammatory NSAID (Joint, Back, Neck & Muscle Pain)',
    manufacturer: 'Cipla Ltd',
    commonBrands: ['Omnigel', 'Volini', 'Volini Gel', 'Moov Gel', 'Fastum'],
    dosageForms: ['Gel', 'Spray'],
    commonStrengths: ['1.16% + 3% + 10% + 5% w/w (30 g)', '1.16% + 3% + 10% + 5% w/w (50 g)'],
    activeIngredients: [
      { name: 'Diclofenac Diethylamine', concentration: '1.16% w/w' },
      { name: 'Linseed Oil', concentration: '3% w/w' },
      { name: 'Methyl Salicylate', concentration: '10% w/w' },
      { name: 'Menthol', concentration: '5% w/w' }
    ],
    compositionText: 'Diclofenac Diethylamine B.P. 1.16% w/w (eq to Diclofenac Sodium 1% w/w) + Virgin Linseed Oil 3% + Methyl Salicylate 10% + Menthol 5%',
    schedule: 'OTC',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Low backache and sciatica pain', 'Neck stiffness and sprains', 'Osteoarthritis joint pain (knees, wrists, fingers)', 'Sports muscle strains and tendonitis'],
      hi: ['कमर दर्द और साइटिका', 'गर्दन की अकड़न व मोच', 'जोड़ों व घुटनों का दर्द (गठिया)', 'मांसपेशियों का खिंचाव'],
      gu: ['કમરનો દુખાવો અને મચકોડ', 'ગરદનની જકડન', 'સાંધા અને ઘૂંટણનો દુખાવો'],
      ta: ['இடுப்பு வலி மற்றும் சுளுக்கு', 'கழுத்து வலி', 'மூட்டு வலி'],
      te: ['నడుము నొప్పి మరియు కండరాల బెణుకు', 'మెడ నొప్పి', 'కీళ్ళ నొప్పులు'],
      ml: ['നടുവേദനയും ഉളുക്കും', 'സന്ധി വേദനയും പേശീവലിവ്'],
      kn: ['ಸೊಂಟ ನೋವು ಮತ್ತು ಮಂಡಿ ನೋವು', 'ಕುತ್ತಿಗೆ ಬಿಗಿತ']
    },
    commonSideEffects: {
      en: ['Mild skin warming or cooling sensation', 'Temporary redness at application site'],
      hi: ['लगाने पर गर्माहट या ठंडक का एहसास'],
      gu: ['ઠંડક કે ગરમીનો અનુભવ'],
      ta: ['லேசான சூடு அல்லது குளிர்ச்சி உணர்வு'],
      te: ['వేడి లేదా చల్లదనం అనుభూతి'],
      ml: ['ചൂടോ തണുപ്പോ അനുഭവപ്പെടൽ'],
      kn: ['ಉಷ್ಣ ಅಥವಾ ತಂಪಾದ ಅನುಭವ']
    },
    warningAlerts: {
      en: 'DO NOT apply on broken skin, cuts, open wounds or near eyes. Wash hands thoroughly after application unless hands are the treatment site.',
      hi: 'कटी-फटी त्वचा या खुले घावों पर न लगाएं। आंखों से दूर रखें। लगाने के बाद हाथ धो लें।',
      gu: 'ખુલ્લા ઘા કે કટ પર ન લગાવવું. આંખોથી દૂર રાખવું.',
      ta: 'காயங்கள் அல்லது வெட்டுக்களில் தடவ வேண்டாம். கண்களில் படக்கூடாது.',
      te: 'గాయాలు లేదా తెగిన చోట్ల రాయవద్దు. కళ్ళకు తగలకుండా చూసుకోండి.',
      ml: 'മുറിവുകളിലോ കണ്ണുകളിലോ പുരട്ടരുത്. ഉപയോഗ ശേഷം കൈ കഴുകുക.',
      kn: 'ತೆರೆದ ಗಾಯಗಳ ಮೇಲೆ ಹಚ್ಚಬೇಡಿ. ಕಣ್ಣುಗಳಿಂದ ದೂರವಿಡಿ.'
    },
    doctorQuestions: ['Can I apply this alongside oral painkiller tablets?'],
    keywords: ['omnigel', 'volini', 'diclofenac', 'pain relief gel', 'cipla', 'back pain', 'joint pain']
  },

  // 41. SILVEREX IONIC / BURNOL (Silver Sulfadiazine + Chlorhexidine)
  {
    id: 'silverex-ionic',
    brandName: 'Silverex Ionic Gel',
    genericName: 'Silver Sulfadiazine + Chlorhexidine Gluconate',
    productCategory: 'gel',
    therapeuticClass: 'Antiseptic & Antimicrobial Burn Care (Superficial Burns & Scalds)',
    manufacturer: 'Cadila Healthcare / Zydus',
    commonBrands: ['Silverex', 'Silverex Ionic', 'Burnol', 'Silvazine'],
    dosageForms: ['Gel', 'Cream'],
    commonStrengths: ['1% + 0.2% w/w (20 g)', '1% + 0.2% w/w (50 g)'],
    activeIngredients: [
      { name: 'Silver Sulfadiazine', concentration: '1% w/w' },
      { name: 'Chlorhexidine Gluconate', concentration: '0.2% w/w' }
    ],
    compositionText: 'Silver Sulfadiazine U.S.P. 1% w/w + Chlorhexidine Gluconate Solution I.P. 0.2% w/w',
    schedule: 'OTC',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Superficial 1st and 2nd degree burn wounds', 'Scalds from hot liquids or steam', 'Infected skin ulcers and minor cuts'],
      hi: ['हल्के और मध्यम जलने के घाव', 'गर्म पानी या भाप से जलना', 'घावों में संक्रमण की रोकथाम'],
      gu: ['દાઝેલા ઘાની સારવાર', 'ગરમ પ્રવાહીથી દાઝવું'],
      ta: ['தீக்காயங்கள் மற்றும் வெந்நீர் காயங்கள்'],
      te: ['కాలిన గాయాలు మరియు వేడి నీటి బొబ్బలు'],
      ml: ['തീപ്പൊള്ളലും നീറ്റലും'],
      kn: ['ಸುಟ್ಟ ಗಾಯಗಳು ಮತ್ತು ಬೊಕ್ಕೆಗಳು']
    },
    commonSideEffects: {
      en: ['Temporary local skin discoloration (grayish tinge due to silver)', 'Mild stinging upon application'],
      hi: ['सिल्वर के कारण त्वचा का हल्का स्लेटी रंग होना', 'हल्की चुभन'],
      gu: ['ચામડીનો રંગ થોડો બદલાવો'],
      ta: ['தோல் நிறம் தற்காலிகமாக மாறுதல்'],
      te: ['చర్మం రంగు మారడం'],
      ml: ['ചർമ്മത്തിന്റെ നിറം മാറ്റം'],
      kn: ['ಚರ್ಮದ ಬಣ್ಣ ತಾತ್ಕಾಲಿಕವಾಗಿ ಬದಲಾಗುವುದು']
    },
    warningAlerts: {
      en: 'DO NOT use in late pregnancy or on premature infants. Seek immediate hospital emergency care for extensive 3rd-degree burns or facial burns.',
      hi: 'गर्भावस्था के अंतिम समय में या नवजात शिशुओं पर उपयोग न करें। गंभीर या बड़े जलने पर तुरंत अस्पताल जाएं।',
      gu: 'ગંભીર દાઝવા પર તાત્કાલિક હોસ્પિટલ પહોંચવું.',
      ta: 'கடுமையான தீக்காயங்களுக்கு உடனடியாக மருத்துவமனை செல்லவும்.',
      te: 'తీవ్రమైన కాలిన గాయాలకు వెంటనే ఆసుపత్రికి వెళ్ళండి.',
      ml: 'ഗുരുതരമായ പൊള്ളലിന് ഉടൻ ആശുപത്രിയിൽ പോകുക.',
      kn: 'ತೀವ್ರ ಸುಟ್ಟ ಗಾಯಗಳಿಗೆ ತಕ್ಷಣ ಆಸ್ಪತ್ರೆಗೆ ಭೇಟಿ ನೀಡಿ.'
    },
    doctorQuestions: ['Should the burn wound be covered with a sterile bandage after applying Silverex?'],
    keywords: ['silverex', 'burnol', 'silver sulfadiazine', 'chlorhexidine', 'burn care', 'antiseptic']
  },

  // 42. T-BACT OINTMENT (Mupirocin)
  {
    id: 't-bact',
    brandName: 'T-Bact Ointment',
    genericName: 'Mupirocin',
    productCategory: 'ointment',
    therapeuticClass: 'Topical Antibacterial Specialist (Staphylococcal Skin Infections & Impetigo)',
    manufacturer: 'GlaxoSmithKline Pharmaceuticals (GSK)',
    commonBrands: ['T-Bact', 'TBact', 'Bactroban', 'Mupirocin Ointment', 'Supirocin'],
    dosageForms: ['Ointment'],
    commonStrengths: ['2% w/w (5 g)', '2% w/w (15 g)'],
    activeIngredients: [
      { name: 'Mupirocin', concentration: '2% w/w' }
    ],
    compositionText: 'Mupirocin I.P. 2.0% w/w in a water-soluble polyethylene glycol base',
    schedule: 'Schedule H',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Impetigo contagiosa (crusted blisters)', 'Folliculitis and recurrent furunculosis (boils)', 'MRSA-colonized minor skin infections'],
      hi: ['इम्पेटिगो (त्वचा पर पपड़ीदार छाले)', 'बालतोड़ और फुंसियां (फॉलिकुलिटिस)', 'संक्रमित त्वचा के घाव'],
      gu: ['ઈમ્પેટીગો અને ચામડીના ફોલ્લા', 'ગુમડાં અને પરુવાળા ઘા'],
      ta: ['பாக்டீரியா கொப்புளங்கள் மற்றும் சீழ் காயங்கள்'],
      te: ['చర్మపు పొక్కులు మరియు చీము గడ్డలు'],
      ml: ['പഴുപ്പുള്ള കുരുക്കളും തൊലിപ്പുറത്തെ അണുബാಧയും'],
      kn: ['ಕೀವು ತುಂಬಿದ ಗುಳ್ಳೆಗಳು ಮತ್ತು ಚರ್ಮದ ಸೋಂಕು']
    },
    commonSideEffects: {
      en: ['Mild local burning or stinging sensation', 'Localized itching or dryness'],
      hi: ['लगाने पर हल्की जलन या खुजली'],
      gu: ['હળવી બળતરા'],
      ta: ['லேசான எரிச்சல்'],
      te: ['తేలికపాటి మంట'],
      ml: ['ചെറിയ പുകച്ചിൽ'],
      kn: ['ಸ್ವಲ್ಪ ಉರಿ']
    },
    warningAlerts: {
      en: 'DO NOT apply to eyes, intranasally, or large open burn surfaces (polyethylene glycol vehicle can cause systemic kidney toxicity if absorbed excessively).',
      hi: 'आंखों या नाक के अंदर न लगाएं। बहुत बड़े खुले घावों पर न लगाएं।',
      gu: 'આંખ કે નાકમાં ન નાખવું.',
      ta: 'கண்கள் அல்லது மூக்கிற்குள் பயன்படுத்த வேண்டாம்.',
      te: 'కళ్ళు లేదా ముక్కు లోపల రాయవద్దు.',
      ml: 'കണ്ണിലോ മൂക്കിലോ ഉപയോഗിക്കരുത്.',
      kn: 'ಕಣ್ಣು ಅಥವಾ ಮೂಗಿನೊಳಗೆ ಬಳಸಬೇಡಿ.'
    },
    doctorQuestions: ['Should this crusted area be washed before applying T-Bact?'],
    keywords: ['tbact', 't-bact', 'mupirocin', 'gsk', 'impetigo', 'bactroban', 'antibiotic ointment']
  },

  // 43. CIPLADINE / BETADINE (Povidone Iodine 5%)
  {
    id: 'cipladine',
    brandName: 'Cipladine Ointment',
    genericName: 'Povidone Iodine',
    productCategory: 'ointment',
    therapeuticClass: 'Broad-Spectrum Microbicide & Antiseptic (Cuts, Wounds, Post-Surgical Dressings)',
    manufacturer: 'Cipla Ltd',
    commonBrands: ['Cipladine', 'Betadine', 'Wokadine', 'Povidone Iodine Ointment'],
    dosageForms: ['Ointment', 'Solution'],
    commonStrengths: ['5% w/w (10 g)', '5% w/w (20 g)', '10% w/w (100 ml)'],
    activeIngredients: [
      { name: 'Povidone Iodine', concentration: '5% w/w' }
    ],
    compositionText: 'Povidone-Iodine I.P. 5.0% w/w (0.5% w/w available Iodine) in a water-soluble base',
    schedule: 'OTC',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Treatment and prevention of infection in cuts, wounds and abrasions', 'Minor burns and scalds', 'Post-operative wound dressing and disinfection'],
      hi: ['कटने, छिलने व घावों में संक्रमण की रोकथाम', 'हल्के जले हुए भाग की सुरक्षा', 'ऑपरेशन के बाद घाव की पट्टी'],
      gu: ['વાગેલા અને છોલાયેલા ઘામાં ચેપ અટકાવવા', 'નાના દાઝેલા ઘા'],
      ta: ['காயங்கள் மற்றும் வெட்டுக்களில் கிருமித்தொற்று தடுப்பு'],
      te: ['గాయాలు మరియు తెగిన చోట్ల ఇన్ఫెక్షన్ నివారణ'],
      ml: ['മുറിവുകളിലെ അണുബാധ തടയാൻ'],
      kn: ['ಗಾಯಗಳು ಮತ್ತು ಕಡಿತಗಳಲ್ಲಿ ಸೋಂಕು ತಡೆಗಟ್ಟಲು']
    },
    commonSideEffects: {
      en: ['Temporary brown skin staining (washes out with water)', 'Mild local irritation in iodine-sensitive individuals'],
      hi: ['त्वचा पर भूरा रंग लगना (धोने से साफ हो जाता है)', 'हल्की जलन'],
      gu: ['ચામડી પર કથ્થઈ ડાઘ'],
      ta: ['தோலில் பழுப்பு நிற கறை'],
      te: ['చర్మంపై గోధుమ రంగు మచ్చలు'],
      ml: ['തവിട്ടുനിറത്തിലുള്ള കറ'],
      kn: ['ಕಂದು ಬಣ್ಣದ ಕಲೆ']
    },
    warningAlerts: {
      en: 'DO NOT use in patients with thyroid disorders or known iodine hypersensitivity. Avoid prolonged application over large wound surfaces.',
      hi: 'थायराइड के रोगी या आयोडीन एलर्जी वाले व्यक्ति इसका उपयोग न करें।',
      gu: 'થાઈરોઈડના દર્દીઓએ વાપરવું નહીં.',
      ta: 'தைராய்டு பிரச்சனை உள்ளவர்கள் தவிர்க்கவும்.',
      te: 'థైరాయిడ్ సమస్య ఉన్నవారు వాడవద్దు.',
      ml: 'തൈറോയ്ഡ് രോഗമുള്ളവർ ഒഴിവാക്കുക.',
      kn: 'ಥೈರಾಯ್ಡ್ ಸಮಸ್ಯೆ ಇರುವವರು ಬಳಸಬೇಡಿ.'
    },
    doctorQuestions: ['Is Cipladine safe to apply directly onto an oozing wound?'],
    keywords: ['cipladine', 'betadine', 'povidone iodine', 'antiseptic ointment', 'cipla', 'wound dressing']
  },

  // 44. BOROLINE ANTISEPTIC AYURVEDIC CREAM
  {
    id: 'boroline',
    brandName: 'Boroline Antiseptic Ayurvedic Cream',
    genericName: 'Boric Acid + Zinc Oxide + Anhydrous Lanolin',
    productCategory: 'cream',
    therapeuticClass: 'Ayurvedic Antiseptic & Skin Protectant (Chapped Lips, Cracked Heels, Cuts)',
    manufacturer: 'G.D. Pharmaceuticals Pvt Ltd',
    commonBrands: ['Boroline', 'Boroplus', 'Boro Antiseptic'],
    dosageForms: ['Cream'],
    commonStrengths: ['20 g', '40 g', '80 g'],
    activeIngredients: [
      { name: 'Boric Acid (Tankan Amla)', concentration: '1% w/w' },
      { name: 'Zinc Oxide (Jasad Bhasma)', concentration: '3% w/w' },
      { name: 'Anhydrous Lanolin', concentration: 'q.s.' }
    ],
    compositionText: 'Boric Acid I.P. 1% + Zinc Oxide I.P. 3% in an Anhydrous Lanolin & Paraffin base',
    schedule: 'OTC',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Severely cracked heels and rough elbows', 'Chapped lips in cold weather', 'Minor cuts, scrapes and dry eczema patches', 'Post-shave soothing'],
      hi: ['फटी एड़ियां और खुरदुरी कोहनी', 'फटे होंठ', 'छोटे कटे-छिले घाव और रूखी त्वचा'],
      gu: ['ફાટેલી એડી અને હોઠ', 'નાના કટ્સ અને સૂકી ત્વચા'],
      ta: ['வெடித்த குதிகால் மற்றும் உதடுகள்', 'சிறு காயங்கள்'],
      te: ['పగిలిన మడమలు మరియు పెదవులు', 'చిన్న గాయాలు'],
      ml: ['വിണ്ടുകീറിയ ഉപ്പൂറ്റിയും ചുണ്ടുകളും'],
      kn: ['ಒಡೆದ ಹಿಮ್ಮಡಿಗಳು ಮತ್ತು ತುಟಿಗಳು']
    },
    commonSideEffects: {
      en: ['Safe formulation; rare mild greasiness on oily skin'],
      hi: ['सुरक्षित आयुर्वेदिक दवा; अत्यंत दुर्लभ तैलीय प्रभाव'],
      gu: ['સલામત આયુર્વેદિક ક્રીમ'],
      ta: ['பாதுகாப்பானது'],
      te: ['సురక్షితమైనది'],
      ml: ['പാർശ്വഫലങ്ങൾ ഇല്ല'],
      kn: ['ಸುರಕ್ಷಿತ']
    },
    warningAlerts: {
      en: 'DO NOT apply into open deep puncture wounds or bleeding animal bites. Clean skin before night application for best healing.',
      hi: 'गहरे खुले घावों या जानवरों के काटने पर न लगाएं। रात को सोने से पहले लगाना सबसे प्रभावी है।',
      gu: 'ઊંડા ખુલ્લા ઘા પર ન લગાવવું.',
      ta: 'ஆழமான காயங்களில் தடவ வேண்டாம்.',
      te: 'లోతైన గాయాలపై రాయవద్దు.',
      ml: 'ആഴത്തിലുള്ള മുറിവുകളിൽ ഉപയോഗിക്കരുത്.',
      kn: 'ಆಳವಾದ ಗಾಯಗಳ ಮೇಲೆ ಹಚ್ಚಬೇಡಿ.'
    },
    doctorQuestions: ['How often can Boroline be applied for severe cracked heels?'],
    keywords: ['boroline', 'boric acid', 'zinc oxide', 'gd pharma', 'cracked heels', 'antiseptic cream']
  },

  // 45. CIPLOX EYE / EAR DROPS (Ciprofloxacin 0.3%)
  {
    id: 'ciplox-drops',
    brandName: 'Ciplox Eye Drops',
    genericName: 'Ciprofloxacin',
    productCategory: 'drops',
    therapeuticClass: 'Fluoroquinolone Antibacterial Ophthalmic & Otic Drops (Conjunctivitis & Ear Infections)',
    manufacturer: 'Cipla Ltd',
    commonBrands: ['Ciplox', 'Ciplox Eye Drops', 'Ciplox Eye/Ear Drops', 'Ciplox Drops', 'Ciprosyn'],
    dosageForms: ['Drops'],
    commonStrengths: ['0.3% w/v (10 ml)'],
    activeIngredients: [
      { name: 'Ciprofloxacin Hydrochloride', concentration: '0.3% w/v' }
    ],
    compositionText: 'Ciprofloxacin Hydrochloride I.P. eq. to Ciprofloxacin 0.3% w/v + Benzalkonium Chloride 0.01% v/v (preservative)',
    schedule: 'Schedule H',
    foodTiming: 'external_use_only',
    indications: {
      en: ['Bacterial conjunctivitis (pink eye)', 'Corneal ulcers', 'Otitis externa (outer ear canal infection)', 'Purulent eye discharge'],
      hi: ['आंख आना (बैक्टीरियल कंजक्टिवाइटिस)', 'आंख में कीचड़ और लालिमा', 'कान का बाहरी संक्रमण (ओटाइटिस)'],
      gu: ['આંખો લાલ થવી અને ચીપડા વળવા', 'કાનનો ચેપ'],
      ta: ['கண் வலி மற்றும் பாக்டீரியா கண் தொற்று', 'காது தொற்று'],
      te: ['కళ్ళు కలక మరియు ఎరుపుదనం', 'చెవి ఇన్ఫెక్షన్'],
      ml: ['കണ്ണ് ചുവക്കലും പഴുപ്പും', 'ചെവിയിലെ അണുബാധ'],
      kn: ['ಕಣ್ಣು ಕೆಂಪಾಗುವುದು ಮತ್ತು ಕೀವು ಬರುವುದು', 'ಕಿವಿ ಸೋಂಕು']
    },
    commonSideEffects: {
      en: ['Transient eye stinging or burning upon instillation', 'Temporary blurred vision for 1-2 minutes', 'White crystalline precipitate on cornea in frequent use'],
      hi: ['डालने पर हल्की चुभन या जलन', '1-2 मिनट के लिए हल्का धुंधला दिखना'],
      gu: ['આંખમાં ટીપું નાખ્યા પછી ક્ષણિક ઝાંખપ'],
      ta: ['தற்காலிக மங்கலான பார்வை'],
      te: ['క్షణికంగా మసకబారడం'],
      ml: ['താൽക്കാലിക മങ്ങൽ'],
      kn: ['ಕ್ಷಣಿಕ ಮಸುಕಾದ ದೃಷ್ಟಿ']
    },
    warningAlerts: {
      en: 'DO NOT touch dropper tip to eye or fingers. Discard bottle 1 month after breaking seal. Remove contact lenses prior to application.',
      hi: 'ड्रॉपर की नोक को आंख या उंगलियों से न छुएं। शीशी खोलने के 1 माह बाद बची हुई दवा फेंक दें। कॉन्टैक्ट लेंस हटाकर डालें।',
      gu: 'ડ્રોપરની અણીને હાથ ન અડાડવો. 1 મહિના પછી બાટલી બદલવી.',
      ta: 'ட்ராப்பர் முனையை தொடக்கூடாது. திறந்த 1 மாதத்திற்குள் பயன்படுத்தவும்.',
      te: 'డ్రాపర్ కొనను తాకవద్దు. తెరిచిన నెల రోజుల తర్వాత వాడవద్దు.',
      ml: 'ഡ്രോപ്പർ അഗ്രത്തിൽ തൊടരുത്. തുറന്ന് 1 മാസത്തിനകം ഉപയോഗിക്കുക.',
      kn: 'ಡ್ರಾಪರ್ ತುದಿಯನ್ನು ಮುಟ್ಟಬೇಡಿ. ತೆರೆದ 1 ತಿಂಗಳ ನಂತರ ಬಳಸಬೇಡಿ.'
    },
    doctorQuestions: ['How many times per day should I instill drops in each eye?'],
    keywords: ['ciplox', 'ciprofloxacin', 'cipla', 'eye drops', 'ear drops', 'conjunctivitis', 'pink eye']
  }
]

const GENERIC_SYMPTOM_WORDS = new Set([
  'sugar', 'fever', 'pain', 'cough', 'cold', 'pressure', 'heart', 'asthma', 'skin', 'rash',
  'relief', 'syrup', 'tablet', 'capsule', 'drop', 'cream', 'gel', 'ointment', 'spray'
])

// Normalization utility
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Searches the curated Indian Pharmaceutical Database for the best matching drug.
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

  // 1. First priority: Exact Brand Name match across all entries
  for (const entry of INDIAN_MEDICINE_DATABASE) {
    const brandClean = normalizeText(entry.brandName)
    if (clean === brandClean || clean.includes(brandClean)) {
      return { match: entry, confidence: 0.96, matchedTerm: entry.brandName }
    }
  }

  // 2. Second priority: Brand aliases
  for (const entry of INDIAN_MEDICINE_DATABASE) {
    for (const cb of entry.commonBrands) {
      const cbClean = normalizeText(cb)
      if (clean === cbClean || (cbClean.length >= 4 && clean.includes(cbClean))) {
        const score = 0.94
        if (score > highestScore) {
          highestScore = score
          bestMatch = entry
          bestTerm = cb
        }
      }
    }
  }

  // If a strong brand alias matched, return immediately
  if (bestMatch && highestScore >= 0.94) {
    return { match: bestMatch, confidence: highestScore, matchedTerm: bestTerm }
  }

  // 3. Third priority: Generic Name, Active Ingredients, and Keywords
  for (const entry of INDIAN_MEDICINE_DATABASE) {
    const genericClean = normalizeText(entry.genericName)
    if (clean.includes(genericClean)) {
      const score = 0.92
      if (score > highestScore) {
        highestScore = score
        bestMatch = entry
        bestTerm = entry.genericName
      }
    }

    if (entry.activeIngredients && entry.activeIngredients.length > 0) {
      for (const ai of entry.activeIngredients) {
        const aiClean = normalizeText(ai.name)
        if (aiClean.length >= 4 && clean.includes(aiClean)) {
          const score = 0.91
          if (score > highestScore) {
            highestScore = score
            bestMatch = entry
            bestTerm = ai.name
          }
        }
      }
    }

    for (const kw of entry.keywords) {
      const kwClean = normalizeText(kw)
      const isGenericWord = GENERIC_SYMPTOM_WORDS.has(kwClean)

      if (clean.includes(kwClean)) {
        const score = isGenericWord ? 0.52 : (kwClean.length >= 5 ? 0.82 : 0.70)
        if (score > highestScore) {
          highestScore = score
          bestMatch = entry
          bestTerm = kw
        }
      } else {
        for (const token of queryTokens) {
          if (token === kwClean && token.length >= 3) {
            const score = isGenericWord ? 0.50 : (token.length >= 5 ? 0.78 : 0.65)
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

/**
 * Returns top-K ranked matching Indian medicines for ambiguous or multi-candidate OCR results.
 */
export function findIndianMedicineCandidates(
  query: string,
  topK = 5
): Array<{ match: IndianMedicineEntry; confidence: number; matchedTerm: string }> {
  const clean = normalizeText(query)
  if (!clean || clean.length < 2) return []

  const queryTokens = clean.split(' ').filter((t) => t.length >= 2)
  const results: Array<{ match: IndianMedicineEntry; confidence: number; matchedTerm: string }> = []

  for (const entry of INDIAN_MEDICINE_DATABASE) {
    let score = 0
    let matched = ''

    const brandClean = normalizeText(entry.brandName)
    const genericClean = normalizeText(entry.genericName)

    if (clean.includes(brandClean)) {
      score = 0.96
      matched = entry.brandName
    } else if (clean.includes(genericClean)) {
      score = 0.92
      matched = entry.genericName
    } else {
      // Check active ingredients
      if (entry.activeIngredients && entry.activeIngredients.length > 0) {
        for (const ai of entry.activeIngredients) {
          const aiClean = normalizeText(ai.name)
          if (aiClean.length >= 4 && clean.includes(aiClean)) {
            score = Math.max(score, 0.90)
            matched = matched || ai.name
          }
        }
      }

      for (const cb of entry.commonBrands) {
        const cbClean = normalizeText(cb)
        if (clean.includes(cbClean)) {
          score = Math.max(score, 0.88)
          matched = matched || cb
        }
      }

      for (const kw of entry.keywords) {
        const kwClean = normalizeText(kw)
        const isGenericWord = GENERIC_SYMPTOM_WORDS.has(kwClean)
        if (clean.includes(kwClean)) {
          score = Math.max(score, isGenericWord ? 0.52 : (kwClean.length >= 5 ? 0.80 : 0.70))
          matched = matched || kw
        } else {
          for (const token of queryTokens) {
            if (token === kwClean && token.length >= 3) {
              score = Math.max(score, isGenericWord ? 0.50 : (token.length >= 5 ? 0.75 : 0.65))
              matched = matched || token
            }
          }
        }
      }
    }

    if (score >= 0.50) {
      results.push({ match: entry, confidence: score, matchedTerm: matched || entry.brandName })
    }
  }

  // Sort descending by confidence
  results.sort((a, b) => b.confidence - a.confidence)
  return results.slice(0, topK)
}
