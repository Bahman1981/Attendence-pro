// ============================================================
// Supabase Configuration - attendance-pwa v46
// ============================================================
// 🔧 غيّر هذين السطرين فقط بقيمك الحقيقية من Supabase Dashboard
// Settings → API → Project URL + anon public key
// ============================================================

const SUPABASE_URL  = 'https://fmdscaivirlnqshzyfbd.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtZHNjYWl2aXJsbnFzaHp5ZmJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3ODM3MjIsImV4cCI6MjA5MDM1OTcyMn0.NXivGxiEpxTZLl9dd82Lhj46a9KYjGz5Zulzpx0EHA4';

// ============================================================
// لا تعدل ما بعد هذا السطر
// ============================================================
const _supabase = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON);

async function fetchStudentAttendance(studentId) {
  if (!_supabase) return null;
  const { data, error } = await _supabase
    .from('attendance_records')
    .select('*')
    .eq('student_id', studentId)
    .order('date', { ascending: false });
  if (error) { console.error(error); return null; }
  return data;
}

async function saveAttendanceRecord(studentId, schoolId, className, date, status, recordedBy) {
  if (!_supabase) return null;
  const { data, error } = await _supabase
    .from('attendance_records')
    .upsert({
      student_id: studentId,
      school_id: schoolId,
      class_name: className,
      date: date,
      status: status,
      recorded_by: recordedBy
    }, { onConflict: 'student_id,date' });
  if (error) { console.error(error); return null; }
  return data;
}

async function fetchClassStudents(schoolId, className) {
  if (!_supabase) return [];
  const { data, error } = await _supabase
    .from('students')
    .select('*')
    .eq('school_id', schoolId)
    .eq('class_name', className)
    .order('name');
  if (error) { console.error(error); return []; }
  return data;
}

async function sendMessage(fromId, toIds, toAll, subject, body) {
  if (!_supabase) return null;
  const msgId = 'm' + Date.now();
  const { error: e1 } = await _supabase
    .from('messages')
    .insert({ id: msgId, from_id: fromId, to_all: toAll, subject, body, sent_at: new Date().toISOString() });
  if (e1) { console.error(e1); return null; }
  if (!toAll && toIds.length > 0) {
    const recs = toIds.map(r => ({ message_id: msgId, recipient: r, is_read: false }));
    await _supabase.from('message_recipients').insert(recs);
  }
  return msgId;
}

async function fetchUserMessages(userId) {
  if (!_supabase) return [];
  const { data, error } = await _supabase
    .from('message_recipients')
    .select('*, messages(*)')
    .eq('recipient', userId)
    .order('created_at', { ascending: false });
  if (error) { console.error(error); return []; }
  return data;
}

async function markMessageRead(messageId, userId) {
  if (!_supabase) return;
  await _supabase
    .from('message_recipients')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('message_id', messageId)
    .eq('recipient', userId);
}
