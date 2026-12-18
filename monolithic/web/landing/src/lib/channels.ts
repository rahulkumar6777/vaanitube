// Editorial examples for the public channel previews, separate from paid subscriptions.
export const CHANNELS = [
  {
    name: "Physics with Priya", teacher: "Priya Menon", category: "JEE", subject: "Physics",
    portrait: 0, color: "#cceee8", ink: "#125753", symbol: "F = ma",
    tagline: "Mechanics and worked problems for IIT JEE Main and Advanced.",
    topic: "Laws of motion", lesson: "A net force can change an object’s speed or direction. For a fixed mass, doubling the net force doubles the acceleration. A 2 kg cart pushed with a net force of 6 N accelerates at 3 m/s².",
    question: "What if the net force on the same cart rises to 12 N?",
    choices: ["3 m/s²", "6 m/s²", "12 m/s²"], answer: 1, solution: "Divide 12 N by 2 kg to get 6 m/s².",
  },
  {
    name: "Math Made Easy", teacher: "Ravi Shankar", category: "Class 10", subject: "Maths",
    portrait: 3, color: "#ffe5ae", ink: "#754514", symbol: "x² + y²",
    tagline: "Step-by-step CBSE revision for Classes 9 and 10.",
    topic: "Difference of squares", lesson: "When a sum and a difference use the same two numbers, the middle terms cancel. So (a + b)(a − b) equals a² − b². That makes 21 × 19 equal to 400 − 1.",
    question: "Use the same trick to multiply 31 × 29.",
    choices: ["899", "900", "901"], answer: 0, solution: "30² − 1² gives 900 − 1, or 899.",
  },
  {
    name: "NEET Bio by Dr. Kavya", teacher: "Dr. Kavya S", category: "NEET", subject: "Biology",
    portrait: 1, color: "#e4dcfa", ink: "#543b82", symbol: "DNA",
    tagline: "Class 11 and 12 biology with NEET practice questions.",
    topic: "DNA base pairing", lesson: "In double-stranded DNA, adenine pairs with thymine, and guanine pairs with cytosine. Count the bases in both strands and each pair has matching totals.",
    question: "If adenine makes up 30% of the bases, what share is thymine?",
    choices: ["20%", "30%", "70%"], answer: 1, solution: "Each adenine has a thymine partner, so their shares are equal.",
  },
  {
    name: "SSC Reasoning · Arjun", teacher: "Arjun Rao", category: "SSC", subject: "Reasoning",
    portrait: 2, color: "#d8e9ff", ink: "#244b87", symbol: "2, 6, 12…",
    tagline: "Reasoning drills for SSC CGL, CHSL and bank exams.",
    topic: "Number patterns", lesson: "Look at the gaps between consecutive terms. From 2 to 6 the gap is 4, and from 6 to 12 the gap is 6. If the gaps keep growing by 2, the next gap is 8.",
    question: "Which number comes after 12 in this pattern?",
    choices: ["16", "18", "20"], answer: 2, solution: "Add the new gap of 8 to 12 to get 20.",
  },
  {
    name: "Organic Chemistry Lab", teacher: "Nikhil Bansal", category: "JEE", subject: "Chemistry",
    portrait: 4, color: "#ffdace", ink: "#873822", symbol: "CₙH₂ₙ₊₂",
    tagline: "Learn to predict reactions from molecular structure for IIT JEE.",
    topic: "Counting hydrogens", lesson: "An open-chain alkane has only single bonds and follows the formula CₙH₂ₙ₊₂. A molecule with two carbon atoms has six hydrogen atoms.",
    question: "How many hydrogen atoms are in propane, an alkane with three carbons?",
    choices: ["6", "8", "10"], answer: 1, solution: "Twice three plus two gives eight hydrogen atoms.",
  },
  {
    name: "English Spoken Studio", teacher: "Farah Ahmed", category: "Spoken", subject: "English",
    portrait: 5, color: "#f5deea", ink: "#834766", symbol: "Aa",
    tagline: "Everyday conversation and interview practice in English.",
    topic: "A natural introduction", lesson: "Use the present perfect with ‘since’ to describe an activity that began in the past and continues today. For example, ‘I have worked here since 2020.’",
    question: "I ___ lived in Delhi since 2021.",
    choices: ["have", "am", "did"], answer: 0, solution: "‘I have lived’ connects the past with the present.",
  },
  {
    name: "Class 12 Accounts Pro", teacher: "Sneha Kapoor", category: "Class 12", subject: "Accounts",
    portrait: 6, color: "#d6edfa", ink: "#184767", symbol: "A = L + E",
    tagline: "CBSE accountancy with exam-style balance sheets.",
    topic: "The accounting equation", lesson: "Assets equal liabilities plus equity. A ₹50,000 asset financed with a ₹30,000 loan leaves ₹20,000 of equity.",
    question: "A business has ₹90,000 in assets and ₹40,000 in liabilities. What is its equity?",
    choices: ["₹40,000", "₹50,000", "₹1,30,000"], answer: 1, solution: "Subtract ₹40,000 from ₹90,000 to find the equity.",
  },
  {
    name: "UPSC Foundation", teacher: "Vikram Iyer", category: "UPSC", subject: "Polity",
    portrait: 7, color: "#f3e2c3", ink: "#664013", symbol: "Art. 79",
    tagline: "Build a foundation in Indian polity for the UPSC prelims.",
    topic: "Parliament of India", lesson: "Article 79 establishes Parliament for the Union. It consists of the President and two Houses, the Council of States and the House of the People.",
    question: "Which House is also known as the Council of States?",
    choices: ["Rajya Sabha", "Lok Sabha"], answer: 0, solution: "Rajya Sabha is the Council of States. Lok Sabha is the House of the People.",
  },
  {
    name: "Coding for Kids", teacher: "Aisha Khan", category: "Coding", subject: "Python",
    portrait: 8, color: "#d2efe0", ink: "#235742", symbol: "range(3)",
    tagline: "First steps in Scratch, Python and web development.",
    topic: "Counting from zero", lesson: "Python’s range function starts at zero by default and stops before the number in brackets. A loop over range(3) visits 0, 1 and 2.",
    question: "What is the last number in range(5)?",
    choices: ["3", "4", "5"], answer: 1, solution: "The loop stops just before 5, so the final number is 4.",
  },
];

export type Channel = typeof CHANNELS[number];
export const CATEGORIES = ["All", ...new Set(CHANNELS.map((channel) => channel.category))];

export function matchesChannel(channel: Channel, query: string) {
  const { name, teacher, category, subject, tagline, topic } = channel;
  const description = [name, teacher, category, subject, tagline, topic].join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every((word) => description.includes(word));
}
