const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export async function checkBackendHealth(signal) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, { signal });
    if (!response.ok) return false;
    const data = await response.json();
    return data?.status === 'ok';
  } catch {
    return false;
  }
}

export async function generateReleaseKit(payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Unable to reach the ReleaseKit backend server. Make sure it is running.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Received an unreadable response from the server.');
  }

  if (!response.ok) {
    const detailText =
      Array.isArray(data?.details) && data.details.length > 0
        ? ` ${data.details.join(' ')}`
        : '';
    throw new Error(`${data?.error || 'Generation request failed.'}${detailText}`);
  }

  return data;
}
