import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  BookOpenCheck,
  Check,
  ChevronDown,
  CircleAlert,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Headphones,
  LockKeyhole,
  Menu,
  MessageCircle,
  Phone,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
  UserRoundCheck,
  X,
} from 'lucide-react'
import {
  analyze,
  authenticate,
  deleteAccountReport,
  getCurrentUser,
  getHealth,
  listSavedReports,
  saveAccountReport,
  signOut,
  type AnalysisMode,
  type AnalysisResult,
  type RiskLevel,
  type SavedReport,
  type User,
} from './services/api'

type Language = 'en' | 'hi'
type ChatMessage = { role: 'assistant' | 'user' | 'error'; text: string }

const t = {
  en: {
    nav: ['The threat', 'Stay safe', 'Get help', 'About'],
    talkToUs: 'Talk to Safety Guide',
    eyebrow: 'AWARENESS IS YOUR FIRST LINE OF DEFENCE',
    heroTitle: 'A call can sound official.',
    heroAccent: 'A scam can too.',
    heroBody: 'No government agency can put you under “digital arrest”. Learn the warning signs, take back control, and know exactly where to turn.',
    explore: 'Know the warning signs',
    trusted: 'Built for awareness. Grounded in official resources.',
    urgentLabel: 'Being threatened right now?',
    urgentTitle: 'Stop. Don’t pay. Get help.',
    urgentBody: 'End the call. Tell someone you trust. If you have lost money to cyber fraud, call 1930 immediately.',
    call1930: 'Call 1930',
    emergencyNote: 'National Cyber Crime Helpline · India',
    threatKicker: 'UNDERSTAND THE THREAT',
    threatTitle: '“Digital arrest” is a scam.',
    threatBody: 'Scammers impersonate police, CBI, customs, or other officials to make you panic and demand money.',
    redFlags: [
      ['They keep you on a video call', 'A “digital arrest” is not a real legal process. Pressure and isolation are tactics.'],
      ['They demand money or “verification”', 'No legitimate authority asks for payment, deposits, or transfers to prove innocence.'],
      ['They tell you not to speak to anyone', 'Secrecy is a warning sign. Real law enforcement does not stop you from contacting family.'],
    ],
    redFlagTag: '3 SIGNS TO WATCH FOR',
    guideKicker: 'YOUR NEXT MOVE',
    guideTitle: 'A simple plan. A safer you.',
    guideBody: 'Keep this four-step guide in mind. You do not have to handle a threatening call alone.',
    steps: [
      ['Hang up', 'End the call. Do not stay on video, share your screen, or follow instructions.'],
      ['Protect your details', 'Never share OTPs, passwords, Aadhaar or bank details. Do not install apps they suggest.'],
      ['Tell someone', 'Contact a trusted family member or friend. Save call details, messages, and payment records.'],
      ['Report it', 'For financial cyber fraud, call 1930 promptly. Report at the official National Cyber Crime Reporting Portal.'],
    ],
    reportingKicker: 'OFFICIAL HELP, ONE CLICK AWAY',
    reportingTitle: 'Report through the right channel.',
    reportingBody: 'CyberRakshak is an independent awareness project, not a government service. These official resources can help you take the next step.',
    portalTitle: 'National Cyber Crime Reporting Portal',
    portalBody: 'Report cybercrime online through the Ministry of Home Affairs portal.',
    portalAction: 'Visit cybercrime.gov.in',
    helplineTitle: 'Cyber fraud helpline',
    helplineBody: 'Call 1930 as soon as possible if money has been lost to a cyber financial fraud.',
    helplineAction: 'Call 1930 now',
    sancharTitle: 'Sanchar Saathi',
    sancharBody: 'Use the Department of Telecommunications portal to check or report suspected fraudulent communications.',
    sancharAction: 'Visit Sanchar Saathi',
    learnMore: 'Official resources open in a new tab',
    assistantKicker: 'CYBERRAKSHAK SAFETY GUIDE',
    assistantTitle: 'Not sure what to do?',
    assistantBody: 'Ask a question and get a calm, practical next step. You’re in control.',
    botGreeting: 'I can help you think through a suspicious call, message, or link. What happened?',
    quickPrompts: ['They say I’m under digital arrest', 'I already shared an OTP', 'I sent money'],
    analysisModes: { chat: 'Safety chat', message: 'SMS / message', url: 'Suspicious URL', call: 'Call transcript', report: 'Incident summary' },
    chatInput: 'Ask about a suspicious call or message…',
    messageInput: 'Paste the suspicious SMS or message text…',
    urlInput: 'Paste a URL to inspect as text only…',
    callInput: 'Paste the call transcript. Do not include private account details…',
    reportInput: 'Describe the incident using only details you are comfortable sharing…',
    analyzeButton: 'Analyze safely',
    loading: 'Reviewing your input…',
    serverMissing: 'The CyberRakshak API server is not running. Start the app with npm run dev:all.',
    aiMissing: 'AI is not configured. Add AI_API_KEY to the server .env file and restart the app.',
    aiReady: 'AI configured',
    aiNotConfigured: 'AI not configured',
    aiUnavailable: 'AI service unavailable',
    resultTitle: 'AI-generated assessment',
    riskLevel: 'Risk level',
    riskLevels: { low: 'Low', moderate: 'Moderate', high: 'High', urgent: 'Urgent' },
    signalsTitle: 'Signals identified',
    recommendationsTitle: 'Recommended next steps',
    officialResourcesTitle: 'Official resources',
    sourcesNotLive: 'Official links are listed by CyberRakshak; website availability was not checked live.',
    urlNotOpened: 'The URL was not opened, fetched, or checked against live threat data.',
    sanitizedReportTitle: 'Sanitized incident summary',
    saveConsent: 'I consent to save this sanitized incident summary. It will not be saved unless I choose a save option.',
    saveOnDevice: 'Save in this browser',
    saveToAccount: 'Save to account',
    savedLocally: 'Saved only in this browser. It has not been uploaded.',
    reportSaved: 'Report saved to your account.',
    savedReports: 'Saved reports',
    noSavedReports: 'No saved reports yet.',
    deleteReport: 'Delete permanently',
    accountTitle: 'Optional account',
    accountHint: 'Sign in only if you want to save reports across devices.',
    email: 'Email',
    password: 'Password (12+ characters)',
    login: 'Sign in',
    register: 'Create account',
    logout: 'Sign out',
    close: 'Close',
    deleteConfirm: 'Permanently delete this saved report?',
    privacyNote: 'Ordinary chat history is never saved. Text is redacted on this server before being sent to the configured AI provider. URLs are inspected as text and never opened.',
    aiPartial: 'Some specialist agents did not respond. This assessment is incomplete.',
    noResult: 'Your analysis will appear here. Nothing is stored unless you explicitly save a report.',
    aboutKicker: 'ABOUT THE PROJECT',
    aboutTitle: 'Safer choices start with clear information.',
    aboutBody: 'CyberRakshak is a student-led awareness project designed to help Indian citizens recognise digital arrest scams and find official reporting options. It is not affiliated with any government department.',
    aboutPoint1: 'Plain-language guidance',
    aboutPoint2: 'Hindi + English support',
    aboutPoint3: 'Official reporting links',
    footerTagline: 'Your Digital Safety, Our Priority.',
    footerDisclaimer: 'Independent awareness project · Not affiliated with the Government of India',
    footerHelp: 'Emergency cyber financial fraud? Call 1930',
    backTop: 'Back to top',
    langEnglish: 'English',
    langHindi: 'हिन्दी',
    footerNav: ['The threat', 'Stay safe', 'Get help'],
  },
  hi: {
    nav: ['खतरे को जानें', 'सुरक्षित रहें', 'मदद पाएँ', 'परियोजना'],
    talkToUs: 'सुरक्षा गाइड से बात करें',
    eyebrow: 'जागरूकता आपकी सुरक्षा की पहली ढाल है',
    heroTitle: 'कॉल असली लग सकती है।',
    heroAccent: 'पर वह धोखा भी हो सकता है।',
    heroBody: 'कोई सरकारी एजेंसी आपको “डिजिटल अरेस्ट” नहीं कर सकती। चेतावनी के संकेत पहचानें, नियंत्रण अपने हाथ में लें और सही मदद तक पहुँचें।',
    explore: 'चेतावनी के संकेत जानें',
    trusted: 'जागरूकता के लिए बनाया गया। आधिकारिक संसाधनों पर आधारित।',
    urgentLabel: 'अभी धमकी भरा कॉल आ रहा है?',
    urgentTitle: 'रुकें। पैसे न दें। मदद लें।',
    urgentBody: 'कॉल काट दें। किसी भरोसेमंद व्यक्ति को बताएं। साइबर धोखाधड़ी में पैसे खोए हैं, तो तुरंत 1930 पर कॉल करें।',
    call1930: '1930 पर कॉल करें',
    emergencyNote: 'राष्ट्रीय साइबर अपराध हेल्पलाइन · भारत',
    threatKicker: 'खतरे को समझें',
    threatTitle: '“डिजिटल अरेस्ट” एक धोखाधड़ी है।',
    threatBody: 'धोखेबाज़ पुलिस, CBI, कस्टम या अन्य अधिकारियों का रूप लेकर डराते हैं और पैसे मांगते हैं।',
    redFlags: [
      ['वे आपको वीडियो कॉल पर रोके रखते हैं', '“डिजिटल अरेस्ट” कोई वास्तविक कानूनी प्रक्रिया नहीं है। दबाव और अलग-थलग करना उनकी चाल है।'],
      ['वे पैसे या “सत्यापन” के लिए कहते हैं', 'कोई वैध अधिकारी निर्दोष साबित करने के लिए भुगतान, जमा या पैसे ट्रांसफर करने को नहीं कहता।'],
      ['वे किसी से बात न करने को कहते हैं', 'गोपनीयता बनाए रखने का दबाव चेतावनी है। असली पुलिस परिवार से बात करने से नहीं रोकती।'],
    ],
    redFlagTag: 'ध्यान देने योग्य 3 संकेत',
    guideKicker: 'अब क्या करें',
    guideTitle: 'आसान योजना। सुरक्षित आप।',
    guideBody: 'इन चार चरणों को याद रखें। धमकी भरे कॉल का सामना आपको अकेले नहीं करना है।',
    steps: [
      ['कॉल काट दें', 'कॉल समाप्त करें। वीडियो पर न रहें, स्क्रीन साझा न करें और निर्देश न मानें।'],
      ['अपनी जानकारी सुरक्षित रखें', 'OTP, पासवर्ड, आधार या बैंक जानकारी न दें। उनके कहने पर कोई ऐप इंस्टॉल न करें।'],
      ['किसी भरोसेमंद व्यक्ति को बताएं', 'परिवार या मित्र से संपर्क करें। कॉल, संदेश और भुगतान का रिकॉर्ड सुरक्षित रखें।'],
      ['शिकायत दर्ज करें', 'वित्तीय साइबर धोखाधड़ी में जल्द 1930 पर कॉल करें। आधिकारिक राष्ट्रीय साइबर अपराध पोर्टल पर रिपोर्ट करें।'],
    ],
    reportingKicker: 'आधिकारिक मदद, एक क्लिक दूर',
    reportingTitle: 'सही माध्यम से शिकायत करें।',
    reportingBody: 'CyberRakshak एक स्वतंत्र जागरूकता परियोजना है, सरकारी सेवा नहीं। अगले कदम के लिए इन आधिकारिक संसाधनों का उपयोग करें।',
    portalTitle: 'राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल',
    portalBody: 'गृह मंत्रालय के पोर्टल पर ऑनलाइन साइबर अपराध की शिकायत दर्ज करें।',
    portalAction: 'cybercrime.gov.in पर जाएँ',
    helplineTitle: 'साइबर धोखाधड़ी हेल्पलाइन',
    helplineBody: 'साइबर वित्तीय धोखाधड़ी में पैसे खोए हों तो जल्द से जल्द 1930 पर कॉल करें।',
    helplineAction: 'अभी 1930 पर कॉल करें',
    sancharTitle: 'संचार साथी',
    sancharBody: 'संदिग्ध धोखाधड़ी वाले संचार की जाँच या रिपोर्ट के लिए दूरसंचार विभाग के पोर्टल का उपयोग करें।',
    sancharAction: 'संचार साथी पर जाएँ',
    learnMore: 'आधिकारिक संसाधन नए टैब में खुलेंगे',
    assistantKicker: 'CYBERRAKSHAK सुरक्षा गाइड',
    assistantTitle: 'समझ नहीं आ रहा क्या करें?',
    assistantBody: 'सवाल पूछें और शांत, व्यावहारिक अगला कदम जानें। नियंत्रण आपके हाथ में है।',
    botGreeting: 'मैं संदिग्ध कॉल, संदेश या लिंक को समझने में आपकी मदद कर सकता हूँ। क्या हुआ?',
    quickPrompts: ['वे डिजिटल अरेस्ट कह रहे हैं', 'मैंने OTP साझा किया', 'मैंने पैसे भेजे'],
    analysisModes: { chat: 'सुरक्षा चैट', message: 'SMS / संदेश', url: 'संदिग्ध URL', call: 'कॉल ट्रांसक्रिप्ट', report: 'घटना सारांश' },
    chatInput: 'संदिग्ध कॉल या संदेश के बारे में पूछें…',
    messageInput: 'संदिग्ध SMS या संदेश का टेक्स्ट यहाँ डालें…',
    urlInput: 'सिर्फ टेक्स्ट के रूप में URL जाँचने के लिए डालें…',
    callInput: 'कॉल ट्रांसक्रिप्ट डालें। निजी खाते की जानकारी न दें…',
    reportInput: 'घटना का विवरण केवल उतना दें जितना साझा करना चाहते हैं…',
    analyzeButton: 'सुरक्षित विश्लेषण करें',
    loading: 'आपकी जानकारी की जाँच हो रही है…',
    serverMissing: 'CyberRakshak API सर्वर चालू नहीं है। npm run dev:all से ऐप शुरू करें।',
    aiMissing: 'AI कॉन्फ़िगर नहीं है। सर्वर की .env फ़ाइल में AI_API_KEY जोड़कर ऐप फिर शुरू करें।',
    aiReady: 'AI कॉन्फ़िगर है',
    aiNotConfigured: 'AI कॉन्फ़िगर नहीं है',
    aiUnavailable: 'AI सेवा उपलब्ध नहीं',
    resultTitle: 'AI-जनित आकलन',
    riskLevel: 'जोखिम स्तर',
    riskLevels: { low: 'कम', moderate: 'मध्यम', high: 'अधिक', urgent: 'तत्काल' },
    signalsTitle: 'पहचाने गए संकेत',
    recommendationsTitle: 'सुझाए गए अगले कदम',
    officialResourcesTitle: 'आधिकारिक संसाधन',
    sourcesNotLive: 'आधिकारिक लिंक CyberRakshak द्वारा दिए गए हैं; वेबसाइट की उपलब्धता की लाइव जाँच नहीं हुई।',
    urlNotOpened: 'URL खोला या फ़ेच नहीं किया गया और लाइव खतरा डेटा से जाँचा नहीं गया।',
    sanitizedReportTitle: 'साफ़ किया गया घटना सारांश',
    saveConsent: 'मैं इस साफ़ किए गए घटना सारांश को सेव करने की सहमति देता/देती हूँ। सेव विकल्प चुनने तक यह सेव नहीं होगा।',
    saveOnDevice: 'इस ब्राउज़र में सेव करें',
    saveToAccount: 'अकाउंट में सेव करें',
    savedLocally: 'केवल इसी ब्राउज़र में सेव हुआ। इसे अपलोड नहीं किया गया।',
    reportSaved: 'रिपोर्ट आपके अकाउंट में सेव हुई।',
    savedReports: 'सेव की गई रिपोर्ट',
    noSavedReports: 'अभी कोई रिपोर्ट सेव नहीं है।',
    deleteReport: 'स्थायी रूप से हटाएँ',
    accountTitle: 'वैकल्पिक अकाउंट',
    accountHint: 'डिवाइसों के बीच रिपोर्ट सेव करनी हो तभी साइन इन करें।',
    email: 'ईमेल',
    password: 'पासवर्ड (12+ अक्षर)',
    login: 'साइन इन',
    register: 'अकाउंट बनाएँ',
    logout: 'साइन आउट',
    close: 'बंद करें',
    deleteConfirm: 'यह सेव रिपोर्ट स्थायी रूप से हटाएँ?',
    privacyNote: 'सामान्य चैट इतिहास कभी सेव नहीं होता। कॉन्फ़िगर किए AI प्रदाता को भेजने से पहले सर्वर पर टेक्स्ट से निजी जानकारी हटाई जाती है। URL केवल टेक्स्ट की तरह जाँचे जाते हैं, खोले नहीं जाते।',
    aiPartial: 'कुछ विशेषज्ञ एजेंटों ने जवाब नहीं दिया। यह आकलन अधूरा है।',
    noResult: 'आपका विश्लेषण यहाँ दिखाई देगा। स्पष्ट रूप से सेव करने तक कुछ भी संग्रहीत नहीं होता।',
    aboutKicker: 'परियोजना के बारे में',
    aboutTitle: 'स्पष्ट जानकारी से सुरक्षित निर्णय शुरू होते हैं।',
    aboutBody: 'CyberRakshak एक छात्र-नेतृत्व वाली जागरूकता परियोजना है, जो भारतीय नागरिकों को डिजिटल अरेस्ट धोखाधड़ी पहचानने और आधिकारिक शिकायत विकल्प खोजने में मदद करती है। यह किसी सरकारी विभाग से संबद्ध नहीं है।',
    aboutPoint1: 'सरल भाषा में मार्गदर्शन',
    aboutPoint2: 'हिंदी + अंग्रेज़ी सहायता',
    aboutPoint3: 'आधिकारिक शिकायत लिंक',
    footerTagline: 'आपकी डिजिटल सुरक्षा, हमारी प्राथमिकता।',
    footerDisclaimer: 'स्वतंत्र जागरूकता परियोजना · भारत सरकार से संबद्ध नहीं',
    footerHelp: 'साइबर वित्तीय धोखाधड़ी? 1930 पर कॉल करें',
    backTop: 'ऊपर जाएँ',
    langEnglish: 'English',
    langHindi: 'हिन्दी',
    footerNav: ['खतरे को जानें', 'सुरक्षित रहें', 'मदद पाएँ'],
  },
} as const

const navIds = ['threat', 'guide', 'report', 'about']
const officialLinks = {
  cybercrime: 'https://cybercrime.gov.in/',
  sancharsaathi: 'https://sancharsaathi.gov.in/',
  mha: 'https://www.mha.gov.in/',
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <a className={`brand ${small ? 'brand-small' : ''}`} href="#top" aria-label="CyberRakshak home">
      <span className="brand-mark"><Shield aria-hidden="true" /><span className="brand-check"><Check aria-hidden="true" /></span></span>
      <span className="brand-name">Cyber<span>Rakshak</span></span>
    </a>
  )
}

function SectionHeading({ kicker, title, body, light = false }: { kicker: string; title: string; body?: string; light?: boolean }) {
  return (
    <div className={`section-heading ${light ? 'section-heading-light' : ''}`}>
      <span className="eyebrow">{kicker}</span>
      <h2>{title}</h2>
      {body && <p>{body}</p>}
    </div>
  )
}

function ExternalAnchor({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<ExternalLink size={14} aria-hidden="true" /></a>
}

const localReportKey = 'cyberrakshak.savedReports.v1'

function readLocalReports(): SavedReport[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(localReportKey) ?? '[]')
    return Array.isArray(stored) ? stored.filter((item): item is SavedReport =>
      typeof item?.id === 'string' && typeof item?.createdAt === 'string' && typeof item?.report?.text === 'string',
    ) : []
  } catch {
    return []
  }
}

function SafetyChat({ language, copy }: { language: Language; copy: typeof t.en | typeof t.hi }) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'assistant', text: copy.botGreeting }])
  const [mode, setMode] = useState<AnalysisMode>('chat')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorCode, setErrorCode] = useState('')
  const [requestError, setRequestError] = useState('')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [consent, setConsent] = useState(false)
  const [notice, setNotice] = useState('')
  const [health, setHealth] = useState<{ aiConfigured: boolean; aiModel: string } | null>(null)
  const [healthError, setHealthError] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [accountDialog, setAccountDialog] = useState(false)
  const [accountMode, setAccountMode] = useState<'login' | 'register'>('login')
  const [accountEmail, setAccountEmail] = useState('')
  const [accountPassword, setAccountPassword] = useState('')
  const [accountError, setAccountError] = useState('')
  const [savedReports, setSavedReports] = useState<SavedReport[]>(readLocalReports)
  const [accountReports, setAccountReports] = useState<SavedReport[]>([])

  useEffect(() => {
    getHealth().then((status) => {
      setHealth(status)
      setHealthError('')
    }).catch((error) => {
      setHealth(null)
      setHealthError(error instanceof Error ? error.message : copy.serverMissing)
    })
    getCurrentUser().then(({ user: currentUser }) => {
      setUser(currentUser)
      if (currentUser) listSavedReports().then(({ reports }) => setAccountReports(reports)).catch((error) => setAccountError(error instanceof Error ? error.message : copy.serverMissing))
    }).catch((error) => {
      setUser(null)
      setAccountError(error instanceof Error ? error.message : copy.serverMissing)
    })
  }, [])

  const inputLabel = {
    chat: copy.chatInput,
    message: copy.messageInput,
    url: copy.urlInput,
    call: copy.callInput,
    report: copy.reportInput,
  }[mode]

  async function sendMessage(value: string) {
    const trimmed = value.trim()
    if (!trimmed || busy) return
    setInput('')
    setErrorCode('')
    setRequestError('')
    setNotice('')
    setResult(null)
    setConsent(false)
    setBusy(true)
    if (mode === 'chat') setMessages((current) => [...current, { role: 'user', text: trimmed }])
    try {
      const response = await analyze(mode, trimmed, language)
      if (mode === 'chat') {
        setMessages((current) => [...current, { role: 'assistant', text: response.reply ?? '' }])
      } else {
        setResult(response)
      }
    } catch (error) {
      const code = error instanceof Error && 'code' in error ? String(error.code) : 'REQUEST_FAILED'
      setErrorCode(code)
      const text = code === 'AI_NOT_CONFIGURED' ? copy.aiMissing
        : code === 'SERVER_UNAVAILABLE' ? copy.serverMissing
          : error instanceof Error ? error.message : copy.aiUnavailable
      setRequestError(text)
      if (mode === 'chat') setMessages((current) => [...current, { role: 'error', text }])
    } finally {
      setBusy(false)
    }
  }

  function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  function saveInBrowser() {
    if (!consent || !result?.sanitizedReport) return
    try {
      const report = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), report: { text: result.sanitizedReport } }
      const next = [report, ...readLocalReports()]
      localStorage.setItem(localReportKey, JSON.stringify(next))
      setSavedReports(next)
      setNotice(copy.savedLocally)
    } catch {
      setNotice(language === 'en' ? 'This browser could not save the report. Check browser storage settings.' : 'इस ब्राउज़र में रिपोर्ट सेव नहीं हो सकी। ब्राउज़र स्टोरेज सेटिंग जाँचें।')
    }
  }

  async function removeReport(id: string, local: boolean) {
    if (!window.confirm(copy.deleteConfirm)) return
    try {
      if (local) {
        const next = readLocalReports().filter((report) => report.id !== id)
        localStorage.setItem(localReportKey, JSON.stringify(next))
        setSavedReports(next)
      } else {
        await deleteAccountReport(id)
        setAccountReports((current) => current.filter((report) => report.id !== id))
      }
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : copy.aiUnavailable)
    }
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAccountError('')
    try {
      const { user: signedIn } = await authenticate(accountMode, accountEmail, accountPassword)
      setUser(signedIn)
      setAccountPassword('')
      setAccountDialog(false)
      setAccountReports((await listSavedReports()).reports)
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : copy.aiUnavailable)
    }
  }

  async function saveToAccount() {
    if (!consent || !result?.sanitizedReport) return
    if (!user) {
      setAccountMode('login')
      setAccountDialog(true)
      return
    }
    try {
      await saveAccountReport(result.sanitizedReport, consent)
      setAccountReports((await listSavedReports()).reports)
      setNotice(copy.reportSaved)
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : copy.aiUnavailable)
    }
  }

  async function logout() {
    try {
      await signOut()
      setUser(null)
      setAccountReports([])
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : copy.aiUnavailable)
    }
  }

  const risk = result?.riskLevel ?? 'moderate'
  const levelLabel: Record<RiskLevel, string> = copy.riskLevels

  return (
    <div className="chat-card">
      <div className="chat-top">
        <div className="chat-avatar"><Sparkles size={19} aria-hidden="true" /></div>
        <div><strong>Rakshak</strong><span><i className={health?.aiConfigured ? 'status-ready' : ''} />{health ? health.aiConfigured ? `${copy.aiReady} · ${health.aiModel}` : copy.aiNotConfigured : healthError || copy.aiUnavailable}</span></div>
        <span className="chat-lock"><LockKeyhole size={15} aria-hidden="true" /></span>
      </div>
      <div className="analysis-modes" role="tablist" aria-label={language === 'en' ? 'Choose analysis tool' : 'विश्लेषण टूल चुनें'}>
        {(Object.keys(copy.analysisModes) as AnalysisMode[]).map((value) => (
          <button type="button" role="tab" aria-selected={mode === value} className={mode === value ? 'mode-active' : ''} key={value} onClick={() => { setMode(value); setResult(null); setErrorCode(''); setNotice('') }}>
            {copy.analysisModes[value]}
          </button>
        ))}
      </div>
      <div className="chat-messages" aria-live="polite" aria-busy={busy}>
        {mode === 'chat' ? messages.map((message, index) => (
          <div className={`chat-message ${message.role}`} key={`${index}-${message.role}`}>
            {message.role !== 'user' && <span className="mini-avatar"><ShieldCheck size={14} aria-hidden="true" /></span>}
            <p>{message.text}</p>
          </div>
        )) : !result && !busy && <p className="empty-state">{copy.noResult}</p>}
        {busy && <div className="loading-state"><span className="loading-dots" />{copy.loading}</div>}
      </div>
      {mode === 'chat' && (
        <div className="quick-prompts">
          {copy.quickPrompts.map((prompt) => <button key={prompt} onClick={() => void sendMessage(prompt)} disabled={busy}>{prompt}</button>)}
        </div>
      )}
      <form className="chat-form analysis-form" onSubmit={submitMessage}>
        <label className="sr-only" htmlFor="chat-input">{inputLabel}</label>
        <textarea id="chat-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder={inputLabel} maxLength={6000} rows={mode === 'chat' ? 2 : 4} disabled={busy} />
        <button type="submit" aria-label={copy.analyzeButton} disabled={!input.trim() || busy}><Send size={17} aria-hidden="true" /></button>
      </form>
      {mode !== 'chat' && <p className="sensitive-warning"><LockKeyhole size={12} />{language === 'en' ? 'Do not paste OTPs, passwords, PINs, Aadhaar numbers or complete bank details.' : 'OTP, पासवर्ड, PIN, आधार नंबर या पूरी बैंक जानकारी न डालें।'}</p>}
      {errorCode && <div className="api-error" role="alert">{errorCode === 'AI_NOT_CONFIGURED' ? copy.aiMissing : errorCode === 'SERVER_UNAVAILABLE' ? copy.serverMissing : requestError || copy.aiUnavailable}</div>}
      {result && mode !== 'chat' && (
        <div className="analysis-result" aria-live="polite">
          <div className="result-heading"><span><ClipboardCheck size={15} />{copy.resultTitle}</span><b className={`risk-badge risk-${risk}`}>{copy.riskLevel}: {levelLabel[risk]}</b></div>
          {result.partial && <p className="partial-note">{copy.aiPartial}</p>}
          <p className="result-summary">{result.summary}</p>
          {result.urlObservations && <div className="url-notice"><CircleAlert size={14} />{copy.urlNotOpened}<ul>{result.urlObservations.map((observation) => <li key={observation}>{observation}</li>)}</ul></div>}
          {result.signals && result.signals.length > 0 && <div className="result-list"><strong>{copy.signalsTitle}</strong><ul>{result.signals.map((signal) => <li key={signal}>{signal}</li>)}</ul></div>}
          {result.recommendations && result.recommendations.length > 0 && <div className="result-list"><strong>{copy.recommendationsTitle}</strong><ul>{result.recommendations.map((item) => <li key={item}>{item}</li>)}</ul></div>}
          {result.assessments && <details className="agent-details"><summary>{language === 'en' ? `Specialist agents (${result.assessments.length})` : `विशेषज्ञ एजेंट (${result.assessments.length})`}</summary>{result.assessments.map((assessment) => <p key={assessment.agent}><b>{assessment.agent}:</b> {assessment.aiAssessment}</p>)}</details>}
          {result.sanitizedReport && <div className="sanitized-report"><strong>{copy.sanitizedReportTitle}</strong><p>{result.sanitizedReport}</p><label><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />{copy.saveConsent}</label><div className="save-actions"><button type="button" onClick={saveInBrowser} disabled={!consent}>{copy.saveOnDevice}</button><button type="button" onClick={() => void saveToAccount()} disabled={!consent}>{copy.saveToAccount}</button></div></div>}
          <div className="official-resources"><strong>{copy.officialResourcesTitle}</strong><ul>{(result.sources ?? []).map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}<ExternalLink size={12} /></a><span>{source.note}</span></li>)}</ul><small>{copy.sourcesNotLive}</small></div>
        </div>
      )}
      {notice && <p className="save-notice" role="status">{notice}</p>}
      <details className="saved-reports">
        <summary>{copy.savedReports} · {savedReports.length + accountReports.length}</summary>
        <div className="saved-list">
          {user ? <div className="account-bar"><span>{user.email}</span><button type="button" onClick={() => void logout()}>{copy.logout}</button></div> : <button className="account-signin" type="button" onClick={() => setAccountDialog(true)}>{copy.accountTitle} · {copy.accountHint}</button>}
          {savedReports.map((report) => <article key={report.id}><span>{new Date(report.createdAt).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN')} · {language === 'en' ? 'This browser' : 'यह ब्राउज़र'}</span><p>{report.report.text}</p><button type="button" onClick={() => void removeReport(report.id, true)}>{copy.deleteReport}</button></article>)}
          {accountReports.map((report) => <article key={report.id}><span>{new Date(report.createdAt).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN')} · {user?.email}</span><p>{report.report.text}</p><button type="button" onClick={() => void removeReport(report.id, false)}>{copy.deleteReport}</button></article>)}
          {!savedReports.length && !accountReports.length && <p className="no-reports">{copy.noSavedReports}</p>}
        </div>
      </details>
      <p className="chat-disclaimer">{copy.privacyNote}</p>
      {accountError && <p className="api-error" role="alert">{accountError}</p>}
      {accountDialog && (
        <div className="account-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAccountDialog(false) }}>
          <section className="account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-title">
            <button type="button" className="dialog-close" onClick={() => setAccountDialog(false)} aria-label={copy.close}><X size={18} /></button>
            <h3 id="account-title">{copy.accountTitle}</h3><p>{copy.accountHint}</p>
            <form onSubmit={(event) => void submitAccount(event)}>
              <label>{copy.email}<input type="email" autoComplete="email" value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} required maxLength={254} /></label>
              <label>{copy.password}<input type="password" autoComplete={accountMode === 'login' ? 'current-password' : 'new-password'} value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} required minLength={accountMode === 'register' ? 12 : 1} maxLength={128} /></label>
              {accountError && <p className="api-error" role="alert">{accountError}</p>}
              <button type="submit" className="account-submit">{accountMode === 'login' ? copy.login : copy.register}</button>
            </form>
            <button type="button" className="account-mode" onClick={() => { setAccountMode(accountMode === 'login' ? 'register' : 'login'); setAccountError('') }}>{accountMode === 'login' ? copy.register : copy.login}</button>
          </section>
        </div>
      )}
    </div>
  )
}

function App() {
  const [language, setLanguage] = useState<Language>('en')
  const [menuOpen, setMenuOpen] = useState(false)
  const copy = t[language]
  const flagCards = [
    { icon: <Phone aria-hidden="true" />, title: copy.redFlags[0][0], body: copy.redFlags[0][1] },
    { icon: <Banknote aria-hidden="true" />, title: copy.redFlags[1][0], body: copy.redFlags[1][1] },
    { icon: <UserRoundCheck aria-hidden="true" />, title: copy.redFlags[2][0], body: copy.redFlags[2][1] },
  ]
  const steps = [
    { icon: <Phone aria-hidden="true" />, title: copy.steps[0][0], body: copy.steps[0][1] },
    { icon: <LockKeyhole aria-hidden="true" />, title: copy.steps[1][0], body: copy.steps[1][1] },
    { icon: <Headphones aria-hidden="true" />, title: copy.steps[2][0], body: copy.steps[2][1] },
    { icon: <FileText aria-hidden="true" />, title: copy.steps[3][0], body: copy.steps[3][1] },
  ]
  const nav = [
    { label: copy.nav[0], id: navIds[0] },
    { label: copy.nav[1], id: navIds[1] },
    { label: copy.nav[2], id: navIds[2] },
    { label: copy.nav[3], id: navIds[3] },
  ]

  return (
    <div id="top">
      <div className="announcement">
        <span className="announcement-dot" />
        <span>IMPORTANT: “Digital arrest” is not a real legal process.</span>
        <a href="#threat" aria-label={copy.explore}>Learn the signs <ArrowRight size={13} aria-hidden="true" /></a>
      </div>
      <header className="site-header">
        <div className="nav-wrap">
          <Logo />
          <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`} aria-label="Main navigation">
            {nav.map((item) => <a key={item.id} href={`#${item.id}`} onClick={() => setMenuOpen(false)}>{item.label}</a>)}
          </nav>
          <div className="nav-actions">
            <div className="language-control" aria-label="Language">
              <button onClick={() => setLanguage('en')} className={language === 'en' ? 'active' : ''} aria-pressed={language === 'en'}>EN</button>
              <span />
              <button onClick={() => setLanguage('hi')} className={language === 'hi' ? 'active' : ''} aria-pressed={language === 'hi'}>हि</button>
            </div>
            <a href="#assistant" className="nav-cta">{copy.talkToUs}<ArrowUpRight size={15} aria-hidden="true" /></a>
            <button className="mobile-menu" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-glow" />
          <div className="hero-grid">
            <div className="hero-copy">
              <div className="hero-eyebrow"><span className="eyebrow-line" />{copy.eyebrow}</div>
              <h1>{copy.heroTitle}<br /><span>{copy.heroAccent}</span></h1>
              <p>{copy.heroBody}</p>
              <div className="hero-actions">
                <a className="button button-primary" href="#threat">{copy.explore}<ArrowRight size={17} aria-hidden="true" /></a>
                <a className="button button-quiet" href="#guide"><span className="play-icon"><ArrowDown size={14} aria-hidden="true" /></span>{language === 'en' ? 'See the safety plan' : 'सुरक्षा योजना देखें'}</a>
              </div>
              <div className="trust-note"><span className="trust-icon"><BadgeCheck size={16} aria-hidden="true" /></span>{copy.trusted}</div>
            </div>
            <div className="hero-visual" aria-label="Cyber safety shield illustration" role="img">
              <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
              <div className="visual-cross cross-one" /><div className="visual-cross cross-two" />
              <div className="visual-card visual-card-top"><span className="card-icon card-green"><ShieldCheck size={18} /></span><span><b>{language === 'en' ? 'Stay informed' : 'जागरूक रहें'}</b><small>{language === 'en' ? 'Spot the pressure tactics' : 'दबाव की चाल पहचानें'}</small></span><span className="status-dot" /></div>
              <div className="shield-halo"><div className="shield-emblem"><Shield className="shield-outline" strokeWidth={1.2} /><LockKeyhole className="shield-lock" strokeWidth={1.7} /></div><div className="shield-spark spark-a" /><div className="shield-spark spark-b" /></div>
              <div className="visual-card visual-card-bottom"><span className="card-icon card-blue"><CircleAlert size={18} /></span><span><b>{language === 'en' ? 'Pause. Verify.' : 'रुकें। जाँचें।'}</b><small>{language === 'en' ? 'Never act under pressure' : 'दबाव में कदम न उठाएँ'}</small></span><span className="card-arrow"><ArrowUpRight size={15} /></span></div>
              <div className="visual-caption"><span className="caption-line" />{language === 'en' ? 'YOUR DIGITAL SAFETY, OUR PRIORITY' : 'आपकी डिजिटल सुरक्षा, हमारी प्राथमिकता'}</div>
            </div>
          </div>
          <div className="hero-bottom"><span><span className="scroll-dot" />{language === 'en' ? 'A little awareness goes a long way' : 'थोड़ी जागरूकता बहुत काम आती है'}</span><a href="#emergency">{language === 'en' ? 'Need urgent help?' : 'तुरंत मदद चाहिए?'} <ArrowDown size={14} /></a></div>
        </section>

        <section className="emergency-section" id="emergency">
          <div className="emergency-icon"><Siren size={24} aria-hidden="true" /></div>
          <div className="emergency-copy"><span>{copy.urgentLabel}</span><h2>{copy.urgentTitle}</h2><p>{copy.urgentBody}</p></div>
          <a className="emergency-call" href="tel:1930"><span className="call-icon"><Phone size={17} aria-hidden="true" /></span><span><b>{copy.call1930}</b><small>{copy.emergencyNote}</small></span><ArrowUpRight size={18} aria-hidden="true" /></a>
          <div className="emergency-lines" aria-hidden="true"><i /><i /><i /></div>
        </section>

        <section className="threat-section section-pad" id="threat">
          <div className="threat-layout">
            <div className="threat-intro">
              <SectionHeading kicker={copy.threatKicker} title={copy.threatTitle} body={copy.threatBody} />
              <div className="fact-note"><span><ShieldAlert size={19} /></span><p>{language === 'en' ? <>The Government of India warns people about “digital arrest” scams. <ExternalAnchor href={officialLinks.mha}>Read official advisories</ExternalAnchor></> : <>भारत सरकार ने “डिजिटल अरेस्ट” धोखाधड़ी के बारे में चेतावनी दी है। <ExternalAnchor href={officialLinks.mha}>आधिकारिक सलाह पढ़ें</ExternalAnchor></>}</p></div>
            </div>
            <div className="flag-area">
              <div className="flag-label">{copy.redFlagTag}<span /></div>
              <div className="flag-cards">
                {flagCards.map((card, index) => <article className="flag-card" key={card.title}><span className="flag-number">0{index + 1}</span><span className="flag-icon">{card.icon}</span><h3>{card.title}</h3><p>{card.body}</p></article>)}
              </div>
            </div>
          </div>
        </section>

        <section className="guide-section section-pad" id="guide">
          <div className="guide-heading">
            <SectionHeading kicker={copy.guideKicker} title={copy.guideTitle} body={copy.guideBody} />
            <span className="guide-stamp"><BookOpenCheck size={17} /> {language === 'en' ? 'KEEP THIS CLOSE' : 'इसे पास रखें'}</span>
          </div>
          <div className="steps-grid">
            {steps.map((step, index) => <article className="step-card" key={step.title}><div className="step-top"><span className="step-icon">{step.icon}</span><span className="step-number">0{index + 1}</span></div><h3>{step.title}</h3><p>{step.body}</p>{index < steps.length - 1 && <span className="step-connector" aria-hidden="true"><ArrowRight size={15} /></span>}</article>)}
          </div>
          <div className="guide-reminder"><span><ShieldCheck size={17} /></span><p>{language === 'en' ? 'Remember: real officials will never ask you to transfer money to prove your innocence.' : 'याद रखें: असली अधिकारी आपकी बेगुनाही साबित करने के लिए पैसे ट्रांसफर करने को नहीं कहेंगे।'}</p><a href="#report">{language === 'en' ? 'Find official help' : 'आधिकारिक मदद पाएँ'}<ArrowRight size={15} /></a></div>
        </section>

        <section className="report-section section-pad" id="report">
          <div className="report-header">
            <SectionHeading kicker={copy.reportingKicker} title={copy.reportingTitle} body={copy.reportingBody} light />
            <span className="official-badge"><ShieldCheck size={15} />{language === 'en' ? 'OFFICIAL CHANNELS' : 'आधिकारिक माध्यम'}</span>
          </div>
          <div className="resource-grid">
            <article className="resource-card resource-featured">
              <div className="resource-top"><span className="resource-icon"><FileText size={20} /></span><span className="resource-number">01 / PORTAL</span></div>
              <h3>{copy.portalTitle}</h3><p>{copy.portalBody}</p>
              <ExternalAnchor href={officialLinks.cybercrime} className="resource-link">{copy.portalAction}</ExternalAnchor>
            </article>
            <article className="resource-card">
              <div className="resource-top"><span className="resource-icon resource-icon-red"><Phone size={20} /></span><span className="resource-number">02 / HELPLINE</span></div>
              <h3>{copy.helplineTitle}</h3><p>{copy.helplineBody}</p>
              <a className="resource-link" href="tel:1930">{copy.helplineAction}<ArrowUpRight size={15} /></a>
            </article>
            <article className="resource-card">
              <div className="resource-top"><span className="resource-icon resource-icon-teal"><ShieldCheck size={20} /></span><span className="resource-number">03 / TELECOM</span></div>
              <h3>{copy.sancharTitle}</h3><p>{copy.sancharBody}</p>
              <ExternalAnchor href={officialLinks.sancharsaathi} className="resource-link">{copy.sancharAction}</ExternalAnchor>
            </article>
          </div>
          <p className="official-note"><LockKeyhole size={13} />{copy.learnMore}</p>
        </section>

        <section className="assistant-section section-pad" id="assistant">
          <div className="assistant-layout">
            <div className="assistant-copy">
              <span className="assistant-icon"><MessageCircle size={20} /></span>
              <SectionHeading kicker={copy.assistantKicker} title={copy.assistantTitle} body={copy.assistantBody} />
              <div className="assistant-points"><span><Check size={14} />{language === 'en' ? 'No judgement, just clear next steps' : 'बिना आलोचना, सिर्फ स्पष्ट अगले कदम'}</span><span><Check size={14} />{language === 'en' ? 'Available in English and Hindi' : 'अंग्रेज़ी और हिंदी में उपलब्ध'}</span></div>
              <a className="assistant-link" href="#report">{language === 'en' ? 'Prefer to speak to a person? Find official help' : 'किसी व्यक्ति से बात करना चाहते हैं? आधिकारिक मदद पाएँ'}<ArrowRight size={15} /></a>
            </div>
            <SafetyChat key={language} language={language} copy={copy} />
          </div>
        </section>

        <section className="about-section section-pad" id="about">
          <div className="about-layout">
            <div className="about-left"><SectionHeading kicker={copy.aboutKicker} title={copy.aboutTitle} body={copy.aboutBody} /><div className="about-points"><span><Check size={14} />{copy.aboutPoint1}</span><span><Check size={14} />{copy.aboutPoint2}</span><span><Check size={14} />{copy.aboutPoint3}</span></div></div>
            <div className="about-card"><div className="about-card-top"><span className="about-shield"><ShieldCheck size={22} /></span><span>{language === 'en' ? 'OUR PRINCIPLE' : 'हमारा सिद्धांत'}</span></div><blockquote>{language === 'en' ? '“Pause before you panic. Verify before you act.”' : '“घबराने से पहले रुकें। कदम उठाने से पहले जाँचें।”'}</blockquote><div className="about-card-bottom"><span /><small>{language === 'en' ? 'A safer digital India begins with each of us.' : 'सुरक्षित डिजिटल भारत की शुरुआत हम सभी से होती है।'}</small></div></div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand"><Logo small /><p>{copy.footerTagline}</p><span className="footer-disclaimer">{copy.footerDisclaimer}</span></div>
          <div className="footer-links"><span className="footer-label">{language === 'en' ? 'EXPLORE' : 'देखें'}</span>{copy.footerNav.map((label, index) => <a key={label} href={`#${navIds[index]}`}>{label}<ArrowUpRight size={12} /></a>)}</div>
          <div className="footer-links"><span className="footer-label">{language === 'en' ? 'OFFICIAL RESOURCES' : 'आधिकारिक संसाधन'}</span><ExternalAnchor href={officialLinks.cybercrime}>Cybercrime Portal</ExternalAnchor><ExternalAnchor href={officialLinks.sancharsaathi}>Sanchar Saathi</ExternalAnchor><ExternalAnchor href={officialLinks.mha}>Ministry of Home Affairs</ExternalAnchor></div>
          <div className="footer-contact"><span className="footer-label">{language === 'en' ? 'NEED HELP NOW?' : 'अभी मदद चाहिए?'}</span><a href="tel:1930"><Phone size={15} />1930</a><p>{copy.footerHelp}</p></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} CyberRakshak <i /> {language === 'en' ? 'Student awareness project' : 'छात्र जागरूकता परियोजना'}</span><a href="#top">{copy.backTop}<ChevronDown size={14} /></a></div>
      </footer>
    </div>
  )
}

export default App
