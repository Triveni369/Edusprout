import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { mathFormulas } from './math_formulas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const doc = new PDFDocument({ margin: 50 });
const pdfPath = path.resolve(__dirname, '../client/public/math_formulas_1to10.pdf');

// Ensure client/public directory exists
const publicDir = path.dirname(pdfPath);
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const writeStream = fs.createWriteStream(pdfPath);
doc.pipe(writeStream);

// Add header
doc.fontSize(22).font('Helvetica-Bold').fillColor('#3b82f6').text('EduSprout Study Portal', { align: 'center' });
doc.fontSize(16).fillColor('#1e293b').text('Mathematics Formula Sheet (Class 1 to 10)', { align: 'center' });
doc.moveDown(1.5);

doc.fontSize(10).font('Helvetica').fillColor('#64748b').text('This study guide compiles key formulas, conversion standards, and geometric properties aligned with school curricula to help students resolve doubts and prepare for examinations.', { align: 'center' });
doc.moveDown(1);

// Draw divider
doc.moveTo(50, doc.y).lineTo(562, doc.y).strokeColor('#cbd5e1').lineWidth(1).stroke();
doc.moveDown(1.5);

// Add formulas grouped by Class
let currentClassGroup = '';
mathFormulas.forEach((item) => {
  if (currentClassGroup !== item.classes) {
    currentClassGroup = item.classes;
    doc.moveDown(1);
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#2563eb').text(currentClassGroup);
    doc.moveDown(0.5);
  }

  // Draw a small line before each topic
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#1e293b').text(`${item.topic}`);
  doc.fontSize(11).font('Courier-Bold').fillColor('#059669').text(`  Formula: ${item.formula}`);
  
  doc.fontSize(9.5).font('Helvetica-Oblique').fillColor('#475569').text('  Details:');
  item.details.forEach(detail => {
    doc.fontSize(9.5).font('Helvetica').fillColor('#475569').text(`    - ${detail}`);
  });
  
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#475569').text(`  Practice Question: `).font('Helvetica').text(`  ${item.practice_question}`);
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#475569').text(`  Answer: `).font('Helvetica').text(`  ${item.practice_answer}`);
  
  doc.moveDown(0.8);
});

// Add other conversions
doc.moveDown(1.5);
doc.fontSize(14).font('Helvetica-Bold').fillColor('#2563eb').text('Important Constants, Conversions & Roman Numerals');
doc.moveDown(0.5);

// Roman Numerals
doc.fontSize(11).font('Helvetica-Bold').fillColor('#1e293b').text('Roman Numerals');
doc.fontSize(10).font('Helvetica').fillColor('#334155').text('  I = 1 | V = 5 | X = 10 | L = 50 | C = 100 | D = 500 | M = 1000');
doc.moveDown(0.5);

// Squares
doc.fontSize(11).font('Helvetica-Bold').fillColor('#1e293b').text('Squares (1 to 10)');
doc.fontSize(10).font('Helvetica').fillColor('#334155').text('  1²=1 | 2²=4 | 3²=9 | 4²=16 | 5²=25 | 6²=36 | 7²=49 | 8²=64 | 9²=81 | 10²=100');
doc.moveDown(0.5);

// Cubes
doc.fontSize(11).font('Helvetica-Bold').fillColor('#1e293b').text('Cubes (1 to 5)');
doc.fontSize(10).font('Helvetica').fillColor('#334155').text('  1³=1 | 2³=8 | 3³=27 | 4³=64 | 5³=125');
doc.moveDown(0.5);

// Tips
doc.fontSize(11).font('Helvetica-Bold').fillColor('#1e293b').text('Study Tips');
doc.fontSize(10).font('Helvetica').fillColor('#334155').text('  1. Learn multiplication tables from 1 to 20.');
doc.text('  2. Revise geometry and algebraic formulas daily.');
doc.text('  3. Practice solving at least 3 active practice questions per topic.');

doc.end();

writeStream.on('finish', () => {
  console.log('PDF generated successfully at client/public/math_formulas_1to10.pdf');
  process.exit(0);
});
