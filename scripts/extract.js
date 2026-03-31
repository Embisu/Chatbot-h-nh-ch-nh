const mammoth = require("mammoth");
const fs = require("fs");
const path = require("path");

const docxPath = path.join(__dirname, "../Câu hỏi chatbot.docx");
const outputPath = path.join(__dirname, "../extracted_data.txt");

mammoth.extractRawText({path: docxPath})
    .then(function(result){
        fs.writeFileSync(outputPath, result.value);
        console.log("Done: data written to extracted_data.txt");
    })
    .catch(function(err) {
        console.error(err);
    });
