
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Course = {
  id: string;
  name: string;
  class_year: string;
  monthly_fee: number;
  active: boolean;
};

export default function NewStudent() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  const [f, setF] = useState({
    name: '',
    phone: '',
    guardian_name: '',
    guardian_phone: '',
    program: '',
    subject_id: '',
    monthly_fee: '0',
    join_date: new Date().toISOString().slice(0, 10),
    address: ''
  });

  const [subjects, setSubjects] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  function change(k: string, v: string) {
    if (k === 'program') {
      const course = courses.find(x => x.name === v);

      setF(p => ({
        ...p,
        program: v,
        monthly_fee: String(course?.monthly_fee ?? 0),
        subject_id: ''
      }));
      return;
    }

    setF(p => ({ ...p, [k]: v }));
  }

  // Load Active Courses
  useEffect(() => {
    async function loadCourses() {
      setCoursesLoading(true);
      setMsg('');

      const { data, error } = await supabase
        .from('courses')
        .select('id,name,class_year,monthly_fee,active')
        .eq('active', true)
        .order('name');

      if (error) {
        setMsg('Course লোড করতে সমস্যা: ' + error.message);
        setCourses([]);
        setCoursesLoading(false);
        return;
      }

      const list = (data || []) as Course[];

      setCourses(list);

      const defaultCourse =
        list.find(x => x.name === 'Mathematics 1st Year') ||
        list[0];

      if (defaultCourse) {
        setF(p => ({
          ...p,
          program: defaultCourse.name,
          monthly_fee: String(defaultCourse.monthly_fee || 0)
        }));
      } else {
        setF(p => ({
          ...p,
          program: '',
          monthly_fee: '0'
        }));
      }

      setCoursesLoading(false);
    }

    loadCourses();
  }, []);

  // Load Subjects according to selected Course
  useEffect(() => {
    let cancelled = false;

    async function loadSubjects() {
      if (!f.program) {
        setSubjects([]);
        setSelected([]);
        return;
      }

      const { data, error } = await supabase
        .from('subjects')
        .select('id,name,monthly_fee')
        .eq('program', f.program)
        .eq('active', true)
        .order('name');

      if (cancelled) return;

      if (error) {
        setMsg('Subject লোড করতে সমস্যা: ' + error.message);
        setSubjects([]);
        return;
      }

      setSubjects(data || []);
      setSelected([]);
      setF(p => ({ ...p, subject_id: '' }));
    }

    loadSubjects();

    return () => {
      cancelled = true;
    };
  }, [f.program]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!f.program) {
      setMsg('প্রথমে Course নির্বাচন করুন।');
      return;
    }

    const validCourse = courses.find(
      x => x.name === f.program && x.active
    );

    if (!validCourse) {
      setMsg('নির্বাচিত Course পাওয়া যাচ্ছে না। আবার Course নির্বাচন করুন।');
      return;
    }

    setBusy(true);
    setMsg('');

    const chosen = subjects.filter(x => selected.includes(x.id));

    const { data, error } = await supabase
      .from('students')
      .insert({
        ...f,
        program: validCourse.name,
        subject_id: selected[0] || null,
        monthly_fee: Number(f.monthly_fee || 0),
        student_code: 'STU-' + Date.now().toString().slice(-8)
      })
      .select('id')
      .single();

    if (error) {
      setBusy(false);
      setMsg('শিক্ষার্থী সংরক্ষণ হয়নি: ' + error.message);
      return;
    }

    if (selected.length) {
      const { error: enrollError } = await supabase
        .from('student_subjects')
        .insert(
          chosen.map(x => ({
            student_id: data.id,
            subject_id: x.id,
            monthly_fee: Number(x.monthly_fee || 0)
          }))
        );

      if (enrollError) {
        setBusy(false);
        setMsg(
          'শিক্ষার্থী তৈরি হয়েছে, কিন্তু Subject enrollment সম্পূর্ণ হয়নি: ' +
          enrollError.message
        );
        return;
      }
    }

    setBusy(false);
    setMsg('শিক্ষার্থী ও নির্বাচিত বিষয়গুলো সফলভাবে সংরক্ষণ হয়েছে।');
    setSelected([]);

    const defaultCourse =
      courses.find(x => x.name === 'Mathematics 1st Year') ||
      courses[0];

    setF({
      name: '',
      phone: '',
      guardian_name: '',
      guardian_phone: '',
      program: defaultCourse?.name || '',
      subject_id: '',
      monthly_fee: String(defaultCourse?.monthly_fee || 0),
      join_date: new Date().toISOString().slice(0, 10),
      address: ''
    });
  }

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>নতুন শিক্ষার্থী যোগ</h1>
          <div className="muted">
            শিক্ষার্থীর তথ্য, কোর্স, একাধিক বিষয় ও মাসিক ফি
          </div>
        </div>
      </div>

      <form className="panel" onSubmit={submit}>
        <div className="formgrid">
          {[
            ['name', 'শিক্ষার্থীর নাম', 'text'],
            ['phone', 'শিক্ষার্থীর মোবাইল', 'tel'],
            ['guardian_name', 'অভিভাবকের নাম', 'text'],
            ['guardian_phone', 'অভিভাবকের মোবাইল', 'tel']
          ].map(([k, l, t]) => (
            <div className="field" key={k}>
              <label>{l}</label>
              <input
                type={t}
                required={k === 'name'}
                value={(f as any)[k]}
                onChange={e => change(k, e.target.value)}
              />
            </div>
          ))}

          <div className="field">
            <label>কোর্স / বর্ষ</label>
            <select
              value={f.program}
              onChange={e => change('program', e.target.value)}
              disabled={coursesLoading || courses.length === 0}
            >
              {coursesLoading ? (
                <option value="">Course লোড হচ্ছে...</option>
              ) : courses.length === 0 ? (
                <option value="">কোনো Active Course নেই</option>
              ) : (
                courses.map(x => (
                  <option key={x.id} value={x.name}>
                    {x.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="field">
            <label>ভর্তির তারিখ</label>
            <input
              type="date"
              value={f.join_date}
              onChange={e => change('join_date', e.target.value)}
            />
          </div>

          <div className="field full">
            <label>Subject নির্বাচন করুন (একাধিক নির্বাচন করা যাবে)</label>

            <div className="subjectchecks">
              {subjects.map(x => (
                <label className="subjectcheck" key={x.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(x.id)}
                    onChange={e =>
                      setSelected(old =>
                        e.target.checked
                          ? [...old, x.id]
                          : old.filter(id => id !== x.id)
                      )
                    }
                  />
                  <span>
                    {x.name}
                    <small>
                      ৳ {Number(x.monthly_fee || 0).toLocaleString('en-BD')}/মাস
                    </small>
                  </span>
                </label>
              ))}
            </div>

            {!coursesLoading && f.program && !subjects.length && (
              <small className="muted">
                এই কোর্সে বিষয় নেই। Subject Management থেকে যোগ করুন।
              </small>
            )}
          </div>

          <div className="field">
            <label>মোট মাসিক ফি</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={f.monthly_fee}
              onChange={e => change('monthly_fee', e.target.value)}
              placeholder="মাসিক ফি লিখুন"
              required
            />
          </div>

          <div className="field full">
            <label>ঠিকানা</label>
            <textarea
              rows={2}
              value={f.address}
              onChange={e => change('address', e.target.value)}
            />
          </div>
        </div>

        {msg && <div className="notice">{msg}</div>}

        <button
          className="btn"
          disabled={
            busy ||
            coursesLoading ||
            !f.name.trim() ||
            !f.program
          }
          style={{ marginTop: 20 }}
        >
          {busy ? 'সংরক্ষণ হচ্ছে...' : 'শিক্ষার্থী সংরক্ষণ'}
        </button>
      </form>
    </>
  );
}
