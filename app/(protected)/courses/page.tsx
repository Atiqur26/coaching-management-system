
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

type Student = {
  id: string;
  name: string;
  phone: string | null;
};

export default function CourseManagement() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  const [name, setName] = useState('');
  const [classYear, setClassYear] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('0');

  const [editingId, setEditingId] = useState('');
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState('');

  async function loadCourses() {
    setLoading(true);

    const { data, error } = await supabase
      .from('courses')
      .select('id,name,class_year,monthly_fee,active')
      .order('name');

    if (error) {
      setMsg(error.message);
      setCourses([]);
    } else {
      setCourses((data || []) as Course[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCourses();
  }, []);

  function resetForm() {
    setName('');
    setClassYear('');
    setMonthlyFee('0');
    setEditingId('');
  }

  function editCourse(course: Course) {
    setEditingId(course.id);
    setName(course.name);
    setClassYear(course.class_year);
    setMonthlyFee(String(course.monthly_fee ?? 0));
    setMsg('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveCourse(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim()) {
      setMsg('Course Name লিখুন।');
      return;
    }

    if (
      !Number.isFinite(Number(monthlyFee)) ||
      Number(monthlyFee) < 0
    ) {
      setMsg('সঠিক Monthly Fee লিখুন।');
      return;
    }

    setBusy(true);
    setMsg('');

    const values = {
      name: name.trim(),
      class_year: classYear.trim(),
      monthly_fee: Number(monthlyFee)
    };

    const result = editingId
      ? await supabase
          .from('courses')
          .update({
            ...values,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingId)
      : await supabase
          .from('courses')
          .insert(values);

    if (result.error) {
      setMsg(
        result.error.code === '23505'
          ? 'এই Course Name আগে থেকেই আছে।'
          : result.error.message
      );
      setBusy(false);
      return;
    }

    setMsg(
      editingId
        ? 'Course সফলভাবে Update হয়েছে।'
        : 'নতুন Course যোগ হয়েছে।'
    );

    resetForm();
    await loadCourses();
    setBusy(false);
  }

  async function toggleCourse(course: Course) {
    setMsg('');

    const { error } = await supabase
      .from('courses')
      .update({
        active: !course.active,
        updated_at: new Date().toISOString()
      })
      .eq('id', course.id);

    if (error) {
      setMsg(error.message);
      return;
    }

    setMsg(
      course.active
        ? 'Course Inactive করা হয়েছে।'
        : 'Course Active করা হয়েছে।'
    );

    await loadCourses();
  }

  async function viewStudents(course: Course) {
    setSelectedCourse(course);
    setStudents([]);
    setMsg('');

    const { data, error } = await supabase
      .from('students')
      .select('id,name,phone')
      .eq('program', course.name)
      .order('name');

    if (error) {
      setMsg(error.message);
      return;
    }

    setStudents((data || []) as Student[]);
  }

  // Select All / Deselect All
  function toggleSelectAll(checked: boolean) {
    setSelectedCourses(
      checked ? courses.map(course => course.id) : []
    );
  }

  // Multiple Course Delete
  async function deleteSelectedCourses() {
    if (selectedCourses.length === 0) {
      setMsg('প্রথমে Course নির্বাচন করুন।');
      return;
    }

    const confirmed = window.confirm(
      `আপনি কি ${selectedCourses.length}টি Course Delete করতে চান?\n\nযেসব Course-এর অধীনে শিক্ষার্থী আছে, সেগুলো Delete হবে না।`
    );

    if (!confirmed) return;

    setDeleting(true);
    setMsg('');

    const selectedNames = courses
      .filter(course => selectedCourses.includes(course.id))
      .map(course => course.name);

    // Check enrolled students
    const { data: enrolledStudents, error: checkError } =
      await supabase
        .from('students')
        .select('program')
        .in('program', selectedNames);

    if (checkError) {
      setMsg('শিক্ষার্থী যাচাই করতে সমস্যা: ' + checkError.message);
      setDeleting(false);
      return;
    }

    const usedNames = [
      ...new Set(
        (enrolledStudents || []).map(x => x.program)
      )
    ];

    const deletableIds = courses
      .filter(
        course =>
          selectedCourses.includes(course.id) &&
          !usedNames.includes(course.name)
      )
      .map(course => course.id);

    if (deletableIds.length === 0) {
      setMsg(
        'নির্বাচিত Course-গুলোর সবগুলোর অধীনে শিক্ষার্থী রয়েছে। Delete করা যাবে না।'
      );
      setDeleting(false);
      return;
    }

    const { error } = await supabase
      .from('courses')
      .delete()
      .in('id', deletableIds);

    if (error) {
      setMsg('Course Delete করতে সমস্যা: ' + error.message);
      setDeleting(false);
      return;
    }

    const deletedCount = deletableIds.length;
    const skippedCount = selectedCourses.length - deletedCount;

    setSelectedCourses([]);

    if (
      selectedCourse &&
      deletableIds.includes(selectedCourse.id)
    ) {
      setSelectedCourse(null);
      setStudents([]);
    }

    await loadCourses();

    setMsg(
      `${deletedCount}টি Course সফলভাবে Delete হয়েছে।` +
      (skippedCount > 0
        ? ` শিক্ষার্থী থাকা ${skippedCount}টি Course Delete করা হয়নি।`
        : '')
    );

    setDeleting(false);
  }

  const allSelected =
    courses.length > 0 &&
    selectedCourses.length === courses.length;

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Course Management</h1>
          <div className="muted">
            Course যোগ, সম্পাদনা, Monthly Fee ও Active / Inactive পরিচালনা
          </div>
        </div>
      </div>

      {/* Add / Edit Course */}
      <form className="panel" onSubmit={saveCourse}>
        <h2>
          {editingId ? 'Course Edit করুন' : 'নতুন Course যোগ করুন'}
        </h2>

        <div className="formgrid">
          <div className="field">
            <label>Course Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Course Name লিখুন"
              required
            />
          </div>

          <div className="field">
            <label>Class / Year</label>
            <input
              type="text"
              value={classYear}
              onChange={e => setClassYear(e.target.value)}
              placeholder="যেমন: Class IX"
            />
          </div>

          <div className="field">
            <label>Monthly Fee (৳)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={monthlyFee}
              onChange={e => setMonthlyFee(e.target.value)}
              required
            />
          </div>
        </div>

        {msg && (
          <div className="notice" style={{ marginTop: 15 }}>
            {msg}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            gap: 10,
            marginTop: 20,
            flexWrap: 'wrap'
          }}
        >
          <button className="btn" disabled={busy || deleting}>
            {busy
              ? 'সংরক্ষণ হচ্ছে...'
              : editingId
                ? 'Update Course'
                : 'Course সংরক্ষণ'}
          </button>

          {editingId && (
            <button
              type="button"
              className="btn"
              onClick={resetForm}
              disabled={busy}
            >
              বাতিল
            </button>
          )}
        </div>
      </form>

      {/* Course List */}
      <div className="panel" style={{ marginTop: 20 }}>
        <h2>Course List</h2>

        {/* Multiple Select / Delete */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 15
          }}
        >
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={allSelected}
              onChange={e => toggleSelectAll(e.target.checked)}
              disabled={loading || courses.length === 0}
            />
            Select All ({selectedCourses.length}/{courses.length})
          </label>

          <button
            type="button"
            className="btn"
            disabled={
              selectedCourses.length === 0 ||
              deleting ||
              loading
            }
            onClick={deleteSelectedCourses}
          >
            {deleting
              ? 'Deleting...'
              : `Delete Selected (${selectedCourses.length})`}
          </button>
        </div>

        {loading ? (
          <p className="muted">Course লোড হচ্ছে...</p>
        ) : courses.length === 0 ? (
          <p className="muted">কোনো Course পাওয়া যায়নি।</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse'
              }}
            >
              <thead>
                <tr>
                  <th style={{ padding: 10, textAlign: 'center' }}>
                    Select
                  </th>
                  <th style={{ textAlign: 'left', padding: 10 }}>
                    Course Name
                  </th>
                  <th style={{ textAlign: 'left', padding: 10 }}>
                    Class / Year
                  </th>
                  <th style={{ textAlign: 'right', padding: 10 }}>
                    Monthly Fee
                  </th>
                  <th style={{ textAlign: 'center', padding: 10 }}>
                    Status
                  </th>
                  <th style={{ textAlign: 'center', padding: 10 }}>
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {courses.map(course => (
                  <tr key={course.id}>
                    <td
                      style={{
                        padding: 10,
                        textAlign: 'center'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCourses.includes(course.id)}
                        onChange={e =>
                          setSelectedCourses(old =>
                            e.target.checked
                              ? [...old, course.id]
                              : old.filter(id => id !== course.id)
                          )
                        }
                      />
                    </td>

                    <td style={{ padding: 10 }}>
                      {course.name}
                    </td>

                    <td style={{ padding: 10 }}>
                      {course.class_year || '—'}
                    </td>

                    <td
                      style={{
                        padding: 10,
                        textAlign: 'right'
                      }}
                    >
                      ৳{' '}
                      {Number(course.monthly_fee || 0).toLocaleString(
                        'en-BD'
                      )}
                    </td>

                    <td
                      style={{
                        padding: 10,
                        textAlign: 'center'
                      }}
                    >
                      {course.active ? 'Active' : 'Inactive'}
                    </td>

                    <td
                      style={{
                        padding: 10,
                        textAlign: 'center'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          gap: 6,
                          justifyContent: 'center',
                          flexWrap: 'wrap'
                        }}
                      >
                        <button
                          type="button"
                          className="btn"
                          onClick={() => editCourse(course)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="btn"
                          onClick={() => toggleCourse(course)}
                        >
                          {course.active ? 'Inactive' : 'Active'}
                        </button>

                        <button
                          type="button"
                          className="btn"
                          onClick={() => viewStudents(course)}
                        >
                          শিক্ষার্থী
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student List */}
      {selectedCourse && (
        <div className="panel" style={{ marginTop: 20 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10
            }}
          >
            <div>
              <h2>{selectedCourse.name}</h2>
              <div className="muted">
                এই Course-এর শিক্ষার্থী তালিকা
              </div>
            </div>

            <button
              type="button"
              className="btn"
              onClick={() => {
                setSelectedCourse(null);
                setStudents([]);
              }}
            >
              বন্ধ করুন
            </button>
          </div>

          {students.length === 0 ? (
            <p className="muted" style={{ marginTop: 15 }}>
              এই Course-এ কোনো শিক্ষার্থী পাওয়া যায়নি।
            </p>
          ) : (
            <div style={{ overflowX: 'auto', marginTop: 15 }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse'
                }}
              >
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: 10 }}>
                      নাম
                    </th>
                    <th style={{ textAlign: 'left', padding: 10 }}>
                      মোবাইল
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {students.map(student => (
                    <tr key={student.id}>
                      <td style={{ padding: 10 }}>
                        {student.name}
                      </td>
                      <td style={{ padding: 10 }}>
                        {student.phone || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
