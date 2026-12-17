export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const DISTRICT_UPAZILAS: Record<string, readonly string[]> = {
  Dhaka: ["Dhanmondi", "Gulshan", "Mirpur", "Mohammadpur", "Savar", "Uttara"],
  Chattogram: ["Anwara", "Hathazari", "Mirsharai", "Patiya", "Raozan", "Sitakunda"],
  Sylhet: ["Beanibazar", "Bishwanath", "Golapganj", "Jaintiapur", "Sylhet Sadar"],
  Rajshahi: ["Bagha", "Charghat", "Godagari", "Paba", "Puthia", "Tanore"],
  Khulna: ["Batiaghata", "Dacope", "Dumuria", "Koyra", "Paikgachha", "Phultala"],
  Barishal: ["Agailjhara", "Babuganj", "Bakerganj", "Banaripara", "Barishal Sadar"],
  Rangpur: ["Badarganj", "Gangachhara", "Kaunia", "Mithapukur", "Rangpur Sadar"],
  Mymensingh: ["Bhaluka", "Fulbaria", "Gaffargaon", "Mymensingh Sadar", "Trishal"],
  Cumilla: ["Barura", "Chandina", "Chauddagram", "Cumilla Sadar", "Daudkandi"],
  Gazipur: ["Gazipur Sadar", "Kaliakair", "Kaliganj", "Kapasia", "Sreepur"],
};

export const DISTRICTS = Object.keys(DISTRICT_UPAZILAS);
