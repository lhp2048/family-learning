const API = '/api/v1';

async function jsonOrThrow(res) {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      if (body && body.detail != null) detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export async function listMembers() {
  return jsonOrThrow(await fetch(`${API}/members`));
}

export async function createMember(body) {
  return jsonOrThrow(await fetch(`${API}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function updateMember(id, body) {
  return jsonOrThrow(await fetch(`${API}/members/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function deleteMember(id) {
  return jsonOrThrow(await fetch(`${API}/members/${id}`, { method: 'DELETE' }));
}

export async function listCourses() {
  return jsonOrThrow(await fetch(`${API}/courses`));
}

export async function getCourse(id) {
  return jsonOrThrow(await fetch(`${API}/courses/${id}`));
}

export async function listProgress(memberId, courseId) {
  const q = courseId ? `?course_id=${encodeURIComponent(courseId)}` : '';
  return jsonOrThrow(await fetch(`${API}/members/${memberId}/progress${q}`));
}

export async function putProgress(memberId, nodeId, body) {
  return jsonOrThrow(await fetch(`${API}/members/${memberId}/progress/${nodeId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function getContinue(memberId) {
  const res = await fetch(`${API}/members/${memberId}/continue`);
  if (res.status === 404) return null;
  return jsonOrThrow(res);
}

export async function createCourse(body) {
  return jsonOrThrow(await fetch(`${API}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function updateCourse(id, body) {
  return jsonOrThrow(await fetch(`${API}/courses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function deleteCourse(id) {
  return jsonOrThrow(await fetch(`${API}/courses/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  }));
}
