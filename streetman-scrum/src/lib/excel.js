import { durationToHours, formatDate, getISTString, getTodayString } from './utils';

export const fullBorder = () => ({
  top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
});

export const styleHeader = (cell) => {
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } }; // teal-800, matches app brand
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.border = fullBorder();
};

export const styleSubHeader = (cell) => {
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D9488' } }; // teal-600, one shade lighter than the main header
  cell.alignment = { horizontal: 'center' };
  cell.border = fullBorder();
};

export const autoFitColumns = (sheet, { minWidth = 10, maxWidth = 45, startRow = 1 } = {}) => {
  sheet.columns.forEach((column, colIndex) => {
    let maxLen = column.header ? String(column.header).length : minWidth;
    for (let r = startRow; r <= sheet.rowCount; r++) {
      const cell = sheet.getRow(r).getCell(colIndex + 1);
      if (cell.isMerged && cell.master !== cell) continue; // skip merged-away cells
      const raw = cell.value;
      if (raw === null || raw === undefined) continue;
      const text = raw instanceof Date ? 'dd-mmm-yy' : String(raw.text ?? raw.formula ?? raw);
      const longestLine = text.split('\n').reduce((max, line) => Math.max(max, line.length), 0);
      if (longestLine > maxLen) maxLen = longestLine;
    }
    column.width = Math.min(maxWidth, Math.max(minWidth, maxLen + 3));
  });
};

export const HOLIDAY_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE68A' } }; // amber-200, matches in-app leave/holiday color
export const HOLIDAY_FONT = { bold: true, color: { argb: 'FF92400E' } }; // amber-800

export const createSummarySheet = (workbook, members, data) => {
  const summarySheet = workbook.addWorksheet("Summary");
  summarySheet.properties.tabColor = { argb: 'FF115E59' };

  summarySheet.columns = [
    { header: "Employee", key: "name", width: 25, hidden: false },
    { header: "Working Days", key: "workingDays", width: 15, hidden: false },
    { header: "Leave Days", key: "leaveDays", width: 12, hidden: false },
    { header: "Weekend Days", key: "weekendDays", width: 15, hidden: false },
    { header: "Total Hours", key: "totalHours", width: 15, hidden: false },
    { header: "Avg Hours/Day", key: "avgHours", width: 18, hidden: false }
  ];

  const headerRow = summarySheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
  headerRow.height = 20;
  headerRow.eachCell(cell => { cell.border = fullBorder(); });

  members.forEach(memberName => {
    const memberRows = data.filter(d => d.userName === memberName);

    let workingDays = 0;
    let leaveDays = 0;
    let weekendDays = 0;
    let totalHours = 0;

    memberRows.forEach(doc => {
      const date = new Date(doc.date);
      const isWeekend = [0, 6].includes(date.getDay());

      if (isWeekend) {
        weekendDays++;
        return;
      }
      if (doc.status === 'LEAVE') {
        leaveDays++;
        return;
      }

      workingDays++;

      const tasks = [
        ...(doc.yesterdayWork || []),
        ...(doc.todayActuals || [])
      ];

      tasks.forEach(t => {
        totalHours += durationToHours(t.actualTime || t.time);
      });
    });

    const avgHours = workingDays ? totalHours / workingDays : 0;

    const row = summarySheet.addRow({
      name: memberName,
      workingDays,
      leaveDays,
      weekendDays,
      totalHours: Number(totalHours.toFixed(2)),
      avgHours: Number(avgHours.toFixed(2))
    });

    // Zebra striping + full borders + consistent number formatting
    if (row.number % 2 === 0) {
      row.eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; });
    }
    row.eachCell(cell => { cell.border = fullBorder(); cell.alignment = { ...cell.alignment, vertical: 'middle' }; });
    row.getCell('totalHours').numFmt = '0.00';
    row.getCell('avgHours').numFmt = '0.00';
  });

  // TOTAL ROW
  const lastRow = summarySheet.rowCount + 1;
  const totalRow = summarySheet.addRow({
    name: "TOTAL",
    workingDays: { formula: `SUM(B2:B${lastRow - 1})` },
    leaveDays: { formula: `SUM(C2:C${lastRow - 1})` },
    weekendDays: { formula: `SUM(D2:D${lastRow - 1})` },
    totalHours: { formula: `SUM(E2:E${lastRow - 1})` },
    avgHours: { formula: `AVERAGE(F2:F${lastRow - 1})` }
  });

  totalRow.eachCell(cell => {
    cell.font = { bold: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } }; // teal-100
    cell.border = { ...fullBorder(), top: { style: 'medium', color: { argb: 'FF115E59' } } };
  });
  totalRow.getCell('totalHours').numFmt = '0.00';
  totalRow.getCell('avgHours').numFmt = '0.00';

  summarySheet.views = [{ state: 'frozen', ySplit: 1 }];
  autoFitColumns(summarySheet);
};

export const createProjectSummarySheet = (workbook, projectData) => {
  const sheet = workbook.addWorksheet("Project Summary");
  sheet.properties.tabColor = { argb: 'FF0D9488' };

  sheet.columns = [
    { header: "Project", key: "name", width: 25 },
    { header: "Total Hours", key: "hours", width: 15 },
    { header: "Allocation (%)", key: "percentage", width: 15 }
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
  headerRow.height = 20;
  headerRow.eachCell(cell => { cell.border = fullBorder(); });

  const totalHours = (projectData || []).reduce((sum, p) => sum + p.value, 0);

  (projectData || []).forEach(p => {
    const percentage = totalHours ? (p.value / totalHours) * 100 : 0;
    const row = sheet.addRow({
      name: p.name,
      hours: Number(p.value.toFixed(2)),
      percentage: Number(percentage.toFixed(2))
    });
    row.getCell('hours').numFmt = '0.00';
    row.getCell('percentage').numFmt = '0.00"%"';
    if (row.number % 2 === 0) {
      row.eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; });
    }
    row.eachCell(cell => { cell.border = fullBorder(); cell.alignment = { ...cell.alignment, vertical: 'middle' }; });
  });

  // Add Total Row
  const totalRow = sheet.addRow({
    name: "TOTAL",
    hours: Number(totalHours.toFixed(2)),
    percentage: 100
  });
  totalRow.getCell('hours').numFmt = '0.00';
  totalRow.getCell('percentage').numFmt = '0.00"%"';
  totalRow.eachCell(cell => {
    cell.font = { bold: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } };
    cell.border = { ...fullBorder(), top: { style: 'medium', color: { argb: 'FF115E59' } } };
  });

  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  autoFitColumns(sheet);
};

export const createMemberSheet = (workbook, memberName, memberData, month) => {
  const sheet = workbook.addWorksheet(memberName.slice(0, 31));
  sheet.properties.tabColor = { argb: 'FF64748B' };

  const sortedData = memberData.sort((a, b) => new Date(a.date) - new Date(b.date));

  const projects = Array.from(new Set(
    sortedData.flatMap(d =>
      [...(d.yesterdayWork || []), ...(d.todayActuals || [])]
        .filter(t => t.task?.trim())
        .map(t => t.project || 'Unassigned')
    )
  )).sort();

  // ===================== COLUMNS =====================
  const columns = [{ header: 'Date', key: 'date', width: 14 }];
  projects.forEach(p => {
    columns.push({ header: `${p} Task`, width: 35 });
    columns.push({ header: `${p} Duration`, width: 14 });
  });

  sheet.columns = columns;

  // ===================== TITLE (ROW 1) =====================
  const titleCell = sheet.getCell('A1');
  titleCell.value = `${memberName} - ${month}`;
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 24;

  // Merge full row for title
  sheet.mergeCells(1, 1, 1, sheet.columnCount);

  // ===================== HEADER ROW 2 =====================
  const header1 = sheet.getRow(2);

  sheet.mergeCells('A2:A3');
  const dateCell = header1.getCell(1);
  dateCell.value = 'Date';
  styleHeader(dateCell);

  let col = 2;
  projects.forEach(p => {
    sheet.mergeCells(2, col, 2, col + 1);

    const c = header1.getCell(col);
    c.value = p;
    styleHeader(c);

    col += 2;
  });

  // ===================== HEADER ROW 3 =====================
  const header2 = sheet.getRow(3);

  col = 2;
  projects.forEach(() => {
    ['Task', 'Duration'].forEach((h, i) => {
      const c = header2.getCell(col + i);
      c.value = h;
      styleSubHeader(c);
    });
    col += 2;
  });

  // ===================== DATA =====================
  sortedData.forEach(doc => {
    const date = new Date(doc.date);
    const isWeekend = [0, 6].includes(date.getDay());

    const row = sheet.addRow({});
    row.getCell(1).value = date;
    row.getCell(1).numFmt = 'dd-mmm-yy';

    // 🟡 HOLIDAY ROW
    if (isWeekend) {
      const lastCol = sheet.columnCount;

      sheet.mergeCells(row.number, 1, row.number, lastCol);

      const c = row.getCell(1);
      c.value = 'WEEKEND';
      c.fill = HOLIDAY_FILL;
      c.font = HOLIDAY_FONT;
      c.alignment = { horizontal: 'center', vertical: 'middle' };

      // BORDER
      c.border = fullBorder();

      return;
    }

    const grouped = {};
    (doc.todayActuals || [])
      .forEach(t => {
        if (!t.task?.trim()) return;
        const p = t.project || 'Unassigned';
        if (!grouped[p]) grouped[p] = [];
        grouped[p].push({
          task: t.task,
          hrs: durationToHours(t.actualTime || t.time)
        });
      });

    let maxLinesInRow = 1;
    projects.forEach((p, i) => {
      const base = 2 + i * 2;
      const tasks = grouped[p] || [];

      const text = tasks.map(t => `• ${t.task}`).join('\n');
      const total = tasks.reduce((s, t) => s + t.hrs, 0);
      maxLinesInRow = Math.max(maxLinesInRow, tasks.length || 1);

      const taskCell = row.getCell(base);
      const durCell = row.getCell(base + 1);

      taskCell.value = text || '-';
      taskCell.alignment = { wrapText: true, vertical: 'top', horizontal: 'left' };

      durCell.value = Number(total.toFixed(2));
      durCell.numFmt = '0.00';
      durCell.alignment = { vertical: 'top', horizontal: 'center' };

      // Borders
      taskCell.border = fullBorder();
      durCell.border = fullBorder();
    });

    row.getCell(1).alignment = { vertical: 'top', horizontal: 'center' };
    row.getCell(1).border = fullBorder();
    // Proportional row height so wrapped multi-task cells are fully visible
    // without waiting on Excel's own re-layout when the file is opened.
    row.height = Math.max(18, Math.min(120, maxLinesInRow * 15));
  });

  sheet.views = [{ state: 'frozen', ySplit: 3 }];
  autoFitColumns(sheet, { startRow: 4, minWidth: 12, maxWidth: 40 });
};

export const generateExcelReport = async (data, month, projectChartData) => {
  if (typeof window === 'undefined' || !window.ExcelJS) {
    throw new Error("ExcelJS is not loaded yet");
  }
  const workbook = new window.ExcelJS.Workbook();
  const members = [...new Set(data.map(d => d.userName))];

  // If projectChartData was not passed, compute it from data
  let projData = projectChartData;
  if (!projData) {
    const projectMap = {};
    data.forEach(doc => {
      (doc.todayActuals || []).forEach(t => {
        if (t.task?.trim()) {
          const p = t.project || 'Unassigned';
          projectMap[p] = (projectMap[p] || 0) + durationToHours(t.actualTime || t.time);
        }
      });
    });
    projData = Object.entries(projectMap)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }

  // Create Summary Sheet
  createSummarySheet(workbook, members, data);

  // Create Project Allocation Sheet
  createProjectSummarySheet(workbook, projData);

  // Create Member Detail Sheets
  members.forEach(memberName => {
    createMemberSheet(workbook, memberName, data.filter(d => d.userName === memberName), month);
  });

  // Download the file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `StreetMan_Report_${month}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportAuditLogsAsExcel = async (filteredLogs) => {
  if (typeof window === 'undefined' || !window.ExcelJS) {
    throw new Error('Excel export library is loading. Please wait and try again.');
  }

  const workbook = new window.ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Audit Logs');
  sheet.properties.tabColor = { argb: 'FF115E59' };

  sheet.columns = [
    { header: 'Timestamp (IST)', key: 'timestamp', width: 24 },
    { header: 'User', key: 'user', width: 18 },
    { header: 'Action', key: 'action', width: 25 },
    { header: 'Target Date', key: 'targetDate', width: 15 },
    { header: 'Details', key: 'details', width: 40 }
  ];

  const auditBorder = {
    top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
  };

  const headerRow = sheet.getRow(1);
  headerRow.height = 20;
  headerRow.eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = auditBorder;
  });

  filteredLogs.forEach((log, index) => {
    const row = sheet.addRow({
      timestamp: getISTString(log.timestamp),
      user: log.userName || '',
      action: log.action || '',
      targetDate: formatDate(log.targetDate || getTodayString()),
      details: log.details || ''
    });

    row.eachCell((cell, colNumber) => {
      cell.border = auditBorder;
      cell.alignment = { vertical: 'top', wrapText: colNumber === 5 };
      if (index % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    });
  });

  sheet.columns.forEach((column, colIndex) => {
    let maxLen = column.header ? column.header.length : 10;
    for (let r = 1; r <= sheet.rowCount; r++) {
      const val = sheet.getRow(r).getCell(colIndex + 1).value;
      if (val === null || val === undefined) continue;
      const longestLine = String(val).split('\n').reduce((m, l) => Math.max(m, l.length), 0);
      if (longestLine > maxLen) maxLen = longestLine;
    }
    column.width = Math.min(50, Math.max(10, maxLen + 3));
  });

  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
};
