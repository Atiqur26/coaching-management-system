
'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';

type StudentInfo = {
  name: string;
  student_code?: string;
  program?: string;
};

type DueRow = {
  id: number;
  student_id: string;
  due_month: string;
  amount: number;
  note?: string;
  students: StudentInfo | StudentInfo[] | null;
};

type PaymentRow = {
  student_id: string;
  fee_month: string;
  amount: number;
};

function getStudent(due: DueRow): StudentInfo {
  if (Array.isArray(due.students)) {
    return due.students[0] || { name: 'নাম পাওয়া যায়নি' };
  }
  return due.students || { name: 'নাম পাওয়া যায়নি' };
}

function formatMonth(month: string) {
  if (!month) return '';

  const [year, m] = month.slice(0, 7).split('-');
  const date = new Date(Number(year), Number(m) - 1, 1);

  return date.toLocaleDateString('bn-BD', {
    month: 'long',
    year: 'numeric',
  });
}

function money(amount: number) {
  return `৳${Number(amount || 0).toLocaleString('bn-BD')}`;
}

export default function DuesPage() {
  const [dues, setDues] = useState<DueRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editMonth, setEditMonth] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);

    const [dueResult, paymentResult] = await Promise.all([
      supabase
        .from('student_dues')
        .select('*, students(name, student_code, program)')
        .order('due_month', { ascending: true }),

      supabase
        .from('payments')
        .select('student_id, fee_month, amount'),
    ]);

    if (dueResult.error) {
      alert('বকেয়া তালিকা লোড করা যায়নি: ' + dueResult.error.message);
      setLoading(false);
      return;
    }

    if (paymentResult.error) {
      alert('পেমেন্ট তথ্য লোড করা যায়নি: ' + paymentResult.error.message);
      setLoading(false);
      return;
    }

    setDues((dueResult.data || []) as DueRow[]);
    setPayments((paymentResult.data || []) as PaymentRow[]);
    setLoading(false);
  }

  function getPaid(studentId: string, month: string) {
    return payments
      .filter(
        (p) =>
          p.student_id === studentId &&
          (p.fee_month || '').slice(0, 7) === month.slice(0, 7)
      )
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }

  const dueRows = useMemo(() => {
    return dues
      .map((d) => {
        const paid = getPaid(d.student_id, d.due_month);
        const total = Number(d.amount || 0);
        const remaining = Math.max(0, total - paid);

        return {
          ...d,
          paid,
          total,
          remaining,
        };
      })
      .filter((d) => d.remaining > 0);
  }, [dues, payments]);

  const filteredDues = useMemo(() => {
    return dueRows.filter((d) => {
      const student = getStudent(d);
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        student.name.toLowerCase().includes(searchText) ||
        (student.student_code || '').toLowerCase().includes(searchText) ||
        d.student_id.toLowerCase().includes(searchText);

      const matchesMonth =
        !monthFilter || d.due_month.slice(0, 7) === monthFilter;

      return matchesSearch && matchesMonth;
    });
  }, [dueRows, search, monthFilter]);

  const groupedDues = useMemo(() => {
    const groups: Record<string, typeof filteredDues> = {};

    filteredDues.forEach((due) => {
      if (!groups[due.student_id]) {
        groups[due.student_id] = [];
      }
      groups[due.student_id].push(due);
    });

    return Object.entries(groups);
  }, [filteredDues]);

  const totalDue = filteredDues.reduce(
    (sum, d) => sum + d.remaining,
    0
  );

  const monthOptions = Array.from(
    new Set(dues.map((d) => d.due_month.slice(0, 7)))
  ).sort();

  function toggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  }

  function toggleSelectAll() {
    const visibleIds = filteredDues.map((d) => d.id);

    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !visibleIds.includes(id))
      );
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...visibleIds]))
      );
    }
  }

  async function deleteSelected() {
    if (selectedIds.length === 0) {
      alert('প্রথমে বকেয়া নির্বাচন করুন।');
      return;
    }

    if (!confirm(`নির্বাচিত ${selectedIds.length}টি বকেয়া মুছে ফেলবেন?`)) {
      return;
    }

    const { error } = await supabase
      .from('student_dues')
      .delete()
      .in('id', selectedIds);

    if (error) {
      alert('মুছতে সমস্যা হয়েছে: ' + error.message);
      return;
    }

    setSelectedIds([]);
    await loadData();
  }

  function startEdit(due: DueRow) {
    setEditingId(due.id);
    setEditMonth(due.due_month.slice(0, 7));
    setEditAmount(String(due.amount));
  }

  function cancelEdit() {
    setEditingId(null);
    setEditMonth('');
    setEditAmount('');
  }

  async function saveEdit() {
    if (editingId === null) return;

    if (!editMonth) {
      alert('বকেয়া মাস নির্বাচন করুন।');
      return;
    }

    const amount = Number(editAmount);

    if (!editAmount || !Number.isFinite(amount) || amount <= 0) {
      alert('সঠিক বকেয়া টাকার পরিমাণ লিখুন।');
      return;
    }

    const currentDue = dues.find((d) => d.id === editingId);

    if (!currentDue) {
      alert('বকেয়ার তথ্য পাওয়া যায়নি।');
      return;
    }

    const duplicate = dues.some(
      (d) =>
        d.id !== editingId &&
        d.student_id === currentDue.student_id &&
        d.due_month.slice(0, 7) === editMonth
    );

    if (duplicate) {
      alert('এই শিক্ষার্থীর এই মাসের বকেয়া আগে থেকেই আছে।');
      return;
    }

    if (
      !confirm(
        `বকেয়া তথ্য পরিবর্তন করবেন?\n\nমাস: ${currentDue.due_month.slice(0, 7)} → ${editMonth}\nটাকা: ${currentDue.amount} → ${amount}`
      )
    ) {
      return;
    }

    setSavingEdit(true);

    const { error } = await supabase
      .from('student_dues')
      .update({
        due_month: `${editMonth}-01`,
        amount,
      })
      .eq('id', editingId);

    setSavingEdit(false);

    if (error) {
      alert('আপডেট করা যায়নি: ' + error.message);
      return;
    }

    alert('বকেয়া মাস ও টাকার পরিমাণ আপডেট হয়েছে।');
    cancelEdit();
    await loadData();
  }

  function downloadStudentPDF(
    studentId: string,
    studentDues: typeof filteredDues
  ) {
    if (studentDues.length === 0) return;

    const student = getStudent(studentDues[0] as DueRow);

    const rows = studentDues
      .map(
        (d, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${formatMonth(d.due_month)}</td>
            <td class="due-amount">${money(d.total)}</td>
            <td>${money(d.paid)}</td>
            <td>${money(d.remaining)}</td>
          </tr>
        `
      )
      .join('');

    const totalAmount = studentDues.reduce((s, d) => s + d.total, 0);
    const totalPaid = studentDues.reduce((s, d) => s + d.paid, 0);
    const totalRemaining = studentDues.reduce(
      (s, d) => s + d.remaining,
      0
    );

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      alert('পপ-আপ ব্লক করা আছে। ব্রাউজারে Pop-ups Allow করুন।');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="bn">
      <head>
        <meta charset="UTF-8" />
        <title>বকেয়া তালিকা - ${student.name}</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 30px;
            color: #222;
          }

          h2, h3, p {
            text-align: center;
            margin: 6px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
          }

          th, td {
            border: 1px solid #555;
            padding: 9px;
            text-align: center;
          }

          th {
            background: #eeeeee;
          }

          .due-amount {
            color: #dc2626;
            font-weight: bold;
          }

          .summary {
            margin-top: 20px;
            text-align: right;
            line-height: 2;
          }

          .total-paid {
            color: #15803d;
            font-weight: bold;
          }

          .total-remaining {
            color: #dc2626;
            font-weight: bold;
          }

          .signature {
            margin-top: 65px;
            margin-right: 35px;
            text-align: right;
            page-break-inside: avoid;
          }

          .signature img {
            display: block;
            width: 180px;
            height: 85px;
            object-fit: contain;
            object-position: right center;
            margin-left: auto;
            margin-bottom: 5px;
          }

          .signature p {
            margin: 0;
            text-align: right;
            font-weight: 600;
          }

          @media print {
            body {
              padding: 10px;
            }

            .due-amount,
            .total-paid,
            .total-remaining {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>

      <body>
        <h2>Mathematics Coaching</h2>
        <h3>শিক্ষার্থীর বকেয়া বিবরণী</h3>

        <p>শিক্ষার্থীর নাম: ${student.name}</p>
        <p>Student ID: ${student.student_code || studentId}</p>
        <p>Course: ${student.program || ''}</p>
        <p>তারিখ: ${new Date().toLocaleDateString('bn-BD')}</p>

        <table>
          <thead>
            <tr>
              <th>ক্রমিক</th>
              <th>বকেয়া মাস</th>
              <th>Due Amount</th>
              <th>জমা</th>
              <th>অবশিষ্ট বকেয়া</th>
            </tr>
          </thead>

          <tbody>
            ${rows}
          </tbody>
        </table>

        <div class="summary">
          মোট বকেয়া: ${money(totalAmount)}<br/>

          <span class="total-paid">
            মোট জমা: ${money(totalPaid)}
          </span>
          <br/>

          <span class="total-remaining">
            অবশিষ্ট বকেয়া: ${money(totalRemaining)}
          </span>
        </div>

        <div class="signature">
          <img
            src="https://coaching-management-system-hazel.vercel.app/atiq-signature.jpg.jpg"
            alt="Signature"
          />
          <p>কর্তৃপক্ষের স্বাক্ষর</p>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  }

  const buttonStyle = {
    padding: '7px 12px',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
  } as const;

  const cellStyle = {
    padding: '10px 8px',
    borderBottom: '1px solid #e5e7eb',
    textAlign: 'center' as const,
    whiteSpace: 'nowrap' as const,
  };

  return (
    <div style={{ padding: '20px', width: '100%', boxSizing: 'border-box' }}>
      <h2 style={{ marginBottom: 18 }}>বকেয়া তালিকা</h2>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 18,
          alignItems: 'center',
        }}
      >
        <input
          type="text"
          placeholder="শিক্ষার্থীর নাম বা ID দিয়ে খুঁজুন"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: 10,
            border: '1px solid #ccc',
            borderRadius: 6,
            minWidth: 220,
          }}
        />

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          style={{
            padding: 10,
            border: '1px solid #ccc',
            borderRadius: 6,
          }}
        >
          <option value="">সকল মাস</option>
          {monthOptions.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
        </select>

        <button
          onClick={deleteSelected}
          style={{
            ...buttonStyle,
            background: '#dc2626',
            color: '#fff',
          }}
        >
          নির্বাচিত বকেয়া মুছুন ({selectedIds.length})
        </button>
      </div>

      <div
        style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: 8,
          padding: 14,
          marginBottom: 18,
          fontWeight: 600,
        }}
      >
        মোট অবশিষ্ট বকেয়া: {money(totalDue)}
      </div>

      {loading ? (
        <p>তথ্য লোড হচ্ছে...</p>
      ) : filteredDues.length === 0 ? (
        <p>কোনো বকেয়া পাওয়া যায়নি।</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: 850,
              background: '#fff',
            }}
          >
            <thead>
              <tr style={{ background: '#f3f4f6' }}>
                <th style={cellStyle}>
                  <input
                    type="checkbox"
                    checked={
                      filteredDues.length > 0 &&
                      filteredDues.every((d) => selectedIds.includes(d.id))
                    }
                    onChange={toggleSelectAll}
                  />
                </th>
                <th style={cellStyle}>ক্রমিক</th>
                <th style={cellStyle}>শিক্ষার্থীর নাম</th>
                <th style={cellStyle}>বকেয়া মাস</th>
                <th style={cellStyle}>Due Amount</th>
                <th style={cellStyle}>জমা</th>
                <th style={cellStyle}>অবশিষ্ট বকেয়া</th>
                <th style={cellStyle}>Edit</th>
              </tr>
            </thead>

            {groupedDues.map(([studentId, studentDues]) => {
              const student = getStudent(studentDues[0] as DueRow);

              const studentTotalDue = studentDues.reduce(
                (sum, d) => sum + d.total,
                0
              );

              const studentTotalPaid = studentDues.reduce(
                (sum, d) => sum + d.paid,
                0
              );

              const studentRemainingDue = studentDues.reduce(
                (sum, d) => sum + d.remaining,
                0
              );

              return (
                <tbody key={studentId}>
                  <tr style={{ background: '#ecfdf5' }}>
                    <td
                      colSpan={8}
                      style={{
                        ...cellStyle,
                        textAlign: 'left',
                        fontWeight: 700,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {student.name} — ID: {student.student_code || studentId}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 16,
                            marginTop: 8,
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ color: '#dc2626', fontWeight: 700 }}>
                            মোট বকেয়া: {money(studentTotalDue)}
                          </span>

                          <span style={{ color: '#15803d', fontWeight: 700 }}>
                            মোট জমা: {money(studentTotalPaid)}
                          </span>

                          <span style={{ color: '#dc2626', fontWeight: 700 }}>
                            অবশিষ্ট বকেয়া: {money(studentRemainingDue)}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          downloadStudentPDF(studentId, studentDues)
                        }
                        style={{
                          ...buttonStyle,
                          background: '#2563eb',
                          color: '#fff',
                          marginTop: 10,
                        }}
                      >
                        PDF Download
                      </button>
                    </td>
                  </tr>

                  {studentDues.map((d, index) => {
                    const isEditing = editingId === d.id;

                    return (
                      <tr key={d.id}>
                        <td style={cellStyle}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(d.id)}
                            onChange={() => toggleSelect(d.id)}
                          />
                        </td>

                        <td style={cellStyle}>{index + 1}</td>

                        <td style={cellStyle}>{student.name}</td>

                        <td style={cellStyle}>
                          {isEditing ? (
                            <input
                              type="month"
                              value={editMonth}
                              onChange={(e) => setEditMonth(e.target.value)}
                              style={{
                                padding: 6,
                                width: 140,
                                border: '1px solid #ccc',
                                borderRadius: 5,
                              }}
                            />
                          ) : (
                            formatMonth(d.due_month)
                          )}
                        </td>

                        <td style={cellStyle}>
                          {isEditing ? (
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={editAmount}
                              onChange={(e) => setEditAmount(e.target.value)}
                              style={{
                                padding: 6,
                                width: 110,
                                border: '1px solid #ccc',
                                borderRadius: 5,
                              }}
                            />
                          ) : (
                            <strong
                              style={{
                                color: '#dc2626',
                                fontWeight: 700,
                              }}
                            >
                              {money(d.total)}
                            </strong>
                          )}
                        </td>

                        <td style={cellStyle}>
                          <strong
                            style={{
                              color: '#15803d',
                              fontWeight: 700,
                            }}
                          >
                            {money(d.paid)}
                          </strong>
                        </td>

                        <td style={cellStyle}>
                          <strong
                            style={{
                              color: '#dc2626',
                              fontWeight: 700,
                            }}
                          >
                            {money(d.remaining)}
                          </strong>
                        </td>

                        <td style={cellStyle}>
                          {isEditing ? (
                            <div
                              style={{
                                display: 'flex',
                                gap: 6,
                                justifyContent: 'center',
                              }}
                            >
                              <button
                                onClick={saveEdit}
                                disabled={savingEdit}
                                style={{
                                  ...buttonStyle,
                                  background: '#16a34a',
                                  color: '#fff',
                                }}
                              >
                                {savingEdit ? 'Saving...' : 'Save'}
                              </button>

                              <button
                                onClick={cancelEdit}
                                disabled={savingEdit}
                                style={{
                                  ...buttonStyle,
                                  background: '#6b7280',
                                  color: '#fff',
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => startEdit(d)}
                              style={{
                                ...buttonStyle,
                                background: '#f59e0b',
                                color: '#fff',
                              }}
                            >
                              Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              );
            })}
          </table>
        </div>
      )}
    </div>
  );
}
