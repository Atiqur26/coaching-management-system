
'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Student = {
  id: string;
  name: string;
  student_code: string;
  program?: string;
};

type Payment = {
  id: number;
  student_id: string;
  amount: number;
  fee_month: string;
  method: string;
  note?: string | null;
  paid_at: string;
  students?: {
    name: string;
    student_code: string;
  } | null;
};

export default function PaymentListPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Load students and payments
  async function loadData() {
    setLoading(true);

    const [studentResult, paymentResult] = await Promise.all([
      supabase
        .from('students')
        .select('id, name, student_code, program')
        .order('name', { ascending: true }),

      supabase
        .from('payments')
        .select('*, students(name, student_code)')
        .order('paid_at', { ascending: false })
    ]);

    if (studentResult.error) {
      alert('শিক্ষার্থীর তালিকা লোড হয়নি: ' + studentResult.error.message);
      setLoading(false);
      return;
    }

    if (paymentResult.error) {
      alert('Payment List লোড হয়নি: ' + paymentResult.error.message);
      setLoading(false);
      return;
    }

    setStudents(studentResult.data || []);
    setPayments(paymentResult.data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  // Money Format
  function money(amount: number) {
    return Number(amount || 0).toLocaleString('en-US', {
      maximumFractionDigits: 2
    });
  }

  // Month Format
  function formatMonth(month: string) {
    if (!month) return '-';

    const [year, mon] = month.slice(0, 7).split('-');
    const date = new Date(Number(year), Number(mon) - 1, 1);

    return date.toLocaleDateString('bn-BD', {
      month: 'long',
      year: 'numeric'
    });
  }

  // Date and Time Format
  function formatDate(date: string) {
    if (!date) return '-';

    return new Date(date).toLocaleString('bn-BD', {
      timeZone: 'Asia/Dhaka',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  // Escape HTML
  function escapeHtml(value: string) {
    return String(value || '').replace(/[&<>"']/g, char => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };

      return entities[char];
    });
  }

  // Selected Student Payments
  const studentPayments = useMemo(() => {
    if (!selectedStudent) return [];

    return payments.filter(
      p => p.student_id === selectedStudent
    );
  }, [payments, selectedStudent]);

  // Search Students
  const filteredStudents = useMemo(() => {
    return students.filter(s =>
      `${s.name} ${s.student_code}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [students, search]);

  // Selected Student Information
  const student = students.find(
    s => s.id === selectedStudent
  );

  // Total Payment
  const totalPayment = studentPayments.reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );

  // Payment Method Total
  const methodTotals = useMemo(() => {
    const result: Record<string, number> = {};

    studentPayments.forEach(p => {
      const method = p.method || 'Other';
      result[method] = (result[method] || 0) + Number(p.amount || 0);
    });

    return result;
  }, [studentPayments]);

  // Individual Student Payment PDF
  function downloadPaymentPDF() {
    if (!student || studentPayments.length === 0) {
      alert('এই শিক্ষার্থীর কোনো Payment পাওয়া যায়নি।');
      return;
    }

    const rows = studentPayments.map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(formatMonth(p.fee_month))}</td>
        <td>${escapeHtml(formatDate(p.paid_at))}</td>
        <td>${escapeHtml(p.method || '-')}</td>
        <td>৳ ${money(p.amount)}</td>
        <td>${escapeHtml(p.note || '-')}</td>
      </tr>
    `).join('');

    const methodRows = Object.entries(methodTotals)
      .map(([method, amount]) => `
        <tr>
          <td>${escapeHtml(method)}</td>
          <td>৳ ${money(amount)}</td>
        </tr>
      `).join('');

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      alert('Popup Blocker বন্ধ করে আবার চেষ্টা করুন।');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="bn">
      <head>
        <meta charset="UTF-8">
        <title>Student Payment Statement</title>

        <style>
          body {
            font-family: Arial, "Noto Sans Bengali", sans-serif;
            padding: 25px;
            color: #111;
          }

          .header {
            text-align: center;
            border-bottom: 2px solid #222;
            padding-bottom: 15px;
          }

          .header h2 {
            margin: 0 0 8px;
          }

          .info {
            line-height: 2;
            margin: 20px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
          }

          th, td {
            border: 1px solid #555;
            padding: 8px;
            text-align: center;
            font-size: 12px;
          }

          th {
            background: #eee;
          }

          .summary {
            margin-top: 25px;
            line-height: 2;
          }

          .total {
            font-size: 21px;
            font-weight: bold;
            color: #15803d;
          }

          .signature {
            margin-top: 60px;
            text-align: right;
          }

          .signature img {
            width: 120px;
            height: 55px;
            object-fit: contain;
            display: block;
            margin-left: auto;
          }

          @media print {
            body {
              padding: 10px;
            }
          }
        </style>
      </head>

      <body>
        <div class="header">
          <h2>Mathematics Coaching</h2>
          <h3>শিক্ষার্থীর সম্পূর্ণ পেমেন্ট বিবরণী</h3>
        </div>

        <div class="info">
          <strong>Student ID:</strong>
          ${escapeHtml(student.student_code)}
          <br>

          <strong>শিক্ষার্থীর নাম:</strong>
          ${escapeHtml(student.name)}
          <br>

          <strong>কোর্স:</strong>
          ${escapeHtml(student.program || '-')}
          <br>

          <strong>রিপোর্ট তৈরির তারিখ:</strong>
          ${new Date().toLocaleDateString('bn-BD')}
        </div>

        <h3>সম্পূর্ণ Payment History</h3>

        <table>
          <thead>
            <tr>
              <th>ক্রমিক</th>
              <th>যে মাসের বেতন</th>
              <th>জমার তারিখ ও সময়</th>
              <th>Method</th>
              <th>জমার পরিমাণ</th>
              <th>Note</th>
            </tr>
          </thead>

          <tbody>
            ${rows}
          </tbody>
        </table>

        <h3 style="margin-top:25px;">Payment Method অনুযায়ী হিসাব</h3>

        <table>
          <thead>
            <tr>
              <th>Payment Method</th>
              <th>মোট জমা</th>
            </tr>
          </thead>

          <tbody>
            ${methodRows}
          </tbody>
        </table>

        <div class="summary">
          মোট Payment সংখ্যা: ${studentPayments.length}টি
          <br>

          <div class="total">
            সর্বমোট জমা: ৳ ${money(totalPayment)}
          </div>
        </div>

        <div class="signature">
          <img
            src="https://coaching-management-system-hazel.vercel.app/atiq-signature.jpg.jpg"
            alt="Authority Signature"
          />
          <p>কর্তৃপক্ষের স্বাক্ষর</p>
        </div>

        <script>
          window.onload = function() {
            const img = document.querySelector('.signature img');

            if (img && !img.complete) {
              img.onload = function() {
                window.print();
              };
              img.onerror = function() {
                window.print();
              };
            } else {
              window.print();
            }
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  }

  return (
    <div style={{ padding: 20 }}>

      {/* Page Header */}
      <div style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>Payment List</h1>
          <p style={{ color: '#666', marginTop: 6 }}>
            শিক্ষার্থীদের সম্পূর্ণ পেমেন্ট তালিকা
          </p>
        </div>

        <button onClick={loadData} style={buttonStyle}>
          Refresh
        </button>
      </div>

      {/* Student Selection */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>
          শিক্ষার্থী নির্বাচন করুন
        </h3>

        <input
          type="text"
          placeholder="নাম অথবা Student ID দিয়ে খুঁজুন"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={inputStyle}
        />

        <select
          value={selectedStudent}
          onChange={e => setSelectedStudent(e.target.value)}
          style={{ ...inputStyle, marginTop: 12 }}
        >
          <option value="">-- শিক্ষার্থীর নাম নির্বাচন করুন --</option>

          {filteredStudents.map(s => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.student_code})
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p>Payment List লোড হচ্ছে...</p>
      ) : !selectedStudent ? (
        <div style={emptyStyle}>
          সম্পূর্ণ Payment History দেখতে একজন শিক্ষার্থী নির্বাচন করুন।
        </div>
      ) : !student ? (
        <div style={emptyStyle}>
          শিক্ষার্থীর তথ্য পাওয়া যায়নি।
        </div>
      ) : (
        <>
          {/* Student Information */}
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>
              {student.name}
            </h2>

            <p>
              Student ID: <strong>{student.student_code}</strong>
            </p>

            <p>
              Course: <strong>{student.program || '-'}</strong>
            </p>

            <p>
              মোট Payment: <strong>{studentPayments.length}টি</strong>
            </p>
          </div>

          {/* Total Summary */}
          <div style={summaryStyle}>
            <div>সর্বমোট জমা</div>

            <h2 style={{ margin: '8px 0' }}>
              ৳ {money(totalPayment)}
            </h2>
          </div>

          {/* PDF Button */}
          <button
            onClick={downloadPaymentPDF}
            disabled={!studentPayments.length}
            style={{
              ...buttonStyle,
              background: studentPayments.length ? '#15803d' : '#9ca3af',
              marginBottom: 20
            }}
          >
            ↓ Download Complete Payment PDF
          </button>

          {/* Payment History */}
          <h2>সম্পূর্ণ Payment History</h2>

          {studentPayments.length === 0 ? (
            <div style={emptyStyle}>
              এই শিক্ষার্থীর কোনো Payment পাওয়া যায়নি।
            </div>
          ) : (
            <div style={{ ...cardStyle, overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={cellStyle}>ক্রমিক</th>
                    <th style={cellStyle}>যে মাসের বেতন</th>
                    <th style={cellStyle}>জমার তারিখ ও সময়</th>
                    <th style={cellStyle}>Amount</th>
                    <th style={cellStyle}>Method</th>
                    <th style={cellStyle}>Note</th>
                  </tr>
                </thead>

                <tbody>
                  {studentPayments.map((p, i) => (
                    <tr key={p.id}>
                      <td style={cellStyle}>{i + 1}</td>

                      <td style={cellStyle}>
                        {formatMonth(p.fee_month)}
                      </td>

                      <td style={cellStyle}>
                        {formatDate(p.paid_at)}
                      </td>

                      <td style={{
                        ...cellStyle,
                        color: '#15803d',
                        fontWeight: 'bold'
                      }}>
                        ৳ {money(p.amount)}
                      </td>

                      <td style={cellStyle}>
                        {p.method || '-'}
                      </td>

                      <td style={cellStyle}>
                        {p.note || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>

                <tfoot>
                  <tr style={{ background: '#f0fdf4' }}>
                    <td
                      colSpan={3}
                      style={{ ...cellStyle, fontWeight: 'bold' }}
                    >
                      সর্বমোট জমা
                    </td>

                    <td
                      style={{
                        ...cellStyle,
                        fontWeight: 'bold',
                        color: '#15803d'
                      }}
                    >
                      ৳ {money(totalPayment)}
                    </td>

                    <td colSpan={2} style={cellStyle}>
                      {studentPayments.length}টি Payment
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Method Summary */}
          {studentPayments.length > 0 && (
            <div style={cardStyle}>
              <h3 style={{ marginTop: 0 }}>
                Payment Method অনুযায়ী হিসাব
              </h3>

              {Object.entries(methodTotals).map(([method, amount]) => (
                <div
                  key={method}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid #eee',
                    padding: '10px 0'
                  }}
                >
                  <strong>{method}</strong>
                  <strong>৳ {money(amount)}</strong>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Styles
const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 12,
  marginBottom: 20
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: 10,
  padding: 18,
  marginBottom: 18
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: 12,
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontSize: 15,
  boxSizing: 'border-box'
};

const buttonStyle: React.CSSProperties = {
  padding: '11px 18px',
  background: '#2563eb',
  color: '#fff',
  border: 0,
  borderRadius: 6,
  cursor: 'pointer',
  fontWeight: 'bold'
};

const summaryStyle: React.CSSProperties = {
  background: '#f0fdf4',
  border: '1px solid #bbf7d0',
  borderRadius: 10,
  padding: 18,
  marginBottom: 18,
  color: '#166534'
};

const emptyStyle: React.CSSProperties = {
  background: '#f9fafb',
  border: '1px solid #e5e7eb',
  borderRadius: 8,
  padding: 25,
  textAlign: 'center',
  marginTop: 15
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  minWidth: 850,
  borderCollapse: 'collapse'
};

const cellStyle: React.CSSProperties = {
  border: '1px solid #ddd',
  padding: 10,
  textAlign: 'center'
};
