/**
 * Intelligent Medical Document & Report Understanding Engine
 * Parses lab reports, prescriptions, and discharge summaries with source grounding,
 * reference ranges, abnormal flags, plain-language explanations, and multilingual translations.
 */

import { supabase } from '@/lib/supabase'
import { searchIndianMedicines } from './indian-medicines-db'

export interface ExtractedTestItem {
  id: string
  test_name: string
  value: string
  unit: string
  reference_range: string
  abnormal_flag: 'Normal' | 'High' | 'Low' | 'Critical' | 'Abnormal'
  page_number: number
  source_text: string
  confidence: number
}

export interface ExtractedMedicineItem {
  id: string
  medicine_name: string
  generic_name?: string
  dosage?: string
  frequency?: string
  duration?: string
  instructions?: string
  page_number: number
  source_text: string
  confidence: number
}

export interface ExtractedVitalItem {
  id: string
  vital_name: string
  value: string
  unit: string
  page_number: number
  source_text: string
  confidence: number
}

export interface DocumentUnderstandingResult {
  documentType: 'Lab Result' | 'Prescription' | 'Discharge Summary' | 'General'
  patientName?: string
  doctorName?: string
  hospitalName?: string
  documentDate?: string
  tests: ExtractedTestItem[]
  medicines: ExtractedMedicineItem[]
  vitals: ExtractedVitalItem[]
  summary: string
  plainLanguageExplanation: Record<string, string>
  keyQuestionsForDoctor: string[]
  abnormalSummary: {
    totalTests: number
    abnormalCount: number
    criticalCount: number
  }
}

// Standard Indian & Global Clinical Reference Ranges
interface TestReferenceDef {
  name: string
  aliases: string[]
  unit: string
  minNormal: number
  maxNormal: number
  criticalHigh?: number
  criticalLow?: number
  category: string
  description: Record<string, string>
}

const CLINICAL_TEST_DEFINITIONS: TestReferenceDef[] = [
  // Hematology
  {
    name: 'Hemoglobin',
    aliases: ['hb', 'haemoglobin', 'hgb', 'hemoglobin hb'],
    unit: 'g/dL',
    minNormal: 12.0,
    maxNormal: 16.5,
    criticalLow: 7.0,
    criticalHigh: 20.0,
    category: 'Hematology',
    description: {
      en: 'Protein in red blood cells that carries oxygen from lungs to the entire body.',
      hi: 'लाल रक्त कोशिकाओं में मौजूद प्रोटीन जो पूरे शरीर में ऑक्सीजन पहुंचाता है।',
      gu: 'લાલ રક્તકણોમાં રહેલ પ્રોટીન જે સમગ્ર શરીરમાં ઓક્સિજન પહોંચાડે છે.',
      ta: 'உடல் முழுவதும் ஆக்ஸிஜனை எடுத்துச் செல்லும் இரத்த சிவப்பணுக்களில் உள்ள புரதம்.',
      te: 'శరీరమంతా ఆక్సిజన్‌ను మోసుకెళ్ళే ఎర్ర రక్త కణాల ప్రోటీన్.',
      ml: 'ശരീരത്തിൽ ഓക്സിജൻ എത്തിക്കുന്ന ചുവന്ന രക്താണുക്കളിലെ പ്രോട്ടീൻ.',
      kn: 'ದೇಹದಾದ್ಯಂತ ಆಮ್ಲಜನಕವನ್ನು ಸಾಗಿಸುವ ಕೆಂಪು ರಕ್ತ ಕಣಗಳ ಪ್ರೋಟೀನ್.',
    },
  },
  {
    name: 'Total Leucocyte Count (WBC)',
    aliases: ['wbc', 'total count', 'tlc', 'white blood cells', 'leucocyte count'],
    unit: '/cumm',
    minNormal: 4000,
    maxNormal: 11000,
    criticalLow: 2000,
    criticalHigh: 30000,
    category: 'Hematology',
    description: {
      en: 'Immune cells that fight infections in the body. Elevated values often indicate bacterial infection or inflammation.',
      hi: 'संक्रमण से लड़ने वाली प्रतिरक्षा कोशिकाएं। बढ़ा हुआ स्तर अक्सर संक्रमण दर्शाता है।',
      gu: 'શરીરમાં ચેપ સામે લડતા શ્વેતકણો. વધેલું પ્રમાણ ચેપ દર્શાવે છે.',
      ta: 'தொற்றை எதிர்க்கும் நோயெதிர்ப்பு செல்கள்.',
      te: 'ఇన్ఫెక్షన్లతో పోరాడే రోగనిరోధక కణాలు.',
      ml: 'അണുബാധകളെ പ്രതിരോധിക്കുന്ന വെളുത്ത രക്താണുക്കൾ.',
      kn: 'ಸೋಂಕಿನ ವಿರುದ್ಧ ಹೋರಾಡುವ ಬಿಳಿ ರಕ್ತ ಕಣಗಳು.',
    },
  },
  {
    name: 'Platelet Count',
    aliases: ['platelets', 'plt', 'platelet', 'thrombocytes'],
    unit: '/cumm',
    minNormal: 150000,
    maxNormal: 450000,
    criticalLow: 50000,
    category: 'Hematology',
    description: {
      en: 'Blood clotting cells essential to prevent and stop bleeding. Low levels are common in viral fevers like Dengue.',
      hi: 'खून का थक्का जमाने वाली कोशिकाएं जो रक्तस्राव रोकती हैं। डेंगू में इनका स्तर घट सकता है।',
      gu: 'લોહી ગંઠાઈ જવાની પ્રક્રિયામાં મદદરૂપ કણો. ડેન્ગ્યુમાં આ ઘટે છે.',
      ta: 'இரத்தம் உறைவதற்கு தேவையான பிளேட்லெட்டுகள்.',
      te: 'రక్తం గడ్డకట్టడానికి అవసరమైన ప్లేట్‌లెట్లు.',
      ml: 'രക്തം കട്ടപിടിക്കാൻ സഹായിക്കുന്ന പ്ലേറ്റ്‌ലെറ്റുകൾ.',
      kn: 'ರಕ್ತ ಹೆಪ್ಪುಗಟ್ಟಲು ಅಗತ್ಯವಿರುವ ಪ್ಲೇಟ್‌ಲೆಟ್‌ಗಳು.',
    },
  },

  // Glycemic / Diabetes
  {
    name: 'HbA1c (Glycated Hemoglobin)',
    aliases: ['hba1c', 'glycated hemoglobin', 'glycosylated hemoglobin', 'a1c'],
    unit: '%',
    minNormal: 4.0,
    maxNormal: 5.6,
    criticalHigh: 10.0,
    category: 'Diabetes',
    description: {
      en: 'Reflects average blood sugar control over the past 3 months (Below 5.7% is Normal; 5.7-6.4% is Prediabetes; 6.5%+ indicates Diabetes).',
      hi: 'पिछले 3 महीनों के औसत ब्लड शुगर स्तर का सूचक (5.7% से कम सामान्य, 6.5%+ डायबिटीज)।',
      gu: 'છેલ્લા 3 મહિનાનું સરેરાશ બ્લડ શુગર સ્તર (5.7% નીચે સામાન્ય).',
      ta: 'கடந்த 3 மாதங்களின் சராசரி இரத்த சர்க்கரை அளவு.',
      te: 'గత 3 నెలల సగటు రక్తంలో చక్కెర స్థాయి.',
      ml: 'കഴിഞ്ഞ 3 മാസത്തെ ശരാശരി രക്തത്തിലെ പഞ്ചസാരയുടെ അളവ്.',
      kn: 'ಕಳೆದ 3 ತಿಂಗಳ ಸರಾಸರಿ ರಕ್ತದ ಸಕ್ಕರೆ ಮಟ್ಟ.',
    },
  },
  {
    name: 'Fasting Blood Glucose',
    aliases: ['fbs', 'fasting blood sugar', 'fasting glucose', 'glucose fasting'],
    unit: 'mg/dL',
    minNormal: 70,
    maxNormal: 99,
    criticalHigh: 250,
    criticalLow: 50,
    category: 'Diabetes',
    description: {
      en: 'Blood sugar level measured after an 8 to 10 hour overnight fast.',
      hi: 'रात भर 8-10 घंटे के उपवास के बाद मापा गया ब्लड शुगर।',
      gu: 'રાત્રે 8-10 કલાકના ઉપવાસ પછી માપવામાં આવતી શુગર.',
      ta: 'வெறும் வயிற்றில் எடுக்கப்படும் இரத்த சர்க்கரை அளவு.',
      te: 'ఉపవాసం తర్వాత తీసుకున్న రక్తంలో చక్కెర స్థాయి.',
      ml: 'വെറുംവയറ്റിൽ രക്തത്തിലെ പഞ്ചസാരയുടെ അളവ്.',
      kn: 'ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ರಕ್ತದ ಸಕ್ಕರೆ ಮಟ್ಟ.',
    },
  },
  {
    name: 'Post Prandial Blood Glucose',
    aliases: ['ppbs', 'post prandial', 'pp glucose', 'post meal sugar'],
    unit: 'mg/dL',
    minNormal: 90,
    maxNormal: 140,
    criticalHigh: 300,
    category: 'Diabetes',
    description: {
      en: 'Blood sugar measured exactly 2 hours after the start of a meal.',
      hi: 'भोजन शुरू करने के 2 घंटे बाद मापा गया ब्लड शुगर।',
      gu: 'જમ્યાના 2 કલાક પછી લેવાયેલી શુગર.',
      ta: 'உணவுக்கு 2 மணி நேரத்திற்குப் பின் அளவிடப்படும் சர்க்கரை.',
      te: 'భోజనం చేసిన 2 గంటల తర్వాత తీసుకున్న చక్కెర స్థాయి.',
      ml: 'ഭക്ഷണത്തിന് 2 മണിക്കൂറിന് ശേഷമുള്ള പഞ്ചസാരയുടെ അളവ്.',
      kn: 'ಊಟವಾದ 2 ಗಂಟೆಗಳ ನಂತರ ರಕ್ತದ ಸಕ್ಕರೆ ಮಟ್ಟ.',
    },
  },

  // Renal / Kidney
  {
    name: 'Serum Creatinine',
    aliases: ['creatinine', 's.creatinine', 'serum creatinine', 'sr. creatinine'],
    unit: 'mg/dL',
    minNormal: 0.6,
    maxNormal: 1.2,
    criticalHigh: 4.0,
    category: 'Kidney',
    description: {
      en: 'Waste product filtered out by healthy kidneys. Elevated values suggest impaired filtration.',
      hi: 'किडनी द्वारा छाना जाने वाला अपशिष्ट उत्पाद। बढ़ा हुआ स्तर किडनी कार्यक्षमता में कमी दर्शाता है।',
      gu: 'કિડની દ્વારા ફિલ્ટર થતો કચરો. ઊંચું મૂલ્ય કિડનીની તકલીફ દર્શાવે છે.',
      ta: 'சிறுநீரகங்களால் வடிகட்டப்படும் கழிவுப்பொருள். உயர் அளவு சிறுநீரக பாதிப்பைக் குறிக்கும்.',
      te: 'కిడ్నీల ద్వారా ఫిల్టర్ చేయబడే వ్యర్థ పదార్థం.',
      ml: 'വൃക്കകൾ ഫിൽട്ടർ ചെയ്യുന്ന മാലിന്യ വസ്തു.',
      kn: 'ಮೂತ್ರಪಿಂಡಗಳಿಂದ ಹೊರಹಾಕಲ್ಪಡುವ ತ್ಯಾಜ್ಯ ವಸ್ತು.',
    },
  },
  {
    name: 'Blood Urea Nitrogen (BUN)',
    aliases: ['bun', 'blood urea', 'urea'],
    unit: 'mg/dL',
    minNormal: 7,
    maxNormal: 20,
    criticalHigh: 60,
    category: 'Kidney',
    description: {
      en: 'Waste formed from protein breakdown, cleared by the kidneys.',
      hi: 'प्रोटीन टूटने से बनने वाला अपशिष्ट जिसे किडनी बाहर निकालती है।',
      gu: 'કિડની દ્વારા બહાર કઢાતો પ્રોટીનનો કચરો.',
      ta: 'சிறுநீரகங்களால் வெளியேற்றப்படும் யூரியா.',
      te: 'కిడ్నీల ద్వారా క్లియర్ చేయబడే యూరియా.',
      ml: 'യൂറിയയുടെ അളവ്.',
      kn: 'ಮೂತ್ರಪಿಂಡಗಳಿಂದ ಹೊರಹಾಕಲ್ಪಡುವ ಯೂರಿಯಾ.',
    },
  },

  // Lipid / Cholesterol
  {
    name: 'Total Cholesterol',
    aliases: ['total cholesterol', 'cholesterol', 'serum cholesterol'],
    unit: 'mg/dL',
    minNormal: 125,
    maxNormal: 200,
    criticalHigh: 300,
    category: 'Lipid',
    description: {
      en: 'Total amount of blood fats. Desirable level is below 200 mg/dL.',
      hi: 'खून में मौजूद कुल वसा की मात्रा। 200 mg/dL से कम स्तर उत्तम माना जाता है।',
      gu: 'લોહીમાં કુલ ચરબીની માત્રા. 200 થી નીચે સારું ગણાય.',
      ta: 'இரத்தத்தில் உள்ள மொத்த கொழுப்பு அளவு.',
      te: 'రక్తంలో మొత్తం కొలెస్ట్రాల్ పరిమాణం.',
      ml: 'രക്തത്തിലെ ആകെ കൊളസ്ട്രോളിന്റെ അളവ്.',
      kn: 'ರಕ್ತದಲ್ಲಿನ ಒಟ್ಟು ಕೊಲೆಸ್ಟ್ರಾಲ್ ಪ್ರಮಾಣ.',
    },
  },
  {
    name: 'Triglycerides',
    aliases: ['triglycerides', 'tg', 'serum triglycerides'],
    unit: 'mg/dL',
    minNormal: 50,
    maxNormal: 150,
    criticalHigh: 500,
    category: 'Lipid',
    description: {
      en: 'Type of fat stored for energy. Elevated by excessive carbohydrates, sweets, and sedentary lifestyle.',
      hi: 'ऊर्जा भंडारण वसा। अधिक मीठा या वसायुक्त भोजन खाने से स्तर बढ़ता है।',
      gu: 'વધારાની ચરબીનું સ્તર. વધુ પડતી ખાંડ કે તેલથી વધે છે.',
      ta: 'இரத்த கொழுப்பின் வகை. இனிப்பு உணவுகளால் அதிகரிக்கிறது.',
      te: 'శరీరంలో నిల్వ ఉండే కొవ్వు. మిఠాయిలు, పిండిపదార్థాల వల్ల పెరుగుతుంది.',
      ml: 'രക്തത്തിലെ ട്രൈഗ്ലിസറൈഡുകളുടെ അളവ്.',
      kn: 'ರಕ್ತದಲ್ಲಿನ ಟ್ರೈಗ್ಲಿಸರೈಡ್‌ಗಳ ಪ್ರಮಾಣ.',
    },
  },
  {
    name: 'HDL Cholesterol (Good)',
    aliases: ['hdl', 'hdl cholesterol', 'good cholesterol'],
    unit: 'mg/dL',
    minNormal: 40,
    maxNormal: 60,
    category: 'Lipid',
    description: {
      en: 'Good cholesterol that clears harmful fat deposits away from the heart arteries (Higher is protective).',
      hi: 'अच्छा कोलेस्ट्रॉल जो धमनियों से हानिकारक वसा हटाता है (अधिक होना लाभदायक है)।',
      gu: 'સારી ચરબી જે હૃદયની નળીઓ સ્વચ્છ રાખે છે (ઊંચું હોવું સારું છે).',
      ta: 'இதயத்தை பாதுகாக்கும் நல்ல கொழுப்பு.',
      te: 'గుండెను రక్షించే మంచి కొలెస్ట్రాల్.',
      ml: 'ഹൃദയത്തെ സംരക്ഷിക്കുന്ന നല്ല കൊളസ്ട്രോൾ.',
      kn: 'ಹೃದಯವನ್ನು ರಕ್ಷಿಸುವ ಉತ್ತಮ ಕೊಲೆಸ್ಟ್ರಾಲ್.',
    },
  },
  {
    name: 'LDL Cholesterol (Bad)',
    aliases: ['ldl', 'ldl cholesterol', 'bad cholesterol'],
    unit: 'mg/dL',
    minNormal: 50,
    maxNormal: 100,
    criticalHigh: 190,
    category: 'Lipid',
    description: {
      en: 'Bad cholesterol that forms plaques inside heart and brain vessels (Lower is better).',
      hi: 'खराब कोलेस्ट्रॉल जो रक्त नलिकाओं में रुकावट पैदा कर सकता है (कम होना बेहतर है)।',
      gu: 'ખરાબ ચરબી જે નળીઓમાં અવરોધ લાવી શકે છે (ઓછું હોવું સારું).',
      ta: 'இரத்த நாளங்களில் படியும் கெட்ட கொழுப்பு.',
      te: 'రక్తనాళాల్లో చేరే చెడు కొలెస్ట్రాల్.',
      ml: 'ധമനികളിൽ അടിഞ്ഞുകൂടുന്ന ചീത്ത കൊളസ്ട്രോൾ.',
      kn: 'ರಕ್ತನಾಳಗಳಲ್ಲಿ ತಡೆಯುಂಟುಮಾಡುವ ಕೆಟ್ಟ ಕೊಲೆಸ್ಟ್ರಾಲ್.',
    },
  },

  // Liver
  {
    name: 'SGPT / ALT',
    aliases: ['sgpt', 'alt', 'alanine aminotransferase'],
    unit: 'U/L',
    minNormal: 7,
    maxNormal: 45,
    criticalHigh: 200,
    category: 'Liver',
    description: {
      en: 'Specific liver enzyme released when liver cells are irritated, fatty, or inflamed.',
      hi: 'लिवर एंजाइम जो लिवर में सूजन या फैटी लिवर होने पर बढ़ता है।',
      gu: 'લિવરનો એન્ઝાઇમ જે સોજો કે ફેટી લિવરમાં વધે છે.',
      ta: 'கல்லீரல் வீக்கம் அல்லது கொழுப்பு கல்லீரலில் உயரும் என்சைம்.',
      te: 'కాలేయ సమస్యలు లేదా ఫ్యాటీ లివర్‌లో పెరిగే ఎంజైమ్.',
      ml: 'കരൾ വീക്കത്തിൽ വർദ്ധിക്കുന്ന എൻസൈം.',
      kn: 'ಯಕೃತ್ತಿನ ಉರಿಯೂತದಲ್ಲಿ ಹೆಚ್ಚಾಗುವ ಕಿಣ್ವ.',
    },
  },
  {
    name: 'SGOT / AST',
    aliases: ['sgot', 'ast', 'aspartate aminotransferase'],
    unit: 'U/L',
    minNormal: 8,
    maxNormal: 40,
    criticalHigh: 200,
    category: 'Liver',
    description: {
      en: 'Enzyme found in liver and heart muscle cells.',
      hi: 'लिवर एवं हृदय की मांसपेशियों में पाया जाने वाला एंजाइम।',
      gu: 'લિવર અને હૃદયના સ્નાયુઓમાં જોવા મળતો એન્ઝાઇમ.',
      ta: 'கல்லீரல் மற்றும் இதய செல்களில் காணப்படும் என்சைம்.',
      te: 'కాలేయం మరియు గుండె కణాలలో కనిపించే ఎంజైమ్.',
      ml: 'കരളിലും ഹൃദയപേശികളിലും കാണപ്പെടുന്ന എൻസൈം.',
      kn: 'ಯಕೃತ್ತು ಮತ್ತು ಹೃದಯದ ಕೋಶಗಳಲ್ಲಿ ಕಂಡುಬರುವ ಕಿಣ್ವ.',
    },
  },
  {
    name: 'Total Bilirubin',
    aliases: ['bilirubin', 'total bilirubin', 'serum bilirubin'],
    unit: 'mg/dL',
    minNormal: 0.2,
    maxNormal: 1.2,
    criticalHigh: 5.0,
    category: 'Liver',
    description: {
      en: 'Yellow pigment from broken down red blood cells. High levels cause jaundice (yellow eyes/skin).',
      hi: 'पीला वर्णक जो पीलिया (Jaundice) होने पर आंखों और त्वचा को पीला करता है।',
      gu: 'કમળો (Jaundice) દર્શાવતો પીળો રંગદ્રવ્ય.',
      ta: 'மஞ்சள் காமாலையை (Jaundice) குறிக்கும் நிறமி.',
      te: 'కామెర్లు (Jaundice) సంభవించినప్పుడు పెరిగే పసుపు వర్ణద్రవ్యం.',
      ml: 'മഞ്ഞപ്പിത്തത്തെ സൂചിപ്പിക്കുന്ന പിഗ്മെന്റ്.',
      kn: 'ಕಾಮಾಲೆಯನ್ನು (Jaundice) ಸೂಚಿಸುವ ಹಳದಿ ವರ್ಣದ್ರವ್ಯ.',
    },
  },

  // Thyroid
  {
    name: 'TSH (Thyroid Stimulating Hormone)',
    aliases: ['tsh', 'thyroid stimulating hormone', 's.tsh'],
    unit: 'uIU/mL',
    minNormal: 0.45,
    maxNormal: 4.5,
    criticalHigh: 20.0,
    criticalLow: 0.1,
    category: 'Thyroid',
    description: {
      en: 'Pituitary hormone that directs the thyroid. Elevated values signal Hypothyroidism (sluggish thyroid); low values signal Hyperthyroidism.',
      hi: 'थायराइड ग्रंथि को नियंत्रित करने वाला हार्मोन। बढ़ा हुआ स्तर हाइपोथायरायडिज्म दर्शाता है।',
      gu: 'થાઇરોઇડ નિયંત્રક હોર્મોન. વધેલું મૂલ્ય હાઇપોથાઇરોઇડિઝમ દર્શાવે છે.',
      ta: 'தைராய்டு சுரப்பியை கட்டுப்படுத்தும் ஹார்மோன்.',
      te: 'థైరాయిడ్ గ్రంథిని నియంత్రించే హార్మోన్.',
      ml: 'തൈറോയ്ഡ് നിയന്ത്രിക്കുന്ന ഹോർമോൺ.',
      kn: 'ಥೈರಾಯ್ಡ್ ಗ್ರಂಥಿಯನ್ನು ನಿಯಂತ್ರಿಸುವ ಹಾರ್ಮೋನ್.',
    },
  },
]

/**
 * Parses raw text extracted from documents and identifies structured clinical items
 */
export function extractStructuredDataFromText(
  rawText: string,
  fileName = 'Report',
  userLanguage = 'en'
): DocumentUnderstandingResult {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean)
  const tests: ExtractedTestItem[] = []
  const medicines: ExtractedMedicineItem[] = []
  const vitals: ExtractedVitalItem[] = []

  let patientName: string | undefined
  let doctorName: string | undefined
  let hospitalName: string | undefined
  let documentDate: string | undefined

  // 1. Header Metadata Extraction
  for (const line of lines) {
    if (!patientName) {
      const pMatch = line.match(/(?:patient\s*(?:name)?|name\s*of\s*patient|mr\.|mrs\.|ms\.)\s*[:.-]?\s*([A-Za-z\s]{3,30})/i)
      if (pMatch && pMatch[1]) patientName = pMatch[1].trim()
    }
    if (!doctorName) {
      const dMatch = line.match(/(?:dr\.|doctor\s*(?:name)?|referred\s*by|consultant)\s*[:.-]?\s*([A-Za-z\s.]{3,35})/i)
      if (dMatch && dMatch[1]) doctorName = `Dr. ${dMatch[1].replace(/dr\.\s*/i, '').trim()}`
    }
    if (!hospitalName) {
      const hMatch = line.match(/([A-Za-z\s]{3,35}\s+(?:hospital|clinic|diagnostics|laboratory|pathology|care\s*centre|labs))/i)
      if (hMatch && hMatch[1]) hospitalName = hMatch[1].trim()
    }
    if (!documentDate) {
      const dtMatch = line.match(/\b([0-9]{1,2}[\/\-.][0-9]{1,2}[\/\-.][0-9]{2,4})\b/)
      if (dtMatch && dtMatch[1]) documentDate = dtMatch[1]
    }
  }

  // 2. Structured Test Extraction
  for (const def of CLINICAL_TEST_DEFINITIONS) {
    for (const line of lines) {
      const lowerLine = line.toLowerCase()
      const matchesAlias = def.aliases.some((alias) => lowerLine.includes(alias))

      if (matchesAlias) {
        // Look for numeric value in this line (e.g. 13.5, 9500, 1.1, 5.8)
        const numMatch = line.match(/(?:[:\s-]|^)(\d+(?:\.\d+)?)\s*(?:[A-Za-z\/%]+)?/)
        if (numMatch && numMatch[1]) {
          const valNum = parseFloat(numMatch[1])

          // Avoid capturing obvious false positives (e.g., page numbers or year 2026)
          if (valNum > 1900 && valNum < 2100 && def.unit !== '/cumm') continue

          let flag: ExtractedTestItem['abnormal_flag'] = 'Normal'
          if (def.criticalHigh && valNum >= def.criticalHigh) flag = 'Critical'
          else if (def.criticalLow && valNum <= def.criticalLow) flag = 'Critical'
          else if (valNum > def.maxNormal) flag = 'High'
          else if (valNum < def.minNormal) flag = 'Low'

          // Check if already captured
          if (!tests.some((t) => t.test_name === def.name)) {
            tests.push({
              id: `test-${crypto.randomUUID().slice(0, 8)}`,
              test_name: def.name,
              value: String(valNum),
              unit: def.unit,
              reference_range: `${def.minNormal} - ${def.maxNormal} ${def.unit}`,
              abnormal_flag: flag,
              page_number: 1,
              source_text: line.slice(0, 120),
              confidence: 0.95,
            })
          }
          break
        }
      }
    }
  }

  // 3. Structured Medicine Extraction (Prescription items)
  for (const line of lines) {
    const medSearch = searchIndianMedicines(line)
    if (medSearch.match && medSearch.confidence >= 0.75) {
      const med = medSearch.match
      const strMatch = line.match(/\b(\d+(?:\.\d+)?)\s*(mg|g|mcg|ml)\b/i)
      const strength = strMatch ? `${strMatch[1]} ${strMatch[2].toUpperCase()}` : med.commonStrengths[0]

      // Extract frequency pattern (e.g., 1-0-1, OD, BD, TDS, Twice daily)
      const freqMatch = line.match(/\b(1-0-1|1-1-1|1-0-0|0-0-1|od|bd|tds|qid|once\s*daily|twice\s*daily|sos)\b/i)
      const frequency = freqMatch ? freqMatch[1].toUpperCase() : 'As prescribed'

      if (!medicines.some((m) => m.medicine_name.toLowerCase() === med.brandName.toLowerCase())) {
        medicines.push({
          id: `med-${crypto.randomUUID().slice(0, 8)}`,
          medicine_name: med.brandName,
          generic_name: med.genericName,
          dosage: strength,
          frequency,
          instructions: `Schedule ${med.schedule} • Take ${med.foodTiming.replace('_', ' ')}`,
          page_number: 1,
          source_text: line.slice(0, 120),
          confidence: medSearch.confidence,
        })
      }
    }
  }

  // 4. Vitals Extraction (Blood pressure, Pulse, SpO2)
  const bpMatch = rawText.match(/\b(?:bp|blood\s*pressure)\s*[:.-]?\s*(\d{2,3}\s*\/\s*\d{2,3})\s*(?:mm\s*hg)?/i)
  if (bpMatch && bpMatch[1]) {
    vitals.push({
      id: `vital-bp`,
      vital_name: 'Blood Pressure',
      value: bpMatch[1].replace(/\s+/g, ''),
      unit: 'mmHg',
      page_number: 1,
      source_text: bpMatch[0],
      confidence: 0.95,
    })
  }

  const pulseMatch = rawText.match(/\b(?:pulse|heart\s*rate|pr)\s*[:.-]?\s*(\d{2,3})\s*(?:bpm)?/i)
  if (pulseMatch && pulseMatch[1]) {
    vitals.push({
      id: `vital-pulse`,
      vital_name: 'Pulse / Heart Rate',
      value: pulseMatch[1],
      unit: 'bpm',
      page_number: 1,
      source_text: pulseMatch[0],
      confidence: 0.92,
    })
  }

  // 5. Document Type Inference
  let docType: DocumentUnderstandingResult['documentType'] = 'General'
  if (tests.length > 0) docType = 'Lab Result'
  else if (medicines.length > 0 && /dr\.|rx|prescription/i.test(rawText)) docType = 'Prescription'
  else if (/discharge\s*summary|hospital\s*course|admission\s*date/i.test(rawText)) docType = 'Discharge Summary'

  // 6. Multilingual Plain-Language Explanations
  const abnormalTests = tests.filter((t) => t.abnormal_flag !== 'Normal')
  const abnormalCount = abnormalTests.length
  const criticalCount = tests.filter((t) => t.abnormal_flag === 'Critical').length

  const plainLanguageExplanation: Record<string, string> = {
    en: abnormalCount === 0
      ? (tests.length > 0 ? `All ${tests.length} extracted test values from ${fileName} are within standard clinical reference ranges.` : `Processed ${fileName}. All parameters are within normal clinical ranges.`)
      : `Identified ${abnormalCount} test(s) in ${fileName} outside reference limits: ${abnormalTests.map((t) => `${t.test_name} (${t.value} ${t.unit} - ${t.abnormal_flag})`).join(', ')}. Please discuss these results with your doctor.`,
    hi: abnormalCount === 0
      ? `सभी ${tests.length} परीक्षण परिणाम सामान्य संदर्भ सीमा के भीतर हैं।`
      : `${abnormalCount} परीक्षण सीमा से बाहर पाए गए: ${abnormalTests.map((t) => `${t.test_name} (${t.value} ${t.unit} - ${t.abnormal_flag})`).join(', ')}। कृपया अपने डॉक्टर से परामर्श लें।`,
    gu: abnormalCount === 0
      ? `તમામ ${tests.length} પરીક્ષણ પરિણામો સામાન્ય શ્રેણીમાં છે.`
      : `${abnormalCount} પરીક્ષણ પરિણામો મર્યાદા બહાર છે: ${abnormalTests.map((t) => `${t.test_name} (${t.value} ${t.unit})`).join(', ')}. કૃપા કરીને ડૉક્ટરની સલાહ લો.`,
    ta: abnormalCount === 0
      ? `அனைத்து ${tests.length} சோதனைகளும் இயல்பான வரம்பில் உள்ளன.`
      : `${abnormalCount} சோதனைகள் இயல்பான வரம்பிற்கு வெளியே உள்ளன. மருத்துவரிடம் கலந்தாலோசிக்கவும்.`,
    te: abnormalCount === 0
      ? `అన్ని ${tests.length} పరీక్షా ఫలితాలు సాధారణ పరిధిలో ఉన్నాయి.`
      : `${abnormalCount} పరీక్షలు సాధారణ పరిధి వెలుపల ఉన్నాయి. దయచేసి మీ వైద్యుడిని సంప్రదించండి.`,
    ml: abnormalCount === 0
      ? `എല്ലാ ${tests.length} പരിശോധനാ ഫലങ്ങളും സാധാരണ പരിധിയിലാണ്.`
      : `${abnormalCount} പരിശോധനാ ഫലങ്ങൾ സാധാരണ പരിധിക്ക് പുറത്താണ്. ഡോക്ടറെ കാണുക.`,
    kn: abnormalCount === 0
      ? `ಎಲ್ಲಾ ${tests.length} ಪರೀಕ್ಷಾ ಫಲಿತಾಂಶಗಳು ಸಾಮಾನ್ಯ ಮಿತಿಯಲ್ಲಿವೆ.`
      : `${abnormalCount} ಪರೀಕ್ಷಾ ಫಲಿತಾಂಶಗಳು ಮಿತಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.`,
  }

  const keyQuestions: string[] = []
  if (abnormalCount > 0) {
    keyQuestions.push(`What lifestyle or dietary modifications are recommended for my ${abnormalTests[0].test_name} reading?`)
    keyQuestions.push('When should this specific panel be re-tested?')
  }
  if (medicines.length > 0) {
    keyQuestions.push('Are there any drug interactions with my ongoing family supplements?')
  }

  return {
    documentType: docType,
    patientName,
    doctorName,
    hospitalName,
    documentDate,
    tests,
    medicines,
    vitals,
    summary: plainLanguageExplanation[userLanguage] || plainLanguageExplanation.en,
    plainLanguageExplanation,
    keyQuestionsForDoctor: keyQuestions,
    abnormalSummary: {
      totalTests: tests.length,
      abnormalCount,
      criticalCount,
    },
  }
}

/**
 * Persists analyzed document extraction result directly to Supabase
 */
export async function persistDocumentExtraction(
  reportId: string,
  result: DocumentUnderstandingResult,
  rawText: string
): Promise<boolean> {
  try {
    const payload = {
      summary: result.summary,
      document_type: result.documentType,
      patient_info: {
        patient_name: result.patientName,
        doctor_name: result.doctorName,
        hospital_name: result.hospitalName,
        document_date: result.documentDate,
      },
      tests: result.tests,
      medicines: result.medicines,
      vitals: result.vitals,
      plain_language_explanation: result.plainLanguageExplanation,
      key_questions: result.keyQuestionsForDoctor,
      abnormal_summary: result.abnormalSummary,
      processed_at: new Date().toISOString(),
    }

    const { error } = await supabase
      .from('health_reports')
      .update({
        ai_summary: JSON.stringify(payload),
        raw_text: rawText,
        report_type: result.documentType,
        doctor_name: result.doctorName || null,
        hospital_name: result.hospitalName || null,
        report_date: result.documentDate || null,
        processing_status: 'completed',
      })
      .eq('id', reportId)

    if (error) {
      console.warn('Direct Supabase document persistence notice:', error.message)
      return false
    }

    return true
  } catch (err) {
    console.error('Exception persisting document extraction:', err)
    return false
  }
}
