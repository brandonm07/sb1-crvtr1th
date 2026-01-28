import type { Member } from './db';

export function exportMembersToExcel(members: Member[]) {
  const headers = ['Name', 'Email', 'Phone', 'Status', 'Member Since', 'Birthday', 'Address', 'City', 'State', 'ZIP', 'Groups', 'Giving Total'];

  const rows = members.map(m => [
    m.name,
    m.email,
    m.phone || '',
    m.status,
    m.member_since || '',
    m.birthday || '',
    [m.address_line1, m.address_line2].filter(Boolean).join(', '),
    m.city || '',
    m.state || '',
    m.zip_code || '',
    m.groups.join(', '),
    m.giving_total.toFixed(2),
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `member_directory_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getMembersWithAddresses(members: Member[]) {
  return members.filter(m => m.address_line1 && m.city && m.state && m.zip_code);
}

export function generateMailingLabelsHTML(members: Member[]): string {
  const membersWithAddresses = getMembersWithAddresses(members);

  const labelStyles = `
    <style>
      @page {
        size: letter;
        margin: 0.5in;
      }
      @media print {
        body { margin: 0; }
        .no-print { display: none !important; }
      }
      body {
        font-family: Arial, sans-serif;
        margin: 0;
        padding: 20px;
      }
      .labels-container {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0;
        width: 100%;
      }
      .label {
        width: 2.625in;
        height: 1in;
        padding: 0.125in;
        box-sizing: border-box;
        overflow: hidden;
        page-break-inside: avoid;
      }
      .label-content {
        font-size: 10pt;
        line-height: 1.3;
      }
      .label-name {
        font-weight: bold;
      }
      .print-btn {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 24px;
        background: linear-gradient(to right, #dc2626, #ea580c);
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      }
      .print-btn:hover {
        opacity: 0.9;
      }
      .header {
        margin-bottom: 20px;
        padding-bottom: 10px;
        border-bottom: 1px solid #e5e5e5;
      }
      .header h1 {
        margin: 0 0 5px 0;
        font-size: 24px;
        color: #1c1917;
      }
      .header p {
        margin: 0;
        color: #78716c;
        font-size: 14px;
      }
    </style>
  `;

  const labels = membersWithAddresses.map(m => `
    <div class="label">
      <div class="label-content">
        <div class="label-name">${m.name}</div>
        <div>${m.address_line1}</div>
        ${m.address_line2 ? `<div>${m.address_line2}</div>` : ''}
        <div>${m.city}, ${m.state} ${m.zip_code}</div>
      </div>
    </div>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Mailing Labels - Member Directory</title>
      ${labelStyles}
    </head>
    <body>
      <div class="no-print header">
        <h1>Mailing Labels</h1>
        <p>${membersWithAddresses.length} labels ready to print (Avery 5160 compatible)</p>
      </div>
      <button class="no-print print-btn" onclick="window.print()">Print Labels</button>
      <div class="labels-container">
        ${labels}
      </div>
    </body>
    </html>
  `;
}

export function openMailingLabelsWindow(members: Member[]): boolean {
  const html = generateMailingLabelsHTML(members);
  const newWindow = window.open('', '_blank', 'width=900,height=700,scrollbars=yes,resizable=yes');

  if (newWindow) {
    newWindow.document.write(html);
    newWindow.document.close();
    newWindow.focus();
    return true;
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mailing_labels_${new Date().toISOString().split('T')[0]}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return false;
}
