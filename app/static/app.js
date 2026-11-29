/* Sahayika — Voice-First Field Assistant Frontend (Zero Build Step, Vanilla JS) */

(function () {
  "use strict";

  const I18N = {
    "en-IN": {
      pageTitleWorker: "Morning Due List & Voice Visit",
      pageSubtitleWorker: "Tap a mother or child, press the mic, and speak a 5-second visit note.",
      pageTitleSupervisor: "Supervisor & Health Officer Dashboard",
      pageSubtitleSupervisor: "Inspect raw spoken transcripts, verify records, complete 48-hour follow-ups, and export CSV.",
      supervisorModeBtn: "Supervisor Mode",
      workerModeBtn: "Field Worker",
      demoPanelBtn: "Demo Panel",
      settingsBtn: "Settings & AI",
      demoHeading: "Simulated Voice Notes (No Microphone Required)",
      demoDesc: "One-tap sample utterances in Kannada, Hindi, and English to test extraction, plausibility checks, and danger-sign alerts.",
      morningDueList: "Morning Due List",
      addBeneficiary: "Add",
      readScheduleAloud: "Read my schedule aloud",
      speakVisitNote: "Speak Visit Note",
      resetVisit: "Reset",
      tapToSpeak: "Tap to Speak",
      listeningStop: "Listening… Tap to Stop",
      readyToListen: "Ready · Speak in Kannada, Hindi, or English",
      listeningNow: "Listening now… speak your visit note",
      durationLabel: "Duration:",
      spokenTranscript: "Spoken Transcript",
      transcriptPlaceholder: "Your spoken visit note will appear here automatically…",
      dangerSignDetected: "Danger Sign Detected — Immediate Action Needed",
      speakAlert: "Speak Alert",
      autoFollowupNote: "Saving this visit will automatically schedule a 48-hour high-risk follow-up on your Morning Due List.",
      plausibilityTitle: "Unlikely Number Detected — Please Check Before Saving",
      respeakValue: "Re-speak Value by Voice",
      extractedDetails: "Extracted Visit Details",
      fieldBeneficiary: "Beneficiary",
      fieldVisitType: "Visit Type",
      fieldBP: "Blood Pressure",
      fieldHb: "Hemoglobin",
      fieldWeight: "Weight",
      fieldGestation: "Pregnancy Month",
      fieldSymptoms: "Symptoms & Observations",
      fieldInterventions: "Vaccines & Supplements Given",
      voiceReadback: "Voice Readback Confirmation",
      readAloud: "Read Aloud",
      sayYesOrNo: "Voice Yes / No",
      consentLabel: "Beneficiary consent confirmed",
      consentSub: "Mother or guardian gave verbal permission to record this visit. Timestamp is saved automatically.",
      yesSave: "Yes, Save Visit",
      noRerecord: "No, Re-record",
      kpiAvgTime: "Avg Time to Record",
      kpiSameDay: "Same-Day Recording",
      kpiFollowup48h: "48h High-Risk Follow-Up",
      kpiAccuracy: "Record Accuracy",
      exportCsv: "Export CSV",
      addBeneficiaryTitle: "Add New Beneficiary",
      footerDisclaimer: "Prototype. Records and flags only — does not diagnose, does not replace a doctor, and is not connected to official government systems.",
      statusFollowup: "48h High-Risk Follow-Up",
      statusOverdue: "Overdue Vaccine",
      statusDue: "Due Today",
      statusDone: "Visited Today",
      savedSuccess: "Visit saved with consent timestamp.",
      savedHighRisk: "Visit saved. 48-hour high-risk follow-up added to Morning Due List.",
      consentRequired: "Please confirm beneficiary consent before saving.",
    },
    "hi-IN": {
      pageTitleWorker: "सुबह की विजिट सूची और वॉइस नोट",
      pageSubtitleWorker: "माता या बच्चे को चुनें, माइक दबाएं और 5 सेकंड में विजिट नोट बोलें।",
      pageTitleSupervisor: "सुपरवाइजर और स्वास्थ्य अधिकारी डैशबोर्ड",
      pageSubtitleSupervisor: "बोले गए ट्रांसक्रिप्ट जांचें, रिकॉर्ड सत्यापित करें, 48-घंटे का फॉलो-अप पूरा करें और CSV डाउनलोड करें।",
      supervisorModeBtn: "सुपरवाइजर मोड",
      workerModeBtn: "आशा वर्कर मोड",
      demoPanelBtn: "डेमो पैनल",
      settingsBtn: "सेटिंग्स और AI",
      demoHeading: "सिम्युलेटेड वॉइस नोट्स (बिना माइक के जांचें)",
      demoDesc: "कन्नड़, हिंदी और अंग्रेज़ी में एक-क्लिक सैंपल वॉइस नोट्स से पूरा फ्लो जांचें।",
      morningDueList: "सुबह की बकाया सूची",
      addBeneficiary: "जोड़ें",
      readScheduleAloud: "मेरा आज का शेड्यूल पढ़कर सुनाएं",
      speakVisitNote: "विजिट नोट बोलें",
      resetVisit: "रीसेट",
      tapToSpeak: "बोलने के लिए दबाएं",
      listeningStop: "सुन रहे हैं… रोकने के लिए दबाएं",
      readyToListen: "तैयार · कन्नड़, हिंदी या अंग्रेज़ी में बोलें",
      listeningNow: "सुन रहे हैं… अपना विजिट नोट बोलें",
      durationLabel: "समय:",
      spokenTranscript: "बोला गया नोट",
      transcriptPlaceholder: "आपका बोला गया विजिट नोट यहां दिखाई देगा…",
      dangerSignDetected: "खतरे का संकेत मिला — तुरंत कार्रवाई आवश्यक",
      speakAlert: "अलर्ट सुनाएं",
      autoFollowupNote: "इस विजिट को सेव करने पर सुबह की सूची में 48 घंटे का हाई-रिस्क फॉलो-अप अपने आप जुड़ जाएगा।",
      plausibilityTitle: "असंभव संख्या मिली — सेव करने से पहले जांचें",
      respeakValue: "केवल यह मान दोबारा बोलें",
      extractedDetails: "निकाला गया विजिट फॉर्म",
      fieldBeneficiary: "लाभार्थी",
      fieldVisitType: "विजिट प्रकार",
      fieldBP: "ब्लड प्रेशर",
      fieldHb: "हीमोग्लोबिन",
      fieldWeight: "वजन",
      fieldGestation: "गर्भावस्था माह",
      fieldSymptoms: "लक्षण और संकेत",
      fieldInterventions: "दी गई दवा / टीका",
      voiceReadback: "वॉइस रीडबैक पुष्टि",
      readAloud: "पढ़कर सुनाएं",
      sayYesOrNo: "हां / नहीं बोलें",
      consentLabel: "लाभार्थी की सहमति प्राप्त हुई",
      consentSub: "माता या अभिभावक ने इस विजिट को दर्ज करने की मौखिक अनुमति दी है।",
      yesSave: "हां, सेव करें",
      noRerecord: "नहीं, फिर से बोलें",
      kpiAvgTime: "औसत रिकॉर्डिंग समय",
      kpiSameDay: "उसी दिन रिकॉर्डिंग",
      kpiFollowup48h: "48 घंटे हाई-रिस्क फॉलो-अप",
      kpiAccuracy: "रिकॉर्ड सटीकता",
      exportCsv: "CSV डाउनलोड करें",
      addBeneficiaryTitle: "नया लाभार्थी जोड़ें",
      footerDisclaimer: "प्रोटोटाइप। केवल रिकॉर्ड और संकेत करता है — निदान नहीं करता, डॉक्टर का विकल्प नहीं है, और सरकारी सिस्टम से जुड़ा नहीं है।",
      statusFollowup: "48 घंटे हाई-रिस्क फॉलो-अप",
      statusOverdue: "बकाया टीकाकरण",
      statusDue: "आज निर्धारित",
      statusDone: "आज विजिट पूर्ण",
      savedSuccess: "लाभार्थी सहमति के साथ विजिट सेव हो गई।",
      savedHighRisk: "विजिट सेव। सुबह की सूची में 48 घंटे का फॉलो-अप जोड़ा गया।",
      consentRequired: "सेव करने से पहले कृपया लाभार्थी की सहमति की पुष्टि करें।",
    },
    "kn-IN": {
      pageTitleWorker: "ಬೆಳಗಿನ ಭೇಟಿ ಪಟ್ಟಿ ಮತ್ತು ಧ್ವನಿ ಟಿಪ್ಪಣಿ",
      pageSubtitleWorker: "ತಾಯಿ ಅಥವಾ ಮಗುವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ, ಮೈಕ್ ಒತ್ತಿ 5 ಸೆಕೆಂಡ್‌ನಲ್ಲಿ ಭೇಟಿ ವಿವರ ಹೇಳಿ.",
      pageTitleSupervisor: "ಮೇಲ್ವಿಚಾರಕರು ಮತ್ತು ಆರೋಗ್ಯ ಅಧಿಕಾರಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      pageSubtitleSupervisor: "ಮೂಲ ಧ್ವನಿ ಪಠ್ಯವನ್ನು ಪರಿಶೀಲಿಸಿ, ದಾಖಲೆಗಳನ್ನು ದೃಢೀಕರಿಸಿ, 48-ಗಂಟೆ ಫಾಲೋ-ಅಪ್ ಪೂರ್ಣಗೊಳಿಸಿ.",
      supervisorModeBtn: "ಮೇಲ್ವಿಚಾರಕ ಮೋಡ್",
      workerModeBtn: "ಆಶಾ ಕಾರ್ಯಕರ್ತೆ",
      demoPanelBtn: "ಡೆಮೊ ಪ್ಯಾನೆಲ್",
      settingsBtn: "ಸೆಟ್ಟಿಂಗ್ಸ್ ಮತ್ತು AI",
      demoHeading: "ಮಾದರಿ ಧ್ವನಿ ಟಿಪ್ಪಣಿಗಳು (ಮೈಕ್ ಇಲ್ಲದೆಯೂ ಪರೀಕ್ಷಿಸಿ)",
      demoDesc: "ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಒಂದು ಕ್ಲಿಕ್ ಮಾದರಿ ಧ್ವನಿ ಟಿಪ್ಪಣಿಗಳು.",
      morningDueList: "ಬೆಳಗಿನ ಬಾಕಿ ಭೇಟಿ ಪಟ್ಟಿ",
      addBeneficiary: "ಸೇರಿಸಿ",
      readScheduleAloud: "ನನ್ನ ಇಂದಿನ ವೇಳಾಪಟ್ಟಿ ಓದಿ ಹೇಳಿ",
      speakVisitNote: "ಭೇಟಿ ಟಿಪ್ಪಣಿ ಹೇಳಿ",
      resetVisit: "ಮರುಹೊಂದಿಸಿ",
      tapToSpeak: "ಮಾತನಾಡಲು ಒತ್ತಿ",
      listeningStop: "ಕೇಳುತ್ತಿದೆ… ನಿಲ್ಲಿಸಲು ಒತ್ತಿ",
      readyToListen: "ಸಿದ್ಧ · ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ",
      listeningNow: "ಕೇಳುತ್ತಿದೆ… ನಿಮ್ಮ ಭೇಟಿ ವಿವರ ಹೇಳಿ",
      durationLabel: "ಸಮಯ:",
      spokenTranscript: "ಹೇಳಿದ ವಿವರ",
      transcriptPlaceholder: "ನಿಮ್ಮ ಧ್ವನಿ ಟಿಪ್ಪಣಿ ಇಲ್ಲಿ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಾಣಿಸುತ್ತದೆ…",
      dangerSignDetected: "ಅಪಾಯದ ಸೂಚನೆ ಕಂಡುಬಂದಿದೆ — ತಕ್ಷಣದ ಕ್ರಮ ಅಗತ್ಯ",
      speakAlert: "ಎಚ್ಚರಿಕೆ ಕೇಳಿ",
      autoFollowupNote: "ಈ ಭೇಟಿಯನ್ನು ಉಳಿಸಿದರೆ ಬೆಳಗಿನ ಪಟ್ಟಿಯಲ್ಲಿ 48 ಗಂಟೆಗಳ ಫಾಲೋ-ಅಪ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸೇರುತ್ತದೆ.",
      plausibilityTitle: "ಅಸಂಭವ ಸಂಖ್ಯೆ ಕಂಡುಬಂದಿದೆ — ಉಳಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ",
      respeakValue: "ಈ ಮೌಲ್ಯವನ್ನು ಮತ್ತೆ ಧ್ವನಿಯಲ್ಲಿ ಹೇಳಿ",
      extractedDetails: "ಭೇಟಿ ವಿವರಗಳ ಫಾರ್ಮ್",
      fieldBeneficiary: "ಫಲಾನುಭವಿ",
      fieldVisitType: "ಭೇಟಿ ವಿಧ",
      fieldBP: "ರಕ್ತದೊತ್ತಡ (BP)",
      fieldHb: "ಹಿಮೋಗ್ಲೋಬಿನ್",
      fieldWeight: "ತೂಕ",
      fieldGestation: "ಗರ್ಭಾವಸ್ಥೆ ತಿಂಗಳು",
      fieldSymptoms: "ಲಕ್ಷಣಗಳು",
      fieldInterventions: "ನೀಡಿದ ಮಾತ್ರೆ / ಲಸಿಕೆ",
      voiceReadback: "ಧ್ವನಿ ಮರುಓದು ದೃಢೀಕರಣ",
      readAloud: "ಓದಿ ಹೇಳಿ",
      sayYesOrNo: "ಹೌದು / ಇಲ್ಲ ಹೇಳಿ",
      consentLabel: "ಫಲಾನುಭವಿ ಸಮ್ಮತಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ",
      consentSub: "ಈ ಭೇಟಿಯನ್ನು ದಾಖಲಿಸಲು ತಾಯಿ ಅಥವಾ ಪೋಷಕರು ಮೌಖಿಕ ಅನುಮತಿ ನೀಡಿದ್ದಾರೆ.",
      yesSave: "ಹೌದು, ಉಳಿಸಿ",
      noRerecord: "ಇಲ್ಲ, ಮತ್ತೆ ಹೇಳಿ",
      kpiAvgTime: "ಸರಾಸರಿ ದಾಖಲೆ ಸಮಯ",
      kpiSameDay: "ಅದೇ ದಿನದ ದಾಖಲಾತಿ",
      kpiFollowup48h: "48 ಗಂಟೆ ಫಾಲೋ-ಅಪ್",
      kpiAccuracy: "ದಾಖಲೆ ನಿಖರತೆ",
      exportCsv: "CSV ಡೌನ್‌ಲೋಡ್",
      addBeneficiaryTitle: "ಹೊಸ ಫಲಾನುಭವಿ ಸೇರಿಸಿ",
      footerDisclaimer: "ಪ್ರೋಟೋಟೈಪ್. ದಾಖಲೆ ಮತ್ತು ಎಚ್ಚರಿಕೆಗೆ ಮಾತ್ರ — ರೋಗನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ, ವೈದ್ಯರ ಬದಲಿಗೆ ಅಲ್ಲ, ಮತ್ತು ಸರ್ಕಾರಿ ವ್ಯವಸ್ಥೆಗೆ ಸಂಪರ್ಕ ಹೊಂದಿಲ್ಲ.",
      statusFollowup: "48 ಗಂಟೆ ಹೈ-ರಿಸ್ಕ್ ಫಾಲೋ-ಅಪ್",
      statusOverdue: "ಬಾಕಿ ಲಸಿಕೆ",
      statusDue: "ಇಂದು ಬಾಕಿ",
      statusDone: "ಇಂದು ಭೇಟಿ ಪೂರ್ಣ",
      savedSuccess: "ಸಮ್ಮತಿ ಸಮಯದೊಂದಿಗೆ ಭೇಟಿ ಉಳಿಸಲಾಗಿದೆ.",
      savedHighRisk: "ಭೇಟಿ ಉಳಿಸಲಾಗಿದೆ. ಬೆಳಗಿನ ಪಟ್ಟಿಯಲ್ಲಿ 48 ಗಂಟೆಗಳ ಫಾಲೋ-ಅಪ್ ಸೇರಿಸಲಾಗಿದೆ.",
      consentRequired: "ಉಳಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ಫಲಾನುಭವಿ ಸಮ್ಮತಿಯನ್ನು ದೃಢೀಕರಿಸಿ.",
    },
  };

  const DEMO_SAMPLES = {
    kn_normal: {
      lang: "kn-IN",
      beneficiaryName: "Lakshmi Bai",
      durationSec: 5.4,
      transcript: "ಲಕ್ಷ್ಮಿ ಬಾಯಿ 6 ತಿಂಗಳು ಗರ್ಭಿಣಿ, ಬಿಪಿ 120/80, ಹಿಮೋಗ್ಲೋಬಿನ್ 10.8, ತೂಕ 57 ಕೆಜಿ, ಕಬ್ಬಿಣದ ಮಾತ್ರೆ ನೀಡಲಾಗಿದೆ",
    },
    hi_high_risk: {
      lang: "hi-IN",
      beneficiaryName: "Sunita Devi",
      durationSec: 6.2,
      transcript: "Sunita Devi, saat mahine pregnant, BP 150 by 95, pairon mein sujan hai, iron tablets given",
    },
    en_mishear_bp15: {
      lang: "en-IN",
      beneficiaryName: "Anitha Gowda",
      durationSec: 4.8,
      transcript: "Anitha Gowda, 5 months pregnant, BP 15, weight 52 kg, iron tablets given",
    },
    en_child_vaccine: {
      lang: "en-IN",
      beneficiaryName: "Aarav Kumar",
      durationSec: 5.1,
      transcript: "Aarav Kumar, Pentavalent vaccine and OPV polio drops given, weight 8.6 kg, consent confirmed",
    },
  };

  const SPEECH_LANGUAGE_PROFILES = {
    "kn-IN": {
      bcp47: "kn-IN",
      shortCode: "kn",
      label: "ಕನ್ನಡ (kn-IN)",
      englishName: "Kannada",
      fallbackLocales: ["kn-IN", "kn", "en-IN"],
    },
    "hi-IN": {
      bcp47: "hi-IN",
      shortCode: "hi",
      label: "हिन्दी (hi-IN)",
      englishName: "Hindi",
      fallbackLocales: ["hi-IN", "hi", "en-IN"],
    },
    "en-IN": {
      bcp47: "en-IN",
      shortCode: "en",
      label: "English (en-IN)",
      englishName: "English",
      fallbackLocales: ["en-IN", "en-GB", "en-US", "en"],
    },
  };

  function getSavedLanguage() {
    const saved = window.localStorage.getItem("sahayika_lang");
    return saved && I18N[saved] ? saved : "en-IN";
  }

  function getSpeechProfile(langCode) {
    return SPEECH_LANGUAGE_PROFILES[langCode] || SPEECH_LANGUAGE_PROFILES["en-IN"];
  }

  const GNANI_VALID_VOICES = new Set(["Shivani", "Lakshmi", "Kalpana", "Shruthi", "Sneha", "Manjunath"]);
  function getSavedVoice() {
    const saved = window.localStorage.getItem("sahayika_voice");
    return saved && GNANI_VALID_VOICES.has(saved) ? saved : "Shivani";
  }

  const state = {
    lang: getSavedLanguage(),
    speechLang: getSavedLanguage(),
    mode: "worker", // "worker" | "supervisor"
    voiceName: getSavedVoice(),
    activeVoiceProvider: "gnani-vachana", // "gnani-vachana" | "gemini-live" | "gemini-tts" | "none"
    liveWsAvailable: false,
    browserRecognition: null,
    geminiVoiceAvailable: true,
    geminiVoiceBlockedCode: "",
    geminiVoiceErrorReason: "",
    activeAudio: null,
    activeAudioUrl: null,
    ttsAbortController: null,
    // Gnani Vachana 16kHz PCM WAV capture buffer
    gnaniPcmChunks: [],
    gnaniRecordingActive: false,
    // Gemini 3.8 Live WebSocket + Web Audio PCM state (16kHz in / 24kHz out)
    liveWs: null,
    liveMode: "visit", // "visit" | "respeak" | "confirm"
    liveRespeakField: null,
    liveMicStream: null,
    liveInputCtx: null,
    liveSourceNode: null,
    liveProcessorNode: null,
    liveMuteGainNode: null,
    liveOutputCtx: null,
    liveNextStartTime: 0,
    liveOutputSources: [],
    liveInputBuffer: "",
    liveOutputBuffer: "",
    liveSpokeAudioInTurn: false,
    beneficiaries: [],
    selectedBeneficiaryId: null,
    visits: [],
    riskFilter: "all",
    metrics: null,
    settings: null,
    isListening: false,
    restartingForLangSwitch: false,
    timerInterval: null,
    recordStartMs: 0,
    durationSec: 0,
    rawTranscript: "",
    parseResult: null,
    editedFields: new Set(),
  };

  const el = {
    langBtns: () => document.querySelectorAll(".lang-btn"),
    modeToggleBtn: document.getElementById("modeToggleBtn"),
    modeToggleLabel: document.getElementById("modeToggleLabel"),
    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    demoPanelToggle: document.getElementById("demoPanelToggle"),
    demoPanel: document.getElementById("demoPanel"),
    settingsBtn: document.getElementById("settingsBtn"),
    toastBanner: document.getElementById("toastBanner"),
    voiceStatusBar: document.getElementById("voiceStatusBar"),
    voiceStatusText: document.getElementById("voiceStatusText"),
    stopVoiceBtn: document.getElementById("stopVoiceBtn"),

    fieldWorkerView: document.getElementById("fieldWorkerView"),
    supervisorView: document.getElementById("supervisorView"),

    dueSummaryText: document.getElementById("dueSummaryText"),
    beneficiaryList: document.getElementById("beneficiaryList"),
    addBeneficiaryBtn: document.getElementById("addBeneficiaryBtn"),
    readScheduleBtn: document.getElementById("readScheduleBtn"),

    selectedBeneficiaryBanner: document.getElementById("selectedBeneficiaryBanner"),
    clearVisitBtn: document.getElementById("clearVisitBtn"),
    mainMicBtn: document.getElementById("mainMicBtn"),
    micBtnLabel: document.getElementById("micBtnLabel"),
    listeningStateText: document.getElementById("listeningStateText"),
    recordTimer: document.getElementById("recordTimer"),
    speechSupportNote: document.getElementById("speechSupportNote"),
    liveTranscript: document.getElementById("liveTranscript"),
    engineTag: document.getElementById("engineTag"),
    liveAssistantBox: document.getElementById("liveAssistantBox"),
    liveVoiceMeta: document.getElementById("liveVoiceMeta"),
    liveAssistantText: document.getElementById("liveAssistantText"),

    dangerBanner: document.getElementById("dangerBanner"),
    dangerSignList: document.getElementById("dangerSignList"),
    repeatAlertBtn: document.getElementById("repeatAlertBtn"),

    plausibilityBanner: document.getElementById("plausibilityBanner"),
    plausibilityList: document.getElementById("plausibilityList"),
    respeakFieldBtn: document.getElementById("respeakFieldBtn"),
    respeakFieldLabel: document.getElementById("respeakFieldLabel"),
    quickFixControls: document.getElementById("quickFixControls"),

    extractedSection: document.getElementById("extractedSection"),
    confidenceText: document.getElementById("confidenceText"),
    cellBP: document.getElementById("cellBP"),
    cellHb: document.getElementById("cellHb"),
    cellWeight: document.getElementById("cellWeight"),
    cellGestation: document.getElementById("cellGestation"),
    valBeneficiary: document.getElementById("valBeneficiary"),
    valVisitType: document.getElementById("valVisitType"),
    valBP: document.getElementById("valBP"),
    valHb: document.getElementById("valHb"),
    valWeight: document.getElementById("valWeight"),
    valGestation: document.getElementById("valGestation"),
    valSymptoms: document.getElementById("valSymptoms"),
    valInterventions: document.getElementById("valInterventions"),

    readbackText: document.getElementById("readbackText"),
    playReadbackBtn: document.getElementById("playReadbackBtn"),
    voiceConfirmBtn: document.getElementById("voiceConfirmBtn"),
    consentCheckbox: document.getElementById("consentCheckbox"),
    saveVisitBtn: document.getElementById("saveVisitBtn"),
    rerecordBtn: document.getElementById("rerecordBtn"),

    kpiAvgSeconds: document.getElementById("kpiAvgSeconds"),
    kpiAvgStatus: document.getElementById("kpiAvgStatus"),
    kpiSameDayPct: document.getElementById("kpiSameDayPct"),
    kpiSameDayStatus: document.getElementById("kpiSameDayStatus"),
    kpiFollowupPct: document.getElementById("kpiFollowupPct"),
    kpiFollowupStatus: document.getElementById("kpiFollowupStatus"),
    kpiAccuracyPct: document.getElementById("kpiAccuracyPct"),
    kpiAccuracyStatus: document.getElementById("kpiAccuracyStatus"),
    auditVisitsList: document.getElementById("auditVisitsList"),

    addBeneficiaryDialog: document.getElementById("addBeneficiaryDialog"),
    addBeneficiaryForm: document.getElementById("addBeneficiaryForm"),
    settingsDialog: document.getElementById("settingsDialog"),
    aiStatusMessage: document.getElementById("aiStatusMessage"),
    voicePersonaSelect: document.getElementById("voicePersonaSelect"),
    testVoiceBtn: document.getElementById("testVoiceBtn"),
    settingVoiceEngine: document.getElementById("settingVoiceEngine"),
    settingActiveEngine: document.getElementById("settingActiveEngine"),
    settingGnaniStatus: document.getElementById("settingGnaniStatus"),
    settingGeminiStatus: document.getElementById("settingGeminiStatus"),
    settingSpeechStatus: document.getElementById("settingSpeechStatus"),
    settingBpSys: document.getElementById("settingBpSys"),
    settingBpDia: document.getElementById("settingBpDia"),
    settingHbLow: document.getElementById("settingHbLow"),
  };

  function t(key) {
    const dict = I18N[state.lang] || I18N["en-IN"];
    return dict[key] || I18N["en-IN"][key] || key;
  }

  function showToast(message, isError = false) {
    el.toastBanner.textContent = message;
    el.toastBanner.classList.remove("hidden", "error");
    if (isError) el.toastBanner.classList.add("error");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.toastBanner.classList.add("hidden");
    }, 5000);
  }

  /* ======================== GEMINI 3.8 LIVE & TTS VOICE ENGINE (NO BROWSER ROBOT VOICE) ======================== */
  function hideVoiceBar() {
    el.voiceStatusBar.classList.add("hidden");
  }

  function showVoiceBar(label) {
    el.voiceStatusText.textContent = label;
    el.voiceStatusBar.classList.remove("hidden");
  }

  function clearLivePlaybackQueue() {
    for (const src of state.liveOutputSources) {
      try {
        src.stop();
        src.disconnect();
      } catch (_err) {
        // ignore
      }
    }
    state.liveOutputSources = [];
    if (state.liveOutputCtx) {
      state.liveNextStartTime = state.liveOutputCtx.currentTime;
    } else {
      state.liveNextStartTime = 0;
    }
  }

  function stopVoicePlayback() {
    if (state.ttsAbortController) {
      state.ttsAbortController.abort();
      state.ttsAbortController = null;
    }
    if (state.activeAudio) {
      try {
        state.activeAudio.pause();
        state.activeAudio.src = "";
      } catch (_err) {
        // ignore
      }
      state.activeAudio = null;
    }
    if (state.activeAudioUrl) {
      URL.revokeObjectURL(state.activeAudioUrl);
      state.activeAudioUrl = null;
    }
    if ("speechSynthesis" in window && typeof window.speechSynthesis.cancel === "function") {
      try {
        window.speechSynthesis.cancel();
      } catch (_err) {
        // ignore
      }
    }
    clearLivePlaybackQueue();
    hideVoiceBar();
  }

  function speakWithBrowserFallback(cleanText, targetLang) {
    if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") {
      hideVoiceBar();
      return;
    }
    const profile = getSpeechProfile(targetLang);
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const matchedVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase() === profile.bcp47.toLowerCase()) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(profile.shortCode)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase() === "en-in") ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en")) ||
      null;

    const utter = new window.SpeechSynthesisUtterance(cleanText);
    utter.lang = matchedVoice && matchedVoice.lang ? matchedVoice.lang : profile.bcp47;
    if (matchedVoice) utter.voice = matchedVoice;
    utter.rate = 0.96;

    showVoiceBar(`Speaking · Browser Voice (key not set · ${profile.label})`);
    utter.onend = () => hideVoiceBar();
    utter.onerror = () => hideVoiceBar();
    window.speechSynthesis.speak(utter);
  }

  function ensureLiveOutputContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error("Web Audio API is not supported in this browser.");
    }
    if (!state.liveOutputCtx || state.liveOutputCtx.state === "closed") {
      state.liveOutputCtx = new AudioCtx({ sampleRate: 24000 });
      state.liveNextStartTime = 0;
    }
    if (state.liveOutputCtx.state === "suspended") {
      state.liveOutputCtx.resume().catch(() => {});
    }
    return state.liveOutputCtx;
  }

  /**
   * Manually decode raw 24kHz 16-bit little-endian PCM from Gemini Live
   * and schedule gaplessly using nextStartTime (never decodeAudioData).
   */
  function playPcm24kChunk(base64Pcm) {
    if (!base64Pcm) return;
    const ctx = ensureLiveOutputContext();
    const binary = window.atob(base64Pcm);
    const byteLen = binary.length;
    const bytes = new Uint8Array(byteLen);
    for (let i = 0; i < byteLen; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    const sampleCount = Math.floor(byteLen / 2);
    if (sampleCount === 0) return;

    const view = new DataView(bytes.buffer);
    const float32 = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) {
      float32[i] = view.getInt16(i * 2, true) / 32768;
    }

    const audioBuffer = ctx.createBuffer(1, sampleCount, 24000);
    audioBuffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, state.liveNextStartTime || now + 0.015);
    source.start(startAt);
    state.liveNextStartTime = startAt + audioBuffer.duration;
    state.liveOutputSources.push(source);

    source.onended = () => {
      state.liveOutputSources = state.liveOutputSources.filter((s) => s !== source);
      if (state.liveOutputSources.length === 0 && !state.isListening) {
        hideVoiceBar();
      }
    };
  }

  function downsampleFloat32To16kInt16(float32, inputSampleRate) {
    const targetRate = 16000;
    if (!inputSampleRate || inputSampleRate === targetRate) {
      const pcm = new Int16Array(float32.length);
      for (let i = 0; i < float32.length; i += 1) {
        const clamped = Math.max(-1, Math.min(1, float32[i]));
        pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      }
      return pcm;
    }
    const ratio = inputSampleRate / targetRate;
    const outLen = Math.max(1, Math.floor(float32.length / ratio));
    const pcm = new Int16Array(outLen);
    for (let i = 0; i < outLen; i += 1) {
      const srcIdx = i * ratio;
      const idx0 = Math.floor(srcIdx);
      const idx1 = Math.min(idx0 + 1, float32.length - 1);
      const frac = srcIdx - idx0;
      const sample = float32[idx0] * (1 - frac) + float32[idx1] * frac;
      const clamped = Math.max(-1, Math.min(1, sample));
      pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    }
    return pcm;
  }

  function bytesToBase64(bytes) {
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return window.btoa(binary);
  }

  /**
   * Downsample browser mic Float32Array (48kHz / 44.1kHz / 16kHz) cleanly to
   * raw 16kHz 16-bit little-endian PCM and return base64 string for Gemini Live.
   */
  function encodeFloat32To16kPcmBase64(float32, inputSampleRate) {
    const pcmSamples = downsampleFloat32To16kInt16(float32, inputSampleRate);
    return bytesToBase64(new Uint8Array(pcmSamples.buffer));
  }

  /**
   * Pack recorded 16kHz mono Int16 PCM chunks into a standard RIFF/WAVE file
   * encoded as base64 for Gnani AI Vachana Prisma v3.0 (/api/stt).
   */
  function encodePcm16ChunksToWavBase64(chunks, sampleRate = 16000) {
    let totalSamples = 0;
    for (const c of chunks) totalSamples += c.length;
    const dataByteLength = totalSamples * 2;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + dataByteLength, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true); // PCM fmt chunk size
    view.setUint16(20, 1, true); // AudioFormat = PCM
    view.setUint16(22, 1, true); // NumChannels = 1 (mono)
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // ByteRate
    view.setUint16(32, 2, true); // BlockAlign
    view.setUint16(34, 16, true); // BitsPerSample
    writeStr(36, "data");
    view.setUint32(40, dataByteLength, true);

    const outSamples = new Int16Array(buffer, 44, totalSamples);
    let offset = 0;
    for (const c of chunks) {
      outSamples.set(c, offset);
      offset += c.length;
    }

    return bytesToBase64(new Uint8Array(buffer));
  }

  function showGeminiVoiceError(message) {
    const detail = message || "Voice engine unavailable.";
    state.geminiVoiceErrorReason = detail;
    if (el.speechSupportNote) {
      el.speechSupportNote.textContent = detail;
      el.speechSupportNote.classList.remove("hidden");
    }
    if (el.settingVoiceEngine) {
      el.settingVoiceEngine.textContent = "Voice key required (Settings > Secrets)";
    }
    if (el.aiStatusMessage) {
      el.aiStatusMessage.textContent = detail;
    }
    hideVoiceBar();
    showToast(detail, true);
  }

  async function speakText(text, langCode, tone = "readback", { userInitiated = true } = {}) {
    const cleanText = String(text || "").trim();
    if (!cleanText) return;

    // Avoid firing repeated background 403/503 calls on automatic demo card readbacks
    if (!userInitiated && state.geminiVoiceBlockedCode) {
      if (state.geminiVoiceErrorReason && el.speechSupportNote) {
        el.speechSupportNote.textContent = state.geminiVoiceErrorReason;
        el.speechSupportNote.classList.remove("hidden");
      }
      return;
    }

    stopVoicePlayback();

    const targetLang = langCode || state.lang || "en-IN";
    if (state.activeVoiceProvider === "none") {
      speakWithBrowserFallback(cleanText, targetLang);
      return;
    }

    const controller = new AbortController();
    state.ttsAbortController = controller;

    const activeEngineName = getActiveEngineShortLabel();
    showVoiceBar(`Preparing ${activeEngineName} voice (${state.voiceName})…`);

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: cleanText,
          language: targetLang,
          tone,
          voiceName: state.voiceName,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errDetail = "";
        let errCode = "";
        try {
          const errJson = await response.json();
          errDetail = errJson.detail || "";
          errCode = errJson.code || "";
        } catch (_e) {
          // ignore
        }

        if (response.status === 503 || errCode === "KEY_NOT_SET" || errDetail === "key not set") {
          state.geminiVoiceAvailable = false;
          state.geminiVoiceBlockedCode = "KEY_NOT_SET";
          showGeminiVoiceError("Voice API key not set. Add GNANI_API_KEY in Settings > Secrets.");
          return;
        }

        if (
          response.status === 401 ||
          response.status === 403 ||
          response.status === 400 ||
          errCode === "GNANI_UNAUTHORIZED" ||
          errCode === "PERMISSION_DENIED" ||
          errCode === "API_KEY_INVALID"
        ) {
          state.geminiVoiceAvailable = false;
          state.geminiVoiceBlockedCode =
            errCode ||
            (response.status === 401
              ? "GNANI_UNAUTHORIZED"
              : response.status === 403
                ? "PERMISSION_DENIED"
                : "API_KEY_INVALID");
          showGeminiVoiceError(
            errDetail ||
              "Voice API key was rejected or requires billing. Add GNANI_API_KEY in Settings > Secrets."
          );
          return;
        }

        showGeminiVoiceError(`${activeEngineName} voice error (${errDetail || response.status}).`);
        return;
      }

      const audioBlob = await response.blob();
      if (controller.signal.aborted) return;

      const audioUrl = URL.createObjectURL(audioBlob);
      state.activeAudioUrl = audioUrl;
      const audio = new Audio(audioUrl);
      state.activeAudio = audio;

      state.geminiVoiceAvailable = true;
      state.geminiVoiceBlockedCode = "";
      state.geminiVoiceErrorReason = "";
      const usedVoice = response.headers.get("X-TTS-Voice") || state.voiceName;
      const usedProvider = response.headers.get("X-TTS-Provider") || "";
      const providerBadge = usedProvider === "gnani-vachana" ? "Gnani Vachana" : "Gemini 3.8 Voice";
      showVoiceBar(`Speaking · ${usedVoice} (${providerBadge})`);

      audio.onended = () => {
        if (state.activeAudio === audio) {
          stopVoicePlayback();
        }
      };
      audio.onerror = () => {
        if (state.activeAudio === audio) {
          stopVoicePlayback();
          showToast("Audio playback interrupted. Tap Read Aloud to retry.", true);
        }
      };

      await audio.play();
    } catch (err) {
      if (err && err.name === "AbortError") return;
      showGeminiVoiceError(`Unable to reach voice endpoint (${err && err.message ? err.message : "network error"}).`);
    }
  }

  /* ======================== LANGUAGE & MODE UI ======================== */
  function getActiveEngineShortLabel() {
    switch (state.activeVoiceProvider) {
      case "gnani-vachana":
        return "Gnani Vachana";
      case "gemini-live":
        return "Gemini Live";
      case "gemini-tts":
        return "Gemini Voice";
      default:
        return "Zero-Key Voice";
    }
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang.slice(0, 2);
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (key) node.textContent = t(key);
    });

    if (state.mode === "worker") {
      el.pageTitle.textContent = t("pageTitleWorker");
      el.pageSubtitle.textContent = t("pageSubtitleWorker");
      el.modeToggleLabel.textContent = t("supervisorModeBtn");
    } else {
      el.pageTitle.textContent = t("pageTitleSupervisor");
      el.pageSubtitle.textContent = t("pageSubtitleSupervisor");
      el.modeToggleLabel.textContent = t("workerModeBtn");
    }

    const speechProfile = getSpeechProfile(state.speechLang);
    const engineLabel = getActiveEngineShortLabel();
    el.mainMicBtn.setAttribute("data-speech-lang", speechProfile.bcp47);
    el.mainMicBtn.setAttribute("aria-label", `${t("tapToSpeak")} (${speechProfile.englishName})`);

    if (!state.isListening) {
      el.micBtnLabel.textContent = t("tapToSpeak");
      el.listeningStateText.textContent = `${t("readyToListen")} · ${engineLabel} · ${speechProfile.label}`;
    } else {
      el.micBtnLabel.textContent = t("listeningStop");
      el.listeningStateText.textContent = `${t("listeningNow")} · ${engineLabel} · ${speechProfile.label}`;
    }

    if (!state.rawTranscript) {
      el.liveTranscript.textContent = t("transcriptPlaceholder");
      el.liveTranscript.classList.add("placeholder");
    }

    el.langBtns().forEach((btn) => {
      const active = btn.getAttribute("data-lang") === state.lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    renderBeneficiaries();
  }

  function syncSpeechEngineLanguage(langCode) {
    const profile = getSpeechProfile(langCode);
    state.speechLang = profile.bcp47;
    el.mainMicBtn.setAttribute("data-speech-lang", profile.bcp47);

    // If Gnani Prisma recording is active, update live status bar with the new target locale
    if (state.isListening && state.gnaniRecordingActive) {
      showVoiceBar(`Recording · Gnani Prisma v3.0 (${profile.label}) — Tap mic to finish`);
      return;
    }

    // If Zero-Key browser SpeechRecognition is active, restart seamlessly in the new language
    if (state.isListening && state.browserRecognition) {
      const resumeMode = state.liveMode;
      const resumeField = state.liveRespeakField;
      state.restartingForLangSwitch = true;
      stopZeroKeyWebSpeechCapture({ submitTranscript: false });
      setTimeout(() => {
        state.restartingForLangSwitch = false;
        startZeroKeyWebSpeechCapture({
          mode: resumeMode,
          flaggedField: resumeField,
          localeOverride: profile.bcp47,
        });
      }, 120);
      return;
    }

    // If a Gemini Live WebSocket session is currently active, seamlessly reconnect in the new language
    if (state.isListening && state.liveWs) {
      const resumeMode = state.liveMode;
      const resumeField = state.liveRespeakField;
      state.restartingForLangSwitch = true;
      stopLiveSpeechSession({ runFinalParse: false });
      setTimeout(() => {
        state.restartingForLangSwitch = false;
        startLiveSpeechSession({
          mode: resumeMode,
          flaggedField: resumeField,
          localeOverride: profile.bcp47,
        });
      }, 120);
    }
  }

  function setLanguage(langCode) {
    const validLang = I18N[langCode] ? langCode : "en-IN";
    state.lang = validLang;
    window.localStorage.setItem("sahayika_lang", validLang);
    syncSpeechEngineLanguage(validLang);
    applyTranslations();
    // If a visit is already parsed, refresh readback & warnings in the newly selected language
    if (state.rawTranscript && state.parseResult) {
      runParse(state.rawTranscript, collectCurrentOverrides(), false);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    const isSup = mode === "supervisor";
    el.fieldWorkerView.classList.toggle("hidden", isSup);
    el.supervisorView.classList.toggle("hidden", !isSup);
    el.modeToggleBtn.classList.toggle("supervisor-active", isSup);
    el.modeToggleBtn.setAttribute("aria-pressed", String(isSup));
    if (isSup) {
      el.demoPanel.classList.add("hidden");
      el.demoPanelToggle.setAttribute("aria-expanded", "false");
    }
    applyTranslations();
    if (isSup) {
      loadSupervisorData();
    } else {
      loadBeneficiaries();
    }
  }

  /* ======================== API CALLS ======================== */
  async function apiFetch(url, options) {
    const res = await fetch(url, options);
    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json") ? await res.json() : await res.text();
    if (!res.ok) {
      const detail = typeof data === "object" && data && data.detail ? data.detail : `Request failed (${res.status})`;
      throw new Error(detail);
    }
    return data;
  }

  async function loadSettings() {
    try {
      const [data, liveStatus] = await Promise.all([
        apiFetch("/api/settings"),
        apiFetch("/api/live/status").catch(() => null),
      ]);
      state.settings = data;
      const ai = data.optional_ai || {};
      const gnaniAvailable = Boolean(liveStatus && liveStatus.gnani && liveStatus.gnani.available);
      const geminiAvailable = Boolean(liveStatus && liveStatus.gemini && liveStatus.gemini.available);
      const anyVoiceAvailable = gnaniAvailable || geminiAvailable;

      state.activeVoiceProvider = liveStatus?.active_provider || (gnaniAvailable ? "gnani-vachana" : geminiAvailable ? "gemini-live" : "none");
      state.liveWsAvailable = Boolean(liveStatus && liveStatus.gemini && liveStatus.gemini.ws_path);
      state.geminiVoiceAvailable = anyVoiceAvailable;
      if (anyVoiceAvailable) {
        state.geminiVoiceBlockedCode = "";
        state.geminiVoiceErrorReason = "";
      }

      if (gnaniAvailable) {
        el.aiStatusMessage.textContent = `Gnani AI Vachana is active (Prisma v3.0 STT + Timbre v3.0 TTS · ${state.voiceName}) across Kannada, Hindi, and Indian English.`;
        el.settingVoiceEngine.textContent = `Gnani Vachana (${state.voiceName} · prisma-v3.0 / timbre-v3.0)`;
        if (el.engineTag) el.engineTag.textContent = "Gnani Vachana · Prisma v3.0";
      } else if (geminiAvailable && state.liveWsAvailable) {
        el.aiStatusMessage.textContent = `Gemini 3.8 Live (${liveStatus?.gemini?.model || "gemini-3.8-live"}) is configured. Add GNANI_API_KEY in .env to switch to Gnani AI Vachana Indic voice models.`;
        el.settingVoiceEngine.textContent = `Gemini 3.8 Live (${state.voiceName} · /api/live)`;
        if (el.engineTag) el.engineTag.textContent = "Gemini 3.8 Live";
      } else if (geminiAvailable) {
        el.aiStatusMessage.textContent = `Gemini 3.8 TTS (${state.voiceName}) is configured alongside Zero-Key browser mic capture. Add GNANI_API_KEY in .env for Gnani Vachana STT + TTS.`;
        el.settingVoiceEngine.textContent = `Gemini 3.8 TTS (${state.voiceName} · /api/tts)`;
        if (el.engineTag) el.engineTag.textContent = "Web Speech + Gemini TTS";
      } else {
        el.aiStatusMessage.textContent = "key not set — Running cleanly with Zero-Key Local Parser & Browser Voice. Add GNANI_API_KEY or GEMINI_API_KEY in .env for cloud human voices.";
        el.settingVoiceEngine.textContent = "key not set (Zero-Key Browser Fallback)";
        if (el.engineTag) el.engineTag.textContent = "Zero-Key Voice · Browser";
      }

      if (el.settingGnaniStatus) {
        el.settingGnaniStatus.textContent = gnaniAvailable ? "configured" : "key not set";
      }
      el.settingActiveEngine.textContent = ai.active_engine || "Built-in Local Multilingual Parser";
      el.settingGeminiStatus.textContent = geminiAvailable ? "configured" : (ai.gemini_api_key_status || "key not set");
      el.settingSpeechStatus.textContent = ai.speech_api_key_status || "key not set";
      if (el.voicePersonaSelect) {
        el.voicePersonaSelect.value = state.voiceName;
      }
      if (data.thresholds) {
        el.settingBpSys.textContent = `${data.thresholds.bp_high_systolic} mmHg`;
        el.settingBpDia.textContent = `${data.thresholds.bp_high_diastolic} mmHg`;
        el.settingHbLow.textContent = `${data.thresholds.hb_low_threshold} g/dL`;
      }
      applyTranslations();
    } catch (_err) {
      state.geminiVoiceAvailable = false;
      el.aiStatusMessage.textContent = "key not set";
      el.settingVoiceEngine.textContent = "key not set";
    }
  }

  async function loadBeneficiaries() {
    try {
      const data = await apiFetch("/api/beneficiaries");
      state.beneficiaries = data.beneficiaries || [];
      renderBeneficiaries();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function loadSupervisorData() {
    try {
      const [metrics, visitsRes] = await Promise.all([
        apiFetch("/api/metrics"),
        apiFetch(`/api/visits?risk_level=${encodeURIComponent(state.riskFilter)}`),
      ]);
      state.metrics = metrics;
      state.visits = visitsRes.visits || [];
      renderMetrics();
      renderAuditVisits();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  /* ======================== MORNING DUE LIST ======================== */
  function statusMeta(dueStatus) {
    switch (dueStatus) {
      case "followup_48h":
        return { label: t("statusFollowup"), cls: "status-followup" };
      case "overdue":
        return { label: t("statusOverdue"), cls: "status-overdue" };
      case "completed":
        return { label: t("statusDone"), cls: "status-done" };
      default:
        return { label: t("statusDue"), cls: "status-due" };
    }
  }

  function renderBeneficiaries() {
    const list = state.beneficiaries;
    if (!list.length) {
      el.dueSummaryText.textContent = "No beneficiaries scheduled";
      el.beneficiaryList.innerHTML = `<div class="empty-state">No beneficiaries yet. Tap "+ Add" to register one.</div>`;
      return;
    }

    const followups = list.filter((b) => b.due_status === "followup_48h").length;
    const overdue = list.filter((b) => b.due_status === "overdue").length;
    const dueToday = list.filter((b) => b.due_status === "due_today").length;
    el.dueSummaryText.textContent = `${list.length} total · ${followups} 48h high-risk · ${overdue} overdue · ${dueToday} due today`;

    el.beneficiaryList.innerHTML = "";
    list.forEach((b) => {
      const st = statusMeta(b.due_status);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "beneficiary-row" + (b.id === state.selectedBeneficiaryId ? " selected" : "");
      btn.setAttribute("role", "listitem");
      btn.setAttribute("aria-label", `Start visit for ${b.name}, ${st.label}`);
      btn.innerHTML = `
        <span class="ben-main">
          <span class="ben-name-line">
            <span class="ben-name">${escapeHtml(b.name)}</span>
            <span class="ben-status ${st.cls}">${escapeHtml(st.label)}</span>
          </span>
          <span class="ben-meta">${escapeHtml(b.due_visit_type)} · ${escapeHtml(b.age_display)} · ${escapeHtml(b.ward)}</span>
          <span class="ben-note">${escapeHtml(b.due_note)}</span>
        </span>
        <span class="ben-chevron" aria-hidden="true">›</span>
      `;
      btn.addEventListener("click", () => selectBeneficiary(b));
      el.beneficiaryList.appendChild(btn);
    });
  }

  function selectBeneficiary(ben) {
    state.selectedBeneficiaryId = ben.id;
    el.selectedBeneficiaryBanner.textContent = `Active Visit: ${ben.name} (${ben.due_visit_type} · ${ben.ward})`;
    renderBeneficiaries();
    if (window.innerWidth <= 1024) {
      document.getElementById("voiceCapturePanel").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function readScheduleAloud() {
    const pending = state.beneficiaries.filter((b) => b.due_status !== "completed");
    if (!pending.length) {
      speakText("All scheduled home visits are completed for today.", state.lang, "schedule");
      showToast("All scheduled visits completed for today.");
      return;
    }
    const topItems = pending.slice(0, 5);
    let speech = "";
    if (state.lang === "hi-IN") {
      speech = `नमस्ते! आज की सूची में ${pending.length} विजिट बाकी हैं। ` +
        topItems.map((b, i) => `${i + 1}: ${b.name}, ${b.due_note}`).join("। ");
    } else if (state.lang === "kn-IN") {
      speech = `ನಮಸ್ಕಾರ! ಇಂದಿನ ಪಟ್ಟಿಯಲ್ಲಿ ${pending.length} ಭೇಟಿಗಳು ಬಾಕಿ ಇವೆ. ` +
        topItems.map((b, i) => `${i + 1}: ${b.name}, ${b.due_visit_type}`).join(". ");
    } else {
      speech = `Namaste! You have ${pending.length} visits on your morning due list. ` +
        topItems.map((b, i) => `${i + 1}: ${b.name}, ${b.due_note}`).join(". ");
    }
    speakText(speech, state.lang, "schedule");
    showToast("Reading morning due list aloud…");
  }

  /* ======================== REAL-TIME GEMINI 3.8 LIVE AUDIO (WEBSOCKET /api/live) ======================== */
  function startRecordingTimer() {
    state.recordStartMs = performance.now();
    clearInterval(state.timerInterval);
    state.timerInterval = setInterval(() => {
      state.durationSec = Math.max(0.1, (performance.now() - state.recordStartMs) / 1000);
      el.recordTimer.textContent = `${state.durationSec.toFixed(1)} s`;
    }, 100);
  }

  function stopRecordingTimer() {
    clearInterval(state.timerInterval);
    if (state.recordStartMs > 0) {
      state.durationSec = Math.max(0.5, Number(((performance.now() - state.recordStartMs) / 1000).toFixed(1)));
      el.recordTimer.textContent = `${state.durationSec.toFixed(1)} s`;
    }
  }

  function setListeningVisual(listening) {
    state.isListening = listening;
    const profile = getSpeechProfile(state.speechLang || state.lang);
    const engineLabel = getActiveEngineShortLabel();
    el.mainMicBtn.classList.toggle("listening", listening);
    el.mainMicBtn.setAttribute("aria-pressed", String(listening));
    el.mainMicBtn.setAttribute("data-speech-lang", profile.bcp47);
    el.micBtnLabel.textContent = listening ? t("listeningStop") : t("tapToSpeak");
    el.listeningStateText.textContent = listening
      ? `${t("listeningNow")} · ${engineLabel} · ${profile.label}`
      : `${t("readyToListen")} · ${engineLabel} · ${profile.label}`;
  }

  function teardownMicCapture() {
    if (state.liveProcessorNode) {
      try {
        state.liveProcessorNode.onaudioprocess = null;
        state.liveProcessorNode.disconnect();
      } catch (_err) {
        // ignore
      }
      state.liveProcessorNode = null;
    }
    if (state.liveSourceNode) {
      try {
        state.liveSourceNode.disconnect();
      } catch (_err) {
        // ignore
      }
      state.liveSourceNode = null;
    }
    if (state.liveMuteGainNode) {
      try {
        state.liveMuteGainNode.disconnect();
      } catch (_err) {
        // ignore
      }
      state.liveMuteGainNode = null;
    }
    if (state.liveMicStream) {
      try {
        state.liveMicStream.getTracks().forEach((track) => track.stop());
      } catch (_err) {
        // ignore
      }
      state.liveMicStream = null;
    }
    if (state.liveInputCtx && state.liveInputCtx.state !== "closed") {
      try {
        state.liveInputCtx.close();
      } catch (_err) {
        // ignore
      }
    }
    state.liveInputCtx = null;
  }

  function handleLiveTranscriptAction(spokenText, mode, flaggedField, liveAlreadySpoke) {
    const clean = String(spokenText || "").trim();
    if (!clean) return;

    if (mode === "respeak" && flaggedField) {
      const overrides = collectCurrentOverrides();
      const nums = clean.match(/\d+(?:\.\d+)?/g) || [];
      if (flaggedField === "bp_systolic" || flaggedField === "bp_diastolic") {
        if (nums.length >= 2) {
          overrides.bp_systolic = parseInt(nums[0], 10);
          overrides.bp_diastolic = parseInt(nums[1], 10);
          state.editedFields.add("bp_systolic");
          state.editedFields.add("bp_diastolic");
        } else if (nums.length === 1) {
          overrides[flaggedField] = parseInt(nums[0], 10);
          state.editedFields.add(flaggedField);
        }
      } else if (flaggedField === "weight_kg" && nums.length >= 1) {
        overrides.weight_kg = parseFloat(nums[0]);
        state.editedFields.add("weight_kg");
      } else if (flaggedField === "hemoglobin" && nums.length >= 1) {
        overrides.hemoglobin = parseFloat(nums[0]);
        state.editedFields.add("hemoglobin");
      }
      runParse(state.rawTranscript, overrides, !liveAlreadySpoke);
      return;
    }

    if (mode === "confirm") {
      const lower = clean.toLowerCase();
      if (/\b(yes|save|ok|confirm|haan|ha|ji|howdu|haudu)\b|हां|हाँ|ಹೌದು/.test(lower)) {
        el.consentCheckbox.checked = true;
        saveCurrentVisit();
      } else if (/\b(no|cancel|again|nahi|nahin|illa)\b|नहीं|ಇಲ್ಲ/.test(lower)) {
        resetVisitForm();
        showToast("Cleared. Tap the mic to start a new live note.");
      } else {
        showToast(`Heard "${clean}". Say Yes to save or No to re-record.`);
      }
      return;
    }

    state.rawTranscript = clean;
    runParse(clean, null, !liveAlreadySpoke);
  }

  function stopLiveSpeechSession({ runFinalParse = true } = {}) {
    const mode = state.liveMode;
    const flaggedField = state.liveRespeakField;
    const captured = state.liveInputBuffer.trim();
    const liveSpoke = state.liveSpokeAudioInTurn;

    teardownMicCapture();
    stopRecordingTimer();
    setListeningVisual(false);

    if (state.liveWs) {
      const ws = state.liveWs;
      state.liveWs = null;
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "stop" }));
        }
        ws.close();
      } catch (_err) {
        // ignore
      }
    }

    state.liveMode = "visit";
    state.liveRespeakField = null;

    if (runFinalParse && captured && captured !== state.rawTranscript) {
      handleLiveTranscriptAction(captured, mode, flaggedField, liveSpoke);
    }
  }

  function buildLiveWsUrl(localeCode) {
    const profile = getSpeechProfile(localeCode || state.speechLang || state.lang);
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const params = new URLSearchParams();
    params.set("lang", profile.bcp47);
    params.set("voice", state.voiceName || "Kore");
    const activeBen = state.beneficiaries.find((b) => b.id === state.selectedBeneficiaryId);
    if (activeBen) {
      params.set("beneficiary", `${activeBen.name} (${activeBen.due_visit_type}, ${activeBen.age_display})`);
    }
    return `${proto}//${window.location.host}/api/live?${params.toString()}`;
  }

  async function startLiveSpeechSession({ mode = "visit", flaggedField = null, localeOverride = null } = {}) {
    if (state.isListening) {
      stopLiveSpeechSession({ runFinalParse: false });
    }

    stopVoicePlayback();

    const targetLocale = localeOverride || state.speechLang || state.lang;
    const profile = getSpeechProfile(targetLocale);
    state.speechLang = profile.bcp47;
    state.liveMode = mode;
    state.liveRespeakField = flaggedField;
    state.liveInputBuffer = "";
    state.liveOutputBuffer = "";
    state.liveSpokeAudioInTurn = false;

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      showGeminiVoiceError("Microphone capture requires navigator.mediaDevices.getUserMedia over HTTPS or localhost.");
      return;
    }

    el.speechSupportNote.classList.add("hidden");
    if (mode === "visit") {
      state.editedFields.clear();
      el.liveTranscript.textContent = "Connecting to Gemini 3.8 Live…";
      el.liveTranscript.classList.remove("placeholder");
      el.engineTag.textContent = "Gemini 3.8 Live";
      el.liveAssistantBox.classList.add("hidden");
      el.liveAssistantText.textContent = "";
    } else if (mode === "respeak") {
      showToast(`Connecting Gemini Live in ${profile.label} for corrected value…`);
    } else if (mode === "confirm") {
      showToast(`Connecting Gemini Live in ${profile.label}… say Yes / Haan / Howdu or No.`);
    }

    let micStream;
    try {
      // Prime 24kHz playback AudioContext inside user gesture
      ensureLiveOutputContext();
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      const msg =
        err && err.name === "NotAllowedError"
          ? "Microphone permission denied. Allow mic access to talk with Gemini Live."
          : `Unable to open microphone (${err && err.message ? err.message : "device error"}).`;
      showGeminiVoiceError(msg);
      return;
    }

    state.liveMicStream = micStream;
    const wsUrl = buildLiveWsUrl(profile.bcp47);
    const ws = new WebSocket(wsUrl);
    state.liveWs = ws;

    startRecordingTimer();
    setListeningVisual(true);
    showVoiceBar(`Connecting · Gemini 3.8 Live (${state.voiceName} · ${profile.label})…`);

    ws.onmessage = (event) => {
      if (state.liveWs !== ws) return;
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch (_err) {
        return;
      }

      if (msg.type === "ready") {
        state.geminiVoiceAvailable = true;
        state.geminiVoiceErrorReason = "";
        showVoiceBar(`Live · Gemini 3.8 (${msg.voiceName || state.voiceName} · ${profile.label})`);
        if (el.liveVoiceMeta) {
          el.liveVoiceMeta.textContent = `${msg.model || "gemini-3.8-live"} · ${msg.voiceName || state.voiceName}`;
        }
        if (mode === "visit" && !state.liveInputBuffer) {
          el.liveTranscript.textContent = t("listeningNow");
        }
        startMicPcmStreaming(ws, micStream);
        return;
      }

      if (msg.type === "input_transcript" && msg.text) {
        state.liveInputBuffer = `${state.liveInputBuffer} ${msg.text}`.replace(/\s+/g, " ").trim();
        if (mode === "visit") {
          el.liveTranscript.textContent = state.liveInputBuffer;
          el.liveTranscript.classList.remove("placeholder");
        }
        return;
      }

      if (msg.type === "output_transcript" && msg.text) {
        state.liveOutputBuffer = `${state.liveOutputBuffer} ${msg.text}`.replace(/\s+/g, " ").trim();
        el.liveAssistantBox.classList.remove("hidden");
        el.liveAssistantText.textContent = state.liveOutputBuffer;
        return;
      }

      if (msg.type === "audio" && msg.data) {
        state.liveSpokeAudioInTurn = true;
        showVoiceBar(`Speaking Live · ${state.voiceName} (Gemini 3.8 Live)`);
        try {
          playPcm24kChunk(msg.data);
        } catch (_err) {
          // ignore decode error
        }
        return;
      }

      if (msg.type === "interrupted") {
        clearLivePlaybackQueue();
        showVoiceBar(`Listening · Gemini 3.8 Live (${profile.label})`);
        return;
      }

      if (msg.type === "turn_complete") {
        const spokenTurn = state.liveInputBuffer.trim();
        const spokeAudio = state.liveSpokeAudioInTurn;
        if (spokenTurn) {
          handleLiveTranscriptAction(spokenTurn, mode, flaggedField, spokeAudio);
          if (mode === "respeak" || mode === "confirm") {
            stopLiveSpeechSession({ runFinalParse: false });
          } else {
            // Prepare clean buffers for the next live conversational turn
            state.liveInputBuffer = "";
            state.liveOutputBuffer = "";
            state.liveSpokeAudioInTurn = false;
          }
        }
        return;
      }

      if (msg.type === "error") {
        const detail = msg.detail || "Gemini Live speech error.";
        stopLiveSpeechSession({ runFinalParse: false });
        showGeminiVoiceError(detail);
        return;
      }

      if (msg.type === "closed") {
        if (!state.restartingForLangSwitch) {
          stopLiveSpeechSession({ runFinalParse: true });
        }
      }
    };

    ws.onerror = () => {
      if (state.liveWs !== ws) return;
      stopLiveSpeechSession({ runFinalParse: false });
      showGeminiVoiceError("Could not connect to Gemini Live WebSocket (/api/live).");
    };

    ws.onclose = () => {
      if (state.liveWs !== ws) return;
      if (!state.restartingForLangSwitch) {
        stopLiveSpeechSession({ runFinalParse: true });
      }
    };
  }

  function startMicPcmStreaming(ws, micStream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      showGeminiVoiceError("Web Audio API is unavailable for 16kHz PCM microphone streaming.");
      stopLiveSpeechSession({ runFinalParse: false });
      return;
    }

    const inputCtx = new AudioCtx({ sampleRate: 16000 });
    state.liveInputCtx = inputCtx;
    if (inputCtx.state === "suspended") {
      inputCtx.resume().catch(() => {});
    }

    const source = inputCtx.createMediaStreamSource(micStream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    const silentGain = inputCtx.createGain();
    silentGain.gain.value = 0;

    state.liveSourceNode = source;
    state.liveProcessorNode = processor;
    state.liveMuteGainNode = silentGain;

    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(inputCtx.destination);

    processor.onaudioprocess = (audioEvent) => {
      if (state.liveWs !== ws || ws.readyState !== WebSocket.OPEN) return;
      const channelData = audioEvent.inputBuffer.getChannelData(0);
      const base64Pcm = encodeFloat32To16kPcmBase64(channelData, inputCtx.sampleRate);
      ws.send(JSON.stringify({ type: "audio", data: base64Pcm }));
    };
  }

  /* ======================== GNANI AI VACHANA PRISMA v3.0 MIC CAPTURE (/api/stt) ======================== */
  async function startGnaniSpeechCapture({ mode = "visit", flaggedField = null, localeOverride = null } = {}) {
    if (state.isListening) {
      await stopGnaniSpeechCapture({ submitForTranscription: false });
    }
    stopVoicePlayback();

    const targetLocale = localeOverride || state.speechLang || state.lang;
    const profile = getSpeechProfile(targetLocale);
    state.speechLang = profile.bcp47;
    state.liveMode = mode;
    state.liveRespeakField = flaggedField;
    state.gnaniPcmChunks = [];
    state.gnaniRecordingActive = true;

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      state.gnaniRecordingActive = false;
      showGeminiVoiceError("Microphone capture requires navigator.mediaDevices.getUserMedia over HTTPS or localhost.");
      return;
    }

    el.speechSupportNote.classList.add("hidden");
    if (mode === "visit") {
      state.editedFields.clear();
      el.liveTranscript.textContent = t("listeningNow");
      el.liveTranscript.classList.remove("placeholder");
      el.engineTag.textContent = "Gnani Vachana · Prisma v3.0";
      el.liveAssistantBox.classList.add("hidden");
      el.liveAssistantText.textContent = "";
    } else if (mode === "respeak") {
      showToast(`Recording in ${profile.label} via Gnani Prisma… speak value and tap mic to stop.`);
    } else if (mode === "confirm") {
      showToast(`Recording in ${profile.label} via Gnani Prisma… say Yes / Haan / Howdu and tap mic to stop.`);
    }

    let micStream;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      state.gnaniRecordingActive = false;
      const msg =
        err && err.name === "NotAllowedError"
          ? "Microphone permission denied. Allow mic access to record with Gnani Vachana."
          : `Unable to open microphone (${err && err.message ? err.message : "device error"}).`;
      showGeminiVoiceError(msg);
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      state.gnaniRecordingActive = false;
      showGeminiVoiceError("Web Audio API is unavailable for 16kHz microphone capture.");
      return;
    }

    state.liveMicStream = micStream;
    let inputCtx;
    try {
      inputCtx = new AudioCtx({ sampleRate: 16000 });
    } catch (_err) {
      inputCtx = new AudioCtx();
    }
    state.liveInputCtx = inputCtx;
    if (inputCtx.state === "suspended") {
      inputCtx.resume().catch(() => {});
    }

    const source = inputCtx.createMediaStreamSource(micStream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    const silentGain = inputCtx.createGain();
    silentGain.gain.value = 0;

    state.liveSourceNode = source;
    state.liveProcessorNode = processor;
    state.liveMuteGainNode = silentGain;

    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(inputCtx.destination);

    processor.onaudioprocess = (audioEvent) => {
      if (!state.gnaniRecordingActive) return;
      const channelData = audioEvent.inputBuffer.getChannelData(0);
      const pcm16 = downsampleFloat32To16kInt16(channelData, inputCtx.sampleRate);
      state.gnaniPcmChunks.push(pcm16);
    };

    startRecordingTimer();
    setListeningVisual(true);
    showVoiceBar(`Recording · Gnani Prisma v3.0 (${profile.label}) — Tap mic to finish`);
  }

  async function stopGnaniSpeechCapture({ submitForTranscription = true } = {}) {
    const mode = state.liveMode;
    const flaggedField = state.liveRespeakField;
    const chunks = state.gnaniPcmChunks.slice();
    const targetLang = state.speechLang || state.lang;

    state.gnaniRecordingActive = false;
    state.gnaniPcmChunks = [];
    teardownMicCapture();
    stopRecordingTimer();
    setListeningVisual(false);
    state.liveMode = "visit";
    state.liveRespeakField = null;

    if (!submitForTranscription || !chunks.length) {
      hideVoiceBar();
      return;
    }

    const profile = getSpeechProfile(targetLang);
    showVoiceBar(`Transcribing with Gnani Prisma v3.0 (${profile.label})…`);
    if (mode === "visit") {
      el.liveTranscript.textContent = "Transcribing your spoken note with Gnani AI Vachana…";
    }

    try {
      const audioBase64 = encodePcm16ChunksToWavBase64(chunks, 16000);
      const response = await fetch("/api/stt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          language: targetLang,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = payload.detail || `Gnani transcription failed (${response.status})`;
        showGeminiVoiceError(detail);
        return;
      }

      const transcript = String(payload.transcript || "").trim();
      hideVoiceBar();

      if (!transcript) {
        showToast("No speech detected in recording. Please speak clearly and try again.", true);
        if (mode === "visit") {
          el.liveTranscript.textContent = t("transcriptPlaceholder");
          el.liveTranscript.classList.add("placeholder");
        }
        return;
      }

      if (mode === "visit") {
        el.liveTranscript.textContent = transcript;
        el.liveTranscript.classList.remove("placeholder");
        el.engineTag.textContent = `Gnani Vachana · ${payload.model || "prisma-v3.0"}`;
      }

      // Run clinical extraction + trigger Gnani Timbre human voice readback (liveAlreadySpoke = false)
      handleLiveTranscriptAction(transcript, mode, flaggedField, false);
    } catch (err) {
      showGeminiVoiceError(`Unable to reach Gnani STT endpoint (${err && err.message ? err.message : "network error"}).`);
    }
  }

  /* ======================== ZERO-KEY BROWSER WEB SPEECH FALLBACK (WHEN API KEYS UNSET) ======================== */
  function startZeroKeyWebSpeechCapture({ mode = "visit", flaggedField = null, localeOverride = null } = {}) {
    if (state.isListening) {
      stopZeroKeyWebSpeechCapture({ submitTranscript: false });
    }
    stopVoicePlayback();

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      el.speechSupportNote.textContent =
        "Browser live speech recognition is unavailable here (and cloud voice key is not set). Use Chrome/Edge with mic or tap a Demo Panel card above.";
      el.speechSupportNote.classList.remove("hidden");
      showToast("Use Chrome/Edge mic or tap a Simulated Voice Note card above.", true);
      return;
    }

    const targetLocale = localeOverride || state.speechLang || state.lang;
    const profile = getSpeechProfile(targetLocale);
    state.speechLang = profile.bcp47;
    state.liveMode = mode;
    state.liveRespeakField = flaggedField;
    state.liveInputBuffer = "";

    const rec = new SpeechRec();
    rec.lang = profile.bcp47;
    rec.interimResults = true;
    rec.continuous = true;
    state.browserRecognition = rec;

    el.speechSupportNote.classList.add("hidden");
    if (mode === "visit") {
      state.editedFields.clear();
      el.liveTranscript.textContent = t("listeningNow");
      el.liveTranscript.classList.remove("placeholder");
      el.engineTag.textContent = "Zero-Key Voice · Browser";
      el.liveAssistantBox.classList.add("hidden");
      el.liveAssistantText.textContent = "";
    }

    let finalText = "";
    rec.onresult = (event) => {
      let interim = "";
      finalText = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const chunk = event.results[i][0] ? event.results[i][0].transcript : "";
        if (event.results[i].isFinal) {
          finalText += chunk + " ";
        } else {
          interim += chunk;
        }
      }
      const combined = `${finalText} ${interim}`.replace(/\s+/g, " ").trim();
      state.liveInputBuffer = combined;
      if (mode === "visit" && combined) {
        el.liveTranscript.textContent = combined;
        el.liveTranscript.classList.remove("placeholder");
      }
    };

    rec.onerror = (event) => {
      if (state.browserRecognition !== rec) return;
      const errType = event && event.error ? event.error : "unknown";
      stopZeroKeyWebSpeechCapture({ submitTranscript: false });
      if (errType !== "aborted") {
        el.speechSupportNote.textContent = `Mic note (${errType}). You can re-tap the mic or test with the Demo Panel above.`;
        el.speechSupportNote.classList.remove("hidden");
      }
    };

    rec.onend = () => {
      if (state.browserRecognition !== rec || state.restartingForLangSwitch) return;
      stopZeroKeyWebSpeechCapture({ submitTranscript: true });
    };

    startRecordingTimer();
    setListeningVisual(true);
    showVoiceBar(`Listening · Zero-Key Browser Mic (${profile.label}) — Tap mic to finish`);
    try {
      rec.start();
    } catch (err) {
      stopZeroKeyWebSpeechCapture({ submitTranscript: false });
      showToast(`Unable to start browser speech recognition (${err && err.message ? err.message : "error"}).`, true);
    }
  }

  function stopZeroKeyWebSpeechCapture({ submitTranscript = true } = {}) {
    const mode = state.liveMode;
    const flaggedField = state.liveRespeakField;
    const captured = state.liveInputBuffer.trim();
    const rec = state.browserRecognition;
    state.browserRecognition = null;

    if (rec) {
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch (_err) {
        // ignore
      }
    }

    stopRecordingTimer();
    setListeningVisual(false);
    hideVoiceBar();
    state.liveMode = "visit";
    state.liveRespeakField = null;

    if (submitTranscript && captured) {
      handleLiveTranscriptAction(captured, mode, flaggedField, false);
    }
  }

  function startMicCaptureByProvider(options) {
    if (state.activeVoiceProvider === "gnani-vachana") {
      startGnaniSpeechCapture(options);
    } else if (state.activeVoiceProvider === "gemini-live" && state.liveWsAvailable) {
      startLiveSpeechSession(options);
    } else {
      startZeroKeyWebSpeechCapture(options);
    }
  }

  function toggleVoiceRecording() {
    if (state.isListening) {
      if (state.gnaniRecordingActive) {
        stopGnaniSpeechCapture({ submitForTranscription: true });
      } else if (state.browserRecognition) {
        stopZeroKeyWebSpeechCapture({ submitTranscript: true });
      } else {
        stopLiveSpeechSession({ runFinalParse: true });
      }
      return;
    }
    startMicCaptureByProvider({ mode: "visit", localeOverride: state.lang });
  }

  /* Re-speak only the flagged implausible field via active voice engine */
  function startSingleFieldRespeak(flaggedField) {
    startMicCaptureByProvider({ mode: "respeak", flaggedField, localeOverride: state.lang });
  }

  /* Voice Yes / No confirmation via active voice engine */
  function listenForVoiceConfirmation() {
    startMicCaptureByProvider({ mode: "confirm", localeOverride: state.lang });
  }

  /* Simulated Voice Note runner for Demo Panel (works without mic) */
  async function runSimulatedSample(sampleKey) {
    const sample = DEMO_SAMPLES[sampleKey];
    if (!sample) return;

    if (state.mode !== "worker") {
      setMode("worker");
    }

    state.lang = sample.lang;
    syncSpeechEngineLanguage(sample.lang);
    applyTranslations();

    const matched = state.beneficiaries.find(
      (b) => b.name.toLowerCase() === sample.beneficiaryName.toLowerCase()
    );
    if (matched) {
      selectBeneficiary(matched);
    }

    state.editedFields.clear();
    state.durationSec = sample.durationSec;
    state.rawTranscript = sample.transcript;
    el.recordTimer.textContent = `${sample.durationSec.toFixed(1)} s`;
    el.liveTranscript.textContent = sample.transcript;
    el.liveTranscript.classList.remove("placeholder");
    el.speechSupportNote.classList.add("hidden");

    await runParse(sample.transcript, null, true);
  }

  /* ======================== PARSE, PLAUSIBILITY & READBACK ======================== */
  function collectCurrentOverrides() {
    if (!state.parseResult || !state.parseResult.fields) return {};
    const f = state.parseResult.fields;
    return {
      beneficiary_id: f.beneficiary_id,
      beneficiary_name: f.beneficiary_name,
      visit_type: f.visit_type,
      gestation_months: f.gestation_months,
      bp_systolic: f.bp_systolic,
      bp_diastolic: f.bp_diastolic,
      hemoglobin: f.hemoglobin,
      weight_kg: f.weight_kg,
      consent_given: f.consent_given,
    };
  }

  async function runParse(transcript, overrides, autoSpeak) {
    try {
      const payload = {
        transcript,
        language: state.lang,
        beneficiary_id: state.selectedBeneficiaryId,
        overrides: overrides || undefined,
      };
      const result = await apiFetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      state.parseResult = result;
      renderParseResult(result);

      if (autoSpeak) {
        if (result.plausibility_warnings && result.plausibility_warnings.length > 0) {
          speakText(result.plausibility_warnings[0].reprompt, state.lang, "plausibility", { userInitiated: false });
        } else if (result.alert_speech) {
          speakText(`${result.alert_speech} ${result.readback_text}`, state.lang, "danger", { userInitiated: false });
        } else if (result.readback_text) {
          speakText(result.readback_text, state.lang, "readback", { userInitiated: false });
        }
      }
    } catch (err) {
      showToast(err.message, true);
    }
  }

  function renderParseResult(result) {
    const f = result.fields;
    const warnings = result.plausibility_warnings || [];
    const dangers = result.danger_signs || [];
    const warningFields = new Set(warnings.map((w) => w.field));

    el.clearVisitBtn.classList.remove("hidden");
    el.extractedSection.classList.remove("hidden");
    el.engineTag.textContent = result.parser_engine === "local_deterministic" ? "Local Zero-Key Parser" : result.parser_engine;
    el.confidenceText.textContent = `Confidence ${Math.round((result.confidence || 0) * 100)}%`;

    if (f.beneficiary_id) {
      state.selectedBeneficiaryId = f.beneficiary_id;
      el.selectedBeneficiaryBanner.textContent = `Matched Beneficiary: ${f.beneficiary_name} (${f.visit_type})`;
      renderBeneficiaries();
    }

    el.valBeneficiary.textContent = f.beneficiary_name || "Unmatched";
    el.valVisitType.textContent = f.visit_type || "ANC";

    if (f.bp_systolic !== null && f.bp_systolic !== undefined) {
      el.valBP.textContent =
        f.bp_diastolic !== null && f.bp_diastolic !== undefined
          ? `${f.bp_systolic} / ${f.bp_diastolic} mmHg`
          : `${f.bp_systolic} mmHg (incomplete)`;
    } else {
      el.valBP.textContent = "Not mentioned";
    }

    el.valHb.textContent = f.hemoglobin !== null && f.hemoglobin !== undefined ? `${f.hemoglobin} g/dL` : "Not mentioned";
    el.valWeight.textContent = f.weight_kg !== null && f.weight_kg !== undefined ? `${f.weight_kg} kg` : "Not mentioned";
    el.valGestation.textContent = f.gestation_months ? `${f.gestation_months} months` : "—";

    const symList = (f.symptoms || []).map((s) => s.label || s);
    el.valSymptoms.textContent = symList.length ? symList.join(", ") : "None reported";
    const intList = f.interventions || [];
    el.valInterventions.textContent = intList.length ? intList.join(", ") : "None recorded";

    // Highlight cells for plausibility warnings or danger signs
    [el.cellBP, el.cellHb, el.cellWeight, el.cellGestation].forEach((c) =>
      c.classList.remove("state-warning", "state-danger")
    );
    if (warningFields.has("bp_systolic") || warningFields.has("bp_diastolic")) {
      el.cellBP.classList.add("state-warning");
    } else if (dangers.some((d) => d.code === "high_bp")) {
      el.cellBP.classList.add("state-danger");
    }
    if (warningFields.has("hemoglobin")) {
      el.cellHb.classList.add("state-warning");
    } else if (dangers.some((d) => d.code === "severe_anemia")) {
      el.cellHb.classList.add("state-danger");
    }
    if (warningFields.has("weight_kg")) el.cellWeight.classList.add("state-warning");
    if (warningFields.has("gestation_months")) el.cellGestation.classList.add("state-warning");

    // Plausibility warning banner
    if (warnings.length > 0) {
      el.plausibilityBanner.classList.remove("hidden");
      el.plausibilityList.innerHTML = warnings
        .map(
          (w) =>
            `<li>${escapeHtml(w.reprompt)} <span class="mono-num">(Expected ${escapeHtml(w.expected_range)})</span></li>`
        )
        .join("");

      const primaryField = warnings[0].field;
      el.respeakFieldBtn.onclick = () => startSingleFieldRespeak(primaryField);
      renderQuickFixInputs(primaryField, f);
    } else {
      el.plausibilityBanner.classList.add("hidden");
      el.plausibilityList.innerHTML = "";
      el.quickFixControls.innerHTML = "";
    }

    // High-contrast red danger-sign alert banner
    if (dangers.length > 0) {
      el.dangerBanner.classList.remove("hidden");
      el.dangerSignList.innerHTML = dangers
        .map((d) => `<li><strong>${escapeHtml(d.title)}:</strong> ${escapeHtml(d.guidance)}</li>`)
        .join("");
    } else {
      el.dangerBanner.classList.add("hidden");
      el.dangerSignList.innerHTML = "";
    }

    // Voice readback text
    el.readbackText.textContent = result.readback_text || "";

    // Consent checkbox sync
    el.consentCheckbox.checked = Boolean(f.consent_given);

    // Block saving while plausibility warnings remain unresolved
    el.saveVisitBtn.disabled = warnings.length > 0;
  }

  function renderQuickFixInputs(flaggedField, fields) {
    el.quickFixControls.innerHTML = "";

    if (flaggedField === "bp_systolic" || flaggedField === "bp_diastolic") {
      el.quickFixControls.innerHTML = `
        <label class="quick-fix-field">
          <span>Systolic BP</span>
          <input type="number" id="fixBpSys" min="70" max="250" placeholder="e.g. 150" value="${fields.bp_systolic ?? ""}" />
        </label>
        <label class="quick-fix-field">
          <span>Diastolic BP</span>
          <input type="number" id="fixBpDia" min="40" max="160" placeholder="e.g. 95" value="${fields.bp_diastolic ?? ""}" />
        </label>
        <button type="button" id="applyQuickFixBtn" class="quick-fix-apply-btn">Update BP</button>
      `;
      document.getElementById("applyQuickFixBtn").addEventListener("click", () => {
        const sysVal = parseInt(document.getElementById("fixBpSys").value, 10);
        const diaVal = parseInt(document.getElementById("fixBpDia").value, 10);
        const overrides = collectCurrentOverrides();
        if (!Number.isNaN(sysVal)) {
          overrides.bp_systolic = sysVal;
          state.editedFields.add("bp_systolic");
        }
        if (!Number.isNaN(diaVal)) {
          overrides.bp_diastolic = diaVal;
          state.editedFields.add("bp_diastolic");
        }
        runParse(state.rawTranscript, overrides, true);
      });
    } else if (flaggedField === "weight_kg") {
      el.quickFixControls.innerHTML = `
        <label class="quick-fix-field">
          <span>Weight (kg)</span>
          <input type="number" step="0.1" id="fixWeight" min="1" max="150" value="${fields.weight_kg ?? ""}" />
        </label>
        <button type="button" id="applyQuickFixBtn" class="quick-fix-apply-btn">Update Weight</button>
      `;
      document.getElementById("applyQuickFixBtn").addEventListener("click", () => {
        const wt = parseFloat(document.getElementById("fixWeight").value);
        const overrides = collectCurrentOverrides();
        if (!Number.isNaN(wt)) {
          overrides.weight_kg = wt;
          state.editedFields.add("weight_kg");
        }
        runParse(state.rawTranscript, overrides, true);
      });
    } else if (flaggedField === "hemoglobin") {
      el.quickFixControls.innerHTML = `
        <label class="quick-fix-field">
          <span>Hemoglobin (g/dL)</span>
          <input type="number" step="0.1" id="fixHb" min="2" max="22" value="${fields.hemoglobin ?? ""}" />
        </label>
        <button type="button" id="applyQuickFixBtn" class="quick-fix-apply-btn">Update Hb</button>
      `;
      document.getElementById("applyQuickFixBtn").addEventListener("click", () => {
        const hb = parseFloat(document.getElementById("fixHb").value);
        const overrides = collectCurrentOverrides();
        if (!Number.isNaN(hb)) {
          overrides.hemoglobin = hb;
          state.editedFields.add("hemoglobin");
        }
        runParse(state.rawTranscript, overrides, true);
      });
    }
  }

  /* ======================== SAVE VISIT & RESET ======================== */
  async function saveCurrentVisit() {
    if (!state.parseResult || !state.parseResult.fields) return;

    if ((state.parseResult.plausibility_warnings || []).length > 0) {
      showToast("Please fix the unlikely value before saving.", true);
      return;
    }

    if (!el.consentCheckbox.checked) {
      showToast(t("consentRequired"), true);
      speakText(t("consentRequired"), state.lang, "plausibility");
      return;
    }

    const f = state.parseResult.fields;
    const payload = {
      beneficiary_id: f.beneficiary_id,
      beneficiary_name: f.beneficiary_name,
      visit_type: f.visit_type,
      language: state.lang,
      raw_transcript: state.rawTranscript,
      gestation_months: f.gestation_months,
      bp_systolic: f.bp_systolic,
      bp_diastolic: f.bp_diastolic,
      hemoglobin: f.hemoglobin,
      weight_kg: f.weight_kg,
      symptoms: f.symptoms || [],
      interventions: f.interventions || [],
      duration_sec: state.durationSec || 5.0,
      consent_given: true,
      edited_fields: Array.from(state.editedFields),
    };

    try {
      const savedRes = await apiFetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const isHighRisk = savedRes.visit && savedRes.visit.risk_level === "high";
      const msg = isHighRisk ? t("savedHighRisk") : t("savedSuccess");
      showToast(msg, false);
      speakText(msg, state.lang, isHighRisk ? "danger" : "saved", { userInitiated: false });
      resetVisitForm();
      await loadBeneficiaries();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  function resetVisitForm() {
    state.rawTranscript = "";
    state.parseResult = null;
    state.editedFields.clear();
    state.durationSec = 0;
    state.liveInputBuffer = "";
    state.liveOutputBuffer = "";
    el.recordTimer.textContent = "0.0 s";
    el.liveTranscript.textContent = t("transcriptPlaceholder");
    el.liveTranscript.classList.add("placeholder");
    el.liveAssistantBox.classList.add("hidden");
    el.liveAssistantText.textContent = "";
    el.extractedSection.classList.add("hidden");
    el.dangerBanner.classList.add("hidden");
    el.plausibilityBanner.classList.add("hidden");
    el.clearVisitBtn.classList.add("hidden");
    el.consentCheckbox.checked = false;
  }

  /* ======================== SUPERVISOR DASHBOARD ======================== */
  function renderMetrics() {
    const m = state.metrics;
    if (!m) return;

    el.kpiAvgSeconds.textContent = `${m.avg_record_seconds} s`;
    const avgOk = m.avg_record_seconds < 60;
    el.kpiAvgStatus.textContent = avgOk ? "On target (< 60 s)" : "Above 60 s target";
    el.kpiAvgStatus.className = "kpi-target " + (avgOk ? "pass" : "watch");

    el.kpiSameDayPct.textContent = `${m.same_day_pct}%`;
    const sdOk = m.same_day_pct >= 90;
    el.kpiSameDayStatus.textContent = sdOk ? "On target (≥ 90%)" : "Below 90% target";
    el.kpiSameDayStatus.className = "kpi-target " + (sdOk ? "pass" : "watch");

    el.kpiFollowupPct.textContent = `${m.followup_48h_pct}%`;
    const fuOk = m.followup_48h_pct >= 80;
    const pendingCount = m.counts ? m.counts.followups_pending : 0;
    el.kpiFollowupStatus.textContent = fuOk
      ? `On target (≥ 80% · ${pendingCount} pending)`
      : `Needs action (≥ 80% · ${pendingCount} pending)`;
    el.kpiFollowupStatus.className = "kpi-target " + (fuOk ? "pass" : "watch");

    el.kpiAccuracyPct.textContent = `${m.accuracy_pct}%`;
    const accOk = m.accuracy_pct >= 95;
    el.kpiAccuracyStatus.textContent = accOk ? "On target (≥ 95%)" : "Review audits (≥ 95% target)";
    el.kpiAccuracyStatus.className = "kpi-target " + (accOk ? "pass" : "watch");
  }

  function renderAuditVisits() {
    const visits = state.visits;
    if (!visits.length) {
      el.auditVisitsList.innerHTML = `<div class="empty-state">No visits match the selected risk filter.</div>`;
      return;
    }

    el.auditVisitsList.innerHTML = "";
    visits.forEach((v) => {
      const item = document.createElement("article");
      item.className = "audit-item";

      const bpStr = v.bp_systolic ? `BP ${v.bp_systolic}/${v.bp_diastolic ?? "?"}` : "BP —";
      const hbStr = v.hemoglobin ? `Hb ${v.hemoglobin}` : "";
      const wtStr = v.weight_kg ? `Wt ${v.weight_kg} kg` : "";
      const vitalsSummary = [bpStr, hbStr, wtStr].filter(Boolean).join(" · ");
      const riskLabel = v.risk_level === "high" ? "High Risk" : v.risk_level === "moderate" ? "Moderate" : "Normal";
      const dangerSummary = (v.danger_signs || []).map((d) => d.title).join(", ");
      const recordedShort = (v.recorded_at || "").replace("T", " ").slice(0, 16) + " UTC";

      item.innerHTML = `
        <div class="audit-info-col">
          <div class="audit-title-row">
            <span class="audit-name">${escapeHtml(v.beneficiary_name)}</span>
            <span class="risk-label risk-${escapeHtml(v.risk_level)}">${escapeHtml(riskLabel)}</span>
            <span class="quiet-meta mono-num">${escapeHtml(v.visit_type)} · ${v.duration_sec}s</span>
          </div>
          <div class="audit-meta">
            Recorded ${escapeHtml(recordedShort)} · Consent: ${v.consent_given ? "Confirmed" : "Missing"} · Audit: ${escapeHtml(v.audit_status)}
          </div>
          <div class="audit-vitals mono-num">${escapeHtml(vitalsSummary)}</div>
          ${dangerSummary ? `<div class="audit-meta" style="color: var(--danger-dark); font-weight: 600;">Flagged: ${escapeHtml(dangerSummary)}</div>` : ""}
        </div>

        <div class="audit-transcript-col">
          <span class="field-kicker">Original Spoken Transcript (${escapeHtml(v.language)})</span>
          <p class="audit-transcript-quote">“${escapeHtml(v.raw_transcript || "No transcript stored")}”</p>
        </div>

        <div class="audit-actions">
          <button type="button" class="audit-action-btn ${v.audit_status === "verified" ? "verify-active" : ""}" data-audit-id="${v.id}" data-audit-status="verified">
            ${v.audit_status === "verified" ? "✓ Verified" : "Mark Verified"}
          </button>
          <button type="button" class="audit-action-btn ${v.audit_status === "corrected" ? "correct-active" : ""}" data-audit-id="${v.id}" data-audit-status="corrected">
            ${v.audit_status === "corrected" ? "Corrected" : "Mark Corrected"}
          </button>
          ${
            v.followup_required
              ? v.followup_completed
                ? `<button type="button" class="audit-action-btn followup-done" disabled>✓ 48h Follow-Up Done</button>`
                : `<button type="button" class="audit-action-btn followup-btn" data-followup-id="${v.id}">Complete 48h Follow-Up</button>`
              : ""
          }
        </div>
      `;

      el.auditVisitsList.appendChild(item);
    });

    el.auditVisitsList.querySelectorAll("[data-audit-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-audit-id");
        const status = btn.getAttribute("data-audit-status");
        try {
          const res = await apiFetch(`/api/visits/${id}/audit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status, notes: `Marked ${status} by Health Officer` }),
          });
          state.metrics = res.metrics;
          showToast(`Visit #${id} marked as ${status}. Accuracy KPI updated.`);
          await loadSupervisorData();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    el.auditVisitsList.querySelectorAll("[data-followup-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-followup-id");
        try {
          const res = await apiFetch(`/api/visits/${id}/followup`, { method: "POST" });
          state.metrics = res.metrics;
          showToast(`48-hour follow-up completed for Visit #${id}.`);
          await loadSupervisorData();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  /* ======================== UTILITIES & EVENT WIRING ======================== */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function wireEvents() {
    el.langBtns().forEach((btn) => {
      btn.addEventListener("click", () => setLanguage(btn.getAttribute("data-lang")));
    });

    el.modeToggleBtn.addEventListener("click", () => {
      setMode(state.mode === "worker" ? "supervisor" : "worker");
    });

    el.demoPanelToggle.addEventListener("click", () => {
      const willHide = !el.demoPanel.classList.contains("hidden");
      el.demoPanel.classList.toggle("hidden", willHide);
      el.demoPanelToggle.setAttribute("aria-expanded", String(!willHide));
    });

    document.querySelectorAll("[data-sample]").forEach((btn) => {
      btn.addEventListener("click", () => runSimulatedSample(btn.getAttribute("data-sample")));
    });

    el.readScheduleBtn.addEventListener("click", readScheduleAloud);
    el.mainMicBtn.addEventListener("click", toggleVoiceRecording);
    el.clearVisitBtn.addEventListener("click", resetVisitForm);
    el.rerecordBtn.addEventListener("click", () => {
      resetVisitForm();
      showToast("Ready to re-record. Tap the mic button to speak again.");
    });
    el.saveVisitBtn.addEventListener("click", saveCurrentVisit);

    el.playReadbackBtn.addEventListener("click", () => {
      if (state.parseResult && state.parseResult.readback_text) {
        const hasWarn = (state.parseResult.plausibility_warnings || []).length > 0;
        speakText(state.parseResult.readback_text, state.lang, hasWarn ? "plausibility" : "readback");
      }
    });

    el.repeatAlertBtn.addEventListener("click", () => {
      if (state.parseResult && state.parseResult.alert_speech) {
        speakText(state.parseResult.alert_speech, state.lang, "danger");
      }
    });

    el.stopVoiceBtn.addEventListener("click", () => {
      if (state.isListening) {
        if (state.gnaniRecordingActive) {
          stopGnaniSpeechCapture({ submitForTranscription: false });
        } else if (state.browserRecognition) {
          stopZeroKeyWebSpeechCapture({ submitTranscript: false });
        } else {
          stopLiveSpeechSession({ runFinalParse: false });
        }
      }
      stopVoicePlayback();
    });

    if (el.voicePersonaSelect) {
      el.voicePersonaSelect.addEventListener("change", () => {
        state.voiceName = el.voicePersonaSelect.value || "Shivani";
        window.localStorage.setItem("sahayika_voice", state.voiceName);
        if (state.activeVoiceProvider === "gnani-vachana") {
          el.settingVoiceEngine.textContent = `Gnani Vachana (${state.voiceName} · prisma-v3.0 / timbre-v3.0)`;
        } else if (state.geminiVoiceAvailable) {
          el.settingVoiceEngine.textContent = `Gemini 3.8 Live (${state.voiceName} · /api/live)`;
        }
      });
    }

    if (el.testVoiceBtn) {
      el.testVoiceBtn.addEventListener("click", () => {
        const samples = {
          "kn-IN": "ನಮಸ್ಕಾರ, ನಾನು ಸಹಾಯಿಕಾ. ಇಂದಿನ ಭೇಟಿ ವಿವರಗಳನ್ನು ಸುಲಭವಾಗಿ ದಾಖಲಿಸಲು ನಾನು ನಿಮಗೆ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.",
          "hi-IN": "नमस्ते, मैं सहायिका हूँ। आज की विजिट आसानी से दर्ज करने में मैं आपकी मदद करूँगी।",
          "en-IN": "Namaste, I am Sahayika. I will read back your home visit details clearly and alert you if any danger signs appear.",
        };
        speakText(samples[state.lang] || samples["en-IN"], state.lang, "schedule");
      });
    }

    el.voiceConfirmBtn.addEventListener("click", listenForVoiceConfirmation);

    // Filter buttons in Supervisor view
    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.riskFilter = btn.getAttribute("data-risk") || "all";
        loadSupervisorData();
      });
    });

    // Dialog triggers
    el.addBeneficiaryBtn.addEventListener("click", () => el.addBeneficiaryDialog.showModal());
    el.settingsBtn.addEventListener("click", async () => {
      await loadSettings();
      el.settingsDialog.showModal();
    });

    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dlg = document.getElementById(btn.getAttribute("data-close-dialog"));
        if (dlg && dlg.open) dlg.close();
      });
    });

    el.addBeneficiaryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("newBenName").value.trim();
      if (!name) return;
      const gestRaw = document.getElementById("newBenGestation").value.trim();
      const payload = {
        name,
        category: document.getElementById("newBenCategory").value,
        age_display: document.getElementById("newBenAge").value.trim() || "25 yrs",
        ward: document.getElementById("newBenWard").value.trim() || "Ward 1",
        due_visit_type: document.getElementById("newBenVisitType").value,
        gestation_months: gestRaw ? parseInt(gestRaw, 10) : null,
        due_note: document.getElementById("newBenNote").value.trim() || "Scheduled home visit",
      };
      try {
        const res = await apiFetch("/api/beneficiaries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        el.addBeneficiaryForm.reset();
        el.addBeneficiaryDialog.close();
        await loadBeneficiaries();
        if (res.beneficiary) selectBeneficiary(res.beneficiary);
        showToast(`Added ${name} to Morning Due List.`);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  async function init() {
    wireEvents();
    if (window.innerWidth <= 640) {
      el.demoPanel.classList.add("hidden");
      el.demoPanelToggle.setAttribute("aria-expanded", "false");
    }
    applyTranslations();
    await Promise.all([loadSettings(), loadBeneficiaries()]);
  }

  init();
})();
