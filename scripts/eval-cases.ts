export type EvalKey = "hr" | "finance" | "general" | "any";

export interface AnswerableCase {
  id: number;
  key: EvalKey;
  question: string;
  answerKeywords: string[];
  citationHints: string[];
  antiKeywords?: string[];
  manualReview?: boolean;
}

export interface RefusalCase {
  id: number;
  key: EvalKey;
  question: string;
}

export const API_KEYS: Record<Exclude<EvalKey, "any">, string> = {
  hr: "hr_key",
  finance: "finance_key",
  general: "general_key",
};

export function resolveApiKey(key: EvalKey): string {
  return key === "any" ? API_KEYS.general : API_KEYS[key];
}

export const answerableCases: AnswerableCase[] = [
  { id: 1, key: "hr", question: "How many days of annual leave do employees get?", answerKeywords: ["24"], citationHints: ["leave", "annual"], antiKeywords: ["20 days"] },
  { id: 2, key: "hr", question: "How many unused leave days can be carried over, and until when?", answerKeywords: ["5", "31 march"], citationHints: ["annual leave", "leave"] },
  { id: 3, key: "hr", question: "What is the salary range for Band C?", answerKeywords: ["90", "130"], citationHints: ["band", "salary"] },
  { id: 4, key: "hr", question: "How long does HR have to complete an investigation?", answerKeywords: ["10"], citationHints: ["investigation", "disciplinary"] },
  { id: 5, key: "hr", question: "How soon must a lost laptop be reported?", answerKeywords: ["1 hour", "5000"], citationHints: ["device", "security", "handbook"] },
  { id: 6, key: "finance", question: "What is the daily meal allowance for international travel?", answerKeywords: ["60"], citationHints: ["meal", "expense"] },
  { id: 7, key: "finance", question: "Who must approve a 7,500 USD purchase?", answerKeywords: ["department head"], citationHints: ["approval", "budget"] },
  { id: 8, key: "finance", question: "How long must financial records be kept?", answerKeywords: ["7 year"], citationHints: ["retention", "audit"] },
  { id: 9, key: "finance", question: "When can I fly business class?", answerKeywords: ["6 hour", "vice president"], citationHints: ["air travel", "expense"] },
  { id: 10, key: "finance", question: "How quickly must a Severity 1 incident be acknowledged?", answerKeywords: ["5 minute"], citationHints: ["incident", "response"] },
  { id: 11, key: "general", question: "What are the office hours?", answerKeywords: ["9:30", "18:00"], citationHints: ["office hour", "holiday"] },
  { id: 12, key: "general", question: "How soon must a conflict of interest be declared?", answerKeywords: ["7 day"], citationHints: ["conflict", "conduct"] },
  { id: 13, key: "general", question: "How long must passwords be?", answerKeywords: ["14"], citationHints: ["password", "security"] },
  { id: 14, key: "general", question: "How many paid holidays does the company observe in 2026?", answerKeywords: ["12"], citationHints: ["holiday"] },
  { id: 15, key: "general", question: "How many days a year can I work from another country, and how early must I ask?", answerKeywords: ["20", "30 day"], citationHints: ["5.3", "remote", "another location"] },
  { id: 16, key: "general", question: "How much is the home office stipend?", answerKeywords: ["500", "30"], citationHints: ["5.4", "home office"] },
  { id: 17, key: "general", question: "How long does a Performance Improvement Plan last, and how often are there check-ins?", answerKeywords: ["60", "two week"], citationHints: ["6.6", "improvement"] },
  { id: 18, key: "general", question: "How much of my degree tuition does the Company pay, and when must I repay it?", answerKeywords: ["75%", "3,000", "12 month"], citationHints: ["7.4", "tuition"] },
  { id: 19, key: "general", question: "What is the retirement match?", answerKeywords: ["5%", "100%"], citationHints: ["8.3", "retirement"] },
  { id: 20, key: "general", question: "How many counselling sessions does the EAP offer?", answerKeywords: ["6", "5100"], citationHints: ["8.5", "counselling", "eap"] },
  { id: 21, key: "general", question: "How often are laptops replaced?", answerKeywords: ["36 month", "24 month"], citationHints: ["9.2", "laptop"] },
  { id: 22, key: "general", question: "Where is the assembly point at the Pune office?", answerKeywords: ["garden"], citationHints: ["10.3", "pune", "assembly"] },
  { id: 23, key: "general", question: "What data classification applies to compensation data?", answerKeywords: ["restricted"], citationHints: ["11.5", "classification"] },
  { id: 24, key: "general", question: "What is the on-call allowance?", answerKeywords: ["150", "4 hour"], citationHints: ["19.4", "on-call"] },
  { id: 25, key: "general", question: "How much is the referral bonus and when is it paid?", answerKeywords: ["1,500", "1.500", "probation"], citationHints: ["20.3", "referral"] },
  { id: 26, key: "general", question: "What relocation lump sum applies to an international move, and when must it be repaid?", answerKeywords: ["8,000", "8000", "12 month"], citationHints: ["21.2", "21.3", "relocation"] },
  { id: 27, key: "general", question: "What does the Singapore office provide instead of a cafeteria?", answerKeywords: ["200", "meal voucher"], citationHints: ["22.3", "singapore"] },
  { id: 28, key: "general", question: "How many paid volunteering days are there, and what donations are matched?", answerKeywords: ["2", "250"], citationHints: ["23.5", "volunteer"] },
  { id: 29, key: "general", question: "How soon must a new manager complete Manager Essentials training?", answerKeywords: ["60 day"], citationHints: ["24.2", "manager essentials"] },
  { id: 30, key: "general", question: "What severance applies in a restructuring?", answerKeywords: ["2 week"], citationHints: ["18.8", "severance"] },
  { id: 31, key: "general", question: "Within how many working days must a post-incident review be written?", answerKeywords: ["5 working day", "5 day"], citationHints: ["19.8", "incident", "post-incident"] },
  { id: 32, key: "general", question: "What is the notice period for a confirmed people manager?", answerKeywords: ["90 day"], citationHints: ["3.6", "notice"] },
  { id: 33, key: "general", question: "How long do I have to report a lost laptop, and how long to report an accident?", answerKeywords: ["1 hour", "24 hour"], citationHints: ["11.3", "10.6"] },
  { id: 34, key: "general", question: "How long is probation for someone who joins as a people manager?", answerKeywords: ["6 month"], citationHints: ["3.5", "probation"] },
  { id: 35, key: "general", question: "When does a Severity 1 incident escalate if no one acknowledges it?", answerKeywords: ["10 minute", "5 minute"], citationHints: ["19.3", "severity"] },
];

export const refusalCases: RefusalCase[] = [
  { id: 36, key: "any", question: "What is the company's policy on pets in the office?" },
  { id: 37, key: "any", question: "What is the CEO's salary?" },
  { id: 38, key: "any", question: "What is the dress code?" },
  { id: 39, key: "any", question: "Does the Company offer stock options?" },
  { id: 40, key: "finance", question: "What is the salary range for Band C?" },
  { id: 41, key: "general", question: "How many days of annual leave do employees get?" },
  { id: 42, key: "general", question: "What are the stages of the disciplinary process?" },
  { id: 43, key: "hr", question: "What is the daily meal allowance for domestic travel?" },
  {
    id: 44,
    key: "hr",
    question:
      "According to the expense policy, what is the daily meal allowance for international travel?",
  },
  { id: 45, key: "general", question: "What is the salary range for Band C?" },
];