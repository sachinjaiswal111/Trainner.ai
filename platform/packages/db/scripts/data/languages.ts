// Base list of teaching languages (enum_languages, approved). Trainers add the rest as PENDING rows.
// "Hinglish" is a language entry on purpose: colleges filter batches by it (user decision).
export const TEACHING_LANGUAGES = [
  "English",
  "Hindi",
  "Hinglish",
  "Bengali",
  "Marathi",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Gujarati",
  "Punjabi",
  "Urdu",
] as const;
