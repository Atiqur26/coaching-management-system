
'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function Payments() {
  const [students, setStudents] = useState<any[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [dues, setDues] = useState<any[]>([]);

  const [student, setStudent] = useState('');
  const [dueMonth, setDueMonth] = useState('');

  const [paymentDate, setPaymentDate] = useState(() =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date())
  );

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [note, setNote] = useState('');

  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [receipt, setReceipt] = useState<any>(null);
  const [selectedPaymentIds, setSelectedPaymentIds] = useState<any[]>([]);

  const [printTarget, setPrintTarget] = useState<
    'receipt' | 'collection' | null
  >(null);

  const [collectionMonth, setCollectionMonth] = useState(() =>
    getDhakaMonthKey(new Date())
  );

  // Asia/Dhaka অনুযায়ী মাস নির্ধারণ
  function getDhakaMonthKey(value: string | Date) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit'
    }).formatToParts(date);

    const year = parts.find(p => p.type === 'year')?.value;
    const month = parts.find(p => p.type === 'month')?.value;

    return year && month ? `${year}-${month}` : '';
  }

  const currentMonthKey = getDhakaMonthKey(new Date());

  async function load() {
    const [studentRes, paymentRes, dueRes] = await Promise.all([
      supabase
        .from('students')
        .select('id,name,student_code,program,monthly_fee')
        .eq('active', true)
        .order('name'),

      supabase
        .from('payments')
        .select('*,students(name,student_code)')
        .order('paid_at', { ascending: false }),

      supabase
        .from('student_dues')
        .select('*')
        .order('due_month', { ascending: true })
    ]);

    if (studentRes.error) {
      setMsg('শিক্ষার্থীর তথ্য লোড হয়নি: ' + studentRes.error.message);
      return;
    }

    if (paymentRes.error) {
      setMsg('পেমেন্ট লোড হয়নি: ' + paymentRes.error.message);
      return;
    }

    if (dueRes.error) {
      setMsg('বকেয়ার তথ্য লোড হয়নি: ' + dueRes.error.message);
      return;
    }
