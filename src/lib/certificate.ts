import { jsPDF } from "jspdf";

export const generateCertificate = (studentName: string, courseName: string, date: string) => {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  // Background color
  doc.setFillColor(248, 245, 240);
  doc.rect(0, 0, 297, 210, "F");

  // Border
  doc.setDrawColor(212, 0, 106); // Magenta
  doc.setLineWidth(2);
  doc.rect(10, 10, 277, 190);
  
  doc.setDrawColor(201, 168, 76); // Gold
  doc.setLineWidth(0.5);
  doc.rect(13, 13, 271, 184);

  // Header
  doc.setTextColor(212, 0, 106);
  doc.setFont("times", "bold");
  doc.setFontSize(40);
  doc.text("WODDI INSTITUTE", 148.5, 45, { align: "center" });

  doc.setTextColor(26, 18, 9);
  doc.setFont("times", "italic");
  doc.setFontSize(20);
  doc.text("Certificate of Completion", 148.5, 60, { align: "center" });

  // Body
  doc.setFont("times", "normal");
  doc.setFontSize(16);
  doc.text("This is to certify that", 148.5, 85, { align: "center" });

  doc.setTextColor(212, 0, 106);
  doc.setFontSize(32);
  doc.setFont("times", "bold");
  doc.text(studentName.toUpperCase(), 148.5, 105, { align: "center" });

  doc.setTextColor(26, 18, 9);
  doc.setFont("times", "normal");
  doc.setFontSize(16);
  doc.text("has successfully completed the course", 148.5, 125, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.text(courseName, 148.5, 140, { align: "center" });

  // Footer
  doc.setFont("times", "normal");
  doc.setFontSize(12);
  doc.text(`Issued on: ${date}`, 148.5, 165, { align: "center" });

  // Signatures
  doc.line(50, 185, 110, 185);
  doc.text("Institute Director", 80, 192, { align: "center" });

  doc.line(187, 185, 247, 185);
  doc.text("Lead Mentor", 217, 192, { align: "center" });

  doc.save(`WODDI_Certificate_${studentName.replace(/\s+/g, "_")}.pdf`);
};
