const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

/**
 * Stream a crisp, printable landscape A4 SmartLearn Certificate PDF to the HTTP response.
 */
function streamCertificatePDF(res, certificate) {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
  });

  const filename = `SmartLearn-Certificate-${certificate.certificateId}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  doc.pipe(res);

  const width = doc.page.width;   // ~841.89
  const height = doc.page.height; // ~595.28

  // Background tint
  doc.rect(0, 0, width, height).fill('#f8fafc');

  // Top decorative gradient-style bars (blue + purple)
  doc.rect(0, 0, width * 0.55, 16).fill('#2563eb');
  doc.rect(width * 0.55, 0, width * 0.45, 16).fill('#7c3aed');
  doc.rect(0, height - 16, width * 0.45, 16).fill('#7c3aed');
  doc.rect(width * 0.45, height - 16, width * 0.55, 16).fill('#2563eb');

  // Outer & inner ornamental borders
  doc
    .lineWidth(2.5)
    .strokeColor('#2563eb')
    .rect(28, 28, width - 56, height - 56)
    .stroke();

  doc
    .lineWidth(1)
    .strokeColor('#c4b5fd')
    .rect(38, 38, width - 76, height - 76)
    .stroke();

  // Brand Badge at top center
  doc.roundedRect(width / 2 - 90, 56, 180, 34, 17).fill('#2563eb');
  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(14)
    .text('SMARTLEARN LMS', 0, 66, { align: 'center', width });

  // Title
  doc
    .fillColor('#1e293b')
    .font('Helvetica-Bold')
    .fontSize(34)
    .text('CERTIFICATE OF COMPLETION', 0, 118, { align: 'center', width });

  // Subtle divider line
  doc
    .moveTo(width / 2 - 120, 166)
    .lineTo(width / 2 + 120, 166)
    .lineWidth(2)
    .strokeColor('#7c3aed')
    .stroke();

  // Subtitle
  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(14)
    .text('THIS CERTIFIES THAT', 0, 186, { align: 'center', width });

  // Student Name
  doc
    .fillColor('#1d4ed8')
    .font('Helvetica-Bold')
    .fontSize(32)
    .text(certificate.studentName, 60, 214, { align: 'center', width: width - 120 });

  // Body statement
  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(14)
    .text('has successfully completed all lessons and requirements for the course', 60, 266, {
      align: 'center',
      width: width - 120,
    });

  // Course Title box
  doc.roundedRect(110, 298, width - 220, 58, 10).fill('#eff6ff');
  doc
    .fillColor('#1e1b4b')
    .font('Helvetica-Bold')
    .fontSize(20)
    .text(certificate.courseTitle, 125, 316, {
      align: 'center',
      width: width - 250,
    });

  // Completion date & Instructor signature block
  const formattedDate = new Date(certificate.issuedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const colY = 408;

  // Left: Completion Date
  doc
    .fillColor('#1e293b')
    .font('Helvetica-Bold')
    .fontSize(13)
    .text(formattedDate, 95, colY, { width: 200, align: 'center' });
  doc.moveTo(115, colY + 22).lineTo(275, colY + 22).lineWidth(1).strokeColor('#94a3b8').stroke();
  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(10)
    .text('COMPLETION DATE', 95, colY + 28, { width: 200, align: 'center' });

  // Center: Verified Seal
  doc.circle(width / 2, colY + 14, 34).fill('#7c3aed');
  doc.circle(width / 2, colY + 14, 28).lineWidth(1.5).strokeColor('#ffffff').stroke();
  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('VERIFIED', width / 2 - 30, colY + 5, { width: 60, align: 'center' })
    .fontSize(8)
    .text('SMARTLEARN', width / 2 - 30, colY + 17, { width: 60, align: 'center' });

  // Right: Instructor
  doc
    .fillColor('#1e293b')
    .font('Helvetica-Bold')
    .fontSize(13)
    .text(certificate.instructorName, width - 295, colY, { width: 200, align: 'center' });
  doc
    .moveTo(width - 275, colY + 22)
    .lineTo(width - 115, colY + 22)
    .lineWidth(1)
    .strokeColor('#94a3b8')
    .stroke();
  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(10)
    .text('COURSE INSTRUCTOR', width - 295, colY + 28, { width: 200, align: 'center' });

  // Footer with Certificate ID
  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(10)
    .text(
      `Certificate ID: ${certificate.certificateId}   |   Issued by SmartLearn Learning Management System`,
      0,
      height - 54,
      { align: 'center', width }
    );

  doc.end();
}

/**
 * Create a clean multi-section PDF study guide file on disk (used for seeded course materials).
 */
function createStudyGuidePDF(filePath, { title, courseTitle, sections }) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(filePath);

    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
    doc.pipe(stream);

    doc.rect(0, 0, doc.page.width, 90).fill('#2563eb');
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('SMARTLEARN STUDY GUIDE', 50, 26);
    doc.fontSize(20).text(title, 50, 46);

    doc
      .fillColor('#475569')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(`Course: ${courseTitle}`, 50, 112);

    doc.moveDown(1);

    for (const section of sections) {
      doc
        .fillColor('#1d4ed8')
        .font('Helvetica-Bold')
        .fontSize(14)
        .text(section.heading);
      doc.moveDown(0.35);
      doc
        .fillColor('#334155')
        .font('Helvetica')
        .fontSize(11)
        .text(section.body, { lineGap: 4 });
      doc.moveDown(1);
    }

    doc
      .fillColor('#94a3b8')
      .fontSize(9)
      .text('SmartLearn Learning Management System — Official Course Resource', 50, doc.page.height - 45);

    doc.end();
  });
}

module.exports = { streamCertificatePDF, createStudyGuidePDF };
