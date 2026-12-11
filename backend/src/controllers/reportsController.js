const PDFDocument = require('pdfkit');
const { getDb } = require('../db/database');
const {
  computeInsights,
  computeEducationalIndicator,
} = require('../utils/calculations');
const { fetchUserTransactions } = require('./dashboardController');

function buildReportPayload(db, userId, startDate, endDate) {
  const user = db
    .prepare('SELECT id, full_name, email, phone, created_at FROM users WHERE id = ?')
    .get(userId);
  const business = db
    .prepare('SELECT business_name, business_type, location FROM businesses WHERE user_id = ?')
    .get(userId);
  const consent = db
    .prepare('SELECT consent_status, consent_date, revoked_at FROM consent WHERE user_id = ?')
    .get(userId);

  const transactions = fetchUserTransactions(db, userId, startDate, endDate);
  const { summary, trends, categories, insights } = computeInsights(transactions, {
    startDate,
    endDate,
  });
  const indicator = computeEducationalIndicator(transactions, { startDate, endDate });

  return {
    generatedAt: new Date().toISOString(),
    disclaimer:
      'CreditBridge is not a lender. This summary is an educational organization of recorded transactions and is not a credit score, credit decision, or guarantee of credit.',
    profile: {
      ownerName: user.full_name,
      email: user.email,
      phone: user.phone,
      businessName: business ? business.business_name : '',
      businessType: business ? business.business_type : '',
      location: business ? business.location : '',
      consentStatus: consent ? consent.consent_status : 'pending',
    },
    reportingPeriod: {
      startDate: startDate || summary.dateRange.startDate,
      endDate: endDate || summary.dateRange.endDate,
    },
    summary,
    trends,
    categories,
    insights,
    indicator: {
      disclaimer: indicator.disclaimer,
      dimensions: indicator.dimensions.map((d) => ({
        title: d.title,
        observationLabel: d.observationLabel,
        summaryText: d.summaryText,
      })),
    },
    transactionsCount: transactions.length,
  };
}

function getReportSummary(req, res) {
  const db = getDb();
  const { startDate, endDate } = req.query;
  const report = buildReportPayload(db, req.user.id, startDate, endDate);
  return res.status(200).json(report);
}

function escapeCsvField(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function generatePdfBuffer(report) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const navy = '#0B1F3A';
    const royal = '#1D4ED8';
    const muted = '#475569';

    // Header
    doc.fillColor(navy).fontSize(20).font('Helvetica-Bold').text('CreditBridge');
    doc.fillColor(royal).fontSize(10).font('Helvetica').text('Make Every Transaction Count — Financial Activity Summary');
    doc.moveDown(0.5);

    if (report.summary.hasDemoData) {
      doc
        .rect(48, doc.y, 499, 24)
        .fill('#FEF3C7');
      doc
        .fillColor('#92400E')
        .fontSize(9.5)
        .font('Helvetica-Bold')
        .text('DEMO REPORT – CONTAINS FICTIONAL TRANSACTIONS (NOT REAL BANK DATA)', 56, doc.y - 17);
      doc.moveDown(1.1);
    }

    // Disclaimer box
    doc.fillColor('#334155').fontSize(8.5).font('Helvetica-Oblique').text(report.disclaimer);
    doc.moveDown(0.8);

    // Business Profile
    doc.fillColor(navy).fontSize(12).font('Helvetica-Bold').text('Business Profile');
    doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').stroke();
    doc.moveDown(0.4);
    doc.fillColor('#0F172A').fontSize(9.5).font('Helvetica');
    doc.text(`Business Name: ${report.profile.businessName}`);
    doc.text(`Owner Name: ${report.profile.ownerName}`);
    doc.text(`Business Type: ${report.profile.businessType}  |  Location: ${report.profile.location}`);
    doc.text(
      `Reporting Period: ${report.reportingPeriod.startDate || 'N/A'} to ${report.reportingPeriod.endDate || 'N/A'}`
    );
    doc.text(`Data Sources: ${report.summary.dataSources.join(', ') || 'None'}`);
    doc.text(`Generated At: ${report.generatedAt.slice(0, 10)}`);
    doc.moveDown(0.8);

    // Summary Metrics
    doc.fillColor(navy).fontSize(12).font('Helvetica-Bold').text('Financial Activity Summary (Transfers Excluded)');
    doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').stroke();
    doc.moveDown(0.4);
    doc.fillColor('#0F172A').fontSize(10).font('Helvetica');
    doc.text(`Total Eligible Inflows: ${report.summary.totalInflows.toLocaleString()}`);
    doc.text(`Total Operating Outflows: ${report.summary.totalOutflows.toLocaleString()}`);
    doc.text(`Net Cash Flow: ${report.summary.netCashFlow.toLocaleString()}`);
    doc.text(
      `Recurring Expense Share: ${report.summary.recurringExpenseShare}% (${report.summary.recurringExpensesTotal.toLocaleString()})`
    );
    doc.text(
      `Excluded Transfers: ${report.summary.transfersCount} record(s) totaling ${report.summary.transfersTotal.toLocaleString()}`
    );
    doc.moveDown(0.8);

    // Expense Categories
    doc.fillColor(navy).fontSize(12).font('Helvetica-Bold').text('Expense Category Breakdown');
    doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').stroke();
    doc.moveDown(0.4);
    doc.fontSize(9.5).font('Helvetica');
    if (report.categories.length === 0) {
      doc.fillColor(muted).text('No operating expenses recorded in this period.');
    } else {
      for (const cat of report.categories) {
        doc
          .fillColor('#0F172A')
          .text(`• ${cat.category}: ${cat.total.toLocaleString()} (${cat.percentage}% across ${cat.count} entries)`);
      }
    }
    doc.moveDown(0.8);

    // Monthly Trends
    doc.fillColor(navy).fontSize(12).font('Helvetica-Bold').text('Monthly Cash-Flow Trends');
    doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').stroke();
    doc.moveDown(0.4);
    doc.fontSize(9.5).font('Helvetica');
    if (report.trends.length === 0) {
      doc.fillColor(muted).text('No monthly activity recorded.');
    } else {
      for (const m of report.trends) {
        doc
          .fillColor('#0F172A')
          .text(
            `${m.month}  |  Inflows: ${m.inflows.toLocaleString()}  |  Outflows: ${m.outflows.toLocaleString()}  |  Net: ${m.netCashFlow.toLocaleString()}`
          );
      }
    }
    doc.moveDown(0.8);

    // Data Completeness & Warnings
    doc.fillColor(navy).fontSize(12).font('Helvetica-Bold').text('Data Completeness & Limitations');
    doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').stroke();
    doc.moveDown(0.4);
    doc.fillColor('#0F172A').fontSize(9.5).font('Helvetica');
    doc.text(
      `Month Coverage: ${report.summary.completeness.coveredMonths} of ${report.summary.completeness.expectedMonths} month(s) (${report.summary.completeness.coveragePercent}%)`
    );
    if (report.summary.completeness.warnings.length > 0) {
      for (const w of report.summary.completeness.warnings) {
        doc.fillColor('#92400E').text(`Warning: ${w}`);
      }
    }
    doc.moveDown(0.8);

    // Educational Indicator
    doc.fillColor(navy).fontSize(12).font('Helvetica-Bold').text('Educational Financial Readiness Observations');
    doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').stroke();
    doc.moveDown(0.4);
    doc.fillColor('#475569').fontSize(8.5).font('Helvetica-Oblique').text(report.indicator.disclaimer);
    doc.moveDown(0.3);
    for (const dim of report.indicator.dimensions) {
      doc.fillColor('#0F172A').fontSize(9.5).font('Helvetica-Bold').text(`${dim.title}: ${dim.observationLabel}`);
      doc.fillColor('#334155').fontSize(9).font('Helvetica').text(dim.summaryText);
      doc.moveDown(0.3);
    }

    doc.end();
  });
}

async function exportReport(req, res) {
  const db = getDb();
  const { format = 'csv', startDate, endDate } = req.query;

  if (format === 'csv') {
    const transactions = fetchUserTransactions(db, req.user.id, startDate, endDate);
    const headers = ['date', 'description', 'amount', 'transaction_type', 'category', 'source', 'is_demo'];
    const lines = [headers.join(',')];
    for (const tx of transactions) {
      lines.push(
        [
          escapeCsvField(tx.date),
          escapeCsvField(tx.description),
          escapeCsvField(tx.amount),
          escapeCsvField(tx.transaction_type),
          escapeCsvField(tx.category),
          escapeCsvField(tx.source),
          escapeCsvField(tx.is_demo ? 'Yes (Fictional Demo)' : 'No'),
        ].join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="creditbridge-transactions.csv"');
    return res.status(200).send(lines.join('\n'));
  }

  if (format === 'pdf') {
    const report = buildReportPayload(db, req.user.id, startDate, endDate);
    const pdfBuffer = await generatePdfBuffer(report);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="creditbridge-financial-summary.pdf"');
    return res.status(200).send(pdfBuffer);
  }

  return res.status(400).json({ error: 'Invalid export format. Use format=csv or format=pdf.' });
}

module.exports = {
  getReportSummary,
  exportReport,
};
