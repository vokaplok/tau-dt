const API_BASE = 'http://localhost:3001/api';

export interface VideoInfo {
  exists: boolean;
  sessionId: string;
  filePath: string;
  size: number;
  createdAt: string;
  modifiedAt: string;
}

export interface VideoListItem {
  sessionId: string;
  fileName: string;
  filePath: string;
  size: number;
  createdAt: string;
}

// Upload video to server
export async function uploadVideo(sessionId: string, videoBlob: Blob): Promise<{
  success: boolean;
  filePath: string;
}> {
  const formData = new FormData();
  formData.append('video', videoBlob, `${sessionId}.webm`);

  const response = await fetch(`${API_BASE}/videos/${sessionId}`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to upload video');
  }

  return response.json();
}

// Get video blob from server
export async function getVideo(sessionId: string): Promise<Blob> {
  const response = await fetch(`${API_BASE}/videos/${sessionId}`);

  if (!response.ok) {
    throw new Error('Video not found');
  }

  return response.blob();
}

// Get video info
export async function getVideoInfo(sessionId: string): Promise<VideoInfo> {
  const response = await fetch(`${API_BASE}/videos/${sessionId}/info`);
  return response.json();
}

// Check if video exists on server
export async function videoExists(sessionId: string): Promise<boolean> {
  try {
    const info = await getVideoInfo(sessionId);
    return info.exists;
  } catch {
    return false;
  }
}

// Reveal video in Finder (macOS)
export async function revealInFinder(sessionId: string): Promise<{ success: boolean; filePath: string }> {
  const response = await fetch(`${API_BASE}/videos/${sessionId}/reveal`, {
    method: 'POST',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to open Finder');
  }

  return response.json();
}

// List all videos
export async function listVideos(): Promise<VideoListItem[]> {
  const response = await fetch(`${API_BASE}/videos`);
  const data = await response.json();
  return data.videos;
}

// Delete video
export async function deleteVideo(sessionId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/videos/${sessionId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete video');
  }
}

// Check server health
export async function checkServerHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`);
    return response.ok;
  } catch {
    return false;
  }
}
