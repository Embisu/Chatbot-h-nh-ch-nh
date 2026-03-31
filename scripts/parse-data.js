const fs = require("fs");
const path = require("path");

const inputPath = path.join(__dirname, "../extracted_data.txt");
const outputPath = path.join(__dirname, "../src/lib/faq-data.ts");

const content = fs.readFileSync(inputPath, "utf8");
const lines = content.split(/\r?\n/).map(l => l.trim());

const faqData = [];
let currentCategory = "Chung";

let i = 0;
while (i < lines.length) {
    const line = lines[i];
    
    if (!line) {
        i++;
        continue;
    }

    // Check for Group/Category
    if (line.includes("NHÓM")) {
        currentCategory = line.replace(/NHÓM \d+[:]?/, "").trim();
        i++;
        continue;
    }

    // Skip headers
    const skipWords = ["STT", "CÂU HỎI", "CHATBOT TRẢ LỜI", "NỘI DUNG CÂU HỎI"];
    if (skipWords.some(word => line.toUpperCase() === word)) {
        i++;
        continue;
    }

    // Capture Question and Answer
    // Logic: If we find a non-empty line, and it's not a header/group, it's a question.
    // The very next non-empty line after it is the answer.
    const question = line;
    i++;
    
    // Find answer
    while (i < lines.length && !lines[i]) {
        i++;
    }
    
    if (i < lines.length) {
        const answer = lines[i];
        faqData.push({
            category: currentCategory,
            question: question,
            answer: answer
        });
        i++;
    }
    
    // Skip trailing empty lines before next block
    while (i < lines.length && !lines[i]) {
        i++;
    }
}

const tsContent = `export type FaqItem = {
  question: string;
  answer: string;
  category: string;
};

export const faqData: FaqItem[] = ${JSON.stringify(faqData, null, 2)};
`;

fs.writeFileSync(outputPath, tsContent);
console.log(`Successfully parsed ${faqData.length} FAQ items into src/lib/faq-data.ts`);
