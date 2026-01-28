import { useState, useEffect, useRef } from 'react';
import { FileText, Download, Printer, Calendar, DollarSign, CheckCircle, AlertTriangle, X, ChevronDown, Search } from 'lucide-react';
import { db } from '../lib/db';
import type { Member, Donation } from '../lib/db';

interface ContributionStatementProps {
  members: Member[];
  churchInfo: {
    name: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    phone: string;
    ein: string;
  };
}

interface StatementData {
  member: Member;
  donations: Donation[];
  total: number;
  byType: Record<string, number>;
}

export default function ContributionStatement({ members, churchInfo }: ContributionStatementProps) {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear() - 1);
  const [selectedMember, setSelectedMember] = useState<string>('');
  const [statementData, setStatementData] = useState<StatementData | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);

  const filteredMembers = members.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const generateStatement = async () => {
    if (!selectedMember) return;

    setLoading(true);
    try {
      const member = members.find(m => m.id === selectedMember);
      if (!member) return;

      const donations = await db.donations.getMemberYearSummary(selectedMember, selectedYear);

      const total = donations.reduce((sum, d) => sum + Number(d.amount), 0);
      const byType = donations.reduce((acc, d) => {
        const type = d.donation_type;
        acc[type] = (acc[type] || 0) + Number(d.amount);
        return acc;
      }, {} as Record<string, number>);

      setStatementData({ member, donations, total, byType });
      setShowPreview(true);
    } catch (err) {
      console.error('Error generating statement:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Contribution Statement ${selectedYear}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Georgia', serif; padding: 40px; max-width: 8.5in; margin: 0 auto; color: #1a1a1a; }
            .header { text-align: center; border-bottom: 2px solid #1a1a1a; padding-bottom: 20px; margin-bottom: 30px; }
            .church-name { font-size: 24px; font-weight: bold; margin-bottom: 8px; }
            .church-address { font-size: 12px; color: #666; }
            .title { font-size: 18px; font-weight: bold; text-align: center; margin: 30px 0 20px; text-transform: uppercase; letter-spacing: 1px; }
            .member-info { margin-bottom: 30px; }
            .member-name { font-size: 16px; font-weight: bold; }
            .member-address { font-size: 14px; color: #444; margin-top: 4px; }
            .statement-date { font-size: 12px; color: #666; margin-top: 8px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th { background: #f5f5f5; padding: 12px 8px; text-align: left; font-size: 12px; font-weight: bold; border-bottom: 2px solid #ddd; }
            td { padding: 10px 8px; border-bottom: 1px solid #eee; font-size: 12px; }
            .amount { text-align: right; font-family: 'Courier New', monospace; }
            .total-row { background: #f9f9f9; font-weight: bold; }
            .total-row td { border-top: 2px solid #1a1a1a; padding-top: 12px; }
            .summary { margin-top: 30px; padding: 20px; background: #f9f9f9; border: 1px solid #ddd; }
            .summary-title { font-weight: bold; margin-bottom: 15px; }
            .summary-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
            .summary-total { border-top: 2px solid #1a1a1a; margin-top: 10px; padding-top: 10px; font-weight: bold; font-size: 16px; }
            .legal { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 10px; color: #666; line-height: 1.6; }
            .signature { margin-top: 50px; }
            .signature-line { border-top: 1px solid #1a1a1a; width: 250px; margin-top: 40px; }
            .signature-label { font-size: 11px; margin-top: 4px; }
            .ein { font-size: 11px; margin-top: 20px; }
            @media print {
              body { padding: 20px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const formatDonationType = (type: string) => {
    const types: Record<string, string> = {
      tithe: 'Tithe',
      offering: 'Offering',
      building_fund: 'Building Fund',
      missions: 'Missions',
      special: 'Special Gift',
      other: 'Other',
    };
    return types[type] || type;
  };

  const memberHasAddress = (member: Member) => {
    return member.address_line1 && member.city && member.state && member.zip_code;
  };

  const selectedMemberData = members.find(m => m.id === selectedMember);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-stone-800">Year-End Contribution Statement</h2>
        <p className="text-stone-500 mt-1">Generate tax-deductible contribution statements for members</p>
      </div>

      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="text-amber-600 mt-0.5" size={20} />
          <div>
            <p className="font-medium text-amber-800">Important Tax Information</p>
            <p className="text-sm text-amber-700 mt-1">
              This statement includes only tax-deductible contributions. Members should receive this document
              for tax filing purposes. Ensure all member addresses are complete before generating statements.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
        <h3 className="font-semibold text-stone-800 mb-4">Generate Statement</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Tax Year</label>
            <div className="relative">
              <Calendar size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(parseInt(e.target.value))}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none appearance-none bg-white"
              >
                {years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
              <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
            </div>
          </div>

          <div className="relative">
            <label className="block text-sm font-medium text-stone-700 mb-1">Select Member</label>
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setShowMemberDropdown(true);
                }}
                onFocus={() => setShowMemberDropdown(true)}
                placeholder="Search member by name..."
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
              />
            </div>
            {showMemberDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMemberDropdown(false)} />
                <div className="absolute z-20 w-full mt-1 bg-white rounded-xl shadow-lg border border-stone-200 max-h-64 overflow-auto">
                  {filteredMembers.length === 0 ? (
                    <div className="p-4 text-stone-500 text-center">No members found</div>
                  ) : (
                    filteredMembers.map(member => (
                      <button
                        key={member.id}
                        onClick={() => {
                          setSelectedMember(member.id);
                          setSearchQuery(member.name);
                          setShowMemberDropdown(false);
                        }}
                        className={`w-full flex items-center gap-3 p-3 hover:bg-stone-50 text-left ${
                          selectedMember === member.id ? 'bg-red-50' : ''
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-sm font-medium">
                          {member.avatar}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-stone-800">{member.name}</p>
                          <p className="text-xs text-stone-500">{member.email}</p>
                        </div>
                        {!memberHasAddress(member) && (
                          <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">No address</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {selectedMemberData && !memberHasAddress(selectedMemberData) && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm flex items-center gap-2">
            <AlertTriangle size={18} />
            This member does not have a complete address. Please update their profile before generating a statement.
          </div>
        )}

        <button
          onClick={generateStatement}
          disabled={!selectedMember || loading || (selectedMemberData && !memberHasAddress(selectedMemberData))}
          className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 hover:shadow-red-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <FileText size={20} />
              Generate Statement
            </>
          )}
        </button>
      </div>

      {showPreview && statementData && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-stone-100">
              <h2 className="text-lg font-bold text-stone-800">Contribution Statement Preview</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-lg font-medium flex items-center gap-2 hover:shadow-lg transition-all"
                >
                  <Printer size={18} />
                  Print / Save PDF
                </button>
                <button onClick={() => setShowPreview(false)} className="p-2 hover:bg-stone-100 rounded-full">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-8 bg-stone-50">
              <div ref={printRef} className="bg-white p-8 shadow-lg mx-auto" style={{ maxWidth: '8.5in' }}>
                <div className="text-center border-b-2 border-stone-800 pb-5 mb-6">
                  <h1 className="text-2xl font-bold text-stone-800">{churchInfo.name}</h1>
                  <p className="text-sm text-stone-600 mt-1">{churchInfo.address}</p>
                  <p className="text-sm text-stone-600">{churchInfo.city}, {churchInfo.state} {churchInfo.zip}</p>
                  <p className="text-sm text-stone-600">{churchInfo.phone}</p>
                </div>

                <h2 className="text-center text-lg font-bold tracking-wide uppercase mb-6">
                  {selectedYear} Contribution Statement
                </h2>

                <div className="mb-6">
                  <p className="font-semibold text-stone-800">{statementData.member.name}</p>
                  <p className="text-stone-600">{statementData.member.address_line1}</p>
                  {statementData.member.address_line2 && (
                    <p className="text-stone-600">{statementData.member.address_line2}</p>
                  )}
                  <p className="text-stone-600">
                    {statementData.member.city}, {statementData.member.state} {statementData.member.zip_code}
                  </p>
                  <p className="text-sm text-stone-500 mt-2">
                    Statement Date: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>

                {statementData.donations.length === 0 ? (
                  <div className="text-center py-8 text-stone-500">
                    No tax-deductible contributions found for {selectedYear}.
                  </div>
                ) : (
                  <>
                    <table className="w-full mb-6">
                      <thead>
                        <tr className="border-b-2 border-stone-300 bg-stone-50">
                          <th className="text-left py-3 px-2 text-xs font-bold uppercase tracking-wide">Date</th>
                          <th className="text-left py-3 px-2 text-xs font-bold uppercase tracking-wide">Type</th>
                          <th className="text-left py-3 px-2 text-xs font-bold uppercase tracking-wide">Description</th>
                          <th className="text-right py-3 px-2 text-xs font-bold uppercase tracking-wide">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {statementData.donations.map((donation, idx) => (
                          <tr key={donation.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50'}>
                            <td className="py-2 px-2 text-sm">
                              {new Date(donation.donation_date).toLocaleDateString('en-US', {
                                month: '2-digit',
                                day: '2-digit',
                                year: 'numeric'
                              })}
                            </td>
                            <td className="py-2 px-2 text-sm">{formatDonationType(donation.donation_type)}</td>
                            <td className="py-2 px-2 text-sm text-stone-600">
                              {donation.fund_designation || formatDonationType(donation.donation_type)}
                            </td>
                            <td className="py-2 px-2 text-sm text-right font-mono">
                              ${Number(donation.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                        <tr className="border-t-2 border-stone-800 font-bold">
                          <td colSpan={3} className="py-3 px-2 text-right">Total Tax-Deductible Contributions:</td>
                          <td className="py-3 px-2 text-right font-mono text-lg">
                            ${statementData.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="bg-stone-50 p-4 rounded border border-stone-200 mb-6">
                      <h3 className="font-bold text-stone-800 mb-3">Summary by Category</h3>
                      {Object.entries(statementData.byType).map(([type, amount]) => (
                        <div key={type} className="flex justify-between py-1 text-sm">
                          <span>{formatDonationType(type)}</span>
                          <span className="font-mono">${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-2 mt-2 border-t-2 border-stone-800 font-bold">
                        <span>Total</span>
                        <span className="font-mono">${statementData.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </>
                )}

                <div className="text-xs text-stone-600 border-t border-stone-200 pt-4 leading-relaxed">
                  <p className="mb-2">
                    <strong>IRS Acknowledgment:</strong> This statement is provided to you for tax purposes.
                    No goods or services were provided in exchange for these contributions unless otherwise noted.
                  </p>
                  <p className="mb-2">
                    Contributions are tax-deductible to the extent allowed by law. Please consult your tax advisor
                    regarding the deductibility of your contributions.
                  </p>
                  <p>
                    {churchInfo.name} is a tax-exempt organization under Section 501(c)(3) of the Internal Revenue Code.
                  </p>
                </div>

                <div className="mt-12">
                  <div className="border-t border-stone-800 w-64 pt-1">
                    <p className="text-xs text-stone-600">Authorized Signature</p>
                  </div>
                  <p className="text-xs text-stone-600 mt-4">
                    Federal Tax ID (EIN): {churchInfo.ein}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
